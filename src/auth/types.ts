import type { Role } from '@/navigation/roles';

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
}

export interface AppContext {
  profile: Profile | null;
  memberships: Membership[];
  organisations?: OrganisationRef[];
}
