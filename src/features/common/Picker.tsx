import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { Button, Dialog, List, Portal, useTheme } from 'react-native-paper';

/**
 * Dropdown replacement: a button that opens a dialog with the options.
 * (Dialogs are more reliable than menus on react-native-web and easier to tap on small phones.)
 */
export function Picker<T extends string>({
  label,
  value,
  options,
  onChange,
  testID,
  action,
  descriptionLines = 3,
}: {
  label: string;
  value: T | null | undefined;
  options: { value: T; label: string; description?: string; disabled?: boolean }[];
  onChange: (v: T) => void;
  testID?: string;
  action?: { label: string; icon: string; testID?: string; onPress: () => void };
  descriptionLines?: number;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <>
      <Button
        testID={testID}
        mode="outlined"
        icon="menu-down"
        contentStyle={{ flexDirection: 'row-reverse', justifyContent: 'space-between' }}
        onPress={() => setOpen(true)}
      >
        {current ? `${label}: ${current.label}` : label}
      </Button>
      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }}>
          <Dialog.Title>{label}</Dialog.Title>
          <Dialog.ScrollArea style={{ maxHeight: 420, paddingHorizontal: 0 }}>
            <ScrollView>
              {options.map((o) => (
                <List.Item
                  key={o.value}
                  testID={testID ? `${testID}-opt-${o.value}` : undefined}
                  title={o.label}
                  description={o.description}
                  descriptionNumberOfLines={descriptionLines}
                  disabled={o.disabled}
                  style={o.disabled ? { opacity: 0.55 } : undefined}
                  left={(p) => <List.Icon {...p} icon={o.value === value ? 'radiobox-marked' : 'radiobox-blank'} />}
                  onPress={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                />
              ))}
              {action && (
                <List.Item
                  testID={action.testID}
                  title={action.label}
                  titleStyle={{ color: theme.colors.primary, fontWeight: '600' }}
                  left={(props) => <List.Icon {...props} icon={action.icon} color={theme.colors.primary} />}
                  onPress={() => {
                    setOpen(false);
                    action.onPress();
                  }}
                />
              )}
            </ScrollView>
          </Dialog.ScrollArea>
        </Dialog>
      </Portal>
    </>
  );
}
