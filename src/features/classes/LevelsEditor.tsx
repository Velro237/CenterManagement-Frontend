import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, TextInput } from 'react-native-paper';

import { createLevel, getLevelCatalogue, listLevels, updateLevel } from '@/api/classes';
import { centreLanguages } from '@/api/languages';
import type { LevelRow } from '@/api/types';
import { AsyncView, Row } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { formatXAF } from '@/lib/format';
import { levelLabel } from '@/lib/levels';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

function LevelCard({ level, editable, onSaved }: { level: LevelRow; editable: boolean; onSaved: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState({
    price_course: String(level.price_course),
    price_book: String(level.price_book),
    price_exam: String(level.price_exam),
    price_app_pass: String(level.price_app_pass),
    duration_weeks: String(level.duration_weeks),
  });
  const [busy, setBusy] = useState(false);
  const field = (k: keyof typeof f, label: string) => (
    <TextInput dense mode="outlined" style={{ flex: 1, minWidth: 130 }} label={label} keyboardType="number-pad" value={f[k]} editable={editable} onChangeText={(v) => setF((x) => ({ ...x, [k]: v.replace(/\D/g, '') }))} />
  );
  return (
    <Card mode="outlined">
      <Card.Title title={`${levelLabel(t, level)} · ${level.name}`} subtitle={`${t('classes.price_course')} ${formatXAF(level.price_course)} · ${t('classes.price_app_pass')} ${formatXAF(level.price_app_pass)}`} />
      {editable ? (
        <Card.Content style={{ gap: 8 }}>
          <Row>
            {field('price_course', t('classes.price_course'))}
            {field('price_book', t('classes.price_book'))}
          </Row>
          <Row>
            {field('price_exam', t('classes.price_exam'))}
            {field('price_app_pass', t('classes.price_app_pass'))}
            {field('duration_weeks', t('classes.duration_weeks'))}
          </Row>
          <Button
            mode="contained-tonal"
            loading={busy}
            onPress={async () => {
              setBusy(true);
              try {
                await updateLevel(level.id, Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Number(v)])) as Partial<LevelRow>);
                onSaved();
              } finally {
                setBusy(false);
              }
            }}
          >
            {t('common.save')}
          </Button>
        </Card.Content>
      ) : null}
    </Card>
  );
}

/** Owner: add a level for any language (CEFR, HSK, JLPT, TOPIK or the centre's own levels). */
export function NewLevelForm({ centreId, onSaved }: { centreId: string; onSaved: () => void }) {
  const { t, i18n } = useTranslation();
  const cat = useAsync(() => getLevelCatalogue(), []);
  // only the languages the centre teaches (set by the platform)
  const offered = useAsync(() => centreLanguages(centreId), [centreId]);
  const [picked, setLanguage] = useState<string | null>(null);
  const language = picked ?? offered.data?.[0]?.code ?? 'de';
  const [scheme, setScheme] = useState<string | null>(null);
  const [key, setKey] = useState('');
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ui = (i18n.language || 'fr').slice(0, 2);
  const lang = cat.data?.languages.find((l) => l.code === language);
  const sch = scheme ?? lang?.default_scheme ?? 'cefr';
  const custom = cat.data?.schemes.find((s) => s.code === sch)?.custom ?? false;
  const items = (cat.data?.items ?? []).filter((i) => i.scheme === sch);
  const valid = key.trim().length > 0 && (!custom || name.trim().length > 0) && /^\d*$/.test(price);
  return (
    <Card mode="outlined" testID="new-level">
      <Card.Title title={t('classes.new_level')} subtitle={t('classes.new_level_hint')} subtitleNumberOfLines={2} />
      <Card.Content style={{ gap: 8 }}>
        <Row>
          <Picker
            testID="level-language"
            label={t('classes.language')}
            value={language}
            onChange={(v) => {
              setLanguage(v);
              setScheme(null);
              setKey('');
            }}
            options={(cat.data?.languages ?? []).filter((l) => !offered.data || offered.data.some((o) => o.code === l.code)).map((l) => ({ value: l.code, label: l.names[ui] ?? l.code }))}
          />
          <Picker
            testID="level-scheme"
            label={t('classes.scheme')}
            value={sch}
            onChange={(v) => {
              setScheme(v);
              setKey('');
            }}
            options={(cat.data?.schemes ?? []).map((s) => ({ value: s.code, label: s.names[ui] ?? s.code }))}
          />
          {custom ? null : <Picker testID="level-key" label={t('common.level')} value={key} onChange={setKey} options={items.map((i) => ({ value: i.key, label: i.label }))} />}
        </Row>
        {custom ? <TextInput testID="level-key-custom" mode="outlined" label={t('classes.level_key')} value={key} onChangeText={setKey} maxLength={30} /> : null}
        <TextInput testID="level-name" mode="outlined" label={custom ? `${t('common.name')} *` : t('common.name')} value={name} onChangeText={setName} placeholder={items.find((i) => i.key === key)?.label} />
        <TextInput testID="level-price" mode="outlined" label={t('classes.price_course')} keyboardType="number-pad" value={price} onChangeText={(v) => setPrice(v.replace(/\D/g, ''))} />
        {error ? <HelperText type="error">{error}</HelperText> : null}
        <Button
          testID="level-save"
          mode="contained-tonal"
          icon="plus"
          loading={busy}
          disabled={busy || !valid}
          onPress={async () => {
            setBusy(true);
            setError(null);
            try {
              await createLevel(centreId, { language, scheme: sch, level_key: key.trim(), name: name.trim() || undefined, price_course: Number(price || 0) } as never);
              setKey('');
              setName('');
              setPrice('');
              onSaved();
            } catch (e) {
              const msg = errorText(t, e);
              setError(/duplicate key|levels_centre_language_key/.test(msg) ? t('classes.level_exists') : msg);
            } finally {
              setBusy(false);
            }
          }}
        >
          {t('common.add')}
        </Button>
      </Card.Content>
    </Card>
  );
}

export function LevelsEditor({ centreId, editable }: { centreId: string; editable: boolean }) {
  const { t } = useTranslation();
  const state = useAsync(() => listLevels(centreId), [centreId]);
  return (
    <AsyncView state={state}>
      {(levels) => (
        <>
          <HelperText type="info" testID="levels-price-hint">
            {t('prices.hint')}
          </HelperText>
          <Button mode="contained" icon="tag-multiple-outline" testID="levels-open-prices" style={{ alignSelf: 'flex-start' }} onPress={() => router.push('/level-prices')}>
            {t('prices.open')}
          </Button>
          {editable ? <NewLevelForm centreId={centreId} onSaved={() => void state.reload()} /> : null}
          {levels.map((l) => (
            <LevelCard key={`${l.id}-${l.price_course}-${l.price_app_pass}`} level={l} editable={editable} onSaved={state.reload} />
          ))}
        </>
      )}
    </AsyncView>
  );
}
