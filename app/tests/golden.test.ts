// Golden tests: run the web app's own engine (index.html in jsdom) and the new TypeScript
// engine on the same random closets and pixels. Every answer must match exactly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import jsdom from 'jsdom';
import * as C from '../src/engine/color.ts';
import * as E from '../src/engine/outfits.ts';

const html = fs.readFileSync(path.join(import.meta.dirname, '..', '..', 'index.html'), 'utf8');
const vc = new jsdom.VirtualConsole();
const dom = new jsdom.JSDOM(html, {
  runScripts: 'dangerously', url: 'https://x.test/', virtualConsole: vc,
  beforeParse(w: any) { w.scrollTo = () => {}; },
});
const web: any = dom.window;
const plain = (x: unknown) => JSON.parse(JSON.stringify(x)); // strip jsdom realm differences

// Small seeded random so failures repeat.
let seed = 20261216;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];

const SLOTS = ['top', 'top', 'bottom', 'bottom', 'shoe', 'shoe', 'layer', 'belt'];
const COLORS = [...C.CK, 'mystery']; // one colour the grid does not know
const FORMS = [[1], [2], [3], [1, 2], [2, 3], [1, 2, 3]];
const FITS = ['slim', 'reg', 'wide', '-', undefined];
const NAMES = ['Black tee', 'Indigo jeans', 'Denim jacket', 'Pleated trousers', 'Khaki chinos', 'Linen shorts', 'Wool slacks', 'Navy pants', '', undefined];
const STYPES = [...Object.keys(E.SHOES), 'old_kind', undefined, undefined];
const BKS = ['trouser', 'chino', 'jean', 'short', undefined, undefined, undefined];

function randomCloset(n: number): E.Piece[] {
  return Array.from({ length: n }, (_, i) => {
    const slot = pick(SLOTS);
    const p: E.Piece = { id: 'p' + i, slot, c: pick(COLORS), form: pick(FORMS).slice(), base: pick(['custom', 'b2', 'b1', 'b8']) };
    const fit = pick(FITS); if (fit) p.fit = fit;
    const name = pick(NAMES); if (name !== undefined) p.n = name;
    if (slot === 'shoe') { const st = pick(STYPES); if (st) p.stype = st; }
    if (slot === 'bottom') { const bk = pick(BKS); if (bk) p.bk = bk; }
    return p;
  });
}
const summary = (os: E.Outfit[]) => plain(os.map((o) => o.key + '@' + o.form));

test('web app engine loaded', () => {
  for (const f of ['gen', 'valid', 'cmatch', 'nearestColor', 'topColors', 'readColor', 'bottomKind']) assert.equal(typeof web[f], 'function', f);
});

test('colour matching agrees on every pair', () => {
  for (const a of COLORS) for (const b of COLORS) assert.equal(C.cmatch(a, b), web.cmatch(a, b), a + ' + ' + b);
});

test('nearest colour and ranking agree across the RGB cube', () => {
  for (let r = 0; r <= 255; r += 17) for (let g = 0; g <= 255; g += 17) for (let b = 0; b <= 255; b += 17) {
    assert.equal(C.nearestColor(r, g, b), web.nearestColor(r, g, b));
    assert.deepEqual(plain(C.topColors(r, g, b, 3)), plain(web.topColors(r, g, b, 3)));
  }
});

test('bottom kind guesses agree', () => {
  for (const p of randomCloset(400)) assert.equal(E.bottomKind(p), web.bottomKind(p));
});

test('same outfits, same order, same keys on 300 random closets', () => {
  let total = 0;
  for (let k = 0; k < 300; k++) {
    const cl = randomCloset(6 + Math.floor(rnd() * 14));
    const mine = summary(E.gen(cl)), theirs = summary(web.gen(cl));
    assert.deepEqual(mine, theirs, 'closet ' + k + ': ' + JSON.stringify(cl));
    total += mine.length;
  }
  assert.ok(total > 300, 'random closets made real outfits (' + total + ')'); // the test must not pass on empty lists
});

test('same outfits for the sample closet the web tests use', () => {
  const cl: E.Piece[] = [
    { id: 'a1', base: 'b5', n: 'Black tee', slot: 'top', c: 'black', form: [1, 2], fit: 'slim' },
    { id: 'a2', base: 'custom', n: 'White oxford', slot: 'top', c: 'white', form: [2, 3], fit: 'slim' },
    { id: 'a3', base: 'b1', n: 'Charcoal trousers', slot: 'bottom', c: 'charcoal', form: [2, 3], fit: 'slim', bk: 'trouser' },
    { id: 'a4', base: 'b10', n: 'Indigo jeans', slot: 'bottom', c: 'navy', form: [1, 2], fit: 'slim', bk: 'jean' },
    { id: 'a5', base: 'b8', n: 'White sneakers', slot: 'shoe', c: 'white', form: [1, 2], fit: '-', stype: 'sneaker_retro' },
    { id: 'a6', base: 'b2', n: 'Black boots', slot: 'shoe', c: 'black', form: [2, 3], fit: '-', stype: 'boot_dress' },
  ];
  const mine = summary(E.gen(cl));
  assert.ok(mine.length > 0);
  assert.deepEqual(mine, summary(web.gen(cl)));
});

test('colour reader agrees on photos', () => {
  const S = 140;
  for (let k = 0; k < 80; k++) {
    const d = new Uint8ClampedArray(S * S * 4);
    // A camera tint multiplies the whole frame, background included. Strong tints test the white balance limits.
    const base = C.hex2rgb(C.CO[pick(C.CK)].h), tint = [0.65 + rnd() * 0.5, 0.65 + rnd() * 0.5, 0.65 + rnd() * 0.5];
    for (let i = 0; i < d.length; i += 4) {
      const edge = rnd() < 0.15; // some bright, near-white background for white balance
      for (let ch = 0; ch < 3; ch++) d[i + ch] = ((edge ? 240 : base[ch]) + rnd() * 30 - 15) * (edge ? Math.max(tint[ch], 0.85) : tint[ch]);
      d[i + 3] = 255;
    }
    const box = k % 2 ? [35, 35, 105, 105] : [60, 60, 78, 78]; // centre patch, or a tapped spot
    assert.deepEqual(plain(C.readColor(d, S, ...(box as [number, number, number, number]))),
      plain(web.readColor(d, S, ...box)), 'photo ' + k);
  }
  assert.equal(C.readColor(new Uint8ClampedArray(16), 2, 0, 0, 0, 0), null);
});
