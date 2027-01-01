// What the design engine asks again and again while it draws the plans of the library (docs/planer/tempo.md, „Die Pläne in der Bibliothek“): the sun of a day, the next step of a way, how
// far it is to the next cell, which rectangle fits, where two outlines cross. Each has to give the very same answer as the plain way of reckoning it, which stands here, and in far
// fewer steps: counted, not timed (time limits fail on a busy machine).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GPSUN } from '../../src/gplan/gplan_sun.js';
import { ENTNETZ } from '../../src/entwurf/entwurf_netz.js';
import { ENTSCHNITT } from '../../src/entwurf/entwurf_schnitt.js';
import { ENTRASTER } from '../../src/entwurf/entwurf_raster.js';
import { ENTFORM } from '../../src/entwurf/entwurf_form.js';
import { FORMENREIN } from '../../src/grund/formen/formen_rein.js';

// numbers that look random and are the same each time
const wuerfel =
  (s = 1) =>
  () =>
    ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0) / 2 ** 32;
// how often one of the functions of Math is asked while f runs
function zaehle(name, f) {
  const alt = Math[name];
  let n = 0;
  Math[name] = (...a) => (n++, alt(...a));
  try {
    f();
  } finally {
    Math[name] = alt;
  }
  return n;
}

test('the shade of a day: the same as sample by sample, and its sun is reckoned once for all plants', () => {
  const r = wuerfel(7),
    plaetze = Array.from({ length: 60 }, () => [r() * 60, r() * 60, r() * 3]),
    werfer = [
      ...Array.from({ length: 40 }, () => {
        const h = 1 + r() * 16;
        return { x: r() * 60, y: r() * 60, c: { zb: h * 0.3, zc: h * 0.65, a: h * 0.35, r: 0.4 + r() * 4 } };
      }),
      ...Array.from({ length: 4 }, () => {
        const [x, y] = [r() * 50, r() * 50];
        return { foot: [[x, y], [x + 9, y + 1], [x + 8, y + 7], [x - 1, y + 6]], h: 3 + r() * 6 }; // prettier-ignore
      }),
    ];
  const schlicht = (x, y, z, W, schritt) => {
    let n = 0,
      sh = 0;
    for (let t = 3; t <= 22; t += schritt / 60) {
      const s = GPSUN.sun(2026, 6, 21, t);
      if (s.el < 3) continue;
      n++;
      if (GPSUN.shaded(W, x, y, z, s.az, s.el)) sh++;
    }
    return { share: sh / n, n };
  };
  let schatten = 0;
  for (const schritt of [40, 20])
    for (const [x, y, z] of plaetze) {
      const s = GPSUN.shadeShare(x, y, z, werfer, 2026, 6, 21, schritt);
      assert.deepEqual(s, schlicht(x, y, z, werfer, schritt), `${x}, ${y}, ${z}`);
      if (s.share > 0.1 && s.share < 0.9) schatten++;
    }
  assert.ok(schatten > 30, 'plants half in the sun: ' + schatten);
  assert.deepEqual(GPSUN.shadeShare(5, 5, 0, [], 2026, 6, 21, 40).share, 0);
  // another day, another direction of the drawing: another sun
  const nord = GPSUN.nord,
    [x, y, z] = plaetze[3];
  try {
    for (const n of [0, 20.5]) {
      GPSUN.nord = n;
      assert.deepEqual(
        GPSUN.shadeShare(x, y, z, werfer, 2026, 6, 21, 40),
        schlicht(x, y, z, werfer, 40),
        'north at ' + n
      );
    }
  } finally {
    GPSUN.nord = nord;
  }
  assert.notDeepEqual(GPSUN.shadeShare(x, y, z, werfer, 2026, 12, 21, 40).n, GPSUN.shadeShare(x, y, z, werfer, 2026, 6, 21, 40).n); // prettier-ignore
  // the box of a house and its shadow are only spread out where they may reach the plant
  const sortiert = Array.prototype.sort;
  let huellen = 0;
  Array.prototype.sort = function (...a) {
    huellen++;
    return sortiert.apply(this, a);
  };
  try {
    for (const [x, y, z] of plaetze) GPSUN.shadeShare(x, y, z, werfer, 2026, 6, 21, 40);
  } finally {
    Array.prototype.sort = sortiert;
  }
  const s = GPSUN.shadeShare(1, 1, 0, werfer, 2026, 6, 21, 40).n;
  assert.ok(huellen < plaetze.length * 4 * s * 0.35, `${huellen} outlines of shadows for ${plaetze.length} plants`);
});

// a made-up ground for the net of ways: some beds in the way, a house, a slope
function gelaende(seed, { nu = 120, nv = 90, q = 0.5, hang = 0 } = {}) {
  const r = wuerfel(seed),
    R = { u0: 0, v0: 0, nu, nv, q, zelle: (u, v) => (u < 0 || v < 0 || u >= nu * q || v >= nv * q ? -1 : Math.floor(v / q) * nu + Math.floor(u / q)) }, // prettier-ignore
    kosten = new Float32Array(nu * nv).fill(1),
    da = new Uint8Array(nu * nv),
    hoehe = new Float32Array(nu * nv),
    breit = nu * q,
    tief = nv * q;
  for (let i = 0; i < 14; i++) {
    const [a, b, w, h, k] = [r() * breit, r() * tief, 2 + r() * 9, 2 + r() * 7, r() < 0.3 ? 1e6 : 2 + r() * 6];
    for (let z = 0; z < nu * nv; z++) {
      const [u, v] = [((z % nu) + 0.5) * q, (Math.floor(z / nu) + 0.5) * q];
      if (u > a && u < a + w && v > b && v < b + h) kosten[z] = k;
    }
  }
  for (let z = 0; z < nu * nv; z++) {
    const [u, v] = [((z % nu) + 0.5) * q, (Math.floor(z / nu) + 0.5) * q];
    if (u > breit * 0.4 && u < breit * 0.55 && v < 5) ((da[z] = 1), (kosten[z] = 1));
    hoehe[z] = hang * (v * 0.16 + Math.sin(u / 7) * 1.2 + Math.cos(v / 5 + seed) * 0.9);
  }
  const ziele = Array.from({ length: 7 }, () => [2 + r() * (breit - 4), 6 + r() * (tief - 8)]);
  return [R, { kosten, da, ziele, winkel: seed % 3 ? 0 : 17, knick: 1.6, ringe: 3, umweg: 40, schritt: 1, ...(hang ? { hoehe } : {}) }]; // prettier-ignore
}

test('the net of ways: what a step costs is reckoned once for all searches', () => {
  // on a slope sixteen directions, and every search may come to a cell from each of them
  const [R, q] = gelaende(5, { hang: 1 });
  let N;
  const n = zaehle('abs', () => (N = ENTNETZ.finde(R, q)));
  assert.equal(new Set(N.filter(w => !w.ring).map(w => w.ziel)).size, 7, 'a way to every goal');
  assert.ok(N.some(w => w.ring), 'and ways back another way round'); // prettier-ignore
  const zellen = 60 * 45,
    runden = 1 + N.filter(w => w.ring).length + 1;
  assert.ok(n < zellen * 16 * runden * 1.2, `${n} steps weighed for ${zellen} cells in ${runden} rounds`);
});

test('an area cut at what stands there: whatever lies far from it costs no look at the area', () => {
  // the corners of the area tell how often they are read
  let gelesen = 0;
  const gezaehlt = p => {
      const q = [0, 0];
      for (const i of [0, 1]) Object.defineProperty(q, i, { get: () => (gelesen++, p[i]), enumerable: true });
      return q;
    },
    stern = (x, y, a, n) => Array.from({ length: n }, (_, i) => [x + a * (1 + 0.2 * (i % 2)) * Math.cos((i / n) * 2 * Math.PI), y + a * (1 + 0.2 * (i % 2)) * Math.sin((i / n) * 2 * Math.PI)]), // prettier-ignore
    A = stern(50, 50, 6, 60),
    L = Array.from({ length: 120 }, (_, i) => stern((i % 12) * 9, Math.floor(i / 12) * 9 + 4.5, 2, 12)),
    nah = L.filter(B => [0, 1].every(i => Math.max(...B.map(p => p[i])) >= Math.min(...A.map(p => p[i])) && Math.min(...B.map(p => p[i])) <= Math.max(...A.map(p => p[i])))), // prettier-ignore
    blicke = L => {
      gelesen = 0;
      const T = ENTSCHNITT.ohneAlle(A.map(gezaehlt), L);
      return [gelesen, JSON.stringify(T)];
    };
  assert.ok(nah.length > 1 && nah.length < 12, 'some of them lie in it: ' + nah.length);
  assert.deepEqual(blicke(L), blicke(nah));
});

// a plot of 30 × 20 m as the engine's grid, in cells of half a metre
const raster = () => ENTRASTER.baue([[0, 0], [30, 0], [30, 20], [0, 20]], [0, 0], [0, 1], 0.5); // prettier-ignore

test('how far to the next cell: the same as looking at all of them, and the same question is answered once', () => {
  const R = raster(),
    r = wuerfel(3),
    masken = {
      leer: new Uint8Array(R.n),
      voll: new Uint8Array(R.n).fill(1),
      einer: Uint8Array.from({ length: R.n }, (_, k) => +(k === 777)),
      wenige: Uint8Array.from({ length: R.n }, () => +(r() < 0.004)),
      flecken: Uint8Array.from({ length: R.n }, (_, k) => +(Math.sin((k % R.nu) / 5) + Math.cos(Math.floor(k / R.nu) / 4) > 0.6)), // prettier-ignore
      // (whoever asks may also bring a list of numbers)
      liste: Array.from({ length: R.n }, (_, k) => (k % 97 ? 0 : 3)),
    };
  for (const [name, m] of Object.entries(masken)) {
    const soll = Float32Array.from({ length: R.n }, (_, k) => {
      let d = 1e12;
      for (let l = 0; l < R.n; l++) if (m[l]) d = Math.min(d, ((k % R.nu) - (l % R.nu)) ** 2 + (Math.floor(k / R.nu) - Math.floor(l / R.nu)) ** 2); // prettier-ignore
      return Math.min(1e4, Math.sqrt(d) * R.q);
    });
    let ist;
    const offen = Array.from(m).filter(v => !v).length,
      n = zaehle('sqrt', () => (ist = R.weite(m)));
    assert.deepEqual(ist, soll, name);
    assert.ok(n <= offen, `${name}: ${n} roots for ${offen} cells outside it`);
    // who got the answer may write into it
    ist.fill(-1);
    assert.equal(
      zaehle('sqrt', () => (ist = R.weite(m.slice()))),
      0,
      name + ', asked again'
    );
    assert.deepEqual(ist, soll, name + ', asked again');
  }
});

test('the best rectangle: only places that are free are looked at', () => {
  const R = raster(),
    L = { R, modul: 0.5, h: { u0: 0 } },
    frei = R.maske([[3, 2], [14, 2], [14, 9], [8, 9], [8, 15], [3, 15]]), // prettier-ignore
    G = ENTFORM.kacheln(L, frei, 0),
    suche = { w: [2, 12], d: [2, 12], m2: [6, 90], wert: q => q.m2 / (4 + Math.abs(q.m[0] - 9)) };
  let n = 0;
  const gezaehlt = { ...G, frei: new Proxy(G.frei, { get: (t, k) => (n++, t[k]) }) },
    a = ENTFORM.rechteck(G, suche),
    b = ENTFORM.rechteck(gezaehlt, suche);
  assert.deepEqual(a, b);
  // the plain way: every size at every place
  let best = null;
  for (let w = 4; w <= 24; w++)
    for (let d = 4; d <= 24; d++) {
      const m2 = w * d * 0.25;
      if (m2 < 6 || m2 > 90) continue;
      for (let j = 0; j + d <= G.N; j++)
        for (let i = 0; i + w <= G.M; i++) {
          if (G.summe(i, i + w, j, j + d) < w * d) continue;
          const s = suche.wert({ m2, m: G.mitte(i, i + w, j, j + d) });
          if (!best || s > best.s) best = { i0: i, i1: i + w, j0: j, j1: j + d, s };
        }
    }
  for (const k of Object.keys(best)) assert.equal(a[k], best[k], k);
  assert.ok(n <= G.M * G.N * 2, `${n} looks at ${G.M * G.N} places`);
});

test('one way: how far it still is, is reckoned once for a place', () => {
  const R = raster(),
    r = wuerfel(11),
    kosten = Float32Array.from({ length: R.n }, (_, k) => (Math.abs((k % R.nu) - 30) < 2 && Math.floor(k / R.nu) > 9 ? 1e6 : 1 + 3 * r())); // prettier-ignore
  let P;
  const n = zaehle('hypot', () => (P = ENTFORM.weg({ R }, kosten, [3, 16], [27, 17])));
  assert.ok(P.length > 3 && P.kosten > 24, 'round the wall');
  assert.ok(P.some(p => p[1] < 5.5) && P.every(p => Math.abs(p[0] - 15) > 0.9 || p[1] < 5.5));
  assert.ok(n <= R.n, `${n} distances for ${R.n} places`);
});

test('level places on a slope: whoever lays the same ones again, with other steps, does not measure the ground anew', () => {
  let gefragt = 0;
  const grund = (x, y) => (gefragt++, 0.11 * x - 0.06 * y + 0.3 * Math.sin(x / 4)),
    platz = (id, x, y, a, rand) => ({ id, typ: 'boden-eben', x, y, az: 12, o: { f: { p: [[-a, -a], [a, -a], [a, a], [-a, a]], zu: true }, rand, mauer: 'trocken' } }), // prettier-ignore
    eben = [platz(1, 0, 0, 3, 'mauer'), platz(2, 9, 4, 2, 'boeschung'), platz(3, 5, 1, 3, 'mauer-unten')],
    haus = [[-12, -6], [-5, -6], [-5, 3], [-12, 3]], // prettier-ignore
    weg = { id: 4, typ: 'boden-stufen', x: 0, y: 0, az: 90, o: { f: { p: [[0, 0], [9, 4]], b: 1.2 }, art: 'stein', rand: 'mauer', mauer: 'trocken' } }, // prettier-ignore
    wege = [],
    merke = FORMENREIN.merke(),
    lage = (o, dinge = [...eben, weg]) => {
      gefragt = 0;
      const K = FORMENREIN.aus(dinge, grund, { bleibt: [haus], wege, ...o }),
        n = gefragt,
        W = K.werke.map(({ z, kasten, art, id, laeufe }) => ({ z, kasten, art, id, laeufe })),
        H = Array.from({ length: 200 }, (_, i) => K.hoehe(-14 + (i % 20) * 1.5, -8 + Math.floor(i / 20) * 1.7));
      return { n, K: JSON.stringify([W, H, K.werke.map((_, i) => [K.bilanz(i), K.mauern(i)])]) };
    },
    a = lage({}),
    b = lage({ merke }),
    c = lage({ merke }),
    // the second place somewhere else: what comes before it stays, all after it is laid anew
    anders = [eben[0], { ...eben[1], x: 10 }, eben[2], weg],
    d = lage({}, anders),
    e = lage({ merke }, anders);
  assert.ok(JSON.parse(a.K)[0].length === 4 && a.n > 1000);
  assert.equal(b.K, a.K);
  assert.equal(c.K, a.K);
  assert.equal(b.n, a.n);
  assert.ok(c.n < a.n * 0.2, `${c.n} heights asked instead of ${a.n}`);
  assert.equal(e.K, d.K);
  assert.notEqual(d.K, a.K);
  // another house: nothing of the old one is left
  assert.equal(lage({ merke, bleibt: [] }).K, lage({ bleibt: [] }).K);
});

test('is a place inside an outline: the same as its distance says, and far outside nothing is measured', () => {
  const stern = Array.from({ length: 34 }, (_, i) => [(3 + (i % 2)) * Math.cos((i * Math.PI) / 17), (3 + (i % 2)) * Math.sin((i * Math.PI) / 17)]), // prettier-ignore
    OUT = [
      [[0, 0], [6, 0], [6, 4], [0, 4]], // prettier-ignore
      [[0, 0], [5, 1], [4.2, 5], [2, 2.5], [-1, 4]], // prettier-ignore
      [[-2, -2], [3, -2], [3, 0.5], [0.5, 0.5], [0.5, 3], [-2, 3]], // prettier-ignore
      stern,
    ];
  let innen = 0;
  for (const P of OUT) {
    const R = FORMENREIN.rand(P),
      A = FORMENREIN.rand(P),
      // (corners and places on the sides, too: those count as inside)
      Q = P.flatMap((a, i) => [a, [(a[0] + P[(i + 1) % P.length][0]) / 2, (a[1] + P[(i + 1) % P.length][1]) / 2]]);
    for (let i = 0; i < 1200; i++) Q.push([-6 + ((i * 7.31) % 14), -6 + ((i * 3.77) % 13)]);
    for (const [x, y] of Q) {
      assert.equal(R.drin(x, y), A.an(x, y) >= 0, `${x} ${y}`);
      innen += R.drin(x, y);
    }
    R.an(0.3, 0.2);
    const war = [R.x, R.y, R.i];
    assert.equal(R.drin(40, 1), false);
    assert.deepEqual([R.x, R.y, R.i], war);
  }
  assert.ok(innen > 300);
});

test('the earth a level place moves: the ground under a spot is asked for once, not before and after it', () => {
  let n = 0;
  const O = new Set(),
    grund = (x, y) => (n++, O.add(x + ' ' + y), 0.13 * x + 0.05 * y),
    platz = (id, x, rand) => ({ id, typ: 'boden-eben', x, y: 0, az: 20, o: { f: { p: [[-2, -2], [2, -2], [2, 2], [-2, 2]], zu: true }, rand, mauer: 'trocken' } }), // prettier-ignore
    weg = { id: 4, typ: 'boden-stufen', x: 0, y: 0, az: 90, o: { f: { p: [[0, 0], [8, 0]], b: 1.2 }, art: 'stein', rand: 'mauer', mauer: 'trocken' } }, // prettier-ignore
    K = FORMENREIN.aus([platz(1, 0, 'mauer'), platz(2, 8, 'boeschung'), weg], grund, { bleibt: [], wege: [] });
  for (let i = 0; i < 3; i++) {
    n = 0;
    O.clear();
    const B = K.bilanz(i);
    assert.ok(B.flaeche > 1 && O.size > 2000);
    assert.ok(n <= O.size * 1.05, `work ${i}: ${n} heights for ${O.size} spots`);
  }
});
