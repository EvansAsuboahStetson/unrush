import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { createElapsedClock } from '../../src/platform/runtime';
import { SlowView } from '../../src/features/slow';
import { useApp } from '../../src/providers/AppProvider';
import { finishExercise, returnHome, openHelp } from '../../src/ui/route';

export default function Slow() {
  const { invitation } = useLocalSearchParams<{ invitation?: string }>();
  const focus = useIsFocused();
  const app = useApp();
  const now = useMemo(() => createElapsedClock(), []);
  return (
    <SlowView
      invitation={invitation}
      focus={focus}
      now={now}
      active={app.active}
      help={openHelp}
      back={() => {
        app.endSession();
        returnHome();
      }}
      finish={finishExercise}
      complete={(index) => {
        app.carryWorld(index);
        if (app.session?.before != null) finishExercise();
        else {
          app.endSession();
          returnHome();
        }
      }}
    />
  );
}
