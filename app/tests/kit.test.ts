// The new engine helpers match the web app: kind names and the season filter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import jsdom from 'jsdom';
import { gen, kindOf, seasonFilter, type Piece } from '../src/engine/outfits.ts';
import { ICONS } from '../src/ui/icons.ts';
import { TABS } from '../src/ui/tabs.ts';

const html = fs.readFileSync(path.join(import.meta.dirname, '..', '..', 'index.html'), 'utf8');
const P = (id: string, slot: string, c: string, form: number[], x: Partial<Piece> = {}): Piece => ({ id, slot, c, form, fit: 'slim', ...x });
const cl = [
  P('t', 'top', 'white', [1, 2]), P('b', 'bottom', 'navy', [1, 2], { bk: 'jean' }), P('s', 'shoe', 'black', [1, 2], { stype: 'sneaker_retro' }),
  P('l1', 'layer', 'black', [1, 2], { base: 'b4' }), P('l2', 'layer', 'camel', [1, 2], { base: 'b13' }), P('x', 'bottom', 'grey', [1, 2], { n: 'Grey shorts' }),
];

test('season filter matches the web app for every season', () => {
  for (const season of ['all', 'hot', 'cool']) {
    const dom = new jsdom.JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/', virtualConsole: new jsdom.VirtualConsole(),
      beforeParse(w: any) { w.scrollTo = () => {}; w.localStorage.setItem('wd1_season', JSON.stringify(season)); } });
    const w: any = dom.window;
    const web = JSON.parse(JSON.stringify(w.seasonF(w.gen(cl)).map((o: any) => o.key)));
    assert.deepEqual(seasonFilter(gen(cl), season).map((o) => o.key), web, season);
    assert.deepEqual(cl.map(kindOf), JSON.parse(JSON.stringify(cl.map((p) => w.eval('kindOf')(p)))));
  }
});

test('tab bar icons exist and match the web app tab order', () => {
  assert.deepEqual(TABS.map((t) => t.label), ['Closet', 'Outfits', 'Shop', 'Fit', 'More']);
  for (const t of TABS) assert.ok(ICONS[t.icon].length > 0, t.icon);
});
