import { useEffect, useState } from 'react';
import { TextInput, KeyboardAvoidingView, Keyboard, View } from 'react-native';
import { getContent } from '../content/registry';
import { noticeWord } from '../domain/worlds';
import { LakeAction, LakeLine, LakeSurface, LakeTitle } from '../ui/one-lake';
import { useReducedMotion } from '../ui/motion';
import { WorldLake } from '../ui/world-lake';
const copy = getContent().notice;
export function NoticeWord({
  awake,
  help,
  exit,
  complete,
  elapsed,
}: {
  awake: boolean;
  help: () => void;
  exit?: () => void;
  complete: () => void;
  elapsed: boolean;
}) {
  const reduced = useReducedMotion();
  const [draft, write] = useState<string | null>(null);
  const [word, drop] = useState('');
  const [color, tint] = useState(4);
  const [sent, send] = useState(false);
  const interrupted = !awake && (draft !== null || word !== '');
  if (interrupted) {
    write(null);
    drop('');
    tint(4);
  }
  useEffect(() => {
    if (!word || !awake) return;
    const timer = setTimeout(() => send(true), reduced ? 1700 : 4800);
    return () => clearTimeout(timer);
  }, [word, awake, reduced]);
  useEffect(() => {
    if (sent && awake) complete();
  }, [sent, awake, complete]);
  function release(text: string, index = 4) {
    Keyboard.dismiss();
    write(null);
    tint(index);
    drop(noticeWord(text));
  }
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <LakeSurface
        notice
        focus={awake}
        exit={exit}
        help={help}
        overlay={<WorldLake index={-1} amount={0} word={word} color={color} />}
      >
        {word ? (
          <>{reduced && <LakeTitle>{word}</LakeTitle>}</>
        ) : (
          <>
            {elapsed && <LakeLine>Your moment is complete.</LakeLine>}
            <LakeTitle>{copy.word}</LakeTitle>
            {draft === null ? (
              <>
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  {copy.options.map((w, i) => (
                    <LakeAction key={w} label={w} selected press={() => release(w, i)} />
                  ))}
                </View>
                <LakeAction label={copy.own} press={() => write('')} />
              </>
            ) : (
              <>
                <LakeLine>{copy.privacy}</LakeLine>
                <TextInput
                  testID="notice-word"
                  accessibilityLabel={copy.input}
                  autoFocus
                  value={draft}
                  maxLength={32}
                  autoCorrect={false}
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="none"
                  onChangeText={write}
                  onSubmitEditing={() => release(draft)}
                  style={{
                    fontSize: 26,
                    minHeight: 56,
                    color: '#fff3de',
                    textAlign: 'center',
                    borderBottomWidth: 1,
                    borderColor: '#ffda96',
                    width: '90%',
                  }}
                />
                {!!noticeWord(draft) && (
                  <LakeAction primary label={copy.drop} press={() => release(draft)} />
                )}
              </>
            )}
          </>
        )}
        <LakeAction label={copy.skip} press={() => send(true)} />
      </LakeSurface>
    </KeyboardAvoidingView>
  );
}
