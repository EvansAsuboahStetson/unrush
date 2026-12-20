import type { Repository, Thought } from '../../contracts/domain';
import { AppError } from '../domain/errors';
import { migrate } from './migrations';

type Bind = string | number | null;
export interface Database {
  execAsync(sql: string): Promise<void>;
  getFirstAsync<T>(sql: string, ...params: Bind[]): Promise<T | null>;
  getAllAsync<T>(sql: string, ...params: Bind[]): Promise<T[]>;
  runAsync(sql: string, ...params: Bind[]): Promise<{ changes: number }>;
  closeAsync(): Promise<void>;
}
export interface Boundary {
  cancelBoat?: (id: string) => Promise<void>;
  inspect(): Promise<{ dbExists: boolean; remnants: boolean; wipePending: boolean }>;
  getKey(): Promise<string | null>;
  rotateKey(): Promise<string>;
  open(): Promise<Database>;
  protect(): Promise<void>;
  markWipe(): Promise<void>;
  removeFiles(): Promise<void>;
  removeKey(): Promise<void>;
  clearWipe(): Promise<void>;
}
type EncryptedRepository = Repository & { suspend(): Promise<void> };
const thoughtColumns =
  'id,text,drawing,next_step AS nextStep,revisit_at AS revisitAt,status,origin,created_at AS createdAt,updated_at AS updatedAt,handled_at AS handledAt';
const equalFields = <T extends object>(a: T, b: T) =>
  Object.keys(a).every((key) => a[key as keyof T] === b[key as keyof T]);

export function createEncryptedRepository(boundary: Boundary): EncryptedRepository {
  let connection: Database | null = null;
  let unavailableForWipe = false;
  let queue: Promise<unknown> = Promise.resolve();

  function serial<T>(operation: () => Promise<T>): Promise<T> {
    const result = queue.then(operation).catch((error: unknown) => {
      if (error instanceof AppError) throw error;
      throw new AppError('STORAGE_UNAVAILABLE');
    });
    queue = result.catch(() => undefined);
    return result;
  }
  const wipeError = () =>
    new AppError(
      'WIPE_INCOMPLETE',
      'Deletion is incomplete. Try again to finish deleting local data.',
    );
  const withDB = <T>(operation: (db: Database) => Promise<T>) =>
    serial(() => {
      if (unavailableForWipe) throw wipeError();
      if (!connection) throw new AppError('STORAGE_UNAVAILABLE');
      return operation(connection);
    });
  async function close() {
    if (!connection) return;
    await connection.closeAsync();
    connection = null;
  }
  async function finishWipe() {
    unavailableForWipe = true;
    try {
      await boundary.markWipe();
      await close();
      await boundary.removeFiles();
      await boundary.removeKey();
      const files = await boundary.inspect();
      if (files.dbExists || files.remnants || (await boundary.getKey()) !== null) throw wipeError();
      await boundary.clearWipe();
      unavailableForWipe = false;
    } catch {
      throw wipeError();
    }
  }

  return {
    init: () =>
      serial(async () => {
        if (unavailableForWipe) throw wipeError();
        if (connection) return;
        let files = await boundary.inspect();
        if (files.wipePending) {
          await finishWipe();
          files = await boundary.inspect();
        }
        if (!files.dbExists && files.remnants) throw new AppError('CORRUPT_DATA');
        const key = files.dbExists ? await boundary.getKey() : await boundary.rotateKey();
        if (!key || !/^[0-9a-f]{64}$/.test(key)) throw new AppError('STORAGE_UNAVAILABLE');
        const candidate = await boundary.open();
        try {
          await candidate.execAsync(`PRAGMA key = "x'${key}'"`);
          const cipher = await candidate.getFirstAsync<{ cipher_version: string }>(
            'PRAGMA cipher_version',
          );
          if (!cipher?.cipher_version) throw new Error('Cipher unavailable.');
          await candidate.getFirstAsync('SELECT count(*) FROM sqlite_master');
          await boundary.protect();
          await candidate.execAsync('PRAGMA secure_delete=ON');
          await migrate(candidate);
          await boundary.protect();
          connection = candidate;
        } catch {
          await candidate.closeAsync().catch(() => undefined);
          throw new AppError('STORAGE_UNAVAILABLE');
        }
      }),
    suspend: () => serial(close),
    wipeAll: () => serial(finishWipe),
    savedThoughts: () =>
      withDB((db) =>
        db.getAllAsync<Thought>(`SELECT ${thoughtColumns} FROM thoughts ORDER BY created_at, id`),
      ),
    listThoughts: ({ status, offset, limit }) =>
      withDB(async (db) => {
        if (
          !Number.isSafeInteger(offset) ||
          offset < 0 ||
          !Number.isSafeInteger(limit) ||
          limit < 1 ||
          limit > 50
        ) {
          throw new AppError('VALIDATION');
        }
        const items = await db.getAllAsync<Thought>(
          `SELECT ${thoughtColumns} FROM thoughts WHERE status=? ORDER BY (revisit_at IS NULL), revisit_at, created_at, id LIMIT ? OFFSET ?`,
          status,
          limit + 1,
          offset,
        );
        return {
          items: items.slice(0, limit),
          nextOffset: items.length > limit ? offset + limit : null,
        };
      }),
    getThought: (id) =>
      withDB((db) =>
        db.getFirstAsync<Thought>(`SELECT ${thoughtColumns} FROM thoughts WHERE id=?`, id),
      ),
    insertThought: (t) =>
      withDB(async (db) => {
        const result = await db.runAsync(
          'INSERT INTO thoughts (id,text,next_step,revisit_at,status,origin,created_at,updated_at,handled_at,drawing) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING',
          t.id,
          t.text,
          t.nextStep,
          t.revisitAt,
          t.status,
          t.origin,
          t.createdAt,
          t.updatedAt,
          t.handledAt,
          t.drawing ?? null,
        );
        if (!result.changes) {
          const old = await db.getFirstAsync<Thought>(
            `SELECT ${thoughtColumns} FROM thoughts WHERE id=?`,
            t.id,
          );
          if (!old || !equalFields({ ...t, drawing: t.drawing ?? null }, old))
            throw new AppError('CORRUPT_DATA');
        }
      }),
    updateThought: (t) =>
      withDB(async (db) => {
        const result = await db.runAsync(
          'UPDATE thoughts SET text=?,next_step=?,revisit_at=?,status=?,updated_at=?,handled_at=?,drawing=? WHERE id=?',
          t.text,
          t.nextStep,
          t.revisitAt,
          t.status,
          t.updatedAt,
          t.handledAt,
          t.drawing ?? null,
          t.id,
        );
        if (!result.changes) throw new AppError('NOT_FOUND');
        if (t.origin === 'boat') await boundary.cancelBoat?.(t.id).catch(() => undefined);
      }),
    deleteThought: (id) =>
      withDB(async (db) => {
        await db.runAsync('DELETE FROM thoughts WHERE id=?', id);
        await boundary.cancelBoat?.(id).catch(() => undefined);
      }),
    lake: (nowMs) =>
      withDB(async (db) => {
        if (!Number.isFinite(nowMs)) throw new AppError('VALIDATION');
        const now = new Date(nowMs).toISOString();
        const returned = await db.getFirstAsync<{ id: string }>(
          `SELECT id FROM thoughts WHERE origin='boat' AND status='open' AND revisit_at IS NOT NULL AND revisit_at<=? ORDER BY revisit_at, created_at, id LIMIT 1`,
          now,
        );
        const out = await db.getFirstAsync<{ held: number }>(
          "SELECT EXISTS(SELECT 1 FROM thoughts WHERE origin='boat' AND status='open' AND revisit_at>?) AS held",
          now,
        );
        return { returned: returned?.id ?? null, held: out?.held === 1 };
      }),
    getSettings: () =>
      withDB(async (db) => {
        const row = await db.getFirstAsync<{ onboarding_accepted: number; reduce_motion: number }>(
          'SELECT onboarding_accepted,reduce_motion FROM settings WHERE id=1',
        );
        if (!row) throw new AppError('CORRUPT_DATA');
        return {
          onboardingAccepted: row.onboarding_accepted === 1,
          reduceMotion: row.reduce_motion === 1,
        };
      }),
    setSettings: (settings) =>
      withDB(async (db) => {
        const result = await db.runAsync(
          'UPDATE settings SET onboarding_accepted=?,reduce_motion=? WHERE id=1',
          Number(settings.onboardingAccepted),
          Number(settings.reduceMotion),
        );
        if (!result.changes) throw new AppError('CORRUPT_DATA');
      }),
  };
}
