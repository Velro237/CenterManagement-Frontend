import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, Chip, HelperText } from 'react-native-paper';

import { setCentreLanguages } from '@/api/admin';
import { getLevelCatalogue } from '@/api/classes';
import { centreLanguages } from '@/api/languages';
import { AsyncView } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';
import { useAsync } from '@/lib/useAsync';

/** Pick the languages a centre teaches (order = order of picking; at least one). */
export function LanguageChips({ value, onChange, testID }: { value: string[]; onChange: (v: string[]) => void; testID: string }) {
  const { t } = useTranslation();
  const cat = useAsync(() => getLevelCatalogue(), []);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} testID={testID}>
      {(cat.data?.languages ?? []).map((l) => {
        const on = value.includes(l.code);
        return (
          <Chip
            key={l.code}
            icon={on ? 'check' : 'translate'}
            selected={on}
            testID={`${testID}-${l.code}`}
            onPress={() => onChange(on ? value.filter((x) => x !== l.code) : [...value, l.code])}
          >
            {t(`languages.${l.code}`, { defaultValue: l.code })}
          </Chip>
        );
      })}
    </View>
  );
}

function LanguagesForm({ centreId, initial, onSaved }: { centreId: string; initial: string[]; onSaved: () => void }) {
  const { t } = useTranslation();
  const [value, setValue] = useState(initial);
  const a = useAction();
  const changed = value.join() !== initial.join();
  return (
    <>
      <LanguageChips value={value} onChange={setValue} testID="centre-lang" />
      <HelperText type={value.length ? 'info' : 'error'}>{value.length ? t('platform.languages_hint') : t('errors.language_required')}</HelperText>
      {a.error ? <HelperText type="error" testID="centre-lang-error">{a.error}</HelperText> : null}
      <Button
        mode="contained-tonal"
        testID="centre-lang-save"
        loading={a.busy}
        disabled={a.busy || !changed || !value.length}
        onPress={async () => {
          const r = await a.run(() => setCentreLanguages(centreId, value));
          if (r) onSaved();
        }}
      >
        {t('common.save')}
      </Button>
    </>
  );
}

/** Super admin: languages the centre teaches. Levels, registration and the student app follow them. */
export function CentreLanguagesCard({ centreId }: { centreId: string }) {
  const { t } = useTranslation();
  const langs = useAsync(() => centreLanguages(centreId), [centreId]);
  return (
    <Card mode="outlined" testID="centre-languages">
      <Card.Title title={t('platform.languages')} />
      <Card.Content style={{ gap: 8 }}>
        <AsyncView state={langs}>
          {(rows) => <LanguagesForm key={rows.map((r) => r.code).join()} centreId={centreId} initial={rows.map((r) => r.code)} onSaved={() => void langs.reload()} />}
        </AsyncView>
      </Card.Content>
    </Card>
  );
}
