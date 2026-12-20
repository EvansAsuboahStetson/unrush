import { postcardScene } from '../src/domain/postcard';
test.each([
  [9, 'morning'],
  [13, 'afternoon'],
  [19, 'evening'],
  [23, 'tonight'],
  [2, 'tonight'],
] as const)('caption at hour %i', (hour, word) => {
  const scene = postcardScene(new Date(2026, 11, 10, hour).getTime(), 'stone', true);
  expect(scene.caption).toContain(word);
  expect(scene.stamp).toBe('The Lake · December');
  expect(scene.season).toBe('snow');
  expect(scene.symbol).toBe('stone');
  expect(Object.keys(scene).sort()).toEqual([
    'caption',
    'moon',
    'phase',
    'season',
    'stamp',
    'symbol',
    'thunder',
  ]);
});
test('a visit without an object has no release symbol', () => {
  expect(postcardScene(new Date(2026, 3, 20, 6).getTime(), null, false)).toMatchObject({
    symbol: 'none',
    phase: 'dawn',
    season: 'petals',
  });
});

test('the new moon wraps without exposing a day or timestamp', () => {
  const date = Date.UTC(2000, 0, 6, 18, 14);
  expect(postcardScene(date, null, false).moon).toBe(0);
  expect(postcardScene(date + 14.75 * 86400000, null, false).moon).toBe(4);
});
