/* Photo storage tests: the move from localStorage to IndexedDB, backup with photos,
   and the Home Screen files. Run: npm test */
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const path = require('path');
const FakeIDB = require('./fake-idb');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const tick = (ms = 30) => new Promise(r => setTimeout(r, ms));
const errs = [];

/* Old wd1 data as the live app saves it today: photos inside the pieces. */
const IMG = n => 'data:image/jpeg;base64,/9j/' + String(n).repeat(40);
const OLD = {
  closet: [
    { id: 'a1', base: 'b5', n: 'Black tee', slot: 'top', c: 'black', form: [1, 2], fit: 'slim', price: 20, img: IMG(1), hex: '#151515', wears: ['2026-11-01', '2026-11-20'], added: '2026-07-01' },
    { id: 'a2', base: 'custom', n: 'White oxford', slot: 'top', c: 'white', form: [2, 3], fit: 'slim', price: 60, wears: [], added: '2026-07-01' },
    { id: 'a3', base: 'b1', n: 'Charcoal trousers', slot: 'bottom', c: 'charcoal', form: [2, 3], fit: 'slim', price: 80, bk: 'trouser', img: IMG(3), wears: ['2026-10-02'], added: '2026-07-01' },
    { id: 'a4', base: 'b10', n: 'Indigo jeans', slot: 'bottom', c: 'navy', form: [1, 2], fit: 'slim', price: 70, bk: 'jean', wears: ['2026-08-01'], added: '2026-07-01' },
    { id: 'a5', base: 'b8', n: 'White sneakers', slot: 'shoe', c: 'white', form: [1, 2], fit: '-', price: 90, stype: 'sneaker_retro', img: IMG(5), wears: [], added: '2026-07-01' },
    { id: 'a6', base: 'b2', n: 'Black boots', slot: 'shoe', c: 'black', form: [2, 3], fit: '-', price: 190, stype: 'boot_dress', wears: ['2026-12-01'], added: '2026-07-01' },
    { base: 'custom', n: 'Old piece with no id', slot: 'belt', c: 'black', form: [1, 2, 3], fit: '-', price: 30, img: IMG(7), wears: [], added: '2026-07-02' },
  ],
  wish: [{ id: 'w1', base: 'b6', n: 'Sweater', slot: 'layer', c: 'cream', form: [1, 2], fit: 'reg', price: 50, img: IMG(9), added: '2026-09-01' }],
  fav: ['a1|a3|a6||', 'a2|a4|a5||'],
  meas: { chest: 40, waist: 32 },
  care: { leather_boots: '2026-11-01' },
  sess: [{ d: '2026-07-01', n: 'Black tee, black', cost: 20, gain: 0 }],
  season: 'cool',
  shoeFilter: 'all',
};
const oldLS = () => Object.fromEntries(Object.entries(OLD).map(([k, v]) => ['wd1_' + k, JSON.stringify(v)]));
const PHOTOS = OLD.closet.concat(OLD.wish).filter(p => p.img).length; // 5

/* Load the app with a given localStorage and IndexedDB (or none). */
function load(ls, idb) {
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (!/scrollTo|not implemented/i.test(e.message)) errs.push(e.message); });
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', virtualConsole: vc, url: 'https://x.test/',
    beforeParse(w) { w.scrollTo = () => {}; for (const k in ls) w.localStorage.setItem(k, ls[k]); if (idb) w.indexedDB = idb.api; },
  });
  return dom.window;
}
const ready = async w => { await w.eval('PH.ready'); await tick(); };
const lsOf = w => { const o = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); o[k] = w.localStorage.getItem(k); } return o; };
const click = (w, s) => { const e = typeof s === 'string' ? w.document.querySelector(s) : s; if (!e) { fail++; console.log('MISSING', s); return; } e.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
const noImg = p => { const q = Object.assign({}, p); delete q.img; return q; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const lsBytes = o => Object.values(o).reduce((a, v) => a + v.length, 0);

(async () => {
  /* Control: the app as it behaves today, no IndexedDB. */
  const ctl = load(oldLS(), null);
  const ctlHead = ctl.document.querySelector('#closet h1').textContent;
  ok(same(lsOf(ctl), oldLS()) || lsOf(ctl).wd1_closet === oldLS().wd1_closet, 'no IndexedDB: localStorage left as it was');
  ok(ctl.document.querySelectorAll('#closet .pc img').length === 4, 'no IndexedDB: photos still show');

  /* 1. First open after the update: photos move to IndexedDB. */
  const idb = FakeIDB();
  const w1 = load(oldLS(), idb);
  await ready(w1);
  const ls1 = lsOf(w1);
  const cl1 = JSON.parse(ls1.wd1_closet), wi1 = JSON.parse(ls1.wd1_wish);
  const stored = idb.dump('wd1_photos', 'img');
  ok(w1.eval('PH.ok') === true, 'migration ran');
  ok(cl1.every(p => !('img' in p)) && wi1.every(p => !('img' in p)), 'localStorage no longer holds photos');
  ok(cl1.length === OLD.closet.length && wi1.length === OLD.wish.length, 'every piece kept');
  ok(OLD.closet.every((p, i) => p.id ? same(cl1[i], noImg(p)) : same(Object.assign({}, cl1[i], { id: undefined }), Object.assign(noImg(p), { id: undefined }))), 'every field of every piece kept, in order');
  ok(OLD.closet.every((p, i) => same(cl1[i].wears, p.wears)), 'every wear kept');
  ok(same(wi1[0], noImg(OLD.wish[0])), 'wishlist kept');
  for (const k of ['fav', 'meas', 'care', 'sess', 'season', 'shoeFilter']) ok(ls1['wd1_' + k] === oldLS()['wd1_' + k], k + ' unchanged');
  ok(JSON.parse(ls1.wd1_fav).every(key => key.split('|').length === 5), 'saved outfit keys keep the id|id|id|id|id shape');
  const noIdNow = cl1[6].id;
  ok(typeof noIdNow === 'string' && noIdNow.length > 1, 'a piece with no id was given one so its photo has a home');
  ok(Object.keys(stored).length === PHOTOS, 'IndexedDB holds all ' + PHOTOS + ' photos (has ' + Object.keys(stored).length + ')');
  ok(stored.a1.img === IMG(1) && stored.a3.img === IMG(3) && stored.a5.img === IMG(5) && stored.w1.img === IMG(9) && stored[noIdNow].img === IMG(7), 'each photo is byte for byte the same');
  ok(w1.eval('W.closet').filter(p => p.img).length === 4, 'photos are still on the pieces in memory');
  ok(w1.document.querySelectorAll('#closet .pc img').length === 4, 'photos show in the closet grid');
  ok(w1.document.querySelector('#closet h1').textContent === ctlHead, 'same outfit count as before: ' + ctlHead);
  ok(lsBytes(ls1) < lsBytes(oldLS()), 'localStorage shrank from ' + lsBytes(oldLS()) + ' to ' + lsBytes(ls1) + ' bytes');

  /* 2. Next open: photos come back from IndexedDB, nothing changes. */
  const w2 = load(ls1, idb);
  await ready(w2);
  ok(same(lsOf(w2), ls1), 'second open: localStorage untouched');
  ok(w2.eval('W.closet').find(p => p.id === 'a3').img === IMG(3) && w2.eval('W.wish')[0].img === IMG(9), 'second open: photos loaded back');
  ok(w2.document.querySelectorAll('#closet .pc img').length === 4, 'second open: photos show');
  ok(Object.keys(idb.dump('wd1_photos', 'img')).length === PHOTOS, 'second open: still ' + PHOTOS + ' photos');

  /* 3. Backup carries the photos. */
  let blob = null;
  w2.URL.createObjectURL = b => { blob = b; return 'blob:test'; };
  w2.URL.revokeObjectURL = () => {};
  click(w2, '#tb [data-v=more]'); click(w2, '#more [data-a=sub][data-v=backup]');
  ok(/no longer fill this bar/.test(w2.document.querySelector('#more').textContent), 'storage card explains photos are kept apart');
  ok(/includes your photos/.test(w2.document.querySelector('#more').textContent), 'backup card says photos are included');
  click(w2, '#more [data-a=export]');
  await tick();
  ok(!!blob, 'backup file made');
  const text = await new Promise(res => { const r = new w2.FileReader(); r.onload = () => res(r.result); r.readAsText(blob); });
  const bk = JSON.parse(text);
  ok(bk.closet.filter(p => p.img).length === 4 && bk.wish[0].img === IMG(9), 'backup includes every photo');
  ok(bk.closet.find(p => p.id === 'a5').img === IMG(5), 'backup photo is the same photo');
  ok(same(bk.fav, OLD.fav) && same(bk.meas, OLD.meas), 'backup includes saved outfits and measurements');
  ok(/with 5 photos/.test(w2.document.getElementById('toast').textContent), 'toast says photos were saved');

  /* 4. Restore that backup on a "new phone". */
  const idb3 = FakeIDB();
  const w3 = load({}, idb3);
  await ready(w3);
  const inp = w3.document.getElementById('impf');
  Object.defineProperty(inp, 'files', { value: [new w3.File([text], 'backup.json', { type: 'application/json' })] });
  inp.dispatchEvent(new w3.Event('change', { bubbles: true }));
  await tick(80);
  const ls3 = lsOf(w3);
  ok(JSON.parse(ls3.wd1_closet).length === OLD.closet.length, 'restore: every piece back');
  ok(JSON.parse(ls3.wd1_closet).every(p => !('img' in p)), 'restore: photos not put in localStorage');
  ok(Object.keys(idb3.dump('wd1_photos', 'img')).length === PHOTOS, 'restore: every photo in IndexedDB');
  ok(ls3.wd1_fav === oldLS().wd1_fav, 'restore: saved outfits back');
  ok(/Restored 7 pieces and 5 photos/.test(w3.document.getElementById('toast').textContent), 'restore: toast counts photos');
  click(w3, '#tb [data-v=closet]');
  ok(w3.document.querySelectorAll('#closet .pc img').length === 4, 'restore: photos show');

  /* 5. An old backup file (photos inline, from before this change) still restores. */
  const w3b = load({}, FakeIDB());
  await ready(w3b);
  const old = JSON.stringify({ app: 'wardrobe', v: 'wd1', saved: '2026-11-01', closet: OLD.closet, wish: OLD.wish, fav: OLD.fav, meas: OLD.meas, care: OLD.care, sess: OLD.sess, season: 'all' });
  const inp2 = w3b.document.getElementById('impf');
  Object.defineProperty(inp2, 'files', { value: [new w3b.File([old], 'old.json')] });
  inp2.dispatchEvent(new w3b.Event('change', { bubbles: true }));
  await tick(80);
  ok(w3b.eval('W.closet').filter(p => p.img).length === 4, 'old backup file restores with photos');

  /* 6. Delete moves the photo out, Undo puts it back. */
  click(w2, '#tb [data-v=closet]');
  click(w2, '#closet .pc[data-id=a3]'); click(w2, '#sheet [data-a=del]');
  await tick();
  ok(!idb.dump('wd1_photos', 'img').a3, 'deleted piece: photo removed');
  click(w2, '#toast button');
  await tick();
  ok(idb.dump('wd1_photos', 'img').a3 && idb.dump('wd1_photos', 'img').a3.img === IMG(3), 'undo: photo back');

  /* 7. A new photo on an edit goes to IndexedDB, not localStorage. */
  click(w2, '#closet .pc[data-id=a2]');
  w2.eval("AF.img='" + IMG(2) + "'");
  click(w2, '#sheet [data-a=afsave]');
  await tick();
  ok(idb.dump('wd1_photos', 'img').a2 && idb.dump('wd1_photos', 'img').a2.img === IMG(2), 'edit: new photo saved to IndexedDB');
  ok(!('img' in JSON.parse(w2.localStorage.getItem('wd1_closet')).find(p => p.id === 'a2')), 'edit: localStorage stays photo free');

  /* 8. If IndexedDB fails, nothing is moved and nothing is lost. */
  const bad = FakeIDB(); bad.fail.put = true;
  const w4 = load(oldLS(), bad);
  await ready(w4);
  ok(w4.eval('PH.ok') === false, 'write failure: migration stops');
  ok(same(lsOf(w4), oldLS()), 'write failure: localStorage exactly as before');
  ok(w4.document.querySelectorAll('#closet .pc img').length === 4, 'write failure: photos still show');
  const lossy = FakeIDB(); lossy.fail.corrupt = true;
  const w6 = load(oldLS(), lossy);
  await ready(w6);
  ok(w6.eval('PH.ok') === false && same(lsOf(w6), oldLS()), 'silent damage: photo check fails, localStorage kept as it was');
  const shut = FakeIDB(); shut.fail.open = true;
  const w5 = load(oldLS(), shut);
  await ready(w5);
  ok(same(lsOf(w5), oldLS()) && w5.document.querySelectorAll('#closet .pc img').length === 4, 'open failure: nothing moved, photos show');

  /* 9. Home Screen files. */
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  ok(man.display === 'standalone' && man.start_url === './' && man.background_color === '#000000', 'manifest basics');
  ok(man.icons.some(i => i.sizes === '512x512' && i.purpose === 'maskable'), 'manifest has a maskable icon');
  ok(man.icons.every(i => fs.existsSync(path.join(ROOT, i.src))), 'manifest icons exist');
  const d = w1.document;
  ok(d.querySelector('link[rel=manifest]').getAttribute('href') === 'manifest.webmanifest', 'page links the manifest');
  ok(fs.existsSync(path.join(ROOT, d.querySelector('link[rel=apple-touch-icon]').getAttribute('href'))), 'Home Screen icon exists');
  const splash = [...d.querySelectorAll('link[rel=apple-touch-startup-image]')];
  ok(splash.length >= 8 && splash.every(l => fs.existsSync(path.join(ROOT, l.getAttribute('href')))), 'splash screens exist (' + splash.length + ')');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const core = JSON.parse(sw.match(/const CORE = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
  ok(core.every(f => f === './' || fs.existsSync(path.join(ROOT, f))), 'service worker caches files that exist');
  ok(/navigator\.serviceWorker\.register\('sw\.js'\)/.test(html), 'page registers the service worker');

  console.log(pass, 'pass', fail, 'fail');
  if (errs.length) console.log('ERRS', errs.slice(0, 5));
  if (fail || errs.length) process.exitCode = 1;
  process.exit();
})().catch(e => { console.log('CRASH', e); process.exit(1); });
