import { useState } from 'react';
import { costPareto, roundHalfUp, schedulePareto, type ParetoResult } from '@spashta/core';
import { ChartTable, Frame, H, L, PH, PW, R, T } from './charts';
import type { SharedData } from './shared';

const MAX_BARS = 15;
const pct = (x: number) => `${roundHalfUp(x * 100, 1)}%`;
const h1 = (n: number) => `${roundHalfUp(n, 1)} h`;
const short = (s: string) => (s.length > 7 ? `${s.slice(0, 6)}…` : s);

/** Reads a typed percent ("80", "72,5"); blank or not a number means no cut-off. */
export function readCutoff(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function ParetoChart({ title, r, names, what }: { title: string; r: ParetoResult; names: string[]; what: string }) {
  const shown = r.items.slice(0, MAX_BARS);
  const n = shown.length;
  const band = PW / n;
  const bw = Math.min(band * 0.6, 40);
  const cx = (i: number) => L + band * i + band / 2;
  const y = (share: number) => T + PH - share * PH; // axis is 0-100 % of the shortfall
  const line = shown.map((x, i) => `${i === 0 ? 'M' : 'L'}${cx(i).toFixed(1)},${y(x.cumulative).toFixed(1)}`).join(' ');
  const vital = r.vitalCount ?? 0;
  const desc = `${r.items.length} tasks ${what}, adding up to ${h1(r.shortfall)}. The largest, ${shown[0]?.id ?? ''}, is ${pct(shown[0]?.share ?? 0)} of it.${r.vitalCount !== null ? ` The first ${r.vitalCount} reach ${pct(r.vitalShare ?? 0)}, past your cut-off of ${r.cutoff}%.` : ''}`;
  return (
    <figure className="viz-root">
      <figcaption><strong>{title}</strong></figcaption>
      <div className="viz-legend" aria-hidden="true">
        <span><i className="sw sw-1" /> Each task's share</span>
        <span><i className="sw sw-3" /> Running total (dashed)</span>
        {r.cutoff !== null && <span>Grey line: your cut-off, {r.cutoff}%</span>}
      </div>
      <Frame title={title} desc={desc} yLabel="% of the shortfall" xLabel="Tasks, largest first" max={100}>
        {shown.map((x, i) => (
          <g key={x.index}>
            <rect className={`viz-bar ${r.vitalCount !== null && i >= vital ? 'rest' : 's1'}`} x={cx(i) - bw / 2} y={y(x.share)} width={bw} height={Math.max(0, T + PH - y(x.share))}>
              <title>{`${x.id}${names[x.index] && names[x.index] !== x.id ? ` ${names[x.index]}` : ''}: ${h1(x.hours)}, ${pct(x.share)} of the shortfall. Running total ${pct(x.cumulative)}.`}</title>
            </rect>
            <text className="viz-tick" x={cx(i)} y={H - 22} textAnchor="middle">{short(x.id)}</text>
          </g>
        ))}
        {r.cutoff !== null && <line className="viz-ref" x1={L} x2={W_END} y1={y(r.cutoff / 100)} y2={y(r.cutoff / 100)} />}
        <path className="viz-line s3" d={line} />
        {shown.map((x, i) => <circle key={x.index} className="viz-dot s3" cx={cx(i)} cy={y(x.cumulative)} r={3}><title>{`Running total ${pct(x.cumulative)} after ${i + 1} task${i === 0 ? '' : 's'}`}</title></circle>)}
      </Frame>
      {r.items.length > MAX_BARS && <p className="note">The chart shows the largest {MAX_BARS} of {r.items.length}; the running total stops short of 100% because the rest are not drawn. The table lists them all.</p>}
      <ChartTable
        caption={`${title}: every task ${what}`}
        head={['Rank', 'Task', 'Hours', 'Share', 'Running total']}
        rows={r.items.map((x, i) => [i + 1, `${x.id}${names[x.index] && names[x.index] !== x.id ? ` ${names[x.index]}` : ''}`, roundHalfUp(x.hours, 1), pct(x.share), pct(x.cumulative)])}
      />
    </figure>
  );
}
const W_END = 640 - R;

function Result({ r, noun, unit }: { r: ParetoResult; noun: string; unit: string }) {
  if (r.items.length === 0) return <p className="note">No task is {unit}, so there is nothing to rank.</p>;
  if (r.cutoff === null) return <p className="note">{r.items.length} task{r.items.length === 1 ? ' is' : 's are'} {unit}, adding up to {h1(r.shortfall)}. Enter a cut-off above to see how few of them make up that share of the {noun}.</p>;
  const k = r.vitalCount as number;
  return <p><strong>The first {k} of {r.items.length} task{r.items.length === 1 ? '' : 's'} {unit}</strong> account for {pct(r.vitalShare as number)} of the {noun} ({h1(r.shortfall)} in all). Your cut-off was {r.cutoff}%.</p>;
}

/** Pareto view: how few tasks make up most of the overrun or delay. The cut-off is entered by the person, never assumed. */
export function ParetoPanel({ shared }: { shared: SharedData }) {
  const [text, setText] = useState('');
  const cutoff = readCutoff(text);
  const names = shared.items.map((i) => i.name);
  const cost = costPareto(shared.evmRows, cutoff);
  const sched = shared.statusDate ? schedulePareto(shared.schedRows, cutoff) : null;
  const bad = text.trim() !== '' && cost.cutoff === null;
  if (cost.items.length === 0 && (sched === null || sched.items.length === 0)) return null;
  return (
    <section aria-labelledby="par-h">
      <h3 id="par-h">How few tasks make up the problem?</h3>
      <p className="note">
        A Pareto view: tasks that are over budget or behind plan, largest first, with a running total. It shows whether a few tasks cause most of the shortfall or whether it is spread thinly.
        Tasks that are ahead are not counted and are not netted off. Chart bars and the running total are shares of the shortfall, so they use one scale.
      </p>
      <div className="form">
        <label>Cut-off, percent of the shortfall (you choose)
          <input type="text" inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} aria-describedby="par-hint" />
        </label>
      </div>
      <p id="par-hint" className="note">
        Leave it blank to see the ranking only. The common rule of thumb says about 80% of the effect comes from about 20% of the causes, but it is a rule of thumb, not a law, so no value is filled in for you.
        {bad ? ' Enter a number above 0 and up to 100.' : ''}
      </p>
      <div className="rulers">
        {cost.items.length > 0 && (
          <div className="panel">
            <h4>Cost: overrun by task</h4>
            <Result r={cost} noun="overrun" unit="over budget" />
            <ParetoChart title="Share of the cost overrun, by task" r={cost} names={names} what="over budget" />
          </div>
        )}
        {sched && sched.items.length > 0 && (
          <div className="panel">
            <h4>Schedule: how far behind, by task</h4>
            <Result r={sched} noun="delay" unit="behind plan" />
            <ParetoChart title="Share of the schedule delay, by task" r={sched} names={names} what="behind plan" />
          </div>
        )}
      </div>
    </section>
  );
}
