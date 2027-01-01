// „So geht's“ (viz3/src/grund/zeigen/, docs/planer/zeigen.md): every card says what it is good for and how it is done, leads somewhere and has its picture and its clip
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ZEIGREIN as R } from '../../src/grund/zeigen/zeigen_rein.js';
import { PFLOCKFILM as F } from '../../src/grund/zeigen/pflock_film.js';
const VIZ = fileURLToPath(new URL('../../', import.meta.url)),
  lies = p => fs.readFileSync(VIZ + p),
  gibt = p => fs.existsSync(VIZ + p),
  FENSTER = lies('src/grund/zeigen/zeigen.js').toString('utf8');
// what a film says of itself: its boxes, in their order, and how long it is
function film(p) {
  const b = lies(p),
    K = [];
  for (let i = 0; i + 8 <= b.length;) {
    const n = b.readUInt32BE(i) || b.length - i;
    K.push(b.toString('latin1', i + 4, i + 8));
    i += n;
  }
  const m = b.indexOf('mvhd'),
    v1 = b[m + 4] === 1,
    takt = b.readUInt32BE(m + (v1 ? 24 : 16)),
    lang = v1 ? Number(b.readBigUInt64BE(m + 28)) : b.readUInt32BE(m + 20);
  return { K, sek: lang / takt, kb: b.length / 1000, h264: b.includes('avc1'), ton: b.includes('mp4a') };
}

test('the cards stand in the order of what one wants to do, each says what for and how, in few words', () => {
  assert.deepEqual(R.IDS, ['umsehen', 'gehen', 'heute', 'gaerten', 'umstellen', 'setzen', 'zeichnen', 'bild', 'licht', 'ernte', 'bauen', 'plan', 'pfloecke', 'behalten']);
  for (const k of R.KARTEN) {
    for (const s of ['name', 'wozu', 'wie', 'jetzt']) assert.ok(k[s] && k[s].length > 3, `${k.id}: ${s}`);
    assert.ok(k.name.length <= 32, `${k.id}: the name stands in one line of the list (${k.name.length})`);
    assert.ok(k.wozu.length <= 90, `${k.id}: what for, ${k.wozu.length} characters`);
    for (const s of ['wie', 'finger', 'jetzt', 'jetztFinger']) assert.ok(!k[s] || k[s].length <= 160, `${k.id}: ${s}, ${(k[s] || '').length} characters`);
    // (on a phone nobody clicks; „anklicken“ alone turns by itself: sprache/finger.js)
    if (/klicken|Maus|Taste/.test(k.wie) && k.id !== 'bauen') assert.ok(k.finger || k.handFinger, `${k.id}: nothing said for a finger`);
  }
});

test('the signs for the hands are drawn, and there are others for a finger', () => {
  const Z = FENSTER.slice(FENSTER.indexOf('ZEICHEN = {'), FENSTER.indexOf('hand = L =>'));
  for (const k of R.KARTEN) {
    for (const [z, w] of [...(k.hand || []), ...(k.handFinger || [])]) assert.ok(new RegExp(`\\n\\s+${z}:`).test(Z) && w.length <= 42, `${k.id}: ${z}, ${w}`);
    assert.equal(!!k.hand, !!k.handFinger, k.id);
  }
});

test('every card leads to a place', () => {
  const H = FENSTER.slice(FENSTER.indexOf('const HIN = {'), FENSTER.indexOf('let zettel = null'));
  for (const id of R.IDS) assert.ok(new RegExp(`\\n\\s+${id}: (?:\\{|fach\\()`).test(H), id);
});

test('each has its picture and a clip that Safari plays: 4 to 8 seconds (the long way from a picture into the garden: 11), silent, under 600 kB, its table of contents in front', () => {
  for (const k of R.KARTEN) {
    const bild = `planer/zeigen/${k.id}.webp`,
      clip = `planer/zeigen/${k.id}.mp4`;
    assert.ok(gibt(bild) && lies(bild).length < 90e3, bild);
    if (k.id === 'pfloecke') continue; // (a film with a voice, below)
    assert.equal(gibt(clip), !k.still, `${clip}: ${k.still ? 'there is one, still: true can go' : 'missing'}`);
    if (k.still) continue;
    const f = film(clip);
    assert.ok(f.sek >= 3.95 && f.sek <= (k.id === 'bild' ? 11.05 : 8.05), `${k.id}: ${f.sek} s`);
    assert.ok(f.kb < 600, `${k.id}: ${f.kb} kB`);
    assert.ok(f.h264 && !f.ton && f.K.indexOf('moov') < f.K.indexOf('mdat'), `${k.id}: ${f.K}`);
  }
  const da = fs.readdirSync(VIZ + 'planer/zeigen').filter(f => !R.IDS.includes(f.replace(/\.\w+$/, '')));
  assert.deepEqual(da, [], 'files nobody shows');
});

test('the film about the pegs: as long as its button says, a small copy, its picture and both subtitles', () => {
  if (!gibt('planer/' + F.datei)) return; // (the window shows the picture alone as long as there is none)
  for (const p of [F.datei, F.klein]) {
    const f = film('planer/' + p);
    assert.ok(Math.abs(f.sek - F.dauer) < 1, `${p}: ${f.sek} s, the button says ${F.dauer}`);
    assert.ok(f.h264 && f.ton && f.kb < 24000 && f.K.indexOf('moov') < f.K.indexOf('mdat'), `${p}: ${f.kb} kB, ${f.K}`);
  }
  assert.ok(film('planer/' + F.klein).kb < 4000);
  for (const p of [F.poster, ...F.untertitel.map(u => u[2])]) assert.ok(gibt('planer/' + p), p);
});

test('which one comes first: what somebody is doing, else the first he has not seen', () => {
  assert.equal(R.erste(), 'umsehen');
  assert.equal(R.erste({ ansicht: 'fuss' }), 'gehen');
  assert.equal(R.erste({ sel: true }), 'umstellen');
  assert.equal(R.erste({ sel: true, gesehen: ['umstellen', 'umsehen'] }), 'gehen');
  assert.equal(R.erste({ gesehen: R.IDS }), 'umsehen');
  assert.equal(R.erste({ ansicht: 'fuss', gesehen: R.IDS }), 'gehen');
  assert.equal(R.nach('umsehen'), 'gehen');
  assert.equal(R.nach('behalten'), 'umsehen');
  assert.equal(R.von('gibtsnicht'), null);
});

test('everything it says has its English', () => {
  const EN = {};
  for (const f of fs.readdirSync(VIZ + 'src/grund/sprache/en').filter(f => f.endsWith('.json'))) Object.assign(EN, JSON.parse(lies('src/grund/sprache/en/' + f)));
  // (a text of several sentences: each by itself, as sprache.js reads them)
  const fehlt = [...new Set(R.KARTEN.flatMap(k => [k.name, k.wozu, k.wie, k.finger, k.jetzt, k.jetztFinger, k.leer, ...(k.hand || []).map(h => h[1]), ...(k.handFinger || []).map(h => h[1])]))]
    .filter(Boolean)
    .filter(s => !EN[s] && !s.split(/(?<=[.!?])\s+(?=[„A-ZÄÖÜ])/).every(t => EN[t]));
  assert.deepEqual(fehlt, []);
});
