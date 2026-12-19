import type { ISOInstant, Rating, ThoughtInput } from '../../contracts/domain';
import { decodeInk } from './ink';
import { AppError } from './errors';

export function isRating(value: unknown): value is Rating {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 10;
}

export function isInstant(value: string): boolean {
  const ms = Date.parse(value);
  return (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) &&
    Number.isFinite(ms) &&
    new Date(ms).toISOString() === value
  );
}

const forbidden = /[\x00-\x08\x0b-\x1f\x7f-\x9f]/u;

export function normalizeThought(input: ThoughtInput, nowMs: number, previous?: ISOInstant | null) {
  const drawing = input.drawing;
  if (drawing != null && !decodeInk(drawing).length)
    throw new AppError('VALIDATION', 'Check the drawing and try again.');
  const text = input.text.trim() || (drawing ? 'Drawing' : '');
  const nextStep = input.nextStep?.trim() || null;
  const revisitAt = input.revisitAt ?? null;
  if (!text || [...text].length > 1000 || forbidden.test(input.text)) {
    throw new AppError('VALIDATION', 'Enter a thought with 1 to 1,000 characters.');
  }
  if (forbidden.test(input.nextStep ?? '') || (nextStep && [...nextStep].length > 300)) {
    throw new AppError('VALIDATION', 'Enter a next step with up to 300 characters.');
  }
  if (
    revisitAt !== null &&
    (!isInstant(revisitAt) || (revisitAt !== previous && Date.parse(revisitAt) <= nowMs))
  ) {
    throw new AppError('VALIDATION', 'Choose a future date and time.');
  }
  return { text, nextStep, revisitAt, ...(drawing ? { drawing } : {}) };
}
