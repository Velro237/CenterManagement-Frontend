import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText, SegmentedButtons, TextInput } from 'react-native-paper';

import { createAssignment } from '@/api/teacher';
import { Screen } from '@/components/ui';
import { isoDateFromToday } from '@/lib/format';

export default function NewAssignmentScreen() {
  const { t } = useTranslation();
  const { classId, contentItemId, title: presetTitle, instructions: presetInstr } = useLocalSearchParams<{ classId: string; contentItemId?: string; title?: string; instructions?: string }>();
  const [f, setF] = useState({
    title: presetTitle ?? '',
    instructions: presetInstr ?? '',
    type: 'text',
    max_score: '20',
    due: isoDateFromToday(7),
  });
  const [error, setError] = useState<string | null>(null);
  const valid = f.title.trim().length > 1 && Number(f.max_score) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(f.due);
  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, title: t('assignments.new') }} />
      <TextInput testID="assignment-title" mode="outlined" label={t('assignments.title_label')} value={f.title} onChangeText={(v) => setF((x) => ({ ...x, title: v }))} />
      <TextInput testID="assignment-instructions" mode="outlined" multiline numberOfLines={4} label={t('assignments.instructions')} value={f.instructions} onChangeText={(v) => setF((x) => ({ ...x, instructions: v }))} />
      <SegmentedButtons
        value={f.type}
        onValueChange={(v) => setF((x) => ({ ...x, type: v }))}
        buttons={[
          { value: 'text', label: t('assignments.type_text') },
          { value: 'writing_ai', label: 'IA' },
          { value: 'photo', label: t('assignments.type_photo').split(' ')[0] },
          { value: 'audio', label: t('assignments.type_audio').split(' ')[0] },
        ]}
      />
      <TextInput mode="outlined" label={t('assignments.max_score')} keyboardType="number-pad" value={f.max_score} onChangeText={(v) => setF((x) => ({ ...x, max_score: v.replace(/\D/g, '') }))} />
      <TextInput mode="outlined" label={t('assignments.due')} value={f.due} onChangeText={(v) => setF((x) => ({ ...x, due: v }))} />
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <Button
        testID="assignment-save"
        mode="contained"
        disabled={!valid}
        onPress={async () => {
          try {
            const r = await createAssignment({
              class_id: classId,
              title: f.title.trim(),
              instructions: f.instructions.trim(),
              type: f.type,
              max_score: Number(f.max_score),
              due_at: `${f.due}T23:59:00`,
              content_item_id: contentItemId ?? null,
            });
            router.replace(`/assignment/${r.id}`);
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        {t('common.save')}
      </Button>
    </Screen>
  );
}
