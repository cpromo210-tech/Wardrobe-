// Data layer tests: saved data, photo moves, backup and restore. Nothing may be lost.
// The golden tests at the end trade backup files with the real web app (index.html in jsdom).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import jsdom from 'jsdom';
import { createRepo, memoryKV, memoryPhotos, type KV, type PhotoStore } from '../src/data/store.ts';
import { parseBackup, BackupError, LIMITS } from '../src/data/backup.ts';
import { today } from '../src/data/model.ts';

const plain = (x: unknown) => JSON.parse(JSON.stringify(x));
const img = (n: number) => 'data:image/jpeg;base64,' + Buffer.from('photo-' + n + '-'.repeat(n)).toString('base64');
const closet = () => [
  { id: 'a1', base: 'b7', n: 'Black tee', slot: 'top', c: 'black', form: [1, 2], fit: 'slim', price: 20, wears: ['2026-11-01'], added: '2026-07-01', img: img(1) },
  { id: 'a2', base: 'custom', n: 'White oxford', slot: 'top', c: 'white', form: [2, 3], fit: 'slim', price: 60, wears: [], added: '2026-07-01' },
  { id: 'a3', base: 'b1', n: 'Charcoal trousers', slot: 'bottom', c: 'charcoal', form: [2, 3], fit: 'slim', bk: 'trouser', wears: [], added: '2026-07-01', img: img(3) },
  { id: 'a4', base: 'b10', n: 'Indigo jeans', slot: 'bottom', c: 'navy', form: [1, 2], fit: 'slim', bk: 'jean', wears: [], added: '2026-07-01' },
  { id: 'a5', base: 'b8', n: 'White sneakers', slot: 'shoe', c: 'white', form: [1, 2], fit: '-', stype: 'sneaker_retro', wears: [], added: '2026-07-01', img: img(5) },
  { id: 'a6', base: 'b2', n: 'Black boots', slot: 'shoe', c: 'black', form: [2, 3], fit: '-', stype: 'boot_dress', wears: [], added: '2026-07-01' },
];
const wish = () => [{ id: 'w1', base: 'b4', n: 'Leather jacket', slot: 'layer', c: 'black', form: [1, 2], fit: 'slim', price: 170, url: 'https://shop.example/jacket', store: 'Shop', img: img(7) }];
/** What the live web app has in localStorage today: photos inline in wd1_closet. */
const webSeed = () => ({
  closet: JSON.stringify(closet()), wish: JSON.stringify(wish()), fav: JSON.stringify(['a1|a4|a5|-|-']),
  meas: JSON.stringify({ chest: 40 }), care: JSON.stringify({ leather_boots: '2026-10-01' }),
  sess: JSON.stringify([{ d: '2026-07-01', n: 'Black tee, black', cost: 20, gain: 2 }]), season: JSON.stringify('cool'), shoeFilter: JSON.stringify('boot'),
});
const photoCount = (s: { closet: { img?: unknown }[]; wish: { img?: unknown }[] }) => [...s.closet, ...s.wish].filter((p) => p.img).length;

test('first open moves inline photos into the photo store and keeps every field', async () => {
  const kv = memoryKV(webSeed()), ph = memoryPhotos();
  const r = await createRepo(kv, ph).load();
  assert.equal(r.moved, 4);
  assert.deepEqual(plain(r.state.closet), closet());
  assert.deepEqual(plain(r.state.wish), wish());
  assert.equal(r.state.season, 'cool'); assert.equal(r.state.shoeFilter, 'boot'); assert.deepEqual(r.state.meas, { chest: 40 });
  assert.deepEqual(Object.keys(ph.data).sort(), ['a1', 'a3', 'a5', 'w1']);
  assert.ok(!kv.data.closet.includes('data:image'), 'saved list no longer carries photos');
  assert.ok(kv.data.closet.length < webSeed().closet.length);
});

test('second open puts the photos back on the pieces', async () => {
  const kv = memoryKV(webSeed()), ph = memoryPhotos();
  await createRepo(kv, ph).load();
  const r = await createRepo(kv, ph).load();
  assert.equal(r.moved, 0);
  assert.deepEqual(plain(r.state.closet), closet());
  assert.deepEqual(plain(r.state.wish), wish());
});

test('a photo that fails to save stays inline, so nothing is lost', async () => {
  const kv = memoryKV(webSeed()), ph = memoryPhotos();
  const broken: PhotoStore = { ...ph, put: async (id, d) => { if (id === 'a3') throw new Error('disk full'); return ph.put(id, d); } };
  await createRepo(kv, broken).load();
  assert.ok(kv.data.closet.includes(img(3)), 'a3 photo still in the saved list');
  assert.ok(!kv.data.closet.includes(img(1)), 'a1 photo moved');
  const r = await createRepo(kv, ph).load();
  assert.deepEqual(plain(r.state.closet), closet());
});

test('a store that keeps photos inline saves them in the list and reports success', async () => {
  const kv = memoryKV(webSeed()), inline: PhotoStore = { ...memoryPhotos(), inline: true, put: async () => { throw new Error('never called'); } };
  const repo = createRepo(kv, inline);
  const { state } = await repo.load();
  const r = await repo.save(state);
  assert.deepEqual(r, { ok: true, photosOk: true });
  assert.ok(kv.data.closet.includes(img(1)) && kv.data.closet.includes(img(3)), 'photos stay in the saved list');
});

test('a photo that reads back wrong is not trusted', async () => {
  const kv = memoryKV(webSeed()), ph = memoryPhotos();
  const corrupt: PhotoStore = { ...ph, dataUrl: async (id) => (id === 'a5' ? 'data:image/jpeg;base64,AAAA' : ph.dataUrl(id)) };
  const r = await createRepo(kv, corrupt).load();
  assert.ok(kv.data.closet.includes(img(5)), 'a5 photo kept inline');
  assert.equal(r.state.closet.find((p) => p.id === 'a5')!.img, img(5));
});

test('photo store down: the closet still opens with inline photos, nothing deleted', async () => {
  const kv = memoryKV(webSeed());
  const down: PhotoStore = { all: async () => { throw new Error('no'); }, put: async () => { throw new Error('no'); }, dataUrl: async () => null, remove: async () => { throw new Error('should not delete'); } };
  const r = await createRepo(kv, down).load();
  assert.equal(r.photosOk, false);
  assert.deepEqual(plain(r.state.closet), closet());
  assert.equal(kv.data.closet, webSeed().closet, 'saved data untouched');
});

test('list save failure is reported', async () => {
  const kv: KV = { get: async () => null, set: async () => { throw new Error('full'); } };
  const repo = createRepo(kv, memoryPhotos());
  const { state } = await repo.load();
  state.closet = closet();
  assert.deepEqual(await repo.save(state), { ok: false, photosOk: true });
});

test('deleted pieces lose their photo on the next open, but undo in the same session keeps it', async () => {
  const kv = memoryKV(webSeed()), ph = memoryPhotos();
  const repo = createRepo(kv, ph);
  const { state } = await repo.load();
  const gone = state.closet.splice(0, 1)[0]; // delete a1
  await repo.save(state);
  assert.ok(ph.data.a1, 'photo kept until next open');
  state.closet.unshift(gone); // undo
  await repo.save(state);
  const again = await createRepo(kv, ph).load();
  assert.equal(again.state.closet[0].img, img(1));
  again.state.closet.splice(0, 1);
  await createRepo(kv, ph).save(again.state);
  await createRepo(kv, ph).load();
  assert.equal(ph.data.a1, undefined, 'orphan photo removed on open');
});

test('a broken saved list never wipes photos', async () => {
  const kv = memoryKV(webSeed()), ph = memoryPhotos();
  await createRepo(kv, ph).load();
  kv.data.closet = '{broken';
  await createRepo(kv, ph).load();
  assert.deepEqual(Object.keys(ph.data).sort(), ['a1', 'a3', 'a5', 'w1']);
});

test('backup carries every photo inline, in the web app format', async () => {
  const kv = memoryKV(webSeed()), ph = memoryPhotos();
  const repo = createRepo(kv, ph);
  const { state } = await repo.load();
  const { backup, photos } = await repo.exportBackup(state, '2026-12-18');
  assert.equal(photos, 4);
  assert.deepEqual(Object.keys(backup), ['app', 'v', 'saved', 'closet', 'wish', 'fav', 'meas', 'care', 'sess', 'season']);
  assert.deepEqual(plain(backup.closet), closet());
  assert.equal(backup.v, 'wd1');
});

test('restore into an empty phone app brings back pieces, photos, favourites and history', async () => {
  const src = createRepo(memoryKV(webSeed()), memoryPhotos());
  const { state } = await src.load();
  const text = JSON.stringify((await src.exportBackup(state, '2026-12-18')).backup);
  const kv = memoryKV(), ph = memoryPhotos();
  const r = await createRepo(kv, ph).importBackup(text);
  assert.ok(r.ok && r.photosOk); assert.equal(r.photos, 4); assert.deepEqual(r.dropped, []);
  const back = await createRepo(kv, ph).load();
  assert.deepEqual(plain(back.state.closet), closet());
  assert.deepEqual(plain(back.state.wish), wish());
  for (const k of ['fav', 'meas', 'care', 'sess', 'season'] as const) assert.deepEqual(back.state[k], JSON.parse(webSeed()[k]), k);
});

test('restore rejects bad files with plain words', () => {
  assert.throws(() => parseBackup('not json'), BackupError);
  assert.throws(() => parseBackup('{"wish":[]}'), /not a wardrobe backup/);
  assert.throws(() => parseBackup('[]'), BackupError);
  assert.throws(() => parseBackup(' '.repeat(LIMITS.fileBytes + 1)), /too big/);
});

test('restore drops unsafe links and fake photos, and repairs broken pieces', () => {
  const r = parseBackup(JSON.stringify({
    closet: [
      { id: 'x1', n: 'Tee', slot: 'top', c: 'black', form: [1], img: 'data:text/html;base64,PHNjcmlwdD4=' },
      { id: 'x1', n: 'Second', slot: 'top', c: 'white', form: 'bad', img: 'https://tracker.example/p.jpg' },
      { n: 'No id', slot: 'shoe', c: 'black', form: [2] },
      'junk', null,
    ],
    wish: [{ id: 'w', n: 'Coat', slot: 'layer', c: 'navy', form: [2], url: 'javascript:alert(1)' }, { id: 'w2', n: 'Good', slot: 'layer', c: 'navy', form: [2], url: 'HTTPS://ok.example',
      links: [{ store: 'Ok', url: 'https://shop.example' }, { store: 'Bad', url: 'javascript:alert(2)' }, 'junk'] }],
    fav: ['a|b|c|-|-', 5], season: 'winter', meas: { chest: 40, waist: 'x' },
  }), { shoeFilter: 'loafer' } as never);
  const ids = r.state.closet.map((p) => p.id);
  assert.equal(r.state.closet.length, 3);
  assert.equal(new Set(ids).size, 3, 'ids unique');
  assert.ok(r.state.closet.every((p) => !p.img));
  assert.deepEqual(r.state.closet[1].form, [1, 2]);
  assert.equal(r.state.wish[0].url, undefined); assert.equal(r.state.wish[1].url, 'HTTPS://ok.example');
  assert.deepEqual(r.state.fav, ['a|b|c|-|-']); assert.equal(r.state.season, 'all'); assert.deepEqual(r.state.meas, { chest: 40 });
  assert.equal(r.state.shoeFilter, 'loafer');
  assert.deepEqual(r.state.wish[1].links, [{ store: 'Ok', url: 'https://shop.example' }], 'bad shop links removed');
  assert.equal(r.dropped.length, 4);
});

test('old backups from before photos still restore', () => {
  const r = parseBackup(JSON.stringify({ closet: closet().map(({ img, ...p }) => p) }));
  assert.equal(r.state.closet.length, 6); assert.equal(r.photos, 0); assert.deepEqual(r.state.wish, []);
});

test('local date, never UTC', () => {
  assert.equal(today(new Date(2026, 11, 18, 23, 59)), '2026-12-18');
  assert.equal(today(new Date(2026, 0, 5, 0, 1)), '2026-01-05');
});

// ── Golden: trade backup files with the real web app ──
function webApp(seed: Record<string, string>) {
  const html = fs.readFileSync(path.join(import.meta.dirname, '..', '..', 'index.html'), 'utf8');
  let blob: any = null;
  const dom = new jsdom.JSDOM(html, {
    runScripts: 'dangerously', url: 'https://x.test/', virtualConsole: new jsdom.VirtualConsole(),
    beforeParse(w: any) {
      for (const [k, v] of Object.entries(seed)) w.localStorage.setItem('wd1_' + k, v);
      w.scrollTo = () => {}; w.URL.createObjectURL = (b: unknown) => { blob = b; return 'blob:x'; }; w.URL.revokeObjectURL = () => {};
      w.HTMLAnchorElement.prototype.click = () => {};
    },
  });
  const w: any = dom.window, d = w.document;
  const click = (sel: string) => d.querySelector(sel).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  return {
    w,
    async exportText(): Promise<string> {
      click('#tb [data-v=more]'); click('#more [data-a=sub][data-v=backup]'); click('#more [data-a=export]');
      assert.ok(blob, 'web app made a backup');
      return blob.text();
    },
    async importText(text: string) {
      const input = d.getElementById('impf');
      Object.defineProperty(input, 'files', { value: [new w.File([text], 'b.json', { type: 'application/json' })], configurable: true });
      input.dispatchEvent(new w.Event('change'));
      for (let i = 0; i < 50 && !/Restored/.test(d.getElementById('toast').textContent); i++) await new Promise((r) => setTimeout(r, 10));
      return d.getElementById('toast').textContent as string;
    },
    get: (k: string) => JSON.parse(w.localStorage.getItem('wd1_' + k)),
  };
}

test('golden: a backup from the web app restores in the new app with nothing lost', async () => {
  const text = await webApp(webSeed()).exportText();
  const kv = memoryKV(), ph = memoryPhotos();
  const r = await createRepo(kv, ph).importBackup(text);
  assert.ok(r.ok); assert.equal(r.photos, 4); assert.deepEqual(r.dropped, []);
  const back = await createRepo(kv, ph).load();
  assert.deepEqual(plain(back.state.closet), closet());
  assert.deepEqual(plain(back.state.wish), wish());
  assert.equal(photoCount(back.state), 4);
  for (const k of ['fav', 'meas', 'care', 'sess', 'season'] as const) assert.deepEqual(back.state[k], JSON.parse(webSeed()[k]), k);
});

test('golden: the new app makes the same backup file as the web app', async () => {
  const webText = await webApp(webSeed()).exportText();
  const repo = createRepo(memoryKV(webSeed()), memoryPhotos());
  const { state } = await repo.load();
  const mine = JSON.stringify((await repo.exportBackup(state, today())).backup);
  assert.equal(mine, webText);
});

test('golden: a backup from the new app restores in the web app', async () => {
  const repo = createRepo(memoryKV(webSeed()), memoryPhotos());
  const { state } = await repo.load();
  const text = JSON.stringify((await repo.exportBackup(state, today())).backup);
  const web = webApp({});
  assert.match(await web.importText(text), /Restored 6 pieces/);
  assert.deepEqual(web.get('closet'), closet());
  assert.deepEqual(web.get('wish'), wish());
  assert.deepEqual(web.get('fav'), JSON.parse(webSeed().fav));
});
