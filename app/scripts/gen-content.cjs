// Copies the web app's fixed content (basics, care, sales, brands, stores, rules) into src/engine/content.ts.
// Run: node scripts/gen-content.cjs. The parity test fails if the copy drifts from index.html.
const fs = require('fs'), path = require('path'), { JSDOM, VirtualConsole } = require('jsdom');
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/', virtualConsole: new VirtualConsole(), beforeParse(w) { w.scrollTo = () => {}; } }).window;
const names = ['BASICS', 'CARE', 'SALE', 'BR', 'SZC', 'M', 'STORES', 'SHOPS', 'RULES', 'FORM', 'NEUTRAL'];
let out = '// Generated from index.html by scripts/gen-content.cjs. Do not edit by hand.\n/* eslint-disable */\n';
for (const n of names) {
  const v = JSON.parse(JSON.stringify(w.eval(n)));
  // Store colours were CSS variables for the old design; the new app does not use them.
  if (n === 'STORES' || n === 'SHOPS') v.forEach((g) => g.s.forEach((s) => delete s.c));
  out += `export const ${n} = ${JSON.stringify(v, null, 1)} as const;\n`;
}
fs.writeFileSync(path.join(__dirname, '..', 'src', 'engine', 'content.ts'), out);
console.log('wrote', names.join(' '));
