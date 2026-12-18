// Saved data: the same keys and shapes as the web app (prefix wd1). Never rename them.
import type { Piece } from '../engine/outfits.ts';

export const PREFIX = 'wd1';

export type WishPiece = Piece & { url?: string; store?: string };
export type Session = { d: string; n: string; cost: number; gain: number };
export type Season = 'all' | 'hot' | 'cool';

export type State = {
  closet: Piece[];
  wish: WishPiece[];
  fav: string[]; // outfit keys 'top|bottom|shoe|layer|belt'
  meas: Record<string, number>;
  care: Record<string, string>; // care item -> last done date YYYY-MM-DD
  sess: Session[];
  season: Season;
  shoeFilter: string;
};

export const KEYS = ['closet', 'wish', 'fav', 'meas', 'care', 'sess', 'season', 'shoeFilter'] as const;
export type Key = (typeof KEYS)[number];

export const emptyState = (): State => ({
  closet: [], wish: [], fav: [], meas: {}, care: {}, sess: [], season: 'all', shoeFilter: 'all',
});

/** Local date YYYY-MM-DD. Never toISOString (wrong day at night in Texas). */
export function today(d = new Date()): string {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/** Same id style as the web app's addPiece. */
export const newId = () => 'p' + Date.now() + Math.floor(Math.random() * 90 + 10);
