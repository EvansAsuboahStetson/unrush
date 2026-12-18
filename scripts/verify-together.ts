import assert from 'node:assert/strict';
import { once } from 'node:events';
import { relay } from './together-relay.ts';
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
const server = relay(db);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const address = server.address();
assert(address && typeof address !== 'string');
const port = address.port;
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
  await post('accept', b.token, { to: aid });
  await post('reveal', a.token, { to: bid, name: 'Sample' });
  assert.equal((await post('read', b.token)).sky.peers[0].name, 'Sample');
  const disk = JSON.stringify(db.prepare('select * from circles').all());
  for (const secret of [a.token, b.token, 'Sample', code]) assert(!disk.includes(secret));
  await post('report', b.token, { to: aid });
  assert.equal((await post('read', a.token)).sky.peers.length, 0);
  await post('leave', b.token);
  await assert.rejects(post('read', b.token));
  console.log(
    'Verified isolated circles, single-use invitations, reciprocal choices, private disclosure, block, report and deletion.',
  );
} finally {
  server.close();
  db.close();
}
