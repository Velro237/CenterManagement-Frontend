import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet } from 'react-native';
import { Button, Card, HelperText, IconButton, Text, TextInput } from 'react-native-paper';

import { assignmentContent, type AssignmentExerciseResult, submitAssignmentExercise, timeLeft } from '@/api/assignments';
import { signedUrl } from '@/api/finance';
import { getMySubmission, type MySubmission } from '@/api/student';
import { getAssignment } from '@/api/teacher';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { ExercisePlayer } from '@/features/learn/ExercisePlayer';
import { AiFeedbackCard } from '@/features/teacher/GradingPanel';
import { formatDateTime } from '@/lib/format';
import { useOfflineQueue, type SubmissionJob } from '@/lib/offline';
import { openUrlFrom } from '@/lib/open';
import { type PickedFile } from '@/lib/upload';
import { useAsync } from '@/lib/useAsync';

import { AudioRecorder } from './AudioRecorder';
import { errorText } from '@/lib/errors';
import { LockedNotice } from '@/features/student/LockedNotice';

const MAX_PHOTOS = 5;

interface Draft {
  text: string;
  photos: PickedFile[];
  audio: PickedFile | null;
}

function Feedback({ s, max }: { s: MySubmission; max: number }) {
  const { t } = useTranslation();
  if (s.status !== 'graded' && s.status !== 'returned') return null;
  return (
    <Card mode="contained" testID="student-feedback">
      <Card.Title title={t('student.feedback')} subtitle={s.teacher_score != null ? `${s.teacher_score}/${max}` : undefined} />
      <Card.Content>
        {s.teacher_feedback ? <Text>{s.teacher_feedback}</Text> : null}
        {s.teacher_feedback_audio_path ? (
          <Button icon="play" mode="outlined" onPress={() => openUrlFrom(() => signedUrl('feedback_audio', s.id))}>
            {t('grading.listen')}
          </Button>
        ) : null}
      </Card.Content>
    </Card>
  );
}

export function DeadlineBanner({ dueAt, block, handedIn }: { dueAt: string | null; block: boolean; handedIn: boolean }) {
  const { t } = useTranslation();
  const left = timeLeft(dueAt);
  if (!left) return null;
  const passed = left === 'passed';
  const color = passed ? (handedIn ? '#6B7280' : '#C62828') : left.unit !== 'days' ? '#B45309' : '#1565C0';
  return (
    <Card mode="contained" testID="deadline-banner" style={{ borderLeftWidth: 4, borderLeftColor: color }}>
      <Card.Title
        title={passed ? t('assignments.deadline_passed') : t(`assignments.left_${left.unit}`, { count: left.n })}
        subtitle={passed ? (handedIn ? undefined : block ? t('assignments.closed_hint') : t('assignments.late_hint')) : block ? t('assignments.block_hint') : undefined}
        subtitleNumberOfLines={2}
        left={(p) => <IconButton {...p} icon={passed ? 'clock-alert-outline' : 'clock-outline'} iconColor={color} />}
      />
    </Card>
  );
}

/** Attempts are enforced by the server; the player is hidden once none are left. */
function AssignmentExercise({
  id,
  closed,
  submission,
  max,
  attemptsAllowed,
  onDone,
}: {
  id: string;
  closed: boolean;
  submission: MySubmission | null;
  max: number;
  attemptsAllowed: number;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const content = useAsync(() => assignmentContent(id), [id], !!id);
  const [last, setLast] = useState<AssignmentExerciseResult | null>(null);
  const graded = !!submission && ['graded', 'returned'].includes(submission.status);
  return (
    <AsyncView state={content}>
      {(c) =>
        !c || c.locked ? (
          <LockedNotice hintKey="assignments.needs_pass_hint" />
        ) : (
          <>
            {submission && submission.auto_score != null ? (
              <Card mode="contained" testID="exercise-auto-score">
                <Card.Title
                  title={t('assignments.your_score', { score: submission.teacher_score ?? submission.auto_score, max })}
                  subtitle={submission.teacher_score != null ? t('assignments.confirmed') : t('assignments.auto_pending')}
                />
              </Card>
            ) : null}
            {graded || closed || (!last && (submission?.attempts ?? 0) >= attemptsAllowed) ? null : (
              <ExercisePlayer
                item={{ skill: c.skill as never, body: c.body ?? { questions: [] } }}
                submitLabel={t('student.submit')}
                canRetry={(res) => (res as AssignmentExerciseResult).attempts_left > 0}
                onSubmit={async (answers) => {
                  const res = await submitAssignmentExercise(id, answers);
                  setLast(res);
                  onDone();
                  return res;
                }}
              />
            )}
            {last && !last.revealed ? <Text variant="bodySmall">{t('assignments.key_after_deadline')}</Text> : null}
          </>
        )
      }
    </AsyncView>
  );
}

export function StudentAssignment({ id }: { id: string }) {
  const { t, i18n } = useTranslation();
  const offlineQueue = useOfflineQueue();
  const { centreId, profileId } = useActive();
  const a = useAsync(() => getAssignment(id), [id], !!id);
  const sub = useAsync(() => getMySubmission(id, profileId!), [id, profileId], !!id && !!profileId);
  const [draft, setDraft] = useState<Draft>({ text: '', photos: [], audio: null });
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [queued, setQueued] = useState(false);

  const existing = sub.data ?? null;
  const left = timeLeft(a.data?.due_at ?? null);
  const blocked = left === 'passed' && a.data?.late_policy === 'block';
  const locked = !!existing && !['draft', 'submitted', 'ai_graded'].includes(existing.status);
  const showForm = !blocked && (!existing || (editing && !locked));

  const addPhoto = async (camera: boolean) => {
    if (draft.photos.length >= MAX_PHOTOS) return;
    const r = camera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (r.canceled || !r.assets[0]) return;
    const x = r.assets[0];
    setDraft((d) => ({ ...d, photos: [...d.photos, { uri: x.uri, name: x.fileName ?? 'photo.jpg', mimeType: x.mimeType ?? 'image/jpeg', isImage: true }] }));
  };
  const pickAudio = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ['audio/*'], copyToCacheDirectory: true });
    if (r.canceled || !r.assets[0]) return;
    const x = r.assets[0];
    setDraft((d) => ({ ...d, audio: { uri: x.uri, name: x.name, mimeType: x.mimeType ?? 'audio/mpeg', isImage: false, file: x.file } }));
  };

  const submit = async () => {
    if (!centreId || !profileId) return;
    if (!draft.text.trim() && draft.photos.length === 0 && !draft.audio && !existing) {
      setError(t('student.submission_empty'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // uploads + save go through the offline queue: on a dropped connection the submission is sent later
      const r = await offlineQueue.runOrQueue<SubmissionJob>('submission', {
        id: existing?.id,
        assignment_id: id,
        student_id: profileId,
        folder: `${centreId}/${profileId}`,
        text: draft.text.trim() || (draft.photos.length || draft.audio ? null : (existing?.text ?? null)),
        photos: draft.photos,
        audio: draft.audio,
        files: existing?.files ?? [],
        audio_path: existing?.audio_path ?? null,
        ai_lang: a.data?.type === 'writing_ai' ? i18n.language.slice(0, 2) : null,
      });
      setQueued(r.queued);
      setDone(true);
      setEditing(false);
      setDraft({ text: '', photos: [], audio: null });
      await sub.reload();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen testID={`student-assignment-${id}`}>
      <Stack.Screen options={{ headerShown: true, title: a.data?.title ?? t('assignments.title') }} />
      <AsyncView state={a}>
        {(x) => (
          <Card mode="outlined">
            <Card.Title title={x.title} subtitle={`${x.class?.name ?? ''}${x.due_at ? ` · ${t('student.due')} ${formatDateTime(x.due_at)}` : ''} · /${x.max_score}`} subtitleNumberOfLines={2} />
            {x.instructions ? (
              <Card.Content>
                <Text>{x.instructions}</Text>
              </Card.Content>
            ) : null}
          </Card>
        )}
      </AsyncView>
      {a.data ? <DeadlineBanner dueAt={a.data.due_at} block={a.data.late_policy === 'block'} handedIn={!!existing && existing.status !== 'draft'} /> : null}
      {a.data?.type === 'exercise' ? (
        <AssignmentExercise id={id} closed={blocked} submission={existing} max={a.data.max_score} attemptsAllowed={a.data.attempts_allowed ?? 1} onDone={() => void sub.reload()} />
      ) : null}
      {done ? (
        <Card mode="contained" testID="submission-success">
          <Card.Title
            title={queued ? t('offline.submission_later') : t('student.submitted_ok')}
            left={(p) => <IconButton {...p} icon={queued ? 'cloud-upload-outline' : 'check-circle'} iconColor={queued ? '#F9A825' : '#0F9D58'} />}
          />
        </Card>
      ) : null}
      {a.data?.type === 'exercise' && (existing?.attempts ?? 0) > 0 ? null : (
      <AsyncView state={sub}>
        {(s) => (
          <>
            {s ? (
              <>
                <SectionTitle right={<StatusChip label={t(`grading.status.${s.status}`)} color={s.status === 'graded' ? '#0F9D58' : '#1565C0'} />}>{t('student.my_work')}</SectionTitle>
                {s.text ? <Text testID="my-submission-text">{s.text}</Text> : null}
                <Row>
                  {s.files.map((_f, i) => (
                    <Button key={i} icon="image" mode="outlined" onPress={() => openUrlFrom(() => signedUrl('submission_file', s.id, i))}>
                      {t('student.photo_n', { n: i + 1 })}
                    </Button>
                  ))}
                  {s.audio_path ? (
                    <Button icon="play" mode="outlined" onPress={() => openUrlFrom(() => signedUrl('submission_audio', s.id))}>
                      {t('grading.listen')}
                    </Button>
                  ) : null}
                </Row>
                {s.ai_feedback ? <AiFeedbackCard feedback={s.ai_feedback as never} score={s.ai_score} max={a.data?.max_score ?? 20} /> : null}
                <Feedback s={s} max={a.data?.max_score ?? 20} />
                {!locked && !editing ? (
                  <Button mode="text" icon="pencil" testID="submission-edit" onPress={() => {
                    setDraft({ text: s.text ?? '', photos: [], audio: null });
                    setEditing(true);
                    setDone(false);
                  }}>
                    {t('student.edit_submission')}
                  </Button>
                ) : null}
              </>
            ) : null}
            {blocked && !existing ? <EmptyState icon="lock-clock" title={t('assignments.closed')} hint={t('assignments.closed_hint')} /> : null}
            {showForm ? (
              <>
                <SectionTitle>{a.data?.type === 'exercise' ? t('assignments.paper_alternative') : t('student.your_answer')}</SectionTitle>
                {a.data?.type === 'exercise' ? <Text variant="bodySmall">{t('assignments.paper_alternative_hint')}</Text> : null}
                <TextInput mode="outlined" multiline numberOfLines={6} label={t('student.answer_text')} value={draft.text} onChangeText={(v) => setDraft((d) => ({ ...d, text: v }))} testID="submission-text" />
                <Row>
                  <Button icon="camera" mode="outlined" onPress={() => addPhoto(true)} disabled={draft.photos.length >= MAX_PHOTOS}>
                    {t('student.take_photo')}
                  </Button>
                  <Button icon="image-plus" mode="outlined" onPress={() => addPhoto(false)} disabled={draft.photos.length >= MAX_PHOTOS} testID="submission-add-photo">
                    {t('student.add_photo')}
                  </Button>
                </Row>
                <Row>
                  {draft.photos.map((p, i) => (
                    <Image key={`${p.uri}-${i}`} source={{ uri: p.uri }} style={styles.thumb} accessibilityLabel={t('student.photo_n', { n: i + 1 })} />
                  ))}
                </Row>
                <Row>
                  <AudioRecorder disabled={busy} onRecorded={(uri) => setDraft((d) => ({ ...d, audio: { uri, name: 'voice.m4a', mimeType: 'audio/mp4', isImage: false } }))} />
                  <Button icon="file-music" mode="outlined" onPress={pickAudio} testID="submission-pick-audio">
                    {t('student.pick_audio')}
                  </Button>
                </Row>
                {draft.audio ? <Text testID="submission-audio-ready">🎙 {t('student.audio_ready')}</Text> : null}
                {error ? <HelperText type="error" testID="submission-error">{error}</HelperText> : null}
                <Button mode="contained" icon="send" loading={busy} disabled={busy} onPress={submit} testID="submission-submit">
                  {t('student.submit')}
                </Button>
              </>
            ) : null}
          </>
        )}
      </AsyncView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ thumb: { width: 72, height: 72, borderRadius: 6 } });
