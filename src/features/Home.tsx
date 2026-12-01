import { useLiveQuery } from 'dexie-react-hooks';
import { MODE_LIST } from '../modes';
import { db } from '../db/db';
import type { Mode } from '../srs/scheduler';

/** モードごとの「復習待ち」件数 */
async function dueCounts(): Promise<Record<Mode, number>> {
  const now = Date.now();
  const count = (mode: Mode) =>
    db.srs
      .where('mode')
      .equals(mode)
      .filter((s) => s.due <= now)
      .count();
  const [edge, corner, lp] = await Promise.all([count('edge'), count('corner'), count('lp')]);
  return { edge, corner, lp };
}

export default function Home() {
  const due = useLiveQuery(dueCounts, []);

  return (
    <div className="screen home">
      <header className="home-header">
        <img src={`${import.meta.env.BASE_URL}pwa-192x192.png`} alt="" />
        <h1>BLDトレーナー</h1>
      </header>

      <section className="menu-section">
        <h2>練習</h2>
        <p className="menu-desc">ステッカーを文字に、2文字をイメージに</p>
        <div className="menu-grid">
          {MODE_LIST.map((m) => (
            <a key={m.id} className="menu-btn read" href={`#/play/${m.id}`}>
              {m.name}
              {!!due?.[m.id] && <span className="menu-badge">復習 {due[m.id]}</span>}
            </a>
          ))}
        </div>
      </section>

      <section className="menu-section">
        <div className="menu-grid two">
          <a className="menu-btn sub" href="#/manual">
            マニュアル
          </a>
          <a className="menu-btn sub" href="#/stats">
            記録・分析
          </a>
          <a className="menu-btn sub" href="#/settings">
            設定
          </a>
          <a className="menu-btn sub" href="#/about">
            このアプリについて
          </a>
        </div>
      </section>
    </div>
  );
}
