import { type Ink, type Point, maxPoints } from './ink';
export function wash(text: string, fraction: number) {
  if (fraction <= 0) return text;
  if (fraction >= 1) return '';
  const units =
    typeof Intl.Segmenter === 'function'
      ? Array.from(
          new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text),
          (s) => s.segment,
        )
      : Array.from(text);
  return units.slice(0, Math.ceil(units.length * (1 - fraction))).join('');
}
export const season = (month: number) =>
  month === 11 || month < 2 ? 'snow' : month < 5 ? 'petals' : 'light';
export function stroke(ink: Ink, phase: string, x: number, y: number): Ink {
  if (ink.reduce((n, line) => n + line.length, 0) >= maxPoints) return ink;
  const unit = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 1000);
  const point: Point = [unit(x), unit(y)];
  if (phase === 'begin') return ink.length < 64 ? [...ink, [point]] : ink;
  const line = ink.at(-1);
  return phase === 'move' && line ? [...ink.slice(0, -1), [...line, point]] : ink;
}
