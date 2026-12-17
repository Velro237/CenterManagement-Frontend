import React from 'react';

import { useActive } from '@/auth/AuthProvider';
import { StaffClasses } from '@/features/classes/StaffClasses';
import { TeacherClasses } from '@/features/teacher/TeacherClasses';

export default function ClassesTab() {
  const { role } = useActive();
  return role === 'teacher' ? <TeacherClasses /> : <StaffClasses />;
}
