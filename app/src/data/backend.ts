// Phone storage: each wd1 key is a JSON file, each photo is an image file named by piece id.
import { Directory, File, Paths } from 'expo-file-system';
import type { Key } from './model.ts';
import { PREFIX } from './model.ts';
import type { KV, PhotoStore } from './store.ts';

const dataDir = new Directory(Paths.document, PREFIX);
const photoDir = new Directory(Paths.document, PREFIX + '_photos');
const ready = (d: Directory) => { if (!d.exists) d.create({ intermediates: true, idempotent: true }); };

const EXT: Record<string, string> = { jpeg: 'jpg', png: 'png', webp: 'webp' };
const MIME: Record<string, string> = { jpg: 'jpeg', png: 'png', webp: 'webp' };
const photoFiles = () => (photoDir.exists ? photoDir.list().filter((f): f is File => f instanceof File) : []);
const idOf = (f: File) => f.name.replace(/\.[^.]+$/, '');
const findPhoto = (id: string) => photoFiles().find((f) => idOf(f) === id);

export const kv: KV = {
  async get(k: Key) {
    const f = new File(dataDir, k + '.json');
    return f.exists ? f.text() : null;
  },
  async set(k: Key, v: string) {
    ready(dataDir);
    // Write a temp file, then swap, so a crash mid-write never leaves half a file.
    const tmp = new File(dataDir, k + '.json.tmp');
    await tmp.write(v);
    await tmp.move(new File(dataDir, k + '.json'), { overwrite: true });
  },
};

export const photos: PhotoStore = {
  async all() {
    return Object.fromEntries(photoFiles().map((f) => [idOf(f), f.uri]));
  },
  async put(id, dataUrl) {
    const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(dataUrl);
    if (!m) throw new Error('not a photo');
    ready(photoDir);
    findPhoto(id)?.delete();
    const f = new File(photoDir, id + '.' + EXT[m[1]]);
    await f.write(m[2], { encoding: 'base64' });
    return f.uri;
  },
  async dataUrl(id) {
    const f = findPhoto(id);
    if (!f) return null;
    return 'data:image/' + MIME[f.extension.slice(1)] + ';base64,' + (await f.base64());
  },
  async remove(id) { findPhoto(id)?.delete(); },
};
