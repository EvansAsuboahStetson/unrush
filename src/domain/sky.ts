import type { TimerState } from '../../contracts/domain';

export function skyPhase(nowMs: number) {
  const hour = new Date(nowMs).getHours();
  if (hour < 5 || hour >= 20) return 'night';
  if (hour < 8) return 'dawn';
  return hour < 17 ? 'day' : 'dusk';
}

// Timer ticks already account for pauses and foreground restoration.
export function moonProgress(state: TimerState) {
  if (state.status === 'idle' || state.duration === null) return null;
  return Math.min(1, state.elapsedMs / (state.duration * 1000));
}
