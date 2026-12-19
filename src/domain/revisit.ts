import type { ISOInstant, Lake, RevisitChoice, Thought } from '../../contracts/domain';
import { AppError } from './errors';
import { isInstant } from './validation';

export function resolveRevisit(choice: RevisitChoice, nowMs: number, custom?: ISOInstant) {
  const now = new Date(nowMs);
  const nextDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (choice === 'minute') return new Date(nowMs + 60000).toISOString();
  if (choice === 'none') return null;
  if (choice === 'tomorrow') {
    nextDay.setHours(9);
    return nextDay.toISOString();
  }
  if (choice === 'custom') {
    if (custom && isInstant(custom) && Date.parse(custom) > nowMs) return custom;
    throw new AppError('VALIDATION', 'Choose a future date and time.');
  }
  const afterTwoHours = nowMs + 7200000;
  const later = afterTwoHours < nextDay.getTime() ? afterTwoHours : nextDay.getTime() - 60000;
  if (later <= nowMs) throw new AppError('VALIDATION', 'Choose tomorrow or another future time.');
  return new Date(later).toISOString();
}

export function isDue(thought: Thought, nowMs: number): boolean {
  return (
    thought.status === 'open' &&
    thought.revisitAt !== null &&
    Date.parse(thought.revisitAt) <= nowMs
  );
}

export function visibleLake(lake: Lake | null, resting: boolean): Lake | null {
  if (!resting || !lake?.returned) return lake;
  return lake.held ? { returned: null, held: true } : null;
}
