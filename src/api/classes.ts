import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import type { ClassRow, LevelRow, ScheduleSlot } from './types';

export async function listLevels(centreId: string): Promise<LevelRow[]> {
  return unwrap(await supabase.from('levels').select('*').eq('centre_id', centreId).order('code')) as unknown as LevelRow[];
}

export async function updateLevel(id: string, patch: Partial<LevelRow>) {
  return unwrap(await supabase.from('levels').update(patch as never).eq('id', id));
}

export async function createLevel(centreId: string, l: Partial<LevelRow>) {
  return unwrap(await supabase.from('levels').insert({ centre_id: centreId, code: l.code, name: l.name ?? `Niveau ${l.code}`, ...l } as never));
}

export async function listClasses(centreId: string): Promise<ClassRow[]> {
  return unwrap(
    await supabase
      .from('classes')
      .select('*, level:levels(code, name), teacher:profiles!classes_teacher_id_fkey(full_name), enrolments(count)')
      .eq('centre_id', centreId)
      .order('start_date', { ascending: false }),
  ) as unknown as ClassRow[];
}

export async function getClass(id: string): Promise<ClassRow> {
  return unwrap(
    await supabase.from('classes').select('*, level:levels(code, name), teacher:profiles!classes_teacher_id_fkey(full_name), enrolments(count)').eq('id', id).single(),
  ) as unknown as ClassRow;
}

export async function listClassStudents(classId: string) {
  return unwrap(
    await supabase.from('enrolments').select('id, status, student:profiles(id, full_name, phone)').eq('class_id', classId).order('created_at'),
  ) as unknown as { id: string; status: string; student: { id: string; full_name: string; phone: string | null } }[];
}

export async function listTeachers(centreId: string) {
  const rows = unwrap(
    await supabase.from('memberships').select('profile:profiles(id, full_name)').eq('centre_id', centreId).eq('role', 'teacher'),
  ) as unknown as { profile: { id: string; full_name: string } }[];
  return rows.map((r) => r.profile).filter(Boolean);
}

export interface NewClass {
  level_id: string;
  name: string;
  room?: string;
  teacher_id?: string;
  start_date: string;
  end_date: string;
  schedule: ScheduleSlot[];
}

export async function createClass(centreId: string, c: NewClass) {
  return unwrap(await supabase.from('classes').insert({ centre_id: centreId, ...c } as never).select('id').single()) as { id: string };
}

export const WEEKDAYS_FR = ['', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export function formatSchedule(s: ScheduleSlot[] | null | undefined): string {
  return (s ?? []).map((x) => `${WEEKDAYS_FR[x.weekday] ?? x.weekday} ${x.start}-${x.end}`).join(', ');
}
