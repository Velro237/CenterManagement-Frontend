import { Linking, Platform } from 'react-native';

/** Open an external URL (signed PDF, WhatsApp link) in a new tab / the system handler. */
export async function openUrl(url: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener');
    return;
  }
  await Linking.openURL(url);
}

/** Web: save a generated text file (e.g. an import template). Returns false where not supported (native). */
export function downloadText(name: string, text: string, mime = 'text/csv;charset=utf-8'): boolean {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return false;
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
