// Colour grid, colour matching and the colour reader.
// Moved from index.html unchanged in logic. tests/golden.test.ts proves it gives the same answers.

export type ColorInfo = { h: string; w: 0 | 1; c: string[]; t: string[] };

export const CO: Record<string, ColorInfo> = {
  black: { h: '#111111', w: 0, c: ['red', 'navy', 'grey', 'white', 'lightblue'], t: ['charcoal', 'lightgrey'] },
  navy: { h: '#1a2744', w: 0, c: ['black', 'tan', 'grey', 'white'], t: ['blue', 'lightblue'] },
  grey: { h: '#8a8a8a', w: 0, c: ['black', 'navy', 'pink', 'white', 'red'], t: ['lightgrey', 'charcoal'] },
  tan: { h: '#c9a87c', w: 1, c: ['black', 'navy', 'green', 'brown', 'red'], t: ['camel', 'beige'] },
  white: { h: '#f4f2ed', w: 0, c: ['black', 'navy', 'grey', 'green'], t: ['lightgrey', 'cream'] },
  green: { h: '#2d5a3d', w: 1, c: ['black', 'lightblue', 'grey', 'yellow', 'tan'], t: ['olive'] },
  blue: { h: '#2f6fbf', w: 0, c: ['black', 'tan', 'white', 'navy'], t: ['lightblue', 'navy'] },
  charcoal: { h: '#3a3a3a', w: 0, c: ['black', 'navy', 'grey', 'tan', 'cream'], t: ['black', 'grey'] },
  burgundy: { h: '#8c2f52', w: 1, c: ['black', 'tan', 'grey', 'white'], t: ['red'] },
  red: { h: '#9e2b25', w: 1, c: ['black', 'navy', 'grey', 'white', 'tan'], t: ['burgundy', 'orange'] },
  orange: { h: '#d4622a', w: 1, c: ['black', 'grey', 'white', 'tan'], t: ['red', 'yellow'] },
  yellow: { h: '#e0b344', w: 1, c: ['black', 'green', 'grey', 'white', 'navy'], t: ['orange', 'tan'] },
  brown: { h: '#7a5230', w: 1, c: ['black', 'navy', 'grey', 'white', 'cream'], t: ['tan', 'camel', 'cognac'] },
  pink: { h: '#e0a9b8', w: 1, c: ['black', 'navy', 'grey', 'white'], t: ['burgundy'] },
  cream: { h: '#ede4d3', w: 1, c: ['black', 'navy', 'brown', 'charcoal', 'green'], t: ['beige', 'camel', 'white'] },
  camel: { h: '#b8926a', w: 1, c: ['black', 'navy', 'white', 'cream', 'brown'], t: ['tan', 'beige', 'cognac'] },
  olive: { h: '#5c6141', w: 1, c: ['black', 'tan', 'cream', 'white', 'navy'], t: ['green'] },
  lightgrey: { h: '#c4c4c4', w: 0, c: ['black', 'navy', 'charcoal', 'white'], t: ['grey', 'white'] },
  lightblue: { h: '#a8c8e8', w: 0, c: ['black', 'navy', 'grey', 'white', 'charcoal'], t: ['blue'] },
  beige: { h: '#d9cbb3', w: 1, c: ['black', 'navy', 'brown', 'charcoal'], t: ['cream', 'camel', 'tan'] },
  cognac: { h: '#9c5f2e', w: 1, c: ['black', 'navy', 'cream', 'white', 'olive'], t: ['brown', 'tan', 'camel'] },
};
export const CK = Object.keys(CO);

export function cmatch(a: string, b: string): 0 | 1 {
  if (a === b) return 1;
  const A = CO[a], B = CO[b];
  if (!A || !B) return 0;
  if (A.c.includes(b) || B.c.includes(a)) return 1;
  if (A.t.includes(b) || B.t.includes(a)) return 1;
  return 0;
}

export type RGB = [number, number, number];

export function hex2rgb(h: string): RGB {
  h = h.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export const rgb2hex = (a: number[]) =>
  '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

export function rgb2lab(r: number, g: number, b: number): RGB {
  r /= 255; g /= 255; b /= 255;
  r = r > 0.04045 ? Math.pow((r + 0.055) / 1.055, 2.4) : r / 12.92;
  g = g > 0.04045 ? Math.pow((g + 0.055) / 1.055, 2.4) : g / 12.92;
  b = b > 0.04045 ? Math.pow((b + 0.055) / 1.055, 2.4) : b / 12.92;
  let x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  let y = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 1.0;
  let z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  x = x > 0.008856 ? Math.cbrt(x) : 7.787 * x + 16 / 116;
  y = y > 0.008856 ? Math.cbrt(y) : 7.787 * y + 16 / 116;
  z = z > 0.008856 ? Math.cbrt(z) : 7.787 * z + 16 / 116;
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const LABS: Record<string, RGB> = {};
for (const c of CK) LABS[c] = rgb2lab(...hex2rgb(CO[c].h));

const dist2 = (L: RGB, q: RGB) => (L[0] - q[0]) ** 2 + (L[1] - q[1]) ** 2 + (L[2] - q[2]) ** 2;

export function nearestColor(r: number, g: number, b: number): string {
  const L = rgb2lab(r, g, b);
  let best = '', bd = 1e9;
  for (const c of CK) {
    const d = dist2(L, LABS[c]);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}

/** Ranked list of the closest grid colours. */
export function topColors(r: number, g: number, b: number, n = 3) {
  const L = rgb2lab(r, g, b);
  return CK.map((c) => ({ c, d: Math.sqrt(dist2(L, LABS[c])) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, n);
}

export type ColorRead = {
  rgb: RGB;
  hex: string;
  color: string;
  ranked: { c: string; pct: number }[];
  share: number;
  balanced: boolean;
};

/**
 * Read a garment's colour from RGBA pixels (S wide, square).
 * White-balances off the brightest neutral pixels, then takes the dominant colour
 * in the box x0..x1, y0..y1, not the average.
 */
export function readColor(
  d: ArrayLike<number>, S: number, x0: number, y0: number, x1: number, y1: number,
): ColorRead | null {
  let wr = 0, wg = 0, wb = 0, wn = 0, best = 0;
  for (let i = 0; i < d.length; i += 16) {
    const R = d[i], G = d[i + 1], B = d[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    if (mx < 170 || mx - mn > 40) continue;
    const l = R + G + B;
    if (l > best - 90) { wr += R; wg += G; wb += B; wn++; if (l > best) best = l; }
  }
  let gr = 1, gg = 1, gb = 1;
  if (wn > 4) {
    const ar = wr / wn, ag = wg / wn, ab = wb / wn, av = (ar + ag + ab) / 3;
    const cl = (v: number) => Math.min(1.35, Math.max(0.75, v));
    gr = cl(av / ar); gg = cl(av / ag); gb = cl(av / ab);
  }
  const bk: Record<string, [number, number, number, number]> = {};
  let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * S + x) * 4;
    const R = Math.min(255, d[i] * gr), G = Math.min(255, d[i + 1] * gg), B = Math.min(255, d[i + 2] * gb);
    const c = nearestColor(R, G, B), b = bk[c] || (bk[c] = [0, 0, 0, 0]);
    b[0] += R; b[1] += G; b[2] += B; b[3]++; n++;
  }
  const ks = Object.keys(bk).sort((a, b) => bk[b][3] - bk[a][3]);
  if (!ks.length) return null;
  const w = bk[ks[0]];
  const rgb = [w[0] / w[3], w[1] / w[3], w[2] / w[3]].map(Math.round) as RGB;
  const r = topColors(rgb[0], rgb[1], rgb[2], 3);
  const inv = r.map((x) => 1 / (x.d + 2)), tot = inv.reduce((a, b) => a + b, 0);
  return {
    rgb,
    hex: rgb2hex(rgb),
    color: r[0].c,
    ranked: r.map((x, i) => ({ c: x.c, pct: Math.round((inv[i] / tot) * 100) })),
    share: Math.round((w[3] / n) * 100),
    balanced: wn > 4,
  };
}
