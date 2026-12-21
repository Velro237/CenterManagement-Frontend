import { Linking, Platform } from 'react-native';

/** Open an external URL (signed PDF, WhatsApp link) in a new tab / the system handler. */
export async function openUrl(url: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener');
    return;
  }
  await Linking.openURL(url);
}

/**
 * Open a URL that first has to be fetched (signed PDF link, receipt…). On the web the tab is opened
 * synchronously inside the tap, because browsers (Safari always, Chrome after a few seconds) block
 * window.open once an await has run; the tab then navigates to the URL, or closes again on failure.
 */
export async function openUrlFrom(getUrl: () => Promise<string>) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const w = window.open('about:blank', '_blank');
    try {
      const url = await getUrl();
      if (w) {
        w.opener = null;
        w.location.href = url;
      } else window.open(url, '_blank', 'noopener');
    } catch (e) {
      w?.close();
      throw e;
    }
    return;
  }
  await Linking.openURL(await getUrl());
}

function saveBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Web: save a generated text file (e.g. an import template). Returns false where not supported (native). */
export function downloadText(name: string, text: string, mime = 'text/csv;charset=utf-8'): boolean {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return false;
  saveBlob(name, new Blob([text], { type: mime }));
  return true;
}

/** Save a private PDF in the browser. The native app uses the system's PDF handler. */
export async function downloadPdf(url: string, name: string) {
  if (!url) throw new Error('Missing PDF link');
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    await Linking.openURL(url);
    return;
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error('PDF download failed');
  const bytes = await response.blob();
  if (await bytes.slice(0, 5).text() !== '%PDF-') throw new Error('Invalid PDF');
  saveBlob(name, bytes);
}

/**
 * Save a file behind a signed link (the link carries Content-Disposition: attachment with the file name).
 * Web: a hidden link is clicked; the server's attachment header names the file and the page stays. Native: the system opens / saves it.
 */
export async function downloadUrlFrom(getUrl: () => Promise<string>) {
  const url = await getUrl();
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const a = document.createElement('a');
    a.href = url;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }
  await Linking.openURL(url);
}
