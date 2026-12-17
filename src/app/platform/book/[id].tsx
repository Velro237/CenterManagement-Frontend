import * as DocumentPicker from 'expo-document-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Button, Card, HelperText, IconButton, List, SegmentedButtons, Switch, Text, TextInput } from 'react-native-paper';

import { type AdminBookDetail, adminAssignBook, adminBookDetail, adminDeleteBookItem, adminImportBook, adminSaveBook, adminUploadBookMedia, BOOK_STATUS_COLORS, type BookStatus, parseImport } from '@/api/books';
import { AsyncView, Row, Screen, SectionTitle, StatusChip } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { useAction } from '@/features/platform/useAction';
import type { PickedFile } from '@/lib/upload';
import { useAsync } from '@/lib/useAsync';

function MetaCard({ b, onSaved }: { b: AdminBookDetail; onSaved: () => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState({ title: b.title, subtitle: b.subtitle ?? '', publisher: b.publisher ?? '', edition: b.edition ?? '', isbn: b.isbn ?? '', description: b.description ?? '' });
  const a = useAction();
  const save = (patch: Record<string, unknown>) => a.run(() => adminSaveBook({ id: b.id, ...patch })).then(onSaved);
  return (
    <Card mode="outlined">
      <Card.Title title={b.title} subtitle={`${b.level_label} · ${b.language}`} right={() => <StatusChip label={t(`books.status.${b.status}`)} color={BOOK_STATUS_COLORS[b.status]} />} />
      <Card.Content style={styles.gap}>
        <SegmentedButtons
          value={b.status}
          onValueChange={(v) => void save({ status: v as BookStatus })}
          buttons={(['draft', 'published', 'archived'] as BookStatus[]).map((s) => ({ value: s, label: t(`books.status.${s}`), testID: `book-status-${s}` }))}
        />
        <Text variant="bodySmall">{t('books.status_hint')}</Text>
        <TextInput mode="outlined" dense label={t('books.book_title')} value={f.title} onChangeText={(v) => setF((x) => ({ ...x, title: v }))} />
        <TextInput mode="outlined" dense label={t('books.subtitle')} value={f.subtitle} onChangeText={(v) => setF((x) => ({ ...x, subtitle: v }))} />
        <Row>
          <TextInput style={styles.flex} mode="outlined" dense label={t('books.publisher')} value={f.publisher} onChangeText={(v) => setF((x) => ({ ...x, publisher: v }))} />
          <TextInput style={styles.flex} mode="outlined" dense label={t('books.edition')} value={f.edition} onChangeText={(v) => setF((x) => ({ ...x, edition: v }))} />
          <TextInput style={styles.flex} mode="outlined" dense label="ISBN" value={f.isbn} onChangeText={(v) => setF((x) => ({ ...x, isbn: v }))} />
        </Row>
        <TextInput mode="outlined" dense multiline label={t('books.description')} value={f.description} onChangeText={(v) => setF((x) => ({ ...x, description: v }))} />
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Button mode="contained-tonal" icon="content-save" loading={a.busy} onPress={() => void save({ ...f, subtitle: f.subtitle || null, publisher: f.publisher || null, edition: f.edition || null, isbn: f.isbn || null, description: f.description || null })} testID="book-meta-save">
          {t('common.save')}
        </Button>
      </Card.Content>
    </Card>
  );
}

function CentresCard({ b, onSaved }: { b: AdminBookDetail; onSaved: () => void }) {
  const { t } = useTranslation();
  const [level, setLevel] = useState<string | null>(null);
  const a = useAction();
  const free = b.candidate_levels.filter((c) => !b.assignments.some((x) => x.level_id === c.level_id));
  const pick = free.find((c) => c.level_id === level);
  return (
    <Card mode="outlined">
      <Card.Title title={t('books.centres')} subtitle={t('books.centres_hint')} subtitleNumberOfLines={2} />
      <Card.Content style={styles.gap}>
        {b.assignments.map((x) => (
          <List.Item
            key={x.id}
            title={x.centre_name}
            description={x.level_label}
            testID={`book-assign-${x.level_id}`}
            right={() => <Switch value={x.active} onValueChange={(v) => void a.run(() => adminAssignBook(x.centre_id, b.id, x.level_id, v)).then(onSaved)} />}
          />
        ))}
        <Row>
          <Picker
            testID="book-assign-level"
            label={t('books.centre_level')}
            value={level}
            onChange={setLevel}
            options={free.map((c) => ({ value: c.level_id, label: `${c.centre_name} · ${c.level_label}${c.same_level ? '' : ' *'}` }))}
          />
          <Button mode="contained-tonal" icon="link-plus" disabled={!pick || a.busy} testID="book-assign" onPress={() => pick && void a.run(() => adminAssignBook(pick.centre_id, b.id, pick.level_id)).then(() => { setLevel(null); onSaved(); })}>
            {t('books.assign')}
          </Button>
        </Row>
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
      </Card.Content>
    </Card>
  );
}

function MediaCard({ b, onSaved }: { b: AdminBookDetail; onSaved: () => void }) {
  const { t } = useTranslation();
  const [file, setFile] = useState<PickedFile | null>(null);
  const [meta, setMeta] = useState({ code: '', title: '', page: '' });
  const a = useAction();
  const media = b.media;
  return (
    <Card mode="outlined">
      <Card.Title title={t('books.media')} subtitle={t('books.media_hint')} subtitleNumberOfLines={2} />
      <Card.Content style={styles.gap}>
        {media.map((m) => (
          <List.Item
            key={m.id}
            title={`${m.code ?? ''} ${m.title ?? ''}`.trim() || m.kind}
            description={m.page_no ? `${t('books.page_short')} ${m.page_no}` : undefined}
            left={(p) => <List.Icon {...p} icon={m.kind === 'audio' ? 'music-note' : 'image'} />}
            right={() => <IconButton icon="delete-outline" accessibilityLabel={t('common.delete')} onPress={() => void a.run(() => adminDeleteBookItem('media', m.id)).then(onSaved)} />}
          />
        ))}
        <Row>
          <Button
            mode="outlined"
            icon="file-upload"
            testID="media-pick"
            onPress={async () => {
              const r = await DocumentPicker.getDocumentAsync({ type: ['audio/*', 'image/*'], copyToCacheDirectory: true });
              if (r.canceled || !r.assets[0]) return;
              const x = r.assets[0];
              setFile({ uri: x.uri, name: x.name, mimeType: x.mimeType ?? 'audio/mpeg', isImage: (x.mimeType ?? '').startsWith('image/'), file: x.file });
            }}
          >
            {file ? file.name : t('books.pick_file')}
          </Button>
          <TextInput style={styles.small} mode="outlined" dense label={t('books.track_no')} value={meta.code} onChangeText={(v) => setMeta((m) => ({ ...m, code: v }))} />
          <TextInput style={styles.small} mode="outlined" dense keyboardType="number-pad" label={t('books.page')} value={meta.page} onChangeText={(v) => setMeta((m) => ({ ...m, page: v.replace(/\D/g, '') }))} />
        </Row>
        <TextInput mode="outlined" dense label={t('books.track_title')} value={meta.title} onChangeText={(v) => setMeta((m) => ({ ...m, title: v }))} />
        <Button
          mode="contained-tonal"
          icon="upload"
          disabled={!file || a.busy}
          loading={a.busy}
          onPress={() =>
            file &&
            void a.run(() => adminUploadBookMedia(b.id, file, { code: meta.code || undefined, title: meta.title || undefined, page_no: meta.page ? Number(meta.page) : null })).then((id) => {
              if (!id) return;
              setFile(null);
              setMeta({ code: '', title: '', page: '' });
              onSaved();
            })
          }
        >
          {t('books.upload')}
        </Button>
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
      </Card.Content>
    </Card>
  );
}

function ImportCard({ bookId, onDone }: { bookId: string; onDone: () => void }) {
  const { t } = useTranslation();
  const [src, setSrc] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const a = useAction();
  const parsed = src.trim() ? parseImport(src) : null;
  return (
    <Card mode="outlined">
      <Card.Title title={t('books.import')} subtitle={t('books.import_hint')} subtitleNumberOfLines={3} />
      <Card.Content style={styles.gap}>
        <TextInput mode="outlined" multiline numberOfLines={6} label="JSON" value={src} onChangeText={setSrc} testID="book-import-json" style={styles.mono} />
        {parsed && !parsed.ok ? <HelperText type="error">{t(`books.import_error.${parsed.error}`)}</HelperText> : null}
        {parsed?.ok ? <HelperText type="info">{t('books.import_preview', { pages: parsed.pages, exercises: parsed.exercises })}</HelperText> : null}
        {msg ? <HelperText type="info" testID="book-import-result">{msg}</HelperText> : null}
        {a.error ? <HelperText type="error">{a.error}</HelperText> : null}
        <Button
          mode="contained-tonal"
          icon="database-import"
          disabled={!parsed?.ok || a.busy}
          testID="book-import"
          onPress={() =>
            parsed?.ok &&
            void a.run(() => adminImportBook(bookId, parsed.data)).then((r) => {
              if (!r) return;
              setMsg(t('books.import_done', { pages: r.pages, exercises: r.exercises, keys: r.with_keys }));
              setSrc('');
              onDone();
            })
          }
        >
          {t('books.import_run')}
        </Button>
      </Card.Content>
    </Card>
  );
}

export default function PlatformBookScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const d = useAsync(() => adminBookDetail(id), [id], !!id);
  const [newPage, setNewPage] = useState('');
  return (
    <Screen testID="platform-book" refreshing={d.loading} onRefresh={d.reload}>
      <Stack.Screen options={{ headerShown: true, title: d.data?.title ?? t('books.title') }} />
      <AsyncView state={d}>
        {(b) => (
          <>
            <MetaCard key={`${b.id}-${b.status}`} b={b} onSaved={() => void d.reload()} />
            <CentresCard b={b} onSaved={() => void d.reload()} />
            <SectionTitle>{t('books.pages')}</SectionTitle>
            <Row>
              <TextInput style={styles.small} mode="outlined" dense keyboardType="number-pad" label={t('books.page')} value={newPage} onChangeText={(v) => setNewPage(v.replace(/\D/g, ''))} testID="book-new-page" />
              <Button mode="contained-tonal" icon="file-document-edit" disabled={!newPage} onPress={() => router.push(`/platform/book-page?book=${b.id}&page=${newPage}`)} testID="book-edit-page">
                {t('books.edit_page')}
              </Button>
            </Row>
            {b.pages.map((p) => (
              <List.Item
                key={p.id}
                testID={`admin-page-${p.page_no}`}
                title={`${t('books.page_short')} ${p.page_no}${p.title ? ` · ${p.title}` : ''}`}
                description={[p.label, t('books.n_exercises', { count: p.exercises }), p.missing_keys ? t('books.missing_keys', { count: p.missing_keys }) : null].filter(Boolean).join(' · ')}
                left={(pp) => <List.Icon {...pp} icon={p.missing_keys ? 'alert-circle-outline' : 'file-document-outline'} color={p.missing_keys ? '#B45309' : undefined} />}
                onPress={() => router.push(`/platform/book-page?book=${b.id}&page=${p.page_no}`)}
              />
            ))}
            <MediaCard b={b} onSaved={() => void d.reload()} />
            <ImportCard bookId={b.id} onDone={() => void d.reload()} />
          </>
        )}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({ gap: { gap: 8 }, flex: { flex: 1 }, small: { width: 110 }, mono: { fontFamily: 'monospace' } });
