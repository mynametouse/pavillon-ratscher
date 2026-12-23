// garten-oeffnung: the windows and doors of a planned house one by one – the rules of the frame (gbau/gb_oeffnung_rein.js), the presets as
// a list (old plans keep their look), what the construction builds from a list (gbau/gb_bau.js haus) and what the timber list and the
// cost say then; the passage of a room built on into its house. Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBOEFFREIN as R } from '../../src/gbau/gb_oeffnung_rein.js';

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const HAEUSER = GBKAT.TYPEN.filter(T => T.kind === 'haus');
// a house built from a list: the options, the mark of the presets the list was made under
const mit = (typ, o, list) => Object.assign({}, o, { oeff: list, oeffv: R.stand(GBKAT.opts(typ, o)) });
const bau = (typ, o, list) => GBBAU.build(typ, list ? mit(typ, o, list) : o);
// everything a building is, numbers to the hundredth of a millimetre
const bild = B =>
  JSON.stringify({ parts: B.parts, cols: B.cols, walks: B.walks, doors: B.doors, foot: B.foot, facts: B.facts, list: B.list }, (k, v) =>
    typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v
  );
const zeilen = (B, bez) => B.list.filter(e => e.bez.startsWith(bez));
const stueck = (B, bez) => zeilen(B, bez).reduce((s, e) => s + (e.n || e.m2 || 0), 0);

test('old plans keep their look: the presets and the list they stand for build the same house, part for part', () => {
  let n = 0;
  for (const T of HAEUSER)
    for (const tuer of ['einfach', 'glas', 'doppel', 'doppelglas'])
      for (const tuerpos of ['links', 'mitte', 'rechts'])
        for (const fenster of ['keine', 'eins', 'zwei', 'band', 'tief'])
          for (const [w, d, dach] of [
            [1.8, 1.5, 'sattel'],
            [2.4, 2, 'pult'],
            [3, 2.4, 'sattel'],
            [4.2, 3, 'flach'],
            [6, 4, 'pult'],
          ]) {
            const o = { tuer, tuerpos, fenster, w, d, dach, an: T.anbau ? 'bungalow' : undefined, traufe: T.anbau ? 2.6 : undefined },
              full = GBKAT.opts(T.id, o),
              L = R.liste(full, T);
            if (T.ganz || T.def.innen === 'sauna') {
              // a sauna keeps its own openings (natur-haeuser: a building of its own kind too): no list, and one given is not taken
              assert.equal(L, null);
              assert.equal(GBKAT.opts(T.id, mit(T.id, o, [{ art: 'tuer', w: 'v', a: 0, b: 0.9 }])).oeff, undefined);
              continue;
            }
            // the list of the presets is one the rules leave as it is (every opening clear of the corners and of the others)
            assert.deepEqual(R.norm(L, full, T), L, `${T.id} ${JSON.stringify(o)}`);
            const A = bau(T.id, o),
              B = bau(T.id, o, L);
            assert.ok(B.o.oeff && !A.o.oeff);
            assert.equal(bild(B), bild(A), `${T.id} ${JSON.stringify(o)}`);
            n++;
          }
  assert.ok(n > 2000, String(n));
});

test('the rules of the frame: clear of the corners, a stud between two openings, inside the wall, the house’s door first', () => {
  const T = GBKAT.typ('laube'),
    o = GBKAT.opts('laube', { w: 4, d: 3, fenster: 'keine' }),
    L0 = R.liste(o, T);
  assert.deepEqual(L0, [{ art: 'tuer', w: 'v', a: 0, b: 0.85 }]);
  // (the corner post and the opening's own stud: wall thickness and two timbers)
  assert.ok(R.RAND >= GBBAU.T + 2 * GBBAU.F && R.RAND >= 0.2 && R.ABST >= 2 * GBBAU.F);
  // a window wished at the very corner of the back wall stands RAND away from it
  const L1 = R.dazu(L0, o, T, 'fenster', 'h', -5, 0.9);
  assert.ok(near(L1[1].a - 0.45, -2 + R.RAND), JSON.stringify(L1));
  // a second one wished at the same place stands beside it, a stud's room between them
  const L2 = R.dazu(L1, o, T, 'fenster', 'h', L1[1].a, 0.9);
  assert.ok(near(L2[2].a - 0.45 - (L1[1].a + 0.45), R.ABST), JSON.stringify(L2));
  // the wall is full at some point: 4 m take three 0,9 m windows and a fourth, not a fifth
  let L = L2,
    n = 2;
  for (; n < 9; n++) {
    const N = R.dazu(L, o, T, 'fenster', 'h', 0, 0.9);
    if (!N) break;
    L = N;
  }
  assert.equal(n, 3, JSON.stringify(L));
  for (const [i, e] of L.entries())
    for (const [j, q] of L.entries())
      if (i < j && e.w === q.w) assert.ok(Math.abs(e.a - q.a) >= (e.b + q.b) / 2 + R.ABST - 1e-6, JSON.stringify([e, q]));
  // a floor-to-ceiling window 1,8 m wide does not fit a side wall 1,5 m long; a door does
  const kl = GBKAT.opts('laube', { w: 2.4, d: 1.5, fenster: 'keine' });
  assert.equal(R.dazu(R.liste(kl, T), kl, T, 'tief', 'l', 0, 1.8), null);
  assert.ok(R.dazu(R.liste(kl, T), kl, T, 'tuer', 'l', 0, 0.9));
  // moving: along the wall to the nearest free place, never through another opening; the same place again changes nothing
  const M = R.schiebe(L2, o, T, 1, L2[2].a);
  assert.ok(Math.abs(M[1].a - M[2].a) >= 0.9 + R.ABST - 1e-6 && M[2].a === L2[2].a);
  assert.deepEqual(R.schiebe(L2, o, T, 1, L2[1].a), L2);
  // the house's door cannot be taken away or become a window; other openings can go
  assert.equal(R.weg(L2, 0), null);
  assert.equal(R.aendere(L2, o, T, 0, 'fenster', 0.9), null);
  assert.equal(R.weg(L2, 1).length, 2);
  // a wider window where there is room; a window as wide as the wall is not
  assert.equal(R.aendere(L2, o, T, 2, 'fenster', 1.2)[2].b, 1.2);
  assert.equal(R.aendere(L2, o, T, 2, 'fenster', 3.6), null);
  assert.equal(R.text(L2), '1 Tür · 2 Fenster');
});

test('whatever is handed in, the list that comes out can be built: nonsense left out, too much moved or dropped, nothing thrown', () => {
  const T = GBKAT.typ('pulthaus'),
    o = { w: 3.4, d: 2.6 },
    v = R.stand(GBKAT.opts('pulthaus', o)),
    get = oeff => GBKAT.opts('pulthaus', Object.assign({}, o, { oeff, oeffv: v })).oeff;
  for (const bad of [null, 7, 'x', {}, [null, 3, 'a', {}, { art: 'fenster' }, { art: 'x', w: 'v', a: 0, b: 1 }, { art: 'fenster', w: 'q', a: 0, b: 1 }, { art: 'fenster', w: 'h', a: NaN, b: 1 }, { art: 'fenster', w: 'h', a: 0, b: Infinity }]]) {
    const L = get(bad);
    if (!Array.isArray(bad)) assert.equal(L, undefined);
    else assert.deepEqual(L.map(e => e.art), ['doppel']);
  }
  // 40 windows wished on one wall: as many as fit, each inside it
  const viele = get(Array.from({ length: 40 }, (_, i) => ({ art: 'fenster', w: 'h', a: -2 + i * 0.1, b: 0.6 })));
  assert.ok(viele.length >= 4 && viele.length <= 6, String(viele.length));
  for (const e of viele.slice(1)) assert.ok(Math.abs(e.a) + e.b / 2 <= 1.7 - R.RAND + 1e-6);
  // normalising twice changes nothing; the list survives being saved and read
  const full = GBKAT.opts('pulthaus', Object.assign({}, o, { oeff: viele, oeffv: v }));
  assert.deepEqual(R.norm(JSON.parse(JSON.stringify(full.oeff)), full, T), full.oeff);
  // the house made narrower: what no longer fits its wall goes, the door stays inside
  const eng = GBKAT.opts('pulthaus', { w: 1.8, d: 2.6, oeff: viele, oeffv: R.stand(GBKAT.opts('pulthaus', { w: 1.8, d: 2.6 })) });
  assert.ok(eng.w < 2.2 && eng.oeff.length < viele.length);
  for (const e of eng.oeff) assert.ok(Math.abs(e.a) + e.b / 2 <= R.lang(eng, e.w) / 2 - R.RAND + 1e-6, JSON.stringify(e));
  assert.ok(R.istTuer(eng.oeff[0].art) && eng.oeff[0].w === 'v');
  // walls of glass take doors only; the back wall of a room built on takes nothing (it stands at its house)
  const gl = GBKAT.opts('gewaechshaus', mit('gewaechshaus', {}, [{ art: 'tuer', w: 'v', a: 0, b: 0.85 }, { art: 'fenster', w: 'l', a: 0, b: 0.9 }, { art: 'tuer', w: 'h', a: 0, b: 0.9 }]));
  assert.deepEqual(gl.oeff.map(e => e.art + e.w), ['tuerv', 'tuerh']);
  const ra = GBKAT.opts('anbau-raum', mit('anbau-raum', {}, [{ art: 'tuer', w: 'v', a: 0, b: 0.85 }, { art: 'fenster', w: 'h', a: 0, b: 0.9 }, { art: 'fenster', w: 'l', a: 0, b: 0.9 }]));
  assert.deepEqual(ra.oeff.map(e => e.art + e.w), ['tuerv', 'fensterl']);
});

test('the old rows still work: another set of windows or place of the door is a preset again; the row „Tür“ rules the house’s door', () => {
  const o = { w: 4, d: 3, fenster: 'eins' },
    L = R.dazu(R.liste(GBKAT.opts('laube', o), GBKAT.typ('laube')), GBKAT.opts('laube', o), GBKAT.typ('laube'), 'fenster', 'h', 0, 1.2),
    m = mit('laube', o, L);
  assert.equal(GBKAT.opts('laube', m).oeff.length, 3);
  // „Fenster: zwei“ or „Türlage: links“ chosen afterwards: the list gives way
  assert.equal(GBKAT.opts('laube', Object.assign({}, m, { fenster: 'zwei' })).oeff, undefined);
  assert.equal(GBKAT.opts('laube', Object.assign({}, m, { tuerpos: 'links' })).oeff, undefined);
  assert.equal(bild(GBBAU.build('laube', Object.assign({}, m, { fenster: 'zwei' }))), bild(GBBAU.build('laube', Object.assign({}, o, { fenster: 'zwei' }))));
  // colour, roof, size: the list stays
  assert.equal(GBKAT.opts('laube', Object.assign({}, m, { farbe: 'blau', dach: 'pult', d: 3.4 })).oeff.length, 3);
  // „Doppeltür“ in the old row: the house's door of the list becomes a double door, the windows stay
  const dd = GBKAT.opts('laube', Object.assign({}, m, { tuer: 'doppelglas' }));
  assert.deepEqual([dd.oeff[0].art, dd.oeff[0].b, dd.oeff.length], ['doppel', 1.5, 3]);
  assert.equal(GBBAU.build('laube', Object.assign({}, m, { tuer: 'doppelglas' })).doors.length, 2);
  // … and back; in a house too narrow for a double door it stays single
  assert.deepEqual([GBKAT.opts('laube', Object.assign({}, dd, { tuer: 'einfach' })).oeff[0].art, GBKAT.opts('laube', Object.assign({}, dd, { tuer: 'einfach' })).oeff[0].b], ['tuer', 0.85]);
  assert.equal(GBKAT.opts('laube', Object.assign({}, dd, { w: 2 })).oeff[0].art, 'tuer');
});

test('framed as it is built: a stud on each side, a rail over and under, the boards cut out, glass set in – and the wall still closed to the walker', () => {
  const o = { w: 4, d: 3, fenster: 'keine', innen: 'leer' },
    T = GBKAT.typ('laube'),
    full = GBKAT.opts('laube', o),
    A = bau('laube', o),
    L = R.dazu(R.liste(full, T), full, T, 'fenster', 'h', 0.5, 0.9),
    B = bau('laube', o, L),
    F = GBBAU.F,
    hd = 1.5,
    zf = 0.247,
    e = L[1];
  // studs: frame timbers of the back wall standing right beside the opening
  const holz = B.parts.filter(p => p.t === 'box' && p.m === 'holz' && p.g === 'z' && p.a[2] < -hd + 0.1 && p.a[3] < -hd + 0.1);
  const bei = x => holz.some(p => near(p.a[0], x - F, 0.006) || near(p.a[1], x + F, 0.006));
  assert.ok(bei(e.a - e.b / 2) && bei(e.a + e.b / 2), JSON.stringify(holz.map(p => p.a.slice(0, 2))));
  // the header over it and the sill rail under it, as long as the opening and its two studs
  const riegel = B.parts.filter(p => p.t === 'box' && p.m === 'holz' && p.g === 'x' && p.a[2] < -hd + 0.1 && near(p.a[0], e.a - e.b / 2 - F) && near(p.a[1], e.a + e.b / 2 + F));
  assert.deepEqual(riegel.map(p => +(p.a[4] - zf).toFixed(2)).sort(), [0.88, 1.85]);
  // the list: two rails more, one window, more glass, less cladding; the cost follows
  assert.equal(stueck(B, 'Riegel') > stueck(A, 'Riegel'), true);
  assert.deepEqual(zeilen(B, 'Fenster 90').map(q => q.bez), ['Fenster 90 × 90 cm']);
  assert.equal(zeilen(A, 'Fenster').length, 0);
  const wand = X => X.list.filter(q => q.kat === 'Wände' && q.einheit === 'm²').reduce((s, q) => s + q.m2, 0);
  assert.ok(near(wand(A) - wand(B), 0.9 * 0.9 * 1.08, 0.01), String(wand(A) - wand(B)));
  const kA = GBLISTE.summe(A).alles,
    kB = GBLISTE.summe(B).alles;
  assert.ok(kB > kA + 150 && kB < kA + 320, `${kA} ${kB}`);
  // a pane of glass in the wall, between frame boards
  assert.ok(B.parts.some(p => p.m === 'glas' && p.a[2] < -hd + 0.1 && near(p.a[0], e.a - 0.4) && near(p.a[1], e.a + 0.4)));
  // the walker: a window opens nothing – the same colliders, the same floors, the same door
  assert.deepEqual(B.cols, A.cols);
  assert.deepEqual(B.walks, A.walks);
  assert.deepEqual(B.doors, A.doors);
  // every part finite and inside the house's hull
  for (const p of B.parts) if (p.t === 'box') assert.ok(p.a.every(Number.isFinite) && p.a[1] > p.a[0] && p.a[3] > p.a[2] && p.a[5] > p.a[4]);
});

test('further doors: in any wall, each with its leaf, its opening in the wall for the walker, a floor through the wall and a step outside; each its own row and price', () => {
  const o = { w: 4, d: 3, fenster: 'keine', innen: 'leer' },
    T = GBKAT.typ('laube'),
    full = GBKAT.opts('laube', o),
    A = bau('laube', o);
  let L = R.liste(full, T);
  L = R.dazu(L, full, T, 'tuer', 'h', -1, 0.9);
  L = R.dazu(L, full, T, 'tuer', 'r', 0.3, 0.9);
  L = R.dazu(L, full, T, 'doppel', 'l', 0, 1.6);
  const B = bau('laube', o, L),
    hw = 2,
    hd = 1.5,
    zf = 0.247,
    Tw = GBBAU.T;
  assert.deepEqual(B.doors.map(d => d.key), ['a', 't1a', 't2a', 't3a', 't3b']);
  const [, h, r, la, lb] = B.doors;
  // the back door: hinged at its left end, 3,5 cm inside the wall's outer face, swinging out to the back
  assert.ok(near(h.x, -1.45) && near(h.y, -hd + 0.035) && h.dir === 1 && h.sign === -1 && !h.ay && near(h.w, 0.9));
  // doors in the side walls run along the building's y axis
  assert.ok(r.ay && near(r.x, hw - 0.035) && near(r.y, 0.3 - 0.45) && r.sign === -1);
  assert.ok(la.ay && lb.ay && near(la.x, -hw + 0.035) && near(la.y, -0.8) && near(lb.y, 0.8) && la.sign === 1 && lb.sign === -1 && near(la.w, 0.8));
  // the walls' colliders stop at each door: a walker 42 cm wide passes
  const offen = (x, y) => !B.cols.some(c => x > c[0] - 0.2 && x < c[1] + 0.2 && y > c[2] - 0.2 && y < c[3] + 0.2 && c[4] < 1 && c[5] > 1);
  assert.ok(offen(-1, -hd + Tw / 2) && offen(hw - Tw / 2, 0.3) && offen(-hw + Tw / 2, 0));
  assert.ok(!offen(1, -hd + Tw / 2) && !offen(hw - Tw / 2, -1) && !offen(-hw + Tw / 2, 1.2));
  // the floor runs through the wall under each, and a step lies outside
  const boden = (x, y, z) => B.walks.some(w => x >= w[0] && x <= w[1] && y >= w[2] && y <= w[3] && near(w[4], z, 0.02));
  assert.ok(boden(-1, -hd + 0.01, zf) && boden(hw - 0.01, 0.3, zf) && boden(-hw + 0.01, 0, zf));
  assert.ok(boden(-1, -hd - 0.2, zf / 2) && boden(hw + 0.2, 0.3, zf / 2) && boden(-hw - 0.2, 0, zf / 2));
  assert.equal(stueck(B, 'Trittstufe'), stueck(A, 'Trittstufe') + 3);
  // the sill plates stop at the doors: no frame timber lies across a doorway at the floor
  const quer = B.parts.filter(p => p.t === 'box' && p.m === 'holz' && p.a[4] < zf + 0.01 && p.a[5] > zf + 0.03 && p.a[5] < zf + 0.08);
  assert.ok(!quer.some(p => p.a[2] < -hd + 0.1 && p.a[0] < -1 && p.a[1] > -1) && quer.some(p => p.a[2] < -hd + 0.1 && p.a[0] < 1 && p.a[1] > 1));
  // the list: every door a row of its own, the cost counts each (a door 260 €, a double door 455 €, plus small parts)
  assert.deepEqual(
    B.list.filter(q => q.kat === 'Türen und Fenster').map(q => q.bez),
    ['Tür 85 × 193 cm', 'Tür 90 × 193 cm (2. Tür)', 'Tür 90 × 193 cm (3. Tür)', 'Doppeltür 160 × 193 cm (4. Tür)']
  );
  const kA = GBLISTE.summe(A).alles,
    kB = GBLISTE.summe(B).alles;
  assert.ok(kB - kA > 260 + 260 + 455 - 200 && kB - kA < (260 + 260 + 455) * 1.3, `${kA} ${kB}`);
  // glass in the option „Tür“ gives every door a glazed leaf
  assert.ok(bau('laube', Object.assign({}, o, { tuer: 'glas' }), L).doors.every(d => d.glass));
});

test('the passage of a room into its house: one opening through both walls at the same place, the door’s leaf in the house’s wall', () => {
  // a garden house 4 × 3 m whose front looks south (az 270); behind it, at its north wall, a room 3 × 2,4 m, half a metre east of the
  // house's middle – its front looks north (az 90), its back stands on the house's wall line
  const rahmen = q => ({ x: q.x, y: q.y, c: Math.sin((q.az * Math.PI) / 180), s: Math.cos((q.az * Math.PI) / 180) }),
    zuOrt = (F, lx, ly) => [F.x + lx * F.c - ly * F.s, F.y + lx * F.s + ly * F.c],
    hO = { w: 4, d: 3, fenster: 'keine', innen: 'leer' },
    T = GBKAT.typ('laube'),
    oH = GBKAT.opts('laube', hO),
    H = rahmen({ x: 10, y: 20, az: 270 }),
    Rm = rahmen({ x: 10.5, y: 21.5 + 1.2, az: 90 }),
    oR0 = GBKAT.opts('anbau-raum', { an: 'p:1', traufe: 2.9 }); // (echt-bauen passung: high enough – a room that does not fit under the eaves stands before them)
  // the wall the room stands at, and where along it
  const W = R.wandBei(oH, H, ...zuOrt(Rm, 0, -1.2));
  assert.deepEqual([W.w, W.a], ['h', -0.5]);
  assert.ok(W.ab < 1e-9);
  // the house gets a door into the room there; in the room's own frame it lies 10 cm beside its middle
  const L = R.dazu(R.liste(oH, T), oH, T, 'dtuer', 'h', -0.6, 0.9),
    sp = R.spiegel(L, oH, H, Rm, oR0, 'h');
  assert.deepEqual(sp, { a: 0.1, b: 0.9, h: 1.93, i: 1, art: 'dtuer' });
  // an open passage and a door that was set before the room came are passages too; a window is none
  for (const art of ['durch', 'tuer']) assert.equal(R.spiegel(R.dazu(R.liste(oH, T), oH, T, art, 'h', -0.6, 0.9), oH, H, Rm, oR0, 'h').art, art);
  assert.equal(R.spiegel(R.dazu(R.liste(oH, T), oH, T, 'fenster', 'h', -0.6, 0.9), oH, H, Rm, oR0, 'h'), null);
  // none in another wall, none where the opening lies outside the room's back wall
  assert.equal(R.spiegel(L, oH, H, Rm, oR0, 'l'), null);
  assert.equal(R.spiegel(L, oH, H, rahmen({ x: 8, y: 22.7, az: 90 }), oR0, 'h'), null);
  // ---- the house: its wall open there for the walker; the leaf hangs in it and swings out, into the room; no step before it
  const A = bau('laube', hO),
    B = bau('laube', hO, L),
    Bo = bau('laube', hO, R.dazu(R.liste(oH, T), oH, T, 'durch', 'h', -0.6, 0.9)),
    Bt = bau('laube', hO, R.dazu(R.liste(oH, T), oH, T, 'tuer', 'h', -0.6, 0.9)),
    Tw = GBBAU.T,
    zf = 0.247;
  assert.deepEqual(B.doors.map(d => d.key), ['a', 't1a']);
  assert.ok(near(B.doors[1].x, -1.05) && near(B.doors[1].y, -1.5 + 0.035) && B.doors[1].sign === -1 && B.doors[1].out);
  const offen = (X, x, y) => !X.cols.some(c => x > c[0] - 0.2 && x < c[1] + 0.2 && y > c[2] - 0.2 && y < c[3] + 0.2 && c[4] < 1 && c[5] > 1);
  for (const X of [B, Bo]) {
    assert.ok(offen(X, -0.6, -1.5 + Tw / 2) && !offen(A, -0.6, -1.5 + Tw / 2) && !offen(X, 0.6, -1.5 + Tw / 2));
    assert.ok(X.walks.some(w => -0.6 >= w[0] && -0.6 <= w[1] && w[2] <= -1.5 && w[3] >= -1.5 + Tw - 1e-9 && near(w[4], zf)));
    // a header over it: a rail from stud to stud at the door's head
    assert.ok(X.parts.some(p => p.t === 'box' && p.m === 'holz' && p.a[3] < -1.4 && near(p.a[0], -1.05 - GBBAU.F) && near(p.a[1], -0.15 + GBBAU.F) && near(p.a[4], zf + 1.93)));
    // (a door that leads outside has a step before it – this one has none)
    assert.equal(stueck(X, 'Trittstufe'), stueck(A, 'Trittstufe'));
    assert.equal(stueck(Bt, 'Trittstufe'), stueck(A, 'Trittstufe') + 1);
  }
  assert.deepEqual(B.list.filter(q => q.kat === 'Türen und Fenster').map(q => q.bez), ['Tür 85 × 193 cm', 'Tür 90 × 193 cm (zum Anbau)']);
  // an open passage: no leaf, the lining's boards in the list
  assert.deepEqual(Bo.doors.map(d => d.key), ['a']);
  assert.deepEqual(zeilen(Bo, 'Futter').map(q => q.bez), ['Futter und Bekleidung des Durchgangs 90 × 193 cm']);
  assert.deepEqual(Bo.list.filter(q => q.kat === 'Türen und Fenster').map(q => q.bez), ['Tür 85 × 193 cm']);
  // ---- the room: the same opening in its back wall, without a leaf (the house's wall holds it)
  const rO = { an: 'p:1', traufe: 2.9, fenster: 'keine', durch: { a: sp.a, b: sp.b, h: sp.h } },
    C = GBBAU.build('anbau-raum', rO),
    C0 = GBBAU.build('anbau-raum', Object.assign({}, rO, { durch: undefined })),
    hd = 1.2;
  assert.deepEqual(C.o.durch, { a: 0.1, b: 0.9, h: 1.93 });
  assert.deepEqual(C.doors.map(d => d.key), ['a']);
  assert.ok(offen(C, 0.1, -hd + Tw / 2) && !offen(C0, 0.1, -hd + Tw / 2) && !offen(C, 1.0, -hd + Tw / 2));
  assert.ok(C.walks.some(w => 0.1 >= w[0] && 0.1 <= w[1] && w[2] <= -hd && w[3] >= -hd + Tw - 1e-9 && near(w[4], zf)));
  assert.deepEqual(zeilen(C, 'Futter').map(q => q.bez), ['Futter und Bekleidung des Durchgangs 90 × 193 cm']);
  assert.ok(C.parts.some(p => p.t === 'box' && p.m === 'holz' && p.a[3] < -hd + 0.1 && near(p.a[0], -0.35 - GBBAU.F) && near(p.a[1], 0.55 + GBBAU.F) && near(p.a[4], zf + 1.93)));
  // both openings are the same stretch of the same line in the garden
  const hEnden = [-1.05, -0.15].map(a => zuOrt(H, a, -1.5)[0]).sort(),
    rEnden = [-0.35, 0.55].map(a => zuOrt(Rm, a, -hd)[0]).sort();
  assert.ok(near(hEnden[0], rEnden[0], 1e-6) && near(hEnden[1], rEnden[1], 1e-6) && near(zuOrt(H, 0, -1.5)[1], zuOrt(Rm, 0, -hd)[1], 1e-9));
  // ---- the room's option is kept only where it can be: at a wall, inside the room's back wall, well formed
  assert.equal(GBKAT.opts('anbau-raum', { durch: { a: 0.1, b: 0.9, h: 1.93 } }).durch, undefined);
  assert.equal(GBKAT.opts('anbau-raum', { an: 'p:1', traufe: 2.28, durch: { a: 1.2, b: 0.9, h: 1.93 } }).durch, undefined);
  for (const bad of [7, 'x', null, {}, { a: 'q', b: 0.9, h: 1.9 }, { a: 0, b: 9, h: 1.9 }, { a: 0, b: 0.9, h: 5 }])
    assert.equal(GBKAT.opts('anbau-raum', { an: 'p:1', traufe: 2.28, durch: bad }).durch, undefined);
  assert.equal(GBKAT.opts('laube', { durch: { a: 0, b: 0.9, h: 1.93 } }).durch, undefined);
  // the passage in the house's list: it can be moved and widened, it stays a passage; the summary counts it
  assert.equal(R.aendere(L, oH, T, 1, 'fenster', 0.9), null);
  assert.equal(R.aendere(R.dazu(R.liste(oH, T), oH, T, 'durch', 'h', -0.6, 0.9), oH, T, 1, 'durch', 1.2)[1].b, 1.2);
  assert.equal(R.text(L), '1 Tür · 1 Durchgang');
});

test('the openings as lines on the outer wall: striche puts every end on the outer wall, the normal pointing out', () => {
  const T = GBKAT.typ('laube'),
    o = GBKAT.opts('laube', { w: 4, d: 3, fenster: 'keine', tuerpos: 'mitte' }),
    hw = o.w / 2, hd = o.d / 2;
  // one opening on each wall, in the middle
  const list = [
    { art: 'tuer', w: 'v', a: 0, b: 0.9 },
    { art: 'tuer', w: 'l', a: 0, b: 0.9 },
    { art: 'fenster', w: 'r', a: 0, b: 0.9 },
    { art: 'fenster', w: 'h', a: 0, b: 0.9 },
  ],
    S = R.striche(Object.assign({}, o, { oeff: list }), T);
  assert.ok(Array.isArray(S) && S.length === 4, JSON.stringify(S));
  // the house's door first, as in the list
  assert.deepEqual(S.map(e => e.art), ['tuer', 'tuer', 'fenster', 'fenster']);
  // the exact ends on the outer wall and the outward normal
  const exp = [
    [[-0.45, hd], [0.45, hd], [0, 1]],
    [[-hw, -0.45], [-hw, 0.45], [-1, 0]],
    [[hw, -0.45], [hw, 0.45], [1, 0]],
    [[-0.45, -hd], [0.45, -hd], [0, -1]],
  ];
  for (let i = 0; i < 4; i++)
    for (const [got, want] of [[S[i].p, exp[i][0]], [S[i].q, exp[i][1]], [S[i].n, exp[i][2]]]) {
      assert.equal(got.length, 2, JSON.stringify(got));
      assert.ok(near(got[0], want[0]) && near(got[1], want[1]), JSON.stringify([got, want]));
    }
  // every end on the outer wall, the normal pointing out (away from the house's middle)
  for (const e of S) {
    const auf = pt => (e.n[0] !== 0 ? Math.abs(Math.abs(pt[0]) - hw) < 1e-9 : Math.abs(Math.abs(pt[1]) - hd) < 1e-9);
    assert.ok(auf(e.p) && auf(e.q), JSON.stringify(e));
    assert.ok(e.n[0] * e.p[0] + e.n[1] * e.p[1] > 0, JSON.stringify(e));
  }
  // a type without openings (a sauna) keeps its house's door: striche is null
  const sauna = HAEUSER.find(T2 => T2.def.innen === 'sauna');
  if (sauna) assert.equal(R.striche(GBKAT.opts(sauna.id, { w: 4, d: 3, fenster: 'keine' }), sauna), null);
  // a house without its own list uses its presets' openings, on the wall too
  const o2 = GBKAT.opts('laube', { w: 4, d: 3, fenster: 'zwei', tuerpos: 'mitte' }),
    S2 = R.striche(o2, T);
  assert.ok(S2 && S2.length === R.liste(o2, T).length, JSON.stringify(S2));
  for (const e of S2) {
    const auf = pt => (e.n[0] !== 0 ? Math.abs(Math.abs(pt[0]) - hw) < 1e-9 : Math.abs(Math.abs(pt[1]) - hd) < 1e-9);
    assert.ok(auf(e.p) && auf(e.q) && e.n[0] * e.p[0] + e.n[1] * e.p[1] > 0, JSON.stringify(e));
  }
});

test('the swing of a further door bows out of the house, on every wall', () => {
  // a further door's leaf is hinged at one end (p) and swings out of the house; the arc joining the open end and the
  // closed end (q) is centred on the hinge. Which sweep flag (0 or 1) that is depends on the wall – the plan's picture
  // flips the house, so a door on the back wall sweeps the other way round than one on the front wall.
  const o = GBKAT.opts('laube', { w: 4, d: 3, fenster: 'keine' }),
    hw = o.w / 2,
    hd = o.d / 2,
    h2 = 0.9 / 2;
  const tuer = w =>
    w === 'v'
      ? { p: [-h2, hd], q: [h2, hd], n: [0, 1] }
      : w === 'h'
        ? { p: [-h2, -hd], q: [h2, -hd], n: [0, -1] }
        : w === 'r'
          ? { p: [hw, -h2], q: [hw, h2], n: [1, 0] }
          : { p: [-hw, -h2], q: [-hw, h2], n: [-1, 0] };
  // the plan's picture (the house's front up): its x runs left–right, its y front–back; on the page the front is up
  const pic = (lx, ly) => [-lx, ly];
  const ang = (C, P) => Math.atan2(P[1] - C[1], P[0] - C[0]);
  for (const w of ['v', 'h', 'r', 'l']) {
    const e = tuer(w),
      sw = Math.hypot(e.q[0] - e.p[0], e.q[1] - e.p[1]),
      s = Math.min(sw, 0.9),
      C = pic(e.p[0], e.p[1]),
      A = pic(e.p[0] + e.n[0] * s, e.p[1] + e.n[1] * s),
      B = pic(e.q[0], e.q[1]),
      d = (ang(C, B) - ang(C, A) + 2 * Math.PI) % (2 * Math.PI);
    assert.equal(R.bogen(e), d < Math.PI ? 1 : 0, `wall ${w}: the swing bows out of the house, not in`);
  }
});
