import type {
  Clock,
  IdGenerator,
  ISOInstant,
  Repository,
  Thought,
  ThoughtInput,
  ThoughtOrigin,
} from '../../contracts/domain';
import { isDue } from '../domain/revisit';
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
  origin: ThoughtOrigin = 'note',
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
    origin,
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

export async function readReturnedBoat(id: string, deps: ThoughtDeps) {
  const thought = await readThought(id, deps.repository);
  if (thought.origin !== 'boat' || !isDue(thought, deps.clock.nowMs()))
    throw new AppError('NOT_FOUND');
  return thought;
}

async function reopenWith(
  id: string,
  change: Pick<ThoughtInput, 'nextStep' | 'revisitAt'>,
  deps: ThoughtDeps,
) {
  const old = await readReturnedBoat(id, deps);
  const now = deps.clock.nowMs();
  const { text, drawing, nextStep, revisitAt } = old;
  const thought: Thought = {
    ...old,
    ...normalizeThought({ text, drawing, nextStep, revisitAt, ...change }, now),
    status: 'open',
    handledAt: null,
    updatedAt: new Date(now).toISOString(),
  };
  await deps.repository.updateThought(thought);
  return thought;
}
/** "I'm ready to handle it": the boat comes ashore as an undated open thought. */
export const dockBoat = (id: string, nextStep: string, deps: ThoughtDeps) =>
  reopenWith(id, { nextStep, revisitAt: null }, deps);
/** "I need more time": the boat sails out again, only to a future time. */
export const sailAgain = (id: string, revisitAt: ISOInstant, deps: ThoughtDeps) =>
  reopenWith(id, { revisitAt }, deps);
/** "It doesn't feel as heavy anymore": kept, but under Handled. */
export async function lightenBoat(id: string, deps: ThoughtDeps) {
  const boat = await readReturnedBoat(id, deps);
  const stamp = new Date(deps.clock.nowMs()).toISOString();
  await deps.repository.updateThought({
    ...boat,
    status: 'handled',
    updatedAt: stamp,
    handledAt: stamp,
  });
}
export async function releaseBoat(id: string, deps: ThoughtDeps) {
  await readReturnedBoat(id, deps);
  await deleteThought(id, deps);
}
