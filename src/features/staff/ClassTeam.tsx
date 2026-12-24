import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Dialog, HelperText, Portal, Text } from 'react-native-paper';

import { assignClassTeacher, canOverride, classTeam, type Conflict, conflictsOf } from '@/api/scheduling';
import type { ClassRow } from '@/api/types';
import { useActive } from '@/auth/AuthProvider';
import { Panel, StatusChip } from '@/components/ui';
import { ConflictDialog } from '@/features/scheduling/ConflictDialog';
import { TeacherPicker } from '@/features/scheduling/TeacherPicker';
import { errorText } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { palette, spacing } from '@/theme';

/** Who teaches this course: exactly one class teacher, and apart from that tutors and substitutes. */
export function ClassTeamPanel({ cls, version, onChanged }: { cls: ClassRow; /** changes when a substitution or the schedule was saved */ version?: unknown; onChanged: () => void }) {
  const { t } = useTranslation();
  const { role } = useActive();
  const state = useAsync(() => classTeam(cls.id), [cls.id, cls.teacher_id, version]);
  const [open, setOpen] = useState(false);
  const team = state.data;
  const canAssign = role === 'owner' && cls.status !== 'finished';
  const line = (key: string, name: string, kind: 'main' | 'tutor' | 'substitute', detail?: string) => (
    <View key={key} style={styles.row} testID={`team-${kind}-${key}`}>
      <View style={styles.name}>
        <Text variant="titleSmall">{name}</Text>
        {detail ? <Text variant="bodySmall" style={styles.muted}>{detail}</Text> : null}
      </View>
      <StatusChip label={t(`teachers.role.${kind}`)} color={kind === 'main' ? palette.brand : kind === 'tutor' ? palette.info : palette.warning} />
    </View>
  );
  return (
    <Panel
      title={t('teachers.team')}
      icon="account-group"
      testID="class-team"
      right={
        canAssign ? (
          <Button compact icon="account-switch" testID="change-teacher" onPress={() => setOpen(true)}>
            {cls.teacher_id ? t('teachers.change') : t('teachers.assign')}
          </Button>
        ) : undefined
      }
    >
      {state.error ? <HelperText type="error">{errorText(t, state.error)}</HelperText> : null}
      {team ? (
        <>
          {team.teacher ? line(team.teacher.id, team.teacher.name, 'main') : <HelperText type="error" testID="team-no-teacher">{t('teachers.missing')}</HelperText>}
          {team.tutors.map((p) => line(p.id, p.name, 'tutor'))}
          {team.substitutes.map((p) =>
            line(p.id, p.name, 'substitute', `${t('substitute.sessions', { count: p.sessions })} · ${formatDate(p.from)}${p.to !== p.from ? ` – ${formatDate(p.to)}` : ''}`),
          )}
        </>
      ) : null}
      {open ? <ChangeTeacherDialog cls={cls} onDismiss={() => setOpen(false)} onSaved={() => { setOpen(false); onChanged(); }} /> : null}
    </Panel>
  );
}

function ChangeTeacherDialog({ cls, onDismiss, onSaved }: { cls: ClassRow; onDismiss: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const [teacher, setTeacher] = useState(cls.teacher_id ?? '');
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<{ list: Conflict[]; can: boolean } | null>(null);
  const save = async (reason?: string) => {
    setBusy(true);
    setError(null);
    try {
      const r = await assignClassTeacher(cls.id, teacher, cls.teacher_id, reason);
      const c = conflictsOf(r);
      if (c) return setConflicts({ list: c, can: canOverride(r) });
      setConflicts(null);
      onSaved();
    } catch (e) {
      setConflicts(null);
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Portal>
        <Dialog visible onDismiss={busy ? undefined : onDismiss} style={styles.dialog} testID="change-teacher-dialog">
          <Dialog.Title>{t('teachers.main')}</Dialog.Title>
          <Dialog.Content style={{ gap: 4 }}>
            <Text variant="bodySmall" style={styles.muted}>{t('teachers.main_hint')}</Text>
            <TeacherPicker testID="new-teacher" centreId={cls.centre_id} classId={cls.id} schedule={cls.schedule ?? []} start={cls.start_date} end={cls.end_date} value={teacher} onChange={setTeacher} onBlocked={setBlocked} />
            {cls.teacher && teacher !== cls.teacher_id ? <HelperText type="info">{t('teachers.replace_hint', { name: cls.teacher.full_name })}</HelperText> : null}
            {error ? <HelperText type="error" testID="change-teacher-error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={onDismiss} disabled={busy}>{t('common.cancel')}</Button>
            <Button testID="change-teacher-save" loading={busy} disabled={busy || blocked || !teacher || teacher === cls.teacher_id} onPress={() => void save()}>
              {cls.teacher_id ? t('teachers.replace') : t('common.save')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      <ConflictDialog conflicts={conflicts?.list ?? null} canOverride={conflicts?.can} onCancel={() => setConflicts(null)} onOverride={save} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6 },
  name: { flex: 1, minWidth: 140 },
  muted: { color: palette.muted },
  dialog: { maxWidth: 520, width: '92%', alignSelf: 'center' },
});
