// The quiet lettering of the garden mode (shell/css/ruhig.css): the planner asks for it, the other garden stays as it is
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const lies = p => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8'),
  css = lies('shell/css/ruhig.css').replace(/\/\*[\s\S]*?\*\//g, '');

test('every rule holds only where the page asks for it', () => {
  const R = css.replace(/@media[^{]*\{/g, '').split('}').map(r => r.split('{')[0].trim()).filter(Boolean); // prettier-ignore
  assert.ok(R.length > 3);
  // (a rule may have several selectors: each of them needs the word; a comma within brackets parts none)
  const einzeln = r => [...r].reduce((L, c) => ((L.t += (c === '(') - (c === ')')), c === ',' && !L.t ? L.push('') : (L[L.length - 1] += c), L), Object.assign([''], { t: 0 })); // prettier-ignore
  assert.deepEqual([...einzeln('a :is(b,c),d')], ['a :is(b,c)', 'd']);
  for (const r of R) for (const s of einzeln(r)) assert.ok(s.trim().startsWith(':root[data-look="ruhig"]'), s);
});

test('it stands after all the files it speaks of, and only the planner has the word', () => {
  const T = lies('shell/parts.txt').split('\n').filter(z => /^css\//.test(z)); // prettier-ignore
  assert.deepEqual(T.slice(-3), ['css/ruhig.css', 'css/handy.css', 'css/daumen.css']); // (V60: what is for phones only has the last word, V85: and there the bars of a phone)
  assert.match(
    lies('planer/bauen3d.py'),
    /<html lang="de" data-look="ruhig" data-finger="an" data-figur="frei" data-stauden="nah">/
  );
  assert.doesNotMatch(lies('shell/head.html') + lies('build.py'), /data-look|data-finger|data-figur|data-stauden/);
});
