import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet } from 'react-native';
import { Button, Card, HelperText, IconButton, Text, TextInput } from 'react-native-paper';

import { signedUrl } from '@/api/finance';
import { getMySubmission, type MySubmission } from '@/api/student';
import { getAssignment } from '@/api/teacher';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Row, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { AiFeedbackCard } from '@/features/teacher/GradingPanel';
import { formatDate } from '@/lib/format';
import { offlineQueue, type SubmissionJob } from '@/lib/offline';
import { openUrl } from '@/lib/open';
import { type PickedFile } from '@/lib/upload';
import { useAsync } from '@/lib/useAsync';

import { AudioRecorder } from './AudioRecorder';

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
          <Button icon="play" mode="outlined" onPress={async () => openUrl(await signedUrl('feedback_audio', s.id))}>
            {t('grading.listen')}
          </Button>
        ) : null}
      </Card.Content>
    </Card>
  );
}

export function StudentAssignment({ id }: { id: string }) {
  const { t } = useTranslation();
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
  const locked = !!existing && !['draft', 'submitted', 'ai_graded'].includes(existing.status);
  const showForm = !existing || (editing && !locked);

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
      });
      setQueued(r.queued);
      setDone(true);
      setEditing(false);
      setDraft({ text: '', photos: [], audio: null });
      await sub.reload();
    } catch (e) {
      setError((e as Error).message);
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
            <Card.Title title={x.title} subtitle={`${x.class?.name ?? ''}${x.due_at ? ` · ${t('student.due')} ${formatDate(x.due_at)}` : ''} · /${x.max_score}`} />
            {x.instructions ? (
              <Card.Content>
                <Text>{x.instructions}</Text>
              </Card.Content>
            ) : null}
          </Card>
        )}
      </AsyncView>
      {done ? (
        <Card mode="contained" testID="submission-success">
          <Card.Title
            title={queued ? t('offline.submission_later') : t('student.submitted_ok')}
            left={(p) => <IconButton {...p} icon={queued ? 'cloud-upload-outline' : 'check-circle'} iconColor={queued ? '#F9A825' : '#0F9D58'} />}
          />
        </Card>
      ) : null}
      <AsyncView state={sub}>
        {(s) => (
          <>
            {s ? (
              <>
                <SectionTitle right={<StatusChip label={t(`grading.status.${s.status}`)} color={s.status === 'graded' ? '#0F9D58' : '#1565C0'} />}>{t('student.my_work')}</SectionTitle>
                {s.text ? <Text testID="my-submission-text">{s.text}</Text> : null}
                <Row>
                  {s.files.map((_f, i) => (
                    <Button key={i} icon="image" mode="outlined" onPress={async () => openUrl(await signedUrl('submission_file', s.id, i))}>
                      {t('student.photo_n', { n: i + 1 })}
                    </Button>
                  ))}
                  {s.audio_path ? (
                    <Button icon="play" mode="outlined" onPress={async () => openUrl(await signedUrl('submission_audio', s.id))}>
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
            {showForm ? (
              <>
                <SectionTitle>{t('student.your_answer')}</SectionTitle>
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
    </Screen>
  );
}

const styles = StyleSheet.create({ thumb: { width: 72, height: 72, borderRadius: 6 } });
