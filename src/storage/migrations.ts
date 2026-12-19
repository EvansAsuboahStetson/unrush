import type { Database } from './repository';

export async function migrate(db: Database) {
  const version = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))
    ?.user_version;
  if (version === 3) return;
  if (version !== 0 && version !== 1 && version !== 2) throw new Error('Unsupported schema.');
  await db.execAsync('BEGIN IMMEDIATE');
  try {
    if (version === 0)
      await db.execAsync(`
      CREATE TABLE thoughts (
        id TEXT PRIMARY KEY NOT NULL,
        text TEXT NOT NULL CHECK(length(text) BETWEEN 1 AND 1000),
        next_step TEXT CHECK(next_step IS NULL OR length(next_step) <= 300),
        revisit_at TEXT, status TEXT NOT NULL CHECK(status IN ('open','handled')),
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL, handled_at TEXT,
        CHECK((status='open' AND handled_at IS NULL) OR (status='handled' AND handled_at IS NOT NULL))
      );
      CREATE INDEX thoughts_order ON thoughts(status,revisit_at,created_at,id);
      CREATE TABLE settings (
        id INTEGER PRIMARY KEY CHECK(id=1),
        onboarding_accepted INTEGER NOT NULL CHECK(onboarding_accepted IN(0,1)),
        reduce_motion INTEGER NOT NULL CHECK(reduce_motion IN(0,1))
      );
      INSERT INTO settings VALUES (1,0,0);
    `);
    if (version <= 1)
      await db.execAsync(
        'ALTER TABLE thoughts ADD COLUMN drawing TEXT CHECK(drawing IS NULL OR length(drawing)<=18000);',
      );
    // Ratings are session-only from schema 3; secure_delete overwrites the dropped pages.
    await db.execAsync(`
      ALTER TABLE thoughts ADD COLUMN origin TEXT NOT NULL DEFAULT 'note' CHECK(origin IN ('note','boat'));
      CREATE INDEX thoughts_return ON thoughts(origin,status,revisit_at);
      DROP TABLE IF EXISTS rating_pairs;
      PRAGMA user_version=3;
      COMMIT;
    `);
  } catch {
    await db.execAsync('ROLLBACK').catch(() => undefined);
    throw new Error('Migration failed.');
  }
}
