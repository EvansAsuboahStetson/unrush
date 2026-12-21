import { LakeSurface, LakeAction, LakeTitle, LakeLine, lakeRow, lakeCopy } from '../ui/one-lake';
import { useSky } from '../ui/atmosphere';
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
const symbols = {
  stone: 'circle',
  knot: 'link',
  rain: 'cloud-rain',
  lantern: 'sun',
  boat: 'send',
} as const;
type Props = {
  rain?: () => void;
  closeDay?: () => void;
  drop?: () => void;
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
  rain,
  closeDay,
  drop,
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
    if (scene === 'stone') drop?.();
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
      if (scene === 'stone' && !pad && !explore) audio.touch();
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
  const night = useSky().phase === 'night';
  function play(id: Scene) {
    Keyboard.dismiss();
    edit(undefined);
    guide(false);
    ask(0);
    practice(-1);
    select(id);
    setStage('play');
  }
  if (stage === 'choose' && !editor) {
    const selected = scene ?? 'stone';
    return (
      <LakeSurface
        small
        focus={focus && active}
        exit={exit}
        help={help}
        hero={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={'Begin with ' + content.scenes[selected].name}
            onPress={() => play(selected)}
          >
            <PassageArt
              scene={selected}
              height={205}
              active={focus && active}
              ink={ink}
              words={text}
            />
          </Pressable>
        }
      >
        <LakeTitle>{night ? lake.night : content.title}</LakeTitle>
        <View style={lakeRow}>
          {objects.map((id) => (
            <LakeAction
              key={id}
              compact
              icon={symbols[id]}
              label={content.scenes[id].name}
              caption={id === 'boat' ? 'Boat' : undefined}
              selected={id === selected}
              press={() => select(id)}
            />
          ))}
        </View>
        {allowText && (
          <View style={lakeRow}>
            <LakeAction icon="edit-2" label="Write" press={() => edit('write')} />
            <LakeAction icon="feather" label="Draw" press={() => edit('draw')} />
            {hasDraft && (
              <LakeAction
                label="Clear"
                press={() => {
                  write('');
                  draw([]);
                }}
              />
            )}
          </View>
        )}
        <LakeAction
          primary
          id="lake-continue"
          label={lakeCopy.begin[selected]}
          press={() => play(selected)}
        />
        {!hasDraft && (
          <View style={lakeRow}>
            {rain && <LakeAction icon="cloud-rain" label={lakeCopy.rain} press={rain} />}
            {closeDay && <LakeAction icon="moon" label="Close my day" press={closeDay} />}
          </View>
        )}
        {night && !hasDraft && allowText && canSave && (
          <LakeAction
            icon="send"
            label="Plan for tomorrow"
            press={() => {
              select('boat');
              edit('write');
            }}
          />
        )}
        {hasDraft && <LakeLine>Only the paper boat offers a choice to save.</LakeLine>}
      </LakeSurface>
    );
  }
  if (current && ((stage === 'play' && !explore) || stage === 'done')) {
    const stone = scene === 'stone';
    return (
      <LakeSurface
        small={!done}
        burst={done && stone}
        focus={focus && active}
        exit={exit}
        help={help}
        hero={art(false)}
      >
        {done ? (
          <>
            <LakeTitle>A moment for yourself.</LakeTitle>
            {!stone && <LakeLine>{current.end}</LakeLine>}
            <LakeLine>Nothing was saved.</LakeLine>
            <LakeLine>{"You're free to put your phone down."}</LakeLine>
            <LakeAction label="Done" press={exit} />
          </>
        ) : (
          <>
            <LakeTitle>{stone ? lakeCopy.hold : current.name}</LakeTitle>
            <LakeLine>{stone ? lakeCopy.lift : current.hint}</LakeLine>
            <LakeAction primary label={current.action} press={() => release()} />
            {scene === 'boat' && hasDraft && (
              <Button
                label="Keep in Waiting Room"
                disabled={!canSave}
                onPress={() => setStage('confirm')}
              />
            )}
            {scene === 'boat' && !hasDraft && (
              <LakeLine>To keep a boat, add words or a drawing first.</LakeLine>
            )}
            {scene === 'boat' && !canSave && <LakeLine>Local storage is unavailable.</LakeLine>}
            <View style={lakeRow}>
              <LakeAction label="Explore" press={() => guide(true)} />
              <LakeAction label="Choose again" press={() => setStage('choose')} />
            </View>
            {rain && !hasDraft && (
              <LakeAction label={lakeCopy.rain} icon="cloud-rain" press={rain} />
            )}
          </>
        )}
      </LakeSurface>
    );
  }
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
          <Button
            primary
            label="Done"
            onPress={() => {
              Keyboard.dismiss();
              edit(undefined);
            }}
          />
          <Copy muted>Only the paper boat offers a choice to save.</Copy>
          <Copy muted>{content.safety}</Copy>
        </>
      )}
      {current && (stage === 'play' || stage === 'saved') && (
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
          ) : (
            <>
              <Copy editorial>Saved in your Waiting Room.</Copy>
              {date && remind && (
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
              <Copy>{"You're free to put your phone down."}</Copy>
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
  pad: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#FAEAC6AA',
    backgroundColor: '#0C203787',
    overflow: 'hidden',
  },
  art: { borderRadius: 36, overflow: 'hidden' },
});
