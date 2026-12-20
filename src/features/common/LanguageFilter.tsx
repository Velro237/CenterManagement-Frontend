import React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { Chip } from 'react-native-paper';

/** Chips to show one language only (null = all); hidden when there is only one language. */
export function LanguageFilter({ languages, value, onChange, testID }: { languages: string[]; value: string | null; onChange: (v: string | null) => void; testID: string }) {
  const { t } = useTranslation();
  if (languages.length < 2) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} testID={testID}>
      <Chip selected={value === null} onPress={() => onChange(null)} testID={`${testID}-all`}>
        {t('common.all')}
      </Chip>
      {languages.map((l) => (
        <Chip key={l} icon="translate" selected={value === l} onPress={() => onChange(value === l ? null : l)} testID={`${testID}-${l}`}>
          {t(`languages.${l}`, { defaultValue: l })}
        </Chip>
      ))}
    </ScrollView>
  );
}
