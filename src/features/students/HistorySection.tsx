import React from 'react';
import { useTranslation } from 'react-i18next';
import { List } from 'react-native-paper';

import { SectionTitle } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { unwrap, useAsync } from '@/lib/useAsync';

export interface StudentHistory {
  transfers: { from: string; to: string; at: string; reason: string }[];
  courses: { centre: string; class: string; level: string; status: string; enrolled_at: string; start_date: string | null; end_date: string | null; attendance_rate: number | null }[];
  certificates: { centre: string; number: string | null; level: string; issued_at: string | null; status: string; verification_token: string | null }[];
}

export async function studentHistory(studentId: string, centreId: string): Promise<StudentHistory> {
  return unwrap(await supabase.rpc('student_history', { p_student: studentId, p_centre: centreId })) as unknown as StudentHistory;
}

/** What the student did in other centres (levels, results, certificates): their path follows them on a change of centre. */
export function HistorySection({ centreId, studentId }: { centreId: string; studentId: string }) {
  const { t } = useTranslation();
  const h = useAsync(() => studentHistory(studentId, centreId), [studentId, centreId], !!centreId && !!studentId);
  const d = h.data;
  if (!d || (d.courses.length === 0 && d.certificates.length === 0 && d.transfers.length === 0)) return null;
  return (
    <>
      <SectionTitle>{t('students.history')}</SectionTitle>
      {d.transfers.map((x, i) => (
        <List.Item
          key={`t${i}`}
          testID="history-transfer"
          title={t('students.history_transfer', { from: x.from, to: x.to })}
          description={`${formatDate(x.at)} · ${x.reason}`}
          left={(p) => <List.Icon {...p} icon="swap-horizontal" />}
        />
      ))}
      {d.courses.map((c, i) => (
        <List.Item
          key={`c${i}`}
          testID="history-course"
          title={`${c.level} · ${c.class} — ${c.centre}`}
          description={[
            t(`students.enrolment_status.${c.status}`, { defaultValue: c.status }),
            c.start_date ? `${formatDate(c.start_date)} → ${c.end_date ? formatDate(c.end_date) : '…'}` : null,
            c.attendance_rate != null ? t('students.history_attendance', { rate: c.attendance_rate }) : null,
          ]
            .filter(Boolean)
            .join(' · ')}
          left={(p) => <List.Icon {...p} icon={c.status === 'passed' ? 'check-decagram' : 'school-outline'} />}
        />
      ))}
      {d.certificates.map((c, i) => (
        <List.Item
          key={`z${i}`}
          testID="history-certificate"
          title={t('students.history_certificate', { level: c.level, number: c.number ?? '' })}
          description={[c.centre, c.issued_at ? formatDate(c.issued_at) : null, t(`certs.status.${c.status}`, { defaultValue: c.status })].filter(Boolean).join(' · ')}
          left={(p) => <List.Icon {...p} icon="certificate-outline" />}
          onPress={c.verification_token ? () => router.push(`/verify/${c.verification_token}`) : undefined}
        />
      ))}
    </>
  );
}
