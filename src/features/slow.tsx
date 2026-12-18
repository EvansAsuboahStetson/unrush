import { useEffect, useReducer, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import type { Duration, TimerState } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { moonProgress } from '../domain/sky';
import { Moon } from '../ui/dream';
import { remainingSeconds, transitionTimer } from '../domain/timer';
import { useReducedMotion } from '../ui/motion';
import {
  Button,
  Copy,
  editorialFont,
  MomentPanel,
  Screen,
  Section,
  useColors,
} from '../ui/primitives';

type Command = { type: 'duration'; duration: Duration } | Parameters<typeof transitionTimer>[1];
function reduce(state: TimerState, action: Command): TimerState {
  return action.type === 'duration' && state.status === 'idle'
    ? { status: 'idle', duration: action.duration }
    : action.type !== 'duration'
      ? transitionTimer(state, action)
      : state;
}

function TimerDisplay({ remaining, duration }: { remaining: number | null; duration: Duration }) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const fraction = duration && remaining !== null ? 1 - remaining / duration : 0;
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(fraction);
      return;
    }
    const transition = Animated.timing(progress, {
      toValue: fraction,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    transition.start();
    return () => transition.stop();
  }, [fraction, progress, reduceMotion]);
  const minutes = Math.floor((remaining ?? 0) / 60);
  const seconds = (remaining ?? 0) % 60;
  return (
    <MomentPanel>
      {remaining === null ? (
        <Copy editorial>Untimed</Copy>
      ) : (
        <>
          <Text
            accessibilityLiveRegion="none"
            accessibilityLabel={`${minutes} minutes ${seconds} seconds remaining`}
            style={[timerStyles.value, { color: colors.text }]}
          >
            {minutes}:{String(seconds).padStart(2, '0')}
          </Text>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[timerStyles.track, { backgroundColor: colors.muted }]}
          >
            <Animated.View
              style={[
                timerStyles.progress,
                {
                  backgroundColor: colors.primary,
                  transform: [{ scaleX: progress }],
                },
              ]}
            />
          </View>
        </>
      )}
    </MomentPanel>
  );
}

const timerStyles = StyleSheet.create({
  value: {
    fontFamily: editorialFont,
    textAlign: 'center',
    fontSize: 56,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  track: { height: 3, borderRadius: 2, overflow: 'hidden' },
  progress: { height: '100%', width: '100%', transformOrigin: 'left center' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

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
  const [selected, setSelected] = useState(invitation ?? content.invitations[0].id);
  const chosen = content.invitations.find(({ id }) => selected === id) ?? content.invitations[0];
  const [state, dispatch] = useReducer(reduce, { status: 'idle', duration: 60 });
  const { status } = state;
  const progress = moonProgress(state);
  useEffect(() => {
    if (!active || status !== 'running') return;
    const tick = () => dispatch({ type: 'tick', nowMs: now() });
    tick();
    const interval = setInterval(tick, 400);
    return () => clearInterval(interval);
  }, [active, now, status]);
  useEffect(() => {
    if (status === 'finished') {
      AccessibilityInfo.announceForAccessibility('Your moment is complete.');
    }
  }, [status]);
  function control(action: 'start' | 'pause' | 'resume', announcement: string) {
    dispatch({ type: action, nowMs: now() });
    AccessibilityInfo.announceForAccessibility(announcement);
  }
  return (
    <Screen
      title="Let one ordinary moment be enough."
      scrollKey={status === 'idle' ? 'choices' : 'exercise'}
      help={help}
      back={back}
      focus={focus}
    >
      {status === 'idle' && (
        <>
          <Copy>{content.globalSafety}</Copy>
          {content.invitations.map(({ id, title }) => (
            <Button
              key={id}
              label={title}
              selected={chosen.id === id}
              onPress={() => setSelected(id)}
            />
          ))}
        </>
      )}
      {progress !== null && (
        <Moon progress={progress} running={active && focus && status === 'running'} />
      )}
      <MomentPanel>
        <Section>{chosen.title}</Section>
        <Copy>{chosen.prompt}</Copy>
        <Copy muted>You can put your phone down.</Copy>
      </MomentPanel>
      {status === 'idle' && (
        <>
          <Section>Duration</Section>
          <View accessibilityRole="radiogroup" style={timerStyles.options}>
            {content.durationsSeconds.map((duration) => (
              <Button
                key={String(duration)}
                label={
                  duration === null
                    ? 'Untimed'
                    : duration === 60
                      ? '1 minute'
                      : `${duration / 60} minutes`
                }
                selected={state.duration === duration}
                onPress={() => dispatch({ type: 'duration', duration })}
              />
            ))}
          </View>
          <Button label="Start" primary onPress={() => control('start', 'Moment started.')} />
          <Button label="Skip" onPress={finish} />
        </>
      )}
      {(status === 'running' || status === 'paused') && (
        <>
          <TimerDisplay
            duration={state.duration}
            remaining={remainingSeconds(state, state.status === 'running' ? state.startedAtMs : 0)}
          />
          <Button
            label={status === 'running' ? 'Pause' : 'Resume'}
            primary
            onPress={() => {
              if (status === 'running') control('pause', 'Moment paused.');
              else control('resume', 'Moment resumed.');
            }}
          />
          <Button label="End early" onPress={finish} />
        </>
      )}
      {status === 'finished' && (
        <>
          <Copy>Your moment is complete.</Copy>
          <Button label="Finish" primary onPress={finish} />
        </>
      )}
    </Screen>
  );
}
