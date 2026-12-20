import { fireEvent, screen } from '@testing-library/react-native';
import React, { useState } from 'react';
import { Text } from 'react-native';

import { DateInput } from '@/components/DateInput';
import { renderWithProviders } from './test-utils';

function Harness({ initial }: { initial: string }) {
  const [v, setV] = useState(initial);
  return (
    <>
      <DateInput testID="d" label="Début" value={v} onChangeText={setV} />
      <Text testID="stored">{v}</Text>
      <Text testID="reset" onPress={() => setV('2027-02-01')}>reset</Text>
    </>
  );
}

describe('DateInput', () => {
  it('shows dd-mm-yyyy, keeps ISO for the screen', async () => {
    await renderWithProviders(<Harness initial="2026-12-31" />);
    expect(screen.getByTestId('d').props.value).toBe('31-12-2026');
    await fireEvent.changeText(screen.getByTestId('d'), '15-01-2027');
    expect(screen.getByTestId('stored')).toHaveTextContent('2027-01-15');
    expect(screen.getByTestId('d').props.value).toBe('15-01-2027');
  });
  it('half-typed text is passed on as is and stays in the field', async () => {
    await renderWithProviders(<Harness initial="" />);
    await fireEvent.changeText(screen.getByTestId('d'), '15-01');
    expect(screen.getByTestId('stored')).toHaveTextContent('15-01-');
    expect(screen.getByTestId('d').props.value).toBe('15-01-');
  });
  it('a value set from outside is shown as dd-mm-yyyy', async () => {
    await renderWithProviders(<Harness initial="2026-12-31" />);
    await fireEvent.press(screen.getByTestId('reset'));
    expect(screen.getByTestId('d').props.value).toBe('01-02-2027');
  });
});
