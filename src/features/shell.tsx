import { LakeTrace } from '../ui/world-lake';
import { useState } from 'react';
import { View } from 'react-native';
import type { Experience, Lake } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { Moon } from '../ui/dream';
import { wellness, experienceNames } from '../ui/copy';
import { LakeSurface, LakeTitle, LakeLine, LakeAction, lakeCopy, lakeRow } from '../ui/one-lake';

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
export type Destination =
  | 'shore'
  | 'other-side'
  | 'check-in'
  | 'waiting-room'
  | 'settings'
  | 'help';
export function HomeView({
  choose,
  open,
  ephemeral = false,
  focused = true,
  lake,
  openBoat,
  trace,
}: {
  choose: (value: Experience) => void;
  open: (value: Destination) => void;
  ephemeral?: boolean;
  focused?: boolean;
  lake?: Lake | null;
  trace?: number | null;
  openBoat?: (id: string) => void;
}) {
  const returned = lake?.returned;

  const enter = () => choose('waiting');
  return (
    <LakeSurface
      focus={focused}
      help={() => open('help')}
      settings={() => open('settings')}
      overlay={trace != null && !returned ? <LakeTrace index={trace} /> : undefined}
      hero={<LakeBoat lake={lake} open={openBoat} focused={focused} />}
    >
      {ephemeral && <LakeLine>Not saved. Local storage is currently unavailable.</LakeLine>}
      <LakeTitle>{returned ? lakeCopy.arrived : 'What would help right now?'}</LakeTitle>
      {returned && <LakeAction label={lakeCopy.open} primary press={() => openBoat?.(returned)} />}
      <LakeAction
        id="lake-rain"
        label={getContent().otherSide.title}
        primary={!returned}
        press={() => open('other-side')}
      />
      {!returned && <LakeLine>{getContent().otherSide.invitation}</LakeLine>}
      <View
        style={[
          lakeRow,
          { borderBottomWidth: 1, borderBottomColor: '#ffebca44', paddingVertical: 6 },
        ]}
      >
        <LakeAction door label={experienceNames.slow} icon="eye" press={() => choose('slow')} />
        <LakeAction
          door
          label={experienceNames.perspective}
          icon="star"
          press={() => choose('perspective')}
        />
      </View>
      <LakeAction id="lake-entry" label={experienceNames.waiting} icon="feather" press={enter} />
      <View style={[lakeRow, { justifyContent: 'space-between' }]}>
        <LakeAction label="I need a moment" icon="wind" press={() => open('check-in')} />
        <LakeAction label={lakeCopy.shore} icon="anchor" press={() => open('shore')} />
      </View>
    </LakeSurface>
  );
}
