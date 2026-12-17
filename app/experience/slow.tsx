import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { SlowView } from '../../src/features/slow';
import { useApp } from '../../src/providers/AppProvider';
import { finishExercise, goBack, openHelp } from '../../src/ui/route';

export default function Slow() {
  const { invitation } = useLocalSearchParams<{ invitation?: string }>();
  const focus = useIsFocused();
  const app = useApp();
  const now = useMemo(() => {
    const startWall = Date.now();
    const startMonotonic = performance.now();
    return () => Math.max(Date.now() - startWall, performance.now() - startMonotonic);
  }, []);
  return (
    <SlowView
      invitation={invitation}
      focus={focus}
      now={now}
      active={app.active}
      help={openHelp}
      back={goBack}
      finish={finishExercise}
    />
  );
}
