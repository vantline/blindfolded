import { Fragment, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import Header from '../../components/Header';
import { Tabs } from '../../components/ui';
import { KANA_GOJUON, KANA_GROUPS } from '../../data/kana';
import { letterPairs } from '../../data/letterpairs';
import { CORNER_PROBLEMS, EDGE_PROBLEMS } from '../../data/stickers';
import { db, dayKey, resetRecords } from '../../db/db';
import { MODE_LIST, MODES } from '../../modes';
import { readPref, writePref } from '../../lib/prefs';
import type { Mode } from '../../srs/scheduler';
import { analyze, heatColor, type ItemStat } from './analyze';

const pct = (r: number | null) => (r === null ? '-' : `${Math.round(r * 100)}%`);
const sec = (ms: number | null) => (ms === null ? '-' : `${(ms / 1000).toFixed(1)}秒`);

const LP_BY_ID = new Map(letterPairs.map((c) => [c.id, c]));
const LP_BY_PAIR = new Map(letterPairs.map((c) => [c.pair, c]));

/** 一覧で使う表記 */
function itemLabel(mode: Mode, itemId: string): string {
  if (mode === 'lp') {
    const c = LP_BY_ID.get(itemId);
    return c ? `${c.pair}（${c.word}）` : itemId;
  }
  const p = (mode === 'edge' ? EDGE_PROBLEMS : CORNER_PROBLEMS).find((q) => q.answer === itemId);
  return p ? `${p.answer}（${p.colors.join('・')} の ${p.target}）` : itemId;
}

function KanaHeatmap({ mode, byItem }: { mode: 'edge' | 'corner'; byItem: Map<string, ItemStat> }) {
  const used = new Set((mode === 'edge' ? EDGE_PROBLEMS : CORNER_PROBLEMS).map((p) => p.answer));
  return (
    <div className="heatmap">
      {KANA_GROUPS.map((g) => (
        <Fragment key={g.label}>
          <span className="kana-row-label">{g.label}</span>
          {g.kana.map((k) => {
            const s = byItem.get(k);
            return (
              <div key={k} className={`heat-cell ${used.has(k) ? '' : 'off'}`} style={{ background: heatColor(s) }}>
                <b>{k}</b>
                <small>{s ? pct(s.ok / s.n) : '-'}</small>
              </div>
            );
          })}
        </Fragment>
      ))}
    </div>
  );
}

/** レターペア：1文字目 × 2文字目 の24×24 */
function PairMatrix({ byItem }: { byItem: Map<string, ItemStat> }) {
  return (
    <div className="lp-matrix" aria-label="ペアごとの正答率（行が1文字目、列が2文字目）">
      <span />
      {KANA_GOJUON.map((k) => (
        <span key={k} className="hd">
          {k}
        </span>
      ))}
      {KANA_GOJUON.map((a) => (
        <div key={a} style={{ display: 'contents' }}>
          <span className="hd">{a}</span>
          {KANA_GOJUON.map((b) => {
            const c = LP_BY_PAIR.get(a + b);
            if (!c) return <span key={b} className="c self" />;
            const s = byItem.get(c.id);
            return (
              <span
                key={b}
                className="c"
                style={{ background: heatColor(s) }}
                title={`${c.pair} ${c.word}：${s ? `${s.ok}/${s.n}` : '記録なし'}`}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

function ModeStats({ mode }: { mode: Mode }) {
  const data = useLiveQuery(async () => {
    const logs = await db.logs.where('mode').equals(mode).toArray();
    return analyze(logs, Date.now(), dayKey(Date.now()));
  }, [mode]);

  if (!data) return <p className="note">読み込み中…</p>;
  const maxBucket = Math.max(1, ...data.buckets.map((b) => b.n));

  return (
    <>
      <section>
        <h2>成績</h2>
        <table>
          <thead>
            <tr>
              <th>期間</th>
              <th>回数</th>
              <th>正答率</th>
              <th>平均時間</th>
            </tr>
          </thead>
          <tbody>
            {data.periods.map((p) => (
              <tr key={p.label}>
                <td>{p.label}</td>
                <td>{p.n}</td>
                <td>{pct(p.rate)}</td>
                <td>{sec(p.avgMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>{mode === 'lp' ? 'ペアごとの正答率' : '文字ごとの正答率'}</h2>
        {mode === 'lp' ? <PairMatrix byItem={data.byItem} /> : <KanaHeatmap mode={mode} byItem={data.byItem} />}
        {mode === 'lp' && <p className="note">行が1文字目、列が2文字目。灰色は記録なし</p>}
      </section>

      <section>
        <h2>苦手トップ5</h2>
        {data.weak.length === 0 ? (
          <p className="note">まだ記録が少ない（2回以上出た問題から表示）</p>
        ) : (
          <ol className="rank-list">
            {data.weak.map((w) => (
              <li key={w.itemId}>
                <span>{itemLabel(mode, w.itemId)}</span>
                <span className="sub">
                  {pct(w.ok / w.n)}（{w.ok}/{w.n}）・{w.ok ? sec(w.avgMs) : '-'}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      {mode !== 'lp' && (
        <section>
          <h2>まちがえやすい組み合わせ</h2>
          {data.confusions.length === 0 ? (
            <p className="note">まだまちがいの記録がない</p>
          ) : (
            <ul className="confuse-list">
              {data.confusions.map((c) => (
                <li key={`${c.item}>${c.answer}`}>
                  <span>
                    <b>{c.item}</b> を <b>{c.answer}</b> とまちがえた
                  </span>
                  <b>{c.n}回</b>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section>
        <h2>{mode === 'lp' ? 'めくるまでの時間（覚えてた・あやしいのみ）' : '回答時間の分布（正解のみ）'}</h2>
        <div className="bars">
          {data.buckets.map((b) => (
            <div key={b.label} style={{ display: 'contents' }}>
              <span>{b.label}</span>
              <div className="bar">
                <div style={{ width: `${(b.n / maxBucket) * 100}%` }} />
              </div>
              <span className="count">{b.n}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

export default function Stats() {
  const [mode, setMode] = useState<Mode>(() => readPref('stats:mode', 'edge'));

  async function reset() {
    if (!confirm('回答の記録と苦手の情報をすべて消す。元には戻せない。よろしい？')) return;
    await resetRecords();
  }

  return (
    <div className="screen">
      <Header title="記録・分析" />
      <Tabs
        value={mode}
        options={MODE_LIST.map((m) => ({ value: m.id, label: m.name }))}
        onChange={(v) => {
          setMode(v);
          writePref('stats:mode', v);
        }}
      />
      <div className="stats" aria-label={`${MODES[mode].name}の記録`}>
        <ModeStats key={mode} mode={mode} />
        <section className="danger-zone">
          <p className="note">記録はこの端末の中だけに保存されている。</p>
          <button className="btn danger" onClick={reset}>
            記録をすべて消す
          </button>
        </section>
      </div>
    </div>
  );
}
