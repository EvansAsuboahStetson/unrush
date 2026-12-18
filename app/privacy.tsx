import { router, useIsFocused } from 'expo-router';
import { Copy, Screen, Section } from '../src/ui/primitives';

export default function Privacy() {
  const focus = useIsFocused();
  return (
    <Screen
      title="Privacy"
      focus={focus}
      back={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    >
      <Copy>
        Draft policy for private development. The operator, effective date and contact details are
        pending review.
      </Copy>
      <Section>On this device</Section>
      <Copy>
        Unrush keeps saved thoughts, privately saved rating pairs, adult assent and settings in
        encrypted storage on your device. There is no account or sync. Mood selections and
        Perspective reflections are session-only. In Set something down, words and drawings
        disappear when you leave or background the app unless you explicitly save them with the
        paper boat.
      </Copy>
      <Section>Deletion and access</Section>
      <Copy>
        Delete a thought in the Waiting Room or delete all local data in Settings. Encryption
        protects stored data. Someone with access to an unlocked device may see what is on screen,
        and screenshots can be taken by the system or user.
      </Copy>
      <Section>External websites</Section>
      <Copy>
        Help links open external sites when you choose to visit them. Their own privacy policies
        apply.
      </Copy>
    </Screen>
  );
}
