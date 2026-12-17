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
}
