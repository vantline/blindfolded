import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import Header from '../components/Header';
import KanaPad from '../components/KanaPad';
import Piece from '../components/Piece';
import { CORNER_PROBLEMS, EDGE_PROBLEMS, type StickerProblem } from '../data/stickers';
import { db, loadThresholds, recordAnswer, submitBest, type TimeAttackMode } from '../db/db';
import { gradeFromAnswer, type SpeedThresholds } from '../srs/scheduler';
import { layoutPiece, type PieceLayout } from '../lib/pieceLayout';

const DURATION = 60_000;
const PENALTY_MS = 700;

type Q = StickerProblem & { mode: 'edge' | 'corner' };

const POOLS: Record<TimeAttackMode, Q[]> = {
  edge: EDGE_PROBLEMS.map((p) => ({ ...p, mode: 'edge' })),
  corner: CORNER_PROBLEMS.map((p) => ({ ...p, mode: 'corner' })),
  mix: [
    ...EDGE_PROBLEMS.map((p) => ({ ...p, mode: 'edge' as const })),
    ...CORNER_PROBLEMS.map((p) => ({ ...p, mode: 'corner' as const })),
  ],
};
const MODE_LABEL: Record<TimeAttackMode, string> = { edge: 'エッジ', corner: 'コーナー', mix: 'ミックス' };

type Phase = 'select' | 'play' | 'result';

export default function TimeAttack() {
  const [mode, setMode] = useState<TimeAttackMode>('edge');
  const [phase, setPhase] = useState<Phase>('select');
  const [q, setQ] = useState<{ p: Q; layout: PieceLayout; start: number } | null>(null);
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState<Q[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [remain, setRemain] = useState(DURATION);
  const [isBest, setIsBest] = useState(false);
  const endAt = useRef(0);
  const th = useRef<Record<'edge' | 'corner', SpeedThresholds> | null>(null);
  const scoreRef = useRef(0);

  const bests = useLiveQuery(() => db.bests.toArray(), [], []);
  const bestOf = (m: TimeAttackMode) => bests.find((b) => b.mode === m)?.score;

  function nextQ(last?: Q) {
    const pool = POOLS[mode].filter((p) => p !== last);
    const p = pool[Math.floor(Math.random() * pool.length)];
    setQ({ p, layout: layoutPiece(p.colors, p.target), start: performance.now() });
  }

  async function start() {
    th.current = { edge: await loadThresholds('edge'), corner: await loadThresholds('corner') };
    scoreRef.current = 0;
    setScore(0);
    setMisses([]);
    setWrong(null);
    setIsBest(false);
    endAt.current = performance.now() + DURATION;
    setRemain(DURATION);
    setPhase('play');
    nextQ();
  }

  useEffect(() => {
    if (phase !== 'play') return;
    const id = window.setInterval(async () => {
      const r = endAt.current - performance.now();
      setRemain(Math.max(0, r));
      if (r <= 0) {
        window.clearInterval(id);
        setPhase('result');
        setIsBest(await submitBest(mode, scoreRef.current));
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, mode]);

  function answer(k: string) {
    if (!q || wrong || phase !== 'play') return;
    const ms = Math.round(performance.now() - q.start);
    const correct = k === q.p.answer;
    void recordAnswer({
      mode: q.p.mode,
      itemId: q.p.answer,
      correct,
      grade: gradeFromAnswer(correct, ms, th.current![q.p.mode]),
      ms,
      source: 'timeattack',
    });
    if (correct) {
      scoreRef.current++;
      setScore(scoreRef.current);
      nextQ(q.p);
    } else {
      setWrong(k);
      setMisses((m) => [...m, q.p]);
      window.setTimeout(() => {
        setWrong(null);
        nextQ(q.p);
      }, PENALTY_MS);
    }
  }

  if (phase === 'select' || phase === 'result') {
    return (
      <div className="screen">
        <Header title="タイムアタック" />
        <main className="ta-menu">
          {phase === 'result' && (
            <section className="ta-result">
              <div className="muted">{MODE_LABEL[mode]}・60秒</div>
              <div className="ta-score">{score}</div>
              <div>{isBest ? '🎉 自己ベスト更新！' : `自己ベスト ${bestOf(mode) ?? 0}`}</div>
              {misses.length > 0 && (
                <div className="ta-misses">
                  ミス：
                  {misses.map((m, i) => (
                    <span key={i} className="miss">
                      {m.colors.join('')}の{m.target}→{m.answer}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}
          <div className="seg">
            {(Object.keys(MODE_LABEL) as TimeAttackMode[]).map((m) => (
              <button key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>
                {MODE_LABEL[m]}
                <small>ベスト {bestOf(m) ?? '-'}</small>
              </button>
            ))}
          </div>
          <button className="primary big" onClick={start}>
            {phase === 'result' ? 'もう一度' : 'スタート'}
          </button>
          <p className="muted small">60秒で何問正解できるか。間違えると{PENALTY_MS / 1000}秒のロス。</p>
        </main>
      </div>
    );
  }

  return (
    <div className="screen">
      <Header title="タイムアタック" right={<span className="ta-score-mini">{score}</span>} />
      <div className="timebar">
        <div style={{ width: `${(remain / DURATION) * 100}%` }} />
      </div>
      <main className="drill-main">
        {q && (
          <>
            <span className="badge">{q.p.mode === 'edge' ? 'エッジ' : 'コーナー'}</span>
            <Piece layout={q.layout} />
            <div className={`feedback ${wrong ? 'ng' : ''}`}>{wrong ? `❌ ${q.p.answer}` : `${(remain / 1000).toFixed(1)}秒`}</div>
          </>
        )}
      </main>
      <KanaPad onPick={answer} correct={wrong ? q?.p.answer : undefined} wrong={wrong ?? undefined} />
    </div>
  );
}
