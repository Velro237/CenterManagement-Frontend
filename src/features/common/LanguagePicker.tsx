import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Button, Menu, SegmentedButtons } from 'react-native-paper';

import { LANGUAGE_NAMES, LANGUAGES, PENDING_LANGUAGE_KEY, isLanguage, setLanguage, type Language } from '@/i18n';
import { supabase } from '@/lib/supabase';

/**
 * Pick the UI language (FR / EN / DE). Signed in: saved on the profile (used on every device, for notifications, e-mails and
 * PDFs) and in the login metadata (password e-mails, SMS codes). Signed out: remembered on the device and saved on the
 * profile at the next sign-in.
 */
export async function chooseLanguage(lang: Language, signedIn: boolean): Promise<void> {
  setLanguage(lang);
  if (!signedIn) {
    await AsyncStorage.setItem(PENDING_LANGUAGE_KEY, lang).catch(() => undefined);
    return;
  }
  await Promise.all([
    supabase.rpc('update_my_profile', { p_language: lang }),
    supabase.auth.updateUser({ data: { language: lang } }),
  ]).catch(() => undefined);
}

function current(lang: string): Language {
  const l = lang.slice(0, 2);
  return isLanguage(l) ? l : 'fr';
}

/** Three buttons FR / EN / DE (sign-in screen, "More"). */
export function LanguagePicker({ persist = false }: { persist?: boolean }) {
  const { i18n } = useTranslation();
  return (
    <SegmentedButtons
      value={current(i18n.language)}
      onValueChange={(v) => {
        if (isLanguage(v)) void chooseLanguage(v, persist);
      }}
      buttons={LANGUAGES.map((l) => ({ value: l, label: l.toUpperCase(), testID: `lang-${l}`, accessibilityLabel: LANGUAGE_NAMES[l] }))}
    />
  );
}

/** Compact language menu for the header of every screen: "FR ▾" → Français / English / Deutsch. */
export function LanguageMenu({ signedIn = true }: { signedIn?: boolean }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const lang = current(i18n.language);
  return (
    <Menu
      visible={open}
      onDismiss={() => setOpen(false)}
      anchor={
        <Button
          testID="lang-menu"
          compact
          icon="translate"
          onPress={() => setOpen(true)}
          accessibilityLabel={t('more.language')}
        >
          {lang.toUpperCase()}
        </Button>
      }
    >
      {LANGUAGES.map((l) => (
        <Menu.Item
          key={l}
          testID={`lang-menu-${l}`}
          title={LANGUAGE_NAMES[l]}
          leadingIcon={l === lang ? 'check' : undefined}
          onPress={() => {
            setOpen(false);
            void chooseLanguage(l, signedIn);
          }}
        />
      ))}
    </Menu>
  );
}
