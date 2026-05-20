import type { PetApi } from '../shared/pet';

declare global {
  interface Window {
    pet: PetApi;
  }
}

export {};
