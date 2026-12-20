import type { Repository, Thought } from '../../contracts/domain';
import { decodeInk } from '../domain/ink';
import { AppError } from '../domain/errors';

export type ExportSource = Pick<Repository, 'getThought' | 'savedThoughts'>;

function record({
  text,
  nextStep,
  drawing,
  status,
  origin,
  createdAt,
  updatedAt,
  handledAt,
  revisitAt,
}: Thought) {
  const strokes = drawing ? decodeInk(drawing) : null;
  if (drawing && !strokes?.length) throw new AppError('CORRUPT_DATA');
  return {
    text,
    nextStep,
    drawing: strokes,
    status,
    origin,
    createdAt,
    updatedAt,
    handledAt,
    revisitAt,
  };
}

export async function thoughtDocument(source: ExportSource, id?: string) {
  const rows = id === undefined ? await source.savedThoughts() : [await source.getThought(id)];
  if (!rows.length) return null;
  const thoughts = rows.map((row) => {
    if (!row) throw new AppError('NOT_FOUND');
    return record(row);
  });
  return JSON.stringify({ version: 1, thoughts }, null, 2);
}
