// Backup files: the same JSON the web app saves and reads, photos inline as data URLs.
// parseBackup is the trust boundary: a backup file can come from anywhere.
import { emptyState, newId, PREFIX, type State } from './model.ts';
import type { Piece } from '../engine/outfits.ts';

export const LIMITS = {
  fileBytes: 80 * 1024 * 1024, // whole backup
  photoChars: 4 * 1024 * 1024, // one photo data URL
  pieces: 3000, // per list
};

const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

export class BackupError extends Error {}

/** Build the backup object. Key order matches the web app's export. */
export function makeBackup(s: State, saved: string) {
  return { app: 'wardrobe', v: PREFIX, saved, closet: s.closet, wish: s.wish, fav: s.fav, meas: s.meas, care: s.care, sess: s.sess, season: s.season };
}

export type Parsed = { state: State; photos: number; dropped: string[] };

/** Read a backup file's text. Throws BackupError with a plain-words message. */
export function parseBackup(text: string, current?: State): Parsed {
  if (text.length > LIMITS.fileBytes) throw new BackupError('That backup is too big to open.');
  let d: unknown;
  try { d = JSON.parse(text); } catch { throw new BackupError('That is not a wardrobe backup file.'); }
  if (!isObj(d) || !Array.isArray(d.closet)) throw new BackupError('That is not a wardrobe backup file.');

  const dropped: string[] = [];
  let photos = 0;
  const ids = new Set<string>();
  const piece = (x: unknown): Piece | null => {
    if (!isObj(x)) return null;
    const p = { ...x } as Piece;
    if (typeof p.id !== 'string' || !p.id || ids.has(p.id)) p.id = newId() + ids.size; // missing or repeated id
    ids.add(p.id);
    if (!Array.isArray(p.form) || !p.form.every((n) => typeof n === 'number')) p.form = [1, 2];
    if (p.img !== undefined) {
      if (typeof p.img === 'string' && p.img.length <= LIMITS.photoChars && PHOTO.test(p.img)) photos++;
      else { delete p.img; dropped.push('photo on ' + (p.n || 'a piece')); }
    }
    if (p.url !== undefined && !(typeof p.url === 'string' && /^https?:\/\//i.test(p.url))) {
      delete p.url; dropped.push('link on ' + (p.n || 'a piece'));
    }
    if (p.links !== undefined) { // wishlist shop links: keep only web links
      const all = Array.isArray(p.links) ? p.links : [];
      const ok = all.filter((l): l is Record<string, unknown> => isObj(l) && typeof l.url === 'string' && /^https?:\/\//i.test(l.url));
      if (ok.length !== all.length || !Array.isArray(p.links)) dropped.push('link on ' + (p.n || 'a piece'));
      p.links = ok;
    }
    return p;
  };
  const list = (x: unknown) => (Array.isArray(x) ? x.slice(0, LIMITS.pieces).map(piece).filter((p): p is Piece => !!p) : []);

  const base = emptyState();
  const state: State = {
    closet: list(d.closet),
    wish: list(d.wish),
    fav: Array.isArray(d.fav) ? d.fav.filter((k): k is string => typeof k === 'string') : [],
    meas: isObj(d.meas) ? (Object.fromEntries(Object.entries(d.meas).filter(([, v]) => typeof v === 'number')) as State['meas']) : {},
    care: isObj(d.care) ? (Object.fromEntries(Object.entries(d.care).filter(([, v]) => typeof v === 'string')) as State['care']) : {},
    sess: Array.isArray(d.sess) ? (d.sess.filter(isObj) as State['sess']) : [],
    season: d.season === 'hot' || d.season === 'cool' ? d.season : 'all',
    shoeFilter: current?.shoeFilter ?? base.shoeFilter, // not in backups; keep the current one
  };
  return { state, photos, dropped };
}
