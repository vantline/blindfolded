/** SM-2 を簡略化したスケジューラ（純粋関数のみ） */

export type Mode = 'edge' | 'corner' | 'lp';
/** 0: Again（不正解/忘れた） 1: Hard（遅い/あやしい） 2: Good 3: Easy（速い） */
export type Grade = 0 | 1 | 2 | 3;

export interface SrsState {
  /** `${mode}:${itemId}` */
  key: string;
  mode: Mode;
  itemId: string;
  ease: number;
  /** 日数。0 は学習中 */
  interval: number;
  /** 次回出題時刻 (ms) */
  due: number;
  reps: number;
  lapses: number;
  /** 正解時の反応時間の移動平均 (ms)。未計測は 0 */
  avgMs: number;
  firstSeen: number;
  lastSeen: number;
}

export const DAY = 24 * 60 * 60 * 1000;
export const MIN = 60 * 1000;
const MIN_EASE = 1.3;

export const srsKey = (mode: Mode, itemId: string) => `${mode}:${itemId}`;

export function newState(mode: Mode, itemId: string, now: number): SrsState {
  return {
    key: srsKey(mode, itemId),
    mode,
    itemId,
    ease: 2.5,
    interval: 0,
    due: now,
    reps: 0,
    lapses: 0,
    avgMs: 0,
    firstSeen: now,
    lastSeen: now,
  };
}

export function review(prev: SrsState, grade: Grade, now: number, ms?: number): SrsState {
  const s: SrsState = { ...prev, lastSeen: now };

  if (ms !== undefined && grade > 0) {
    s.avgMs = s.avgMs === 0 ? ms : Math.round(s.avgMs * 0.7 + ms * 0.3);
  }

  if (grade === 0) {
    s.lapses += 1;
    s.reps = 0;
    s.interval = 0;
    s.ease = Math.max(MIN_EASE, s.ease - 0.2);
    s.due = now + 1 * MIN;
    return s;
  }

  if (s.reps === 0) {
    // 初回（または忘れた直後）の成功
    s.interval = grade === 1 ? 0 : grade === 2 ? 1 : 3;
    s.due = grade === 1 ? now + 10 * MIN : now + s.interval * DAY;
  } else {
    const base = Math.max(s.interval, 1);
    if (grade === 1) {
      s.interval = base * 1.2;
      s.ease = Math.max(MIN_EASE, s.ease - 0.15);
    } else if (grade === 2) {
      s.interval = base * s.ease;
    } else {
      s.interval = base * s.ease * 1.3;
      s.ease += 0.15;
    }
    s.interval = Math.round(s.interval * 10) / 10;
    s.due = now + s.interval * DAY;
  }
  s.reps += 1;
  return s;
}

export interface SpeedThresholds {
  fastMs: number;
  slowMs: number;
}

const DEFAULT_THRESHOLDS: SpeedThresholds = { fastMs: 1500, slowMs: 4000 };

/** 直近の正解の反応時間から「速い/遅い」の基準を決める */
export function speedThresholds(recentCorrectMs: number[]): SpeedThresholds {
  if (recentCorrectMs.length < 10) return DEFAULT_THRESHOLDS;
  const sorted = [...recentCorrectMs].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return { fastMs: Math.round(median * 0.75), slowMs: Math.round(median * 1.5) };
}

/** 早押しクイズの結果を評価に変換 */
export function gradeFromAnswer(correct: boolean, ms: number, t: SpeedThresholds): Grade {
  if (!correct) return 0;
  if (ms <= t.fastMs) return 3;
  if (ms >= t.slowMs) return 1;
  return 2;
}

/** 苦手度（大きいほど苦手） */
export function weakness(s: SrsState): number {
  return s.lapses * 2 + (2.5 - s.ease) * 4 + s.avgMs / 1000;
}

export interface PickOptions {
  now: number;
  /** 今日あと何枚の新規カードを出してよいか */
  newRemaining: number;
  /** 直前に出したもの（連続出題を避ける） */
  lastId?: string;
  random?: () => number;
}

export type PickReason = 'due' | 'new' | 'weak';

/** 次に出す itemId を選ぶ。期限切れ → 新規 → 苦手順 */
export function pickNext(
  itemIds: string[],
  states: Map<string, SrsState>,
  opts: PickOptions,
): { id: string; reason: PickReason } | null {
  const rnd = opts.random ?? Math.random;
  if (itemIds.length === 0) return null;
  const candidates = itemIds.length > 1 ? itemIds.filter((id) => id !== opts.lastId) : itemIds;

  const due = candidates
    .map((id) => states.get(id))
    .filter((s): s is SrsState => !!s && s.due <= opts.now)
    .sort((a, b) => a.due - b.due);
  if (due.length > 0) {
    // 期限の古い上位から少しだけランダムに
    const top = due.slice(0, Math.min(3, due.length));
    return { id: top[Math.floor(rnd() * top.length)].itemId, reason: 'due' };
  }

  if (opts.newRemaining > 0) {
    const fresh = candidates.filter((id) => !states.has(id));
    if (fresh.length > 0) return { id: fresh[Math.floor(rnd() * fresh.length)], reason: 'new' };
  }

  const seen = candidates
    .map((id) => states.get(id))
    .filter((s): s is SrsState => !!s)
    .sort((a, b) => weakness(b) - weakness(a));
  if (seen.length > 0) {
    const top = seen.slice(0, Math.min(5, seen.length));
    return { id: top[Math.floor(rnd() * top.length)].itemId, reason: 'weak' };
  }
  // 新規上限に達していて既出もない場合も新規から出す
  return { id: candidates[Math.floor(rnd() * candidates.length)], reason: 'new' };
}
