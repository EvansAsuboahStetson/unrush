import { getVariantConfig } from '../src/config/variant';

test('T13: identities and names are distinct and OTA is disabled', () => {
  const configs = ['development', 'staging', 'production'].map(getVariantConfig);
  expect(configs.map((config) => config.bundleIdentifier)).toEqual([
    'com.unrush.app.dev',
    'com.unrush.app.staging',
    'com.unrush.app',
  ]);
  expect(new Set(configs.map((config) => config.name)).size).toBe(3);
  expect(configs.every((config) => !config.updatesEnabled)).toBe(true);
  expect(() => getVariantConfig(undefined)).toThrow();
  expect(() => getVariantConfig('prod')).toThrow();
});
