import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import Header from '../components/Header';
import { letterPairs, type LetterPair } from '../data/letterpairs';
import {
  db,
  loadSettings,
  loadStates,
  loadThresholds,
  newIntroducedToday,
  recordAnswer,
  saveSetting,
  toggleStar,
} from '../db/db';
import { pickNext, srsKey, type Grade, type PickReason, type SpeedThresholds, type SrsState } from '../srs/scheduler';
import { REASON_LABEL, fmtSec, imageUrl } from '../lib/util';

const GROUPS = ['すべて', ...new Set(letterPairs.map((c) => c.group))];
type Order = 'srs' | 'random';

interface Current {
  card: LetterPair;
  reason: PickReason | 'random';
  start: number;
  flipMs?: number;
}

export default function LetterPairDrill() {
  const states = useRef<Map<string, SrsState>>(new Map());
  const thresholds = useRef<SpeedThresholds | null>(null);
  const newToday = useRef(0);
  const newLimit = useRef(20);
  const [ready, setReady] = useState(false);
  const [group, setGroup] = useState('すべて');
  const [starOnly, setStarOnly] = useState(false);
  const [order, setOrder] = useState<Order>('srs');
  const [showWord, setShowWord] = useState(true);
  const [cur, setCur] = useState<Current | null>(null);
  const [count, setCount] = useState(0);

  const stars = useLiveQuery(() => db.stars.where('mode').equals('lp').primaryKeys(), [], [] as string[]);
  const starSet = useMemo(() => new Set(stars), [stars]);

  const pool = useMemo(
    () =>
      letterPairs.filter(
        (c) => (group === 'すべて' || c.group === group) && (!starOnly || starSet.has(srsKey('lp', c.id))),
      ),
    // ★を外した瞬間に今のカードが消えないよう、starSet は依存に入れず starOnly 切替時の集合で固定する
    [group, starOnly, ready],
  );

  const next = useCallback(
    (lastId?: string) => {
      if (pool.length === 0) {
        setCur(null);
        return;
      }
      if (order === 'random') {
        const cands = pool.length > 1 ? pool.filter((c) => c.id !== lastId) : pool;
        const card = cands[Math.floor(Math.random() * cands.length)];
        setCur({ card, reason: 'random', start: performance.now() });
        return;
      }
      const picked = pickNext(
        pool.map((c) => c.id),
        states.current,
        { now: Date.now(), newRemaining: starOnly ? Infinity : newLimit.current - newToday.current, lastId },
      )!;
      const card = pool.find((c) => c.id === picked.id)!;
      setCur({ card, reason: picked.reason, start: performance.now() });
    },
    [pool, order, starOnly],
  );

  useEffect(() => {
    (async () => {
      const [s, t, n, settings] = await Promise.all([
        loadStates('lp'),
        loadThresholds('lp'),
        newIntroducedToday('lp'),
        loadSettings(),
      ]);
      states.current = s;
      thresholds.current = t;
      newToday.current = n;
      newLimit.current = settings.lpNewPerDay;
      setShowWord(settings.showWord);
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (ready) next();
  }, [ready, next]);

  // 次のカードの画像を先読み
  useEffect(() => {
    if (cur) new Image().src = imageUrl(cur.card.image);
  }, [cur]);

  function flip() {
    if (!cur || cur.flipMs !== undefined) return;
    setCur({ ...cur, flipMs: Math.round(performance.now() - cur.start) });
  }

  async function grade(g: 0 | 1 | 2) {
    if (!cur || cur.flipMs === undefined) return;
    const ms = cur.flipMs;
    let finalGrade: Grade = g;
    if (g === 2 && thresholds.current && ms <= thresholds.current.fastMs) finalGrade = 3;
    const isNew = !states.current.has(cur.card.id);
    const updated = await recordAnswer({ mode: 'lp', itemId: cur.card.id, correct: g > 0, grade: finalGrade, ms });
    states.current.set(updated.itemId, updated);
    if (isNew) newToday.current++;
    setCount((c) => c + 1);
    next(cur.card.id);
  }

  const starred = cur ? starSet.has(srsKey('lp', cur.card.id)) : false;
  const flipped = cur?.flipMs !== undefined;

  return (
    <div className="screen">
      <Header title="レターペア" right={<span className="muted">{count}枚</span>} />

      <div className="filters">
        <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="グループ">
          {GROUPS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <button className={`chip ${starOnly ? 'on' : ''}`} onClick={() => setStarOnly(!starOnly)}>
          ★のみ
        </button>
        <button className={`chip ${order === 'random' ? 'on' : ''}`} onClick={() => setOrder(order === 'srs' ? 'random' : 'srs')}>
          {order === 'srs' ? '復習順' : 'ランダム'}
        </button>
        <button
          className={`chip ${showWord ? 'on' : ''}`}
          onClick={() => {
            setShowWord(!showWord);
            void saveSetting('showWord', !showWord);
          }}
        >
          単語
        </button>
      </div>

      <main className="lp-main">
        {!cur ? (
          <p className="empty">{starOnly ? '★のカードはありません 🎉' : 'カードがありません'}</p>
        ) : (
          <div className={`lp-card ${flipped ? 'flipped' : ''}`} onClick={flip}>
            <div className="lp-face lp-front">
              <span className={`badge badge-${cur.reason}`}>
                {cur.reason === 'random' ? 'ランダム' : REASON_LABEL[cur.reason]}
              </span>
              <span className="lp-pair">{cur.card.pair}</span>
              <span className="muted small">タップでめくる</span>
            </div>
            <div className="lp-face lp-back">
              {flipped && (
                <>
                  <img src={imageUrl(cur.card.image)} alt={cur.card.word} />
                  <div className="lp-word">{showWord ? cur.card.word : ' '}</div>
                  <div className="muted small">
                    {cur.card.pair}・{fmtSec(cur.flipMs!)}
                  </div>
                </>
              )}
            </div>
            <button
              className={`star ${starred ? 'on' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                void toggleStar('lp', cur.card.id);
              }}
              aria-label="★をつける"
            >
              ★
            </button>
          </div>
        )}
      </main>

      <div className="grade-row">
        <button className="grade g0" disabled={!flipped} onClick={() => grade(0)}>
          忘れた
        </button>
        <button className="grade g1" disabled={!flipped} onClick={() => grade(1)}>
          あやしい
        </button>
        <button className="grade g2" disabled={!flipped} onClick={() => grade(2)}>
          覚えてた
        </button>
      </div>
    </div>
  );
}
