import Home from './home';
import Welcome from './welcome';
import { useApp } from '../src/providers/AppProvider';
import { Busy, Screen } from '../src/ui/primitives';

export default function Index() {
  const app = useApp();
  if (app.status === 'loading')
    return (
      <Screen title="unrush.">
        <Busy />
      </Screen>
    );
  return app.accepted ? <Home /> : <Welcome />;
}
