import { conflictWhen } from '@/features/scheduling/ConflictDialog';
import { parseAuthHash, passSummary } from '@/api/teaching';
import { withLevel } from '@/lib/levels';
import { errorKey } from '@/lib/errors';

const SHORT = { lesen: 'L', horen: 'H', schreiben: 'S', sprechen: 'Sp' };

describe('round 4: teacher scenario helpers', () => {
  it('does not double the level in a course title', () => {
    expect(withLevel('A2', 'A2 Classe 4 (soir)')).toBe('A2 Classe 4 (soir)');
    expect(withLevel('A2', 'Soir')).toBe('A2 · Soir');
    expect(withLevel('A2', 'a2')).toBe('a2');
    expect(withLevel('A2', 'A21 Spezial')).toBe('A2 · A21 Spezial');
    expect(withLevel(null, 'Soir')).toBe('Soir');
  });

  it('summarises the average and the four modules', () => {
    expect(passSummary({ total_pct: 77.6, modules: { lesen: 80, horen: 65.4, schreiben: 55, sprechen: 70 } }, SHORT)).toBe('Ø 78 % · L 80 · H 65 · S 55 · Sp 70');
    expect(passSummary({ total_pct: null, modules: { sprechen: 50 } }, SHORT)).toBe('Sp 50');
  });

  it('reads the tokens of an invitation link', () => {
    expect(parseAuthHash('#access_token=a&refresh_token=r&type=invite')).toEqual({ access_token: 'a', refresh_token: 'r', type: 'invite' });
    expect(parseAuthHash('#error=access_denied&error_description=expired')).toBeNull();
    expect(parseAuthHash('')).toBeNull();
  });

  it('maps the new server errors', () => {
    expect(errorKey('pass_rule: below the pass mark or a module minimum')).toBe('errors.pass_rule');
    expect(errorKey('absence in the past')).toBe('errors.absence_past');
    expect(errorKey('substitute is the class teacher')).toBe('errors.substitute_teacher');
  });

  it('names the days of a conflict', () => {
    expect(conflictWhen({ type: 'unavailable', slots: [{ weekday: 2, start: '08:00', end: '10:30' }, { weekday: 4, start: '08:00', end: '10:30' }] })).toBe(
      'Mar 08:00–10:30, Jeu 08:00–10:30',
    );
    expect(conflictWhen({ type: 'absent', date: '2026-12-22', start: '08:00', end: '10:30' })).toBe('22-12-2026 08:00–10:30');
    expect(conflictWhen({ type: 'room' })).toBe('');
  });
});
