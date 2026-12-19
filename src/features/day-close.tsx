import { getContent } from '../content/registry';
import { Moon } from '../ui/dream';
import { Button, Copy, Screen } from '../ui/primitives';

export function DayClose({
  finish,
  edit,
  exit,
  help,
  focus,
}: {
  finish: () => void;
  edit?: () => void;
  exit: () => void;
  help: () => void;
  focus: boolean;
}) {
  const copy = getContent().enough;
  return (
    <Screen title={copy.title} brand exit={exit} help={help} focus={focus}>
      <Moon />
      <Copy editorial>{copy.closing}</Copy>
      <Button primary label={copy.title} onPress={finish} />
      {edit && <Button label="Plan for tomorrow" onPress={edit} />}
      <Copy muted>{copy.safety}</Copy>
    </Screen>
  );
}
