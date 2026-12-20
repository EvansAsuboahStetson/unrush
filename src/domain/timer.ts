import type { TimerAction, TimerState } from '../../contracts/domain';

export function elapsed(state: TimerState, nowMs: number): number {
  if (state.status === 'idle') return 0;
  if (state.status !== 'running') return state.elapsedMs;
  return state.elapsedMs + Math.max(0, nowMs - state.startedAtMs);
}

export function remainingSeconds(state: TimerState, nowMs: number) {
  if (state.duration === null) return null;
  return Math.ceil(Math.max(0, state.duration * 1000 - elapsed(state, nowMs)) / 1000);
}

export function transitionTimer(state: TimerState, { type, nowMs }: TimerAction): TimerState {
  const { duration, status } = state;
  if (status === 'finished') return state;
  if (status === 'idle') {
    return type === 'start'
      ? { status: 'running', duration, elapsedMs: 0, startedAtMs: nowMs }
      : state;
  }
  if (type === 'start' || (status === 'running' && type === 'resume')) return state;
  if (status === 'paused' && (type === 'tick' || type === 'pause')) return state;
  const elapsedMs = elapsed(state, nowMs);
  if (duration !== null && elapsedMs >= duration * 1000) {
    return { status: 'finished', duration, elapsedMs: duration * 1000, reason: 'elapsed' };
  }
  if (type === 'end') return { status: 'finished', duration, elapsedMs, reason: 'early' };
  if (type === 'pause' && status === 'running') return { status: 'paused', duration, elapsedMs };
  if (type === 'resume' && status === 'paused') {
    return { status: 'running', duration, elapsedMs, startedAtMs: nowMs };
  }
  if (type === 'tick' && status === 'running') {
    return { ...state, elapsedMs, startedAtMs: Math.max(state.startedAtMs, nowMs) };
  }
  return state;
}
