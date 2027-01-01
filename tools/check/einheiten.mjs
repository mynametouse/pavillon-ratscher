// einheiten.mjs <i/n>: the unit test files for machine i of n, shared out by how long they take (einheiten.json: seconds on GitHub's machines, only what takes longer than a few),
// the longest first, each to the machine that has least to do. Alone, node --test-shard only counts files: one machine had eight minutes, the others four.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url)),
  ORT = path.join(HIER, '..', '..', 'viz3', 'test', 'unit'),
  [i, n] = (process.argv[2] || '1/1').split('/').map(Number),
  D = JSON.parse(fs.readFileSync(path.join(HIER, 'einheiten.json'), 'utf8')),
  alle = fs
    .readdirSync(ORT)
    .filter(f => f.endsWith('.test.mjs'))
    .sort((a, b) => (D[b] || 2) - (D[a] || 2) || (a < b ? -1 : 1)),
  last = Array.from({ length: n }, () => ({ s: 0, f: [] }));
for (const f of alle) {
  const m = last.reduce((a, b) => (b.s < a.s ? b : a));
  m.s += D[f] || 2;
  m.f.push(f);
}
console.log(last[i - 1].f.map(f => 'viz3/test/unit/' + f).join('\n'));
