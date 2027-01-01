// one garden of a colony of allotments (viz3/src/grund/karte/schreber*.js): the small net’s sums, the outline laid through its answer, and who is asked in which order. All colonies here are invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { MVT } from '../../src/grund/daten/mvt.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { SCHREBER } from '../../src/grund/karte/schreber.js';
import { SCHREBERANLAGE } from '../../src/grund/karte/schreber_anlage.js';
import { SCHREBERBILD } from '../../src/grund/karte/schreber_bild.js';
import { SCHREBERHAUS } from '../../src/grund/karte/schreber_haus.js';
import { SCHREBERLAUBE } from '../../src/grund/karte/schreber_laube.js';
import { SCHREBERNETZ } from '../../src/grund/karte/schreber_netz.js';
import { SCHREBERUMRISS } from '../../src/grund/karte/schreber_umriss.js';
import { SCHREBERWAHL } from '../../src/grund/karte/schreber_wahl.js';

// numbers that look random and are the same every time
const zufall =
  (s = 7) =>
  () =>
    (s = (s * 16807) % 2147483647) / 2147483647;

// a net with made-up weights as the file has them, and its answer reckoned by the book: every weight by itself. F: [name, maps out, maps in, k, step, gap, what it is fed]
function buchnetz(F, s) {
  const z = zufall(s),
    lagen = [],
    teile = [],
    G = {};
  let an = 0;
  for (const [name, aus, ein, k, schritt, weit, von] of F) {
    const n = aus * ein * k * k,
      q = Int8Array.from({ length: n }, () => Math.round(z() * 254 - 127)),
      s = Float32Array.from({ length: aus }, () => 0.002 + 0.004 * z()),
      b = Float32Array.from({ length: aus }, () => z() - 0.5),
      rand = (4 - (n % 4)) % 4,
      w = Float32Array.from(q, (v, i) => v * s[Math.floor(i / (ein * k * k))]);
    teile.push(q, new Uint8Array(rand), s, b);
    lagen.push({ name, form: [aus, ein, k, k], an, skala: an + n + rand, schritt, weit, ...(von && { von }) });
    G[name] = { aus, ein, k, schritt, weit, w, b };
    an += n + rand + 8 * aus;
  }
  const bytes = new Uint8Array(an);
  let o = 0;
  for (const t of teile) (bytes.set(new Uint8Array(t.buffer), o), (o += t.byteLength));
  const falte = (name, F, m, relu = true) => {
      const { aus, ein, k, schritt, weit, w, b } = G[name],
        h = Math.ceil(m / schritt),
        A = new Float32Array(aus * h * h),
        r = (k - 1) / 2;
      for (let c = 0; c < aus; c++)
        for (let j = 0; j < h; j++)
          for (let i = 0; i < h; i++) {
            let s = b[c];
            for (let e = 0; e < ein; e++)
              for (let v = 0; v < k; v++)
                for (let u = 0; u < k; u++) {
                  const y = j * schritt + (v - r) * weit,
                    q = i * schritt + (u - r) * weit;
                  if (y >= 0 && q >= 0 && y < m && q < m) s += w[((c * ein + e) * k + v) * k + u] * F[(e * m + y) * m + q]; // prettier-ignore
                }
            A[(c * h + j) * h + i] = relu ? Math.max(0, s) : s;
          }
      return A;
    },
    dazu = (t, name, m) => falte(name, t, m).map((v, i) => v + t[i]),
    // twice as large, every cell four times
    doppelt = (t, m) => Float32Array.from({ length: 4 * t.length }, (_, q) => { const c = Math.floor(q / (4 * m * m)), j = Math.floor(q / (2 * m)) % (2 * m), i = q % (2 * m); return t[(c * m + (j >> 1)) * m + (i >> 1)]; }), // prettier-ignore
    samt = (a, b) => Float32Array.from({ length: a.length + b.length }, (_, i) => (i < a.length ? a[i] : b[i - a.length])); // prettier-ignore
  return { lagen, bytes: bytes.buffer, falte, dazu, doppelt, samt, z };
}
const nah = (ist, soll, was) => {
  assert.equal(ist.length, soll.length, was);
  for (let i = 0; i < soll.length; i++) assert.ok(Math.abs(ist[i] - soll[i]) < 1e-4, `${was} ${i}: ${ist[i]} ${soll[i]}`); // prettier-ignore
};
const sigma = v => 1 / (1 + Math.exp(-v)),
  // a browser without WebAssembly (or one that knows no four numbers at a time)
  ohneKern = fn => {
    const W = globalThis.WebAssembly;
    delete globalThis.WebAssembly;
    try {
      return fn();
    } finally {
      globalThis.WebAssembly = W;
    }
  };

test('the net of two scales: nine weights at a time give the same as one at a time, with steps and with gaps', () => {
  const B = buchnetz([['a', 3, 3, 3, 1, 1], ['b', 4, 3, 3, 2, 1], ['c', 5, 4, 3, 1, 1], ['d', 6, 5, 3, 2, 1], ['e', 6, 6, 3, 1, 2], ['f', 6, 6, 3, 1, 4], ['g', 6, 6, 3, 1, 8], ['h', 6, 6, 3, 1, 2], ['i', 4, 11, 3, 1, 1], ['z', 2, 4, 1, 1, 1]], 3), // prettier-ignore
    n = 40,
    x = Float32Array.from({ length: 3 * n * n }, () => B.z() * 2 - 1),
    k = B.falte('c', B.falte('b', B.falte('a', x, n), n), 20);
  let t = B.falte('d', k, 20);
  for (const l of 'efgh') t = B.dazu(t, l, 10);
  const soll = B.falte('z', B.falte('i', B.samt(B.doppelt(t, 10), k), 20), 20, false).map(sigma),
    rechne = () => SCHREBERNETZ.rechne(x, n, B.lagen, B.bytes);
  for (const ist of [rechne(), ohneKern(rechne)]) {
    assert.equal(ist.n, 20);
    nah(ist.kante, soll.slice(0, 400), 'kante');
    nah(ist.innen, soll.slice(400), 'innen');
    assert.equal(ist.mein, undefined);
  }
});

test('the net of three scales: it is told where the click is, and answers for the hut and for the one garden as well', () => {
  const B = buchnetz([['a', 3, 3, 3, 1, 1], ['b', 4, 3, 3, 2, 1], ['c', 5, 4, 3, 1, 1], ['d', 6, 5, 3, 2, 1], ['p', 6, 8, 1, 1, 1], ['e', 6, 6, 3, 1, 2], ['f', 6, 6, 3, 1, 4], ['u', 7, 6, 3, 2, 1], ['v', 7, 7, 3, 1, 1], ['w', 7, 7, 3, 1, 2], ['x', 7, 7, 3, 1, 4], ['y', 6, 7, 1, 1, 1], ['g', 6, 6, 3, 1, 1], ['h', 6, 6, 3, 1, 2], ['i', 5, 11, 3, 1, 1], ['z', 4, 5, 1, 1, 1]], 5), // prettier-ignore
    n = 40,
    x = Float32Array.from({ length: 3 * n * n }, () => B.z() * 2 - 1),
    k = B.falte('c', B.falte('b', B.falte('a', x, n), n), 20),
    // rings round the middle of the piece, by metres: it always is 72 m wide
    ring = weit => Float32Array.from({ length: 100 }, (_, q) => Math.exp(-(((Math.hypot((q % 10) + 0.5 - 5, Math.floor(q / 10) + 0.5 - 5) * 7.2) / weit) ** 2))); // prettier-ignore
  let t = B.falte('p', B.samt(B.samt(B.falte('d', k, 20), ring(4)), ring(11)), 10);
  for (const l of 'ef') t = B.dazu(t, l, 10);
  let u = B.falte('u', t, 10);
  for (const l of 'vwx') u = B.dazu(u, l, 5);
  const g = B.doppelt(B.falte('y', u, 5), 5);
  t = t.map((v, i) => v + g[i]);
  for (const l of 'gh') t = B.dazu(t, l, 10);
  const soll = B.falte('z', B.falte('i', B.samt(B.doppelt(t, 10), k), 20), 20, false).map(sigma),
    rechne = () => SCHREBERNETZ.rechne(x, n, B.lagen, B.bytes);
  for (const ist of [rechne(), ohneKern(rechne)]) {
    assert.equal(ist.n, 20);
    ['kante', 'innen', 'laube', 'mein'].forEach((name, i) => nah(ist[name] || [], soll.slice(400 * i, 400 * i + 400), name)); // prettier-ignore
  }
});

test('a net of any other build: its file says what each layer is fed, sums and maps of other scales as well', () => {
  const B = buchnetz([['eins', 4, 3, 3, 2, 1, ['bild']], ['zwei', 5, 6, 3, 2, 1, ['eins', 'klick']], ['drei', 5, 5, 3, 2, 1, ['zwei']], ['vier', 5, 5, 3, 1, 2, ['drei']], ['fuenf', 3, 14, 3, 1, 1, ['zwei+drei+vier', 'eins', 'drei']], ['z', 4, 3, 1, 1, 1, ['fuenf']]], 9), // prettier-ignore
    n = 40,
    x = Float32Array.from({ length: 3 * n * n }, () => B.z() * 2 - 1),
    ring = weit => Float32Array.from({ length: 400 }, (_, q) => Math.exp(-(((Math.hypot((q % 20) + 0.5 - 10, Math.floor(q / 20) + 0.5 - 10) * 3.6) / weit) ** 2))), // prettier-ignore
    eins = B.falte('eins', x, n),
    zwei = B.falte('zwei', B.samt(B.samt(eins, ring(4)), ring(11)), 20),
    drei = B.falte('drei', zwei, 10),
    vier = B.falte('vier', drei, 5),
    unten = B.doppelt(drei.map((v, i) => v + vier[i]), 5), // prettier-ignore
    summe = B.doppelt(zwei.map((v, i) => v + unten[i]), 10), // prettier-ignore
    fuenf = B.falte('fuenf', B.samt(B.samt(summe, eins), B.doppelt(B.doppelt(drei, 5), 10)), 20),
    soll = B.falte('z', fuenf, 20, false).map(sigma),
    ist = SCHREBERNETZ.rechne(x, n, B.lagen, B.bytes);
  assert.equal(ist.n, 20);
  ['kante', 'innen', 'laube', 'mein'].forEach((name, i) => nah(ist[name] || [], soll.slice(400 * i, 400 * i + 400), name)); // prettier-ignore
});

test('a net that is told more than the photo: known maps go to the layers that ask for them; its last layer says which one of its classes it is', () => {
  const B = buchnetz([['eins', 4, 3, 3, 2, 1, ['bild']], ['zwei', 5, 6, 3, 1, 1, ['eins', 'karte']], ['z', 3, 7, 1, 1, 1, ['zwei', 'karte']]], 9), // prettier-ignore
    n = 24,
    x = Float32Array.from({ length: 3 * n * n }, () => B.z() * 2 - 1),
    karte = Float32Array.from({ length: (2 * n * n) / 4 }, () => B.z() * 2 - 1),
    soll = B.falte('z', B.samt(B.falte('zwei', B.samt(B.falte('eins', x, n), karte), 12), karte), 12, false),
    namen = ['pflaster', 'dach', 'rasen'],
    lagen = B.lagen.map(l => (l.name === 'z' ? { ...l, namen, eine: true } : l));
  for (const ist of [
    SCHREBERNETZ.rechne(x, n, lagen, B.bytes, karte),
    ohneKern(() => SCHREBERNETZ.rechne(x, n, lagen, B.bytes, karte)),
  ]) {
    assert.equal(ist.karten.length, 3);
    for (let q = 0; q < 144; q++) {
      const e = [0, 1, 2].map(c => Math.exp(soll[c * 144 + q])),
        s = e[0] + e[1] + e[2];
      namen.forEach((name, c) => assert.ok(Math.abs(ist[name][q] - e[c] / s) < 1e-4, `${name} ${q}: ${ist[name][q]} ${e[c] / s}`)); // prettier-ignore
    }
  }
});

test('where the browser can, the small kernel reckons several times as fast as plain JavaScript', () => {
  const B = buchnetz([['a', 8, 3, 3, 1, 1], ['b', 24, 8, 3, 2, 1], ['c', 32, 24, 3, 1, 1], ['d', 40, 32, 3, 2, 1], ['e', 40, 40, 3, 1, 2], ['f', 40, 40, 3, 1, 4], ['g', 40, 40, 3, 1, 8], ['h', 40, 40, 3, 1, 2], ['i', 24, 72, 3, 1, 1], ['z', 2, 24, 1, 1, 1]], 9), // prettier-ignore
    n = 96,
    x = Float32Array.from({ length: 3 * n * n }, () => B.z() * 2 - 1),
    rechne = () => SCHREBERNETZ.rechne(x, n, B.lagen, B.bytes),
    dauer = fn => {
      const t = performance.now();
      fn();
      return performance.now() - t;
    },
    // (the best of five, in turns: the machine has other things to do as well, and they slow down both)
    L = [0, 1, 2, 3, 4].map(() => [dauer(rechne), dauer(() => ohneKern(rechne))]),
    [schnell, langsam] = [0, 1].map(k => Math.min(...L.map(l => l[k])));
  assert.ok(schnell * 2.5 < langsam, `${schnell.toFixed(0)} ms, without ${langsam.toFixed(0)} ms`);
});

test('a photo in bright sun and the same one in haze say the same to the net', () => {
  const z = zufall(5),
    n = 24,
    A = Uint8ClampedArray.from({ length: 4 * n * n }, (_, i) => (i % 4 === 3 ? 255 : 60 + 100 * z())),
    B = A.map((v, i) => (i % 4 === 3 ? 255 : 40 + v * 0.5)),
    a = SCHREBERNETZ.norm(A, n),
    b = SCHREBERNETZ.norm(B, n);
  assert.ok(Math.abs(a.reduce((s, v) => s + v, 0)) < 0.01);
  assert.ok(Math.max(...a.map((v, i) => Math.abs(v - b[i]))) < 0.5);
});

// an invented garden: the two maps the net would give for it (a little blurred), n × n cells
function einGarten(P, { n = 144, flau = 0.9 } = {}) {
  const M = new Float32Array(n * n),
    K = new Float32Array(n * n),
    S = P.map((a, i) => [a, P[(i + 1) % P.length]]);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i + 0.5,
        y = j + 0.5;
      let d = 1e9,
        drin = false;
      for (const [a, b] of S) {
        const u = [b[0] - a[0], b[1] - a[1]],
          t = Math.max(0, Math.min(1, ((x - a[0]) * u[0] + (y - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2)));
        d = Math.min(d, Math.hypot(a[0] + t * u[0] - x, a[1] + t * u[1] - y));
        if (a[1] > y !== b[1] > y && x < (u[0] * (y - a[1])) / u[1] + a[0]) drin = !drin;
      }
      M[j * n + i] = 0.03 + 0.92 / (1 + Math.exp((drin ? -d : d) / flau));
      K[j * n + i] = 0.8 * Math.exp(-((d / 1.2) ** 2));
    }
  return { M, K, n };
}
const gedreht = (P, grad, x = 72, y = 72) => { const c = Math.cos((grad * Math.PI) / 180), s = Math.sin((grad * Math.PI) / 180); return P.map(([u, v]) => [x + c * u - s * v, y + s * u + c * v]); }, // prettier-ignore
  // what two outlines of any shape have in common, by cells
  deckt = (A, B) => { const drin = (P, x, y) => { let s = false; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) s = !s; } return s; }; let u = 0, s = 0; for (let y = 0.2; y < 144; y += 0.4) for (let x = 0.2; x < 144; x += 0.4) { const a = drin(A, x, y), b = drin(B, x, y); u += a || b; s += a && b; } return s / u; }; // prettier-ignore

// an invented colony: rows of gardens on both sides of paths, turned by some degrees. → the two maps the net would give, and its gardens
function kolonie({ n = 144, mpp = 0.5, grad = 17, b = 12, h = 22, weg = 2.5, luecken = 0, striche = 0, s = 11 } = {}) {
  const z = zufall(s),
    K = new Float32Array(n * n),
    I = new Float32Array(n * n),
    w = (grad * Math.PI) / 180,
    dreh = (x, y) => [n / 2 + (Math.cos(w) * x - Math.sin(w) * y) / mpp, n / 2 + (Math.sin(w) * x + Math.cos(w) * y) / mpp], // prettier-ignore
    strich = (p, q, v) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (let t = 0; t <= l; t += 0.25)
        for (const [dx, dy] of [
          [0, 0],
          [0.6, 0],
          [-0.6, 0],
          [0, 0.6],
          [0, -0.6],
        ]) {
          // prettier-ignore
          const x = Math.floor(p[0] + ((q[0] - p[0]) * t) / l + dx),
            y = Math.floor(p[1] + ((q[1] - p[1]) * t) / l + dy);
          if (x >= 0 && y >= 0 && x < n && y < n) K[y * n + x] = Math.max(K[y * n + x], v);
        }
    },
    G = [];
  for (let r = -3; r < 3; r++)
    for (let i = -5; i < 5; i++) {
      const y = r * h + Math.floor((r + 4) / 2) * weg - 2 * weg - h / 2,
        x = i * b - b / 3,
        P = [dreh(x, y), dreh(x + b, y), dreh(x + b, y + h), dreh(x, y + h)];
      G.push(P);
      P.forEach((p, k) => strich(p, P[(k + 1) % 4], z() < luecken ? 0.12 : 0.55 + 0.4 * z()));
      for (let u = 0.25; u < b; u += 0.3) for (let v = 0.25; v < h; v += 0.3) { const [a, c] = dreh(x + u, y + v).map(Math.floor); if (a >= 0 && c >= 0 && a < n && c < n) I[c * n + a] = 1; } // prettier-ignore
    }
  for (let i = 0; i < striche; i++) {
    const p = [z() * n, z() * n],
      a = z() * 6.3,
      l = (3 + 6 * z()) / mpp;
    strich(p, [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l], 0.6);
  }
  return { K, I, n, mpp, G };
}
const mitte = P => [0, 1].map(i => P.reduce((s, p) => s + p[i], 0) / P.length),
  ganz = (P, n) => P.every(p => p.every(v => v > 4 && v < n - 4));

test('one garden of an invented colony is found from any place in it, whichever way the rows run', () => {
  let zahl = 0;
  for (const grad of [0, 17, 41, 78]) {
    const { K, I, n, mpp, G } = kolonie({ grad });
    for (const P of G.filter(P => ganz(P, n)).slice(0, 12)) {
      const [x, y] = mitte(P),
        L = SCHREBERWAHL.waehle({ kante: K, innen: I, mein: einGarten(P).M, n }, mpp, x + 3 * Math.cos(zahl), y + 5 * Math.sin(zahl)); // prettier-ignore
      zahl++;
      assert.ok(L.length >= 1 && L[0].P.length === 4, `${grad}°: ${L[0] && L[0].P.length} corners`);
      assert.ok(SCHREBERWAHL.deckt(L[0].P, P, n) > 0.88, `${grad}°: ${SCHREBERWAHL.deckt(L[0].P, P, n).toFixed(2)}`);
    }
  }
  assert.ok(zahl > 30, String(zahl));
});

test('… and mostly also where the net cannot tell it from its neighbour, a fifth of the hedges is missing and other lines run about', () => {
  let gut = 0,
    zahl = 0;
  for (const s of [3, 8, 21, 34]) {
    const { K, I, n, mpp, G } = kolonie({ grad: 29, luecken: 0.2, striche: 40, s });
    G.forEach((P, i) => {
      if (!ganz(P, n)) return;
      // (the next one in the row, nearly as sure as the garden itself)
      const N = G[i % 10 === 9 ? i - 1 : i + 1],
        b = einGarten(N).M,
        M = einGarten(P).M.map((v, i) => Math.max(0.62 * v, 0.52 * b[i])),
        L = SCHREBERWAHL.waehle({ kante: K, innen: I, mein: M, n }, mpp, ...mitte(P));
      zahl++;
      if (L.slice(0, 2).some(q => SCHREBERWAHL.deckt(q.P, P, n) > 0.75)) gut++;
      // (four proposals at the most, none twice)
      assert.ok(L.length <= 4);
      for (let i = 0; i < L.length; i++)
        for (let k = 0; k < i; k++) assert.ok(SCHREBERWAHL.deckt(L[i].P, L[k].P, n) < 0.75);
    });
  }
  // (the outlines hold both gardens for one here: only the rectangles know better)
  assert.ok(gut / zahl > 0.75, `${gut} of ${zahl}`);
});

test('where nothing parts anything from anything, no garden is made up', () => {
  const leer = new Float32Array(144 * 144);
  assert.deepEqual(SCHREBERWAHL.waehle({ kante: leer, innen: leer.map(() => 1), mein: leer, n: 144 }, 0.5, 72, 72), []); // prettier-ignore
});

// a photo of that colony whose colours tell where one looks, and a net that knows the colony’s maps by heart: it answers for the very piece it is shown, and writes down where that was
const ortsfoto = (b, h) => Uint8ClampedArray.from({ length: 4 * b * h }, (_, k) => [((k >> 2) % b) / 2, Math.floor((k >> 2) / b) / 2, 90, 255][k & 3]); // prettier-ignore
function kennt({ K, I, n }, P, [bx, by], jePixel, stoer = () => 1) {
  const blicke = [],
    M = einGarten(P).M;
  return {
    blicke,
    netz: async (d, m) => {
      assert.deepEqual([d.length, m], [4 * 288 * 288, 288]);
      const f = (i, j, c) => 2 * d[4 * (j * m + i) + c],
        um = f(m - 1, 144, 0) > f(0, 144, 0) ? 1 : -1,
        x = (f(143, 143, 0) + f(144, 144, 0)) / 2,
        y = (f(143, 143, 1) + f(144, 144, 1)) / 2,
        nr = blicke.push([x, y, um]),
        v = (A, i, j) => (i < 0 || j < 0 || i >= n || j >= n ? 0 : A[Math.floor(j) * n + Math.floor(i)]),
        teil = (A, w = 1) => Float32Array.from({ length: n * n }, (_, k) => w * v(A, n / 2 + (x - bx) * jePixel + um * ((k % n) + 0.5 - n / 2), n / 2 + (y - by) * jePixel + Math.floor(k / n) + 0.5 - n / 2)); // prettier-ignore
      return { kante: teil(K), innen: teil(I), laube: teil(I, 0.5), mein: teil(M, stoer(nr)), n };
    },
  };
}

test('a photo of any size: the outline comes back in its own pixels, after a second look with the garden in the middle', async () => {
  const W = kolonie({ grad: 12 }),
    P = W.G.filter(P => ganz(P, W.n)).sort((a, b) => Math.hypot(...mitte(a).map(v => v - 72)) - Math.hypot(...mitte(b).map(v => v - 72)))[0], // prettier-ignore
    // (0.2 m a pixel, the colony’s middle at 240, 230; the net looks at 72 m round the click in its own size)
    im = ([a, b]) => [240 + (a - 72) * 2.5, 230 + (b - 72) * 2.5],
    soll = P.map(im),
    [mx, my] = mitte(soll),
    N = kennt(W, P, [240, 230], 0.4),
    L = await SCHREBERBILD.finde(ortsfoto(480, 460), 480, 460, 0.2, [mx + 14, my - 20], N);
  assert.ok(SCHREBERWAHL.deckt(L[0].P, soll, 480) > 0.85, String(SCHREBERWAHL.deckt(L[0].P, soll, 480)));
  // the first look round the click, the second round the garden and mirrored
  assert.deepEqual(N.blicke.map(b => b[2]), [1, -1]); // prettier-ignore
  assert.ok(Math.hypot(N.blicke[0][0] - mx - 14, N.blicke[0][1] - my + 20) < 2.5, String(N.blicke[0]));
  assert.ok(Math.hypot(N.blicke[1][0] - mx, N.blicke[1][1] - my) < 5, `${N.blicke[1]} not ${mx},${my}`);
});

test('two looks at a garden: both count the same, and where only one has seen something it counts alone', async () => {
  const W = kolonie({ grad: 0 }),
    P = W.G.filter(P => ganz(P, W.n)).sort((a, b) => Math.hypot(...mitte(a).map(v => v - 72)) - Math.hypot(...mitte(b).map(v => v - 72)))[0], // prettier-ignore
    N = kennt(W, P, [240, 230], 0.5, nr => [0.9, 0.5][nr - 1]),
    [mx, my] = mitte(P).map((v, i) => [240, 230][i] + (v - 72) * 2),
    r = await SCHREBERBILD.karten(ortsfoto(480, 460), 480, 460, 0.25, [mx - 16, my + 12], N),
    [u, v] = [r.x - mx, r.y - my];
  assert.equal(r.n, 144);
  assert.ok(Math.hypot(u, v) < 4, `${u}, ${v} from the middle of the garden`);
  // in the garden the mean of 0.9 and 0.5 of the same; the hut’s map comes along
  const mal = 0.7 * einGarten(P).M[72 * 144 + 72];
  assert.ok(Math.abs(r.mein[72 * 144 + 72] - mal) < 0.03, `${r.mein[72 * 144 + 72]} not ${mal}`);
  assert.equal(r.laube[72 * 144 + 72], 0.5);
  // the click lay to the left of the middle: at the right rim only the second look has seen anything
  assert.ok(
    r.innen.every(w => w === 0 || w === 1 || w === 0.5),
    'half where the looks disagree by a cell'
  );
  assert.ok(r.innen.filter((w, i) => i % 144 > 138).some(w => w === 1));
  // nothing there to put into the middle: the second look goes where the first one went
  const leer = kennt(W, P, [240, 230], 0.5, () => 0);
  await SCHREBERBILD.karten(ortsfoto(480, 460), 480, 460, 0.25, [mx - 16, my + 12], leer);
  assert.deepEqual(leer.blicke[0].slice(0, 2).map(Math.round), leer.blicke[1].slice(0, 2).map(Math.round));
});

test('a garden gets as many corners as it has: four, five where a way cuts one off, six for an L, slanting sides', () => {
  const FORMEN = {
    rechteck: [[-12, -20], [12, -20], [12, 20], [-12, 20]], // prettier-ignore
    'ecke ab': [[-12, -20], [4, -20], [12, -11], [12, 20], [-12, 20]], // prettier-ignore
    winkel: [[-14, -20], [14, -20], [14, 4], [2, 4], [2, 20], [-14, 20]], // prettier-ignore
    schräg: [[-12, -20], [13, -13], [12, 20], [-12, 24]], // prettier-ignore
  };
  for (const [name, F] of Object.entries(FORMEN))
    for (const grad of [0, 23, 58]) {
      const P = gedreht(F, grad),
        { M, K, n } = einGarten(P),
        r = SCHREBERUMRISS.leg(M, K, n, 72, 72);
      assert.equal(r.P.length, F.length, `${name}, ${grad}°`);
      assert.ok(deckt(r.P, P) > 0.95, `${name}, ${grad}°: ${deckt(r.P, P).toFixed(3)}`);
    }
});

test('a corner that lies on the way is cut off where the way runs, one that is only a little too far out is not', () => {
  const ganz4 = [[-12, -20], [12, -20], [12, 20], [-12, 20]], // prettier-ignore
    ab = [[-12, -20], [5, -20], [12, -13], [12, 20], [-12, 20]], // prettier-ignore
    schraeg = [[-12, -20], [12, -14], [12, 20], [-12, 20]]; // prettier-ignore
  for (const grad of [0, 23, 58, 140]) {
    // the piece the net holds for this garden has all four corners; what it says of “inside of any garden” knows the way
    const m = einGarten(gedreht(ganz4, grad)),
      erster = F => SCHREBERWAHL.waehle({ kante: m.K, innen: einGarten(gedreht(F, grad)).M, mein: m.M, n: 144 }, 0.5, 72, 72)[0].P; // prettier-ignore
    const P = erster(ab);
    assert.equal(P.length, 5, `${grad}°: cut`);
    for (const q of gedreht(ab, grad)) assert.ok(Math.min(...P.map(p => Math.hypot(p[0] - q[0], p[1] - q[1]))) < 2.3, `${grad}°: ${q.map(Math.round)}`); // prettier-ignore
    assert.ok(deckt(P, gedreht(ab, grad)) > 0.97, `${grad}°: ${deckt(P, gedreht(ab, grad)).toFixed(3)}`);
    assert.equal(erster(ganz4).length, 4, `${grad}°: nothing to cut`);
    assert.equal(erster(schraeg).length, 4, `${grad}°: a side that slants is no cut corner`);
  }
});

test('two pieces on the map: the one under the click counts, the other pulls at nothing', () => {
  const A = gedreht([[-10, -16], [10, -16], [10, 16], [-10, 16]], 10, 60, 72), // prettier-ignore
    B = gedreht([[-9, -14], [9, -14], [9, 14], [-9, 14]], 10, 100, 80), // prettier-ignore
    a = einGarten(A),
    b = einGarten(B),
    M = a.M.map((v, i) => Math.max(v, b.M[i])),
    K = a.K.map((v, i) => Math.max(v, b.K[i]));
  assert.ok(deckt(SCHREBERUMRISS.leg(M, K, 144, 60, 72).P, A) > 0.93);
  assert.ok(deckt(SCHREBERUMRISS.leg(M, K, 144, 100, 80).P, B) > 0.93);
});

test('nothing on the map, or a crumb: no outline', () => {
  const n = 144,
    K = new Float32Array(n * n),
    M = new Float32Array(n * n);
  assert.equal(SCHREBERUMRISS.leg(M, K, n, 72, 72), null);
  for (let j = 70; j < 74; j++) for (let i = 70; i < 74; i++) M[j * n + i] = 0.9;
  assert.equal(SCHREBERUMRISS.leg(M, K, n, 72, 72), null);
});

// ---------------- the hut ----------------
const kiste = (x, y, b, t, grad) => gedreht([[-b / 2, -t / 2], [b / 2, -t / 2], [b / 2, t / 2], [-b / 2, t / 2]], grad, x, y), // prettier-ignore
  // the map of roofs for some huts, as the net gives it: sure in their middle, soft at their edges
  dachkarte = (...K) => K.map(P => einGarten(P, { flau: 0.7 }).M).reduce((a, b) => a.map((v, i) => Math.max(v, b[i]))),
  masse = P => { const l = [0, 1].map(i => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])); return { lang: Math.max(...l), kurz: Math.min(...l), mitte: mitte(P) }; }; // prettier-ignore

test('a roof on the map becomes a rectangle: its place, its size, its turn', () => {
  for (const [b, t, grad] of [
    [12, 9, 0],
    [11, 8, 31],
    [8, 8, 45],
    [14, 7, 77],
    [6, 5, 12],
  ]) {
    // prettier-ignore
    const P = kiste(70, 80, b, t, grad),
      L = SCHREBERLAUBE.daecher(dachkarte(P), 144);
    assert.equal(L.length, 1, `${b} × ${t}, ${grad}°`);
    const m = masse(L[0].P);
    assert.ok(Math.hypot(m.mitte[0] - 70, m.mitte[1] - 80) < 0.5, `place: ${m.mitte}`);
    // (half a metre is one cell of the map; its soft rim is left out)
    assert.ok(Math.abs(m.lang - b) < 1.2 && Math.abs(m.kurz - t) < 1.2, `size: ${m.lang} × ${m.kurz}, ${b} × ${t}`); // prettier-ignore
    assert.ok(deckt(L[0].P, P) > 0.76, `${b} × ${t}, ${grad}°: ${deckt(L[0].P, P).toFixed(2)}`);
    assert.ok(L[0].sicher > 0.5 && L[0].sicher <= 1);
  }
});

test('two huts a metre apart are two, a crumb is none', () => {
  const L = SCHREBERLAUBE.daecher(dachkarte(kiste(50, 50, 10, 8, 20), kiste(62.5, 54.5, 10, 8, 20), kiste(100, 100, 2, 2, 0)), 144); // prettier-ignore
  assert.equal(L.length, 2);
  assert.deepEqual(SCHREBERLAUBE.daecher(new Float32Array(144 * 144), 144), []);
});

test('two huts that touch at a corner are two, not one that stands slanting between them; a hut with a porch is one', () => {
  for (const grad of [0, 20]) {
    const um = (x, y, b, t) => kiste(70 + x * Math.cos((grad * Math.PI) / 180) - y * Math.sin((grad * Math.PI) / 180), 70 + x * Math.sin((grad * Math.PI) / 180) + y * Math.cos((grad * Math.PI) / 180), b, t, grad), // prettier-ignore
      [A, B] = [um(-6, -5, 12, 9), um(5, 4, 11, 12)],
      L = SCHREBERLAUBE.daecher(dachkarte(A, B), 144);
    assert.equal(L.length, 2, `${grad}°`);
    for (const P of [A, B]) assert.ok(L.some(d => deckt(d.P, P) > 0.7), `${grad}°: ${L.map(d => deckt(d.P, P).toFixed(2))}`); // prettier-ignore
    assert.equal(SCHREBERLAUBE.daecher(dachkarte(um(0, 0, 14, 10), um(8.5, -2, 4, 5)), 144).length, 1, `a porch, ${grad}°`); // prettier-ignore
  }
});

// a garden of 12 × 24 m, 40 m east of the place: its hut, a shed, and the hut of a neighbour
const GARTEN = { ort: { lon: 11.045, lat: 50.975 }, grenze: [[34, -12], [46, -12], [46, 12], [34, 12]] }, // prettier-ignore
  // (a net that has always seen the same roofs; every second look at a place is a mirrored one)
  sieht = (...K) => { const D = dachkarte(...K), S = D.map((_, i) => D[i - 2 * (i % 144) + 143]); let nr = 0; return async (d, n) => (assert.deepEqual([d.length, n], [4 * 288 * 288, 288]), { n: 144, mein: new Float32Array(144 * 144), innen: new Float32Array(144 * 144).fill(1), laube: nr++ % 2 ? S : D }); }, // prettier-ignore
  netz = sieht(kiste(74, 60, 11, 9, 5), kiste(82, 90, 5, 4.6, 5), kiste(104, 62, 10, 8, 5)),
  // (the federal map knows no colony there: tests ask nobody)
  leer = async () => new Response('', { status: 404 }),
  foto = { fragen: [], bild: async o => (foto.fragen.push(o), { data: { data: new Uint8ClampedArray(4 * 384 * 384).fill(90), width: 384, height: 384 }, x0: o.kasten[0], y0: o.kasten[3], mProPx: o.mProPx, quelle: { was: 'Luftbild', von: 'Land', lizenz: 'dl-de/by-2-0', link: 'https://example.org' } }) }; // prettier-ignore

test('the huts of a garden come as houses of the packet: walls below the roof, the ridge along the longer side', async () => {
  const r = await SCHREBERLAUBE.hole(GARTEN, { holen: leer, bild: foto.bild, netz });
  // the photo is asked for round the middle of the garden, 96 m wide: room for a second look a little beside
  assert.deepEqual(foto.fragen[0].kasten.map(Math.round), [-8, -48, 88, 48]);
  assert.equal(r.eigene.length, 2);
  const [laube, schuppen] = r.eigene;
  assert.deepEqual([laube.typ, laube.funktion, laube.quelle, schuppen.funktion], ['haus', 'laube', 'luftbild', 'schuppen']); // prettier-ignore
  // (74, 60) in cells of half a metre from the north west corner: one metre east and six north of the middle
  const m = masse(laube.grundriss);
  assert.ok(Math.hypot(m.mitte[0] - 41, m.mitte[1] - 6) < 0.3, `${m.mitte}`);
  assert.ok(Math.abs(m.lang - 5) < 0.55 && Math.abs(m.kurz - 4) < 0.55, `${m.lang} × ${m.kurz}`); // (half a metre)
  // On the map it seems to stand askew by five degrees. Huts stand parallel to a side of their garden, nine of ten within two degrees: so does this one
  assert.equal(laube.az, 90);
  assert.ok(laube.dach === 'sattel' && laube.traufe > 1.9 && laube.first > laube.traufe + 0.4 && laube.first < 3.6);
  for (const h of r.eigene) assert.equal(typeof GRUND.ding(h), 'object', String(GRUND.ding(h)));
  assert.equal(r.andere.length, 1);
  assert.equal(r.quelle.was, 'Lauben, abgelesen vom Luftbild');
});

test('a garden that lies askew: its hut is turned with it', async () => {
  const schief = gedreht(GARTEN.grenze.map(([x, y]) => [x - 40, y]), 8, 40, 0), // prettier-ignore
    r = await SCHREBERLAUBE.hole({ ...GARTEN, grenze: schief }, { holen: leer, bild: foto.bild, netz: sieht(kiste(74, 60, 11, 9, -5)) }); // prettier-ignore
  // (eight degrees to the left, as the garden; on the map that has its south below it is minus eight)
  assert.equal(r.eigene.length, 1);
  assert.ok(Math.abs(r.eigene[0].az - 82) < 0.2, `${r.eigene[0].az}`);
});

test('two huts back to back on the border are one roof on the photo: each garden gets its own', async () => {
  // (two that touch at a corner within one garden: two finds as well)
  const zwei = await SCHREBERLAUBE.hole({ ...GARTEN, grenze: [[30, -12], [50, -12], [50, 12], [30, 12]] }, { holen: leer, bild: foto.bild, netz: sieht(kiste(66, 67, 12, 9, 0), kiste(77, 76, 11, 12, 0)) }); // prettier-ignore
  assert.equal(zwei.eigene.length, 2);
  // (42 to 51 m east, the border at 46)
  const r = await SCHREBERLAUBE.hole(GARTEN, { holen: leer, bild: foto.bild, netz: sieht(kiste(85, 60, 18, 8, 0)) }),
    wo = L => L.map(h => mitte(h.grundriss).map(Math.round).join(' '));
  assert.deepEqual([wo(r.eigene), wo(r.andere)], [['44 6'], ['49 6']]);
  for (const [x] of r.eigene[0].grundriss) assert.ok(x < 46, `over the border: ${x}`);
  const m = masse(r.eigene[0].grundriss);
  assert.ok(Math.abs(m.lang - 3.6) < 0.5 && Math.abs(m.kurz - 3.4) < 0.5, `${m.lang} × ${m.kurz}`);
  // a hut whose eaves, or whose garden’s drawn border, are half a metre off stays one hut, and so does one a border runs through askew
  const ganz = await SCHREBERLAUBE.hole(GARTEN, { holen: leer, bild: foto.bild, netz: sieht(kiste(80, 60, 10, 8, 0)) });
  assert.deepEqual([wo(ganz.eigene), ganz.andere.length], [['44 6'], 0]);
  assert.ok(Math.abs(masse(ganz.eigene[0].grundriss).lang - 4.5) < 0.5);
  const quer = [[34, -12], [38, -12], [50, 12], [34, 12]], // prettier-ignore
    q = await SCHREBERLAUBE.hole({ ...GARTEN, grenze: quer }, { holen: leer, bild: foto.bild, netz: sieht(kiste(80, 72, 9, 14, 0)) }); // prettier-ignore
  assert.equal(q.eigene.length + q.andere.length, 1);
});

test('how sure a hut is: a clear roof is there, a faint one is left out and drawn by whoever knows it', async () => {
  const hell = sieht(kiste(74, 60, 11, 9, 0)),
    blass = async (d, n) => { const r = await hell(d, n); return { ...r, laube: r.laube.map(v => 0.7 * v) }; }, // prettier-ignore
    [a, b] = [await SCHREBERLAUBE.hole(GARTEN, { holen: leer, bild: foto.bild, netz: hell }), await SCHREBERLAUBE.hole(GARTEN, { holen: leer, bild: foto.bild, netz: blass })]; // prettier-ignore
  // (of those the map is 0.65 sure of every second one is a hut, of those it is 0.85 sure of nineteen in twenty)
  assert.ok(a.eigene[0].sicher > 0.8 && a.eigene[0].sicher < 1, String(a.eigene[0].sicher));
  assert.deepEqual([b.eigene, b.andere], [[], []]);
});

test('a bed of dark soil throws no shadow: where the other huts of the photo throw theirs it is no hut, unless the net is very sure', async () => {
  // a hut of 5.5 × 4.5 m and a bed as large, both seen equally well by the net; next door a hut it is sure of
  const [huette, beet, nachbar] = [[41, 6], [39, -6], [57, 5]], // prettier-ignore
    wiese = schatten => async o => {
      const F = await foto.bild(o),
        mal = ([x, y], v, b = 5.5, t = 4.5) => { for (let j = 0; j < 384; j++) for (let i = 0; i < 384; i++) if (Math.abs(F.x0 + (i + 0.5) / 4 - x) < b / 2 && Math.abs(F.y0 - (j + 0.5) / 4 - y) < t / 2) F.data.data.fill(v, 4 * (j * 384 + i), 4 * (j * 384 + i) + 3); }; // prettier-ignore
      if (schatten) for (const [x, y] of [huette, nachbar]) mal([x, y + 1.5], 40);
      for (const q of [huette, nachbar]) mal(q, 135);
      // (a dark hedge runs along the bed, but not where the huts throw their shadow)
      mal(beet, 80);
      mal([beet[0] - 3.75, beet[1]], 30, 2, 6);
      return F;
    },
    dach3 = sieht(kiste(74, 60, 11, 9, 0), kiste(70, 84, 11, 9, 0), kiste(106, 62, 11, 9, 0)),
    // (so sure of the hut next door, and so sure of what stands in the garden)
    sieht3 = (dort, hier) => async (d, n) => { const r = await dach3(d, n); return { ...r, laube: r.laube.map((v, i) => Math.min(1, v * (i % 144 > 46 && i % 144 < 98 ? hier : dort))) }; }, // prettier-ignore
    orte = async (bild, netz) => (await SCHREBERLAUBE.hole(GARTEN, { holen: leer, bild, netz })).eigene.map(h => masse(h.grundriss).mitte.map(Math.round)).sort(); // prettier-ignore
  assert.deepEqual(await orte(wiese(true), sieht3(1.15, 0.95)), [huette]);
  assert.deepEqual(await orte(wiese(true), sieht3(1.15, 1.15)), [beet, huette]);
  // (under clouds nothing throws one: then nobody is asked for it)
  assert.deepEqual(await orte(wiese(false), sieht3(1.15, 0.95)), [beet, huette]);
});

test('no photo, no net: no huts, and nobody is disturbed by it', async () => {
  assert.equal(await SCHREBERLAUBE.hole(GARTEN, { holen: leer, bild: async () => null, netz }), null);
  assert.equal(
    await SCHREBERLAUBE.hole(GARTEN, { holen: leer, bild: async () => Promise.reject(new Error('busy')), netz }),
    null
  );
  assert.equal(await SCHREBERLAUBE.hole(GARTEN, { holen: leer, bild: foto.bild, netz: async () => Promise.reject(new Error('404')) }), null); // prettier-ignore
});

test('in step 3 the hut is a find like the trees on the photo, and no tree is looked for on a roof', async () => {
  const r = await SCHREBERLAUBE.hole(GARTEN, { holen: leer, bild: foto.bild, netz }),
    baum = { typ: 'baum', x: 40, y: -6, krone: 4, hoehe: 6, quelle: 'luftbild', sicher: 0.7 },
    fragen = [],
    // (the list a finder gives carries things of its own: hochfund.js)
    sucht = async (bild, o) => (fragen.push(o), Object.assign([baum], { kahl: true, quelle: { was: 'Höhen' } })),
    haus = { typ: 'haus', grundriss: [[0, 0], [5, 0], [5, 5], [0, 5]] }, // prettier-ignore
    L = await SCHREBERLAUBE.samt(Promise.resolve(r), sucht)('bild', { grenze: GARTEN.grenze, haeuser: [haus] });
  assert.deepEqual(L.map(d => d.typ + (d.funktion || '')), ['baum', 'hauslaube', 'hausschuppen']); // prettier-ignore
  assert.ok(L.kahl && L.quelle.was === 'Höhen');
  assert.deepEqual([fragen[0].haeuser.length, fragen[0].haeuser[0], fragen[0].grenze], [4, haus, GARTEN.grenze]);
  // nothing found, or it takes too long: the finder alone
  assert.equal((await SCHREBERLAUBE.samt(null, sucht)('bild', { haeuser: [] })).length, 1);
  assert.equal((await SCHREBERLAUBE.samt(new Promise(() => {}), sucht, 0.05)('bild', { haeuser: [] })).length, 1);
});

test('the huts of the neighbours stand round the garden, where no map has a house already', async () => {
  const r = await SCHREBERLAUBE.hole(GARTEN, { holen: leer, bild: foto.bild, netz }),
    nackt = { ...GARTEN, bestand: [], umgebung: { radius: 60, haeuser: [] }, quellen: [] },
    p = SCHREBERLAUBE.trageEin(nackt, r);
  assert.deepEqual([nackt.umgebung.haeuser.length, p.umgebung.haeuser.length, p.umgebung.radius], [0, 1, 60]);
  assert.equal(p.quellen.length, 1);
  // the same hut drawn on a map, a little beside: that one stays alone
  const da = { typ: 'haus', funktion: 'gartenhaus', grundriss: r.andere[0].grundriss.map(([x, y]) => [x + 0.8, y - 0.5]) }, // prettier-ignore
    q = SCHREBERLAUBE.trageEin({ ...nackt, umgebung: { radius: 60, haeuser: [da] } }, r);
  assert.deepEqual(q.umgebung.haeuser, [da]);
  assert.equal(SCHREBERLAUBE.trageEin(nackt, null), nackt);
});

// ---------------- the whole colony round the garden ----------------
// the federal map with one colony in it: a ring in metres round the place, and holes in it
const karte =
    (ring, ...loecher) =>
    async url => {
      const [x, y] = url.match(/15\/(\d+)\/(\d+)\.pbf$/).slice(1).map(Number), // prettier-ignore
      zu = R => R.map(([a, b]) => { const [u, v] = GRUNDGEO.kachel(15, ...GRUNDGEO.grad(GARTEN.ort, a, b)); return [(u - x) * 4096, (v - y) * 4096].map(q => Math.min(4160, Math.max(-64, Math.round(q)))); }), // prettier-ignore
      dinge = [{ art: 'flaeche', geo: [{ aussen: zu(ring), loecher: loecher.map(zu) }], werte: { klasse: 'Kleingarten' } }]; // prettier-ignore
      return new Response(MVT.schreib({ Siedlungsflaeche: { umfang: 4096, dinge: dinge.filter(d => GBFORM.inhalt(d.geo[0].aussen) > 0) } })); // prettier-ignore
    },
  rechteck = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], // prettier-ignore
  // a photo with the roofs of huts painted red on a green ground (a street in blue), and a net that knows a roof by its red and garden by what is not blue: as large as the piece it is shown, like the true one
  gemalt =
    (...D) =>
    async ({ kasten: [x0, y0, x1, y1], mProPx: m }) => {
      const [b, h] = [(x1 - x0) / m, (y1 - y0) / m].map(Math.round),
        data = new Uint8ClampedArray(4 * b * h);
      for (const P of D) {
        const [u0, u1, v0, v1] = GBFORM.kasten(P);
        for (let j = Math.max(0, Math.floor((y1 - v1) / m)); j < Math.min(h, (y1 - v0) / m); j++)
          for (let i = Math.max(0, Math.floor((u0 - x0) / m)); i < Math.min(b, (u1 - x0) / m); i++)
            if (GBFORM.drin(P, x0 + (i + 0.5) * m, y1 - (j + 0.5) * m))
              data[4 * (j * b + i) + (P.strasse ? 2 : 0)] = P.rot || 245;
      }
      return { data: { data, width: b, height: h }, x0, y0: y1, mProPx: m, quelle: { was: 'Luftbild', von: 'Land' } };
    },
  rotnetz =
    (blicke = []) =>
    async (d, n) => {
      const m = n / 2,
        laube = new Float32Array(m * m),
        innen = new Float32Array(m * m).fill(1);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const k = (j >> 1) * m + (i >> 1);
          laube[k] += d[4 * (j * n + i)] / 1020;
          innen[k] -= d[4 * (j * n + i) + 2] / 1020;
        }
      blicke.push(n);
      return { n: m, mein: new Float32Array(m * m), innen, laube };
    },
  dach = (x, y, b = 5, t = 4, grad = 0) => gedreht(rechteck(-b / 2, -t / 2, b / 2, t / 2), grad, x, y),
  mitten = L => L.map(h => mitte(h.grundriss).map(Math.round).join(' ')).sort();

test('where the colony is: the federal map has its areas, not its gardens', async () => {
  const wo = await SCHREBERANLAGE.wo(GARTEN, { holen: karte(rechteck(-60, -90, 100, 40), rechteck(-40, -80, -20, -60)) }); // prettier-ignore
  assert.deepEqual([[40, 0], [-50, 30], [99, -89], [-30, -70], [40, 45], [110, 0]].map(p => wo(...p)), [true, true, true, false, false, false]); // prettier-ignore
  // it has none here, only one farther on, or does not answer
  assert.equal(await SCHREBERANLAGE.wo(GARTEN, { holen: karte(rechteck(-60, -90, 10, 40)) }), null);
  assert.equal(await SCHREBERANLAGE.wo(GARTEN, { holen: async () => new Response('', { status: 503 }) }), null);
});

test('the whole colony stands round the garden: its huts are read from a larger photo, each once, and none beyond it', async () => {
  const H = [dach(40, 6), dach(58, 4, 5, 4, 20), dach(-20, 30, 6, 4, 20), dach(110, -70, 5, 5), dach(150, 20, 4, 6, 70), dach(-70, -60), dach(20, 100, 6, 5)], // prettier-ignore
    fragen = [],
    bild = gemalt(...H),
    r = await SCHREBERLAUBE.hole(GARTEN, { bild: async o => (fragen.push(o), bild(o)), netz: rotnetz(), holen: karte(rechteck(-60, -90, 170, 70)) }); // prettier-ignore
  // at once those of the small photo round the garden, as without all this …
  assert.deepEqual([mitten(r.eigene), mitten(r.andere)], [['40 6'], ['58 4']]);
  await r.fern;
  // … then the others. 110 m west and 100 m north the colony has ended, whatever stands there
  assert.deepEqual(mitten(r.andere), ['-20 30', '110 -70', '150 20', '58 4']);
  assert.deepEqual(
    fragen.map(o => Math.round(o.kasten[2] - o.kasten[0])),
    [96, 240]
  );
  const schraeg = r.andere.find(h => Math.round(mitte(h.grundriss)[0]) === -20);
  assert.ok(Math.min(Math.abs(schraeg.az - 70), Math.abs(schraeg.az - 250)) < 4, `turned: ${schraeg.az}`);
  for (const h of r.andere) assert.deepEqual([h.funktion, h.quelle], ['laube', 'luftbild']);
});

test('a dark patch on the street before the colony is no hut, nor are the crumbs in the gardens beyond the hedge', async () => {
  const strasse = Object.assign(rechteck(-60, -60, 170, -45), { strasse: true }),
    H = [strasse, dach(40, 6), dach(40, -2, 2.6, 2.4), dach(58, 4), dach(57, -6, 2.6, 2.4), dach(50, -52, 6, 4), dach(-20, 30), dach(-20, 20, 2.6, 2.4), dach(-20, -52, 6, 4), dach(0, -39)], // prettier-ignore
    r = await SCHREBERLAUBE.hole(GARTEN, { bild: gemalt(...H), netz: rotnetz(), holen: karte(rechteck(-60, -90, 170, 70)) }); // prettier-ignore
  await r.fern;
  // (the colony reaches over the street on the federal map. The garden’s own small things are shown: whoever stands there says yes or no)
  assert.deepEqual(
    [mitten(r.eigene), mitten(r.andere)],
    [
      ['40 -2', '40 6'],
      ['-20 30', '0 -39', '58 4'],
    ]
  );
});

test('the far huts wait for nobody: whoever goes on sooner has the near ones, whoever saves data keeps to them', async () => {
  const H = [dach(40, 6), dach(-20, 30)],
    holen = karte(rechteck(-90, -130, 170, 130)),
    stopp = new AbortController(),
    blicke = [],
    netz = rotnetz(blicke),
    r = await SCHREBERLAUBE.hole(GARTEN, { bild: gemalt(...H), netz: async (...a) => (blicke.length === 4 && stopp.abort(), netz(...a)), holen, abbruch: stopp.signal }); // prettier-ignore
  await r.fern;
  assert.deepEqual([r.eigene.length, r.andere.length, blicke.length], [1, 0, 5]);
  const s = await SCHREBERLAUBE.hole(GARTEN, { bild: gemalt(...H), netz: rotnetz(), holen, sparsam: true });
  await s.fern;
  assert.equal(s.andere.length, 0);
  // a colony only OpenStreetMap knows: nobody knows where it ends, so the near ones it is, as they are
  const o = await SCHREBERLAUBE.hole(GARTEN, { bild: gemalt(...H, dach(58, 4)), netz: rotnetz(), holen: leer }); // prettier-ignore
  await o.fern;
  assert.deepEqual(mitten(o.andere), ['58 4']);
});

test('small houses of the map in the colony are its huts; the clubhouse and the dwellings beside it stay what they are', () => {
  const h = (x, b, t, mehr) => ({ typ: 'haus', grundriss: rechteck(x, 0, x + b, t), quelle: 'basemap', traufe: 4.04, first: 5.93, dach: 'unbekannt', hoeheGeschaetzt: true, dachGeschaetzt: true, ...mehr }), // prettier-ignore
    L = [
      h(0, 7, 5, { funktion: 'haus', funktionGeschaetzt: true }),
      h(20, 6, 5, { funktion: 'wohnhaus', traufe: 4.4, first: 6.1 }),
      h(40, 3, 2, { funktion: 'gewerbe' }),
      h(60, 14, 10, { funktion: 'oeffentlich' }),
      h(80, 6, 3, { funktion: 'gewaechshaus' }),
      h(90, 7, 5, { funktion: 'wohnhaus', geaendert: true }),
      h(200, 7, 5, { funktion: 'wohnhaus' }),
    ],
    p = { ort: GARTEN.ort, grenze: GARTEN.grenze, bestand: [L[0], { typ: 'baum', x: 3, y: 9 }], umgebung: { radius: 120, haeuser: L.slice(1) } }, // prettier-ignore
    q = SCHREBERANLAGE.huetten(p, x => x < 100),
    N = [q.bestand[0], ...q.umgebung.haeuser];
  assert.deepEqual(N.map(d => d.funktion), ['laube', 'laube', 'schuppen', 'oeffentlich', 'gewaechshaus', 'wohnhaus', 'wohnhaus']); // prettier-ignore
  // as high as one builds them, where nobody has measured
  for (const d of N.slice(0, 3)) assert.ok(d.traufe >= 2 && d.traufe <= 2.4 && d.first > d.traufe && d.first < 3.5 && !d.funktionGeschaetzt, JSON.stringify(d)); // prettier-ignore
  for (const i of [3, 4, 5, 6]) assert.equal(N[i], L[i]);
  assert.deepEqual([q.bestand[1], q.umgebung.radius], [p.bestand[1], 120]);
  // once more changes nothing, and without a colony it is the very same packet
  assert.deepEqual(
    SCHREBERANLAGE.huetten(q, x => x < 100),
    q
  );
  assert.equal(SCHREBERANLAGE.huetten(p, null), p);
  assert.equal(
    SCHREBERANLAGE.huetten(p, () => false),
    p
  );
});

test('a hut that was measured keeps its height and its roof, unless nobody could stand in it or a tree was measured', () => {
  const h = mehr => ({ typ: 'haus', funktion: 'laube', grundriss: rechteck(0, 0, 7, 5), quelle: 'lod2', ...mehr }),
    wie = mehr => { const { traufe, first, dach } = SCHREBERHAUS.huette(h(mehr)); return [traufe, first, dach]; }; // prettier-ignore
  assert.deepEqual(wie({ traufe: 2.36, first: 2.36, dach: 'flach' }), [2.36, 2.36, 'flach']);
  assert.deepEqual(wie({ traufe: 2.29, first: 3.23, dach: 'sattel' }), [2.29, 3.23, 'sattel']);
  assert.deepEqual(wie({ traufe: 1.7, first: 2.5, dach: 'sattel' }), [2.05, 2.85, 'sattel']);
  const [t, f] = wie({ traufe: 1.16, first: 4.17, dach: 'walm' });
  assert.ok(t >= 2 && f < 3.6, `${t} ${f}`);
  const g = SCHREBERHAUS.huette(h({ traufe: 1.7, first: 2.5, dach: 'sattel', flaechen: [[[0, 0, 1.7], [7, 0, 1.7], [7, 2.5, 2.5], [0, 2.5, 2.5]]] })); // prettier-ignore
  assert.deepEqual(
    g.flaechen[0].map(p => p[2]),
    [2.05, 2.05, 2.85, 2.85]
  );
  // (the large ones of the east, with a porch and a room for guests, have a good 90 m²; what is larger belongs to all)
  const gross = b => SCHREBERHAUS.huette({ ...h({ traufe: 2.4, first: 3.3, dach: 'sattel' }), funktion: 'gartenhaus', grundriss: rechteck(0, 0, b, 9) }).funktion; // prettier-ignore
  assert.deepEqual([gross(11), gross(11.3)], ['laube', 'gartenhaus']);
});

test('what the photo says of the roof of a hut: flat as soon as that is two in five, else the ridge along or across', () => {
  const h = {
      typ: 'haus',
      funktion: 'laube',
      grundriss: rechteck(0, 0, 6, 4),
      dach: 'sattel',
      az: 90,
      traufe: 2.2,
      first: 3,
      quelle: 'luftbild',
    },
    sagt = (flach, laengs, quer, walm = 0, leer = 0) => SCHREBERHAUS.dach(h, { flach, laengs, quer, walm, leer }),
    wie = q => [q.dach, q.traufe, q.first, ...(q.dach === 'flach' ? [] : [q.az])];
  assert.deepEqual(wie(sagt(0.45, 0.5, 0.05)), ['flach', 2.5, 2.5]);
  assert.deepEqual(wie(sagt(0.3, 0.5, 0.2)), ['sattel', 2.2, 3, 90]);
  assert.deepEqual(wie(sagt(0.3, 0.2, 0.5)), ['sattel', 2.2, 3.4, 0]); // (it spans six metres now)
  // (leaves over it: what is left of its word counts)
  assert.deepEqual(wie(sagt(0.3, 0.2, 0.1, 0, 0.4)), ['flach', 2.5, 2.5]);
  assert.equal(SCHREBERHAUS.dach(h, null), h);
});

test('the net is asked by several at once: each gets its own answer', async () => {
  const { Worker: alt } = globalThis;
  let da = 0;
  globalThis.Worker = class { postMessage([x]) { da++; setTimeout(() => this.onmessage({ data: { n: x.length } }), 20); } }; // prettier-ignore
  globalThis.URL.createObjectURL ||= () => 'blob:x';
  try {
    const { SCHREBERNETZ: N } = await import('../../src/grund/karte/schreber_netz.js?zwei'),
      holen = async u => (/json$/.test(u) ? { ok: true, json: async () => ({ lagen: [] }) } : { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }), // prettier-ignore
      R = await Promise.race([Promise.all([8, 4, 12].map(n => N.frag(new Uint8ClampedArray(4 * n * n), n, { holen }))), new Promise(ok => setTimeout(ok, 1000, null))]); // prettier-ignore
    assert.deepEqual(R && R.map(r => r.n), [3 * 64, 3 * 16, 3 * 144]);
    assert.equal(da, 3);
  } finally {
    globalThis.Worker = alt;
  }
});

// ---------------- who is asked ----------------
const ORT = { lon: 11.045, lat: 50.975 },
  ring = (x, y, b, h) => [[0, 0], [b, 0], [b, h], [0, h], [0, 0]].map(([u, v]) => { const [lon, lat] = GRUNDGEO.grad(ORT, x + u, y + v); return { lon, lat }; }), // prettier-ignore
  WEGE = { elements: [{ tags: { allotments: 'plot', ref: '17' }, geometry: ring(-6, -10, 12, 22) }, { tags: { allotments: 'plot', name: 'Familie Muster' }, geometry: ring(6, -10, 12, 22) }, { tags: {}, geometry: ring(-60, -40, 120, 15) }] }; // prettier-ignore

test('OpenStreetMap: the plot that holds the place, with its number and never with a name', () => {
  const L = SCHREBER.ausOsm(WEGE, ORT.lon, ORT.lat);
  assert.equal(L.length, 1);
  assert.equal(L[0].nummer, '17');
  assert.equal(L[0].ring.length, 4);
  const [lon, lat] = GRUNDGEO.grad(ORT, 12, 0),
    M = SCHREBER.ausOsm(WEGE, lon, lat);
  assert.equal(M.length, 1);
  assert.equal(M[0].nummer, '');
  assert.ok(!JSON.stringify(M).includes('Muster'));
  assert.deepEqual(SCHREBER.ausOsm(null, 0, 0), []);
});

test('drawn by somebody comes before read from the photo; without a photo it is said', async () => {
  const osm = async () => ({ ok: true, json: async () => WEGE }),
    nichts = async () => ({ ok: true, json: async () => ({ elements: [] }) }),
    weg = async () => Promise.reject(new Error('busy')),
    ohne = async () => null;
  const a = await SCHREBER.suche(ORT, { holen: osm, bild: ohne });
  assert.deepEqual(
    [a.vorschlaege.length, a.vorschlaege[0].wie, a.vorschlaege[0].nummer, a.stumm],
    [1, 'osm', '17', false]
  );
  assert.match(a.vorschlaege[0].quelle.von, /OpenStreetMap/);
  assert.deepEqual(await SCHREBER.suche(ORT, { holen: nichts, bild: ohne }), { vorschlaege: [], stumm: true });
  assert.deepEqual(await SCHREBER.suche(ORT, { holen: weg, bild: ohne }), { vorschlaege: [], stumm: true });
});

test('a colony the federal map does not know: somebody may have drawn it into OpenStreetMap', async () => {
  const fragen = [],
    holen = antwort => async (url, o) => {
      if (/\.pbf$/.test(url)) return { ok: false, status: 404 };
      fragen.push(String(o.body.get('data')));
      return antwort ? { ok: true, json: async () => antwort } : { ok: false, status: 504 };
    },
    da = await SCHREBER.anlage(ORT.lon, ORT.lat, { holen: holen({ elements: [{ type: 'area', tags: { landuse: 'allotments', name: 'Am Bach' } }] }) }); // prettier-ignore
  assert.deepEqual([da.name, da.osm], ['Am Bach', true]);
  assert.ok(
    fragen.every(q => /is_in\(50\.975000,11\.045000\)/.test(q)),
    fragen[0]
  );
  assert.equal(await SCHREBER.anlage(ORT.lon, ORT.lat, { holen: holen({ elements: [] }) }), null);
  assert.equal(await SCHREBER.anlage(ORT.lon, ORT.lat, { holen: holen(null) }), null);
});
