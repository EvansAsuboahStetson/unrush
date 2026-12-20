import { useIsFocused } from 'expo-router';
import { useMemo } from 'react';
import { OtherSideView } from '../src/features/other-side';
import { createElapsedClock } from '../src/platform/runtime';
import { nativeSurface } from '../src/platform/surface.ios';
import { useApp } from '../src/providers/AppProvider';
import { openHelp, returnHome } from '../src/ui/route';

export default function OtherSide() {
  const focus = useIsFocused();
  const app = useApp();
  const now = useMemo(() => createElapsedClock(), []);
  const surface = useMemo(() => nativeSurface(), []);
  return (
    <OtherSideView
      focus={focus}
      active={app.active}
      now={now}
      surface={surface}
      help={openHelp}
      exit={returnHome}
    />
  );
}
