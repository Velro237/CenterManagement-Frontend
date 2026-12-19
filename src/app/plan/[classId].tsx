import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Card, Checkbox, Dialog, HelperText, IconButton, List, Portal, ProgressBar, Text, TextInput } from 'react-native-paper';

import {
  classPlan,
  formatMinutes,
  importTextbookPlan,
  PLAN_KINDS,
  removePlanItem,
  reorderPlanItems,
  savePlanItem,
  setPlanItemDone,
  type ClassPlan,
  type PlanItem,
  type PlanKind,
} from '@/api/planning';
import { listTextbooks } from '@/api/textbooks';
import { AsyncView, EmptyState, Row, Screen, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { formatDate } from '@/lib/format';
import { useAsync } from '@/lib/useAsync';

const KIND_ICON: Record<PlanKind, string> = { module: 'puzzle-outline', lesson: 'book-open-page-variant', revision: 'restore', test: 'clipboard-check-outline' };

/** Course plan: modules and textbook lessons with time; the forecast shows whether the course makes it before the end date. */
export default function CoursePlanScreen() {
  const { t } = useTranslation();
  const { classId } = useLocalSearchParams<{ classId: string }>();
  const state = useAsync(() => classPlan(classId), [classId], !!classId);
  const [edit, setEdit] = useState<Partial<PlanItem> | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await state.reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Screen testID="course-plan" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: state.data ? `${t('planning.plan_title')} · ${state.data.class.name}` : t('planning.plan_title') }} />
      <AsyncView state={state}>
        {(d) => (
          <>
            <Forecast d={d} />
            {error ? <HelperText type="error">{error}</HelperText> : null}
            <SectionTitle
              right={
                d.can_edit ? (
                  <Row>
                    <Button icon="book-arrow-down-outline" testID="plan-import" onPress={() => setImportOpen(true)}>
                      {t('planning.import_book')}
                    </Button>
                    <Button icon="plus" testID="plan-add" onPress={() => setEdit({ kind: 'module', minutes: 150 })}>
                      {t('planning.add_item')}
                    </Button>
                  </Row>
                ) : undefined
              }
            >
              {t('planning.items')}
            </SectionTitle>
            <Text variant="bodySmall">{t('planning.plan_hint')}</Text>
            {d.items.length === 0 ? <EmptyState title={t('planning.no_items')} icon="format-list-checks" /> : null}
            {d.items.map((it, i) => (
              <List.Item
                key={it.id}
                testID={`plan-item-${it.id}`}
                title={it.title}
                titleStyle={it.done_on ? { textDecorationLine: 'line-through' } : undefined}
                description={[
                  `${t(`planning.kind_${it.kind}`)} · ${formatMinutes(it.minutes)}`,
                  it.done_on
                    ? t('planning.done_on', { date: formatDate(it.done_on) })
                    : !it.fits
                      ? t('planning.does_not_fit')
                      : it.planned_from
                        ? it.planned_from === it.planned_to
                          ? t('planning.planned_one', { date: formatDate(it.planned_from) })
                          : t('planning.planned_range', { from: formatDate(it.planned_from), to: formatDate(it.planned_to) })
                        : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                descriptionStyle={!it.done_on && !it.fits ? { color: '#B3261E' } : undefined}
                descriptionNumberOfLines={2}
                left={() =>
                  d.can_edit ? (
                    <Checkbox
                      testID={`plan-done-${it.id}`}
                      status={it.done_on ? 'checked' : 'unchecked'}
                      onPress={() => run(() => setPlanItemDone(it.id, !it.done_on))}
                    />
                  ) : (
                    <List.Icon icon={it.done_on ? 'check-circle' : KIND_ICON[it.kind]} />
                  )
                }
                right={() =>
                  d.can_edit ? (
                    <View style={{ flexDirection: 'row' }}>
                      {i > 0 ? (
                        <IconButton
                          icon="arrow-up"
                          accessibilityLabel={t('planning.move_up')}
                          testID={`plan-up-${it.id}`}
                          onPress={() => {
                            const ids = d.items.map((x) => x.id);
                            [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]];
                            void run(() => reorderPlanItems(d.class.id, ids));
                          }}
                        />
                      ) : null}
                      <IconButton icon="pencil-outline" testID={`plan-edit-${it.id}`} onPress={() => setEdit(it)} />
                    </View>
                  ) : null
                }
              />
            ))}
            {d.upcoming.length ? (
              <>
                <SectionTitle>{t('planning.upcoming')}</SectionTitle>
                {d.upcoming.map((u, i) => (
                  <List.Item
                    key={`${u.date}-${u.start}-${i}`}
                    title={`${formatDate(u.date)} · ${u.start}–${u.end}`}
                    description={u.items.join(' · ') || '–'}
                    descriptionNumberOfLines={2}
                    left={(p) => <List.Icon {...p} icon="calendar-clock" />}
                  />
                ))}
              </>
            ) : null}
            <ItemDialog
              item={edit}
              onDismiss={() => setEdit(null)}
              onSave={async (x) => {
                await savePlanItem(d.class.id, x);
                setEdit(null);
                await state.reload();
              }}
              onRemove={async (id) => {
                await removePlanItem(id);
                setEdit(null);
                await state.reload();
              }}
            />
            <ImportDialog
              visible={importOpen}
              centreId={d.class.centre_id}
              onDismiss={() => setImportOpen(false)}
              onImport={async (bookId, minutes) => {
                const n = await importTextbookPlan(d.class.id, bookId, minutes);
                await state.reload();
                return n;
              }}
            />
          </>
        )}
      </AsyncView>
    </Screen>
  );
}

function Forecast({ d }: { d: ClassPlan }) {
  const { t } = useTranslation();
  const s = d.summary;
  if (s.needed_minutes === 0) return null;
  const color = s.on_track ? '#0F9D58' : '#B3261E';
  return (
    <Card mode="outlined" testID="plan-forecast" style={{ borderColor: color }}>
      <Card.Title
        title={s.on_track ? t('planning.on_track') : t('planning.not_on_track')}
        titleStyle={{ color, fontWeight: '700' }}
        subtitle={s.on_track ? t('planning.buffer', { time: formatMinutes(s.buffer_minutes) }) : t('planning.missing', { time: formatMinutes(-s.buffer_minutes) })}
        left={(p) => <List.Icon {...p} icon={s.on_track ? 'check-circle' : 'alert-circle'} color={color} />}
      />
      <Card.Content>
        <View style={{ height: 6, marginBottom: 8, overflow: 'hidden' }}>
          <ProgressBar progress={s.needed_minutes ? s.done_minutes / s.needed_minutes : 0} color={color} />
        </View>
        <Text testID="plan-progress">{t('planning.plan_progress', { done: formatMinutes(s.done_minutes), total: formatMinutes(s.needed_minutes) })}</Text>
        <Text>{`${t('planning.needed')}: ${formatMinutes(s.remaining_minutes)} · ${t('planning.available')}: ${formatMinutes(s.available_minutes)}`}</Text>
        {s.end_date ? <Text variant="bodySmall">{t('planning.sessions_left', { count: s.sessions_left, date: formatDate(s.end_date) })}</Text> : null}
        {s.on_track && s.projected_finish ? <Text variant="bodySmall">{t('planning.finish', { date: formatDate(s.projected_finish) })}</Text> : null}
        {!s.on_track && s.minutes_per_session_needed ? (
          <Text variant="bodySmall" testID="plan-per-session">
            {t('planning.per_session', { time: formatMinutes(s.minutes_per_session_needed) })}
          </Text>
        ) : null}
        <Text variant="bodySmall">{t('planning.students_n', { count: d.class.students })}</Text>
      </Card.Content>
    </Card>
  );
}

function ItemDialog({
  item,
  onDismiss,
  onSave,
  onRemove,
}: {
  item: Partial<PlanItem> | null;
  onDismiss: () => void;
  onSave: (x: { id?: string; title: string; kind: PlanKind; minutes: number; note?: string | null; textbook_lesson_id?: string | null }) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  return (
    <Portal>
      <Dialog visible={!!item} onDismiss={onDismiss} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }} testID="plan-item-dialog">
        {item ? <ItemForm key={item.id ?? 'new'} item={item} onDismiss={onDismiss} onSave={onSave} onRemove={onRemove} /> : null}
      </Dialog>
    </Portal>
  );
}

function ItemForm({
  item,
  onDismiss,
  onSave,
  onRemove,
}: {
  item: Partial<PlanItem>;
  onDismiss: () => void;
  onSave: (x: { id?: string; title: string; kind: PlanKind; minutes: number; note?: string | null; textbook_lesson_id?: string | null }) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(item.title ?? '');
  const [kind, setKind] = useState<PlanKind>(item.kind ?? 'module');
  const [minutes, setMinutes] = useState(String(item.minutes ?? 150));
  const [note, setNote] = useState(item.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const m = Number(minutes);
  const okMinutes = Number.isInteger(m) && m >= 15 && m <= 12000;
  const go = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Dialog.Title>{item.id ? t('planning.edit_item') : t('planning.add_item')}</Dialog.Title>
      <Dialog.Content style={{ gap: 8 }}>
        <TextInput dense mode="outlined" label={t('planning.item_title')} value={title} onChangeText={setTitle} testID="plan-title" />
        <Picker
          testID="plan-kind"
          label={t('planning.kind')}
          value={kind}
          onChange={setKind}
          options={PLAN_KINDS.map((k) => ({ value: k, label: t(`planning.kind_${k}`) }))}
        />
        <TextInput
          dense
          mode="outlined"
          label={t('planning.minutes')}
          value={minutes}
          onChangeText={setMinutes}
          keyboardType="number-pad"
          testID="plan-minutes"
          right={<TextInput.Affix text={okMinutes ? formatMinutes(m) : ''} />}
        />
        {!okMinutes ? <HelperText type="error">{t('planning.err_minutes')}</HelperText> : null}
        <TextInput dense mode="outlined" label={t('planning.note')} value={note} onChangeText={setNote} testID="plan-note" />
        {error ? <HelperText type="error">{error}</HelperText> : null}
      </Dialog.Content>
      <Dialog.Actions>
        {item.id ? (
          <Button textColor="#B3261E" testID="plan-remove" disabled={busy} onPress={() => go(() => onRemove(item.id!))}>
            {t('planning.remove')}
          </Button>
        ) : null}
        <Button onPress={onDismiss}>{t('common.cancel')}</Button>
        <Button
          mode="contained"
          testID="plan-save"
          disabled={busy || !title.trim() || !okMinutes}
          onPress={() => go(() => onSave({ id: item.id, title: title.trim(), kind, minutes: m, note: note.trim() || null, textbook_lesson_id: item.textbook_lesson_id ?? null }))}
        >
          {t('common.save')}
        </Button>
      </Dialog.Actions>
    </>
  );
}

function ImportDialog({
  visible,
  centreId,
  onDismiss,
  onImport,
}: {
  visible: boolean;
  centreId: string;
  onDismiss: () => void;
  onImport: (bookId: string, minutes: number) => Promise<number>;
}) {
  const { t } = useTranslation();
  const books = useAsync(() => listTextbooks(centreId), [centreId], visible);
  const [book, setBook] = useState('');
  const [minutes, setMinutes] = useState('600');
  const [msg, setMsg] = useState<{ type: 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const m = Number(minutes);
  const list = books.data?.books ?? [];
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss} style={{ maxWidth: 520, width: '92%', alignSelf: 'center' }} testID="plan-import-dialog">
        <Dialog.Title>{t('planning.import_book')}</Dialog.Title>
        <Dialog.Content style={{ gap: 8 }}>
          {books.data && list.length === 0 ? <Text>{t('planning.no_books')}</Text> : null}
          {list.length ? (
            <Picker
              testID="plan-import-book"
              label={t('planning.book')}
              value={book}
              onChange={setBook}
              options={list.map((b) => ({ value: b.id, label: `${b.title} (${b.lessons})` }))}
            />
          ) : null}
          <TextInput dense mode="outlined" label={t('planning.minutes_per_lesson')} value={minutes} onChangeText={setMinutes} keyboardType="number-pad" testID="plan-import-minutes" />
          {msg ? <HelperText type={msg.type} testID="plan-import-msg">{msg.text}</HelperText> : null}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>{t('common.close', { defaultValue: 'OK' })}</Button>
          <Button
            mode="contained"
            testID="plan-import-go"
            disabled={busy || !book || !(m >= 15 && m <= 12000)}
            onPress={async () => {
              setBusy(true);
              setMsg(null);
              try {
                const n = await onImport(book, m);
                setMsg({ type: 'info', text: t('planning.imported', { count: n }) });
              } catch (e) {
                setMsg({ type: 'error', text: (e as Error).message });
              } finally {
                setBusy(false);
              }
            }}
          >
            {t('planning.import_book')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
