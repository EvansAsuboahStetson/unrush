import { useIsFocused } from 'expo-router';
import { FinishView } from '../src/features/finish';
import { useApp } from '../src/providers/AppProvider';
import { openHelp, returnHome } from '../src/ui/route';

export default function Finish() {
  const app = useApp();
  const focus = useIsFocused();
  return (
    <FinishView
      before={app.session?.before ?? null}
      focus={focus}
      help={openHelp}
      home={() => {
        app.endSession();
        returnHome();
      }}
    />
  );
}
