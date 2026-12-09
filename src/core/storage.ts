import type { RepForgePersistedState } from './types';

/**
 * Platform-agnostic persistence interface.
 * Web PWA uses IndexedDB; a future React Native / Expo build swaps this
 * adapter for expo-sqlite or AsyncStorage without touching store/core logic.
 */
export interface StorageAdapter {
  load(): Promise<RepForgePersistedState | null>;
  save(state: RepForgePersistedState): Promise<void>;
  clear(): Promise<void>;
}
