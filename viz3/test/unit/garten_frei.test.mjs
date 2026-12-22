// echt-bauen baukasten: building freely from real parts (gbau/gb_frei*.js) – how parts touch, the rough calculation against numbers worked
// out by hand, what is found and repaired, the plan for the crew (laws of docs/plans/auftraege/echt-bauen.md). Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBAUFBAU } from '../../src/gbau/gb_aufbau.js';
import { GBFREI as F } from '../../src/gbau/gb_frei.js';
import { GBFREISTATIK as S } from '../../src/gbau/gb_frei_statik.js';
import { GBFREIHILF as H } from '../../src/gbau/gb_frei_hilf.js';
import { GBFREIWERK as W } from '../../src/gbau/gb_frei_werk.js';
import { GBFREIBSP as E } from '../../src/gbau/gb_frei_beispiele.js';

const nah = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)), `${m || ''} ${a} ≠ ${b}`);
const fu = (x, y, o = {}) => Object.assign({ k: 'fundament', a: [x, y, -0.8], b: [x, y, 0.06] }, o),
  po = (x, y, h = 2.2, q = [10, 10]) => ({ k: 'pfosten', a: [x, y, 0.06], b: [x, y, h], q }),
  ba = (a, b, q = [8, 16]) => ({ k: 'balken', a, b, q });
// a table: four posts 3 × 2 m, two beams, joists every 60 cm, a deck; o.streben: braces both ways
function tisch(o = {}) {
  const L = [],
    js = o.lager || [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5];
  for (const x of [-1.5, 1.5]) for (const y of [-1, 1]) L.push(fu(x, y), po(x, y, 2.2, o.pfosten));
  for (const y of [-1, 1]) L.push(ba([-1.6, y, 2.28], [1.6, y, 2.28]));
  for (const x of js) L.push(ba([x, -1.05, 2.42], [x, 1.05, 2.42], [6, 12]));
  L.push({ k: 'dielen', a: [-1.6, 0, 2.494], b: [1.6, 0, 2.494], q: [210, 2.8] });
  if (o.streben) {
    for (const y of [-1, 1])
      for (const s of [-1, 1]) L.push({ k: 'strebe', a: [s * 1.45, y, 1.6], b: [s * 0.85, y, 2.2] });
    for (const x of [-1.5, 1.5])
      for (const s of [-1, 1]) L.push({ k: 'strebe', a: [x, s * 0.95, 1.6], b: [x, s * 0.19, 2.36] });
  }
  return F.norm(L);
}
const arten = P => new Set([...P.gesamt.map(g => g.k), ...[...P.teile.values()].flatMap(e => e.L.map(m => m.k))]);

test('the list is checked: only known kinds, sizes inside their limits, every part an id of its own, twice cleaned is the same', () => {
  const L = F.norm([
    { k: 'balken', a: [0, 0, 1], b: [3, 0, 1], q: [8, 16], i: 4 },
    { k: 'balken', a: [0, 1, 1], b: [3, 1, 1], q: [999, -3], i: 4, r: 725 },
    { k: 'rakete', a: [0, 0, 0], b: [0, 0, 1] },
    { k: 'pfosten', a: [0, 0, 'x'], b: [0, 0, 1] },
    { k: 'pfosten', a: [0, 0, 0], b: [0, 0, 0.001] },
    { k: 'glas', a: [0, 0, 1], b: [1, 0, 1], v: 'plexi' },
    { k: 'rund', a: [0, 0, 0], b: [0, 0, 2], q: [12, 5] },
    { k: 'haengesteg', a: [0, 0, 1], b: [6, 0, 1] },
    null,
  ]);
  assert.equal(L.length, 5);
  assert.equal(new Set(L.map(p => p.i)).size, 5);
  assert.equal(L[0].i, 4);
  assert.deepEqual(L[1].q, [120, 0.4]);
  assert.equal(L[1].r, 5);
  assert.equal(L[2].v, 'vsg');
  assert.deepEqual(L[3].q, [12, 12]);
  assert.ok(Math.abs(L[4].s - 0.6) < 1e-9, 'a hanging walkway hangs a tenth of its length');
  assert.deepEqual(F.norm(JSON.parse(JSON.stringify(L))), L);
  assert.equal(F.norm(Array.from({ length: 900 }, () => fu(0, 0))).length, F.MAX);
});

test('touching: a beam lies on a post with the patch both share, screwed at a side, a brace with its end; a finger of air is no contact', () => {
  const L = F.norm([po(0, 0, 2.2), ba([-0.5, 0, 2.28], [2, 0, 2.28])]),
    K = F.kontakte(L);
  assert.equal(K.K.length, 1);
  const e = K.K[0];
  assert.ok(Math.abs(Math.abs(e.n[2]) - 1) < 1e-9 && Math.abs(e.tief) < 1e-6);
  nah(Math.min(e.a, e.b), 0.08, 0.02, 'as wide as the beam');
  nah(Math.max(e.a, e.b), 0.1, 0.02, 'as long as the post is deep');
  nah(e.c[2], 2.2, 0.001);
  const luft = F.norm([po(0, 0, 2.17), ba([-0.5, 0, 2.28], [2, 0, 2.28])]);
  assert.equal(F.kontakte(luft).K.length, 0);
  const seite = F.kontakte(F.norm([po(0, 0, 2.2), ba([-0.5, 0.09, 1.5], [2, 0.09, 1.5])])).K;
  assert.equal(seite.length, 1);
  assert.ok(Math.abs(Math.abs(seite[0].n[1]) - 1) < 1e-9);
  // a brace whose ends lie on the post's side and the beam's underside touches both; it is cut to them
  const T = F.norm([
      po(0, 0, 2.2),
      ba([-0.5, 0, 2.28], [2, 0, 2.28]),
      { k: 'strebe', a: [0.05, 0, 1.6], b: [0.65, 0, 2.2] },
    ]),
    KT = F.kontakte(T);
  assert.equal(KT.an.get(3).length, 2);
  const kit = GBBAU.build('frei', { teile: T }).parts.find(p => p.f === 3);
  assert.equal(kit.t, 'prism');
  const [x0, z1] = [Math.min(...kit.poly.map(q => q[0])), Math.max(...kit.poly.map(q => q[1]))];
  nah(x0, 0.05, 0.001, 'cut plumb at the post');
  nah(z1, 2.2, 0.001, 'cut level under the beam');
});

test('the solver against the formulas of the textbook: span, cantilever, two spans, a triangle of bars', () => {
  const NF = S.FALL.length,
    R = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
    [X, Y, Z] = R,
    leer = () => new Float64Array(3 * NF),
    s = S.schnitt(F.neu('balken', [0, 0, 0], [3, 0, 0])),
    EI = (11e6 * 0.08 * 0.16 ** 3) / 12,
    halt = (T, n, k, r = []) =>
      T.feder(
        n,
        [0, 0, 0],
        -1,
        null,
        k.map(d => [d, 1e9]),
        r.map(d => [d, 1e9]),
        {}
      ),
    last = () => {
      const q = leer();
      q[2] = -1; // 1 kN/m downwards, own-weight case
      return q;
    };
  nah(s.Ev, EI, 1e-9);
  const feld = (T, L, n, t0 = 0) => {
    const N = [];
    for (let i = 0; i <= n; i++) N.push(T.knoten(1, t0 + (L * i) / n, [t0 + (L * i) / n, 0, 0]));
    for (let i = 0; i < n; i++) T.stab(N[i], N[i + 1], R, Object.assign({}, s, { q: last() }));
    return N;
  };
  {
    const T = S.fachwerk(),
      L = 3,
      N = feld(T, L, 4);
    halt(T, N[0], [X, Y, Z], [X]);
    halt(T, N[4], [Y, Z]);
    const E1 = T.rechne();
    nah(-E1.X[0][6 * N[2] + 2], (5 * L ** 4) / (384 * EI), 1e-4, 'sag of a span');
    nah(Math.abs(T.EL[1].p[10]), (L * L) / 8, 1e-6, 'q l² / 8');
    nah(T.FE[0].P[2], L / 2, 1e-6, 'q l / 2');
  }
  {
    const T = S.fachwerk(),
      L = 2,
      a = T.knoten(1, 0, [0, 0, 0]),
      b = T.knoten(1, L, [L, 0, 0]),
      f = leer();
    T.stab(a, b, R, Object.assign({}, s, { q: leer() }));
    halt(T, a, [X, Y, Z], [X, Y, Z]);
    f[2] = -1;
    T.LA.push({ a: b, r: [0, 0, 0], F: f });
    const E1 = T.rechne();
    nah(-E1.X[0][6 * b + 2], L ** 3 / (3 * EI), 1e-4, 'P l³ / 3EI');
    nah(Math.abs(T.EL[0].p[4]), L, 1e-6, 'P l');
  }
  {
    const T = S.fachwerk(),
      L = 3,
      N = feld(T, 2 * L, 8);
    halt(T, N[0], [X, Y, Z], [X]);
    halt(T, N[4], [Y, Z]);
    halt(T, N[8], [Y, Z]);
    T.rechne();
    nah(T.FE[1].P[2], 1.25 * L, 1e-4, 'the middle one of three supports takes 1.25 q l');
    nah(Math.abs(T.EL[4].p[4]), (L * L) / 8, 1e-4, 'moment over it');
  }
  {
    const T = S.fachwerk(),
      P = [
        [0, 0, 0],
        [2, 0, 0],
        [1, 0, 1],
      ],
      N = P.map((p, i) => T.knoten(i + 1, 0, p)),
      zug = (i, j) => {
        const r = F.rahmen({ a: P[i], b: P[j] });
        T.stab(N[i], N[j], [r.u, r.v, r.w], Object.assign({}, s, { Ev: 1e-3, Ew: 1e-3, GJ: 1e-3, q: leer() }));
      },
      f = leer();
    zug(0, 2);
    zug(1, 2);
    zug(0, 1);
    halt(T, N[0], [X, Y, Z], [X, Z]);
    halt(T, N[1], [Y, Z], [X, Z]);
    halt(T, N[2], [Y]);
    f[2] = -10;
    T.LA.push({ a: N[2], r: [0, 0, 0], F: f });
    T.rechne();
    const Nk = T.EL.map(e => -e.p[0]);
    nah(Nk[0], -10 / Math.SQRT2, 1e-4, 'the rafters are pressed');
    nah(Nk[1], -10 / Math.SQRT2, 1e-4);
    nah(Nk[2], 5, 1e-4, 'the tie is pulled');
  }
});

test('buckling after EN 1995-1-1: the table for C24 (λ 50, 100, 150)', () => {
  // with β 0.2, fc 21, E05 7400: λrel = λ/π · √(fc/E05)
  nah(S.knickzahl(50, 1), 0.796, 0.01);
  nah(S.knickzahl(100, 1), 0.305, 0.01);
  nah(S.knickzahl(150, 1), 0.143, 0.01);
  assert.equal(S.knickzahl(5, 1), 1);
});

test('a beam worked out by hand: 3 m on two posts under a deck – moment, use, sag, load of the footings', () => {
  // one deck 3.2 × 1 m on two beams 8 × 16 at y ±0.45, each on posts at x ±1.5 (3 m apart, 10 cm beyond)
  const L = [];
  for (const x of [-1.5, 1.5]) for (const y of [-0.45, 0.45]) L.push(fu(x, y), po(x, y, 1));
  for (const y of [-0.45, 0.45]) L.push(ba([-1.6, y, 1.08], [1.6, y, 1.08]));
  L.push({ k: 'dielen', a: [0, -0.5, 1.18], b: [0, 0.5, 1.18], q: [320, 4] });
  const N = F.norm(L),
    P = S.pruefe(N),
    e = P.teile.get(9);
  // per beam: half the deck. people 2.0 · 0.5 = 1.0 kN/m; own weight: boards 0.04 · 500 kg/m³ · 0.5 m, the beam 0.08 · 0.16 · 500
  const g = (0.04 * 500 * 0.5 + 0.08 * 0.16 * 500) * 0.00981,
    q = 1.0,
    l = 3,
    M = ((1.35 * g + 1.5 * q) * l * l) / 8 - ((1.35 * g + 1.5 * q) * 0.1 * 0.1) / 2,
    sig = M / ((0.08 * 0.16 * 0.16) / 6) / 1000, // N/mm²
    fd = (0.65 * 24) / 1.3;
  nah(e.last, sig / fd, 0.06, 'use of the beam (the joints hold it a little)');
  const w = ((5 * (g + q) * l ** 4) / (384 * 11e6 * ((0.08 * 0.16 ** 3) / 12))) * 1000;
  assert.ok(e.durch.mm > 0.75 * w && e.durch.mm < 1.02 * w, `sag ${e.durch.mm} mm, by hand ${w}`);
  assert.equal(e.durch.erlaubt, 10);
  // each footing: a quarter of the whole weight and of the people (3.2 m²)
  const alle = N.reduce((s, p) => s + F.kg(p), 0) * 0.00981 + 3.2 * 2;
  nah(P.fakten.nmax, alle / 4, 0.03, 'load of a footing');
});

test('a sagging rope pulls with M / f, a hanging walkway at both ends – and the platforms have to stand that', () => {
  const L = E.baue('seilbruecke'),
    P = S.pruefe(L),
    p = L.find(e => e.k === 'haengesteg'),
    k = [...P.seile.values()][0],
    l = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
  nah(k.kraft[0].H, (F.kg(p) * 0.00981 * l) / 8 / p.s, 1e-6, 'own weight: q l² / 8f');
  nah(k.kraft[1].H, (Math.round(l / 2) * l) / 6 / p.s, 1e-6, 'people');
  // half the sag, twice the pull
  const straff = S.pruefe(L.map(e => (e === p ? Object.assign({}, e, { s: p.s / 2 }) : e)));
  nah([...straff.seile.values()][0].kraft[1].H, 2 * k.kraft[1].H, 0.02);
  // without the steel ropes under the platforms the pull shows: the whole gives way far more
  const ohne = S.pruefe(L.filter(e => e.k !== 'seil'));
  assert.ok(ohne.wackelt.x.v > P.wackelt.x.v || ohne.stufe > 0);
  // a rope of 12 mm steel: 0.33 · 12² · 1770 N, 80 % at the clamps, five times safe
  nah(S.seilZul(12, 'stahl'), (0.33 * 144 * 1.77 * 0.8) / 5, 1e-9);
});

test('what does not hold is found and said with what helps', () => {
  const frei = arten(S.pruefe(tisch()));
  assert.ok(frei.has('wackelt'), 'four posts and a deck without a brace wobble');
  const fest = S.pruefe(tisch({ streben: true, pfosten: [12, 12] }));
  assert.ok(!fest.gesamt.some(g => g.k === 'wackelt'), JSON.stringify(fest.wackelt));
  assert.ok([...fest.teile.values()].every(e => e.stufe < 2));
  const faelle = {
    luft: [ba([0, 0, 1.5], [2, 0, 1.5])],
    erdreich: [po(0, 0, 1.5)].map(p => Object.assign(p, { a: [0, 0, 0] })),
    dreht: [fu(0, 0), po(0, 0, 1, [12, 12]), ba([-0.05, 0, 1.12], [3.5, 0, 1.12], [12, 24])],
    biegung: [
      fu(-2, 0),
      fu(2, 0),
      po(-2, 0, 1),
      po(2, 0, 1),
      ba([-2.05, 0, 1.06], [2.05, 0, 1.06], [6, 12]),
      { k: 'dielen', a: [0, -0.4, 1.134], b: [0, 0.4, 1.134], q: [400, 2.8] },
    ],
    kopf: [
      fu(-0.5, 0),
      fu(0.5, 0),
      po(-0.5, 0),
      po(0.5, 0),
      ba([-0.5, -0.6, 2.28], [-0.5, 0.6, 2.28]),
      ba([0.5, -0.6, 2.28], [0.5, 0.6, 2.28]),
      { k: 'glas', a: [-0.52, 0, 2.364], b: [0.52, 0, 2.364], v: 'float' },
    ],
    laeuft: [{ k: 'wasser', a: [0, 0, 0], b: [0, 0, 0.3] }],
    steinkippt: [
      { k: 'stein', a: [0, 0, 0], b: [0, 0, 0.2] },
      { k: 'stein', a: [0.32, 0, 0.2], b: [0.32, 0, 0.4] },
    ],
    steckt: [{ k: 'stein', a: [0, 0, 0], b: [0, 0, 0.3], q: [60, 40] }, ba([-1, 0, 0.3], [1, 0, 0.3])],
    oben: [{ k: 'treppe', a: [0, 0, 0], b: [1, 0, 0.8] }],
  };
  for (const [k, L] of Object.entries(faelle)) {
    const P = S.pruefe(F.norm(L)),
      A = arten(P);
    assert.ok(A.has(k), `${k} is found, not only ${[...A]}`);
    assert.ok(P.stufe >= 1);
    for (const m of [...P.gesamt, ...[...P.teile.values()].flatMap(e => e.L)])
      assert.ok(m.text.length > 12 && m.hilft.length > 8 && Array.isArray(m.rechnung), JSON.stringify(m));
  }
  // a stone on a stone in the middle is fine, so is a post on a footing with a beam and its braces
  assert.equal(
    S.pruefe(
      F.norm([
        { k: 'stein', a: [0, 0, 0], b: [0, 0, 0.2] },
        { k: 'stein', a: [0.05, 0, 0.2], b: [0.05, 0, 0.4] },
      ])
    ).stufe,
    0
  );
  // an empty list and single parts do not break anything
  assert.equal(S.pruefe([]).stufe, 0);
  for (const k of F.KINDS) S.pruefe(F.norm([F.neu(k, [0, 0, 0.5], [0.9, 0.3, 0.9])]));
});

test('a footing pulled up by the storm needs weight: a light roof on small slabs lifts, on real footings it stays', () => {
  const dach = q => {
    const L = [];
    for (const x of [-1.4, 1.4])
      for (const y of [-1.4, 1.4]) {
        L.push(
          q === 'platte' ? { k: 'fundament', a: [x, y, -0.04], b: [x, y, 0.06], q: [30, 30], v: 'platte' } : fu(x, y)
        );
        L.push(po(x, y, x < 0 ? 2.2 : 2.7));
      }
    for (const x of [-1.4, 1.4])
      L.push(ba([x, -1.6, (x < 0 ? 2.2 : 2.7) + 0.08], [x, 1.6, (x < 0 ? 2.2 : 2.7) + 0.08]));
    const u = Math.atan2(0.5, 2.8);
    L.push({
      k: 'dach',
      a: [-1.8, 0, 2.36 + 0.06 / Math.cos(u) - 0.4 * Math.tan(u)],
      b: [1.8, 0, 2.86 + 0.06 / Math.cos(u) + 0.4 * Math.tan(u)],
      q: [320, 12],
      v: 'steg',
    });
    return S.pruefe(F.norm(L));
  };
  assert.ok(arten(dach('platte')).has('hebt'));
  assert.ok(!arten(dach('beton')).has('hebt'));
});

test('„Reparieren“ takes the smallest change that helps, step by step, and it holds afterwards', () => {
  const A = H.repariere(tisch());
  assert.equal(A.vorher, 2);
  assert.ok(![...arten(A.P)].some(k => k === 'wackelt'), A.schritte.join(' | '));
  assert.ok(
    A.schritte.every(t => /Strebe/.test(t)),
    'braces, not thicker timber: ' + A.schritte.join(' | ')
  );
  // a deck of thin boards on two joists three metres apart: joists between, the rest follows
  const B = H.repariere(tisch({ lager: [-1.5, 1.5], streben: true }));
  assert.equal(B.vorher, 2);
  assert.ok(B.P.stufe < 2, B.schritte.join(' | ') + ' → ' + [...arten(B.P)]);
  assert.ok(B.schritte.some(t => /dazwischen/.test(t)));
  // a beam in the air gets posts and footings; a post in the soil a footing
  const C = H.repariere(F.norm([ba([-1.5, 0, 1.5], [1.5, 0, 1.5])]));
  assert.ok(
    C.P.stufe < 2 && C.L.some(p => p.k === 'fundament') && C.L.some(p => p.k === 'pfosten'),
    C.schritte.join(' | ')
  );
  const D = H.repariere(F.norm([{ k: 'pfosten', a: [0, 0, 0], b: [0, 0, 1] }]));
  assert.ok(D.L.some(p => p.k === 'fundament') && !arten(D.P).has('erdreich'), D.schritte.join(' | '));
  // what holds needs nothing
  assert.deepEqual(H.repariere(E.baue('bruecke')).schritte, []);
});

test('a thicker beam keeps the rest fitting: the posts under it get shorter, the deck stays where it was', () => {
  const L = tisch({ streben: true }),
    i = L.find(p => p.k === 'balken' && p.q[1] === 16).i,
    D = H.dicker(L, i, [8, 20]),
    N = F.norm(D.L);
  assert.equal(D.ids.length, 2, 'both beams of the layer');
  const hoehe = (M, k) => M.filter(p => p.k === k).map(p => p.b[2]);
  assert.deepEqual(hoehe(N, 'dielen'), hoehe(L, 'dielen'));
  for (const z of hoehe(N, 'pfosten')) nah(z, 2.16, 1e-6);
  assert.equal(F.kontakte(N).K.length, F.kontakte(L).K.length, 'everything still touches');
  // joists on beams cannot go down: the deck is lifted
  const j = L.find(p => p.k === 'balken' && p.q[1] === 12).i,
    M = F.norm(H.dicker(L, j, [6, 16]).L);
  nah(hoehe(M, 'dielen')[0], hoehe(L, 'dielen')[0] + 0.04, 1e-6);
});

test('the examples hold, are walkable from the ground up, and their plans keep the laws of the contract', () => {
  const abstand = (a, b) => Math.max(a[0] - b[1], b[0] - a[1], a[2] - b[3], b[2] - a[3], a[4] - b[5], b[4] - a[5]);
  for (const b of E.BEISPIELE) {
    const L = E.baue(b.id),
      B = GBBAU.build('frei', { teile: L, name: b.name }),
      P = B.pruefung(),
      tag = b.id + ': ';
    assert.equal(P.stufe, 0, tag + JSON.stringify([...arten(P)]));
    assert.ok(P.fakten.unbekannte < 2500, tag + 'quick to work out');
    // floors: from the ground every one can be reached in steps of 42 cm
    if (b.id !== 'leer') {
      // (a roof and the beams right under it are no floors; what is narrower than half a metre is a step on the way, not a floor)
      const dach = Math.min(99, ...L.filter(p => p.k === 'dach').map(p => Math.min(p.a[2], p.b[2]) - 0.3)),
        Z = B.walks.filter(w => w[4] < dach).map(w => ({ w, da: w[4] <= 0.42 }));
      for (let k = 0; k < Z.length; k++)
        for (const x of Z)
          if (!x.da && Z.some(y => y.da && Math.abs(y.w[4] - x.w[4]) <= 0.42 && beruehrt(y.w, x.w))) x.da = true;
      const boeden = Z.filter(z => Math.min(z.w[1] - z.w[0], z.w[3] - z.w[2]) > 0.5 && !z.da);
      assert.ok(!boeden.length, tag + 'every floor can be reached: ' + boeden.map(z => z.w[4].toFixed(2)));
    }
    // the plan
    const PL = B.werk(),
      T = new Map(PL.teile.map(t => [t.id, t])),
      da = new Map(),
      oft = new Map();
    assert.equal(T.size, PL.teile.length);
    assert.equal(new Set(PL.schritte.map(s => s.id)).size, PL.schritte.length);
    PL.schritte.forEach((s, i) => {
      assert.equal(s.nr, i + 1);
      for (const k of ['titel', 'was', 'achten', 'fehler'])
        assert.ok(s[k] && s[k].length > 3, `${tag}${s.id} says ${k}`);
      assert.ok(!/undefined|NaN/.test(JSON.stringify(s)), tag + s.id + ' ' + s.was);
      assert.ok(s.werkzeug.length && s.griffe.length && s.minuten > 0 && s.leute >= 1 && s.leute <= 4, tag + s.id);
      for (const id of s.nimmt) assert.ok(da.delete(id), `${tag}${s.id} takes ${id} away`);
      const neu = s.setzt.map(id => {
        assert.ok(T.has(id), `${tag}${s.id} sets the unknown ${id}`);
        oft.set(id, (oft.get(id) || 0) + 1);
        return T.get(id);
      });
      for (const t of neu) {
        const k = W.kiste(t.p);
        if (k[4] > 0.03)
          assert.ok(
            [...da.values(), ...neu.filter(e => e !== t)].some(e => abstand(k, W.kiste(e.p)) <= 0.03),
            `${tag}${s.id}: ${t.id} hangs in the air`
          );
        if (t.kg > 25 || (t.mass && t.mass[2] > 300)) assert.ok(s.leute >= 2, `${tag}${t.id} needs two`);
      }
      for (const t of neu) da.set(t.id, t);
      for (const g of s.griffe) {
        assert.ok(
          g.wer >= 0 && g.wer <= 3 && g.an.length === 3 && g.an.every(Number.isFinite) && g.dauer > 0,
          tag + s.id
        );
        nah(Math.hypot(...g.n), 1, 0.01, tag + 'n');
        assert.ok(!g.teil || T.has(g.teil), `${tag}${s.id} handles the unknown ${g.teil}`);
      }
    });
    for (const t of PL.teile) {
      assert.equal(oft.get(t.id), 1, `${tag}${t.id} is set once`);
      assert.equal(da.has(t.id), !t.hilf, `${tag}${t.id} stays or goes`);
    }
    assert.equal(
      PL.teile.filter(t => !t.hilf).reduce((n, t) => n + t.p.length, 0),
      B.parts.length,
      tag + 'the sum is the building'
    );
  }
  function beruehrt(a, b) {
    // two floors side by side (level rectangles, none of the examples stands askew)
    return Math.max(a[0] - b[1], b[0] - a[1], a[2] - b[3], b[2] - a[3]) < 0.25;
  }
});

test("the plans keep the laws all plans share (gb_werk.js): every piece through somebody's hands, two for what is heavy, no words twice", async () => {
  const { GBWERK } = await import('../../src/gbau/gb_werk.js');
  for (const b of E.BEISPIELE) {
    const B = GBBAU.build('frei', { teile: E.baue(b.id), name: b.name });
    assert.deepEqual(GBWERK.pruefe(B, GBWERK.planVon(B)), [], b.id);
  }
});

test('fitted to the ground: on level ground nothing moves, on a slope the footings go to it and it still holds', async () => {
  const { GBFREIRAST: RA } = await import('../../src/gbau/gb_frei_rast.js');
  for (const b of E.BEISPIELE) {
    const L = E.baue(b.id),
      eben = RA.gelaende(L, () => 0);
    assert.equal(eben.n, 0, b.id + ' on level ground: ' + JSON.stringify(eben.L.filter((p, i) => p !== L[i])));
    // 8 % to the side, 4 % to the front
    const boden = (x, y) => Math.round((0.08 * x + 0.04 * y) * 1000) / 1000,
      hang = RA.gelaende(L, boden);
    assert.ok(hang.n > 0, b.id);
    assert.ok(S.pruefe(F.norm(hang.L), { boden }).stufe < 2, b.id + ' on a slope');
    assert.equal(RA.gelaende(hang.L, boden).n, 0, b.id + ' twice');
    // what stands on a deck stays on it
    for (const p of L.filter(q => q.k === 'leiter' && q.a[2] > 0.5))
      assert.equal(hang.L.find(q => q.i === p.i).a[2], p.a[2], b.id + ': the upper ladder');
  }
});

test('the order of the work: what carries stands first', () => {
  const PL = GBBAU.build('frei', { teile: E.baue('podest') }).werk(),
    nr = re => PL.schritte.find(s => re.test(s.titel)).nr;
  const R = [
    /Fundamente abstecken/,
    /graben/,
    /Beton/,
    /Pfosten aufstellen/,
    /auf die Pfosten legen/,
    /quer auf die Balken/,
    /Streben/,
    /Dielen/,
    /Geländerpfosten/,
    /freigeben/,
  ].map(nr);
  for (let i = 1; i < R.length; i++) assert.ok(R[i] > R[i - 1], R.join(' '));
  // the props stand until the braces hold
  const weg = PL.schritte.find(s => s.nimmt.some(i => /stuetze/.test(i)));
  assert.ok(weg.setzt.some(i => PL.teile.find(t => t.id === i).name === 'Strebe'));
});

test('the catalogue: a free building is one thing with its parts, its size follows them, lists and phases know it', () => {
  const L = E.baue('bruecke'),
    o = GBKAT.opts('frei', { teile: L, name: 'Steg am Bach', nutz: 4, unfug: 3 });
  assert.equal(o.name, 'Steg am Bach');
  assert.equal(o.nutz, 4);
  assert.ok(o.w > 4.4 && o.w < 5.8 && o.d > 1.2 && o.d < 1.6, JSON.stringify([o.w, o.d]));
  assert.deepEqual(GBKAT.opts('frei', JSON.parse(JSON.stringify(o))), o);
  assert.deepEqual(GBKAT.opts('frei', {}).teile, []);
  assert.ok(!GBKAT.TYPEN.some(t => t.id === 'frei'), 'on its own shelf, not among the types');
  const B = GBBAU.build('frei', o),
    X = GBLISTE.summe(B),
    R = GBLISTE.rows(B);
  assert.equal(B.facts.name, 'Steg am Bach');
  assert.ok(X.alles > 400 && X.alles < 2500 && X.eigen < X.alles, JSON.stringify(X));
  assert.ok(R.holz.some(r => r.bez === 'Balken' && r.n === 2) && R.fl.some(r => /Beton/.test(r.bez)));
  assert.ok(GBLISTE.text([{ B }]).includes('Steg am Bach'));
  const PH = GBAUFBAU.phasenVon(B);
  assert.ok(
    PH.length >= 3 && PH.every(p => p.name && !/^Schritt/.test(p.name) && p.text),
    PH.map(p => p.name).join(', ')
  );
  // every part of the model belongs to a part of the list
  for (const p of B.parts)
    assert.ok(
      L.some(e => e.i === p.f),
      JSON.stringify(p).slice(0, 80)
    );
});

test('turned parts: a building turned as a whole is worked out the same, and its floors are turned with it', () => {
  const L = tisch({ streben: true }),
    c = Math.cos(0.6),
    s = Math.sin(0.6),
    dr = q => [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]],
    M = F.norm(
      L.map(p =>
        Object.assign({}, p, {
          a: dr(p.a),
          b: dr(p.b),
          r: F.steht(p) || p.k === 'fundament' ? (0.6 * 180) / Math.PI : undefined,
        })
      )
    );
  const A = S.pruefe(L),
    B = S.pruefe(M);
  for (const p of L) {
    const a = A.teile.get(p.i).last,
      b = B.teile.get(p.i).last;
    // (the wind blows along the building's axes and now meets the posts askew: a little difference is right)
    assert.ok(Math.abs(a - b) < (F.steht(p) ? 0.3 : 0.12) * Math.max(0.5, a), `${p.k} ${p.i}: ${a} / ${b}`);
  }
  const w = GBBAU.build('frei', { teile: M }).walks.find(e => e[4] > 2.4);
  assert.ok(w[5] && Math.abs((((w[5].w % 180) + 180) % 180) - (0.6 * 180) / Math.PI) < 0.1, JSON.stringify(w));
});
