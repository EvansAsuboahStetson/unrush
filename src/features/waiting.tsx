import { lakeTools } from '../platform/lake';
import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import type { Thought, ThoughtInput, ThoughtOrigin, ThoughtStatus } from '../../contracts/domain';
import {
  createThought,
  deleteThought,
  editThought,
  markHandled,
  readThought,
  reopenThought,
} from '../application/waiting-room';
import { getContent } from '../content/registry';
import { isDue } from '../domain/revisit';
import { useApp } from '../providers/AppProvider';
import { unsaved } from '../ui/copy';
import { Busy, Button, Copy, InlineError, MomentPanel, Screen, Section } from '../ui/primitives';
import { finishExercise, goBack, openHelp, useLeaveGuard, returnHome } from '../ui/route';
import { nativePrivacy } from '../platform/privacy-cover.ios';
import { ExportThoughts } from './export-thoughts';
import { DayClose } from './day-close';
import { Passage } from './passage';
import { PassageArt } from '../ui/passage-art';
import { decodeInk } from '../domain/ink';
import { ThoughtEditor, localDateTime } from './thought-editor';

function saveFile(json: string) {
  return nativePrivacy().exportThoughts(json);
}

export function WaitingExercise({
  direct,
  tomorrow = false,
}: {
  direct?: boolean;
  tomorrow?: boolean;
}) {
  const app = useApp();
  return <NewThought key={app.backgrounds} direct={direct} tomorrow={tomorrow} />;
}
function NewThought({ direct, tomorrow }: { direct?: boolean; tomorrow: boolean }) {
  const app = useApp();
  const focused = useIsFocused();
  const [dirty, setDirty] = useState(false);
  const [planning, plan] = useState(false);
  const [saved, setSaved] = useState(false);
  const id = useRef<string | null>(null);
  const permitLeave = useLeaveGuard(dirty, () => setDirty(false));
  const content = getContent();
  async function save(input: ThoughtInput, at: number, origin: ThoughtOrigin = 'note') {
    id.current ??= app.deps.ids.next();
    await createThought(input, app.deps, { id: id.current, at }, origin);
    setDirty(false);
    setSaved(true);
  }
  function exit() {
    app.endSession();
    returnHome();
  }
  if (tomorrow && !planning)
    return (
      <DayClose
        focus={focused}
        exit={exit}
        finish={finishExercise}
        edit={app.canSave && app.privateUI ? () => plan(true) : undefined}
        help={openHelp}
      />
    );
  function cancel() {
    if (tomorrow && !dirty && !saved) plan(false);
    else goBack();
  }
  if (!tomorrow && !direct)
    return (
      <Passage
        rain={() => router.push('/other-side')}
        closeDay={() => router.push('/experience/enough')}
        drop={() => {
          void lakeTools()
            .shore('drop')
            .catch(() => undefined);
        }}
        remind={async (at) => {
          if (!id.current) return false;
          if (at === null) {
            await lakeTools().cancelBoat(id.current);
            return true;
          }
          return lakeTools().boatBell(id.current, at, content.otherSide.alert);
        }}
        active={app.active}
        focus={focused}
        allowText={app.privateUI}
        canSave={app.canSave}
        now={app.deps.clock.nowMs}
        save={(input, at) => save(input, at, 'boat')}
        exit={exit}
        help={openHelp}
      />
    );
  const title = tomorrow
    ? 'What can wait until tomorrow?'
    : 'You can give this thought a time of its own.';
  return (
    <Screen
      title={saved ? 'Set down for now.' : title}
      focus={focused}
      back={cancel}
      exit={tomorrow ? returnHome : undefined}
      help={openHelp}
    >
      {saved ? (
        <Button
          label={direct ? 'Back to waiting room' : 'Continue'}
          primary
          onPress={() => permitLeave(direct ? goBack : finishExercise)}
        />
      ) : (
        <>
          <MomentPanel>
            <Copy>{tomorrow ? content.enough.prompt : content.waiting.prompt}</Copy>
            <Copy muted>{tomorrow ? content.enough.safety : content.waiting.safety}</Copy>
            {tomorrow && <Copy muted>{content.enough.closing}</Copy>}
          </MomentPanel>
          <ThoughtEditor
            now={app.deps.clock.nowMs}
            save={save}
            cancel={cancel}
            tomorrow={tomorrow}
            canSave={app.canSave}
            allowText={app.privateUI}
            onDirty={setDirty}
          />
        </>
      )}
    </Screen>
  );
}

export function WaitingList() {
  const app = useApp();
  return <WaitingListView key={app.backgrounds} />;
}

function WaitingListView() {
  const app = useApp();
  const focused = useIsFocused();
  const [status, setStatus] = useState<ThoughtStatus>('open');
  const [rows, setRows] = useState<Thought[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const request = useRef(0);
  const load = useCallback(
    async (offset = 0) => {
      const ticket = ++request.current;
      setBusy(true);
      setError(false);
      if (offset === 0) {
        setRows([]);
        setNext(null);
      }
      try {
        const page = await app.deps.repository.listThoughts({ status, offset, limit: 50 });
        if (request.current !== ticket) return;
        setRows((old) => (offset ? [...old, ...page.items] : page.items));
        setNext(page.nextOffset);
      } catch {
        if (request.current === ticket) setError(true);
      } finally {
        if (request.current === ticket) setBusy(false);
      }
    },
    [app.deps, status],
  );
  const invalidate = useCallback(() => {
    request.current++;
  }, []);
  useEffect(() => {
    if (!focused || !app.storageReady) return;
    const scheduled = requestAnimationFrame(() => void load());
    return () => {
      cancelAnimationFrame(scheduled);
      invalidate();
    };
  }, [app.storageReady, focused, invalidate, load]);
  const now = app.deps.clock.nowMs();
  const sections =
    status === 'handled'
      ? [{ label: 'Handled', items: rows }]
      : [
          { label: 'Ready to revisit', items: rows.filter((item) => isDue(item, now)) },
          { label: 'Later', items: rows.filter((item) => item.revisitAt && !isDue(item, now)) },
          { label: 'No date', items: rows.filter((item) => !item.revisitAt) },
        ];
  return (
    <Screen
      title="My waiting room"
      focus={focused}
      back={goBack}
      help={openHelp}
      concealed={!app.active}
    >
      {!app.storageReady && app.status === 'ready' ? (
        <Busy />
      ) : !app.storageReady ? (
        <Copy>Local storage is unavailable. Saved thoughts are hidden.</Copy>
      ) : (
        <>
          <Button
            label="Add a thought"
            primary
            onPress={() =>
              router.push({ pathname: '/experience/waiting', params: { entry: 'list' } })
            }
          />
          <Button
            label={status === 'open' ? 'Show handled thoughts' : 'Show open thoughts'}
            onPress={() => {
              setRows([]);
              setStatus(status === 'open' ? 'handled' : 'open');
            }}
          />
          {focused && app.privateUI && (
            <ExportThoughts
              repository={app.deps.repository}
              saveFile={saveFile}
              disabled={busy || !app.canSave}
            />
          )}
          {busy && <Busy />}
          {error && (
            <>
              <InlineError message="Your thoughts could not be loaded." />
              <Button label="Retry" onPress={() => void load()} />
            </>
          )}
          {!error && !busy && rows.length === 0 && (
            <Copy>{status === 'open' ? 'Nothing waiting right now.' : 'No handled thoughts.'}</Copy>
          )}
          {sections.map(
            ({ label, items }) =>
              items.length > 0 && <SectionRows key={label} label={label} items={items} />,
          )}
          {next !== null && (
            <Button label="Load more" disabled={busy} onPress={() => void load(next)} />
          )}
        </>
      )}
    </Screen>
  );
}
function SectionRows({ label, items }: { label: string; items: Thought[] }) {
  return (
    <>
      <Section>{label}</Section>
      {items.map((item) => (
        <Button
          key={item.id}
          label={item.text}
          onPress={() => router.push({ pathname: '/waiting-room/[id]', params: { id: item.id } })}
        />
      ))}
    </>
  );
}

export function WaitingDetail({ id }: { id: string }) {
  const app = useApp();
  return <Detail key={`${id}:${app.backgrounds}`} id={id} />;
}
function Detail({ id }: { id: string }) {
  const app = useApp();
  const focused = useIsFocused();
  const [item, setItem] = useState<Thought | null>(null);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editorBusy, setEditorBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const permitLeave = useLeaveGuard(dirty, () => setDirty(false));
  const pending = useRef(false);
  useEffect(() => {
    if (!app.storageReady) return;
    let live = true;
    void readThought(id, app.deps.repository)
      .then((thought) => {
        if (live) setItem(thought);
      })
      .catch((cause: unknown) => {
        if (!live) return;
        if (cause instanceof Error && 'code' in cause && cause.code === 'NOT_FOUND')
          router.replace('/waiting-room');
        else setError('This thought could not be loaded.');
      });
    return () => {
      live = false;
    };
  }, [id, app.storageReady, app.deps, retry]);
  async function mutate(operation: () => Promise<unknown>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await operation();
      permitLeave(goBack);
    } catch {
      setError(unsaved);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <Screen
      title="Revisit a thought"
      focus={focused}
      help={openHelp}
      back={goBack}
      concealed={!app.active}
    >
      {error.length > 0 && <InlineError message={error} />}
      {!app.storageReady && app.status === 'ready' ? (
        <Busy />
      ) : !app.storageReady ? (
        <Copy>Local storage is unavailable. This thought is hidden.</Copy>
      ) : item ? (
        <>
          {item.drawing && <PassageArt scene="ink" ink={decodeInk(item.drawing)} height={180} />}
          {item.revisitAt && <Copy muted>{localDateTime(new Date(item.revisitAt))}</Copy>}
          <ThoughtEditor
            initial={item}
            now={app.deps.clock.nowMs}
            canSave={!busy && app.canSave}
            onDirty={setDirty}
            onBusyChange={setEditorBusy}
            save={async (value) => {
              await editThought(id, value, app.deps);
              permitLeave(goBack);
            }}
            cancel={goBack}
          />
          <Button
            disabled={busy || editorBusy}
            label={item.status === 'open' ? 'Mark handled' : 'Reopen thought'}
            onPress={() =>
              void mutate(() =>
                item.status === 'open' ? markHandled(id, app.deps) : reopenThought(id, app.deps),
              )
            }
          />
          {focused && app.privateUI && (
            <ExportThoughts
              id={item.id}
              repository={app.deps.repository}
              saveFile={saveFile}
              disabled={busy || editorBusy || dirty || !app.canSave}
            />
          )}
          <Button
            disabled={busy || editorBusy}
            label="Delete thought"
            onPress={() => {
              Alert.alert(
                'Delete this thought?',
                'This removes the thought from the Waiting Room.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Confirm deletion',
                    style: 'destructive',
                    onPress: () => void mutate(() => deleteThought(id, app.deps)),
                  },
                ],
              );
            }}
          />
        </>
      ) : error ? (
        <Button
          label="Retry"
          onPress={() => {
            setError('');
            setRetry(retry + 1);
          }}
        />
      ) : (
        <Busy />
      )}
    </Screen>
  );
}
