import { useState } from 'react';
import { Animated, Keyboard, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { getContent } from '../content/registry';
import { moveQuestion, type QuestionDirection } from '../domain/perspective';
import { DreamScene, DreamTheme } from '../ui/dream';
import { Button, Copy, Field, MomentPanel, Screen, Section, useColors } from '../ui/primitives';
import { QuestionCard } from './question-card';

type Props = {
  backgrounds: number;
  finish: () => void;
  exit: () => void;
  allowText: boolean;
  help?: () => void;
  focus?: boolean;
  onDirty?: (dirty: boolean) => void;
};

type Step =
  | { kind: 'choose' }
  | { kind: 'prompt'; index: number }
  | { kind: 'write'; index: number }
  | { kind: 'ground' };

const titles: Record<Step['kind'], string> = {
  choose: 'Would another point of view help?',
  prompt: 'See it differently',
  write: 'Reflection (optional)',
  ground: 'Let one ordinary moment be enough.',
};

const content = getContent();
const questions = content.perspectives.flatMap((perspective) =>
  perspective.questions.map((question) => ({
    id: perspective.id,
    lens: perspective.title,
    question,
  })),
);

export function PerspectiveView(props: Props) {
  return (
    <DreamTheme>
      <PerspectiveDraft key={props.backgrounds} {...props} />
    </DreamTheme>
  );
}

function PerspectiveDraft({ finish, exit, allowText, help, focus, onDirty }: Props) {
  const [step, setStep] = useState<Step>({ kind: 'choose' });
  const [reflection, setReflection] = useState('');
  const [drag] = useState(() => new Animated.Value(0));
  const colors = useColors();
  const { fontScale, height, width } = useWindowDimensions();
  const sideBySide = fontScale < 1.45 && width >= 340;
  const grounding = content.invitations.find(({ id }) => id === 'texture');
  const card = step.kind === 'prompt' || step.kind === 'write' ? questions[step.index] : undefined;

  function move(direction: QuestionDirection): boolean {
    if (step.kind !== 'prompt') return false;
    const target = moveQuestion(step.index, direction, questions.length);
    if (target === step.index) return false;
    setStep((current) =>
      current.kind === 'prompt'
        ? { kind: 'prompt', index: moveQuestion(current.index, direction, questions.length) }
        : current,
    );
    return true;
  }

  const row = sideBySide ? styles.row : styles.stack;
  const column = sideBySide ? styles.column : undefined;
  const canGround = grounding && (step.kind === 'choose' || step.kind === 'prompt');

  return (
    <Screen
      brand
      title={titles[step.kind]}
      exit={exit}
      help={help}
      focus={focus}
      scrollKey={
        step.kind === 'prompt' || step.kind === 'write' ? `${step.kind}-${step.index}` : step.kind
      }
      background={<DreamScene focused={focus} lens={card?.id} drag={drag} />}
      contentStyle={[
        styles.content,
        step.kind === 'choose' && styles.chooseContent,
        step.kind === 'prompt' && styles.promptContent,
      ]}
      headingStyle={step.kind === 'prompt' ? styles.promptTitle : undefined}
    >
      {step.kind === 'choose' && (
        <>
          <Copy>{"You don't have to explain."}</Copy>
          {content.perspectives.map((perspective) => (
            <Button
              key={perspective.id}
              label={perspective.title}
              onPress={() => {
                const index = questions.findIndex(({ id }) => id === perspective.id);
                if (index >= 0) setStep({ kind: 'prompt', index });
              }}
            />
          ))}
        </>
      )}
      {step.kind === 'prompt' && card && (
        <>
          <Text style={[styles.hint, { color: colors.secondary }]}>
            {"You don't have to explain."}
          </Text>
          <View style={height >= 800 && fontScale < 1.45 ? styles.openSpace : styles.compactSpace}>
            <QuestionCard
              index={step.index}
              lens={card.lens}
              question={card.question}
              drag={drag}
              move={move}
            />
          </View>
          <Text style={[styles.hint, { color: colors.secondary }]}>
            Swipe left or right to change questions.
          </Text>
          <View style={row}>
            <View style={column}>
              <Button
                label="Previous"
                centered
                disabled={step.index === 0}
                onPress={() => move(-1)}
              />
            </View>
            <View style={column}>
              <Button
                label="Another question"
                centered
                disabled={step.index === questions.length - 1}
                onPress={() => move(1)}
              />
            </View>
          </View>
          <View style={row}>
            <View style={column}>
              <Button
                label="Change perspective"
                centered
                quiet
                onPress={() => setStep({ kind: 'choose' })}
              />
            </View>
            {allowText && (
              <View style={column}>
                <Button
                  label="Write for a moment"
                  centered
                  quiet
                  onPress={() => setStep({ kind: 'write', index: step.index })}
                />
              </View>
            )}
          </View>
        </>
      )}
      {step.kind === 'write' && (
        <>
          <Copy muted>
            This draft is temporary and clears when you leave the exercise or background the app.
          </Copy>
          {allowText && (
            <Field
              label="Reflection (optional)"
              hideLabel
              testID="perspective-reflection"
              multiline
              value={reflection}
              onChangeText={(value) => {
                setReflection(value);
                onDirty?.(Boolean(value.trim()));
              }}
            />
          )}
          <Button
            label="Discard and return"
            quiet
            onPress={() => {
              Keyboard.dismiss();
              setReflection('');
              onDirty?.(false);
              setStep({ kind: 'prompt', index: step.index });
            }}
          />
        </>
      )}
      {step.kind === 'ground' && grounding && (
        <>
          <Copy>{content.globalSafety}</Copy>
          <MomentPanel>
            <Section>{grounding.title}</Section>
            <Copy>{grounding.prompt}</Copy>
          </MomentPanel>
        </>
      )}
      {canGround && (
        <Button
          label="Try a grounding activity"
          quiet
          onPress={() => setStep({ kind: 'ground' })}
        />
      )}
      {step.kind !== 'choose' && <Button label="Finish" onPress={finish} primary />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingBottom: 24, gap: 12 },
  chooseContent: { paddingTop: 32 },
  promptContent: { paddingTop: 6, gap: 9 },
  promptTitle: { fontSize: 27, textAlign: 'center', letterSpacing: -0.6 },
  openSpace: { marginTop: 36 },
  compactSpace: { marginTop: 12 },
  hint: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  row: { flexDirection: 'row', gap: 8 },
  stack: { gap: 8 },
  column: { flex: 1 },
});
