import { getMyRights, STAFF_RIGHTS, type StaffRight, type StaffRights } from '@/api/admin';
import { useActive } from '@/auth/AuthProvider';
import { useAsync, useReloadOnReturn } from '@/lib/useAsync';
import { useFocusEffect } from 'expo-router';

const ALL = Object.fromEntries(STAFF_RIGHTS.map((r) => [r, true])) as StaffRights;
const NONE = Object.fromEntries(STAFF_RIGHTS.map((r) => [r, false])) as StaffRights;
const requests = new Map<string, Promise<StaffRights>>();

// Share simultaneous requests, never reuse permissions from an earlier login.
function fetchRights(centre: string, key: string) {
  const existing = requests.get(key);
  if (existing) return existing;
  const request = getMyRights(centre).finally(() => requests.delete(key));
  requests.set(key, request);
  return request;
}

function useEffectiveRights(): StaffRights | null {
  const { centreId, role, profileId } = useActive();
  const key = JSON.stringify([profileId, centreId]);
  const restricted = !!centreId && role === 'front_desk';
  const state = useAsync(() => fetchRights(centreId!, key), [key], restricted);
  useReloadOnReturn(state.reload, useFocusEffect);
  if (!restricted) return role === 'owner' || role === 'super_admin' ? ALL : NONE;
  if (state.error) return NONE;
  return state.data ?? (state.loading ? null : NONE);
}

export function useRights(): StaffRights {
  return useEffectiveRights() ?? NONE;
}

export function useRight(r: StaffRight): boolean {
  return useRights()[r];
}

/** null only while fetching. A failed request never leaves an empty screen or stale grant. */
export function useRightStatus(r: StaffRight): boolean | null {
  const rights = useEffectiveRights();
  return rights === null ? null : !!rights[r];
}
