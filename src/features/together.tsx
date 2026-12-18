import { Eclipse } from './eclipse';
import { useCallback, useEffectEvent, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import {
  circle,
  change,
  view,
  stars,
  gifts,
  addStar,
  type Circle,
  type Sky,
  type Action,
} from '../domain/together';
import type { CircleClient, Command } from '../domain/circle-client';
import { getContent } from '../content/registry';
import { Button, Screen, Copy, Field, Section } from '../ui/primitives';
import { PassageArt } from '../ui/passage-art';
import { useMusic } from '../ui/music';
type Page = 'intro' | 'setup' | 'world' | 'peer' | 'leave' | 'forget';
type Props = {
  active: boolean;
  canSave?: boolean;
  exit: () => void;
  help: () => void;
  client: CircleClient;
  now: () => number;
};
const format = (s: { star: number; gift?: (typeof gifts)[number] }) =>
  String(s.star) + String(s.gift ? gifts.indexOf(s.gift) + 1 : 0);
const copy = getContent().together;
export function Together(props: Props) {
  return props.active ? <Visit {...props} /> : null;
}
function Visit({ active, canSave = true, exit, help, client, now }: Props) {
  const [page, go] = useState<Page>('intro');
  const address = client.origin;
  const [mismatch, setMismatch] = useState(false);
  const [stored, remember] = useState(false);
  const [accept, consent] = useState(false);
  const [code, setCode] = useState('');
  const [ticket, issue] = useState('');
  const [sky, show] = useState<Sky>();
  const [target, select] = useState('');
  const [error, fail] = useState('');
  const [busy, working] = useState(false);
  const [notice, say] = useState('');
  const [pulse, flash] = useState(0);
  const [width, measure] = useState(0);
  const practice = useRef<Circle | null>(null);
  const role = useRef('sol');
  const [demo, setDemo] = useState(false);
  const reading = useRef(0);
  const lock = useRef(false);
  const online = useRef('');
  const epoch = useRef(0);
  const peer =
    sky?.peers.find((p) => p.phase === 'open') ?? sky?.peers.find((p) => p.id === target);
  const open = peer?.phase === 'open';
  const person = peer ? stars[peer.star] : '';
  const panel = open
    ? 'eclipse'
    : page === 'peer' && peer
      ? peer.thread
        ? 'thread'
        : 'waiting'
      : 'island';
  const sound = useMusic();
  const { setWorld } = sound;
  useEffect(() => {
    if (!active) return;
    setWorld(open ? 'sounds' : 'sky');
    return () => setWorld('');
  }, [active, open, setWorld]);
  const shutdown = useCallback(() => {
    epoch.current++;
    const host = online.current;
    online.current = '';
    if (host) void client.post(host, { op: 'rest' }).catch(() => undefined);
    practice.current = null;
    role.current = 'sol';
  }, [client]);
  useEffect(
    () => () => {
      shutdown();
    },
    [shutdown],
  );
  function renderSky(next: Sky) {
    show(next);
    const pair = next.peers.find((p) => p.phase === 'open');
    if (pair) {
      select(pair.id);
      go('peer');
    } else if (page === 'peer' && !next.peers.some((p) => p.id === target)) {
      select('');
      go('world');
    }
  }
  async function send(action: Command) {
    if (!active || lock.current) return;
    const version = epoch.current;
    const room = practice.current;
    const quiet = action.op === 'read' && !!sky;
    const request = ++reading.current;
    lock.current = !quiet;
    if (!quiet) {
      working(true);
      say('');
    }
    try {
      if (room) {
        if (action.op === 'create' || action.op === 'join' || action.op === 'code') return;
        change(room, role.current, action as Action, now());
        if (action.op === 'leave') {
          shutdown();
          show(undefined);
          go('intro');
          return;
        }
        renderSky(view(room, role.current, now()));
      } else {
        const result = await client.post(address, action);
        if (quiet && request !== reading.current) return;
        if (version !== epoch.current) {
          if (action.op !== 'read' && action.op !== 'leave')
            void client.post(address, { op: 'rest' }).catch(() => undefined);
          return;
        }
        if (action.op === 'leave') {
          online.current = '';
          remember(false);
          show(undefined);
          issue('');
          go('intro');
          consent(false);
          return;
        }
        if (!result.sky) throw Error('Unavailable');
        if (!online.current) {
          online.current = address;
          remember(true);
          go('world');
          setCode('');
        }
        renderSky(result.sky);
        if (result.code) issue(result.code);
      }
      if (
        action.op === 'glow' ||
        action.op === 'plant' ||
        action.op === 'choose' ||
        action.op === 'accept'
      ) {
        flash((n) => n + 1);
        sound.playWorld(action.op === 'glow' ? 'orb2-chord' : 'sky', {
          pitch: 5,
          length: 1.5,
          pan: 0,
        });
      }
      if (action.op === 'block' || action.op === 'report') {
        go('world');
        select('');
        say(action.op === 'report' ? 'Blocked and flagged for operator review.' : 'Star blocked.');
      }
      fail('');
    } catch {
      if (version !== epoch.current || request !== reading.current) return;
      if (!room && sky) {
        shutdown();
        setDemo(false);
        show(undefined);
        issue('');
        go('intro');
        consent(false);
      }
      fail('Couldn’t complete that request. Check your connection or invitation and try again.');
    } finally {
      if (request === reading.current) {
        lock.current = false;
        if (version === epoch.current) working(false);
      }
    }
  }
  const refresh = useEffectEvent(() => void send({ op: 'read' }));
  useEffect(() => {
    if (!sky || !active || busy) return;
    const timer = setTimeout(refresh, 2000);
    return () => clearTimeout(timer);
  }, [sky, active, page, target, busy]);
  function rehearse() {
    const c = circle();
    addStar(c, 'sol');
    addStar(c, 'vega');
    setDemo(true);
    practice.current = c;
    role.current = 'sol';
    show(view(c, 'sol', now()));
    go('world');
    fail('');
    select('');
    say('');
  }
  function swap() {
    if (!practice.current) return;
    role.current = role.current === 'sol' ? 'vega' : 'sol';
    const s = view(practice.current, role.current, now());
    show(s);
    select('');
    say('');
    const session = s.peers.find((p) => p.phase !== 'idle');
    if (session) {
      select(session.id);
      go('peer');
    } else go('world');
  }
  async function setup() {
    try {
      const host = await client.restore();
      remember(!!host);
      setMismatch(!!host && host !== address);
      fail('');
      consent(false);
      go('setup');
    } catch {
      fail('Unlock this iPhone to check your circle.');
    }
  }
  const to = peer?.id ?? '';
  const key = sky ? format(sky) : '00';
  const others = panel === 'island' ? (sky?.peers ?? []) : peer ? [peer] : [];
  const scene = ['world:quiet', panel, key, ...others.map(format)].join('.');
  const title =
    page === 'intro'
      ? 'Quiet Together'
      : page === 'setup'
        ? 'Private circle'
        : page === 'leave'
          ? 'Leave this circle?'
          : page === 'forget'
            ? 'Forget access?'
            : open
              ? 'The Eclipse'
              : page === 'peer' && peer
                ? 'The Golden Thread'
                : 'The Shared World';
  const incoming = sky?.peers.find((p) => p.phase === 'incoming');
  const lastGlow = useRef(-Infinity);
  const glow = () => {
    if (now() - lastGlow.current < 1100) return;
    lastGlow.current = now();
    void send({ op: 'glow', to });
  };
  return (
    <Screen
      title={title}
      focus={active}
      brand
      exit={() => {
        shutdown();
        exit();
      }}
      help={help}
      scrollKey={page + panel}
      contentStyle={styles.content}
      headingStyle={styles.heading}
    >
      {active && (
        <>
          {demo && sky && (
            <Text style={styles.practice}>OFFLINE PRACTICE · You control both stars</Text>
          )}
          {open && peer && sky ? (
            <Eclipse
              client={client}
              demo={demo}
              peer={to}
              voice={sky.star < peer.star ? 0 : 1}
              scene={scene}
              pulse={pulse + peer.light}
              now={now}
            />
          ) : null}
          {!open && page !== 'setup' && page !== 'forget' && page !== 'leave' && (
            <View
              style={styles.canvas}
              onLayout={(event) => measure(event.nativeEvent.layout.width)}
            >
              <PassageArt
                key={panel + String(sky?.star)}
                scene={scene}
                height={197}
                active={active}
                pulse={pulse + (peer?.light ?? 0)}
                onTrace={
                  page === 'world'
                    ? ({ nativeEvent: e }) => {
                        if (e.phase !== 'end') return;
                        if (!sky || !width) return;
                        const total = sky.peers.length + 1;
                        const scale = Math.min(width / 320, 197 / 268);
                        const x = ((e.x - 0.5) * width) / scale;
                        const y = ((e.y - 0.5) * 197) / scale;
                        const slot = Math.round((x / 238 + 0.5) * total - 0.5);
                        const selected = sky.peers[slot - 1];
                        const a = (slot + 0.5) / total;
                        if (
                          selected &&
                          Math.hypot(x - (a - 0.5) * 238, y + 42 + 38 * Math.sin(a * Math.PI)) < 37
                        ) {
                          select(selected.id);
                          go('peer');
                          say('');
                        }
                      }
                    : undefined
                }
              />
            </View>
          )}
          {!!error && <Copy>{error}</Copy>}
          {!!notice && <Copy>{notice}</Copy>}
          {page === 'intro' && (
            <>
              <Copy editorial>{copy.welcome}</Copy>
              <Copy>Make a Shared World, find a Golden Thread and meet in an Eclipse.</Copy>
              <Button
                primary
                label="Open a private circle"
                disabled={!canSave || !address}
                onPress={() => void setup()}
              />
              {!address ? (
                <Copy>
                  Live circles aren’t available in this build. You can still practice offline.
                </Copy>
              ) : (
                !canSave && <Copy>Live circles need secure storage on this iPhone.</Copy>
              )}
              <Button label="Try both roles offline" onPress={rehearse} />
              <Copy muted>
                Practice is just you. Nothing is sent or saved. Create a private circle or join with
                a one-use invitation code.
              </Copy>
            </>
          )}
          {page === 'setup' && (
            <>
              <Copy>
                Up to six adults. Others see your star and what you place on the island. They may
                recognize you from the invitation.
              </Copy>
              <Copy>
                The operator can see your network address, choices and any name you share. No chat,
                recording or emergency monitoring. Never share sensitive information.
              </Copy>
              {mismatch ? (
                <Copy>
                  This membership belongs to an earlier version of Quiet Together. Forget its local
                  access before joining a new circle. Your old key will stay on this phone until
                  then.
                </Copy>
              ) : (
                <>
                  <Copy muted>
                    A private access key stays on this iPhone. Circles expire after 30 days without
                    changes. Leave to remove your star.
                  </Copy>
                  <Button
                    checkbox
                    label="I agree to join Quiet Together"
                    selected={accept}
                    onPress={() => consent(!accept)}
                  />
                </>
              )}
              {stored ? (
                <>
                  <Button
                    primary
                    label="Return to my circle"
                    disabled={!accept || mismatch || busy}
                    onPress={() => void send({ op: 'read' })}
                  />
                  <Button quiet label="Forget access on this phone" onPress={() => go('forget')} />
                </>
              ) : (
                <>
                  <Button
                    label="Create a circle"
                    primary
                    disabled={!accept || busy}
                    onPress={() => void send({ op: 'create' })}
                  />
                  <Field
                    label="Invitation code"
                    value={code}
                    autoCapitalize="characters"
                    maxLength={16}
                    onChangeText={(v) => setCode(v.trim().toUpperCase())}
                  />
                  <Button
                    label="Join by invitation"
                    disabled={!accept || busy || !/^[A-F0-9]{16}$/.test(code)}
                    onPress={() => void send({ op: 'join', code })}
                  />
                </>
              )}
              <Button quiet label="Back" onPress={() => go('intro')} />
            </>
          )}
          {page === 'forget' && (
            <>
              <Copy>
                The star and shared items will remain on the server. Return to your circle and leave
                it first if you want them removed.
              </Copy>
              <Button
                label="Forget local access"
                onPress={() =>
                  void client
                    .forget()
                    .then(() => {
                      remember(false);
                      go('intro');
                    })
                    .catch(() => fail('Could not forget access.'))
                }
              />
              <Button label="Cancel" onPress={() => go('setup')} />
            </>
          )}
          {sky && (
            <>
              {demo && (
                <Button
                  quiet
                  centered
                  label={'Switch to ' + (sky.star === 0 ? 'Vega' : 'Sol')}
                  onPress={swap}
                />
              )}
              {page === 'world' && (
                <>
                  <Section>You are {stars[sky.star]}</Section>
                  <Copy>{copy.world}</Copy>
                  <View style={styles.row}>
                    {gifts.map((gift) => (
                      <Button
                        key={gift}
                        label={gift}
                        disabled={busy}
                        selected={sky.gift === gift}
                        onPress={() => void send({ op: 'plant', gift })}
                      />
                    ))}
                  </View>
                  {sky.gift && (
                    <Button
                      quiet
                      label="Take mine back"
                      onPress={() => void send({ op: 'remove' })}
                    />
                  )}
                  <Section>Your circle</Section>
                  {sky.peers.length === 0 && (
                    <Copy muted>
                      Only your star is here. Invite someone you trust when you’re ready.
                    </Copy>
                  )}
                  {sky.peers.map((p) => (
                    <View key={p.id} style={styles.person}>
                      <Button
                        label={stars[p.star]}
                        onPress={() => {
                          select(p.id);
                          go('peer');
                          say('');
                        }}
                      />
                      <Copy muted>
                        {p === incoming
                          ? 'Eclipse invitation'
                          : p.thread
                            ? 'Golden Thread'
                            : (p.gift ?? 'Circle member')}
                      </Copy>
                    </View>
                  ))}
                  {!demo && (
                    <>
                      {ticket ? (
                        <>
                          <Text selectable style={styles.practice}>
                            {ticket}
                          </Text>
                          <Copy>
                            One use within 10 minutes. Give it privately to one adult who uses
                            Unrush.
                          </Copy>
                          <Button label="Hide code" onPress={() => issue('')} />
                        </>
                      ) : (
                        <Button
                          label="Create invitation code"
                          disabled={busy || sky.peers.length >= 5}
                          onPress={() => void send({ op: 'code' })}
                        />
                      )}
                      <Button quiet label="Leave circle" onPress={() => go('leave')} />
                    </>
                  )}
                </>
              )}
              {page === 'peer' && peer && (
                <>
                  <Section>
                    {stars[sky.star]} · {person}
                  </Section>
                  {!open && peer.thread && (
                    <Copy muted>
                      In an Eclipse, both stars can see what you draw. Music is optional. Unrush
                      does not save drawings or audio.
                    </Copy>
                  )}
                  {open ? (
                    <>
                      <Copy>{copy.eclipse}</Copy>
                      <Copy muted>{Math.ceil(peer.remaining / 1000)} seconds left together</Copy>
                      {peer.name && (
                        <Copy>
                          {person} shared “{peer.name}”
                        </Copy>
                      )}
                      {peer.light > 0 && <Copy>{person} sent a glow.</Copy>}
                      <Button primary label="Send a glow" disabled={busy} onPress={glow} />
                      <Button label="End Eclipse" onPress={() => void send({ op: 'close', to })} />
                      {peer.mine ? (
                        <Button
                          label="Hide my name"
                          onPress={() => void send({ op: 'hide', to })}
                        />
                      ) : (
                        <Disclosure
                          key={to}
                          person={person}
                          share={(name) => void send({ op: 'reveal', name, to })}
                        />
                      )}
                    </>
                  ) : (
                    <>
                      <Copy>
                        {peer.thread
                          ? copy.linked
                          : peer.chosen
                            ? 'Your choice is private. You can return to the island.'
                            : copy.thread}
                      </Copy>
                      {!peer.chosen && (
                        <Button
                          primary
                          label="Choose this star"
                          disabled={busy}
                          onPress={() => void send({ op: 'choose', to })}
                        />
                      )}
                      {peer.thread && peer.phase === 'idle' && (
                        <Button
                          primary
                          label="Invite to Eclipse"
                          onPress={() => void send({ op: 'invite', to })}
                        />
                      )}
                      {peer.phase === 'sent' && (
                        <>
                          <Copy>Invitation open for up to 90 seconds.</Copy>
                          <Button
                            label="Cancel invitation"
                            onPress={() => void send({ op: 'close', to })}
                          />
                        </>
                      )}
                      {peer.phase === 'incoming' && (
                        <>
                          <Copy>Share three quiet minutes with {person}?</Copy>
                          <Button
                            primary
                            label="Join Eclipse"
                            onPress={() => void send({ op: 'accept', to })}
                          />
                          <Button label="Decline" onPress={() => void send({ op: 'close', to })} />
                        </>
                      )}
                      <Button
                        label="Back to island"
                        onPress={() => {
                          select('');
                          go('world');
                        }}
                      />
                      {peer.chosen && (
                        <Button
                          quiet
                          label={peer.thread ? 'Let the thread go' : 'Undo choice'}
                          onPress={() => void send({ op: 'unlink', to })}
                        />
                      )}
                    </>
                  )}
                  <View style={styles.row}>
                    <Button
                      quiet
                      label="Block star"
                      onPress={() => void send({ op: 'block', to })}
                    />
                    {!demo && (
                      <Button
                        quiet
                        label="Report and block"
                        onPress={() => void send({ op: 'report', to })}
                      />
                    )}
                  </View>
                </>
              )}
              {page === 'leave' && (
                <>
                  <Copy>
                    Your star, object and threads will disappear for everyone. You’ll need a new
                    invitation to return.
                  </Copy>
                  <Button
                    label="Leave and remove my star"
                    onPress={() => void send({ op: 'leave' })}
                  />
                  <Button label="Cancel" onPress={() => go('world')} />
                </>
              )}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
function Disclosure({ person, share }: { person: string; share: (name: string) => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  if (!step) return <Button label="Reveal a chosen name" onPress={() => setStep(1)} />;
  return (
    <>
      <Copy>{copy.reveal}</Copy>
      {step === 1 ? (
        <>
          <Field label="Chosen name" maxLength={24} value={name} onChangeText={setName} />
          <Button
            label="Review name"
            disabled={!name.trim() || !/^[\p{L}\p{M} '-]+$/u.test(name)}
            onPress={() => setStep(2)}
          />
        </>
      ) : (
        <>
          <Copy>
            Show “{name.trim()}” to {person} for this Eclipse?
          </Copy>
          <Button label={'Share with ' + person} onPress={() => share(name.trim())} />
        </>
      )}
      <Button
        quiet
        label="Stay a star"
        onPress={() => {
          setName('');
          setStep(0);
        }}
      />
    </>
  );
}
const styles = StyleSheet.create({
  content: { gap: 13 },
  heading: { fontSize: 34 },
  canvas: { backgroundColor: '#051A3444', borderRadius: 32, overflow: 'hidden' },
  practice: { color: '#F0D5A1', fontSize: 13, letterSpacing: 0.6, textAlign: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  person: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 14 },
});
