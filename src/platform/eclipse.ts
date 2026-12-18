import { isMark, type Mark } from '../domain/duet';
import type { CircleClient } from '../domain/circle-client';
export type LinkState = 'joining' | 'waiting' | 'ready' | 'offline';
export function connectDuet(
  client: CircleClient,
  to: string,
  receive: (mark: Mark) => void,
  status: (state: LinkState) => void,
) {
  let stopped = false,
    ready = false;
  let socket: WebSocket | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let attempts = 0;
  async function join() {
    if (stopped) return;
    status('joining');
    try {
      const { ticket } = await client.post(client.origin, { op: 'duet', to });
      if (stopped) return;
      if (!ticket || !/^[a-f0-9]{48}$/.test(ticket)) throw Error('Stream unavailable');
      const channel = new WebSocket(client.origin.replace(/^http/, 'ws') + '/eclipse');
      socket = channel;
      channel.onopen = () => {
        if (!stopped) channel.send(ticket);
      };
      channel.onmessage = ({ data }) => {
        if (stopped || channel !== socket) return;
        if (data === 'ready' || data === 'wait') {
          ready = data === 'ready';
          attempts = 0;
          status(ready ? 'ready' : 'waiting');
          return;
        }
        if (!ready || typeof data !== 'string' || data.length > 64) return;
        try {
          const value: unknown = JSON.parse(data);
          if (isMark(value)) receive(value);
        } catch {
          channel.close();
        }
      };
      channel.onerror = () => channel.close();
      channel.onclose = () => {
        if (channel === socket) lost();
      };
    } catch {
      lost();
    }
  }
  function lost() {
    if (stopped) return;
    socket = undefined;
    ready = false;
    status('offline');
    retry = setTimeout(join, Math.min(12000, 3000 * 2 ** attempts++));
  }
  void join();
  return {
    send(mark: Mark) {
      if (stopped || !ready || !socket || socket.readyState !== 1 || socket.bufferedAmount > 2048)
        return false;
      try {
        socket.send(JSON.stringify(mark));
        return true;
      } catch {
        socket.close();
        return false;
      }
    },
    close() {
      stopped = true;
      clearTimeout(retry);
      socket?.close();
      socket = undefined;
    },
  };
}
