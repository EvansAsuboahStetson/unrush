import type { ExpoConfig } from 'expo/config';
import { getVariantConfig } from './src/config/variant.ts';

const variant = getVariantConfig(process.env.APP_VARIANT);

const config: ExpoConfig = {
  name: variant.name,
  slug: 'unrush',
  version: '1.0.0',
  platforms: ['ios'],
  scheme: variant.scheme,
  icon: variant.icon,
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: variant.bundleIdentifier,
    buildNumber: '1',
    supportsTablet: false,
    infoPlist: { UIBackgroundModes: ['audio'] },
  },
  updates: { enabled: variant.updatesEnabled },
  plugins: [
    'expo-router',
    './plugins/with-simulator-keychain.cjs',
    ['expo-dev-client', { launchMode: 'most-recent', addGeneratedScheme: false }],
    ['expo-build-properties', { ios: { deploymentTarget: '17.0' } }],
    ['expo-secure-store', { faceIDPermission: false }],
    ['expo-sqlite', { useSQLCipher: true }],
    ['expo-splash-screen', { backgroundColor: '#F6F5EF', dark: { backgroundColor: '#14241F' } }],
  ],
};

export default config;
