import { connectDuet } from '../../src/platform/eclipse';

test('a fresh pass is required after loss and nothing replays or reconnects after exit', async () => {
  jest.useFakeTimers();
  const original = globalThis.WebSocket;
  const sockets: Link[] = [];
  class Link {
    readyState = 1;
    bufferedAmount = 0;
    onopen = jest.fn();
    onclose = jest.fn();
    onmessage = jest.fn();
    send = jest.fn();
    close = jest.fn();
    constructor(readonly url: string) {
      sockets.push(this);
    }
  }
  Object.defineProperty(globalThis, 'WebSocket', {
    configurable: true,
    writable: true,
    value: Link,
  });
  try {
    const post = jest.fn().mockResolvedValue({ ticket: 'a'.repeat(48) });
    const receive = jest.fn();
    const status = jest.fn();
    const session = connectDuet(
      { origin: 'https://example.invalid', post, restore: jest.fn(), forget: jest.fn() },
      'other',
      receive,
      status,
    );
    await Promise.resolve();
    const one = sockets[0];
    expect(one.url).toBe('wss://example.invalid/eclipse');
    one.onopen();
    expect(one.send).toHaveBeenCalledWith('a'.repeat(48));
    one.onmessage({ data: 'wait' });
    expect(session.send([400, 500, 1])).toBe(false);
    one.onmessage({ data: 'ready' });
    expect(session.send([400, 500, 1])).toBe(true);
    one.onmessage({ data: '[200,500,1]' });
    one.onmessage({ data: '[3000,0,1]' });
    expect(receive).toHaveBeenCalledTimes(1);
    one.onclose();
    expect(session.send([200, 500, 0])).toBe(false);
    await jest.advanceTimersByTimeAsync(3100);
    expect(post).toHaveBeenCalledTimes(2);
    const two = sockets[1];
    two.onopen();
    two.onmessage({ data: 'ready' });
    expect(two.send).toHaveBeenCalledTimes(1);
    session.close();
    two.onmessage({ data: '[100,200,1]' });
    two.onclose();
    await jest.advanceTimersByTimeAsync(15000);
    expect(post).toHaveBeenCalledTimes(2);
    expect(receive).toHaveBeenCalledTimes(1);
    expect(two.close).toHaveBeenCalled();
  } finally {
    globalThis.WebSocket = original;
    jest.useRealTimers();
  }
});
