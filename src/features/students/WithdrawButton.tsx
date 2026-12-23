import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Checkbox, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import type { FileCourse } from '@/api/studentFile';
import { withdrawEnrolment } from '@/api/students';
import { errorText } from '@/lib/errors';
import { formatXAF } from '@/lib/format';

/** Takes a student out of a running course: the seat is free again; open fees can be cancelled with the right "fees". */
export function WithdrawButton({ course, canCancelFees, onDone }: { course: FileCourse; canCancelFees: boolean; onDone: () => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [cancelFees, setCancelFees] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const openFees = course.fees?.open ?? 0;

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await withdrawEnrolment(course.enrolment_id, reason.trim(), cancelFees);
      setOpen(false);
      onDone();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button compact icon="account-arrow-right" onPress={() => setOpen(true)} style={{ alignSelf: 'flex-start' }} testID={`course-${course.enrolment_id}-leave`}>
        {t('sfile.leave.button')}
      </Button>
      <Portal>
        <Dialog visible={open} dismissable={!busy} onDismiss={() => setOpen(false)}>
          <Dialog.Title>{t('sfile.leave.title', { class: course.class })}</Dialog.Title>
          <Dialog.Content style={{ gap: 8 }}>
            <Text>{t('sfile.leave.hint')}</Text>
            <TextInput mode="outlined" label={t('sfile.leave.reason')} value={reason} onChangeText={setReason} maxLength={200} testID="leave-reason" />
            {openFees > 0 && canCancelFees ? (
              <Checkbox.Item
                label={t('sfile.leave.cancel_fees', { amount: formatXAF(openFees) })}
                status={cancelFees ? 'checked' : 'unchecked'}
                onPress={() => setCancelFees((v) => !v)}
                testID="leave-cancel-fees"
              />
            ) : null}
            {openFees > 0 && !cancelFees ? <HelperText type="info">{t('sfile.leave.fees_stay', { amount: formatXAF(openFees) })}</HelperText> : null}
            {error ? (
              <HelperText type="error" testID="leave-error">
                {error}
              </HelperText>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={busy} onPress={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button loading={busy} disabled={busy || reason.trim().length < 3} onPress={() => void confirm()} testID="leave-confirm">
              {t('sfile.leave.button')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}
