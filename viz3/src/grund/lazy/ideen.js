// Pictures looked at on this device (grund/ideen/id_auge.js starts it with the first picture): a program beside the page, so that the garden goes on moving meanwhile.
// Two small networks in ONNX Runtime (MIT; its WebAssembly runtime is the one the voices use, …/piper/), on one thread:
//   the eye      ViT-Ti/16 (AugReg, Google, Apache-2.0), taught here to answer like the much larger SigLIP 2 B/16 (Google, Apache-2.0) on 21,800 free photos of gardens
//                (Open Images, CC BY): picture → a vector; the sentences of id_worte.js are vectors of the same space, so what lies near is what the picture shows.
//                How it was made: viz3/extra/planer-ideen/.
//   the scissors MediaPipe's „magic touch“ (Google, Apache-2.0): a picture and a point in it → the thing under the point
//   the better   TinySAM (Apache-2.0, https://github.com/xinghaochen/TinySAM): its eye looks at a picture once, then its hand cuts in a few hundredths of a second as often as one likes,
//     scissors   and every time it gives three outlines: a part of the thing, the thing, the whole it belongs to. Which of them is meant, or whether it is none of these, grund/ideen/id_ganz.js
//                finds out together with the eye
//   the depth    Depth Anything V2 Small (Apache-2.0): how far away every pixel is. With it a thing of a picture becomes a body in three dimensions (grund/ideen/raum_*.js); 20 MB, so it
//                is asked for only when somebody wants that
// Their files lie in …/planer/blick/ (liste.json names them), come once and stay in the browser's cache.
// Messages: { op: 'start', ort, blick, lager, still: begin with the runtime without threads } · { nr, op: 'blick', px, b, h, eng } → { nr, w, nah, ms }: what is in it, how near our patterns are · { nr, op: 'wo', px, b, h, ids } → { nr, orte, karten, ms }: where
//           { nr, op: 'tipp', px, b, h, x, y } → { nr, b, h, m }: the thing there · { art: 'laedt', teil } while a file comes · { nr, fehler }
//           { nr, op: 'umrisse', bild, px, b, h, um, punkte, nicht, kasten } → { nr, U: [{ b, h, m, gut }, …] }: the three outlines at these points (without those of nicht, or in this box) from
//             small to large, each for the whole picture, and how good the network thinks each one is; um: only this part of the picture, looked at by itself (thin things come out whole);
//             without a point or a box it only looks at the picture, ahead of the tap; bild: a name for the picture, px may be missing once it is known ({ leer: true }: it is not)
//           { nr, op: 'ganz', bild, px, b, h, punkt } → { nr, b, h, m, gut, ganz, kasten }: the whole thing under this point, cut out sharply; ganz: how complete it seems (0 … 1), kasten: its
//             box (0 … 1); or { nr, m: null }      spur: a list, and it comes back with every outline that was tried
//           { nr, op: 'raum', bild, px, b, h, punkte, schere } → { nr, b, h, m }: the whole outline of the thing at these points, its legs and posts too; bild: a name for the picture, its
//             depth is reckoned once; what fills only a part of the picture is looked at a second time by itself (not with grob: several points are only compared)
//           { nr, op: 'koerper', bild, hoehe, hinten, form, tief, ziel } → { nr, pos, nor, uv, idx, tex: { b, h, px }, mass, dreh, hinten, eins }: that thing as a body, how much of it is one piece
//           { nr, op: 'ansicht', bild, winkel, kante } → { nr, b, h, px }: that body seen from there
//           { nr, op: 'duenn', pos, nor, uv, far, idx, ziel } → the same with about so many triangles: a part of a 3D model out of a file (meshoptimizer's simplifier, MIT)
import * as ORT from 'onnxruntime-web/wasm';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { IDGANZ } from '../ideen/id_ganz.js';
import { IDHAUS } from '../ideen/id_haus.js';
import { RAUMART } from '../ideen/raum_art.js';
import { RAUMLAGE } from '../ideen/raum_lage.js';
import { RAUMUMRISS } from '../ideen/raum_umriss.js';
import { RAUMNAH } from '../ideen/raum_nah.js';
import { RAUMHEIL } from '../ideen/raum_heil.js';
import { RAUMKOERPER } from '../ideen/raum_koerper.js';
import { RAUMRUNDE } from '../ideen/raum_runde.js';
let O = null, // the addresses
  LISTE = null,
  ort = ORT;
const NETZ = new Map();
const einer = o => {
  Object.assign(o.env.wasm, { numThreads: 1, proxy: false });
  o.env.logLevel = 'error';
  return o;
};
einer(ORT);
// V70: the runtime of the package asks for a memory that could be shared between threads, and Safari on a phone sets all that such a memory may ever become aside at once, in one piece: four
// gigabytes. Beside a whole garden they are not to be had (Apple's simulator, 1.1.2027: half a gigabyte is, four are not): „Out of memory“, nothing in a picture was known. The last runtime
// without threads (1.18.0, blick/ort-still-*) has a memory of its own that grows as it is needed, takes as long and says the same to the last digit. Phones and tablets begin with it, others
// take it when the first one does not start
let STILL = null;
function still() {
  return (STILL ||= (async () => {
    const q = (await liste()).still;
    // (Falko's garden borrows these files from the planner beside it, and that may be of another day: without the older runtime in its list the one of the package has to do)
    if (!q) return;
    const M = await import(new URL(q.js, O.blick).href);
    ort = einer(M.default);
    ort.env.wasm.wasmPaths = { 'ort-wasm-simd.wasm': new URL(q.datei, O.blick).href };
  })());
}

// ---------------- the files: once from the address, then from the cache ----------------
async function datei(name, mb, was) {
  const u = new URL(name, O.blick).href,
    c = self.caches ? await caches.open(O.lager).catch(() => null) : null,
    da = c && (await c.match(u).catch(() => null));
  if (da) return new Uint8Array(await da.arrayBuffer());
  const r = await fetch(u);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  const L = [],
    g = mb * 1e6;
  let n = 0;
  for (const l = r.body.getReader(); ;) {
    const { done, value } = await l.read();
    if (done) break;
    L.push(value);
    n += value.length;
    postMessage({ art: 'laedt', was, teil: Math.min(0.99, n / g) });
  }
  const B = new Uint8Array(n);
  let o = 0;
  for (const t of L) {
    B.set(t, o);
    o += t.length;
  }
  postMessage({ art: 'laedt', was, teil: 1 });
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
        if (O.still) await still();
        const L = await liste();
        let B = await datei(L[was].datei, L[was].mb, was);
        if (L[was].gz) B = new Uint8Array(await new Response(new Blob([B]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); // prettier-ignore
        // (the weights travel as whole numbers and become what they were once, here)
        // (the older runtime gives two parts of the depths the same name while it tidies up, and then does not know its own work any more: that one step is left out, the numbers stay the same)
        const auf = () => ort.InferenceSession.create(B, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', extra: { session: { disable_quant_qdq: '1' }, ...(O.still && { optimization: { disable_specified_optimizers: 'GatherSliceToSplitFusion' } }) } }); // prettier-ignore
        if (O.still) return auf();
        return auf().catch(async e => {
          // (nothing runs in the other one yet: it has not started at all)
          if (!/memory|backend/i.test(String(e && e.message))) throw e;
          O.still = true;
          await still();
          return auf();
        });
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
    B = await datei(L.worte.datei, L.worte.mb, 'worte'),
    n = new DataView(B.buffer, B.byteOffset).getUint32(0, true),
    K = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + n)));
  K.v = new Int8Array(B.buffer, B.byteOffset + 4 + n);
  return (WORTE = K);
}

// ---------------- a part of the picture, N × N, as the eye wants it ----------------
// (every pixel of the small one is the mean of what lies under it, weighted like a tent: what the photos it learned from were made with)
// (scharf: a cubic curve instead of the tent. A small picture made large stays crisp, and the depth network finds thin posts and ropes in it that it loses in a soft one)
// (H, kante: it is N wide and H high and stands at the top left of planes of kante × kante)
const KUBISCH = x => (x < 1 ? (1.5 * x - 2.5) * x * x + 1 : x < 2 ? ((-0.5 * x + 2.5) * x - 4) * x + 2 : 0);
function ausschnitt(px, b, h, [x0, y0, x1, y1], N, aus, o, scharf, H = N, kante = N) {
  const achse = (von, bis, lang, N) => {
    const f = (bis - von) / N,
      s1 = Math.max(1, f),
      r = scharf ? 2 * s1 : s1,
      L = [];
    for (let i = 0; i < N; i++) {
      const m = von + (i + 0.5) * f,
        a = Math.max(0, Math.floor(m - r)),
        e = Math.min(lang - 1, Math.ceil(m + r)),
        G = [];
      let s = 0;
      for (let k = a; k <= e; k++) {
        const d = Math.abs(k + 0.5 - m) / s1,
          w = scharf ? KUBISCH(d) : Math.max(0, 1 - d);
        G.push(w);
        s += w;
      }
      L.push([a, G.map(w => w / (s || 1))]);
    }
    return L;
  };
  const X = achse(x0 * b, x1 * b, b, N),
    Y = achse(y0 * h, y1 * h, h, H),
    ya = Y[0][0],
    ye = Y[H - 1][0] + Y[H - 1][1].length,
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
  const F = kante * kante;
  for (let j = 0; j < H; j++) {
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
      const z = o + j * kante + i;
      aus[z] = R / 127.5 - 1;
      aus[z + F] = S / 127.5 - 1;
      aus[z + 2 * F] = T / 127.5 - 1;
    }
  }
}
// what one look says of every concept: the best of its sentences, as the large model counts likeness (its own scale and shift)
const D = 768;
async function sieh(P, b, h, B) {
  const [S, K, L] = await Promise.all([netz('auge'), worte(), liste()]),
    N = L.auge.kante,
    ein = new Float32Array(B.length * 3 * N * N);
  B.forEach((q, i) => ausschnitt(P, b, h, q, N, ein, i * 3 * N * N));
  const e = (await S.run({ bild: new ort.Tensor('float32', ein, [B.length, 3, N, N]) })).e.data;
  return B.map((_, i) => {
    const Z = new Float32Array(K.id.length).fill(-99),
      a = i * D;
    for (let o = 0; o < K.von.length; o++) {
      let s = 0;
      for (let j = 0, q = o * D; j < D; j++) s += e[a + j] * K.v[q + j];
      Z[K.von[o]] = Math.max(Z[K.von[o]], 112.9 * s * K.f[o] - 16.77);
    }
    return Z;
  });
}
// ---------------- what is in it: the whole picture, and five parts of it – what is small in it is large in one of them ----------------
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
    K = await worte(),
    Zz = await sieh(new Uint8ClampedArray(px), b, h, eng ? TEILE.slice(0, 1) : TEILE),
    w = {},
    // how sure: against the surest thing in the picture (one that shows a single thing finds it although no sentence is near), within what is sensible for any picture; the whole
    // picture, the best and the second best of its parts each have their say. The weights are fitted to what the large model says of 1,500 photos neither had learned from
    // (viz3/extra/planer-ideen/eichen.py): 0.5 means „as often there as not“. One look alone has weights of its own
    Q = eng ? K.eng : K,
    // (the patterns of things we can build, bau_muster.js, are sentences of their own, „m:…“: how near each is, and no say in what else is there)
    nah = {},
    T = K.id
      .map((id, c) => {
        const q = Zz.slice(1).map(z => z[c]).sort((p, r) => r - p); // prettier-ignore
        if (id.startsWith('m:')) nah[id.slice(2)] = Math.round(Zz[0][c] * 100) / 100;
        return eng ? [Zz[0][c]] : [Zz[0][c], q[0], q[1]];
      })
      .slice(0, K.mehr.length),
    grenze = Math.min(
      K.hi,
      Math.max(K.lo, Math.max(...T.map(t => (eng ? t[0] : Math.max(t[0], t[1] - K.teil)))) - K.unter)
    );
  T.forEach((t, c) => {
    const x = t.reduce((v, z, i) => v + Q.a[i] * (z - grenze), Q.a[t.length] * grenze + Q.grund + Q.mehr[c]),
      s = 1 / (1 + Math.exp(-x));
    if (s >= 0.06) w[K.id[c]] = Math.round(s * 1000) / 1000;
  });
  return { w, nah, ms: Math.round(performance.now() - t0) };
}
// ---------------- where it is: windows over the picture, each tells most of its middle ----------------
const FENSTER = [
    [0.5, 3, 0.45],
    [0.33, 5, 0.55],
  ], // edge, how many beside each other, weight // prettier-ignore
  GITTER = 28;
async function wo({ px, b, h, ids }) {
  const t0 = performance.now(),
    K = await worte(),
    P = new Uint8ClampedArray(px),
    C = ids.map(id => K.id.indexOf(id)),
    A = C.map(() => new Float32Array(GITTER * GITTER));
  for (const [s, n, g] of FENSTER) {
    const B = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) B.push([(i / (n - 1)) * (1 - s), (j / (n - 1)) * (1 - s), (i / (n - 1)) * (1 - s) + s, (j / (n - 1)) * (1 - s) + s]); // prettier-ignore
    const Z = [];
    // (a few at a time: somebody who taps something meanwhile is served first)
    for (let a = 0; a < B.length; a += 5) Z.push(...(await dran(() => sieh(P, b, h, B.slice(a, a + 5)))));
    for (let y = 0; y < GITTER; y++)
      for (let x = 0; x < GITTER; x++) {
        const G = B.map(q => Math.exp(-((((x + 0.5) / GITTER - (q[0] + q[2]) / 2) / (s * 0.36)) ** 2) - (((y + 0.5) / GITTER - (q[1] + q[3]) / 2) / (s * 0.36)) ** 2)), // prettier-ignore
          su = G.reduce((p, q) => p + q, 0) || 1;
        for (let c = 0; c < C.length; c++) {
          let v = 0;
          for (let i = 0; i < B.length; i++) v += G[i] * Z[i][C[c]];
          A[c][y * GITTER + x] += (g * v) / su;
        }
      }
  }
  const orte = {},
    karten = {};
  ids.forEach((id, c) => {
    const M = A[c];
    let top = -Infinity,
      bi = 0;
    for (let i = 0; i < M.length; i++) if (M[i] > top) [top, bi] = [M[i], i];
    // (the middle of what is nearly as sure as the surest place, round that place)
    const bx = bi % GITTER,
      by = (bi / GITTER) | 0,
      k = new Uint8Array(M.length);
    let sx = 0,
      sy = 0,
      sg = 0;
    for (let i = 0; i < M.length; i++) {
      const x = i % GITTER,
        y = (i / GITTER) | 0,
        v = Math.max(0, (M[i] - top + 1.2) / 1.2) ** 2;
      k[i] = Math.round(255 * Math.min(1, Math.max(0, (M[i] - top + 3) / 2.4)));
      if (v && Math.hypot(x - bx, y - by) < GITTER * 0.2) ((sx += (x + 0.5) * v), (sy += (y + 0.5) * v), (sg += v));
    }
    orte[id] = [sx / sg / GITTER, sy / sg / GITTER];
    karten[id] = k;
  });
  return { orte, karten, ms: Math.round(performance.now() - t0) };
}

// ---------------- the thing under a point, cut out ----------------
// Q: the part of the picture it looks at (0 … 1), x, y: the point in that part
async function schere(P, b, h, Q, x, y) {
  const S = await netz('schere'),
    N = 512,
    R = new Float32Array(3 * N * N),
    ein = new Float32Array(N * N * 4);
  ausschnitt(P, b, h, Q, N, R, 0);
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
const tipp = ({ px, b, h, x, y }) => schere(new Uint8ClampedArray(px), b, h, [0, 0, 1, 1], x, y);

// ---------------- a part, the thing, the whole ----------------
// what its eye has seen: by the name of the picture and the part looked at, the last ones only (1 MB each)
const GESEHEN = new Map(),
  ALLES = [0, 0, 1, 1],
  MITTE = [123.675, 116.28, 103.53]; // the mean of all pictures: what the picture does not fill
async function seh({ bild, px, b, h }, K) {
  const wer = [bild, ...K.map(v => v.toFixed(3))].join('|'),
    da = GESEHEN.get(wer);
  if (da || !px) return da;
  const S = await netz('umriss'),
    N = (await liste()).umriss.kante,
    k = N / Math.max((K[2] - K[0]) * b, (K[3] - K[1]) * h),
    w = Math.max(1, Math.round((K[2] - K[0]) * b * k)),
    v = Math.max(1, Math.round((K[3] - K[1]) * h * k)),
    F = N * N,
    ein = new Float32Array(3 * F);
  MITTE.forEach((q, i) => ein.fill(q / 127.5 - 1, i * F, (i + 1) * F));
  ausschnitt(new Uint8ClampedArray(px), b, h, K, w, ein, 0, false, v, N);
  for (let i = 0; i < ein.length; i++) ein[i] = (ein[i] + 1) * 127.5;
  const G = { e: (await S.run({ bild: new ort.Tensor('float32', ein, [1, 3, N, N]) })).gesehen.data, w, h: v, N, b, H: h }; // prettier-ignore
  GESEHEN.set(wer, G);
  if (GESEHEN.size > 12) GESEHEN.delete(GESEHEN.keys().next().value);
  return G;
}
// … and its hand: what is cut out at these points, in this box; they lie in the part K of the picture that was looked at
async function hand(G, K, { punkte, nicht, kasten }) {
  const an = (x, y) => [((x - K[0]) / (K[2] - K[0])) * G.w, ((y - K[1]) / (K[3] - K[1])) * G.h].map(v => (v + 0.5) / G.N), // prettier-ignore
    P = [],
    A = [],
    dazu = (L, a) => (L || []).forEach(p => (P.push(...an(...p)), A.push(a)));
  dazu(punkte, 1);
  dazu(nicht, 0);
  if (kasten) (dazu([kasten.slice(0, 2)], 2), dazu([kasten.slice(2)], 3));
  else (P.push(0, 0), A.push(-1));
  return (await netz('hand')).run({
    gesehen: new ort.Tensor('float32', G.e, [1, 256, 32, 32]),
    punkte: new ort.Tensor('float32', Float32Array.from(P), [1, A.length, 2]),
    art: new ort.Tensor('int64', BigInt64Array.from(A, BigInt), [1, A.length]),
  });
}
async function umrisse(q) {
  const t0 = performance.now(),
    K = q.um || ALLES,
    G = await seh(q, K),
    t1 = performance.now();
  if (!G) return { leer: true };
  if (!(q.punkte || []).length && !q.kasten) return { U: [], ms: Math.round(t1 - t0) };
  const E = await hand(G, K, q),
    M = E.umrisse.dims[2],
    f = M / G.N,
    // (as fine as what it is cut from, a piece of a picture not finer than 1,024 for the whole of it)
    k = Math.min(1, 1024 / Math.max(G.w / (K[2] - K[0]), G.h / (K[3] - K[1]))),
    B = Math.round((G.w / (K[2] - K[0])) * k),
    V = Math.round((G.h / (K[3] - K[1])) * k),
    [x0, y0, x1, y1] = [Math.floor(K[0] * B), Math.floor(K[1] * V), Math.ceil(K[2] * B), Math.ceil(K[3] * V)],
    U = [1, 2, 3].map(i => {
      const g = E.umrisse.data.subarray(i * M * M, (i + 1) * M * M),
        m = new Uint8Array(B * V);
      let n = 0;
      for (let y = Math.max(0, y0); y < Math.min(V, y1); y++) {
        const fy = Math.min(M - 1, Math.max(0, (((y + 0.5) / V - K[1]) / (K[3] - K[1])) * G.h * f - 0.5)),
          Y = Math.min(M - 2, Math.floor(fy)),
          t = fy - Y;
        for (let x = Math.max(0, x0); x < Math.min(B, x1); x++) {
          const fx = Math.min(M - 1, Math.max(0, (((x + 0.5) / B - K[0]) / (K[2] - K[0])) * G.w * f - 0.5)),
            X = Math.min(M - 2, Math.floor(fx)),
            u = fx - X,
            o = Y * M + X,
            l = (g[o] * (1 - u) + g[o + 1] * u) * (1 - t) + (g[o + M] * (1 - u) + g[o + M + 1] * u) * t;
          if (l > 0) n++;
          if (l > -6) m[y * B + x] = l > 6 ? 255 : Math.round(255 / (1 + Math.exp(-l)));
        }
      }
      return { b: B, h: V, m, gut: E.gut.data[i], n };
    }).sort((p, r) => p.n - r.n); // prettier-ignore
  return { U, ms: Math.round(t1 - t0), msHand: Math.round(performance.now() - t1) };
}

// ---------------- the whole thing under a point ----------------
// many outlines are tried, each looked at alone by the eye, and the most complete one is cut out once more from close by (grund/ideen/id_ganz.js)
let KOPF = null;
// what the eye has of a thing alone on a plain ground: is that a building? (the concepts of whole pictures, weighted as for one look: see blick)
function istBau(e, K) {
  const Z = K.mehr.map(() => -99);
  for (let o = 0; o < K.von.length; o++) {
    const c = K.von[o];
    if (c >= Z.length) continue;
    let s = 0;
    for (let j = 0, q = o * D; j < D; j++) s += e[j] * K.v[q + j];
    Z[c] = Math.max(Z[c], 112.9 * s * K.f[o] - 16.77);
  }
  const top = Math.max(...Z),
    grenze = Math.min(K.hi, Math.max(K.lo, top - K.unter)),
    { a, grund, mehr } = K.eng;
  return RAUMART.istBau(Z.map((z, c) => [K.id[c], '', 1 / (1 + Math.exp(-(a[0] * (z - grenze) + a[1] * grenze + grund + mehr[c])))]).sort((p, q) => q[2] - p[2])); // prettier-ignore
}
async function dasGanze({ bild, px, b, h, punkt, spur }) {
  const t0 = performance.now(),
    P = new Uint8ClampedArray(px),
    L = await liste();
  // (Falko's garden borrows these files from the planner beside it, and that may be of another day)
  if (!L.ganz) return { m: null };
  const kopf = (KOPF = KOPF || IDGANZ.lies(await datei(L.ganz.datei, L.ganz.mb, 'ganz'))),
    G = await seh({ bild, px, b, h }, ALLES),
    S = await netz('auge'),
    N = L.auge.kante,
    F = 3 * N * N,
    [gb, gh] = IDGANZ.gitter(G.w, G.h),
    t1 = performance.now(),
    schneide = async q => {
      const { umrisse: U, gut } = await hand(G, ALLES, q),
        M = U.dims[2];
      return [1, 2, 3].map(i => {
        const p = new Float32Array(gb * gh);
        let n = 0;
        for (let y = 0; y < gh; y++)
          for (let x = 0; x < gb; x++) {
            const l = U.data[(i * M + y) * M + x];
            p[y * gb + x] = 1 / (1 + Math.exp(-l));
            if (l > 0) n++;
          }
        return { p, b: gb, h: gh, gut: gut.data[i], n };
      }).sort((p, r) => p.n - r.n); // prettier-ignore
    },
    blicke = async L => {
      const E = [];
      for (let a = 0; a < L.length; a += 6) {
        const T = L.slice(a, a + 6),
          ein = new Float32Array(T.length * F);
        T.forEach((o, i) => {
          if (!o) return ausschnitt(P, b, h, ALLES, N, ein, i * F);
          const Q = IDGANZ.platz(o.k, b, h, N);
          ausschnitt(P, b, h, Q.K, Q.b, ein, i * F + Q.y * N + Q.x, false, Q.h, N);
          IDGANZ.ruhig(ein, i * F, N, o, Q, G.w, G.h);
        });
        const e = (await S.run({ bild: new ort.Tensor('float32', ein, [T.length, 3, N, N]) })).e.data;
        T.forEach((o, i) => (E.push(e.slice(i * D, (i + 1) * D)), o && (o.e = E[E.length - 1])));
      }
      return E;
    },
    V = await IDGANZ.finde({ schneide, blicke, kopf, tipp: punkt, w: G.w, h: G.h, spur }),
    // (a house without the deck it stands on)
    bau = !!V.length && istBau(V[0].e, await worte()),
    best = bau ? IDHAUS.ohneDeck(V) : V[0],
    t2 = performance.now();
  if (!best) return { m: null };
  // Once more from close by. That is another look, and now and then it takes something else for the thing: then the outline stays what was chosen, a little coarser
  const k = best.k,
    [u, v] = [0.12 * (k[2] - k[0]), 0.12 * (k[3] - k[1])],
    um = [Math.max(0, k[0] - u), Math.max(0, k[1] - v), Math.min(1, k[2] + u), Math.min(1, k[3] + v)],
    nah = Math.max(um[2] - um[0], um[3] - um[1]) < 0.9, // (what fills the picture is as sharp as it gets)
    wert = o => o.p + 0.15 * o.gut;
  let aus = null;
  for (const q of [nah && um, null].filter((q, i) => q || i)) {
    for (const punkte of best.drin > 0.5 ? [[punkt], []] : [[]])
      for (const U of (await umrisse({ bild, px, b, h, um: q, kasten: k, punkte })).U) {
        const o = { ...U, p: IDGANZ.passt(U, best) };
        if (!aus || wert(o) > wert(aus)) aus = o;
      }
    if (aus.p > 0.75) break;
  }
  const { n: _, p: passt, ...M } = aus;
  return {
    ...M,
    m: IDGANZ.halte(aus, best),
    ganz: 1 / (1 + Math.exp(-best.s)),
    bau,
    kasten: k,
    passt,
    spur,
    ms: [t1 - t0, t2 - t1, performance.now() - t2].map(Math.round),
  };
}

// ---------------- the thing in three dimensions ----------------
// how near every pixel of a part of the picture is, as the network sees it: 518 × 518
const TIEF = 518;
async function tiefe(P, b, h, Q) {
  const S = await netz('tiefe'),
    F = TIEF * TIEF,
    ein = new Float32Array(3 * F),
    // (the colours as this network learned them)
    M = [0.485, 0.456, 0.406],
    W = [0.229, 0.224, 0.225];
  ausschnitt(P, b, h, Q, TIEF, ein, 0, true);
  for (let k = 0; k < 3; k++) for (let i = k * F; i < (k + 1) * F; i++) ein[i] = ((Math.min(1, Math.max(-1, ein[i])) + 1) / 2 - M[k]) / W[k]; // prettier-ignore
  return (await S.run({ bild: new ort.Tensor('float32', ein, [1, 3, TIEF, TIEF]) })).tiefe.data;
}
// the picture whose depth is known: the last one somebody tapped in      X: what the body is made from, the whole picture or the piece round the thing
let RAUM = null;
async function raum({ bild, px, b, h, punkte, schere: maske, grob }) {
  const t0 = performance.now();
  if (!RAUM || RAUM.bild !== bild) {
    const P = new Uint8ClampedArray(px);
    await netz('tiefe');
    const t1 = performance.now(),
      L = RAUMLAGE.lage({ px: P, b, h, d: await tiefe(P, b, h, [0, 0, 1, 1]), N: TIEF }),
      B = RAUMLAGE.boden(L);
    RAUM = { bild, px: P, b, h, L, B, E: RAUMLAGE.hoehen(L, B), X: null, K: null, dauer: performance.now() - t1 };
  }
  RAUM.X = RAUM.K = null;
  if (!punkte.length) return { b: 0, h: 0, m: null };
  const { L, B, E, px: P } = RAUM,
    q = RAUMUMRISS.finde(L, E, B, punkte, maske),
    // (where the depth shows no edge, a thing flat on a wall, the scissors have the last word)
    R = q ? q.R : maske && Uint8Array.from({ length: L.W * L.H }, (_, i) => (maske.m[((((i / L.W) | 0) + 0.5) * (maske.h / L.H) | 0) * maske.b + (((i % L.W) + 0.5) * (maske.b / L.W) | 0)] >= 128 ? 1 : 0)); // prettier-ignore
  if (!R) return { b: L.W, h: L.H, m: null };
  RAUM.X = { L, B, R, px: P, b, h };
  const hoch = B ? spitze(L, B, R) : 0;
  // the closer look (on a device that took long for the first one it stays at that)
  const k = RAUMNAH.kasten(L, R, b, h);
  if (q && k.nah && !grob && RAUM.dauer < 9000) {
    const [x0, y0, x1, y1] = k.px,
      Q = [x0 / b, y0 / h, x1 / b, y1 / h],
      bn = x1 - x0,
      stueck = new Uint8ClampedArray(bn * (y1 - y0) * 4);
    for (let y = y0; y < y1; y++) stueck.set(P.subarray((y * b + x0) * 4, (y * b + x1) * 4), (y - y0) * bn * 4);
    const M = { b: 512, h: 512, m: new Uint8Array(512 * 512) };
    // (the whole thing is cut out already, sharper than another look at the piece would do it)
    if (maske && maske.ganz)
      for (let i = 0; i < M.m.length; i++) {
        const [x, y] = [Q[0] + (((i % 512) + 0.5) / 512) * (Q[2] - Q[0]), Q[1] + ((((i / 512) | 0) + 0.5) / 512) * (Q[3] - Q[1])]; // prettier-ignore
        M.m[i] = maske.m[Math.floor(y * maske.h) * maske.b + Math.floor(x * maske.b)];
      }
    for (const [x, y] of maske && maske.ganz ? [] : punkte) {
      const [u, v] = [(x - Q[0]) / (Q[2] - Q[0]), (y - Q[1]) / (Q[3] - Q[1])];
      if (!(u > 0 && u < 1 && v > 0 && v < 1)) continue;
      const m = (await schere(P, b, h, Q, u, v)).m;
      for (let i = 0; i < m.length; i++) M.m[i] = Math.max(M.m[i], m[i]);
    }
    const Y = RAUMNAH.nah({ ...RAUM.X }, k, { px: stueck, d: await tiefe(P, b, h, Q), N: TIEF, schere: M, punkte });
    if (Y) {
      RAUM.X = Y;
      return { ...ganz(weich(Y.R, Y.L.W, Y.L.H), Y.L, Q), hoch, ms: Math.round(performance.now() - t0) };
    }
  }
  return { b: L.W, h: L.H, m: weich(R, L.W, L.H), hoch, ms: Math.round(performance.now() - t0) };
}
// how far its top is above the ground, in heights of the camera (whoever takes the picture holds it at about 1.5 m: so one knows a bowl of fire from a chimney)
function spitze({ W, Z }, { e }, R) {
  const V = [];
  for (let i = 0; i < R.length; i++) if (R[i]) V.push(1 - (e[0] * (i % W) + e[1] * ((i / W) | 0) + e[2]) / Z[i]);
  V.sort((p, q) => p - q);
  return V.length ? V[(V.length * 0.97) | 0] - Math.min(0.3, Math.max(0, V[(V.length * 0.03) | 0])) : 0;
}
// the outline of a piece as one of the whole picture, as fine as the piece
function ganz(m, { W, H }, [x0, y0, x1, y1]) {
  const f = Math.min(1, 1400 / Math.max(W / (x1 - x0), H / (y1 - y0))),
    b = Math.round((f * W) / (x1 - x0)),
    h = Math.round((f * H) / (y1 - y0)),
    aus = new Uint8Array(b * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < b; x++) {
      const u = Math.floor((((x + 0.5) / b - x0) / (x1 - x0)) * W),
        v = Math.floor((((y + 0.5) / h - y0) / (y1 - y0)) * H);
      if (u >= 0 && v >= 0 && u < W && v < H) aus[y * b + x] = m[v * W + u];
    }
  return { b, h, m: aus };
}
// an outline of whole pixels with a soft edge
function weich(R, W, H) {
  const Q = new Float32Array(W * H),
    aus = new Uint8Array(W * H),
    am = (A, x, y) => A[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) Q[y * W + x] = (am(R, x - 1, y) + 2 * am(R, x, y) + am(R, x + 1, y)) / 4; // prettier-ignore
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) aus[y * W + x] = Math.round((255 * (am(Q, x, y - 1) + 2 * am(Q, x, y) + am(Q, x, y + 1))) / 4); // prettier-ignore
  return aus;
}
async function koerper({ bild, hoehe, hinten, form, tief, ziel = 20000 }) {
  const t0 = performance.now();
  if (!RAUM || RAUM.bild !== bild || !RAUM.X) return { leer: true };
  const K = RAUMHEIL.heil(RAUMKOERPER.koerper(RAUM.X, { hoehe, hinten, form, tief })),
    D = K.idx.length > ziel * 3 ? await duenn({ ...K, far: null, ziel, genau: 0.02 }) : K,
    aus = { pos: D.pos, nor: D.nor, uv: D.uv, idx: D.idx, tex: K.bild, mass: K.mass, dreh: K.dreh, hinten: K.hinten, rund: K.rund, eins: K.eins }; // prettier-ignore
  RAUM.K = aus;
  return { ...aus, ms: Math.round(performance.now() - t0) };
}
const ansicht = ({ bild, winkel, kante }) => (RAUM && RAUM.bild === bild && RAUM.K ? RAUMRUNDE.ansicht(RAUM.K, winkel, { kante }) : { leer: true }); // prettier-ignore

// ---------------- a 3D model with fewer triangles ----------------
async function duenn({ pos, nor, uv, far, idx, ziel, genau }) {
  await MeshoptSimplifier.ready;
  const n = pos.length / 3,
    k = uv ? 5 : 3,
    A = new Float32Array(n * k);
  for (let i = 0; i < n; i++) {
    A.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]], i * k);
    if (uv) A.set([uv[i * 2], uv[i * 2 + 1]], i * k + 3);
  }
  // (as little as it takes: first what nobody sees, then a little more)
  // (a body out of a picture has one skin and many small uneven places: its picture may shift a little more)
  let I = idx;
  for (const f of genau ? [genau] : [0.01, 0.03, 0.1]) {
    I = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, A, k, genau ? [0.12, 0.12, 0.12, 0.6, 0.6] : uv ? [0.4, 0.4, 0.4, 1, 1] : [0.4, 0.4, 0.4], null, Math.min(idx.length, ziel * 3), f, f > 0.02 ? ['Prune', 'Permissive'] : ['Prune'])[0]; // prettier-ignore
    if (I.length <= ziel * 3.6) break;
  }
  const [R, m] = MeshoptSimplifier.compactMesh(I),
    nimm = (Q, j) => {
      if (!Q) return null;
      const aus = new Float32Array(m * j);
      for (let i = 0; i < n; i++) if (R[i] < m) for (let e = 0; e < j; e++) aus[R[i] * j + e] = Q[i * j + e];
      return aus;
    };
  return { pos: nimm(pos, 3), nor: nimm(nor, 3), uv: nimm(uv, 2), far: nimm(far, 3), idx: I };
}

// one after the other
let reihe = Promise.resolve();
function dran(fn) {
  const p = reihe.then(fn);
  reihe = p.catch(() => {});
  return p;
}
self.onmessage = async ({ data }) => {
  if (data.op === 'start') {
    O = data;
    ORT.env.wasm.wasmPaths = data.ort;
    return;
  }
  const { nr, op } = data;
  try {
    const tut = { tipp, umrisse, ganz: dasGanze, blick, duenn, raum, koerper, ansicht }[op];
    postMessage({ nr, ...(await (op === 'wo' ? wo(data) : dran(() => tut(data)))) });
  } catch (e) {
    postMessage({ nr, fehler: String((e && e.message) || e) });
  }
};
