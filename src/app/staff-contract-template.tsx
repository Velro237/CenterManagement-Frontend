import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, HelperText, Text, TextInput } from 'react-native-paper';

import { CONTRACT_PLACEHOLDERS, type ContractTemplate, getContractTemplate, saveContractTemplate } from '@/api/staff';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Panel, Screen, StatusChip } from '@/components/ui';
import { errorText } from '@/lib/errors';
import { useAsync } from '@/lib/useAsync';
import { palette, spacing } from '@/theme';

type Message = { ok: boolean; text: string } | null;

function TemplateEditor({ centreId, tpl, msg, setMsg, onSaved }: {
  centreId: string;
  tpl: ContractTemplate;
  msg: Message;
  setMsg: (m: Message) => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(tpl.title);
  const [body, setBody] = useState(tpl.body);
  const [sel, setSel] = useState<{ start: number; end: number }>({ start: tpl.body.length, end: tpl.body.length });
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const changed = title !== tpl.title || body !== tpl.body;

  const insert = (k: string) => {
    const tag = `{{${k}}}`;
    setBody((b) => b.slice(0, sel.start) + tag + b.slice(sel.end));
    setSel((s) => ({ start: s.start + tag.length, end: s.start + tag.length }));
  };
  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, text: ok });
      onSaved();
    } catch (e) {
      setMsg({ ok: false, text: errorText(t, e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <View style={styles.row}>
        <StatusChip label={tpl.is_default ? t('contracts.tpl_default') : t('contracts.tpl_own')} color={tpl.is_default ? palette.muted : palette.brand} />
      </View>
      <Text variant="bodySmall" style={styles.muted}>
        {t('contracts.tpl_hint')}
      </Text>
      <TextInput mode="outlined" label={t('contracts.contract_title')} value={title} onChangeText={setTitle} testID="tpl-title" />
      <Panel title={t('contracts.placeholders')} icon="code-braces">
        <Text variant="bodySmall" style={styles.muted}>
          {t('contracts.placeholders_hint')}
        </Text>
        <View style={[styles.row, { marginTop: spacing.sm }]}>
          {CONTRACT_PLACEHOLDERS.map((k) => (
            <Chip key={k} compact onPress={() => insert(k)} testID={`tpl-ph-${k}`}>
              {t(`contracts.ph.${k}`)}
            </Chip>
          ))}
        </View>
      </Panel>
      <TextInput
        mode="outlined"
        multiline
        label={t('contracts.text')}
        value={body}
        onChangeText={setBody}
        onSelectionChange={(e) => setSel(e.nativeEvent.selection)}
        style={styles.body}
        contentStyle={styles.bodyText}
        testID="tpl-body"
      />
      {msg ? <HelperText type={msg.ok ? 'info' : 'error'} testID="tpl-msg">{msg.text}</HelperText> : null}
      <View style={styles.row}>
        <Button mode="contained" icon="content-save-outline" loading={busy} disabled={busy || !changed || body.trim().length < 20 || !title.trim()} onPress={() => void run(() => saveContractTemplate(centreId, title, body), t('contracts.tpl_saved'))} testID="tpl-save">
          {t('common.save')}
        </Button>
        {!tpl.is_default ? (
          confirmReset ? (
            <Button textColor={palette.danger} disabled={busy} onPress={() => void run(() => saveContractTemplate(centreId, title, null), t('contracts.tpl_reset_done'))} testID="tpl-reset-confirm">
              {t('contracts.tpl_reset_confirm')}
            </Button>
          ) : (
            <Button icon="restore" onPress={() => setConfirmReset(true)} testID="tpl-reset">
              {t('contracts.tpl_reset')}
            </Button>
          )
        ) : null}
      </View>
    </>
  );
}

/** The centre's standard employment contract: every new contract starts from this text. */
export default function ContractTemplateScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  // kept here: the editor is mounted anew with the saved text, the confirmation has to survive that
  const [msg, setMsg] = useState<Message>(null);
  const state = useAsync(() => getContractTemplate(centreId!), [centreId], !!centreId);
  return (
    <Screen testID="contract-template-screen">
      <Stack.Screen options={{ headerShown: true, title: t('contracts.template') }} />
      <AsyncView state={state}>{(tpl) => <TemplateEditor key={`${tpl.updated_at}-${tpl.is_default}`} centreId={centreId!} tpl={tpl} msg={msg} setMsg={setMsg} onSaved={() => void state.reload()} />}</AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  muted: { color: palette.muted },
  body: { minHeight: 480 },
  bodyText: { minHeight: 480, fontSize: 14, lineHeight: 21 },
});
