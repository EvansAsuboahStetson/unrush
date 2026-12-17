import { router, useIsFocused } from 'expo-router';
import { useRef } from 'react';
import { completeSession } from '../src/application/session';
import { FinishView } from '../src/features/finish';
import { useApp } from '../src/providers/AppProvider';
import { openHelp } from '../src/ui/route';

export default function Finish() {
  const app = useApp();
  const focus = useIsFocused();
  const attemptAt = useRef<number | null>(null);
  return (
    <FinishView
      before={app.session?.before ?? null}
      focus={focus}
      canSave={app.canSave}
      help={openHelp}
      home={() => {
        app.endSession();
        router.dismissTo('/home');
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
