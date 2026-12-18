// Coordinates are relative to the canvas. 0 continues, 1 starts, 2 erases.
export type Mark = [number, number, 0 | 1 | 2];
export type Trail = [number, number, number, number, number];
export function isMark(value: unknown): value is Mark {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000) &&
    (value[2] < 2 || (value[2] === 2 && value[0] === 0 && value[1] === 0))
  );
}
export function visibleMarks(points: Trail[], now: number) {
  return points.filter((p) => now - p[4] < 8000);
}
export function appendMark(points: Trail[], star: number, mark: Mark, now: number) {
  const live = visibleMarks(points, now);
  if (mark[2] === 2) return live.filter((p) => p[0] !== star);
  const next: Trail = [star, ...mark, now];
  return [...live.slice(-399), next];
}
export function duetNote([x, y]: Mark, star: number) {
  return {
    voice: star === 0 ? 'orb0' : 'orb1',
    pitch: Math.round(9 * (1 - y / 1000)),
    length: 1.3,
    pan: x / 850 - 0.59,
  };
}
