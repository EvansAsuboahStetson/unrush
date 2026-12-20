import { router, useIsFocused } from 'expo-router';
import { Shore } from '../src/features/shore';
import { useApp } from '../src/providers/AppProvider';
import { lakeTools } from '../src/platform/lake';
import { openHelp, returnHome } from '../src/ui/route';
const tools = lakeTools();
export default function ShoreRoute() {
  const { active } = useApp();
  const focus = useIsFocused();
  return (
    <Shore
      live={active && focus}
      read={tools.shore}
      exit={returnHome}
      help={openHelp}
      list={() => router.push('/waiting-room')}
    />
  );
}
