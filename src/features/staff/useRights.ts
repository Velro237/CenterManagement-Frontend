import { useEffect, useState } from 'react';

import { getMyRights, STAFF_RIGHTS, type StaffRight, type StaffRights } from '@/api/admin';
import { useActive } from '@/auth/AuthProvider';

const ALL: StaffRights = Object.fromEntries(STAFF_RIGHTS.map((r) => [r, true])) as StaffRights;
const PENDING: StaffRights = Object.fromEntries(STAFF_RIGHTS.map((r) => [r, false])) as StaffRights;
const cache = new Map<string, StaffRights>();

/**
 * The caller's rights in the active centre. Only the front desk can have rights switched off by the owner;
 * everyone else gets all of them (the server checks again on every call).
 */
export function useRights(): StaffRights {
  const { centreId, role, profileId } = useActive();
  const key = JSON.stringify([profileId, centreId]);
  const restricted = !!centreId && role === 'front_desk';
  const [fetched, setFetched] = useState<{ key: string; rights: StaffRights } | null>(null);
  useEffect(() => {
    if (!restricted) return;
    let alive = true;
    getMyRights(centreId!)
      .then((r) => {
        cache.set(key, r);
        if (alive) setFetched({ key, rights: r });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [restricted, centreId, key]);
  if (!restricted) return ALL;
  return (fetched?.key === key ? fetched.rights : cache.get(key)) ?? PENDING;
}

export function useRight(r: StaffRight): boolean {
  return useRights()[r];
}

/** Like useRight, but null while a front-desk member's rights are still loading (use before calling a checked function). */
export function useRightStatus(r: StaffRight): boolean | null {
  const { centreId, role, profileId } = useActive();
  const rights = useRights();
  if (centreId && role === 'front_desk' && !cache.has(JSON.stringify([profileId, centreId]))) return null;
  return rights[r];
}
