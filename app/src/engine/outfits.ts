// Outfit engine: style rules and outfit generation.
// Moved from index.html unchanged in logic. tests/golden.test.ts proves it gives the same answers.
import { cmatch } from './color.ts';

export type Slot = 'top' | 'bottom' | 'shoe' | 'layer' | 'belt';
export type BottomKind = 'trouser' | 'chino' | 'jean' | 'short';

/** A saved piece, same field names as the wd1_closet data. */
export type Piece = {
  id: string;
  base?: string;
  n?: string;
  slot: Slot | string;
  c: string;
  form: number[];
  fit?: string;
  price?: number;
  stype?: string;
  bk?: string;
  hex?: string;
  img?: string;
  wears?: string[];
  added?: string;
  [k: string]: unknown; // keep unknown fields from old data
};

export type Outfit = {
  top: Piece; bottom: Piece; shoe: Piece; layer?: Piece; belt?: Piece;
  form?: number;
  key?: string; // 'top|bottom|shoe|layer|belt' ids, '-' for none. Saved favourites use this.
};

export const SHOES: Record<string, { n: string; form: number[]; bottoms: BottomKind[]; ex: string }> = {
  sneaker_retro: { n: 'Retro / Court Sneaker', form: [1, 2], bottoms: ['jean', 'chino', 'trouser', 'short'], ex: 'Nike Killshot, Samba, Stan Smith' },
  sneaker_chunky: { n: 'Chunky / Skater Sneaker', form: [1], bottoms: ['jean', 'chino', 'short'], ex: 'chunky white skaters, dad shoes' },
  boot_work: { n: 'Work / Rugged Boot', form: [1, 2], bottoms: ['jean', 'chino', 'trouser'], ex: 'Timberland originals, hikers' },
  boot_chelsea: { n: 'Chelsea / Ankle Boot', form: [2, 3], bottoms: ['jean', 'chino', 'trouser'], ex: 'suede chelsea, leather ankle boot' },
  boot_dress: { n: 'Leather Dress Boot', form: [2, 3], bottoms: ['jean', 'chino', 'trouser'], ex: 'lace-up dress boot, cap-toe boot' },
  loafer_penny: { n: 'Penny / Horsebit Loafer', form: [2, 3], bottoms: ['chino', 'trouser', 'jean'], ex: 'penny loafer, Gucci horsebit' },
  loafer_chunky: { n: 'Chunky / Tassel Loafer', form: [2, 3], bottoms: ['chino', 'trouser', 'jean'], ex: 'chunky tassel loafer, lug loafer' },
  dress: { n: 'Dress Shoe', form: [3], bottoms: ['trouser', 'chino'], ex: 'Aldo pointed-toe, oxford, derby' },
  sandal: { n: 'Sandal', form: [1], bottoms: ['short', 'jean'], ex: 'Birkenstock Arizona, slides' },
  clog: { n: 'Clog / Mule', form: [1], bottoms: ['jean', 'chino', 'short'], ex: 'Birkenstock Boston, leather clog' },
};
export const BOTTOMS: Record<BottomKind, string> = { trouser: 'Trousers', chino: 'Chinos', jean: 'Jeans', short: 'Shorts' };

/** A bottom's kind: its own bk if set, else guessed from the name and fit. */
export function bottomKind(b: Piece): string {
  if (b.bk) return b.bk;
  const n = (b.n || '').toLowerCase();
  if (/short/.test(n)) return 'short';
  if (/jean|denim/.test(n)) return 'jean';
  if (/trouser|pleat|slack|dress pant/.test(n)) return 'trouser';
  if (/chino|khaki/.test(n)) return 'chino';
  if (b.fit === 'wide') return 'trouser';
  return 'chino';
}
export const shoeForm = (s: Piece) => (s.stype && SHOES[s.stype] ? SHOES[s.stype].form : s.form);
export const isBootShoe = (s: Piece) => (s.stype ? /^boot/.test(s.stype) : s.base === 'b2');

/** 0 if the outfit breaks a rule, else its lowest shared formality level (1 to 3). */
export function valid(o: Outfit): number {
  const t = o.top, b = o.bottom, s = o.shoe;
  if (!t || !b || !s) return 0;
  const vis = [t, b, s];
  if (o.layer) vis.push(o.layer);
  if (o.belt) vis.push(o.belt);
  for (let i = 0; i < vis.length; i++)
    for (let j = i + 1; j < vis.length; j++) if (!cmatch(vis[i].c, vis[j].c)) return 0;
  if (s.stype && SHOES[s.stype] && !SHOES[s.stype].bottoms.includes(bottomKind(b) as BottomKind)) return 0;
  if (o.belt && isBootShoe(s) && o.belt.c !== s.c) return 0; // belt matches the boot
  if (b.fit === 'wide' && t.fit !== 'slim') return 0; // wide bottom needs a slim top
  let lv = t.form.slice();
  for (const p of [b, s, o.layer, o.belt]) {
    if (!p) continue;
    const pf = p === s ? shoeForm(s) : p.form;
    lv = lv.filter((x) => pf.includes(x));
  }
  if (!lv.length) return 0;
  return Math.min(...lv);
}

/** Every valid outfit in a closet, in the same order as the web app. */
export function gen(cl: Piece[]): Outfit[] {
  const by: Record<string, Piece[]> = {};
  for (const p of cl) (by[p.slot] = by[p.slot] || []).push(p);
  const T = by.top || [], B = by.bottom || [], S = by.shoe || [];
  const LY: (Piece | null)[] = [null, ...(by.layer || [])];
  const BE: (Piece | null)[] = [null, ...(by.belt || [])];
  const out: Outfit[] = [];
  for (const t of T) for (const b of B) for (const s of S) for (const l of LY) for (const be of BE) {
    const o: Outfit = { top: t, bottom: b, shoe: s };
    if (l) o.layer = l;
    if (be) o.belt = be;
    const f = valid(o);
    if (f) {
      o.form = f;
      o.key = [t.id, b.id, s.id, l ? l.id : '-', be ? be.id : '-'].join('|');
      out.push(o);
    }
  }
  return out;
}

export function pieces(o: Outfit): Piece[] {
  const a = [o.top, o.bottom, o.shoe];
  if (o.layer) a.push(o.layer);
  if (o.belt) a.push(o.belt);
  return a;
}

export const SLOT: Record<string, string> = { top: 'Top', bottom: 'Bottom', shoe: 'Shoes', layer: 'Layer', belt: 'Belt' };

/** Short kind name, like the web app's kindOf. */
export const kindOf = (p: Piece) =>
  p.stype && SHOES[p.stype] ? SHOES[p.stype].n : p.slot === 'bottom' ? BOTTOMS[bottomKind(p) as BottomKind] : SLOT[p.slot] ?? p.slot;

/** Season filter, like the web app's seasonF: hot drops layers except the cardigan, cool needs a layer. */
export const seasonFilter = (all: Outfit[], season: string) =>
  season === 'hot' ? all.filter((o) => !o.layer || o.layer.base === 'b13') : season === 'cool' ? all.filter((o) => o.layer) : all;
