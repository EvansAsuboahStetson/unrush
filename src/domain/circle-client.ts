import { stars, gifts } from './together';
import type { Action, Sky } from './together';
export type Command =
  | Action
  | { op: 'duet'; to: string }
  | { op: 'code' | 'create' }
  | { op: 'join'; code: string };
export type Reply = { ticket?: string; sky?: Sky; code?: string };
export type CircleClient = {
  origin: string;
  restore: () => Promise<string | null>;
  forget: () => Promise<void>;
  post: (address: string, command: Command) => Promise<Reply>;
};

export function validSky(value: unknown): value is Sky {
  const s = value as Sky | undefined;
  function shape(item: Pick<Sky, 'star' | 'gift'>) {
    return (
      !!item &&
      Number.isInteger(item.star) &&
      item.star >= 0 &&
      item.star < stars.length &&
      (item.gift === undefined || gifts.includes(item.gift))
    );
  }
  if (!s || !shape(s) || !Array.isArray(s.peers) || s.peers.length >= stars.length) return false;
  const seen = new Set([s.star]);
  const ids = new Set<string>();
  let sessions = 0;
  for (const p of s.peers) {
    if (
      !shape(p) ||
      seen.has(p.star) ||
      typeof p.id !== 'string' ||
      !/^[a-z0-9]{1,48}$/.test(p.id) ||
      ids.has(p.id)
    )
      return false;
    seen.add(p.star);
    ids.add(p.id);
    if (typeof p.chosen !== 'boolean' || typeof p.thread !== 'boolean' || (p.thread && !p.chosen))
      return false;
    if (
      !['idle', 'sent', 'incoming', 'open'].includes(p.phase) ||
      !Number.isSafeInteger(p.light) ||
      p.light < 0 ||
      !Number.isFinite(p.remaining) ||
      p.remaining < 0 ||
      p.remaining > 180000
    )
      return false;
    if (p.phase !== 'idle' && (!p.thread || ++sessions > 1)) return false;
    for (const name of [p.name, p.mine])
      if (
        name !== undefined &&
        (p.phase !== 'open' || typeof name !== 'string' || !/^[\p{L}\p{M} '-]{1,24}$/u.test(name))
      )
        return false;
  }
  return true;
}
