import { useEffect, type ReactNode } from 'react';

/** 画面の中身を切り替えるタブ */
export function Tabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** 2〜3択の切り替え */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** 下から出るボトムシート */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="閉じる">
            ×
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

/** 出題エリアに重ねる大きな ○ / × */
export function Judgement({ result }: { result: 'ok' | 'ng' | null }) {
  if (!result) return null;
  return (
    <svg className={`judgement ${result}`} viewBox="0 0 100 100" aria-label={result === 'ok' ? '正解' : '不正解'}>
      {result === 'ok' ? (
        <>
          <circle cx="50" cy="50" r="34" className="j-border" />
          <circle cx="50" cy="50" r="34" className="j-mark" />
        </>
      ) : (
        <>
          <path d="M22 22 L78 78 M78 22 L22 78" className="j-border" />
          <path d="M22 22 L78 78 M78 22 L22 78" className="j-mark" />
        </>
      )}
    </svg>
  );
}
