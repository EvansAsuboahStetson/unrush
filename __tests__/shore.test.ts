import { wash, season, stroke } from '../src/domain/shore';
test('ink fades to clean water and keeps no partial grapheme', () => {
  expect(wash('🌊a', 0)).toBe('🌊a');
  expect(wash('🌊a', 1)).toBe('');
  expect(wash('áb', 0.5)).toBe('á');
});
test('local winter, spring and quiet water', () => {
  expect([11, 2, 7].map(season)).toEqual(['snow', 'petals', 'light']);
});
test('a stroke starts on contact and uses normalized coordinates', () => {
  expect(stroke([], 'move', 0.4, 0.3)).toEqual([]);
  expect(stroke([], 'begin', 0.4, 0.3)).toEqual([[[400, 300]]]);
});
