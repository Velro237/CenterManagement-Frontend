import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput, type TextInputProps } from 'react-native-paper';

import { dateToInput, maskDateInput, parseDateInput } from '@/lib/format';

type Props = Omit<TextInputProps, 'value' | 'onChangeText'> & {
  /** ISO date (yyyy-mm-dd), '' or half-typed text, exactly as last passed to onChangeText */
  value: string;
  /** Called with the ISO date once the text is a real date, otherwise with the text as typed */
  onChangeText: (value: string) => void;
};

/**
 * Date field shown and typed as dd-mm-yyyy (every language) while the screen keeps ISO.
 * Drop-in for a TextInput bound to an ISO string: validators such as isIsoDate keep working,
 * because half-typed text is passed on as is and never looks like a valid ISO date.
 */
export function DateInput({ value, onChangeText, placeholder, keyboardType, ...rest }: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState(() => dateToInput(value));
  const [prevValue, setPrevValue] = useState(value);
  // value set from outside (reset, prefill, another field) → show it as dd-mm-yyyy
  if (value !== prevValue) {
    setPrevValue(value);
    if (value !== text && parseDateInput(text) !== value) setText(dateToInput(value));
  }
  return (
    <TextInput
      {...rest}
      value={text}
      placeholder={placeholder ?? t('common.date_dmy')}
      keyboardType={keyboardType ?? 'numbers-and-punctuation'}
      maxLength={10}
      onChangeText={(raw) => {
        const next = maskDateInput(raw, text);
        setText(next);
        const iso = parseDateInput(next);
        const out = iso ?? next;
        setPrevValue(out);
        onChangeText(out);
      }}
    />
  );
}
