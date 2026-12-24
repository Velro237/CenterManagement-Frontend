import i18n from '@/i18n';
import { errorKey, errorText } from '@/lib/errors';
import { certWeakness } from '@/features/certificates/CertificateCard';
import { parseDateInput, isIsoDate } from '@/lib/format';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const t = i18n.t.bind(i18n);

describe('server errors are shown in the UI language', () => {
  it('explains exam and right errors and names what is concerned', () => {
    expect(errorKey('right_missing: teachers')).toBe('errors.right_missing');
    expect(errorKey('exam not held yet')).toBe('errors.exam_not_held');
    expect(errorText(t, new Error('exam_room_busy: Examen final'))).toContain('Examen final');
    expect(errorText(t, new Error('no retake left: Amina'))).toContain('Amina');
  });

  it('maps generic server messages', () => {
    expect(errorKey('not allowed')).toBe('errors.forbidden');
    expect(errorKey('owner only')).toBe('errors.forbidden');
    expect(errorKey('class not found')).toBe('errors.not_found');
    expect(errorKey('invalid phone')).toBe('errors.phone');
    expect(errorKey('date/time field value out of range: "2030-13-45"')).toBe('errors.date');
    expect(errorKey('Error sending confirmation OTP to provider: Post "https://api.twilio.com"')).toBe('errors.sms');
    expect(errorKey('only the centre owner can approve certificates')).toBeNull();
  });

  it('translates, keeps specific mappings and unknown text', () => {
    expect(errorText(t, new Error('not allowed'))).toBe(i18n.t('errors.forbidden'));
    expect(errorText(t, new Error('TypeError: Failed to fetch'))).toBe(i18n.t('errors.network'));
    expect(errorText(t, new Error('query too short'))).toBe(i18n.t('platform.errors.query'));
    expect(errorText(t, new Error('teacher still has open classes'))).toBe(i18n.t('staff.errors.open_classes'));
    expect(errorText(t, new Error('something very specific'))).toBe('something very specific');
    expect(errorText(t, null)).toBe(i18n.t('common.error'));
  });
});

describe('isIsoDate', () => {
  it('accepts real calendar dates only', () => {
    expect(isIsoDate('2004-06-12')).toBe(true);
    expect(isIsoDate('2024-02-29')).toBe(true);
    expect(isIsoDate('2025-02-29')).toBe(false);
    expect(isIsoDate('2030-13-45')).toBe(false);
    expect(isIsoDate('12/06/2004')).toBe(false);
  });
});


describe('QA round 3', () => {
  it('reads dates the way people type them', () => {
    expect(parseDateInput('2026-12-31')).toBe('2026-12-31');
    expect(parseDateInput('31/12/2026')).toBe('2026-12-31');
    expect(parseDateInput('1.2.2027')).toBe('2027-02-01');
    expect(parseDateInput('31.02.2027')).toBeNull();
    expect(parseDateInput('demain')).toBeNull();
  });
  it('flags certificates whose results are below the pass mark', () => {
    expect(certWeakness({ data: { final_grade_pct: 84, modules: { lesen: 88, sprechen: 92 } } })).toBeNull();
    expect(certWeakness({ data: { final_grade_pct: 50, modules: { lesen: 20, horen: 61.5 } } })).toEqual({ total: 50, skills: ['lesen'] });
    expect(certWeakness({ data: { final_grade_pct: null } })).toBeNull();
  });
});
