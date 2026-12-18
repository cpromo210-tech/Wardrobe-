// Parity: tap through the web app (index.html in jsdom) and run the same actions on the new code.
// Saved data and what each screen shows must match. This is the phase 4 feature checklist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import jsdom from 'jsdom';
import * as C from '../src/engine/content.ts';
import * as X from '../src/engine/wardrobe.ts';
import { gen, seasonFilter, type Piece } from '../src/engine/outfits.ts';
import { emptyState, today, type State } from '../src/data/model.ts';

const plain = (x: unknown) => JSON.parse(JSON.stringify(x));
const html = fs.readFileSync(path.join(import.meta.dirname, '..', '..', 'index.html'), 'utf8');
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return today(d); };
const P = (id: string, n: string, slot: string, c: string, form: number[], x: Partial<Piece> = {}): Piece =>
  ({ id, base: 'custom', n, slot, c, form, fit: 'slim', price: 0, wears: [], added: '2026-07-01', ...x });
const seed = (): Piece[] => [
  P('a1', 'Black tee', 'top', 'black', [1, 2], { base: 'b7', price: 30, wears: [daysAgo(3), daysAgo(1)] }),
  P('a2', 'White oxford', 'top', 'white', [2, 3], { base: 'b3', price: 55, wears: [daysAgo(80)] }),
  P('a3', 'Charcoal trousers', 'bottom', 'charcoal', [2, 3], { base: 'b1', bk: 'trouser', price: 70 }),
  P('a4', 'Indigo jeans', 'bottom', 'navy', [1, 2], { base: 'b10', bk: 'jean', price: 80, wears: [daysAgo(10)] }),
  P('a5', 'White sneakers', 'shoe', 'white', [1, 2], { base: 'b8', stype: 'sneaker_retro', fit: '-', price: 95 }),
  P('a6', 'Black boots', 'shoe', 'black', [2, 3], { base: 'b2', stype: 'boot_dress', fit: '-', price: 190 }),
  P('a7', 'Camel cardigan', 'layer', 'camel', [1, 2], { base: 'b13', fit: 'reg', price: 55 }),
  P('a8', 'Black belt', 'belt', 'black', [1, 2, 3], { base: 'b9', fit: '-', price: 40 }),
];

function web(closet: Piece[], extra: Record<string, unknown> = {}) {
  const dom = new jsdom.JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/', virtualConsole: new jsdom.VirtualConsole(),
    beforeParse(w: any) {
      w.scrollTo = () => {};
      w.localStorage.setItem('wd1_closet', JSON.stringify(closet));
      for (const [k, v] of Object.entries(extra)) w.localStorage.setItem('wd1_' + k, JSON.stringify(v));
    } });
  const w: any = dom.window, d = w.document;
  const q = (s: string) => d.querySelector(s), qa = (s: string) => [...d.querySelectorAll(s)];
  const click = (e: any) => { assert.ok(e, 'element exists'); e.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
  const go = (tab: string, sub?: string) => { click(q('#tb [data-v=' + tab + ']')); if (sub) click(q('#' + tab + ' [data-a=sub][data-v=' + sub + ']')); };
  const ls = (k: string) => JSON.parse(w.localStorage.getItem('wd1_' + k));
  return { w, d, q, qa, click, go, ls, text: (s: string) => (q(s)?.textContent ?? '') as string };
}
const noIds = (l: Piece[]) => l.map(({ id, ...p }) => p);
const stateFrom = (closet: Piece[]): State => ({ ...emptyState(), closet: plain(closet) });

test('fixed content matches the web app exactly', () => {
  const { w } = web([]);
  for (const n of ['BASICS', 'CARE', 'SALE', 'BR', 'SZC', 'M', 'RULES', 'FORM', 'NEUTRAL'] as const)
    assert.deepEqual(plain((C as any)[n]), plain(w.eval(n)), n);
  for (const n of ['STORES', 'SHOPS'] as const)
    assert.deepEqual(plain((C as any)[n]), plain(w.eval(n)).map((g: any) => ({ ...g, s: g.s.map(({ c, ...s }: any) => s) })), n);
});

test('closet: headline, stats, wear lines and today\'s pick match', () => {
  const W = web(seed());
  const s = stateFrom(seed()), all = gen(s.closet), st = X.closetStats(s, all.length);
  assert.match(W.text('#closet h1'), new RegExp('^' + all.length + ' outfits'));
  assert.deepEqual(W.qa('#closet .big').map((e: any) => e.textContent), [String(st.outfits), '$' + st.spent, String(st.wears), String(st.idle)]);
  assert.deepEqual(W.qa('#closet .pc .wr').map((e: any) => e.textContent), s.closet.map((p) => X.wearLine(p).text));
  for (let shuf = 0; shuf < 4; shuf++) {
    W.w.eval('shuf=' + shuf); W.w.eval('rCloset()');
    const pick = X.pickOfDay(seasonFilter(all, 'all'), today(), shuf)!;
    assert.equal(W.q('#closet [data-a=wear]').dataset.k, pick.key, 'pick ' + shuf);
    assert.equal(W.text('#closet .of h2 span').toLowerCase(), X.ofName(pick).toLowerCase());
  }
});

test('today\'s pick matches at every shuffle, even when nothing has been worn', () => {
  const fresh = seed().map((p) => ({ ...p, wears: [] }));
  const W = web(fresh), all = gen(fresh);
  for (let shuf = 0; shuf < 14; shuf++) {
    W.w.eval('shuf=' + shuf); W.w.eval('rCloset()');
    assert.equal(W.q('#closet [data-a=wear]').dataset.k, X.pickOfDay(all, today(), shuf)!.key, 'shuffle ' + shuf);
  }
});

test('wear, undo and save: same saved data', () => {
  const W = web(seed());
  const key = W.q('#closet [data-a=wear]').dataset.k;
  W.click(W.q('#closet [data-a=wear]'));
  let s = stateFrom(seed());
  const o = gen(s.closet).find((x) => x.key === key)!;
  s = X.wear(s, o, today());
  assert.deepEqual(W.ls('closet'), plain(s.closet), 'wear');
  W.click(W.q('#toast button'));
  s = X.unwear(s, o, today());
  assert.deepEqual(W.ls('closet'), plain(s.closet), 'undo');
  W.click(W.q('#closet [data-a=fav]'));
  assert.deepEqual(W.ls('fav'), X.toggleFav(s, key).fav, 'favourite');
});

test('outfit names and formality match on every outfit', () => {
  const { w } = web(seed());
  for (const o of gen(seed())) {
    assert.equal(X.ofName(o).toLowerCase(), w.ofName(o).toLowerCase(), o.key);
    assert.equal(X.formName(o.form!), w.eval('sent')(w.FORM?.[o.form!] ?? w.eval('FORM')[o.form!]), o.key);
  }
});

test('next buy: same ranking, same gains, same "adds nothing" list', () => {
  for (const closet of [seed(), seed().slice(0, 3), [seed()[0], seed()[3]]]) {
    const W = web(closet);
    W.go('shop', 'next');
    const webTop = W.qa('#shop [data-a=bought]').map((e: any) => e.dataset.b + ':' + e.dataset.c);
    const webGain = W.qa('#shop .gain').map((e: any) => e.textContent);
    const r = X.nextBuy(closet, gen(closet).length);
    assert.deepEqual(r.top.map((o) => o.b.id + ':' + o.c), webTop);
    assert.deepEqual(r.top.map((o) => '+' + o.g), webGain);
    const note = W.qa('#shop .note p').map((e: any) => e.textContent).find((t: string) => /pair with/.test(t)) ?? '';
    assert.equal(note.split('.')[0], r.zero.slice(0, 8).map((o) => o.b.n + ' in ' + o.c).join(', ') || '');
  }
});

test('bought, wishlist add, wishlist buy and remove: same saved data', () => {
  const W = web(seed());
  let s = stateFrom(seed());
  W.go('shop', 'next');
  const b = W.q('#shop [data-a=bought]'), wb = W.q('#shop [data-a=wishbasic]');
  const [bid, bc, wid, wc] = [b.dataset.b, b.dataset.c, wb.dataset.id, wb.dataset.c];
  W.click(wb); s = X.wishBasic(s, wid, wc, today()).state;
  W.go('shop', 'next'); W.click(W.q('#shop [data-a=bought][data-b=' + bid + '][data-c=' + bc + ']'));
  s = X.bought(s, bid, bc, today()).state;
  assert.deepEqual(noIds(W.ls('closet')), noIds(plain(s.closet)), 'closet after bought');
  assert.deepEqual(noIds(W.ls('wish')), noIds(plain(s.wish)), 'wish after bought');
  assert.deepEqual(W.ls('sess'), plain(s.sess), 'shopping log');
  W.go('shop', 'basics'); W.click(W.q('#shop [data-a=wishbasic][data-id=b12]')); s = X.wishBasic(s, 'b12', undefined, today()).state;
  W.click(W.q('#shop [data-a=wishbasic][data-id=b11]')); s = X.wishBasic(s, 'b11', undefined, today()).state;
  assert.deepEqual(noIds(W.ls('wish')), noIds(plain(s.wish)), 'wish from basics');
  W.go('shop', 'wish'); W.click(W.q('#shop [data-a=wbuy][data-i="0"]')); s = X.wishBuy(s, 0, today())!.state;
  W.go('shop', 'wish'); W.click(W.q('#shop [data-a=wdel][data-i="0"]')); s = X.wishRemove(s, 0);
  assert.deepEqual(noIds(W.ls('closet')), noIds(plain(s.closet)), 'closet after wish buy');
  assert.deepEqual(noIds(W.ls('wish')), noIds(plain(s.wish)), 'wish after remove');
  assert.deepEqual(W.ls('sess'), plain(s.sess), 'log after wish buy');
});

test('wishlist shows the same gain for each saved piece', () => {
  const W = web(seed());
  W.go('shop', 'basics');
  for (const id of ['b12', 'b4', 'b6']) W.click(W.q('#shop [data-a=wishbasic][data-id=' + id + ']'));
  W.go('shop', 'wish');
  const wish: Piece[] = W.ls('wish'), cur = gen(seed()).length;
  const mine = wish.map((p) => { const g = X.gainOf(seed(), cur, p); return g > 0 ? 'Adds ' + X.plural(g, 'outfit') : 'Adds no outfits yet'; });
  assert.deepEqual(W.qa('#shop .cd .k[style*="margin-top:6px"]').map((e: any) => e.textContent), mine);
});

test('fit: sizes by brand, fit check and measurements match', () => {
  const W = web(seed());
  for (const b of Object.keys(C.BR)) for (const ch of [34, 36, 39, 40, 43, 46, 48, 50]) assert.equal(X.sizeFor(b, ch), W.w.sizeFor(b, ch), b + ' ' + ch);
  W.go('fit', 'meas');
  const set = (k: string, v: string) => { const i = W.q('[data-meas=' + k + ']'); i.value = v; i.dispatchEvent(new W.w.Event('input', { bubbles: true })); };
  set('chest', '40'); set('shoulder', '18'); set('waist', '');
  let s = X.setMeas(X.setMeas(X.setMeas(emptyState(), 'chest', '40'), 'shoulder', '18'), 'waist', '');
  assert.deepEqual(W.ls('meas'), s.meas);
  for (const [gc, gs] of [[40.5, 0], [42, 17], [44, 18.5], [45.5, 17.6], [47, 19.5], [48.5, 18.8], [50, 21], [0, 18]]) {
    W.d.getElementById('fc-chest').value = gc ? String(gc) : ''; W.d.getElementById('fc-shoulder').value = gs ? String(gs) : '';
    W.click(W.q('#fit [data-a=fitcheck]'));
    const r = X.fitCheck(s.meas, gc, gs);
    const out = W.text('#fc-out');
    if (typeof r === 'string') assert.equal(out, r);
    else assert.equal(out, r.map((v) => v.title + v.body).join(''));
  }
  assert.equal(X.fitCheck({}, 40, 0), 'Enter your own chest measurement first.');
});

test('colour guide: verdicts and pairings match', () => {
  const W = web(seed());
  W.go('fit', 'colors');
  for (const [a, b] of [['black', 'white'], ['camel', 'navy'], ['red', 'green'], ['tan', 'tan'], ['olive', 'cream']]) {
    W.click(W.q('#fit [data-a=cm][data-w=a][data-c=' + a + ']')); W.click(W.q('#fit [data-a=cm][data-w=b][data-c=' + b + ']'));
    const v = X.colourVerdict(a, b);
    assert.equal(W.text('#fit .verdict'), v.title + v.body, a + '+' + b);
  }
});

test('care: status and logging match', () => {
  const care = { leather_boots: daysAgo(95), white_sneakers: daysAgo(3), leather_jacket: daysAgo(30) };
  const W = web(seed(), { care });
  W.go('more', 'care');
  assert.deepEqual(W.qa('#more .pill').map((e: any) => e.textContent), C.CARE.map((c) => X.careStatus(c, (care as any)[X.careKey(c.c)]).text));
  W.click(W.q('#more [data-a=care][data-k=belt]'));
  assert.deepEqual(W.ls('care'), X.logCare({ ...emptyState(), care }, 'belt', today()).care);
});

test('links: only web addresses open', () => {
  assert.equal(X.safeUrl('https://www.zara.com/x'), 'https://www.zara.com/x');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'tel:123', 'wardrobe://x', 'https://a b', 5, undefined]) assert.equal(X.safeUrl(bad), null, String(bad));
  for (const b of C.BASICS) for (const x of b.buy) assert.ok(X.safeUrl(x[3]), x[3]);
});
