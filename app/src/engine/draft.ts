// The Add / Edit / "Should I buy it?" sheet, as plain functions copied from the web app's AF logic.
// tests/draft.test.ts drives the web sheet in jsdom and requires the same pieces and text.
import { cmatch, readColor, type ColorRead } from './color.ts';
import { basic } from './wardrobe.ts';
import { BOTTOMS, gen, SHOES, SLOT, type BottomKind, type Piece, type Slot } from './outfits.ts';
import { cap, plural } from './wardrobe.ts';
import type { State } from '../data/model.ts';

export type Mode = 'add' | 'edit' | 'check';
export type Draft = {
  mode: Mode; id?: string; n: string; slot: Slot; fit: string; stype: string; bk: string; c: string; hex: string | null;
  price: string; img: string | null; base: string | null; ranked: ColorRead['ranked'] | null; share: number | null;
  spot: [number, number] | null; manual: boolean;
};

export const draftNew = (mode: Mode = 'add', seed: Partial<Draft> = {}): Draft => ({
  mode, n: '', slot: 'top', fit: 'slim', stype: '', bk: '', c: 'black', hex: null, price: '', img: null, base: null,
  ranked: null, share: null, spot: null, manual: false, ...seed,
});

export const draftFromPiece = (p: Piece): Draft => draftNew('edit', {
  id: p.id, n: p.n ?? '', slot: p.slot as Slot, fit: p.fit === '-' ? 'reg' : p.fit, stype: p.stype || '', bk: p.bk || '', c: p.c,
  hex: p.hex || null, price: p.price ? String(p.price) : '', img: p.img || null, base: p.base === 'custom' ? null : p.base, manual: !p.hex,
});

/** The piece this draft describes, before name checks. */
export function draftPiece(d: Draft): Piece {
  const b = d.base ? BASICS_BY_ID(d.base) : null;
  return { id: d.id ?? 'x', base: d.base || 'custom', n: d.n, slot: d.slot, c: d.c, fit: d.slot === 'shoe' || d.slot === 'belt' ? '-' : d.fit,
    stype: d.slot === 'shoe' ? d.stype : '', bk: d.slot === 'bottom' ? d.bk : '', form: b ? [...b.form] : [1, 2], price: parseFloat(d.price) || 0 } as Piece;
}
const BASICS_BY_ID = (id: string) => { try { return basic(id); } catch { return null; } };

export const setField = (d: Draft, k: 'slot' | 'fit' | 'stype' | 'bk', v: string): Draft =>
  ({ ...d, [k]: v, ...(k === 'slot' ? { base: null } : {}) });

/** Tap a colour. From the read-out chips (keep) it keeps the photo's reading; from the full grid it is set by hand. */
export const pickColour = (d: Draft, c: string, keep = false): Draft => ({ ...d, c, ...(keep ? {} : { manual: true, hex: null }) });

/** "Start from a basic": fills name, kind, fit and price. Tapping the same one again clears it. */
export function quick(d: Draft, id: string): Draft {
  if (d.base === id) return { ...d, base: null };
  const b = basic(id);
  const q: Draft = { ...d, base: b.id, n: b.n, slot: b.slot as Slot, fit: b.fit === '-' ? 'reg' : b.fit, price: d.price || String(b.price),
    stype: ({ b2: 'boot_dress', b8: 'sneaker_retro' } as Record<string, string>)[b.id] || '', bk: ({ b1: 'trouser', b10: 'jean' } as Record<string, string>)[b.id] || '' };
  return d.ranked ? q : { ...q, c: b.cols[0], manual: true };
}

export const applyRead = (d: Draft, r: ColorRead | null, img?: string | null, spot?: [number, number] | null): Draft =>
  !r ? d : { ...d, c: r.color, hex: r.hex, ranked: r.ranked, share: r.share, manual: false, spot: spot ?? null, ...(img ? { img } : {}) };

export const shoeNote = (stype: string) => {
  const s = SHOES[stype];
  if (!s) return '';
  const F = ['', 'Casual', 'Smart Casual', 'Dressy'];
  return F[s.form[0]] + (s.form.length > 1 ? ' to ' + F[s.form[s.form.length - 1]].toLowerCase() : '') + '. Works with '
    + s.bottoms.map((x) => BOTTOMS[x].toLowerCase()).join(', ') + '. Like ' + s.ex + '.';
};

/** The live "+N" box at the bottom of the sheet. */
export function verdict(d: Draft, closet: Piece[]) {
  const hp = draftPiece(d), ed = d.mode === 'edit';
  const base = ed ? closet.filter((p) => p.id !== d.id) : closet;
  const x = { ...hp, id: 'x', form: hp.stype && SHOES[hp.stype] ? [...SHOES[hp.stype].form] : hp.form, stype: hp.stype || undefined, bk: hp.bk || undefined };
  const g = gen([...base, x]).length - gen(base).length;
  const others = base.length, match = base.filter((p) => cmatch(p.c, d.c)).length;
  const dup = closet.find((p) => p.id !== d.id && p.slot === hp.slot && p.c === hp.c && (hp.stype || '') === (p.stype || '') && (p.base === hp.base || hp.base === 'custom'));
  return {
    gain: g,
    title: g > 0 ? (ed ? 'Part of ' : 'Adds ') + plural(g, 'outfit') : others ? 'No outfits from this yet' : 'Your first piece',
    body: (others ? cap(d.c) + ' goes with ' + match + ' of your ' + others + ' pieces.' : 'Add a top, a bottom and shoes to see outfits.')
      + (dup && !ed ? ' You already own a ' + dup.c + ' ' + SLOT[dup.slot].toLowerCase() + ': ' + dup.n + '.' : '')
      + (hp.price && g > 0 ? ' $' + (hp.price / g).toFixed(2) + ' per outfit.' : ''),
  };
}

/** The finished new piece (without id), or the reason it cannot be added. */
export function finishNew(d: Draft): { piece: Piece } | { error: string } {
  const p = draftPiece(d) as Piece & Record<string, unknown>;
  delete (p as Partial<Piece>).id;
  if (d.mode === 'check' && !p.n) p.n = cap(p.c) + ' ' + (p.stype ? SHOES[p.stype].n : p.bk ? BOTTOMS[p.bk as BottomKind] : SLOT[p.slot]).toLowerCase();
  if (!(p.n ?? '').trim()) return { error: 'Give it a name' };
  if (d.img) p.img = d.img;
  if (d.hex && !d.manual) p.hex = d.hex;
  if (!p.stype) delete p.stype; else p.form = [...SHOES[p.stype].form];
  if (!p.bk) delete p.bk;
  return { piece: p };
}

/** Save an edit in place, like the web app's afsave. */
export function saveEdit(s: State, d: Draft): { state: State } | { error: string } {
  const n = draftPiece(d);
  if (!(n.n ?? '').trim()) return { error: 'Give it a name' };
  return { state: { ...s, closet: s.closet.map((p0) => {
    if (p0.id !== d.id) return p0;
    const p = { ...p0, n: n.n, slot: n.slot, c: n.c, fit: n.fit, price: n.price };
    if (n.stype) { p.stype = n.stype; p.form = [...SHOES[n.stype].form]; } else delete p.stype;
    if (n.bk) p.bk = n.bk; else delete p.bk;
    if (d.img) p.img = d.img;
    if (d.manual) delete p.hex; else if (d.hex) p.hex = d.hex;
    return p;
  }) } };
}

// ── colour reading from pixels ──
export const READ_SIZE = 140;
/** Read the colour from a 140x140 RGBA image: the middle half, or a small square around a tapped point (0..1). */
export function readAt(data: ArrayLike<number>, fx?: number | null, fy?: number | null) {
  const Z = READ_SIZE;
  if (fx == null || fy == null) return readColor(data, Z, (Z * 0.25) | 0, (Z * 0.25) | 0, (Z * 0.75) | 0, (Z * 0.75) | 0);
  const cx = (fx * Z) | 0, cy = (fy * Z) | 0, r = 9;
  return readColor(data, Z, Math.max(0, cx - r), Math.max(0, cy - r), Math.min(Z, cx + r), Math.min(Z, cy + r));
}

/** A tap on a photo shown cropped to fill its box, mapped back to a point on the whole photo (0..1). */
export function tapToPhoto(x: number, y: number, boxW: number, boxH: number, imgW: number, imgH: number): [number, number] {
  const sc = Math.max(boxW / imgW, boxH / imgH), ox = (imgW * sc - boxW) / 2, oy = (imgH * sc - boxH) / 2;
  return [(x + ox) / (imgW * sc), (y + oy) / (imgH * sc)];
}
