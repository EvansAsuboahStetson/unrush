import content from '../content/experiences.en.json';
import { validateContent } from '../src/content/validate';

test('T17: bundled draft validates for local work and fails release review', () => {
  expect(validateContent(content)).toEqual([]);
  expect(validateContent(content, true)).toContain('Expert content review is pending.');
  expect(
    validateContent({ ...content, durationsSeconds: [60], reviewStatus: 'unknown' }),
  ).not.toEqual([]);
  const first = content.invitations[0];
  expect(validateContent({ ...content, invitations: [first, ...content.invitations] })).not.toEqual(
    [],
  );
  expect(
    validateContent({ ...content, waiting: { ...content.waiting, evidenceIds: ['E09'] } }),
  ).not.toEqual([]);
});
