import { router, useIsFocused } from 'expo-router';
import { SettingsView } from '../src/features/settings';
import { useApp } from '../src/providers/AppProvider';
import { goBack, openHelp } from '../src/ui/route';

export default function Settings() {
  const app = useApp();
  const focus = useIsFocused();
  return (
    <SettingsView
      focus={focus}
      back={goBack}
      help={openHelp}
      canSave={app.canSave}
      storedMotion={app.settings.reduceMotion}
      busy={app.busy}
      motion={(enabled) => app.setSavedSettings({ ...app.settings, reduceMotion: enabled })}
      wipe={() => void app.wipe()}
      privacy={() => router.push('/privacy')}
    />
  );
}
