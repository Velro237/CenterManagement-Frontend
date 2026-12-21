import { router, Stack, useLocalSearchParams, useFocusEffect } from 'expo-router';
import React, { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { List, Text } from 'react-native-paper';

import { getStudentFile } from '@/api/studentFile';
import { getStudent, type StudentDetail } from '@/api/students';
import { useStudentStrings } from '@/i18n/student';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Loading, Panel, Screen } from '@/components/ui';
import { AvatarPicker } from '@/features/profile/AvatarPicker';
import { DocumentsSection } from '@/features/students/DocumentsSection';
import type { FileTab } from '@/features/students/StudentFile';
import { formatDate } from '@/lib/format';
import { levelLabel } from '@/lib/levels';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { palette, spacing } from '@/theme';

// the staff file (tabs, payments, history …) is a separate chunk
const StaffFile = React.lazy(() => import('@/features/students/StaffStudentFile'));
const TABS: FileTab[] = ['overview', 'school', 'attendance', 'exams', 'payments', 'family', 'history', 'documents'];

export default function StudentDetailScreen() {
  const { t } = useTranslation();
  const strings = useStudentStrings();
  const { id, tab: tabParam } = useLocalSearchParams<{ id: string; tab?: string }>();
  const { centreId, role } = useActive();
  const isStaff = role === 'owner' || role === 'front_desk';
  const state = useAsync(() => getStudent(centreId!, id), [centreId, id], !!centreId && !!id);
  const file = useAsync(() => getStudentFile(centreId!, id), [centreId, id], !!centreId && !!id && isStaff);
  const reloadAll = async () => {
    await Promise.all([state.reload(), isStaff ? file.reload() : Promise.resolve()]);
  };
  useReloadOnReturn(reloadAll, useFocusEffect);
  const [tab, setTab] = useState<FileTab>(TABS.includes(tabParam as FileTab) ? (tabParam as FileTab) : 'overview');

  return (
    <Screen refreshing={state.loading} onRefresh={() => void reloadAll()} testID="student-detail">
      <Stack.Screen options={{ headerShown: true, title: state.data?.profile.full_name ?? t('students.profile') }} />
      <AsyncView state={state}>
        {(d) =>
          !strings ? (
            <Loading />
          ) : isStaff ? (
            <Suspense fallback={<Loading />}>
              <StaffFile d={d} f={file.data} fileError={file.error} tab={tab} setTab={setTab} reload={() => void reloadAll()} />
            </Suspense>
          ) : (
            <BasicFile d={d} reload={() => void reloadAll()} />
          )
        }
      </AsyncView>
    </Screen>
  );
}

/** Teachers and others who may open the page: identity, courses and documents (as before). */
function BasicFile({ d, reload }: { d: StudentDetail; reload: () => void }) {
  const { t } = useTranslation();
  const { centreId } = useActive();
  return (
    <>
      <Panel>
        <View style={styles.headRow}>
          <AvatarPicker profileId={d.profile.id} name={d.profile.full_name} path={d.profile.avatar_path} size={72} editable={false} onChanged={reload} testID="student-avatar" />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="headlineSmall" style={{ fontWeight: '700' }}>
              {d.profile.full_name}
            </Text>
            <Text variant="bodyMedium" style={styles.muted}>
              {[d.membership?.student_number, d.profile.phone, d.profile.email].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </View>
      </Panel>
      <Panel title={t('students.enrolments')} icon="google-classroom">
        {d.enrolments.map((e) => (
          <List.Item
            key={e.id}
            title={`${levelLabel(t, e.class?.level)} · ${e.class?.name ?? ''}`}
            description={`${t(`students.enrolment_status.${e.status}`, { defaultValue: e.status })} · ${formatDate(e.enrolled_at)}`}
            left={(p) => <List.Icon {...p} icon="google-classroom" />}
            onPress={() => e.class && router.push(`/class/${e.class.id}`)}
          />
        ))}
      </Panel>
      <DocumentsSection centreId={centreId!} ownerProfileId={d.profile.id} documents={d.documents} onChanged={reload} />
    </>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, flexWrap: 'wrap' },
  muted: { color: palette.muted },
});
