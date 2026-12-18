// Screen logic from the web app, as plain functions. Actions take the state and return a new one.
// tests/parity.test.ts replays the same taps in index.html and checks the saved data is identical.
import { BASICS, CARE, FORM, BR, SZC } from './content.ts';
import { CO, cmatch } from './color.ts';
import { BOTTOMS, gen, pieces, SHOES, SLOT, type BottomKind, type Outfit, type Piece } from './outfits.ts';
import type { State } from '../data/model.ts';

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const sent = (s: string) => cap(s.toLowerCase());
export const plural = (n: number, w: string) => n + ' ' + w + (n === 1 ? '' : 's');
export const formName = (f: number) => sent(FORM[f] ?? '');

export function ofName(o: Outfit) {
  const c = o.top.c, f = o.form;
  if (pieces(o).every((p) => p.c === c)) return 'The ' + c + ' monochrome';
  if (f === 3) return 'The dressed up';
  if (o.layer && o.layer.base === 'b4') return 'The leather look';
  if (f === 1) return 'The weekend';
  return 'The smart casual';
}

// ── wears and cost per wear ──
export const wears = (p: Piece) => (p.wears || []).length;
export const cpw = (p: Piece) => { const n = wears(p); return n ? (p.price || 0) / n : p.price || 0; };
export const lastWear = (p: Piece) => { const w = p.wears || []; return w.length ? w[w.length - 1] : null; };
export const daysSince = (d: string | null, now = new Date()) =>
  d ? Math.floor((now.getTime() - new Date(d + 'T00:00:00').getTime()) / 86400000) : null;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtD = (d: string) => { const x = new Date(d + 'T00:00:00'); return MON[x.getMonth()] + ' ' + x.getDate(); };

export function wearLine(p: Piece, now = new Date()) {
  const w = wears(p), d = daysSince(lastWear(p), now), stale = d !== null && d > 60;
  if (!w) return { text: 'Not worn yet', tone: 'new' as const };
  if (stale) return { text: 'Idle ' + d + ' days', tone: 'idle' as const };
  return { text: plural(w, 'wear') + (p.price ? ', $' + cpw(p).toFixed(2) + ' each' : ''), tone: 'ok' as const };
}

export function closetStats(s: State, outfitCount: number, now = new Date()) {
  return {
    outfits: outfitCount,
    spent: s.closet.reduce((a, b) => a + (b.price || 0), 0),
    wears: s.closet.reduce((a, b) => a + wears(b), 0),
    idle: s.closet.filter((p) => { const d = daysSince(lastWear(p), now); return d !== null && d > 60; }).length,
  };
}

/** Today's pick: built around what was worn least. shuf steps through the top 12. */
export function pickOfDay(all: Outfit[], today: string, shuf: number, now = new Date()) {
  if (!all.length) return null;
  const sc = (o: Outfit) => pieces(o).reduce((a, p) => { const d = daysSince(lastWear(p), now); return a + (d === null ? 90 : Math.min(d, 90)); }, 0) / pieces(o).length + (o.layer ? 2 : 0);
  const seed = +today.replace(/-/g, '');
  const r = all.map((o, i) => ({ o, s: sc(o) + ((seed * (i + 7)) % 13) / 13 })).sort((a, b) => b.s - a.s);
  return r[shuf % Math.min(r.length, 12)].o;
}

// ── adding pieces ──
export const newPieceId = () => 'p' + Date.now() + Math.floor(Math.random() * 90 + 10);
type Added = { state: State; gain: number; message: string };

/** Add to the closet or the wishlist, log the shopping session, like the web app's addPiece. */
export function addPiece(s: State, p: Piece, dest: 'closet' | 'wish', date: string, id = newPieceId()): Added {
  const q: Piece = { ...p, id, added: date };
  if (dest === 'wish') return { state: { ...s, wish: [...s.wish, q] }, gain: 0, message: 'Saved to your wishlist' };
  const before = gen(s.closet).length;
  q.wears = [];
  const closet = [...s.closet, q];
  const gain = gen(closet).length - before;
  const sess = [...s.sess, { d: date, n: q.n + ', ' + q.c, cost: q.price || 0, gain }];
  return { state: { ...s, closet, sess }, gain, message: gain > 0 ? 'Added. ' + plural(gain, 'new outfit') + '.' : 'Added to your closet' };
}

const BASIC_SHOE: Record<string, string> = { b2: 'boot_dress', b8: 'sneaker_retro' };
const BASIC_BOTTOM: Record<string, string> = { b1: 'trouser', b10: 'jean' };
export const basic = (id: string) => BASICS.find((b) => b.id === id)!;

function basicPiece(id: string, c: string): Piece {
  const bd = basic(id);
  const p: Piece = { base: bd.id, n: bd.n, slot: bd.slot, c, form: [...bd.form], fit: bd.fit, price: bd.price } as Piece;
  const st = BASIC_SHOE[bd.id], bk = BASIC_BOTTOM[bd.id];
  if (st) { p.stype = st; p.form = [...SHOES[st].form]; }
  if (bk) p.bk = bk;
  return p;
}

/** "I bought it" on a basic. Takes it off the wishlist if it was there. */
export function bought(s: State, id: string, c: string, date: string, pid?: string): Added {
  const dup = s.closet.some((p) => p.base === id && p.c === c);
  const wi = s.wish.findIndex((x) => x.base === id);
  const wish = wi > -1 ? s.wish.filter((_, i) => i !== wi) : s.wish;
  const r = addPiece({ ...s, wish }, basicPiece(id, c) as Piece, 'closet', date, pid);
  return dup ? { ...r, message: 'Added. You already had one in ' + c + '.' } : r;
}

export function wishBasic(s: State, id: string, c: string | undefined, date: string, pid?: string): Added | { state: State; gain: 0; message: string } {
  const bd = basic(id);
  if (s.wish.some((p) => p.base === bd.id)) return { state: s, gain: 0, message: 'Already on your wishlist' };
  const p = { base: bd.id, n: bd.n, slot: bd.slot, c: c || bd.cols[0], form: [...bd.form], fit: bd.fit, price: bd.price,
    links: bd.buy.map((x) => ({ store: x[0], label: x[1], price: x[2], url: x[3] })) } as unknown as Piece;
  return addPiece(s, p, 'wish', date, pid);
}

export function wishBuy(s: State, i: number, date: string, pid?: string): Added | null {
  const it = s.wish[i];
  if (!it) return null;
  const { url, store, links, ...p } = it as Piece & { links?: unknown };
  return addPiece({ ...s, wish: s.wish.filter((_, j) => j !== i) }, p as Piece, 'closet', date, pid);
}

export const wishRemove = (s: State, i: number): State => ({ ...s, wish: s.wish.filter((_, j) => j !== i) });

// ── wear, favourites, care, measurements ──
export function wear(s: State, o: Outfit, date: string): State {
  const ids = pieces(o).map((p) => p.id);
  return { ...s, closet: s.closet.map((p) => (ids.includes(p.id) ? { ...p, wears: [...(p.wears || []), date] } : p)) };
}
export function unwear(s: State, o: Outfit, date: string): State {
  const ids = pieces(o).map((p) => p.id);
  return { ...s, closet: s.closet.map((p) => {
    if (!ids.includes(p.id)) return p;
    const w = (p.wears || []).slice(), i = w.lastIndexOf(date);
    if (i > -1) w.splice(i, 1);
    return { ...p, wears: w };
  }) };
}
export const toggleFav = (s: State, key: string): State =>
  ({ ...s, fav: s.fav.includes(key) ? s.fav.filter((k) => k !== key) : [...s.fav, key] });

export const careKey = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '_');
export const logCare = (s: State, key: string, date: string): State => ({ ...s, care: { ...s.care, [key]: date } });

export function careStatus(c: (typeof CARE)[number], last: string | undefined, now = new Date()) {
  if (!(c.d > 0)) return { text: 'Every wash', tone: 'mid' as const };
  const d = daysSince(last ?? null, now);
  if (d === null) return { text: 'Not logged yet', tone: 'warn' as const };
  const due = c.d - d;
  return { text: due < 0 ? 'Overdue by ' + -due + ' days' : 'Due in ' + due + ' days', tone: due < 0 ? 'bad' as const : due < 7 ? 'warn' as const : 'sand' as const };
}

export function setMeas(s: State, key: string, raw: string): State {
  const v = parseFloat(raw), meas = { ...s.meas };
  if (isNaN(v)) delete meas[key]; else meas[key] = v;
  return { ...s, meas };
}

// ── shop ──
function hypo(x: Partial<Piece>): Piece {
  return { id: 'x', base: x.base || 'custom', n: x.n || '', slot: x.slot!, c: x.c!, form: x.stype && SHOES[x.stype] ? [...SHOES[x.stype].form] : (x.form || [1, 2]),
    fit: x.fit || 'reg', price: x.price || 0, stype: x.stype || undefined, bk: x.bk || undefined };
}
/** How many outfits a piece would add to this closet. */
export const gainOf = (closet: Piece[], current: number, x: Partial<Piece>) => gen([...closet, hypo(x)]).length - current;

export function nextBuy(closet: Piece[], current: number) {
  const opts: { b: (typeof BASICS)[number]; c: string; g: number; v: number }[] = [];
  for (const b of BASICS) for (const c of b.cols) {
    if (closet.some((p) => p.base === b.id && p.c === c)) continue;
    const g = gainOf(closet, current, { base: b.id, slot: b.slot, c, form: [...b.form], fit: b.fit, price: b.price });
    opts.push({ b, c, g, v: (g / b.price) * 100 });
  }
  opts.sort((a, b) => b.v - a.v || b.g - a.g);
  return { top: opts.filter((o) => o.g > 0).slice(0, 10), zero: opts.filter((o) => o.g === 0) };
}

// ── fit ──
export function sizeFor(brand: string, chest?: number) {
  if (!chest) return null;
  const f = (BR as Record<string, { f: string }>)[brand]?.f ?? 'true';
  const tbl = (SZC as Record<string, readonly (readonly [number, string])[]>)[f];
  for (const row of tbl) if (chest <= row[0]) return row[1];
  return 'XL';
}

type Verdict = { title: string; body: string; tone: 'bad' | 'warn' | 'sand' };
export function fitCheck(meas: Record<string, number>, garmentChest: number, garmentShoulder: number): Verdict[] | string {
  if (!meas.chest) return 'Enter your own chest measurement first.';
  const out: Verdict[] = [];
  const v = (title: string, body: string, tone: Verdict['tone']) => out.push({ title, body, tone });
  if (garmentChest) {
    const e = garmentChest - meas.chest, t = 'Chest, ' + e.toFixed(1) + '" of ease';
    if (e < 1) v(t, 'Too tight. It will pull across the chest. Size up.', 'bad');
    else if (e < 3) v(t, 'Very slim. Works if you are not layering under it.', 'warn');
    else if (e < 6) v(t, 'The sweet spot. Fitted, with room for a tee underneath.', 'sand');
    else if (e < 9) v(t, 'Relaxed. Good for a hoodie, too much for a slim shirt.', 'warn');
    else v(t, 'Too big. It will look sloppy. Size down.', 'bad');
  }
  if (garmentShoulder && meas.shoulder) {
    const d = garmentShoulder - meas.shoulder, t = 'Shoulder, ' + (d > 0 ? '+' : '') + d.toFixed(1) + '"';
    if (d < -0.5) v(t, 'Too narrow. A tailor cannot fix this. Do not buy it.', 'bad');
    else if (d <= 0.75) v(t, 'Correct. The seam lands on your shoulder bone.', 'sand');
    else if (d <= 1.5) v(t, 'Slightly wide. Fine on a relaxed jacket, wrong on a blazer.', 'warn');
    else v(t, 'Far too wide. The seam will droop. This cannot be tailored out.', 'bad');
  }
  return out.length ? out : 'Enter at least a garment chest.';
}

export function colourVerdict(a: string, b: string) {
  const ok = !!cmatch(a, b), same = CO[a].w === CO[b].w;
  return {
    ok,
    title: ok ? 'They match' : 'Skip it',
    body: a === b ? 'Same colour. Works when the textures differ.'
      : ok ? (same ? 'Both ' + (CO[a].w ? 'warm' : 'cool') + '. A clean pairing.' : 'One warm, one cool, and they still sit together.')
        : 'Not a pairing. Put a neutral between them or swap one.',
  };
}
/** Colours a colour pairs with, for the colour guide. */
export const pairsWith = (c: string) => [...CO[c].c, ...CO[c].t].filter((x, i, a) => CO[x] && a.indexOf(x) === i);

export const kindName = (p: Piece) => (p.stype && SHOES[p.stype] ? SHOES[p.stype].n : p.slot === 'bottom' && p.bk ? BOTTOMS[p.bk as BottomKind] : SLOT[p.slot]);

/** Only open web links. Anything else (javascript:, data:, app schemes) is refused. */
export const safeUrl = (u: unknown): string | null => (typeof u === 'string' && /^https?:\/\/[^\s]+$/i.test(u) ? u : null);
