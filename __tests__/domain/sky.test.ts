import { skyPhase, moonProgress } from '../../src/domain/sky';
import { transitionTimer } from '../../src/domain/timer';

test.each([
  [4, 'night'],
  [5, 'dawn'],
  [8, 'day'],
  [16, 'day'],
  [17, 'dusk'],
  [20, 'night'],
  [23, 'night'],
] as const)('local hour %i shows %s', (hour, expected) => {
  expect(skyPhase(new Date(2026, 5, 2, hour).getTime())).toBe(expected);
});

test('the moon follows elapsed exercise time, including pauses and completion', () => {
  const start = transitionTimer({ status: 'idle', duration: 60 }, { type: 'start', nowMs: 0 });
  const pause = transitionTimer(start, { type: 'pause', nowMs: 15000 });
  expect(moonProgress(pause)).toBe(0.25);
  const resume = transitionTimer(pause, { type: 'resume', nowMs: 40000 });
  expect(moonProgress(resume)).toBe(0.25);
  expect(moonProgress(transitionTimer(resume, { type: 'tick', nowMs: 90000 }))).toBe(1);
  expect(moonProgress({ ...start, duration: null })).toBeNull();
  expect(moonProgress({ status: 'idle', duration: 60 })).toBeNull();
});
