import { useEffect, useMemo, useRef, useState } from 'react';
import KanaPad from '../../components/KanaPad';
import Piece from '../../components/Piece';
import { Judgement } from '../../components/ui';
import { CORNER_PROBLEMS, EDGE_PROBLEMS } from '../../data/stickers';
import { KANA_ROWS } from '../../data/kana';
import { layoutPiece } from '../../lib/pieceLayout';
import { gradeFromAnswer } from '../../srs/scheduler';
import { AUTO_NEXT_MS, type RunnerProps } from './types';

/** エッジ／コーナー：立体パーツの矢印の面を、かなで答える */
export default function StickerRunner({ mode, itemId, thresholds, onJudged, onDone }: RunnerProps & { mode: 'edge' | 'corner' }) {
  const problems = mode === 'edge' ? EDGE_PROBLEMS : CORNER_PROBLEMS;
  const problem = problems.find((p) => p.answer === itemId)!;
  const layout = useMemo(() => layoutPiece(problem.colors, problem.target), [problem]);
  // バッファのかなは答えにならないので押せなくする
  const inactive = useMemo(() => {
    const used = new Set(problems.map((p) => p.answer));
    return new Set(KANA_ROWS.flat().filter((k) => !used.has(k)));
  }, [problems]);

  const start = useRef(performance.now());
  const [chosen, setChosen] = useState<string | null>(null);
  const correct = chosen === problem.answer;

  useEffect(() => {
    if (chosen && correct) {
      const t = window.setTimeout(onDone, AUTO_NEXT_MS);
      return () => window.clearTimeout(t);
    }
  }, [chosen, correct, onDone]);

  function pick(k: string) {
    if (chosen) return; // 1問で判定は1回だけ
    const ms = Math.round(performance.now() - start.current);
    const ok = k === problem.answer;
    setChosen(k);
    onJudged({
      itemId,
      correct: ok,
      grade: gradeFromAnswer(ok, ms, thresholds),
      ms,
      answer: k,
      label: `${problem.answer}（${problem.colors.join('・')} の ${problem.target}）`,
    });
  }

  return (
    <div className="runner">
      <div className="stage">
        <Piece layout={layout} />
        <Judgement result={chosen ? (correct ? 'ok' : 'ng') : null} />
      </div>
      <p className="question">矢印の面の文字は？</p>
      {chosen && !correct && (
        <p className="answer-line">
          正しくは「{problem.answer}」（{problem.colors.join('・')} の {problem.target}）
        </p>
      )}
      <KanaPad
        onPick={pick}
        disabled={!!chosen}
        inactive={inactive}
        correct={chosen ? problem.answer : undefined}
        wrong={chosen && !correct ? chosen : undefined}
      />
      {chosen && !correct && (
        <button className="btn primary next-btn" onClick={onDone}>
          次へ
        </button>
      )}
    </div>
  );
}
