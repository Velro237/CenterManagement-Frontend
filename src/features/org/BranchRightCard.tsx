import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, HelperText, List, Switch } from 'react-native-paper';

import { adminSetBranchRight, centreBranchRight } from '@/api/orgs';
import { AsyncView } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';
import { useAsync } from '@/lib/useAsync';

/** Platform: may the owner of this centre open branches? */
export function BranchRightCard({ centreId }: { centreId: string }) {
  const { t } = useTranslation();
  const state = useAsync(() => centreBranchRight(centreId), [centreId]);
  const a = useAction();
  return (
    <Card mode="outlined" testID="platform-branch-right">
      <Card.Title title={t('org.right.title')} subtitle={t('org.right.hint')} subtitleNumberOfLines={3} />
      <Card.Content>
        <AsyncView state={state}>
          {(r) => (
            <>
              <List.Item
                title={t('org.right.switch')}
                description={t('org.branches', { count: r.branches })}
                right={() => (
                  <Switch
                    value={r.enabled}
                    disabled={a.busy}
                    testID="platform-branch-right-switch"
                    onValueChange={(v) => void a.run(() => adminSetBranchRight(centreId, v)).then(state.reload)}
                  />
                )}
              />
              {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
            </>
          )}
        </AsyncView>
      </Card.Content>
    </Card>
  );
}
