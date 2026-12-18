import { useIsFocused } from 'expo-router';
import { Together } from '../src/features/together';
import { client } from '../src/platform/circle.ios';
import { useApp } from '../src/providers/AppProvider';
import { openHelp, returnHome } from '../src/ui/route';
import { wallClock } from '../src/platform/runtime';
export default function TogetherRoute() {
  const app = useApp();
  const focused = useIsFocused();
  return (
    <Together
      active={app.active && focused}
      canSave={app.canSave}
      now={wallClock.nowMs}
      client={client}
      exit={returnHome}
      help={openHelp}
    />
  );
}
