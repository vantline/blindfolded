import { useLiveQuery } from 'dexie-react-hooks';
import { go, type Route } from '../App';
import { letterPairs } from '../data/letterpairs';
import { CORNER_PROBLEMS, EDGE_PROBLEMS } from '../data/stickers';
import { currentStreak, db, dayKey, loadSettings, newIntroducedToday } from '../db/db';
import type { Mode } from '../srs/scheduler';

const TOTAL: Record<Mode, number> = {
  edge: EDGE_PROBLEMS.length,
  corner: CORNER_PROBLEMS.length,
  lp: letterPairs.length,
};

async function summary() {
  const now = Date.now();
  const settings = await loadSettings();
  const per = async (mode: Mode) => {
    const seen = await db.srs.where('mode').equals(mode).count();
    const due = await db.srs
      .where('mode')
      .equals(mode)
      .filter((s) => s.due <= now)
      .count();
    const unseen = TOTAL[mode] - seen;
    const newAvail =
      mode === 'lp' ? Math.max(0, Math.min(unseen, settings.lpNewPerDay - (await newIntroducedToday('lp')))) : unseen;
    return { due, newAvail, seen };
  };
  const today = await db.logs.where('day').equals(dayKey(now)).toArray();
  return {
    edge: await per('edge'),
    corner: await per('corner'),
    lp: await per('lp'),
    streak: await currentStreak(),
    todayN: today.length,
    todayOk: today.filter((l) => l.correct).length,
  };
}

function ModeCard({ route, title, sub, s }: { route: Route; title: string; sub: string; s?: { due: number; newAvail: number } }) {
  return (
    <button className="mode-card" onClick={() => go(route)}>
      <div>
        <div className="mode-title">{title}</div>
        <div className="muted small">{sub}</div>
      </div>
      {s && (
        <div className="mode-counts">
          <span className="due">{s.due}</span>
          <span className="new">+{s.newAvail}</span>
        </div>
      )}
    </button>
  );
}

export default function Home() {
  const s = useLiveQuery(summary, []);
  const rate = s && s.todayN ? Math.round((s.todayOk / s.todayN) * 100) : 0;

  return (
    <div className="screen home">
      <header className="home-header">
        <h1>BLDトレーナー</h1>
        <button className="icon-btn" onClick={() => go('settings')} aria-label="設定">
          ⚙
        </button>
      </header>

      <section className="today">
        <div>
          <div className="big-num">🔥 {s?.streak ?? 0}</div>
          <div className="muted small">連続日数</div>
        </div>
        <div>
          <div className="big-num">{s?.todayN ?? 0}</div>
          <div className="muted small">今日の回答</div>
        </div>
        <div>
          <div className="big-num">{rate}%</div>
          <div className="muted small">今日の正解率</div>
        </div>
      </section>

      <p className="legend muted small">
        <span className="due">■</span> 復習待ち　<span className="new">■</span> 新規
      </p>

      <nav className="modes">
        <ModeCard route="edge" title="エッジ" sub="色 → 文字" s={s?.edge} />
        <ModeCard route="corner" title="コーナー" sub="色 → 文字" s={s?.corner} />
        <ModeCard route="lp" title="レターペア" sub="2文字 → イメージ" s={s?.lp} />
        <ModeCard route="ta" title="タイムアタック" sub="60秒で何問いけるか" />
      </nav>
    </div>
  );
}
