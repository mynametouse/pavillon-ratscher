// garten-anbau (V20x): lean-tos against the wall of a building that stands – the construction (gbau/gb_bau.js anbau), the wall they take
// hold of (gbau/gb_anbau_rein.js) and what the adviser says (gbau/gb_regeln.js). Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBANBAUREIN } from '../../src/gbau/gb_anbau_rein.js';
import { GBPASSREIN } from '../../src/gbau/gb_passung_rein.js';

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
// the open lean-tos (V20x) and the rooms built on to a house (V20y)
const ANBAU = GBKAT.TYPEN.filter(T => T.anbau && T.kind === 'offen'),
  RAEUME = GBKAT.TYPEN.filter(T => T.anbau === 'raum');
// the top of a prism's cross-section at b (linear between its points), over all prisms of a material
const hoechst = (B, m) => Math.max(...B.parts.filter(p => p.m.startsWith(m)).flatMap(p => (p.t === 'prism' ? p.poly.map(q => q[1]) : [p.a[5]])));

test('the catalogue has the canopy and the veranda as lean-tos of their own group', () => {
  assert.deepEqual(
    ANBAU.map(T => [T.id, T.anbau, T.gruppe, T.kind]),
    [
      ['anbau-vordach', 'vordach', 'Anbauten', 'offen'],
      ['anbau-veranda', 'veranda', 'Anbauten', 'offen'],
    ]
  );
  for (const T of ANBAU) {
    const o = GBKAT.opts(T.id, {});
    assert.equal(o.dach, 'pult');
    assert.equal(o.an, '');
    assert.equal(o.traufe, 0);
    // the wall and the height under its eaves pass only together; nonsense is left out
    assert.deepEqual([GBKAT.opts(T.id, { an: 'bungalow', traufe: 2.4 }).an, GBKAT.opts(T.id, { an: 'bungalow', traufe: 2.4 }).traufe], ['bungalow', 2.4]);
    assert.equal(GBKAT.opts(T.id, { traufe: 2.4 }).traufe, 0);
    assert.equal(GBKAT.opts(T.id, { an: 'a b<c>', traufe: 2.4 }).an, '');
    assert.equal(GBKAT.opts(T.id, { an: 'p:3', traufe: 99 }).traufe, 0);
    assert.equal(GBKAT.opts(T.id, { an: 'bungalow', frei: true }).an, '');
    assert.ok(GBKAT.opts(T.id, { neig: 40 }).neig <= 20 && GBKAT.opts(T.id, { neig: 1 }).neig >= 5);
  }
  assert.equal(GBKAT.opts('anbau-veranda', {}).gelaender, true);
  assert.equal(GBKAT.opts('anbau-veranda', { gelaender: false }).gelaender, false);
  assert.equal(GBKAT.opts('anbau-vordach', { gelaender: true }).gelaender, false);
});

test('against a wall: a plate on the wall instead of posts, the roof high there and ending at the wall with a flashing', () => {
  for (const T of ANBAU)
    for (const g of [{}, { w: T.lim.w[1], d: T.lim.d[1] }, { w: T.lim.w[0], d: T.lim.d[0] }, { neig: 5 }, { neig: 20 }]) {
      const B = GBBAU.build(T.id, Object.assign({ an: 'bungalow' }, g)),
        o = B.o,
        hd = o.d / 2,
        hw = o.w / 2,
        tag = T.id + ' ' + JSON.stringify(g) + ': ';
      const posts = B.parts.filter(p => p.t === 'box' && p.m === 'holz' && p.g === 'z' && p.a[5] - p.a[4] > 1.5);
      // one row of posts, at the front
      assert.ok(posts.length >= 2 && posts.every(p => p.a[2] > hd - 0.2), tag + 'posts at the front only');
      // the wall plate: flat on the wall's line, as long as the lean-to, in the list with its anchors
      const sb = B.parts.find(p => p.t === 'box' && p.m === 'holz' && near(p.a[2], -hd) && near(p.a[3], -hd + 0.06) && near(p.a[1] - p.a[0], o.w));
      assert.ok(sb, tag + 'the wall plate');
      assert.ok(B.list.some(e => e.bez === 'Streichbalken an der Wand' && near(e.len, Math.ceil(o.w * 20) / 20)) && B.list.some(e => /Schwerlastanker/.test(e.bez) && e.m2 >= 2), tag + 'in the list');
      // the rafters: higher at the wall than at the front, resting on the wall plate
      const sp = B.parts.filter(p => p.t === 'prism' && p.m === 'holz' && p.ax === 'x' && near(p.a1 - p.a0, 0.06));
      assert.ok(sp.length >= 3, tag + 'rafters');
      for (const r of sp) {
        const ys = r.poly.map(q => q[0]),
          lo = r.poly.filter(q => near(q[0], Math.max(...ys))),
          hi = r.poly.filter(q => near(q[0], Math.min(...ys)));
        assert.ok(near(Math.min(...ys), -hd) && Math.max(...ys) > hd, tag + 'from the wall to beyond the front plate ' + ys);
        assert.ok(Math.min(...hi.map(q => q[1])) > Math.min(...lo.map(q => q[1])) + 0.05, tag + 'high at the wall');
        assert.ok(near(Math.min(...hi.map(q => q[1])), sb.a[5], 1e-6), tag + 'on the wall plate');
      }
      // nothing of it reaches into the house behind the wall's line (the flashing lies on the wall: 6 mm)
      for (const p of B.parts) {
        const y0 = p.t === 'box' ? p.a[2] : p.t === 'prism' && p.ax === 'x' ? Math.min(...p.poly.map(q => q[0])) : p.t === 'pipe' ? p.c[1] - (p.ax === 'y' ? p.len / 2 : p.r) : 0;
        assert.ok(y0 >= -hd - 0.0061, tag + 'behind the wall: ' + p.m + ' ' + y0);
      }
      assert.ok(B.parts.filter(p => p.m === 'zink' && p.t === 'prism').length >= 2 && B.list.some(e => /Wandanschlussblech/.test(e.bez)), tag + 'the flashing');
      assert.ok(!B.list.some(e => e.bez === 'Traufbrett' && e.n > 1) && B.list.filter(e => e.bez === 'Traufbrett').length === 1, tag + 'one eaves board, at the front');
      // the facts: it leans, how high, how much headroom; the roof's outline in the plan ends at the wall
      const a = B.facts.anbau;
      assert.ok(a && a.an === 'bungalow' && a.art === T.anbau && near(a.wand, hoechst(B, 'dach_'), 0.011) && a.licht >= 1.9 - 0.14 && !a.flacher && !a.tiefer, tag + JSON.stringify(a));
      assert.ok(near(B.foot.roof[2], -hd) && B.foot.roof[3] > hd + 0.2 && B.foot.roof[0] < -hw, tag + 'roof outline ' + B.foot.roof);
      assert.ok(near(B.facts.first, a.wand, 0.011), tag + 'its highest point is at the wall');
    }
});

test('under low eaves: first a flatter roof (5° at least), then a lower front plate – the roof never rises above what the wall allows', () => {
  for (const T of ANBAU)
    for (const traufe of [3.2, 2.6, 2.45, 2.3, 2.1, 1.9]) {
      const B = GBBAU.build(T.id, { an: 'washhouse', traufe }),
        a = B.facts.anbau,
        frei = GBBAU.build(T.id, {}),
        tag = T.id + ' traufe ' + traufe + ': ';
      assert.ok(hoechst(B, 'dach_') <= traufe + 1e-6, tag + 'roof ' + hoechst(B, 'dach_'));
      assert.ok(a.neig >= 5 - 1e-6 && a.neig <= B.o.neig + 1e-6, tag + 'pitch ' + a.neig);
      // room enough: exactly as set
      if (traufe >= hoechst(frei, 'dach_')) assert.ok(!a.flacher && !a.tiefer && near(a.neig, B.o.neig, 0.06), tag + 'unchanged ' + JSON.stringify(a));
      // the plate is lowered only once the roof is at 5°
      if (a.tiefer) assert.ok(near(a.neig, 5, 0.06) && a.flacher, tag + 'lowered only at 5° ' + JSON.stringify(a));
      if (a.flacher || a.tiefer) assert.ok(near(hoechst(B, 'dach_'), traufe, 0.02), tag + 'right under the eaves ' + hoechst(B, 'dach_'));
      // the posts end under the plate, the plate under the rafters
      const posts = B.parts.filter(p => p.t === 'box' && p.m === 'holz' && p.g === 'z' && p.a[5] - p.a[4] > 1.2);
      assert.ok(posts.length >= 2 && posts.every(p => p.a[5] < a.wand), tag + 'posts');
    }
});

test('standing free: two rows of posts, fascias at both edges, no wall plate, no flashing', () => {
  for (const T of ANBAU) {
    const B = GBBAU.build(T.id, {}),
      hd = B.o.d / 2;
    const posts = B.parts.filter(p => p.t === 'box' && p.m === 'holz' && p.g === 'z' && p.a[5] - p.a[4] > 1.5);
    assert.ok(posts.some(p => p.a[2] > hd - 0.2) && posts.some(p => p.a[3] < -hd + 0.2), T.id + ' both rows');
    assert.ok(!B.list.some(e => /Streichbalken|Wandanschlussblech|Schwerlastanker/.test(e.bez)), T.id + ' nothing of the wall');
    assert.equal(B.list.filter(e => e.bez === 'Traufbrett').length, 2);
    assert.ok(B.facts.anbau.an === '' && B.foot.roof[2] < -hd - 0.1, T.id + ' overhang at the back too');
    // the high posts are at the back
    const zv = Math.max(...posts.filter(p => p.a[2] > 0).map(p => p.a[5])),
      zh = Math.max(...posts.filter(p => p.a[3] < 0).map(p => p.a[5]));
    assert.ok(zh > zv + 0.05, T.id + ' high at the back ' + zv + ' ' + zh);
  }
});

test('the veranda: a deck to walk on, railings between the posts with the way in open; the canopy has neither', () => {
  const V = GBBAU.build('anbau-veranda', { an: 'bungalow' }),
    o = V.o,
    hw = o.w / 2,
    hd = o.d / 2;
  assert.deepEqual(V.walks, [[-hw, hw, -hd, hd, 0.16]]);
  assert.ok(V.foot.bare, 'no grass through the deck');
  assert.ok(V.list.some(e => /Terrassendielen/.test(e.bez) && near(e.m2, o.w * o.d)) && V.list.some(e => e.bez === 'Lagerholz' && e.n >= 4), 'deck in the list');
  assert.ok(V.list.some(e => e.bez === 'Handlauf') && V.list.some(e => e.bez === 'Stab' && e.n > 6), 'railings in the list');
  // a way in at the front: no collider below a metre across the middle of the front edge
  const vorn = V.cols.filter(c => c[3] > hd - 0.2 && c[2] < hd && c[5] < 1.3);
  assert.ok(vorn.length >= 2, 'railings stop the walker at the front');
  assert.ok(!vorn.some(c => c[0] < 0.4 && c[1] > -0.4), 'the middle of the front is open ' + JSON.stringify(vorn));
  // both sides closed from the front post to the wall
  for (const s of [-1, 1]) assert.ok(V.cols.some(c => c[5] < 1.3 && c[3] - c[2] > o.d - 0.5 && s * (c[0] + c[1]) > o.w - 0.4), 'side ' + s);
  const ohne = GBBAU.build('anbau-veranda', { an: 'bungalow', gelaender: false });
  // (what is left below a metre is the rain barrel beside the roof)
  assert.ok(!ohne.list.some(e => e.bez === 'Handlauf') && ohne.cols.filter(c => c[5] < 1.3).length <= 1 && ohne.cols.length < V.cols.length - 3, 'without railings');
  const D = GBBAU.build('anbau-vordach', { an: 'bungalow' });
  assert.ok(!D.walks.length && !D.foot.bare && !D.list.some(e => /Terrassendielen|Handlauf/.test(e.bez)), 'the canopy stands on the ground as it is');
});

test('the wall a lean-to takes hold of: the nearest within reach, flush, square to it, within the wall', () => {
  const { wand, REICH } = GBANBAUREIN;
  // a house 6 × 4 m, its long sides running east–west, and one turned by 30°
  const haus = { key: 'haus', name: 'Haus', P: [[0, 0], [6, 0], [6, 4], [0, 4]] },
    rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a) + 20, p[0] * Math.sin(a) + p[1] * Math.cos(a)],
    schraeg = { key: 'schraeg', name: 'Schräg', P: haus.P.map(p => rot(p, Math.PI / 6)) },
    H = [haus, schraeg],
    achsen = az => ({ u: [Math.sin((az * Math.PI) / 180), Math.cos((az * Math.PI) / 180)], v: [-Math.cos((az * Math.PI) / 180), Math.sin((az * Math.PI) / 180)] });
  // south of the south wall, half a metre off: flush on it, looking south
  let r = wand(3, 2, 2.2, -1.5, H);
  assert.ok(r && r.key === 'haus' && near(r.y, -1) && near(r.x, 2.2) && near(achsen(r.az).v[0], 0, 1e-3) && near(achsen(r.az).v[1], -1, 1e-3), JSON.stringify(r));
  // near the corner: slid along so that it stays within the wall
  r = wand(3, 2, 0.4, -1.3, H);
  assert.ok(r && near(r.x, 1.5) && near(r.y, -1), JSON.stringify(r));
  // wider than the wall: in its middle (the east wall is 4 m)
  r = wand(5, 2, 7.2, 1.0, H);
  assert.ok(r && near(r.x, 7) && near(r.y, 2) && near(achsen(r.az).v[0], 1, 1e-3), JSON.stringify(r));
  // set down inside the house near a wall: it goes outside that wall
  r = wand(3, 2, 3, 3.6, H);
  assert.ok(r && near(r.y, 5) && near(achsen(r.az).v[1], 1, 1e-3), JSON.stringify(r));
  // out of reach: none
  assert.equal(wand(3, 2, 3, -1 - REICH - 0.2, H), null);
  assert.equal(wand(3, 2, 12, 12, H), null);
  // the turned house: its back on the wall's line, its axis along the wall's outward normal, its corners outside the footprint
  const m = rot([3, -1.4], Math.PI / 6);
  r = wand(3, 2, m[0], m[1], H);
  assert.ok(r && r.key === 'schraeg', JSON.stringify(r));
  const { u, v } = achsen(r.az),
    hinten = [-1, 1].map(s => [r.x + u[0] * 1.5 * s - v[0], r.y + u[1] * 1.5 * s - v[1]]);
  for (const p of hinten) {
    const d = GBREGELN.polyDist([p, p, p, p], schraeg.P);
    assert.ok(d < 0.011, 'back corner on the wall ' + d);
  }
  assert.ok(near(v[0], r.n[0], 1e-3) && near(v[1], r.n[1], 1e-3), 'square to the wall');
  // a second look from where it stands finds the same place (no creeping)
  const r2 = wand(3, 2, r.x, r.y, H);
  assert.ok(Math.hypot(r2.x - r.x, r2.y - r.y) < 0.011 && near(r2.az, r.az, 0.02));
  // an L-shaped building of two parts: the inner line between them is no wall
  const L = [
    { key: 'l', name: 'L', P: [[0, 0], [4, 0], [4, 3], [0, 3]] },
    { key: 'l', name: 'L', P: [[4, 0], [7, 0], [7, 5], [4, 5]] },
  ];
  r = wand(2, 1.5, 4.5, 1.5, L);
  assert.ok(!r || !(near(r.x, 4.75) && near(r.y, 1.5)), 'not inside the other part ' + JSON.stringify(r));
});

test('the adviser: the house it leans on is no neighbour too near; low headroom is said, a free one gets a tip', () => {
  const site = {
      boundary: [[-30, -30], [30, -30], [30, 30], [-30, 30]],
      buildings: [{ key: 'bungalow', name: 'Bungalow', g: 'm', h: 3, foot: [[0, 0], [6, 0], [6, 4], [0, 4]] }],
      paths: [],
      trees: [],
    },
    rat = it => {
      const B = GBBAU.build(it.typ, it.o);
      return GBREGELN.check([Object.assign({ B }, it)], site, {}).filter(e => e.id === it.id);
    },
    an = rat({ id: 1, typ: 'anbau-vordach', x: 3, y: -0.9, az: 270, o: { an: 'bungalow', traufe: 2.9 } }),
    fremd = rat({ id: 1, typ: 'anbau-vordach', x: 3, y: -0.9, az: 270, o: {} }),
    tief = rat({ id: 1, typ: 'anbau-vordach', x: 3, y: -0.9, az: 270, o: { an: 'bungalow', traufe: 2.0 } }),
    knapp = rat({ id: 1, typ: 'anbau-vordach', x: 3, y: -0.9, az: 270, o: { an: 'bungalow', traufe: 2.45 } });
  assert.ok(!an.some(e => /^(nah|ueber)-/.test(e.k) || /^anbau-/.test(e.k)), JSON.stringify(an.map(e => e.k)));
  assert.ok(fremd.some(e => e.k === 'anbau-frei' && e.lvl === 'tipp') && fremd.some(e => /^(nah|ueber)-bungalow$/.test(e.k)), JSON.stringify(fremd.map(e => e.k)));
  assert.ok(tief.some(e => e.k === 'anbau-niedrig' && e.lvl === 'warn' && /Bungalow/.test(e.text)), JSON.stringify(tief.map(e => [e.k, e.text])));
  assert.ok(knapp.some(e => e.k === 'anbau-passt' && e.lvl === 'tipp'), JSON.stringify(knapp.map(e => e.k)));
  // the covering's pitch is judged as built: sheet metal at 5° is tight, shingles are not
  const schindel = rat({ id: 1, typ: 'anbau-vordach', x: 3, y: -0.9, az: 270, o: { an: 'bungalow', traufe: 2.45, deck: 'schindel' } });
  assert.ok(schindel.some(e => e.k === 'neigung'), JSON.stringify(schindel.map(e => e.k)));
});

test('under eaves too low to stand under, where the roof rises behind the wall: set on the roof – a plate on brackets above the eaves', () => {
  for (const T of ANBAU)
    for (const [traufe, aufz] of [
      [1.97, 2.26],
      [1.97, 2.4],
      [2.2, 2.5],
    ])
      for (const g of [{}, { d: T.lim.d[1] }, { h: 2.2, neig: 5 }, { h: T.lim.h[1], neig: 20 }]) {
        const B = GBBAU.build(T.id, Object.assign({ an: 'bungalow', traufe, aufz }, g)),
          a = B.facts.anbau,
          o = B.o,
          hd = o.d / 2,
          tag = T.id + ' ' + traufe + '/' + aufz + ' ' + JSON.stringify(g) + ': ';
        assert.ok(a.auf, tag + 'on the roof ' + JSON.stringify(a));
        // more headroom than under the eaves
        const unter = GBBAU.build(T.id, Object.assign({ an: 'bungalow', traufe }, g)).facts.anbau;
        assert.ok(!unter.auf && a.licht > unter.licht + 0.04, tag + 'headroom ' + a.licht + ' > ' + unter.licht);
        // the plate: over the wall (8 cm behind its line), above the house's roof there, no higher than the brackets reach
        const pl = B.parts.find(p => p.t === 'box' && p.m === 'holz' && near(p.a[2], -hd - 0.12) && near(p.a[3], -hd - 0.04));
        assert.ok(pl && pl.a[4] >= aufz + 0.08 - 1e-6 && pl.a[5] <= aufz + 0.35 + 1e-6, tag + 'plate ' + (pl && [pl.a[4], pl.a[5]]));
        const halter = B.parts.filter(p => p.t === 'box' && p.m === 'zink' && p.g === 'z');
        assert.ok(halter.length >= 2 && halter.every(p => near(p.a[5], pl.a[4]) && p.a[4] < aufz) && B.list.some(e => /Dachsparrenhalter/.test(e.bez) && e.m2 === halter.length), tag + 'brackets');
        assert.ok(!B.list.some(e => /Streichbalken|Wandanschlussblech/.test(e.bez)), tag + 'nothing fixed to the wall');
        assert.ok(a.neig >= 5 - 1e-6 && a.neig <= 20 + 1e-6, tag + 'pitch ' + a.neig);
        // the rafters reach the plate and rest on it
        const sp = B.parts.filter(p => p.t === 'prism' && p.m === 'holz' && p.ax === 'x' && near(p.a1 - p.a0, 0.06));
        assert.ok(sp.length >= 3 && sp.every(r => Math.min(...r.poly.map(q => q[0])) < -hd - 0.12), tag + 'rafters over the eaves');
      }
  // with room under the eaves it stays at the wall, whatever the roof behind does
  const hoch = GBBAU.build('anbau-vordach', { an: 'carport', traufe: 3.0, aufz: 3.3 });
  assert.ok(!hoch.facts.anbau.auf && hoch.list.some(e => /Streichbalken/.test(e.bez)));
  // the height on the roof passes only with the height under the eaves, and only above it
  assert.equal(GBKAT.opts('anbau-vordach', { an: 'bungalow', aufz: 2.4 }).aufz, 0);
  assert.equal(GBKAT.opts('anbau-vordach', { an: 'bungalow', traufe: 2.4, aufz: 2.2 }).aufz, 0);
  assert.equal(GBKAT.opts('anbau-vordach', { an: 'bungalow', traufe: 2.0, aufz: 2.3 }).aufz, 2.3);
});

test('(V20y) the timber terrace lies against a wall too: the wall passes through its options, it is built as before, the house is no overlap', () => {
  const T = GBKAT.typ('holzdeck');
  assert.ok(T.anWand && !T.anbau);
  assert.deepEqual([GBKAT.opts('holzdeck', {}).an, GBKAT.opts('holzdeck', { an: 'bungalow' }).an, GBKAT.opts('holzdeck', { an: 'bungalow', frei: true }).an], ['', 'bungalow', '']);
  const a = GBBAU.build('holzdeck', {}),
    b = GBBAU.build('holzdeck', { an: 'bungalow' });
  assert.deepEqual(b.parts, a.parts);
  assert.equal(b.facts.anbau, null);
  // flush against the house: no „überschneidet sich“
  const site = { boundary: [[-30, -30], [30, -30], [30, 30], [-30, 30]], buildings: [{ key: 'bungalow', name: 'Bungalow', foot: [[0, 0], [6, 0], [6, 4], [0, 4]] }], paths: [], trees: [] },
    rat = o => GBREGELN.check([{ id: 1, typ: 'holzdeck', x: 3, y: -1.5, az: 270, o, B: GBBAU.build('holzdeck', o) }], site, {}).map(e => e.k);
  assert.ok(!rat({ an: 'bungalow' }).some(k => k.startsWith('ueber-')), JSON.stringify(rat({ an: 'bungalow' })));
  assert.ok(rat({}).some(k => k === 'ueber-bungalow'), JSON.stringify(rat({})));
});

test('(V20y) the stone terrace lies against a wall too: the wall passes through its options, the catalogue says so, the house is no overlap', () => {
  const T = GBKAT.typ('platten');
  assert.ok(T.anWand && !T.anbau);
  assert.ok(T.text.includes('An eine Hauswand gezogen, legt sie sich b\u00fcndig an.'), T.text);
  assert.deepEqual(
    [GBKAT.opts('platten', {}).an, GBKAT.opts('platten', { an: 'bungalow' }).an, GBKAT.opts('platten', { an: 'bungalow', frei: true }).an],
    ['', 'bungalow', '']
  );
  const a = GBBAU.build('platten', {}),
    b = GBBAU.build('platten', { an: 'bungalow' });
  assert.deepEqual(b.parts, a.parts);
  assert.equal(b.facts.anbau, null);
  // only the terrace gets the wall – not the lawn, the gravel or the pond
  for (const id of ['rasen', 'kies', 'teich']) assert.ok(!GBKAT.typ(id).anWand, id);
  // flush against the house: no overlap with the building
  const site = { boundary: [[-30, -30], [30, -30], [30, 30], [-30, 30]], buildings: [{ key: 'bungalow', name: 'Bungalow', foot: [[0, 0], [6, 0], [6, 4], [0, 4]] }], paths: [], trees: [] },
    rat = o => GBREGELN.check([{ id: 1, typ: 'platten', x: 3, y: -1.5, az: 270, o, B: GBBAU.build('platten', o) }], site, {}).map(e => e.k);
  assert.ok(!rat({ an: 'bungalow' }).some(k => k.startsWith('ueber-')), JSON.stringify(rat({ an: 'bungalow' })));
});

// ---------------------------------------------------------------- V20y: rooms built on to a house ----------------------------------------------------------------
// where a part begins towards the house (the smallest y)
const hinten = p => (p.t === 'box' ? p.a[2] : p.t === 'prism' && p.ax === 'x' ? Math.min(...p.poly.map(q => q[0])) : p.t === 'prism' ? p.a0 : p.t === 'pipe' ? p.c[1] - (p.ax === 'y' ? p.len / 2 : p.r) : 0);
// the top of the frame of a wall: the highest timber whose y lies within the wall at y0 … y1
const rahmenOben = (B, y0, y1) => Math.max(...B.parts.filter(p => p.t === 'box' && (p.m === 'holz' || p.m === 'trim') && p.a[2] >= y0 - 1e-6 && p.a[3] <= y1 + 1e-6).map(p => p.a[5]));

test('(V20y) the catalogue has the room and the conservatory at a house: closed houses of the lean-tos\' group', () => {
  assert.deepEqual(
    RAEUME.map(T => [T.id, T.gruppe, T.kind]),
    [
      ['anbau-raum', 'Anbauten', 'haus'],
      ['anbau-wintergarten', 'Anbauten', 'haus'],
    ]
  );
  for (const T of RAEUME) {
    const o = GBKAT.opts(T.id, {});
    assert.deepEqual([o.dach, o.an, o.traufe, o.aufz, o.veranda], ['pult', '', 0, 0, 0]);
    assert.deepEqual([GBKAT.opts(T.id, { an: 'bungalow', traufe: 2.4, aufz: 2.6 }).an, GBKAT.opts(T.id, { an: 'bungalow', traufe: 2.4, aufz: 2.6 }).aufz], ['bungalow', 2.6]);
    assert.equal(GBKAT.opts(T.id, { an: 'bungalow', frei: true }).an, '');
    // its roof stays a mono-pitch roof
    assert.equal(GBKAT.opts(T.id, { dach: 'sattel' }).dach, 'pult');
    assert.ok(GBBAU.build(T.id, {}).facts.geschlossen);
  }
  assert.equal(GBKAT.opts('anbau-wintergarten', { wand: 'deckel' }).wand, 'glas');
  assert.equal(GBKAT.opts('anbau-raum', { wand: 'block', fenster: 'zwei', tuer: 'glas' }).wand, 'block');
});

test('(V20y) a room standing free: four walls, the roof high at the back and falling to the door', () => {
  for (const T of RAEUME)
    for (const g of [{}, { w: T.lim.w[1], d: T.lim.d[1] }, { w: T.lim.w[0], d: T.lim.d[0] }, { neig: 5 }, { neig: 20 }]) {
      const B = GBBAU.build(T.id, g),
        o = B.o,
        hd = o.d / 2,
        tag = T.id + ' ' + JSON.stringify(g) + ': ',
        a = B.facts.anbau;
      assert.ok(a && a.art === 'raum' && a.an === '' && !a.ueber && !a.flacher && !a.tiefer && near(a.licht, o.h, 0.006), tag + JSON.stringify(a));
      // the back wall's frame is higher than the front wall's by the roof's rise
      const zv = rahmenOben(B, hd - 0.1, hd),
        zh = rahmenOben(B, -hd, -hd + 0.1),
        rise = o.d * Math.tan((o.neig * Math.PI) / 180);
      assert.ok(near(zh - zv, rise, 0.01), tag + 'walls ' + zv + ' ' + zh + ' rise ' + rise);
      // rafters: from behind the back wall to beyond the front, high at the back
      const sp = B.parts.filter(p => p.t === 'prism' && (p.m === 'holz' || p.m === 'trim') && p.ax === 'x' && near(p.a1 - p.a0, 0.06));
      assert.ok(sp.length >= 3, tag + 'rafters');
      for (const r of sp) {
        const ys = r.poly.map(q => q[0]),
          zAt = y => Math.min(...r.poly.filter(q => near(q[0], y)).map(q => q[1]));
        assert.ok(near(Math.min(...ys), -hd - o.ueb) && near(Math.max(...ys), hd + o.ueb), tag + 'overhang at both edges ' + ys);
        assert.ok(zAt(Math.min(...ys)) > zAt(Math.max(...ys)) + 0.05, tag + 'high at the back');
      }
      // the door is in the front wall, the low one; walkers pass there and nowhere else
      assert.ok(B.doors.length >= 1 && B.doors.every(d => d.y > hd - 0.1), tag + 'door at the front');
      assert.ok(B.cols.some(c => c[2] < -hd + 0.1 && c[1] - c[0] > o.w - 0.01), tag + 'the back wall is closed');
      assert.equal(B.list.filter(e => e.bez === 'Traufbrett').reduce((n, e) => n + e.n, 0), 2, tag + 'eaves boards at both edges');
      assert.ok(!B.list.some(e => /Wandanschlussblech|Schwerlastanker|Kehlrinne|Fugendichtband/.test(e.bez)), tag + 'nothing of a wall');
      assert.ok(B.foot.roof[2] < -hd - 0.05 && near(B.facts.first, hoechst(B, 'dach_'), 0.03), tag + 'outline and height ' + B.foot.roof + ' ' + B.facts.first);
    }
});

test('(V20y) a room at a house, room enough under the eaves: the roof ends on the wall\'s line with a flashing, nothing reaches behind it', () => {
  for (const T of RAEUME)
    for (const g of [{}, { w: T.lim.w[1], d: T.lim.d[1] }, { w: T.lim.w[0], d: T.lim.d[0] }, { wand: 'block' }, { wand: 'stulp', fenster: 'band' }]) {
      const B = GBBAU.build(T.id, Object.assign({ an: 'bungalow', traufe: 4.5 }, g)),
        o = B.o,
        hd = o.d / 2,
        tag = T.id + ' ' + JSON.stringify(g) + ': ',
        a = B.facts.anbau;
      assert.ok(a.an === 'bungalow' && !a.ueber && !a.kehle && !a.flacher && !a.tiefer, tag + JSON.stringify(a));
      for (const p of B.parts) assert.ok(hinten(p) >= -hd - 0.0061, tag + 'behind the wall: ' + p.m + ' ' + p.t + ' ' + hinten(p));
      assert.ok(B.parts.filter(p => p.m === 'zink' && p.t === 'prism').length >= 2 && B.list.some(e => /Wandanschlussblech/.test(e.bez)), tag + 'the flashing');
      assert.ok(B.list.some(e => /Schwerlastanker/.test(e.bez) && e.m2 >= 4) && B.list.some(e => /Fugendichtband/.test(e.bez)), tag + 'anchors and the joint');
      assert.equal(B.list.filter(e => e.bez === 'Traufbrett').reduce((n, e) => n + e.n, 0), 1, tag + 'one eaves board, at the front');
      assert.ok(near(B.foot.roof[2], -hd) && near(B.facts.first, a.wand, 0.011) && near(a.wand, hoechst(B, 'dach_'), 0.011), tag + 'outline and height');
      // no window looks at the house's wall
      assert.ok(!B.parts.some(p => p.t === 'box' && p.m === 'glas' && p.a[3] < -hd + 0.2 && p.a[1] - p.a[0] > 0.2), tag + 'no pane in the back wall');
      assert.ok(B.doors.every(d => d.y > hd - 0.1), tag + 'door at the front');
    }
  // the conservatory's back: its frame stands against the house, the panes are in the other three walls
  const W = GBBAU.build('anbau-wintergarten', { an: 'bungalow', traufe: 4.5 }),
    F = GBBAU.build('anbau-wintergarten', {}),
    glas = B => B.list.filter(e => /Verglasung/.test(e.bez)).reduce((n, e) => n + e.m2, 0);
  assert.ok(glas(W) < glas(F) - W.o.w * 1.0, 'less glass at a house ' + glas(W) + ' ' + glas(F));
});

test('(V20y, passung) a room under eaves: flatter first (5° at least), then lower – down to 1.95 m at the front; never through the roof: below that it stands free', () => {
  for (const T of RAEUME)
    for (const traufe of [4, 3.2, 3.0, 2.9, 2.8, 2.7, 2.6, 2.4, 2.0])
      for (const aufz of [0, traufe + 0.26]) {
        const B = GBBAU.build(T.id, { an: 'washhouse', traufe, aufz }),
          a = B.facts.anbau,
          frei = GBBAU.build(T.id, {}),
          tag = T.id + ' traufe ' + traufe + ' aufz ' + aufz + ': ' + JSON.stringify(a) + ' ';
        // nothing is ever built higher than the eaves at the wall, nothing of the house's roof is cut
        assert.ok(!a.ueber && !a.kehle && !B.list.some(e => /Kehlrinne/.test(e.bez)), tag + 'no valley gutter');
        if (a.form === 'frei') {
          // a plan that says nothing of the form: four walls of its own, as wished – and under the eaves it would have been too low
          assert.ok(!a.flacher && !a.tiefer && near(a.licht, B.o.h, 0.006) && near(a.neig, B.o.neig, 0.06), tag + 'as wished');
          assert.ok(GBPASSREIN.unterDach(T, B.o, traufe).h < 1.95, tag + 'did not fit');
          assert.ok(!B.list.some(e => /Wandanschlussblech|Schwerlastanker|Fugendichtband/.test(e.bez)) && B.list.filter(e => e.bez === 'Traufbrett').reduce((n, e) => n + e.n, 0) === 2, tag + 'nothing of a wall');
        } else {
          assert.equal(a.form, 'pult', tag);
          assert.ok(hoechst(B, 'dach_') <= traufe + 1e-6, tag + 'roof ' + hoechst(B, 'dach_'));
          assert.ok(a.licht >= 1.95 - 0.021 && a.neig >= 5 - 1e-6 && a.neig <= B.o.neig + 1e-6, tag + 'height and pitch');
          if (traufe >= hoechst(frei, 'dach_')) assert.ok(!a.flacher && !a.tiefer, tag + 'unchanged');
          if (a.tiefer) assert.ok(near(a.neig, 5, 0.06) && a.flacher, tag + 'lowered only at 5°');
          if (a.flacher || a.tiefer) assert.ok(near(hoechst(B, 'dach_'), traufe, 0.02), tag + 'right under the eaves');
          // the door fits under the front wall's plate
          assert.ok(B.doors.every(d => d.z1 - d.z0 >= 1.8 && d.z1 <= 0.247 + a.licht), tag + 'door');
        }
      }
  // both happen; a heavy covering counts with its real build-up (tiles, a green roof)
  const art = (tr, o) => GBBAU.build('anbau-raum', Object.assign({ an: 'washhouse', traufe: tr, aufz: tr + 0.26 }, o));
  assert.ok(art(4).facts.anbau.form === 'pult' && !art(4).facts.anbau.flacher && art(2.75).facts.anbau.flacher && art(2.0).facts.anbau.form === 'frei');
  for (const deck of ['ziegel', 'gruen', 'well']) assert.ok(hoechst(art(3, { deck }), 'dach_') <= 3 + 1e-6, deck + ' ' + hoechst(art(3, { deck }), 'dach_'));
});

test('(V20y) the adviser: a room at its house is no overlap, says how it was fitted – and, unlike a canopy, may not stand on the path', () => {
  const site = { boundary: [[-30, -30], [30, -30], [30, 30], [-30, 30]], buildings: [{ key: 'bungalow', name: 'Bungalow', g: 'm', gen: 'des Bungalows', foot: [[0, 0], [6, 0], [6, 4], [0, 4]] }], paths: [[[-8, -1.4], [12, -1.4]]], trees: [] },
    rat = (typ, o, paths = site.paths) => GBREGELN.check([{ id: 1, typ, x: 3, y: -1.2, az: 270, o, B: GBBAU.build(typ, o) }], Object.assign({}, site, { paths }), {}),
    ks = L => L.map(e => e.k);
  const an = rat('anbau-raum', { an: 'bungalow', traufe: 4.5 }),
    passt = rat('anbau-raum', { an: 'bungalow', traufe: 2.75, giebel: true }),
    davor = rat('anbau-raum', { an: 'bungalow', form: 'frei', fuge: 0.83, warum: 'hoehe' }),
    wunsch = rat('anbau-raum', { an: 'bungalow', form: 'frei', formw: 'frei', fuge: 0.83, warum: 'hoehe' }),
    frei = rat('anbau-raum', {});
  for (const L of [an, passt, davor]) assert.ok(!ks(L).some(k => k === 'ueber-bungalow' || k === 'nah-bungalow'), ks(L).join());
  assert.ok(ks(frei).includes('ueber-bungalow') && ks(frei).includes('anbau-frei'));
  assert.ok(!ks(an).some(k => /^anbau-/.test(k)), ks(an).join());
  assert.ok(ks(passt).includes('anbau-passt') && /Wandhöhe vorn/.test(passt.find(e => e.k === 'anbau-passt').text));
  // (passung: one sentence says what was fitted and why, and names the other way)
  assert.ok(/Giebelseite/.test(passt.find(e => e.k === 'anbau-passt').grund));
  const u = davor.find(e => e.k === 'anbau-davor'),
    w = wunsch.find(e => e.k === 'anbau-davor');
  assert.ok(u && /0,83 m vor dem Bungalow/.test(u.text) && /zu niedrig/.test(u.text) && /nichts wird abgeschnitten/.test(u.grund), JSON.stringify(u));
  assert.ok(w && !/zu niedrig/.test(w.text), JSON.stringify(w));
  // a path along the wall: a canopy may stand over it, a room not – but the path that leads to the wall ends at the room's door then
  assert.ok(ks(an).includes('weg'), ks(an).join());
  assert.ok(!ks(rat('anbau-raum', { an: 'bungalow', traufe: 4.5 }, [[[3, -8], [3, -0.2]]])).includes('weg'));
  assert.ok(ks(rat('anbau-raum', {}, [[[3, -8], [3, -0.2]]])).includes('weg'), 'a free one stands on it');
  assert.ok(!ks(rat('anbau-vordach', { an: 'bungalow', traufe: 2.9 })).includes('weg'));
});
