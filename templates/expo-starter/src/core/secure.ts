// Secure storage for small sensitive values (tokens, keys) only.
// Backed by the platform keychain/keystore. Never store large blobs here.
import * as SecureStore from 'expo-secure-store';
import { logger } from './logger';

export const secure = {
  async get(key: string): Promise<string | null> {
    if (!(await SecureStore.isAvailableAsync())) {
      logger.warn('SecureStore unavailable on this device');
      return null;
    }
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string): Promise<void> {
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },
  async remove(key: string): Promise<void> {
    await SecureStore.deleteItemAsync(key);
  },
};
