// lighter versions of the website's pictures (planer/leicht.js, planer/leicht/): which file a page asks for, when it goes back to the picture itself, and whether the list and the folder agree.
// Whether each still belongs to today's original asks the browser test planer_leicht (it has the website's files)
//   node --test viz3/test/unit/planer_leicht.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { leichtVon } from '../../planer/leicht.js';
const wo = p => new URL('../../planer/leicht/' + p, import.meta.url),
  D = { 'tex/a_col.jpg': '012#6b7a3c', 'tex/a_orm.webp': '1', 'tex/a_nrm.jpg': '01', 'tree/b.jpg': 'o1' },
  neu = (o = {}) => Object.assign(leichtVon(D, { wurzel: '../', ort: 'leicht/' }), { an: true }, o);

test('until the browser has shown that it can read them, nobody is sent to a light picture', () => {
  const L = neu({ an: false });
  assert.equal(L.fuer('../tex/a_col.jpg'), null);
  L.an = true;
  assert.equal(L.fuer('../tex/a_col.jpg'), 'leicht/0/tex/a_col.avif');
});
test('a laptop gets the full size, a phone half of it; where only half is kept, both get that', () => {
  assert.equal(neu().fuer('../tex/a_orm.webp'), 'leicht/1/tex/a_orm.avif');
  assert.equal(neu({ klein: true }).fuer('../tex/a_orm.webp'), 'leicht/1/tex/a_orm.avif');
  assert.equal(neu({ klein: true }).fuer('../tex/a_col.jpg'), 'leicht/1/tex/a_col.avif');
});
test('where the full size would not get lighter, a laptop keeps the picture itself', () => {
  assert.equal(neu().fuer('../tree/b.jpg'), null);
  assert.equal(neu({ klein: true }).fuer('../tree/b.jpg'), 'leicht/1/tree/b.avif');
});
test('who says how often a picture may be halved gets no smaller one', () => {
  assert.equal(neu({ klein: true }).fuer('../tex/a_col.jpg', 0), 'leicht/0/tex/a_col.avif');
  assert.equal(neu().fuer('../tex/a_col.jpg', 2), 'leicht/2/tex/a_col.avif');
  assert.equal(neu().fuer('../tex/a_nrm.jpg', 2), 'leicht/1/tex/a_nrm.avif');
});
test('pictures that are not on the list stay what they are', () => {
  for (const u of ['../sky/other.jpg', 'tex/a_col.jpg', 'data:image/png;base64,AAAA', 'blob:x', ''])
    assert.equal(neu().fuer(u), null);
});
test('how often a file is halved already stands in its address', () => {
  const L = neu();
  assert.equal(L.teil('leicht/1/tex/a_col.avif'), 1);
  assert.equal(L.teil('leicht/0/tex/a_col.avif'), 0);
  assert.equal(L.teil('../tex/a_col.jpg'), 0);
});
test('one that cannot be read is not asked for again, and after the third nobody asks for any', () => {
  const L = neu();
  L.fehlt('leicht/0/tex/a_col.avif');
  assert.equal(L.fuer('../tex/a_col.jpg'), null);
  assert.equal(L.fuer('../tex/a_nrm.jpg'), 'leicht/0/tex/a_nrm.avif');
  L.fehlt('leicht/0/tex/a_nrm.avif');
  L.fehlt('leicht/1/tex/a_orm.avif');
  assert.equal(L.an, false);
});
test('the mean colour of a photo, for the moment before it is there', () => {
  assert.equal(neu().ton('../tex/a_col.jpg'), 0x6b7a3c);
  assert.equal(neu().ton('../tex/a_nrm.jpg'), null);
  assert.equal(neu({ an: false }).ton('../tex/a_col.jpg'), 0x6b7a3c);
});

const teile = e => e.wie.match(/^o?(\d+)/)[1],
  LISTE = existsSync(wo('liste.json')) ? JSON.parse(readFileSync(wo('liste.json'), 'utf8')) : {};
test('every version on the list lies in the folder, and nothing else', () => {
  const soll = new Set(),
    ist = new Set();
  for (const [p, e] of Object.entries(LISTE)) {
    assert.match(e.sha, /^[0-9a-f]{12}$/, p);
    assert.match(e.wie, /^o?[012]+ \d+ 4:[24]:[04] v\d+$/, p);
    for (const t of teile(e)) soll.add(`${t}/${p.replace(/\.\w+$/, '')}.avif`);
  }
  assert.ok(soll.size > 200, `${soll.size} versions`);
  for (const f of readdirSync(wo('.'), { recursive: true })) if (f.endsWith('.avif')) ist.add(f);
  assert.deepEqual([...ist].sort(), [...soll].sort());
});
test('none is heavier than what it stands for, and together they weigh little enough for the repo', () => {
  let n = 0;
  for (const [p, e] of Object.entries(LISTE))
    for (const t of teile(e)) {
      const b = statSync(wo(`${t}/${p.replace(/\.\w+$/, '')}.avif`)).size;
      n += b;
      assert.ok(b < e.war, `${p}: ${b} of ${e.war}`);
    }
  assert.ok(n > 0 && n < 22e6, `${n} bytes`);
});
