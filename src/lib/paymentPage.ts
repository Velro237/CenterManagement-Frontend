import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

/** Opens a provider's hosted payment page (CinetPay). Only https pages are opened. */
export async function openPaymentPage(url: string | null | undefined): Promise<boolean> {
  if (!url || !/^https:\/\//.test(url)) return false;
  if (Platform.OS === 'web') {
    window.open(url, '_blank', 'noopener');
    return true;
  }
  await WebBrowser.openBrowserAsync(url);
  return true;
}
