import { Linking, Platform } from 'react-native';

/** Open an external URL (signed PDF, WhatsApp link) in a new tab / the system handler. */
export async function openUrl(url: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener');
    return;
  }
  await Linking.openURL(url);
}
