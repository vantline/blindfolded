import type { ReactNode } from 'react';
import { go } from '../router';

/** ホーム以外の画面の共通ヘッダー：‹ / タイトル / 右端 */
export default function Header({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <header className="play-header">
      <button className="icon-btn" onClick={() => go('')} aria-label="メニューへ戻る">
        ‹
      </button>
      <h1>{title}</h1>
      <span className="play-header-right">{right}</span>
    </header>
  );
}
