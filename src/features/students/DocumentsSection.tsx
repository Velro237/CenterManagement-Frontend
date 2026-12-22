import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText, IconButton, List, Text, TextInput } from 'react-native-paper';

import { signedUrl } from '@/api/finance';
import type { DocumentRow } from '@/api/types';
import { Row, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { formatDate } from '@/lib/format';
import { downloadUrlFrom, openUrlFrom } from '@/lib/open';
import { supabase } from '@/lib/supabase';
import type { PickedFile } from '@/lib/upload';
import { STUDENT_DOCUMENT_LIMIT, uploadStudentDocument } from '@/api/studentDocuments';
import { errorText } from '@/lib/errors';
import { useRight } from '@/features/staff/useRights';

const DOC_TYPES = ['id_card', 'passport', 'birth_certificate', 'photo', 'certificate', 'other'] as const;

export function DocumentsSection({
  centreId,
  ownerProfileId,
  documents,
  onChanged,
  visibility = 'staff',
}: {
  centreId: string;
  ownerProfileId: string;
  documents: DocumentRow[];
  onChanged: () => void;
  visibility?: 'staff' | 'student';
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<string>('id_card');
  const [busy, setBusy] = useState(false);
  const [pendingName, setPendingName] = useState<string>();
  const [saved, setSaved] = useState<string>();
  const [recent, setRecent] = useState<DocumentRow[]>([]);
  const displayed = [...recent.filter((row) => !documents.some((document) => document.id === row.id)), ...documents];
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const canDelete = useRight('delete');
  const docLabel = (type: string) => t(`students.doc_type.${type}`, { defaultValue: type });

  const download = async (document: DocumentRow) => {
    setError(null);
    setDownloading(document.id);
    try {
      const extension = document.storage_path.match(/\.[a-z0-9]{1,8}$/i)?.[0] ?? '';
      const name = document.title.toLowerCase().endsWith(extension.toLowerCase()) ? document.title : document.title + extension;
      await downloadUrlFrom(() => signedUrl('document', document.id, undefined, true), name);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setDownloading(undefined);
    }
  };

  const remove = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      // soft delete: the file stays restorable from "Corbeille / Restaurer" and the action is audited
      const { error: err } = await supabase.rpc('soft_delete', { p_table: 'documents', p_id: id });
      if (err) throw new Error(err.message);
      setConfirmDelete(null);
      setRecent((rows) => rows.filter((row) => row.id !== id));
      setSaved(undefined);
      onChanged();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  const save = async (f: PickedFile, size = f.file?.size) => {
    setSaved(undefined);
    setError(null);
    if (size != null && size > STUDENT_DOCUMENT_LIMIT) {
      setError(t('students.doc_too_large', { mb: 10 }));
      return;
    }
    setBusy(true);
    setPendingName(f.name);
    try {
      const documentTitle = title.trim() || (!f.isImage && f.name ? f.name.replace(/\.[^.]+$/, '').slice(0, 120) : '') || docLabel(type);
      const row = await uploadStudentDocument(centreId, ownerProfileId, { file: f, title: documentTitle, type }, visibility);
      setRecent((rows) => [row, ...rows]);
      setSaved(row.title);
      setTitle('');
      onChanged();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
      setPendingName(undefined);
    }
  };

  const pick = async (photo: boolean) => {
    setError(null);
    setSaved(undefined);
    try {
      if (photo) {
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
        if (result.canceled || !result.assets[0]) return;
        const asset = result.assets[0];
        await save({ uri: asset.uri, name: asset.fileName ?? 'photo.jpg', mimeType: asset.mimeType ?? 'image/jpeg', isImage: true, file: asset.file }, asset.fileSize);
        return;
      }
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'], copyToCacheDirectory: true, base64: false,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const mimeType = asset.mimeType || asset.file?.type || (/\.pdf$/i.test(asset.name) ? 'application/pdf' : '');
      if (mimeType !== 'application/pdf' && !mimeType.startsWith('image/')) {
        setError(t('students.doc_unsupported'));
        return;
      }
      await save({ uri: asset.uri, name: asset.name, mimeType, isImage: mimeType.startsWith('image/'), file: asset.file }, asset.size);
    } catch (e) {
      setError(errorText(t, e));
    }
  };

  return (
    <>
      <SectionTitle>{t('students.documents')}</SectionTitle>
      {displayed.length === 0 && !pendingName ? <List.Item title={t('students.no_documents')} left={(p) => <List.Icon {...p} icon="file-hidden" />} /> : null}
      {displayed.map((d) => (
        <List.Item
          key={d.id}
          title={d.title}
          description={`${docLabel(d.type)} · ${formatDate(d.created_at)} · ${t('students.doc_tap_to_open')}`}
          testID={`doc-${d.id}`}
          left={(p) => <List.Icon {...p} icon={d.mime_type === 'application/pdf' ? 'file-pdf-box' : 'file-image'} />}
          onPress={() => openUrlFrom(() => signedUrl('document', d.id)).catch((e) => setError(errorText(t, e)))}
          right={() => (
            <Row>
              <IconButton
                icon="download"
                accessibilityLabel={t('students.doc_download')}
                testID={`doc-download-${d.id}`}
                disabled={!!downloading}
                loading={downloading === d.id}
                onPress={(event) => {
                  event.stopPropagation();
                  void download(d);
                }}
              />
              {visibility === 'staff' && canDelete ? (
                confirmDelete === d.id ? (
                  <>
                    <Button compact textColor="#C62828" testID={`doc-delete-confirm-${d.id}`} disabled={busy} onPress={() => void remove(d.id)}>
                      {t('students.doc_delete_confirm')}
                    </Button>
                    <Button compact onPress={() => setConfirmDelete(null)}>
                      {t('common.cancel')}
                    </Button>
                  </>
                ) : (
                  <Button compact icon="delete-outline" testID={`doc-delete-${d.id}`} onPress={() => setConfirmDelete(d.id)}>
                    {t('common.delete')}
                  </Button>
                )
              ) : null}
            </Row>
          )}
        />
      ))}
      <Row style={{ flexWrap: 'wrap' }}>
        <Picker label={t('students.document_type')} value={type} onChange={setType} options={DOC_TYPES.map((v) => ({ value: v, label: docLabel(v) }))} />
        <TextInput dense mode="outlined" style={{ flex: 1, minWidth: 160 }} label={t('students.document_title')} value={title} onChangeText={setTitle} />
      </Row>
      <Row style={{ flexWrap: 'wrap' }}>
        <Button icon="camera" mode="outlined" testID="doc-upload-photo" onPress={() => void pick(true)} disabled={busy} loading={busy}>
          {t('students.upload_photo')}
        </Button>
        <Button icon="paperclip" mode="outlined" testID="doc-upload-file" onPress={() => void pick(false)} disabled={busy}>
          {t('students.upload_file')}
        </Button>
      </Row>
      {pendingName && <Text variant="bodyMedium" accessibilityLiveRegion="polite" testID="doc-uploading">
        {t('students.doc_uploading', { name: pendingName })}
      </Text>}
      {saved && <Text variant="bodyMedium" accessibilityLiveRegion="polite" testID="doc-uploaded">
        {t('students.doc_uploaded', { name: saved })}
      </Text>}
      {error ? <HelperText type="error" testID="doc-error">{error}</HelperText> : null}
    </>
  );
}
