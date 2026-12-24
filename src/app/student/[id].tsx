import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { List, Text } from 'react-native-paper';

import { listStudentDocuments } from '@/api/studentDocuments';
import { getStudentFile } from '@/api/studentFile';
import { getStudentEnrolments, getStudentIdentity, type StudentIdentity } from '@/api/students';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Loading, Panel, Screen } from '@/components/ui';
import { AvatarPicker } from '@/features/profile/AvatarPicker';
import { DocumentsSection } from '@/features/students/DocumentsSection';
import type { FileTab } from '@/features/students/StudentFile';
import { useStudentStrings } from '@/i18n/student';
import { formatDate } from '@/lib/format';
import { enrolmentPhase } from '@/lib/filters';
import { levelLabel } from '@/lib/levels';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { palette, spacing } from '@/theme';

const loadStaffFile = () => import('@/features/students/StaffStudentFile');
const StaffFile = React.lazy(loadStaffFile);
const TABS: FileTab[] = ['overview', 'school', 'attendance', 'exams', 'payments', 'family', 'history', 'documents'];

export default function StudentDetailScreen() {
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: FileTab }>();
  const { centreId, role } = useActive();
  return <StudentDetail key={`${centreId}/${id}/${role}`} id={id} centreId={centreId} initialTab={tab} staff={role === 'owner' || role === 'front_desk'} />;
}

function StudentDetail({ id, centreId, initialTab, staff }: { id: string; centreId: string | null; initialTab?: FileTab; staff: boolean }) {
  const { t } = useTranslation();
  const strings = useStudentStrings();
  const enabled = !!centreId && !!id;
  const identity = useAsync(() => getStudentIdentity(centreId!, id), [centreId, id], enabled);
  const file = useAsync(() => getStudentFile(centreId!, id), [centreId, id], enabled && staff);
  const enrolments = useAsync(() => getStudentEnrolments(centreId!, id), [centreId, id], enabled && !staff);
  const documents = useAsync(() => listStudentDocuments(centreId!, id), [centreId, id], enabled);
  const [tab, setTab] = useState<FileTab>(initialTab && TABS.includes(initialTab) ? initialTab : 'overview');

  useEffect(() => {
    if (staff) void loadStaffFile().catch(() => undefined);
  }, [staff]);

  const { reload: reloadIdentity } = identity;
  const { reload: reloadHistory } = file;
  const { reload: reloadEnrolments } = enrolments;
  const { reload: reloadDocuments } = documents;
  // Keep the focus callback stable so data updates cannot start another focus reload.
  const reloadFile = useCallback(async () => {
    await Promise.all([reloadIdentity(), reloadHistory(), reloadEnrolments()]);
  }, [reloadIdentity, reloadHistory, reloadEnrolments]);
  const reloadAll = useCallback(async () => {
    await Promise.all([reloadFile(), reloadDocuments()]);
  }, [reloadFile, reloadDocuments]);
  useReloadOnReturn(reloadAll, useFocusEffect);

  return (
    <Screen refreshing={identity.loading} onRefresh={() => void reloadAll()} testID="student-detail">
      <Stack.Screen options={{ headerShown: true, title: identity.data?.profile.full_name ?? t('students.profile') }} />
      <AsyncView state={identity}>
        {(d) => staff ? (
          <Suspense fallback={<BasicIdentity d={d} />}>
            {strings ? <StaffFile d={d} file={file} documents={documents} tab={tab} setTab={setTab} reload={() => void reloadFile()} /> : <BasicIdentity d={d} />}
          </Suspense>
        ) : (
          <>
            <BasicIdentity d={d} />
            <Panel title={t('students.enrolments')} icon="google-classroom">
              <AsyncView state={enrolments}>
                {(courses) => courses.map((e) => (
                  <List.Item
                    key={e.id}
                    title={`${levelLabel(t, e.class?.level)} · ${e.class?.name ?? ''}`}
                    description={`${t(`students.enrolment_status.${enrolmentPhase(e.status, e.class?.start_date, e.class?.end_date)}`, { defaultValue: e.status })} · ${formatDate(e.enrolled_at)}`}
                    left={(p) => <List.Icon {...p} icon="google-classroom" />}
                    onPress={() => e.class && router.push(`/class/${e.class.id}`)}
                  />
                ))}
              </AsyncView>
            </Panel>
            <AsyncView state={documents}>
              {(docs) => <DocumentsSection centreId={centreId!} ownerProfileId={id} documents={docs} onChanged={documents.reload} />}
            </AsyncView>
          </>
        )}
      </AsyncView>
      {identity.data && staff && !strings && <Loading />}
    </Screen>
  );
}

function BasicIdentity({ d }: { d: StudentIdentity }) {
  const { profile: p, membership } = d;
  return (
    <Panel>
      <View style={styles.headRow}>
        <AvatarPicker profileId={p.id} name={p.full_name} path={p.avatar_path} size={72} editable={false} onChanged={() => undefined} testID="student-avatar" />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="headlineSmall" style={{ fontWeight: '700' }}>{p.full_name}</Text>
          <Text variant="bodyMedium" style={styles.muted}>
            {[membership?.student_number, p.phone, p.email].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, flexWrap: 'wrap' },
  muted: { color: palette.muted },
});
