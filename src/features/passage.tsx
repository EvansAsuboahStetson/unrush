import { useRef, useState, useEffect } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import type { ThoughtInput } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { type Ink, type Point, maxPoints } from '../domain/ink';
import { useMusic } from '../ui/music';
import { inkNote } from '../domain/music';
import { useReducedMotion } from '../ui/motion';
import { PassageArt, type Trace } from '../ui/passage-art';
import { Button, Copy, Field, Screen } from '../ui/primitives';
import { ThoughtEditor } from './thought-editor';

const content = getContent().waiting;
type Scene = keyof typeof content.scenes;
const objects: Scene[] = ['stone', 'knot', 'rain', 'lantern', 'boat'];
type Props = {
  remind?: (at: number | null) => Promise<boolean>;
  now: () => number;
  save: (input: ThoughtInput, at: number) => Promise<void>;
  exit: () => void;
  help: () => void;
  canSave: boolean;
  allowText: boolean;
  focus: boolean;
  active: boolean;
};

export function Passage({
  remind,
  now,
  save,
  exit,
  help,
  canSave,
  allowText,
  focus,
  active,
}: Props) {
  const [date, due] = useState<number>();
  const [bell, setBell] = useState<'off' | 'on' | 'waiting' | 'error'>('off');
  const lake = getContent().otherSide;
  const [scene, select] = useState<Scene>();
  const [editor, edit] = useState<'write' | 'draw'>();
  const [text, write] = useState('');
  const [ink, draw] = useState<Ink>([]);
  const [stage, setStage] = useState<'choose' | 'play' | 'confirm' | 'done' | 'saved'>('choose');
  const audio = useMusic();
  const lastNote = useRef<{ x: number; y: number; time: number } | undefined>(undefined);
  const [explore, guide] = useState(false);
  const [question, ask] = useState(0);
  const [step, practice] = useState(-1);
  function advance() {
    if (step === 1) {
      guide(false);
      practice(-1);
    } else practice(1);
  }
  const tracing = useRef(false);
  const origin = useRef<Point>([0, 0]);
  const current = scene && content.scenes[scene];
  const done = stage === 'done' || stage === 'saved';
  const pad = stage === 'choose' && editor === 'draw';
  const hasDraft = !!text.trim() || !!ink.length;

  const reduced = useReducedMotion();
  const animationClear = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(animationClear.current), []);
  function release(saved = false) {
    if (scene) audio.release(scene);
    tracing.current = false;
    // The native artwork fades the inscription over the first half of the release.
    const clear = () => {
      write('');
      draw([]);
    };
    if (reduced) clear();
    else animationClear.current = setTimeout(clear, 1650);
    edit(undefined);
    setStage(saved ? 'saved' : 'done');
  }
  function trace({ nativeEvent: { x, y, phase } }: Trace) {
    if (done) return;
    if (phase === 'cancel') {
      tracing.current = false;
      return;
    }
    const first = phase === 'begin';
    if (first) {
      origin.current = [x, y];
      tracing.current = !pad || ink.length < 64;
    }
    if (!tracing.current) return;
    if (phase === 'end') {
      tracing.current = false;
      if (pad) return;
      if (explore) {
        if (step >= 0) advance();
        return;
      }
      const dx = Math.abs(x - origin.current[0]);
      const dy = origin.current[1] - y;
      if (
        scene === 'stone' ||
        (scene === 'lantern' ? dy > 0.11 : scene === 'boat' ? dx > 0.14 : Math.hypot(dx, dy) > 0.1)
      )
        release();
      return;
    }
    if (!pad) return;
    const time = now();
    const last = lastNote.current;
    if (audio.ink && (first || !last || time - last.time >= 125)) {
      const speed =
        first || !last
          ? 0
          : (Math.hypot(x - last.x, y - last.y) * 1000) / Math.max(1, time - last.time);
      audio.note(inkNote(x, y, speed));
      lastNote.current = { x, y, time };
    }
    const next: Point = [Math.round(x * 1000), Math.round(y * 1000)];
    draw((lines) => {
      if (lines.reduce((sum, line) => sum + line.length, 0) >= maxPoints) return lines;
      if (first) return lines.length >= 64 ? lines : [...lines, [next]];
      const last = lines.at(-1);
      if (!last || lines.length > 64) return lines;
      const previous = last[last.length - 1];
      if (Math.hypot(previous[0] - next[0], previous[1] - next[1]) < 5) return lines;
      return [...lines.slice(0, -1), [...last, next]];
    });
  }
  const art = (drawing: boolean) => (
    <View testID={drawing ? 'sketch-pad' : 'scene-art'} style={drawing ? styles.pad : styles.art}>
      <PassageArt
        scene={drawing ? 'ink' : (scene ?? 'ink')}
        ink={ink}
        words={drawing ? '' : text}
        onTrace={done ? undefined : trace}
        active={active && focus}
        released={done}
        practice={explore ? step + 1 : 0}
        height={drawing ? 172 : explore ? 185 : 260}
      />
    </View>
  );
  return (
    <Screen
      title={
        stage === 'choose'
          ? content.invitation
          : stage === 'confirm'
            ? 'Keep this boat?'
            : done
              ? 'A moment for yourself.'
              : (current?.name ?? content.title)
      }
      brand
      help={help}
      exit={exit}
      focus={focus}
      scrollKey={stage + String(explore) + step}
    >
      {stage === 'choose' && (
        <>
          <Copy>{content.guide}</Copy>
          {allowText && (
            <View style={styles.row}>
              <Button
                label="Write"
                onPress={() => edit(editor === 'write' ? undefined : 'write')}
              />
              <Button
                label="Draw"
                onPress={() => {
                  Keyboard.dismiss();
                  edit(editor === 'draw' ? undefined : 'draw');
                }}
              />
              {hasDraft && (
                <Button
                  label="Clear"
                  quiet
                  onPress={() => {
                    write('');
                    draw([]);
                  }}
                />
              )}
            </View>
          )}
          {editor === 'write' && (
            <Field
              multiline
              autoFocus
              label="Thought"
              testID="passage-text"
              value={text}
              maxLength={1000}
              onChangeText={write}
            />
          )}
          {pad && (
            <>
              {art(true)}
              <Button
                checkbox
                label="Drawing sounds"
                selected={audio.ink}
                onPress={() => audio.toggle('ink')}
              />
              {audio.ink && (
                <Copy muted>Draw higher for higher notes. Move slowly for longer tones.</Copy>
              )}
              {(ink.length >= 64 || ink.flat().length >= maxPoints) && (
                <Copy muted>Drawing full. Undo a stroke to make room.</Copy>
              )}
              <Button
                label="Undo stroke"
                disabled={!ink.length}
                onPress={() => draw(ink.slice(0, -1))}
              />
            </>
          )}
          <View style={styles.row}>
            {objects.map((id) => (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityLabel={content.scenes[id].name}
                style={({ pressed }) => [
                  styles.tile,
                  id === 'boat' && styles.wide,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  Keyboard.dismiss();
                  guide(false);
                  ask(0);
                  practice(-1);
                  select(id);
                  setStage('play');
                }}
              >
                <PassageArt scene={id} height={74} />
                <Copy>{content.scenes[id].name}</Copy>
              </Pressable>
            ))}
          </View>
          <Copy muted>Only the paper boat offers a choice to save.</Copy>
          <Copy muted>{content.safety}</Copy>
        </>
      )}
      {current && (stage === 'play' || done) && (
        <>
          {art(false)}
          {explore && step < 0 ? (
            <>
              <Copy editorial>{current.questions[question]}</Copy>
              <Button
                label="Another question"
                onPress={() => ask((question + 1) % current.questions.length)}
              />
              <Button primary label="Try it" onPress={() => practice(0)} />
              <Button quiet label="Back to object" onPress={() => guide(false)} />
            </>
          ) : explore ? (
            <>
              <Copy editorial>{current.steps[step]}</Copy>
              <Button primary label={current.actions[step]} onPress={advance} />
              <Button
                quiet
                label="Skip practice"
                onPress={() => {
                  guide(false);
                  practice(-1);
                }}
              />
            </>
          ) : done ? (
            <>
              <Copy editorial>
                {stage === 'saved' ? 'Saved in your Waiting Room.' : current.end}
              </Copy>
              {stage === 'saved' && date && remind && (
                <>
                  <Copy muted>
                    {bell === 'on' ? lake.bellDone : bell === 'error' ? lake.error : lake.bellHint}
                  </Copy>
                  <Button
                    quiet
                    disabled={bell === 'waiting'}
                    label={bell === 'on' ? lake.bellOff : lake.bell}
                    onPress={() => {
                      const on = bell === 'on';
                      setBell('waiting');
                      void remind(on ? null : date)
                        .then((ok) => setBell(ok ? (on ? 'off' : 'on') : 'error'))
                        .catch(() => setBell('error'));
                    }}
                  />
                </>
              )}
              {stage === 'done' && <Copy muted>Nothing was saved.</Copy>}
              <Copy>{"You're free to put your phone down."}</Copy>
            </>
          ) : (
            <>
              <Copy>{current.hint}</Copy>
              <Button primary label={current.action} onPress={() => release()} />
              {scene === 'boat' && hasDraft && (
                <Button
                  label="Keep in Waiting Room"
                  disabled={!canSave}
                  onPress={() => setStage('confirm')}
                />
              )}
              {scene === 'boat' && !hasDraft && (
                <Copy muted>To keep a boat, add words or a drawing first.</Copy>
              )}
              {scene === 'boat' && !canSave && <Copy muted>Local storage is unavailable.</Copy>}
              <Button label="Explore" onPress={() => guide(true)} />
              <Button quiet label="Choose again" onPress={() => setStage('choose')} />
            </>
          )}
        </>
      )}
      {stage === 'confirm' && (
        <>
          {ink.length > 0 && <PassageArt scene="ink" ink={ink} height={140} />}
          <ThoughtEditor
            now={now}
            draft={{ text, drawing: ink.length ? JSON.stringify(ink) : null }}
            defaultChoice="tomorrow"
            notice={getContent().return.keepNotice}
            canSave={canSave}
            allowText={allowText}
            save={async (input, at) => {
              await save(input, at);
              write(input.drawing && input.text === 'Drawing' ? '' : input.text);
              if (input.revisitAt) due(Date.parse(input.revisitAt));
              release(true);
            }}
            cancel={() => {
              setStage('play');
            }}
          />
        </>
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  tile: {
    flexGrow: 1,
    flexBasis: '46%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    paddingVertical: 9,
    backgroundColor: '#081C2A99',
    borderWidth: 1,
    borderColor: '#D3F3FF55',
  },
  wide: { flexBasis: '100%' },
  pressed: { backgroundColor: '#395666' },
  pad: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#FAEAC6AA',
    backgroundColor: '#0C203787',
    overflow: 'hidden',
  },
  art: { borderRadius: 36, backgroundColor: '#061B2933', overflow: 'hidden' },
});
