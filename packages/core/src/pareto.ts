import type { EvmRow, ScheduleRow } from './explain';

/**
 * Pareto view of the tasks pulling cost or schedule down ("the vital few").
 *
 * Method (the standard Pareto chart steps from published quality-tool guides): sort the contributors from largest to smallest,
 * add up the shortfall, give each its share of the total, and keep a running (cumulative) share down the list.
 * Here a contributor is a task with a negative variance (cost: earned value - actual hours; schedule: earned value - planned value).
 * Tasks that are ahead are not contributors and are never netted against the others (same rule as "What is pulling it down?").
 *
 * The cut-off is a judgement, so it is never defaulted: with no cut-off entered nothing is called "the vital few".
 * With a cut-off of P percent, the vital few are the fewest top-ranked tasks whose running total reaches P percent of the shortfall.
 * The running total is added in hours first and divided once (not a sum of rounded percentages).
 */
export interface ParetoItem {
  /** Position in the task list (same order as the rows). */
  index: number;
  id: string;
  /** Hours behind or over (positive number). */
  hours: number;
  /** Part (0-1) of the total shortfall. */
  share: number;
  /** Running part (0-1) of the total shortfall, this task included. */
  cumulative: number;
}
export interface ParetoResult {
  /** Every task with a negative variance, largest first (ties keep list order). */
  items: ParetoItem[];
  /** Sum of all negative variances, in hours. */
  shortfall: number;
  /** The cut-off used (percent), or null when none or an unusable one was entered. */
  cutoff: number | null;
  /** Number of top-ranked tasks that reach the cut-off, or null with no cut-off or no shortfall. */
  vitalCount: number | null;
  /** Their running share (0-1), or null. */
  vitalShare: number | null;
}

/** A cut-off is a percent above 0 and up to 100. Anything else is treated as not entered. */
export function usableCutoff(percent: number | null | undefined): number | null {
  return typeof percent === 'number' && Number.isFinite(percent) && percent > 0 && percent <= 100 ? percent : null;
}

export function paretoFromVariances(vars: { index: number; id: string; v: number }[], cutoffPercent: number | null): ParetoResult {
  const neg = vars.filter((x) => x.v < -1e-12).sort((a, b) => a.v - b.v || a.index - b.index);
  const shortfall = neg.reduce((a, x) => a - x.v, 0);
  const cutoff = usableCutoff(cutoffPercent);
  let running = 0;
  let vitalCount: number | null = null;
  const items: ParetoItem[] = neg.map((x, i) => {
    running += -x.v;
    const cumulative = shortfall > 0 ? running / shortfall : 0;
    // Reached when running hours / shortfall >= cutoff / 100, compared without dividing, with a tiny tolerance for decimal sums.
    if (cutoff !== null && vitalCount === null && running * 100 >= cutoff * shortfall - 1e-9) vitalCount = i + 1;
    return { index: x.index, id: x.id, hours: -x.v, share: shortfall > 0 ? -x.v / shortfall : 0, cumulative };
  });
  const vc = cutoff !== null && shortfall > 0 ? vitalCount : null;
  return { items, shortfall, cutoff, vitalCount: vc, vitalShare: vc === null ? null : (items[vc - 1] as ParetoItem).cumulative };
}

export function costPareto(rows: EvmRow[], cutoffPercent: number | null): ParetoResult {
  const vars: { index: number; id: string; v: number }[] = [];
  rows.forEach((r, index) => { if (r.used && r.ev !== null && r.ac !== null) vars.push({ index, id: r.id, v: r.ev - r.ac }); });
  return paretoFromVariances(vars, cutoffPercent);
}

export function schedulePareto(rows: ScheduleRow[], cutoffPercent: number | null): ParetoResult {
  const vars: { index: number; id: string; v: number }[] = [];
  rows.forEach((r, index) => { if (r.used && r.ev !== null && r.pv !== null) vars.push({ index, id: r.id, v: r.ev - r.pv }); });
  return paretoFromVariances(vars, cutoffPercent);
}
