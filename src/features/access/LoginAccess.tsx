import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Linking } from 'react-native';
import { Button, Dialog, HelperText, Portal, Text } from 'react-native-paper';

import { giveLoginAccess, type LoginAccess } from '@/api/access';
import { APP_PUBLIC_URL } from '@/config';
import { errorText } from '@/lib/errors';

/** Message to pass the login on (WhatsApp or read out): app address, sign-in name, start password. */
export function accessMessage(t: TFunction, name: string, a: LoginAccess): string {
  return t('access.message', { name, url: APP_PUBLIC_URL, login: a.login, password: a.password });
}

/** Shows a fresh start password once, with copy and WhatsApp buttons. */
export function AccessResultDialog({ name, phone, access, onClose }: { name: string; phone?: string | null; access: LoginAccess | null; onClose: () => void }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  if (!access) return null;
  const text = accessMessage(t, name, access);
  const wa = `https://wa.me/${(phone ?? '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`;
  return (
    <Portal>
      <Dialog visible onDismiss={onClose} style={{ maxWidth: 480, width: '94%', alignSelf: 'center' }} testID="access-dialog">
        <Dialog.Title>{access.created ? t('access.created_title') : t('access.reset_title')}</Dialog.Title>
        <Dialog.Content style={{ gap: 6 }}>
          <Text>{name}</Text>
          <Text>
            {t(access.kind === 'phone' ? 'access.login_phone' : 'access.login_email')}: <Text style={{ fontWeight: '700' }} testID="access-login" selectable>{access.login}</Text>
          </Text>
          <Text>
            {t('access.start_password')}: <Text style={{ fontWeight: '700', fontSize: 18 }} testID="access-password" selectable>{access.password}</Text>
          </Text>
          <HelperText type="info">{t('access.hint')}</HelperText>
        </Dialog.Content>
        <Dialog.Actions style={{ flexWrap: 'wrap' }}>
          <Button
            icon={copied ? 'check' : 'content-copy'}
            onPress={async () => {
              await Clipboard.setStringAsync(text);
              setCopied(true);
            }}
            testID="access-copy"
          >
            {copied ? t('access.copied') : t('access.copy')}
          </Button>
          <Button icon="whatsapp" onPress={() => void Linking.openURL(wa)} testID="access-whatsapp">
            WhatsApp
          </Button>
          <Button mode="contained" onPress={onClose} testID="access-close">
            {t('common.close')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

/**
 * "Create login" / "New start password" for a person of the centre. A reset asks first, because the old password
 * stops working. The server decides who may do it for whom.
 */
export function LoginAccessButton({
  profileId,
  centreId,
  name,
  phone,
  hasLogin,
  onDone,
  testID,
}: {
  profileId: string;
  /** null: platform team or head of a network (no centre) */
  centreId: string | null;
  name: string;
  phone?: string | null;
  hasLogin: boolean;
  onDone?: () => void;
  testID?: string;
}) {
  const { t } = useTranslation();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [access, setAccess] = useState<LoginAccess | null>(null);
  const give = async () => {
    setConfirm(false);
    setBusy(true);
    setError(null);
    try {
      setAccess(await giveLoginAccess(profileId, centreId));
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Button
        compact
        icon={hasLogin ? 'lock-reset' : 'key-plus'}
        loading={busy}
        disabled={busy}
        onPress={() => (hasLogin ? setConfirm(true) : void give())}
        testID={testID ?? `access-${profileId}`}
      >
        {hasLogin ? t('access.reset') : t('access.create')}
      </Button>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Portal>
        <Dialog visible={confirm} onDismiss={() => setConfirm(false)} style={{ maxWidth: 440, width: '94%', alignSelf: 'center' }}>
          <Dialog.Title>{t('access.reset')}</Dialog.Title>
          <Dialog.Content>
            <Text>{t('access.reset_confirm', { name })}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirm(false)}>{t('common.cancel')}</Button>
            <Button mode="contained" onPress={() => void give()} testID="access-reset-confirm">
              {t('access.reset')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      <AccessResultDialog
        name={name}
        phone={phone}
        access={access}
        onClose={() => {
          setAccess(null);
          onDone?.();
        }}
      />
    </>
  );
}
