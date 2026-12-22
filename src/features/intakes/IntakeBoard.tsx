import { router, useFocusEffect } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Dialog, HelperText, List, Portal, Text, TextInput } from 'react-native-paper';

import { formatSchedule } from '@/api/classes';
import {
  addToWaitlist,
  cancelIntakeRequest,
  intakeRegister,
  seatsText,
  setIntake,
  STATE_COLOR,
  startsIn,
  upcomingIntakes,
  waitlistEnrol,
  type Batch,
  type CohortView,
  type IntakeLevel,
  type WaitEntry,
} from '@/api/intakes';
import { createStudent, listStudents } from '@/api/students';
import type { StudentRow } from '@/api/types';
import { AsyncView, EmptyState, Panel, Row, StatCard, StatGrid, StatusChip } from '@/components/ui';
import { ChipFilter, countActive, FilterBar } from '@/components/filters';
import { LanguageFilter } from '@/features/common/LanguageFilter';
import { Picker } from '@/features/common/Picker';
import { matchesSearch } from '@/lib/filters';
import { errorText } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { languagesOf } from '@/lib/levels';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { CohortList } from './CohortList';
import { PromotionPanel } from './PromotionPanel';

const VIEWS: CohortView[] = ['upcoming', 'running', 'history'];
type RegistrationFilter = 'open' | 'full' | 'closed';
const REGISTRATION_FILTERS: RegistrationFilter[] = ['open', 'full', 'closed'];

type Dlg =
  | { kind: 'register'; batch: Batch }
  | { kind: 'capacity'; batch: Batch }
  | { kind: 'wait'; level: IntakeLevel }
  | { kind: 'seat'; entry: WaitEntry; level: IntakeLevel }
  | { kind: 'cancel'; entry: WaitEntry };

/**
 * Rentrées board (owner, branch manager, front desk): next start per level, batches with seats,
 * waiting list. Only the owner / branch manager plans batches and changes capacity or registration;
 * the front desk registers students and keeps the waiting list.
 */
export function IntakeBoard({ centreId, canRegister = true }: { centreId: string; canRegister?: boolean }) {
  const { t } = useTranslation();
  const state = useAsync(() => upcomingIntakes(centreId), [centreId], !!centreId);
  const [dlg, setDlg] = useState<Dlg | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [lang, setLang] = useState<string | null>(null);
  const [view, setView] = useState<CohortView>('upcoming');
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  const [registration, setRegistration] = useState<RegistrationFilter | null>(null);
  const [yearInput, setYearInput] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);
  useReloadOnReturn(state.reload, useFocusEffect);
  const year = /^[12]\d{3}$/.test(yearInput) ? yearInput : '';
  const onlyMatchingBatches = !!search.trim() || !!registration;

  const reset = () => {
    setLang(null);
    setSelectedLevel(null);
    setRegistration(null);
    setYearInput('');
    setSearch('');
    setQuery('');
  };
  const done = (msg: string) => {
    setDlg(null);
    setToast(msg);
    void state.reload();
  };

  return (
    <View style={{ gap: 12 }} testID="intake-board">
      {toast ? (
        <Text variant="bodyMedium" style={{ color: '#1B7F3B', fontWeight: '600' }} testID="intake-toast" onPress={() => setToast(null)}>
          {toast}
        </Text>
      ) : null}
      <AsyncView state={state}>
        {(d) => {
          const languageLevels = d.levels.filter((level) => !lang || (level.language ?? 'de') === lang);
          const eligibleLevels = languageLevels.filter((level) => !selectedLevel || level.level_id === selectedLevel);
          const levelIds = lang || selectedLevel ? eligibleLevels.map((level) => level.level_id) : null;
          const visible = eligibleLevels.map((level) => ({
            level,
            batches: level.batches.filter((batch) => (
              matchesSearch(search, batch.name) &&
              (!registration || (registration === 'open' ? batch.state === 'open' || batch.state === 'few' : batch.state === registration))
            )),
          })).filter(({ batches }) => !onlyMatchingBatches || batches.length > 0);
          return (
            <>
              <Row style={{ flexWrap: 'wrap', gap: 8 }}>
                {VIEWS.map((option) => (
                  <Button
                    key={option}
                    mode={view === option ? 'contained' : 'outlined'}
                    icon={option === 'history' ? 'history' : option === 'running' ? 'calendar-clock' : 'calendar-start'}
                    accessibilityState={{ selected: view === option }}
                    testID={'intake-view-' + option}
                    onPress={() => setView(option)}
                  >
                    {t('intake.views.' + option)}
                  </Button>
                ))}
              </Row>
              <FilterBar
                search={search}
                onSearch={(value) => {
                  setSearch(value);
                  if (!value.trim()) setQuery('');
                }}
                onSubmit={() => setQuery(search.trim())}
                placeholder={t('intake.cohort_search')}
                active={countActive(lang, selectedLevel, search.trim(), view === 'upcoming' ? registration : yearInput)}
                onReset={reset}
                testID="intake-filters"
                searchTestID="intake-search"
              >
                <LanguageFilter languages={languagesOf(d.levels)} value={lang} onChange={(value) => {
                  setLang(value);
                  setSelectedLevel(null);
                }} testID="intake-lang" />
                <Picker
                  label={t('common.level')}
                  testID="intake-filter-level"
                  value={selectedLevel ?? '__all'}
                  options={[{ value: '__all', label: t('common.all') }, ...languageLevels.map((level) => ({ value: level.level_id, label: level.label }))]}
                  onChange={(value) => setSelectedLevel(value === '__all' ? null : value)}
                />
                {view === 'upcoming' ? (
                  <ChipFilter
                    label={t('intake.registration_status')}
                    testID="intake-filter-status"
                    value={registration}
                    onChange={setRegistration}
                    options={REGISTRATION_FILTERS.map((value) => ({ value, label: t('intake.state.' + value) }))}
                  />
                ) : (
                  <TextInput
                    mode="outlined"
                    dense
                    label={t('intake.cohort_year')}
                    keyboardType="number-pad"
                    maxLength={4}
                    testID="intake-filter-year"
                    value={yearInput}
                    onChangeText={(value) => setYearInput(value.replace(/\D/g, ''))}
                    style={{ maxWidth: 200 }}
                  />
                )}
              </FilterBar>
              {view === 'upcoming' ? (
                <>
                  <StatGrid>
                    <StatCard icon="calendar-start" label={t('intake.batches')} value={d.totals.batches} testID="intake-total-batches" />
                    <StatCard icon="calendar-alert" label={t('intake.starting_14d')} value={d.totals.starting_14d} tone={d.totals.starting_14d ? 'warn' : undefined} />
                    <StatCard icon="seat" label={t('intake.seats_free')} value={d.totals.seats_free} tone="good" />
                    <StatCard icon="account-clock" label={t('intake.waiting')} value={d.totals.waiting} testID="intake-total-waiting" />
                  </StatGrid>
                  {canRegister ? <PromotionPanel centreId={centreId} onChanged={state.reload} /> : null}
                  {!d.can_plan && <Text variant="bodySmall" testID="intake-owner-hint">{t('intake.owner_plans')}</Text>}
                  {!d.levels.length ? <EmptyState title={t('intake.no_levels')} /> : null}
                  {d.levels.length > 0 && !visible.length ? <EmptyState title={t('filters.no_match')} hint={t('filters.no_match_hint')} /> : null}
                  {visible.map(({ level, batches }) => (
                    <LevelPanel
                      key={level.level_id}
                      level={level}
                      batches={batches}
                      canPlan={d.can_plan}
                      canRegister={canRegister}
                      waitlist={d.waitlist.filter((w) => w.level_id === level.level_id)}
                      onDialog={setDlg}
                      onChanged={state.reload}
                    />
                  ))}
                </>
              ) : (
                <CohortList
                  key={JSON.stringify([centreId, view, query, levelIds, year])}
                  view={view}
                  centreId={centreId}
                  today={d.today}
                  search={query}
                  levelIds={levelIds}
                  year={year}
                />
              )}
            </>
          );
        }}
      </AsyncView>
      <Portal>
        {dlg?.kind === 'register' ? (
          <RegisterDialog
            centreId={centreId}
            batch={dlg.batch}
            onClose={() => setDlg(null)}
            onDone={(r) =>
              done(r.waitlisted ? t('intake.waitlisted', { position: r.position }) : t('intake.registered_ok'))
            }
          />
        ) : null}
        {dlg?.kind === 'capacity' ? <CapacityDialog batch={dlg.batch} onClose={() => setDlg(null)} onDone={() => done(t('common.saved'))} /> : null}
        {dlg?.kind === 'wait' ? (
          <WaitDialog centreId={centreId} level={dlg.level} onClose={() => setDlg(null)} onDone={() => done(t('intake.added_to_list'))} />
        ) : null}
        {dlg?.kind === 'seat' ? (
          <SeatDialog centreId={centreId} entry={dlg.entry} level={dlg.level} onClose={() => setDlg(null)} onDone={() => done(t('intake.registered_ok'))} />
        ) : null}
        {dlg?.kind === 'cancel' ? <CancelDialog entry={dlg.entry} onClose={() => setDlg(null)} onDone={() => done(t('intake.cancelled'))} /> : null}
      </Portal>
    </View>
  );
}

function LevelPanel({ level: l, batches, canPlan, canRegister, waitlist, onDialog, onChanged }: { level: IntakeLevel; batches: Batch[]; canPlan: boolean; canRegister: boolean; waitlist: WaitEntry[]; onDialog: (d: Dlg) => void; onChanged: () => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const toggle = async (b: Batch) => {
    setBusy(b.id);
    setErr(null);
    try {
      await setIntake(b.id, { registration: b.registration === 'open' ? 'closed' : 'open' });
      onChanged();
    } catch (e) {
      setErr(errorText(t, e));
    } finally {
      setBusy(null);
    }
  };
  return (
    <Panel
      testID={`intake-level-${l.label}`}
      icon="school"
      title={`${l.label} · ${l.name}`}
      right={
        canPlan ? (
          <Button
            compact
            icon="calendar-plus"
            testID={`intake-plan-${l.label}`}
            onPress={() => router.push(`/class/new?intake=1&level=${l.level_id}&start=${l.suggested_start}`)}
          >
            {t('intake.plan')}
          </Button>
        ) : null
      }
    >
      <Text variant="bodyMedium" style={{ fontWeight: '600' }} testID={`intake-next-${l.label}`}>
        {l.next_start ? t('intake.next_start', { date: formatDate(l.next_start) }) : t('intake.no_start')}
      </Text>
      {!l.next_start && canPlan ? (
        <Text variant="bodySmall">{t('intake.suggested', { date: formatDate(l.suggested_start) })}</Text>
      ) : null}
      {batches.map((b) => (
        <View key={b.id} style={{ borderTopWidth: 1, borderTopColor: '#0000000F', paddingTop: 8, gap: 4 }} testID={`intake-batch-${b.id}`}>
          <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Text variant="titleSmall" style={{ flexShrink: 1 }} onPress={() => router.push(`/class/${b.id}`)}>
              {b.name}
            </Text>
            <StatusChip label={t(`intake.state.${b.state}`)} color={STATE_COLOR[b.state]} />
          </Row>
          <Text variant="bodySmall">
            {[
              `${formatDate(b.start_date)} → ${formatDate(b.end_date)}`,
              startsIn(t, b.days_to_start),
              b.slot ?? formatSchedule(b.schedule),
              b.room,
              b.teacher ?? t('intake.teacher_open'),
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <Text variant="bodySmall" testID={`intake-seats-${b.id}`}>
            {seatsText(t, b)}
            {b.waiting ? ` · ${t('intake.waiting_n', { count: b.waiting })}` : ''}
          </Text>
          <Row style={{ flexWrap: 'wrap', gap: 4 }}>
            {canRegister ? <Button compact mode="contained-tonal" icon="account-plus" testID={`intake-register-${b.id}`} onPress={() => onDialog({ kind: 'register', batch: b })}>
              {b.state === 'full' || b.state === 'closed' ? t('intake.to_waitlist') : t('intake.register')}
            </Button> : null}
            {canPlan ? (
              <>
                <Button compact icon="seat" testID={`intake-capacity-${b.id}`} onPress={() => onDialog({ kind: 'capacity', batch: b })}>
                  {t('intake.capacity')}
                </Button>
                <Button compact icon={b.registration === 'open' ? 'lock' : 'lock-open'} loading={busy === b.id} testID={`intake-toggle-${b.id}`} onPress={() => toggle(b)}>
                  {b.registration === 'open' ? t('intake.close') : t('intake.open')}
                </Button>
              </>
            ) : null}
          </Row>
        </View>
      ))}
      {err ? <HelperText type="error">{err}</HelperText> : null}
      <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
        <Text variant="labelLarge">{t('intake.waitlist_title', { count: waitlist.length })}</Text>
        {canRegister ? <Button compact icon="account-clock" testID={`intake-add-wait-${l.label}`} onPress={() => onDialog({ kind: 'wait', level: l })}>
          {t('intake.add_wait')}
        </Button> : null}
      </Row>
      {waitlist.map((w) => (
        <View key={w.id} testID={`intake-wait-${w.id}`} style={{ gap: 2, paddingVertical: 4 }}>
          <Text variant="bodyMedium">{`${w.position}. ${w.name}`}</Text>
          <Text variant="bodySmall">
            {[w.phone, w.class_name ?? t('intake.any_batch'), t(`intake.source.${w.source}`), w.prospect ? t('intake.prospect') : null, w.note]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {canRegister ? <Row style={{ gap: 4 }}>
            <Button compact icon="seat" testID={`intake-seat-${w.id}`} disabled={l.batches.length === 0} onPress={() => onDialog({ kind: 'seat', entry: w, level: l })}>
              {t('intake.give_seat')}
            </Button>
            <Button compact textColor="#B3261E" testID={`intake-cancel-${w.id}`} onPress={() => onDialog({ kind: 'cancel', entry: w })}>
              {t('common.cancel')}
            </Button>
          </Row> : null}
        </View>
      ))}
    </Panel>
  );
}

function useStudentSearch(centreId: string) {
  const [q, setQ] = useState('');
  const res = useAsync(() => listStudents(centreId, q), [centreId, q], q.trim().length >= 2);
  return { q, setQ, rows: q.trim().length >= 2 ? (res.data ?? []) : [] };
}

function RegisterDialog({ centreId, batch, onClose, onDone }: { centreId: string; batch: Batch; onClose: () => void; onDone: (r: { waitlisted: boolean; position?: number }) => void }) {
  const { t } = useTranslation();
  const s = useStudentSearch(centreId);
  const [picked, setPicked] = useState<StudentRow | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog visible onDismiss={onClose} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }}>
      <Dialog.Title>{t('intake.register_in', { name: batch.name })}</Dialog.Title>
      <Dialog.Content style={{ gap: 8 }}>
        <Text variant="bodySmall">{seatsText(t, batch)}</Text>
        {batch.state === 'full' || batch.state === 'closed' ? <HelperText type="info">{t('intake.full_hint')}</HelperText> : null}
        <TextInput mode="outlined" dense label={t('intake.search_student')} value={s.q} onChangeText={(v) => { s.setQ(v); setPicked(null); }} testID="intake-student-search" />
        {s.rows.slice(0, 6).map((r) => (
          <List.Item
            key={r.student_id}
            testID={`intake-student-${r.student_id}`}
            title={r.full_name}
            description={[r.phone, r.classes].filter(Boolean).join(' · ')}
            left={(p) => <List.Icon {...p} icon={picked?.student_id === r.student_id ? 'check-circle' : 'account'} />}
            onPress={() => setPicked(r)}
          />
        ))}
        {err ? <HelperText type="error">{err}</HelperText> : null}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onClose}>{t('common.cancel')}</Button>
        <Button
          testID="intake-register-confirm"
          disabled={!picked || busy}
          loading={busy}
          onPress={async () => {
            setBusy(true);
            setErr(null);
            try {
              const r = await intakeRegister(batch.id, picked!.student_id);
              onDone(r.waitlisted ? { waitlisted: true, position: r.position } : { waitlisted: false });
            } catch (e) {
              setErr(errorText(t, e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {t('common.confirm')}
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

function CapacityDialog({ batch, onClose, onDone }: { batch: Batch; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation();
  const [cap, setCap] = useState(String(batch.capacity ?? ''));
  const [label, setLabel] = useState(batch.intake_label ?? '');
  const [err, setErr] = useState<string | null>(null);
  const n = Number(cap);
  return (
    <Dialog visible onDismiss={onClose} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }}>
      <Dialog.Title>{batch.name}</Dialog.Title>
      <Dialog.Content style={{ gap: 8 }}>
        <Text variant="bodySmall">{t(`intake.state.${batch.state}`)} · {seatsText(t, batch)}</Text>
        <TextInput mode="outlined" dense label={t('intake.capacity')} keyboardType="number-pad" value={cap} onChangeText={setCap} testID="intake-capacity-input" />
        <TextInput mode="outlined" dense label={t('intake.label')} value={label} onChangeText={setLabel} placeholder="Rentrée février" />
        {err ? <HelperText type="error">{err}</HelperText> : null}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onClose}>{t('common.cancel')}</Button>
        <Button
          testID="intake-capacity-save"
          disabled={!Number.isInteger(n) || n < 1}
          onPress={async () => {
            setErr(null);
            try {
              await setIntake(batch.id, { capacity: n, label });
              onDone();
            } catch (e) {
              setErr(errorText(t, e));
            }
          }}
        >
          {t('common.save')}
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

function WaitDialog({ centreId, level, onClose, onDone }: { centreId: string; level: IntakeLevel; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState({ name: '', phone: '', note: '', classId: '' });
  const [err, setErr] = useState<string | null>(null);
  return (
    <Dialog visible onDismiss={onClose} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }}>
      <Dialog.Title>{t('intake.add_wait_title', { level: level.label })}</Dialog.Title>
      <Dialog.Content style={{ gap: 8 }}>
        <Text variant="bodySmall">{t('intake.add_wait_hint')}</Text>
        <TextInput mode="outlined" dense label={`${t('common.name')} *`} value={f.name} onChangeText={(v) => setF((x) => ({ ...x, name: v }))} testID="intake-wait-name" />
        <TextInput mode="outlined" dense label={`${t('common.phone')} *`} keyboardType="phone-pad" value={f.phone} onChangeText={(v) => setF((x) => ({ ...x, phone: v }))} testID="intake-wait-phone" />
        <Picker
          label={t('intake.batch')}
          value={f.classId}
          onChange={(v) => setF((x) => ({ ...x, classId: v }))}
          options={[{ value: '', label: t('intake.any_batch') }, ...level.batches.map((b) => ({ value: b.id, label: `${b.name} · ${formatDate(b.start_date)}` }))]}
        />
        <TextInput mode="outlined" dense label={t('intake.note')} value={f.note} onChangeText={(v) => setF((x) => ({ ...x, note: v }))} />
        {err ? <HelperText type="error">{err}</HelperText> : null}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onClose}>{t('common.cancel')}</Button>
        <Button
          testID="intake-wait-save"
          disabled={f.name.trim().length < 2 || f.phone.trim().length < 6}
          onPress={async () => {
            setErr(null);
            try {
              await addToWaitlist(centreId, level.level_id, { name: f.name, phone: f.phone, note: f.note, classId: f.classId || null });
              onDone();
            } catch (e) {
              setErr(errorText(t, e));
            }
          }}
        >
          {t('common.save')}
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

/** Give a seat: choose the batch; a prospect is registered as a student first (name + phone from the list). */
function SeatDialog({ centreId, entry, level, onClose, onDone }: { centreId: string; entry: WaitEntry; level: IntakeLevel; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation();
  const open = level.batches.filter((b) => b.state !== 'full');
  const [classId, setClassId] = useState(entry.class_id && open.some((b) => b.id === entry.class_id) ? entry.class_id : (open[0]?.id ?? ''));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog visible onDismiss={onClose} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }}>
      <Dialog.Title>{t('intake.give_seat_to', { name: entry.name })}</Dialog.Title>
      <Dialog.Content style={{ gap: 8 }}>
        {open.length === 0 ? <HelperText type="info">{t('intake.all_full')}</HelperText> : null}
        <Picker
          testID="intake-seat-batch"
          label={t('intake.batch')}
          value={classId}
          onChange={setClassId}
          options={open.map((b) => ({ value: b.id, label: `${b.name} · ${formatDate(b.start_date)} · ${seatsText(t, b)}` }))}
        />
        {entry.prospect ? <Text variant="bodySmall">{t('intake.prospect_becomes_student', { name: entry.name, phone: entry.phone ?? '' })}</Text> : null}
        {err ? <HelperText type="error">{err}</HelperText> : null}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onClose}>{t('common.cancel')}</Button>
        <Button
          testID="intake-seat-confirm"
          disabled={!classId || busy}
          loading={busy}
          onPress={async () => {
            setBusy(true);
            setErr(null);
            try {
              const studentId = entry.prospect ? await createStudent(centreId, { full_name: entry.name, phone: entry.phone ?? undefined }) : null;
              await waitlistEnrol(entry.id, classId, studentId);
              onDone();
            } catch (e) {
              setErr(errorText(t, e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {t('common.confirm')}
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

function CancelDialog({ entry, onClose, onDone }: { entry: WaitEntry; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  return (
    <Dialog visible onDismiss={onClose} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }}>
      <Dialog.Title>{t('intake.cancel_title', { name: entry.name })}</Dialog.Title>
      <Dialog.Content style={{ gap: 8 }}>
        <TextInput mode="outlined" dense label={`${t('intake.reason')} *`} value={reason} onChangeText={setReason} testID="intake-cancel-reason" />
        {err ? <HelperText type="error">{err}</HelperText> : null}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onClose}>{t('common.back')}</Button>
        <Button
          testID="intake-cancel-confirm"
          disabled={reason.trim().length < 3}
          onPress={async () => {
            setErr(null);
            try {
              await cancelIntakeRequest(entry.id, reason);
              onDone();
            } catch (e) {
              setErr(errorText(t, e));
            }
          }}
        >
          {t('common.confirm')}
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}
