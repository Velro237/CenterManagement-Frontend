import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { StyleSheet } from 'react-native';
import { Button, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import { contactPreview, type KnownPerson, type PersonInput, updatePerson } from '@/api/admin';
import { Row } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';

export const EMPTY_PERSON: PersonInput = { full_name: '', phone: '', email: '' };

/** Phone, e-mail and whether the person can sign in, for a list row. */
export function contactLine(t: TFunction, p: { phone?: string | null; email?: string | null; has_account?: boolean }): string {
  return [p.phone, p.email, p.has_account === false ? t('staff.no_account') : null].filter(Boolean).join(' · ');
}

/** Name, phone and e-mail of a person (new or known). */
export function PersonFields({ value, onChange, testID }: { value: PersonInput; onChange: (p: PersonInput) => void; testID: string }) {
  const { t } = useTranslation();
  const set = (k: keyof PersonInput) => (v: string) => onChange({ ...value, [k]: v });
  return (
    <>
      <TextInput mode="outlined" dense label={t('common.name')} value={value.full_name} onChangeText={set('full_name')} testID={`${testID}-name`} />
      <Row>
        <TextInput style={styles.field} mode="outlined" dense keyboardType="phone-pad" label={t('common.phone')} placeholder="+237 / +49 / +33 …" value={value.phone} onChangeText={set('phone')} testID={`${testID}-phone`} />
        <TextInput style={styles.field} mode="outlined" dense keyboardType="email-address" autoCapitalize="none" label={t('common.email')} value={value.email} onChangeText={set('email')} testID={`${testID}-email`} />
      </Row>
    </>
  );
}

/** Same name regardless of case, spaces and word order (as on the server). */
const nameKey = (s: string) => s.toLowerCase().split(/\s+/).filter(Boolean).sort().join(' ');

type Preview = (p: { phone?: string; email?: string }) => Promise<KnownPerson | null>;

/**
 * One phone number or e-mail is one person. When a typed contact belongs to somebody already, the user sees who it is
 * and decides; without a yes nothing is saved. `ask` returns the confirmed ids (undefined = new person) or null when declined.
 */
export function useKnownPeople(preview: Preview = contactPreview) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<{ person: KnownPerson; typed: string; answer: (yes: boolean) => void } | null>(null);
  const ask = async (people: (PersonInput | undefined)[]): Promise<(string | undefined)[] | null> => {
    const ids: (string | undefined)[] = [];
    for (const p of people) {
      const known = p && p.full_name.trim() && (p.phone?.trim() || p.email?.trim()) ? await preview(p) : null;
      if (known && !ids.includes(known.id)) {
        const yes = await new Promise<boolean>((answer) => setOpen({ person: known, typed: p!.full_name.trim(), answer }));
        setOpen(null);
        if (!yes) return null;
      }
      ids.push(known?.id);
    }
    return ids;
  };
  const known = open?.person;
  const dialog = (
    <Portal>
      <Dialog visible={!!open} onDismiss={() => open?.answer(false)} style={styles.dialog} testID="known-person">
        <Dialog.Title>{t('people.known_title')}</Dialog.Title>
        <Dialog.Content style={styles.gap}>
          <Text style={styles.strong}>{known?.full_name}</Text>
          {known && nameKey(known.full_name) !== nameKey(open.typed) ? <HelperText type="error" testID="known-person-other-name">{t('people.other_name', { typed: open.typed, name: known.full_name })}</HelperText> : null}
          <Text>{known ? contactLine(t, known) : ''}</Text>
          {known?.roles?.map((r, i) => <Text key={i}>{`• ${t(`roles.${r.role}`)}${r.centre_name ? ` · ${r.centre_name}` : ''}`}</Text>)}
          <HelperText type="info">{t('people.known_hint')}</HelperText>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => open?.answer(false)} testID="known-person-no">{t('common.cancel')}</Button>
          <Button mode="contained" onPress={() => open?.answer(true)} testID="known-person-yes">{t('people.known_use')}</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
  return { ask, dialog };
}

/** Correct the name, phone or e-mail of a person. */
export function EditPersonButton({
  person,
  centreId,
  onSaved,
  testID,
}: {
  person: { profile_id: string; name: string; phone: string | null; email: string | null };
  /** owners and network heads: the centre the person works in */
  centreId?: string;
  onSaved: () => void;
  testID: string;
}) {
  const { t } = useTranslation();
  const initial = { full_name: person.name, phone: person.phone ?? '', email: person.email ?? '' };
  const [f, setF] = useState<PersonInput | null>(null);
  const a = useAction();
  const patch = f ? Object.fromEntries((Object.keys(initial) as (keyof typeof initial)[]).filter((k) => (f[k] ?? '').trim() !== initial[k]).map((k) => [k, (f[k] ?? '').trim()])) : {};
  return (
    <>
      <Button compact icon="pencil" onPress={() => setF(initial)} testID={testID}>{t('common.edit')}</Button>
      <Portal>
        <Dialog visible={!!f} onDismiss={() => setF(null)} style={styles.dialog}>
          <Dialog.Title>{t('people.edit')}</Dialog.Title>
          <Dialog.Content style={styles.gap}>
            {f ? <PersonFields value={f} onChange={setF} testID="edit-person" /> : null}
            <HelperText type="info">{t('people.edit_hint')}</HelperText>
            {a.error ? <HelperText type="error" testID="edit-person-error">{a.error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setF(null)}>{t('common.cancel')}</Button>
            <Button
              mode="contained"
              loading={a.busy}
              disabled={a.busy || !f || f.full_name.trim().length < 2 || !(f.phone?.trim() || f.email?.trim()) || Object.keys(patch).length === 0}
              testID="edit-person-save"
              onPress={async () => {
                const ok = await a.run(async () => { await updatePerson(person.profile_id, patch, centreId); return true; });
                if (ok) { setF(null); onSaved(); }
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

/** A button that asks once before it acts; a refusal of the server stays visible under it. */
export function ConfirmButton({
  label,
  icon,
  title,
  text,
  onConfirm,
  testID,
  danger,
  disabled,
}: {
  label: string;
  icon: string;
  title?: string;
  text: string;
  onConfirm: () => Promise<unknown>;
  testID: string;
  danger?: boolean;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const a = useAction();
  return (
    <>
      <Button compact icon={icon} textColor={danger ? '#C62828' : undefined} loading={a.busy} disabled={disabled || a.busy} onPress={() => { a.setError(null); setOpen(true); }} testID={testID}>{label}</Button>
      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)} style={styles.dialog}>
          <Dialog.Title>{title ?? label}</Dialog.Title>
          <Dialog.Content>
            <Text>{text}</Text>
            {a.error ? <HelperText type="error" testID={`${testID}-error`}>{a.error}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button
              mode="contained"
              buttonColor={danger ? '#C62828' : undefined}
              disabled={a.busy}
              testID={`${testID}-confirm`}
              onPress={async () => { if (await a.run(async () => { await onConfirm(); return true; })) setOpen(false); }}
            >
              {label}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

const styles = StyleSheet.create({
  field: { flex: 1, minWidth: 180 },
  gap: { gap: 8 },
  strong: { fontWeight: '700' },
  dialog: { maxWidth: 520, width: '94%', alignSelf: 'center' },
});
