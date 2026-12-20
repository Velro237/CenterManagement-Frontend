import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, List, Portal, SegmentedButtons, TextInput } from 'react-native-paper';

import { listClasses } from '@/api/classes';
import { createCentreExam, listCentreExams, type CentreExamRow } from '@/api/teacher';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { formatDate, isoDateFromToday } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { levelLabel, withLevel } from '@/lib/levels';
import { DateInput } from '@/components/DateInput';

export function CentreExamsList() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const exams = useAsync(() => listCentreExams(centreId!), [centreId], !!centreId);
  const classes = useAsync(() => listClasses(centreId!), [centreId], !!centreId);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ class_id: '', type: 'mock' as CentreExamRow['type'], date: isoDateFromToday(14), room: '', max: '25' });
  const canCreate = role === 'teacher' || role === 'owner' || role === 'front_desk';

  return (
    <>
      <SectionTitle
        right={
          canCreate ? (
            <Button testID="exam-new" icon="plus" compact onPress={() => setOpen(true)}>
              {t('exams.new_exam')}
            </Button>
          ) : undefined
        }
      >
        {t('exams.centre_exams')}
      </SectionTitle>
      <AsyncView state={exams}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title={t('exams.none')} />
          ) : (
            <>
              {rows.map((e) => (
                <List.Item
                  key={e.id}
                  testID={`centre-exam-${e.id}`}
                  title={e.title ?? t(`exams.type.${e.type}`)}
                  description={`${t(`exams.type.${e.type}`)} · ${e.level_key ?? e.level ?? ''} · ${e.class?.name ?? ''} · ${formatDate(e.date)}${e.room ? ` · ${e.room}` : ''}`}
                  left={(p) => <List.Icon {...p} icon="file-document-edit-outline" />}
                  onPress={() => router.push(`/centre-exam/${e.id}`)}
                />
              ))}
            </>
          )
        }
      </AsyncView>
      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)}>
          <Dialog.Title>{t('exams.new_exam')}</Dialog.Title>
          <Dialog.Content style={{ gap: 8 }}>
            <Picker testID="exam-class" label={t('common.class')} value={f.class_id} onChange={(v) => setF((x) => ({ ...x, class_id: v }))} options={(classes.data ?? []).map((c) => ({ value: c.id, label: withLevel(levelLabel(t, c.level), c.name) }))} />
            <SegmentedButtons
              value={f.type}
              onValueChange={(v) => setF((x) => ({ ...x, type: v as CentreExamRow['type'] }))}
              buttons={(['placement', 'end_of_level', 'mock'] as const).map((v) => ({ value: v, label: t(`exams.type.${v}`) }))}
            />
            <DateInput dense mode="outlined" label={t('exams.date')} value={f.date} onChangeText={(v) => setF((x) => ({ ...x, date: v }))} />
            <TextInput dense mode="outlined" label={t('classes.room')} value={f.room} onChangeText={(v) => setF((x) => ({ ...x, room: v }))} />
            <TextInput dense mode="outlined" label={t('exams.max_points')} keyboardType="number-pad" value={f.max} onChangeText={(v) => setF((x) => ({ ...x, max: v.replace(/\D/g, '') }))} />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button
              testID="exam-create"
              disabled={!f.class_id || !/^\d{4}-\d{2}-\d{2}$/.test(f.date) || !Number(f.max)}
              onPress={async () => {
                const cls = classes.data?.find((c) => c.id === f.class_id);
                const r = await createCentreExam({
                  centre_id: centreId!,
                  class_id: f.class_id,
                  type: f.type,
                  title: `${t(`exams.type.${f.type}`)} ${levelLabel(t, cls?.level)}`,
                  level: cls?.level?.code ?? null,
                  date: f.date,
                  start_time: null,
                  room: f.room || null,
                  max_points_per_module: Number(f.max),
                });
                setOpen(false);
                router.push(`/centre-exam/${r.id}`);
              }}
            >
              {t('common.save')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}
