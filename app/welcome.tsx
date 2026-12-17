import { router } from 'expo-router';
import { WelcomeView } from '../src/features/shell';
import { useApp } from '../src/providers/AppProvider';
import { unavailable } from '../src/ui/copy';
import { Button, Copy, Screen } from '../src/ui/primitives';

export default function Welcome() {
  const app = useApp();
  const help = () => router.push('/help');
  if (app.status === 'wipe')
    return (
      <Screen title="Finish deleting local data" help={help}>
        <Copy>Deletion is incomplete. Try again to finish deleting local data.</Copy>
        <Button
          label="Retry deletion"
          primary
          disabled={app.busy}
          onPress={() => void app.wipe()}
        />
      </Screen>
    );
  if (app.status === 'unavailable' && !app.ephemeral) {
    return <StorageRecovery help={help} />;
  }
  return (
    <WelcomeView
      busy={app.busy || app.status === 'loading'}
      accept={() => void app.accept()}
      privacy={() => router.push('/privacy')}
      help={help}
    />
  );
}

function StorageRecovery({ help }: { help: () => void }) {
  const app = useApp();
  const [allow, setAllow] = useState(false);
  if (allow && app.status === 'unavailable')
    return (
      <WelcomeView
        busy={app.busy}
        ephemeral
        accept={() => void app.accept()}
        privacy={() => router.push('/privacy')}
        help={help}
      />
    );
  return (
    <Screen title="Local storage is unavailable" help={help}>
      <Copy>{unavailable}</Copy>
      <Button label="Retry" primary onPress={() => void app.restore()} disabled={app.busy} />
      <Button
        label="Use exercises without saving"
        onPress={() => setAllow(true)}
        disabled={app.busy}
      />
      <Button
        label="Delete all local data"
        onPress={() => confirmWipe(() => void app.wipe())}
        disabled={app.busy}
      />
      <Button label="Privacy" onPress={() => router.push('/privacy')} />
    </Screen>
  );
}
import { useState } from 'react';
import { confirmWipe } from '../src/ui/confirm';
