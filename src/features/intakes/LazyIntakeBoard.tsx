import React, { Suspense } from 'react';

import { Loading } from '@/components/ui';

// the intake board is a separate chunk: keeps the first download small (P2-14)
const Board = React.lazy(() => import('./IntakeBoard').then((m) => ({ default: m.IntakeBoard })));

export function LazyIntakeBoard({ centreId }: { centreId: string }) {
  return (
    <Suspense fallback={<Loading />}>
      <Board centreId={centreId} />
    </Suspense>
  );
}
