import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Chip, HelperText } from 'react-native-paper';

import { MAX_REPS, classRepsList, setClassReps } from '@/api/classReps';
import { listClassStudents } from '@/api/classes';
import { Row, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { useAsync } from '@/lib/useAsync';
import { errorText } from '@/lib/errors';

/** Class page: up to two class representatives (staff or the class teacher). */
export function ClassRepsSection({ classId }: { classId: string }) {
  const { t } = useTranslation();
  const state = useAsync(() => classRepsList(classId), [classId]);
  const enrolled = useAsync(() => listClassStudents(classId), [classId], !!state.data?.enabled);
  const [pick, setPick] = useState('');
  const [error, setError] = useState<string | null>(null);
  const d = state.data;
  if (!d?.enabled) return null;
  const ids = d.reps.map((r) => r.student_id);
  const save = async (next: string[]) => {
    setError(null);
    try {
      await setClassReps(classId, next);
      setPick('');
      await state.reload();
    } catch (e) {
      setError(errorText(t, e));
    }
  };
  const options = (enrolled.data ?? [])
    .filter((e) => e.status === 'active' && !ids.includes(e.student.id))
    .map((e) => e.student)
    .map((s) => ({ value: s.id, label: s.full_name }));
  return (
    <>
      <SectionTitle>{t('reps.reps')}</SectionTitle>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        {d.reps.length === 0 ? <HelperText type="info">{t('reps.none')}</HelperText> : null}
        {d.reps.map((r) => (
          <Chip key={r.student_id} testID={`rep-chip-${r.student_id}`} icon="account-star" onClose={() => void save(ids.filter((x) => x !== r.student_id))}>
            {r.full_name}
          </Chip>
        ))}
      </Row>
      {ids.length < MAX_REPS && options.length ? (
        <Row>
          <Picker testID="rep-pick" label={t('reps.add')} value={pick} options={options} onChange={setPick} />
          <Button testID="rep-add" disabled={!pick} onPress={() => void save([...ids, pick])}>
            {t('common.add')}
          </Button>
        </Row>
      ) : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
    </>
  );
}
