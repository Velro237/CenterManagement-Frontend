import React from 'react';

import { useActive } from '@/auth/AuthProvider';
import { Screen } from '@/components/ui';
import { CentreExamsList } from '@/features/teacher/CentreExamsList';

export default function ExamsTab() {
  const { role } = useActive();
  return <Screen testID="exams-screen">{role === 'teacher' || role === 'owner' || role === 'front_desk' ? <CentreExamsList /> : null}</Screen>;
}
