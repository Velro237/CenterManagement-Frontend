import React, { Suspense } from 'react';

import { useRight } from '@/features/staff/useRights';
import { Loading } from '@/components/ui';

// the intake board is a separate chunk: keeps the first download small (P2-14)
const Board = React.lazy(() => import('./IntakeBoard').then((m) => ({ default: m.IntakeBoard })));

export function LazyIntakeBoard({ centreId }: { centreId: string }) {
  const canRegister = useRight('students');
  return (
    <Suspense fallback={<Loading />}>
      <Board canRegister={canRegister} centreId={centreId} />
    </Suspense>
  );
}
