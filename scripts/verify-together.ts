import { checkDuet } from './check-duet.ts';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { relay } from './together-relay.ts';
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
let server = relay(db);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const address = server.address();
assert(address && typeof address !== 'string');
let port = address.port;
async function post(op: string, token = '', data: Record<string, string> = {}) {
  const res = await fetch('http://127.0.0.1:' + port + '/circle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ op, ...data }),
  });
  if (!res.ok) throw Error('Denied');
  return await res.json();
}
try {
  const health = await fetch('http://127.0.0.1:' + port + '/health');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true });
  const a = await post('create');
  const { code } = await post('code', a.token);
  const b = await post('join', '', { code });
  await assert.rejects(post('join', '', { code }));
  const c = await post('create');
  const aid = b.sky.peers[0].id;
  const bid = (await post('read', a.token)).sky.peers[0].id;
  await assert.rejects(post('read', 'bad'));
  await assert.rejects(post('choose', c.token, { to: aid }));
  await post('choose', a.token, { to: bid });
  assert.equal((await post('read', b.token)).sky.peers[0].thread, false);
  await post('choose', b.token, { to: aid });
  await post('invite', a.token, { to: bid });
  await assert.rejects(post('duet', a.token, { to: bid }));
  await post('accept', b.token, { to: aid });
  await assert.rejects(post('duet', c.token, { to: bid }));
  const left = await post('duet', a.token, { to: bid });
  const right = await post('duet', b.token, { to: aid });
  await checkDuet('http://127.0.0.1:' + port, left.ticket, right.ticket, async () => {
    await post('close', a.token, { to: bid });
  });
  await post('invite', a.token, { to: bid });
  await post('accept', b.token, { to: aid });
  await post('reveal', a.token, { to: bid, name: 'Sample' });
  assert.equal((await post('read', b.token)).sky.peers[0].name, 'Sample');
  await post('plant', a.token, { gift: 'Flower' });
  const disk = JSON.stringify(
    ['circles', 'tickets', 'reports', 'access'].map((table) =>
      db.prepare('select * from ' + table).all(),
    ),
  );
  for (const secret of [
    a.token,
    b.token,
    'Sample',
    code,
    left.ticket,
    right.ticket,
    '340,521',
    '862,281',
  ])
    assert(!disk.includes(secret));
  await new Promise<void>((resolve) => server.close(() => resolve()));
  server = relay(db);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const nextAddress = server.address();
  assert(nextAddress && typeof nextAddress !== 'string');
  port = nextAddress.port;
  const after = (await post('read', b.token)).sky.peers[0];
  assert.equal(after.gift, 'Flower');
  assert.equal(after.thread, true);
  assert.equal(after.phase, 'idle');
  assert.equal(after.name, undefined);
  await post('report', b.token, { to: aid });
  assert.equal((await post('read', a.token)).sky.peers.length, 0);
  await post('leave', b.token);
  await assert.rejects(post('read', b.token));
  console.log(
    'Verified isolated circles, single-use invitations, reciprocal choices, private disclosure, restart, block, report and deletion.',
  );
} finally {
  server.close();
  db.close();
}
