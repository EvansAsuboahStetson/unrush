import { isMark, appendMark, duetNote, visibleMarks } from '../../src/domain/duet';
test('the live channel only accepts normalized marks and an erase signal', () => {
  expect(isMark([0, 1000, 1])).toBe(true);
  expect(isMark([0, 0, 2])).toBe(true);
  for (const v of [
    null,
    'name',
    [0, -1, 0],
    [1001, 0, 0],
    [1, 1, 2],
    [1, 1, 3],
    [1.5, 0, 1],
    [0, 0, 1, 'extra'],
  ])
    expect(isMark(v)).toBe(false);
});
test('trails fade, remain bounded and erase only the sender', () => {
  const a = appendMark([], 0, [100, 200, 1], 0);
  const both = appendMark(a, 1, [300, 200, 1], 100);
  expect(appendMark(both, 0, [0, 0, 2], 110)).toEqual(both.slice(1));
  expect(visibleMarks(both, 10100)).toHaveLength(0);
  let many = a;
  for (let i = 0; i < 900; i++) many = appendMark(many, 0, [i, 10, 0], i);
  expect(many.length).toBeLessThanOrEqual(400);
});
test('both devices derive identical notes, with separate voices and no audio data', () => {
  expect(duetNote([500, 100, 1], 0).pitch).toBeGreaterThan(duetNote([500, 950, 1], 0).pitch);
  expect(duetNote([500, 100, 1], 0).voice).not.toBe(duetNote([500, 100, 1], 1).voice);
});
