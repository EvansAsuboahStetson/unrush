import { useEffect, useReducer, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { Duration } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { dropDelay, rainLevel, settle, startSide, stepSide } from '../domain/other-side';
import { elapsed } from '../domain/timer';
import type { SurfaceAdapter } from '../platform/surface.ios';
import { useReducedMotion } from '../ui/motion';
import { useMusic } from '../ui/music';
import { Button, Copy, editorialFont, Field, Screen, useColors } from '../ui/primitives';
import { RainLake } from '../ui/rain';

type SetDown = 'stone' | 'boat';
const setDownObjects: SetDown[] = ['stone', 'boat'];
const lengthLabel = (duration: Duration) =>
  duration === null ? 'Untimed' : duration === 60 ? '1 minute' : duration / 60 + ' minutes';

export function OtherSideView({
  active,
  focus = true,
  now,
  surface,
  exit,
  help,
}: {
  active: boolean;
  focus?: boolean;
  now: () => number;
  surface?: SurfaceAdapter;
  exit: () => void;
  help?: () => void;
}) {
  const content = getContent();
  const copy = content.otherSide;
  const colors = useColors();
  const reduced = useReducedMotion();
  const audio = useMusic();
  const { setWorld, haptics } = audio;
  const [state, dispatch] = useReducer(stepSide, startSide(180));
  const { phase, cue, timer } = state;
  const [down, setDown] = useState(false);
  const [setDownOpen, openSetDown] = useState(false);
  const [object, chooseObject] = useState<SetDown>('stone');
  const [words, write] = useState('');
  const [gone, setGone] = useState<SetDown | null>(null);
  const [drifting, setDrifting] = useState('');
  const [drift] = useState(() => new Animated.Value(0));
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    if (!active) {
      write('');
      setDrifting('');
    }
  }
  const previous = useRef(phase);
  const cued = useRef(false);
  const sound = useRef(audio);
  const latest = useRef(timer);
  const ready = useRef(phase === 'ready');
  const beginRain = useRef(() => {});
  const awake = active && focus;
  const watching = awake && phase !== 'clear';

  function letGo() {
    AccessibilityInfo.announceForAccessibility(copy.raining);
    if (!setDownOpen) return;
    setGone(object);
    sound.current.release(object);
    const thought = words.trim();
    write('');
    if (!thought || reduced) return;
    setDrifting(thought);
    drift.setValue(0);
    Animated.timing(drift, {
      toValue: 1,
      duration: 1800,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(() => setDrifting(''));
  }

  useEffect(() => {
    sound.current = audio;
    latest.current = timer;
    ready.current = phase === 'ready';
    beginRain.current = letGo;
  });

  useEffect(() => {
    if (!watching || !surface) return;
    let reading = { down: false, streak: 0 };
    const stop = surface.watch((z) => {
      const next = settle(reading, z);
      if (next.down !== reading.down) {
        if (next.down && ready.current) beginRain.current();
        dispatch({ type: next.down ? 'down' : 'up', nowMs: now() });
        setDown(next.down);
      }
      reading = next;
    });
    return () => {
      stop();
      setDown(false);
    };
  }, [watching, surface, now]);

  const [lapsed, setLapsed] = useState(false);
  useEffect(() => {
    if (phase !== 'held') return;
    // A phone left face down after the signal returns to the system's auto-lock.
    const release = setTimeout(() => setLapsed(true), 60_000);
    return () => {
      clearTimeout(release);
      setLapsed(false);
    };
  }, [phase]);
  const holding = awake && down && (phase === 'rain' || (phase === 'held' && !lapsed));
  useEffect(() => {
    if (!holding || !surface) return;
    surface.hold(true);
    return () => surface.hold(false);
  }, [holding, surface]);

  useEffect(() => {
    if (!awake || phase !== 'rain') return;
    const tick = () => dispatch({ type: 'tick', nowMs: now() });
    tick();
    const interval = setInterval(tick, 400);
    return () => clearInterval(interval);
  }, [awake, phase, now]);

  useEffect(() => {
    if (!awake) return;
    setWorld(phase === 'ready' ? '' : phase === 'rain' ? 'other-side' : 'after-rain');
    return () => setWorld('');
  }, [awake, phase, setWorld]);

  useEffect(() => {
    if (!awake || phase !== 'rain' || !haptics) return;
    let n = 0;
    let wait: ReturnType<typeof setTimeout>;
    const fall = () => {
      const level = rainLevel(elapsed(latest.current, now()), latest.current.duration);
      sound.current.patter(level);
      n += 1;
      wait = setTimeout(fall, dropDelay(level, n));
    };
    wait = setTimeout(fall, dropDelay(1, 0));
    return () => clearTimeout(wait);
  }, [awake, phase, haptics, now]);

  useEffect(() => {
    if (!cue) {
      cued.current = false;
      return;
    }
    if (cued.current) return;
    cued.current = true;
    // A chime with sound on, and two soft pulses with haptics on.
    sound.current.release('clearing');
    const second = setTimeout(() => sound.current.touch(), 700);
    return () => clearTimeout(second);
  }, [cue]);

  useEffect(() => {
    const was = previous.current;
    previous.current = phase;
    if (was !== phase && (phase === 'held' || phase === 'clear')) {
      AccessibilityInfo.announceForAccessibility(phase === 'held' ? copy.held : copy.clear);
    }
  }, [phase, copy]);

  function begin() {
    letGo();
    dispatch({ type: 'begin', nowMs: now() });
  }
  function again() {
    setGone(null);
    openSetDown(false);
    dispatch({ type: 'again', nowMs: now() });
  }

  return (
    <Screen
      title={copy.title}
      brand
      exit={exit}
      help={help}
      focus={focus}
      scrollKey={phase}
      contentStyle={styles.content}
    >
      <RainLake
        height={phase === 'ready' ? 210 : 300}
        raining={phase === 'rain'}
        wet={phase === 'clear' && state.turned}
      >
        {!!drifting && (
          <Animated.Text
            style={[
              styles.drifting,
              {
                opacity: drift.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                transform: [
                  { translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [0, 90] }) },
                ],
              },
            ]}
          >
            {drifting}
          </Animated.Text>
        )}
      </RainLake>
      {phase === 'ready' ? (
        <>
          <Copy editorial>{copy.invitation}</Copy>
          <Copy>{copy.lift}</Copy>
          <View accessibilityRole="radiogroup" style={styles.row}>
            {content.durationsSeconds.map((duration) => {
              const selected = timer.duration === duration;
              return (
                <Pressable
                  key={String(duration)}
                  accessibilityRole="radio"
                  accessibilityLabel={lengthLabel(duration)}
                  accessibilityState={{ checked: selected, selected }}
                  onPress={() => dispatch({ type: 'length', nowMs: now(), duration })}
                  style={[
                    styles.choice,
                    {
                      borderColor: selected ? colors.primary : colors.hairline,
                      backgroundColor: selected ? colors.muted : colors.surface,
                    },
                  ]}
                >
                  <Text style={{ color: colors.text, fontSize: 16 }}>
                    {duration === null ? 'Untimed' : duration / 60 + ' min'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Button
            checkbox
            label="Sound"
            selected={audio.music}
            onPress={() => audio.toggle('music')}
          />
          <Button
            checkbox
            label="Gentle haptics"
            selected={haptics}
            onPress={() => audio.toggle('haptics')}
          />
          <Copy muted>{copy.signals}</Copy>
          <Button
            checkbox
            label={copy.setDown}
            selected={setDownOpen}
            onPress={() => openSetDown(!setDownOpen)}
          />
          {setDownOpen && (
            <>
              <Copy muted>{copy.setDownGuide}</Copy>
              <View accessibilityRole="radiogroup" style={styles.row}>
                {setDownObjects.map((id) => {
                  const selected = object === id;
                  return (
                    <Pressable
                      key={id}
                      accessibilityRole="radio"
                      accessibilityLabel={content.waiting.scenes[id].name}
                      accessibilityState={{ checked: selected, selected }}
                      onPress={() => chooseObject(id)}
                      style={[
                        styles.choice,
                        {
                          borderColor: selected ? colors.primary : colors.hairline,
                          backgroundColor: selected ? colors.muted : colors.surface,
                        },
                      ]}
                    >
                      <Text style={{ color: colors.text, fontSize: 16 }}>
                        {content.waiting.scenes[id].name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Field
                multiline
                label="Thought"
                testID="other-side-text"
                value={words}
                maxLength={280}
                onChangeText={write}
              />
            </>
          )}
          <Button primary label={copy.begin} onPress={begin} />
          <Copy muted>{content.globalSafety}</Copy>
        </>
      ) : phase === 'clear' ? (
        <>
          <Copy editorial>{copy.clear}</Copy>
          {gone && <Copy>{copy.objects[gone]}</Copy>}
          {gone && <Copy muted>Nothing was saved.</Copy>}
          <Button primary label="Done" onPress={exit} />
          <Button label={copy.again} onPress={again} />
        </>
      ) : (
        <>
          <Copy editorial>{phase === 'held' ? copy.held : copy.raining}</Copy>
          {phase === 'rain' && !state.turned && <Copy muted>{copy.invitation}</Copy>}
          <Button label={copy.end} onPress={() => dispatch({ type: 'end', nowMs: now() })} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 13 },
  row: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  choice: {
    flexGrow: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 22,
    padding: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drifting: {
    position: 'absolute',
    top: '38%',
    left: 24,
    right: 24,
    textAlign: 'center',
    color: '#FFF3D8',
    fontSize: 19,
    fontFamily: editorialFont,
    fontStyle: 'italic',
  },
});
