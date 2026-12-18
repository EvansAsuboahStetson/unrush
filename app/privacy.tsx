import Constants from 'expo-constants';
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
        encrypted storage on your device. These stay outside circles. Mood selections and
        Perspective reflections are session-only. In Set something down, words and drawings
        disappear when you leave or background the app unless you explicitly save them with the
        paper boat.
      </Copy>
      {Constants.expoConfig?.ios?.bundleIdentifier === 'com.unrush.app.dev' && (
        <>
          <Section>Quiet Together pilot</Section>
          <Copy>
            Practice stays on this phone. A live circle connects to the Unrush circle service hosted
            on Railway while open. They can see your network address, circle actions and any name
            you reveal. Other members can recognize you. A chosen name is visible to one partner
            during an Eclipse and can be copied. Exit requests closure. If disconnected, the moment
            expires within three minutes.
          </Copy>
          <Copy>
            Leave a circle before deleting local data to remove your star, objects and connections
            on the server. Local deletion only forgets your access key. Circles expire after 30 days
            without changes. Reports keep anonymous member references for up to seven days.
          </Copy>
        </>
      )}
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
