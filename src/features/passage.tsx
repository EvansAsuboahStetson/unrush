import { useRef, useState, useEffect } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import type { ThoughtInput } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { type Ink, type Point, maxPoints } from '../domain/ink';
import { useReducedMotion } from '../ui/motion';
import { PassageArt, type Trace } from '../ui/passage-art';
import { Button, Copy, Field, Screen } from '../ui/primitives';
import { ThoughtEditor } from './thought-editor';

const content = getContent().waiting;
type Scene = keyof typeof content.scenes;
const objects: Scene[] = ['stone', 'knot', 'rain', 'lantern', 'boat'];
type Props = {
  now: () => number;
  save: (input: ThoughtInput, at: number) => Promise<void>;
  exit: () => void;
  help: () => void;
  canSave: boolean;
  allowText: boolean;
  focus: boolean;
  active: boolean;
};

export function Passage({ now, save, exit, help, canSave, allowText, focus, active }: Props) {
  const [scene, select] = useState<Scene>();
  const [editor, edit] = useState<'write' | 'draw'>();
  const [text, write] = useState('');
  const [ink, draw] = useState<Ink>([]);
  const [stage, setStage] = useState<'choose' | 'play' | 'confirm' | 'done' | 'saved'>('choose');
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
        height={drawing ? 172 : 260}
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
              ? 'Set down for now.'
              : (current?.name ?? content.title)
      }
      brand
      help={help}
      exit={exit}
      focus={focus}
      scrollKey={stage}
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
          {done ? (
            <>
              <Copy editorial>
                {stage === 'saved' ? 'Saved in your Waiting Room.' : current.end}
              </Copy>
              {stage === 'done' && <Copy muted>Nothing was saved.</Copy>}
              <Button primary label="Return home" onPress={exit} />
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
            canSave={canSave}
            allowText={allowText}
            save={async (input, at) => {
              await save(input, at);
              write(input.drawing && input.text === 'Drawing' ? '' : input.text);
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
