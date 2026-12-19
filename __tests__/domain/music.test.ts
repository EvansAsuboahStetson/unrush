import { inkNote } from '../../src/domain/music';
test('strokes rise through a bounded pentatonic range, and quick strokes ring for less time', () => {
  const low = inkNote(0, 1, 0),
    high = inkNote(1, 0, 2);
  expect(low.pitch).toBe(0);
  expect(high.pitch).toBe(9);
  expect(high.length).toBeLessThan(low.length);
  expect(inkNote(0.5, 0.5, 1).pan).toBe(0);
  expect(inkNote(-2, -1, 6)).toEqual(inkNote(0, 0, 2));
});
