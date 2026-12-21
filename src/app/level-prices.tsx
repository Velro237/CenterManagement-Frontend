import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, Text, TextInput } from 'react-native-paper';

import { levelPrices, setLevelPrices, type LevelPrice } from '@/api/classes';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen, SectionTitle } from '@/components/ui';
import { errorText } from '@/lib/errors';
import { formatXAF } from '@/lib/format';
import { levelLabel } from '@/lib/levels';
import { useAsync } from '@/lib/useAsync';

const digits = (v: string) => v.replace(/\D/g, '');

function LevelPriceRow({ level, editable, onSaved }: { level: LevelPrice; editable: boolean; onSaved: () => void }) {
  const { t } = useTranslation();
  const [course, setCourse] = useState(String(level.price_course));
  const [book, setBook] = useState(String(level.price_book));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'info' | 'error'; text: string } | null>(null);
  const changed = Number(course) !== level.price_course || Number(book) !== level.price_book;
  const label = levelLabel(t, level);
  return (
    <Card mode="outlined" testID={`level-price-${level.level_key}`}>
      <Card.Title
        title={`${label} · ${formatXAF(level.price_course)}`}
        subtitle={[
          level.price_book ? `${t('prices.book')} ${formatXAF(level.price_book)}` : null,
          level.cohorts_following ? t('prices.following', { count: level.cohorts_following }) : null,
          level.cohorts_own ? t('prices.own', { count: level.cohorts_own }) : null,
        ]
          .filter(Boolean)
          .join(' · ')}
        subtitleNumberOfLines={3}
      />
      {editable ? (
        <Card.Content style={{ gap: 4 }}>
          <Row style={{ flexWrap: 'wrap' }}>
            <TextInput dense mode="outlined" style={{ flex: 1, minWidth: 140 }} testID={`level-price-course-${level.level_key}`} label={t('prices.course')}
              keyboardType="number-pad" value={course} onChangeText={(v) => setCourse(digits(v))} right={<TextInput.Affix text="FCFA" />} />
            <TextInput dense mode="outlined" style={{ flex: 1, minWidth: 140 }} testID={`level-price-book-${level.level_key}`} label={t('prices.book')}
              keyboardType="number-pad" value={book} onChangeText={(v) => setBook(digits(v))} right={<TextInput.Affix text="FCFA" />} />
            <Button
              mode="contained-tonal"
              testID={`level-price-save-${level.level_key}`}
              loading={busy}
              disabled={busy || !changed || course === '' || book === ''}
              style={{ alignSelf: 'center' }}
              onPress={async () => {
                setBusy(true);
                setMsg(null);
                try {
                  await setLevelPrices(level.id, Number(course), Number(book));
                  setMsg({ type: 'info', text: t('prices.saved') });
                  onSaved();
                } catch (e) {
                  setMsg({ type: 'error', text: errorText(t, e) });
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t('prices.save')}
            </Button>
          </Row>
          {msg ? <HelperText type={msg.type}>{msg.text}</HelperText> : null}
        </Card.Content>
      ) : null}
    </Card>
  );
}

/** Central fixed price per level (A1–C2 and other languages). Owner edits, front desk reads. */
export default function LevelPricesScreen() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const state = useAsync(() => levelPrices(centreId!), [centreId], !!centreId);
  const editable = role === 'owner';
  return (
    <Screen testID="level-prices-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('prices.title') }} />
      <Text variant="bodyMedium" testID="level-prices-hint">
        {t('prices.hint')}
      </Text>
      {!editable ? <HelperText type="info">{t('prices.read_only')}</HelperText> : null}
      <AsyncView state={state}>
        {(rows) => {
          if (rows.length === 0) return <EmptyState title={t('prices.no_levels')} />;
          const langs = [...new Set(rows.map((r) => r.language))];
          return (
            <>
              {langs.map((lang) => (
                <React.Fragment key={lang}>
                  {langs.length > 1 ? <SectionTitle>{t(`languages.${lang}`, { defaultValue: lang.toUpperCase() })}</SectionTitle> : null}
                  {rows
                    .filter((r) => r.language === lang)
                    .map((r) => (
                      // key includes the saved prices so the inputs reset to the stored values after a save
                      <LevelPriceRow key={`${r.id}-${r.price_course}-${r.price_book}`} level={r} editable={editable} onSaved={state.reload} />
                    ))}
                </React.Fragment>
              ))}
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}
