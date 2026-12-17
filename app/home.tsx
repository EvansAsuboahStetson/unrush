import { router, useIsFocused } from 'expo-router';
import { HomeView } from '../src/features/shell';
import { useApp } from '../src/providers/AppProvider';

export default function Home() {
  const app = useApp();
  const focused = useIsFocused();
  return (
    <HomeView
      focused={focused}
      ephemeral={app.status === 'unavailable'}
      open={(destination) => {
        if (destination === 'help') router.push('/help');
      }}
      choose={(experience) => app.startSession('unsure', null, experience)}
    />
  );
}
