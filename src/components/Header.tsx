import type { ReactNode } from 'react';
import { go } from '../App';

export default function Header({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <header className="header">
      <button className="icon-btn" onClick={() => go('')} aria-label="ホームに戻る">
        ‹
      </button>
      <h1>{title}</h1>
      <div className="header-right">{right}</div>
    </header>
  );
}
