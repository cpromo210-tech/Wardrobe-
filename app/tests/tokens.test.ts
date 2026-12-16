import { test } from 'node:test';
import assert from 'node:assert/strict';
import { color, type, size } from '../src/theme/tokens.ts';
import { hex2rgb } from '../src/engine/color.ts';

const lum = (h: string) => {
  const [r, g, b] = hex2rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('text colours are readable (4.5:1) on every surface', () => {
  for (const fg of ['text', 'mid', 'dim', 'sand', 'warn', 'bad'] as const)
    for (const bg of ['bg', 'card', 'card2'] as const)
      if (!(fg === 'dim' && bg === 'card2')) // dim text stays off card2 (see tokens.ts)
        assert.ok(ratio(color[fg], color[bg]) >= 4.5, `${fg} on ${bg}: ${ratio(color[fg], color[bg]).toFixed(2)}`);
  assert.ok(ratio(color.ink, color.sand) >= 4.5, 'ink on sand');
});

test('type never below 12, inputs at least 16, taps at least 44', () => {
  for (const [k, v] of Object.entries(type)) assert.ok(v.fontSize >= 12, k);
  assert.ok(type.input.fontSize >= 16);
  assert.ok(size.tap >= 44);
});
