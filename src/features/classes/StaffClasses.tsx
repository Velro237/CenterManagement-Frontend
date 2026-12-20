import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, List, SegmentedButtons } from 'react-native-paper';

import { formatSchedule, listClasses } from '@/api/classes';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { languagesOf, levelLabel, withLevel } from '@/lib/levels';
import { LevelsEditor } from './LevelsEditor';
import { LanguageFilter } from '@/features/common/LanguageFilter';
import { IntakeBoard } from '@/features/intakes/IntakeBoard';

export function StaffClasses() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const [view, setView] = useState<'classes' | 'intakes' | 'levels'>('classes');
  const state = useAsync(() => listClasses(centreId!), [centreId], !!centreId);
  const [lang, setLang] = useState<string | null>(null);
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="classes-screen">
      <SegmentedButtons
        value={view}
        onValueChange={(v) => setView(v as typeof view)}
        buttons={[
          { value: 'classes', label: t('classes.title') },
          { value: 'intakes', label: t('intake.tab'), testID: 'classes-intakes' },
          { value: 'levels', label: t('classes.levels'), testID: 'classes-levels' },
        ]}
      />
      {view === 'classes' ? (
        <>
          <Button mode="contained" icon="plus" onPress={() => router.push('/class/new')} style={{ alignSelf: 'flex-start' }}>
            {t('classes.new')}
          </Button>
          <AsyncView state={state}>
            {(rows) =>
              rows.length === 0 ? (
                <EmptyState title={t('classes.no_classes')} hint={t('classes.no_classes_hint')} />
              ) : (
                <>
                  <LanguageFilter languages={languagesOf(rows.map((c) => ({ language: c.level?.language ?? 'de' })))} value={lang} onChange={setLang} testID="classes-lang" />
                  {rows.filter((c) => !lang || (c.level?.language ?? 'de') === lang).map((c) => (
                    <List.Item
                      key={c.id}
                      testID={`class-row-${c.id}`}
                      title={withLevel(levelLabel(t, c.level), c.name)}
                      description={`${c.teacher?.full_name ?? '–'} · ${c.room ?? ''} · ${formatSchedule(c.schedule)} · ${formatDate(c.start_date)} → ${formatDate(c.end_date)} · ${t('classes.students_count', { count: c.enrolments?.[0]?.count ?? 0 })}`}
                      descriptionNumberOfLines={3}
                      left={(p) => <List.Icon {...p} icon="google-classroom" />}
                      onPress={() => router.push(`/class/${c.id}`)}
                    />
                  ))}
                </>
              )
            }
          </AsyncView>
        </>
      ) : view === 'intakes' ? (
        <IntakeBoard centreId={centreId!} />
      ) : (
        <LevelsEditor centreId={centreId!} editable={role === 'owner'} />
      )}
    </Screen>
  );
}
