// echt-bauen assistent: „Stimmen diese Maße?“ (gbau/gb_assistent_mass.js) – that a measure taken at the house really bends its wall, that
// what is built on to it fits itself to the measured wall, and that numbers, sentences, sketches and the sheet are right. Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HEUTE, anlegen } from './daten/garten.mjs';
import { GBPASSREIN as PR } from '../../src/gbau/gb_passung_rein.js';
import { GBASSIMASS as M } from '../../src/gbau/gb_assistent_mass.js';

const BUNG = HEUTE.find(h => h.key === 'bungalow'),
  nah = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t || ''} ${a} ≠ ${b}`);
// the walls where the house stands in its own frame, as gbau/gb_passung.js has them (HAUSWAENDE)
const heim = (() => {
  const c = BUNG.F.zu([0, 0]),
    u = BUNG.F.dreh([1, 0]),
    v = BUNG.F.dreh([0, 1]),
    d = (p, q) => p[0] * q[0] + p[1] * q[1],
    punkt = p => [d([p[0] - c[0], p[1] - c[1]], u), d([p[0] - c[0], p[1] - c[1]], v)];
  return BUNG.W.map(W => ({ a: punkt(W.a), b: punkt(W.b), n: [d(W.n, u), d(W.n, v)] }));
})();
let T = null;
const tri = () => T || (T = PR.dreiecke(BUNG.teile)),
  roh = W => ({ a: W.a, b: W.b, n: W.n, art: W.art, oeff: W.oeff }),
  // the bungalow as gbau/gb_passung.js hands it out: measured walls bent, the others as they are
  haus = () => Object.assign({}, BUNG, { W: BUNG.W.map((W, i) => M.wand('bungalow:' + i, roh(W), heim[i], tri) || W) }),
  alle = () => HEUTE.map(h => (h === BUNG ? haus() : h)),
  wg = (H, o = {}) =>
    anlegen('anbau-wintergarten', 9.2, 4.3, Object.assign({ w: 2.7, d: 2.6, wgwand: 'fluegel', formw: 'giebel' }, o), H, HEUTE);

test('nothing measured: the wall is not touched', () => {
  M.lade(null);
  assert.equal(M.wand('bungalow:0', roh(BUNG.W[0]), heim[0], tri), null);
});
test('the height under the ridge, the pitch and the overhang bend the wall to exactly these measures, one by one', () => {
  const f0 = PR.first(BUNG.W[0].R),
    v0 = PR.ausladung(BUNG.W[0].R, 1, 4);
  M.lade(null);
  M.setze('bungalow:0', { uk: 2.7 });
  let W = haus().W[0],
    f = PR.first(W.R);
  assert.ok(W.gemessen);
  nah(f.z, 2.7, 0.02, 'uk');
  nah(f.tan, f0.tan, 0.02, 'pitch stays');
  nah(PR.ausladung(W.R, 1, 4), v0, 0.03, 'overhang stays');
  assert.equal(haus().W[0].R, W.R, 'the bent grid is kept');
  M.setze('bungalow:0', { uk: null, neig: 0.45 });
  f = PR.first(haus().W[0].R);
  nah(f.z, f0.z, 0.02, 'ridge stays');
  nah(f.tan, 0.45, 0.025, 'neig');
  M.setze('bungalow:0', { neig: null, vor: 0.9 });
  W = haus().W[0];
  nah(PR.ausladung(W.R, 1, 4), 0.9, 0.06, 'vor');
  nah(PR.first(W.R).z, f0.z, 0.02, 'ridge stays');
  // the other walls and the house itself are as before; forgotten, everything is
  assert.equal(haus().W[1], BUNG.W[1]);
  M.setze('bungalow:0', { vor: null });
  assert.deepEqual(M.stand.w, {});
  assert.equal(haus().W[0], BUNG.W[0]);
  // measured anew after the house was rebuilt (gb_passung.js neu): bent anew too
  M.setze('bungalow:0', { uk: 2.6 });
  const R1 = haus().W[0].R;
  delete heim[0].gitter;
  assert.notEqual(haus().W[0].R, R1);
  nah(PR.first(haus().W[0].R).z, 2.6, 0.02);
  M.lade(null);
});
test('what is built on fits itself to the measured wall, and it is said what changed', () => {
  M.lade(null);
  const vor = wg(alle());
  assert.equal(vor.B.o.form, 'giebel');
  M.setze('bungalow:0', { uk: PR.first(BUNG.W[0].R).z - 0.12 });
  const tiefer = wg(alle());
  assert.equal(tiefer.B.o.form, 'giebel');
  nah(vor.B.facts.first - tiefer.B.facts.first, 0.12, 0.03, 'its ridge follows');
  const t = M.geaendert(M.kern(vor.B), M.kern(tiefer.B), 'Wintergarten');
  assert.match(t, /tiefer|schmaler/);
  // far too low for a gable: it stands free or leans – never into the house
  M.setze('bungalow:0', { uk: 1.95 });
  const frei = wg(alle());
  assert.ok(!frei || frei.B.o.form !== 'giebel', frei && frei.B.o.form);
  if (frei) assert.match(M.geaendert(M.kern(vor.B), M.kern(frei.B), 'Wintergarten'), /passt/);
  assert.match(M.geaendert(M.kern(vor.B), null, 'Wintergarten'), /keinen Platz/);
  assert.match(M.geaendert(M.kern(vor.B), M.kern(vor.B), 'Wintergarten'), /unverändert/);
  M.lade(null);
});
test('the door: from the left corner of the house, its width, its height, its threshold', () => {
  const W = BUNG.W[0],
    L = Math.hypot(W.b[0] - W.a[0], W.b[1] - W.a[1]),
    mo = M.modell(W, L / 2, 3);
  assert.ok(mo.tuer && mo.tl >= 0 && mo.tb > 0.6 && mo.th > 1.7);
  M.lade(null);
  M.setze('bungalow:0', { tl: 2, tb: 0.9, th: 2.05, platte: 0.2 });
  const q = haus().W[0],
    t = q.oeff.find(e => e.tuer);
  nah(L - t.b, 2, 0.001);
  nah(t.b - t.a, 0.9, 0.001);
  assert.deepEqual([t.h, t.s], [2.05, 0.2]);
  assert.ok(q.R && q.R.L > 6, 'its shape is still read');
  assert.notEqual(BUNG.W[0].oeff.find(e => e.tuer).s, 0.2, 'the model itself stays as it is');
  M.lade(null);
});
test('the list: what decides it first, assumed until it is measured, a tick for what is done', () => {
  M.lade(null);
  const d = wg(alle()),
    W = BUNG.W[0],
    s = PR.first(W.R).s,
    L = M.liste(d.B, W, 'bungalow:0', s);
  assert.deepEqual(
    L.map(q => q.id),
    ['uk-giebel', 'neig', 'vor', 'tuer', 'platte', 'gel']
  );
  for (const q of L) {
    assert.ok(q.wie.length < 150 && /messen|zum Boden|Oberkante/.test(q.wie), q.wie);
    assert.ok(!q.fertig && q.felder.every(f => f.wert === null));
    assert.ok(M.skizze(q.id).startsWith('<svg'), q.id);
  }
  nah(L[0].felder[0].modell, PR.first(W.R).z, 0.001);
  M.setze('bungalow:0', { uk: 2.9 });
  const N = M.liste(d.B, W, 'bungalow:0', s);
  assert.ok(N[0].fertig && N[0].felder[0].wert === 2.9 && !N[1].fertig);
  // a building under an eaves has the height under the eaves instead
  const v = anlegen('anbau-vordach', ...[BUNG.W[2]].map(q => [(q.a[0] + q.b[0]) / 2 + q.n[0], (q.a[1] + q.b[1]) / 2 + q.n[1]])[0], { w: 2, d: 1.2 }, HEUTE);
  if (v) assert.equal(M.liste(v.B, BUNG.W[2], 'bungalow:2', 2)[0].id, 'uk-traufe');
  M.lade(null);
});
test('numbers as people write them; what cannot be is refused, what is odd is asked back', () => {
  const uk = { k: 'uk', einheit: 'cm', modell: 2.93 },
    neig = { k: 'neig', einheit: 'cm', modell: 0.5 },
    gel = { k: 'gel', einheit: 'cm', modell: 0, je: 2 },
    vor = { k: 'vor', einheit: 'cm', modell: 0.55 };
  for (const [t, f, v] of [
    ['293', uk, 2.93],
    ['2,93', uk, 2.93],
    ['2.93 m', uk, 2.93],
    ['293 cm', uk, 2.93],
    ['2930 mm', uk, 2.93],
    ['3', uk, 3],
    ['47,5', neig, 0.475],
    ['12', gel, 0.06],
    ['-4', gel, -0.02],
    ['55', vor, 0.55],
    ['0,55', vor, 0.55],
    ['viel', uk, null],
    ['', uk, null],
  ])
    assert.equal(M.lies(t, f), v, t + ' ' + f.k);
  assert.equal(M.zeig(0.06, gel), '12');
  assert.ok(!M.stimmt(uk, M.lies('29', uk)).ok, '29 cm under the ridge');
  assert.ok(!M.stimmt(uk, null).ok);
  assert.deepEqual(M.stimmt(uk, 2.9), { ok: true, text: '' });
  assert.match(M.stimmt(uk, 2.2).text, /73 cm weniger als im Modell/);
  assert.match(M.urteil('gel', 0.06, wg(alle()).B), /tiefer/);
  assert.match(M.urteil('platte', 0.12, wg(alle()).B), /wie geplant/);
});
test('kept values are read hard; the sheet has a sketch and a field for every open measure', () => {
  M.lade({ v: 1, w: { 'bungalow:0': { uk: 2.9, neig: 99, x: 1 }, '<b>': { uk: 2 }, 'garage:1': 'x', 'carport:0': { uk: 'zwei' } } });
  assert.deepEqual(M.stand, { v: 1, w: { 'bungalow:0': { uk: 2.9 } } });
  for (const v of [undefined, 7, { v: 2 }, []]) assert.deepEqual(M.lade(v).w, {});
  const L = M.liste(wg(alle()).B, BUNG.W[0], 'bungalow:0', PR.first(BUNG.W[0].R).s),
    h = M.zettel([{ ort: 'Bungalow, <Südgiebel>', fuer: ['Wintergarten'], masse: L }], { datum: '22.12.2026' });
  assert.equal(h.match(/<svg/g).length, L.length);
  assert.equal(h.match(/class="feld"/g).length, L.reduce((s, q) => s + q.felder.length, 0));
  assert.ok(h.includes('&lt;Südgiebel&gt;') && h.includes('Maßband') && !h.includes('undefined') && !h.includes('NaN'));
});
