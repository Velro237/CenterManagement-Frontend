export type Role = 'super_admin' | 'platform_staff' | 'owner' | 'front_desk' | 'teacher' | 'tutor' | 'student' | 'parent' | 'director_viewer';

/** Every tab route under src/app/(app)/. */
export const ALL_TABS = ['home', 'students', 'finance', 'classes', 'grading', 'learn', 'exercises', 'exams', 'staff', 'admin', 'more'] as const;
export type TabKey = (typeof ALL_TABS)[number];

/**
 * Which tabs a role can see. UI convenience only: every permission is
 * enforced in the database with RLS.
 */
export const TABS_BY_ROLE: Record<Role, TabKey[]> = {
  super_admin: ['home', 'admin', 'exams', 'more'],
  platform_staff: ['home', 'admin', 'more'],
  owner: ['home', 'students', 'finance', 'classes', 'exams', 'staff', 'more'],
  front_desk: ['home', 'students', 'finance', 'classes', 'exams', 'more'],
  teacher: ['home', 'classes', 'grading', 'exams', 'more'],
  student: ['home', 'learn', 'exercises', 'exams', 'more'],
  tutor: ['home', 'more'],
  parent: ['home', 'more'],
  director_viewer: ['home', 'more'],
};

/** Tabs that need a module (a switched-off module leaves no trace). */
export const TAB_MODULE: Partial<Record<TabKey, string>> = { learn: 'student_app', exercises: 'student_app' };

/**
 * Tabs shown only in the side bar of a wide screen: the bottom bar of a phone has room for five or six tabs,
 * so there these entries stay under "More" (the route still opens from there).
 */
export const SIDEBAR_ONLY_TABS: readonly TabKey[] = ['staff'];

/** Super admin or a colleague of the platform with selected areas. */
export function isPlatformRole(role: Role | null | undefined): boolean {
  return role === 'super_admin' || role === 'platform_staff';
}

export function tabsForRole(role: Role | null | undefined, modules?: string[] | null, wide = true): TabKey[] {
  if (!role) return [];
  const tabs = (TABS_BY_ROLE[role] ?? ['home', 'more']).filter((tab) => wide || !SIDEBAR_ONLY_TABS.includes(tab));
  if (modules == null) return tabs;
  return tabs.filter((tab) => !TAB_MODULE[tab] || modules.includes(TAB_MODULE[tab]!));
}

export function canSeeTab(role: Role | null | undefined, tab: TabKey): boolean {
  return tabsForRole(role).includes(tab);
}

/** Label key per tab; front desk sees "Payments" instead of "Finance". */
export function tabLabelKey(role: Role | null | undefined, tab: TabKey): string {
  if (tab === 'finance' && role === 'front_desk') return 'tabs.payments';
  if (tab === 'admin') return 'tabs.admin';
  return `tabs.${tab}`;
}

export const TAB_ICONS: Record<TabKey, string> = {
  home: 'home-variant',
  students: 'account-group',
  finance: 'cash-multiple',
  classes: 'google-classroom',
  grading: 'clipboard-check-outline',
  learn: 'school',
  exercises: 'pencil-box-multiple-outline',
  exams: 'calendar-check',
  staff: 'account-tie-outline',
  admin: 'shield-crown-outline',
  more: 'dots-horizontal-circle-outline',
};
