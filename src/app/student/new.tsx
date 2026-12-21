import { router, Stack } from 'expo-router';
import React, { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { listLevels } from '@/api/classes';
import { centreLanguages } from '@/api/languages';
import { addToWaitlist, defaultChoice, intakeRegister, registerOptions, WAITLIST } from '@/api/intakes';
import { createStudent } from '@/api/students';
import { inviteGuardian, type Relation } from '@/api/parents';
import { addPriorCertificate, detailsEmpty, detailsValid, EMPTY_DETAILS, type PriorCertificate, saveStudentDetails, type StudentDetails } from '@/api/studentFile';
import { useStudentStrings } from '@/i18n/student';
import { useActive, useModule, useSetting } from '@/auth/AuthProvider';
import { EmptyState, Loading, Panel, Screen } from '@/components/ui';
import { courseOptions } from '@/features/intakes/PromotionPanel';
import { Picker } from '@/features/common/Picker';
import { useAsync } from '@/lib/useAsync';
import { isIsoDate, normalizePhone } from '@/lib/format';
import { levelLabel } from '@/lib/levels';
import { errorText } from '@/lib/errors';
import { useRight } from '@/features/staff/useRights';
import { DateInput } from '@/components/DateInput';

// loaded on demand: keeps the first download small
const StudentDetailsForm = React.lazy(() => import('@/features/students/StudentDetailsForm'));

export default function NewStudentScreen() {
  const { t } = useTranslation();
  const strings = useStudentStrings();
  const { centreId } = useActive();
  const allowed = useRight('students');
  // level first, then a rentrée, a running course (late entry) or the waiting list of the level
  // language first when the centre teaches more than one (German, English …), else it is set
  const langs = useAsync(() => centreLanguages(centreId!), [centreId], !!centreId);
  const levels = useAsync(() => listLevels(centreId!), [centreId], !!centreId);
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', date_of_birth: '', place_of_birth: '', gender: '', language: '', level_id: '', class_id: '' });
  const offered = langs.data?.map((l) => l.code) ?? [];
  const language = form.language || (offered.length === 1 ? offered[0] : '');
  const levelsInLang = (levels.data ?? []).filter((l) => (l.language ?? 'de') === language);
  // registration needs the level when the centre has levels in that language
  const levelNeeded = !!language && levelsInLang.length > 0;
  const options = useAsync(() => registerOptions(centreId!, form.level_id), [centreId, form.level_id], !!centreId && !!form.level_id);
  const [done, setDone] = useState<{ id: string; text: string } | null>(null);
  // until the desk picks, the next open rentrée (or the waiting list when nothing is planned) is proposed
  const choice = !form.level_id || options.loading ? '' : form.class_id || defaultChoice(options.data);
  const [details, setDetails] = useState<StudentDetails>(EMPTY_DETAILS);
  const [certs, setCerts] = useState<PriorCertificate[]>([]);
  const parentsModule = useModule('parents');
  const parentsPolicy = useSetting<string>('parents', 'none');
  const parentsOn = parentsModule && parentsPolicy !== 'none';
  const [linkGuardian, setLinkGuardian] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const emailValid = !form.email.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim());
  const phoneDigits = form.phone.replace(/\D/g, '');
  // local numbers have 9 digits (+237 is shown in front); a number typed with + is international
  const phoneValid = !phoneDigits || (form.phone.trim().startsWith('+') ? phoneDigits.length >= 8 && phoneDigits.length <= 15 : phoneDigits.length === 9 || (phoneDigits.startsWith('237') && phoneDigits.length === 12));
  const dobValid = !form.date_of_birth || (isIsoDate(form.date_of_birth) && form.date_of_birth <= new Date().toISOString().slice(0, 10));

  const missing = [
    form.full_name.trim().length < 2 ? t('students.full_name') : null,
    !phoneDigits ? t('common.phone') : null,
    !form.date_of_birth ? t('students.dob').split(' (')[0] : null,
    !form.gender ? t('sdetails.gender') : null,
    levelNeeded && !form.level_id ? t('common.level') : null,
  ].filter(Boolean) as string[];

  const submit = async () => {
    if (!centreId) return;
    setBusy(true);
    setError(null);
    try {
      const { language: _language, ...data } = form;
      const id = await createStudent(centreId, { ...data, class_id: undefined });
      const level = levels.data?.find((l) => l.id === form.level_id);
      // optional details: the student exists already, so a failure here names what is missing and opens the file
      try {
        const link = parentsOn && linkGuardian && details.contact_name.trim() && details.contact_phone.trim() && ['mother', 'father', 'guardian', 'other'].includes(details.contact_relation || 'guardian');
        if (link) {
          await inviteGuardian(centreId, id, {
            fullName: details.contact_name,
            phone: normalizePhone(details.contact_phone),
            relation: (details.contact_relation || 'guardian') as Relation,
            seesFinance: true,
          });
        }
        const rest = link ? { ...details, contact_name: '', contact_phone: '', contact_relation: '' } : details;
        if (!detailsEmpty(rest)) await saveStudentDetails(centreId, id, rest);
        for (const c of certs) await addPriorCertificate(centreId, id, c);
      } catch (e) {
        return setDone({ id, text: t('sdetails.saved_partly', { error: errorText(t, e) }) });
      }
      if (form.level_id && choice === WAITLIST) {
        await addToWaitlist(centreId, form.level_id, { studentId: id });
        return setDone({ id, text: t('reg.done_list', { level: levelLabel(t, level) }) });
      }
      if (choice) {
        const r = await intakeRegister(choice, id);
        if (r.waitlisted) return setDone({ id, text: t('intake.waitlisted', { position: r.position }) });
      }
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
  if (!strings) return <Loading />;
  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, title: t('students.new') }} />
      <Panel title={t('sdetails.identity')} icon="card-account-details-outline" testID="new-identity">
      <Text variant="bodySmall" style={{ color: '#64748B' }}>
        {t('sdetails.required_hint')}
      </Text>
      <TextInput testID="student-name" mode="outlined" label={`${t('students.full_name')} *`} value={form.full_name} onChangeText={set('full_name')} />
      <TextInput testID="student-phone" mode="outlined" label={`${t('common.phone')} *`} value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" left={<TextInput.Affix text="+237" />} error={!phoneValid} />
      {!phoneValid ? <HelperText type="error">{t('errors.phone')}</HelperText> : null}
      <TextInput mode="outlined" label={t('common.email')} value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" error={!emailValid} />
      {!emailValid ? <HelperText type="error">{t('errors.email')}</HelperText> : null}
      <DateInput mode="outlined" testID="student-dob" label={`${t('students.dob')} *`} value={form.date_of_birth} onChangeText={set('date_of_birth')} error={!dobValid} />
      {!dobValid ? <HelperText type="error">{t('errors.date')}</HelperText> : null}
      <TextInput mode="outlined" label={t('students.pob')} value={form.place_of_birth} onChangeText={set('place_of_birth')} />
      <SegmentedButtons
        value={form.gender}
        onValueChange={set('gender')}
        buttons={[
          { value: 'f', label: t('sdetails.female'), testID: 'student-gender-f' },
          { value: 'm', label: t('sdetails.male'), testID: 'student-gender-m' },
        ]}
      />
      </Panel>
      <Panel title={t('reg.title')} icon="school-outline" testID="new-registration">
      {levels.error ? <HelperText type="error">{errorText(t, levels.error)}</HelperText> : null}
      {offered.length > 1 ? (
        <Picker
          testID="student-language"
          label={t('reg.language')}
          value={language}
          onChange={(v) => setForm((f) => ({ ...f, language: v, level_id: '', class_id: '' }))}
          options={offered.map((c) => ({ value: c, label: t(`languages.${c}`, { defaultValue: c }) }))}
        />
      ) : null}
      {!language ? null : levels.data && !levelsInLang.length ? (
        <HelperText type="info" testID="student-no-levels">
          {t('reg.no_levels')}
        </HelperText>
      ) : (
        <Picker
          testID="student-level"
          label={t('common.level')}
          value={form.level_id}
          onChange={(v) => setForm((f) => ({ ...f, level_id: v, class_id: '' }))}
          options={levelsInLang.map((l) => ({ value: l.id, label: `${levelLabel(t, l)} · ${l.name}` }))}
        />
      )}
      {form.level_id ? (
        <>
          <Picker
            testID="student-class"
            label={t('reg.course')}
            value={choice}
            onChange={set('class_id')}
            options={[
              ...courseOptions(t, options.data),
              { value: WAITLIST, label: t('reg.waitlist', { level: levelLabel(t, levels.data?.find((l) => l.id === form.level_id)), count: options.data?.waiting ?? 0 }) },
            ]}
          />
          {options.data && !options.data.upcoming.length && !options.data.running.length ? (
            <HelperText type="info" testID="student-no-course">
              {t('reg.no_course')}
            </HelperText>
          ) : null}
          {options.data?.running.some((r) => r.id === choice) ? <HelperText type="info">{t('reg.late_hint')}</HelperText> : null}
        </>
      ) : (
        <HelperText type="info" testID="student-level-hint">
          {t(language ? 'reg.level_hint' : 'reg.language_hint')}
        </HelperText>
      )}
      </Panel>
      <Text variant="titleMedium" style={{ fontWeight: '700', marginTop: 8 }}>
        {t('sdetails.optional_title')}
      </Text>
      <Suspense fallback={<Loading />}>
        <StudentDetailsForm value={details} onChange={setDetails} certs={certs} onCertsChange={setCerts} guardianLink={parentsOn ? { value: linkGuardian, onChange: setLinkGuardian } : undefined} />
      </Suspense>
      {done ? (
        <>
          <Text variant="bodyMedium" style={{ color: '#1B7F3B', fontWeight: '600' }} testID="student-registered">
            {done.text}
          </Text>
          <Button mode="outlined" testID="student-open" onPress={() => router.replace(`/student/${done.id}`)}>
            {t('reg.open_student')}
          </Button>
        </>
      ) : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
      {missing.length && !done ? (
        <HelperText type="info" testID="student-missing">
          {t('sdetails.missing', { list: missing.join(', ') })}
        </HelperText>
      ) : null}
      <Button testID="student-save" mode="contained" onPress={() => void submit()} loading={busy} disabled={busy || !!done || (!!form.level_id && options.loading) || (levelNeeded && !form.level_id) || (offered.length > 1 && !language) || form.full_name.trim().length < 2 || !dobValid || !emailValid || !phoneValid || !detailsValid(details, certs) || !phoneDigits || !form.date_of_birth || !form.gender}>
        {t('common.save')}
      </Button>
    </Screen>
  );
}
