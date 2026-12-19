import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useState } from 'react';
import type { Lake } from '../contracts/domain';
import { HomeView } from '../src/features/shell';
import { openExperience } from '../src/ui/route';
import { useApp } from '../src/providers/AppProvider';

export default function Home() {
  const app = useApp();
  const focused = useIsFocused();
  const endSession = app.endSession;
  const { canSave, deps } = app;
  const [lake, setLake] = useState<Lake | null>(null);
  useFocusEffect(
    useCallback(() => {
      endSession();
    }, [endSession]),
  );
  useFocusEffect(
    useCallback(() => {
      let live = true;
      if (!canSave) {
        setLake(null);
        return;
      }
      deps.repository
        .lake(deps.clock.nowMs())
        .then((value) => {
          if (live) setLake(value);
        })
        .catch(() => {
          if (live) setLake(null);
        });
      return () => {
        live = false;
      };
    }, [canSave, deps]),
  );
  return (
    <HomeView
      focused={focused}
      ephemeral={app.status === 'unavailable'}
      lake={app.lakeResting && lake?.returned ? { returned: null, held: true } : lake}
      openBoat={(id) => router.push({ pathname: '/boat/[id]', params: { id } })}
      open={(destination) => {
        if (
          destination === 'help' ||
          destination === 'waiting-room' ||
          destination === 'check-in' ||
          destination === 'settings'
        )
          router.push(`/${destination}`);
      }}
      choose={(experience) => {
        app.startSession('unsure', null, experience);
        openExperience(experience);
      }}
    />
  );
}
