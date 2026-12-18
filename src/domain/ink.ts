export type Point = [number, number];
export type Ink = Point[][];
export const maxPoints = 1200;

export function decodeInk(raw?: string | null): Ink {
  if (!raw || raw.length > 18000) return [];
  try {
    const lines: unknown = JSON.parse(raw);
    if (!Array.isArray(lines) || lines.length > 64) return [];
    let count = 0;
    for (const line of lines) {
      if (!Array.isArray(line) || !line.length || (count += line.length) > maxPoints) return [];
      for (const point of line) {
        if (
          !Array.isArray(point) ||
          point.length !== 2 ||
          !point.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000)
        )
          return [];
      }
    }
    return lines;
  } catch {
    return [];
  }
}
