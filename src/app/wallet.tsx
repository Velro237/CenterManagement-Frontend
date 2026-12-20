import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Dialog, HelperText, Portal, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import {
  addPayoutAccount,
  getWallet,
  listPayableStaff,
  lookupPayoutName,
  type Operator,
  type PayoutResult,
  payoutErrorKey,
  payoutFee,
  type PayoutStatus,
  removePayoutAccount,
  requestPayout,
  validatePayout,
  type WalletSummary,
} from '@/api/wallet';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Row, Screen, SectionTitle, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { guessOperator, isCmMobile, PayoutDialog } from '@/features/wallet/PayoutDialog';
import { formatDate, formatDateTime, formatXAF } from '@/lib/format';
import { ApiError } from '@/lib/functions';
import { useAsync } from '@/lib/useAsync';

const STATUS_COLOR: Record<PayoutStatus, string> = { processing: '#F9A825', paid: '#0F9D58', failed: '#C62828', review: '#6A1B9A' };

export function maskPhone(phone: string): string {
  const d = phone.replace(/\D/g, '').replace(/^237/, '');
  return d.length === 9 ? `${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 7)} ${d.slice(7)}` : phone;
}

/** New payout number: number → name at the operator → saved; usable after the hold period. */
function AddAccount({ centreId, onSaved }: { centreId: string; onSaved: () => void }) {
  const { t } = useTranslation();
  const [phone, setPhone] = useState('');
  const [operator, setOperator] = useState<Operator>('mtn');
  const [holder, setHolder] = useState('');
  const [verified, setVerified] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <Card mode="outlined" testID="wallet-add-account">
      <Card.Title title={t('wallet.add_account')} subtitle={t('wallet.add_account_hint')} />
      <Card.Content style={{ gap: 8 }}>
        <SegmentedButtons
          value={operator}
          onValueChange={(v) => setOperator(v as Operator)}
          buttons={[
            { value: 'mtn', label: 'MTN MoMo' },
            { value: 'orange', label: 'Orange Money' },
          ]}
        />
        <TextInput
          mode="outlined"
          dense
          label={t('wallet.phone')}
          keyboardType="phone-pad"
          value={phone}
          onChangeText={(v) => {
            setPhone(v);
            setVerified(undefined);
            if (isCmMobile(v)) setOperator(guessOperator(v));
          }}
          testID="wallet-account-phone"
        />
        <TextInput mode="outlined" dense label={t('wallet.holder')} value={holder} onChangeText={setHolder} testID="wallet-account-holder" />
        {verified !== undefined ? (
          <Text testID="wallet-account-name">{verified ? t('wallet.registered_name', { name: verified }) : t('wallet.no_name')}</Text>
        ) : null}
        {msg ? <HelperText type={msg.ok ? 'info' : 'error'}>{msg.text}</HelperText> : null}
      </Card.Content>
      <Card.Actions>
        {verified === undefined ? (
          <Button
            disabled={busy || !isCmMobile(phone)}
            loading={busy}
            onPress={async () => {
              setBusy(true);
              setMsg(null);
              try {
                setVerified((await lookupPayoutName(centreId, phone, operator)).name);
              } catch (e) {
                setMsg({ ok: false, text: (e as Error).message });
              } finally {
                setBusy(false);
              }
            }}
            testID="wallet-account-check"
          >
            {t('wallet.check')}
          </Button>
        ) : (
          <Button
            mode="contained"
            disabled={busy || holder.trim().length < 2}
            loading={busy}
            onPress={async () => {
              setBusy(true);
              setMsg(null);
              try {
                const r = await addPayoutAccount(centreId, phone, operator, holder, verified);
                setMsg({ ok: true, text: t('wallet.account_saved', { date: formatDateTime(r.active_from) }) });
                setPhone('');
                setHolder('');
                setVerified(undefined);
                onSaved();
              } catch (e) {
                setMsg({ ok: false, text: payoutErrorKey((e as Error).message) ? t(payoutErrorKey((e as Error).message)!) : (e as Error).message });
              } finally {
                setBusy(false);
              }
            }}
            testID="wallet-account-save"
          >
            {t('common.save')}
          </Button>
        )}
      </Card.Actions>
    </Card>
  );
}

function Withdraw({ centreId, w, onDone }: { centreId: string; w: WalletSummary; onDone: () => void }) {
  const { t } = useTranslation();
  const active = w.accounts.filter((a) => a.active);
  const [accountId, setAccountId] = useState<string | null>(active[0]?.id ?? null);
  const [amount, setAmount] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const n = Number(amount);
  const fee = payoutFee(n, w.limits);
  const invalid = amount ? validatePayout(n, w) : null;
  const acc = active.find((a) => a.id === accountId);
  if (!active.length) return <Text variant="bodySmall" testID="wallet-no-account">{t('wallet.no_account')}</Text>;
  return (
    <Card mode="outlined" testID="wallet-withdraw">
      <Card.Content style={{ gap: 8 }}>
        <Picker
          label={t('wallet.to')}
          value={accountId}
          options={active.map((a) => ({ value: a.id, label: `${a.operator === 'orange' ? 'Orange' : 'MTN'} · ${maskPhone(a.phone)} · ${a.verified_name ?? a.holder_name}` }))}
          onChange={setAccountId}
          testID="wallet-withdraw-account"
        />
        <TextInput
          mode="outlined"
          dense
          keyboardType="number-pad"
          label={t('wallet.amount')}
          value={amount}
          onChangeText={(v) => setAmount(v.replace(/\D/g, ''))}
          testID="wallet-withdraw-amount"
        />
        {invalid ? <HelperText type="error">{t(invalid, { min: formatXAF(w.limits.min), max: formatXAF(w.limits.max) })}</HelperText> : null}
        {n > 0 && fee > 0 ? <Text variant="bodySmall">{t('wallet.fee', { amount: formatXAF(fee) })}</Text> : null}
        {msg ? <HelperText type={msg.ok ? 'info' : 'error'} testID="wallet-withdraw-msg">{msg.text}</HelperText> : null}
      </Card.Content>
      <Card.Actions>
        <Button mode="contained" icon="bank-transfer-out" disabled={!n || !!invalid || !acc} onPress={() => setConfirm(true)} testID="wallet-withdraw-go">
          {t('wallet.withdraw')}
        </Button>
      </Card.Actions>
      <Portal>
        <Dialog visible={confirm} onDismiss={busy ? undefined : () => setConfirm(false)} testID="wallet-withdraw-confirm">
          <Dialog.Title>{t('wallet.withdraw_confirm_title')}</Dialog.Title>
          <Dialog.Content>
            <Text>
              {t('wallet.withdraw_confirm', { amount: formatXAF(n), phone: acc ? maskPhone(acc.phone) : '', name: acc?.verified_name ?? acc?.holder_name ?? '' })}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={busy} onPress={() => setConfirm(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              mode="contained"
              loading={busy}
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                try {
                  const r = await requestPayout(centreId, { kind: 'withdrawal', amount: n, payout_account_id: accountId! });
                  setMsg({ ok: true, text: t(`wallet.result.${r.status}`, { amount: formatXAF(r.amount) }) });
                  setAmount('');
                } catch (e) {
                  const m = (e as Error).message;
                  setMsg({ ok: false, text: e instanceof ApiError && e.status === 402 ? t('wallet.refused', { reason: m }) : payoutErrorKey(m) ? t(payoutErrorKey(m)!) : m });
                } finally {
                  setBusy(false);
                  setConfirm(false);
                  onDone();
                }
              }}
              testID="wallet-withdraw-send"
            >
              {t('common.confirm')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Card>
  );
}

function PayStaff({ centreId, w, onDone }: { centreId: string; w: WalletSummary; onDone: () => void }) {
  const { t } = useTranslation();
  const staff = useAsync(() => listPayableStaff(centreId), [centreId], !!centreId);
  const [who, setWho] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const n = Number(amount);
  const invalid = amount ? validatePayout(n, w) : null;
  const person = (staff.data ?? []).find((s) => s.profile_id === who);
  return (
    <Card mode="outlined" testID="wallet-pay-staff">
      <Card.Content style={{ gap: 8 }}>
        <Picker
          label={t('wallet.staff_member')}
          value={who}
          options={(staff.data ?? []).map((s) => ({ value: s.profile_id, label: `${s.name} · ${s.roles.map((r) => t(`roles.${r}`)).join(', ')}` }))}
          onChange={setWho}
          testID="wallet-staff-pick"
        />
        <TextInput mode="outlined" dense keyboardType="number-pad" label={t('wallet.amount')} value={amount} onChangeText={(v) => setAmount(v.replace(/\D/g, ''))} testID="wallet-staff-amount" />
        <TextInput mode="outlined" dense label={t('wallet.reason')} placeholder={t('wallet.reason_hint')} value={reason} onChangeText={setReason} testID="wallet-staff-reason" />
        {invalid ? <HelperText type="error">{t(invalid, { min: formatXAF(w.limits.min), max: formatXAF(w.limits.max) })}</HelperText> : null}
        {msg ? <HelperText type="info" testID="wallet-staff-msg">{msg}</HelperText> : null}
      </Card.Content>
      <Card.Actions>
        <Button mode="contained" icon="account-cash" disabled={!person || !n || !!invalid || reason.trim().length < 2} onPress={() => setOpen(true)} testID="wallet-staff-go">
          {t('wallet.pay')}
        </Button>
      </Card.Actions>
      {person && open ? (
        <PayoutDialog
          visible={open}
          centreId={centreId}
          title={t('wallet.pay_person', { name: person.name })}
          amount={n}
          fee={payoutFee(n, w.limits)}
          defaultPhone={person.phone}
          request={{ kind: 'staff_payment', recipient_id: person.profile_id, amount: n, reason: reason.trim() }}
          onDismiss={() => setOpen(false)}
          onDone={(r: PayoutResult) => {
            setOpen(false);
            setMsg(t(`wallet.result.${r.status}`, { amount: formatXAF(r.amount) }));
            setAmount('');
            setReason('');
            onDone();
          }}
        />
      ) : null}
    </Card>
  );
}

/** Owner: centre balance from online payments and passes, withdrawals, staff payments, history. */
export default function WalletScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const wallet = useAsync(() => getWallet(centreId!), [centreId], !!centreId);
  const [tab, setTab] = useState<'withdraw' | 'staff' | 'history'>('withdraw');
  return (
    <Screen testID="wallet-screen" refreshing={wallet.loading} onRefresh={wallet.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('wallet.title') }} />
      <AsyncView state={wallet}>
        {(w) => (
          <>
            <StatGrid>
              <StatCard testID="wallet-balance" icon="wallet" label={t('wallet.balance')} value={formatXAF(w.balance)} tone={w.balance > 0 ? 'good' : undefined} />
              <StatCard icon="arrow-down-bold" label={t('wallet.month_in')} value={formatXAF(w.month_in)} />
              <StatCard icon="arrow-up-bold" label={t('wallet.month_out')} value={formatXAF(w.month_out)} />
              <StatCard icon="timer-sand" label={t('wallet.open')} value={formatXAF(w.open_payouts)} />
            </StatGrid>
            <Text variant="bodySmall">{t('wallet.hint')}</Text>
            {!w.online_payments ? <Text variant="bodySmall" testID="wallet-online-off">{t('wallet.online_off')}</Text> : null}
            <Text variant="bodySmall">
              {t('wallet.limits', { used: formatXAF(w.limits.used_today), daily: formatXAF(w.limits.daily) })}
            </Text>
            <SegmentedButtons
              value={tab}
              onValueChange={(v) => setTab(v as typeof tab)}
              buttons={[
                { value: 'withdraw', label: t('wallet.tab_withdraw'), testID: 'wallet-tab-withdraw' },
                { value: 'staff', label: t('wallet.tab_staff'), testID: 'wallet-tab-staff' },
                { value: 'history', label: t('wallet.tab_history'), testID: 'wallet-tab-history' },
              ]}
            />
            {tab === 'withdraw' ? (
              <>
                <Withdraw centreId={centreId!} w={w} onDone={wallet.reload} />
                <SectionTitle>{t('wallet.accounts')}</SectionTitle>
                {w.accounts.map((a) => (
                  <Card key={a.id} mode="outlined" testID="wallet-account">
                    <Card.Title
                      title={`${a.operator === 'orange' ? 'Orange Money' : 'MTN MoMo'} · ${maskPhone(a.phone)}`}
                      subtitle={`${a.verified_name ?? a.holder_name}${a.active ? '' : ` · ${t('wallet.usable_from', { date: formatDateTime(a.active_from) })}`}`}
                      right={() => (
                        <Button
                          compact
                          onPress={async () => {
                            await removePayoutAccount(a.id);
                            wallet.reload();
                          }}
                          testID="wallet-account-remove"
                        >
                          {t('common.delete')}
                        </Button>
                      )}
                    />
                  </Card>
                ))}
                {w.accounts.length < 5 ? <AddAccount centreId={centreId!} onSaved={wallet.reload} /> : null}
              </>
            ) : null}
            {tab === 'staff' ? (
              <>
                <Text variant="bodySmall">{t('wallet.staff_hint')}</Text>
                <PayStaff centreId={centreId!} w={w} onDone={wallet.reload} />
              </>
            ) : null}
            {tab === 'history' ? (
              <>
                <SectionTitle>{t('wallet.payouts')}</SectionTitle>
                {w.payouts.length === 0 ? <Text variant="bodySmall">{t('wallet.no_payouts')}</Text> : null}
                {w.payouts.map((p) => (
                  <Card key={p.id} mode="outlined" testID="wallet-payout">
                    <Card.Title
                      title={`${t(`wallet.kind.${p.kind}`)} · ${formatXAF(p.amount)}`}
                      subtitle={`${p.recipient ?? p.recipient_name ?? ''} · ${maskPhone(p.phone)} · ${formatDateTime(p.created_at)}${p.error && p.status === 'failed' ? ` · ${p.error}` : ''}`}
                      right={() => <StatusChip label={t(`wallet.status.${p.status}`)} color={STATUS_COLOR[p.status]} />}
                      rightStyle={{ marginRight: 12 }}
                    />
                  </Card>
                ))}
                <SectionTitle>{t('wallet.entries')}</SectionTitle>
                {w.entries.map((e) => (
                  <Row key={e.id} style={{ justifyContent: "space-between" }}>
                    <Text style={{ flex: 1 }} numberOfLines={1}>
                      {`${formatDate(e.created_at)} · ${t(`wallet.entry.${e.kind}`)}${e.student || e.recipient ? ` · ${e.student ?? e.recipient}` : ''}`}
                    </Text>
                    <Text style={{ fontWeight: '700', color: e.amount > 0 ? '#0F9D58' : '#C62828' }}>
                      {`${e.amount > 0 ? '+' : '−'}${formatXAF(Math.abs(e.amount))}`}
                    </Text>
                  </Row>
                ))}
              </>
            ) : null}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
