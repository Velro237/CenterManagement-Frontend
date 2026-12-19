import { router, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, List, TextInput } from 'react-native-paper';

import { listLevels } from '@/api/classes';
import { listTextbooks, saveTextbook } from '@/api/textbooks';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, EmptyState, Screen } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { useAsync } from '@/lib/useAsync';
import { levelLabel } from '@/lib/levels';
import { errorText } from '@/lib/errors';

/** The centre's textbooks (references only) with their private keys. */
export default function TextbooksScreen() {
  const { t } = useTranslation();
  const { centreId } = useActive();
  const list = useAsync(() => listTextbooks(centreId!), [centreId], !!centreId);
  return (
    <Screen testID="textbooks-screen" refreshing={list.loading} onRefresh={list.reload}>
      <Stack.Screen options={{ headerShown: true, title: t('textbooks.title') }} />
      <AsyncView state={list}>
        {(d) =>
          !d.enabled ? (
            <EmptyState title={t('modules.disabled_error.textbooks')} />
          ) : (
            <>
              <HelperText type="info">{t('textbooks.private_hint')}</HelperText>
              {d.books.length === 0 ? <EmptyState title={t('textbooks.none')} /> : null}
              {d.books.map((b) => (
                <List.Item
                  key={b.id}
                  testID={`textbook-${b.title}`}
                  title={b.title}
                  description={[b.publisher, b.level_name, t('textbooks.lessons_keys', { lessons: b.lessons, keys: b.keys })].filter(Boolean).join(' · ')}
                  left={(p) => <List.Icon {...p} icon="book-open-variant" />}
                  onPress={() => router.push(`/textbook/${b.id}`)}
                />
              ))}
              {d.can_edit && centreId ? <NewBook key={d.books.length} centreId={centreId} onSaved={(id) => router.push(`/textbook/${id}`)} /> : null}
            </>
          )
        }
      </AsyncView>
    </Screen>
  );
}

function NewBook({ centreId, onSaved }: { centreId: string; onSaved: (id: string) => void }) {
  const { t } = useTranslation();
  const levels = useAsync(() => listLevels(centreId), [centreId]);
  const [title, setTitle] = useState('');
  const [publisher, setPublisher] = useState('');
  const [level, setLevel] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <Card mode="outlined">
      <Card.Title title={t('textbooks.new')} />
      <Card.Content style={{ gap: 8 }}>
        <TextInput dense mode="outlined" label={t('textbooks.book_title')} value={title} onChangeText={setTitle} testID="textbook-new-title" />
        <TextInput dense mode="outlined" label={t('textbooks.publisher')} value={publisher} onChangeText={setPublisher} />
        <Picker
          label={t('common.level')}
          value={level}
          onChange={setLevel}
          options={[{ value: '', label: '–' }, ...(levels.data ?? []).map((l) => ({ value: l.id, label: `${levelLabel(t, l)} · ${l.name}` }))]}
        />
        {error ? <HelperText type="error">{error}</HelperText> : null}
        <Button
          mode="contained"
          testID="textbook-new-save"
          disabled={!title.trim()}
          onPress={async () => {
            setError(null);
            try {
              onSaved(await saveTextbook(centreId, { title: title.trim(), publisher, level_id: level || null }));
            } catch (e) {
              setError(errorText(t, e));
            }
          }}
        >
          {t('common.save')}
        </Button>
      </Card.Content>
    </Card>
  );
}
