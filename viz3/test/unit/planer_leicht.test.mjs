// lighter versions of the website's pictures (planer/leicht.js, planer/leicht/): which file a page asks for, when it goes back to the picture itself, and whether the list and the folder agree.
// Whether each still belongs to today's original asks the browser test planer_leicht (it has the website's files)
//   node --test viz3/test/unit/planer_leicht.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { leichtVon, lichtAus } from '../../planer/leicht.js';
const wo = p => new URL('../../planer/leicht/' + p, import.meta.url),
  D = {
    'tex/a_col.jpg': '012#6b7a3c',
    'tex/a_orm.webp': '1',
    'tex/a_nrm.jpg': '01',
    'models/b.glb.json': '01',
    'hdri/day.hdr.json': '0#4b4a4c',
    'snd/wind.mp3': '1',
  },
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
test('a model and a recording keep their name, the light of a sky becomes a picture, on phones the same', () => {
  assert.equal(neu().fuer('../models/b.glb.json'), 'leicht/0/models/b.glb.json');
  assert.equal(neu({ klein: true }).fuer('../models/b.glb.json'), 'leicht/1/models/b.glb.json');
  assert.equal(neu({ klein: true }).fuer('../hdri/day.hdr.json'), 'leicht/0/hdri/day.hdr.avif');
  assert.equal(neu({ klein: true }).fuer('../snd/wind.mp3'), 'leicht/1/snd/wind.mp3');
  assert.equal(neu().licht('../hdri/night.hdr.json'), null);
});
test('the light of a sky from the numbers of its picture', () => {
  const p = Uint8ClampedArray.of(0, 128, 255, 255, 150, 20, 97, 255),
    d = lichtAus(p, 0x4b4ab0);
  assert.deepEqual([d[0], d[2], d[3], d[7]], [0, 6, 1, 1]);
  assert.ok(Math.abs(d[1] - 6 * (128 / 255) ** 3) < 1e-6);
});
test('a browser that hides what is in a picture gives no light at all', () => {
  assert.throws(() => lichtAus(new Uint8ClampedArray(400).fill(255), 0x4b4a4c));
  assert.throws(() => lichtAus(new Uint8ClampedArray(400).fill(75), null));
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

const teile = e => e.wie.split(' ')[0],
  datei = p => (/^(models|snd)\//.test(p) ? p : p.replace(/\.\w+$/, '') + '.avif'),
  LISTE = existsSync(wo('liste.json')) ? JSON.parse(readFileSync(wo('liste.json'), 'utf8')) : {};
test('every version on the list lies in the folder, and nothing else', () => {
  const soll = new Set(),
    ist = new Set();
  for (const [p, e] of Object.entries(LISTE)) {
    assert.match(e.sha, /^[0-9a-f]{12}$/, p);
    assert.match(e.wie, /^[012]+ \d+ (4:[24]:[04]|mp3) v\d+$/, p);
    for (const t of teile(e)) soll.add(`${t}/${datei(p)}`);
  }
  assert.ok(soll.size > 200, `${soll.size} versions`);
  for (const f of readdirSync(wo('.'), { recursive: true })) if (/^\d.*\.\w+$/.test(f)) ist.add(f);
  assert.deepEqual([...ist].sort(), [...soll].sort());
});
test('none is heavier than what it stands for, and together they weigh little enough for the repo', () => {
  let n = 0;
  for (const [p, e] of Object.entries(LISTE))
    for (const t of teile(e)) {
      const b = statSync(wo(`${t}/${datei(p)}`)).size;
      n += b;
      assert.ok(b < e.war, `${p}: ${b} of ${e.war}`);
    }
  assert.ok(n > 0 && n < 22e6, `${n} bytes`);
});
