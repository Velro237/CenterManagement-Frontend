import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Dialog, HelperText, List, Portal, Text } from 'react-native-paper';

import {
  type CentreConfig,
  type CentreConfigData,
  type ConfigChange,
  configPatch,
  getCatalogue,
  getCentreConfig,
  groupCatalogue,
  invalidSetting,
  MODULE_KEYS,
  saveCentreConfig,
  type SettingDef,
  valueText,
} from '@/api/centreConfig';
import { useActive, useAuth } from '@/auth/AuthProvider';
import { AsyncView, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { SettingField } from '@/features/settings/SettingField';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

function SettingsForm({ defs, data, centreId, onSaved }: { defs: SettingDef[]; data: CentreConfigData; centreId: string; onSaved: () => void }) {
  const { t } = useTranslation();
  const { refresh } = useAuth();
  const [draft, setDraft] = useState<CentreConfig>(data.config);
  const [preview, setPreview] = useState<ConfigChange[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const patch = configPatch(data.config, draft);
  const bad = invalidSetting(defs, patch);
  const byKey = (k: string) => defs.find((d) => d.key === k)!;

  const run = async (apply: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const r = await saveCentreConfig(centreId, patch, !apply);
      if (apply) {
        setPreview(null);
        await refresh();
        onSaved();
      } else setPreview(r.changes);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {groupCatalogue(defs).map((g) => (
        <Card key={g.group} mode="outlined" testID={`settings-group-${g.group}`}>
          <Card.Title title={t(`settings.group.${g.group}`)} />
          <Card.Content>
            {g.items.map((d) => (
              <SettingField key={d.key} def={d} value={draft[d.key]} onChange={(v) => setDraft((x) => ({ ...x, [d.key]: v }))} />
            ))}
          </Card.Content>
        </Card>
      ))}
      {bad ? <HelperText type="error">{t('settings.invalid', { key: t(`settings.key.${bad}`) })}</HelperText> : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button mode="contained" icon="eye-outline" testID="settings-preview" disabled={busy || !!bad || Object.keys(patch).length === 0} loading={busy} onPress={() => void run(false)}>
        {t('settings.preview', { count: Object.keys(patch).length })}
      </Button>
      <Portal>
        <Dialog visible={preview != null} onDismiss={() => setPreview(null)} style={{ maxWidth: 560, width: '94%', alignSelf: 'center' }}>
          <Dialog.Title>{t('settings.preview_title')}</Dialog.Title>
          <Dialog.ScrollArea style={{ maxHeight: 420 }}>
            {(preview ?? []).map((c) => (
              <List.Item
                key={c.key}
                testID={`preview-${c.key}`}
                title={t(`settings.key.${c.key}`)}
                description={`${valueText(t, byKey(c.key), c.from)} → ${valueText(t, byKey(c.key), c.to)}`}
                descriptionNumberOfLines={3}
              />
            ))}
            <Text variant="bodySmall" style={{ paddingVertical: 8 }}>
              {t('settings.forward_only')}
            </Text>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setPreview(null)}>{t('common.cancel')}</Button>
            <Button mode="contained" testID="settings-apply" loading={busy} disabled={busy} onPress={() => void run(true)}>
              {t('settings.apply')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const cat = useAsync(() => getCatalogue(), []);
  const cfg = useAsync(() => getCentreConfig(centreId!), [centreId], !!centreId);
  const [formKey, setFormKey] = useState(0);
  const [saved, setSaved] = useState(false);
  const state = {
    data: cat.data && cfg.data ? { defs: cat.data, data: cfg.data } : undefined,
    error: cat.error ?? cfg.error,
    loading: cat.loading || cfg.loading,
    reload: () => {
      void cat.reload();
      void cfg.reload();
    },
  };
  return (
    <Screen testID="settings-screen">
      <Stack.Screen options={{ headerShown: true, title: t('settings.title') }} />
      <Button mode="outlined" icon="domain" testID="open-centre-profile" onPress={() => router.push('/centre-profile')}>
        {t('ui.centre_profile')}
      </Button>
      {role === 'owner' ? (
        <Button mode="outlined" icon="auto-fix" testID="open-setup" onPress={() => router.push('/setup')}>
          {t('setup.open')}
        </Button>
      ) : null}
      <AsyncView state={state}>
        {({ defs, data }) => (
          <>
            <Card mode="outlined" testID="modules-card">
              <Card.Title title={t('modules.title')} subtitle={t('modules.platform_only')} subtitleNumberOfLines={3} />
              <Card.Content>
                {MODULE_KEYS.map((k) => (
                  <List.Item
                    key={k}
                    testID={`module-${k}`}
                    title={t(`modules.key.${k}`)}
                    right={() => <StatusChip label={data.modules[k] ? t('modules.on') : t('modules.off')} color={data.modules[k] ? '#0F9D58' : '#757575'} />}
                  />
                ))}
                <Text variant="bodySmall">{t(`materials.model.${data.materials_model}`)}</Text>
              </Card.Content>
            </Card>
            <SectionTitle>{t('settings.title')}</SectionTitle>
            {saved ? (
              <HelperText type="info" testID="settings-saved">
                {t('settings.saved')}
              </HelperText>
            ) : null}
            {role === 'owner' ? (
              <SettingsForm
                key={formKey}
                defs={defs}
                data={data}
                centreId={centreId!}
                onSaved={() => {
                  setSaved(true);
                  void cfg.reload().then(() => setFormKey((k) => k + 1));
                }}
              />
            ) : (
              defs.map((d) => <List.Item key={d.key} title={t(`settings.key.${d.key}`)} description={valueText(t, d, data.config[d.key])} />)
            )}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
