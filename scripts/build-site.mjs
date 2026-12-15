#!/usr/bin/env node
// Assembles the GitHub Pages site in _site/: the docs at the root, the library beside them.
// The docs import ../web/src/ locally; here they are rewritten to ./web/src/.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '_site');
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
cpSync(join(root, 'site'), out, { recursive: true });
cpSync(join(root, 'web/src'), join(out, 'web/src'), { recursive: true });
cpSync(join(root, 'tokens'), join(out, 'tokens'), { recursive: true });
for (const f of readdirSync(out)) {
  if (!/\.(html|js|css)$/.test(f)) continue;
  const p = join(out, f);
  writeFileSync(p, readFileSync(p, 'utf8').replaceAll('../web/src/', './web/src/').replaceAll('../tokens/', './tokens/'));
}
writeFileSync(join(out, '.nojekyll'), '');
console.log('built _site/');
