import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Chip, Switch, Text, TextInput } from 'react-native-paper';

import { type SettingDef, type SettingValue, valueText } from '@/api/centreConfig';
import { Row } from '@/components/ui';

/** One setting: label, what it does, the neutral default, and the control for its type. */
export function SettingField({ def, value, onChange }: { def: SettingDef; value: SettingValue | undefined; onChange: (v: SettingValue) => void }) {
  const { t } = useTranslation();
  const changedFromDefault = JSON.stringify(value ?? null) !== JSON.stringify(def.default ?? null);
  return (
    <View testID={`setting-${def.key}`} style={{ gap: 4, paddingVertical: 6 }}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="titleSmall" style={{ flex: 1 }}>
          {t(`settings.key.${def.key}`)}
        </Text>
        {def.type === 'bool' ? <Switch testID={`setting-${def.key}-switch`} value={!!value} onValueChange={(v) => onChange(v)} /> : null}
      </Row>
      <Text variant="bodySmall">{t(`settings.effect.${def.key}`)}</Text>
      {def.type === 'enum' || def.type === 'multi' ? (
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>
          {(def.options ?? []).map((o) => {
            const selected = def.type === 'enum' ? value === o : Array.isArray(value) && value.includes(o);
            return (
              <Chip
                key={o}
                testID={`setting-${def.key}-${o}`}
                selected={selected}
                showSelectedCheck={def.type === 'multi'}
                mode={selected ? 'flat' : 'outlined'}
                onPress={() => {
                  if (def.type === 'enum') onChange(o);
                  else {
                    const cur = Array.isArray(value) ? value : [];
                    onChange(selected ? cur.filter((x) => x !== o) : [...cur, o]);
                  }
                }}
              >
                {t(`settings.opt.${def.key}.${o}`)}
              </Chip>
            );
          })}
        </Row>
      ) : null}
      {def.type === 'int' || def.type === 'text' ? (
        <TextInput
          testID={`setting-${def.key}-input`}
          mode="outlined"
          dense
          value={value == null ? '' : String(value)}
          keyboardType={def.type === 'int' ? 'number-pad' : 'default'}
          placeholder={t('settings.value_none')}
          onChangeText={(v) => {
            if (def.type === 'text') onChange(v.trim() ? v : null);
            else onChange(v.trim() === '' ? null : Number.isNaN(Number(v)) ? v : Number(v));
          }}
        />
      ) : null}
      <Text variant="labelSmall" style={{ opacity: 0.7 }}>
        {t('settings.default_is', { value: valueText(t, def, def.default) })}
        {changedFromDefault ? ` · ${t('settings.changed')}` : ''}
      </Text>
    </View>
  );
}
