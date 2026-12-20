import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoginAccessButton } from '@/features/access/LoginAccess';
import { Button, Dialog, HelperText, List, Portal, Switch, Text, TextInput } from 'react-native-paper';

import {
  inviteGuardian,
  RELATIONS,
  type Relation,
  removeGuardianLink,
  setGuardianFinance,
  STATUS_COLORS,
  studentGuardians,
  validPhone,
} from '@/api/parents';
import { Row, SectionTitle, StatusChip } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

/** Staff: parents/guardians of a student. Renders nothing when the centre does not link parents. */
export function GuardiansSection({ centreId, studentId }: { centreId: string; studentId: string }) {
  const { t } = useTranslation();
  const state = useAsync(() => studentGuardians(centreId, studentId), [centreId, studentId]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ fullName: '', phone: '', relation: 'mother' as Relation, seesFinance: true });
  const [removing, setRemoving] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const d = state.data;
  if (!d || !d.enabled) return null;

  const run = async (fn: () => Promise<unknown>, after?: () => void) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      after?.();
      await state.reload();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  const canSave = form.fullName.trim().length > 1 && validPhone(form.phone);

  return (
    <>
      <SectionTitle
        right={
          <Button compact icon="account-plus-outline" testID="guardian-add" onPress={() => setOpen(true)}>
            {t('parents.add')}
          </Button>
        }
      >
        {t('parents.guardians')}
      </SectionTitle>
      {d.guardians.length === 0 ? <Text testID="guardians-empty">{t('parents.none_linked')}</Text> : null}
      {d.guardians.map((g) => (
        <List.Item
          key={g.link_id}
          testID={`guardian-${g.link_id}`}
          title={`${g.full_name} · ${t(`parents.relation.${g.relation}`)}`}
          description={[g.phone, g.has_login ? t('parents.has_login') : t('parents.no_login')].filter(Boolean).join(' · ')}
          left={(p) => <List.Icon {...p} icon="account-child-outline" />}
          right={() => (
            <Row>
              <StatusChip label={t(`parents.status.${g.status}`)} color={STATUS_COLORS[g.status]} />
              {g.status === 'active' && g.phone ? (
                <LoginAccessButton profileId={g.guardian_id} centreId={centreId} name={g.full_name} phone={g.phone} hasLogin={g.has_login} onDone={() => void state.reload()} testID={`guardian-access-${g.link_id}`} />
              ) : null}
              {g.status === 'active' || g.status === 'pending_consent' ? (
                <>
                  <Switch
                    testID={`guardian-finance-${g.link_id}`}
                    accessibilityLabel={t('parents.sees_finance')}
                    value={g.sees_finance}
                    onValueChange={(v) => run(() => setGuardianFinance(g.link_id, v))}
                  />
                  <Button compact testID={`guardian-remove-${g.link_id}`} onPress={() => setRemoving(g.link_id)}>
                    {t('common.delete')}
                  </Button>
                </>
              ) : null}
            </Row>
          )}
        />
      ))}
      {info ? <HelperText type="info" testID="guardian-info">{info}</HelperText> : null}
      {error && !open && !removing ? <HelperText type="error">{error}</HelperText> : null}

      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)}>
          <Dialog.Title>{t('parents.add')}</Dialog.Title>
          <Dialog.Content>
            <TextInput testID="guardian-name" label={t('common.name')} value={form.fullName} onChangeText={(v) => setForm({ ...form, fullName: v })} />
            <TextInput testID="guardian-phone" label={t('common.phone')} keyboardType="phone-pad" value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} />
            <Picker
              testID="guardian-relation"
              label={t('parents.relation_label')}
              value={form.relation}
              options={RELATIONS.map((r) => ({ value: r, label: t(`parents.relation.${r}`) }))}
              onChange={(v) => setForm({ ...form, relation: v })}
            />
            <Row>
              <Text style={{ flex: 1 }}>{t('parents.sees_finance')}</Text>
              <Switch testID="guardian-sees-finance" value={form.seesFinance} onValueChange={(v) => setForm({ ...form, seesFinance: v })} />
            </Row>
            {d.new_link_status === 'pending_consent' ? <HelperText type="info">{t('parents.consent_needed')}</HelperText> : null}
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button
              testID="guardian-save"
              disabled={!canSave || busy}
              loading={busy}
              onPress={() =>
                run(
                  async () => {
                    const r = await inviteGuardian(centreId, studentId, form);
                    setInfo(r.status === 'active' ? t('parents.invited') : t('parents.waiting_consent'));
                  },
                  () => {
                    setOpen(false);
                    setForm({ fullName: '', phone: '', relation: 'mother', seesFinance: true });
                  },
                )
              }
            >
              {t('common.save')}
            </Button>
          </Dialog.Actions>
        </Dialog>
        <Dialog visible={!!removing} onDismiss={() => setRemoving(null)}>
          <Dialog.Title>{t('parents.remove_title')}</Dialog.Title>
          <Dialog.Content>
            <TextInput testID="guardian-remove-reason" label={t('parents.reason')} value={reason} onChangeText={setReason} />
            {error ? <HelperText type="error">{error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setRemoving(null)}>{t('common.cancel')}</Button>
            <Button
              testID="guardian-remove-confirm"
              disabled={reason.trim().length < 3 || busy}
              onPress={() =>
                run(
                  () => removeGuardianLink(removing!, reason.trim()),
                  () => {
                    setRemoving(null);
                    setReason('');
                  },
                )
              }
            >
              {t('common.confirm')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}
