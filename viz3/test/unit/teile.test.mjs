// The long browser tests go to several machines in parts (viz3/test/teile.json, .github/workflows/feat.yml): together the parts have to be the whole test, otherwise something would not be looked at
// any more without anybody noticing.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const TEILE = JSON.parse(fs.readFileSync(new URL('../teile.json', import.meta.url), 'utf8'));
// what parts a test knows: lib.parts([…]), teil('…') or a function under @teil
function kennt(name) {
  const s = fs.readFileSync(new URL(`../${name}.py`, import.meta.url), 'utf8'),
    L = /lib\.parts\([[(]([^\])]*)[\])]/.exec(s);
  return new Set(L ? [...L[1].matchAll(/'([\w-]+)'/g)].map(m => m[1]) : [...s.matchAll(/\bteil\('([\w-]+)'\)|@teil\s+def (\w+)\(/g)].map(m => m[1] || m[2])); // prettier-ignore
}
for (const [name, P] of Object.entries(TEILE))
  test(`${name}: its parts on several machines are the whole test`, () => {
    const alle = P.flatMap(p => p.split(','));
    assert.equal(new Set(alle).size, alle.length, 'none twice');
    assert.deepEqual(new Set(alle), kennt(name));
  });
