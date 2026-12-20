import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SegmentedButtons } from 'react-native-paper';

import { getMyTarget, setTargetExam } from '@/api/exams';
import { myStudy, studyScope } from '@/api/languages';
import { useActive } from '@/auth/AuthProvider';
import { Screen } from '@/components/ui';
import { CertificateWarnings } from '@/features/exams/CertificateWarnings';
import { ExamCalendar } from '@/features/exams/ExamCalendar';
import { TargetExamCard } from '@/features/exams/TargetExamCard';
import { CentreExamsList } from '@/features/teacher/CentreExamsList';
import { useAsync } from '@/lib/useAsync';

function StudentExams() {
  const { centreId } = useActive();
  const target = useAsync(() => getMyTarget(), []);
  // only exams of the student's language(s) and level(s)
  const study = useAsync(() => myStudy(centreId!), [centreId], !!centreId);
  const scope = useMemo(() => studyScope(study.data), [study.data]);
  return (
    <Screen testID="exams-screen" refreshing={target.loading} onRefresh={target.reload}>
      <TargetExamCard target={target.data} onClear={async () => target.setData(await setTargetExam(null))} />
      <CertificateWarnings />
      {centreId && study.loading ? null : <ExamCalendar scope={scope} targetId={target.data?.session_id} onTarget={async (s) => target.setData(await setTargetExam(s.id))} />}
    </Screen>
  );
}

function StaffExams() {
  const { t } = useTranslation();
  const { centreId, role } = useActive();
  const [view, setView] = useState<'centre' | 'official'>('centre');
  return (
    <Screen testID="exams-screen">
      <SegmentedButtons
        value={view}
        onValueChange={(v) => setView(v as typeof view)}
        buttons={[
          { value: 'centre', label: t('exams.centre_exams'), testID: 'exams-view-centre' },
          { value: 'official', label: t('exams.official'), testID: 'exams-view-official' },
        ]}
      />
      {view === 'centre' ? <CentreExamsList /> : null}
      {view === 'official' ? (
        <>
          {role !== 'teacher' ? <CertificateWarnings centreId={centreId} showNames /> : null}
          <ExamCalendar />
        </>
      ) : null}
    </Screen>
  );
}

export default function ExamsTab() {
  const { role } = useActive();
  if (role === 'student') return <StudentExams />;
  if (role === 'teacher' || role === 'owner' || role === 'front_desk') return <StaffExams />;
  return (
    <Screen testID="exams-screen">
      <ExamCalendar />
    </Screen>
  );
}
