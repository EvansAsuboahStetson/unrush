import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import type { ISOInstant, RevisitChoice, Thought } from '../../contracts/domain';
import {
  releaseBoat,
  dockBoat,
  lightenBoat,
  readReturnedBoat,
  sailAgain,
} from '../application/waiting-room';
import { getContent } from '../content/registry';
import { AppError } from '../domain/errors';
import { decodeInk } from '../domain/ink';
import { resolveRevisit } from '../domain/revisit';
import { useApp } from '../providers/AppProvider';
import { unsaved } from '../ui/copy';
import { PaperBoat } from '../ui/lake';
import { useReducedMotion } from '../ui/motion';
import { PassageArt } from '../ui/passage-art';
import { Busy, Button, Copy, Field, InlineError, MomentPanel, Screen } from '../ui/primitives';
import { openHelp, returnHome } from '../ui/route';

type Outcome = 'ready' | 'time' | 'lighter' | 'letGo';
type Stage = 'unfold' | 'ready' | 'time' | 'confirm' | { done: Outcome; message: string };

const laterChoices: { value: Exclude<RevisitChoice, 'none'>; label: string }[] = [
  { value: 'later_today', label: 'Later today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'custom', label: 'Pick date/time' },
];
const shortDateTime = (iso: ISOInstant) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  );
const endings: Record<Outcome, { x: number; y: number; scale: number; opacity: number }> = {
  ready: { x: -90, y: 26, scale: 1, opacity: 1 },
  time: { x: 40, y: -46, scale: 0.45, opacity: 0.55 },
  lighter: { x: 0, y: -90, scale: 0.7, opacity: 0 },
  letGo: { x: 0, y: 28, scale: 0.9, opacity: 0 },
};

function Voyage({ outcome }: { outcome: Outcome | null }) {
  const reduce = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!outcome || reduce) {
      progress.setValue(outcome ? 1 : 0);
      return;
    }
    const voyage = Animated.timing(progress, {
      toValue: 1,
      duration: 1400,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: true,
    });
    voyage.start();
    return () => voyage.stop();
  }, [outcome, progress, reduce]);
  const end = endings[outcome ?? 'ready'];
  const to = (value: number, from: number) =>
    outcome ? progress.interpolate({ inputRange: [0, 1], outputRange: [from, value] }) : from;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.voyage}
    >
      <Animated.View
        style={{
          opacity: to(end.opacity, 1),
          transform: [
            { translateX: to(end.x, 0) },
            { translateY: to(end.y, 0) },
            { scale: to(end.scale, 1) },
          ],
        }}
      >
        <PaperBoat size={1.6} />
      </Animated.View>
    </View>
  );
}

export function ReturnedBoatView({
  boat,
  now,
  dock,
  sail,
  lighten,
  letGo,
  home,
  help,
  focus,
  settled,
}: {
  boat: Thought;
  now: () => number;
  dock: (nextStep: string) => Promise<unknown>;
  sail: (revisitAt: ISOInstant) => Promise<unknown>;
  lighten: () => Promise<unknown>;
  letGo: () => Promise<unknown>;
  home: () => void;
  help: () => void;
  focus: boolean;
  settled?: () => void;
}) {
  const copy = getContent().return;
  const [stage, setStage] = useState<Stage>('unfold');
  const [nextStep, setNextStep] = useState(boat.nextStep ?? '');
  const [choice, setChoice] = useState<Exclude<RevisitChoice, 'none'>>('tomorrow');
  const [custom, setCustom] = useState(() => new Date(now() + 3600000));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const ink = decodeInk(boat.drawing);
  const words = ink.length && boat.text === 'Drawing' ? '' : boat.text;
  const done = typeof stage === 'object' ? stage : null;

  async function settle(outcome: Outcome, write: () => Promise<unknown>, message: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await write();
      settled?.();
      setStage({ done: outcome, message });
      AccessibilityInfo.announceForAccessibility(message);
    } catch (cause) {
      setError(cause instanceof AppError && cause.code === 'VALIDATION' ? cause.message : unsaved);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  function sailOut() {
    let revisitAt: ISOInstant | null;
    try {
      revisitAt = resolveRevisit(choice, now(), custom.toISOString());
    } catch (cause) {
      setError(cause instanceof AppError ? cause.message : unsaved);
      return;
    }
    if (!revisitAt) return;
    const at = revisitAt;
    void settle('time', () => sail(at), copy.results.time.replace('{time}', shortDateTime(at)));
  }
  const back = () => {
    setError('');
    setStage('unfold');
  };

  return (
    <Screen
      title={copy.title}
      brand
      exit={home}
      exitDisabled={busy}
      help={help}
      focus={focus}
      scrollKey={done ? 'done' : String(stage)}
    >
      <Voyage outcome={done?.done ?? null} />
      {done ? (
        <>
          <Copy editorial>{done.message}</Copy>
          <Copy>{"You're free to put your phone down."}</Copy>
        </>
      ) : (
        <>
          <MomentPanel>
            {ink.length > 0 && <PassageArt scene="ink" ink={ink} height={150} />}
            {words.length > 0 && <Copy editorial>{words}</Copy>}
          </MomentPanel>
          {error.length > 0 && <InlineError message={error} />}
          {busy && <Busy />}
          {stage === 'unfold' && (
            <>
              <Copy editorial>{copy.question}</Copy>
              <Button
                label={copy.choices.ready}
                disabled={busy}
                onPress={() => setStage('ready')}
              />
              <Button label={copy.choices.time} disabled={busy} onPress={() => setStage('time')} />
              <Button
                label={copy.choices.lighter}
                disabled={busy}
                onPress={() => void settle('lighter', lighten, copy.results.lighter)}
              />
              <Button
                label={copy.choices.letGo}
                disabled={busy}
                onPress={() => setStage('confirm')}
              />
            </>
          )}
          {stage === 'ready' && (
            <>
              <Copy>{copy.ready.prompt}</Copy>
              <Field
                label="Next step (optional)"
                multiline
                maxLength={300}
                editable={!busy}
                value={nextStep}
                onChangeText={setNextStep}
              />
              <Button
                primary
                label={copy.ready.action}
                disabled={busy}
                onPress={() => void settle('ready', () => dock(nextStep), copy.results.ready)}
              />
              <Button label="Back" disabled={busy} onPress={back} />
            </>
          )}
          {stage === 'time' && (
            <>
              <Copy>{copy.time.prompt}</Copy>
              {laterChoices.map(({ value, label }) => (
                <Button
                  key={value}
                  label={label}
                  selected={choice === value}
                  disabled={busy}
                  onPress={() => {
                    if (value === 'custom' && choice !== 'custom')
                      setCustom(new Date(now() + 3600000));
                    setChoice(value);
                    setError('');
                  }}
                />
              ))}
              {choice === 'custom' && (
                <DateTimePicker
                  themeVariant="dark"
                  accessibilityLabel="Return date and time"
                  value={custom}
                  mode="datetime"
                  display="spinner"
                  onValueChange={(_, selected) => {
                    if (!busy) setCustom(selected);
                  }}
                />
              )}
              <Button primary label={copy.time.action} disabled={busy} onPress={sailOut} />
              <Button label="Back" disabled={busy} onPress={back} />
            </>
          )}
          {stage === 'confirm' && (
            <>
              <Copy editorial>{copy.letGo.prompt}</Copy>
              <Button
                label={copy.letGo.confirm}
                disabled={busy}
                onPress={() => void settle('letGo', letGo, copy.results.letGo)}
              />
              <Button primary label={copy.letGo.keep} disabled={busy} onPress={back} />
            </>
          )}
        </>
      )}
    </Screen>
  );
}

export function ReturnedBoat({ id }: { id: string }) {
  const app = useApp();
  return <Loaded key={`${id}:${app.backgrounds}`} id={id} />;
}
function Loaded({ id }: { id: string }) {
  const app = useApp();
  const focus = useIsFocused();
  const [boat, setBoat] = useState<Thought | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!app.canSave) {
      setBoat(null);
      return;
    }
    let live = true;
    readReturnedBoat(id, app.deps)
      .then((thought) => {
        if (live) setBoat(thought);
      })
      .catch((cause: unknown) => {
        if (!live) return;
        if (cause instanceof AppError && cause.code === 'NOT_FOUND') router.replace('/home');
        else setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [id, app.canSave, app.deps]);
  if (!boat || !app.canSave)
    return (
      <Screen
        title={getContent().return.title}
        brand
        exit={returnHome}
        help={openHelp}
        focus={focus}
      >
        {!app.canSave ? (
          <Copy>Local storage is unavailable. This boat is hidden.</Copy>
        ) : failed ? (
          <InlineError message="This boat could not be opened." />
        ) : (
          <Busy />
        )}
      </Screen>
    );
  return (
    <ReturnedBoatView
      boat={boat}
      now={app.deps.clock.nowMs}
      focus={focus}
      home={returnHome}
      help={openHelp}
      settled={app.restLake}
      dock={(nextStep) => dockBoat(id, nextStep, app.deps)}
      sail={(revisitAt) => sailAgain(id, revisitAt, app.deps)}
      lighten={() => lightenBoat(id, app.deps)}
      letGo={() => releaseBoat(id, app.deps)}
    />
  );
}

const styles = StyleSheet.create({
  voyage: { height: 96, alignItems: 'center', justifyContent: 'center' },
});
