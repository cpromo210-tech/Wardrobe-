// Web storage: the same localStorage keys as the live web app, so the same closet shows up.
import { PREFIX, type Key } from './model.ts';
import { memoryPhotos, type KV } from './store.ts';

export const kv: KV = {
  async get(k: Key) { return localStorage.getItem(PREFIX + '_' + k); },
  async set(k: Key, v: string) { localStorage.setItem(PREFIX + '_' + k, v); },
};

// shortcut: web photos stay inline in the lists (memory store reports nothing saved, so save() keeps them inline).
// Upgrade to the IndexedDB wd1_photos store before the web version replaces the live link (phase 6).
const mem = memoryPhotos();
export const photos = { ...mem, put: async () => { throw new Error('web photos stay inline'); } };
