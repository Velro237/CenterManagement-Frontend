import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, HelperText, IconButton, List, TextInput } from 'react-native-paper';

import { signedUrl } from '@/api/finance';
import type { DocumentRow } from '@/api/types';
import { Row, SectionTitle } from '@/components/ui';
import { Picker } from '@/features/common/Picker';
import { formatDate } from '@/lib/format';
import { downloadUrlFrom, openUrlFrom } from '@/lib/open';
import { supabase } from '@/lib/supabase';
import { uploadFile, type PickedFile } from '@/lib/upload';
import { errorText } from '@/lib/errors';
import { useRight } from '@/features/staff/useRights';

const DOC_TYPES = ['id_card', 'passport', 'birth_certificate', 'photo', 'certificate', 'other'] as const;
/** Files above the storage bucket limit (10 MB) are refused before the upload starts. */
const MAX_BYTES = 10 * 1024 * 1024;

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
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const canDelete = useRight('delete');
  const docLabel = (type: string) => t(`students.doc_type.${type}`, { defaultValue: type });

  const remove = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      // soft delete: the file stays restorable from "Corbeille / Restaurer" and the action is audited
      const { error: err } = await supabase.rpc('soft_delete', { p_table: 'documents', p_id: id });
      if (err) throw new Error(err.message);
      setConfirmDelete(null);
      onChanged();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  const save = async (f: PickedFile) => {
    const size = f.file?.size;
    if (size != null && size > MAX_BYTES) {
      setError(t('students.doc_too_large', { mb: 10 }));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const path = await uploadFile('documents', `${centreId}/${ownerProfileId}`, f);
      const { error: err } = await supabase.from('documents').insert({
        centre_id: centreId,
        owner_type: 'user',
        owner_profile_id: ownerProfileId,
        type,
        // no title typed: the file's own name (photos: the document type)
        title: title.trim() || (!f.isImage && f.name ? f.name.replace(/\.[^.]+$/, '').slice(0, 120) : '') || docLabel(type),
        storage_path: path,
        mime_type: f.isImage ? 'image/jpeg' : f.mimeType,
        size_bytes: size ?? null,
        visibility,
      });
      if (err) throw new Error(err.message);
      setTitle('');
      onChanged();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  const pickPhoto = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    await save({ uri: a.uri, name: a.fileName ?? 'photo.jpg', mimeType: a.mimeType ?? 'image/jpeg', isImage: true });
  };
  const pickFile = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    const isImage = (a.mimeType ?? '').startsWith('image/');
    await save({ uri: a.uri, name: a.name, mimeType: a.mimeType ?? 'application/octet-stream', isImage, file: a.file });
  };

  return (
    <>
      <SectionTitle>{t('students.documents')}</SectionTitle>
      {documents.length === 0 ? <List.Item title={t('students.no_documents')} left={(p) => <List.Icon {...p} icon="file-hidden" />} /> : null}
      {documents.map((d) => (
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
                onPress={() => downloadUrlFrom(() => signedUrl('document', d.id, undefined, true)).catch((e) => setError(errorText(t, e)))}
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
      <Row>
        <Picker label={t('students.document_type')} value={type} onChange={setType} options={DOC_TYPES.map((v) => ({ value: v, label: docLabel(v) }))} />
        <TextInput dense mode="outlined" style={{ flex: 1, minWidth: 160 }} label={t('students.document_title')} value={title} onChangeText={setTitle} />
      </Row>
      <Row>
        <Button icon="camera" mode="outlined" testID="doc-upload-photo" onPress={() => void pickPhoto()} disabled={busy} loading={busy}>
          {t('students.upload_photo')}
        </Button>
        <Button icon="paperclip" mode="outlined" testID="doc-upload-file" onPress={() => void pickFile()} disabled={busy}>
          {t('students.upload_file')}
        </Button>
      </Row>
      {error ? <HelperText type="error" testID="doc-error">{error}</HelperText> : null}
    </>
  );
}
