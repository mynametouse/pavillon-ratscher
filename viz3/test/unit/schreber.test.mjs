// one garden of a colony of allotments (viz3/src/grund/karte/schreber*.js): the small net’s sums, the outline laid through its answer, and who is asked in which order. All colonies here are invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { SCHREBER } from '../../src/grund/karte/schreber.js';
import { SCHREBERBILD } from '../../src/grund/karte/schreber_bild.js';
import { SCHREBERNETZ } from '../../src/grund/karte/schreber_netz.js';

// numbers that look random and are the same every time
const zufall =
  (s = 7) =>
  () =>
    (s = (s * 16807) % 2147483647) / 2147483647;

test('the net: nine weights at a time give the same as one at a time, with steps and with gaps', () => {
  const z = zufall(3),
    lagen = [],
    teile = [],
    G = {};
  let an = 0;
  // (the ten layers of the net, only narrower)
  for (const [name, aus, ein, k, schritt, weit] of [
    ['a', 3, 3, 3, 1, 1],
    ['b', 4, 3, 3, 2, 1],
    ['c', 5, 4, 3, 1, 1],
    ['d', 6, 5, 3, 2, 1],
    ['e', 6, 6, 3, 1, 2],
    ['f', 6, 6, 3, 1, 4],
    ['g', 6, 6, 3, 1, 8],
    ['h', 6, 6, 3, 1, 2],
    ['i', 4, 11, 3, 1, 1],
    ['z', 2, 4, 1, 1, 1],
  ]) {
    // prettier-ignore
    const n = aus * ein * k * k,
      q = Int8Array.from({ length: n }, () => Math.round(z() * 254 - 127)),
      s = Float32Array.from({ length: aus }, () => 0.002 + 0.004 * z()),
      b = Float32Array.from({ length: aus }, () => z() - 0.5),
      rand = (4 - (n % 4)) % 4;
    teile.push(q, new Uint8Array(rand), s, b);
    lagen.push({ name, form: [aus, ein, k, k], an, skala: an + n + rand, schritt, weit });
    G[name] = {
      aus,
      ein,
      k,
      schritt,
      weit,
      w: Float32Array.from(q, (v, i) => v * s[Math.floor(i / (ein * k * k))]),
      b,
    };
    an += n + rand + 8 * aus;
  }
  const bytes = new Uint8Array(an);
  let o = 0;
  for (const t of teile) (bytes.set(new Uint8Array(t.buffer), o), (o += t.byteLength));
  const n = 40,
    x = Float32Array.from({ length: 3 * n * n }, () => z() * 2 - 1);
  // the same by the book
  const falte = ({ aus, ein, k, schritt, weit, w, b }, F, m, relu = true) => {
    const h = Math.ceil(m / schritt),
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
  };
  const k = falte(G.c, falte(G.b, falte(G.a, x, n), n), 20);
  let t = falte(G.d, k, 20);
  for (const l of 'efgh') t = falte(G[l], t, 10).map((v, i) => v + t[i]);
  const Z = new Float32Array(11 * 400);
  for (let c = 0; c < 6; c++) for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) Z[(c * 20 + j) * 20 + i] = t[(c * 10 + (j >> 1)) * 10 + (i >> 1)]; // prettier-ignore
  Z.set(k, 6 * 400);
  const soll = falte(G.z, falte(G.i, Z, 20), 20, false).map(v => 1 / (1 + Math.exp(-v))),
    ist = SCHREBERNETZ.rechne(x, n, lagen, bytes.buffer);
  assert.equal(ist.n, 20);
  assert.equal(ist.kante.length, 400);
  for (let i = 0; i < 400; i++) assert.ok(Math.abs(ist.kante[i] - soll[i]) < 1e-4 && Math.abs(ist.innen[i] - soll[400 + i]) < 1e-4, `${i}: ${ist.kante[i]} ${soll[i]}`); // prettier-ignore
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
        L = SCHREBERBILD.passe(K, I, n, mpp, x + 3 * Math.cos(zahl), y + 5 * Math.sin(zahl)); // prettier-ignore
      zahl++;
      assert.ok(L.length >= 1 && L[0].P.length === 4);
      assert.ok(SCHREBERBILD.gleich(L[0].P, P) > 0.85, `${grad}°: ${SCHREBERBILD.gleich(L[0].P, P).toFixed(2)}`);
    }
  }
  assert.ok(zahl > 30, String(zahl));
});

test('… and mostly also where a fifth of the hedges is missing and other lines run about', () => {
  let gut = 0,
    zahl = 0;
  for (const s of [3, 8, 21, 34]) {
    const { K, I, n, mpp, G } = kolonie({ grad: 29, luecken: 0.2, striche: 40, s });
    for (const P of G.filter(P => ganz(P, n))) {
      const L = SCHREBERBILD.passe(K, I, n, mpp, ...mitte(P));
      zahl++;
      if (L.some(q => SCHREBERBILD.gleich(q.P, P) > 0.75)) gut++;
      // (four proposals at the most, none twice)
      assert.ok(L.length <= 4);
      for (let i = 0; i < L.length; i++)
        for (let k = 0; k < i; k++) assert.ok(SCHREBERBILD.gleich(L[i].P, L[k].P) < 0.95);
    }
  }
  assert.ok(gut / zahl > 0.8, `${gut} of ${zahl}`);
});

test('where nothing parts anything from anything, no garden is made up', () => {
  assert.deepEqual(
    SCHREBERBILD.passe(new Float32Array(144 * 144), new Float32Array(144 * 144).fill(1), 144, 0.5, 72, 72),
    []
  );
});

test('a photo of any size: the outline comes back in its own pixels', async () => {
  const { K, I, n, G } = kolonie({ grad: 12 }),
    P = G.filter(P => ganz(P, n)).sort((a, b) => Math.hypot(...mitte(a).map(v => v - 72)) - Math.hypot(...mitte(b).map(v => v - 72)))[0], // prettier-ignore
    [x, y] = mitte(P);
  let frage = null;
  // (the photo has 0.2 m a pixel; the net looks at 72 m round the click in its own size)
  const L = await SCHREBERBILD.finde(new Uint8ClampedArray(4 * 400 * 380).fill(90), 400, 380, 0.2, [200, 190], {
    netz: async (d, m) => {
      frage = [d.length, m];
      const v = (A, i, j) => (i < 0 || j < 0 || i >= n || j >= n ? 0 : A[j * n + i]),
        rueck = A => Float32Array.from({ length: n * n }, (_, k) => v(A, Math.round((k % n) - 72 + x), Math.round(Math.floor(k / n) - 72 + y))); // prettier-ignore
      return { kante: rueck(K), innen: rueck(I), n };
    },
  });
  assert.deepEqual(frage, [4 * 288 * 288, 288]);
  const soll = P.map(([a, b]) => [200 + (a - x) * 2.5, 190 + (b - y) * 2.5]);
  assert.ok(SCHREBERBILD.gleich(L[0].P, soll) > 0.8, String(SCHREBERBILD.gleich(L[0].P, soll)));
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
