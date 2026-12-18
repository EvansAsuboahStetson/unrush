import { stream } from './eclipse-stream.ts';
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { circle, addStar, change, view, type Circle, type Action } from '../src/domain/together.ts';

const opaque = () => randomBytes(24).toString('hex');
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const day = 86400000;
function requireValue(value: unknown): asserts value {
  if (!value) throw Error('Unavailable');
}
export function relay(db: DatabaseSync, now = Date.now) {
  db.exec(`PRAGMA secure_delete=ON;
 CREATE TABLE IF NOT EXISTS circles(id TEXT PRIMARY KEY, data TEXT, expiry INTEGER);
 CREATE TABLE IF NOT EXISTS access(token TEXT PRIMARY KEY, room TEXT, member TEXT);
 CREATE TABLE IF NOT EXISTS tickets(code TEXT PRIMARY KEY, room TEXT, owner TEXT, expiry INTEGER);
 CREATE TABLE IF NOT EXISTS reports(room TEXT, subject TEXT, expiry INTEGER);
 CREATE TABLE IF NOT EXISTS banned(member TEXT PRIMARY KEY);`);
  const moments = new Map<string, Circle['moments']>();
  const passes = new Map<
    string,
    { room: string; id: string; other: string; until: number; expires: number }
  >();
  const limits = new Map<string, number>();
  const cleanup = setInterval(() => {
    limits.clear();
    for (const [key, pass] of passes) if (pass.expires <= now()) passes.delete(key);
    const t = now();
    for (const [key, sessions] of moments) {
      const live = sessions.filter((s) => s.until > t);
      if (live.length) moments.set(key, live);
      else moments.delete(key);
    }
    for (const table of ['circles', 'tickets', 'reports'])
      db.prepare('DELETE FROM ' + table + ' WHERE expiry<=?').run(t);
    db.exec(
      'DELETE FROM access WHERE room NOT IN (SELECT id FROM circles); DELETE FROM banned WHERE member NOT IN (SELECT member FROM access)',
    );
  }, 30000);
  cleanup.unref();
  function limit(key: string, n: number) {
    const count = (limits.get(key) ?? 0) + 1;
    requireValue(count <= n);
    limits.set(key, count);
  }
  function execute(
    action: Action | { op: 'duet'; to: string } | { op: 'create' | 'join' | 'code'; code?: string },
    credential: string,
  ) {
    const t = now();
    const op = action.op;
    const auth = db
      .prepare(
        'SELECT room,member FROM access WHERE token=? AND member NOT IN (SELECT member FROM banned)',
      )
      .get(hash(credential));
    let room = String(auth?.room ?? ''),
      id = String(auth?.member ?? '');
    let token: string | undefined, code: string | undefined;
    const entering = op === 'create' || op === 'join';
    if (entering) {
      limit('new', 60);
      room = opaque();
      id = opaque();
      token = opaque();
      if (op === 'join') {
        requireValue(typeof action.code === 'string');
        const digest = hash(action.code);
        const ticket = db
          .prepare('SELECT room FROM tickets WHERE code=? AND expiry>?')
          .get(digest, t);
        requireValue(ticket);
        room = String(ticket.room);
        db.prepare('DELETE FROM tickets WHERE code=?').run(digest);
      }
    } else {
      requireValue(auth);
      limit(id, 100);
    }
    const row = db.prepare('SELECT data FROM circles WHERE id=? AND expiry>?').get(room, t);
    requireValue(op === 'create' || row);
    const c: Circle = circle();
    if (row) c.members = JSON.parse(String(row.data));
    c.moments = structuredClone(moments.get(room) ?? []);
    let ticket: string | undefined;
    if (action.op === 'duet') {
      const other = action.to;
      const pair = c.moments.find(
        (m) =>
          m.open &&
          m.until > t &&
          ((m.from === id && m.to === other) || (m.from === other && m.to === id)),
      );
      requireValue(pair);
      limit('duet:' + id, 12);
      ticket = opaque();
      passes.set(ticket, { room, id, other, until: pair.until, expires: t + 15000 });
    } else if (entering && token) {
      addStar(c, id);
      db.prepare('INSERT INTO access VALUES(?,?,?)').run(hash(token), room, id);
    } else if (op === 'code') {
      requireValue(c.members.length < 6);
      limit('code:' + id, 5);
      code = randomBytes(8).toString('hex').toUpperCase();
      db.prepare('DELETE FROM tickets WHERE owner=?').run(id);
      db.prepare('INSERT INTO tickets VALUES(?,?,?,?)').run(hash(code), room, id, t + 600000);
    } else {
      if (op === 'invite') limit('invite:' + id, 2);
      if (op === 'glow') limit('glow:' + id, 30);
      change(c, id, action as Action, t);
      if (op === 'report' && 'to' in action)
        db.prepare('INSERT INTO reports VALUES(?,?,?)').run(room, action.to, t + 7 * day);
      if (op === 'leave') {
        db.prepare('DELETE FROM access WHERE member=?').run(id);
        db.prepare('DELETE FROM tickets WHERE owner=?').run(id);
      }
    }
    if (c.members.length === 0) db.prepare('DELETE FROM circles WHERE id=?').run(room);
    else if (op !== 'read' && op !== 'duet')
      db.prepare('INSERT OR REPLACE INTO circles VALUES(?,?,?)').run(
        room,
        JSON.stringify(c.members),
        t + 30 * day,
      );
    const result = { token, code, ticket, sky: op === 'leave' ? undefined : view(c, id, t) };
    db.exec('COMMIT');
    moments.set(room, c.moments);
    prune();
    return result;
  }
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'GET' && req.url === '/health') {
      res.end('{"ok":true}');
      return;
    }
    try {
      requireValue(
        req.method === 'POST' &&
          req.url === '/circle' &&
          req.headers['content-type'] === 'application/json',
      );
      limit('total', 3000);
      let body = '';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        body += chunk;
        requireValue(body.length < 1024);
      }
      const input = JSON.parse(body);
      const bearer = req.headers.authorization ?? '';
      db.exec('BEGIN IMMEDIATE');
      try {
        const response = execute(input, bearer.startsWith('Bearer ') ? bearer.slice(7) : '');
        res.end(JSON.stringify(response));
      } catch {
        if (db.isTransaction) db.exec('ROLLBACK');
        throw Error('Denied');
      }
    } catch {
      res.writeHead(403);
      res.end('{}');
    }
  });
  const prune = stream(
    server,
    (key) => {
      const pass = passes.get(key);
      passes.delete(key);
      return pass && pass.expires > now() ? pass : undefined;
    },
    ({ room, id, other, until }) =>
      until > now() &&
      !!moments
        .get(room)
        ?.some(
          (m) =>
            m.open &&
            m.until === until &&
            ((m.from === id && m.to === other) || (m.to === id && m.from === other)),
        ),
  );
  server.requestTimeout = 10000;
  server.on('close', () => clearInterval(cleanup));
  return server;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.umask(0o077);
  const path = process.env.UNRUSH_CIRCLE_DB;
  requireValue(path);
  const hosted = !!process.env.RAILWAY_SERVICE_ID;
  if (hosted)
    requireValue(
      process.env.RAILWAY_VOLUME_MOUNT_PATH === '/data' && path === '/data/circles.sqlite',
    );
  const db = new DatabaseSync(path);
  const server = relay(db);
  server.listen(Number(process.env.PORT ?? 8787), hosted ? '0.0.0.0' : '127.0.0.1');
  process.once('SIGTERM', () => server.close(() => db.close()));
}
