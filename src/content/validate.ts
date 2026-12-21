import { moods } from '../domain/recommendation';

const perspectives = ['friend', 'observer', 'future', 'name'];
const invitations = ['warm-drink', 'sky', 'texture', 'sounds', 'light', 'unoccupied'];
const evidence = /^E(?:0[1-9]|1[01])$/;
const object = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const nonempty = (value: unknown) => typeof value === 'string' && value.trim().length > 0;
const refs = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.length > 0 &&
  new Set(value).size === value.length &&
  value.every((id) => typeof id === 'string' && evidence.test(id));
const hasCopy = (value: unknown) => {
  const item = object(value);
  return nonempty(item.title) && nonempty(item.prompt) && refs(item.evidenceIds);
};
const hasItems = (value: unknown, ids: string[]) =>
  Array.isArray(value) &&
  value.length === ids.length &&
  ids.every((id) => value.filter((item) => object(item).id === id).length === 1) &&
  value.every(hasCopy);

function hasQuestionBank(value: unknown): boolean {
  if (!Array.isArray(value) || value.length !== perspectives.length) return false;
  const decks = value.map((item) => object(item).questions);
  if (!decks.every((deck) => Array.isArray(deck) && deck.length === 25)) return false;
  const questions = decks.flat();
  return (
    questions.length === 100 &&
    new Set(questions).size === 100 &&
    questions.every(
      (question) =>
        typeof question === 'string' &&
        question.trim() === question &&
        question.endsWith('?') &&
        question.length > 1,
    )
  );
}

export function validateContent(raw: unknown, release = false): string[] {
  const data = object(raw);
  const reasons = object(data.recommendationReasons);
  const errors: string[] = [];
  if (
    data.schemaVersion !== 1 ||
    data.locale !== 'en-US' ||
    typeof data.contentVersion !== 'string' ||
    !/^\d+\.\d+\.\d+(?:-draft\.\d+)?$/.test(data.contentVersion)
  ) {
    errors.push('Invalid content version or locale.');
  }
  if (data.reviewStatus !== 'draft_review_required' && data.reviewStatus !== 'approved') {
    errors.push('Invalid content review status.');
  }
  if (release && data.reviewStatus !== 'approved') errors.push('Expert content review is pending.');
  if (
    Object.keys(reasons).length !== moods.length ||
    !moods.every((mood) => nonempty(reasons[mood]))
  ) {
    errors.push('Invalid recommendation reasons.');
  }
  if (!hasItems(data.perspectives, perspectives)) errors.push('Invalid perspectives.');
  if (!hasQuestionBank(data.perspectives)) errors.push('Invalid perspective question bank.');
  if (
    !hasItems(data.invitations, invitations) ||
    !Array.isArray(data.invitations) ||
    !data.invitations.every((item) =>
      ['world', 'gesture', 'action', 'question'].every((key) => nonempty(object(item)[key])),
    )
  )
    errors.push('Invalid invitations.');
  const waiting = object(data.waiting);
  const scenes = object(waiting.scenes);
  if (
    !nonempty(waiting.invitation) ||
    !nonempty(waiting.guide) ||
    !['stone', 'knot', 'rain', 'lantern', 'boat'].every((id) => {
      const scene = object(scenes[id]);
      const list = (value: unknown, count: number) =>
        Array.isArray(value) &&
        value.length === count &&
        new Set(value).size === count &&
        value.every(nonempty);
      return (
        ['name', 'hint', 'action', 'end'].every((key) => nonempty(scene[key])) &&
        list(scene.questions, 3) &&
        list(scene.steps, 2) &&
        list(scene.actions, 2)
      );
    })
  )
    errors.push('Invalid release scenes.');
  if (
    ![
      'one',
      'all',
      'scope',
      'savedOnly',
      'warning',
      'choose',
      'cancel',
      'empty',
      'done',
      'error',
    ].every((key) => nonempty(object(data.thoughtExport)[key]))
  )
    errors.push('Invalid export copy.');
  if (
    ![
      'title',
      'prompt',
      'sound',
      'detail',
      'options',
      'hide',
      'haptics',
      'release',
      'note',
      'discard',
      'night',
      'nightPrompt',
      'thunder',
      'draw',
      'erase',
      'shore',
      'shoreInfo',
      'shoreTitle',
      'shoreBack',
      'shareHint',
      'clearShore',
      'cancel',
      'water',
      'hold',
      'breath',
      'share',

      'alert',
      'bell',
      'bellDone',
      'bellOff',
      'bedtime',
      'invitation',
      'lockHint',
      'error',
      'wake',
      'bedHint',
      'bellHint',
      'stoneGone',
      'boatGone',
      'length',
      'boat',
      'stone',
      'start',
      'finish',
      'during',
      'end',
      'fallback',
      'failed',
      'muted',
    ].every((key) => nonempty(object(data.otherSide)[key])) ||
    ![
      'morning',
      'afternoon',
      'evening',
      'night',
      'neutral',
      'rain',
      'stamp',
      'title',
      'back',
      'front',
      'reverse',
      'story',
      'classic',
      'mark',
      'lunar',
      'brand',
      'caption',
      'address',
      'placeholder',
      'sign',
      'editSign',
      'undo',
      'done',
      'cancelInk',
      'signed',
      'clear',
      'note',
      'share',
      'movie',
      'stop',
      'shareMovie',
      'preview',
      'busy',
      'error',
      'exit',
      'ready',
      'draw',
      'timeHint',
    ].every((key) => nonempty(object(object(data.otherSide).postcard)[key])) ||
    String(object(object(data.otherSide).postcard).stamp).split('{month}').length !== 2 ||
    ![60, 90, 180, 300, 900, 1800].every((seconds) =>
      nonempty(object(object(data.otherSide).durations)[seconds]),
    ) ||
    String(object(data.otherSide).detail).split('{length}').length !== 2
  )
    errors.push('Invalid lake copy.');
  if (!hasCopy(data.waiting) || !nonempty(object(data.waiting).safety))
    errors.push('Invalid waiting copy.');
  if (
    !hasCopy(data.enough) ||
    !nonempty(object(data.enough).safety) ||
    !nonempty(object(data.enough).closing)
  ) {
    errors.push('Invalid closure copy.');
  }
  const back = object(data.return);
  const within = (value: unknown, keys: string[]) =>
    keys.every((key) => nonempty(object(value)[key]));
  if (
    !refs(back.evidenceIds) ||
    !within(back, ['title', 'arrival', 'minute', 'question', 'keepNotice']) ||
    !within(back.choices, ['ready', 'time', 'lighter', 'letGo']) ||
    !within(back.ready, ['prompt', 'action']) ||
    !within(back.time, ['prompt', 'action']) ||
    !within(back.letGo, ['prompt', 'confirm', 'keep']) ||
    !within(back.results, ['ready', 'time', 'lighter', 'letGo']) ||
    !String(object(back.results).time).includes('{time}')
  )
    errors.push('Invalid return copy.');
  if (
    !Array.isArray(data.durationsSeconds) ||
    JSON.stringify(data.durationsSeconds) !== '[60,180,300,null]'
  ) {
    errors.push('Invalid durations.');
  }
  if (!refs(data.checkInEvidenceIds) || !nonempty(data.globalSafety))
    errors.push('Invalid shared content.');
  return errors;
}
