import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, HelperText, Text, TextInput } from 'react-native-paper';

import { centreBranchRight, type NewBranch, newBranchValid, ownerCreateBranch, responsiblePreview } from '@/api/orgs';
import { useActive, useAuth } from '@/auth/AuthProvider';
import { EMPTY_PERSON, PersonFields, useKnownPeople } from '@/features/platform/people';
import { useAction } from '@/features/platform/useAction';
import { useAsync } from '@/lib/useAsync';

const EMPTY: NewBranch = {
  name: '',
  city: '',
  manager: EMPTY_PERSON,
};

/** Owner home: open a new branch, once the platform has switched it on for the centre. */
export function NewBranchCard({ onCreated }: { onCreated?: () => void } = {}) {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const { refresh } = useAuth();
  const right = useAsync(() => centreBranchRight(centreId!), [centreId], !!centreId);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<NewBranch>(EMPTY);
  const a = useAction();
  const known = useKnownPeople((p) => responsiblePreview(centreId!, p));
  if (!right.data?.can_create) return null;
  return (
    <Card mode="outlined" testID="new-branch">
      <Card.Title title={t('org.new_branch.title')} subtitle={t('org.new_branch.hint')} subtitleNumberOfLines={3} />
      {open ? (
        <Card.Content style={styles.gap}>
          <View style={styles.row}>
            <TextInput
              style={styles.flex}
              mode="outlined"
              dense
              label={t('org.new_branch.name')}
              value={f.name}
              onChangeText={(v) => setF((x) => ({ ...x, name: v }))}
              testID="new-branch-name"
            />
            <TextInput
              style={styles.flex}
              mode="outlined"
              dense
              label={t('org.new_branch.city')}
              value={f.city}
              onChangeText={(v) => setF((x) => ({ ...x, city: v }))}
              testID="new-branch-city"
            />
          </View>
          <Text variant="labelLarge">{t('org.new_branch.manager')}</Text>
          <PersonFields value={f.manager!} onChange={(manager) => setF((x) => ({ ...x, manager }))} testID="new-branch-mgr" />
          <HelperText type="info">{t('org.new_branch.copy_hint')}</HelperText>
          {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        </Card.Content>
      ) : null}
      <Card.Actions>
        {open ? (
          <>
            <Button onPress={() => (setOpen(false), setF(EMPTY))}>{t('common.cancel')}</Button>
            <Button
              mode="contained"
              icon="office-building-plus"
              disabled={a.busy || !newBranchValid(f)}
              loading={a.busy}
              testID="new-branch-save"
              onPress={() =>
                void a
                  .run(async () => {
                    const ids = await known.ask([f.manager]);
                    return ids ? ownerCreateBranch(centreId!, f, ids[0]) : null;
                  })
                  .then(async (r) => {
                    if (!r) return;
                    setOpen(false);
                    setF(EMPTY);
                    await refresh();
                    if (onCreated) onCreated();
                    else router.push(`/org/${r.organisation_id}`);
                  })
              }
            >
              {t('org.new_branch.create')}
            </Button>
          </>
        ) : (
          <Button mode="contained-tonal" icon="office-building-plus" onPress={() => setOpen(true)} testID="new-branch-open">
            {t('org.new_branch.title')}
          </Button>
        )}
      </Card.Actions>
      {known.dialog}
    </Card>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 8 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  flex: { flex: 1, minWidth: 160 },
});
