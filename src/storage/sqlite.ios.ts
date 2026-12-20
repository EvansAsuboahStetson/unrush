import { lakeTools } from '../platform/lake';
import { openDatabaseAsync } from 'expo-sqlite';
import { nativePrivacy } from '../platform/privacy-cover.ios';
import { getKey, removeKey, rotateKey } from './key.ios';
import { createEncryptedRepository } from './repository';

export function createIOSRepository() {
  return createEncryptedRepository({
    cancelBoat: async (id) => lakeTools().cancelBoat(id),
    inspect: () => nativePrivacy().inspect(),
    getKey,
    rotateKey,
    open: async () =>
      openDatabaseAsync('unrush.db', { useNewConnection: true }, await nativePrivacy().directory()),
    protect: () => nativePrivacy().protect(),
    markWipe: () => nativePrivacy().markWipe(),
    removeFiles: () => nativePrivacy().removeFiles(),
    removeKey,
    clearWipe: () => nativePrivacy().clearWipe(),
  });
}
