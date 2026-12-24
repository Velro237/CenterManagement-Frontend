import { absenceCover, canBePaidHourly, employmentPayload } from '@/api/staff';
import { avatarUrl } from '@/lib/avatar';

const base = { job_title: ' Secrétaire ', start_date: '2026-12-01', work_time: 'part_time' as const, weekly_hours: '20', pay_type: 'monthly' as const, salary: '60 000', rate: '' };

describe('staff area', () => {
  it('builds the employment payload from the form', () => {
    expect(employmentPayload(base, 'front_desk')).toEqual({ job_title: 'Secrétaire', start_date: '2026-12-01', work_time: 'part_time', weekly_hours: 20, pay_type: 'monthly', monthly_salary: 60000 });
    // empty salary may be entered later
    expect(employmentPayload({ ...base, salary: '' }, 'front_desk').monthly_salary).toBeNull();
  });
  it('pays only teachers and tutors per hour', () => {
    expect(canBePaidHourly('teacher')).toBe(true);
    expect(canBePaidHourly('front_desk')).toBe(false);
    expect(employmentPayload({ ...base, pay_type: 'hourly', rate: '3500' }, 'teacher')).toMatchObject({ pay_type: 'hourly', hourly_rate: 3500 });
    expect(employmentPayload({ ...base, pay_type: 'hourly', rate: '3500' }, 'front_desk')).toMatchObject({ pay_type: 'monthly', monthly_salary: 60000 });
  });
  it('refuses impossible values with the field name', () => {
    expect(() => employmentPayload({ ...base, weekly_hours: '200' }, 'teacher')).toThrow('weekly_hours');
    expect(() => employmentPayload({ ...base, start_date: '31-12' }, 'teacher')).toThrow('start_date');
    expect(() => employmentPayload({ ...base, end_date: '2026-11-01' }, 'teacher')).toThrow('end_date');
  });
  it('a fixed-term contract needs its end, concrete hours are checked', () => {
    expect(() => employmentPayload({ ...base, contract_type: 'fixed_term' }, 'teacher')).toThrow('end_date_required');
    expect(employmentPayload({ ...base, contract_type: 'fixed_term', end_date: '2027-06-30' }, 'front_desk')).toMatchObject({ contract_type: 'fixed_term', end_date: '2027-06-30' });
    const hours = [{ weekday: 1, start: '08:00', end: '12:00' }];
    expect(employmentPayload({ ...base, contract_type: 'permanent', work_hours: hours }, 'front_desk')).toMatchObject({ contract_type: 'permanent', work_hours: hours });
    expect(() => employmentPayload({ ...base, work_hours: [...hours, { weekday: 1, start: '11:00', end: '13:00' }] }, 'front_desk')).toThrow('work_hours');
  });
  it('builds the public picture URL', () => {
    expect(avatarUrl(null)).toBeNull();
    expect(avatarUrl('abc/x y.jpg')).toMatch(/\/storage\/v1\/object\/public\/avatars\/abc\/x%20y\.jpg$/);
  });
});

describe('staff file absences', () => {
  const s = (status: string, substitute_name: string | null) => ({ id: status + substitute_name, date: '2026-12-15', start_time: '13:00', end_time: '15:00', status, class_name: 'A2', substitute_name });
  it('splits the sessions of an absence into covered, cancelled and open', () => {
    expect(absenceCover({ sessions: [s('held', 'Prof. B'), s('cancelled', null), s('scheduled', null), s('scheduled', null)] })).toEqual({ total: 4, covered: 1, cancelled: 1, open: 2 });
    expect(absenceCover({ sessions: [] })).toEqual({ total: 0, covered: 0, cancelled: 0, open: 0 });
  });
});
