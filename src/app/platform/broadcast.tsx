import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Checkbox, HelperText, SegmentedButtons, TextInput } from 'react-native-paper';

import { type Audience, broadcast, listAdminCentres } from '@/api/admin';
import { AsyncView, Screen, SectionTitle } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';
import { useAsync } from '@/lib/useAsync';

export default function BroadcastScreen() {
  const { t } = useTranslation();
  const centres = useAsync(() => listAdminCentres(), []);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<Audience>('owners');
  const [selected, setSelected] = useState<string[]>([]);
  const [sent, setSent] = useState<number | null>(null);
  const a = useAction();
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return (
    <Screen testID="broadcast-screen">
      <Stack.Screen options={{ headerShown: true, title: t('platform.broadcast') }} />
      <TextInput testID="broadcast-title" mode="outlined" label={t('platform.msg_title')} value={title} onChangeText={setTitle} />
      <TextInput testID="broadcast-body" mode="outlined" label={t('platform.msg_body')} value={body} onChangeText={setBody} multiline numberOfLines={4} />
      <SegmentedButtons
        value={audience}
        onValueChange={(v) => setAudience(v as Audience)}
        buttons={(['owners', 'staff', 'all'] as const).map((v) => ({ value: v, label: t(`platform.audience.${v}`), testID: `audience-${v}` }))}
      />
      <SectionTitle>{t('platform.only_centres')}</SectionTitle>
      <AsyncView state={centres}>
        {(rows) => (
          <>
            {rows.map((c) => (
              <Checkbox.Item key={c.id} label={`${c.name} · ${c.city}`} status={selected.includes(c.id) ? 'checked' : 'unchecked'} onPress={() => toggle(c.id)} />
            ))}
          </>
        )}
      </AsyncView>
      {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
      {sent != null ? <HelperText type="info" testID="broadcast-sent">{t('platform.sent', { count: sent })}</HelperText> : null}
      <Button
        testID="broadcast-send"
        mode="contained"
        icon="send"
        loading={a.busy}
        disabled={a.busy || !title.trim() || !body.trim()}
        onPress={async () => {
          const n = await a.run(() => broadcast(title, body, audience, selected));
          if (n != null) {
            setSent(n);
            setTitle('');
            setBody('');
          }
        }}
      >
        {t('platform.send')}
      </Button>
      <Button onPress={() => router.back()}>{t('common.back')}</Button>
    </Screen>
  );
}
