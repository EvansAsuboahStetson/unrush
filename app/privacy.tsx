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
        Unrush keeps saved thoughts, adult assent and settings in encrypted storage on this iPhone.
        There is no account or sync. Saved thoughts are not backed up and will not move to a new
        iPhone. Mood selections, new ratings and Perspective reflections are session-only. In Set
        something down, words and drawings disappear when you leave or background the app unless you
        explicitly save them with the paper boat. A saved boat can float back to the lake on Home
        after its time. Home shows only the boat, never its words or drawing.
      </Copy>
      <Section>Boat reminders</Section>
      <Copy>
        Reminders are off by default. After saving a boat with a return time, you can choose “Remind
        me when it returns” and allow notifications. Your iPhone schedules one local alert that says
        “A paper boat has returned.” It contains no writing or drawing. The alert may appear on your
        lock screen. Choose “Cancel reminder” on the confirmation screen to cancel it.
      </Copy>
      <Section>Lake postcards</Section>
      <Copy>
        Sharing is optional. Preview the image or video first. It can include a dedication and
        signature you add. Your lake draft and saved pebbles stay out of the postcard. Wiping Unrush
        cannot remove shared copies.
      </Copy>
      <Section>Exported copies</Section>
      <Copy>
        You can export one saved thought or all open and handled thoughts to Files. The JSON copy is
        unencrypted and may include drawings and next steps. Choose On My iPhone to keep it local. A
        cloud folder may sync the file. Deleting items or wiping Unrush does not remove copies you
        exported.
      </Copy>
      <Section>Deletion and access</Section>
      <Copy>
        Ratings saved in earlier versions remain encrypted until you delete all local data. Delete a
        thought in Saved thoughts on The Shore or delete all local data in Settings. Encryption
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
