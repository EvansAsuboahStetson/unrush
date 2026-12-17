import { useEffect, useReducer, useState } from 'react';
import { AccessibilityInfo, Text } from 'react-native';
import type { Duration, TimerState } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { remainingSeconds, transitionTimer } from '../domain/timer';
import { Button, Copy, Screen, Section, useColors } from '../ui/primitives';

type Command = { type: 'duration'; duration: Duration } | Parameters<typeof transitionTimer>[1];
function reduce(state: TimerState, action: Command): TimerState {
  return action.type === 'duration' && state.status === 'idle'
    ? { status: 'idle', duration: action.duration }
    : action.type !== 'duration'
      ? transitionTimer(state, action)
      : state;
}

function TimerDisplay({ remaining }: { remaining: number | null }) {
  const { text } = useColors();
  if (remaining === null) return <Copy>Untimed</Copy>;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  return (
    <Text
      accessibilityLiveRegion="none"
      accessibilityLabel={`${minutes} minutes ${seconds} seconds remaining`}
      style={{ color: text, fontSize: 34, fontVariant: ['tabular-nums'] }}
    >
      {minutes}:{String(seconds).padStart(2, '0')}
    </Text>
  );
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
  const [selected, setSelected] = useState(invitation ?? content.invitations[0].id);
  const chosen = content.invitations.find(({ id }) => selected === id) ?? content.invitations[0];
  const [state, dispatch] = useReducer(reduce, { status: 'idle', duration: 60 });
  const { status } = state;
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
    <Screen title="Let one ordinary moment be enough." help={help} back={back} focus={focus}>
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
      <Section>{chosen.title}</Section>
      <Copy>{chosen.prompt}</Copy>
      <Copy>You can put your phone down.</Copy>
      {status === 'idle' && (
        <>
          <Section>Duration</Section>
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
          <Button label="Start" primary onPress={() => control('start', 'Moment started.')} />
          <Button label="Skip" onPress={finish} />
        </>
      )}
      {(status === 'running' || status === 'paused') && (
        <>
          <TimerDisplay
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
