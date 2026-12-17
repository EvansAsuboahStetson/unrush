import { useState } from 'react';
import { Keyboard } from 'react-native';
import { getContent } from '../content/registry';
import { Button, Copy, Field, MomentPanel, Screen, Section } from '../ui/primitives';

type Props = {
  backgrounds: number;
  finish: () => void;
  exit: () => void;
  allowText: boolean;
  help?: () => void;
  focus?: boolean;
  onDirty?: (dirty: boolean) => void;
};

type Perspective = ReturnType<typeof getContent>['perspectives'][number];
type Step =
  | { kind: 'choose' }
  | { kind: 'prompt'; perspective: Perspective }
  | { kind: 'write'; perspective: Perspective }
  | { kind: 'ground' };

const titles: Record<Step['kind'], string> = {
  choose: 'Would another point of view help?',
  prompt: 'See it differently',
  write: 'Reflection (optional)',
  ground: 'Let one ordinary moment be enough.',
};

export function PerspectiveView(props: Props) {
  return <PerspectiveDraft key={props.backgrounds} {...props} />;
}

function PerspectiveDraft({ finish, exit, allowText, help, focus, onDirty }: Props) {
  const [step, setStep] = useState<Step>({ kind: 'choose' });
  const [reflection, setReflection] = useState('');
  const content = getContent();
  const grounding = content.invitations.find(({ id }) => id === 'texture');

  return (
    <Screen brand title={titles[step.kind]} exit={exit} help={help} focus={focus}>
      {step.kind === 'choose' && (
        <>
          <Copy>{"You don't have to explain."}</Copy>
          {content.perspectives.map((perspective) => (
            <Button
              key={perspective.id}
              label={perspective.title}
              onPress={() => setStep({ kind: 'prompt', perspective })}
            />
          ))}
        </>
      )}
      {step.kind === 'prompt' && (
        <>
          <MomentPanel>
            <Section>{step.perspective.title}</Section>
            <Copy editorial>{step.perspective.prompt}</Copy>
          </MomentPanel>
          {allowText && (
            <Button
              label="Write for a moment"
              quiet
              onPress={() => setStep({ kind: 'write', perspective: step.perspective })}
            />
          )}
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
              setStep({ kind: 'prompt', perspective: step.perspective });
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
      {grounding && (step.kind === 'choose' || step.kind === 'prompt') && (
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
