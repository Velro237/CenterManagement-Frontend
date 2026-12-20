import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Checkbox, HelperText, List, Text, TextInput } from 'react-native-paper';

import {
  addOwner,
  type AdminCentre,
  CENTRE_LIMIT_KEYS,
  type CentreDetail,
  type CentreLimitKey,
  commissionError,
  getCentreDetail,
  limitsPatch,
  listAdminCentres,
  setCentreStatus,
  setMembershipStatus,
  updateCentre,
} from '@/api/admin';
import { sendLoginLink } from '@/api/teaching';
import { BarList } from '@/components/finance';
import { AsyncView, Row, Screen, SectionTitle, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { CentreLanguagesCard } from '@/features/platform/CentreLanguages';
import { CentreModulesCard } from '@/features/platform/CentreModulesCard';
import { BranchRightCard } from '@/features/org/BranchRightCard';
import { CENTRE_STATUS_COLORS } from '@/features/platform/PlatformConsole';
import { useAction } from '@/features/platform/useAction';
import { monthLabel } from '@/features/polish/BarChart';
import { EMAIL_LOGIN } from '@/config';
import { LoginAccessButton } from '@/features/access/LoginAccess';
import { errorText } from '@/lib/errors';
import { formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

function MasterData({ c, onSaved }: { c: AdminCentre; onSaved: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState({ name: c.name, city: c.city, phone: c.contact.phone ?? '', email: c.contact.email ?? '', address: c.contact.address ?? '' });
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const a = useAction();
  return (
    <Card mode="outlined">
      <Card.Title title={t('platform.master_data')} />
      <Card.Content style={{ gap: 8 }}>
        <TextInput testID="edit-centre-name" mode="outlined" label={t('common.name')} value={f.name} onChangeText={set('name')} />
        <TextInput mode="outlined" label={t('platform.city')} value={f.city} onChangeText={set('city')} />
        <TextInput mode="outlined" label={t('common.phone')} value={f.phone} onChangeText={set('phone')} />
        <TextInput mode="outlined" label={t('common.email')} value={f.email} onChangeText={set('email')} autoCapitalize="none" />
        <TextInput mode="outlined" label={t('platform.address')} value={f.address} onChangeText={set('address')} />
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Button
          mode="contained-tonal"
          loading={a.busy}
          disabled={a.busy || f.name.trim().length < 2 || !f.city.trim()}
          testID="save-master"
          onPress={async () => {
            const contact = Object.fromEntries(Object.entries({ ...c.contact, phone: f.phone, email: f.email, address: f.address }).filter(([, v]) => v && String(v).trim()));
            await a.run(() => updateCentre(c.id, { name: f.name, city: f.city, contact }));
            onSaved();
          }}
        >
          {t('common.save')}
        </Button>
      </Card.Content>
    </Card>
  );
}

function CommissionAndLimits({ c, onSaved }: { c: AdminCentre; onSaved: () => void }) {
  const { t } = useTranslation();
  const [price, setPrice] = useState(String(c.commission_settings.app_pass_price ?? ''));
  const [share, setShare] = useState(String(c.commission_settings.centre_share ?? ''));
  const [lim, setLim] = useState<Record<CentreLimitKey, string>>(
    () => Object.fromEntries(CENTRE_LIMIT_KEYS.map((k) => [k, c.limits[k] != null ? String(c.limits[k]) : ''])) as Record<CentreLimitKey, string>,
  );
  const a = useAction();
  const cErr = commissionError(price, share);
  const limits = limitsPatch(lim);
  const platformShare = Number(price) - Number(share);
  return (
    <Card mode="outlined">
      <Card.Title title={t('platform.commission_limits')} />
      <Card.Content style={{ gap: 8 }}>
        <Row>
          <TextInput testID="pass-price" style={{ flex: 1 }} mode="outlined" label={t('platform.pass_price')} value={price} onChangeText={setPrice} keyboardType="number-pad" />
          <TextInput testID="centre-share" style={{ flex: 1 }} mode="outlined" label={t('platform.centre_share')} value={share} onChangeText={setShare} keyboardType="number-pad" />
        </Row>
        {cErr ? <HelperText type="error">{t(cErr)}</HelperText> : <HelperText type="info">{t('platform.platform_share', { amount: formatXAF(platformShare) })}</HelperText>}
        <HelperText type="info">{t('plan.centre_limits_hint')}</HelperText>
        <Row>
          {CENTRE_LIMIT_KEYS.map((k) => (
            <TextInput
              key={k}
              testID={k === 'max_students' ? 'max-students' : `limit-${k}`}
              style={{ flex: 1, minWidth: 120 }}
              mode="outlined"
              label={t(`plan.limit.${k}`)}
              value={lim[k]}
              onChangeText={(v) => setLim((x) => ({ ...x, [k]: v }))}
              keyboardType="number-pad"
              placeholder="∞"
            />
          ))}
        </Row>
        {!limits ? <HelperText type="error">{t('platform.errors.limits')}</HelperText> : null}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Button
          mode="contained-tonal"
          loading={a.busy}
          disabled={a.busy || !!cErr || !limits}
          testID="save-commission"
          onPress={async () => {
            await a.run(() => updateCentre(c.id, { commission_settings: { app_pass_price: Number(price), centre_share: Number(share) }, limits }));
            onSaved();
          }}
        >
          {t('common.save')}
        </Button>
      </Card.Content>
    </Card>
  );
}

function StatusCard({ c, onSaved }: { c: AdminCentre; onSaved: () => void }) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const a = useAction();
  const suspended = c.status === 'suspended';
  return (
    <Card mode="outlined">
      <Card.Title title={t('common.status')} right={() => <StatusChip label={t(`platform.status.${c.status}`)} color={CENTRE_STATUS_COLORS[c.status]} />} />
      <Card.Content style={{ gap: 8 }}>
        {suspended ? <Text>{c.status_reason}</Text> : <TextInput testID="suspend-reason" mode="outlined" label={t('platform.suspend_reason')} value={reason} onChangeText={setReason} />}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Button
          mode={suspended ? 'contained' : 'outlined'}
          icon={suspended ? 'lock-open-variant-outline' : 'lock-outline'}
          loading={a.busy}
          disabled={a.busy || (!suspended && reason.trim().length < 5)}
          testID={suspended ? 'reactivate-centre' : 'suspend-centre'}
          onPress={async () => {
            await a.run(() => setCentreStatus(c.id, suspended ? 'active' : 'suspended', reason));
            setReason('');
            onSaved();
          }}
        >
          {suspended ? t('platform.reactivate') : t('platform.suspend')}
        </Button>
      </Card.Content>
    </Card>
  );
}

function OwnersCard({ c, onSaved, info, setInfo }: { c: AdminCentre; onSaved: () => void; info: string | null; setInfo: (s: string | null) => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState({ full_name: '', phone: '', email: '' });
  const [replace, setReplace] = useState(false);
  const a = useAction();
  // login e-mail (invitation or password link): without it a new owner has no way in unless SMS login is set up
  const sendLink = async (membershipId: string) => {
    setInfo(null);
    try {
      const r = await sendLoginLink(membershipId);
      setInfo(t(r.sent === 'invite' ? 'staff.link_sent' : 'staff.reset_sent', { email: r.email }));
    } catch (e) {
      setInfo(t('staff.link_failed', { error: errorText(t, e) }));
    }
  };
  return (
    <Card mode="outlined">
      <Card.Title title={t('platform.owners')} />
      <Card.Content style={{ gap: 8 }}>
        {c.owners.map((o) => (
          <List.Item
            key={o.membership_id}
            title={o.name}
            description={[o.phone, o.email, o.has_account ? null : t('staff.no_account')].filter(Boolean).join(' · ')}
            left={(p) => <List.Icon {...p} icon="account-tie" />}
            right={() =>
              EMAIL_LOGIN && o.email ? (
                <Button compact icon="email-send-outline" onPress={() => void sendLink(o.membership_id)} testID={`owner-link-${o.membership_id}`}>
                  {t('staff.send_link')}
                </Button>
              ) : o.email || o.phone ? (
                <LoginAccessButton
                  profileId={o.profile_id}
                  centreId={c.id}
                  name={o.name}
                  phone={o.phone}
                  hasLogin={o.has_account}
                  onDone={onSaved}
                  testID={`owner-access-${o.membership_id}`}
                />
              ) : null
            }
          />
        ))}
        {info ? <HelperText type="info" testID="owner-link-info">{info}</HelperText> : null}
        <TextInput testID="new-owner-name" mode="outlined" label={t('common.name')} value={f.full_name} onChangeText={(v) => setF((x) => ({ ...x, full_name: v }))} />
        <Row>
          <TextInput style={{ flex: 1 }} mode="outlined" label={t('common.phone')} value={f.phone} onChangeText={(v) => setF((x) => ({ ...x, phone: v }))} keyboardType="phone-pad" />
          <TextInput style={{ flex: 1 }} mode="outlined" label={t('common.email')} value={f.email} onChangeText={(v) => setF((x) => ({ ...x, email: v }))} autoCapitalize="none" />
        </Row>
        <Checkbox.Item label={t('platform.replace_owners')} status={replace ? 'checked' : 'unchecked'} onPress={() => setReplace(!replace)} testID="replace-owners" />
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Button
          mode="contained-tonal"
          icon="account-plus"
          loading={a.busy}
          disabled={a.busy || !f.full_name.trim() || (!f.phone.trim() && !f.email.trim())}
          testID="add-owner"
          onPress={async () => {
            const ok = await a.run(() => addOwner(c.id, f, replace));
            if (ok) {
              if (EMAIL_LOGIN && f.email.trim()) await sendLink(ok);
              setF({ full_name: '', phone: '', email: '' });
              setReplace(false);
            }
            onSaved();
          }}
        >
          {replace ? t('platform.replace_owner') : t('platform.add_owner')}
        </Button>
      </Card.Content>
    </Card>
  );
}

/** Support view: KPIs + staff, behind a logged reason. */
function SupportView({ centreId }: { centreId: string }) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState<CentreDetail | null>(null);
  const a = useAction();
  const load = async () => {
    const d = await a.run(() => getCentreDetail(centreId, reason.trim()));
    if (d) setDetail(d);
  };
  if (!detail) {
    return (
      <Card mode="outlined">
        <Card.Title title={t('platform.support_view')} subtitle={t('platform.support_hint')} subtitleNumberOfLines={3} />
        <Card.Content style={{ gap: 8 }}>
          <TextInput testID="support-reason" mode="outlined" label={t('platform.support_reason')} value={reason} onChangeText={setReason} />
          {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
          <Button mode="outlined" icon="eye-outline" disabled={a.busy || reason.trim().length < 5} loading={a.busy} onPress={() => void load()} testID="open-support">
            {t('platform.open_support')}
          </Button>
        </Card.Content>
      </Card>
    );
  }
  const k = detail.kpis;
  return (
    <>
      <SectionTitle>{t('platform.support_view')}</SectionTitle>
      <StatGrid>
        <StatCard testID="detail-students" icon="account-group" label={t('platform.students')} value={k.students} />
        <StatCard icon="google-classroom" label={t('platform.classes')} value={k.classes} />
        <StatCard icon="cash" label={t('platform.income_month')} value={formatXAF(k.income_month)} />
        <StatCard icon="cash-clock" tone="warn" label={t('dashboard.unpaid')} value={formatXAF(k.unpaid_total)} />
        <StatCard icon="hand-coin" tone="good" label={t('platform.commission_month')} value={formatXAF(k.platform_commission_month)} />
        <StatCard icon="ticket-confirmation-outline" label={t('platform.active_passes')} value={k.active_passes} />
        <StatCard icon="robot-outline" label={t('platform.ai_30d')} value={`$${k.ai_cost_30d}`} />
        <StatCard icon="alert-circle-outline" tone={k.open_events ? 'bad' : undefined} label={t('platform.open_events')} value={k.open_events} />
      </StatGrid>
      <BarList items={detail.income_by_month.map((m) => ({ label: monthLabel(m.month), value: Number(m.amount) }))} />
      <SectionTitle>{t('staff.title')}</SectionTitle>
      {detail.members.map((m) => (
        <List.Item
          key={m.membership_id}
          testID={`member-${m.membership_id}`}
          title={m.name}
          description={[t(`roles.${m.role}`), m.phone, m.email].filter(Boolean).join(' · ')}
          right={() => (
            <Row>
              <StatusChip label={t(`staff.status.${m.status}`)} color={m.status === 'active' ? '#0F9D58' : '#C62828'} />
              {m.role !== 'owner' ? (
                <Button
                  compact
                  disabled={a.busy}
                  onPress={async () => {
                    await a.run(() => setMembershipStatus(m.membership_id, m.status === 'active' ? 'suspended' : 'active', reason.trim()));
                    await load();
                  }}
                >
                  {m.status === 'active' ? t('staff.suspend') : t('staff.activate')}
                </Button>
              ) : null}
            </Row>
          )}
        />
      ))}
      {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
    </>
  );
}

export default function CentreAdminScreen() {
  const { t } = useTranslation();
  const { id, info: initialInfo } = useLocalSearchParams<{ id: string; info?: string }>();
  const list = useAsync(() => listAdminCentres(), []);
  // result of the owner login e-mail; kept here because the owners card remounts after a reload
  const [ownerInfo, setOwnerInfo] = useState<string | null>(initialInfo ?? null);
  const c = list.data?.find((x) => x.id === id);
  return (
    <Screen testID="centre-admin-screen" refreshing={list.loading} onRefresh={list.reload}>
      <Stack.Screen options={{ headerShown: true, title: c?.name ?? t('platform.centre') }} />
      <AsyncView state={list}>
        {() =>
          c ? (
            <>
              {/* keys remount a card with fresh form values after the server data changed */}
              <StatusCard key={`s:${c.status}`} c={c} onSaved={() => void list.reload()} />
              <MasterData key={`m:${JSON.stringify([c.name, c.city, c.contact])}`} c={c} onSaved={() => void list.reload()} />
              <CommissionAndLimits key={`c:${JSON.stringify([c.commission_settings, c.limits])}`} c={c} onSaved={() => void list.reload()} />
              <Button mode="outlined" icon="tag-outline" onPress={() => router.push(`/platform/plans?centre=${c.id}`)} testID="centre-plan-open">
                {t('plan.manage_centre')}
              </Button>
              <CentreLanguagesCard centreId={c.id} />
              <CentreModulesCard centreId={c.id} />
              <BranchRightCard centreId={c.id} />
              <OwnersCard key={`o:${c.owners.map((o) => o.membership_id).join()}`} c={c} onSaved={() => void list.reload()} info={ownerInfo} setInfo={setOwnerInfo} />
              <SupportView centreId={c.id} />
            </>
          ) : (
            <Text>{t('platform.no_centres')}</Text>
          )
        }
      </AsyncView>
    </Screen>
  );
}
