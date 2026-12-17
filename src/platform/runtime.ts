import { randomUUID } from 'expo-crypto';
import type { Clock, IdGenerator } from '../../contracts/domain';

export const wallClock: Clock = { nowMs: Date.now };
export const ids: IdGenerator = { next: randomUUID };
