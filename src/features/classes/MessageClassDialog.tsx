import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, HelperText, Portal, Switch, Text, TextInput } from 'react-native-paper';

import { messageClass, whatsappShareUrl } from '@/api/notify';
import { openUrl } from '@/lib/open';
import { errorText } from '@/lib/errors';

/** "Message to the class": app + channels of the centre, plus a ready-to-paste text for the class WhatsApp group. */
export function MessageClassDialog({
  classId,
  visible,
  onDismiss,
  parents = false,
}: {
  classId: string;
  visible: boolean;
  onDismiss: () => void;
  /** the centre links parents: offer to send a copy to them */
  parents?: boolean;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ sent: number; parents?: number; whatsapp_text: string } | null>(null);
  const [toParents, setToParents] = useState(false);
  const [copied, setCopied] = useState(false);
  const close = () => {
    setTitle('');
    setBody('');
    setResult(null);
    setCopied(false);
    setError(null);
    onDismiss();
  };
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={close} style={{ maxWidth: 560, width: '94%', alignSelf: 'center' }}>
        <Dialog.Title>{t('notify.class_message')}</Dialog.Title>
        <Dialog.Content style={{ gap: 8 }}>
          {result ? (
            <>
              <Text testID="class-message-sent">
                {t('notify.class_message_sent', { count: result.sent })}
                {result.parents ? ` ${t('notify.class_message_parents', { count: result.parents })}` : ''}
              </Text>
              <Text variant="labelMedium">{t('notify.whatsapp_group_text')}</Text>
              <Text testID="class-message-text" selectable variant="bodySmall">
                {result.whatsapp_text}
              </Text>
            </>
          ) : (
            <>
              <TextInput testID="class-message-title" mode="outlined" label={t('notify.msg_title')} value={title} onChangeText={setTitle} maxLength={80} />
              <TextInput testID="class-message-body" mode="outlined" label={t('notify.msg_body')} value={body} onChangeText={setBody} multiline numberOfLines={4} maxLength={1000} />
              {parents ? (
                <Text>
                  <Switch testID="class-message-parents" value={toParents} onValueChange={setToParents} /> {t('notify.include_parents')}
                </Text>
              ) : null}
            </>
          )}
          {error ? <HelperText type="error">{error}</HelperText> : null}
        </Dialog.Content>
        <Dialog.Actions>
          {result ? (
            <>
              <Button
                icon={copied ? 'check' : 'content-copy'}
                testID="class-message-copy"
                onPress={async () => {
                  await Clipboard.setStringAsync(result.whatsapp_text);
                  setCopied(true);
                }}
              >
                {t('notify.copy')}
              </Button>
              <Button icon="whatsapp" testID="class-message-wa" onPress={() => void openUrl(whatsappShareUrl(result.whatsapp_text))}>
                WhatsApp
              </Button>
              <Button onPress={close}>{t('common.close')}</Button>
            </>
          ) : (
            <>
              <Button onPress={close}>{t('common.cancel')}</Button>
              <Button
                mode="contained"
                testID="class-message-send"
                loading={busy}
                disabled={busy || title.trim().length < 2 || body.trim().length < 2}
                onPress={async () => {
                  setBusy(true);
                  setError(null);
                  try {
                    setResult(await messageClass(classId, title.trim(), body.trim(), parents && toParents));
                  } catch (e) {
                    setError(errorText(t, e));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {t('notify.send')}
              </Button>
            </>
          )}
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
