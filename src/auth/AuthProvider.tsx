import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { AppState } from 'react-native';

import { isLanguage, PENDING_LANGUAGE_KEY, restoreLanguage, setLanguage } from '@/i18n';
import { supabase } from '@/lib/supabase';
import type { AppContext, Membership, OrganisationRef, Profile } from './types';

const ACTIVE_KEY = 'cm.activeMembership';
/** Coming back to the app reads roles, modules and rights again, at most this often. */
const CONTEXT_MAX_AGE_MS = 60_000;

export interface AuthState {
  ready: boolean;
  contextError?: Error;
  session: Session | null;
  profile: Profile | null;
  memberships: Membership[];
  organisations: OrganisationRef[];
  active: Membership | null;
  setActive: (membershipId: string) => Promise<void>;
  refresh: () => Promise<void>;
  /** signs out on this device; `everywhere` also ends the sessions on all other devices */
  signOut: (everywhere?: boolean) => Promise<void>;
}

const AuthCtx = createContext<AuthState | null>(null);

export function pickActive(memberships: Membership[], storedId: string | null): Membership | null {
  if (memberships.length === 0) return null;
  return memberships.find((m) => m.id === storedId) ?? memberships[0];
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [ctx, setCtx] = useState<AppContext>({ profile: null, memberships: [] });
  const [activeId, setActiveId] = useState<string | null>(null);
  /** true while the context of a freshly signed-in user loads (screens must not render with an unknown role). */
  const [switching, setSwitching] = useState(false);
  const [contextError, setContextError] = useState<Error>();
  const generation = useRef(0);
  const loadedUser = useRef<string | null>(null);
  const loadedAt = useRef(0);

  const loadContext = useCallback(async () => {
    const request = ++generation.current;
    const user = loadedUser.current;
    const current = () => generation.current === request && user === loadedUser.current;
    const { data, error } = await supabase.rpc('my_context');
    if (!current()) return;
    if (error || !data) throw new Error(error?.message ?? 'Network request failed');
    let c = data as unknown as AppContext;
    const reload = async () => {
      const again = await supabase.rpc('my_context');
      if (again.error || !again.data) throw new Error(again.error?.message ?? 'Network request failed');
      c = again.data as unknown as AppContext;
    };
    // the centre entered this phone or e-mail before the first sign-in: a code or link sent there proves the person
    if (c.memberships.length === 0) {
      const claimed = await supabase.rpc('claim_my_profile').then((r) => r.data === true, () => false);
      if (!current()) return;
      if (claimed) await reload();
    }
    // a learner who signed up without a centre (e-mail confirmed later): finish the registration on the first sign-in
    if (c.memberships.length === 0) {
      // loaded on demand: keeps the sign-up code out of the start bundle
      const done = await import('@/api/learner').then((m) => m.finishPendingSignup()).catch(() => false);
      if (!current()) return;
      if (done) await reload();
    }
    const stored = await AsyncStorage.getItem(ACTIVE_KEY).catch(() => null);
    if (!current()) return;
    loadedAt.current = Date.now();
    // unchanged data keeps its identity, so a refresh in the background does not re-render the app
    setCtx((prev) => (JSON.stringify(prev) === JSON.stringify(c) ? prev : c));
    setActiveId(pickActive(c.memberships, stored)?.id ?? null);
    setContextError(undefined);
    // a language picked on the sign-in screen wins once and is saved on the profile; otherwise the profile language applies
    const pending = await AsyncStorage.getItem(PENDING_LANGUAGE_KEY).catch(() => null);
    if (!current()) return;
    const lang = isLanguage(pending) ? pending : isLanguage(c.profile?.language) ? c.profile.language : null;
    if (lang) {
      setLanguage(lang);
      if (pending) {
        await AsyncStorage.removeItem(PENDING_LANGUAGE_KEY).catch(() => undefined);
        if (current() && c.profile && c.profile.language !== lang) {
          // Postgrest builders only send when awaited / then-ed
          await supabase.rpc('update_my_profile', { p_language: lang }).then(() => undefined, () => undefined);
          if (current()) setCtx({ ...c, profile: { ...c.profile, language: lang } });
        }
      }
      // password e-mails and SMS codes read the language from the login metadata
      const { data: sess } = await supabase.auth.getSession();
      const u = sess.session;
      if (current() && u?.user.id === user && u.user.user_metadata?.language !== lang) void supabase.auth.updateUser({ data: { language: lang } });
    }
  }, []);

  const initialise = useCallback(async () => {
    const request = loadContext();
    const version = generation.current;
    try {
      await request;
    } catch (e) {
      if (version === generation.current) setContextError(e instanceof Error ? e : new Error(String(e)));
    }
  }, [loadContext]);

  useEffect(() => {
    let mounted = true;
    const initial = generation.current;
    supabase.auth.getSession().then(async ({ data }) => {
      // language last chosen on this device first; the profile language (below) wins for a signed-in person
      await restoreLanguage().catch(() => undefined);
      if (!mounted) return;
      if (initial !== generation.current) { setReady(true); return; }
      setSession(data.session);
      if (data.session) {
        loadedUser.current = data.session.user.id;
        await initialise();
      }
      if (mounted) setReady(true);
    }).catch(() => { if (mounted) setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      // same login and token (e.g. USER_UPDATED after saving the language): keep the object so the app does not re-render
      setSession((prev) =>
        prev && s && prev.access_token === s.access_token && prev.user.id === s.user.id &&
        prev.user.user_metadata?.must_change_password === s.user.user_metadata?.must_change_password
          ? prev
          : s,
      );
      // SIGNED_IN is also emitted when a tab regains focus: only a new user reloads the context and logs a login.
      if (event === 'SIGNED_IN' && s && loadedUser.current !== s.user.id) {
        loadedUser.current = s.user.id;
        setSwitching(true);
        setCtx({ profile: null, memberships: [] });
        setContextError(undefined);
        void initialise().finally(() => { if (loadedUser.current === s.user.id) setSwitching(false); });
        void supabase.rpc('log_login').then(() => undefined, () => undefined);
      }
      if (event === 'SIGNED_OUT') {
        generation.current++;
        loadedUser.current = null;
        setContextError(undefined);
        setSwitching(false);
        setCtx({ profile: null, memberships: [] });
      }
    });
    return () => {
      mounted = false;
      // Invalidate pending context requests, including on development remounts.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      generation.current++;
      sub.subscription.unsubscribe();
    };
  }, [initialise]);

  // rights, modules and centres may change while the app is in the background: read them again on return
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || !loadedUser.current || Date.now() - loadedAt.current < CONTEXT_MAX_AGE_MS) return;
      loadedAt.current = Date.now();
      void loadContext().catch(() => undefined);
    });
    return () => sub.remove();
  }, [loadContext]);

  const value = useMemo<AuthState>(
    () => ({
      ready: ready && !switching,
      contextError,
      session,
      profile: ctx.profile,
      memberships: ctx.memberships,
      organisations: ctx.organisations ?? [],
      active: pickActive(ctx.memberships, activeId),
      setActive: async (id: string) => {
        await AsyncStorage.setItem(ACTIVE_KEY, id);
        setActiveId(id);
      },
      refresh: contextError ? initialise : loadContext,
      signOut: async (everywhere) => {
        await supabase.auth.signOut({ scope: everywhere === true ? 'global' : 'local' });
        await AsyncStorage.removeItem(ACTIVE_KEY);
        setCtx({ profile: null, memberships: [] });
      },
    }),
    [ready, switching, session, ctx, activeId, loadContext, initialise, contextError],
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(AuthCtx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}

/** Shortcut: active centre id and role. */
export function useActive() {
  const { active, profile } = useAuth();
  return { centreId: active?.centre_id ?? null, role: active?.role ?? null, profileId: profile?.id ?? null, membership: active };
}

export { AuthCtx };

export type FeatureKey = 'books' | 'ai_teacher' | 'payroll' | 'stats' | 'network' | 'import';

/** Is a plan feature available in the active centre? (unknown = allowed; the server enforces it anyway) */
export function useFeature(key: FeatureKey): boolean {
  const { active } = useAuth();
  const f = active?.features;
  return f == null ? true : f.includes(key);
}

/** Is a module switched on for the active centre? (unknown = on; the server refuses with module_disabled anyway) */
export function useModule(key: string): boolean {
  const { active } = useAuth();
  const m = active?.modules;
  return m == null ? true : m.includes(key);
}

/** Effective setting of the active centre (neutral default when unknown). */
export function useSetting<T extends string | number | boolean | string[] | null>(key: string, fallback: T): T {
  const { active } = useAuth();
  const v = active?.config?.[key];
  return (v === undefined ? fallback : v) as T;
}
