import { useRef, useState } from 'react';
import { isRating } from '../domain/validation';
import { unsaved } from '../ui/copy';
import { DreamScene, DreamTheme } from '../ui/dream';
import { Busy, Button, Copy, InlineError, RatingControl, Screen } from '../ui/primitives';

export function FinishView({
  before,
  home,
  save,
  canSave,
  help,
  showExit = false,
  focus = true,
}: {
  before: number | null;
  home: () => void;
  save: (rating: number) => Promise<void>;
  canSave: boolean;
  help?: () => void;
  showExit?: boolean;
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
  const screen = (
    <Screen
      title="A moment for yourself."
      brand={showExit}
      exit={showExit ? home : undefined}
      exitDisabled={busy}
      help={help}
      focus={focus}
      background={showExit ? <DreamScene focused={focus} /> : undefined}
    >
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
      <Copy>{"You're free to put your phone down."}</Copy>
      <Button primary={!isRating(before)} label="Return home" onPress={home} disabled={busy} />
    </Screen>
  );
  return showExit ? <DreamTheme>{screen}</DreamTheme> : screen;
}
