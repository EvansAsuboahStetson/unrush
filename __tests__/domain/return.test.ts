import { visibleLake } from '../../src/domain/revisit';
import type { Repository, Thought } from '../../contracts/domain';
import {
  createThought,
  dockBoat,
  editThought,
  lightenBoat,
  sailAgain,
  releaseBoat,
} from '../../src/application/waiting-room';

const start = Date.parse('2027-03-13T22:00:00.000Z');
function setup() {
  const rows = new Map<string, Thought>();
  let now = start;
  const repository = {
    getThought: async (id: string) => rows.get(id) ?? null,
    insertThought: async (t: Thought) => void rows.set(t.id, t),
    updateThought: async (t: Thought) => void rows.set(t.id, t),
  } as unknown as Repository;
  const deps = { repository, clock: { nowMs: () => now }, ids: { next: () => 'boat-1' } };
  return { rows, deps, later: (ms: number) => (now += ms) };
}
const iso = (ms: number) => new Date(ms).toISOString();

test('a kept paper boat remembers its origin through edits; other thoughts are notes', async () => {
  const { rows, deps } = setup();
  await createThought(
    { text: 'Synthetic boat', revisitAt: iso(start + 3600000) },
    deps,
    undefined,
    'boat',
  );
  expect(rows.get('boat-1')?.origin).toBe('boat');
  await editThought('boat-1', { text: 'Edited', revisitAt: iso(start + 7200000) }, deps);
  expect(rows.get('boat-1')).toMatchObject({ origin: 'boat', text: 'Edited' });
  rows.clear();
  await createThought({ text: 'Synthetic note' }, deps);
  expect(rows.get('boat-1')?.origin).toBe('note');
});

test('ready to handle it brings the boat ashore: open, undated, with an optional next step', async () => {
  const { rows, deps, later } = setup();
  await createThought(
    { text: 'Synthetic boat', nextStep: 'old', revisitAt: iso(start + 60000) },
    deps,
    undefined,
    'boat',
  );
  later(120000);
  const docked = await dockBoat('boat-1', '  Write the first line  ', deps);
  expect(docked).toMatchObject({
    status: 'open',
    revisitAt: null,
    nextStep: 'Write the first line',
    origin: 'boat',
    handledAt: null,
    updatedAt: iso(start + 120000),
  });
  expect(rows.get('boat-1')).toEqual(docked);
  await expect(dockBoat('boat-1', '', deps)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  rows.set('boat-1', { ...docked, revisitAt: iso(start) });
  await dockBoat('boat-1', '', deps);
  expect(rows.get('boat-1')?.nextStep).toBeNull();
  rows.set('boat-1', { ...docked, revisitAt: iso(start) });
  await expect(dockBoat('boat-1', 'x'.repeat(301), deps)).rejects.toMatchObject({
    code: 'VALIDATION',
  });
});

test('needing more time sails the boat out again only to a future time', async () => {
  const { rows, deps, later } = setup();
  await createThought(
    { text: 'Synthetic boat', revisitAt: iso(start + 60000) },
    deps,
    undefined,
    'boat',
  );
  later(120000);
  await expect(sailAgain('boat-1', iso(start + 60000), deps)).rejects.toMatchObject({
    code: 'VALIDATION',
  });
  const next = iso(start + 86400000);
  await sailAgain('boat-1', next, deps);
  await expect(lightenBoat('boat-1', deps)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  expect(rows.get('boat-1')).toMatchObject({ status: 'open', revisitAt: next, origin: 'boat' });
});

test('feeling lighter keeps the boat as handled rather than deleting it', async () => {
  const { rows, deps, later } = setup();
  await createThought(
    { text: 'Synthetic boat', revisitAt: iso(start + 60000) },
    deps,
    undefined,
    'boat',
  );
  later(120000);
  await lightenBoat('boat-1', deps);
  expect(rows.get('boat-1')).toMatchObject({
    status: 'handled',
    handledAt: iso(start + 120000),
    text: 'Synthetic boat',
  });
});

test('a resting lake shows a light only for a future boat', () => {
  const lake = { returned: 'due', held: false };
  expect(visibleLake(lake, true)).toBeNull();
  expect(visibleLake({ ...lake, held: true }, true)).toEqual({ returned: null, held: true });
  expect(visibleLake(lake, false)).toEqual(lake);
});
test('a stale confirmation cannot delete a note', async () => {
  const { deps, rows } = setup();
  await createThought({ text: 'Synthetic note' }, deps);
  await expect(releaseBoat('boat-1', deps)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  expect(rows.size).toBe(1);
});
