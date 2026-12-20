import { useEffect, useState, useReducer, useRef } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import type { Duration, TimerState } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { remainingSeconds, transitionTimer } from '../domain/timer';
import { inkNote } from '../domain/music';
import { worlds, worldIndex, worldPhase, worldVoice } from '../domain/worlds';
import { useReducedMotion } from '../ui/motion';
import { useMusic } from '../ui/music';
import { PassageArt, type Trace } from '../ui/passage-art';
import { Button, Copy, editorialFont, Screen, useColors } from '../ui/primitives';

type Command = { type: 'duration'; duration: Duration } | Parameters<typeof transitionTimer>[1];
function reduce(state: TimerState, action: Command): TimerState {
  return action.type === 'duration' && state.status === 'idle'
    ? { status: 'idle', duration: action.duration }
    : action.type !== 'duration'
      ? transitionTimer(state, action)
      : state;
}

function useQuietControls(enabled: boolean, reduced: boolean) {
  const [reader, setReader] = useState(true);
  const [holding, setHolding] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [activity, reset] = useReducer((n: number) => n + 1, 0);
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let pending = true;
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', (value) => {
      pending = false;
      setReader(value);
    });
    void AccessibilityInfo.isScreenReaderEnabled().then((value) => {
      if (pending) setReader(value);
    });
    return () => {
      pending = false;
      subscription.remove();
    };
  }, []);
  // A background or focus change can interrupt a touch without an end event.
  if ((!enabled || reader) && (drawing || holding || quiet)) {
    setDrawing(false);
    setHolding(false);
    setQuiet(false);
  }
  const eligible = enabled && !reader && !holding && !drawing;
  useEffect(() => {
    if (!eligible) return;
    const timer = setTimeout(() => setQuiet(true), 4000);
    return () => clearTimeout(timer);
  }, [eligible, activity]);
  const hidden = eligible && quiet;
  useEffect(() => {
    if (reduced || !hidden) {
      opacity.setValue(hidden ? 0 : 1);
      return;
    }
    const fade = Animated.timing(opacity, { toValue: 0, duration: 350, useNativeDriver: true });
    fade.start();
    return () => fade.stop();
  }, [hidden, reduced, opacity]);
  function begin() {
    setQuiet(false);
    setHolding(true);
  }
  function end() {
    setQuiet(false);
    setHolding(false);
    reset();
  }
  return {
    setDrawing: (value: boolean) => {
      setQuiet(false);
      setDrawing(value);
    },
    touchHandlers: { onTouchStart: begin, onTouchEnd: end, onTouchCancel: end },
    controls: {
      accessibilityElementsHidden: hidden,
      importantForAccessibility: hidden ? ('no-hide-descendants' as const) : ('auto' as const),
      pointerEvents: hidden ? ('none' as const) : ('auto' as const),
      style: { opacity },
    },
  };
}

export function SlowView({
  active,
  now,
  finish,
  help,
  back,
  focus = true,
  invitation,
}: {
  active: boolean;
  now: () => number;
  finish: () => void;
  help?: () => void;
  back?: () => void;
  focus?: boolean;
  invitation?: string;
}) {
  const content = getContent();
  const [selected, setSelected] = useState(invitation ?? worlds[0]);
  const index = Math.max(
    0,
    worlds.findIndex((id) => id === selected),
  );
  const chosen =
    content.invitations.find((item) => item.id === worlds[index]) ?? content.invitations[0];
  const [state, dispatch] = useReducer(reduce, { status: 'idle', duration: null });
  const { status } = state;
  const idle = status === 'idle',
    finished = status === 'finished',
    running = status === 'running';
  const [numbers, showNumbers] = useState(true);
  const [pulse, setPulse] = useState(0);
  const [reflection, reflect] = useState(false);
  const [orb, selectOrb] = useState(-1);
  const start = useRef({ x: 0, y: 0 });
  const previous = useRef({ x: 0, y: 0, time: 0 });
  const audio = useMusic();
  const { setWorld, touch } = audio;
  const elapsed = state.status === 'finished' && state.reason === 'elapsed';
  const completionHandled = useRef(false);
  const colors = useColors();
  const reduced = useReducedMotion();
  const progress = worldPhase(state);
  const remaining = remainingSeconds(state, state.status === 'running' ? state.startedAtMs : 0);
  const clock =
    remaining === null
      ? 'Untimed'
      : Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0');
  const awake = active && focus;
  const { touchHandlers, controls, setDrawing } = useQuietControls(
    awake && running && !reflection,
    reduced,
  );
  useEffect(() => {
    if (!awake || !running) return;
    const tick = () => dispatch({ type: 'tick', nowMs: now() });
    tick();
    const interval = setInterval(tick, 400);
    return () => clearInterval(interval);
  }, [awake, now, running]);
  useEffect(() => {
    if (!awake || finished) return;
    setWorld(chosen.id);
    return () => setWorld('');
  }, [chosen.id, awake, finished, setWorld]);
  useEffect(() => {
    if (finished) AccessibilityInfo.announceForAccessibility('Your moment is complete.');
  }, [finished]);
  useEffect(() => {
    if (!elapsed || completionHandled.current) return;
    // A finished timer is terminal. Consume the event even when haptics are off.
    completionHandled.current = true;
    touch();
  }, [elapsed, touch]);
  function control(action: 'start' | 'pause' | 'resume', announcement: string) {
    dispatch({ type: action, nowMs: now() });
    AccessibilityInfo.announceForAccessibility(announcement);
  }
  function choose(id: string) {
    setSelected(id);
    setPulse(0);
    selectOrb(-1);
    reflect(false);
  }
  function play(x: number, y: number, speed: number, pick: number, near = false) {
    if (chosen.id === 'sounds' && pick < 0) return;
    if (chosen.id === 'sounds') selectOrb(pick);
    audio.playWorld(worldVoice(chosen.id, pick, near), inkNote(x, y, speed));
  }
  function trace({ nativeEvent: { x, y, phase, orb: pick = -1, near } }: Trace) {
    if (!awake) return;
    // UIKit can cancel React touches when the native world takes over a drag.
    if (phase !== 'move') setDrawing(phase === 'begin' && running);
    if (phase === 'begin') start.current = { x, y };
    if (phase === 'cancel') return;
    if (idle) {
      if (phase === 'end') {
        const dx = x - start.current.x;
        if (Math.abs(dx) > 0.13) choose(worlds[worldIndex(index, dx < 0 ? 1 : -1)]);
        else if (Math.abs(y - start.current.y) < 0.09) control('start', 'Moment started.');
      }
      return;
    }
    if (!running) return;
    const time = now();
    const last = previous.current;
    if (
      phase === 'begin' ||
      (phase === 'move' && time - last.time > 180) ||
      (phase === 'end' && near)
    ) {
      if (chosen.id === 'sounds' && pick === 4 && phase !== 'begin') return;
      const speed =
        phase === 'begin'
          ? 0
          : (1000 * Math.hypot(x - last.x, y - last.y)) / Math.max(1, time - last.time);
      previous.current = { x, y, time };
      play(x, y, speed, pick, near);
    }
  }
  function interact() {
    setPulse(pulse + 1);
    play(0.5, [0.62, 0.46, 0.35, 0.2, 0.6][pulse % 5], 0, pulse % 5);
  }
  const timerLabel = remaining === null ? 'Untimed' : remaining + ' seconds remaining';
  return (
    <View style={{ flex: 1 }} {...touchHandlers}>
      <Screen
        brand
        exit={back}
        help={help}
        focus={focus}
        title={idle ? 'Notice the moment' : chosen.world}
        headingStyle={styles.heading}
        contentStyle={styles.content}
        leadingControl={
          !idle && !finished ? (
            <Animated.View {...controls}>
              <Button
                quiet
                label={running ? 'Pause' : 'Resume'}
                onPress={() =>
                  running
                    ? control('pause', 'Moment paused.')
                    : control('resume', 'Moment resumed.')
                }
              />
            </Animated.View>
          ) : undefined
        }
        scrollKey={idle ? 'choices' : 'exercise'}
      >
        {idle && <Copy>{content.globalSafety}</Copy>}
        <View testID="world-art" style={styles.stage}>
          <PassageArt
            key={chosen.id + String(idle)}
            scene={'world:' + chosen.id}
            timed={!idle && state.duration !== null}
            progress={progress}
            pulse={pulse}
            active={awake && (running || idle)}
            height={idle ? 196 : 280}
            onTrace={awake && (running || idle) ? trace : undefined}
          />
          {idle && (
            <View pointerEvents="box-none" style={styles.arrows}>
              {([-1, 1] as const).map((direction) => (
                <Pressable
                  key={direction}
                  accessibilityRole="button"
                  accessibilityLabel={direction === -1 ? 'Previous world' : 'Next world'}
                  onPress={() => choose(worlds[worldIndex(index, direction)])}
                  style={styles.arrow}
                >
                  <Feather
                    name={direction < 0 ? 'chevron-left' : 'chevron-right'}
                    size={23}
                    color={colors.text}
                  />
                </Pressable>
              ))}
            </View>
          )}
        </View>
        {idle ? (
          <>
            <Text accessibilityRole="header" style={[styles.worldTitle, { color: colors.text }]}>
              {chosen.world}
            </Text>
            <View accessibilityRole="radiogroup" style={styles.objects}>
              {worlds.map((id) => {
                const item = content.invitations.find((value) => value.id === id)!;
                const selected = id === chosen.id;
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="radio"
                    accessibilityLabel={item.title}
                    accessibilityState={{ checked: selected, selected }}
                    onPress={() => choose(id)}
                    style={[
                      styles.object,
                      selected && { borderColor: colors.primary, backgroundColor: '#FBEBCA29' },
                    ]}
                  >
                    <PassageArt scene={'object:' + id} height={46} />
                  </Pressable>
                );
              })}
            </View>
            <Copy muted>{chosen.prompt}</Copy>
            <View accessibilityRole="radiogroup" style={styles.durations}>
              {content.durationsSeconds.map((duration) => (
                <Pressable
                  key={String(duration)}
                  accessibilityRole="radio"
                  accessibilityLabel={
                    duration === null
                      ? 'Untimed'
                      : duration === 60
                        ? '1 minute'
                        : duration / 60 + ' minutes'
                  }
                  accessibilityState={{
                    checked: state.duration === duration,
                    selected: state.duration === duration,
                  }}
                  onPress={() => dispatch({ type: 'duration', duration })}
                  style={[
                    styles.duration,
                    {
                      borderColor: state.duration === duration ? colors.primary : colors.hairline,
                      backgroundColor: state.duration === duration ? colors.muted : colors.surface,
                    },
                  ]}
                >
                  <Text style={{ color: colors.text, fontSize: 16 }}>
                    {duration === null ? 'Untimed' : duration / 60 + ' min'}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Button primary label="Start" onPress={() => control('start', 'Moment started.')} />
            <Button quiet centered label="Skip" onPress={finish} />
          </>
        ) : finished ? (
          <>
            <Copy editorial>Your moment is complete.</Copy>
            <Copy>{chosen.question}</Copy>
            <Button label="Finish" primary onPress={finish} />
          </>
        ) : (
          <>
            <Copy>{reflection ? chosen.question : reduced ? chosen.prompt : chosen.gesture}</Copy>
            {chosen.id === 'sounds' && orb >= 0 && (
              <Copy muted>{['Water', 'Glass', 'Gold', 'Mist', 'Silence'][orb]}</Copy>
            )}
            <View style={styles.row}>
              <Button label={chosen.action} onPress={interact} disabled={!running} />
              <Animated.View {...controls}>
                <Button
                  quiet
                  label={reflection ? 'Back to moment' : 'Reflect'}
                  onPress={() => reflect(!reflection)}
                />
              </Animated.View>
            </View>
            <Animated.View {...controls} style={[styles.panel, controls.style]}>
              {remaining !== null && (
                <>
                  <View style={styles.row}>
                    <Text
                      accessibilityLabel={timerLabel}
                      accessibilityLiveRegion="none"
                      style={[styles.clock, { color: colors.text }]}
                    >
                      {numbers ? clock : chosen.title}
                    </Text>
                    <Button
                      quiet
                      label={numbers ? 'Hide countdown' : 'Show countdown'}
                      onPress={() => showNumbers(!numbers)}
                    />
                  </View>
                  <View
                    accessibilityRole="progressbar"
                    accessibilityLabel="Time elapsed"
                    accessibilityValue={{ min: 0, max: 100, now: Math.floor(100 * progress) }}
                    style={styles.track}
                  >
                    <View
                      style={{
                        height: 3,
                        backgroundColor: colors.primary,
                        width: `${progress * 100}%`,
                      }}
                    />
                  </View>
                </>
              )}
              <Button label="End early" centered quiet onPress={finish} />
            </Animated.View>
            <Animated.View {...controls} style={[styles.content, controls.style]}>
              {!reduced && <Copy muted>{chosen.prompt}</Copy>}
              <Copy muted>You can put your phone down.</Copy>
            </Animated.View>
          </>
        )}
      </Screen>
    </View>
  );
}
const styles = StyleSheet.create({
  panel: { gap: 6, paddingHorizontal: 14, borderRadius: 24, backgroundColor: '#758FA51F' },
  content: { gap: 13 },
  heading: { fontSize: 33, letterSpacing: -1 },
  stage: { backgroundColor: '#03192C44', borderRadius: 32, overflow: 'hidden' },
  arrows: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  arrow: {
    height: 46,
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 23,
    backgroundColor: '#0C243A77',
  },
  worldTitle: { fontFamily: editorialFont, fontSize: 25, textAlign: 'center' },
  objects: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, justifyContent: 'center' },
  object: {
    width: 47,
    minHeight: 46,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#BCDCE655',
    backgroundColor: '#081B2B99',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
  },
  durations: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  duration: {
    flexGrow: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 22,
    padding: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clock: { fontSize: 24, fontFamily: editorialFont, fontVariant: ['tabular-nums'], flexShrink: 1 },
  track: { height: 3, borderRadius: 2, backgroundColor: '#FFFFFF44', overflow: 'hidden' },
});
