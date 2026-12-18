/** Tutors (P2-5): assignment to courses, practice sessions, brief before the session. */
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import type { AttendanceStatus } from '@/api/teacher';

export interface TutorHome {
  classes: { id: string; name: string; level: string; teacher: string | null; students: number }[];
  sessions: { id: string; class_id: string; class_name: string; date: string; start_time: string; end_time: string; topic: string | null; status: string; mine: boolean; marked: boolean }[];
}
export interface PracticeBrief {
  source: 'assignment' | 'test' | null;
  title?: string;
  date?: string;
  total: number;
  done?: number;
  average_pct?: number | null;
  missing?: string[];
  top_wrong?: ({ question: string; wrong: number } | { topic: string; average_pct: number })[];
  below?: { student: string; pct: number }[];
  threshold?: number;
}
export interface PracticeSheet {
  session: { id: string; class_id: string; class_name: string; date: string; start_time: string; end_time: string; topic: string | null; status: string; note: string | null; tutor: string | null };
  students: { student_id: string; full_name: string; status: AttendanceStatus | null }[];
  brief: PracticeBrief;
}
export interface TutorClass {
  class: { id: string; name: string; teacher: string | null };
  students: { student_id: string; full_name: string; attendance_rate: number | null; grade_avg_pct: number | null; submissions_done: number; submissions_total: number; low_modules: string[]; struggling: boolean }[];
  assignments: { id: string; title: string; due_at: string | null; max_score: number; done: number; average_pct: number | null }[];
  weak_topics: { topic: string; wrong: number }[];
  weak_modules: { module: string; average_pct: number }[];
}
export interface ClassTutors {
  enabled: boolean;
  tutors: { tutor_id: string; full_name: string; phone: string | null }[];
  available: { tutor_id: string; full_name: string }[] | null;
}

/** Text of one "top wrong" entry: a question with its count or a topic with its average. */
export function wrongLabel(w: NonNullable<PracticeBrief['top_wrong']>[number]): string {
  return 'question' in w ? `${w.question} (${w.wrong}×)` : `${w.topic} (${w.average_pct} %)`;
}

export async function tutorHome(centreId: string): Promise<TutorHome> {
  return unwrap(await supabase.rpc('tutor_home', { p_centre: centreId })) as unknown as TutorHome;
}
export async function practiceSheet(sessionId: string): Promise<PracticeSheet> {
  return unwrap(await supabase.rpc('practice_sheet', { p_session: sessionId })) as unknown as PracticeSheet;
}
export async function savePracticeNote(sessionId: string, note: string): Promise<void> {
  unwrap(await supabase.rpc('save_practice_note', { p_session: sessionId, p_note: note }));
}
export async function tutorClass(classId: string): Promise<TutorClass> {
  return unwrap(await supabase.rpc('tutor_class', { p_class: classId })) as unknown as TutorClass;
}
export async function classTutors(classId: string): Promise<ClassTutors> {
  return unwrap(await supabase.rpc('class_tutors_list', { p_class: classId })) as unknown as ClassTutors;
}
export async function assignTutor(classId: string, tutorId: string): Promise<void> {
  unwrap(await supabase.rpc('assign_tutor', { p_class: classId, p_tutor: tutorId }));
}
export async function unassignTutor(classId: string, tutorId: string): Promise<void> {
  unwrap(await supabase.rpc('unassign_tutor', { p_class: classId, p_tutor: tutorId }));
}
export async function schedulePractice(classId: string, date: string, start: string, end: string, tutorId: string | null, topic: string | null): Promise<string> {
  return unwrap(
    await supabase.rpc('schedule_practice', { p_class: classId, p_date: date, p_start: start, p_end: end, p_tutor: tutorId ?? undefined, p_topic: topic ?? undefined }),
  ) as string;
}
