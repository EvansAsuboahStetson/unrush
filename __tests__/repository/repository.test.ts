import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { createEncryptedRepository, type Boundary } from '../../src/storage/repository';
import type { RatingPair, Thought } from '../../contracts/domain';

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

test('T09: identical same-ID rating retries are idempotent', async () => {
  const { boundary, file } = harness();
  const repository = createEncryptedRepository(boundary);
  await repository.init();
  const pair: RatingPair = {
    id: 'synthetic-pair',
    experience: 'slow',
    before: 0,
    after: 10,
    contentVersion: '1.0.0-draft.1',
    createdAt: stamp,
  };
  await repository.saveRatingPair(pair);
  await repository.saveRatingPair(pair);
  await expect(repository.saveRatingPair({ ...pair, after: 0 })).rejects.toMatchObject({
    code: 'CORRUPT_DATA',
  });
  expect(file.prepare('SELECT count(*) AS total FROM rating_pairs').get()?.total).toBe(1);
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

test('T18: 1,000 synthetic thoughts and rating pairs fit and paginate without truncation', async () => {
  const { boundary, file } = harness();
  const repository = createEncryptedRepository(boundary);
  await repository.init();
  for (let index = 0; index < 1000; index++) {
    const id = String(index).padStart(4, '0');
    await repository.insertThought({ ...fixture, id });
    await repository.saveRatingPair({
      id,
      experience: 'slow',
      before: 0,
      after: 10,
      contentVersion: '1.0.0-draft.1',
      createdAt: stamp,
    });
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
  expect(file.prepare('SELECT count(*) AS total FROM rating_pairs').get()?.total).toBe(1000);
});

test('version one upgrades in place and a drawing survives retry and removal', async () => {
  const { file, boundary } = harness();
  const repo = createEncryptedRepository(boundary);
  await repo.init();
  await repo.insertThought(fixture);
  await repo.suspend();
  file.exec('ALTER TABLE thoughts DROP COLUMN drawing; PRAGMA user_version=1');
  await repo.init();
  expect((await repo.getThought(fixture.id))?.text).toBe(fixture.text);
  const boat = { ...fixture, id: 'boat', drawing: '[[[1,2],[3,4]]]' };
  await repo.insertThought(boat);
  await repo.insertThought(boat);
  expect(await repo.getThought('boat')).toEqual(boat);
  await repo.deleteThought('boat');
  expect(await repo.getThought('boat')).toBeNull();
});
