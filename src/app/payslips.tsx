import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from 'react-native-paper';

import { listPayrollEntries, payslipPdf } from '@/api/polish';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { formatDate, formatXAF } from '@/lib/format';
import { openUrlFrom } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';

/** Teacher: own final payslips (RLS shows nothing else). */
export default function PayslipsScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const list = useAsync(() => listPayrollEntries(centreId!), [centreId], !!centreId);
  return (
    <Screen testID="payslips-screen" refreshing={list.loading} onRefresh={list.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('payroll.mine') }} />
      <AsyncView state={list}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState icon="cash-multiple" title={t('payroll.none_mine')} />
          ) : (
            <>
              {rows.map((e) => (
                <Card key={e.id} mode="outlined" testID="payslip-row">
                  <Card.Title title={`${formatDate(e.period_start)} → ${formatDate(e.period_end)}`} subtitle={`${e.hours} h · ${t('payroll.net')} ${formatXAF(e.net)}${e.paid_at ? ` · ${t('payroll.paid', { date: formatDate(e.paid_at), method: t(`payroll.method.${e.paid_method ?? 'other'}`) })}` : ''}`} />
                  <Card.Actions>
                    <Button icon="file-pdf-box" onPress={() => openUrlFrom(async () => (await payslipPdf(e.id)).url)}>
                      {t('payroll.payslip')}
                    </Button>
                  </Card.Actions>
                </Card>
              ))}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}
