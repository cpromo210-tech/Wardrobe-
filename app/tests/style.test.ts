// Style guard: colours, sizes and radii live in tokens.ts only. Screens and components may not hardcode them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..', 'src');
const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
const ui = files(root).filter((f) => !f.endsWith(path.join('theme', 'tokens.ts')) && !f.endsWith('icons.ts') && !f.includes(path.sep + 'engine' + path.sep));

test('no hardcoded colours outside tokens', () => {
  for (const f of ui) {
    const bad = fs.readFileSync(f, 'utf8').match(/['"]#[0-9a-fA-F]{3,8}['"]|rgba?\(/g);
    assert.equal(bad, null, path.relative(root, f) + ': ' + bad);
  }
});

test('no hardcoded sizes, spacing or radii outside tokens (0 and 1 allowed)', () => {
  const prop = /\b(fontSize|lineHeight|borderRadius|padding\w*|margin\w*|gap|width|height|minHeight|minWidth|maxWidth|top|left|right|bottom)\s*:\s*(\d+(?:\.\d+)?)\b/g;
  for (const f of ui) {
    for (const m of fs.readFileSync(f, 'utf8').matchAll(prop))
      assert.ok(+m[2] <= 1, `${path.relative(root, f)}: ${m[0]}`);
  }
});

test('every tab screen uses the shared Screen frame (loading and error states)', () => {
  const tabs = path.join(root, 'app', '(tabs)');
  for (const f of fs.readdirSync(tabs).filter((n) => !n.startsWith('_'))) {
    assert.match(fs.readFileSync(path.join(tabs, f), 'utf8'), /<Screen[\s>]/, f);
  }
});

test('everything tappable gives press feedback: no bare Pressable or Touchable in screens', () => {
  for (const f of ui.filter((x) => !x.endsWith('Press.tsx') && !x.endsWith('Sheet.tsx'))) {
    assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /<(Pressable|TouchableOpacity|TouchableHighlight)\b/, path.relative(root, f));
  }
});
