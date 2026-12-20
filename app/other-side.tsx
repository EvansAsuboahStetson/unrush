import { useCallback, useState } from 'react';
import { requireNativeModule } from 'expo';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { OtherSideView, type LakeState, type LakeAction } from '../src/features/other-side';
import { openHelp, returnHome } from '../src/ui/route';

const lake = requireNativeModule<{
  rainLake: (action: LakeAction) => Promise<void>;
  addListener: (
    event: 'onRainLake',
    listener: (state: LakeState) => void,
  ) => { remove: () => void };
}>('UnrushPrivacy');
const initial: LakeState = {
  phase: 'ready',
  sound: false,
  muted: false,
  failed: false,
  sensor: true,
};
export default function OtherSide() {
  const focused = useIsFocused();
  const [state, setState] = useState(initial);
  const send = useCallback((action: LakeAction) => {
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
      return () => {
        subscription.remove();
        void lake.rainLake('close').catch(() => undefined);
      };
    }, [send]),
  );
  return (
    <OtherSideView focused={focused} state={state} send={send} exit={returnHome} help={openHelp} />
  );
}
