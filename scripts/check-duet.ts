import assert from 'node:assert/strict';
export async function checkDuet(
  origin: string,
  left: string,
  right: string,
  close: () => Promise<void>,
) {
  const connect = () => new WebSocket(origin.replace(/^http/, 'ws') + '/eclipse');
  const a = connect(),
    b = connect();
  function wait(s: WebSocket, event: 'open' | 'message' | 'close') {
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Stream timed out')), 8000);
      s.addEventListener(
        event,
        (e) => {
          clearTimeout(timer);
          resolve('data' in e ? String(e.data) : '');
        },
        { once: true },
      );
    });
  }
  try {
    await Promise.all([wait(a, 'open'), wait(b, 'open')]);
    const waiting = wait(a, 'message');
    a.send(left);
    assert.equal(await waiting, 'wait');
    const ready = Promise.all([wait(a, 'message'), wait(b, 'message')]);
    b.send(right);
    assert.deepEqual(await ready, ['ready', 'ready']);
    const pair = Promise.all([wait(a, 'message'), wait(b, 'message')]);
    a.send('[340,521,1]');
    b.send('[862,281,1]');
    assert.deepEqual(await pair, ['[862,281,1]', '[340,521,1]']);
    const clear = wait(a, 'message');
    b.send('[0,0,2]');
    assert.equal(await clear, '[0,0,2]');
    const ended = Promise.all([wait(a, 'close'), wait(b, 'close')]);
    await close();
    await ended;
    console.log(
      'Live marks crossed in both directions, erase arrived and closure disconnected both sockets.',
    );
  } finally {
    a.close();
    b.close();
  }
}
