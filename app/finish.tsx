import { router, useIsFocused } from 'expo-router';
import { Button, Copy, Screen } from '../src/ui/primitives';
import { openHelp } from '../src/ui/route';
export default function Finish() {
  const focus = useIsFocused();
  return (
    <Screen title="A moment for yourself." focus={focus} help={openHelp}>
      <Copy>You're free to put your phone down.</Copy>
      <Button primary label="Return home" onPress={() => router.dismissTo('/home')} />
    </Screen>
  );
}
