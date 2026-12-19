import { useRef, useState } from 'react';
import { isRating } from '../domain/validation';
import { unsaved } from '../ui/copy';
import { Moon } from '../ui/dream';
import { Busy, Button, Copy, InlineError, RatingControl, Screen } from '../ui/primitives';

export function FinishView({
  before,
  home,
  save,
  canSave,
  help,
  focus = true,
}: {
  before: number | null;
  home: () => void;
  save: (rating: number) => Promise<void>;
  canSave: boolean;
  help?: () => void;
  focus?: boolean;
}) {
  const [rating, setRating] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const pending = useRef(false);
  async function submit() {
    if (pending.current || !isRating(rating) || !canSave) return;
    pending.current = true;
    setBusy(true);
    setError(false);
    try {
      await save(rating);
      home();
    } catch {
      setError(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <Screen
      title="A moment for yourself."
      contentStyle={
        !isRating(before) && { flexGrow: 1, justifyContent: 'center', paddingBottom: 96, gap: 32 }
      }
      headingStyle={{ textAlign: 'center' }}
      displayTitle={'A moment\nfor yourself.'}
      exit={home}
      exitDisabled={busy}
      help={help}
      focus={focus}
    >
      {!isRating(before) && <Moon drift={focus} />}
      {isRating(before) && (
        <>
          <RatingControl
            value={rating}
            change={(value) => {
              if (!pending.current) setRating(value);
            }}
          />
          {!canSave && <Copy>Local storage is unavailable. Your ratings will not be saved.</Copy>}
          {error && <InlineError message={unsaved} />}
          {busy && <Busy />}
          <Button
            primary
            label="Save privately"
            onPress={() => void submit()}
            disabled={!isRating(rating) || !canSave || busy}
          />
          <Button label="Skip" onPress={home} disabled={busy} />
        </>
      )}
      <Copy centered>{"You're free to put your phone down."}</Copy>
    </Screen>
  );
}
