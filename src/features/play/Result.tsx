import { fmtSec } from '../../lib/util';
import type { QuestionOutcome } from './types';

export default function Result({
  outcomes,
  onRetry,
  onMenu,
}: {
  outcomes: QuestionOutcome[];
  onRetry: () => void;
  onMenu: () => void;
}) {
  const ok = outcomes.filter((o) => o.correct).length;
  const total = outcomes.reduce((a, o) => a + o.ms, 0);
  const rate = outcomes.length ? Math.round((ok / outcomes.length) * 100) : 0;

  return (
    <div className="result">
      <p className="result-score">
        <strong>{ok}</strong> / {outcomes.length}
      </p>
      <dl className="result-stats">
        <div>
          <dt>正答率</dt>
          <dd>{rate}%</dd>
        </div>
        <div>
          <dt>合計時間</dt>
          <dd>{(total / 1000).toFixed(1)}秒</dd>
        </div>
        <div>
          <dt>1問の平均</dt>
          <dd>{outcomes.length ? (total / outcomes.length / 1000).toFixed(1) : '-'}秒</dd>
        </div>
      </dl>
      <ol className="result-list">
        {outcomes.map((o, i) => (
          <li key={i}>
            <span className={o.correct ? 'mark-ok' : 'mark-ng'}>{o.correct ? '○' : '×'}</span>
            <span>{o.label}</span>
            <span className="ms">{fmtSec(o.ms)}</span>
          </li>
        ))}
      </ol>
      <div className="tool-row">
        <button className="btn primary" onClick={onRetry}>
          もう一度
        </button>
        <button className="btn" onClick={onMenu}>
          メニューへ
        </button>
      </div>
    </div>
  );
}
