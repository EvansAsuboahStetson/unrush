import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useState } from 'react';
import type { Lake } from '../contracts/domain';
import { visibleLake } from '../src/domain/revisit';
import { HomeView } from '../src/features/shell';
import { openExperience } from '../src/ui/route';
import { useApp } from '../src/providers/AppProvider';

export default function Home() {
  const app = useApp();
  const focused = useIsFocused();
  const [trace, setTrace] = useState<number | null>(null);
  const takeWorld = app.takeWorld;
  useFocusEffect(
    useCallback(() => {
      const world = takeWorld?.();
      if (world == null) return;
      setTrace(world);
      const timeout = setTimeout(() => setTrace(null), 6100);
      return () => {
        clearTimeout(timeout);
        setTrace(null);
      };
    }, [takeWorld]),
  );
  const endSession = app.endSession;
  const { canSave, deps, lakeResting } = app;
  const [lake, setLake] = useState<Lake | null>(null);
  useFocusEffect(
    useCallback(() => {
      endSession();
    }, [endSession]),
  );
  useFocusEffect(
    useCallback(() => {
      let live = true;
      setLake(null);
      if (!canSave) return;
      let timer: ReturnType<typeof setTimeout> | undefined;
      async function refresh() {
        try {
          const value = await deps.repository.lake(deps.clock.nowMs());
          if (!live) return;
          setLake(value);
          if (value.held && !value.returned && !lakeResting) {
            timer = setTimeout(refresh, 5000);
          }
        } catch {
          if (live) setLake(null);
        }
      }
      void refresh();
      return () => {
        live = false;
        clearTimeout(timer);
      };
    }, [canSave, deps, lakeResting]),
  );
  return (
    <HomeView
      trace={trace}
      focused={focused}
      ephemeral={app.status === 'unavailable'}
      lake={visibleLake(lake, app.lakeResting)}
      openBoat={(id) => router.push({ pathname: '/boat/[id]', params: { id } })}
      open={(destination) => {
        if (
          destination === 'shore' ||
          destination === 'other-side' ||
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
