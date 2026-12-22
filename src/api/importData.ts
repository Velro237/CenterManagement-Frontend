import { isIsoDate } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { Table } from '@/lib/sheet';
import { unwrap } from '@/lib/useAsync';

// List import for onboarding (students, staff, classes): the app reads the file, maps the columns,
// normalises values and sends JSON rows to import_rows (dry run first, then the real import).

export type ImportKind = 'students' | 'staff' | 'classes';
export const IMPORT_KINDS: ImportKind[] = ['students', 'staff', 'classes'];

export interface FieldDef {
  key: string;
  required?: boolean;
  /** lower-case header names (fr/en/de) that map to this field */
  synonyms: string[];
  kind?: 'date' | 'role' | 'schedule' | 'number';
}

export const FIELDS: Record<ImportKind, FieldDef[]> = {
  students: [
    { key: 'full_name', required: true, synonyms: ['nom complet', 'nom et prénom', 'nom', 'name', 'full name', 'student', 'élève', 'etudiant', 'étudiant', 'name des studenten', 'vollständiger name', 'teilnehmer'] },
    { key: 'phone', synonyms: ['téléphone', 'telephone', 'tél', 'tel', 'phone', 'mobile', 'portable', 'telefon', 'handy', 'whatsapp'] },
    { key: 'email', synonyms: ['email', 'e-mail', 'mail', 'courriel'] },
    { key: 'date_of_birth', kind: 'date', synonyms: ['date de naissance', 'naissance', 'né le', 'date of birth', 'birth date', 'birthday', 'dob', 'geburtsdatum', 'geboren'] },
    { key: 'place_of_birth', synonyms: ['lieu de naissance', 'place of birth', 'geburtsort'] },
    { key: 'gender', synonyms: ['sexe', 'genre', 'gender', 'sex', 'geschlecht'] },
    { key: 'student_number', synonyms: ['matricule', 'numéro', 'n°', 'student number', 'id', 'nummer', 'teilnehmernummer'] },
    { key: 'class', synonyms: ['classe', 'class', 'groupe', 'group', 'kurs', 'klasse', 'gruppe'] },
    { key: 'balance', kind: 'number', synonyms: ['solde', 'reste à payer', 'reste', 'dette', 'balance', 'balance due', 'open amount', 'offen', 'restbetrag', 'saldo'] },
  ],
  staff: [
    { key: 'full_name', required: true, synonyms: ['nom complet', 'nom', 'name', 'full name', 'vollständiger name'] },
    { key: 'phone', synonyms: ['téléphone', 'telephone', 'tél', 'tel', 'phone', 'mobile', 'telefon', 'handy'] },
    { key: 'email', synonyms: ['email', 'e-mail', 'mail', 'courriel'] },
    { key: 'role', required: true, kind: 'role', synonyms: ['rôle', 'role', 'fonction', 'poste', 'position', 'funktion', 'rolle'] },
  ],
  classes: [
    { key: 'name', required: true, synonyms: ['nom', 'classe', 'name', 'class', 'klasse', 'kurs', 'gruppe'] },
    { key: 'level', required: true, synonyms: ['niveau', 'level', 'stufe'] },
    { key: 'language', synonyms: ['langue', 'language', 'sprache'] },
    { key: 'teacher', synonyms: ['enseignant', 'professeur', 'prof', 'teacher', 'lehrer', 'lehrkraft', 'dozent'] },
    { key: 'start_date', required: true, kind: 'date', synonyms: ['début', 'date de début', 'start', 'start date', 'beginn', 'startdatum'] },
    { key: 'end_date', required: true, kind: 'date', synonyms: ['fin', 'date de fin', 'end', 'end date', 'ende', 'enddatum'] },
    { key: 'room', synonyms: ['salle', 'room', 'raum'] },
    { key: 'capacity', kind: 'number', synonyms: ['capacité', 'places', 'capacity', 'kapazität', 'plätze'] },
    { key: 'schedule', kind: 'schedule', synonyms: ['horaire', 'horaires', 'emploi du temps', 'schedule', 'times', 'stundenplan', 'zeiten'] },
  ],
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_*.:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Mapping field key → column index (or -1). Exact synonym match first, then "contains". */
export function autoMap(headers: string[], kind: ImportKind): Record<string, number> {
  const hs = headers.map(norm);
  const used = new Set<number>();
  const map: Record<string, number> = {};
  const fields = FIELDS[kind];
  for (const pass of ['exact', 'contains'] as const) {
    for (const f of fields) {
      if (map[f.key] !== undefined && map[f.key] >= 0) continue;
      const syn = [f.key.replace(/_/g, ' '), ...f.synonyms].map(norm);
      const idx = hs.findIndex((h, i) => !used.has(i) && (pass === 'exact' ? syn.includes(h) : syn.some((s) => s.length > 2 && h.includes(s))));
      map[f.key] = idx;
      if (idx >= 0) used.add(idx);
    }
  }
  return map;
}

/** 03/04/2001, 3.4.2001, 2001-04-03, Excel serial 36984 → 2001-04-03 (day first, as in Cameroon/Europe). */
export function normaliseDate(v: string): string | null {
  const s = v.trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return isIsoDate(s.slice(0, 10)) ? s.slice(0, 10) : null;
  let m = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2}|\d{4})$/.exec(s);
  if (m) {
    const y = m[3].length === 2 ? (Number(m[3]) > 40 ? 1900 : 2000) + Number(m[3]) : Number(m[3]);
    const d = Number(m[1]);
    const mo = Number(m[2]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    const iso = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return isIsoDate(iso) ? iso : null;
  }
  m = /^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/.exec(s);
  if (m) {
    const iso = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    return isIsoDate(iso) ? iso : null;
  }
  if (/^\d{5}(\.\d+)?$/.test(s)) return new Date(Math.round((Number(s) - 25569) * 86400000)).toISOString().slice(0, 10);
  return null;
}

/** Teacher / front desk in fr, en, de. */
export function normaliseRole(v: string): 'teacher' | 'front_desk' | null {
  const s = norm(v);
  if (!s) return null;
  if (/(teacher|enseignant|professeur|prof|formateur|lehr|dozent|trainer)/.test(s)) return 'teacher';
  if (/(front|accueil|reception|secretaire|secretariat|empfang|sekretar|caisse)/.test(s)) return 'front_desk';
  return null;
}

const WEEKDAYS: Record<string, number> = {
  lu: 1, lun: 1, lundi: 1, mo: 1, mon: 1, monday: 1, montag: 1,
  ma: 2, mar: 2, mardi: 2, tu: 2, tue: 2, tuesday: 2, di: 2, die: 2, dienstag: 2,
  me: 3, mer: 3, mercredi: 3, we: 3, wed: 3, wednesday: 3, mi: 3, mit: 3, mittwoch: 3,
  je: 4, jeu: 4, jeudi: 4, th: 4, thu: 4, thursday: 4, do: 4, don: 4, donnerstag: 4,
  ve: 5, ven: 5, vendredi: 5, fr: 5, fri: 5, friday: 5, freitag: 5,
  sa: 6, sam: 6, samedi: 6, sat: 6, saturday: 6, samstag: 6,
  dim: 7, dimanche: 7, su: 7, sun: 7, sunday: 7, so: 7, son: 7, sonntag: 7,
};

/** "Lu 08:00-10:00; Me 8h-10h" → [{weekday:1,start:"08:00",end:"10:00"}, …]; null when not understood. */
export function parseSchedule(v: string): { weekday: number; start: string; end: string }[] | null {
  const s = v.trim();
  if (!s) return [];
  const out: { weekday: number; start: string; end: string }[] = [];
  const time = (t: string) => {
    const m = /^(\d{1,2})(?:[:h.](\d{2}))?h?$/i.exec(t.trim());
    if (!m || Number(m[1]) > 23) return null;
    return `${m[1].padStart(2, '0')}:${m[2] ?? '00'}`;
  };
  for (const part of s.split(/[;,\n]+/).map((p) => p.trim()).filter(Boolean)) {
    const m = /^([a-zA-Zéû]+)\.?\s+(\S+)\s*[-–à]\s*(\S+)$/.exec(part);
    if (!m) return null;
    const day = WEEKDAYS[norm(m[1])];
    const start = time(m[2]);
    const end = time(m[3]);
    if (!day || !start || !end || end <= start) return null;
    out.push({ weekday: day, start, end });
  }
  return out;
}

export interface BuiltRow {
  line: number; // line in the file (header = 1)
  data: Record<string, unknown>;
  problems: string[]; // client-side problems (field keys)
}

/** Table + mapping → rows for import_rows; values are normalised, problems flagged per field. */
export function buildRows(table: Table, map: Record<string, number>, kind: ImportKind): BuiltRow[] {
  return table.rows.map((r, i) => {
    const data: Record<string, unknown> = {};
    const problems: string[] = [];
    for (const f of FIELDS[kind]) {
      const idx = map[f.key] ?? -1;
      const raw = idx >= 0 ? (r[idx] ?? '').trim() : '';
      if (!raw) {
        if (f.required) problems.push(f.key);
        continue;
      }
      if (f.kind === 'date') {
        const d = normaliseDate(raw);
        if (d === null) problems.push(f.key);
        else data[f.key] = d;
      } else if (f.kind === 'role') {
        const role = normaliseRole(raw);
        if (!role) problems.push(f.key);
        else data[f.key] = role;
      } else if (f.kind === 'schedule') {
        const sch = parseSchedule(raw);
        if (!sch) problems.push(f.key);
        else data[f.key] = sch;
      } else if (f.kind === 'number') {
        const n = raw.replace(/[\s\u00a0.,](?=\d{3}\b)/g, '').replace(/[^\d]/g, '');
        if (!n) problems.push(f.key);
        else data[f.key] = n;
      } else data[f.key] = raw;
    }
    if ((kind === 'staff') && !data.phone && !data.email) problems.push('phone');
    return { line: i + 2, data, problems };
  });
}

/** Template file (CSV, ; separated for French Excel) with the expected headers and one example row. */
export function templateCsv(kind: ImportKind, header: (key: string) => string): string {
  const example: Record<ImportKind, string[]> = {
    students: ['Ngono Marie', '+237 690 00 00 00', 'marie@example.cm', '03/04/2001', 'Yaoundé', 'F', '', 'A1 Matin', '25000'],
    staff: ['Kamga Paul', '+237 677 00 00 00', 'paul@example.cm', 'Enseignant'],
    classes: ['A2 Soir', 'A2', 'de', 'paul@example.cm', '10/01/2027', '10/04/2027', 'Salle 2', '25', 'Lu 18:00-20:00; Me 18:00-20:00'],
  };
  const cell = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return '\ufeff' + [FIELDS[kind].map((f) => cell(header(f.key))).join(';'), example[kind].map(cell).join(';')].join('\r\n') + '\r\n';
}

export interface ImportResult {
  dry_run: boolean;
  kind: ImportKind;
  summary: { total: number; new: number; existing: number; errors: number };
  rows: { row: number; status: 'new' | 'existing' | 'error'; id?: string | null; message?: string }[];
}

export async function importRows(centreId: string, kind: ImportKind, rows: Record<string, unknown>[], dryRun: boolean): Promise<ImportResult> {
  return unwrap(await supabase.rpc('import_rows' as never, { p_centre: centreId, p_kind: kind, p_rows: rows, p_dry_run: dryRun } as never)) as unknown as ImportResult;
}

const SERVER_ERRORS: [RegExp, string][] = [
  [/^duplicate in file/, 'duplicate'],
  [/^name required/, 'name'],
  [/^class not found: (.*)$/, 'class'],
  [/^invalid date/, 'date'],
  [/^invalid email/, 'email'],
  [/^invalid phone/, 'phone'],
  [/^invalid role/, 'role'],
  [/^phone or email required/, 'contact'],
  [/^level not found: (.*)$/, 'level'],
  [/^level ambiguous: (.*?) \(/, 'level_ambiguous'],
  [/^teacher not found: (.*)$/, 'teacher'],
  [/^start and end date required/, 'dates'],
  [/^end before start/, 'end_before_start'],
  [/^student number already used: (.*)$/, 'student_number'],
  [/limit reached/, 'limit'],
];
/** Server message → i18n key + value (unknown messages are shown as they are). */
export function importErrorKey(message: string): { key: string; value?: string } | null {
  for (const [re, key] of SERVER_ERRORS) {
    const m = re.exec(message);
    if (m) return { key: `data.err.${key}`, value: m[1] };
  }
  return null;
}
