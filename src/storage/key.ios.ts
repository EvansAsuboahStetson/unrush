import { getRandomBytesAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

const key = 'database-key';
function options(): SecureStore.SecureStoreOptions {
  const bundleId = Constants.expoConfig?.ios?.bundleIdentifier;
  if (!bundleId) throw new Error('App identity unavailable.');
  return {
    keychainService: `${bundleId}.unrush.database`,
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  };
}
export const getKey = () => SecureStore.getItemAsync(key, options());
export const removeKey = () => SecureStore.deleteItemAsync(key, options());
export async function rotateKey() {
  const bytes = await getRandomBytesAsync(32);
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  bytes.fill(0);
  await removeKey();
  await SecureStore.setItemAsync(key, hex, options());
  return hex;
}
