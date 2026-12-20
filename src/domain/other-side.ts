import type { Duration, TimerState } from '../../contracts/domain';
import { transitionTimer } from './timer';

/** Gravity along the screen normal: about 1 face down, -1 face up. */
const downAt = 0.8;
const upBelow = 0.5;
const settleSamples = 3;

export type Surface = { down: boolean; streak: number };

/** Hysteresis so a phone passing through the threshold, or rocking on a soft surface, stays put. */
export function settle(previous: Surface, z: number): Surface {
  if (previous.down) return z < upBelow ? { down: false, streak: 0 } : previous;
  const streak = z >= downAt ? previous.streak + 1 : 0;
  return { down: streak >= settleSamples, streak };
}

export type SidePhase = 'ready' | 'rain' | 'held' | 'clear';
export type Side = {
  phase: SidePhase;
  /** Whether the phone was turned over, rather than begun with the button. */
  turned: boolean;
  /** The rain ran its full length, so the ending is signalled. */
  cue: boolean;
  timer: TimerState;
};
export type SideEvent =
  | { type: 'down' | 'up' | 'begin' | 'end' | 'tick' | 'again'; nowMs: number }
  | { type: 'length'; nowMs: number; duration: Duration };

export const startSide = (duration: Duration): Side => ({
  phase: 'ready',
  turned: false,
  cue: false,
  timer: { status: 'idle', duration },
});

function rain(state: Side, nowMs: number, turned: boolean): Side {
  return {
    ...state,
    phase: 'rain',
    turned,
    timer: transitionTimer(state.timer, { type: 'start', nowMs }),
  };
}

export function stepSide(state: Side, event: SideEvent): Side {
  const { phase } = state;
  if (event.type === 'again') return phase === 'clear' ? startSide(state.timer.duration) : state;
  if (phase === 'ready') {
    if (event.type === 'length') return startSide(event.duration);
    if (event.type === 'down') return rain(state, event.nowMs, true);
    if (event.type === 'begin') return rain(state, event.nowMs, false);
    return state;
  }
  if (phase === 'held') {
    return event.type === 'up' || event.type === 'end' ? { ...state, phase: 'clear' } : state;
  }
  if (phase !== 'rain') return state;
  if (event.type === 'down') return state.turned ? state : { ...state, turned: true };
  if (event.type === 'end' || (event.type === 'up' && state.turned)) {
    return {
      ...state,
      phase: 'clear',
      timer: transitionTimer(state.timer, { type: 'end', nowMs: event.nowMs }),
    };
  }
  if (event.type !== 'tick') return state;
  const timer = transitionTimer(state.timer, { type: 'tick', nowMs: event.nowMs });
  if (timer.status !== 'finished') return { ...state, timer };
  return { ...state, timer, cue: true, phase: state.turned ? 'held' : 'clear' };
}

const thinning = 20_000;

/** Rain strength from 1 to 0.2. It thins only at the end of a timed rain. */
export function rainLevel(elapsedMs: number, duration: Duration) {
  if (duration === null) return 1;
  const left = duration * 1000 - elapsedMs;
  if (left >= thinning) return 1;
  return 0.2 + 0.8 * Math.max(0, left / thinning);
}

/** Milliseconds until the next haptic drop. Deterministic, but irregular like rain. */
export function dropDelay(level: number, n: number) {
  const jitter = Math.abs(Math.sin(n * 12.9898 + 4.1414) * 43758.5453) % 1;
  return Math.round(180 + (1 - level) * 1100 + jitter * (260 + (1 - level) * 900));
}
