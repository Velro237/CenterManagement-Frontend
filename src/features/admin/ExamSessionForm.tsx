import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText, TextInput } from 'react-native-paper';

import { LEVELS, PROVIDER_LABELS, PROVIDERS, providerLevels, type ExamPayload } from '@/api/exams';
import { Picker } from '@/features/common/Picker';
import { errorText } from '@/lib/errors';
import { isIsoDate } from '@/lib/format';
import { DateInput } from '@/components/DateInput';


/** Validation shared with tests; returns an i18n key or null. */
export function validateExamSession(p: ExamPayload): string | null {
  if (!p.city.trim()) return 'admin.errors.city';
  if (!isIsoDate(p.exam_date)) return 'admin.errors.date';
  for (const d of [p.registration_start, p.registration_end]) if (d && !isIsoDate(d)) return 'admin.errors.date';
  if (p.registration_start && p.registration_end && p.registration_start > p.registration_end) return 'admin.errors.reg_order';
  if (p.registration_end && p.registration_end > p.exam_date) return 'admin.errors.reg_after_exam';
  if (p.fee != null && (!Number.isInteger(p.fee) || p.fee < 0)) return 'admin.errors.fee';
  return null;
}

export function ExamSessionForm({ onSubmit }: { onSubmit: (p: ExamPayload & { source_url: string | null }) => Promise<void> }) {
  const { t } = useTranslation();
  const [provider, setProvider] = useState<string>('goethe');
  const [level, setLevel] = useState<string>('B1');
  const [city, setCity] = useState('Yaoundé');
  const [venue, setVenue] = useState('');
  const [examDate, setExamDate] = useState('');
  const [regStart, setRegStart] = useState('');
  const [regEnd, setRegEnd] = useState('');
  const [fee, setFee] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const cefr = (LEVELS as readonly string[]).includes(level);
    const p: ExamPayload = {
      provider,
      level: cefr ? level : '',
      level_key: cefr ? null : level,
      city: city.trim(),
      venue: venue.trim() || null,
      exam_date: examDate.trim(),
      registration_start: regStart.trim() || null,
      registration_end: regEnd.trim() || null,
      fee: fee.trim() ? Number(fee.replace(/\s/g, '')) : null,
      currency: 'XAF',
    };
    const err = validateExamSession(p);
    if (err) {
      setError(t(err));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ ...p, source_url: url.trim() || null });
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Picker
        label={t('exams.provider')}
        value={provider}
        onChange={(v) => {
          setProvider(v);
          if (!providerLevels(v).includes(level)) setLevel(providerLevels(v)[0]);
        }}
        options={PROVIDERS.map((v) => ({ value: v, label: PROVIDER_LABELS[v] }))} testID="es-provider" />
      <Picker label={t('common.level')} value={level} onChange={setLevel} options={providerLevels(provider).map((v) => ({ value: v, label: v }))} testID="es-level" />
      <TextInput mode="outlined" label={t('exams.city')} value={city} onChangeText={setCity} testID="es-city" />
      <TextInput mode="outlined" label={t('admin.field.venue')} value={venue} onChangeText={setVenue} testID="es-venue" />
      <DateInput mode="outlined" label={`${t('admin.field.exam_date')} (${t('common.date_dmy')})`} value={examDate} onChangeText={setExamDate} testID="es-exam-date" />
      <DateInput mode="outlined" label={`${t('admin.field.registration_start')} (${t('common.date_dmy')})`} value={regStart} onChangeText={setRegStart} testID="es-reg-start" />
      <DateInput mode="outlined" label={`${t('admin.field.registration_end')} (${t('common.date_dmy')})`} value={regEnd} onChangeText={setRegEnd} testID="es-reg-end" />
      <TextInput mode="outlined" label={`${t('admin.field.fee')} (FCFA)`} keyboardType="number-pad" value={fee} onChangeText={setFee} testID="es-fee" />
      <TextInput mode="outlined" label={t('admin.source_url')} value={url} onChangeText={setUrl} testID="es-url" autoCapitalize="none" />
      {error ? <HelperText type="error" testID="es-error">{error}</HelperText> : null}
      <Button mode="contained" icon="content-save" onPress={submit} loading={busy} disabled={busy} testID="es-save">
        {t('common.save')}
      </Button>
    </>
  );
}
