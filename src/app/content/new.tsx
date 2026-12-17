import { router, Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { saveContentItem } from '@/api/learning';
import { useActive } from '@/auth/AuthProvider';
import { Screen } from '@/components/ui';
import { ContentEditor } from '@/features/learn/ContentEditor';

export default function NewContentScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  return (
    <Screen testID="content-editor">
      <Stack.Screen options={{ headerShown: true, title: t('content.new') }} />
      {centreId ? (
        <ContentEditor
          centreId={centreId}
          onSave={async (d) => {
            await saveContentItem(d.item, d.answers);
            if (router.canGoBack()) router.back();
            else router.replace('/content');
          }}
        />
      ) : null}
    </Screen>
  );
}
