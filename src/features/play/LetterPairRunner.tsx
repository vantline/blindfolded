import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Judgement } from '../../components/ui';
import { letterPairs } from '../../data/letterpairs';
import { db, toggleStar } from '../../db/db';
import { srsKey, type Grade } from '../../srs/scheduler';
import { fmtSec, imageUrl } from '../../lib/util';
import { AUTO_NEXT_MS, type RunnerProps } from './types';

const GRADE_LABEL = ['忘れた', 'あやしい', '覚えてた'] as const;

/** レターペア：2文字からイメージを思い出し、めくって自己評価する */
export default function LetterPairRunner({
  itemId,
  thresholds,
  showWord,
  onJudged,
  onDone,
}: RunnerProps & { showWord: boolean }) {
  const card = letterPairs.find((c) => c.id === itemId)!;
  const start = useRef(performance.now());
  const [flipMs, setFlipMs] = useState<number | null>(null);
  const [graded, setGraded] = useState<0 | 1 | 2 | null>(null);
  const starred = useLiveQuery(() => db.stars.get(srsKey('lp', itemId)), [itemId]);

  // 画像を先に読み込んでおく
  useEffect(() => {
    new Image().src = imageUrl(card.image);
  }, [card.image]);

  useEffect(() => {
    if (graded !== null && graded > 0) {
      const t = window.setTimeout(onDone, AUTO_NEXT_MS);
      return () => window.clearTimeout(t);
    }
  }, [graded, onDone]);

  function flip() {
    if (flipMs === null) setFlipMs(Math.round(performance.now() - start.current));
  }

  function grade(g: 0 | 1 | 2) {
    if (flipMs === null || graded !== null) return;
    setGraded(g);
    // 覚えてた＋めくるのが速ければ Easy
    const finalGrade: Grade = g === 2 && flipMs <= thresholds.fastMs ? 3 : g;
    onJudged({
      itemId,
      correct: g > 0,
      grade: finalGrade,
      ms: flipMs,
      answer: GRADE_LABEL[g],
      label: `${card.pair}　${card.word}`,
    });
  }

  const flipped = flipMs !== null;

  return (
    <div className="runner">
      <div className="stage lp-stage" onClick={flip} role="button" aria-label={flipped ? card.word : 'めくる'}>
        {!flipped ? (
          <>
            <span className="lp-pair">{card.pair}</span>
            <span className="lp-hint">タップでめくる</span>
          </>
        ) : (
          <>
            <img src={imageUrl(card.image)} alt={card.word} />
            <span className="lp-word">{showWord ? card.word : ' '}</span>
            <span className="lp-hint">
              {card.pair}・{fmtSec(flipMs)}
            </span>
          </>
        )}
        <button
          className={`star ${starred ? 'on' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            void toggleStar('lp', itemId);
          }}
          aria-label="★をつける"
          aria-pressed={!!starred}
        >
          ★
        </button>
        <Judgement result={graded === null ? null : graded > 0 ? 'ok' : 'ng'} />
      </div>

      {!flipped ? (
        <div className="tool-row">
          <button className="btn primary" onClick={flip}>
            めくる
          </button>
        </div>
      ) : (
        <div className="grade-row">
          {([0, 1, 2] as const).map((g) => (
            <button key={g} className={`grade g${g}`} disabled={graded !== null} onClick={() => grade(g)}>
              {GRADE_LABEL[g]}
            </button>
          ))}
        </div>
      )}

      {graded === 0 && (
        <button className="btn primary next-btn" onClick={onDone}>
          次へ
        </button>
      )}
    </div>
  );
}
