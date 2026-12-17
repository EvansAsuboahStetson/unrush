import { router, useIsFocused } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { PerspectiveView } from '../../src/features/perspective';
import { useApp } from '../../src/providers/AppProvider';
import { finishExercise, goBack, openHelp, useLeaveGuard } from '../../src/ui/route';

export default function Perspective() {
  const app = useApp();
  return <PerspectiveRoute key={app.backgrounds} />;
}
function PerspectiveRoute() {
  const app = useApp();
  const focus = useIsFocused();
  const [dirty, setDirty] = useState(false);
  const permit = useLeaveGuard(dirty, () => setDirty(false));
  return (
    <PerspectiveView
      backgrounds={app.backgrounds}
      allowText={app.privateUI}
      focus={focus}
      back={goBack}
      help={openHelp}
      onDirty={setDirty}
      finish={finishExercise}
      grounding={() => {
        const proceed = () =>
          permit(() => {
            app.startSession(app.session?.mood ?? 'unsure', app.session?.before ?? null, 'slow');
            router.replace({ pathname: '/experience/slow', params: { invitation: 'texture' } });
          });
        if (dirty) {
          Alert.alert('Leave without saving?', undefined, [
            { text: 'Keep editing', style: 'cancel' },
            { text: 'Leave', onPress: proceed },
          ]);
        } else proceed();
      }}
    />
  );
}
