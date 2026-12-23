import type { Membership, PlatformRight } from '@/auth/types';
import { isPlatformRole } from '@/navigation/roles';

export interface PlatformArea {
  key: string;
  label: string;
  icon: string;
  href: string;
  /** one of these rights opens the area; empty = the whole team; 'admin' = super admins only */
  rights: PlatformRight[] | 'admin';
}
export interface PlatformSection {
  key: string;
  areas: PlatformArea[];
}

/** The platform back office, grouped by what the work is about. */
export const PLATFORM_SECTIONS: PlatformSection[] = [
  {
    key: 'customers',
    areas: [
      { key: 'home', label: 'platform.overview', icon: 'view-dashboard-outline', href: '/home', rights: [] },
      { key: 'admin', label: 'platform.centres', icon: 'domain', href: '/admin', rights: [] },
      { key: 'orgs', label: 'org.platform_title', icon: 'sitemap-outline', href: '/platform/organisations', rights: ['centres', 'people'] },
      { key: 'users', label: 'people.title', icon: 'account-search-outline', href: '/platform/users', rights: ['people'] },
      { key: 'support', label: 'support.title', icon: 'lifebuoy', href: '/platform/support', rights: ['support'] },
    ],
  },
  {
    key: 'billing',
    areas: [
      { key: 'plans', label: 'plan.platform_title', icon: 'tag-multiple-outline', href: '/platform/plans', rights: ['billing'] },
      { key: 'wallets', label: 'wallet.platform_title', icon: 'wallet-outline', href: '/platform/wallets', rights: ['billing'] },
    ],
  },
  {
    key: 'content',
    areas: [
      { key: 'books', label: 'books.platform_title', icon: 'bookshelf', href: '/platform/books', rights: ['content'] },
      { key: 'sources', label: 'platform.exam_sources', icon: 'calendar-sync', href: '/platform/exams', rights: ['content'] },
      { key: 'exams', label: 'tabs.exams', icon: 'calendar-check', href: '/exams', rights: 'admin' },
    ],
  },
  {
    key: 'system',
    areas: [
      { key: 'broadcast', label: 'platform.broadcast', icon: 'bullhorn-outline', href: '/platform/broadcast', rights: ['messages'] },
      { key: 'team', label: 'team.title', icon: 'shield-account-outline', href: '/platform/team', rights: 'admin' },
      { key: 'more', label: 'tabs.more', icon: 'dots-horizontal-circle-outline', href: '/more', rights: [] },
    ],
  },
];

/** Does the signed-in platform member have this right? UI only, the server checks every call. */
export function platformMay(m: Pick<Membership, 'role' | 'platform_rights'> | null | undefined, right: PlatformRight): boolean {
  return m?.role === 'super_admin' || (m?.role === 'platform_staff' && !!m.platform_rights?.includes(right));
}

export function mayOpenArea(m: Pick<Membership, 'role' | 'platform_rights'> | null | undefined, area: PlatformArea): boolean {
  if (!isPlatformRole(m?.role)) return false;
  if (area.rights === 'admin') return m?.role === 'super_admin';
  return area.rights.length === 0 || area.rights.some((r) => platformMay(m, r));
}

/** Sections with the areas this person may open (empty sections disappear). */
export function platformSections(m: Pick<Membership, 'role' | 'platform_rights'> | null | undefined): PlatformSection[] {
  return PLATFORM_SECTIONS.map((s) => ({ ...s, areas: s.areas.filter((a) => mayOpenArea(m, a)) })).filter((s) => s.areas.length > 0);
}
