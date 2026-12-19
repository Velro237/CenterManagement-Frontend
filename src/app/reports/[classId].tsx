import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import {
  discardReport,
  generateClassReports,
  groupByPeriod,
  issueClassReports,
  listClassReports,
  printReports,
  setReportComment,
  type ReportRow,
} from '@/api/reports';
import { AsyncView, EmptyState, Row, Screen, StatusChip } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { openUrlFrom } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

/** Course reports: generate drafts for all students, comment, owner signs (sends), print the stack as one PDF. */
export default function ClassReportsScreen() {
  const { t } = useTranslation();
  const { classId } = useLocalSearchParams<{ classId: string }>();
  const state = useAsync(() => listClassReports(classId), [classId], !!classId);
  const [label, setLabel] = useState('');
  const [edit, setEdit] = useState<ReportRow | null>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<string | void>) => {
    setError(null);
    setBusy(true);
    try {
      const m = await fn();
      if (m) setMsg(m);
      await state.reload();
      return true;
    } catch (e) {
      setError(errorText(t, e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen testID="reports-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('reports.title') }} />
      <AsyncView state={state}>
        {(d) =>
          !d.enabled ? (
            <EmptyState title={t('reports.disabled')} />
          ) : (
            <>
              <Text variant="bodySmall" testID="reports-settings">
                {t('reports.settings_line', {
                  fields: (d.fields ?? []).map((f) => t(`settings.opt.report_fields.${f}`)).join(', '),
                  language: t(`settings.opt.report_language.${d.language ?? 'fr'}`),
                })}
              </Text>
              <Row>
                <TextInput style={{ flex: 1 }} dense testID="reports-label" label={t('reports.label')} value={label} onChangeText={setLabel} maxLength={60} />
                <Button
                  testID="reports-generate"
                  mode="contained"
                  icon="file-document-multiple-outline"
                  loading={busy}
                  disabled={busy}
                  onPress={() =>
                    void run(async () =>
                      t('reports.generated', {
                        count: (await generateClassReports(classId, label.trim())).created,
                      }),
                    )
                  }
                >
                  {t('reports.generate')}
                </Button>
              </Row>
              {msg ? (
                <HelperText type="info" testID="reports-msg">
                  {msg}
                </HelperText>
              ) : null}
              {error && !edit ? <HelperText type="error">{error}</HelperText> : null}
              {groupByPeriod(d.reports ?? []).map((p) => (
                <Card key={p.key} mode="outlined" testID={`period-${p.key}`}>
                  <Card.Title
                    title={p.label}
                    subtitle={
                      p.drafts
                        ? t('reports.drafts', {
                            count: p.drafts,
                            total: p.reports.length,
                          })
                        : t('reports.all_signed', { count: p.reports.length })
                    }
                  />
                  <Card.Actions>
                    <Button
                      testID={`period-print-${p.key}`}
                      icon="printer"
                      disabled={busy}
                      onPress={() =>
                        void run(async () => {
                          await openUrlFrom(async () => (await printReports(p.reports.slice(0, 60).map((x) => x.id))).url);
                        })
                      }
                    >
                      {t('reports.print')}
                    </Button>
                    {d.can_sign && p.drafts ? (
                      <Button
                        testID={`period-sign-${p.key}`}
                        mode="contained"
                        icon="draw-pen"
                        disabled={busy}
                        onPress={() =>
                          void run(async () =>
                            t('reports.signed', {
                              count: (await issueClassReports(classId, p.key)).issued,
                            }),
                          )
                        }
                      >
                        {t('reports.sign_send')}
                      </Button>
                    ) : null}
                  </Card.Actions>
                  {p.reports.map((r) => (
                    <View key={r.id} testID={`report-${r.id}`} style={styles.row}>
                      <View style={{ flex: 1 }}>
                        <Text>{r.student_name}</Text>
                        <Text variant="bodySmall" numberOfLines={2}>
                          {r.teacher_comment ??
                            (r.status === 'issued' && r.issued_at
                              ? t('reports.signed_on', { date: formatDate(r.issued_at), name: r.signer_name ?? '' })
                              : t('reports.no_comment'))}
                        </Text>
                      </View>
                      {r.status === 'issued' ? (
                        <StatusChip label={t('reports.issued')} color="#0F9D58" />
                      ) : (
                        <>
                          <Button
                            compact
                            testID={`report-comment-${r.id}`}
                            onPress={() => {
                              setEdit(r);
                              setComment(r.teacher_comment ?? '');
                            }}
                          >
                            {t('reports.comment')}
                          </Button>
                          <Button compact testID={`report-discard-${r.id}`} onPress={() => void run(() => discardReport(r.id))}>
                            {t('reports.discard')}
                          </Button>
                        </>
                      )}
                    </View>
                  ))}
                </Card>
              ))}
            </>
          )
        }
      </AsyncView>
      <Portal>
        <Dialog visible={!!edit} onDismiss={() => setEdit(null)}>
          <Dialog.Title>{edit?.student_name}</Dialog.Title>
          <Dialog.Content>
            <TextInput
              testID="report-comment-input"
              multiline
              maxLength={600}
              mode="outlined"
              label={t('reports.comment')}
              value={comment}
              onChangeText={setComment}
            />
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setEdit(null)}>{t('common.cancel')}</Button>
            <Button
              testID="report-comment-save"
              onPress={async () => {
                if (edit && (await run(() => setReportComment(edit.id, comment)))) setEdit(null);
              }}
            >
              {t('common.save')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 16, paddingVertical: 6 },
});
