import { useCallback, useState, useRef } from 'react';
import { requireNativeModule } from 'expo';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { OtherSideView, type LakeState, type LakeAction } from '../src/features/other-side';
import { openHelp, returnHome } from '../src/ui/route';

import type { lakeTools } from '../src/platform/lake';
import { useApp } from '../src/providers/AppProvider';
import { useMusic } from '../src/ui/music';
const lake = requireNativeModule<
  ReturnType<typeof lakeTools> & {
    softTouch: () => Promise<void>;
    rainLake: (action: LakeAction) => Promise<void>;
    addListener: (
      event: 'onRainLake',
      listener: (state: LakeState) => void,
    ) => { remove: () => void };
  }
>('UnrushPrivacy');

const pulse = () => {
  void lake.softTouch().catch(() => undefined);
};
const initial: LakeState = {
  seconds: 90,
  haptics: false,
  phase: 'ready',
  sound: false,
  muted: false,
  failed: false,
  sensor: true,
};
export default function OtherSide() {
  const { active, deps, canSave, privateUI } = useApp();
  const taps = useRef(useMusic().haptics);
  const visit = useRef(0);
  const focused = useIsFocused();
  const [state, setState] = useState(initial);
  const send = useCallback((action: LakeAction) => {
    const token = visit.current;
    void lake
      .rainLake(action)
      .then(() => {
        if (token === visit.current && (action === 'taps' || action === 'quiet'))
          taps.current = action === 'taps';
      })
      .catch(() => {
        if (token !== visit.current) return;
        setState((previous) => {
          switch (action) {
            case 'open':
              return { ...previous, sensor: false };
            case 'start':
              return previous.phase === 'ready'
                ? { ...previous, phase: 'raining', sensor: false }
                : previous;
            case 'finish':
              return { ...previous, phase: 'clear', sound: false };
            case 'mute':
            case 'sound':
              return { ...previous, failed: true };
            default:
              return previous;
          }
        });
      });
  }, []);
  useFocusEffect(
    useCallback(() => {
      setState(initial);
      const subscription = lake.addListener('onRainLake', setState);
      send('open');
      if (taps.current) send('taps');
      return () => {
        visit.current++;
        subscription.remove();
        void lake.rainLake('close').catch(() => undefined);
      };
    }, [send]),
  );
  return (
    <OtherSideView
      key={String(focused)}
      tools={lake}
      plan={canSave && privateUI ? () => router.push('/experience/enough') : undefined}
      now={deps?.clock.nowMs}
      active={active}
      focused={focused}
      state={state}
      send={send}
      pulse={pulse}
      exit={returnHome}
      help={openHelp}
    />
  );
}
