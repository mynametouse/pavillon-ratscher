// natur-bach: the banks of the brook – the catalogue's types, what they are built of, where they take their place, list, adviser, the picture of
// the plants. Pure: gbau/gb_mehr_bach.js, gb_bachufer.js, gb_bachufer_bild.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBUFER } from '../../src/gbau/gb_bachufer.js';
import { GBUFERBILD } from '../../src/gbau/gb_bachufer_bild.js';
import { GBMEHR } from '../../src/gbau/gb_mehr.js';
import { GBBACHRAND } from '../../src/gbau/gb_bachrand.js';

const TYPEN = GBKAT.TYPEN.filter(T => T.ufer);
const varianten = T => {
  const L = T.gr.map(g => ({ w: g[1], d: g[2] }));
  for (const e of T.wahl) for (const q of e.opt) L.push({ [e.k]: q.id });
  return L;
};
const site = {
  boundary: [
    [-40, -40],
    [40, -40],
    [40, 40],
    [-40, 40],
  ],
  buildings: [],
  brook: () => 0.6,
};

test('the catalogue: every type of the bank with a name, a text, sizes inside its limits, a place at the brook', () => {
  assert.ok(TYPEN.length >= 2);
  for (const T of TYPEN) {
    assert.match(T.id, /^ufer-[a-z]+$/);
    assert.ok(T.fl && T.kind === 'klein' && T.gruppe === 'Am Bach' && T.text.length > 60, T.id);
    assert.ok(!/§|EUR|Setup|Style/.test(T.text), T.id + ': plain German');
    for (const g of T.gr)
      assert.ok(
        g[1] >= T.lim.w[0] && g[1] <= T.lim.w[1] && g[2] >= T.lim.d[0] && g[2] <= T.lim.d[1],
        T.id + ' ' + g[0]
      );
  }
});

test('every type in every variant: finite triangles, colours the light can have, nothing over the middle of the water, the same every time', () => {
  for (const T of TYPEN)
    for (const o of varianten(T)) {
      const B = GBBAU.build(T.id, o),
        was = T.id + ' ' + JSON.stringify(o),
        yB = GBUFER.mitteVon(T, B.o) + 0;
      assert.ok(B.parts.length > 3 && B.foot.drape && B.list.length > 1, was);
      let tris = 0;
      for (const p of B.parts) {
        if (!p.u) continue;
        const n = GBUFER.netz(p);
        tris += n.n;
        assert.equal(n.pos.length, n.nor.length, was);
        assert.equal((n.pos.length / 3) * 4, n.col.length, was);
        assert.equal((n.pos.length / 3) * 2, n.fuss.length, was);
        for (const v of n.pos)
          if (!Number.isFinite(v) || Math.abs(v) > 12) assert.fail(`${was} ${p.u.art || p.u.f}: ${v}`);
        for (const v of n.col) if (!(v >= 0 && v <= 2)) assert.fail(`${was} ${p.u.art || p.u.f}: colour ${v}`);
        // (a bridge, stepping stones, a step lie across the water; what stands at the bank keeps out of its middle)
        if (!T.ufer.quer && p.m === 'u_stein')
          for (let i = 0; i < n.pos.length; i += 3)
            if (-n.pos[i + 2] > yB) assert.fail(`${was}: a stone over the middle of the water`);
      }
      assert.ok(tris > 300 && tris < 34000, `${was}: ${tris} triangles`);
      const C = GBBAU.build(T.id, o);
      assert.deepEqual(JSON.stringify(C.parts), JSON.stringify(B.parts), was + ' twice the same');
    }
});

test('the list: every row has a price, the whole is of a sensible size', () => {
  for (const T of TYPEN) {
    const B = GBBAU.build(T.id, {}),
      R = GBLISTE.rows(B);
    for (const r of [...R.holz, ...R.fl]) assert.ok(GBLISTE.preis(r, B.o)[0] > 0, `${T.id}: ${r.bez}`);
    const S = GBLISTE.summe(B);
    assert.ok(S.alles >= 20 && S.alles < 6000, `${T.id}: ${S.alles} €`);
    assert.ok(!/undefined|NaN/.test(GBLISTE.text([{ B }])), T.id);
  }
});

test('the adviser: the bed stays free, sources only those of the garden, no word for what stands on its place', () => {
  for (const T of TYPEN) {
    const W = GBREGELN.check([{ id: 1, typ: T.id, x: 0, y: 0, az: 90, B: GBBAU.build(T.id, {}) }], site, {
      plants: [],
    }).filter(w => /^ufer/.test(w.k));
    assert.ok(W.length >= 1, T.id);
    for (const w of W) {
      assert.ok(w.text.length > 20 && w.grund.length > 60, T.id + ' ' + w.k);
      for (const p of (w.text + w.grund).match(/§ ?\d+/g) || [])
        assert.ok(['§ 38', '§ 29', '§ 36'].includes(p.replace('§', '§ ').replace('  ', ' ')), T.id + ' ' + p);
    }
    assert.ok(!W.some(w => w.k === 'ufer-weg'), T.id);
  }
});

test('the place at the brook: middle, front and turn from the brook, clear of the crossings, the same when asked again', () => {
  // a brook running east to west along y = 20, the garden south of it; the crossing at t = 30 … 32
  const N = [0, -1],
    U = [1, 0],
    WT = 2.6;
  globalThis.window = globalThis.window || globalThis;
  const vor = globalThis.STREAM;
  window.STREAM = {
    U,
    N,
    WT,
    WB: 0.28,
    D: 0.8,
    WZ: -0.65,
    WW: 0.52,
    TB: 31,
    TE: 86,
    tLim: [-20, 86],
    QUER: [[30, 32]],
    GARTEN: [
      [5, 18],
      [45, 18],
      [45, -30],
      [5, -30],
    ],
    kD: () => 1,
    cOff: t => 6 + 0.3 * Math.sin(t / 7),
    loc: (x, y) => [x, 26 - y],
    wpt: (t, o) => [t, 26 - o],
    across(x, y) {
      const [t, o] = this.loc(x, y);
      return o - this.cOff(t);
    },
  };
  try {
    for (const T of TYPEN) {
      const o = GBKAT.opts(T.id, {}),
        a = GBUFER.mitteVon(T, o);
      for (const [x, y] of [
        [12, 17],
        [25, 15.5],
        [29.5, 18],
        [33, 16.5],
        [44, 17],
      ]) {
        const r = GBUFER.ort(T, o, x, y);
        if (!r) {
          assert.ok(T.ufer.weit != null, T.id);
          continue;
        }
        assert.ok(Math.abs(STREAM.across(r.x, r.y) - a) < 0.03, `${T.id}: ${STREAM.across(r.x, r.y)} statt ${a}`);
        // its front (az − 90°) looks to the water: north
        const f = ((r.az - 90) * Math.PI) / 180;
        assert.ok(Math.cos(f) > 0.99, T.id + ' ' + r.az);
        const [t] = STREAM.loc(r.x, r.y),
          h = (T.ufer.quer === 'laengs' ? o.d : o.w) / 2;
        if (o.w < 13) assert.ok(t + h < 30 - 0.2 || t - h > 32 + 0.2, `${T.id} at ${t}: in the crossing`);
        const q = GBUFER.ort(T, o, r.x, r.y);
        assert.ok(
          Math.hypot(q.x - r.x, q.y - r.y) < 0.01 && Math.abs(q.az - r.az) < 0.11,
          T.id + ': stays where it stands'
        );
      }
      assert.ok(
        T.ufer.weit == null || GBUFER.ort(T, o, 20, -10) === null,
        T.id + ': far from the brook it stays where it is set'
      );
    }
  } finally {
    if (vor) window.STREAM = vor;
    else delete window.STREAM;
  }
});

test('the picture of the plants: every cell painted, clear round the plant, the gravel without a hole', () => {
  const B = GBUFERBILD.male(),
    a = (x, y) => B.data[(y * B.w + x) * 4 + 3];
  assert.equal(B.w, 512);
  for (const [n, [x, y, w, h]] of Object.entries(GBUFERBILD.Z)) {
    let voll = 0;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (a(i, j) > 128) voll++;
    const q = voll / (w * h);
    assert.ok(q > 0.05, `${n}: ${q.toFixed(3)}`);
    if (!/^(halm|schwert|roehre|stroh|schild|holz|geflecht)/.test(n))
      assert.ok(q < 0.9, `${n}: ${q.toFixed(3)} is no plant but a board`);
  }
  // no two cells share a point
  const L = Object.values(GBUFERBILD.Z);
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length; j++) {
      const [a0, b0, c0, d0] = L[i],
        [a1, b1, c1, d1] = L[j];
      assert.ok(a0 + c0 <= a1 || a1 + c1 <= a0 || b0 + d0 <= b1 || b1 + d1 <= b0, `cells ${i} and ${j}`);
    }
  const K = GBUFERBILD.kies();
  assert.equal(K.w * K.h * 4, K.data.length);
  for (let i = 3; i < K.data.length; i += 4) if (K.data[i] !== 255) assert.fail('a hole in the gravel');
});

test("the brook's own edge: stones, grass and roots on both sides, uneven, clear of what is built and planned, the same every time", () => {
  const o = {
      S: { ufer: () => 0.52, WW: 0.52 },
      t0: 0,
      t1: 12,
      frei: (t, sd) => !(t > 4 && t < 7) && !(sd > 0 && t > 9 && t < 10),
      baeume: [
        [2, 1.8],
        [5.5, 2], // stands where something is built
        [8.4, -1.6],
      ],
      ort: (t, a) => [t - 6, -a],
    },
    P = GBBACHRAND.stueck(o);
  assert.ok(P.length > 60, String(P.length));
  let tris = 0;
  const arten = new Set();
  for (const p of P) {
    const n = GBUFER.netz(p);
    tris += n.n;
    for (const v of n.pos) if (!Number.isFinite(v)) assert.fail(p.u.art || p.u.f);
    arten.add(p.u.art || p.u.f);
    if (p.u.f === 'pflanze' || p.u.f === 'fels') {
      const t = p.c[0] + 6;
      assert.ok(!(t > 4.2 && t < 6.8), `${p.u.art || p.u.f} at ${t}: something is built there`);
      assert.ok(!(p.c[1] < 0 && t > 9.2 && t < 9.8), `${p.u.art || p.u.f} at ${t}: something is planned there`);
    }
  }
  assert.ok(tris > 5000 && tris < 20000, tris + ' triangles in 12 m');
  for (const a of ['fels', 'randgras', 'kiesel', 'rohr', 'moos'])
    assert.ok(arten.has(a), a + ' is missing: ' + [...arten]);
  assert.equal(P.filter(p => p.u.f === 'rohr').length >= 6, true, 'roots of the two free trees');
  assert.deepEqual(JSON.stringify(GBBACHRAND.stueck(o)), JSON.stringify(P));
});

test('ready-made corners at the brook: known things side by side, each at its own distance from the water, inside the length the corner asks for', () => {
  const G = GBMEHR.gruppen.filter(V => V.ufer);
  assert.ok(G.length >= 4);
  for (const V of G) {
    assert.equal(GBKAT.vorlage(V.id), V);
    assert.ok(V.name.length > 5 && V.text.length > 50 && !/§|EUR/.test(V.text), V.id);
    let vor = -1e9;
    const R = V.items.map(([typ, x, y, daz, o]) => {
      const T = GBKAT.typ(typ),
        f = GBKAT.opts(typ, o);
      assert.ok(T && T.ufer, V.id + ' ' + typ);
      assert.equal(daz, 0);
      for (const k of Object.keys(o)) assert.equal(f[k], o[k], `${V.id} ${typ}.${k}: inside its limits`);
      assert.ok(Math.abs(2 - y - GBUFER.mitteVon(T, f)) < 1e-9, `${V.id} ${typ}: ${2 - y} from the middle`);
      return [x - f.w / 2, x + f.w / 2, typ];
    });
    for (const [a, b, typ] of R) {
      // (they may touch: grass runs into grass)
      assert.ok(a > vor - 0.25, `${V.id}: ${typ} begins at ${a}, the one before ends at ${vor}`);
      vor = b;
    }
    const breit = Math.max(R[R.length - 1][1], -R[0][0]) * 2;
    assert.ok(
      breit <= V.ufer.breit + 0.45 && breit > V.ufer.breit - 1.2,
      `${V.id}: ${breit} m long, asks for ${V.ufer.breit}`
    );
    assert.ok(V.ufer.breit <= 8.6, V.id + ' fits between the crossings');
  }
});
