import { Fragment, useEffect, useState, useReducer, useRef } from 'react';
import {
  useWindowDimensions,
  AccessibilityInfo,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import type { Duration, TimerState } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { remainingSeconds, transitionTimer } from '../domain/timer';
import { inkNote } from '../domain/music';
import {
  quietDelay,
  bloomStep,
  worlds,
  worldIndex,
  worldPhase,
  worldVoice,
} from '../domain/worlds';
import { useReducedMotion } from '../ui/motion';
import { useMusic } from '../ui/music';
import { PassageArt, type Trace } from '../ui/passage-art';
import { LakeSurface, LakeLine, LakeAction, lakeRow } from '../ui/one-lake';
import { WorldIcon, WorldLake } from '../ui/world-lake';
import { NoticeWord } from './notice-word';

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
    const timer = setTimeout(() => setQuiet(true), quietDelay);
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
    busy: holding || drawing,
    hidden,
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
  complete,
  help,
  back,
  focus = true,
  invitation,
}: {
  active: boolean;
  now: () => number;
  finish: () => void;
  complete?: (index: number) => void;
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

  const reduced = useReducedMotion();
  const progress = worldPhase(state);
  const remaining = remainingSeconds(state, state.status === 'running' ? state.startedAtMs : 0);
  const clock =
    remaining === null
      ? 'Untimed'
      : Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0');
  const [done, end] = useState(false);
  const awake = active && focus;
  const { touchHandlers, controls, setDrawing, busy, hidden } = useQuietControls(
    awake && running && !reflection,
    reduced,
  );
  useEffect(() => {
    if (!awake || !running || done) return;
    const tick = () => dispatch({ type: 'tick', nowMs: now() });
    tick();
    const interval = setInterval(tick, 400);
    return () => clearInterval(interval);
  }, [awake, now, running, done]);
  useEffect(() => {
    if (!awake || finished || done) return;
    setWorld(chosen.id);
    return () => setWorld('');
  }, [chosen.id, awake, finished, done, setWorld]);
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
  const copy = content.notice;
  const { height, fontScale } = useWindowDimensions();
  const [options, setOptions] = useState(false);
  const [manual, turn] = useState(false);
  const [physical, orient] = useState(false);
  const down = awake && running && (manual || physical);
  if (!awake && (manual || physical)) {
    turn(false);
    orient(false);
  }
  const [amount, grow] = useState(0);

  const canGrow = awake && running && !done && !reflection && !busy && amount < 1;
  useEffect(() => {
    const time = now();

    if (!canGrow) return;
    let last = time;
    const interval = setInterval(() => {
      const at = now();
      const delta = at - last,
        quiet = down ? at - time + quietDelay : at - time;
      grow((value) => bloomStep(value, quiet, delta));
      last = at;
    }, 200);
    return () => clearInterval(interval);
  }, [canGrow, now, down]);

  const sent = useRef(false);
  function completeOnce() {
    if (!sent.current) {
      sent.current = true;
      if (complete) complete(index);
      else finish();
    }
  }
  function faceDown() {
    reflect(false);
    if (idle) control('start', 'Moment started.');
    turn(true);
  }
  if (done || finished)
    return (
      <NoticeWord
        awake={awake}
        complete={completeOnce}
        help={help ?? finish}
        exit={back}
        elapsed={elapsed}
      />
    );
  const stage = (
    <View
      testID="world-art"
      style={{ width: '100%', height: down ? 0 : undefined, overflow: 'hidden' }}
    >
      <PassageArt
        key={chosen.id + String(idle)}
        scene={'world:' + chosen.id}
        timed={!idle && state.duration !== null}
        progress={progress}
        bloom={idle ? 1 : amount}
        pulse={pulse}
        active={awake && running && !down}
        height={Math.min(height * 0.33, fontScale > 1.25 ? 155 : 300)}
        onPosture={
          awake && running
            ? (e) => {
                orient(e.nativeEvent.down);
                turn(false);
              }
            : undefined
        }
        onTrace={awake && !down && (running || idle) ? trace : undefined}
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
                name={direction === -1 ? 'chevron-left' : 'chevron-right'}
                size={23}
                color="#fff3de"
              />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
  return (
    <View style={{ flex: 1 }} {...touchHandlers}>
      <LakeSurface
        key={idle ? 'choose' : 'live'}
        notice
        focus={awake && !down}
        help={help ?? finish}
        exit={back}
        quiet={hidden && !down}
        overlay={
          <WorldLake
            key={chosen.id}
            nativeOrbs={chosen.id === 'sounds' && !idle}
            index={index}
            amount={idle ? (index === 2 ? 0.65 : 0.45) : amount}
            faceDown={down}
          />
        }
        hero={stage}
      >
        {idle ? (
          <Fragment>
            <Text style={styles.label}>{copy.eyebrow}</Text>
            <Text accessibilityRole="header" style={styles.title}>
              {chosen.world}
            </Text>
            <View accessibilityRole="radiogroup" style={styles.objects}>
              {worlds.map((id, j) => {
                const item = content.invitations.find((v) => v.id === id)!;
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="radio"
                    accessibilityLabel={item.title}
                    accessibilityState={{ checked: index === j, selected: index === j }}
                    onPress={() => choose(id)}
                    style={[styles.object, j === index && styles.selected]}
                  >
                    <WorldIcon index={j} />
                  </Pressable>
                );
              })}
            </View>
            <LakeAction
              label="Start"
              caption={copy.begin}
              primary
              press={() => control('start', 'Moment started.')}
            />
            <View style={lakeRow}>
              <LakeAction label={copy.down} press={faceDown} />
              <LakeAction
                label={copy.timer}
                caption={state.duration === null ? copy.timer : state.duration / 60 + ' min'}
                press={() => setOptions(!options)}
              />
              <LakeAction label={copy.skip} press={finish} />
            </View>
            {options && (
              <View accessibilityRole="radiogroup" style={styles.objects}>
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
                    onPress={() => {
                      dispatch({ type: 'duration', duration });
                      setOptions(false);
                    }}
                    style={[styles.duration, duration === state.duration && styles.selected]}
                  >
                    <Text style={styles.text}>
                      {duration === null ? 'Untimed' : duration / 60 + ' min'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
            <Text style={styles.safety}>{content.globalSafety}</Text>
          </Fragment>
        ) : down ? (
          <>
            <Text style={styles.label}>{copy.dark}</Text>
            <LakeLine>{audio.playing && !audio.muted ? copy.playing : copy.silent}</LakeLine>
            <LakeAction
              label={copy.lift}
              press={() => {
                turn(false);
                orient(false);
              }}
            />
          </>
        ) : (
          <>
            <Animated.View {...controls} style={[styles.controls, controls.style]}>
              <Text accessibilityRole="header" style={styles.title}>
                {chosen.world}
              </Text>
              <LakeLine>{reflection ? chosen.question : copy.cue[index]}</LakeLine>
              {chosen.id === 'sounds' && orb >= 0 && (
                <LakeLine>{['Water', 'Glass', 'Gold', 'Mist', 'Silence'][orb]}</LakeLine>
              )}
              {remaining !== null && (
                <View style={lakeRow}>
                  <Text accessibilityLabel={timerLabel} style={styles.text}>
                    {numbers ? clock : chosen.title}
                  </Text>
                  <LakeAction
                    label={numbers ? 'Hide countdown' : 'Show countdown'}
                    press={() => showNumbers(!numbers)}
                  />
                  <View
                    accessibilityRole="progressbar"
                    accessibilityLabel="Time elapsed"
                    accessibilityValue={{ min: 0, max: 100, now: Math.floor(progress * 100) }}
                    style={styles.track}
                  >
                    <View
                      style={{ height: 2, width: `${progress * 100}%`, backgroundColor: '#ffda96' }}
                    />
                  </View>
                </View>
              )}
              <View style={lakeRow}>
                <LakeAction
                  label={running ? 'Pause' : 'Resume'}
                  press={() =>
                    running
                      ? control('pause', 'Moment paused.')
                      : control('resume', 'Moment resumed.')
                  }
                />
                {running && <LakeAction label={chosen.action} press={interact} />}
                <LakeAction
                  label={reflection ? 'Back to moment' : 'Reflect'}
                  press={() => reflect(!reflection)}
                />
              </View>
              {running && <LakeAction label={copy.down} press={faceDown} />}
            </Animated.View>
          </>
        )}
        {!idle && <LakeAction label={copy.done} pill press={() => end(true)} />}
      </LakeSurface>
    </View>
  );
}
const styles = StyleSheet.create({
  controls: { alignItems: 'center', gap: 5, alignSelf: 'stretch' },
  label: {
    fontWeight: '600',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 2.3,
    color: '#ffda96',
    textAlign: 'center',
  },
  title: {
    color: '#fff3de',
    textAlign: 'center',
    fontFamily: 'Georgia',
    fontSize: 31,
    letterSpacing: -1.25,
  },
  arrows: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 7,
  },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  objects: { flexDirection: 'row', gap: 5, justifyContent: 'center', flexWrap: 'wrap' },
  object: {
    borderWidth: 1,
    borderColor: '#b7dbe655',
    borderRadius: 27,
    backgroundColor: '#071c2e80',
  },
  selected: { borderColor: '#ffda96', backgroundColor: '#ffe3b321' },
  duration: {
    padding: 9,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#b7dbe655',
  },
  text: { fontSize: 15, color: '#fff3de' },
  safety: { fontSize: 13, textAlign: 'center', color: '#c3d9df' },
  track: { width: '100%', height: 2, backgroundColor: '#ffffff33' },
});
