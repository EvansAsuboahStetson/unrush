import type { Clock, Repository, Session } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { isRating } from '../domain/validation';

export async function completeSession(
  session: Session | null,
  after: unknown,
  explicitConsent: boolean,
  deps: { repository: Pick<Repository, 'saveRatingPair'>; clock: Clock },
): Promise<'saved' | 'skipped'> {
  if (!session || !explicitConsent || !isRating(session.before) || !isRating(after))
    return 'skipped';
  await deps.repository.saveRatingPair({
    id: session.id,
    experience: session.experience,
    before: session.before,
    after,
    contentVersion: getContent().contentVersion,
    createdAt: new Date(deps.clock.nowMs()).toISOString(),
  });
  return 'saved';
}
