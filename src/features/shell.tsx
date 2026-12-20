import { useState } from 'react';
import { Pressable, Text, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { Experience, Lake } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { Moon } from '../ui/dream';
import { wellness } from '../ui/copy';
import { ExperienceCard } from '../ui/experience-card';
import { LakeBoat } from '../ui/lake';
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
      <Copy editorial>A little less rushing. A little more living.</Copy>
      <Moon />
      <Copy>{wellness}</Copy>
      <Copy>
        Saved thoughts and settings stay encrypted on this iPhone. There is no account, sync or
        backup, so they will not move to a new phone.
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
        quiet
        label="Decline"
        onPress={() => {
          setAssent(false);
          setDeclined(true);
        }}
      />
      {privacy && <Button label="Privacy" quiet onPress={privacy} />}
    </Screen>
  );
}
export type Destination = 'other-side' | 'check-in' | 'waiting-room' | 'settings' | 'help';
export function HomeView({
  choose,
  open,
  ephemeral = false,
  focused = true,
  lake,
  openBoat,
}: {
  choose: (value: Experience) => void;
  open: (value: Destination) => void;
  ephemeral?: boolean;
  focused?: boolean;
  lake?: Lake | null;
  openBoat?: (id: string) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const columns = width >= 360 && fontScale <= 1.3;
  return (
    <Screen
      title="What would help right now?"
      displayTitle={columns ? 'What would help\nright now?' : undefined}
      brand
      help={() => open('help')}
      focus={focused}
    >
      {ephemeral && <Copy>Not saved. Local storage is currently unavailable.</Copy>}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={getContent().otherSide.title}
        onPress={() => open('other-side')}
        style={({ pressed }) => [styles.lake, pressed && { opacity: 0.72 }]}
      >
        <Moon />
        <Text style={styles.lakeTitle}>{getContent().otherSide.title}</Text>
      </Pressable>
      <LakeBoat lake={lake} open={openBoat} focused={focused} />

      <View style={styles.grid}>
        {(['waiting', 'perspective', 'slow', 'enough'] as const).map((experience) => (
          <View key={experience} style={columns ? styles.half : styles.full}>
            <ExperienceCard experience={experience} onPress={() => choose(experience)} />
          </View>
        ))}
      </View>
      <Button label="I need a moment" onPress={() => open('check-in')} centered />
      <View style={styles.links}>
        <Button label="My waiting room" quiet onPress={() => open('waiting-room')} />
        <Button label="Settings" quiet onPress={() => open('settings')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  lake: { alignItems: 'center', marginTop: -8 },
  lakeTitle: {
    marginTop: -17,
    color: '#FFE1B5',
    fontSize: 17,
    fontFamily: 'Georgia',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0C273ACC',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  half: { flexBasis: '47%', flexGrow: 1 },
  full: { width: '100%' },
  links: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
});
