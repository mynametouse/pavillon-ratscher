// Pictures looked at on this device (grund/ideen/id_auge.js starts it with the first picture): a program beside the page, so that the garden goes on moving meanwhile.
// Two small networks in ONNX Runtime (MIT; its WebAssembly runtime is the one the voices use, …/piper/), on one thread:
//   the eye      ViT-Ti/16 (AugReg, Google, Apache-2.0), taught here to answer like the much larger SigLIP 2 B/16 (Google, Apache-2.0) on 21,800 free photos of gardens
//                (Open Images, CC BY): picture → a vector; the sentences of id_worte.js are vectors of the same space, so what lies near is what the picture shows.
//                How it was made: viz3/extra/planer-ideen/.
//   the scissors MediaPipe's „magic touch“ (Google, Apache-2.0): a picture and a point in it → the thing under the point
// Their files lie in …/planer/blick/ (liste.json names them), come once and stay in the browser's cache.
// Messages: { op: 'start', ort, blick, lager } · { nr, op: 'blick', px, b, h, eng } → { nr, w, orte, karten, ms } · { nr, op: 'tipp', px, b, h, x, y } → { nr, b, h, m }
//           { art: 'laedt', teil } while a file comes · { nr, fehler }
import * as ort from 'onnxruntime-web/wasm';
let O = null, // the addresses
  LISTE = null;
const NETZ = new Map();
let AUGE = 0; // the edge of the picture the eye takes
ort.env.wasm.numThreads = 1;
ort.env.wasm.proxy = false;
ort.env.logLevel = 'error';

// ---------------- the files: once from the address, then from the cache ----------------
async function datei(name, mb) {
  const u = new URL(name, O.blick).href,
    c = self.caches ? await caches.open(O.lager).catch(() => null) : null,
    da = c && (await c.match(u).catch(() => null));
  if (da) return new Uint8Array(await da.arrayBuffer());
  const r = await fetch(u);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  const L = [],
    g = mb * 1e6;
  let n = 0;
  for (const l = r.body.getReader(); ; ) {
    const { done, value } = await l.read();
    if (done) break;
    L.push(value);
    n += value.length;
    postMessage({ art: 'laedt', teil: Math.min(0.99, n / g) });
  }
  const B = new Uint8Array(n);
  let o = 0;
  for (const t of L) {
    B.set(t, o);
    o += t.length;
  }
  postMessage({ art: 'laedt', teil: 1 });
  if (c) {
    // (what an earlier version left behind goes)
    for (const k of await c.keys().catch(() => []))
      if (!Object.values(LISTE).some(q => q.datei && k.url.endsWith(q.datei))) await c.delete(k).catch(() => {});
    await c.put(u, new Response(B)).catch(() => {});
  }
  return B;
}
async function liste() {
  if (LISTE) return LISTE;
  const r = await fetch(new URL('liste.json', O.blick).href, { cache: 'no-cache' });
  if (!r.ok) throw new Error('liste.json: ' + r.status);
  return (LISTE = await r.json());
}
function netz(was) {
  if (!NETZ.has(was))
    NETZ.set(
      was,
      (async () => {
        const L = await liste(),
          B = await datei(L[was].datei, L[was].mb);
        // (the weights travel as whole numbers and become what they were once, here)
        return ort.InferenceSession.create(B, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', extra: { session: { disable_quant_qdq: '1' } } }); // prettier-ignore
      })().catch(e => {
        NETZ.delete(was);
        throw e;
      })
    );
  return NETZ.get(was);
}
// the sentences: a header (JSON) and one vector of 768 bytes each
let WORTE = null;
async function worte() {
  if (WORTE) return WORTE;
  const L = await liste(),
    B = await datei(L.worte.datei, L.worte.mb),
    n = new DataView(B.buffer, B.byteOffset).getUint32(0, true),
    K = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + n)));
  K.v = new Int8Array(B.buffer, B.byteOffset + 4 + n);
  return (WORTE = K);
}

// ---------------- a part of the picture, N × N, as the eye wants it ----------------
// (every pixel of the small one is the mean of what lies under it, weighted like a tent: what the photos it learned from were made with)
function ausschnitt(px, b, h, [x0, y0, x1, y1], N, aus, o) {
  const achse = (von, bis, lang) => {
    const f = (bis - von) / N,
      r = Math.max(1, f),
      L = [];
    for (let i = 0; i < N; i++) {
      const m = von + (i + 0.5) * f,
        a = Math.max(0, Math.floor(m - r)),
        e = Math.min(lang - 1, Math.ceil(m + r)),
        G = [];
      let s = 0;
      for (let k = a; k <= e; k++) {
        const w = Math.max(0, 1 - Math.abs(k + 0.5 - m) / r);
        G.push(w);
        s += w;
      }
      L.push([a, G.map(w => w / (s || 1))]);
    }
    return L;
  };
  const X = achse(x0 * b, x1 * b, b),
    Y = achse(y0 * h, y1 * h, h),
    ya = Y[0][0],
    ye = Y[N - 1][0] + Y[N - 1][1].length,
    Q = new Float32Array((ye - ya) * N * 3);
  for (let y = ya; y < ye; y++)
    for (let i = 0; i < N; i++) {
      const [a, G] = X[i];
      let R = 0,
        S = 0,
        T = 0;
      for (let k = 0, p = (y * b + a) * 4; k < G.length; k++, p += 4) {
        R += px[p] * G[k];
        S += px[p + 1] * G[k];
        T += px[p + 2] * G[k];
      }
      const q = ((y - ya) * N + i) * 3;
      Q[q] = R;
      Q[q + 1] = S;
      Q[q + 2] = T;
    }
  const F = N * N;
  for (let j = 0; j < N; j++) {
    const [a, G] = Y[j];
    for (let i = 0; i < N; i++) {
      let R = 0,
        S = 0,
        T = 0;
      for (let k = 0; k < G.length; k++) {
        const q = ((a - ya + k) * N + i) * 3;
        R += Q[q] * G[k];
        S += Q[q + 1] * G[k];
        T += Q[q + 2] * G[k];
      }
      const z = o + j * N + i;
      aus[z] = R / 127.5 - 1;
      aus[z + F] = S / 127.5 - 1;
      aus[z + 2 * F] = T / 127.5 - 1;
    }
  }
}
// the whole picture, and five parts of it: what is small in it is large in one of them
const TEILE = [
  [0, 0, 1, 1],
  [0, 0, 0.62, 0.62],
  [0.38, 0, 1, 0.62],
  [0, 0.38, 0.62, 1],
  [0.38, 0.38, 1, 1],
  [0.19, 0.19, 0.81, 0.81],
];
async function blick({ px, b, h, eng }) {
  const t0 = performance.now(),
    [S, K] = await Promise.all([netz('auge'), worte()]),
    B = eng ? TEILE.slice(0, 1) : TEILE,
    N = (AUGE = (await liste()).auge.kante),
    P = new Uint8ClampedArray(px),
    D = 768,
    nk = K.id.length,
    nv = K.von.length,
    ein = new Float32Array(B.length * 3 * N * N);
  B.forEach((q, i) => ausschnitt(P, b, h, q, N, ein, i * 3 * N * N));
  const r = await S.run({ bild: new ort.Tensor('float32', ein, [B.length, 3, N, N]) }),
    e = r.e.data,
    p = r.p.data,
    n = r.p.dims[1],
    // how near a sentence is: the likeness as the large model counts it (its own scale and shift)
    nah = (v, o) => {
      let s = 0;
      for (let j = 0, q = o * D; j < D; j++) s += v[j] * K.v[q + j];
      return s * K.f[o];
    };
  const Zz = B.map(() => new Float32Array(nk).fill(-99)),
    satz = new Int32Array(nk);
  B.forEach((_, i) => {
    const v = e.subarray(i * D, (i + 1) * D);
    for (let o = 0; o < nv; o++) {
      const z = 112.9 * nah(v, o) - 16.77,
        c = K.von[o];
      if (z > Zz[i][c]) {
        Zz[i][c] = z;
        if (!i) satz[c] = o;
      }
    }
  });
  // how sure: against the surest thing in the picture (one that shows a single thing finds it although no sentence is near), within what is sensible for any picture.
  // A part of the picture has to be surer than the whole
  const w = {},
    orte = {},
    karten = {},
    zs = K.id.map((_, c) => Math.max(Zz[0][c], ...Zz.slice(1).map(z => z[c] - K.teil)) + K.mehr[c]),
    grenze = Math.min(K.hi, Math.max(K.lo, Math.max(...zs) - K.unter));
  zs.forEach((z, c) => {
    const s = 1 / (1 + Math.exp(-K.a * (z - grenze)));
    if (s >= 0.06) w[K.id[c]] = Math.round(s * 1000) / 1000;
  });
  // where it is: what each patch of the picture adds to the likeness
  if (!eng) {
    const G = Math.round(Math.sqrt(n)),
      M = new Float32Array(n),
      W = new Float32Array(n);
    for (const id of Object.keys(w)) {
      if (w[id] < 0.2) continue;
      const o = satz[K.id.indexOf(id)];
      for (let i = 0; i < n; i++) M[i] = nah(p.subarray(i * D, (i + 1) * D), o);
      let lo = Infinity,
        hi = -Infinity,
        bi = 0;
      for (let y = 0; y < G; y++)
        for (let x = 0; x < G; x++) {
          let s = 0,
            g = 0;
          for (let v = -1; v <= 1; v++)
            for (let u = -1; u <= 1; u++) {
              const X = x + u,
                Y = y + v;
              if (X < 0 || Y < 0 || X >= G || Y >= G) continue;
              const q = u || v ? (u && v ? 0.5 : 0.7) : 1;
              s += M[Y * G + X] * q;
              g += q;
            }
          s /= g;
          W[y * G + x] = s;
          if (s > hi) [hi, bi] = [s, y * G + x];
          if (s < lo) lo = s;
        }
      // (the middle of what is nearly as sure as the surest place)
      let sx = 0,
        sy = 0,
        sg = 0;
      const k = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const v = (W[i] - lo) / (hi - lo || 1);
        k[i] = Math.round(255 * Math.min(1, Math.max(0, (v - 0.35) / 0.5)));
        const x = i % G,
          y = (i / G) | 0;
        if (v > 0.8 && Math.hypot(x - (bi % G), y - ((bi / G) | 0)) < 2.9) {
          sx += (x + 0.5) * v;
          sy += (y + 0.5) * v;
          sg += v;
        }
      }
      orte[id] = [sx / sg / G, sy / sg / G];
      karten[id] = k;
    }
  }
  return { w, orte, karten, ms: Math.round(performance.now() - t0) };
}

// ---------------- the thing under a point, cut out ----------------
async function tipp({ px, b, h, x, y }) {
  const S = await netz('schere'),
    N = 512,
    R = new Float32Array(3 * N * N),
    ein = new Float32Array(N * N * 4);
  ausschnitt(new Uint8ClampedArray(px), b, h, [0, 0, 1, 1], N, R, 0);
  const r = 5;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const o = j * N + i;
      ein[o * 4] = (R[o] + 1) / 2;
      ein[o * 4 + 1] = (R[o + N * N] + 1) / 2;
      ein[o * 4 + 2] = (R[o + 2 * N * N] + 1) / 2;
      ein[o * 4 + 3] = Math.hypot(i + 0.5 - x * N, j + 0.5 - y * N) <= r ? 1 : 0;
    }
  const m = (await S.run({ bild: new ort.Tensor('float32', ein, [1, N, N, 4]) })).maske.data,
    aus = new Uint8Array(N * N);
  for (let i = 0; i < aus.length; i++) aus[i] = Math.round(255 * Math.min(1, Math.max(0, m[i])));
  return { b: N, h: N, m: aus };
}

let reihe = Promise.resolve();
self.onmessage = ({ data }) => {
  if (data.op === 'start') {
    O = data;
    ort.env.wasm.wasmPaths = data.ort;
    return;
  }
  const { nr, op } = data;
  reihe = reihe.then(async () => {
    try {
      postMessage({ nr, ...(await (op === 'tipp' ? tipp(data) : blick(data))) });
    } catch (e) {
      postMessage({ nr, fehler: String((e && e.message) || e) });
    }
  });
};
