import type { Role } from '@/navigation/roles';

export const PLATFORM_RIGHTS = ['centres', 'people', 'billing', 'content', 'support', 'messages', 'system'] as const;
export type PlatformRight = (typeof PLATFORM_RIGHTS)[number];

export interface Membership {
  id: string;
  role: Role;
  centre_id: string | null;
  centre_name: string | null;
  centre_city: string | null;
  status: string;
  centre_status?: 'active' | 'suspended';
  centre_status_reason?: string | null;
  /** E3: organisation of the centre; via_org = owner rights through the organisation head role */
  organisation_id?: string | null;
  via_org?: string | null;
  /** plan features of the centre (books, ai_teacher, payroll, stats, network, import) */
  features?: string[] | null;
  /** P2-2: switched-on modules (platform-controlled), effective settings, materials pack model */
  modules?: string[] | null;
  config?: Record<string, string | number | boolean | string[] | null> | null;
  materials_model?: 'student_pays' | 'centre_wholesale' | null;
  no_smartphone?: boolean | null;
  /** the platform's online centre: learners who registered without a language centre */
  is_platform?: boolean;
  /** platform team: areas this person may use */
  platform_rights?: PlatformRight[] | null;
  /** responsible person of a centre: owner or appointed branch manager */
  owner_kind?: 'owner' | 'manager' | null;
}

export interface OrganisationRef {
  id: string;
  name: string;
  role: 'head';
  centres: { id: string; name: string; city: string; status: string }[];
}

export interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  language: 'fr' | 'en' | 'de';
  date_of_birth: string | null;
  avatar_path?: string | null;
}

export interface AppContext {
  profile: Profile | null;
  memberships: Membership[];
  organisations?: OrganisationRef[];
}
