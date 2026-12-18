// Parity for the Add / Edit / "Should I buy it?" sheet: same taps in index.html (jsdom) and in engine/draft.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import jsdom from 'jsdom';
import * as D from '../src/engine/draft.ts';
import { addPiece } from '../src/engine/wardrobe.ts';
import type { Piece } from '../src/engine/outfits.ts';
import { emptyState, today, type State } from '../src/data/model.ts';

const plain = (x: unknown) => JSON.parse(JSON.stringify(x));
const html = fs.readFileSync(path.join(import.meta.dirname, '..', '..', 'index.html'), 'utf8');
const P = (id: string, n: string, slot: string, c: string, form: number[], x: Partial<Piece> = {}): Piece =>
  ({ id, base: 'custom', n, slot, c, form, fit: 'slim', price: 0, wears: [], added: '2026-07-01', ...x });
const seed = (): Piece[] => [
  P('a1', 'Black tee', 'top', 'black', [1, 2], { base: 'b7', price: 30 }),
  P('a2', 'White oxford', 'top', 'white', [2, 3], { base: 'b3', price: 55, hex: '#f2f0ea' }),
  P('a3', 'Charcoal trousers', 'bottom', 'charcoal', [2, 3], { base: 'b1', bk: 'trouser', price: 70 }),
  P('a5', 'White sneakers', 'shoe', 'white', [1, 2], { base: 'b8', stype: 'sneaker_retro', fit: '-', price: 95 }),
  P('a7', 'Camel cardigan', 'layer', 'camel', [1, 2], { base: 'b13', fit: 'reg', price: 55 }),
];
const noIds = (l: Piece[]) => l.map(({ id, added, ...p }) => p);

function web(closet: Piece[]) {
  const dom = new jsdom.JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/', virtualConsole: new jsdom.VirtualConsole(),
    beforeParse(w: any) {
      w.scrollTo = () => {};
      w.localStorage.setItem('wd1_closet', JSON.stringify(closet));
      w.HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {}, getImageData: () => ({ data: w.__px }) });
    } });
  const w: any = dom.window, d = w.document;
  const q = (s: string) => d.querySelector('#sheetin ' + s);
  const tap = (s: string) => { const e = q(s); assert.ok(e, s); e.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
  const type = (id: string, v: string) => { const e = d.getElementById(id); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const pick = (v: string) => { const e = d.getElementById('af-st'); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const ls = (k: string) => JSON.parse(w.localStorage.getItem('wd1_' + k) ?? 'null');
  const verdict = () => (q('.verdict')?.textContent ?? '') as string;
  const toastText = () => (d.getElementById('toast')?.textContent ?? '') as string;
  return { w, q, tap, type, pick, ls, verdict, toastText };
}
const vText = (d: D.Draft, closet: Piece[]) => { const v = D.verdict(d, closet); return '+' + v.gain + v.title + v.body; };

test('add from a basic, change colour by hand, set a price: same verdicts and same saved piece', () => {
  const W = web(seed());
  let s: State = { ...emptyState(), closet: plain(seed()) };
  W.w.openAdd('add');
  let d = D.draftNew('add');
  assert.equal(W.verdict(), vText(d, s.closet), 'fresh sheet');
  for (const id of ['b10', 'b2', 'b4', 'b10']) { W.tap('[data-a=quick][data-id=' + id + ']'); d = D.quick(d, id); assert.equal(W.verdict(), vText(d, s.closet), 'basic ' + id); }
  W.tap('[data-a=quick][data-id=b1]'); d = D.quick(d, 'b1');
  W.tap('[data-a=afcol][data-c=navy]'); d = D.pickColour(d, 'navy');
  W.type('af-p', '64'); d = { ...d, price: '64' };
  W.type('af-n', 'Navy pleated trousers'); d = { ...d, n: 'Navy pleated trousers' };
  assert.equal(W.verdict(), vText(d, s.closet), 'before adding');
  W.tap('[data-a=afadd][data-dest=closet]');
  const r = D.finishNew(d);
  assert.ok('piece' in r);
  s = addPiece(s, r.piece, 'closet', today()).state;
  assert.deepEqual(noIds(W.ls('closet')), noIds(plain(s.closet)));
  assert.deepEqual(W.ls('sess'), plain(s.sess));
});

test('shoes, kinds of bottom and fit: same notes, verdicts and wishlist piece', () => {
  const W = web(seed());
  const closet = plain(seed());
  W.w.openAdd('add');
  let d = D.draftNew('add');
  W.tap('[data-a=afset][data-k=slot][data-v=shoe]'); d = D.setField(d, 'slot', 'shoe');
  for (const st of ['boot_work', 'sneaker_chunky', 'loafer', 'boot_dress']) {
    if (!W.q('#af-st option[value=' + st + ']')) continue;
    W.pick(st); d = D.setField(d, 'stype', st);
    assert.equal(W.q('#af-st').parentElement.querySelector('.k').textContent, D.shoeNote(st), st);
    assert.equal(W.verdict(), vText(d, closet), st);
  }
  W.tap('[data-a=afset][data-k=slot][data-v=bottom]'); d = D.setField(d, 'slot', 'bottom');
  for (const bk of ['chino', 'short', 'jean']) { W.tap('[data-a=afset][data-k=bk][data-v=' + bk + ']'); d = D.setField(d, 'bk', bk); assert.equal(W.verdict(), vText(d, closet), bk); }
  W.tap('[data-a=afset][data-k=fit][data-v=wide]'); d = D.setField(d, 'fit', 'wide');
  W.tap('[data-a=afcol][data-c=olive]'); d = D.pickColour(d, 'olive');
  W.type('af-n', 'Olive jeans'); d = { ...d, n: 'Olive jeans' };
  W.tap('[data-a=afadd][data-dest=wish]');
  const r = D.finishNew(d);
  assert.ok('piece' in r);
  assert.deepEqual(noIds(W.ls('wish')), noIds(plain(addPiece({ ...emptyState(), closet }, r.piece, 'wish', today()).state.wish)));
});

test('a piece needs a name; "Should I buy it?" names it for you', () => {
  const W = web(seed());
  W.w.openAdd('add');
  W.tap('[data-a=afadd][data-dest=closet]');
  assert.match(W.toastText(), /Give it a name/);
  assert.equal(W.ls('closet').length, seed().length, 'nothing added');
  assert.deepEqual(D.finishNew(D.draftNew('add')), { error: 'Give it a name' });

  W.w.closeSheet(); W.w.openAdd('check');
  let d = D.draftNew('check');
  W.tap('[data-a=afset][data-k=slot][data-v=bottom]'); d = D.setField(d, 'slot', 'bottom');
  W.tap('[data-a=afset][data-k=bk][data-v=chino]'); d = D.setField(d, 'bk', 'chino');
  W.tap('[data-a=afcol][data-c=tan]'); d = D.pickColour(d, 'tan');
  assert.equal(W.verdict(), vText(d, plain(seed())));
  W.tap('[data-a=afadd][data-dest=closet]');
  const r = D.finishNew(d);
  assert.ok('piece' in r && r.piece.n === 'Tan chinos');
  assert.deepEqual(noIds(W.ls('closet')).at(-1), noIds([addPiece({ ...emptyState(), closet: plain(seed()) }, r.piece, 'closet', today()).state.closet.at(-1)!])[0]);
});

test('edit a piece: same verdict and same saved change', () => {
  for (const [id, steps] of [['a2', 'bottom'], ['a5', 'shoe'], ['a3', 'top']] as const) {
    const W = web(seed());
    let s: State = { ...emptyState(), closet: plain(seed()) };
    W.w.openPiece(id);
    let d = D.draftFromPiece(s.closet.find((p) => p.id === id)!);
    assert.equal(W.verdict(), vText(d, s.closet), 'opened ' + id);
    if (steps === 'bottom') { W.tap('[data-a=afcol][data-c=navy]'); d = D.pickColour(d, 'navy'); W.tap('[data-a=afset][data-k=slot][data-v=bottom]'); d = D.setField(d, 'slot', 'bottom'); W.tap('[data-a=afset][data-k=bk][data-v=chino]'); d = D.setField(d, 'bk', 'chino'); }
    if (steps === 'shoe') { W.pick('boot_work'); d = D.setField(d, 'stype', 'boot_work'); }
    if (steps === 'top') { W.tap('[data-a=afset][data-k=slot][data-v=top]'); d = D.setField(d, 'slot', 'top'); W.tap('[data-a=afcol][data-c=cream]'); d = D.pickColour(d, 'cream'); }
    W.type('af-p', '41'); d = { ...d, price: '41' };
    assert.equal(W.verdict(), vText(d, s.closet), 'changed ' + id);
    W.tap('[data-a=afsave]');
    const r = D.saveEdit(s, d);
    assert.ok('state' in r);
    assert.deepEqual(W.ls('closet'), plain(r.state.closet), 'saved ' + id);
  }
  const W = web(seed());
  W.w.openPiece('a1'); W.type('af-n', '  '); W.tap('[data-a=afsave]');
  assert.match(W.toastText(), /Give it a name/);
});

test('reading a photo: same colour, same spot reading, and the read-out chips keep the reading', () => {
  const W = web(seed());
  let rnd = 7;
  const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 30; k++) {
    const base = [rand() * 255, rand() * 255, rand() * 255], px = new Uint8ClampedArray(140 * 140 * 4);
    for (let i = 0; i < px.length; i += 4) { const j = rand() * 40 - 20; px[i] = base[0] + j; px[i + 1] = base[1] + j * rand(); px[i + 2] = base[2] - j; px[i + 3] = 255; }
    W.w.__px = px;
    assert.deepEqual(plain(D.readAt(px)), plain(W.w.detectFromImage({ width: 140, height: 140 })), 'middle ' + k);
    const [fx, fy] = [rand(), rand()];
    assert.deepEqual(plain(D.readAt(px, fx, fy)), plain(W.w.detectFromImage({ width: 140, height: 140 }, fx, fy)), 'spot ' + k);
  }
  W.w.openAdd('add');
  const r = D.readAt(W.w.__px)!;
  W.w.applyRead(r, null, [0.3, 0.6]); W.w.rSheet();
  let d = D.applyRead(D.draftNew('add'), r, null, [0.3, 0.6]);
  W.tap('[data-a=quick][data-id=b7]'); d = D.quick(d, 'b7');
  assert.equal(W.verdict(), vText(d, plain(seed())), 'basic after a photo keeps the read colour');
  const other = r.ranked[1]?.c ?? r.color;
  W.tap('[data-a=afcol][data-c=' + other + '][data-keep]'); d = D.pickColour(d, other, true);
  W.type('af-n', 'Read piece'); d = { ...d, n: 'Read piece' };
  W.tap('[data-a=afadd][data-dest=closet]');
  const f = D.finishNew(d);
  assert.ok('piece' in f && f.piece.hex === r.hex);
  assert.deepEqual(noIds(W.ls('closet')).at(-1), noIds([{ ...f.piece, id: '', wears: [] } as Piece])[0]);
});

test('a tap on a cropped photo maps back to the whole photo', () => {
  assert.deepEqual(D.tapToPhoto(60, 80, 120, 160, 1000, 1000), [0.5, 0.5]);
  const [fx] = D.tapToPhoto(0, 0, 120, 160, 1000, 1000);
  assert.ok(Math.abs(fx - 0.125) < 1e-9, 'square photo in a tall box loses an eighth each side');
});
