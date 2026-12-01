import type { AnswerLog } from '../../db/db';

export interface ItemStat {
  itemId: string;
  n: number;
  ok: number;
  /** 正解時の平均時間 (ms)。正解がなければ 0 */
  avgMs: number;
}

export interface PeriodStat {
  label: string;
  n: number;
  rate: number | null;
  avgMs: number | null;
}

export const TIME_BUCKETS = [
  { label: '〜1秒', max: 1000 },
  { label: '1〜2秒', max: 2000 },
  { label: '2〜3秒', max: 3000 },
  { label: '3〜5秒', max: 5000 },
  { label: '5秒〜', max: Infinity },
];

function summarize(label: string, logs: AnswerLog[]): PeriodStat {
  const ok = logs.filter((l) => l.correct);
  return {
    label,
    n: logs.length,
    rate: logs.length ? ok.length / logs.length : null,
    avgMs: ok.length ? ok.reduce((a, l) => a + l.ms, 0) / ok.length : null,
  };
}

export function analyze(logs: AnswerLog[], now: number, todayKey: string) {
  const byItem = new Map<string, ItemStat>();
  for (const l of logs) {
    const s = byItem.get(l.itemId) ?? { itemId: l.itemId, n: 0, ok: 0, avgMs: 0 };
    s.n++;
    if (l.correct) {
      s.avgMs = (s.avgMs * s.ok + l.ms) / (s.ok + 1);
      s.ok++;
    }
    byItem.set(l.itemId, s);
  }

  const periods: PeriodStat[] = [
    summarize('今日', logs.filter((l) => l.day === todayKey)),
    summarize('直近7日', logs.filter((l) => l.at >= now - 7 * 24 * 60 * 60 * 1000)),
    summarize('全期間', logs),
  ];

  // 苦手トップ5：2回以上出た項目を、正答率の低い順 → 平均時間の長い順
  const weak = [...byItem.values()]
    .filter((s) => s.n >= 2)
    .sort((a, b) => a.ok / a.n - b.ok / b.n || b.avgMs - a.avgMs)
    .slice(0, 5);

  // まちがえやすい組み合わせ：正解 → 実際の回答 の回数
  const confuse = new Map<string, { item: string; answer: string; n: number }>();
  for (const l of logs) {
    if (l.correct || !l.answer) continue;
    const k = `${l.itemId}>${l.answer}`;
    const c = confuse.get(k) ?? { item: l.itemId, answer: l.answer, n: 0 };
    c.n++;
    confuse.set(k, c);
  }
  const confusions = [...confuse.values()].sort((a, b) => b.n - a.n).slice(0, 6);

  const buckets = TIME_BUCKETS.map((b) => ({ label: b.label, n: 0 }));
  for (const l of logs) {
    if (!l.correct) continue;
    buckets[TIME_BUCKETS.findIndex((b) => l.ms < b.max)].n++;
  }

  return { byItem, periods, weak, confusions, buckets };
}

/** 正答率 → ヒートマップの色（赤 → 黄 → 緑）。記録なしは null */
export function heatColor(s: ItemStat | undefined): string | undefined {
  if (!s || s.n === 0) return undefined;
  const hue = Math.round((s.ok / s.n) * 120);
  return `hsl(${hue} 65% 80%)`;
}
