import { useCallback, useEffect, useRef, useState } from 'react';
import Header from '../components/Header';
import KanaPad from '../components/KanaPad';
import Piece from '../components/Piece';
import { CORNER_PROBLEMS, EDGE_PROBLEMS, type StickerProblem } from '../data/stickers';
import { loadStates, loadThresholds, recordAnswer } from '../db/db';
import { gradeFromAnswer, pickNext, type PickReason, type SpeedThresholds, type SrsState } from '../srs/scheduler';
import { REASON_LABEL, fmtSec } from '../lib/util';
import { layoutPiece, type PieceLayout } from '../lib/pieceLayout';

interface Current {
  problem: StickerProblem;
  layout: PieceLayout;
  reason: PickReason;
  start: number;
}

interface Feedback {
  correct: boolean;
  chosen: string;
  ms: number;
}

const GRADE_LABEL = ['不正解', '遅い', 'OK', '速い！'] as const;

export default function StickerDrill({ mode }: { mode: 'edge' | 'corner' }) {
  const problems = mode === 'edge' ? EDGE_PROBLEMS : CORNER_PROBLEMS;
  const states = useRef<Map<string, SrsState>>(new Map());
  const thresholds = useRef<SpeedThresholds | null>(null);
  const [cur, setCur] = useState<Current | null>(null);
  const [fb, setFb] = useState<Feedback & { grade: number } | null>(null);
  const [stats, setStats] = useState({ n: 0, ok: 0, totalMs: 0 });
  const timer = useRef<number>(undefined);

  const next = useCallback(
    (lastId?: string) => {
      const picked = pickNext(
        problems.map((p) => p.answer),
        states.current,
        { now: Date.now(), newRemaining: Infinity, lastId },
      );
      if (!picked) return;
      const problem = problems.find((p) => p.answer === picked.id)!;
      setFb(null);
      setCur({ problem, layout: layoutPiece(problem.colors, problem.target), reason: picked.reason, start: performance.now() });
    },
    [problems],
  );

  useEffect(() => {
    (async () => {
      states.current = await loadStates(mode);
      thresholds.current = await loadThresholds(mode);
      next();
    })();
    return () => window.clearTimeout(timer.current);
  }, [mode, next]);

  async function answer(kana: string) {
    if (!cur || fb) return;
    const ms = Math.round(performance.now() - cur.start);
    const correct = kana === cur.problem.answer;
    const grade = gradeFromAnswer(correct, ms, thresholds.current!);
    setFb({ correct, chosen: kana, ms, grade });
    setStats((s) => ({ n: s.n + 1, ok: s.ok + (correct ? 1 : 0), totalMs: s.totalMs + (correct ? ms : 0) }));
    const updated = await recordAnswer({ mode, itemId: cur.problem.answer, correct, grade, ms });
    states.current.set(updated.itemId, updated);
    if (correct) timer.current = window.setTimeout(() => next(cur.problem.answer), 450);
  }

  const rate = stats.n ? Math.round((stats.ok / stats.n) * 100) : 0;
  const avg = stats.ok ? stats.totalMs / stats.ok : 0;

  return (
    <div className="screen">
      <Header title={mode === 'edge' ? 'エッジ' : 'コーナー'} />
      <div className="stats-row">
        <span>{stats.n}問</span>
        <span>正解率 {rate}%</span>
        <span>平均 {avg ? fmtSec(avg) : '-'}</span>
      </div>

      <main className="drill-main" onClick={() => fb && !fb.correct && next(cur?.problem.answer)}>
        {cur && (
          <>
            <span className={`badge badge-${cur.reason}`}>{REASON_LABEL[cur.reason]}</span>
            <Piece layout={cur.layout} />
            <div className={`feedback ${fb ? (fb.correct ? 'ok' : 'ng') : ''}`}>
              {fb &&
                (fb.correct ? (
                  <>
                    ⭕ {fmtSec(fb.ms)} <small>{GRADE_LABEL[fb.grade]}</small>
                  </>
                ) : (
                  <>
                    ❌ 正解は「{cur.problem.answer}」 <small>タップで次へ</small>
                  </>
                ))}
            </div>
          </>
        )}
      </main>

      <KanaPad
        onPick={(k) => (fb && !fb.correct ? next(cur?.problem.answer) : answer(k))}
        correct={fb && !fb.correct ? cur?.problem.answer : undefined}
        wrong={fb && !fb.correct ? fb.chosen : undefined}
      />
    </div>
  );
}
