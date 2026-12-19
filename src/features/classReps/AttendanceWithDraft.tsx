import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText } from 'react-native-paper';

import { confirmAttendanceDraft, rejectAttendanceDraft, rosterWithDraft, sessionDraft, type AttendanceRow } from '@/api/classReps';
import type { RosterEntry } from '@/api/teacher';
import { useSetting } from '@/auth/AuthProvider';
import { AttendanceSheet } from '@/features/teacher/AttendanceSheet';
import { formatDateTime } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

/**
 * Attendance sheet for the teacher or tutor. With class representatives on and an open draft,
 * the sheet is pre-filled from the draft; saving confirms it (with or without corrections).
 * Without the setting nothing is fetched and the plain sheet is shown.
 */
export function AttendanceWithDraft({
  sessionId,
  roster,
  onSave,
  onChanged,
}: {
  sessionId: string;
  roster: RosterEntry[];
  onSave: (rows: AttendanceRow[]) => Promise<void | { queued: boolean }>;
  onChanged?: () => void;
}) {
  const { t } = useTranslation();
  const repsOn = useSetting<boolean>('use_class_reps', false);
  const draft = useAsync(() => sessionDraft(sessionId).catch(() => null), [sessionId], repsOn);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const open = repsOn && draft.data?.status === 'submitted' ? draft.data : null;

  const act = async (fn: () => Promise<string>) => {
    setError(null);
    try {
      setMsg(await fn());
      await draft.reload();
      onChanged?.();
    } catch (e) {
      setError(errorText(t, e));
    }
  };

  return (
    <>
      {open ? (
        <Card mode="outlined" testID="draft-banner">
          <Card.Title title={t('reps.draft_from', { name: open.rep })} subtitle={formatDateTime(open.updated_at)} />
          <Card.Content>
            <HelperText type="info">{t('reps.draft_hint')}</HelperText>
          </Card.Content>
          <Card.Actions>
            <Button testID="draft-reject" onPress={() => void act(async () => (await rejectAttendanceDraft(open.id), t('reps.rejected')))}>
              {t('reps.reject')}
            </Button>
            <Button
              testID="draft-confirm"
              mode="contained"
              icon="check-decagram"
              onPress={() => void act(async () => (await confirmAttendanceDraft(open.id), t('reps.confirmed')))}
            >
              {t('reps.confirm')}
            </Button>
          </Card.Actions>
        </Card>
      ) : null}
      {msg ? <HelperText type="info" testID="draft-result">{msg}</HelperText> : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <AttendanceSheet
        key={`${sessionId}:${open?.id ?? 'none'}:${draft.data?.status ?? ''}`}
        roster={rosterWithDraft(roster, open)}
        onSave={async (rows) => {
          if (!open) return onSave(rows);
          const r = await confirmAttendanceDraft(open.id, rows);
          setMsg(r.changes ? t('reps.edited', { count: r.changes }) : t('reps.confirmed'));
          await draft.reload();
          onChanged?.();
        }}
      />
    </>
  );
}
