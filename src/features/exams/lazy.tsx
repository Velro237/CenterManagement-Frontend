import React, { Suspense } from 'react';

// dialogs are separate chunks: they load when somebody plans an exam and keep the first download small
const Form = React.lazy(() => import('./ExamFormDialog').then((m) => ({ default: m.ExamFormDialog })));
const Retake = React.lazy(() => import('./RetakeDialog').then((m) => ({ default: m.RetakeDialog })));

export function ExamFormDialog(props: React.ComponentProps<typeof Form>) {
  return <Suspense fallback={null}><Form {...props} /></Suspense>;
}

export function RetakeDialog(props: React.ComponentProps<typeof Retake>) {
  return <Suspense fallback={null}><Retake {...props} /></Suspense>;
}
