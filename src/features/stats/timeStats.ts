import type { AnswerLog } from '../../db/db';
import type { ItemStat } from './analyze';

/* エッジ・コーナーの記録・分析で使う、タイムまわりの集計。タイムは正解のみで数える。 */

export interface PeriodSummary {
  label: string;
  /** 回答数（不正解含む） */
  n: number;
  rate: number | null;
  best: number | null;
  worst: number | null;
  avg: number | null;
  /** 標準偏差 */
  sd: number | null;
  total: number | null;
}

export function summarizePeriod(label: string, logs: AnswerLog[]): PeriodSummary {
  const ms = logs.filter((l) => l.correct).map((l) => l.ms);
  const total = ms.reduce((a, b) => a + b, 0);
  const avg = ms.length ? total / ms.length : null;
  return {
    label,
    n: logs.length,
    rate: logs.length ? ms.length / logs.length : null,
    best: ms.length ? Math.min(...ms) : null,
    worst: ms.length ? Math.max(...ms) : null,
    avg,
    sd: avg === null ? null : Math.sqrt(ms.reduce((a, m) => a + (m - avg) ** 2, 0) / ms.length),
    total: ms.length ? total : null,
  };
}

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(t: number): Date {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** 今日・直近7日・今月・全体 */
export function periodSummaries(logs: AnswerLog[], now: number): PeriodSummary[] {
  const today = startOfDay(now).getTime();
  const month = startOfDay(now);
  month.setDate(1);
  return [
    summarizePeriod('今日', logs.filter((l) => l.at >= today)),
    summarizePeriod('直近7日', logs.filter((l) => l.at >= now - 7 * DAY)),
    summarizePeriod('今月', logs.filter((l) => l.at >= month.getTime())),
    summarizePeriod('全体', logs),
  ];
}

export type TimeUnit = 'day' | 'week' | 'month';

export interface SeriesPoint {
  /** 区間の開始時刻 */
  start: number;
  /** 軸に出す短い表記 */
  label: string;
  /** 吹き出しに出す表記 */
  title: string;
  /** 正解数 */
  n: number;
  avgMs: number | null;
}

/** 区間の開始（i=0 が今の区間、i=1 が1つ前…） */
function bucketStart(now: number, unit: TimeUnit, i: number): Date {
  const d = startOfDay(now);
  if (unit === 'day') d.setDate(d.getDate() - i);
  else if (unit === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7 * i); // 月曜はじまり
  else {
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
  }
  return d;
}

/** 平均タイムの推移（古い順に count 区間） */
export function timeSeries(logs: AnswerLog[], unit: TimeUnit, now: number, count = 20): SeriesPoint[] {
  const starts = Array.from({ length: count + 1 }, (_, k) => bucketStart(now, unit, count - 1 - k));
  // 末尾は「次の区間の開始」= 今の区間の終わり
  const points: SeriesPoint[] = starts.slice(0, count).map((d) => {
    const m = d.getMonth() + 1;
    const md = `${m}/${d.getDate()}`;
    return {
      start: d.getTime(),
      label: unit === 'month' ? `${m}月` : md,
      title:
        unit === 'day' ? md : unit === 'week' ? `${md}の週` : `${d.getFullYear()}年${m}月`,
      n: 0,
      avgMs: null,
    };
  });
  const sums = new Array<number>(count).fill(0);
  const end = starts[count].getTime();
  for (const l of logs) {
    if (!l.correct || l.at < points[0].start || l.at >= end) continue;
    let i = count - 1;
    while (l.at < points[i].start) i--;
    points[i].n++;
    sums[i] += l.ms;
  }
  points.forEach((p, i) => (p.avgMs = p.n ? sums[i] / p.n : null));
  return points;
}

export type Speed = 'fast' | 'mid' | 'slow';

/**
 * 文字ごとの平均タイムを、文字どうしの平均±0.5σで3段階に分ける。
 * 正解の記録がない文字は含めない。
 */
export function speedLevels(items: Iterable<ItemStat>): Map<string, Speed> {
  const timed = [...items].filter((s) => s.ok > 0);
  const out = new Map<string, Speed>();
  if (!timed.length) return out;
  const mean = timed.reduce((a, s) => a + s.avgMs, 0) / timed.length;
  const sd = Math.sqrt(timed.reduce((a, s) => a + (s.avgMs - mean) ** 2, 0) / timed.length);
  for (const s of timed) {
    const z = sd ? (s.avgMs - mean) / sd : 0;
    out.set(s.itemId, z < -0.5 ? 'fast' : z > 0.5 ? 'slow' : 'mid');
  }
  return out;
}

/** 平均タイムワースト5（正解の記録がある文字） */
export function slowest(items: Iterable<ItemStat>, n = 5): ItemStat[] {
  return [...items]
    .filter((s) => s.ok > 0)
    .sort((a, b) => b.avgMs - a.avgMs)
    .slice(0, n);
}

/** 3h 05m のような合計タイム表記 */
export function formatTotal(ms: number | null): string {
  if (ms === null) return '-';
  const min = Math.floor(ms / 60000);
  return `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m`;
}
