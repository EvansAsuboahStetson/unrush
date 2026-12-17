import type { Clock, IdGenerator, Repository, Thought, ThoughtInput } from '../../contracts/domain';
import { AppError } from '../domain/errors';
import { normalizeThought } from '../domain/validation';

export interface ThoughtDeps {
  repository: Repository;
  clock: Clock;
  ids: IdGenerator;
}

export async function createThought(
  input: ThoughtInput,
  deps: ThoughtDeps,
  retry?: { id: string; at: number },
) {
  const { repository, clock, ids } = deps;
  const id = retry?.id ?? ids.next();
  const at = retry?.at ?? clock.nowMs();
  const stamp = new Date(at).toISOString();
  const value = normalizeThought(input, at);
  if (value.revisitAt && Date.parse(value.revisitAt) <= clock.nowMs()) {
    const existing = await repository.getThought(id);
    if (!existing) normalizeThought(input, clock.nowMs());
  }
  const thought: Thought = {
    id,
    ...value,
    createdAt: stamp,
    updatedAt: stamp,
    status: 'open',
    handledAt: null,
  };
  await repository.insertThought(thought);
  return thought;
}
export async function readThought(id: string, repository: Repository) {
  const old = await repository.getThought(id);
  if (!old) throw new AppError('NOT_FOUND', 'This thought is no longer available.');
  return old;
}
export async function editThought(id: string, input: ThoughtInput, deps: ThoughtDeps) {
  const old = await readThought(id, deps.repository);
  const now = deps.clock.nowMs();
  const thought = {
    ...old,
    ...normalizeThought(input, now, old.revisitAt),
    updatedAt: new Date(now).toISOString(),
  };
  await deps.repository.updateThought(thought);
  return thought;
}
async function setHandled(id: string, handled: boolean, deps: ThoughtDeps) {
  const old = await readThought(id, deps.repository);
  const updatedAt = new Date(deps.clock.nowMs()).toISOString();
  await deps.repository.updateThought({
    ...old,
    status: handled ? 'handled' : 'open',
    updatedAt,
    handledAt: handled ? updatedAt : null,
  });
}
export const markHandled = (id: string, deps: ThoughtDeps) => setHandled(id, true, deps);
export const reopenThought = (id: string, deps: ThoughtDeps) => setHandled(id, false, deps);
export const deleteThought = (id: string, deps: ThoughtDeps) => deps.repository.deleteThought(id);
