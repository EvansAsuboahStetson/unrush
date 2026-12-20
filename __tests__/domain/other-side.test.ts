import {
  dropDelay,
  rainLevel,
  settle,
  startSide,
  stepSide,
  type Side,
} from '../../src/domain/other-side';

test('a phone counts as face down only after it rests there, and lifts at once', () => {
  let surface = { down: false, streak: 0 };
  for (const z of [0.95, 0.95]) surface = settle(surface, z);
  expect(surface.down).toBe(false);
  surface = settle(surface, 0.95);
  expect(surface.down).toBe(true);
  // A wobble on a soft surface stays face down.
  surface = settle(surface, 0.62);
  expect(surface.down).toBe(true);
  surface = settle(surface, 0.3);
  expect(surface).toEqual({ down: false, streak: 0 });
  // Passing through the threshold while turning the phone does not count.
  for (const z of [0.9, 0.2, 0.9, 0.9]) surface = settle(surface, z);
  expect(surface.down).toBe(false);
});

function run(start: Side, events: Parameters<typeof stepSide>[1][]) {
  return events.reduce(stepSide, start);
}

test('turning over starts the rain and lifting early clears it without penalty', () => {
  const ready = startSide(180);
  const rain = stepSide(ready, { type: 'down', nowMs: 0 });
  expect(rain).toMatchObject({ phase: 'rain', turned: true });
  const lifted = stepSide(rain, { type: 'up', nowMs: 10_000 });
  expect(lifted).toMatchObject({ phase: 'clear', cue: false });
  expect(stepSide(lifted, { type: 'tick', nowMs: 400_000 })).toBe(lifted);
});

test('a timed rain stops while face down and the lake clears on lift', () => {
  const held = run(startSide(60), [
    { type: 'down', nowMs: 0 },
    { type: 'tick', nowMs: 30_000 },
    { type: 'tick', nowMs: 60_000 },
  ]);
  expect(held).toMatchObject({ phase: 'held', cue: true });
  expect(stepSide(held, { type: 'up', nowMs: 70_000 })).toMatchObject({
    phase: 'clear',
    cue: true,
  });
});

test('untimed rain continues until the phone is lifted', () => {
  const rain = run(startSide(null), [
    { type: 'down', nowMs: 0 },
    { type: 'tick', nowMs: 3_600_000 },
  ]);
  expect(rain.phase).toBe('rain');
  expect(stepSide(rain, { type: 'up', nowMs: 3_600_001 }).phase).toBe('clear');
});

test('the button path never needs the phone to be turned over', () => {
  const rain = stepSide(startSide(60), { type: 'begin', nowMs: 0 });
  expect(rain).toMatchObject({ phase: 'rain', turned: false });
  // Without turning over, a lift reading is not an ending.
  expect(stepSide(rain, { type: 'up', nowMs: 1 }).phase).toBe('rain');
  expect(stepSide(rain, { type: 'tick', nowMs: 60_000 })).toMatchObject({
    phase: 'clear',
    cue: true,
  });
  expect(stepSide(rain, { type: 'end', nowMs: 5 })).toMatchObject({ phase: 'clear', cue: false });
  // Turning over after beginning joins the same rain.
  const turned = stepSide(rain, { type: 'down', nowMs: 2 });
  expect(turned).toMatchObject({ phase: 'rain', turned: true });
  expect(stepSide(turned, { type: 'up', nowMs: 3 }).phase).toBe('clear');
});

test('another rain starts from the beginning with the same length', () => {
  const cleared = run(startSide(300), [
    { type: 'begin', nowMs: 0 },
    { type: 'end', nowMs: 1 },
  ]);
  expect(stepSide(cleared, { type: 'again', nowMs: 2 })).toEqual(startSide(300));
  expect(stepSide(startSide(60), { type: 'length', nowMs: 0, duration: null })).toEqual(
    startSide(null),
  );
  // The length is fixed once the rain begins.
  const rain = stepSide(startSide(60), { type: 'begin', nowMs: 0 });
  expect(stepSide(rain, { type: 'length', nowMs: 1, duration: 300 })).toBe(rain);
});

test('the rain thins over its final twenty seconds and holds steady when untimed', () => {
  expect(rainLevel(0, 60)).toBe(1);
  expect(rainLevel(40_000, 60)).toBe(1);
  expect(rainLevel(50_000, 60)).toBeCloseTo(0.6);
  expect(rainLevel(60_000, 60)).toBeCloseTo(0.2);
  expect(rainLevel(9_000_000, null)).toBe(1);
});

test('haptic drops are irregular, and fewer as the rain thins', () => {
  const heavy = Array.from({ length: 40 }, (_, n) => dropDelay(1, n));
  const light = Array.from({ length: 40 }, (_, n) => dropDelay(0.2, n));
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
  expect(new Set(heavy).size).toBeGreaterThan(20);
  expect(Math.min(...heavy)).toBeGreaterThanOrEqual(180);
  expect(mean(light)).toBeGreaterThan(mean(heavy) * 2);
});
