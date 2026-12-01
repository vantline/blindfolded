import { useRoute } from './router';
import Home from './features/Home';
import Play from './features/play/Play';
import Manual from './features/Manual';
import Stats from './features/stats/Stats';
import SettingsScreen from './features/SettingsScreen';
import About from './features/About';

export default function App() {
  const route = useRoute();

  switch (route.name) {
    case 'play':
      // モードが変わったら作り直す
      return <Play key={route.mode} mode={route.mode} />;
    case 'manual':
      return <Manual />;
    case 'stats':
      return <Stats />;
    case 'settings':
      return <SettingsScreen />;
    case 'about':
      return <About />;
    default:
      return <Home />;
  }
}
