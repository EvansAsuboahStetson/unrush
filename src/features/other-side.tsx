import { useEffect, useState } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { getContent } from '../content/registry';
import { WeatherLayer } from '../ui/atmosphere';
import { useMusic } from '../ui/music';
import { useReducedMotion } from '../ui/motion';
import { Button, Copy, Screen } from '../ui/primitives';

export type LakeState = {
  phase: 'ready' | 'raining' | 'clear';
  sensor: boolean;
  sound: boolean;
  failed: boolean;
  muted: boolean;
};
export type LakeAction = 'open' | 'close' | 'sound' | 'mute' | 'start' | 'finish';

function RainScene({ clear, focused }: { clear: boolean; focused: boolean }) {
  const reduce = useReducedMotion();
  const [storm] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduce || !clear) {
      storm.setValue(clear ? 0 : 1);
      return;
    }
    const fade = Animated.timing(storm, { toValue: 0, duration: 1500, useNativeDriver: true });
    fade.start();
    return () => fade.stop();
  }, [clear, reduce, storm]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden>
      <Image source={require('../../assets/dream-lake.png')} style={styles.photo} />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: storm }]}>
        <Image source={require('../../assets/sky-night.jpg')} style={styles.photo} />
        <WeatherLayer focused={focused && !clear} override="Rain" />
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#04182540' }]} />
    </View>
  );
}

export function OtherSideView({
  state,
  send,
  focused,
  exit,
  help,
}: {
  state: LakeState;
  send: (action: LakeAction) => void;
  focused: boolean;
  exit: () => void;
  help: () => void;
}) {
  const copy = getContent().otherSide;
  const clear = state.phase === 'clear';
  const ready = state.phase === 'ready';
  const { haptics, touch } = useMusic();
  useEffect(() => {
    if (!focused || !haptics || state.phase !== 'raining') return;
    const taps = [160, 2400, 5900, 11200].map((ms) => setTimeout(touch, ms));
    return () => taps.forEach(clearTimeout);
  }, [focused, haptics, state.phase, touch]);
  return (
    <Screen
      title={clear ? copy.end : copy.title}
      brand
      showMusic={false}
      exit={exit}
      help={help}
      focus={focused}
      background={<RainScene clear={clear} focused={focused} />}
      contentStyle={[styles.body, clear && styles.clear]}
      headingStyle={styles.heading}
    >
      {!clear && (
        <View style={styles.panel}>
          <Copy editorial centered>
            {ready ? (state.sensor ? copy.prompt : copy.fallback) : copy.during}
          </Copy>
          <Button
            label={copy.sound}
            checkbox
            selected={state.sound}
            onPress={() => send(state.sound ? 'mute' : 'sound')}
          />
          <Copy muted>{copy.detail}</Copy>
          {state.failed && <Copy>{copy.failed}</Copy>}
          {state.muted && <Copy>{copy.muted}</Copy>}
          <Button
            label={ready ? copy.start : copy.finish}
            centered
            onPress={() => send(ready ? 'start' : 'finish')}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  body: { flexGrow: 1, justifyContent: 'space-between' },
  clear: { justifyContent: 'flex-end', paddingBottom: 90 },
  heading: { textAlign: 'center', textShadowColor: '#041825', textShadowRadius: 10 },
  panel: { padding: 18, gap: 14, backgroundColor: '#092332BB', borderRadius: 26 },
});
