import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText, SegmentedButtons, TextInput } from 'react-native-paper';

import { listClasses } from '@/api/classes';
import { createStudent } from '@/api/students';
import { useActive } from '@/auth/AuthProvider';
import { EmptyState, Screen } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { useAsync } from '@/lib/useAsync';
import { isIsoDate } from '@/lib/format';
import { levelLabel, withLevel } from '@/lib/levels';
import { errorText } from '@/lib/errors';
import { useRight } from '@/features/staff/useRights';
import { DateInput } from '@/components/DateInput';

export default function NewStudentScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const allowed = useRight('students');
  const classes = useAsync(() => listClasses(centreId!), [centreId], !!centreId);
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', date_of_birth: '', place_of_birth: '', gender: '', class_id: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const emailValid = !form.email.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim());
  const phoneDigits = form.phone.replace(/\D/g, '');
  // local numbers have 9 digits (+237 is shown in front); a number typed with + is international
  const phoneValid = !phoneDigits || (form.phone.trim().startsWith('+') ? phoneDigits.length >= 8 && phoneDigits.length <= 15 : phoneDigits.length === 9 || (phoneDigits.startsWith('237') && phoneDigits.length === 12));
  const dobValid = !form.date_of_birth || (isIsoDate(form.date_of_birth) && form.date_of_birth <= new Date().toISOString().slice(0, 10));

  const submit = async () => {
    if (!centreId) return;
    setBusy(true);
    setError(null);
    try {
      const id = await createStudent(centreId, form);
      router.replace(`/student/${id}`);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  if (!allowed) {
    return (
      <Screen>
        <Stack.Screen options={{ headerShown: true, title: t('students.new') }} />
        <EmptyState icon="lock-outline" title={t('errors.right_missing')} />
      </Screen>
    );
  }
  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, title: t('students.new') }} />
      <TextInput testID="student-name" mode="outlined" label={`${t('students.full_name')} *`} value={form.full_name} onChangeText={set('full_name')} />
      <TextInput testID="student-phone" mode="outlined" label={t('common.phone')} value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" left={<TextInput.Affix text="+237" />} error={!phoneValid} />
      {!phoneValid ? <HelperText type="error">{t('errors.phone')}</HelperText> : null}
      <TextInput mode="outlined" label={t('common.email')} value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" error={!emailValid} />
      {!emailValid ? <HelperText type="error">{t('errors.email')}</HelperText> : null}
      <DateInput mode="outlined" label={t('students.dob')} value={form.date_of_birth} onChangeText={set('date_of_birth')} error={!dobValid} />
      {!dobValid ? <HelperText type="error">{t('errors.date')}</HelperText> : null}
      <TextInput mode="outlined" label={t('students.pob')} value={form.place_of_birth} onChangeText={set('place_of_birth')} />
      <SegmentedButtons
        value={form.gender}
        onValueChange={set('gender')}
        buttons={[
          { value: 'f', label: 'F' },
          { value: 'm', label: 'M' },
        ]}
      />
      <Picker
        testID="student-class"
        label={t('students.class_optional')}
        value={form.class_id}
        onChange={set('class_id')}
        options={(classes.data ?? []).map((c) => ({ value: c.id, label: withLevel(levelLabel(t, c.level), c.name) }))}
      />
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button testID="student-save" mode="contained" onPress={() => void submit()} loading={busy} disabled={busy || form.full_name.trim().length < 2 || !dobValid || !emailValid || !phoneValid}>
        {t('common.save')}
      </Button>
    </Screen>
  );
}
