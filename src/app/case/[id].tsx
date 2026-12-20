import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, Chip, Dialog, HelperText, List, Portal, Text, TextInput } from 'react-native-paper';

import {
  addCaseDocument,
  addCaseNote,
  type CaseDoc,
  type CaseFile,
  caseError,
  checklistProgress,
  type DocStatus,
  getCase,
  localDateTime,
  saveAppointment,
  setCaseDocument,
  setCaseStage,
  stageLabel,
  submitCaseDocument,
} from '@/api/cases';
import { signedUrl } from '@/api/finance';
import { useActive } from '@/auth/AuthProvider';
import { AsyncView, Row, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { useAction } from '@/features/platform/useAction';
import { formatDate, formatDateTime, formatXAF } from '@/lib/format';
import { openUrlFrom } from '@/lib/open';
import { supabase } from '@/lib/supabase';
import { type PickedFile, uploadFile } from '@/lib/upload';
import { useAsync } from '@/lib/useAsync';
import { DateInput } from '@/components/DateInput';

const DOC_COLOR: Record<DocStatus, string> = { missing: '#B45309', received: '#1565C0', checked: '#0F9D58', rejected: '#C62828' };

/** One contract or visa file: staff work on it; the student sees their own stage, checklist, appointments and fees. */
export default function CaseScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync(() => getCase(id), [id], !!id);
  return (
    <Screen testID="case-screen" refreshing={state.loading} onRefresh={state.reload}>
      <Stack.Screen options={{ headerShown: true, title: state.data?.title ?? t('cases.title') }} />
      <AsyncView state={state}>{(c) => <CaseBody c={c} reload={() => void state.reload()} />}</AsyncView>
    </Screen>
  );
}

function CaseBody({ c, reload }: { c: CaseFile; reload: () => void }) {
  const { t } = useTranslation();
  const progress = checklistProgress(c.documents);
  const current = c.stages.find((s) => s.id === c.stage_id);
  return (
    <>
      <Card mode="outlined">
        <Card.Title
          title={c.title}
          subtitle={[c.student, t(`cases.kind.${c.kind}`), t('cases.since', { date: formatDate(c.start_date) })].join(' · ')}
          right={() => <StatusChip label={t(`cases.status.${c.status}`)} color={c.status === 'open' ? '#1565C0' : '#616161'} />}
        />
        <Card.Content>
          <Text testID="case-stage">{t('cases.current_stage', { stage: stageLabel(t, current) })}</Text>
          <Text testID="case-progress">{t('cases.progress', { done: progress.done, total: progress.total })}</Text>
        </Card.Content>
      </Card>
      <StagePicker c={c} onChanged={reload} />
      <SectionTitle>{t('cases.checklist')}</SectionTitle>
      {c.documents.map((d) => (
        <DocItem key={d.id} c={c} d={d} onChanged={reload} />
      ))}
      {c.staff ? <AddDoc caseId={c.id} onAdded={reload} /> : null}
      <SectionTitle>{t('cases.appointments')}</SectionTitle>
      {c.appointments.length === 0 ? <List.Item title={t('cases.no_appointments')} /> : null}
      {c.appointments.map((a) => (
        <List.Item
          key={a.id}
          title={a.title}
          description={[formatDateTime(a.at), a.place, a.status !== 'scheduled' ? t(`cases.appt_status.${a.status}`) : null].filter(Boolean).join(' · ')}
          left={(p) => <List.Icon {...p} icon={a.status === 'cancelled' ? 'calendar-remove' : 'calendar-clock'} />}
          right={() =>
            c.staff && a.status === 'scheduled' ? (
              <Button compact onPress={() => void saveAppointment(c.id, { ...a, place: a.place ?? undefined, status: 'done' }).then(reload)}>
                {t('cases.appt_done')}
              </Button>
            ) : null
          }
        />
      ))}
      {c.staff ? <AddAppointment caseId={c.id} onAdded={reload} /> : null}
      <SectionTitle>{t('cases.fees')}</SectionTitle>
      {c.fees.map((f) => (
        <List.Item
          key={f.fee_id}
          title={f.label}
          description={`${formatDate(f.due_date)} · ${formatXAF(f.amount)}`}
          right={() =>
            f.balance === 0 ? (
              <StatusChip label={t('fee.status.paid')} color="#0F9D58" />
            ) : (
              <StatusChip label={formatXAF(f.balance)} color={f.overdue ? '#C62828' : '#B45309'} />
            )
          }
        />
      ))}
      {c.notes ? <Notes c={c} onAdded={reload} /> : null}
    </>
  );
}

function StagePicker({ c, onChanged }: { c: CaseFile; onChanged: () => void }) {
  const { t } = useTranslation();
  const a = useAction();
  const [target, setTarget] = useState<string | null>(null);
  const [note, setNote] = useState('');
  return (
    <>
      <SectionTitle>{t('cases.stages')}</SectionTitle>
      <Row>
        {c.stages.map((s) => (
          <Chip
            key={s.id}
            testID={`case-stage-${s.code ?? s.id}`}
            selected={s.id === c.stage_id}
            icon={s.closes ? 'flag-checkered' : undefined}
            disabled={!c.staff && s.id !== c.stage_id}
            onPress={c.staff && s.id !== c.stage_id ? () => setTarget(s.id) : undefined}
          >
            {stageLabel(t, s)}
          </Chip>
        ))}
      </Row>
      <Portal>
        <Dialog visible={!!target} onDismiss={() => setTarget(null)}>
          <Dialog.Title>
            {t('cases.move_to', {
              stage: stageLabel(
                t,
                c.stages.find((s) => s.id === target),
              ),
            })}
          </Dialog.Title>
          <Dialog.Content>
            <TextInput mode="outlined" label={t('cases.stage_note')} value={note} onChangeText={setNote} testID="case-stage-note" />
            {a.error ? <HelperText type="error">{caseError(t, a.error)}</HelperText> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setTarget(null)}>{t('common.cancel')}</Button>
            <Button
              testID="case-stage-confirm"
              loading={a.busy}
              onPress={async () => {
                const ok = await a.run(async () => {
                  await setCaseStage(c.id, target!, note);
                  return true;
                });
                if (ok) {
                  setTarget(null);
                  setNote('');
                  onChanged();
                }
              }}
            >
              {t('cases.move')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

function DocItem({ c, d, onChanged }: { c: CaseFile; d: CaseDoc; onChanged: () => void }) {
  const { t } = useTranslation();
  const { profileId } = useActive();
  const a = useAction();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const act = async (fn: () => Promise<void>) => {
    const ok = await a.run(async () => {
      await fn();
      return true;
    });
    if (ok) onChanged();
  };
  const send = (f: PickedFile) =>
    act(async () => {
      const path = await uploadFile('documents', `${c.centre_id}/${profileId}`, f);
      const { data, error } = await supabase
        .from('documents')
        .insert({
          centre_id: c.centre_id,
          owner_type: 'user',
          owner_profile_id: profileId,
          type: 'other',
          title: d.label,
          storage_path: path,
          mime_type: f.isImage ? 'image/jpeg' : f.mimeType,
          visibility: 'student',
        })
        .select('id')
        .single();
      if (error) throw new Error(error.message);
      await submitCaseDocument(d.id, (data as { id: string }).id);
    });
  const pickPhoto = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (r.canceled || !r.assets[0]) return;
    const x = r.assets[0];
    await send({ uri: x.uri, name: x.fileName ?? 'photo.jpg', mimeType: x.mimeType ?? 'image/jpeg', isImage: true });
  };
  const pickFile = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true });
    if (r.canceled || !r.assets[0]) return;
    const x = r.assets[0];
    await send({
      uri: x.uri,
      name: x.name,
      mimeType: x.mimeType ?? 'application/octet-stream',
      isImage: (x.mimeType ?? '').startsWith('image/'),
      file: x.file,
    });
  };
  const canSend = !c.staff && c.status === 'open' && (d.status === 'missing' || d.status === 'rejected');
  return (
    <Card mode="outlined" testID={`case-doc-${d.label}`}>
      <Card.Title
        title={d.label}
        subtitle={[d.required ? null : t('cases.optional'), d.note].filter(Boolean).join(' · ')}
        subtitleNumberOfLines={3}
        right={() => <StatusChip label={t(`cases.doc_status.${d.status}`)} color={DOC_COLOR[d.status]} />}
      />
      {a.error ? (
        <Card.Content>
          <HelperText type="error">{caseError(t, a.error)}</HelperText>
        </Card.Content>
      ) : null}
      <Card.Actions>
        {d.document_id ? (
          <Button compact icon="eye" onPress={() => openUrlFrom(() => signedUrl('document', d.document_id!))}>
            {t('cases.view_doc')}
          </Button>
        ) : null}
        {c.staff && d.status !== 'checked' ? (
          <Button compact testID={`case-doc-check-${d.label}`} disabled={a.busy} onPress={() => void act(() => setCaseDocument(d.id, 'checked'))}>
            {t('cases.check')}
          </Button>
        ) : null}
        {c.staff && d.status !== 'rejected' ? (
          <Button compact testID={`case-doc-reject-${d.label}`} disabled={a.busy} onPress={() => setRejecting(true)}>
            {t('cases.reject')}
          </Button>
        ) : null}
        {canSend ? (
          <>
            <Button compact icon="camera" disabled={a.busy} loading={a.busy} onPress={() => void pickPhoto()}>
              {t('cases.send_photo')}
            </Button>
            <Button compact icon="paperclip" testID={`case-doc-send-${d.label}`} disabled={a.busy} onPress={() => void pickFile()}>
              {t('cases.send_file')}
            </Button>
          </>
        ) : null}
      </Card.Actions>
      {rejecting ? (
        <Card.Content style={{ gap: 8 }}>
          <TextInput dense mode="outlined" label={t('cases.reject_reason')} value={reason} onChangeText={setReason} testID={`case-doc-reason-${d.label}`} />
          <Row>
            <Button onPress={() => setRejecting(false)}>{t('common.cancel')}</Button>
            <Button
              mode="contained"
              testID={`case-doc-reject-confirm-${d.label}`}
              disabled={!reason.trim() || a.busy}
              onPress={() => void act(() => setCaseDocument(d.id, 'rejected', reason)).then(() => setRejecting(false))}
            >
              {t('cases.reject')}
            </Button>
          </Row>
        </Card.Content>
      ) : null}
    </Card>
  );
}

function AddDoc({ caseId, onAdded }: { caseId: string; onAdded: () => void }) {
  const { t } = useTranslation();
  const [label, setLabel] = useState('');
  const a = useAction();
  return (
    <Row>
      <TextInput
        dense
        mode="outlined"
        style={{ flex: 1, minWidth: 180 }}
        label={t('cases.add_doc')}
        value={label}
        onChangeText={setLabel}
        testID="case-add-doc"
      />
      <Button
        icon="plus"
        disabled={!label.trim() || a.busy}
        onPress={async () => {
          const ok = await a.run(async () => {
            await addCaseDocument(caseId, label, true);
            return true;
          });
          if (ok) {
            setLabel('');
            onAdded();
          }
        }}
      >
        {t('common.add')}
      </Button>
    </Row>
  );
}

function AddAppointment({ caseId, onAdded }: { caseId: string; onAdded: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState({ date: '', time: '09:00', title: '', place: '' });
  const a = useAction();
  const at = localDateTime(f.date, f.time);
  return (
    <Card mode="outlined">
      <Card.Title title={t('cases.new_appointment')} />
      <Card.Content style={{ gap: 8 }}>
        <TextInput
          dense
          mode="outlined"
          label={t('cases.appt_title')}
          value={f.title}
          onChangeText={(v) => setF((x) => ({ ...x, title: v }))}
          testID="case-appt-title"
        />
        <Row>
          <DateInput
            dense
            mode="outlined"
            style={{ flex: 1 }}
            label={t('cases.appt_date')}
            value={f.date}
            onChangeText={(v) => setF((x) => ({ ...x, date: v }))}
            testID="case-appt-date"
          />
          <TextInput
            dense
            mode="outlined"
            style={{ width: 100 }}
            label={t('cases.appt_time')}
            value={f.time}
            onChangeText={(v) => setF((x) => ({ ...x, time: v }))}
            testID="case-appt-time"
          />
        </Row>
        <TextInput
          dense
          mode="outlined"
          label={t('cases.appt_place')}
          value={f.place}
          onChangeText={(v) => setF((x) => ({ ...x, place: v }))}
          testID="case-appt-place"
        />
        {a.error ? <HelperText type="error">{caseError(t, a.error)}</HelperText> : null}
        <Button
          mode="contained"
          icon="calendar-plus"
          testID="case-appt-save"
          disabled={!at || !f.title.trim() || a.busy}
          onPress={async () => {
            const ok = await a.run(async () => {
              await saveAppointment(caseId, { at: at!, title: f.title, place: f.place });
              return true;
            });
            if (ok) {
              setF({ date: '', time: '09:00', title: '', place: '' });
              onAdded();
            }
          }}
        >
          {t('common.add')}
        </Button>
      </Card.Content>
    </Card>
  );
}

function Notes({ c, onAdded }: { c: CaseFile; onAdded: () => void }) {
  const { t } = useTranslation();
  const [body, setBody] = useState('');
  const a = useAction();
  return (
    <>
      <SectionTitle>{t('cases.notes')}</SectionTitle>
      <HelperText type="info">{t('cases.notes_hint')}</HelperText>
      <Row>
        <TextInput
          dense
          mode="outlined"
          multiline
          style={{ flex: 1, minWidth: 180 }}
          label={t('cases.new_note')}
          value={body}
          onChangeText={setBody}
          testID="case-note"
        />
        <Button
          icon="send"
          testID="case-note-save"
          disabled={!body.trim() || a.busy}
          onPress={async () => {
            const ok = await a.run(async () => {
              await addCaseNote(c.id, body);
              return true;
            });
            if (ok) {
              setBody('');
              onAdded();
            }
          }}
        >
          {t('common.save')}
        </Button>
      </Row>
      {(c.notes ?? []).map((n) => (
        <List.Item
          key={n.id}
          title={n.kind === 'stage' ? t('cases.stage_changed', { stage: stageLabelFromNote(t, n.body) }) : n.body}
          titleNumberOfLines={6}
          description={[n.author, formatDateTime(n.at)].filter(Boolean).join(' · ')}
          left={(p) => <List.Icon {...p} icon={n.kind === 'stage' ? 'swap-horizontal' : 'note-text-outline'} />}
        />
      ))}
    </>
  );
}

/** Stage notes are "<code or name>[ · note]"; translate a built-in code. */
function stageLabelFromNote(t: (k: string) => string, body: string): string {
  const [head, ...rest] = body.split(' · ');
  const known = ['documents', 'review', 'signed', 'appointment', 'submitted', 'decision', 'closed'];
  return [known.includes(head) ? t(`cases.stage.${head}`) : head, ...rest].join(' · ');
}
