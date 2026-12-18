/** Class representatives (P2-6): a rep sends an attendance draft, the teacher or tutor confirms or edits it. Only confirmed attendance counts. */
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/useAsync';
import type { AttendanceStatus, RosterEntry } from '@/api/teacher';

export type DraftStatus = 'submitted' | 'confirmed' | 'edited' | 'rejected';
export interface ClassReps {
  enabled: boolean;
  reps: { student_id: string; full_name: string }[];
}
export interface RepSession {
  session_id: string;
  class_id: string;
  class_name: string;
  date: string;
  start_time: string;
  end_time: string;
  kind: 'lesson' | 'practice';
  confirmed: boolean;
  draft: DraftStatus | null;
}
export interface RepRoster {
  session: { id: string; date: string; start_time: string; end_time: string; class_name: string };
  students: { student_id: string; full_name: string; status: AttendanceStatus | null }[];
  confirmed: boolean;
}
export interface SessionDraft {
  id: string;
  rows: Record<string, AttendanceStatus>;
  status: DraftStatus;
  rep: string;
  created_at: string;
  updated_at: string;
}
export type AttendanceRow = { student_id: string; status: AttendanceStatus };

export const MAX_REPS = 2;

/** Roster pre-filled from an open draft; recorded attendance (if any) wins. */
export function rosterWithDraft(roster: RosterEntry[], draft: SessionDraft | null): RosterEntry[] {
  if (!draft || draft.status !== 'submitted') return roster;
  return roster.map((r) => ({ ...r, status: r.status ?? draft.rows[r.student_id] ?? null }));
}

/** Number of students whose mark differs from the draft (missing in rows counts as a change). */
export function countChanges(draft: Record<string, AttendanceStatus>, rows: AttendanceRow[]): number {
  const byId = new Map(rows.map((r) => [r.student_id, r.status]));
  let n = 0;
  for (const r of rows) if (draft[r.student_id] !== r.status) n++;
  for (const k of Object.keys(draft)) if (!byId.has(k)) n++;
  return n;
}

/** What the rep's session row shows: confirmed > draft state > to do. */
export function repState(s: Pick<RepSession, 'confirmed' | 'draft'>): 'confirmed' | 'submitted' | 'rejected' | 'todo' {
  if (s.confirmed) return 'confirmed';
  if (s.draft === 'submitted') return 'submitted';
  if (s.draft === 'rejected') return 'rejected';
  return 'todo';
}

export async function classRepsList(classId: string): Promise<ClassReps> {
  return unwrap(await supabase.rpc('class_reps_list', { p_class: classId })) as unknown as ClassReps;
}
export async function setClassReps(classId: string, studentIds: string[]): Promise<number> {
  return unwrap(await supabase.rpc('set_class_reps', { p_class: classId, p_students: studentIds })) as number;
}
export async function myRepSessions(): Promise<RepSession[]> {
  return unwrap(await supabase.rpc('my_rep_sessions')) as unknown as RepSession[];
}
export async function repRoster(sessionId: string): Promise<RepRoster> {
  return unwrap(await supabase.rpc('rep_roster', { p_session: sessionId })) as unknown as RepRoster;
}
export async function submitAttendanceDraft(sessionId: string, rows: AttendanceRow[]): Promise<string> {
  return unwrap(await supabase.rpc('submit_attendance_draft', { p_session: sessionId, p_rows: rows })) as string;
}
export async function sessionDraft(sessionId: string): Promise<SessionDraft | null> {
  return (unwrap(await supabase.rpc('session_draft', { p_session: sessionId })) as unknown as SessionDraft | null) ?? null;
}
export async function confirmAttendanceDraft(draftId: string, rows?: AttendanceRow[]): Promise<{ saved: number; changes: number; status: DraftStatus }> {
  return unwrap(await supabase.rpc('confirm_attendance_draft', { p_draft: draftId, p_rows: rows ?? undefined })) as unknown as {
    saved: number;
    changes: number;
    status: DraftStatus;
  };
}
export async function rejectAttendanceDraft(draftId: string): Promise<void> {
  unwrap(await supabase.rpc('reject_attendance_draft', { p_draft: draftId }));
}
