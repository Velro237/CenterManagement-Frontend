import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, Text } from 'react-native-paper';

import { respondGuardianLink, STATUS_COLORS, studentGuardians } from '@/api/parents';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Row, Screen, StatusChip } from '@/components/ui';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

/** Student: who is linked as parent/guardian; adults accept, decline or withdraw. */
export default function MyGuardiansScreen() {
  const { t } = useTranslation();
  const { centreId, profileId } = useActive();
  const state = useAsync(() => studentGuardians(centreId!, profileId!), [centreId, profileId], !!centreId && !!profileId);
  const [error, setError] = useState<string | null>(null);
  const respond = async (link: string, accept: boolean) => {
    setError(null);
    try {
      await respondGuardianLink(link, accept);
      await state.reload();
    } catch (e) {
      setError(errorText(t, e));
    }
  };
  return (
    <Screen testID="my-guardians" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('parents.my_guardians') }} />
      <Text>{t('parents.my_guardians_hint')}</Text>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <AsyncView state={state}>
        {(d) => {
          const rows = d.guardians.filter((g) => g.status === 'active' || g.status === 'pending_consent');
          if (rows.length === 0) return <EmptyState title={t('parents.none_linked')} icon="account-child-outline" />;
          return (
            <>
              {rows.map((g) => (
                <Card key={g.link_id} mode="outlined" testID={`my-guardian-${g.link_id}`} style={{ marginBottom: 8 }}>
                  <Card.Title
                    title={g.full_name}
                    subtitle={t(`parents.relation.${g.relation}`)}
                    right={() => <StatusChip label={t(`parents.status.${g.status}`)} color={STATUS_COLORS[g.status]} />}
                  />
                  <Card.Content>
                    <Text>{g.sees_finance ? t('parents.sees_all') : t('parents.sees_no_finance')}</Text>
                  </Card.Content>
                  <Card.Actions>
                    {g.status === 'pending_consent' ? (
                      <Row>
                        <Button testID={`consent-decline-${g.link_id}`} onPress={() => respond(g.link_id, false)}>
                          {t('parents.decline')}
                        </Button>
                        <Button mode="contained" testID={`consent-accept-${g.link_id}`} onPress={() => respond(g.link_id, true)}>
                          {t('parents.accept')}
                        </Button>
                      </Row>
                    ) : !d.minor ? (
                      <Button testID={`consent-withdraw-${g.link_id}`} onPress={() => respond(g.link_id, false)}>
                        {t('parents.withdraw')}
                      </Button>
                    ) : null}
                  </Card.Actions>
                </Card>
              ))}
            </>
          );
        }}
      </AsyncView>
    </Screen>
  );
}
