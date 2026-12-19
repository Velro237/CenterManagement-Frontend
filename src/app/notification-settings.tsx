import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Checkbox, HelperText, List, Switch, Text } from 'react-native-paper';

import { type Channel, CHANNELS, getMyPrefs, isEnabled, type Kind, type MyPrefs, setPref } from '@/api/notify';
import { AsyncView, Screen } from '@/components/ui';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

const ICON: Record<Channel, string> = { whatsapp: 'whatsapp', sms: 'message-text-outline', email: 'email-outline', push: 'bell-ring-outline' };

function ChannelCard({ channel, data, onChange }: { channel: Channel; data: MyPrefs; onChange: (k: Kind | '*', v: boolean) => Promise<void> }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const on = isEnabled(data.prefs, channel, '*');
  const missing =
    (channel === 'email' && !data.has_email) || ((channel === 'sms' || channel === 'whatsapp') && !data.has_phone) || (channel === 'push' && data.push_devices === 0);
  return (
    <Card mode="outlined" testID={`pref-${channel}`}>
      <Card.Title
        title={t(`notify.channel.${channel}`)}
        subtitle={missing ? t(`notify.missing.${channel}`) : undefined}
        subtitleNumberOfLines={2}
        left={(p) => <List.Icon {...p} icon={ICON[channel]} />}
        right={() => <Switch testID={`pref-${channel}-all`} value={on} onValueChange={(v) => void onChange('*', v)} style={{ marginRight: 12 }} />}
      />
      {on ? (
        <Card.Content>
          <List.Accordion title={t('notify.per_kind')} expanded={open} onPress={() => setOpen(!open)} testID={`pref-${channel}-details`}>
            {data.kinds.map((k) => (
              <Checkbox.Item
                key={k}
                testID={`pref-${channel}-${k}`}
                label={t(`notify.kind.${k}`)}
                status={isEnabled(data.prefs, channel, k) ? 'checked' : 'unchecked'}
                onPress={() => void onChange(k, !isEnabled(data.prefs, channel, k))}
              />
            ))}
          </List.Accordion>
        </Card.Content>
      ) : null}
    </Card>
  );
}

export default function NotificationSettingsScreen() {
  const { t } = useTranslation();
  const state = useAsync(() => getMyPrefs(), []);
  const [error, setError] = useState<string | null>(null);
  return (
    <Screen testID="notification-settings">
      <Stack.Screen options={{ headerShown: true, title: t('notify.settings_title') }} />
      <Text>{t('notify.settings_hint')}</Text>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <AsyncView state={state}>
        {(d) => (
          <>
            {CHANNELS.map((c) => (
              <ChannelCard
                key={c}
                channel={c}
                data={d}
                onChange={async (k, v) => {
                  setError(null);
                  // optimistic: show the new state at once (slow networks), then confirm from the server
                  state.setData({ ...d, prefs: [...d.prefs.filter((p) => !(p.channel === c && p.kind === k)), { channel: c, kind: k, enabled: v }] });
                  try {
                    await setPref(c, k, v);
                  } catch (e) {
                    setError(errorText(t, e));
                  }
                  await state.reload();
                }}
              />
            ))}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}
