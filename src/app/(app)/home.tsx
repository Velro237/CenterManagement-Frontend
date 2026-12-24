import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native-paper';

import { useAuth } from '@/auth/AuthProvider';
import { Screen } from '@/components/ui';
import { DirectorDashboard } from '@/features/director/DirectorDashboard';
import { FrontDeskHome } from '@/features/frontdesk/FrontDeskHome';
import { OwnerHome } from '@/features/owner/OwnerHome';
import { ParentHome } from '@/features/parents/ParentHome';
import { TutorHome } from '@/features/tutors/TutorHome';
import { PlatformOverview } from '@/features/platform/PlatformOverview';
import { SystemHealth } from '@/features/polish/SystemHealth';
import { LearnerHome } from '@/features/learner/LearnerHome';
import { StudentHome } from '@/features/student/StudentHome';
import { platformMay } from '@/navigation/platformAreas';
import { TeacherHome } from '@/features/teacher/TeacherHome';

export default function HomeTab() {
  const { t } = useTranslation();
  const { profile, active } = useAuth();
  switch (active?.role) {
    case 'owner':
      return <OwnerHome />;
    case 'front_desk':
      return <FrontDeskHome />;
    case 'teacher':
      return <TeacherHome />;
    case 'student':
      return active.is_platform ? <LearnerHome /> : <StudentHome />;
    case 'tutor':
      return <TutorHome />;
    case 'parent':
      return <ParentHome />;
    case 'director_viewer':
      return <DirectorDashboard />;
    case 'super_admin':
      return <SystemHealth header={<PlatformOverview />} />;
    case 'platform_staff':
      return platformMay(active, 'system') ? <SystemHealth header={<PlatformOverview />} /> : <Screen testID="platform-home"><PlatformOverview /></Screen>;
    default:
      return (
        <Screen testID="home-screen">
          <Text variant="headlineSmall">{profile?.full_name}</Text>
          <Text testID="home-role">
            {active ? t(`roles.${String(active.role)}` as const) : ''}
            {active?.centre_name ? ` · ${active.centre_name}` : ''}
          </Text>
        </Screen>
      );
  }
}
