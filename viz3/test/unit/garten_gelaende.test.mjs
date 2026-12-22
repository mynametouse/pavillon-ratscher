// echt-bauen, Thema „gelaende“: walls, terraces, steps, mounds, a sunken seat, boulders (gbau/gb_gelaende.js) and the work plans of what is dug,
// laid and filled (gbau/gb_gelaende_werk.js) – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBGEL } from '../../src/gbau/gb_gelaende.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { GBMULDE } from '../../src/gbau/gb_mulde.js';
import { GBGELWERK } from '../../src/gbau/gb_gelaende_werk.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBAUFBAU } from '../../src/gbau/gb_aufbau.js';
import { GBPROJ } from '../../src/gbau/gb_projekte.js';
import { GBWGPLAN } from '../../src/gbau/gb_wg_plan.js';

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const TYPEN = GBKAT.TYPEN.filter(T => T.gel);
// every choice of a type once with the others at their defaults, small, usual and large, and a mix
function varianten(T) {
  const out = [{}, { w: T.lim.w[0], d: T.lim.d[0], h: T.lim.h[0] }, { w: T.lim.w[1], d: T.lim.d[1], h: T.lim.h[1] }];
  for (const e of T.wahl || [])
    for (const q of e.opt) {
      out.push({ [e.k]: q.id });
      out.push({ [e.k]: q.id, w: T.lim.w[1], d: T.lim.d[1], h: T.lim.h[1] });
      out.push({ [e.k]: q.id, h: T.lim.h[0] });
    }
  // all pairs of two choices
  const W = T.wahl || [];
  for (let i = 0; i < W.length; i++)
    for (let j = i + 1; j < W.length; j++)
      for (const a of W[i].opt)
        for (const b of W[j].opt) out.push({ [W[i].k]: a.id, [W[j].k]: b.id, h: (T.lim.h[0] + T.lim.h[1]) / 2 });
  return out;
}
const dreiecke = B => {
  let n = 0;
  for (const p of B.parts)
    n +=
      p.t === 'stein'
        ? GBGEL.netz(p).n
        : p.t === 'box'
          ? 12
          : p.t === 'prism'
            ? p.poly.length * 4 - 4
            : p.t === 'pipe'
              ? (p.seg || 12) * (p.scheibe ? 1 : p.cap ? 4 : 2)
              : p.t === 'ball'
                ? 20 * 4 ** (p.det ?? 1)
                : p.t === 'plane'
                  ? 2 * Math.ceil((p.a[1] - p.a[0]) / p.cell) * Math.ceil((p.a[3] - p.a[2]) / p.cell)
                  : 4;
  return n;
};

test('the catalogue: a group of its own, choices with names, limits kept, nonsense dropped, the same thing twice is the same', () => {
  assert.ok(
    TYPEN.length >= 2 && TYPEN.every(T => T.gruppe === 'Gelände' && T.kind === 'klein' && !T.fl && T.text.length > 60)
  );
  for (const T of TYPEN) {
    for (const e of T.wahl || []) {
      assert.ok(
        e.name && e.opt.length >= 2 && e.opt.some(q => q.id === e.def) && T.def[e.k] === e.def,
        T.id + ' ' + e.k
      );
      for (const q of e.opt) assert.equal(GBKAT.opts(T.id, { [e.k]: q.id })[e.k], q.id, T.id + ' ' + q.id);
      assert.equal(GBKAT.opts(T.id, { [e.k]: 'gold' })[e.k], e.def, T.id + ': unknown choice');
    }
    const o = GBKAT.opts(T.id, { w: 99, d: 99, h: 99 });
    assert.ok(o.w <= T.lim.w[1] && o.d <= T.lim.d[1] && o.h <= T.lim.h[1], T.id);
    assert.deepEqual(GBBAU.build(T.id, {}).parts, GBBAU.build(T.id, {}).parts, T.id);
    // the sizes offered are what is built
    for (const [n, w, d, h] of T.gr) {
      const q = GBKAT.opts(T.id, { w, d, h });
      assert.deepEqual([q.w, q.d, q.h], [w, d, h || q.h], T.id + ' ' + n);
    }
  }
});

test('stones: closed, facing outwards, inside their box, their corners finite – and no wall beyond 27 000 triangles', () => {
  for (const T of TYPEN)
    for (const o of varianten(T)) {
      const B = GBBAU.build(T.id, o),
        tag = T.id + ' ' + JSON.stringify(o) + ': ';
      assert.ok(dreiecke(B) <= 27000, tag + dreiecke(B) + ' triangles');
      B.parts
        .filter(p => p.t === 'stein')
        .forEach((p, i) => {
          if (i % 7) return;
          const n = GBGEL.netz(p),
            [x0, x1, y0, y1, z0, z1] = p.a;
          assert.ok(
            n.pos.every(Number.isFinite) && n.nor.every(Number.isFinite) && n.uv.every(Number.isFinite),
            tag + 'finite'
          );
          assert.ok(x1 > x0 && y1 > y0 && z1 > z0, tag + 'box');
          let aussen = 0;
          for (let k = 0; k < n.pos.length; k += 9) {
            for (let q = 0; q < 9; q += 3) {
              const [x, z, y] = [n.pos[k + q], n.pos[k + q + 1], -n.pos[k + q + 2]];
              assert.ok(
                x >= x0 - 0.02 &&
                  x <= x1 + 0.02 &&
                  y >= y0 - 0.02 &&
                  y <= y1 + 0.02 &&
                  z >= z0 - 0.02 &&
                  z <= z1 + 0.02,
                tag + 'inside its box'
              );
            }
            // the triangle's own normal (counter-clockwise) looks the way its corners' normals do
            const a = n.pos.slice(k, k + 3),
              b = n.pos.slice(k + 3, k + 6),
              d = n.pos.slice(k + 6, k + 9),
              u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
              v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
              w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
              m = [0, 1, 2].map(q => n.nor[k + q] + n.nor[k + 3 + q] + n.nor[k + 6 + q]);
            if (w[0] * m[0] + w[1] * m[1] + w[2] * m[2] > -1e-9) aussen++;
            else assert.ok((k / 9) % (p.zu ? 6 : 5) !== 0, tag + 'a piece of the face is folded over');
          }
          assert.ok(aussen >= n.n * 0.8, tag + aussen + ' of ' + n.n + ' look outwards');
        });
    }
});

test('a dry wall as one builds it: courses, staggered joints, batter, head stones, coping – never higher than wished', () => {
  for (const h of [0.3, 0.45, 0.6, 0.8, 1])
    for (const w of [1, 2.7, 4, 8]) {
      const B = GBBAU.build('trockenmauer', { w, h }),
        g = B.extra.gel,
        tag = w + ' × ' + h + ': ';
      assert.ok(near(g.Z[g.n], h - GBGEL.MASS.DECK, 1e-9) && g.n >= 2, tag + 'courses up to the coping');
      assert.ok(near(B.o.d, g.T, 0.051) && g.T >= 0.35 + h / 4 - 0.051, tag + 'thickness');
      const vorn = B.parts.filter(p => p.t === 'stein' && p.ax === 'y' && p.a1 > p.a0);
      // upright joints: the ends of a stone keep away from the ends of the stones it lies on (both ends of the wall apart)
      // (a stone through two courses has its sides beside both: they are no crossing joints)
      let kreuz = 0,
        fugen = 0;
      const durch = vorn.filter(p => p.a[5] - p.a[4] > 0.2);
      for (let i = 1; i < g.n; i++) {
        const oben = vorn.filter(p => p.wk === 'lage' + i),
          unten = vorn.filter(p => p.wk === 'lage' + (i - 1));
        for (const p of oben) {
          const x = p.a[1];
          if (x > w / 2 - 0.5 || durch.some(q => Math.abs(q.a[0] - x) < 0.05 || Math.abs(q.a[1] - x) < 0.05)) continue;
          fugen++;
          if (unten.some(q => Math.abs(q.a[1] - x) < 0.05)) kreuz++;
        }
      }
      assert.ok(kreuz <= fugen * 0.03, tag + kreuz + ' of ' + fugen + ' joints run through two courses');
      // the face leans back: 10 cm a metre
      assert.ok(
        vorn.every(p => near(p.an, 0.1)),
        tag + 'batter'
      );
      // every course has a head stone at both ends
      for (let i = 0; i < g.n; i++)
        assert.equal(
          B.parts.filter(p => p.wk === 'lage' + i && p.ax === 'x' && p.t === 'stein').length,
          2,
          tag + 'head stones'
        );
      assert.ok(Math.max(...B.parts.map(p => GBGEL.huelle(p)[5])) <= h + 0.012, tag + 'height');
      assert.equal(B.cols.length, 1);
    }
});

test('a terrace: level walk surface at its height, steps of at most 18 cm, a bank one can walk up, the lawn cleared where it stands', () => {
  const T = GBKAT.typ('hangterrasse');
  for (const o of varianten(T)) {
    const B = GBBAU.build('hangterrasse', o),
      g = B.extra.gel,
      tag = JSON.stringify(o) + ': ',
      W = B.walks.map(w => w[4]).sort((a, b) => a - b);
    assert.ok(near(Math.max(...W), B.o.h), tag + 'the terrace carries at its height');
    if (B.o.treppe !== 'ohne') {
      assert.ok(g.s <= 0.18 + 1e-9 && g.a >= 0.3 && near(g.stufen * (B.o.h / g.stufen), B.o.h), tag + 'steps');
      // from the garden up: every surface of the steps at most 18 cm above the one before
      const st = B.walks
        .filter(w => w[3] > B.o.d / 2 + 0.05)
        .map(w => w[4])
        .sort((a, b) => a - b);
      assert.equal(st.length, g.stufen - 1, tag);
      // … and no gap on the way: from the lawn before the steps to the terrace, 2 cm by 2 cm
      const hoch = y => Math.max(0, ...B.walks.filter(w => g.xT >= w[0] && g.xT <= w[1] && y >= w[2] && y <= w[3]).map(w => w[4]));
      for (let y = B.o.d / 2 + B.foot.ver + 0.3; y > 0; y -= 0.02) assert.ok(Math.abs(hoch(y - 0.02) - hoch(y)) <= 0.1805, tag + 'a gap at ' + y.toFixed(2));
      [...st, B.o.h].reduce((v, z) => (assert.ok(z - v <= 0.1805, tag + 'a step of ' + (z - v)), z), 0);
      assert.ok(near(B.foot.ver, (g.stufen - 1) * g.a, 0.011), tag);
    } else assert.equal(B.foot.ver, 0, tag);
    if (g.bank) {
      const ba = B.walks
        .filter(w => w[3] <= g.yb + 0.02)
        .map(w => w[4])
        .sort((a, b) => a - b);
      [...ba, B.o.h].reduce((v, z) => (assert.ok(z - v <= 0.181, tag + 'the bank rises by ' + (z - v)), z), 0);
    }
    assert.ok(B.foot.bareL.length >= 1 && B.foot.bareL.every(r => r[1] > r[0] && r[3] > r[2]), tag + 'lawn');
    // nothing under the grass but the footings, nothing outside its place but a hand's width
    for (const p of B.parts) {
      const k = GBGEL.huelle(p);
      assert.ok(
        k[0] >= -B.o.w / 2 - 0.12 &&
          k[1] <= B.o.w / 2 + 0.12 &&
          k[2] >= -B.o.d / 2 - 0.13 &&
          k[3] <= B.o.d / 2 + B.foot.ver + 0.13,
        tag + p.m + ' ' + k.map(v => v.toFixed(2))
      );
    }
  }
});

test('work plans: the laws of the contract for every type and choice; the texts carry the numbers of this very thing', () => {
  const PLAENE = [
    ...TYPEN.map(T => [T.id, varianten(T)]),
    ...Object.keys(GBGELWERK.PLAENE)
      .filter(id => !GBKAT.typ(id).gel)
      .map(id => [id, null]),
  ];
  for (const [id, V] of PLAENE) {
    const T = GBKAT.typ(id);
    for (const o of V || [
      {},
      { w: T.lim.w[0], d: T.lim.d[0], h: T.lim.h[0] },
      { w: T.lim.w[1], d: T.lim.d[1], h: T.lim.h[1] },
      ...T.gr.map(([, w, d, h]) => ({ w, d, h })),
    ]) {
      const B = GBBAU.build(id, o),
        W = B.werk(),
        tag = id + ' ' + JSON.stringify(o) + ': ';
      assert.ok(W && W.v === 1 && W.typ === id && W.schritte.length >= 3 && W.annahmen.length >= 2, tag + 'a plan');
      assert.deepEqual(GBGELWERK.pruefe(W, B), [], tag);
      // … and the laws all plans share (gbau/gb_werk.js; areas have no phases there: their parts are counted above)
      assert.deepEqual(GBWERK.pruefe(B, W, { streng: false }).filter(t => !(T.fl && /Teile gesetzt/.test(t))), [], tag);
      for (const s of W.schritte) {
        for (const k of ['was', 'achten', 'fehler'])
          assert.ok(
            s[k].length > 20 && !/undefined|NaN|null|Infinity|\[object|  /.test(s[k]),
            tag + s.titel + ' ' + k + ': ' + s[k]
          );
        assert.ok(
          s.titel.length <= 44 && !/undefined|NaN/.test(s.titel + s.material.join() + s.werkzeug.join() + s.sicher),
          tag + s.titel + ' ' + s.material.join()
        );
        assert.ok(s.was.length <= 460, tag + s.titel + ': ' + s.was.length + ' characters');
        // the lead's law too: what is taken away is gone before the new piece is set
        assert.ok(s.leute >= 1 && s.leute <= 4 && s.minuten >= 5, tag + s.titel);
      }
      for (const t of W.teile)
        assert.ok(t.name && !/undefined|NaN/.test(t.name) && (t.kg == null || t.kg >= 0), tag + t.id + ' ' + t.name);
    }
  }
});

test('… and the laws as the winter garden’s test states them (taken away first, then set; the box of a whole piece)', () => {
  const kiste = GBWGPLAN.kiste,
    abstand = (a, b) => Math.max(a[0] - b[1], b[0] - a[1], a[2] - b[3], b[2] - a[3], a[4] - b[5], b[4] - a[5]);
  for (const id of Object.keys(GBGELWERK.PLAENE)) {
    const B = GBBAU.build(id, {}),
      W = B.werk(),
      T = new Map(W.teile.map(t => [t.id, t])),
      da = new Map();
    const box = L => {
      const q = L.filter(p => p.t !== 'plane' && p.t !== 'pflanze' && p.t !== 'huelle');
      return q.length ? kiste(q) : null;
    };
    for (const s of W.schritte) {
      for (const t of s.nimmt) assert.ok(da.delete(t), id + ' takes ' + t);
      const neu = s.setzt.map(t => T.get(t));
      for (const t of neu) {
        const k = box(t.p);
        if (k && k[4] > 0.03)
          assert.ok(
            [...da.values(), ...neu.filter(e => e !== t)].some(e => {
              const q = box(e.p);
              return q && abstand(k, q) <= 0.03;
            }),
            `${id} ${s.titel}: ${t.name} hangs in the air`
          );
        if (t.kg > 25 && t.lager !== 'schuett') assert.ok(s.leute >= 2, `${id} ${t.name} needs two`);
      }
      for (const t of neu) da.set(t.id, t);
    }
    // (what is drawn in one part and built in pieces – a deck in its boards – counts with its pieces)
    const eigene = new Set(B.parts),
      stuecke = W.teile.filter(t => !t.hilf).flatMap(t => t.p);
    assert.equal(stuecke.filter(p => eigene.has(p)).length, B.parts.length - W.geteilt.length, id);
    assert.equal(stuecke.length > B.parts.length, W.geteilt.length > 0, id + ': pieces only for what is split');
  }
});

test('soil adds up: what is dug, in wheelbarrows, and what a pond gives to a terrace', () => {
  assert.equal(GBGELWERK.karren(0.064), 1);
  assert.equal(GBGELWERK.karren(1), Math.ceil(1.25 / 0.08));
  const B = GBBAU.build('trockenmauer', { w: 4, h: 0.8 }),
    s = B.werk().schritte.find(q => /ausheben/.test(q.titel)),
    V = 4.2 * (B.extra.gel.T + 0.2) * 0.32;
  assert.ok(near(B.extra.gel.aushub, V, 0.011));
  assert.match(s.was, new RegExp(`etwa ${GBGELWERK.karren(B.extra.gel.aushub)} Schubkarren`));
});

test('list, cost, phases, hours: natural stone by the tonne, own timber counts as own, phases with names', () => {
  const S = (id, o) => GBLISTE.summe(GBBAU.build(id, o));
  const a = S('trockenmauer', { w: 4, h: 0.5 }),
    b = S('trockenmauer', { w: 4, h: 1 });
  assert.ok(a.alles > 200 && a.alles < 1200 && b.alles > a.alles * 1.6, JSON.stringify([a.alles, b.alles]));
  const p = S('hangterrasse', { stuetz: 'palisaden' }),
    n = S('hangterrasse', {});
  assert.ok(p.eigen < p.alles * 0.8 && n.alles > 1200 && n.alles < 6000, JSON.stringify([p, n]));
  for (const T of TYPEN)
    for (const o of varianten(T)) {
      const P = GBAUFBAU.phasen(T.id, o);
      assert.ok(
        P.length >= 2 &&
          P.length <= 3 &&
          P.every(q => q.text.length >= 60 && q.text.length <= 430 && q.name.length <= 26),
        T.id + ' ' + JSON.stringify(P.map(q => [q.name, q.text.length]))
      );
      const h = GBPROJ.arbeit(GBBAU.build(T.id, o));
      assert.ok(h >= 1 && h < 1000, T.id + ' ' + JSON.stringify(o) + ' ' + h + ' h');
    }
});

test('the adviser: standing, draining, the edge, the boundary, the brook, soil from a pond; walls may meet', () => {
  const site = {
    boundary: [
      [-40, -40],
      [40, -40],
      [40, 40],
      [-40, 40],
    ],
    buildings: [],
    paths: [],
    brook: (x, y) => Math.abs(y - 60),
    wet: 6,
  };
  const it = (id, typ, x, y, o = {}, az = 270) => ({ id, typ, x, y, az, B: GBBAU.build(typ, o) }),
    ks = L => L.map(w => w.k);
  let W = GBREGELN.check([it(1, 'hangterrasse', 0, 0, { h: 0.6 })], site, {});
  assert.ok(
    ['auffuellung', 'draenage', 'absturz', 'stufen'].every(k => ks(W).includes(k)),
    ks(W).join()
  );
  assert.equal(W.find(w => w.k === 'absturz').lvl, 'hint');
  assert.ok(
    !ks(GBREGELN.check([it(1, 'hangterrasse', 0, 0, { h: 0.6, rand: 'gelaender' })], site, {})).includes('absturz')
  );
  assert.ok(!ks(GBREGELN.check([it(1, 'hangterrasse', 0, 0, { h: 0.4 })], site, {})).includes('absturz'));
  W = GBREGELN.check([it(1, 'hangterrasse', 0, 0), it(2, 'teich', 12, 0)], site, {});
  assert.match(W.find(w => w.k === 'aushub-passt').text, /Aushub vom Teich, etwa \d+,\d m³/);
  // two walls meet at a corner, a wall runs up to a terrace: no conflict; a hut on a wall is one
  W = GBREGELN.check(
    [it(1, 'trockenmauer', 0, 0), it(2, 'trockenmauer', 1.9, 1.9, {}, 0), it(3, 'hangterrasse', -3, -2)],
    site,
    {}
  );
  assert.ok(!ks(W).some(k => k.startsWith('ueber')), ks(W).join());
  W = GBREGELN.check([it(1, 'trockenmauer', 0, 0), it(2, 'laube', 0, 0)], site, {});
  assert.ok(ks(W).includes('ueber-2'));
  // at the boundary and at the brook
  W = GBREGELN.check([it(1, 'trockenmauer', 0, -39.6)], site, {});
  assert.ok(ks(W).includes('mauer-grenze'), ks(W).join());
  W = GBREGELN.check([it(1, 'hangterrasse', 0, 0)], Object.assign({}, site, { brook: (x, y) => Math.abs(y - 6) }), {});
  assert.ok(ks(W).includes('bach'), ks(W).join());
  for (const w of GBREGELN.check(
    TYPEN.map((T, i) => it(i + 1, T.id, -30 + i * 12, 0)),
    site,
    {}
  ))
    assert.ok(!/undefined|NaN/.test(w.text + w.grund), w.text);
});

test('a pond is dug in terraces: as deep as its width allows, no side steeper than 65 degrees, its litres are what the plan digs', () => {
  for (const [id, o] of [['teich', {}], ['teich', { w: 8, d: 5.5 }], ['teich-rund', { w: 1.6, d: 1.6 }], ['teich-lang', {}], ['teichfrei', {}]]) {
    const B = GBBAU.build(id, o),
      D = B.parts.filter(p => p.m === 'w_ufer').map(p => [p.c[0], p.c[1], p.r]),
      M = GBMULDE.teich(D),
      I = GBMULDE.inhalt(M, 0),
      tag = id + ' ' + JSON.stringify(o) + ': ';
    assert.equal(B.extra.teich, GBMULDE.liter(M), tag);
    assert.equal(B.extra.tief, M.tief, tag);
    assert.ok(M.tief >= 0.4 && M.tief <= 1.1 && I.raum > 0 && I.raum < I.flaeche * M.tief, tag + JSON.stringify(I));
    for (let i = 1; i < M.P.length; i++) assert.ok(M.P[i][0] > M.P[i - 1][0] && M.P[i][1] >= M.P[i - 1][1] && (M.P[i][1] - M.P[i - 1][1]) / (M.P[i][0] - M.P[i - 1][0]) < 2.15, tag + 'terrace ' + i);
    // the soil in the plan's words adds up to what is dug
    const erde = B.werk().schritte.slice(1, 3).map(s => +s.was.match(/([\d,]+) m³ Boden/)[1].replace(',', '.'));
    assert.ok(near(erde[0] + erde[1], I.raum, 0.11), tag + erde + ' for ' + I.raum);
  }
});

test('the picture of a basin: its opening as a net without folds; from straight above one sees the depth there, from the side the far wall', () => {
  const M = GBMULDE.bereit(Object.assign(GBMULDE.teich([[-0.5, 0, 1.4], [0.7, 0.2, 1.2]]), { stoff: 'erde' })),
    N = GBMULDE.netz(M.D),
    I = GBMULDE.inhalt(M, 0);
  let A = 0;
  for (let i = 0; i < N.tri.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => [N.pos[N.tri[i + k] * 2], N.pos[N.tri[i + k] * 2 + 1]]),
      f = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    assert.ok(f > -1e-9, 'counter-clockwise');
    A += f;
  }
  assert.ok(near(A, I.flaeche, I.flaeche * 0.02), A + ' for ' + I.flaeche);
  const T = [0, 0, 0, 0];
  GBMULDE.treffer(M, M.tief, [-0.5, 0, 9], 9, -0.5, 0, T);
  assert.ok(near(T[2], M.tief, 0.03) && T[3] === 0, 'the bottom under the eye: ' + T);
  // from low on the left: through a point near the left edge one sees a place further to the right and deeper down
  GBMULDE.treffer(M, M.tief, [-6, 0, 2], 2, -1.2, 0, T);
  assert.ok(T[0] > -1.2 && T[2] > 0.2 && T[2] <= M.tief + 0.05, 'the far side: ' + T);
  // water stops the look
  GBMULDE.treffer(Object.assign({}, M, { wasser: 0.3 }), M.tief, [-0.5, 0, 9], 9, -0.5, 0, T);
  assert.deepEqual([+T[2].toFixed(2), T[3]], [0.3, 1]);
  const f = GBMULDE.farbe(M, M.tief, T, [-0.5, 0, 9], 9, -0.5, 0, [0, 0, 0]);
  assert.ok(f.every(v => v > 0 && v < 1), f.join());
});
