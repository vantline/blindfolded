import { useState } from 'react';
import type { SeriesPoint } from './timeStats';

const W = 340;
const H = 150;
const PAD = { l: 30, r: 8, t: 10, b: 20 };

/** 目盛りの上限（秒）を切りのいい値に */
function niceMax(sec: number): number {
  for (const s of [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 45, 60, 90, 120]) if (sec <= s) return s;
  return Math.ceil(sec / 60) * 60;
}

/** 平均タイムの推移（折れ線）。点をタップすると値を出す */
export default function TimeChart({ points }: { points: SeriesPoint[] }) {
  const last = points.map((p) => p.avgMs !== null).lastIndexOf(true);
  const [sel, setSel] = useState<number | null>(null);
  const active = sel ?? (last >= 0 ? last : null);

  const top = niceMax(Math.max(1, ...points.map((p) => (p.avgMs ?? 0) / 1000)));
  const ticks = [0, top / 2, top];
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const step = iw / points.length;
  const x = (i: number) => PAD.l + step * (i + 0.5);
  const y = (ms: number) => PAD.t + ih - (ms / 1000 / top) * ih;

  // 記録のない区間で線を切る
  const segments: string[] = [];
  let cur: string[] = [];
  points.forEach((p, i) => {
    if (p.avgMs === null) {
      if (cur.length) segments.push(cur.join(' '));
      cur = [];
    } else cur.push(`${x(i)},${y(p.avgMs)}`);
  });
  if (cur.length) segments.push(cur.join(' '));

  const a = active === null ? null : points[active];

  return (
    <div className="time-chart">
      <p className="time-chart-readout" aria-live="polite">
        {a ? (
          <>
            {a.title}：{a.avgMs === null ? '記録なし' : <b>{(a.avgMs / 1000).toFixed(2)}秒</b>}
            {a.n > 0 && <span className="sub">（正解{a.n}回）</span>}
          </>
        ) : (
          '記録なし'
        )}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="平均タイムの推移">
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid" x1={PAD.l} x2={W - PAD.r} y1={y(t * 1000)} y2={y(t * 1000)} />
            <text className="axis" x={PAD.l - 4} y={y(t * 1000) + 3} textAnchor="end">
              {t === top ? `${t}秒` : t}
            </text>
          </g>
        ))}
        {points.map((p, i) =>
          i % 5 === 4 || i === 0 ? (
            <text key={p.start} className="axis" x={x(i)} y={H - 6} textAnchor="middle">
              {p.label}
            </text>
          ) : null,
        )}
        {active !== null && <line className="cursor" x1={x(active)} x2={x(active)} y1={PAD.t} y2={PAD.t + ih} />}
        {segments.map((s) => (
          <polyline key={s} className="line" points={s} />
        ))}
        {points.map((p, i) =>
          p.avgMs === null ? null : (
            <circle key={p.start} className={`dot ${i === active ? 'on' : ''}`} cx={x(i)} cy={y(p.avgMs)} r={i === active ? 5 : 3.5} />
          ),
        )}
        {points.map((p, i) => (
          <rect
            key={p.start}
            className="hit"
            x={x(i) - step / 2}
            y={0}
            width={step}
            height={H}
            onClick={() => setSel(i)}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setSel(i)}
          />
        ))}
      </svg>
    </div>
  );
}
