// echt-bauen passung: the garden's houses for the tests without a browser – their shapes as read once from the model
// (haeuser_heute.json: every part a cross-section times a length in the house's own frame), handed to gbau/gb_passung_rein.js the way
// gbau/gb_passung.js does it in the app; and how deep one building's parts reach into another's (separating axes of convex solids).
import fs from 'node:fs';
import { GBPASSREIN as PR } from '../../../src/gbau/gb_passung_rein.js';
import { GBBAU } from '../../../src/gbau/gb_bau.js';
import { GBKAT } from '../../../src/gbau/gb_katalog.js';
import { GBREGELN } from '../../../src/gbau/gb_regeln.js';
const DATEN = JSON.parse(fs.readFileSync(new URL('./haeuser_heute.json', import.meta.url), 'utf8')).haeuser;
const NAME = { bungalow: 'Bungalow', holzhaus: 'Holzhaus', washhouse: 'Waschhaus', greenhouse: 'Gewächshaus', carport: 'Carport', garage: 'Garage', werkstatt: 'Werkstatt' };
// a frame: its middle and its x axis (a building of today: along its heading; a planned thing: GBREGELN.corners) → the garden
export const rahmen = (c, az) => {
  const a = (az * Math.PI) / 180,
    s = Math.sin(a),
    k = Math.cos(a);
  return { zu: ([x, y]) => [c[0] + x * s - y * k, c[1] + x * k + y * s], dreh: ([x, y]) => [x * s - y * k, x * k + y * s] };
};
const teile = L => L.map(q => (q.b ? { t: 'box', a: q.b } : { t: 'prism', ax: q.x ? 'x' : 'y', a0: (q.x || q.y)[0], a1: (q.x || q.y)[1], poly: q.p }));
// the houses of today: { key, name, F: frame, teile: parts, W: walls as ort() takes them, P: outline of the walls and what juts out }
export const HEUTE = Object.keys(DATEN).map(key => {
  const D = DATEN[key],
    F = rahmen(D.lage.c, D.lage.az),
    T = teile(D.teile);
  let tri = null;
  const W = D.waende.map(([run, c, a0, a1, out, art, ops]) => {
    const n = run === 'x' ? [0, out] : [out, 0],
      vor = run === 'x' ? out > 0 : out < 0,
      P = a => (run === 'x' ? [a, c] : [c, a]),
      ruhe = { a: P(vor ? a0 : a1), b: P(vor ? a1 : a0), n };
    return PR.mitGitter(
      {
        a: F.zu(ruhe.a),
        b: F.zu(ruhe.b),
        n: F.dreh(n),
        art,
        oeff: ops.map(([p, q, s, h]) => ({ a: vor ? p - a0 : a1 - q, b: vor ? q - a0 : a1 - p, s, h, tuer: s < 0.45 })).sort((p, q) => p.a - q.a),
      },
      ruhe,
      () => tri || (tri = PR.dreiecke(T))
    );
  });
  const xs = T.filter(p => p.t === 'box').flatMap(p => [p.a[0], p.a[1]]).concat(T.filter(p => p.t === 'prism').flatMap(p => (p.ax === 'x' ? [p.a0, p.a1] : p.poly.map(q => q[0])))),
    ys = T.filter(p => p.t === 'box').flatMap(p => [p.a[2], p.a[3]]).concat(T.filter(p => p.t === 'prism').flatMap(p => (p.ax === 'y' ? [p.a0, p.a1] : p.poly.map(q => q[0]))));
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return { key, name: NAME[key], F, teile: T, W, P: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(F.zu) };
});
// a planned thing in the garden
export function ding(id, typ, x, y, az, o = {}) {
  const B = GBBAU.build(typ, o);
  return { id, typ, x, y, az, o, B, key: 'p:' + id, name: B.facts.name, F: rahmen([x, y], az), teile: B.parts, W: B.facts.geschlossen ? PR.geplant({ x, y, az, typ }, B) : [], P: GBREGELN.corners({ x, y, az }, B.foot.roof || GBREGELN.wallRect(B)) };
}
// set a thing built on down at (x, y) as gbau/gb_anbau.js does: → the thing where it stands with the options that go with the place,
// q: what ort() found | null (no wall takes it)
export function anlegen(typ, x, y, o, haeuser, stehtIm = haeuser) {
  const T = GBKAT.typ(typ),
    voll = GBKAT.opts(typ, o);
  if (o.wa) voll.wa = true;
  const q = PR.ort(T, voll, x, y, haeuser, stehtIm.map(h => ({ key: h.key, name: h.name, trifft: P => PR.trifft(P, h.P) })));
  if (!q) return null;
  const { F, W, H } = q,
    r2 = v => Math.round(v * 100) / 100,
    neu = Object.assign({}, o, { an: H.key, form: F.form, fuge: F.fuge, traufe: F.traufe || 0, aufz: F.aufz || 0, wirt: PR.wirt(W.R, W, F.s, F.w, F.d), w: F.w, d: F.d });
  return Object.assign(ding(1, typ, r2(q.x), r2(q.y), r2(q.az), neu), { q });
}
// ---------------------------------------------------------------- how deep solids reach into each other ----------------------------------------------------------------
const ei = a => {
    const l = Math.hypot(...a) || 1;
    return a.map(v => v / l);
  },
  kr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// a part as convex solids: corners, the normals of its faces, the directions of its edges – in the garden's frame
export function koerper(p, F) {
  const O = [],
    raus = (E, N, K) => O.push({ p, E: E.map(e => [...F.zu([e[0], e[1]]), e[2]]), N: N.map(e => [...F.dreh([e[0], e[1]]), e[2]]), K: K.map(e => [...F.dreh([e[0], e[1]]), e[2]]) }),
    saeule = (ax, a0, a1, poly) => {
      const e = (a, b, z) => (ax === 'x' ? [a, b, z] : ax === 'y' ? [b, a, z] : [b, z, a]),
        K = [e(1, 0, 0)],
        N = [e(1, 0, 0)];
      poly.forEach(([b, z], i) => {
        const [c, y] = poly[(i + 1) % poly.length],
          d = ei([c - b, y - z, 0]);
        if (Math.hypot(c - b, y - z) < 1e-6) return;
        K.push(e(0, d[0], d[1]));
        N.push(e(0, d[1], -d[0]));
      });
      raus([a0, a1].flatMap(a => poly.map(([b, z]) => e(a, b, z))), N, K);
    };
  if (p.t === 'box') saeule('x', p.a[0], p.a[1], [[p.a[2], p.a[4]], [p.a[3], p.a[4]], [p.a[3], p.a[5]], [p.a[2], p.a[5]]]);
  else if (p.t === 'prism') {
    // (a hollow cross-section in triangles from ear to ear)
    let q = p.poly.slice();
    const fl = q.reduce((s, a, i) => s + a[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * a[1], 0);
    if (fl < 0) q.reverse();
    const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const konvex = q.every((a, i) => cr(a, q[(i + 1) % q.length], q[(i + 2) % q.length]) > -1e-6);
    if (konvex) saeule(p.ax, p.a0, p.a1, q);
    else
      for (let guard = 0; q.length > 2 && guard < 60; guard++) {
        const i = q.findIndex((b, j) => {
          const a = q[(j + q.length - 1) % q.length],
            c = q[(j + 1) % q.length];
          return cr(a, b, c) > 1e-9 && !q.some(m => m !== a && m !== b && m !== c && cr(a, b, m) > 1e-9 && cr(b, c, m) > 1e-9 && cr(c, a, m) > 1e-9);
        });
        if (i < 0) break;
        saeule(p.ax, p.a0, p.a1, [q[(i + q.length - 1) % q.length], q[i], q[(i + 1) % q.length]]);
        q.splice(i, 1);
      }
  } else if (p.t === 'pipe') {
    const n = p.r > 0.03 ? 8 : 4,
      [i, j] = p.ax === 'x' ? [1, 2] : p.ax === 'y' ? [0, 2] : [0, 1],
      k = p.ax === 'x' ? 0 : p.ax === 'y' ? 1 : 2,
      poly = Array.from({ length: n }, (_, m) => {
        const w = ((m + 0.5) / n) * 2 * Math.PI;
        return [p.c[i] + Math.cos(w) * p.r, p.c[j] + (p.half ? Math.min(0, Math.sin(w)) : Math.sin(w)) * p.r];
      });
    saeule(p.ax, p.c[k] - p.len / 2, p.c[k] + p.len / 2, poly);
  } else if (p.t === 'stab') {
    const T = PR.dreiecke([p]),
      E = new Map();
    for (let i = 0; i < T.length; i += 3) E.set([T[i], T[i + 1], T[i + 2]].map(v => v.toFixed(5)).join(), [T[i], T[i + 1], T[i + 2]]);
    const x = ei(p.bis.map((v, i) => v - p.von[i])),
      q = ei(kr(x, p.n || (Math.abs(x[2]) > 0.98 ? [1, 0, 0] : [0, 0, 1]))),
      h = kr(q, x);
    raus([...E.values()], [x, q, h], [x, q, h]);
  }
  for (const k of O) {
    k.lo = [0, 1, 2].map(i => Math.min(...k.E.map(e => e[i])));
    k.hi = [0, 1, 2].map(i => Math.max(...k.E.map(e => e[i])));
  }
  return O;
}
// how deep two convex solids reach into each other (0: apart)
export function tiefe(A, B) {
  for (let i = 0; i < 3; i++) if (A.lo[i] >= B.hi[i] || B.lo[i] >= A.hi[i]) return 0;
  let t = Infinity;
  const achse = n => {
    const l = Math.hypot(...n);
    if (l < 1e-6) return true;
    let a0 = Infinity,
      a1 = -Infinity,
      b0 = Infinity,
      b1 = -Infinity;
    for (const e of A.E) {
      const v = (e[0] * n[0] + e[1] * n[1] + e[2] * n[2]) / l;
      a0 = Math.min(a0, v);
      a1 = Math.max(a1, v);
    }
    for (const e of B.E) {
      const v = (e[0] * n[0] + e[1] * n[1] + e[2] * n[2]) / l;
      b0 = Math.min(b0, v);
      b1 = Math.max(b1, v);
    }
    t = Math.min(t, a1 - b0, b1 - a0);
    return t > 0;
  };
  for (const n of A.N) if (!achse(n)) return 0;
  for (const n of B.N) if (!achse(n)) return 0;
  for (const a of A.K) for (const b of B.K) if (!achse(kr(a, b))) return 0;
  return t;
}
// what of a thing reaches into the houses by more than tol metres: [{ haus, teil, m, tief, wo }]
export function durchdringt(d, haeuser, tol = 0.02, ausser = () => false) {
  const out = [],
    A = d.teile.filter(p => ['box', 'prism', 'pipe', 'stab'].includes(p.t) && !ausser(p)).flatMap(p => koerper(p, d.F));
  for (const h of haeuser) {
    h.K = h.K || h.teile.filter(p => ['box', 'prism', 'pipe', 'stab'].includes(p.t)).flatMap(p => koerper(p, h.F));
    for (const a of A)
      for (const b of h.K) {
        const t = tiefe(a, b);
        if (t > tol) out.push({ haus: h.key, teil: a.p.m + ' ' + a.p.t, von: b.p, tief: Math.round(t * 1000) / 1000, z: [a.lo[2], a.hi[2]].map(v => Math.round(v * 100) / 100) });
      }
  }
  return out;
}
