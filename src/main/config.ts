import Store from 'electron-store';
import type { StoredPetConfig } from '../shared/pet.js';

export const BUILTIN_MODEL_ID = 'mao-pro';

const defaults: StoredPetConfig = {
  alwaysOnTop: true,
  autoLaunch: false,
  edgeSnap: true,
  followPointer: true,
  selectedModelId: BUILTIN_MODEL_ID,
  customModels: []
};

export const configStore = new Store<StoredPetConfig>({
  name: 'config',
  defaults
});

export function getConfig(): StoredPetConfig {
  return {
    ...defaults,
    ...configStore.store,
    customModels: configStore.store.customModels ?? []
  };
}

export function patchConfig(patch: Partial<StoredPetConfig>): StoredPetConfig {
  for (const [key, value] of Object.entries(patch) as Array<
    [keyof StoredPetConfig, StoredPetConfig[keyof StoredPetConfig]]
  >) {
    if (value !== undefined) {
      configStore.set(key, value as never);
    }
  }

  return getConfig();
}
