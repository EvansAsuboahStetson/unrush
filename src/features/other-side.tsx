import { useEffect, useState } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { getContent } from '../content/registry';
import { WeatherLayer } from '../ui/atmosphere';
import { WetGlass } from '../ui/wet-glass';
import { PassageArt } from '../ui/passage-art';
import { useReducedMotion } from '../ui/motion';
import { Button, Copy, Screen, Field } from '../ui/primitives';

export type LakeState = {
  phase: 'ready' | 'raining' | 'clear';
  seconds: 60 | 90 | 180 | 300;
  haptics: boolean;
  sensor: boolean;
  sound: boolean;
  failed: boolean;
  muted: boolean;
};
export type LakeAction =
  | '60'
  | '90'
  | '180'
  | '300'
  | 'taps'
  | 'quiet'
  | 'open'
  | 'close'
  | 'sound'
  | 'mute'
  | 'start'
  | 'finish';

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
      {clear && focused && !reduce && <WetGlass />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#04182540' }]} />
    </View>
  );
}

// The text lives only as long as the visible field. Lock, blur and release unmount it.
function TemporaryThought() {
  const [words, setWords] = useState('');
  return (
    <Field
      testID="rain-draft"
      label={getContent().otherSide.note}
      value={words}
      onChangeText={setWords}
      maxLength={280}
      multiline
    />
  );
}

export function OtherSideView({
  state,
  send,
  active = true,
  focused,
  exit,
  help,
}: {
  state: LakeState;
  send: (action: LakeAction) => void;
  active?: boolean;
  focused: boolean;
  exit: () => void;
  help: () => void;
}) {
  const copy = getContent().otherSide;
  const clear = state.phase === 'clear';
  const ready = state.phase === 'ready';
  const [options, setOptions] = useState(false);
  const [item, setItem] = useState<'stone' | 'boat' | null>(null);
  const length = (seconds: number) =>
    seconds === 90 ? '90 seconds' : seconds === 60 ? '1 minute' : seconds / 60 + ' minutes';
  return (
    <Screen
      title={clear ? copy.end : copy.title}
      brand
      showMusic={false}
      exit={exit}
      help={help}
      focus={focused}
      scrollKey={state.phase}
      background={<RainScene clear={clear} focused={focused && active} />}
      contentStyle={[styles.body, clear && styles.clear]}
      headingStyle={styles.heading}
    >
      {!clear && item && (
        <PassageArt scene={item} height={150} active={active && focused} released={!ready} />
      )}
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
          <Copy muted>{copy.detail.replace('{length}', length(state.seconds))}</Copy>
          {ready && (
            <Button
              quiet
              centered
              label={options ? copy.hide : copy.options}
              onPress={() => {
                setOptions(!options);
                if (options) setItem(null);
              }}
            />
          )}
          {ready && options && (
            <>
              <Copy>{copy.length}</Copy>
              <View accessibilityRole="radiogroup" style={styles.row}>
                {([60, 90, 180, 300] as const).map((n) => (
                  <Button
                    key={n}
                    label={length(n)}
                    selected={state.seconds === n}
                    onPress={() => send(`${n}`)}
                  />
                ))}
              </View>
              <Button
                checkbox
                label={copy.haptics}
                selected={state.haptics}
                onPress={() => send(state.haptics ? 'quiet' : 'taps')}
              />
              <Button
                checkbox
                label={copy.release}
                selected={!!item}
                onPress={() => setItem(item ? null : 'stone')}
              />
              {item && (
                <>
                  <Copy muted>{copy.discard}</Copy>
                  <View accessibilityRole="radiogroup" style={styles.row}>
                    {(['stone', 'boat'] as const).map((id) => (
                      <Button
                        key={id}
                        selected={item === id}
                        label={copy[id]}
                        onPress={() => setItem(id)}
                      />
                    ))}
                  </View>
                  {focused && active && <TemporaryThought />}
                </>
              )}
            </>
          )}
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
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photo: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  body: { flexGrow: 1, justifyContent: 'space-between' },
  clear: { justifyContent: 'flex-end', paddingBottom: 90 },
  heading: { textAlign: 'center', textShadowColor: '#041825', textShadowRadius: 10 },
  panel: { padding: 18, gap: 14, backgroundColor: '#092332BB', borderRadius: 26 },
});
