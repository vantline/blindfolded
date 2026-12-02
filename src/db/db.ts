import Dexie, { type EntityTable, type Transaction } from 'dexie';
import {
  newState,
  review,
  speedThresholds,
  srsKey,
  type Grade,
  type Mode,
  type SpeedThresholds,
  type SrsState,
} from '../srs/scheduler';
import { KANA_REMAP_2026_12, KANA_REVERT_2026_12, remapKana } from '../data/kanaRemap';

export interface AnswerLog {
  id?: number;
  mode: Mode;
  itemId: string;
  correct: boolean;
  grade: Grade;
  /** 反応時間 (ms) */
  ms: number;
  at: number;
  /** YYYY-MM-DD（ローカル日付） */
  day: string;
  source: 'drill' | 'timeattack';
  /** 実際の回答（エッジ／コーナーは押したかな、レターペアは自己評価） */
  answer?: string;
  /** 1セットごとのID */
  sessionId?: string;
}

export interface Star {
  /** `${mode}:${itemId}` */
  key: string;
  mode: Mode;
  itemId: string;
}

export type TimeAttackMode = 'edge' | 'corner' | 'mix';

export interface Best {
  mode: TimeAttackMode;
  score: number;
  at: number;
}

export interface Setting {
  key: string;
  value: unknown;
}

export const db = new Dexie('bld-trainer') as Dexie & {
  logs: EntityTable<AnswerLog, 'id'>;
  srs: EntityTable<SrsState, 'key'>;
  stars: EntityTable<Star, 'key'>;
  bests: EntityTable<Best, 'mode'>;
  settings: EntityTable<Setting, 'key'>;
};

db.version(1).stores({
  logs: '++id, mode, day, [mode+day], at',
  srs: 'key, mode, due',
  stars: 'key, mode',
  bests: 'mode',
  settings: 'key',
});

/** エッジ／コーナーの記録（ログと SRS 状態）のかなを表に沿って付け替える */
async function migrateKana(tx: Transaction, table: Parameters<typeof remapKana>[2]) {
  await tx
    .table<AnswerLog>('logs')
    .where('mode')
    .anyOf('edge', 'corner')
    .modify((l) => {
      l.itemId = remapKana(l.mode, l.itemId, table)!;
      l.answer = remapKana(l.mode, l.answer, table);
    });
  const srs = tx.table<SrsState, string>('srs');
  const old = await srs.where('mode').anyOf('edge', 'corner').toArray();
  await srs.bulkDelete(old.map((s) => s.key));
  await srs.bulkPut(
    old.map((s) => {
      const itemId = remapKana(s.mode, s.itemId, table)!;
      return { ...s, itemId, key: srsKey(s.mode, itemId) };
    }),
  );
}

// v2: エッジ／コーナーのかなの割り当て変更に合わせて、記録を新しいかなへ移す
db.version(2)
  .stores({})
  .upgrade((tx) => migrateKana(tx, KANA_REMAP_2026_12));

// v3: 割り当てを旧かなに戻したので、記録も旧かなへ戻す
db.version(3)
  .stores({})
  .upgrade((tx) => migrateKana(tx, KANA_REVERT_2026_12));

export function dayKey(t: number): string {
  const d = new Date(t);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dd}`;
}

export function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** 回答を記録し、SRS 状態を更新する */
export async function recordAnswer(args: {
  mode: Mode;
  itemId: string;
  correct: boolean;
  grade: Grade;
  ms: number;
  source?: AnswerLog['source'];
  answer?: string;
  sessionId?: string;
}): Promise<SrsState> {
  const now = Date.now();
  return db.transaction('rw', db.logs, db.srs, async () => {
    await db.logs.add({
      mode: args.mode,
      itemId: args.itemId,
      correct: args.correct,
      grade: args.grade,
      ms: args.ms,
      at: now,
      day: dayKey(now),
      source: args.source ?? 'drill',
      answer: args.answer,
      sessionId: args.sessionId,
    });
    const key = srsKey(args.mode, args.itemId);
    const prev = (await db.srs.get(key)) ?? newState(args.mode, args.itemId, now);
    const next = review(prev, args.grade, now, args.ms);
    await db.srs.put(next);
    return next;
  });
}

/** モードごとの SRS 状態を itemId → state の Map で返す */
export async function loadStates(mode: Mode): Promise<Map<string, SrsState>> {
  const rows = await db.srs.where('mode').equals(mode).toArray();
  return new Map(rows.map((r) => [r.itemId, r]));
}

/** 直近の正解ログから速さの基準を求める */
export async function loadThresholds(mode: Mode): Promise<SpeedThresholds> {
  const recent = await db.logs
    .where('mode')
    .equals(mode)
    .reverse()
    .filter((l) => l.correct)
    .limit(50)
    .toArray();
  return speedThresholds(recent.map((l) => l.ms));
}

/** 今日を含めて何日連続で練習しているか */
export async function currentStreak(): Promise<number> {
  const days = new Set((await db.logs.orderBy('day').uniqueKeys()) as string[]);
  let t = Date.now();
  if (!days.has(dayKey(t))) t -= 24 * 60 * 60 * 1000; // 今日まだなら昨日から数える
  let n = 0;
  while (days.has(dayKey(t))) {
    n++;
    t -= 24 * 60 * 60 * 1000;
  }
  return n;
}

// ---- 設定 ----
export interface Settings {
  showWord: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  showWord: true,
};

export async function loadSettings(): Promise<Settings> {
  const rows = await db.settings.toArray();
  const s: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) s[r.key] = r.value;
  return s as unknown as Settings;
}

export async function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  await db.settings.put({ key, value });
}

// ---- ★ ----
export async function toggleStar(mode: Mode, itemId: string): Promise<boolean> {
  const key = srsKey(mode, itemId);
  if (await db.stars.get(key)) {
    await db.stars.delete(key);
    return false;
  }
  await db.stars.put({ key, mode, itemId });
  return true;
}

/** 旧 bld-letterpair.html の localStorage('checkedCardIds') を一度だけ取り込む */
export async function migrateLegacyStars() {
  try {
    if (await db.settings.get('legacyMigrated')) return;
    const raw = localStorage.getItem('checkedCardIds');
    const ids: string[] = raw ? JSON.parse(raw) : [];
    await db.stars.bulkPut(ids.map((id) => ({ key: srsKey('lp', id), mode: 'lp' as const, itemId: id })));
    await db.settings.put({ key: 'legacyMigrated', value: true });
  } catch {
    /* localStorage が使えない環境では何もしない */
  }
}


// ---- エクスポート / インポート ----
export async function exportAll() {
  return {
    app: 'bld-trainer',
    version: 1,
    exportedAt: new Date().toISOString(),
    logs: await db.logs.toArray(),
    srs: await db.srs.toArray(),
    stars: await db.stars.toArray(),
    bests: await db.bests.toArray(),
    settings: await db.settings.toArray(),
  };
}

export async function importAll(data: Awaited<ReturnType<typeof exportAll>>) {
  if (data?.app !== 'bld-trainer') throw new Error('BLDトレーナーのバックアップファイルではありません');
  await db.transaction('rw', [db.logs, db.srs, db.stars, db.bests, db.settings], async () => {
    await Promise.all([db.logs.clear(), db.srs.clear(), db.stars.clear(), db.bests.clear(), db.settings.clear()]);
    await db.logs.bulkAdd(data.logs.map(({ id: _id, ...rest }) => rest));
    await db.srs.bulkPut(data.srs);
    await db.stars.bulkPut(data.stars);
    await db.bests.bulkPut(data.bests);
    await db.settings.bulkPut(data.settings);
  });
}

/** 回答の記録と苦手の情報（SRS状態）を消す（★は自分で選んだものなので残す） */
export async function resetRecords() {
  await db.transaction('rw', [db.logs, db.srs, db.bests], async () => {
    await Promise.all([db.logs.clear(), db.srs.clear(), db.bests.clear()]);
  });
}
