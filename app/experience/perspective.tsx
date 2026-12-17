import { useIsFocused } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { PerspectiveView } from '../../src/features/perspective';
import { useApp } from '../../src/providers/AppProvider';
import { finishExercise, openHelp, returnHome, useLeaveGuard } from '../../src/ui/route';

export default function Perspective() {
  const { backgrounds } = useApp();
  return <PerspectiveRoute key={backgrounds} />;
}

function PerspectiveRoute() {
  const app = useApp();
  const focus = useIsFocused();
  const [dirty, setDirty] = useState(false);
  const permit = useLeaveGuard(dirty, () => setDirty(false));

  function exit() {
    const leave = () =>
      permit(() => {
        app.endSession();
        returnHome();
      });

    if (dirty) {
      Alert.alert('Leave without saving?', undefined, [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Leave', style: 'destructive', onPress: leave },
      ]);
    } else {
      leave();
    }
  }

  return (
    <PerspectiveView
      backgrounds={app.backgrounds}
      allowText={app.privateUI}
      focus={focus}
      exit={exit}
      help={openHelp}
      onDirty={setDirty}
      finish={finishExercise}
    />
  );
}
