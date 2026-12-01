import { useEffect, useState } from 'react';
import { isMode } from './modes';
import type { Mode } from './srs/scheduler';

export type Route =
  | { name: 'home' }
  | { name: 'play'; mode: Mode }
  | { name: 'manual' }
  | { name: 'stats' }
  | { name: 'settings' }
  | { name: 'about' };

export function parseHash(hash: string): Route {
  const [a, b] = hash.replace(/^#\/?/, '').split('/');
  if (a === 'play' && isMode(b)) return { name: 'play', mode: b };
  if (a === 'manual' || a === 'stats' || a === 'settings' || a === 'about') return { name: a };
  return { name: 'home' }; // 不明なハッシュはホーム
}

export function go(path: string) {
  location.hash = `#/${path}`;
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash(location.hash));
      window.scrollTo(0, 0); // 画面遷移時は一番上へ
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return route;
}
