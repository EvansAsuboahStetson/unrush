import { randomUUID } from 'expo-crypto';
import type { Clock, IdGenerator } from '../../contracts/domain';

export const wallClock: Clock = { nowMs: Date.now };
export const ids: IdGenerator = { next: randomUUID };

export function createElapsedClock() {
  let start: { wall: number; monotonic: number } | undefined;
  return () => {
    const wall = Date.now();
    const monotonic = performance.now();
    start ??= { wall, monotonic };
    return Math.max(wall - start.wall, monotonic - start.monotonic);
  };
}
