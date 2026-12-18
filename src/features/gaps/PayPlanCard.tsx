import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, SegmentedButtons, TextInput } from 'react-native-paper';

import { paidPlans, PLAN_MONTHS, type PlanMonths, startPlanCheckout, waitForCheckout } from '@/api/gaps';
import { openPaymentPage } from '@/lib/paymentPage';
import { Picker } from '@/features/common/Picker';
import { useAction } from '@/features/platform/useAction';
import { formatDate, formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/** Owner: pay the platform plan by mobile money in the app (provider behind an interface; mock in development). */
export function PayPlanCard({ centreId, currentCode, onPaid }: { centreId: string; currentCode: string; onPaid: () => void }) {
  const { t } = useTranslation();
  const plans = useAsync(() => paidPlans(), []);
  const [plan, setPlan] = useState('');
  const [months, setMonths] = useState<PlanMonths>(1);
  const [phone, setPhone] = useState('');
  const [state, setState] = useState<{ status: string; until: string | null; instructions?: string } | null>(null);
  const a = useAction();
  const list = plans.data ?? [];
  const chosen = list.find((p) => p.id === plan) ?? list.find((p) => p.code === currentCode) ?? list[0];
  if (!list.length) return null;
  return (
    <Card mode="outlined" testID="plan-pay">
      <Card.Title title={t('pay.title')} subtitle={t('pay.hint')} subtitleNumberOfLines={2} />
      <Card.Content style={{ gap: 8 }}>
        <Picker
          label={t('pay.plan')}
          value={chosen?.id ?? ''}
          onChange={setPlan}
          testID="plan-pay-plan"
          options={list.map((p) => ({ value: p.id, label: `${p.name} · ${formatXAF(p.price_month)}` }))}
        />
        <SegmentedButtons
          value={String(months)}
          onValueChange={(v) => setMonths(Number(v) as PlanMonths)}
          buttons={PLAN_MONTHS.map((m) => ({ value: String(m), label: t('pay.months', { count: m }), testID: `plan-pay-months-${m}` }))}
        />
        <TextInput dense mode="outlined" label={t('pay.phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" testID="plan-pay-phone" />
        {chosen ? <HelperText type="info">{t('pay.total', { amount: formatXAF(chosen.price_month * months) })}</HelperText> : null}
        {state?.status === 'pending' ? <HelperText type="info">{state.instructions ?? t('pay.pending')}</HelperText> : null}
        {state?.status === 'paid' ? (
          <HelperText type="info" testID="plan-pay-ok">
            {t('pay.paid', { date: state.until ? formatDate(state.until) : '' })}
          </HelperText>
        ) : null}
        {state && state.status !== 'paid' && state.status !== 'pending' ? (
          <HelperText type="error" testID="plan-pay-failed">
            {t('pay.failed')}
          </HelperText>
        ) : null}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Button
          mode="contained"
          icon="cellphone-check"
          testID="plan-pay-start"
          disabled={!chosen || a.busy}
          loading={a.busy}
          onPress={() =>
            void a.run(async () => {
              const s = await startPlanCheckout(centreId, chosen!.id, months, phone);
              setState({ status: 'pending', until: null, instructions: s.instructions });
              await openPaymentPage(s.redirect_url);
              const r = await waitForCheckout(s.checkout_id);
              setState({ status: r.status, until: r.plan_until });
              if (r.status === 'paid') onPaid();
            })
          }
        >
          {t('pay.start')}
        </Button>
      </Card.Content>
    </Card>
  );
}
