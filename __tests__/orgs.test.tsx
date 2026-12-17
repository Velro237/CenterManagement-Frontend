import { branchMembershipId, growthPct, personValid, shareOf } from '@/api/orgs';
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
    expect(notificationText(i18n.t.bind(i18n), 'branch_manager', { centre_name: 'Sprachschule Akwa' })).toBe('Sie leiten jetzt die Filiale Sprachschule Akwa.');
  });
});
