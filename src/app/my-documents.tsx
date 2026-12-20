import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native-paper';

import type { DocumentRow } from '@/api/types';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Screen } from '@/components/ui';
import { DocumentsSection } from '@/features/students/DocumentsSection';
import { supabase } from '@/lib/supabase';
import { unwrap, useAsync } from '@/lib/useAsync';

async function myDocuments(centreId: string, profileId: string): Promise<DocumentRow[]> {
  return unwrap(
    await supabase
      .from('documents')
      .select('id, title, type, storage_path, mime_type, visibility, created_at')
      .eq('owner_profile_id', profileId)
      .eq('centre_id', centreId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false }),
  ) as unknown as DocumentRow[];
}

/** Student: own documents (filed by the centre or uploaded here), open or download them, add new ones. */
export default function MyDocumentsScreen() {
  const { t } = useTranslation();
  const { centreId, profileId } = useActive();
  const state = useAsync(() => myDocuments(centreId!, profileId!), [centreId, profileId], !!centreId && !!profileId);
  return (
    <Screen testID="my-documents" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('students.my_documents') }} />
      <Text>{t('students.my_documents_hint')}</Text>
      <AsyncView state={state}>
        {(docs) => (
          <DocumentsSection centreId={centreId!} ownerProfileId={profileId!} documents={docs} onChanged={() => void state.reload()} visibility="student" />
        )}
      </AsyncView>
    </Screen>
  );
}
