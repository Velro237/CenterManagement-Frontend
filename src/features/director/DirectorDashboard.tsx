import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, List, Text } from 'react-native-paper';

import { collectionRate, getDirectorDashboard, shiftDay } from '@/api/director';
import { useActive } from '@/auth/AuthProvider';
import { BarList } from '@/components/finance';
import { AsyncView, Row, Screen, SectionTitle, StatCard, StatGrid } from '@/components/ui';
import { formatDate, formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

const pct = (v: number | null | undefined) => (v == null ? '–' : `${v} %`);

/** Read-only view for the director abroad: figures only, no lists of registers or files, no actions. */
export function DirectorDashboard() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const [day, setDay] = useState<string | undefined>(undefined);
  const state = useAsync(() => getDirectorDashboard(centreId!, day), [centreId, day], !!centreId);
  return (
    <Screen refreshing={state.loading} onRefresh={state.reload} testID="director-dashboard">
      <AsyncView state={state}>
        {(d) => {
          const rate = collectionRate(d);
          return (
            <>
              <Text variant="titleLarge">{d.centre}</Text>
              <Row>
                <Button compact icon="chevron-left" testID="director-prev" onPress={() => setDay(shiftDay(d.day, -1))}>
                  {t('director.prev')}
                </Button>
                <Text variant="titleMedium" testID="director-day">
                  {formatDate(d.day)}
                </Text>
                {day ? (
                  <Button
                    compact
                    icon="chevron-right"
                    contentStyle={{ flexDirection: 'row-reverse' }}
                    testID="director-next"
                    onPress={() => setDay(shiftDay(d.day, 1))}
                  >
                    {t('director.next')}
                  </Button>
                ) : null}
              </Row>
              <Text variant="bodySmall" testID="director-summary-state">
                {d.summary_on ? t('director.summary_on') : t('director.summary_off')}
              </Text>
              <SectionTitle>{t('director.money')}</SectionTitle>
              <StatGrid>
                <StatCard
                  testID="director-collected-day"
                  icon="cash"
                  tone="good"
                  label={t('director.collected_day', { count: d.payments_day })}
                  value={formatXAF(d.collected_day)}
                />
                <StatCard testID="director-collected-month" icon="cash-multiple" label={t('director.collected_month')} value={formatXAF(d.collected_month)} />
                <StatCard icon="target" label={t('director.expected_month')} value={`${formatXAF(d.expected_month)}${rate != null ? ` · ${rate} %` : ''}`} />
                <StatCard
                  testID="director-overdue"
                  icon="alert-circle"
                  tone="bad"
                  label={t('director.overdue', { count: d.overdue_students })}
                  value={formatXAF(d.overdue_total)}
                />
              </StatGrid>
              <SectionTitle>{t('director.attendance')}</SectionTitle>
              <StatGrid>
                <StatCard testID="director-attendance" icon="calendar-check" label={t('director.attendance_day')} value={pct(d.attendance_pct)} />
                <StatCard icon="account-off" tone={d.absent ? 'warn' : undefined} label={t('director.absent')} value={d.absent} />
                <StatCard icon="calendar-clock" label={t('director.sessions')} value={`${d.sessions_marked} / ${d.sessions_day}`} />
                <StatCard icon="account-group" label={t('director.active_students')} value={d.active_students} />
              </StatGrid>
              <SectionTitle>{t('director.open_points')}</SectionTitle>
              <StatGrid>
                <StatCard icon="account-plus" label={t('director.new_enrolments')} value={`${d.new_enrolments_day} · ${d.new_enrolments_7d}`} />
                <StatCard testID="director-open-tasks" icon="clipboard-list-outline" label={t('director.open_tasks')} value={d.open_tasks} />
                <StatCard icon="draw-pen" label={t('director.reports_to_sign')} value={d.reports_to_sign} />
                <StatCard icon="calendar-alert" label={t('director.overrides')} value={d.overrides_7d} />
              </StatGrid>
              <Card mode="outlined">
                <Card.Title title={t('director.week_income')} />
                <Card.Content>
                  <BarList items={d.week.map((w) => ({ label: formatDate(w.day).slice(0, 5), value: Number(w.collected) }))} />
                </Card.Content>
              </Card>
              <Card mode="outlined">
                <Card.Title title={t('director.week_attendance')} />
                <Card.Content>
                  <BarList
                    items={d.week.map((w) => ({ label: formatDate(w.day).slice(0, 5), value: Number(w.attendance_pct ?? 0) }))}
                    format={(n) => `${n} %`}
                  />
                </Card.Content>
              </Card>
              {d.top_overdue.length ? (
                <>
                  <SectionTitle>{t('director.top_overdue')}</SectionTitle>
                  {d.top_overdue.map((o, i) => (
                    <List.Item
                      key={i}
                      title={o.student}
                      description={t('director.days_late', { count: o.days_late })}
                      right={() => <Text>{formatXAF(o.balance)}</Text>}
                    />
                  ))}
                </>
              ) : null}
              {d.classes.length ? (
                <>
                  <SectionTitle>{t('director.classes')}</SectionTitle>
                  {d.classes.map((c, i) => (
                    <List.Item
                      key={i}
                      title={c.class}
                      description={t('director.class_line', { count: c.students })}
                      right={() => <Text>{pct(c.attendance_pct)}</Text>}
                    />
                  ))}
                </>
              ) : null}
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}
