import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import { cancelCentreExam, examOverview, retakeCandidates, type ExamOverview } from '@/api/centreExams';
import { examModuleMax, saveExamResults } from '@/api/teacher';
import { AsyncView, EmptyState, Panel, Screen } from '@/components/ui';
import { ExamFormDialog, RetakeDialog } from '@/features/exams/lazy';
import { ruleText } from '@/features/results/ruleText';
import { ExamResultsEditor } from '@/features/teacher/ExamResultsEditor';
import { errorText } from '@/lib/errors';
import { formatDate, formatTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** One centre exam: date and room, results, and the retake of students who failed or missed it. */
export default function CentreExamScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync(() => examOverview(id), [id], !!id);
  return (
    <Screen testID="centre-exam" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('exams.exam') }} />
      <AsyncView state={state}>{(d) => <Exam key={d.exam.id} data={d} reload={state.reload} />}</AsyncView>
    </Screen>
  );
}

function Exam({ data, reload }: { data: ExamOverview; reload: () => Promise<void> | void }) {
  const { t } = useTranslation();
  const { exam, rule, students } = data;
  const [dialog, setDialog] = useState<'edit' | 'cancel' | 'retake' | null>(null);
  const [saved, setSaved] = useState(false);
  const time = exam.start_time ? `${formatTime(exam.start_time)}${exam.end_time ? `–${formatTime(exam.end_time)}` : ''}` : null;
  const canRetake = data.can_plan && exam.type !== 'placement' && data.held && retakeCandidates(students).length > 0;
  // after saving, show the stored result, attempt and next step
  const version = JSON.stringify(students);
  return (
    <>
      <Card mode="outlined">
        <Card.Title
          title={exam.title ?? t(`exams.type.${exam.type}`)}
          titleNumberOfLines={2}
          subtitle={[exam.class?.name, formatDate(exam.date), time, exam.room].filter(Boolean).join(' · ')}
          subtitleNumberOfLines={2}
        />
        <Card.Content style={{ gap: 4, paddingBottom: data.can_plan ? 0 : 16 }}>
          <Text variant="bodySmall">
            {[exam.retake_of ? t('exams.retake') : null, t(`exams.type.${exam.type}`), t(`exams.format.${exam.format ?? 'goethe'}`), exam.level_key ?? exam.level].filter(Boolean).join(' · ')}
          </Text>
          {exam.type === 'placement' ? null : (
            <>
              {exam.format === 'telc' ? null : <Text variant="bodySmall" testID="exam-rule">{ruleText(t, rule)}</Text>}
              <Text variant="bodySmall" testID="exam-retake-policy">{t(`exams.policy.${rule.retake_scope}`, { count: rule.max_retakes })}</Text>
            </>
          )}
        </Card.Content>
        {data.can_plan ? (
          <Card.Actions style={{ flexWrap: 'wrap', justifyContent: 'flex-start', rowGap: 8 }}>
            <Button icon="calendar-edit" testID="exam-edit" onPress={() => setDialog('edit')}>{t('exams.edit_exam')}</Button>
            {canRetake ? <Button mode="contained-tonal" icon="restore" testID="exam-retake" onPress={() => setDialog('retake')}>{t('exams.plan_retake')}</Button> : null}
            {data.has_results || data.chain.some((x) => x.retake && !exam.retake_of) ? null : (
              <Button icon="calendar-remove" testID="exam-cancel" onPress={() => setDialog('cancel')}>{t('exams.cancel_exam')}</Button>
            )}
          </Card.Actions>
        ) : null}
      </Card>

      {data.chain.length > 1 ? (
        <Panel title={t('exams.attempts')} icon="restore" testID="exam-chain">
          {data.chain.map((x) => (
            <Button key={x.id} compact disabled={x.id === exam.id} contentStyle={{ justifyContent: 'flex-start' }} onPress={() => router.push(`/centre-exam/${x.id}`)}>
              {`${formatDate(x.date)} · ${x.title ?? t(`exams.type.${exam.type}`)}`}
            </Button>
          ))}
        </Panel>
      ) : null}

      {!data.held ? (
        <EmptyState icon="calendar-clock" title={t('exams.not_held', { date: formatDate(exam.date) })} hint={t('exams.not_held_hint')} />
      ) : null}
      {data.held && !data.can_grade ? <HelperText type="info" testID="exam-readonly">{t('exams.readonly')}</HelperText> : null}
      {students.length === 0 ? (
        <EmptyState icon="account-off-outline" title={t('exams.no_students')} hint={t('exams.no_students_hint')} />
      ) : data.held ? (
        <ExamResultsEditor
          key={version}
          students={students}
          moduleMax={examModuleMax(exam)}
          moduleMin={exam.type === 'placement' ? null : rule.module_min}
          format={exam.format ?? 'goethe'}
          readOnly={!data.can_grade}
          justSaved={saved}
          onSave={async (rows) => {
            await saveExamResults(exam.id, rows);
            setSaved(true);
            await reload();
          }}
        />
      ) : (
        <Panel title={t('exams.participants', { count: students.length })} icon="account-group">
          {students.map((s) => (
            <Text key={s.student_id}>
              {s.full_name}
              {s.modules.length < 4 ? ` · ${s.modules.map((m) => t(`exams.module.${m}`)).join(', ')}` : ''}
            </Text>
          ))}
        </Panel>
      )}

      {dialog === 'edit' ? (
        <ExamFormDialog centreId={exam.centre_id} exam={exam} onDismiss={() => setDialog(null)} onSaved={() => { setDialog(null); void reload(); }} />
      ) : null}
      {dialog === 'retake' ? (
        <RetakeDialog data={data} onDismiss={() => setDialog(null)} onSaved={(id) => { setDialog(null); router.push(`/centre-exam/${id}`); void reload(); }} />
      ) : null}
      {dialog === 'cancel' ? <CancelDialog examId={exam.id} onDismiss={() => setDialog(null)} /> : null}
    </>
  );
}

function CancelDialog({ examId, onDismiss }: { examId: string; onDismiss: () => void }) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Portal>
      <Dialog visible onDismiss={onDismiss} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }}>
        <Dialog.Title>{t('exams.cancel_exam')}</Dialog.Title>
        <Dialog.Content>
          <TextInput mode="outlined" testID="exam-cancel-reason" label={t('assess.reason')} value={reason} onChangeText={setReason} />
          {error ? <HelperText type="error">{error}</HelperText> : null}
        </Dialog.Content>
        <Dialog.Actions>
          <Button disabled={busy} onPress={onDismiss}>{t('common.back')}</Button>
          <Button
            testID="exam-cancel-confirm"
            disabled={busy || reason.trim().length < 3}
            loading={busy}
            onPress={async () => {
              setBusy(true);
              try {
                await cancelCentreExam(examId, reason.trim());
                onDismiss();
                if (router.canGoBack()) router.back();
                else router.replace('/exams');
              } catch (e) {
                setError(errorText(t, e));
                setBusy(false);
              }
            }}
          >
            {t('exams.cancel_exam')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
