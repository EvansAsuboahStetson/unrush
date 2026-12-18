import { worldIndex, worldPhase, worldVoice } from '../../src/domain/worlds';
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
