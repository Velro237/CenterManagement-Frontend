import { hourRange, layoutDay } from '@/features/planning/WeekGrid';

describe('week table', () => {
  it('shows 08–18 at least and widens to the earliest start and latest end', () => {
    expect(hourRange([])).toEqual({ from: 8, to: 18 });
    expect(hourRange([{ start: '07:30', end: '09:00' }, { start: '17:30', end: '19:30' }])).toEqual({ from: 7, to: 20 });
  });

  it('puts overlapping sessions side by side and keeps the others full width', () => {
    const out = layoutDay([
      { id: 'a', start: '08:00', end: '10:00' },
      { id: 'b', start: '09:00', end: '11:00' },
      { id: 'c', start: '10:00', end: '12:00' },
      { id: 'd', start: '13:00', end: '15:00' },
    ]);
    const by = Object.fromEntries(out.map((o) => [o.item.id, o]));
    expect(by.a).toMatchObject({ lane: 0, lanes: 2 });
    expect(by.b).toMatchObject({ lane: 1, lanes: 2 });
    expect(by.c).toMatchObject({ lane: 0, lanes: 2 });
    expect(by.d).toMatchObject({ lane: 0, lanes: 1 });
  });
});
