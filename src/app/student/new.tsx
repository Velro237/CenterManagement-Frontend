import { Link, router, Stack } from 'expo-router';
import React, { Suspense, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { listLevels } from '@/api/classes';
import { centreLanguages } from '@/api/languages';
import { addToWaitlist, defaultChoice, intakeRegister, registerOptions, WAITLIST } from '@/api/intakes';
import { createStudent } from '@/api/students';
import { uploadStudentDocument, type StudentDocument } from '@/api/studentDocuments';
import { RegistrationDocuments } from '@/features/students/RegistrationDocuments';
import { supabase } from '@/lib/supabase';
import { inviteGuardian, type Relation } from '@/api/parents';
import { addPriorCertificate, detailsEmpty, detailsValid, EMPTY_DETAILS, type PriorCertificate, saveStudentDetails, type StudentDetails } from '@/api/studentFile';
import { useStudentStrings } from '@/i18n/student';
import { useActive, useModule, useSetting } from '@/auth/AuthProvider';
import { EmptyState, Loading, Panel, Screen } from '@/components/ui';
import { courseOptions } from '@/features/intakes/PromotionPanel';
import { Picker } from '@/features/common/Picker';
import { useAsync } from '@/lib/useAsync';
import { LimitNotice } from '@/features/common/LimitNotice';
import { isoDate, isIsoDate, normalizePhone } from '@/lib/format';
import { levelLabel } from '@/lib/levels';
import { errorText } from '@/lib/errors';
import { useRight, useRightStatus } from '@/features/staff/useRights';
import { DateInput } from '@/components/DateInput';

// loaded on demand: keeps the first download small
const ClassForm = React.lazy(() => import('@/features/classes/ClassForm'));
const StudentDetailsForm = React.lazy(() => import('@/features/students/StudentDetailsForm'));

export default function NewStudentScreen() {
  const { centreId } = useActive();
  return <StudentRegistration key={centreId} />;
}

function StudentRegistration() {
  const { t } = useTranslation();
  const strings = useStudentStrings();
  const { centreId, role } = useActive();
  const canPlan = useRight('classes');
  const studentRight = useRightStatus('students');
  const allowed = (role === 'owner' || role === 'front_desk') && studentRight;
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
  const options = useAsync(async () => ({
    levelId: form.level_id,
    courses: await registerOptions(centreId!, form.level_id),
  }), [centreId, form.level_id], !!centreId && !!form.level_id);
  const courses = options.data?.levelId === form.level_id ? options.data?.courses : undefined;
  const [planning, setPlanning] = useState(false);
  const selectedLevel = levelsInLang.find((level) => level.id === form.level_id);
  const courseLoading = !!form.level_id && (options.loading || (!courses && !options.error));
  const [done, setDone] = useState<{ id: string; text: string; warnings: string[] } | null>(null);
  // until the desk picks, the next open rentrée (or the waiting list when nothing is planned) is proposed
  const choice = !form.level_id || courseLoading ? '' : form.class_id || defaultChoice(courses);
  const [details, setDetails] = useState<StudentDetails>(EMPTY_DETAILS);
  const [certs, setCerts] = useState<PriorCertificate[]>([]);
  const parentsModule = useModule('parents');
  const parentsPolicy = useSetting<string>('parents', 'none');
  const parentsOn = parentsModule && parentsPolicy !== 'none';
  const [linkGuardian, setLinkGuardian] = useState(true);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [files, setFiles] = useState<StudentDocument[]>([]);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const emailValid = !form.email.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim());
  const phoneDigits = form.phone.replace(/\D/g, '');
  // local numbers have 9 digits (+237 is shown in front); a number typed with + is international
  const phoneValid = !phoneDigits || (form.phone.trim().startsWith('+') ? phoneDigits.length >= 8 && phoneDigits.length <= 15 : phoneDigits.length === 9 || (phoneDigits.startsWith('237') && phoneDigits.length === 12));
  const dobValid = !form.date_of_birth || (isIsoDate(form.date_of_birth) && form.date_of_birth <= isoDate());

  const cataloguePending = !langs.data || !levels.data;
  const missing = [
    offered.length > 1 && !language ? t('reg.language') : null,
    form.full_name.trim().length < 2 ? t('students.full_name') : null,
    !phoneDigits ? t('common.phone') : null,
    !form.date_of_birth ? t('students.dob').split(' (')[0] : null,
    !form.gender ? t('sdetails.gender') : null,
    levelNeeded && !form.level_id ? t('common.level') : null,
  ].filter(Boolean) as string[];

  async function saveDocuments(centre: string, id: string) {
    const remaining: StudentDocument[] = [];
    const failures: string[] = [];
    for (const document of files) {
      try {
        await uploadStudentDocument(centre, id, document);
      } catch (e) {
        remaining.push(document);
        failures.push(document.file.name + ' · ' + errorText(t, e));
      }
    }
    setFiles(remaining);
    setUploadErrors(failures);
    return failures.length > 0;
  }

  async function retryDocuments() {
    if (!centreId || !done || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      await saveDocuments(centreId, done.id);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  const submit = async () => {
    if (!allowed || cataloguePending || !centreId || done || saving.current || planning || courseLoading || (form.level_id && options.error)) return;
    saving.current = true;
    setBusy(true);
    setError(null);
    try {
      const id = await createStudent(centreId, {
        full_name: form.full_name.trim(),
        phone: form.phone,
        email: form.email.trim(),
        date_of_birth: form.date_of_birth,
        place_of_birth: form.place_of_birth,
        gender: form.gender,
      });
      if (typeof id !== 'string' || !id) throw new Error(t('sdetails.registration_missing_id'));
      const { data: saved, error: identityError } = await supabase.from('profiles')
        .select('full_name, date_of_birth').eq('id', id).single();
      if (identityError || !saved) throw new Error(t('sdetails.registration_verify_failed'));
      const normalizedName = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();
      if (normalizedName(saved.full_name) !== normalizedName(form.full_name)
        || (saved.date_of_birth && saved.date_of_birth !== form.date_of_birth)) {
        throw new Error(t('sdetails.registration_contact_conflict'));
      }

      const warnings: string[] = [];
      let message = '';
      // Identity is saved already. Each remaining step can report its own failure.
      try {
        const level = levels.data?.find((l) => l.id === form.level_id);
        if (form.level_id && choice === WAITLIST) {
          await addToWaitlist(centreId, form.level_id, { studentId: id });
          message = t('reg.done_list', { level: levelLabel(t, level) });
        } else if (choice) {
          const result = await intakeRegister(choice, id);
          if (result.waitlisted) message = t('intake.waitlisted', { position: result.position });
        }
      } catch (e) {
        warnings.push(t('sdetails.registration_course_failed') + ' · ' + errorText(t, e));
      }
      try {
        const relation = details.contact_relation || 'guardian';
        const link = parentsOn && linkGuardian && details.contact_name.trim() && details.contact_phone.trim()
          && ['mother', 'father', 'guardian', 'other'].includes(relation);
        if (link) {
          await inviteGuardian(centreId, id, {
            fullName: details.contact_name,
            phone: normalizePhone(details.contact_phone),
            relation: relation as Relation,
            seesFinance: true,
          });
        }
        const rest = link ? { ...details, contact_name: '', contact_phone: '', contact_relation: '' } : details;
        if (!detailsEmpty(rest)) await saveStudentDetails(centreId, id, rest);
        for (const cert of certs) await addPriorCertificate(centreId, id, cert);
      } catch (e) {
        warnings.push(t('sdetails.registration_details_failed') + ' · ' + errorText(t, e));
      }
      const uploadFailed = await saveDocuments(centreId, id);
      if (message || warnings.length || uploadFailed) {
        setDone({ id, text: message, warnings });
      } else {
        router.replace({ pathname: '/student/[id]', params: { id } });
      }
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  if (allowed === null) return <Loading />;
  if (!allowed) {
    return (
      <Screen>
        <Stack.Screen options={{ headerShown: true, title: t('students.new') }} />
        <EmptyState icon="lock-outline" title={t('errors.right_missing')} />
      </Screen>
    );
  }
  if (!strings) return <Loading />;
  if (planning && canPlan && centreId && selectedLevel) {
    return (
      <Screen key="planner" testID="registration-intake-planner">
        <Stack.Screen options={{ headerShown: true, title: t('intake.plan_title'), headerBackVisible: false }} />
        <Suspense fallback={<Loading />}>
          <ClassForm
            intake
            fixedLevel={selectedLevel}
            onCancel={() => setPlanning(false)}
            onSaved={(id) => {
              setForm((draft) => ({ ...draft, class_id: id }));
              void options.reload();
              setPlanning(false);
            }}
          />
        </Suspense>
      </Screen>
    );
  }
  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, title: t('students.new') }} />
      <LimitNotice limits={['max_students']} />
      <Panel title={t('sdetails.identity')} icon="card-account-details-outline" testID="new-identity">
      <Text variant="bodySmall" style={{ color: '#64748B' }}>
        {t('sdetails.required_hint')}
      </Text>
      <TextInput testID="student-name" mode="outlined" autoComplete="off" label={`${t('students.full_name')} *`} value={form.full_name} onChangeText={set('full_name')} />
      <TextInput testID="student-phone" mode="outlined" autoComplete="off" label={`${t('common.phone')} *`} value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" left={<TextInput.Affix text="+237" />} error={!phoneValid} />
      {!phoneValid ? <HelperText type="error">{t('errors.phone')}</HelperText> : null}
      <TextInput testID="student-email" mode="outlined" autoComplete="off" label={t('common.email')} value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" error={!emailValid} />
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
      {[langs, levels].map((state, index) => state.error ? (
        <React.Fragment key={index}>
          <HelperText type="error">{errorText(t, state.error)}</HelperText>
          <Button compact onPress={() => void state.reload()}>{t('common.retry')}</Button>
        </React.Fragment>
      ) : null)}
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
      {options.error && form.level_id && (
        <>
          <HelperText type="error">{errorText(t, options.error)}</HelperText>
          <Button compact onPress={() => void options.reload()}>{t('common.retry')}</Button>
        </>
      )}
      {form.level_id ? (
        <>
          <Picker
            testID="student-class"
            label={t('reg.course')}
            value={choice}
            onChange={set('class_id')}
            action={canPlan && selectedLevel && !busy && !done ? {
              label: t('reg.create_intake'), icon: 'calendar-plus', testID: 'registration-add-intake',
              onPress: () => setPlanning(true),
            } : undefined}
            options={[
              ...courseOptions(t, courses),
              { value: WAITLIST, label: t('reg.waitlist', { level: levelLabel(t, levels.data?.find((l) => l.id === form.level_id)), count: courses?.waiting ?? 0 }) },
            ]}
          />
          {courses && !courses.upcoming.length && !courses.running.length ? (
            <HelperText type="info" testID="student-no-course">
              {t('reg.no_course')}
            </HelperText>
          ) : null}
          {courses?.running.some((r) => r.id === choice) ? <HelperText type="info">{t('reg.late_hint')}</HelperText> : null}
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
      {(!done || files.length > 0) && <RegistrationDocuments files={files} onChange={setFiles} disabled={busy || !!done} />}
      {done ? (
        <>
          <Text variant="bodyMedium" style={{ color: '#1B7F3B', fontWeight: '600' }} testID="student-registered">
            {done.text || t(done.warnings.length || uploadErrors.length ? 'sdetails.registration_partial' : 'sdetails.registration_saved')}
          </Text>
          {done.warnings.map((warning) => <HelperText type="info" key={warning}>{warning}</HelperText>)}
          {uploadErrors.map((failure) => <HelperText type="error" key={failure}>
            {t('sdetails.registration_upload_failed')} · {failure}
          </HelperText>)}
          {!!files.length && <Button mode="outlined" testID="registration-doc-retry" disabled={busy} loading={busy} onPress={() => void retryDocuments()}>
            {t('sdetails.registration_retry_upload')}
          </Button>}
          <Link href={{ pathname: '/student/[id]', params: { id: done.id } }} replace asChild>
            <Button mode="contained" testID="student-open" disabled={busy}>{t('reg.open_student')}</Button>
          </Link>
        </>
      ) : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
      {missing.length && !done ? (
        <HelperText type="info" testID="student-missing">
          {t('sdetails.missing', { list: missing.join(', ') })}
        </HelperText>
      ) : null}
      {!done && <Button testID="student-save" mode="contained" onPress={() => void submit()} loading={busy} disabled={busy || cataloguePending || (!!form.level_id && (courseLoading || !!options.error)) || (levelNeeded && !form.level_id) || (offered.length > 1 && !language) || form.full_name.trim().length < 2 || !dobValid || !emailValid || !phoneValid || !detailsValid(details, certs) || !phoneDigits || !form.date_of_birth || !form.gender}>
        {t('common.save')}
      </Button>}
    </Screen>
  );
}
