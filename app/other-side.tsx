import { useCallback, useState, useRef } from 'react';
import { requireNativeModule } from 'expo';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { OtherSideView, type LakeState, type LakeAction } from '../src/features/other-side';
import { openHelp, returnHome } from '../src/ui/route';

import { useApp } from '../src/providers/AppProvider';
import { useMusic } from '../src/ui/music';
const lake = requireNativeModule<{
  softTouch: () => Promise<void>;
  rainLake: (action: LakeAction) => Promise<void>;
  addListener: (
    event: 'onRainLake',
    listener: (state: LakeState) => void,
  ) => { remove: () => void };
}>('UnrushPrivacy');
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
  const { active } = useApp();
  const taps = useRef(useMusic().haptics);
  const focused = useIsFocused();
  const [state, setState] = useState(initial);
  const send = useCallback((action: LakeAction) => {
    if (action === 'taps' || action === 'quiet') taps.current = action === 'taps';
    void lake.rainLake(action).catch(() => {
      setState({
        ...initial,
        sensor: false,
        failed: true,
        phase: action === 'finish' ? 'clear' : action === 'start' ? 'raining' : 'ready',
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
        subscription.remove();
        void lake.rainLake('close').catch(() => undefined);
      };
    }, [send]),
  );
  return (
    <OtherSideView
      key={String(focused)}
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
