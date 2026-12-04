import { describe, expect, it } from 'vitest';
import { costPareto, paretoFromVariances, schedulePareto, usableCutoff, type EvmRow, type ScheduleRow } from '../src';

const V = (id: string, v: number, index = 0) => ({ index, id, v });

describe('pareto: hand-worked', () => {
  // Overruns (hours): A 40, B 30, C 15, D 10, E 5  -> total 100. Running: 40, 70, 85, 95, 100.
  // One task ahead (+25) is not a contributor and is not netted off.
  const vars = [V('E', -5, 0), V('A', -40, 1), V('Ahead', 25, 2), V('C', -15, 3), V('B', -30, 4), V('D', -10, 5)];
  it('sorts largest first, shares and running shares from hours (add first, divide once)', () => {
    const r = paretoFromVariances(vars, null);
    expect(r.items.map((x) => x.id)).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(r.shortfall).toBeCloseTo(100, 10);
    expect(r.items.map((x) => x.share)).toEqual([0.4, 0.3, 0.15, 0.1, 0.05].map((x) => expect.closeTo(x, 10)));
    expect(r.items.map((x) => x.cumulative)).toEqual([0.4, 0.7, 0.85, 0.95, 1].map((x) => expect.closeTo(x, 10)));
    expect(r.items[4]!.cumulative).toBeCloseTo(1, 12);
  });
  it('no cut-off entered: nothing is called the vital few', () => {
    const r = paretoFromVariances(vars, null);
    expect(r.cutoff).toBeNull(); expect(r.vitalCount).toBeNull(); expect(r.vitalShare).toBeNull();
  });
  it('cut-off 70: A and B reach 70% exactly, so 2 tasks', () => {
    const r = paretoFromVariances(vars, 70);
    expect(r.vitalCount).toBe(2); expect(r.vitalShare).toBeCloseTo(0.7, 10);
  });
  it('cut-off 71: needs 3 tasks (85%); cut-off 100: all 5; cut-off 40: just 1', () => {
    expect(paretoFromVariances(vars, 71).vitalCount).toBe(3);
    expect(paretoFromVariances(vars, 100).vitalCount).toBe(5);
    expect(paretoFromVariances(vars, 40).vitalCount).toBe(1);
  });
  it('unusable cut-offs (0, negative, over 100, NaN) count as not entered', () => {
    for (const c of [0, -5, 101, Number.NaN, null, undefined]) expect(usableCutoff(c as number | null)).toBeNull();
    expect(paretoFromVariances(vars, 0).vitalCount).toBeNull();
    expect(usableCutoff(100)).toBe(100);
  });
  it('ties keep list order; decimals do not lose a task to rounding', () => {
    const r = paretoFromVariances([V('X', -0.1, 0), V('Y', -0.1, 1), V('Z', -0.1, 2)], null);
    expect(r.items.map((x) => x.id)).toEqual(['X', 'Y', 'Z']);
    // three equal parts: 2 of 3 reach 66.67%, so a 66.6667 cut-off needs 2, and 66.7 needs 3
    expect(paretoFromVariances([V('X', -0.1, 0), V('Y', -0.1, 1), V('Z', -0.1, 2)], 66.6666).vitalCount).toBe(2);
    expect(paretoFromVariances([V('X', -0.1, 0), V('Y', -0.1, 1), V('Z', -0.1, 2)], 66.7).vitalCount).toBe(3);
  });
  it('nothing behind: empty, shortfall 0, no vital few even with a cut-off', () => {
    const r = paretoFromVariances([V('A', 5), V('B', 0)], 80);
    expect(r.items).toEqual([]); expect(r.shortfall).toBe(0); expect(r.vitalCount).toBeNull();
  });
});

describe('pareto from task rows', () => {
  const E = (id: string, ev: number | null, ac: number | null, used = true): EvmRow =>
    ({ id, plannedHours: null, actualHours: ac, percentComplete: null, ev, ac, used, note: '' });
  const S = (id: string, pv: number | null, ev: number | null, used = true): ScheduleRow =>
    ({ id, plannedHours: null, plannedStart: null, plannedFinish: null, percentComplete: null, plannedShare: null, pv, ev, used, note: '' });
  it('cost: variance = EV - AC, unused tasks left out, total equals the drill-down shortfall', () => {
    const r = costPareto([E('A', 10, 30), E('B', 20, 25), E('C', null, null, false), E('D', 50, 40)], 80);
    expect(r.items.map((x) => [x.id, x.hours])).toEqual([['A', 20], ['B', 5]]);
    expect(r.shortfall).toBe(25);
    expect(r.vitalCount).toBe(1); // A is 80% of 25
  });
  it('schedule: variance = EV - PV', () => {
    const r = schedulePareto([S('A', 10, 4), S('B', 8, 7), S('C', null, null, false)], 90);
    expect(r.items.map((x) => [x.id, x.hours])).toEqual([['A', 6], ['B', 1]]);
    expect(r.vitalCount).toBe(2); // 6/7 = 85.7% < 90%, so both
  });
});
