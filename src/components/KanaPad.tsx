import { KANA_ROWS } from '../data/kana';

interface Props {
  onPick: (kana: string) => void;
  /** 正解として示すかな */
  correct?: string;
  /** 誤って選んだかな */
  wrong?: string;
  disabled?: boolean;
}

export default function KanaPad({ onPick, correct, wrong, disabled }: Props) {
  return (
    <div className="kana-pad">
      {KANA_ROWS.flat().map((k) => (
        <button
          key={k}
          className={`kana ${k === correct ? 'is-correct' : ''} ${k === wrong ? 'is-wrong' : ''}`}
          onPointerDown={(e) => {
            // タップ即反応（click の遅延を避ける）
            e.preventDefault();
            if (!disabled) onPick(k);
          }}
        >
          {k}
        </button>
      ))}
    </div>
  );
}
