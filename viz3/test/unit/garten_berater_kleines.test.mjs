// berater-kleines (V21o): the adviser knows the small things of today (Tisch, Bänke, Tank, Bretterstapel …) and says when a
// planned thing stands on them – one hint per planned thing naming everything it affects and what to do; a terrace under
// the table stays right, a hedge or fence grazing it by less than 10 cm is no matter, a removed or missing ding counts not
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';

const site = { boundary: [[-20, -20], [20, -20], [20, 20], [-20, 20]], buildings: [], paths: [], brook: (x, y) => Math.abs(y - 60), wet: 6 };
const it = (id, typ, x, y, o = {}, az = 270) => ({ id, typ, x, y, az, B: GBBAU.build(typ, o) });
const ks = W => W.map(w => w.k);
const P = (x, y, az, hx, hy) => GBREGELN.corners({ x, y, az }, [-hx, hx, -hy, hy]);
// the small things of today, where garten_heute.js puts them: the table, the bench, the tank, the pile of boards
const DINGE = [
  { key: 'h:tisch', name: 'Tisch mit Stühlen und Schirm', weg: false, fehlt: false, P: P(9.3, 3.7, 0, 0.8, 0.8) },
  { key: 'h:bank', name: 'Weiße Bank', weg: false, fehlt: false, P: P(9.6, -1.1, 16, 0.4, 0.9) },
  { key: 'h:tank', name: 'Wassertank', weg: false, fehlt: false, P: P(9.85, -2.4, 0, 0.4, 0.4) },
  { key: 'h:bretter', name: 'Bretterstapel unter Plane', weg: false, fehlt: false, P: P(7.5, -3, 0, 0.9, 0.6) },
];
const GRUND = 'Im Entwurf anklicken und verschieben oder entfernen. In echt vorher umräumen.';

test('a planned thing on a small thing of today: one hint naming it and what to do', () => {
  // a laube on the table: one hint, the single ding named, the reason exactly as ordered
  let W = GBREGELN.check([it(1, 'laube', 9.3, 3.7)], site, { dinge: DINGE });
  let h = W.filter(w => w.k === 'heute-klein');
  assert.equal(h.length, 1, ks(W).join());
  assert.equal(h[0].lvl, 'hint');
  assert.equal(h[0].id, 1);
  assert.equal(h[0].text, 'Hier steht heute Tisch mit Stühlen und Schirm.');
  assert.equal(h[0].grund, GRUND);
  // a pergola over bench, tank and boards: one hint, all three named
  W = GBREGELN.check([it(1, 'pergola', 9.7, -1.9, { w: 8, d: 6 })], site, { dinge: DINGE });
  h = W.filter(w => w.k === 'heute-klein');
  assert.equal(h.length, 1, ks(W).join());
  for (const n of ['Weiße Bank', 'Wassertank', 'Bretterstapel unter Plane']) assert.ok(h[0].text.includes(n), h[0].text);
  assert.ok(!h[0].text.includes('Tisch mit'), h[0].text);
  // two planned things: one hint each, naming only its own
  W = GBREGELN.check([it(1, 'laube', 9.3, 3.7), it(2, 'pergola', 9.7, -1.9, { w: 8, d: 6 })], site, { dinge: DINGE });
  h = W.filter(w => w.k === 'heute-klein');
  assert.equal(h.length, 2, ks(W).join());
  assert.ok(h.find(w => w.id === 1).text.includes('Tisch') && !h.find(w => w.id === 1).text.includes('Wassertank'));
  assert.ok(h.find(w => w.id === 2).text.includes('Wassertank') && !h.find(w => w.id === 2).text.includes('Tisch'));
  // a laube far from everything: no hint
  W = GBREGELN.check([it(1, 'laube', -5, 5)], site, { dinge: DINGE });
  assert.ok(!ks(W).includes('heute-klein'), ks(W).join());
  // without dinge (the place finder, the ideas ask the same rules): exactly as before
  W = GBREGELN.check([it(1, 'laube', 9.3, 3.7)], site, {});
  assert.ok(!ks(W).includes('heute-klein'), ks(W).join());
});

test('what stays without a hint: a terrace under the table, a fence or hedge grazing it by less than 10 cm', () => {
  // a terrace under the table is right
  let W = GBREGELN.check([it(1, 'platten', 9.3, 3.7)], site, { dinge: DINGE });
  assert.ok(!ks(W).includes('heute-klein'), ks(W).join());
  // a fence crossing the table (30 cm overlap): a hint
  W = GBREGELN.check([it(1, 'zaun', 9.3, 3.7, { w: 12 })], site, { dinge: DINGE });
  assert.ok(ks(W).includes('heute-klein'), ks(W).join());
  // a fence overlapping the table's edge by 15 cm (more than grazing): a hint
  W = GBREGELN.check([it(1, 'zaun', 9.3, 2.9, { w: 12 })], site, { dinge: DINGE });
  assert.ok(ks(W).includes('heute-klein'), ks(W).join());
  // a fence grazing it: 5 cm overlap – no matter
  W = GBREGELN.check([it(1, 'zaun', 9.3, 2.8, { w: 12 })], site, { dinge: DINGE });
  assert.ok(!ks(W).includes('heute-klein'), ks(W).join());
  // a hedge crossing the table (70 cm overlap): a hint
  W = GBREGELN.check([it(1, 'hecke', 9.3, 3.7, { w: 12 })], site, { dinge: DINGE });
  assert.ok(ks(W).includes('heute-klein'), ks(W).join());
  // a hedge grazing it: 5 cm overlap – no matter
  W = GBREGELN.check([it(1, 'hecke', 9.3, 2.6, { w: 12 })], site, { dinge: DINGE });
  assert.ok(!ks(W).includes('heute-klein'), ks(W).join());
});

test('a ding removed in the draft or missing in reality counts not', () => {
  let W = GBREGELN.check([it(1, 'laube', 9.3, 3.7)], site, { dinge: [{ ...DINGE[0], weg: true }] });
  assert.ok(!ks(W).includes('heute-klein'), ks(W).join());
  W = GBREGELN.check([it(1, 'laube', 9.3, 3.7)], site, { dinge: [{ ...DINGE[0], fehlt: true }] });
  assert.ok(!ks(W).includes('heute-klein'), ks(W).join());
});
