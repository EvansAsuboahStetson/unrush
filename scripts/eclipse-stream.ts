import { Socket } from 'node:net';
import WS from 'ws';
import type { Server } from 'node:http';
import { isMark } from '../src/domain/duet.ts';

type Link = { room: string; id: string; other: string; until: number };
export function stream(
  server: Server,
  claim: (ticket: string) => Link | undefined,
  valid: (link: Link) => boolean,
) {
  const wss = new WS.Server({ noServer: true, maxPayload: 128, perMessageDeflate: false });
  const peers = new Map<string, WS>();
  const sessions = new Map<WS, Link>();
  function notify(socket: WS | undefined, data: string) {
    if (socket?.readyState === WS.OPEN && socket.bufferedAmount < 2048) socket.send(data);
  }
  function detach(socket: WS) {
    const link = sessions.get(socket);
    if (!link) return;
    sessions.delete(socket);
    peers.delete(link.id);
    notify(peers.get(link.other), 'wait');
  }
  function prune() {
    for (const [socket, link] of sessions)
      if (!valid(link)) {
        detach(socket);
        socket.close(1000);
      }
  }
  // Half-open mobile connections must not block a fresh pairing indefinitely.
  const pending = new WeakSet<WS>();
  const heartbeat = setInterval(() => {
    for (const socket of sessions.keys()) {
      if (pending.has(socket)) socket.terminate();
      else if (socket.readyState === WS.OPEN) {
        pending.add(socket);
        socket.ping();
      }
    }
  }, 8000);
  heartbeat.unref();
  const ticker = setInterval(prune, 500);
  ticker.unref();
  server.on('close', () => {
    clearInterval(ticker);
    clearInterval(heartbeat);
    wss.close();
  });
  server.on('upgrade', (request, socket, head) => {
    if (!(socket instanceof Socket) || request.url !== '/eclipse' || wss.clients.size >= 64) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) => {
      const auth = setTimeout(() => ws.terminate(), 5000);
      let start = 0,
        count = 0;
      ws.on('pong', () => pending.delete(ws));
      ws.on('error', () => ws.terminate());
      ws.on('close', () => {
        clearTimeout(auth);
        detach(ws);
      });
      ws.on('message', (raw) => {
        try {
          const link = sessions.get(ws);
          if (!link) {
            const ticket = raw.toString();
            const next = /^[0-9a-f]{48}$/.test(ticket) ? claim(ticket) : undefined;
            if (!next || !valid(next) || peers.has(next.id)) {
              ws.close(1008);
              return;
            }
            clearTimeout(auth);
            sessions.set(ws, next);
            peers.set(next.id, ws);
            const other = peers.get(next.other);
            notify(ws, other ? 'ready' : 'wait');
            notify(other, 'ready');
            return;
          }
          const now = Date.now();
          if (now - start >= 1000) {
            start = now;
            count = 0;
          }
          if (++count > 60 || !valid(link)) {
            ws.close(1008);
            return;
          }
          const mark: unknown = JSON.parse(raw.toString());
          if (!isMark(mark)) {
            ws.close(1008);
            return;
          }
          const partner = peers.get(link.other);
          if (partner && sessions.get(partner)?.other === link.id)
            notify(partner, JSON.stringify(mark));
        } catch {
          ws.close(1008);
        }
      });
    });
  });
  return prune;
}
