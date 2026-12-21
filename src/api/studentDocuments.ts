import type { DocumentRow } from './types';
import { supabase } from '@/lib/supabase';
import { uploadFile, type PickedFile } from '@/lib/upload';
import { unwrap } from '@/lib/useAsync';

const DOCUMENT_FIELDS = 'id, title, type, storage_path, mime_type, visibility, created_at';

export async function listStudentDocuments(centreId: string, studentId: string): Promise<DocumentRow[]> {
  return unwrap(await supabase.from('documents').select(DOCUMENT_FIELDS)
    .eq('centre_id', centreId).eq('owner_profile_id', studentId).is('deleted_at', null)
    .order('created_at', { ascending: false }));
}

export const STUDENT_DOCUMENT_LIMIT = 10 * 1024 * 1024;

export interface StudentDocument {
  type: string;
  title: string;
  file: PickedFile;
}

export async function uploadStudentDocument(
  centreId: string,
  studentId: string,
  document: StudentDocument,
  visibility: 'staff' | 'student' = 'staff',
): Promise<DocumentRow> {
  const { file, title, type } = document;
  const path = await uploadFile('documents', `${centreId}/${studentId}`, file);
  return unwrap(await supabase.from('documents').insert({
    centre_id: centreId,
    owner_type: 'user',
    owner_profile_id: studentId,
    type,
    title,
    storage_path: path,
    mime_type: file.isImage && path.endsWith('.jpg') ? 'image/jpeg' : file.mimeType,
    size_bytes: file.file?.size ?? null,
    visibility,
  }).select(DOCUMENT_FIELDS).single());
}
