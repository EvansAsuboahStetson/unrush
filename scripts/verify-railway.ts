import { checkDuet } from './check-duet.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Command, Reply } from '../src/domain/circle-client.ts';

const swift = readFileSync('modules/unrush-privacy/ios/UnrushPrivacyModule.swift', 'utf8');
const origin = swift.match(
  /private let circleOrigin = "(https:\/\/[a-z0-9-]+\.up\.railway\.app)"/,
)?.[1];
assert(origin);
const tokens: string[] = [];
async function post(action: Command, index?: number) {
  const res = await fetch(origin + '/circle', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
    headers: {
      'Content-Type': 'application/json',
      ...(index === undefined ? {} : { Authorization: 'Bearer ' + tokens[index] }),
    },
    body: JSON.stringify(action),
  });
  if (!res.ok) throw Error('Request failed ' + res.status);
  const result = (await res.json()) as Reply & { token?: string };
  if (result.token) tokens.push(result.token);
  return result;
}
try {
  const health = await fetch(origin + '/health', {
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(health.status, 200);
  await post({ op: 'create' });
  const { code } = await post({ op: 'code' }, 0);
  assert(code);
  const b = await post({ op: 'join', code });
  const aId = b.sky?.peers[0]?.id;
  assert(aId);
  const bId = (await post({ op: 'read' }, 0)).sky?.peers[0]?.id;
  assert(bId);
  await post({ op: 'plant', gift: 'Lantern' }, 0);
  await post({ op: 'choose', to: bId }, 0);
  const peer = (await post({ op: 'read' }, 1)).sky?.peers[0];
  assert(peer?.gift === 'Lantern' && !peer.thread && !peer.chosen);
  assert((await post({ op: 'choose', to: aId }, 1)).sky?.peers[0].thread);
  await post({ op: 'invite', to: bId }, 0);
  assert.equal((await post({ op: 'accept', to: aId }, 1)).sky?.peers[0].phase, 'open');
  await post({ op: 'glow', to: aId }, 1);
  assert.equal((await post({ op: 'read' }, 0)).sky?.peers[0].light, 1);
  const left = await post({ op: 'duet', to: bId }, 0);
  const right = await post({ op: 'duet', to: aId }, 1);
  assert(left.ticket && right.ticket);
  await checkDuet(origin, left.ticket, right.ticket, async () => {
    await post({ op: 'close', to: bId }, 0);
  });
  assert.equal((await post({ op: 'read' }, 1)).sky?.peers[0].phase, 'idle');
  console.log(
    'Railway HTTPS, private choice, shared island, thread, Eclipse, glow and close passed.',
  );
} finally {
  for (const i of tokens.keys()) await post({ op: 'leave' }, i);
  for (const i of tokens.keys()) await assert.rejects(post({ op: 'read' }, i), /403/);
  console.log('Synthetic memberships removed and access revoked.');
}
