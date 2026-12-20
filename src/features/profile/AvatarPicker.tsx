import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText } from 'react-native-paper';

import { removeAvatar, uploadAvatar } from '@/api/staff';
import { Avatar } from '@/components/ui';
import { errorText } from '@/lib/errors';

/** Picture with "change" / "remove": for oneself, or (owner / front desk) for a staff member or student. */
export function AvatarPicker({
  profileId,
  name,
  path,
  size = 88,
  editable = true,
  onChanged,
  testID = 'avatar',
}: {
  profileId: string;
  name: string;
  path: string | null | undefined;
  size?: number;
  editable?: boolean;
  onChanged: (path: string | null) => void | Promise<void>;
  testID?: string;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async () => {
    setError(null);
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsEditing: true, aspect: [1, 1] });
    if (r.canceled || !r.assets[0]) return;
    setBusy(true);
    try {
      const p = await uploadAvatar(profileId, r.assets[0].uri);
      await onChanged(p);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setError(null);
    setBusy(true);
    try {
      await removeAvatar(profileId);
      await onChanged(null);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.row} testID={testID}>
      <Avatar name={name} path={path} size={size} testID={`${testID}-image`} />
      {editable ? (
        <View style={styles.actions}>
          <Button compact mode="contained-tonal" icon="camera-outline" loading={busy} disabled={busy} onPress={() => void pick()} testID={`${testID}-change`}>
            {path ? t('avatar.change') : t('avatar.add')}
          </Button>
          {path ? (
            <Button compact icon="delete-outline" disabled={busy} onPress={() => void remove()} testID={`${testID}-remove`}>
              {t('avatar.remove')}
            </Button>
          ) : null}
          {error ? <HelperText type="error">{error}</HelperText> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
  actions: { gap: 4, alignItems: 'flex-start', flexShrink: 1 },
});
