import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import { contractDraft, contractPdf, deleteContract, getContract, saveContract } from '@/api/staff';
import { DateInput } from '@/components/DateInput';
import { ErrorView, Loading, Panel, Screen, StatusChip } from '@/components/ui';
import { errorText } from '@/lib/errors';
import { formatDate, isoDate } from '@/lib/format';
import { openUrlFrom } from '@/lib/open';
import { palette, spacing } from '@/theme';

/**
 * Contract for one staff member. "new": the standard text (centre template) filled with the person's data, ready to edit.
 * Draft: edit, save, mark as signed, PDF, delete. Signed: read only + PDF.
 */
export default function StaffContractScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id: string; membership?: string }>();
  const [id, setId] = useState<string | null>(params.id === 'new' ? null : String(params.id));
  const [membership, setMembership] = useState<string | null>(params.membership ? String(params.membership) : null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [status, setStatus] = useState<'draft' | 'signed'>('draft');
  const [signedOn, setSignedOn] = useState<string | null>(null);
  const [signDate, setSignDate] = useState(isoDate());
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirm, setConfirm] = useState<'sign' | 'delete' | 'reset' | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        if (params.id === 'new') {
          const d = await contractDraft(String(params.membership));
          if (!live) return;
          setTitle(d.title);
          setBody(d.body);
          setDirty(true);
        } else {
          const c = await getContract(String(params.id));
          if (!live) return;
          setTitle(c.title);
          setBody(c.body);
          setStatus(c.status);
          setSignedOn(c.signed_on);
          setMembership(c.membership_id);
        }
      } catch (e) {
        if (live) setLoadError(e as Error);
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [params.id, params.membership]);

  const signed = status === 'signed';
  const valid = title.trim().length > 0 && body.trim().length >= 20;

  const save = async (sign = false) => {
    setBusy(true);
    setMsg(null);
    setConfirm(null);
    try {
      const newId = await saveContract({ id, membershipId: id ? null : membership, title, body, sign, signedOn: sign ? signDate : null });
      setId(newId);
      setDirty(false);
      if (sign) {
        setStatus('signed');
        setSignedOn(signDate);
      }
      if (!id) router.setParams({ id: newId, membership: undefined as never });
      setMsg({ ok: true, text: sign ? t('contracts.signed_done') : t('contracts.saved') });
    } catch (e) {
      setMsg({ ok: false, text: errorText(t, e) });
    } finally {
      setBusy(false);
    }
  };

  const regenerate = async () => {
    if (!membership) return;
    setConfirm(null);
    setBusy(true);
    try {
      const d = await contractDraft(membership);
      setTitle(d.title);
      setBody(d.body);
      setDirty(true);
    } catch (e) {
      setMsg({ ok: false, text: errorText(t, e) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!id) return router.back();
    setBusy(true);
    try {
      await deleteContract(id);
      router.back();
    } catch (e) {
      setMsg({ ok: false, text: errorText(t, e) });
      setBusy(false);
    }
  };

  if (loading) return <Loading />;
  if (loadError) return <ErrorView error={loadError} />;

  return (
    <Screen testID="contract-screen">
      <Stack.Screen options={{ headerShown: true, title: title || t('contracts.title') }} />
      <View style={styles.row}>
        <StatusChip label={t(`contracts.status.${status}`)} color={signed ? palette.success : palette.warning} />
        {signed && signedOn ? <Text variant="bodySmall">{t('contracts.signed_on', { date: formatDate(signedOn) })}</Text> : null}
        {!id ? <Text variant="bodySmall" style={styles.muted}>{t('contracts.not_saved')}</Text> : null}
      </View>
      {!signed ? (
        <Text variant="bodySmall" style={styles.muted}>
          {t('contracts.edit_hint')}
        </Text>
      ) : null}
      <TextInput mode="outlined" label={t('contracts.contract_title')} value={title} editable={!signed} onChangeText={(v) => { setTitle(v); setDirty(true); }} testID="contract-title" />
      <TextInput
        mode="outlined"
        multiline
        label={t('contracts.text')}
        value={body}
        editable={!signed}
        onChangeText={(v) => {
          setBody(v);
          setDirty(true);
        }}
        style={styles.body}
        contentStyle={styles.bodyText}
        testID="contract-body"
      />
      {msg ? (
        <HelperText type={msg.ok ? 'info' : 'error'} testID="contract-msg">
          {msg.text}
        </HelperText>
      ) : null}
      {!signed ? (
        <View style={styles.row}>
          <Button mode="contained" icon="content-save-outline" disabled={busy || !valid} loading={busy} onPress={() => void save(false)} testID="contract-save">
            {t('contracts.save_draft')}
          </Button>
          {id && !dirty ? (
            <Button mode="outlined" icon="file-pdf-box" disabled={busy} onPress={() => void openUrlFrom(async () => (await contractPdf(id)).url)} testID="contract-pdf">
              {t('contracts.pdf')}
            </Button>
          ) : null}
          {membership ? (
            confirm === 'reset' ? (
              <Button textColor={palette.danger} onPress={() => void regenerate()} testID="contract-reset-confirm">
                {t('contracts.reset_confirm')}
              </Button>
            ) : (
              <Button icon="refresh" disabled={busy} onPress={() => setConfirm('reset')} testID="contract-reset">
                {t('contracts.reset')}
              </Button>
            )
          ) : null}
        </View>
      ) : (
        <View style={styles.row}>
          <Button mode="contained" icon="file-pdf-box" onPress={() => void openUrlFrom(async () => (await contractPdf(id!)).url)} testID="contract-pdf">
            {t('contracts.pdf')}
          </Button>
        </View>
      )}
      {!signed ? (
        <Panel title={t('contracts.sign_title')} icon="draw-pen" testID="contract-sign-panel">
          <Text variant="bodySmall" style={styles.muted}>
            {t('contracts.sign_hint')}
          </Text>
          <View style={[styles.row, { marginTop: spacing.sm }]}>
            <DateInput mode="outlined" dense style={{ minWidth: 160 }} label={t('contracts.signed_date')} value={signDate} onChangeText={setSignDate} testID="contract-sign-date" />
            {confirm === 'sign' ? (
              <Button mode="contained" buttonColor={palette.success} disabled={busy || !valid} onPress={() => void save(true)} testID="contract-sign-confirm">
                {t('contracts.sign_confirm')}
              </Button>
            ) : (
              <Button mode="contained-tonal" icon="check-decagram" disabled={busy || !valid} onPress={() => setConfirm('sign')} testID="contract-sign">
                {t('contracts.mark_signed')}
              </Button>
            )}
            {confirm === 'delete' ? (
              <Button textColor={palette.danger} onPress={() => void remove()} testID="contract-delete-confirm">
                {t('contracts.delete_confirm')}
              </Button>
            ) : (
              <Button icon="delete-outline" textColor={palette.danger} disabled={busy} onPress={() => setConfirm('delete')} testID="contract-delete">
                {id ? t('contracts.delete') : t('common.cancel')}
              </Button>
            )}
            {confirm ? <Button onPress={() => setConfirm(null)}>{t('common.cancel')}</Button> : null}
          </View>
        </Panel>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  muted: { color: palette.muted },
  body: { minHeight: 420 },
  bodyText: { minHeight: 420, fontSize: 14, lineHeight: 21 },
});
