import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText, TextInput } from 'react-native-paper';

import { createCentre, listAdminCentres, type NewCentre } from '@/api/admin';
import { sendLoginLink } from '@/api/teaching';
import { Screen, SectionTitle } from '@/components/ui';
import { LanguageChips } from '@/features/platform/CentreLanguages';
import { useAction } from '@/features/platform/useAction';
import { EMAIL_LOGIN } from '@/config';
import { errorText } from '@/lib/errors';

export default function NewCentreScreen() {
  const { t } = useTranslation();
  const [f, setF] = useState<Required<Omit<NewCentre, 'languages'>>>({ name: '', city: '', owner_name: '', owner_phone: '', owner_email: '', phone: '', email: '', address: '' });
  const set = (k: Exclude<keyof NewCentre, 'languages'>) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const [languages, setLanguages] = useState<string[]>(['de']);
  const { busy, error, run } = useAction();
  const valid = f.name.trim().length >= 2 && f.city.trim() !== '' && f.owner_name.trim() !== '' && (f.owner_phone.trim() !== '' || f.owner_email.trim() !== '') && languages.length > 0;
  return (
    <Screen testID="new-centre-screen">
      <Stack.Screen options={{ headerShown: true, title: t('platform.new_centre') }} />
      <TextInput testID="centre-name" mode="outlined" label={`${t('common.name')} *`} value={f.name} onChangeText={set('name')} />
      <TextInput testID="centre-city" mode="outlined" label={`${t('platform.city')} *`} value={f.city} onChangeText={set('city')} />
      <TextInput mode="outlined" label={t('common.phone')} value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
      <TextInput mode="outlined" label={t('common.email')} value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <TextInput mode="outlined" label={t('platform.address')} value={f.address} onChangeText={set('address')} />
      <SectionTitle>{t('platform.languages')}</SectionTitle>
      <LanguageChips value={languages} onChange={setLanguages} testID="new-centre-lang" />
      <HelperText type={languages.length ? 'info' : 'error'}>{languages.length ? t('platform.languages_hint') : t('errors.language_required')}</HelperText>
      <SectionTitle>{t('platform.first_owner')}</SectionTitle>
      <TextInput testID="owner-name" mode="outlined" label={`${t('common.name')} *`} value={f.owner_name} onChangeText={set('owner_name')} />
      <TextInput testID="owner-phone" mode="outlined" label={t('common.phone')} value={f.owner_phone} onChangeText={set('owner_phone')} keyboardType="phone-pad" left={<TextInput.Affix text="+237" />} />
      <TextInput testID="owner-email" mode="outlined" label={t('common.email')} value={f.owner_email} onChangeText={set('owner_email')} keyboardType="email-address" autoCapitalize="none" />
      <HelperText type="info">{t('platform.owner_hint')}</HelperText>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button
        testID="centre-save"
        mode="contained"
        loading={busy}
        disabled={busy || !valid}
        onPress={async () => {
          const id = await run(() => createCentre({ ...f, languages }));
          if (!id) return;
          // with login e-mails on, the first owner gets the invitation at once (link to set the password)
          let info: string | undefined;
          const email = f.owner_email.trim().toLowerCase();
          // without login e-mails the owners card on the next screen offers "Create login" (start password)
          if (EMAIL_LOGIN && email) {
            try {
              const owner = (await listAdminCentres()).find((x) => x.id === id)?.owners.find((o) => o.email?.toLowerCase() === email);
              if (owner) {
                const r = await sendLoginLink(owner.membership_id);
                info = t(r.sent === 'invite' ? 'staff.link_sent' : 'staff.reset_sent', { email: r.email });
              }
            } catch (e) {
              info = t('staff.link_failed', { error: errorText(t, e) });
            }
          }
          router.replace({ pathname: '/platform/centre/[id]', params: info ? { id, info } : { id } });
        }}
      >
        {t('common.save')}
      </Button>
    </Screen>
  );
}
