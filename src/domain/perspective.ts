export type QuestionDirection = -1 | 1;

export function moveQuestion(index: number, direction: QuestionDirection, count: number): number {
  return Math.min(count - 1, Math.max(0, index + direction));
}

export function swipeDirection(dx: number, dy: number): QuestionDirection | 0 {
  if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy) * 1.25) return 0;
  return dx < 0 ? 1 : -1;
}
