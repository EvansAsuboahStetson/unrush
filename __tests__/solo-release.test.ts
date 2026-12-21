import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inspectSource } from '../scripts/solo-boundary';
import { getVariantConfig } from '../src/config/variant';
import eas from '../eas.json';

test('R16: a hidden pilot, a native relay, or a network call fails the solo boundary', () => {
  for (const [path, body] of [
    ['app/together.tsx', 'export default () => null'],
    ['src/features/demo.tsx', 'if (false) open("Quiet Together")'],
    ['modules/Transport.swift', 'let task = URLSession.shared'],
    ['src/route.ts', 'new WebSocket(url)'],
    ['src/service.ts', 'fetch(url)'],
    ['src/config.ts', 'const url = "https://example.invalid"'],
    ['app/help.tsx', 'fetch("https://example.invalid")'],
  ])
    expect(inspectSource(path, body)).toBe(false);
});

test('R14/R16: production maps to offline Unrush and contains only the user-opened Help link', () => {
  expect(eas.build.production.distribution).toBe('store');
  expect(getVariantConfig(eas.build.production.env.APP_VARIANT)).toMatchObject({
    bundleIdentifier: 'com.unrush.app',
    scheme: 'unrush',
    name: 'Unrush',
    updatesEnabled: false,
  });
  const rejected: string[] = [];
  for (const root of ['src', 'app', 'modules', 'content']) {
    for (const name of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
      if (!/\.(tsx?|jsx?|swift|m|mm|json)$/.test(name)) continue;
      const file = join(root, name);
      if (!inspectSource(file, readFileSync(file, 'utf8'))) rejected.push(file);
    }
  }
  expect(rejected).toEqual([]);
});

test('R16: both draft privacy surfaces describe the opt-in local boat alert', () => {
  for (const path of ['app/privacy.tsx', 'docs/release/privacy-draft.md']) {
    const text = readFileSync(path, 'utf8').replace(/\s+/g, ' ');
    expect(text).toContain('Reminders are off by default');
    expect(text).toContain('Remind me when it returns');
    expect(text).toContain('A paper boat has returned.');
    expect(text).not.toMatch(/sends no reminders|no reminder is sent/i);
  }
});
