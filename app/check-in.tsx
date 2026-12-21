import { router, useIsFocused } from 'expo-router';
import { CheckInView } from '../src/features/check-in';
import { useApp } from '../src/providers/AppProvider';
import { goBack, openHelp } from '../src/ui/route';

export default function CheckIn() {
  const app = useApp();
  const focus = useIsFocused();
  return (
    <CheckInView
      focus={focus}
      back={goBack}
      help={openHelp}
      start={(mood, rating, experience) => {
        app.startSession(mood, rating, experience);
        router.replace(experience === 'enough' ? '/other-side' : `/experience/${experience}`);
      }}
    />
  );
}
