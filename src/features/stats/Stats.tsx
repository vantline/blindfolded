import { Fragment, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import Header from '../../components/Header';
import { Segmented, Tabs } from '../../components/ui';
import { KANA_GOJUON, KANA_GROUPS } from '../../data/kana';
import { letterPairs } from '../../data/letterpairs';
import { CORNER_PROBLEMS, EDGE_PROBLEMS } from '../../data/stickers';
import { db, dayKey, resetRecords } from '../../db/db';
import { MODE_LIST, MODES } from '../../modes';
import { readPref, writePref } from '../../lib/prefs';
import type { Mode } from '../../srs/scheduler';
import { analyze, heatColor, type ItemStat } from './analyze';
import TimeChart from './TimeChart';
import {
  formatTotal,
  periodSummaries,
  slowest,
  speedLevels,
  timeSeries,
  type PeriodSummary,
  type Speed,
  type TimeUnit,
} from './timeStats';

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

function KanaHeatmap({
  mode,
  cell,
}: {
  mode: 'edge' | 'corner';
  cell: (kana: string) => { color?: string; text: string };
}) {
  const used = new Set((mode === 'edge' ? EDGE_PROBLEMS : CORNER_PROBLEMS).map((p) => p.answer));
  return (
    <div className="heatmap">
      {KANA_GROUPS.map((g) => (
        <Fragment key={g.label}>
          <span className="kana-row-label">{g.label}</span>
          {g.kana.map((k) => {
            const c = cell(k);
            return (
              <div key={k} className={`heat-cell ${used.has(k) ? '' : 'off'}`} style={{ background: c.color }}>
                <b>{k}</b>
                <small>{c.text}</small>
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

/** レターペアの記録・分析 */
function PairStats() {
  const data = useLiveQuery(async () => {
    const logs = await db.logs.where('mode').equals('lp').toArray();
    return analyze(logs, Date.now(), dayKey(Date.now()));
  }, []);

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
        <h2>ペアごとの正答率</h2>
        <PairMatrix byItem={data.byItem} />
        <p className="note">行が1文字目、列が2文字目。灰色は記録なし</p>
      </section>

      <section>
        <h2>苦手トップ5</h2>
        {data.weak.length === 0 ? (
          <p className="note">まだ記録が少ない（2回以上出た問題から表示）</p>
        ) : (
          <ol className="rank-list">
            {data.weak.map((w) => (
              <li key={w.itemId}>
                <span>{itemLabel('lp', w.itemId)}</span>
                <span className="sub">
                  {pct(w.ok / w.n)}（{w.ok}/{w.n}）・{w.ok ? sec(w.avgMs) : '-'}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section>
        <h2>めくるまでの時間（覚えてた・あやしいのみ）</h2>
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

const SPEED_COLOR: Record<Speed, string> = {
  fast: 'hsl(120 65% 80%)',
  mid: 'hsl(55 75% 80%)',
  slow: 'hsl(0 65% 80%)',
};

const UNITS: { value: TimeUnit; label: string }[] = [
  { value: 'day', label: '日' },
  { value: 'week', label: '週' },
  { value: 'month', label: '月' },
];

const SUMMARY_ROWS: { label: string; value: (p: PeriodSummary) => string }[] = [
  { label: '正答率', value: (p) => pct(p.rate) },
  { label: 'ベスト', value: (p) => sec(p.best) },
  { label: 'ワースト', value: (p) => sec(p.worst) },
  { label: '平均', value: (p) => sec(p.avg) },
  { label: '偏差', value: (p) => sec(p.sd) },
  { label: '合計タイム', value: (p) => formatTotal(p.total) },
  { label: '回数', value: (p) => (p.n ? String(p.n) : '-') },
];

/** エッジ・コーナーの記録・分析 */
function KanaStats({ mode }: { mode: 'edge' | 'corner' }) {
  const [unit, setUnit] = useState<TimeUnit>(() => readPref('stats:unit', 'day'));
  const data = useLiveQuery(async () => {
    const logs = await db.logs.where('mode').equals(mode).toArray();
    const now = Date.now();
    const base = analyze(logs, now, dayKey(now));
    return { logs, now, ...base, periods: periodSummaries(logs, now), speed: speedLevels(base.byItem.values()) };
  }, [mode]);

  if (!data) return <p className="note">読み込み中…</p>;
  const series = timeSeries(data.logs, unit, data.now);
  const slow = slowest(data.byItem.values());

  return (
    <>
      <section>
        <div className="section-head">
          <h2>平均タイムの推移</h2>
          <Segmented
            label="グラフの刻み"
            value={unit}
            options={UNITS}
            onChange={(v) => {
              setUnit(v);
              writePref('stats:unit', v);
            }}
          />
        </div>
        <TimeChart key={unit} points={series} />
        <p className="note">正解のみ。点をタップすると値を表示</p>
      </section>

      <section>
        <h2>成績</h2>
        <table>
          <thead>
            <tr>
              <th />
              {data.periods.map((p) => (
                <th key={p.label}>{p.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SUMMARY_ROWS.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                {data.periods.map((p) => (
                  <td key={p.label}>{r.value(p)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="note">期間内に記録がなければ「-」。タイムは正解のみで集計。偏差は平均からのばらつき（標準偏差）</p>
      </section>

      <section>
        <h2>文字ごとの平均タイム</h2>
        <KanaHeatmap
          mode={mode}
          cell={(k) => {
            const s = data.byItem.get(k);
            const lv = data.speed.get(k);
            return { color: lv && SPEED_COLOR[lv], text: s && s.ok ? sec(s.avgMs) : '-' };
          }}
        />
        <p className="note speed-legend">
          <span style={{ background: SPEED_COLOR.fast }}>速い</span>
          <span style={{ background: SPEED_COLOR.mid }}>ふつう</span>
          <span style={{ background: SPEED_COLOR.slow }}>遅い</span>
          文字どうしの平均から±0.5σで分ける
        </p>
      </section>

      <section>
        <h2>平均タイム ワースト5</h2>
        {slow.length === 0 ? (
          <p className="note">まだ正解の記録がない</p>
        ) : (
          <ol className="rank-list">
            {slow.map((w) => (
              <li key={w.itemId}>
                <span>{itemLabel(mode, w.itemId)}</span>
                <span className="sub">
                  {sec(w.avgMs)}（正解{w.ok}回）
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section>
        <h2>文字ごとの正答率</h2>
        <KanaHeatmap
          mode={mode}
          cell={(k) => {
            const s = data.byItem.get(k);
            return { color: heatColor(s), text: s ? pct(s.ok / s.n) : '-' };
          }}
        />
      </section>

      <section>
        <h2>正答率 ワースト5</h2>
        {data.weak.length === 0 ? (
          <p className="note">まだ記録が少ない（2回以上出た問題から表示）</p>
        ) : (
          <ol className="rank-list">
            {data.weak.map((w) => (
              <li key={w.itemId}>
                <span>{itemLabel(mode, w.itemId)}</span>
                <span className="sub">
                  {pct(w.ok / w.n)}（{w.ok}/{w.n}）
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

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
        {mode === 'lp' ? <PairStats /> : <KanaStats key={mode} mode={mode} />}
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
