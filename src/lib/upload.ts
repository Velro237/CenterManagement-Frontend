import * as ImageManipulator from 'expo-image-manipulator';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

export interface PickedFile {
  uri: string;
  name: string;
  mimeType: string;
  isImage: boolean;
  file?: Blob; // web only
}

/** Compress images on device: max `width` px wide (default 1600), JPEG 70 %. */
export async function compressImage(uri: string, width = 1600): Promise<string> {
  const ctx = ImageManipulator.ImageManipulator.manipulate(uri);
  ctx.resize({ width });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ compress: 0.7, format: ImageManipulator.SaveFormat.JPEG });
  return out.uri;
}

export function randomId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Upload a picked file to a private bucket; returns the storage path. */
export async function uploadFile(bucket: string, folder: string, f: PickedFile): Promise<string> {
  let uri = f.uri;
  let mime = f.mimeType;
  let ext = (f.name.split('.').pop() || 'bin').toLowerCase();
  if (f.isImage) {
    try {
      uri = await compressImage(uri);
      mime = 'image/jpeg';
      ext = 'jpg';
    } catch {
      /* keep original if manipulation is unavailable */
    }
  }
  const body: Blob | ArrayBuffer = Platform.OS === 'web' && f.file && !f.isImage ? f.file : await (await fetch(uri)).arrayBuffer();
  const path = `${folder}/${randomId()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: mime, upsert: false });
  if (error) throw new Error(error.message);
  return path;
}
