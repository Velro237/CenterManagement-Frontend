export type FeeStatus = 'paid' | 'partial' | 'unpaid';
export type PaymentMethod = 'cash' | 'momo' | 'orange' | 'other' | 'mock';

export interface StudentRow {
  centre_id: string;
  student_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  date_of_birth: string | null;
  student_number: string | null;
  classes: string | null;
  status?: 'active' | 'suspended' | 'invited';
  avatar_path?: string | null;
}

export interface FeeBalance {
  fee_id: string;
  centre_id: string;
  student_id: string;
  enrolment_id: string | null;
  type: string;
  label: string | null;
  amount: number;
  due_date: string;
  paid: number;
  balance: number;
  status: FeeStatus;
  overdue: boolean;
  days_late: number;
}

export interface StudentBalance {
  total_due: number;
  total_paid: number;
  balance: number;
  overdue_amount: number;
  oldest_overdue_date: string | null;
}

export interface PaymentRow {
  id: string;
  amount: number;
  method: PaymentMethod;
  reference: string | null;
  paid_at: string | null;
  provider_status: string;
  purpose: string;
  fee_id: string | null;
  student_id: string;
  student?: { full_name: string } | null;
  fee?: { label: string | null; type: string } | null;
  receipt?: { id: string; number: string; pdf_path: string | null }[] | { id: string; number: string; pdf_path: string | null } | null;
}

export interface OverdueRow {
  student_id: string;
  full_name: string;
  phone: string | null;
  overdue_amount: number;
  balance: number;
  oldest_overdue_date: string;
  days_overdue: number;
  classes: string | null;
  whatsapp_url: string | null;
}

export interface OwnerDashboard {
  active_students: number;
  new_signups_month: number;
  new_enrolments_month: number;
  income_month: number;
  income_prev_month: number;
  unpaid_total: number;
  overdue_total: number;
  overdue_students: number;
  attendance_rate_30d: number | null;
  pass_rate: number | null;
  app_pass_commission_month: number;
  income_by_level: { level: string; amount: number }[];
  income_by_month: { month: string; amount: number }[];
  income_by_method: Record<string, number>;
}

export interface FrontDeskDashboard {
  active_students: number;
  new_enrolments_month: number;
  overdue_students: number;
  payments_today: number;
  sessions_today: number;
  pending_certificates: number;
}

export interface LevelRow {
  id: string;
  centre_id: string;
  code: string | null;
  language: string;
  scheme: string;
  level_key: string;
  sort: number;
  name: string;
  price_course: number;
  price_book: number;
  price_exam: number;
  price_app_pass: number;
  duration_weeks: number;
  hours_total: number;
}

export interface ScheduleSlot {
  weekday: number;
  start: string;
  end: string;
}

export interface ClassRow {
  id: string;
  centre_id: string;
  level_id: string;
  name: string;
  room: string | null;
  room_id?: string | null;
  time_slot_id?: string | null;
  teacher_id: string | null;
  start_date: string;
  end_date: string;
  schedule: ScheduleSlot[];
  status: string;
  /** own price of the cohort; null = central price of the level */
  price_course?: number | null;
  price_book?: number | null;
  level?: { code: string | null; name: string; language?: string; level_key?: string; price_course?: number; price_book?: number } | null;
  teacher?: { full_name: string } | null;
  enrolments?: { count: number }[];
}

export interface DocumentRow {
  id: string;
  title: string;
  type: string;
  storage_path: string;
  mime_type: string | null;
  visibility: string;
  created_at: string;
}
