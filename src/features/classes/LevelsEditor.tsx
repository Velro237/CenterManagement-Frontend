import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, TextInput } from 'react-native-paper';

import { listLevels, updateLevel } from '@/api/classes';
import type { LevelRow } from '@/api/types';
import { AsyncView, Row } from '@/components/ui';
import { formatXAF } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

function LevelCard({ level, editable, onSaved }: { level: LevelRow; editable: boolean; onSaved: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState({
    price_course: String(level.price_course),
    price_book: String(level.price_book),
    price_exam: String(level.price_exam),
    price_app_pass: String(level.price_app_pass),
    duration_weeks: String(level.duration_weeks),
  });
  const [busy, setBusy] = useState(false);
  const field = (k: keyof typeof f, label: string) => (
    <TextInput dense mode="outlined" style={{ flex: 1, minWidth: 130 }} label={label} keyboardType="number-pad" value={f[k]} editable={editable} onChangeText={(v) => setF((x) => ({ ...x, [k]: v.replace(/\D/g, '') }))} />
  );
  return (
    <Card mode="outlined">
      <Card.Title title={`${level.code} · ${level.name}`} subtitle={`${t('classes.price_course')} ${formatXAF(level.price_course)} · ${t('classes.price_app_pass')} ${formatXAF(level.price_app_pass)}`} />
      {editable ? (
        <Card.Content style={{ gap: 8 }}>
          <Row>
            {field('price_course', t('classes.price_course'))}
            {field('price_book', t('classes.price_book'))}
          </Row>
          <Row>
            {field('price_exam', t('classes.price_exam'))}
            {field('price_app_pass', t('classes.price_app_pass'))}
            {field('duration_weeks', t('classes.duration_weeks'))}
          </Row>
          <Button
            mode="contained-tonal"
            loading={busy}
            onPress={async () => {
              setBusy(true);
              try {
                await updateLevel(level.id, Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Number(v)])) as Partial<LevelRow>);
                onSaved();
              } finally {
                setBusy(false);
              }
            }}
          >
            {t('common.save')}
          </Button>
        </Card.Content>
      ) : null}
    </Card>
  );
}

export function LevelsEditor({ centreId, editable }: { centreId: string; editable: boolean }) {
  const state = useAsync(() => listLevels(centreId), [centreId]);
  return (
    <AsyncView state={state}>
      {(levels) => (
        <>
          {levels.map((l) => (
            <LevelCard key={`${l.id}-${l.price_course}-${l.price_app_pass}`} level={l} editable={editable} onSaved={state.reload} />
          ))}
        </>
      )}
    </AsyncView>
  );
}
