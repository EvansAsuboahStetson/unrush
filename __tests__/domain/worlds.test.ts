import { worldIndex, worldPhase, worldVoice, bloomStep, noticeWord } from '../../src/domain/worlds';

test('the six objects wrap in either direction', () => {
  expect(worldIndex(0, -1)).toBe(5);
  expect(worldIndex(5, 1)).toBe(0);
});
test('growth tracks the timer and never finishes an untimed session', () => {
  expect(worldPhase({ status: 'idle', duration: 60 })).toBe(0);
  expect(worldPhase({ status: 'paused', duration: 180, elapsedMs: 90000 })).toBe(0.5);
  expect(
    worldPhase({ status: 'running', duration: null, startedAtMs: 0, elapsedMs: 60000 }),
  ).toBeGreaterThan(0.1);
  expect(
    worldPhase({ status: 'running', duration: null, startedAtMs: 0, elapsedMs: 900000 }),
  ).toBeLessThan(1);
});
test('the dark orb gives silence and near spheres add harmony', () => {
  expect(worldVoice('sounds', 4, false)).toBe('quiet');
  expect(worldVoice('sounds', 2, true)).toBe('orb2-chord');
  expect(worldVoice('sky', 0, false)).toBe('sky');
});
test('bloom only accumulates quiet time and stays complete', () => {
  expect(bloomStep(0, 1000, 1000)).toBe(0);
  expect(bloomStep(0, 2700, 100)).toBe(0);
  expect(bloomStep(0, 5600, 2900)).toBeCloseTo(0.5);
  expect(bloomStep(0.5, 0, 800)).toBe(0.5);
  expect(bloomStep(0.5, 7000, 6800)).toBe(1);
});
test('one transient word like the preview', () => {
  expect(noticeWord('  Blue  sky')).toBe('Blue');
  expect(noticeWord('  ')).toBe('');
  expect(noticeWord('abcdefghijklmnopq')).toBe('abcdefghijklmnop');
});
