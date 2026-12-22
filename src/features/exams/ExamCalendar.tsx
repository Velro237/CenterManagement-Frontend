import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Chip, Text } from 'react-native-paper';

import { LEVELS, listOfficialSessions, PROVIDER_LABELS, providersFor, registrationStatus, type CalendarFilters, type OfficialSession } from '@/api/exams';
import { AsyncView, EmptyState, Row, SectionTitle, StatusChip } from '@/components/ui';
import { countActive, FilterBar } from '@/components/filters';
import { formatDate, formatXAF, isoDateFromToday } from '@/lib/format';
import { openUrl } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';

const REG_COLORS: Record<string, string> = { open: '#0F9D58', closing: '#B45309', not_open: '#1565C0', closed: '#C62828' };
const CITIES = ['Yaoundé', 'Douala'];

const EXAM_LANGUAGES = ['de', 'en', 'fr', 'zh', 'es', 'it', 'ja', 'ko'];

function FilterRow<T extends string>({ label, values, value, onChange, render, testPrefix }: {
  label: string;
  values: readonly T[];
  value: T | null;
  onChange: (v: T | null) => void;
  render?: (v: T) => string;
  testPrefix: string;
}) {
  const { t } = useTranslation();
  return (
    <View>
      <Text variant="labelMedium">{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip selected={value === null} onPress={() => onChange(null)} testID={`${testPrefix}-all`} compact>
          {t('common.all')}
        </Chip>
        {values.map((v) => (
          <Chip key={v} selected={value === v} onPress={() => onChange(value === v ? null : v)} testID={`${testPrefix}-${v}`} compact>
            {render ? render(v) : v}
          </Chip>
        ))}
      </ScrollView>
    </View>
  );
}

export function SessionCard({ s, today, targetId, onTarget }: { s: OfficialSession; today: string; targetId?: string | null; onTarget?: (s: OfficialSession) => void }) {
  const { t } = useTranslation();
  const reg = registrationStatus(s, today);
  const isTarget = targetId === s.id;
  return (
    <Card mode="outlined" testID={`exam-session-${s.id}`}>
      <Card.Title
        title={`${PROVIDER_LABELS[s.provider] ?? s.provider} ${s.level_key ?? s.level} · ${s.city}`}
        subtitle={`${formatDate(s.exam_date)}${s.venue ? ` · ${s.venue}` : ''}`}
        right={() => <StatusChip label={t(`exams.reg.${reg}`)} color={REG_COLORS[reg]} />}
      />
      <Card.Content>
        <Text variant="bodySmall">
          {s.registration_start || s.registration_end
            ? t('exams.reg.window', { from: s.registration_start ? formatDate(s.registration_start) : '…', to: s.registration_end ? formatDate(s.registration_end) : '…' })
            : t('exams.reg.unknown')}
          {s.fee ? ` · ${formatXAF(s.fee)}` : ''}
        </Text>
        {s.is_sample ? <Text variant="bodySmall" style={{ color: '#B45309' }}>{t('exams.sample')}</Text> : null}
      </Card.Content>
      <Card.Actions>
        {s.source_url && s.source_url.startsWith('http') ? (
          <Button icon="open-in-new" onPress={() => openUrl(s.source_url!)}>
            {t('exams.source')}
          </Button>
        ) : null}
        {onTarget ? (
          <Button mode={isTarget ? 'contained' : 'outlined'} icon={isTarget ? 'flag-checkered' : 'flag-outline'} onPress={() => onTarget(s)} disabled={isTarget} testID={`exam-target-${s.id}`}>
            {isTarget ? t('exams.target.is_target') : t('exams.target.set')}
          </Button>
        ) : null}
      </Card.Actions>
    </Card>
  );
}

/** A student's own languages and levels: the calendar then shows only their exams. */
export interface ExamScope {
  languages: string[];
  levelsByLanguage: Record<string, string[]>;
}

/** Sessions inside a student's scope (language, and level when the student's levels are known). */
export function inScope(s: Pick<OfficialSession, 'language' | 'level' | 'level_key'>, scope: ExamScope | null | undefined): boolean {
  if (!scope) return true;
  if (!scope.languages.includes(s.language)) return false;
  const lv = scope.levelsByLanguage[s.language] ?? [];
  return !lv.length || lv.includes(s.level ?? s.level_key) || lv.includes(s.level_key);
}

export function ExamCalendar({ targetId, onTarget, initialLevel, scope }: { targetId?: string | null; onTarget?: (s: OfficialSession) => void; initialLevel?: string | null; scope?: ExamScope | null }) {
  const { t } = useTranslation();
  const [today] = useState(() => isoDateFromToday(0));
  const [filters, setFilters] = useState<CalendarFilters>({ language: null, provider: null, level: initialLevel ?? null, city: null });
  const sessions = useAsync(async () => (await listOfficialSessions(today, filters)).filter((s) => inScope(s, scope)), [today, filters, scope]);
  const langValues = scope ? EXAM_LANGUAGES.filter((l) => scope.languages.includes(l)) : EXAM_LANGUAGES;
  const scopedLevels = scope ? [...new Set(Object.values(scope.levelsByLanguage).flat())].filter((l) => (LEVELS as readonly string[]).includes(l)) : [];
  const levelValues = (scopedLevels.length ? LEVELS.filter((l) => scopedLevels.includes(l)) : LEVELS) as readonly (typeof LEVELS)[number][];
  return (
    <>
      <SectionTitle>{t('exams.calendar')}</SectionTitle>
      <FilterBar testID="official-exam-filters" active={countActive(filters.language, filters.provider, filters.level, filters.city)}
        onReset={() => setFilters({ language: null, provider: null, level: null, city: null })}>
      {langValues.length > 1 ? (
        <FilterRow label={t('classes.language')} values={langValues} value={filters.language ?? null} onChange={(v) => setFilters((f) => ({ ...f, language: v, provider: null }))} render={(v) => t(`languages.${v}`)} testPrefix="flt-lang" />
      ) : null}
      <FilterRow
        label={t('exams.provider')}
        values={providersFor(filters.language ?? (langValues.length === 1 ? langValues[0] : null))}
        value={filters.provider ?? null}
        onChange={(v) => setFilters((f) => ({ ...f, provider: v }))}
        render={(v) => PROVIDER_LABELS[v]}
        testPrefix="flt-provider"
      />
      {levelValues.length > 1 ? (
        <FilterRow label={t('common.level')} values={levelValues} value={(filters.level ?? null) as (typeof LEVELS)[number] | null} onChange={(v) => setFilters((f) => ({ ...f, level: v }))} testPrefix="flt-level" />
      ) : null}
      <FilterRow label={t('exams.city')} values={CITIES} value={filters.city ?? null} onChange={(v) => setFilters((f) => ({ ...f, city: v }))} testPrefix="flt-city" />
      </FilterBar>
      <AsyncView state={sessions}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title={t('exams.no_sessions')} hint={t('exams.no_sessions_hint')} />
          ) : (
            <Row style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              {rows.map((s) => (
                <SessionCard key={s.id} s={s} today={today} targetId={targetId} onTarget={onTarget} />
              ))}
            </Row>
          )
        }
      </AsyncView>
    </>
  );
}

const styles = StyleSheet.create({ chips: { gap: 6, paddingVertical: 4 } });
