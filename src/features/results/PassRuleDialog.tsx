import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import { MODULES, type PassCheck } from '@/api/teaching';
import { errorText } from '@/lib/errors';

/** "Passed" refused by the pass rule: what is missing; the centre owner may record an exception with a reason. */
export function PassRuleDialog({
  student,
  check,
  canOverride,
  onCancel,
  onOverride,
}: {
  student: string | null;
  check: PassCheck | null;
  canOverride: boolean;
  onCancel: () => void;
  onOverride: (reason: string) => Promise<void>;
}) {
  return (
    <Portal>
      <Dialog visible={!!check} onDismiss={onCancel} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }} testID="pass-rule-dialog">
        {check ? <Body key={student ?? ''} student={student} check={check} canOverride={canOverride} onCancel={onCancel} onOverride={onOverride} /> : null}
      </Dialog>
    </Portal>
  );
}

function Body({
  student,
  check,
  canOverride,
  onCancel,
  onOverride,
}: {
  student: string | null;
  check: PassCheck;
  canOverride: boolean;
  onCancel: () => void;
  onOverride: (reason: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const min = check.module_min;
  return (
    <>
      <Dialog.Title>{t('pass.not_met_title', { name: student ?? '' })}</Dialog.Title>
      <Dialog.Content style={{ gap: 4 }}>
        {check.no_grades ? (
          <Text testID="pass-no-grades">{t('pass.no_grades')}</Text>
        ) : (
          <Text testID="pass-total">
            {t('pass.total_line', { pct: check.total_pct != null ? Math.round(check.total_pct) : '–', mark: check.pass_mark })}
          </Text>
        )}
        {MODULES.map((m) =>
          check.modules?.[m] != null || check.missing?.includes(m) ? (
            <Text key={m} testID={`pass-module-${m}`} style={check.failing?.includes(m) || check.missing?.includes(m) ? { color: '#B3261E', fontWeight: '600' } : undefined}>
              {`• ${t(`certs.skill_${m}`)} : ${check.modules?.[m] != null ? `${Math.round(check.modules[m] as number)} %` : t('pass.missing')}${min != null ? ` (min. ${min} %)` : ''}`}
            </Text>
          ) : null,
        )}
        {canOverride ? (
          <>
            <TextInput
              mode="outlined"
              dense
              label={t('pass.reason')}
              value={reason}
              onChangeText={setReason}
              testID="pass-reason"
              style={{ marginTop: 12 }}
            />
            <HelperText type={error ? 'error' : 'info'}>{error ?? t('pass.reason_hint')}</HelperText>
          </>
        ) : (
          <HelperText type="info" testID="pass-owner-only">
            {t('pass.owner_only')}
          </HelperText>
        )}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onCancel} testID="pass-cancel">
          {canOverride ? t('common.cancel') : t('common.close')}
        </Button>
        {canOverride ? (
          <Button
            testID="pass-override"
            disabled={reason.trim().length < 5 || busy}
            onPress={async () => {
              setBusy(true);
              setError(null);
              try {
                await onOverride(reason.trim());
              } catch (e) {
                setError(errorText(t, e));
              } finally {
                setBusy(false);
              }
            }}
          >
            {t('pass.override')}
          </Button>
        ) : null}
      </Dialog.Actions>
    </>
  );
}
