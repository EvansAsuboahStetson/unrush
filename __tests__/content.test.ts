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
    validateContent({ ...content, waiting: { ...content.waiting, evidenceIds: ['E99'] } }),
  ).not.toEqual([]);
});

test('T17: the question bank has exactly 100 distinct reviewed-draft questions', () => {
  const bank = content.perspectives.map((lens) => lens.questions);
  expect(bank.map((questions) => questions.length)).toEqual([25, 25, 25, 25]);
  const questions = bank.flat();
  expect(new Set(questions).size).toBe(100);
  expect(questions.every((question) => question.endsWith('?'))).toBe(true);
  const invalid = {
    ...content,
    perspectives: content.perspectives.map((lens, i) =>
      i === 0 ? { ...lens, questions: [...lens.questions.slice(1), lens.questions[1]] } : lens,
    ),
  };
  expect(validateContent(invalid)).toContain('Invalid perspective question bank.');
});

test('every object includes three separate questions and a two-step practice', () => {
  for (const scene of Object.values(content.waiting.scenes)) {
    expect(new Set(scene.questions).size).toBe(3);
    expect(scene.questions.every((question) => question.endsWith('?'))).toBe(true);
    expect(scene.steps).toHaveLength(2);
    expect(scene.actions).toHaveLength(2);
  }
  const waiting = {
    ...content.waiting,
    scenes: { ...content.waiting.scenes, rain: { ...content.waiting.scenes.rain, steps: [] } },
  };
  expect(validateContent({ ...content, waiting })).toContain('Invalid release scenes.');
});

test('The Return has four choices, a confirmation and a time placeholder', () => {
  expect(Object.keys(content.return.choices)).toEqual(['ready', 'time', 'lighter', 'letGo']);
  expect(content.return.results.time).toContain('{time}');
  const results = { ...content.return.results, time: 'Back on the lake.' };
  expect(validateContent({ ...content, return: { ...content.return, results } })).toContain(
    'Invalid return copy.',
  );
  const { letGo: _letGo, ...missing } = content.return;
  expect(validateContent({ ...content, return: missing })).toContain('Invalid return copy.');
});

test('rain sound disclosure must include the selected length', () => {
  const otherSide = { ...content.otherSide, detail: 'Rain sound can play while locked.' };
  expect(validateContent({ ...content, otherSide })).toContain('Invalid lake copy.');
});

test.each(['stoneGone', 'boatGone'])('the lake requires its %s ending', (key) => {
  const otherSide = { ...content.otherSide, [key]: '' };
  expect(validateContent({ ...content, otherSide })).toContain('Invalid lake copy.');
});

test('all six rain duration labels are required', () => {
  const otherSide = {
    ...content.otherSide,
    durations: { 60: '1 minute', 90: '90 seconds', 180: '3 minutes' },
  };
  expect(validateContent({ ...content, otherSide })).toContain('Invalid lake copy.');
});

test('postcard captions and the month stamp are checked before release', () => {
  const postcard = content.otherSide.postcard;
  for (const edit of [{ morning: '' }, { stamp: 'The Lake' }, { preview: '' }]) {
    expect(
      validateContent({
        ...content,
        otherSide: { ...content.otherSide, postcard: { ...postcard, ...edit } },
      }),
    ).toContain('Invalid lake copy.');
  }
});

test('postcards distinguish video from image and require signing controls', () => {
  const card = content.otherSide.postcard;
  expect(card.movie).toMatch(/video/i);
  expect(card.shareMovie).toMatch(/video/i);
  expect(card.share).toMatch(/image/i);
  for (const key of ['undo', 'done', 'cancelInk']) {
    expect(
      validateContent({
        ...content,
        otherSide: { ...content.otherSide, postcard: { ...card, [key]: '' } },
      }),
    ).toContain('Invalid lake copy.');
  }
});
