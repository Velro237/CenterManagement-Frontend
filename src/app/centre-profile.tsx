import * as ImagePicker from 'expo-image-picker';
import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import { centreLogoUrl, type CentreProfile, getCentreProfile, saveCentreProfile } from '@/api/centreProfile';
import { setCentreLogo } from '@/api/certificates';
import { useActive, useAuth } from '@/auth/AuthProvider';
import { AsyncView, Loading, Panel, Screen } from '@/components/ui';
import { CentreFields, centreForm, type CentreForm, centreFormValid } from '@/features/platform/CentreFields';
import { usePlatformStrings } from '@/i18n/platform';
import { errorText } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { uploadFile } from '@/lib/upload';
import { useAsync } from '@/lib/useAsync';
import { palette, radius, spacing } from '@/theme';

const COLORS = ['#0A5EFF', '#4F46E5', '#0F766E', '#15803D', '#B45309', '#B91C1C', '#BE185D', '#1F2937'];
const HEX = /^#[0-9a-fA-F]{6}$/;

/** Keys that changed; the server keeps the rest. */
function changed(next: Record<string, string | undefined>, saved: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(Object.entries(next).filter(([k, v]) => (v ?? '').trim() !== String(saved[k] ?? '')).map(([k, v]) => [k, (v ?? '').trim()]));
}

function Field({ label, value, testID }: { label: string; value?: string | null; testID?: string }) {
  return (
    <View style={styles.field}>
      <Text variant="bodySmall" style={styles.muted}>{label}</Text>
      <Text variant="bodyLarge" testID={testID}>{value || '—'}</Text>
    </View>
  );
}

function MasterData({ c, centreId, onSaved }: { c: CentreProfile; centreId: string; onSaved: () => void }) {
  const { t } = useTranslation();
  const { refresh } = useAuth();
  const [f, setF] = useState<CentreForm | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const d = c.details;
  const save = async () => {
    if (!f) return;
    setBusy(true);
    setError(null);
    try {
      await saveCentreProfile(centreId, { name: f.name, city: f.city, contact: changed(f.contact, c.contact), details: changed(f.details, d as Record<string, unknown>) });
      // the name also stands in the menu and the role switcher
      await refresh();
      setF(null);
      onSaved();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel
      title={t('centre.master_data')}
      icon="domain"
      testID="centre-data"
      right={c.can_edit && !f ? <Button compact icon="pencil" testID="centre-edit" onPress={() => { setError(null); setF(centreForm(c)); }}>{t('common.edit')}</Button> : undefined}
    >
      {f ? (
        <>
          <CentreFields value={f} onChange={setF} prefix="centre" own />
          {error ? <HelperText type="error" testID="centre-error">{error}</HelperText> : null}
          <View style={styles.row}>
            <Button mode="contained" icon="content-save-outline" testID="centre-save" loading={busy} disabled={busy || !centreFormValid(f)} onPress={() => void save()}>{t('common.save')}</Button>
            <Button disabled={busy} onPress={() => setF(null)}>{t('common.cancel')}</Button>
          </View>
        </>
      ) : (
        <View style={styles.fields}>
          <Field label={t('common.name')} value={c.name} testID="centre-value-name" />
          <Field label={t('centre.legal_name')} value={d.legal_name} />
          <Field label={t('centre.kind')} value={d.kind ? t(`centre.kinds.${d.kind}`) : null} />
          <Field label={t('platform.address')} value={[c.contact.address, d.district, c.city, d.region, d.country].filter(Boolean).join(', ')} testID="centre-value-address" />
          <Field label={t('common.phone')} value={c.contact.phone} testID="centre-value-phone" />
          <Field label={t('common.email')} value={c.contact.email} />
          <Field label={t('centre.website')} value={d.website} />
          <Field label={t('centre.contact_person')} value={[d.contact_person, d.contact_role].filter(Boolean).join(', ')} />
          <Field label={t('centre.registration_no')} value={d.registration_no} />
          <Field label={t('centre.tax_no')} value={d.tax_no} />
          <Field label={t('centre.authorisation_no')} value={d.authorisation_no} />
          <Field label={t('centre.opened_on')} value={d.opened_on ? formatDate(d.opened_on) : null} />
          {c.network ? <Field label={t('centre.network_title')} value={c.network} /> : null}
        </View>
      )}
    </Panel>
  );
}

function BrandingPanel({ c, centreId, onSaved }: { c: CentreProfile; centreId: string; onSaved: () => void }) {
  const { t } = useTranslation();
  const logo = useAsync(() => centreLogoUrl(centreId), [centreId, c.logo_path], !!c.logo_path);
  const [b, setB] = useState({ primary_color: c.branding.primary_color ?? '', slogan: c.branding.slogan ?? '', footer: c.branding.footer ?? '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const badColor = b.primary_color.trim() !== '' && !HEX.test(b.primary_color.trim());
  const patch = changed(b, c.branding as Record<string, unknown>);
  const color = !badColor && b.primary_color.trim() ? b.primary_color.trim() : '#0A5EFF';
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, text: t('common.saved') });
      onSaved();
    } catch (e) {
      setMsg({ ok: false, text: errorText(t, e) });
    } finally {
      setBusy(false);
    }
  };
  const pickLogo = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    const a = r.canceled ? null : r.assets[0];
    if (!a) return;
    await run(async () => setCentreLogo(centreId, await uploadFile('branding', `${centreId}/logo`, { uri: a.uri, name: a.fileName ?? 'logo.png', mimeType: a.mimeType ?? 'image/png', isImage: true }, { transparent: true, width: 800 })));
  };
  const address = [c.contact.address, c.city].filter(Boolean).join(', ');
  return (
    <Panel title={t('centre.branding')} icon="palette-outline" testID="centre-branding">
      <Text variant="bodySmall" style={styles.muted}>{t('centre.branding_hint')}</Text>
      <View style={styles.paper} testID="branding-preview">
        <View style={styles.paperHead}>
          {c.logo_path && logo.data ? <Image source={{ uri: logo.data }} style={styles.logo} resizeMode="contain" accessibilityLabel={t('certs.tpl.logo')} testID="centre-logo" /> : null}
          <View style={{ flex: 1, minWidth: 160 }}>
            <Text variant="titleLarge" style={{ color, fontWeight: '800' }}>{c.name}</Text>
            {b.slogan.trim() || c.details.legal_name ? <Text variant="bodySmall" style={styles.muted}>{b.slogan.trim() || c.details.legal_name}</Text> : null}
            <Text variant="bodySmall" style={styles.muted}>{address}</Text>
            <Text variant="bodySmall" style={styles.muted}>{[c.contact.phone, c.contact.email, c.details.website].filter(Boolean).join(' · ')}</Text>
          </View>
        </View>
        <View style={{ height: 2, backgroundColor: color, borderRadius: 1 }} />
        <Text variant="bodySmall" style={[styles.muted, { marginTop: spacing.md }]}>
          {[b.footer.trim(), [c.details.legal_name, c.details.registration_no, c.details.tax_no].filter(Boolean).join(' · ')].filter(Boolean).join('\n')}
        </Text>
      </View>
      {c.can_edit ? (
        <>
          <View style={styles.row}>
            <Button mode="outlined" icon="image" disabled={busy} testID="centre-logo-upload" onPress={() => void pickLogo()}>{c.logo_path ? t('centre.replace_logo') : t('certs.tpl.upload_logo')}</Button>
            <Button mode="text" icon="certificate-outline" onPress={() => router.push('/certificates/template')} testID="open-cert-template">{t('certs.template')}</Button>
          </View>
          <Text variant="labelLarge">{t('centre.color')}</Text>
          <View style={styles.row}>
            {COLORS.map((x) => (
              <Pressable
                key={x}
                accessibilityRole="radio"
                accessibilityLabel={x}
                accessibilityState={{ selected: x.toLowerCase() === b.primary_color.toLowerCase() }}
                testID={`brand-color-${x.slice(1)}`}
                onPress={() => setB({ ...b, primary_color: x })}
                style={[styles.swatch, { backgroundColor: x }, x.toLowerCase() === b.primary_color.toLowerCase() && styles.swatchOn]}
              />
            ))}
          </View>
          <TextInput mode="outlined" dense label={t('certs.tpl.color')} value={b.primary_color} onChangeText={(primary_color) => setB({ ...b, primary_color })} autoCapitalize="none" maxLength={7} error={badColor} testID="brand-color" />
          <TextInput mode="outlined" dense label={t('centre.slogan')} value={b.slogan} onChangeText={(slogan) => setB({ ...b, slogan })} maxLength={80} testID="brand-slogan" />
          <TextInput mode="outlined" dense label={t('centre.footer')} value={b.footer} onChangeText={(footer) => setB({ ...b, footer })} maxLength={160} testID="brand-footer" />
          {badColor ? <HelperText type="error">{t('certs.tpl.bad_color')}</HelperText> : null}
          {msg ? <HelperText type={msg.ok ? 'info' : 'error'} testID="branding-msg">{msg.text}</HelperText> : null}
          <Button mode="contained" icon="content-save-outline" style={{ alignSelf: 'flex-start' }} loading={busy} disabled={busy || badColor || Object.keys(patch).length === 0} testID="branding-save" onPress={() => void run(() => saveCentreProfile(centreId, { branding: patch }))}>
            {t('common.save')}
          </Button>
        </>
      ) : null}
    </Panel>
  );
}

/** Master data and branding of the own centre: everybody in the office reads them, the owner keeps them up to date. */
export default function CentreProfileScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const ready = usePlatformStrings(true);
  const state = useAsync(() => getCentreProfile(centreId!), [centreId], !!centreId);
  return (
    <Screen testID="centre-profile-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('ui.centre_profile') }} />
      {ready ? (
        <AsyncView state={state}>
          {(c) => (
            <>
              {!c.can_edit ? <HelperText type="info">{t('centre.read_only')}</HelperText> : null}
              <MasterData c={c} centreId={centreId!} onSaved={() => void state.reload()} />
              <BrandingPanel c={c} centreId={centreId!} onSaved={() => void state.reload()} />
            </>
          )}
        </AsyncView>
      ) : <Loading />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { color: palette.muted },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  field: { minWidth: 180, flexGrow: 1, flexBasis: '30%', gap: 2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  paper: { borderWidth: 1, borderColor: palette.line, borderRadius: radius.lg, padding: spacing.lg, backgroundColor: '#FFFFFF', gap: spacing.sm },
  paperHead: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, alignItems: 'center' },
  logo: { width: 110, height: 60 },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: '#FFFFFF' },
  swatchOn: { borderColor: palette.ink },
});
