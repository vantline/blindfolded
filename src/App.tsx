import { useEffect, useState } from 'react';
import Home from './features/Home';
import StickerDrill from './features/StickerDrill';
import LetterPairDrill from './features/LetterPairDrill';
import TimeAttack from './features/TimeAttack';
import SettingsScreen from './features/SettingsScreen';

export type Route = '' | 'edge' | 'corner' | 'lp' | 'ta' | 'settings';

const readRoute = (): Route => (location.hash.replace(/^#\/?/, '') as Route) || '';

export function go(route: Route) {
  location.hash = `#/${route}`;
}

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  switch (route) {
    case 'edge':
      return <StickerDrill key="edge" mode="edge" />;
    case 'corner':
      return <StickerDrill key="corner" mode="corner" />;
    case 'lp':
      return <LetterPairDrill />;
    case 'ta':
      return <TimeAttack />;
    case 'settings':
      return <SettingsScreen />;
    default:
      return <Home />;
  }
}
