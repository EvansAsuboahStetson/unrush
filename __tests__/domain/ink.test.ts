import { normalizeThought } from '../../src/domain/validation';
import { decodeInk } from '../../src/domain/ink';
const drawing = '[[[0,0],[1000,999]]]';
test('a drawing alone is a valid boat, an empty boat is never stored', () => {
  expect(normalizeThought({ text: '', drawing }, 0)).toMatchObject({ text: 'Drawing', drawing });
  expect(() => normalizeThought({ text: '' }, 0)).toThrow();
  expect(normalizeThought({ text: 'synthetic', drawing }, 0).drawing).toBe(drawing);
});
test('ink only accepts bounded normalized strokes', () => {
  expect(decodeInk(drawing)).toEqual([
    [
      [0, 0],
      [1000, 999],
    ],
  ]);
  for (const value of [
    '[]',
    '[[]]',
    '[[[1001,1]]]',
    '[[[-1,0]]]',
    'oops',
    JSON.stringify([Array(1500).fill([0, 0])]),
  ]) {
    expect(decodeInk(value)).toEqual([]);
    expect(() => normalizeThought({ text: 'a', drawing: value }, 0)).toThrow();
  }
});
