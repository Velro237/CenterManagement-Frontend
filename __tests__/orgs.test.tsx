import { newBranchValid, branchAlerts, type BranchKpis, branchMembershipId, extremes, growthPct, personValid, shareOf, sortBranches } from '@/api/orgs';
import { notificationText } from '@/features/common/notificationText';
import i18n from '@/i18n';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

describe('organisation helpers', () => {
  it('computes growth against the previous month', () => {
    expect(growthPct(150, 100)).toBe(50);
    expect(growthPct(50, 100)).toBe(-50);
    expect(growthPct(100, 0)).toBeNull();
  });

  it('computes the share of a branch', () => {
    expect(shareOf(25, 100)).toBe(25);
    expect(shareOf(1, 3)).toBe(33);
    expect(shareOf(10, 0)).toBe(0);
  });

  it('finds the membership to switch to a branch (own owner role or the organisation entry)', () => {
    const ms = [
      { id: 'm1', role: 'teacher', centre_id: 'c1' },
      { id: 'org:c1', role: 'owner', centre_id: 'c1' },
      { id: 'm2', role: 'owner', centre_id: 'c2' },
    ];
    expect(branchMembershipId(ms, 'c1')).toBe('org:c1');
    expect(branchMembershipId(ms, 'c2')).toBe('m2');
    expect(branchMembershipId(ms, 'c3')).toBeNull();
  });

  it('requires a name and a phone or email', () => {
    expect(personValid({ full_name: 'Ana', phone: '', email: '' })).toBe(false);
    expect(personValid({ full_name: 'A', phone: '690000000' })).toBe(false);
    expect(personValid({ full_name: 'Ana', email: 'a@b.cm' })).toBe(true);
  });

  it('describes the branch manager notification', async () => {
    await i18n.changeLanguage('de');
    expect(
      notificationText(i18n.t.bind(i18n), 'branch_manager', {
        centre_name: 'Sprachschule Akwa',
      }),
    ).toBe('Sie leiten jetzt die Filiale Sprachschule Akwa.');
  });

  const br = (p: Partial<BranchKpis>): BranchKpis => ({
    id: p.name ?? 'x',
    name: 'x',
    city: 'Douala',
    status: 'active',
    active_students: 100,
    active_classes: 5,
    teachers: 3,
    new_enrolments_month: 0,
    income_month: 1000,
    income_prev_month: 1000,
    unpaid_total: 0,
    overdue_total: 0,
    overdue_students: 0,
    attendance_rate_30d: 90,
    pass_rate: 80,
    managers: [
      {
        membership_id: 'm',
        name: 'M',
        phone: null,
        email: null,
        has_account: true,
      },
    ],
    ...p,
  });

  it('sorts branches best first, missing values last', () => {
    const rows = sortBranches([br({ name: 'A', pass_rate: null }), br({ name: 'B', pass_rate: 70 }), br({ name: 'C', pass_rate: 90 })], 'pass_rate');
    expect(rows.map((r) => r.name)).toEqual(['C', 'B', 'A']);
  });

  it('finds best and worst only when there is something to compare', () => {
    expect(extremes([3, null, 7])).toEqual({ max: 7, min: 3 });
    expect(extremes([5, 5])).toBeNull();
    expect(extremes([5, null])).toBeNull();
  });

  it('points to branches that need a look', () => {
    const alerts = branchAlerts([
      br({ name: 'Ok' }),
      br({ name: 'Drop', income_month: 700, income_prev_month: 1000 }),
      br({ name: 'Debt', overdue_students: 30 }),
      br({
        name: 'Absent',
        attendance_rate_30d: 60,
        pass_rate: 50,
        managers: [],
      }),
      br({ name: 'Closed', status: 'suspended', managers: [] }),
    ]);
    expect(alerts).toEqual([
      { kind: 'income_drop', branch: 'Drop', pct: -30 },
      { kind: 'overdue_high', branch: 'Debt', pct: 30 },
      { kind: 'attendance_low', branch: 'Absent', pct: 60 },
      { kind: 'pass_low', branch: 'Absent', pct: 50 },
      { kind: 'no_manager', branch: 'Absent' },
    ]);
  });

  it('checks a new branch', () => {
    expect(newBranchValid({ name: 'Filiale Garoua', city: 'Garoua' })).toBe(true);
    expect(newBranchValid({ name: 'F', city: 'Garoua' })).toBe(false);
    expect(newBranchValid({ name: 'Filiale', city: ' ' })).toBe(false);
    expect(newBranchValid({ name: 'Filiale', city: 'Garoua', manager: { full_name: '', phone: '' } })).toBe(true);
    expect(newBranchValid({ name: 'Filiale', city: 'Garoua', manager: { full_name: 'Ana Mbe', phone: '' } })).toBe(false);
    expect(newBranchValid({ name: 'Filiale', city: 'Garoua', manager: { full_name: 'Ana Mbe', phone: '690000000' } })).toBe(true);
  });
});
