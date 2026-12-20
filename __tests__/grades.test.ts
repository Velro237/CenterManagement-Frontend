import { changedRows, invalidScore, parseScore, previewExam, type SheetStudent } from '@/api/grades';
import { STAFF_RIGHTS } from '@/api/admin';
import de from '@/i18n/locales/de.json';
import en from '@/i18n/locales/en.json';
import fr from '@/i18n/locales/fr.json';

const student = (id: string, scores: SheetStudent['scores']): SheetStudent => ({
  student_id: id,
  full_name: id,
  enrolment_id: `e-${id}`,
  status: 'active',
  scores,
  pass: { ok: false, total_pct: null, pass_mark: 60, module_min: 60, modules: {}, failing: [], missing: [], no_grades: true },
});

describe('grade sheet', () => {
  it('reads scores with comma or dot', () => {
    expect(parseScore('12,5')).toBe(12.5);
    expect(parseScore(' 20 ')).toBe(20);
    expect(parseScore('')).toBeNull();
    expect(parseScore('abc')).toBeNaN();
    expect(parseScore('-3')).toBeNaN();
  });

  it('sends only changed fields; an emptied field clears the score', () => {
    const saved = [student('a', { lesen: 20, horen: 18 }), student('b', {})];
    expect(changedRows(saved, { a: { lesen: '20', horen: '', sprechen: '15' }, b: { lesen: '' } })).toEqual([
      { student_id: 'a', horen: null, sprechen: 15 },
    ]);
  });

  it('flags scores above the maximum', () => {
    expect(invalidScore({ a: { lesen: '26' } }, 25)).toBe('26');
    expect(invalidScore({ a: { lesen: '25', horen: '' } }, 25)).toBeNull();
  });

  it('previews one exam against the owner rule', () => {
    const rule = { pass_mark: 60, module_min: 60 };
    const weak = previewExam({ lesen: 22.5, horen: 22.5, schreiben: 22.5, sprechen: 12.5 }, 25, rule);
    expect(weak.total).toBe(80);
    expect(weak.failing).toEqual(['sprechen']);
    expect(weak.ok).toBe(false);
    expect(previewExam({ lesen: 22.5, horen: 22.5, schreiben: 22.5, sprechen: 12.5 }, 25, { pass_mark: 60, module_min: null }).ok).toBe(true);
    expect(previewExam({ lesen: 20 }, 25, rule).complete).toBe(false);
  });

  it('has the grades right and all texts in FR, EN and DE', () => {
    expect(STAFF_RIGHTS).toContain('grades');
    for (const l of [de, en, fr] as unknown as Record<string, Record<string, Record<string, unknown>>>[]) {
      expect(Object.keys(l.grades).sort()).toEqual(Object.keys(de.grades).sort());
      expect(Object.keys(l.passrule).sort()).toEqual(Object.keys(de.passrule).sort());
      expect(l.staff.rights).toHaveProperty('grades');
    }
  });
});

describe('incompleteStudents', () => {
  it('flags students left with one to three scores after the edits', () => {
    const { incompleteStudents } = jest.requireActual('@/api/grades');
    const saved = [
      { student_id: 'a', full_name: 'A', enrolment_id: 'e', status: 'active', scores: { lesen: 20, horen: 20, schreiben: 20, sprechen: 20 }, pass: {} },
      { student_id: 'b', full_name: 'B', enrolment_id: 'f', status: 'active', scores: {}, pass: {} },
    ];
    expect(incompleteStudents(saved, { a: { sprechen: '' } })).toEqual(['a']);
    expect(incompleteStudents(saved, { a: { lesen: '', horen: '', schreiben: '', sprechen: '' } })).toEqual([]);
    expect(incompleteStudents(saved, { b: { lesen: '40' } })).toEqual(['b']);
    expect(incompleteStudents(saved, { b: { lesen: '40', horen: '40', schreiben: '40', sprechen: '40' } })).toEqual([]);
  });
});
