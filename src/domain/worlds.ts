import type { TimerState } from '../../contracts/domain';
import { moonProgress } from './sky';

export const worlds = ['warm-drink', 'sky', 'texture', 'sounds', 'light', 'unoccupied'] as const;
export function worldIndex(index: number, direction: 1 | -1) {
  return (index + direction + worlds.length) % worlds.length;
}
export function worldPhase(state: TimerState) {
  if (state.status === 'idle') return 0;
  // Untimed worlds unfold indefinitely, with no completion boundary.
  return moonProgress(state) ?? state.elapsedMs / (state.elapsedMs + 45000);
}
export function worldVoice(id: string, orb: number, near: boolean) {
  if (id !== 'sounds') return id;
  return orb === 4 ? 'quiet' : 'orb' + orb + (near ? '-chord' : '');
}

export const quietDelay = 2700;
export function bloomStep(progress: number, quietMs: number, deltaMs: number) {
  return Math.min(1, progress + Math.max(0, Math.min(deltaMs, quietMs - quietDelay)) / 5800);
}
export function noticeWord(input: string) {
  return Array.from(input.trim().split(/\s+/)[0]).slice(0, 16).join('');
}
