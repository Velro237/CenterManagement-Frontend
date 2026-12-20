import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Dialog, HelperText, Portal, Text } from 'react-native-paper';

import { promoteToNext, promotionCandidates, registerOptions, seatsText, type PromotionCandidate, type RegisterOptions } from '@/api/intakes';
import { Panel, Row } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { errorText } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

/**
 * Students who passed a level and have no place in the next one yet. The desk or the owner confirms:
 * the suggested course (next rentrée with seats, else a running course) or another course of the next level.
 * A full or closed course puts the student on its waiting list; no course at all → waiting list of the level.
 */
export function PromotionPanel({ centreId, onChanged }: { centreId: string; onChanged: () => void }) {
  const { t } = useTranslation();
  const state = useAsync(() => promotionCandidates(centreId), [centreId], !!centreId);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [other, setOther] = useState<PromotionCandidate | null>(null);
  const rows = state.data ?? [];
  if (!rows.length && !msg) return null;

  const resultText = (c: PromotionCandidate, r: Awaited<ReturnType<typeof promoteToNext>>) =>
    !r.waitlisted
      ? t('promo.done', { name: c.name, course: r.class_name ?? '' })
      : r.reason === 'no_course'
        ? t('promo.done_list', { name: c.name, level: c.next_level })
        : t('promo.done_wait', { name: c.name, course: r.class_name ?? '' });

  const promote = async (c: PromotionCandidate, classId?: string | null) => {
    setBusy(c.enrolment_id);
    setErr(null);
    try {
      const r = await promoteToNext(c.enrolment_id, classId);
      setMsg(resultText(c, r));
      await state.reload();
      onChanged();
    } catch (e) {
      setErr(errorText(t, e));
    } finally {
      setBusy(null);
    }
  };
  const promoteAll = async () => {
    setBusy('all');
    setErr(null);
    let n = 0;
    try {
      for (const c of rows.filter((x) => !x.waiting)) {
        await promoteToNext(c.enrolment_id);
        n += 1;
      }
      setMsg(t('promo.done_all', { count: n }));
    } catch (e) {
      setErr(errorText(t, e));
    } finally {
      setBusy(null);
      await state.reload();
      onChanged();
    }
  };

  return (
    <Panel
      testID="promotion-panel"
      icon="stairs-up"
      title={t('promo.title', { count: rows.length })}
      right={
        rows.some((c) => !c.waiting) ? (
          <Button compact mode="contained" icon="check-all" testID="promo-all" loading={busy === 'all'} disabled={!!busy} onPress={() => void promoteAll()}>
            {t('promo.all')}
          </Button>
        ) : null
      }
    >
      <Text variant="bodySmall">{t('promo.hint')}</Text>
      {msg ? (
        <Text variant="bodyMedium" style={{ color: '#1B7F3B', fontWeight: '600' }} testID="promo-msg">
          {msg}
        </Text>
      ) : null}
      {err ? <HelperText type="error">{err}</HelperText> : null}
      {rows.map((c) => (
        <View key={c.enrolment_id} style={{ borderTopWidth: 1, borderTopColor: '#0000000F', paddingTop: 8, gap: 2 }} testID={`promo-${c.enrolment_id}`}>
          <Text variant="titleSmall">{c.name}</Text>
          <Text variant="bodySmall">
            {t('promo.passed', { level: c.level, course: c.class_name, date: formatDate(c.passed_on) })} → {c.next_level}
          </Text>
          <Text variant="bodySmall" testID={`promo-suggested-${c.enrolment_id}`}>
            {c.waiting
              ? t('promo.waiting', { level: c.next_level })
              : c.suggested
                ? t('promo.suggested', { course: c.suggested.name, date: formatDate(c.suggested.start_date), seats: seatsText(t, c.suggested) })
                : t('promo.no_course', { level: c.next_level })}
          </Text>
          {!c.waiting ? (
            <Row style={{ gap: 4 }}>
              <Button compact mode="contained-tonal" icon="stairs-up" testID={`promo-go-${c.enrolment_id}`} loading={busy === c.enrolment_id} disabled={!!busy} onPress={() => void promote(c)}>
                {c.suggested ? t('promo.confirm', { level: c.next_level }) : t('promo.to_list')}
              </Button>
              <Button compact testID={`promo-other-${c.enrolment_id}`} disabled={!!busy} onPress={() => setOther(c)}>
                {t('promo.other')}
              </Button>
            </Row>
          ) : null}
        </View>
      ))}
      <Portal>{other ? <OtherCourseDialog centreId={centreId} c={other} onClose={() => setOther(null)} onPick={(id) => { setOther(null); void promote(other, id); }} /> : null}</Portal>
    </Panel>
  );
}

function OtherCourseDialog({ centreId, c, onClose, onPick }: { centreId: string; c: PromotionCandidate; onClose: () => void; onPick: (classId: string) => void }) {
  const { t } = useTranslation();
  const opts = useAsync(() => registerOptions(centreId, c.next_level_id), [centreId, c.next_level_id], true);
  const [pick, setPick] = useState('');
  return (
    <Dialog visible onDismiss={onClose} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }}>
      <Dialog.Title>{t('promo.other_title', { name: c.name, level: c.next_level })}</Dialog.Title>
      <Dialog.Content style={{ gap: 8 }}>
        <Picker testID="promo-course" label={t('intake.batch')} value={pick} onChange={setPick} options={courseOptions(t, opts.data)} />
        {opts.data && !opts.data.upcoming.length && !opts.data.running.length ? <HelperText type="info">{t('promo.none_planned')}</HelperText> : null}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onClose}>{t('common.cancel')}</Button>
        <Button testID="promo-course-confirm" disabled={!pick} onPress={() => onPick(pick)}>
          {t('common.confirm')}
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

/** Upcoming rentrées first, then running courses (late entry). */
export function courseOptions(t: ReturnType<typeof useTranslation>['t'], o: RegisterOptions | undefined): { value: string; label: string }[] {
  if (!o) return [];
  return [
    ...o.upcoming.map((b) => ({
      value: b.id,
      label: `${t('reg.rentree')} · ${b.name} · ${t('intake.start_on', { date: formatDate(b.start_date) })} · ${b.state === 'full' || b.state === 'closed' ? t(`intake.state.${b.state}`) : seatsText(t, b)}`,
    })),
    ...o.running.map((b) => ({
      value: b.id,
      label: `${t('reg.running')} · ${b.name} · ${t('reg.since_weeks', { count: b.weeks_running })} (${b.sessions_done}/${b.sessions_total}) · ${b.state === 'full' || b.state === 'closed' ? t(`intake.state.${b.state}`) : seatsText(t, b)}`,
    })),
  ];
}
