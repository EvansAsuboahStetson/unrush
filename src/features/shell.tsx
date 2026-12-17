import { useState } from 'react';
import type { Experience } from '../../contracts/domain';
import { wellness, experienceNames } from '../ui/copy';
import { Button, Copy, Screen } from '../ui/primitives';

export function WelcomeView({
  busy,
  accept,
  privacy,
  help,
  ephemeral = false,
}: {
  busy: boolean;
  accept: () => void;
  privacy?: () => void;
  help?: () => void;
  ephemeral?: boolean;
}) {
  const [assent, setAssent] = useState(false);
  const [declined, setDeclined] = useState(false);
  if (declined)
    return (
      <Screen title="Unrush is for adults" help={help}>
        <Copy>You can close the app whenever you like.</Copy>
        <Button label="Return to welcome" onPress={() => setDeclined(false)} />
      </Screen>
    );
  return (
    <Screen title="unrush." help={help}>
      <Copy>A little less rushing. A little more living.</Copy>
      <Copy>{wellness}</Copy>
      <Copy>
        Saved thoughts and settings stay encrypted on this device. There is no account or sync.
      </Copy>
      {ephemeral && (
        <Copy>
          Local storage is currently unavailable. Nothing will be saved during this visit.
        </Copy>
      )}
      <Button
        label="I am 18 or older"
        checkbox
        selected={assent}
        onPress={() => setAssent(!assent)}
      />
      <Button
        label={ephemeral ? 'Continue without saving' : 'Continue'}
        primary
        disabled={!assent || busy}
        onPress={accept}
      />
      <Button
        label="Decline"
        onPress={() => {
          setAssent(false);
          setDeclined(true);
        }}
      />
      {privacy && <Button label="Privacy" onPress={privacy} />}
    </Screen>
  );
}
export type Destination = 'check-in' | 'waiting-room' | 'settings' | 'help';
export function HomeView({
  choose,
  open,
  ephemeral = false,
  focused = true,
}: {
  choose: (value: Experience) => void;
  open: (value: Destination) => void;
  ephemeral?: boolean;
  focused?: boolean;
}) {
  return (
    <Screen title="What would help right now?" help={() => open('help')} focus={focused}>
      <Copy muted>unrush.</Copy>
      {ephemeral && <Copy>Not saved. Local storage is currently unavailable.</Copy>}
      <Button label="I need a moment" onPress={() => open('check-in')} primary />
      {Object.entries(experienceNames).map(([key, label]) => (
        <Button key={key} label={label} onPress={() => choose(key as Experience)} />
      ))}
      <Button label="My waiting room" onPress={() => open('waiting-room')} />
      <Button label="Settings" onPress={() => open('settings')} />
    </Screen>
  );
}
