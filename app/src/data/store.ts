// Load and save the closet. Lists are saved under the wd1 keys without photos;
// photos go to a separate photo store, one per piece id.
// Rule: a photo is only left out of the saved list once the photo store has it. Nothing is lost if storage fails.
import { KEYS, emptyState, newId, type Key, type State } from './model.ts';
import { makeBackup, parseBackup, type Parsed } from './backup.ts';
import type { Piece } from '../engine/outfits.ts';

/** Text storage by wd1 key (files on the phone, localStorage on the web). */
export interface KV {
  get(key: Key): Promise<string | null>;
  set(key: Key, value: string): Promise<void>;
}
/** Photo storage by piece id. put takes a data URL and returns what <Image> should show. */
export interface PhotoStore {
  all(): Promise<Record<string, string>>;
  put(id: string, dataUrl: string): Promise<string>;
  dataUrl(id: string): Promise<string | null>;
  remove(id: string): Promise<void>;
  /** True when photos stay inside the saved lists (the web build, until phase 6). */
  inline?: boolean;
}

export type SaveResult = { ok: boolean; photosOk: boolean };

const items = (s: State): Piece[] => [...s.closet, ...s.wish];

export function createRepo(kv: KV, photos: PhotoStore) {
  let have: Record<string, string> = {}; // id -> stored photo src
  let photosUp = true;

  /** Lists without photos the store already holds. */
  const bare = (list: Piece[]) => list.map((p) => {
    if (!p.img || have[p.id] !== p.img) return p;
    const { img, ...rest } = p;
    return rest as Piece;
  });

  async function syncPhotos(s: State): Promise<boolean> {
    if (photos.inline) return true; // this store keeps photos in the lists on purpose; nothing to move
    if (!photosUp) return false;
    let ok = true;
    for (const p of items(s)) {
      if (typeof p.img !== 'string' || have[p.id] === p.img || !p.img.startsWith('data:')) continue;
      try {
        const src = await photos.put(p.id, p.img);
        if ((await photos.dataUrl(p.id)) !== p.img) throw new Error('read back differs');
        have[p.id] = src;
        p.img = src;
      } catch { ok = false; } // photo stays inline in the list, so it is still saved
    }
    return ok;
  }

  async function save(s: State): Promise<SaveResult> {
    const photosOk = await syncPhotos(s);
    const vals: Record<Key, unknown> = { ...s, closet: bare(s.closet), wish: bare(s.wish) };
    try {
      for (const k of KEYS) await kv.set(k, JSON.stringify(vals[k]));
      return { ok: true, photosOk };
    } catch {
      return { ok: false, photosOk };
    }
  }

  async function load(): Promise<{ state: State; photosOk: boolean; moved: number }> {
    const s = emptyState() as Record<Key, unknown>;
    let allRead = true;
    for (const k of KEYS) {
      try {
        const raw = await kv.get(k);
        if (raw != null) s[k] = JSON.parse(raw);
      } catch { allRead = false; } // keep the default, like the web app's L()
    }
    const state = s as State;
    for (const p of items(state)) if (!p.id) p.id = newId();

    try { have = await photos.all(); photosUp = true; } catch { have = {}; photosUp = false; }

    // Attach stored photos, then move any photos still inline (old data, failed saves) into the store.
    const inline = items(state).filter((p) => typeof p.img === 'string' && p.img.startsWith('data:'));
    for (const p of items(state)) if (!p.img && have[p.id]) p.img = have[p.id];
    let moved = 0;
    if (inline.length && photosUp) {
      const before = Object.keys(have).length;
      const r = await save(state);
      moved = Object.keys(have).length - before;
      if (!r.ok) moved = 0;
    }

    // Remove photos of deleted pieces. Only when every list was read, so a broken file never wipes photos.
    if (allRead && photosUp) {
      const live = new Set(items(state).map((p) => p.id));
      for (const id of Object.keys(have)) if (!live.has(id)) {
        try { await photos.remove(id); delete have[id]; } catch { /* try again next start */ }
      }
    }
    return { state, photosOk: photosUp, moved };
  }

  /** Backup object with every photo inline, ready for JSON.stringify. */
  async function exportBackup(s: State, saved: string) {
    const withPhoto = async (p: Piece) => {
      if (!p.img || p.img.startsWith('data:')) return p;
      const d = await photos.dataUrl(p.id);
      return d ? { ...p, img: d } : p;
    };
    const b = makeBackup({ ...s, closet: await Promise.all(s.closet.map(withPhoto)), wish: await Promise.all(s.wish.map(withPhoto)) }, saved);
    return { backup: b, photos: items({ ...s, closet: b.closet, wish: b.wish } as State).filter((p) => p.img).length };
  }

  /** Read a backup and save it as the current closet. Throws BackupError on a bad file. */
  async function importBackup(text: string, current?: State): Promise<Parsed & SaveResult> {
    const parsed = parseBackup(text, current);
    const r = await save(parsed.state);
    return { ...parsed, ...r };
  }

  return { load, save, exportBackup, importBackup };
}
export type Repo = ReturnType<typeof createRepo>;

/** In-memory stores, for tests and as a fallback. */
export function memoryKV(seed: Partial<Record<Key, string>> = {}): KV & { data: Record<string, string> } {
  const data: Record<string, string> = { ...seed };
  return { data, get: async (k) => data[k] ?? null, set: async (k, v) => { data[k] = v; } };
}
export function memoryPhotos(): PhotoStore & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return {
    data,
    all: async () => ({ ...data }),
    put: async (id, d) => (data[id] = d),
    dataUrl: async (id) => data[id] ?? null,
    remove: async (id) => { delete data[id]; },
  };
}
