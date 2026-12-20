import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, HelperText, List } from 'react-native-paper';

import { caseError, listCaseProducts, openCase, studentCases } from '@/api/cases';
import { AsyncView, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { useAction } from '@/features/platform/useAction';
import { formatXAF, isoDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';
import { DateInput } from '@/components/DateInput';

/** Student page (owner, front desk, module on): the student's contract and visa files and "open a file". */
export function StudentCasesSection({ centreId, studentId }: { centreId: string; studentId: string }) {
  const { t } = useTranslation();
  const files = useAsync(() => studentCases(studentId), [studentId]);
  const [open, setOpen] = useState(false);
  return (
    <>
      <SectionTitle
        right={
          <Button compact icon="plus" onPress={() => setOpen(true)} testID="student-case-new">
            {t('cases.open_file')}
          </Button>
        }
      >
        {t('cases.title')}
      </SectionTitle>
      <AsyncView state={files}>
        {(rows) => (
          <>
            {rows.length === 0 ? <List.Item title={t('cases.none_student')} /> : null}
            {rows.map((c) => (
              <List.Item
                key={c.id}
                testID={`student-case-${c.id}`}
                title={c.title}
                description={`${t(`cases.kind.${c.kind}`)} · ${t(`cases.status.${c.status}`)}`}
                left={(p) => <List.Icon {...p} icon={c.kind === 'visa' ? 'passport' : 'file-sign'} />}
                onPress={() => router.push(`/case/${c.id}`)}
              />
            ))}
          </>
        )}
      </AsyncView>
      {open ? <OpenCase centreId={centreId} studentId={studentId} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function OpenCase({ centreId, studentId, onClose }: { centreId: string; studentId: string; onClose: () => void }) {
  const { t } = useTranslation();
  const products = useAsync(() => listCaseProducts(centreId), [centreId]);
  const [product, setProduct] = useState('');
  const [start, setStart] = useState(() => isoDate());
  const a = useAction();
  return (
    <Card mode="outlined" testID="case-open-card">
      <Card.Content style={{ gap: 8 }}>
        <AsyncView state={products}>
          {(ps) => {
            const active = ps.filter((p) => p.active);
            const sel = active.find((p) => p.id === product);
            return (
              <>
                <Picker
                  label={t('cases.product')}
                  value={product}
                  onChange={setProduct}
                  testID="case-open-product"
                  options={active.map((p) => ({ value: p.id, label: `${p.name} · ${formatXAF(p.price)}` }))}
                />
                {sel ? (
                  <HelperText type="info">
                    {sel.instalments.length
                      ? sel.instalments.map((i) => `${i.label} ${formatXAF(i.amount)} (+${i.due_days} j)`).join(' · ')
                      : t('cases.one_payment', { amount: formatXAF(sel.price) })}
                  </HelperText>
                ) : null}
              </>
            );
          }}
        </AsyncView>
        <DateInput dense mode="outlined" label={t('cases.start_date')} value={start} onChangeText={setStart} testID="case-open-start" />
        {a.error ? <HelperText type="error">{caseError(t, a.error)}</HelperText> : null}
        <Button
          mode="contained"
          icon="folder-plus"
          testID="case-open-save"
          disabled={!product || !/^\d{4}-\d{2}-\d{2}$/.test(start) || a.busy}
          loading={a.busy}
          onPress={async () => {
            const id = await a.run(() => openCase(centreId, studentId, product, start));
            if (id) {
              onClose();
              router.push(`/case/${id}`);
            }
          }}
        >
          {t('cases.open_file')}
        </Button>
        <Button onPress={onClose}>{t('common.cancel')}</Button>
      </Card.Content>
    </Card>
  );
}
