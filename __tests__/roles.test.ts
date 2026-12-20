import { ALL_TABS, canSeeTab, tabLabelKey, tabsForRole, type Role } from '@/navigation/roles';

describe('role-based tabs', () => {
  it('owner sees management tabs but not learning or grading', () => {
    expect(tabsForRole('owner')).toEqual(['home', 'students', 'finance', 'classes', 'exams', 'staff', 'more']);
    expect(canSeeTab('owner', 'learn')).toBe(false);
  });
  it('staff: own side-bar entry for owners on wide screens, under "More" on phones', () => {
    expect(tabsForRole('owner', null, true)).toContain('staff');
    expect(tabsForRole('owner', null, false)).toEqual(['home', 'students', 'finance', 'classes', 'exams', 'more']);
    (['front_desk', 'teacher', 'student', 'tutor', 'parent', 'director_viewer', 'super_admin'] as Role[]).forEach((r) =>
      expect(tabsForRole(r)).not.toContain('staff'),
    );
  });
  it('teacher never sees finance or students list', () => {
    expect(canSeeTab('teacher', 'finance')).toBe(false);
    expect(canSeeTab('teacher', 'students')).toBe(false);
    expect(canSeeTab('teacher', 'grading')).toBe(true);
  });
  it('student sees learning and exams only', () => {
    expect(tabsForRole('student')).toEqual(['home', 'learn', 'exercises', 'exams', 'more']);
  });
  it('super admin sees admin', () => {
    expect(canSeeTab('super_admin', 'admin')).toBe(true);
    expect(canSeeTab('super_admin', 'finance')).toBe(false);
  });
  it('no role sees nothing', () => {
    expect(tabsForRole(null)).toEqual([]);
  });
  it('every role has home and more, and tabs exist', () => {
    (['super_admin', 'owner', 'front_desk', 'teacher', 'student', 'parent'] as Role[]).forEach((r) => {
      const tabs = tabsForRole(r);
      expect(tabs).toContain('home');
      expect(tabs).toContain('more');
      tabs.forEach((tab) => expect(ALL_TABS).toContain(tab));
    });
  });
  it('front desk sees "payments" label for finance', () => {
    expect(tabLabelKey('front_desk', 'finance')).toBe('tabs.payments');
    expect(tabLabelKey('owner', 'finance')).toBe('tabs.finance');
  });
});
