import { validSky } from '../../src/domain/circle-client';
import { circle, addStar, change, view, type Action } from '../../src/domain/together';
function setup() {
  const c = circle();
  for (const id of ['a', 'b', 'c']) addStar(c, id);
  const send = (id: string, action: Action, t = 100) => change(c, id, action, t);
  const peer = (id: string, other: string, t = 100) =>
    view(c, id, t).peers.find((p) => p.id === other);
  const connect = () => {
    send('a', { op: 'choose', to: 'b' });
    send('b', { op: 'choose', to: 'a' });
  };
  return { c, send, peer, connect };
}
test('only mutual choices reveal a thread and every Eclipse needs a fresh acceptance', () => {
  const { send, peer } = setup();
  const before = peer('b', 'a');
  send('a', { op: 'choose', to: 'b' });
  expect(peer('b', 'a')).toEqual(before);
  expect(() => send('a', { op: 'invite', to: 'b' })).toThrow();
  send('b', { op: 'choose', to: 'a' });
  expect(peer('b', 'a')?.thread).toBe(true);
  send('a', { op: 'invite', to: 'b' });
  expect(peer('b', 'a')?.phase).toBe('incoming');
  expect(() => send('a', { op: 'accept', to: 'b' })).toThrow();
  expect(() => send('a', { op: 'reveal', to: 'b', name: 'Blue' })).toThrow();
  expect(peer('b', 'a', 100000)?.phase).toBe('idle');
});
test('a name and pulses stay between the pair, vanish on close and never enter durable data', () => {
  const { c, send, peer, connect } = setup();
  connect();
  send('a', { op: 'invite', to: 'b' });
  send('b', { op: 'accept', to: 'a' });
  send('a', { op: 'reveal', to: 'b', name: 'Blue' });
  send('a', { op: 'glow', to: 'b' });
  expect(peer('b', 'a')?.name).toBe('Blue');
  expect(peer('b', 'a')?.light).toBe(1);
  expect(JSON.stringify(view(c, 'c', 100))).not.toContain('Blue');
  expect(JSON.stringify(c.members)).not.toContain('Blue');
  send('b', { op: 'close', to: 'a' });
  expect(peer('b', 'a')?.name).toBeUndefined();
  expect(() => send('a', { op: 'glow', to: 'b' })).toThrow();
});
test('shared planting, block and leave respect membership and erase edges', () => {
  const { c, send, peer, connect } = setup();
  connect();
  send('a', { op: 'plant', gift: 'Lantern' });
  expect(peer('c', 'a')?.gift).toBe('Lantern');
  send('b', { op: 'block', to: 'a' });
  expect(peer('a', 'b')).toBeUndefined();
  expect(peer('b', 'a')).toBeUndefined();
  expect(() => send('a', { op: 'choose', to: 'b' })).toThrow();
  send('a', { op: 'leave' });
  expect(peer('c', 'a')).toBeUndefined();
  expect(() => view(c, 'a', 100)).toThrow();
});

test('Eclipse expiry, foreground exit and hiding remove a chosen name without breaking a thread', () => {
  const { send, peer, connect } = setup();
  connect();
  send('a', { op: 'invite', to: 'b' });
  send('b', { op: 'accept', to: 'a' });
  send('b', { op: 'reveal', to: 'a', name: 'Lily' });
  send('b', { op: 'hide', to: 'a' });
  expect(peer('a', 'b')?.name).toBeUndefined();
  send('b', { op: 'reveal', to: 'a', name: 'Lily' });
  send('a', { op: 'rest' });
  expect(peer('a', 'b')).toMatchObject({ thread: true, phase: 'idle', name: undefined });
  send('a', { op: 'invite', to: 'b' });
  send('b', { op: 'accept', to: 'a' });
  send('b', { op: 'reveal', to: 'a', name: 'Lily' });
  expect(peer('a', 'b', 181000)).toMatchObject({ phase: 'idle', name: undefined });
});
test('unauthorized unlink cannot erase a private choice', () => {
  const { send, peer } = setup();
  send('a', { op: 'choose', to: 'b' });
  expect(() => send('b', { op: 'unlink', to: 'a' })).toThrow();
  expect(peer('a', 'b')?.chosen).toBe(true);
});

test('untrusted relays cannot inject a name outside an active pair or supply unknown scene data', () => {
  const { c } = setup();
  const result = view(c, 'a', 100);
  expect(validSky(result)).toBe(true);
  expect(validSky({ ...result, peers: [{ ...result.peers[0], name: 'Example' }] })).toBe(false);
  expect(validSky({ ...result, peers: [null] })).toBe(false);
  expect(validSky({ ...result, gift: 'Other' })).toBe(false);
});
