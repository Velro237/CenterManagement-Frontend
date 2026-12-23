import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { createPayroll, finalizePayroll, getPayrollPreview, listPayrollEntries, type PayrollEntry, type PayrollLine, payslipPdf, reopenPayroll, setTeacherRate } from '@/api/polish';
import { getWallet, markPayrollPaid, payoutFee } from '@/api/wallet';
import { PayoutDialog } from '@/features/wallet/PayoutDialog';
import { useActive } from '@/auth/AuthProvider';
import { ChipFilter, countActive, FilterBar } from '@/components/filters';
import { AsyncView, Row, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { matchesSearch } from '@/lib/filters';
import { formatDate, formatXAF, isoDate, monthRange } from '@/lib/format';
import { openUrlFrom } from '@/lib/open';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

/** Deductions typed per teacher → server format; empty/zero amounts are dropped. */
export function buildDeductions(amounts: Record<string, string>, label: string): Record<string, { label: string; amount: number }[]> {
  const out: Record<string, { label: string; amount: number }[]> = {};
  for (const [id, v] of Object.entries(amounts)) {
    const n = Number(v.replace(/\s/g, ''));
    if (Number.isInteger(n) && n > 0) out[id] = [{ label, amount: n }];
  }
  return out;
}

function TeacherLine({ l, from, centreId, deduction, onDeduction, onRateSaved }: { l: PayrollLine; from: string; centreId: string; deduction: string; onDeduction: (v: string) => void; onRateSaved: () => void }) {
  const { t } = useTranslation();
  const [rate, setRate] = useState(l.rate != null ? String(l.rate) : '');
  const [prate, setPrate] = useState(l.practice_rate != null ? String(l.practice_rate) : '');
  const [busy, setBusy] = useState(false);
  const rateNum = Number(rate);
  return (
    <Card mode="outlined" testID={`payroll-line-${l.teacher_id}`}>
      <Card.Title
        title={l.name}
        subtitle={l.pay_type === 'monthly' ? t('payroll.line_monthly', { sessions: l.sessions, hours: l.hours }) : t('payroll.line', { sessions: l.sessions, hours: l.hours })}
        right={() => <Text style={{ marginRight: 12, fontWeight: '700' }}>{formatXAF(l.gross)}</Text>}
      />
      <Card.Content style={{ gap: 6 }}>
        {l.pay_type === 'monthly' ? (
          <Text variant="bodySmall" testID="payroll-monthly">
            {t('payroll.monthly_hint')}
          </Text>
        ) : (
          <>
        {l.missing_rate ? <HelperText type="error">{t('payroll.missing_rate')}</HelperText> : null}
        <Row>
          <TextInput dense mode="outlined" style={{ flex: 1 }} keyboardType="number-pad" label={t('payroll.rate')} value={rate} onChangeText={(v) => setRate(v.replace(/\D/g, ''))} testID="payroll-rate" />
          <Button
            compact
            disabled={busy || !rate || rateNum === l.rate}
            onPress={async () => {
              setBusy(true);
              try {
                await setTeacherRate(centreId, l.teacher_id, rateNum, from);
                onRateSaved();
              } finally {
                setBusy(false);
              }
            }}
            testID="payroll-rate-save"
          >
            {t('payroll.save_rate')}
          </Button>
        </Row>
          </>
        )}
        {l.pay_type !== 'monthly' && (l.practice_sessions || l.practice_rate != null ? (
          <Row>
            <TextInput
              dense
              mode="outlined"
              style={{ flex: 1 }}
              keyboardType="number-pad"
              label={t('payroll.practice_rate', { sessions: l.practice_sessions ?? 0, hours: l.practice_hours ?? 0 })}
              value={prate}
              onChangeText={(v) => setPrate(v.replace(/\D/g, ''))}
              testID="payroll-practice-rate"
            />
            <Button
              compact
              disabled={busy || !prate || Number(prate) === l.practice_rate}
              onPress={async () => {
                setBusy(true);
                try {
                  await setTeacherRate(centreId, l.teacher_id, Number(prate), from, 'practice');
                  onRateSaved();
                } finally {
                  setBusy(false);
                }
              }}
              testID="payroll-practice-rate-save"
            >
              {t('payroll.save_rate')}
            </Button>
          </Row>
        ) : null)}
        <TextInput dense mode="outlined" keyboardType="number-pad" label={t('payroll.deduction')} value={deduction} onChangeText={(v) => onDeduction(v.replace(/\D/g, ''))} testID="payroll-deduction" />
      </Card.Content>
    </Card>
  );
}

/** Final entry: paid state, or pay by mobile money from the centre balance / mark as paid in cash. */
function PayActions({ e, centreId, onPaid }: { e: PayrollEntry; centreId: string; onPaid: () => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const wallet = useAsync(() => getWallet(centreId), [centreId, open], open);
  if (e.status !== 'final') return null;
  if (e.paid_at) {
    return (
      <StatusChip
        label={t('payroll.paid', { date: formatDate(e.paid_at), method: t(`payroll.method.${e.paid_method ?? 'other'}`) })}
        color="#0F9D58"
      />
    );
  }
  if (e.payout_id) return <StatusChip label={t('payroll.paying')} color="#F9A825" />;
  return (
    <>
      <Button icon="cellphone-arrow-down" mode="contained-tonal" onPress={() => setOpen(true)} testID="payroll-pay-momo">
        {t('payroll.pay_momo')}
      </Button>
      <Button
        icon="cash"
        disabled={busy}
        onPress={async () => {
          setBusy(true);
          setErr(null);
          try {
            await markPayrollPaid(e.id, 'cash');
            onPaid();
          } catch (x) {
            setErr(errorText(t, x));
          } finally {
            setBusy(false);
          }
        }}
        testID="payroll-pay-cash"
      >
        {t('payroll.pay_cash')}
      </Button>
      {err ? <HelperText type="error">{err}</HelperText> : null}
      {open && wallet.data ? (
        <PayoutDialog
          visible={open}
          centreId={centreId}
          title={t('payroll.pay_title', { name: e.teacher?.full_name ?? '', balance: formatXAF(wallet.data.balance) })}
          amount={e.net}
          fee={payoutFee(e.net, wallet.data.limits)}
          defaultPhone={e.teacher?.phone}
          request={{ kind: 'salary', payroll_entry_id: e.id }}
          onDismiss={() => setOpen(false)}
          onDone={() => {
            setOpen(false);
            onPaid();
          }}
        />
      ) : null}
    </>
  );
}

/** Owner payroll: hours × rate from held sessions, deductions, draft → final, payslip PDFs, payment by mobile money or cash. */
export default function PayrollScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const [offset, setOffset] = useState(-1);
  const [from, to] = monthRange(offset);
  const preview = useAsync(() => getPayrollPreview(centreId!, from, to), [centreId, from, to], !!centreId);
  const entries = useAsync(() => listPayrollEntries(centreId!, from, to), [centreId, from, to], !!centreId);
  const [ded, setDed] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const rows = entries.data ?? [];
  const isFinal = rows.length > 0 && rows.every((e) => e.status === 'final');
  const canReopen = rows.some((e) => e.status === 'final' && !e.paid_at && !e.payout_id);
  const [reopening, setReopening] = useState(false);
  const [reason, setReason] = useState('');
  const [q, setQ] = useState('');
  const [state, setState] = useState<'draft' | 'unpaid' | 'paid' | null>(null);
  const entryState = (e: PayrollEntry) => (e.status !== 'final' ? 'draft' : e.paid_at ? 'paid' : 'unpaid');

  const run = async (fn: () => Promise<string>) => {
    setBusy(true);
    setMsg(null);
    try {
      setMsg({ ok: true, text: await fn() });
      await entries.reload();
    } catch (e) {
      setMsg({ ok: false, text: errorText(t, e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen testID="payroll-screen" refreshing={preview.loading} onRefresh={preview.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('payroll.title') }} />
      <Text variant="bodySmall">{t('payroll.hint')}</Text>
      <SegmentedButtons
        value={String(offset)}
        onValueChange={(v) => {
          setOffset(Number(v));
          setDed({});
          setMsg(null);
        }}
        buttons={[
          { value: '-1', label: t('payroll.last_month'), testID: 'payroll-last-month' },
          { value: '0', label: t('payroll.this_month'), testID: 'payroll-this-month' },
        ]}
      />
      <Picker
        label={t('filters.month')}
        testID="payroll-month"
        value={String(offset)}
        options={Array.from({ length: 12 }, (_, i) => -i).map((o) => {
          const [a] = monthRange(o);
          return { value: String(o), label: `${a.slice(5, 7)}-${a.slice(0, 4)}` };
        })}
        onChange={(v) => {
          setOffset(Number(v));
          setDed({});
          setMsg(null);
        }}
      />
      <Text variant="labelLarge">
        {formatDate(from)} → {formatDate(to)}
      </Text>
      <AsyncView state={preview}>
        {(lines) => (
          <>
            {lines.map((l) => (
              <TeacherLine key={`${l.teacher_id}-${from}`} l={l} from={from} centreId={centreId!} deduction={ded[l.teacher_id] ?? ''} onDeduction={(v) => setDed((d) => ({ ...d, [l.teacher_id]: v }))} onRateSaved={preview.reload} />
            ))}
            <Text variant="titleMedium" testID="payroll-total">
              {t('payroll.total', { amount: formatXAF(lines.reduce((s, l) => s + l.gross, 0)) })}
            </Text>
          </>
        )}
      </AsyncView>
      <Row style={{ flexWrap: 'wrap' }}>
        <Button mode="contained" icon="calculator" disabled={busy || isFinal} onPress={() => run(async () => t('payroll.created', { count: (await createPayroll(centreId!, from, to, buildDeductions(ded, t('payroll.deduction_label')))).length }))} testID="payroll-create">
          {t('payroll.create')}
        </Button>
        <Button mode="outlined" icon="lock-check" disabled={busy || isFinal || !(entries.data ?? []).length} onPress={() => run(async () => t('payroll.finalized', { count: await finalizePayroll(centreId!, from, to) }))} testID="payroll-finalize">
          {t('payroll.finalize')}
        </Button>
      </Row>
      {to > isoDate() && !isFinal ? <HelperText type="info">{t('payroll.early')}</HelperText> : null}
      {canReopen && !reopening ? (
        <Button icon="lock-open-variant" disabled={busy} onPress={() => setReopening(true)} testID="payroll-reopen">
          {t('payroll.reopen')}
        </Button>
      ) : null}
      {canReopen && reopening ? (
        <Row>
          <TextInput dense mode="outlined" style={{ flex: 1 }} label={t('payroll.reopen_reason')} value={reason} onChangeText={setReason} testID="payroll-reopen-reason" />
          <Button
            disabled={busy || reason.trim().length < 3}
            onPress={() =>
              run(async () => {
                const count = await reopenPayroll(centreId!, from, to, reason.trim());
                setReopening(false);
                setReason('');
                return t('payroll.reopened', { count });
              })
            }
            testID="payroll-reopen-confirm"
          >
            {t('payroll.reopen')}
          </Button>
        </Row>
      ) : null}
      {msg ? <HelperText type={msg.ok ? 'info' : 'error'} testID="payroll-msg">{msg.text}</HelperText> : null}
      <SectionTitle>{t('payroll.entries')}</SectionTitle>
      <AsyncView state={entries}>
        {(rows) => (
          <>
            {rows.length === 0 ? <Text variant="bodySmall">{t('payroll.no_entries')}</Text> : null}
            {rows.length > 1 ? (
              <FilterBar testID="payroll-filters" placeholder={t('filters.search_staff')} search={q} onSearch={setQ} active={countActive(state)} onReset={() => { setState(null); setQ(''); }}>
                <ChipFilter
                  label={t('common.status')}
                  testID="payroll-filter-state"
                  value={state}
                  onChange={setState}
                  options={(['draft', 'unpaid', 'paid'] as const).map((v) => ({ value: v, label: t(`filters.payroll_state.${v}`), count: rows.filter((e) => entryState(e) === v).length }))}
                />
              </FilterBar>
            ) : null}
            {rows.filter((e) => (!state || entryState(e) === state) && matchesSearch(q, e.teacher?.full_name, e.teacher?.phone)).map((e) => (
              <Card key={e.id} mode="outlined" testID="payroll-entry">
                <Card.Title
                  title={e.teacher?.full_name ?? ''}
                  subtitle={`${e.pay_type === 'monthly' ? t('payroll.salary_short') : `${e.hours} h × ${formatXAF(e.rate)}`} = ${formatXAF(e.gross)}${e.deductions.length ? ` − ${formatXAF(e.gross - e.net)}` : ''} → ${formatXAF(e.net)}`}
                  right={() => <StatusChip label={t(`payroll.status.${e.status}`)} color={e.status === 'final' ? '#0F9D58' : '#F9A825'} />}
                  rightStyle={{ marginRight: 12 }}
                />
                <Card.Actions style={{ flexWrap: 'wrap' }}>
                  <Button icon="file-pdf-box" onPress={() => openUrlFrom(async () => (await payslipPdf(e.id)).url)} testID="payroll-payslip">
                    {t('payroll.payslip')}
                  </Button>
                  <PayActions e={e} centreId={centreId!} onPaid={entries.reload} />
                </Card.Actions>
              </Card>
            ))}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
