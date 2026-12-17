import React from 'react';
import { useTranslation } from 'react-i18next';
import { SegmentedButtons } from 'react-native-paper';

import { LANGUAGES, setLanguage } from '@/i18n';
import { supabase } from '@/lib/supabase';

export function LanguagePicker({ persist = false }: { persist?: boolean }) {
  const { i18n } = useTranslation();
  return (
    <SegmentedButtons
      value={i18n.language}
      onValueChange={(v) => {
        setLanguage(v);
        if (persist) void supabase.rpc('update_my_profile', { p_language: v });
      }}
      buttons={LANGUAGES.map((l) => ({ value: l, label: l.toUpperCase(), testID: `lang-${l}` }))}
    />
  );
}
