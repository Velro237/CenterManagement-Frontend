import React from 'react';

import { Screen } from '@/components/ui';

/** Implemented in M4 (student submits work). */
export function StudentAssignment({ id }: { id: string }) {
  return <Screen testID={`student-assignment-${id}`} />;
}
