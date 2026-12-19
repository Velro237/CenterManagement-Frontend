import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HelperText, List, Switch } from 'react-native-paper';

import { setNoSmartphone } from '@/api/centreConfig';
import { supabase } from '@/lib/supabase';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

/** Staff: mark a student without a smartphone (staff record attendance and results; printouts instead of the app). */
export function NoSmartphoneToggle({ studentId, centreId }: { studentId: string; centreId: string }) {
  const { t } = useTranslation();
  const state = useAsync(async () => {
    const { data } = await supabase
      .from('memberships')
      .select('no_smartphone')
      .eq('profile_id', studentId)
      .eq('centre_id', centreId)
      .eq('role', 'student')
      .is('deleted_at', null)
      .maybeSingle();
    return !!(data as { no_smartphone?: boolean } | null)?.no_smartphone;
  }, [studentId, centreId]);
  const [error, setError] = useState<string | null>(null);
  const value = state.data ?? false;
  return (
    <>
      <List.Item
        testID="no-smartphone"
        title={t('students.no_smartphone')}
        description={t('students.no_smartphone_hint')}
        descriptionNumberOfLines={3}
        left={(p) => <List.Icon {...p} icon="cellphone-off" />}
        right={() => (
          <Switch
            testID="no-smartphone-switch"
            value={value}
            disabled={state.loading}
            onValueChange={async (v) => {
              setError(null);
              try {
                await setNoSmartphone(studentId, centreId, v);
                await state.reload();
              } catch (e) {
                setError(errorText(t, e));
              }
            }}
          />
        )}
      />
      {error ? <HelperText type="error">{error}</HelperText> : null}
    </>
  );
}
