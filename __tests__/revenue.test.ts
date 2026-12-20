import { changePct } from '@/api/finance';

describe('changePct', () => {
  it('compares with the previous period', () => {
    expect(changePct(150, 100)).toBe(50);
    expect(changePct(75, 100)).toBe(-25);
    expect(changePct(100, 300)).toBe(-66.7);
  });
  it('returns null without a previous value', () => {
    expect(changePct(100, 0)).toBeNull();
  });
});
