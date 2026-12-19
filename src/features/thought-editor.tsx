import DateTimePicker from '@react-native-community/datetimepicker';
import { useRef, useState } from 'react';
import type { RevisitChoice, Thought, ThoughtInput } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { AppError } from '../domain/errors';
import { resolveRevisit } from '../domain/revisit';
import { normalizeThought } from '../domain/validation';
import { storageNotice, unsaved } from '../ui/copy';
import { Busy, Button, Copy, Field, InlineError, Section } from '../ui/primitives';

const choices: { value: RevisitChoice; label: string }[] = [
  { value: 'later_today', label: 'Later today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'custom', label: 'Pick date/time' },
  { value: 'none', label: 'No date' },
];
export const localDateTime = (date: Date) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'long',
  }).format(date);
const offsetLabel = (date: Date) =>
  new Intl.DateTimeFormat(undefined, {
    timeZoneName: 'longOffset',
  })
    .formatToParts(date)
    .find((part) => part.type === 'timeZoneName')?.value;

export function ThoughtEditor({
  initial,
  draft,
  tomorrow = false,
  defaultChoice = 'none',
  notice,
  now,
  save,
  cancel,
  canSave,
  onDirty,
  onBusyChange,
  allowText = true,
}: {
  initial?: Thought;
  draft?: ThoughtInput;
  tomorrow?: boolean;
  defaultChoice?: RevisitChoice;
  notice?: string;
  now: () => number;
  save: (input: ThoughtInput, at: number) => Promise<void>;
  cancel: () => void;
  canSave: boolean;
  onDirty?: (value: boolean) => void;
  onBusyChange?: (value: boolean) => void;
  allowText?: boolean;
}) {
  const [text, setText] = useState(initial?.text ?? draft?.text ?? '');
  const [next, setNext] = useState(initial?.nextStep ?? '');
  const [choice, setChoice] = useState<RevisitChoice>(
    initial?.revisitAt ? 'custom' : tomorrow ? 'tomorrow' : defaultChoice,
  );
  const [custom, setCustom] = useState(() => new Date(initial?.revisitAt ?? now() + 3600000));
  const [keepDate, setKeepDate] = useState(Boolean(initial?.revisitAt));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const attempt = useRef<{ input: ThoughtInput; at: number } | null>(null);

  function changed() {
    attempt.current = null;
    onDirty?.(true);
    setError('');
  }
  async function submit() {
    if (pending.current || !canSave) return;
    try {
      const at = now();
      const revisitAt =
        keepDate && initial ? initial.revisitAt : resolveRevisit(choice, at, custom.toISOString());
      const input = normalizeThought(
        { text, nextStep: next, revisitAt, drawing: draft?.drawing ?? initial?.drawing },
        at,
        keepDate ? initial?.revisitAt : undefined,
      );
      attempt.current ??= { input, at };
      pending.current = true;
      setBusy(true);
      onBusyChange?.(true);
      setError('');
      await save(attempt.current.input, attempt.current.at);
    } catch (cause) {
      setError(cause instanceof AppError && cause.code === 'VALIDATION' ? cause.message : unsaved);
    } finally {
      pending.current = false;
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  return (
    <>
      {allowText && (
        <>
          <Field
            label="Thought"
            testID="thought-input"
            multiline
            value={text}
            editable={!busy}
            onChangeText={(value) => {
              setText(value);
              changed();
            }}
          />
          <Field
            label="Next step (optional)"
            multiline
            value={next}
            editable={!busy}
            onChangeText={(value) => {
              setNext(value);
              changed();
            }}
          />
        </>
      )}
      {tomorrow ? (
        <Copy>Revisit tomorrow at 9:00 AM.</Copy>
      ) : (
        <>
          <Section>When to revisit</Section>
          {draft && (
            <Button
              label={getContent().return.minute}
              selected={choice === 'minute'}
              disabled={busy}
              onPress={() => {
                setChoice('minute');
                setKeepDate(false);
                changed();
              }}
            />
          )}
          {choices.map(({ value, label }) => (
            <Button
              key={value}
              label={label}
              selected={choice === value}
              disabled={busy}
              onPress={() => {
                if (value === 'custom' && choice !== 'custom') setCustom(new Date(now() + 3600000));
                setChoice(value);
                if (value !== 'custom' || choice !== 'custom') setKeepDate(false);
                changed();
              }}
            />
          ))}
          {choice === 'custom' && (
            <>
              <Copy>
                {localDateTime(custom)} · {offsetLabel(custom)}
              </Copy>
              <DateTimePicker
                themeVariant="dark"
                accessibilityLabel="Revisit date and time"
                value={custom}
                mode="datetime"
                display="spinner"
                onValueChange={(_, selected) => {
                  if (busy) return;
                  setCustom(selected);
                  setKeepDate(false);
                  changed();
                }}
              />
            </>
          )}
        </>
      )}
      {error.length > 0 && <InlineError message={error} />}
      {notice && <Copy muted>{notice}</Copy>}
      <Copy muted>
        {canSave ? storageNotice : 'Local storage is unavailable. Your thought will not be saved.'}
      </Copy>
      {busy && <Busy />}
      <Button
        primary
        label={tomorrow ? 'Save for tomorrow' : 'Save thought'}
        onPress={() => void submit()}
        disabled={busy || !canSave}
      />
      <Button label="Cancel" onPress={cancel} disabled={busy} />
    </>
  );
}
