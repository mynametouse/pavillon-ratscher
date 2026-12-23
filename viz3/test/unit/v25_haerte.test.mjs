// v25-haerte (docs/features/v25-haerte.md): everything once, the part that needs neither page nor picture. Every type of the catalogue at the ends of its
// sizes and with any choices comes back from the store as it went in; plans saved by V21, V22 and V23 (fixtures/entwuerfe_alt.json, made by those versions'
// own code: test/nachbau/alt_entwuerfe.mjs) open with every option they had; what the adviser and the lists say has no hole in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBFREIRAST } from '../../src/gbau/gb_frei_rast.js';
const ALT = JSON.parse(fs.readFileSync(new URL('./fixtures/entwuerfe_alt.json', import.meta.url), 'utf8')),
  SITE = JSON.parse(fs.readFileSync(new URL('./fixtures/garten_site_echt.json', import.meta.url), 'utf8'));
// what GBAU keeps of a thing: only the options that differ from the type's own – and as text in the browser's store
const sparsam = (typ, full) => JSON.parse(JSON.stringify(GBKAT.knapp(typ, full))),
  // chance, the same every time (mulberry32)
  zufall = (a => () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  })(25),
  aus = L => L[Math.floor(zufall() * L.length)],
  ids = L => L.map(e => e.id);
// any choices, also such as do not go together, and sizes beyond the limits
function irgendwas(T) {
  const W = {
      dach: ids(GBKAT.DACH),
      first: ['giebel', 'traufe'],
      neig: [0, 5, 12, 22, 45, 80],
      ueb: [0, 0.05, 0.15, 0.3, 0.6, 2],
      deck: ids(GBKAT.DECKUNG),
      wand: ids(GBKAT.WAENDE),
      farbe: ids(GBKAT.FARBEN),
      tuer: ids(GBKAT.TUEREN),
      tuerpos: ['links', 'mitte', 'rechts'],
      fenster: ids(GBKAT.FENSTER),
      veranda: [0, 0.4, 1.2, 2.4, 9],
      fund: ids(GBKAT.FUNDAMENTE),
      regen: [true, false],
      alter: ['neu', 'grau', 'moos'],
      jahr: [2027, 1999],
      stand: ['idee', 'gebaut', 'quatsch'],
      ...Object.fromEntries((T.wahl || []).map(e => [e.k, ids(e.opt)])),
    },
    o = {};
  for (const k of Object.keys(W)) if (zufall() < 0.5) o[k] = aus(W[k]);
  for (const k of ['w', 'd', 'h']) {
    const [a, b] = T.lim[k];
    if (zufall() < 0.7) o[k] = aus([a, b, a - 1, b + 5, a + (b - a) * zufall()]);
  }
  return o;
}
const gleich = (typ, o, wo) => {
  const full = GBKAT.opts(typ, o),
    // (as text: minus nought is nought)
    text = v => JSON.parse(JSON.stringify(v));
  assert.deepEqual(text(GBKAT.opts(typ, full)), text(full), wo + ': completed once more it is another thing');
  assert.deepEqual(
    text(GBKAT.opts(typ, sparsam(typ, full))),
    text(full),
    wo + ': saved and loaded it is another thing'
  );
  for (const k of ['w', 'd', 'h', 'ueb', 'neig', 'veranda']) assert.ok(Number.isFinite(full[k]), wo + ': ' + k);
};

test('every type at the ends of its sizes and with any choices comes back from the store as it went in', () => {
  for (const T of GBKAT.TYPEN) {
    gleich(T.id, {}, T.id);
    for (const e of [0, 1]) gleich(T.id, { w: T.lim.w[e], d: T.lim.d[e], h: T.lim.h[e] }, T.id + ' limit ' + e);
    for (let i = 0; i < 12; i++) {
      const o = irgendwas(T);
      gleich(T.id, o, T.id + ' ' + JSON.stringify(o));
    }
  }
});

test('plans of V21, V22, V23 and V24 open: every thing, every option as it was, and it can be built', () => {
  assert.deepEqual(Object.keys(ALT), ['V21q', 'V22h', 'V23a', 'V23b', 'V24']);
  for (const [v, e] of Object.entries(ALT)) {
    const P = e.plan;
    for (const L of [P.items, ...Object.values(P.entw.rest).map(r => r.items)])
      for (const it of L) {
        const wo = `${v} ${it.typ} ${it.id}`;
        assert.ok(GBKAT.typ(it.typ), wo + ': the type is gone');
        const full = GBKAT.opts(it.typ, it.o);
        for (const k of Object.keys(it.o)) assert.deepEqual(full[k], it.o[k], `${wo}: ${k} is another one now`);
      }
    // (one built of every type with its choices, the oldest and the newest: that is enough to notice a door that no longer exists)
    if (v === 'V21q' || v === 'V24')
      for (const it of P.items.filter((q, i) => i % 2)) {
        const B = GBBAU.build(it.typ, it.o);
        assert.ok(B.parts.length || B.foot, `${v} ${it.typ}`);
        assert.ok(GBLISTE.summe(B).alles >= 0, `${v} ${it.typ}: price`);
      }
  }
});

test('what the adviser and the lists say about a thing has no hole in it', () => {
  const LOCH = /\bNaN\b|undefined|\[object |Infinity/;
  for (const T of GBKAT.TYPEN) {
    const B = GBBAU.build(T.id, {}),
      W = GBREGELN.check([{ id: 1, typ: T.id, x: 2, y: -20, az: 270, o: {}, B }], SITE, {
        plants: [],
        dinge: [],
        last: true,
      });
    for (const w of W) assert.ok(w.text && !LOCH.test(w.text + ' ' + (w.grund || '')), `${T.id}: ${w.text} ${w.grund}`);
    assert.ok(!LOCH.test(GBLISTE.text([{ B }], { datum: '1.1.2027' })), T.id + ': its list');
  }
});

test('what the test found by chance stays mended', () => {
  // a free building on a slope: where the ground lies more than three metres below its middle no footing can stand, so there is nothing to suggest – the
  // pointer had only to pass over such a place with a post in the hand
  for (const k of ['pfosten', 'rund', 'fundament', 'balken', 'dielen', 'platte'])
    for (const tief of [-2, -3.2, -9, 20])
      assert.doesNotThrow(
        () => GBFREIRAST.vorschlag([], k, { q: [6, 2, tief], n: [0, 0, 1] }, { boden: () => tief }),
        k + ' on ground at ' + tief + ' m'
      );
  assert.equal(GBFREIRAST.vorschlag([], 'pfosten', { q: [6, 2, -9], n: [0, 0, 1] }, { boden: () => -9 }), null);
  assert.equal(GBFREIRAST.vorschlag([], 'pfosten', { q: [6, 2, -2], n: [0, 0, 1] }, { boden: () => -2 }).teile.length, 2);
  // the type's own pitch on another roof, the type's own height with another kind of fence: dropped as „the usual“ and back as something else
  for (const [typ, o, k] of [
    ['laube', { dach: 'pult', neig: 25 }, 'neig'],
    ['sitzpavillon', { dach: 'pult', neig: 25 }, 'neig'],
    ['zaun-frei', { h: 1.05 }, 'h'],
  ]) {
    const full = GBKAT.opts(typ, o);
    assert.equal(GBKAT.opts(typ, sparsam(typ, full))[k], full[k], typ + '.' + k);
    assert.equal(full[k], o[k]);
  }
  assert.deepEqual(GBKAT.knapp('laube', GBKAT.opts('laube', {})), {}, 'a hut as it comes keeps nothing');
  // a narrow wagon with a wide overhang had no roof edge (asin beyond 1)
  for (const w of [2, 2.5])
    for (const p of GBBAU.build('schaeferwagen', { w, ueb: 0.6 }).parts)
      assert.ok(!(p.P || []).flat().some(v => typeof v === 'number' && !Number.isFinite(v)), 'the wagon, ' + w + ' m');
});

test('every machine of the catalogue has its line of numbers, whatever is chosen (the properties ask for it)', () => {
  let n = 0;
  for (const T of GBKAT.TYPEN) {
    if (!T.masch) continue;
    n++;
    for (const o of [{}, ...(T.wahl || []).flatMap(e => e.opt.map(q => ({ [e.k]: q.id })))]) {
      const z = T.masch.zeile(GBKAT.opts(T.id, o));
      assert.ok(z.text.length > 8 && z.quelle && !/NaN|undefined|null|Infinity/.test(z.text + z.quelle), T.id + ' ' + JSON.stringify([o, z]));
    }
  }
  assert.ok(n >= 25, n + ' machines');
});
