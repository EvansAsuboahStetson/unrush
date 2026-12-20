import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { createEncryptedRepository, type Boundary } from '../../src/storage/repository';
import type { Thought } from '../../contracts/domain';

function harness() {
  const file = new DatabaseSync(':memory:');
  let dbExists = false;
  let currentKey: string | null = 'b'.repeat(64);
  let pending = false;
  let failWipe = false;
  let correctCipher = true;
  let allowKey = true;
  let migrationFailure = false;
  let rotated = 0;
  const db = {
    async execAsync(sql: string) {
      if (sql.startsWith('PRAGMA key')) return;
      if (migrationFailure && sql.includes('CREATE TABLE')) {
        file.exec('CREATE TABLE partial_test (x INT)');
        throw Error('synthetic disk failure');
      }
      file.exec(sql);
    },
    async getFirstAsync<T>(sql: string, ...params: SQLInputValue[]): Promise<T | null> {
      if (sql === 'PRAGMA cipher_version')
        return (allowKey ? { cipher_version: 'synthetic' } : null) as T;
      if (sql.includes('sqlite_master') && !correctCipher) throw Error('synthetic key mismatch');
      return (file.prepare(sql).get(...params) ?? null) as T | null;
    },
    async getAllAsync<T>(sql: string, ...params: SQLInputValue[]): Promise<T[]> {
      return file.prepare(sql).all(...params) as T[];
    },
    async runAsync(sql: string, ...params: SQLInputValue[]) {
      return { changes: Number(file.prepare(sql).run(...params).changes) };
    },
    async closeAsync() {},
  };
  const boundary: Boundary = {
    async inspect() {
      return { dbExists, remnants: false, wipePending: pending };
    },
    async getKey() {
      return currentKey;
    },
    async rotateKey() {
      rotated++;
      return (currentKey = 'a'.repeat(64));
    },
    async open() {
      dbExists = true;
      return db;
    },
    async protect() {},
    async markWipe() {
      pending = true;
    },
    async removeFiles() {
      if (failWipe) throw Error('synthetic disk failure');
      file.exec(
        'DROP TABLE IF EXISTS thoughts; DROP TABLE IF EXISTS rating_pairs; DROP TABLE IF EXISTS settings; PRAGMA user_version=0;',
      );
      dbExists = false;
    },
    async removeKey() {
      currentKey = null;
    },
    async clearWipe() {
      pending = false;
    },
  };
  return {
    boundary,
    file,
    counts: () => ({ rotated, pending, dbExists, currentKey }),
    setFailure: (value: boolean) => {
      failWipe = value;
    },
    setCipherFailure: () => {
      correctCipher = false;
    },
    missingKey: () => {
      currentKey = null;
    },
    noCipher: () => {
      allowKey = false;
    },
    failMigration: () => {
      migrationFailure = true;
    },
  };
}
const stamp = '2027-03-14T13:00:00.000Z';
const fixture: Thought = {
  id: 'synthetic',
  drawing: null,
  text: "A <tag> and a 'quote'",
  nextStep: null,
  revisitAt: null,
  status: 'open',
  origin: 'note',
  createdAt: stamp,
  updatedAt: stamp,
  handledAt: null,
};

test('T05: migrations and literal retention, ordering, pagination, update and delete', async () => {
  const { boundary } = harness();
  const repository = createEncryptedRepository(boundary);
  await repository.init();
  await repository.insertThought(fixture);
  await repository.insertThought(fixture);
  await repository.insertThought({ ...fixture, id: 'dated', revisitAt: stamp });
  const page = await repository.listThoughts({ status: 'open', limit: 1, offset: 0 });
  expect(page.items[0].id).toBe('dated');
  expect(page.nextOffset).toBe(1);
  expect(await repository.getThought(fixture.id)).toEqual(fixture);
  await repository.updateThought({ ...fixture, status: 'handled', handledAt: stamp });
  expect(
    (await repository.listThoughts({ status: 'handled', limit: 50, offset: 0 })).items,
  ).toHaveLength(1);
  await repository.deleteThought(fixture.id);
  await repository.deleteThought(fixture.id);
  await expect(repository.updateThought(fixture)).rejects.toMatchObject({ code: 'NOT_FOUND' });
});

test('T10: fresh installs rotate stale keys, lost and wrong keys fail closed', async () => {
  const { boundary, counts, setCipherFailure, missingKey } = harness();
  await createEncryptedRepository(boundary).init();
  expect(counts().rotated).toBe(1);
  setCipherFailure();
  await expect(createEncryptedRepository(boundary).init()).rejects.toMatchObject({
    code: 'STORAGE_UNAVAILABLE',
  });
  missingKey();
  await expect(createEncryptedRepository(boundary).init()).rejects.toMatchObject({
    code: 'STORAGE_UNAVAILABLE',
  });
  expect(counts().rotated).toBe(1);
});

test('T10: absent cipher or failed migration cannot expose a usable database', async () => {
  const noCipher = harness();
  noCipher.noCipher();
  await expect(createEncryptedRepository(noCipher.boundary).init()).rejects.toMatchObject({
    code: 'STORAGE_UNAVAILABLE',
  });
  expect(noCipher.file.prepare('PRAGMA user_version').get()?.user_version).toBe(0);
  const failure = harness();
  failure.failMigration();
  await expect(createEncryptedRepository(failure.boundary).init()).rejects.toMatchObject({
    code: 'STORAGE_UNAVAILABLE',
  });
  expect(
    failure.file.prepare("SELECT name FROM sqlite_schema WHERE name='partial_test'").get(),
  ).toBeUndefined();
});

test('T11: interrupted wipe locks access and completes before next open', async () => {
  const { boundary, setFailure, counts } = harness();
  const repository = createEncryptedRepository(boundary);
  await repository.init();
  await repository.setSettings({ onboardingAccepted: true, reduceMotion: true });
  await repository.insertThought(fixture);
  setFailure(true);
  await expect(repository.wipeAll()).rejects.toMatchObject({ code: 'WIPE_INCOMPLETE' });
  expect(counts().pending).toBe(true);
  await expect(repository.getThought(fixture.id)).rejects.toMatchObject({
    code: 'WIPE_INCOMPLETE',
  });
  setFailure(false);
  const restarted = createEncryptedRepository(boundary);
  await restarted.init();
  expect(counts().pending).toBe(false);
  expect(await restarted.getThought(fixture.id)).toBeNull();
  expect(await restarted.getSettings()).toEqual({ onboardingAccepted: false, reduceMotion: false });
});

test('T18: 1,000 synthetic thoughts fit and paginate without truncation', async () => {
  const { boundary } = harness();
  const repository = createEncryptedRepository(boundary);
  await repository.init();
  for (let index = 0; index < 1000; index++) {
    const id = String(index).padStart(4, '0');
    await repository.insertThought({ ...fixture, id });
  }
  const seen: string[] = [];
  let offset: number | null = 0;
  while (offset !== null) {
    const page: { items: Thought[]; nextOffset: number | null } = await repository.listThoughts({
      status: 'open',
      offset,
      limit: 50,
    });
    expect(page.items).toHaveLength(50);
    seen.push(...page.items.map((thought) => thought.id));
    offset = page.nextOffset;
  }
  expect(new Set(seen).size).toBe(1000);
  expect(seen.at(-1)).toBe('0999');
});

test('version one upgrades in place and a drawing survives retry and removal', async () => {
  const { file, boundary } = harness();
  const repo = createEncryptedRepository(boundary);
  await repo.init();
  await repo.insertThought(fixture);
  await repo.suspend();
  file.exec(
    'DROP INDEX thoughts_return; ALTER TABLE thoughts DROP COLUMN origin; ALTER TABLE thoughts DROP COLUMN drawing; PRAGMA user_version=1',
  );
  await repo.init();
  expect((await repo.getThought(fixture.id))?.text).toBe(fixture.text);
  const boat = { ...fixture, id: 'boat', drawing: '[[[1,2],[3,4]]]' };
  await repo.insertThought(boat);
  await repo.insertThought(boat);
  expect(await repo.getThought('boat')).toEqual(boat);
  await repo.deleteThought('boat');
  expect(await repo.getThought('boat')).toBeNull();
});

test('The Return: schema two keeps thoughts as notes and preserves previously saved ratings', async () => {
  const { file, boundary } = harness();
  const repo = createEncryptedRepository(boundary);
  await repo.init();
  const ratingTable = () =>
    file.prepare("SELECT name FROM sqlite_schema WHERE name='rating_pairs'").get();
  expect(ratingTable()).toBeUndefined();
  await repo.insertThought({ ...fixture, drawing: '[[[1,2]]]' });
  await repo.suspend();
  file.exec(`DROP INDEX thoughts_return; ALTER TABLE thoughts DROP COLUMN origin;
    CREATE TABLE rating_pairs (id TEXT PRIMARY KEY NOT NULL, before_rating INTEGER);
    INSERT INTO rating_pairs VALUES ('synthetic-pair', 3); PRAGMA user_version=2`);
  await repo.init();
  expect(await repo.getThought(fixture.id)).toEqual({ ...fixture, drawing: '[[[1,2]]]' });
  expect(
    file.prepare("SELECT before_rating FROM rating_pairs WHERE id='synthetic-pair'").get(),
  ).toEqual({ before_rating: 3 });
  expect(file.prepare('PRAGMA user_version').get()?.user_version).toBe(3);
  expect(() => file.exec("UPDATE thoughts SET origin='raft'")).toThrow();
  await repo.wipeAll();
  await repo.init();
  expect(ratingTable()).toBeUndefined();
});

test('The Return: the lake shows the earliest returned boat and only whether others are out', async () => {
  const { boundary } = harness();
  const repo = createEncryptedRepository(boundary);
  await repo.init();
  const now = Date.parse('2027-03-14T13:00:00.000Z');
  const at = (minutes: number) => new Date(now + minutes * 60000).toISOString();
  const boat: Thought = { ...fixture, origin: 'boat' };
  expect(await repo.lake(now)).toEqual({ returned: null, held: false });
  await repo.insertThought({ ...boat, id: 'undated' });
  await repo.insertThought({ ...fixture, id: 'note', revisitAt: at(-60) });
  await repo.insertThought({
    ...boat,
    id: 'handled',
    revisitAt: at(-90),
    status: 'handled',
    handledAt: at(-1),
  });
  expect(await repo.lake(now)).toEqual({ returned: null, held: false });
  await repo.insertThought({ ...boat, id: 'later', revisitAt: at(1) });
  expect(await repo.lake(now)).toEqual({ returned: null, held: true });
  await repo.insertThought({ ...boat, id: 'second', revisitAt: at(-5) });
  await repo.insertThought({ ...boat, id: 'first', revisitAt: at(-30) });
  await repo.insertThought({ ...boat, id: 'exact', revisitAt: at(0) });
  expect(await repo.lake(now)).toEqual({
    returned: 'first',
    held: true,
  });
  await repo.deleteThought('later');
  expect((await repo.lake(now)).held).toBe(false);
});

test('export snapshot includes handled and open items beyond one page, excluding deleted items', async () => {
  const { boundary } = harness();
  const repository = createEncryptedRepository(boundary);
  await repository.init();
  for (let i = 0; i < 52; i++) {
    await repository.insertThought({ ...fixture, id: String(i), text: 'Synthetic ' + i });
  }
  await repository.insertThought({ ...fixture, status: 'handled', handledAt: stamp });
  await repository.deleteThought('0');
  const snapshot = await repository.savedThoughts();
  expect(snapshot).toHaveLength(52);
  expect(snapshot.some((t) => t.id === '0')).toBe(false);
  expect(snapshot.some((t) => t.status === 'handled')).toBe(true);
  await repository.suspend();
  await expect(repository.savedThoughts()).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' });
});
