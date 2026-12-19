import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Chip, HelperText, List, Switch, Text, TextInput } from 'react-native-paper';

import { applyPreset, type PresetSuggestion, suggestPreset, type WizardAnswers } from '@/api/centreConfig';
import { useActive, useAuth } from '@/auth/AuthProvider';
import { Row, Screen } from '@/components/ui';
import { errorText } from '@/lib/errors';

type Choice<K extends keyof WizardAnswers> = { key: K; options: NonNullable<WizardAnswers[K]>[] };
const CHOICES: [Choice<'staff'>, Choice<'payment'>, Choice<'tests'>] = [
  { key: 'staff', options: ['owner_only', 'few', 'many'] },
  { key: 'payment', options: ['full', 'level', 'monthly', 'instalments', 'none'] },
  { key: 'tests', options: ['none', 'final', 'mid_final', 'weekly'] },
];
const SWITCHES = ['tutors', 'exam_prep', 'parents', 'owner_abroad'] as const;

/** Setup wizard: 8 plain questions → a suggested profile with its settings; everything stays editable afterwards. */
export default function SetupScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const { refresh } = useAuth();
  const [a, setA] = useState<WizardAnswers>({ students: undefined, sites: 1 });
  const [s, setS] = useState<PresetSuggestion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<boolean | null>(null);
  const set = <K extends keyof WizardAnswers>(k: K, v: WizardAnswers[K]) => {
    setS(null);
    setA((x) => ({ ...x, [k]: v }));
  };
  const act = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen testID="setup-screen">
      <Stack.Screen options={{ headerShown: true, title: t('setup.title') }} />
      <Text>{t('setup.intro')}</Text>
      <Row>
        <TextInput
          testID="setup-students"
          style={{ flex: 1 }}
          mode="outlined"
          label={t('setup.q.students')}
          keyboardType="number-pad"
          value={a.students != null ? String(a.students) : ''}
          onChangeText={(v) => set('students', v.trim() ? Number(v) || 0 : undefined)}
        />
        <TextInput
          testID="setup-sites"
          style={{ flex: 1 }}
          mode="outlined"
          label={t('setup.q.sites')}
          keyboardType="number-pad"
          value={a.sites != null ? String(a.sites) : ''}
          onChangeText={(v) => set('sites', v.trim() ? Number(v) || 1 : undefined)}
        />
      </Row>
      {CHOICES.map((c) => (
        <Card key={c.key} mode="outlined">
          <Card.Title title={t(`setup.q.${c.key}`)} />
          <Card.Content>
            <Row style={{ flexWrap: 'wrap', gap: 6 }}>
              {c.options.map((o) => (
                <Chip key={o} testID={`setup-${c.key}-${o}`} selected={a[c.key] === o} mode={a[c.key] === o ? 'flat' : 'outlined'} onPress={() => set(c.key, o as never)}>
                  {t(`setup.a.${c.key}.${o}`)}
                </Chip>
              ))}
            </Row>
          </Card.Content>
        </Card>
      ))}
      <TextInput testID="setup-book" mode="outlined" label={t('setup.q.book')} placeholder={t('setup.book_placeholder')} value={a.book ?? ''} onChangeText={(v) => set('book', v)} />
      {SWITCHES.map((k) => (
        <List.Item
          key={k}
          title={t(`setup.q.${k}`)}
          titleNumberOfLines={2}
          right={() => <Switch testID={`setup-${k}`} value={!!a[k]} onValueChange={(v) => set(k, v)} />}
        />
      ))}
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button
        mode="contained-tonal"
        icon="lightbulb-on-outline"
        testID="setup-suggest"
        loading={busy}
        disabled={busy}
        onPress={() => void act(async () => setS(await suggestPreset(a)))}
      >
        {t('setup.suggest')}
      </Button>
      {s ? (
        <Card mode="outlined" testID="setup-result">
          <Card.Title title={t('setup.result', { profile: t(`setup.profile.${s.preset}`) })} subtitle={t('setup.result_hint')} subtitleNumberOfLines={3} />
          <Card.Content>
            {(['fee_scheme', 'assessment_template', 'book_mode', 'parents', 'intake', 'use_tutors'] as const).map((k) => (
              <Text key={k} testID={`setup-cfg-${k}`}>
                {t(`settings.key.${k}`)}:{' '}
                {typeof s.config[k] === 'boolean' ? (s.config[k] ? t('common.yes') : t('common.no')) : s.config[k] != null ? t(`settings.opt.${k}.${String(s.config[k])}`) : t('settings.value_none')}
              </Text>
            ))}
          </Card.Content>
          <Card.Actions>
            <Button
              mode="contained"
              testID="setup-apply"
              loading={busy}
              disabled={busy || !centreId}
              onPress={() =>
                void act(async () => {
                  const { preset, ...rest } = s.config as Record<string, unknown> & { preset?: string };
                  void preset;
                  const r = await applyPreset(centreId!, s.preset, rest as never);
                  await refresh();
                  setDone(r.modules_applied);
                })
              }
            >
              {t('setup.apply')}
            </Button>
          </Card.Actions>
        </Card>
      ) : null}
      {done != null ? (
        <Card mode="contained" testID="setup-done">
          <Card.Title title={t('setup.done')} subtitle={done ? t('setup.modules_applied') : t('setup.modules_proposed')} subtitleNumberOfLines={3} />
          <Card.Actions>
            <Button testID="setup-to-settings" onPress={() => router.replace('/settings')}>
              {t('settings.title')}
            </Button>
          </Card.Actions>
        </Card>
      ) : null}
    </Screen>
  );
}
