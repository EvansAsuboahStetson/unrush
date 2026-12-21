import { shoreInk } from './shore';
import { postcardScene } from '../domain/postcard';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  useWindowDimensions,
  AccessibilityInfo,
  Animated,
  Image,
  StyleSheet,
  View,
} from 'react-native';
import { getContent } from '../content/registry';
import { WeatherLayer, useSky } from '../ui/atmosphere';
import { Air, Water } from '../ui/shore';

import { lakeTools } from '../platform/lake';
import { stroke, wash } from '../domain/shore';
import type { Ink } from '../domain/ink';
import { WetGlass } from '../ui/wet-glass';
import { PassageArt } from '../ui/passage-art';
import { useReducedMotion } from '../ui/motion';
import { Button, Copy, Screen, Field } from '../ui/primitives';

export type LakeState = {
  phase: 'ready' | 'raining' | 'clear';
  seconds: 60 | 90 | 180 | 300 | 900 | 1800;
  thunder?: boolean;
  haptics: boolean;
  sensor: boolean;
  sound: boolean;
  failed: boolean;
  muted: boolean;
};
export type LakeAction =
  | 'waitForLift'
  | 'noObject'
  | '60'
  | '90'
  | '180'
  | '300'
  | '900'
  | '1800'
  | 'thunder'
  | 'plain'
  | 'wave0'
  | 'wave1'
  | 'wave2'
  | 'wave3'
  | 'taps'
  | 'quiet'
  | 'open'
  | 'close'
  | 'sound'
  | 'mute'
  | 'start'
  | 'finish';

function RainScene({
  clear,
  focused,
  dim,
  month,
}: {
  clear: boolean;
  focused: boolean;
  dim: boolean;
  month: number;
}) {
  const { phase } = useSky();
  const reduce = useReducedMotion();
  const [shade] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const light = Animated.timing(shade, {
      toValue: dim ? 0.96 : 0,
      duration: reduce ? 0 : dim ? 2400 : 600,
      useNativeDriver: true,
    });
    light.start();
    return () => light.stop();
  }, [dim, reduce, shade]);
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
      <Image
        source={
          phase === 'day' || phase === 'dawn'
            ? require('../../assets/still-lake.jpg')
            : require('../../assets/dream-lake.jpg')
        }
        style={styles.photo}
      />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: storm }]}>
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: phase === 'night' ? '#00183266' : '#10253742' },
          ]}
        />
        <WeatherLayer focused={focused && !clear} override="Rain" />
      </Animated.View>
      <Air month={month} live={focused && !dim && !clear} />
      {phase === 'dawn' && <WeatherLayer focused={focused} override="Mist" />}
      {clear && focused && !reduce && <WetGlass />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#04182540' }]} />
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: '#00030a', opacity: shade }]}
      />
    </View>
  );
}

function LakeObject({
  ink,
  amount,
  item,
  words,
  released,
  visible,
}: {
  ink: Ink;
  amount: number;
  item: 'stone' | 'boat';
  words: string;
  released: boolean;
  visible: boolean;
}) {
  return (
    <View
      testID="lake-object"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.lake}
    >
      {item === 'stone' && (
        <Image
          source={require('../../assets/still-lake.jpg')}
          accessible={false}
          style={styles.photo}
        />
      )}
      <PassageArt
        scene={item}
        height={175}
        ink={ink}
        progress={amount}
        active={visible && (released || (amount > 0 && amount < 1))}
        words={words.trim().slice(0, 64)}
        released={released}
      />
    </View>
  );
}

export function OtherSideView({
  plan,
  now = Date.now,
  tools,
  state,
  send,
  pulse,
  active = true,
  focused,
  exit,
  help,
}: {
  now?: () => number;
  plan?: () => void;
  tools?: ReturnType<typeof lakeTools>;
  state: LakeState;
  pulse?: () => void;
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
  const [words, setWords] = useState('');
  const [finished, setFinished] = useState(false);
  const pulsed = useRef(false);
  const reduced = useReducedMotion();
  const visible = active && focused;
  const done = finished || (clear && reduced && visible);
  const releasing = clear && visible && !done;
  const line = item === 'stone' ? copy.stoneGone : copy.boatGone;
  if (words && (!visible || done)) setWords('');
  useEffect(() => {
    if (!releasing || !item) return;
    const erase = setTimeout(() => setWords(''), 1650);
    const end = setTimeout(() => setFinished(true), 3300);
    return () => {
      clearTimeout(erase);
      clearTimeout(end);
    };
  }, [releasing, item]);
  useEffect(() => {
    if (!visible || !clear || item !== 'stone' || !state.haptics || pulsed.current || finished)
      return;
    const timer = setTimeout(
      () => {
        pulsed.current = true;
        pulse?.();
      },
      reduced ? 0 : 1650,
    );
    return () => clearTimeout(timer);
  }, [clear, visible, item, state.haptics, finished, pulse, reduced]);
  useEffect(() => {
    if (!visible || !done || !item) return;
    const timer = setTimeout(
      () => AccessibilityInfo.announceForAccessibilityWithOptions(line, { queue: true }),
      300,
    );
    return () => clearTimeout(timer);
  }, [visible, done, item, line]);
  const [visit, dive] = useState<LakeState['phase']>();
  const { height } = useWindowDimensions();
  if (visit && visit !== state.phase) dive(undefined);
  const [map, shore] = useState<number[]>([]);
  const [dim, darken] = useState(false);
  const [ink, draw] = useState<Ink>([]);
  const [pad, toggle] = useState(false);
  const [amount, fade] = useState(0);
  const [issue, error] = useState(false);
  const { phase } = useSky();
  const recorded = useRef(false);
  const scene = useRef<ReturnType<typeof postcardScene> | undefined>(undefined);
  const held = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const fail = () => error(true);
  function change(action: 'enable' | 'clear' | 'drop') {
    tools?.shore(action).then(shore).catch(fail);
  }
  useEffect(() => {
    if (tools?.shore) tools.shore('read').then(shore).catch(fail);
  }, [tools]);
  useEffect(() => {
    if (!visible || !clear || recorded.current) return;
    recorded.current = true;
    scene.current = postcardScene(now(), item, !!state.thunder);
    if (item === 'stone' && map.length) tools?.shore('drop').then(shore).catch(fail);
    if (item) tools?.lakeRipple?.().catch(fail);
  }, [visible, clear, item, tools, map.length, now, state.thunder]);
  const hasInk = !!(words || ink.length);
  const silentWash = reduced && state.phase === 'raining';
  if (ink.length && (!visible || done || !item || silentWash || (releasing && amount >= 0.99)))
    draw([]);
  if (silentWash && words) setWords('');
  if (dim && (clear || !visible)) darken(false);
  useEffect(() => {
    if (!visible || state.phase !== 'raining') return;
    if (reduced || !item || !hasInk) return;
    let frame = 0;
    const timer = setInterval(() => {
      frame++;
      fade(frame / 60);
      if (frame >= 60) {
        clearInterval(timer);
        setWords('');
        draw([]);
      }
    }, 80);
    return () => clearInterval(timer);
  }, [state.phase, visible, reduced, item, hasInk]);
  useEffect(() => {
    return () => clearInterval(held.current);
  }, [visible, clear]);
  const inline = ready && options;
  const art = item && !done && (
    <LakeObject
      item={item}
      visible={visible}
      ink={ink}
      amount={amount}
      words={wash(words.trim().slice(0, 64), amount)}
      released={releasing}
    />
  );
  const length = (seconds: LakeState['seconds']) => copy.durations[seconds];
  const shoreChoice = tools?.shore && (
    <>
      <Button
        checkbox
        label={copy.shore}
        selected={map.length > 0}
        onPress={() =>
          map.length
            ? Alert.alert(copy.clearShore, copy.shoreInfo, [
                { text: copy.cancel, style: 'cancel' },
                {
                  text: copy.clearShore,
                  style: 'destructive',
                  onPress: () => change('clear'),
                },
              ])
            : change('enable')
        }
      />
      <Copy muted>{copy.shoreInfo}</Copy>
    </>
  );
  if (visit === state.phase) {
    const stones = shoreInk(map);
    return (
      <Screen
        key="below"
        title={copy.shoreTitle}
        headingStyle={styles.heading}
        showMusic={false}
        exit={exit}
        help={help}
        focus={visible}
        leadingControl={<Button quiet label={copy.shoreBack} onPress={() => dive(undefined)} />}
        background={
          <View
            style={StyleSheet.absoluteFill}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
          >
            <Image style={styles.photo} source={require('../../assets/underwater.jpg')} />
            <PassageArt scene="underwater" height={height} active={visible} ink={stones} />
          </View>
        }
      >
        <View style={styles.panel}>
          {shoreChoice}
          {issue && <Copy>{copy.error}</Copy>}
        </View>
      </Screen>
    );
  }
  return (
    <Screen
      title={clear ? copy.end : phase === 'night' ? copy.night : copy.title}
      brand
      leadingControl={
        ((ready && options) || clear) && !dim ? (
          <Button label={copy.shoreTitle} onPress={() => dive(state.phase)} />
        ) : undefined
      }
      showMusic={false}
      exit={() => {
        setWords('');
        exit();
      }}
      help={help}
      focus={visible}
      revealEnd={inline && !!item}
      scrollKey={inline ? undefined : state.phase}
      background={
        <RainScene
          month={new Date(now()).getMonth()}
          dim={dim}
          clear={clear}
          focused={focused && active}
        />
      }
      contentStyle={[
        styles.body,
        clear && styles.clear,
        inline && { justifyContent: 'flex-start' },
      ]}
      beforeTitle={
        !inline && (phase === 'night' || phase === 'dusk') && !dim ? (
          clear ? (
            <View style={{ height: 124 }} />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.hold}
              onLongPress={() => darken(true)}
              onAccessibilityTap={() => darken(true)}
              style={{ height: 106, width: 164, alignSelf: 'center' }}
            />
          )
        ) : undefined
      }
      headingStyle={[styles.heading, dim && { opacity: 0 }]}
    >
      {!inline && visible && !dim && (!item || done) && (
        <Water
          map={map}
          play={(x) => {
            if (state.sound && state.phase === 'raining')
              send(x < 0.25 ? 'wave0' : x < 0.5 ? 'wave1' : x < 0.75 ? 'wave2' : 'wave3');
          }}
        />
      )}
      {dim && <Button quiet centered label={copy.wake} onPress={() => darken(false)} />}
      {!inline &&
        !dim &&
        (item === 'stone' && state.phase === 'raining' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.breath}
            onPressIn={() => {
              if (state.haptics) {
                pulse?.();
                held.current = setInterval(() => pulse?.(), 1100);
              }
            }}
            onPressOut={() => clearInterval(held.current)}
            onLongPress={() => {
              clearInterval(held.current);
              send('finish');
            }}
            delayLongPress={2800}
          >
            {art}
            <Copy centered>{copy.breath}</Copy>
          </Pressable>
        ) : (
          art
        ))}
      {clear && tools?.postcard && (!item || done) && (
        <View style={styles.panel}>
          <Button
            quiet
            centered
            label={copy.share}
            onPress={() =>
              tools
                .postcard(
                  JSON.stringify({
                    scene: scene.current ?? postcardScene(now(), item, !!state.thunder),
                    copy: copy.postcard,
                    reduced,
                  }),
                )
                .catch(fail)
            }
          />
          <Copy muted centered>
            {copy.shareHint}
          </Copy>
        </View>
      )}
      {issue && <Copy>{copy.error}</Copy>}
      {clear && item && done && <Copy centered>{line}</Copy>}
      {!clear && !dim && (
        <View style={styles.panel}>
          {ready && phase === 'night' && options && !item && (
            <Button
              centered
              primary
              label={copy.bedtime}
              onPress={() => {
                setOptions(true);
                setItem('stone');
                send('waitForLift');
                send('900');
              }}
            />
          )}
          <Copy editorial centered>
            {ready && options && phase === 'night' && item
              ? copy.nightPrompt
              : ready
                ? state.sensor
                  ? copy.prompt
                  : copy.fallback
                : copy.during}
          </Copy>
          <Button
            label={copy.sound}
            checkbox
            selected={state.sound}
            onPress={() => send(state.sound ? 'mute' : 'sound')}
          />
          <Copy muted>
            {state.sound || options
              ? copy.detail.replace('{length}', length(state.seconds))
              : copy.lockHint}
          </Copy>
          {ready && (
            <Button
              quiet
              centered
              label={options ? copy.hide : copy.options}
              onPress={() => {
                setOptions(!options);
              }}
            />
          )}
          {ready && options && (
            <>
              {!item && plan && <Button label={getContent().enough.title} onPress={plan} />}
              <Copy>{copy.length}</Copy>
              <View accessibilityRole="radiogroup" style={styles.row}>
                {([60, 90, 180, 300, 900, 1800] as const).map((n) => (
                  <Button
                    key={n}
                    label={length(n)}
                    selected={state.seconds === n}
                    onPress={() => send(`${n}`)}
                  />
                ))}
              </View>
              {state.seconds >= 900 && <Copy muted>{copy.bedHint}</Copy>}
              <Button
                checkbox
                label={copy.thunder}
                selected={!!state.thunder}
                onPress={() => send(state.thunder ? 'plain' : 'thunder')}
              />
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
                onPress={() => {
                  if (item) {
                    setWords('');
                    toggle(false);
                  }
                  setItem(item ? null : 'stone');
                  send(item ? 'noObject' : 'waitForLift');
                }}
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
                  {art}
                  <Button checkbox label={copy.draw} selected={pad} onPress={() => toggle(!pad)} />
                  {pad && visible && (
                    <View style={styles.lake}>
                      <PassageArt
                        scene="ink"
                        height={154}
                        ink={ink}
                        onTrace={({ nativeEvent: e }) =>
                          draw((old) => stroke(old, e.phase, e.x, e.y))
                        }
                      />
                      <Button quiet label={copy.erase} onPress={() => draw([])} />
                    </View>
                  )}
                  {visible && (
                    <Field
                      testID="rain-draft"
                      label={copy.note}
                      value={words}
                      onChangeText={setWords}
                      maxLength={280}
                      multiline
                    />
                  )}
                </>
              )}
            </>
          )}
          {ready && options && shoreChoice}
          {state.failed && <Copy>{copy.failed}</Copy>}
          {state.muted && <Copy>{copy.muted}</Copy>}
          <Button
            quiet={ready && !options}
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
  lake: { borderRadius: 30, overflow: 'hidden' },
  photo: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  body: { flexGrow: 1, justifyContent: 'space-between' },
  clear: { justifyContent: 'flex-end', paddingBottom: 90 },
  heading: { textAlign: 'center', textShadowColor: '#041825', textShadowRadius: 10 },
  panel: {
    padding: 20,
    gap: 12,
    backgroundColor: '#061b26cc',
    borderColor: '#eedcc42a',
    borderWidth: 1,
    borderRadius: 30,
  },
});
