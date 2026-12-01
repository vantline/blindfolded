import { Fragment } from 'react';
import { KANA_GROUPS } from '../data/kana';

interface Props {
  onPick: (kana: string) => void;
  /** 正解として示すかな */
  correct?: string;
  /** 誤って選んだかな */
  wrong?: string;
  disabled?: boolean;
  /** 押せないかな（バッファなど） */
  inactive?: Set<string>;
}

/** かな24文字の回答パッド（行ごとに1段。左に「あ行」などのラベル） */
export default function KanaPad({ onPick, correct, wrong, disabled, inactive }: Props) {
  return (
    <div className={`kana-pad ${disabled ? 'is-disabled' : ''}`}>
      {KANA_GROUPS.map((g) => (
        <Fragment key={g.label}>
          <span className="kana-row-label">{g.label}</span>
          {g.kana.map((k) => (
            <button
              key={k}
              className={`kana ${k === correct ? 'is-correct' : ''} ${k === wrong ? 'is-wrong' : ''}`}
              disabled={inactive?.has(k)}
              onPointerDown={(e) => {
                // タップ即反応（click の遅延を避け、反応時間を正確に測る）
                e.preventDefault();
                if (!disabled && !inactive?.has(k)) onPick(k);
              }}
            >
              {k}
            </button>
          ))}
        </Fragment>
      ))}
    </div>
  );
}
