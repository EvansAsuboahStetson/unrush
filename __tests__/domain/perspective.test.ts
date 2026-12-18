import { moveQuestion, swipeDirection } from '../../src/domain/perspective';

test('the question index does not wrap past either end of the bank', () => {
  expect(moveQuestion(0, -1, 100)).toBe(0);
  expect(moveQuestion(99, 1, 100)).toBe(99);
  expect(moveQuestion(24, 1, 100)).toBe(25);
  expect(moveQuestion(25, -1, 100)).toBe(24);
});

test('horizontal swipes change perspective questions without intercepting vertical scroll', () => {
  expect(swipeDirection(-60, 10)).toBe(1);
  expect(swipeDirection(75, -10)).toBe(-1);
  expect(swipeDirection(30, 0)).toBe(0);
  expect(swipeDirection(-80, 90)).toBe(0);
});
