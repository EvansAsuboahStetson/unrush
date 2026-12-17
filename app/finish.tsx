import { useIsFocused } from 'expo-router';
import { useRef } from 'react';
import { completeSession } from '../src/application/session';
import { FinishView } from '../src/features/finish';
import { useApp } from '../src/providers/AppProvider';
import { openHelp, returnHome } from '../src/ui/route';

export default function Finish() {
  const app = useApp();
  const focus = useIsFocused();
  const attemptAt = useRef<number | null>(null);
  return (
    <FinishView
      before={app.session?.before ?? null}
      focus={focus}
      showExit={app.session?.experience === 'perspective'}
      canSave={app.canSave}
      help={openHelp}
      home={() => {
        app.endSession();
        returnHome();
      }}
      save={async (rating) => {
        const now = attemptAt.current ?? app.deps.clock.nowMs();
        attemptAt.current = now;
        await completeSession(app.session, rating, true, {
          ...app.deps,
          clock: { nowMs: () => now },
        });
      }}
    />
  );
}
