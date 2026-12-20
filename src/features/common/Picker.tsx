import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { Button, Dialog, List, Portal } from 'react-native-paper';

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
}: {
  label: string;
  value: T | null | undefined;
  options: { value: T; label: string; description?: string }[];
  onChange: (v: T) => void;
  testID?: string;
}) {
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
                  descriptionNumberOfLines={3}
                  left={(p) => <List.Icon {...p} icon={o.value === value ? 'radiobox-marked' : 'radiobox-blank'} />}
                  onPress={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                />
              ))}
            </ScrollView>
          </Dialog.ScrollArea>
        </Dialog>
      </Portal>
    </>
  );
}
