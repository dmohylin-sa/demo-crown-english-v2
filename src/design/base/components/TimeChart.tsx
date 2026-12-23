import { useLayoutEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Empty, Skeleton } from 'antd';

// A chart over time (references/ux-layout.md UX30, built to the dataviz method): stacked columns per period
// (kind 'bars', the default: completed and failed orders per hour) or lines (kind 'lines': a rate or a duration).
// No chart package: SVG drawn from the style's tokens, so light, dark, every style and the client palette apply.
// - Marks: columns at most 24 px wide, a 4 px round top and a square base, a 2 px gap between stacked parts;
//   2 px lines with a soft area wash for a single series; hairline solid grid; ticks in round numbers.
// - Colour: by meaning. A status series takes `tone` (success, error, warning, processing, default: the validated
//   --ds-chart-* pair and its neighbours, distinct for colour-blind readers too); other series take `color`
//   (default var(--ds-cat-1), var(--ds-cat-2) ... in order, never cycled).
// - Reading: a legend for two series or more; hover, touch or the arrow keys show one tooltip with every series at
//   that period (values first) and the total; a screen-reader table carries every number.
// - States: `loading` shows a skeleton the size of the chart first, then keeps the last chart at half opacity
//   while it refetches; no data, or only zeros, shows `emptyText` at the same height.
// - Size: it watches its plot box (ResizeObserver) from whenever that box mounts, so a chart that starts as the
//   loading skeleton draws when the data arrives and redraws on every resize; never remount it with a key.
//
//   <TimeChart title="Orders per hour" data={HOURS} height={220}
//     series={[{ key: 'ok', label: 'Succeeded', tone: 'success' }, { key: 'failed', label: 'Failed', tone: 'error' }]} />

export type ChartTone = 'success' | 'error' | 'warning' | 'processing' | 'default' | 'primary';
export type TimeSeries = { key: string; label: string; tone?: ChartTone; color?: string };
/** One period: its axis label ("14:00", "Mon"), the tooltip heading (`title`, "Mon 21 Dec, 14:00") and a value per series key. */
export type TimePoint = { label: string; title?: string; values: Record<string, number> };

const TONE: Record<ChartTone, string> = {
  success: 'var(--ds-chart-good)',
  error: 'var(--ds-chart-bad)',
  warning: 'var(--ds-chart-warn)',
  processing: 'var(--ds-chart-info)',
  default: 'var(--ds-chart-neutral)',
  primary: 'var(--ds-chart-lead, var(--ant-color-primary))', // the brand colour, readable on the card and in a Spotlight
};

type TimeChartProps = {
  data: TimePoint[];
  series: TimeSeries[];
  /** Accessible name and table caption ("Orders per hour, last 24 hours"). */
  title: string;
  kind?: 'bars' | 'lines';
  /** Plot height in px; the axis band and the legend come on top of it. */
  height?: number;
  loading?: boolean;
  emptyText?: ReactNode;
  /** Value format in the tooltip and the table (axis ticks are compacted: 12K). */
  format?: (n: number) => string;
};

const PAD_TOP = 8;
const AXIS_BAND = 26;
const GAP = 2;
const fmt0 = (n: number) => n.toLocaleString();

function niceStep(raw: number): number {
  if (raw <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(raw));
  const f = raw / exp;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * exp;
  return step < 1 ? 1 : step;
}
const tickText = (n: number) => (n >= 10000 ? `${Math.round(n / 100) / 10}K`.replace('.0K', 'K') : n.toLocaleString());

/** A column with a 4 px round top and a square base. */
function topRounded(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.max(0, Math.min(r, w / 2, h));
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

export default function TimeChart({ data, series, title, kind = 'bars', height = 220, loading, emptyText = 'No data in this period', format = fmt0 }: TimeChartProps) {
  // The plot box is a state, not a ref: it mounts after the skeleton, and the observer must follow it.
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  useLayoutEffect(() => {
    if (!box) return;
    const measure = () => setWidth(box.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [box]);

  const colorOf = (s: TimeSeries, i: number) => s.color ?? (s.tone ? TONE[s.tone] : `var(--ds-cat-${(i % 8) + 1})`);
  const stacked = kind === 'bars';
  const totals = data.map((d) => series.reduce((sum, s) => sum + (d.values[s.key] ?? 0), 0));
  const peak = stacked ? Math.max(0, ...totals) : Math.max(0, ...data.flatMap((d) => series.map((s) => d.values[s.key] ?? 0)));
  const empty = data.length === 0 || peak === 0;
  const legend = series.length > 1;
  const total = (height ?? 220) + AXIS_BAND;

  if (loading && !data.length) {
    return (
      <div className="time-chart is-loading" style={{ height: total + (legend ? 30 : 0) }} aria-busy="true" aria-label={`${title}: loading`}>
        <Skeleton active title={false} paragraph={{ rows: 5 }} />
      </div>
    );
  }

  // ---- scales ----
  const step = niceStep(peak / 4);
  const top = Math.max(step, Math.ceil(peak / step) * step);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const left = Math.max(...ticks.map((t) => tickText(t).length)) * 7 + 12;
  const plotW = Math.max(0, width - left - 8);
  const plotH = height;
  const slot = data.length ? plotW / data.length : 0;
  const barW = Math.max(3, Math.min(24, slot * 0.62));
  const y = (v: number) => PAD_TOP + plotH - (v / top) * plotH;
  const cx = (i: number) => left + slot * i + slot / 2;
  const labelW = Math.max(...data.map((d) => d.label.length), 1) * 6.6 + 10;
  const every = Math.max(1, Math.ceil(labelW / Math.max(slot, 1)));

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!data.length) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const d = e.key === 'ArrowRight' ? 1 : -1;
      setActive((a) => Math.min(data.length - 1, Math.max(0, (a ?? (d > 0 ? -1 : data.length)) + d)));
    } else if (e.key === 'Escape') setActive(null);
  };

  // The tooltip sits beside the period, never over its marks: right of it, or left when it would run off the chart.
  const TIP_W = 200;
  const tipLeft = active === null ? 0 : cx(active) + 16 + TIP_W <= width ? cx(active) + 16 : Math.max(0, cx(active) - 16 - TIP_W);
  const point = active === null ? null : data[active];

  return (
    <div className={`time-chart${loading ? ' is-refetching' : ''}`}>
      {legend ? (
        <ul className="time-chart-legend" aria-hidden="true">
          {series.map((s, i) => (
            <li key={s.key}>
              <span className={kind === 'bars' ? 'time-chart-swatch' : 'time-chart-key'} style={{ background: colorOf(s, i) }} />
              {s.label}
            </li>
          ))}
        </ul>
      ) : null}
      <div
        ref={setBox}
        className="time-chart-plot"
        style={{ height: total }}
        tabIndex={empty ? undefined : 0}
        role="group"
        aria-label={`${title}. Arrow keys read each period.`}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
      >
        {empty ? (
          <div className="time-chart-empty">
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} />
          </div>
        ) : width > 0 ? (
          <svg width={width} height={total} aria-hidden="true" className="time-chart-svg">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={left} x2={width - 8} y1={y(t)} y2={y(t)} className={t === 0 ? 'time-chart-base' : 'time-chart-grid'} />
                <text x={left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="time-chart-tick">
                  {tickText(t)}
                </text>
              </g>
            ))}
            {data.map((d, i) =>
              i % every === 0 ? (
                <text key={`x${i}`} x={cx(i)} y={PAD_TOP + plotH + 18} textAnchor="middle" className="time-chart-tick">
                  {d.label}
                </text>
              ) : null,
            )}
            {kind === 'bars'
              ? data.map((d, i) => {
                  let base = PAD_TOP + plotH;
                  const parts = series
                    .map((s, si) => ({ s, si, v: d.values[s.key] ?? 0 }))
                    .filter((p) => p.v > 0)
                    .map((p) => ({ ...p, h: Math.max(2, (p.v / top) * plotH) }));
                  return (
                    <g key={`b${i}`} className={active !== null && active !== i ? 'is-dim' : undefined}>
                      {parts.map((p, pi) => {
                        const gap = pi > 0 ? GAP : 0;
                        const h = Math.max(1, p.h - gap);
                        const yTop = base - gap - h;
                        base = yTop;
                        const x = cx(i) - barW / 2;
                        return pi === parts.length - 1 ? (
                          <path key={p.s.key} d={topRounded(x, yTop, barW, h, 4)} style={{ fill: colorOf(p.s, p.si) }} />
                        ) : (
                          <rect key={p.s.key} x={x} y={yTop} width={barW} height={h} style={{ fill: colorOf(p.s, p.si) }} />
                        );
                      })}
                    </g>
                  );
                })
              : series.map((s, si) => {
                  const pts = data.map((d, i) => `${cx(i)},${y(d.values[s.key] ?? 0)}`);
                  const last = data.length - 1;
                  return (
                    <g key={s.key}>
                      {series.length === 1 ? (
                        <path d={`M${cx(0)},${y(0)}L${pts.join('L')}L${cx(last)},${y(0)}Z`} style={{ fill: colorOf(s, si) }} className="time-chart-area" />
                      ) : null}
                      <polyline points={pts.join(' ')} className="time-chart-line" style={{ stroke: colorOf(s, si) }} />
                      <circle cx={cx(last)} cy={y(data[last].values[s.key] ?? 0)} r={4} className="time-chart-dot" style={{ fill: colorOf(s, si) }} />
                      {active !== null ? (
                        <circle cx={cx(active)} cy={y(data[active].values[s.key] ?? 0)} r={4} className="time-chart-dot" style={{ fill: colorOf(s, si) }} />
                      ) : null}
                    </g>
                  );
                })}
            {kind === 'lines' && active !== null ? <line x1={cx(active)} x2={cx(active)} y1={PAD_TOP} y2={PAD_TOP + plotH} className="time-chart-cross" /> : null}
            {data.map((_, i) => (
              <rect key={`h${i}`} x={left + slot * i} y={PAD_TOP} width={slot} height={plotH} className="time-chart-hit" onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)} />
            ))}
          </svg>
        ) : null}
        {point && active !== null ? (
          <div className="time-chart-tip" style={{ left: tipLeft }} role="status">
            <div className="time-chart-tip-head">{point.title ?? point.label}</div>
            {series.map((s, si) => (
              <div className="time-chart-tip-row" key={s.key}>
                <span className="time-chart-key" style={{ background: colorOf(s, si) }} />
                <strong>{format(point.values[s.key] ?? 0)}</strong>
                <span>{s.label}</span>
              </div>
            ))}
            {stacked && series.length > 1 ? (
              <div className="time-chart-tip-row is-total">
                <span className="time-chart-key" />
                <strong>{format(totals[active])}</strong>
                <span>Total</span>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      <table className="time-chart-table">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            {series.map((s) => (
              <th scope="col" key={s.key}>
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((d, i) => (
            <tr key={i}>
              <th scope="row">{d.title ?? d.label}</th>
              {series.map((s) => (
                <td key={s.key}>{format(d.values[s.key] ?? 0)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
