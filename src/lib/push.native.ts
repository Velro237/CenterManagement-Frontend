/**
 * Push registration with expo-notifications. Runs after sign-in on a real Android/iOS device only;
 * web and simulators are skipped. Needs the EAS project id (app.json extra.eas.projectId) for Expo push tokens.
 */
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { registerPushToken } from '@/api/notify';

export type PushResult = 'registered' | 'unsupported' | 'denied' | 'no_project' | 'error';

export function easProjectId(): string | null {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? (Constants.easConfig as { projectId?: string } | null)?.projectId ?? null;
}

let handlerSet = false;
export async function registerForPush(ask: boolean): Promise<PushResult> {
  if (Platform.OS === 'web' || !Device.isDevice) return 'unsupported';
  const projectId = easProjectId();
  if (!projectId) return 'no_project';
  try {
    if (!handlerSet) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
      });
      handlerSet = true;
    }
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: 'Notifications', importance: AndroidImportance.DEFAULT });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted' && ask) status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return 'denied';
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await registerPushToken(data, Platform.OS === 'ios' ? 'ios' : 'android', Device.modelName ?? undefined);
    return 'registered';
  } catch {
    return 'error';
  }
}
