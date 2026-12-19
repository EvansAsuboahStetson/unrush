import { recommend } from '../../src/domain/recommendation';
import { isRating, normalizeThought } from '../../src/domain/validation';
import { isDue, resolveRevisit } from '../../src/domain/revisit';
import { transitionTimer, remainingSeconds } from '../../src/domain/timer';
import type { TimerState, Thought } from '../../contracts/domain';

test('T02: six recommendations and exact integer ratings', () => {
  expect(
    ['rushed', 'overthinking', 'upset', 'drained', 'disconnected', 'unsure'].map((mood) =>
      recommend(mood as Parameters<typeof recommend>[0]),
    ),
  ).toEqual(['waiting', 'waiting', 'perspective', 'enough', 'slow', 'slow']);
  [0, 10].forEach((rating) => expect(isRating(rating)).toBe(true));
  [11, -1, NaN, Infinity, '0', 2.1, null].forEach((rating) => expect(isRating(rating)).toBe(false));
});

test('T03: validates Unicode, trims and preserves literal text', () => {
  const sample = "<tag>'; DROP TABLE example; --";
  expect(normalizeThought({ text: ` ${sample} `, nextStep: '  ' }, 0)).toEqual({
    text: sample,
    nextStep: null,
    revisitAt: null,
  });
  expect(normalizeThought({ text: '🌿'.repeat(1000) }, 0).text).toHaveLength(2000);
  ['', ' \u2003 ', '🌿'.repeat(1001), 'a\u0000'].forEach((text) => {
    expect(() => normalizeThought({ text }, 0)).toThrow();
  });
  expect(() => normalizeThought({ text: 'sample', nextStep: '🌿'.repeat(301) }, 0)).toThrow();
  expect(() => normalizeThought({ text: 'sample', nextStep: '\r' }, 0)).toThrow();
});

test('T04: calendar dates, exact due boundary and unchanged overdue edits', () => {
  const nearMidnight = new Date(2027, 2, 13, 23, 59, 45).getTime();
  expect(() => resolveRevisit('later_today', nearMidnight)).toThrow();
  expect(resolveRevisit('tomorrow', nearMidnight)).toBe(new Date(2027, 2, 14, 9).toISOString());
  const overdue = new Date(nearMidnight - 43200000).toISOString();
  expect(() => resolveRevisit('custom', nearMidnight, overdue)).toThrow();
  expect(() => normalizeThought({ text: 'edit', revisitAt: overdue }, nearMidnight)).toThrow();
  expect(
    normalizeThought({ text: 'edit', revisitAt: overdue }, nearMidnight, overdue).revisitAt,
  ).toBe(overdue);
  const thought = { status: 'open', revisitAt: overdue } as Thought;
  expect(isDue(thought, Date.parse(overdue))).toBe(true);
  expect(isDue({ ...thought, status: 'handled' }, Date.parse(overdue))).toBe(false);
});

test('T07: clock-anchored timer, pause, rollback, exact end, untimed', () => {
  let state: TimerState = { status: 'idle', duration: 60 };
  state = transitionTimer(state, { type: 'start', nowMs: 0 });
  state = transitionTimer(state, { type: 'tick', nowMs: 5000 });
  expect(remainingSeconds(state, -1000)).toBe(55);
  state = transitionTimer(state, { type: 'pause', nowMs: 10000 });
  state = transitionTimer(state, { type: 'resume', nowMs: 20000 });
  expect(remainingSeconds(state, 69999)).toBe(1);
  const done = transitionTimer(state, { type: 'tick', nowMs: 70000 });
  expect(done).toMatchObject({ status: 'finished', elapsedMs: 60000, reason: 'elapsed' });
  expect(transitionTimer(done, { type: 'start', nowMs: 100000 })).toBe(done);
  let untimed = transitionTimer({ status: 'idle', duration: null }, { type: 'start', nowMs: 0 });
  untimed = transitionTimer(untimed, { type: 'tick', nowMs: 180000 });
  expect(untimed.status).toBe('running');
  expect(transitionTimer(untimed, { type: 'end', nowMs: 180000 })).toMatchObject({
    status: 'finished',
    reason: 'early',
    elapsedMs: 180000,
  });
});
