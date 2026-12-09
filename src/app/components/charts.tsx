'use client';
// Small hand-drawn SVG charts for the Stats page.
// Colors: wins #1f9e7a and losses #ef4f5a were checked for color blindness on the card
// surface (dataviz validator, deutan ΔE 8.1); wins also sit above the line and losses below.
import { useRef, useState } from 'react';
import { useResizeObserver } from 'usehooks-ts';

const WIN = '#1f9e7a';
const LOSS = '#ef4f5a';
const LINE = '#4f8cff';
const GRID = '#263049';
const TEXT = '#8b93a9';

function useWidth() {
  const ref = useRef<HTMLDivElement>(null!);
  const { width = 0 } = useResizeObserver({ ref, box: 'border-box' });
  return [ref, width] as const;
}

function Tooltip({ x, children }: { x: number; children: React.ReactNode }) {
  return (
    <div
      className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-border bg-bg px-2.5 py-1.5 text-xs shadow-lg whitespace-nowrap"
      style={{ left: x }}
    >
      {children}
    </div>
  );
}

// --- Rolling win rate --------------------------------------------------------------------

export function FormChart({
  points,
  average,
  window,
}: {
  points: { at: string; rate: number; games: number }[];
  average: number;
  window: number;
}) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const height = 180;
  const pad = { top: 12, right: 40, bottom: 22, left: 34 };
  const w = Math.max(0, width - pad.left - pad.right);
  const h = height - pad.top - pad.bottom;
  const x = (i: number) => pad.left + (points.length > 1 ? (i / (points.length - 1)) * w : w / 2);
  const y = (rate: number) => pad.top + h - (rate / 100) * h;
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.rate)}`).join('');
  const last = points.at(-1);

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - box.left - pad.left) / Math.max(1, w)) * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  };

  return (
    <div ref={ref} className="relative">
      {width > 0 && points.length > 0 && (
        <svg
          width={width}
          height={height}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label={`Win rate over your last ${window} games, now ${last?.rate}%`}
        >
          {[0, 50, 100].map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={pad.left + w} y1={y(t)} y2={y(t)} stroke={GRID} />
              <text x={pad.left - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill={TEXT}>
                {t}%
              </text>
            </g>
          ))}
          {/* your average over the period */}
          <line
            x1={pad.left}
            x2={pad.left + w}
            y1={y(average)}
            y2={y(average)}
            stroke={TEXT}
            strokeOpacity={0.6}
          />
          <text x={pad.left + w + 4} y={y(average) + 4} fontSize={11} fill={TEXT}>
            avg
          </text>
          <path d={path} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {last && (
            <>
              <circle cx={x(points.length - 1)} cy={y(last.rate)} r={4} fill={LINE} stroke="#121829" strokeWidth={2} />
              <text x={x(points.length - 1) + 8} y={y(last.rate) - 6} fontSize={12} fill="#e8ebf3" fontWeight={600}>
                {last.rate}%
              </text>
            </>
          )}
          <text x={pad.left} y={height - 4} fontSize={11} fill={TEXT}>
            {new Date(points[0].at).toLocaleDateString()}
          </text>
          <text x={pad.left + w} y={height - 4} fontSize={11} fill={TEXT} textAnchor="end">
            {new Date(last!.at).toLocaleDateString()}
          </text>
          {hover != null && (
            <>
              <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + h} stroke={TEXT} />
              <circle cx={x(hover)} cy={y(points[hover].rate)} r={4} fill={LINE} stroke="#121829" strokeWidth={2} />
            </>
          )}
        </svg>
      )}
      {hover != null && (
        <Tooltip x={x(hover)}>
          <span className="font-semibold">{points[hover].rate}%</span>{' '}
          <span className="text-muted">
            over {points[hover].games} games · {new Date(points[hover].at).toLocaleDateString()}
          </span>
        </Tooltip>
      )}
    </div>
  );
}

// --- Games per day: wins up, losses down ----------------------------------------------------

export function DailyChart({ days }: { days: { day: string; wins: number; losses: number; games: number }[] }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const height = 150;
  const pad = { top: 8, bottom: 20, left: 4, right: 4 };
  const max = Math.max(1, ...days.flatMap((d) => [d.wins, d.losses]));
  const half = (height - pad.top - pad.bottom) / 2;
  const mid = pad.top + half;
  const slot = (width - pad.left - pad.right) / Math.max(1, days.length);
  const bar = Math.min(24, Math.max(2, slot - 2)); // thin, with a 2px gap
  const len = (n: number) => (n / max) * (half - 2);

  // a bar with a 4px rounded end away from the middle line
  const column = (cx: number, n: number, up: boolean, color: string) => {
    if (!n) return null;
    const l = len(n);
    const r = Math.min(4, bar / 2, l);
    const x0 = cx - bar / 2;
    const d = up
      ? `M${x0},${mid - 1} V${mid - 1 - l + r} Q${x0},${mid - 1 - l} ${x0 + r},${mid - 1 - l} H${x0 + bar - r} Q${x0 + bar},${mid - 1 - l} ${x0 + bar},${mid - 1 - l + r} V${mid - 1} Z`
      : `M${x0},${mid + 1} V${mid + 1 + l - r} Q${x0},${mid + 1 + l} ${x0 + r},${mid + 1 + l} H${x0 + bar - r} Q${x0 + bar},${mid + 1 + l} ${x0 + bar},${mid + 1 + l - r} V${mid + 1} Z`;
    return <path d={d} fill={color} />;
  };

  return (
    <div ref={ref} className="relative">
      <div className="mb-2 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: WIN }} /> Wins (up)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: LOSS }} /> Losses (down)
        </span>
      </div>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Wins and losses per day">
          <line x1={pad.left} x2={width - pad.right} y1={mid} y2={mid} stroke={GRID} />
          {days.map((d, i) => {
            const cx = pad.left + slot * i + slot / 2;
            return (
              <g
                key={d.day}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                opacity={hover == null || hover === i ? 1 : 0.55}
              >
                {/* hit area: the whole slot, bigger than the bars */}
                <rect x={cx - slot / 2} y={0} width={slot} height={height} fill="transparent" />
                {column(cx, d.wins, true, WIN)}
                {column(cx, d.losses, false, LOSS)}
              </g>
            );
          })}
          {days.length > 0 && (
            <>
              <text x={pad.left} y={height - 4} fontSize={11} fill={TEXT}>
                {new Date(days[0].day).toLocaleDateString()}
              </text>
              <text x={width - pad.right} y={height - 4} fontSize={11} fill={TEXT} textAnchor="end">
                {new Date(days.at(-1)!.day).toLocaleDateString()}
              </text>
            </>
          )}
        </svg>
      )}
      {hover != null && (
        <Tooltip x={pad.left + slot * hover + slot / 2}>
          <span className="font-semibold">
            {days[hover].wins}W {days[hover].losses}L
          </span>{' '}
          <span className="text-muted">{new Date(days[hover].day).toLocaleDateString()}</span>
        </Tooltip>
      )}
    </div>
  );
}

// --- A win rate with its uncertainty, for table rows ------------------------------------

export function RateRange({
  rate,
  low,
  high,
  average,
  enough,
}: {
  rate: number;
  low: number;
  high: number;
  average: number;
  enough: boolean;
}) {
  return (
    <div
      className={`relative h-4 w-28 ${enough ? '' : 'opacity-40'}`}
      title={`${rate}%, likely between ${low}% and ${high}%`}
    >
      <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
      {/* your average, for comparison */}
      <div className="absolute top-0.5 bottom-0.5 w-px bg-muted/60" style={{ left: `${average}%` }} />
      <div
        className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-primary/35"
        style={{ left: `${low}%`, width: `${Math.max(1, high - low)}%` }}
      />
      <div
        className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-2 ring-surface"
        style={{ left: `${rate}%` }}
      />
    </div>
  );
}
