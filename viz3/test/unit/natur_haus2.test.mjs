// natur-haus2: the small things (garden/details_haus2_netz.js, _dinge.js, _flecken.js) as geometry, without a browser: every thing stands on its floor or
// hangs from its nail, its triangles look outwards, no number is NaN, the same seed gives the same thing; the stains lie in their fields.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lin, satz } from '../../src/garden/details_haus2_netz.js';
import * as D from '../../src/garden/details_haus2_dinge.js';
import * as T from '../../src/garden/details_haus2_stube.js';
import * as O from '../../src/garden/details_haus2_ton.js';
import * as G from '../../src/garden/details_haus2_garage.js';
import { FELDER, FLECKEN_N, malFeld, ZELLE } from '../../src/garden/details_haus2_flecken.js';

// name → [what builds it, from where to where it reaches (lowest, highest: metres), at most so many triangles]
const STEHT = {
  brennholz: [S => D.brennholz(S, 2.3, 0.95, 0.33), 0, [0.9, 1.12], 6500],
  hackklotz: [S => D.hackklotz(S), 0, [0.42, 0.46], 1200],
  eimer: [S => D.eimer(S, 0.14, 0.25), 0, [0.24, 0.3], 500],
  farbdose: [S => D.farbdose(S), 0, [0.18, 0.22], 1000],
  besen: [S => D.besen(S, 13), 0, [1.3, 1.45], 400],
  stiftdose: [S => D.stiftdose(S), 0, [0.15, 0.25], 500],
  becher: [S => D.becher(S), 0, [0.09, 0.1], 500],
  glas: [S => D.glas(S, 2), 0, [0.09, 0.11], 300],
  radio: [S => D.radio(S), 0, [0.5, 0.7], 500],
  schubkarre: [S => D.schubkarre(S), 0, [0.6, 0.7], 2600],
  fahrrad: [S => D.fahrrad(S), 0, [0.95, 1.1], 4200],
  katze: [S => D.katze(S), 0, [0.11, 0.17], 2600],
  leimling: [S => D.leimling(S), 0, [0.08, 0.16], 2200],
  restekiste: [S => D.restekiste(S), 0, [0.35, 0.65], 900],
  kiste: [S => D.kiste(S), 0, [0.27, 0.3], 500],
  plastikstuhl: [S => D.plastikstuhl(S), 0, [0.8, 0.9], 1800],
  stiefel: [S => D.stiefel(S, 1), 0, [0.31, 0.34], 900],
  klotzbank: [S => D.klotzbank(S), 0, [0.4, 0.42], 900],
  gasflasche: [S => D.gasflasche(S), 0, [0.55, 0.65], 900],
  nistkastenTeile: [S => D.nistkasten(S), 0, [0.24, 0.3], 300],
  ziegel: [S => D.ziegel(S), 0, [0.06, 0.08], 20],
  // what makes a room one stays in (garden/details_haus2_stube.js)
  polster: [S => T.polster(S, 0.7, 0.95, 0.2, { knoepfe: [[0, 0.2]] }), 0, [0.2, 0.24], 4200],
  faltdecke: [S => T.faltdecke(S), 0, [0.05, 0.075], 1800],
  buecherreihe: [S => T.buecherreihe(S, 0.6), 0, [0.15, 0.26], 2400],
  buecherstapel: [S => T.buecherstapel(S, 4), 0, [0.06, 0.16], 500],
  offenesbuch: [S => T.offenesbuch(S), 0, [0.015, 0.03], 1100],
  brille: [S => T.brille(S), 0, [0.035, 0.05], 700],
  kerze: [S => T.kerze(S), 0, [0.13, 0.17], 500],
  kerzenglas: [S => T.kerzenglas(S), 0, [0.085, 0.1], 1100],
  sturmlaterne: [S => T.sturmlaterne(S), 0, [0.3, 0.34], 3400],
  strauss: [S => T.strauss(S), 0, [0.3, 0.48], 9000],
  straussTrocken: [S => T.strauss(S, 'trocken'), 0, [0.3, 0.48], 9000],
  straussWinter: [S => T.strauss(S, 'winter'), 0, [0.3, 0.48], 9600],
  teetablett: [S => T.teetablett(S), 0, [0.14, 0.17], 4200],
  korb: [S => T.korb(S, 0.17, 0.22, { wolle: 1 }), 0, [0.36, 0.42], 8500],
  pantoffeln: [S => T.pantoffeln(S), 0, [0.06, 0.085], 1700],
  pinselglas: [S => T.pinselglas(S), 0, [0.2, 0.33], 1900],
  fundstuecke: [S => T.fundstuecke(S), 0, [0.02, 0.045], 1700],
  tonvogel: [S => T.tonvogel(S), 0, [0.06, 0.07], 1200],
  kaktus: [S => T.topfpflanze(S, 'kaktus'), 0, [0.13, 0.19], 1900],
  basilikum: [S => T.topfpflanze(S, 'basilikum'), 0, [0.15, 0.23], 1900],
  sukkulente: [S => T.topfpflanze(S, 'sukkulente'), 0, [0.09, 0.15], 900],
  // the potter's corner (garden/details_haus2_ton.js)
  drehscheibe: [S => O.drehscheibe(S), 0, [0.415, 0.425], 5600],
  brennofen: [S => O.brennofen(S), 0, [1.09, 1.12], 3400],
  tonsack: [S => O.tonsack(S, 0.16, 0.13, 0.17), 0, [0.25, 0.28], 2300],
  glasureimer: [S => O.glasureimer(S, 0x2d4f8c), 0, [0.198, 0.206], 1900],
  glasureimerStab: [S => O.glasureimer(S, 0x2d4f8c, { stab: 1 }), 0, [0.32, 0.35], 1900],
  palette: [
    S => O.palette(S, [0xd8452f, 0xf3c43b, 0x2d4f8c, 0xf4f1ea, 0x3f6b3a, 0x6b3a2a, 0xe0a0a0]),
    0,
    [0.014, 0.024],
    2600,
  ],
  farbtube: [S => O.farbtube(S, 0xd8452f), 0, [0.021, 0.026], 420],
  farbtubeLeer: [S => O.farbtube(S, 0xd8452f, 0.15), 0, [0.021, 0.026], 420],
  lappen: [S => O.lappen(S, 0.15, 0.14, [0xd8452f, 0x2d4f8c]), 0, [0.015, 0.05], 900],
  skizzenbuch: [S => O.skizzenbuch(S), 0, [0.012, 0.04], 2600],
  malglas: [S => O.malglas(S), 0, [0.13, 0.131], 900],
  gelenklampe: [S => O.gelenklampe(S), 0, [0.43, 0.47], 2900],
  toepferwerkzeug: [S => O.toepferwerkzeug(S), 0, [0.01, 0.014], 600],
  schneidedraht: [S => O.schneidedraht(S), 0, [0.016, 0.018], 300],
  vase: [S => O.gefaess(S, 'vase', 0.08, 0.245, 'glasur', 0x9dbfae, { f2: 0x54785f }), 0, [0.24, 0.25], 2300],
  flasche: [S => O.gefaess(S, 'flasche', 0.074, 0.225, 'glasur', 0xf1ede5), 0, [0.22, 0.23], 2200],
  schale: [S => O.gefaess(S, 'schale', 0.075, 0.068, 'glasur', 0x2d4f8c), 0, [0.066, 0.07], 1300],
  toepferbecher: [S => O.gefaess(S, 'becher', 0.036, 0.08, 'leder'), 0, [0.078, 0.082], 1100],
  krug: [S => O.gefaess(S, 'krug', 0.066, 0.185, 'schrueh'), 0, [0.18, 0.2], 2000],
  // the garage of today (garden/details_haus2_garage.js)
  giesskanne: [S => G.giesskanne(S), 0, [0.37, 0.39], 2300],
  skier: [S => G.skier(S), 0, [0.08, 0.11], 1100],
  stangen: [S => G.stangen(S), 0, [0.034, 0.046], 1500],
  obststiege: [S => G.obststiege(S), 0, [0.18, 0.21], 5200],
  kartoffelstiege: [S => G.obststiege(S, 'kartoffel'), 0, [0.18, 0.21], 5200],
  hocker: [S => G.hocker(S), 0, [0.44, 0.455], 1000],
  zeitung: [S => G.zeitung(S), 0, [0.0088, 0.0095], 320],
  gummimatte: [S => G.gummimatte(S, 0, 1, 0, 0.5), 0, [0.0104, 0.0106], 240],
  reparatur: [S => G.reparatur(S), 0, [0.014, 0.019], 960],
};
const HAENGT = {
  wickel: [S => D.wickel(S, 0.13, 0.008, 0xd0601c), 2200],
  gehoerschutz: [S => D.gehoerschutz(S), 700],
  nistkasten: [S => D.nistkasten(S, { fertig: 1 }), 400],
  hufeisen: [S => D.hufeisen(S), 200],
  ofenregler: [S => O.ofenregler(S), 700],
  schleifscheiben: [S => D.schleifscheiben(S, 0x3f7a5a, 4), 1300],
  erdsieb: [S => G.erdsieb(S), 1000],
  astschere: [S => G.astschere(S), 400],
  schluesselbrett: [S => G.schluesselbrett(S), 900],
  thermometer: [S => G.thermometer(S), 700],
  glasHaengt: [S => D.glas(S, 1, { haengt: 1 }), 300],
  wespennest: [S => D.wespennest(S), 500],
  hakenleiste: [S => T.hakenleiste(S), 700],
  regenjacke: [S => T.jacke(S, 'regen'), 6000],
  strickjacke: [S => T.jacke(S, 'strick'), 6000],
  arbeitsjacke: [S => T.jacke(S, 'arbeit'), 6000],
  schuerze: [S => T.schuerze(S), 3900],
  strohhut: [S => T.strohhut(S), 700],
  schal: [S => T.schal(S), 2200],
  schirm: [S => T.schirm(S), 1100],
  kraeuterbund: [S => T.kraeuterbund(S, 'rosen'), 2600],
  vorhang: [S => T.vorhang(S, 0.36, 1, 0xeee6d3, { band: 0.6 }), 4400],
};
const zahl = S => {
  const N = S.netze();
  return ['m', 'g', 'b', 's', 'y', 'w', 'l', 'k'].reduce((n, k) => n + (N[k] ? N[k].t : 0), 0);
};
// share of the triangles whose corners' normals look the way the triangle does; NaN anywhere
function pruefe(S) {
  const N = S.netze();
  let n = 0,
    gut = 0,
    nan = 0;
  for (const k of ['m', 'g', 'b', 's', 'y', 'w', 'l', 'k']) {
    const K = N[k];
    if (!K) continue;
    for (const A of [K.p, K.n, K.c]) for (const v of A) if (!Number.isFinite(v)) nan++;
    for (const v of K.i) if (v >= K.p.length / 3) nan++;
    const ecken = (A, i) => [0, 1, 2].flatMap(q => Array.from(A.subarray(K.i[i + q] * 3, K.i[i + q] * 3 + 3)));
    for (let i = 0; i < K.i.length; i += 3) {
      const a = ecken(K.p, i),
        u = [a[3] - a[0], a[4] - a[1], a[5] - a[2]],
        v = [a[6] - a[0], a[7] - a[1], a[8] - a[2]],
        g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (Math.hypot(...g) < 1e-10) continue;
      n++;
      const m = ecken(K.n, i);
      if (g[0] * (m[0] + m[3] + m[6]) + g[1] * (m[1] + m[4] + m[7]) + g[2] * (m[2] + m[5] + m[8]) > 0) gut++;
    }
  }
  return { n, anteil: gut / n, nan };
}
for (const [k, [bau, unten, oben, max]] of Object.entries(STEHT))
  test(`${k} stands on its floor, looks outwards, is cheap`, () => {
    const S = satz(77);
    bau(S);
    const b = S.kiste(),
      q = pruefe(S),
      t = zahl(S);
    assert.ok(Math.abs(b[4] - unten) < 0.008, `lowest point ${b[4]}`);
    assert.ok(b[5] >= oben[0] && b[5] <= oben[1], `highest point ${b[5]}`);
    assert.equal(q.nan, 0);
    assert.ok(q.anteil > 0.985, `outwards ${q.anteil}`);
    assert.ok(t <= max, `${t} triangles`);
  });
for (const [k, [bau, max]] of Object.entries(HAENGT))
  test(`${k} hangs from its nail`, () => {
    const S = satz(78);
    bau(S);
    const b = S.kiste(),
      q = pruefe(S);
    // its nail, back board or stalk is at the wall (y 0) or at the board above (z 0)
    assert.ok(b[2] <= 0.013 || Math.abs(b[5]) < 0.006, JSON.stringify(b));
    assert.equal(q.nan, 0);
    assert.ok(q.anteil > 0.985, `outwards ${q.anteil}`);
    assert.ok(zahl(S) <= max, `${zahl(S)} triangles`);
  });
test('the axe stands in the block: its edge a few centimetres deep, its handle free', () => {
  const S = satz(3);
  D.axt(S);
  const b = S.kiste();
  assert.ok(b[4] < -0.02 && b[4] > -0.08, `edge ${b[4]}`);
  assert.ok(b[5] > 0.45 && b[5] < 0.75, `handle ${b[5]}`);
});
test('the tarpaulin lies on the stack and hangs over both sides', () => {
  const S = satz(5),
    h = D.brennholz(S, 2.3, 0.95, 0.33),
    v = S.stand();
  D.plane(S, 2.3, 0.33, h);
  const b = S.kiste(v);
  assert.ok(b[4] < h - 0.2 && b[4] > 0.4, `hem ${b[4]}`);
  assert.ok(b[2] < 0 && b[3] > 0.33);
});
test('the same seed gives the same thing, another seed another one', () => {
  const z = s => {
    const S = satz(s);
    D.brennholz(S, 1, 0.5, 0.33);
    return Array.from(S.netze().m.p.slice(0, 300)).join();
  };
  assert.equal(z(4), z(4));
  assert.notEqual(z(4), z(5));
});
test('a frame turns, tips and shifts; a box keeps its measures', () => {
  const S = satz(1);
  S.an({ x: 1, y: 2, z: 3, dreh: 90 }, () => S.kasten(0, 1, 0, 0.5, 0, 0.25, 0xffffff));
  const b = S.kiste().map(v => +v.toFixed(5));
  assert.deepEqual(b, [0.5, 1, 2, 3, 3, 3.25]);
  const T = satz(1);
  T.an({ kipp: 90 }, () => T.kasten(0, 1, 0, 0.5, 0, 0.25, 0xffffff));
  assert.deepEqual(
    T.kiste().map(v => +(v + 0).toFixed(5) + 0),
    [0, 1, -0.25, 0, 0, 0.5]
  );
  assert.deepEqual(lin(0xffffff), [1, 1, 1]);
});
test('the strip no mower reaches: left free where one walks', () => {
  const S = satz(9);
  D.saum(
    S,
    [
      [0, 0],
      [4, 0],
    ],
    { dicht: 12, frei: x => x > 1 && x < 2 }
  );
  const P = S.netze().m.p;
  let drin = 0;
  for (let i = 0; i < P.length; i += 3) if (P[i] > 1.45 && P[i] < 1.55 && P[i + 1] < 0.03) drin++;
  assert.equal(drin, 0);
  const b = S.kiste();
  assert.ok(b[3] < 0.25 && b[2] > -0.7, 'on the right of the way');
});
test('the strip no mower reaches: what grows beside a wall ends before it', () => {
  // (o.wand: how far the wall lies from the line; the line runs along +x, the wall towards +y)
  for (const [wand, seed] of [
    [0, 2],
    [0.045, 31],
    [0.185, 12],
    [-0.08, 6],
  ]) {
    const S = satz(seed + 500);
    D.saum(
      S,
      [
        [0, 0],
        [6, 0],
      ],
      { dicht: 13, tief: 0.5, hoch: 0.85, seed, nessel: 0.85, wand }
    );
    const P = S.netze().m.p;
    let n = 0,
      weit = -9;
    for (let i = 0; i < P.length; i += 3) {
      weit = Math.max(weit, -P[i + 2]);
      if (-P[i + 2] > wand) n++;
    }
    assert.ok(P.length > 9000, 'something grows there');
    assert.equal(n, 0, `wall at ${wand}: ${n} points behind it, the farthest at ${weit.toFixed(3)}`);
  }
});
test('the cord round a tarpaulin lies on the cloth all the way round', () => {
  for (const [seed, B] of [
    [1, [-0.55, 0.55, -0.4, 0.4, 0.2, 1.3]],
    [7, [-0.7, 0.7, -0.45, 0.45, 0.25, 1.9]],
    [12, [-0.4, 0.9, -0.3, 0.5, 0.1, 1.0]],
  ]) {
    const S = satz(seed);
    D.haube(S, ...B);
    const { g, m } = S.netze(),
      cx = (B[0] + B[1]) / 2,
      cy = (B[2] + B[3]) / 2,
      SEG = 6,
      N = 96;
    // where the cloth lies on the way from the middle out to a point of the cord (height kept): the farthest triangle hit
    const tuch = (dx, dy, z) => {
      let weit = 0;
      for (let k = 0; k < g.i.length; k += 3) {
        const T = [0, 1, 2].map(j => {
          const q = g.i[k + j] * 3;
          return [g.p[q] - cx, -g.p[q + 2] - cy, g.p[q + 1] - z];
        });
        if (T.every(q => q[2] > 0) || T.every(q => q[2] < 0)) continue;
        // along d = (dx, dy, 0): solve a + u·e1 + v·e2 = t·d
        const [a, b, c] = T,
          e1 = b.map((v, i) => v - a[i]),
          e2 = c.map((v, i) => v - a[i]),
          h = [dy * e2[2], -dx * e2[2], dx * e2[1] - dy * e2[0]],
          det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
        if (Math.abs(det) < 1e-12) continue;
        const s = a.map(v => -v),
          u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det,
          q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]],
          v = (dx * q[0] + dy * q[1]) / det,
          t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det;
        if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6 && t > weit) weit = t;
      }
      return weit;
    };
    let tief = 9;
    for (let i = 0; i < N; i++) {
      const M = [0, 0, 0];
      for (let k = 0; k < SEG; k++) for (let j = 0; j < 3; j++) M[j] += m.p[(i * SEG + k) * 3 + j] / SEG;
      const x = M[0] - cx,
        y = -M[2] - cy,
        l = Math.hypot(x, y);
      tief = Math.min(tief, l - tuch(x / l, y / l, M[1]));
    }
    assert.ok(tief > -0.001, `set ${seed}: the cord's middle ${(tief * 1000).toFixed(1)} mm off the cloth`);
  }
});
test('the stains: every field painted, none reaches into another', () => {
  const Z = Object.entries(ZELLE);
  for (const [k, z] of Z) {
    assert.ok(z.every(v => v > 0 && v < 1) && z[2] > z[0] && z[3] > z[1], k);
    for (const [l, y] of Z)
      if (l !== k) assert.ok(z[2] <= y[0] || y[2] <= z[0] || z[3] <= y[1] || y[3] <= z[1], `${k} over ${l}`);
  }
  const N = FLECKEN_N;
  for (const k of FELDER) {
    const P = new Uint8Array(N * N * 4);
    malFeld(P, k);
    const z = ZELLE[k];
    let n = 0,
      raus = 0;
    for (let i = 0; i < N * N; i++)
      if (P[i * 4 + 3]) {
        n++;
        const u = (i % N) / N,
          v = Math.floor(i / N) / N;
        if (u < z[0] - 1.5 / N || u > z[2] + 1.5 / N || v < z[1] - 1.5 / N || v > z[3] + 1.5 / N) raus++;
      }
    assert.ok(n > 60, `${k}: ${n} points`);
    assert.equal(raus, 0, k);
  }
});
