// The quiet lettering of the garden mode (shell/css/ruhig.css): the planner asks for it, the other garden stays as it is
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const lies = p => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8'),
  css = lies('shell/css/ruhig.css').replace(/\/\*[\s\S]*?\*\//g, '');

test('every rule holds only where the page asks for it', () => {
  const R = css.replace(/@media[^{]*\{/g, '').split('}').map(r => r.split('{')[0].trim()).filter(Boolean); // prettier-ignore
  assert.ok(R.length > 3);
  for (const r of R) {
    assert.ok(r.startsWith(':root[data-look="ruhig"]'), r);
    let t = 0;
    for (const c of r) (c === '(' && t++, c === ')' && t--, assert.ok(c !== ',' || t > 0, 'a second selector without the word: ' + r)); // prettier-ignore
  }
});

test('it stands after all the files it speaks of, and only the planner has the word', () => {
  const T = lies('shell/parts.txt').split('\n').filter(z => /^css\//.test(z)); // prettier-ignore
  assert.equal(T.at(-1), 'css/ruhig.css');
  assert.match(lies('planer/bauen3d.py'), /<html lang="de" data-look="ruhig" data-finger="an" data-figur="frei" data-stauden="nah">/);
  assert.doesNotMatch(lies('shell/head.html') + lies('build.py'), /data-look|data-finger|data-figur|data-stauden/);
});
