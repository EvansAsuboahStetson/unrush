import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
const base = 'dist/site';
for (const page of ['index.html', 'privacy/index.html', 'support/index.html']) {
  const html = readFileSync(join(base, page), 'utf8');
  assert.match(html, /<h1/);
  if (page === 'index.html') {
    assert(html.includes('Put your phone face down.'));
    assert.deepEqual(
      [...html.matchAll(/<summary>(.*?)<\/summary>/g)].map((m) => m[1]),
      ['The Other Side', 'Notice the moment', 'See it differently'],
    );
    assert.doesNotMatch(html, /Close my day|Waiting Room/i);
  }
  if (page === 'privacy/index.html') {
    assert.match(html, /Reminders are off by default/);
    assert.match(html, /A paper boat has returned/);
    assert.match(html, /Draft for review/);
  }
  assert.match(html, /Privacy/);
  assert.match(html, /Support/);
  for (const [, path] of html.matchAll(/(?:href|src)="([^"#]+)[^"]*"/g)) {
    assert(!path.includes(':') && !path.startsWith('/'), path);
    assert(existsSync(join(base, dirname(page), path)), path);
  }
}
for (const name of ['moon.png', 'sky-day.jpg', 'sky-night.jpg', 'sky-dusk.jpg'])
  assert.deepEqual(readFileSync(join(base, name)), readFileSync('assets/' + name));
assert.doesNotMatch(
  readFileSync(join(base, 'sky.js'), 'utf8'),
  /fetch\(|WebSocket|localStorage|sendBeacon|\.cookie/,
);
console.log('Static pages, local references and original artwork verified.');
