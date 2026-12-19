import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Dialog, HelperText, Portal, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { listTemplates, previewTemplate, saveTemplate, type TemplateRow, unknownPlaceholders } from '@/api/notify';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Screen, StatusChip } from '@/components/ui';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

function EditDialog({ row, centreId, onClose }: { row: TemplateRow; centreId: string; onClose: (saved: boolean) => void }) {
  const { t } = useTranslation();
  const [body, setBody] = useState(row.custom ?? row.default);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bad = unknownPlaceholders(body, row.default);
  const run = async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorText(t, e));
    }
  };
  return (
    <Dialog visible onDismiss={() => onClose(false)} style={{ maxWidth: 600, width: '94%', alignSelf: 'center' }}>
      <Dialog.Title>{t(`notify.kind.${row.kind}`)}</Dialog.Title>
      <Dialog.Content style={{ gap: 8 }}>
        <TextInput testID="template-body" mode="outlined" multiline numberOfLines={5} value={body} onChangeText={setBody} />
        <HelperText type={bad.length ? 'error' : 'info'}>
          {bad.length ? t('notify.unknown_vars', { vars: bad.join(', ') }) : t('notify.vars_hint', { vars: '{{centre}}, {{name}}' })}
        </HelperText>
        {preview ? (
          <Text testID="template-preview" variant="bodySmall">
            {preview}
          </Text>
        ) : null}
        {error ? <HelperText type="error">{error}</HelperText> : null}
      </Dialog.Content>
      <Dialog.Actions>
        <Button testID="template-reset" onPress={() => void run(async () => (await saveTemplate(centreId, row.kind, row.lang, null), onClose(true)))}>
          {t('notify.use_default')}
        </Button>
        <Button testID="template-preview-btn" onPress={() => void run(async () => setPreview(await previewTemplate(centreId, row.kind, row.lang, body)))}>
          {t('notify.preview')}
        </Button>
        <Button
          mode="contained"
          testID="template-save"
          disabled={bad.length > 0 || body.trim().length < 5}
          onPress={() => void run(async () => (await saveTemplate(centreId, row.kind, row.lang, body), onClose(true)))}
        >
          {t('common.save')}
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

export default function NotificationTemplatesScreen() {
  const { t, i18n } = useTranslation();
  const { centreId, role } = useActive();
  const [lang, setLang] = useState<'fr' | 'en' | 'de'>(i18n.language === 'en' ? 'en' : i18n.language === 'de' ? 'de' : 'fr');
  const [edit, setEdit] = useState<TemplateRow | null>(null);
  const state = useAsync(() => listTemplates(centreId!), [centreId], !!centreId);
  return (
    <Screen testID="notification-templates" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('notify.templates_title') }} />
      <Text>{t('notify.templates_hint')}</Text>
      <SegmentedButtons
        value={lang}
        onValueChange={(v) => setLang(v as typeof lang)}
        buttons={(['fr', 'en', 'de'] as const).map((l) => ({ value: l, label: l.toUpperCase(), testID: `template-lang-${l}` }))}
      />
      <AsyncView state={state}>
        {(rows) => (
          <>
            {rows
              .filter((r) => r.lang === lang)
              .map((r) => (
                <Card key={`${r.kind}:${r.lang}`} mode="outlined" testID={`template-${r.kind}`}>
                  <Card.Title
                    title={t(`notify.kind.${r.kind}`)}
                    right={() => (r.custom ? <StatusChip label={t('notify.custom')} color="#0B5FFF" /> : null)}
                    rightStyle={{ marginRight: 12 }}
                  />
                  <Card.Content>
                    <Text variant="bodySmall">{r.custom ?? r.default}</Text>
                  </Card.Content>
                  {role === 'owner' ? (
                    <Card.Actions>
                      <Button testID={`template-edit-${r.kind}`} onPress={() => setEdit(r)}>
                        {t('common.edit')}
                      </Button>
                    </Card.Actions>
                  ) : null}
                </Card>
              ))}
          </>
        )}
      </AsyncView>
      <Portal>
        {edit ? (
          <EditDialog
            row={edit}
            centreId={centreId!}
            onClose={(saved) => {
              setEdit(null);
              if (saved) void state.reload();
            }}
          />
        ) : null}
      </Portal>
    </Screen>
  );
}
