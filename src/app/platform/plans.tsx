import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Chip, HelperText, List, Switch, Text, TextInput } from 'react-native-paper';

import {
  type AdminPlan,
  adminDeletePlan,
  adminPlans,
  adminRecordSubscription,
  adminSavePlan,
  adminSetCentrePlan,
  adminSubscriptions,
  enabledFeatures,
  FEATURE_KEYS,
  type FeatureMap,
  LIMIT_KEYS,
  type LimitMap,
  type PlanFeature,
  type PlanLimit,
  parseLimits,
  SUBSCRIPTION_METHODS,
  type SubscriptionCentre,
  TERM_COLORS,
  termState,
} from '@/api/plans';
import { AsyncView, Row, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { useAction } from '@/features/platform/useAction';
import { formatDate, formatXAF, isIsoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { DateInput } from '@/components/DateInput';


function FeatureChips({ value, onToggle, prefix }: { value: FeatureMap; onToggle: (k: PlanFeature) => void; prefix: string }) {
  const { t } = useTranslation();
  return (
    <View style={styles.wrap}>
      {FEATURE_KEYS.map((k) => (
        <Chip key={k} selected={value[k] === true} showSelectedCheck onPress={() => onToggle(k)} testID={`${prefix}-${k}`}>
          {t(`plan.feature.${k}`)}
        </Chip>
      ))}
    </View>
  );
}

type LimitForm = Record<PlanLimit, string>;
const limitForm = (l: LimitMap | null | undefined): LimitForm => Object.fromEntries(LIMIT_KEYS.map((k) => [k, l?.[k] != null ? String(l[k]) : ''])) as LimitForm;

/** Edit an existing plan, or create one when `p` is null. */
function PlanCard({ p, others, onSaved }: { p: AdminPlan | null; others: AdminPlan[]; onSaved: () => void }) {
  const { t } = useTranslation();
  const a = useAction();
  const key = p?.code ?? 'new';
  const blank = { code: '', name: '', description: '', price: '0', features: {} as FeatureMap, limits: limitForm(null), active: true, is_default: false };
  const init = p
    ? { code: p.code, name: p.name, description: p.description ?? '', price: String(p.price_month), features: { ...p.features }, limits: limitForm(p.limits), active: p.active, is_default: p.is_default }
    : blank;
  const [f, setF] = useState(init);
  const [saved, setSaved] = useState(false);
  const [del, setDel] = useState<{ open: boolean; moveTo: string | null }>({ open: false, moveTo: null });
  const limitsOk = LIMIT_KEYS.every((k) => f.limits[k].trim() === '' || /^\d+$/.test(f.limits[k].trim()));
  const valid = f.name.trim().length >= 2 && /^\d+$/.test(f.price.trim()) && limitsOk && (p != null || /^[a-z0-9_]{2,30}$/.test(f.code.trim()));
  const save = () =>
    void a
      .run(() =>
        adminSavePlan({
          id: p?.id,
          code: p ? undefined : f.code.trim(),
          name: f.name.trim(),
          description: f.description.trim() || null,
          price_month: Number(f.price.trim()),
          features: Object.fromEntries(enabledFeatures(f.features).map((k) => [k, true])),
          limits: parseLimits(f.limits),
          active: f.active,
          is_default: f.is_default && !p?.is_default ? true : undefined,
        }),
      )
      .then((id) => {
        if (!id) return;
        setSaved(true);
        if (!p) setF(blank);
        onSaved();
      });
  const remove = () =>
    p &&
    void a.run(() => adminDeletePlan(p.id, del.moveTo)).then((n) => {
      if (n === undefined) return;
      setDel({ open: false, moveTo: null });
      onSaved();
    });
  return (
    <Card mode="outlined" testID={`plan-${key}`}>
      <Card.Title
        title={p ? `${p.name} (${p.code})` : t('plan.new')}
        subtitle={p ? t('plan.centres_count', { count: p.centres }) + (p.is_default ? ` · ${t('plan.default')}` : '') : t('plan.new_hint')}
        subtitleNumberOfLines={2}
      />
      <Card.Content style={styles.gap}>
        {!p ? <TextInput mode="outlined" dense label={t('plan.code')} value={f.code} autoCapitalize="none" onChangeText={(v) => setF((x) => ({ ...x, code: v }))} testID={`plan-${key}-code`} /> : null}
        <Row>
          <TextInput style={styles.flex} mode="outlined" dense label={t('common.name')} value={f.name} onChangeText={(v) => setF((x) => ({ ...x, name: v }))} testID={`plan-${key}-name`} />
          <TextInput style={styles.flex} mode="outlined" dense keyboardType="number-pad" label={t('plan.price_month')} value={f.price} onChangeText={(v) => setF((x) => ({ ...x, price: v }))} testID={`plan-${key}-price`} />
        </Row>
        <TextInput mode="outlined" dense label={t('plan.description')} value={f.description} onChangeText={(v) => setF((x) => ({ ...x, description: v }))} testID={`plan-${key}-description`} />
        <FeatureChips value={f.features} prefix={`plan-${key}-f`} onToggle={(k) => setF((x) => ({ ...x, features: { ...x.features, [k]: !x.features[k] } }))} />
        <Text variant="bodySmall">{t('plan.limits_hint')}</Text>
        <Row>
          {LIMIT_KEYS.map((k) => (
            <TextInput
              key={k}
              style={styles.limit}
              mode="outlined"
              dense
              keyboardType="number-pad"
              label={t(`plan.limit.${k}`)}
              placeholder="∞"
              value={f.limits[k]}
              onChangeText={(v) => setF((x) => ({ ...x, limits: { ...x.limits, [k]: v } }))}
              testID={`plan-${key}-${k}`}
            />
          ))}
        </Row>
        {!limitsOk ? <HelperText type="error">{t('platform.errors.limits')}</HelperText> : null}
        <Row>
          <Text variant="bodyMedium">{t('plan.active')}</Text>
          <Switch value={f.active} disabled={f.is_default} onValueChange={(v) => setF((x) => ({ ...x, active: v }))} testID={`plan-${key}-active`} />
          <Text variant="bodyMedium">{t('plan.default')}</Text>
          <Switch value={f.is_default} disabled={!!p?.is_default} onValueChange={(v) => setF((x) => ({ ...x, is_default: v, active: v ? true : x.active }))} testID={`plan-${key}-default`} />
        </Row>
        {del.open && p ? (
          <>
            <Text variant="bodyMedium">{p.centres ? t('plan.delete_move', { count: p.centres }) : t('plan.delete_confirm')}</Text>
            {p.centres ? (
              <Picker
                testID={`plan-${key}-move`}
                label={t('plan.move_to')}
                value={del.moveTo}
                onChange={(v) => setDel((x) => ({ ...x, moveTo: v }))}
                options={others.map((o) => ({ value: o.id, label: o.name }))}
              />
            ) : null}
          </>
        ) : null}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        {saved && !a.error ? <HelperText type="info" testID={`plan-${key}-saved`}>{t('common.saved')}</HelperText> : null}
      </Card.Content>
      <Card.Actions>
        {p && !p.is_default ? (
          del.open ? (
            <>
              <Button onPress={() => setDel({ open: false, moveTo: null })}>{t('common.cancel')}</Button>
              <Button mode="contained" buttonColor="#C62828" icon="delete" disabled={a.busy || (p.centres > 0 && !del.moveTo)} onPress={remove} testID={`plan-${key}-delete-confirm`}>
                {t('plan.delete')}
              </Button>
            </>
          ) : (
            <Button icon="delete-outline" textColor="#C62828" onPress={() => setDel({ open: true, moveTo: null })} testID={`plan-${key}-delete`}>
              {t('plan.delete')}
            </Button>
          )
        ) : null}
        <Button mode="contained-tonal" icon="content-save" disabled={a.busy || !valid} onPress={save} testID={`plan-${key}-save`}>
          {p ? t('common.save') : t('plan.create')}
        </Button>
      </Card.Actions>
    </Card>
  );
}

/** One centre: assign plan + term + overrides, record a payment. */
function CentrePlanCard({ c, plans, open, onToggle, onSaved }: { c: SubscriptionCentre; plans: AdminPlan[]; open: boolean; onToggle: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const a = useAction();
  const [planId, setPlanId] = useState<string | null>(c.plan?.id ?? null);
  const [until, setUntil] = useState(c.plan_until ?? '');
  const [ov, setOv] = useState<FeatureMap>(c.feature_overrides ?? {});
  const [pay, setPay] = useState({ months: '1', amount: '', method: 'momo', reference: '' });
  const [msg, setMsg] = useState<string | null>(null);
  const term = termState(c.days_left);
  const plan = plans.find((p) => p.id === planId);
  const cycle = (k: PlanFeature) =>
    setOv((x) => {
      const n = { ...x };
      if (n[k] === undefined) n[k] = true;
      else if (n[k] === true) n[k] = false;
      else delete n[k];
      return n;
    });
  const amount = pay.amount.trim() || (plan ? String(plan.price_month * (Number(pay.months) || 0)) : '');
  const payValid = !!planId && /^\d+$/.test(pay.months) && Number(pay.months) >= 1 && Number(pay.months) <= 36 && /^\d+$/.test(amount);
  return (
    <Card mode="outlined" testID={`sub-${c.centre_id}`}>
      <Card.Title
        title={c.name}
        subtitle={`${c.city} · ${c.plan?.name ?? '–'}${c.effective_plan !== c.plan?.code ? ` → ${c.effective_plan}` : ''}`}
        right={() => (
          <View style={styles.chip}>
            <StatusChip
              label={term === 'open' ? t('plan.open_ended') : term === 'expired' ? t('plan.expired') : t('plan.days_left', { count: c.days_left ?? 0 })}
              color={TERM_COLORS[term]}
            />
          </View>
        )}
      />
      <Card.Content style={styles.gap}>
        <Text variant="bodySmall">
          {c.plan_until ? t('plan.until', { date: formatDate(c.plan_until) }) : t('plan.open_ended')}
          {c.last_payment ? ` · ${t('plan.last_payment', { amount: formatXAF(c.last_payment.amount), date: formatDate(c.last_payment.created_at) })}` : ''}
        </Text>
        {open ? (
          <>
            <List.Subheader>{t('plan.assign')}</List.Subheader>
            <Picker testID={`sub-plan-${c.centre_id}`} label={t('plan.plan')} value={planId} onChange={setPlanId} options={plans.map((p) => ({ value: p.id, label: `${p.name} · ${formatXAF(p.price_month)}` }))} />
            <DateInput mode="outlined" dense label={t('plan.until_label')} value={until} onChangeText={setUntil} testID={`sub-until-${c.centre_id}`} />
            <Text variant="bodySmall">{t('plan.overrides_hint')}</Text>
            <View style={styles.wrap}>
              {FEATURE_KEYS.map((k) => (
                <Chip
                  key={k}
                  icon={ov[k] === true ? 'plus-circle' : ov[k] === false ? 'minus-circle' : 'circle-outline'}
                  onPress={() => cycle(k)}
                  testID={`sub-ov-${c.centre_id}-${k}`}
                >
                  {t(`plan.feature.${k}`)}
                </Chip>
              ))}
            </View>
            <Button
              mode="contained-tonal"
              icon="content-save"
              disabled={a.busy || !planId || (until.trim() !== '' && !isIsoDate(until.trim()))}
              testID={`sub-save-${c.centre_id}`}
              onPress={() =>
                planId &&
                void a
                  .run(async () => {
                    await adminSetCentrePlan(c.centre_id, planId, until.trim() || null, ov);
                    return true;
                  })
                  .then((ok) => {
                    if (!ok) return;
                    setMsg(t('common.saved'));
                    onSaved();
                  })
              }
            >
              {t('plan.save_assignment')}
            </Button>
            <List.Subheader>{t('plan.record_payment')}</List.Subheader>
            <Row>
              <TextInput style={styles.flex} mode="outlined" dense keyboardType="number-pad" label={t('plan.months')} value={pay.months} onChangeText={(v) => setPay((x) => ({ ...x, months: v }))} testID={`sub-months-${c.centre_id}`} />
              <TextInput style={styles.flex} mode="outlined" dense keyboardType="number-pad" label={t('plan.amount')} placeholder={amount} value={pay.amount} onChangeText={(v) => setPay((x) => ({ ...x, amount: v }))} testID={`sub-amount-${c.centre_id}`} />
            </Row>
            <Row>
              <Picker testID={`sub-method-${c.centre_id}`} label={t('plan.method_label')} value={pay.method} onChange={(v) => setPay((x) => ({ ...x, method: v }))} options={SUBSCRIPTION_METHODS.map((m) => ({ value: m, label: t(`plan.method.${m}`) }))} />
              <TextInput style={styles.flex} mode="outlined" dense label={t('plan.reference')} value={pay.reference} onChangeText={(v) => setPay((x) => ({ ...x, reference: v }))} testID={`sub-ref-${c.centre_id}`} />
            </Row>
            <Button
              mode="contained"
              icon="cash-plus"
              disabled={a.busy || !payValid}
              testID={`sub-pay-${c.centre_id}`}
              onPress={() =>
                planId &&
                void a
                  .run(() => adminRecordSubscription(c.centre_id, planId, { months: Number(pay.months), amount: Number(amount), method: pay.method, reference: pay.reference }))
                  .then((r) => {
                    if (!r) return;
                    setMsg(t('plan.payment_recorded', { date: formatDate(r.period_end) }));
                    setUntil(r.period_end);
                    setPay({ months: '1', amount: '', method: pay.method, reference: '' });
                    onSaved();
                  })
              }
            >
              {t('plan.record_payment')}
            </Button>
            {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
            {msg && !a.error ? <HelperText type="info" testID={`sub-msg-${c.centre_id}`}>{msg}</HelperText> : null}
          </>
        ) : null}
      </Card.Content>
      <Card.Actions>
        <Button onPress={onToggle} icon={open ? 'chevron-up' : 'pencil'} testID={`sub-open-${c.centre_id}`}>
          {open ? t('common.close') : t('plan.manage')}
        </Button>
      </Card.Actions>
    </Card>
  );
}

/** Super admin: plans, subscription overview and per-centre plan management. */
export default function PlatformPlansScreen() {
  const { t } = useTranslation();
  const { centre } = useLocalSearchParams<{ centre?: string }>();
  const plans = useAsync(() => adminPlans(), []);
  const subs = useAsync(() => adminSubscriptions(), []);
  const [open, setOpen] = useState<string | null>(centre ?? null);
  const [tab, setTab] = useState<'centres' | 'plans'>('centres');
  const reload = () => {
    plans.reload();
    subs.reload();
  };
  return (
    <Screen testID="platform-plans" refreshing={subs.loading} onRefresh={reload}>
      <Stack.Screen options={{ headerShown: true, title: t('plan.platform_title') }} />
      <AsyncView state={subs}>
        {(s) => (
          <Card mode="outlined" testID="sub-totals">
            <Card.Content style={styles.wrap}>
              <Chip icon="repeat">{t('plan.mrr', { amount: formatXAF(s.totals.mrr) })}</Chip>
              <Chip icon="cash">{t('plan.received_month', { amount: formatXAF(s.totals.received_month) })}</Chip>
              <Chip icon="clock-alert-outline">{t('plan.expiring_14d', { count: s.totals.expiring_14d })}</Chip>
              <Chip icon="alert-circle-outline">{t('plan.expired_count', { count: s.totals.expired })}</Chip>
            </Card.Content>
          </Card>
        )}
      </AsyncView>
      <Row>
        <Chip selected={tab === 'centres'} onPress={() => setTab('centres')} testID="plans-tab-centres">
          {t('plan.tab_centres')}
        </Chip>
        <Chip selected={tab === 'plans'} onPress={() => setTab('plans')} testID="plans-tab-plans">
          {t('plan.tab_plans')}
        </Chip>
      </Row>
      {tab === 'plans' ? (
        <AsyncView state={plans}>
          {(rows) => (
            <>
              {rows.map((p) => (
                <PlanCard key={`${p.id}:${p.updated_at}`} p={p} others={rows.filter((o) => o.id !== p.id && o.active)} onSaved={reload} />
              ))}
              <SectionTitle>{t('plan.new')}</SectionTitle>
              <PlanCard p={null} others={[]} onSaved={reload} />
            </>
          )}
        </AsyncView>
      ) : (
        <AsyncView state={subs}>
          {(s) => (
            <>
              {s.centres.map((c) => (
                <CentrePlanCard key={c.centre_id} c={c} plans={plans.data ?? []} open={open === c.centre_id} onToggle={() => setOpen((o) => (o === c.centre_id ? null : c.centre_id))} onSaved={reload} />
              ))}
            </>
          )}
        </AsyncView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 }, gap: { gap: 8 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, chip: { marginRight: 12 }, limit: { flex: 1, minWidth: 120 } });
