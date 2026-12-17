import { useState } from 'react';
import { getContent } from '../content/registry';
import { Button, Copy, Field, MomentPanel, Screen } from '../ui/primitives';

type Props = {
  backgrounds: number;
  grounding: () => void;
  finish: () => void;
  allowText: boolean;
  back?: () => void;
  help?: () => void;
  focus?: boolean;
  onDirty?: (dirty: boolean) => void;
};
export function PerspectiveView(props: Props) {
  return <PerspectiveDraft key={props.backgrounds} {...props} />;
}
function PerspectiveDraft({ grounding, finish, allowText, back, help, focus, onDirty }: Props) {
  const [promptId, setPromptId] = useState<string | null>(null);
  const [reflection, setReflection] = useState('');
  const options = getContent().perspectives;
  const option = options.find((prompt) => prompt.id === promptId);
  return (
    <Screen title="Would another point of view help?" back={back} help={help} focus={focus}>
      <Copy>{"You don't have to explain."}</Copy>
      {options.map(({ id, title }) => (
        <Button key={id} label={title} selected={id === promptId} onPress={() => setPromptId(id)} />
      ))}
      {option && (
        <MomentPanel>
          <Copy editorial>{option.prompt}</Copy>
        </MomentPanel>
      )}
      {allowText && (
        <Field
          label="Reflection (optional)"
          multiline
          value={reflection}
          onChangeText={(value) => {
            setReflection(value);
            onDirty?.(Boolean(value.trim()));
          }}
        />
      )}
      <Button label="Try a grounding activity" onPress={grounding} />
      <Button label="Finish" onPress={finish} primary />
    </Screen>
  );
}
