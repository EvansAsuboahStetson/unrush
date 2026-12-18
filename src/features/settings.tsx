import { useRef, useState } from 'react';
import { getContent } from '../content/registry';
import { AtmospherePicker } from '../ui/atmosphere';
import { confirmWipe } from '../ui/confirm';
import { unsaved } from '../ui/copy';
import { Button, Copy, InlineError, Screen, Section } from '../ui/primitives';

export function SettingsView({
  storedMotion,
  canSave,
  motion,
  wipe,
  privacy,
  help,
  back,
  focus = true,
  busy,
}: {
  storedMotion: boolean;
  canSave: boolean;
  motion: (enabled: boolean) => void | Promise<void>;
  wipe: () => void;
  privacy: () => void;
  help: () => void;
  back?: () => void;
  focus?: boolean;
  busy?: boolean;
}) {
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  async function changeMotion() {
    if (pending.current || !canSave) return;
    pending.current = true;
    setSaving(true);
    setError(false);
    try {
      await motion(!storedMotion);
    } catch {
      setError(true);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  return (
    <Screen title="Your space, your choices." help={help} back={back} focus={focus}>
      <AtmospherePicker />
      <Section>Local storage</Section>
      <Copy>
        Saved thoughts, private ratings and settings are encrypted on this device. There is no
        account or sync.
      </Copy>
      <Section>Accessibility</Section>
      <Copy>
        Unrush follows your system accessibility settings. You can also reduce motion in Unrush.
      </Copy>
      <Button
        checkbox
        selected={storedMotion}
        disabled={!canSave || saving}
        label="Reduce motion"
        onPress={() => void changeMotion()}
      />
      {error && <InlineError message={unsaved} />}
      {!canSave && <Copy>Local settings are currently unavailable.</Copy>}
      <Section>About</Section>
      <Copy>Content version {getContent().contentVersion}</Copy>
      <Button label="Privacy policy" onPress={privacy} />
      <Section>Delete local data</Section>
      <Button
        label="Delete all local data"
        disabled={busy || saving}
        onPress={() => confirmWipe(wipe)}
      />
    </Screen>
  );
}
