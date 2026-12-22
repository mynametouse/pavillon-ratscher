// ===================== echt-bauen baukasten 8: a small picture of a free building from the very pieces it is drawn of (GBFREIBILD, pure) =====================
// The cards of the shelf „Selbst bauen“ (gg/gg_frei.js): parallel lines, seen from the front and a little from the right, light from the
// upper left, a thin line where one piece ends and another begins. Every picture point knows what lies in front (a depth per point), so
// nothing shows through as it does when faces are only sorted. No canvas, no graphics card: numbers in, numbers out.
//   male(parts, w, h, { hell }) → Uint8ClampedArray (w × h × 4) – parts: what GBBAU.build(…).parts gives
import { GBFREI as F } from './gb_frei.js';
export const GBFREIBILD = (() => {
  const v = F.v;
  const TON = {
    holz: [192, 141, 85],
    moebel: [222, 186, 136],
    schal: [201, 160, 106],
    fassH: [207, 165, 107],
    scheit: [186, 142, 92],
    beton: [190, 186, 176],
    platte: [170, 166, 156],
    stahl: [92, 96, 100],
    glas: [196, 224, 232],
    erde: [134, 100, 68],
    wasser: [112, 170, 194],
    dach_pappe: [92, 88, 84],
    dach_blech: [128, 138, 142],
    dach_glas: [206, 226, 230],
    stab: [122, 98, 70],
    kies: [150, 146, 138],
  };
  // a drawn piece as faces: [{ n: its normal, P: its corners }]
  function seiten(p) {
    const K = [],
      quader = (c, E) =>
        E.forEach(([n, h], j) => {
          const [a, ha] = E[(j + 1) % 3],
            [b, hb] = E[(j + 2) % 3];
          for (const s of [1, -1])
            K.push({
              n: v.mul(n, s),
              P: [
                [-1, -1],
                [1, -1],
                [1, 1],
                [-1, 1],
              ].map(([x, y]) => v.add(v.add(v.add(c, v.mul(n, s * h)), v.mul(a, x * ha)), v.mul(b, y * hb))),
            });
        });
    const EX = [1, 0, 0],
      EY = [0, 1, 0],
      EZ = [0, 0, 1];
    if (p.t === 'box') {
      const [x0, x1, y0, y1, z0, z1] = p.a;
      quader(
        [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
        [
          [EX, (x1 - x0) / 2],
          [EY, (y1 - y0) / 2],
          [EZ, (z1 - z0) / 2],
        ]
      );
    } else if (p.t === 'pipe') {
      const l = i => (p.ax === 'xyz'[i] ? p.len / 2 : p.r);
      quader(p.c, [
        [EX, l(0)],
        [EY, l(1)],
        [EZ, l(2)],
      ]);
    } else if (p.t === 'stab') {
      const r = F.rahmen({ a: p.von, b: p.bis });
      let w = r.v,
        h = r.w;
      if (p.n) {
        // (its height lies along n, as gbau/gb_3d.js draws it)
        const q = v.sub(p.n, v.mul(r.u, v.dot(p.n, r.u)));
        if (v.len(q) > 1e-6) {
          h = v.eins(q);
          w = v.cross(h, r.u);
        }
      }
      quader(v.mitte(p.von, p.bis), [
        [r.u, r.L / 2],
        [w, p.q[0] / 2],
        [h, p.q[1] / 2],
      ]);
    } else if (p.t === 'prism') {
      const q = (a, [s, z]) => (p.ax === 'x' ? [a, s, z] : [s, a, z]),
        N = p.poly.length,
        fl = p.poly.reduce((m, e, i) => m + e[0] * p.poly[(i + 1) % N][1] - p.poly[(i + 1) % N][0] * e[1], 0),
        s = Math.sign(fl) || 1;
      K.push({ n: q(1, [0, 0]), P: p.poly.map(e => q(p.a1, e)) }, { n: q(-1, [0, 0]), P: p.poly.map(e => q(p.a0, e)) });
      p.poly.forEach((e, i) => {
        const f = p.poly[(i + 1) % N];
        K.push({
          n: v.eins(q(0, [(f[1] - e[1]) * s, -(f[0] - e[0]) * s])),
          P: [q(p.a0, e), q(p.a1, e), q(p.a1, f), q(p.a0, f)],
        });
      });
    } else if (p.t === 'ball' && p.r > 0.06) {
      // (a coarse ball: eight bands of twelve faces)
      const s = p.s || [1, 1],
        sz = p.sz || 1,
        pt = (i, j) => {
          const t = (Math.PI * i) / 8,
            f = (Math.PI * j) / 6,
            n = [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)];
          return { n, q: v.add(p.c, [n[0] * p.r * s[0], n[1] * p.r * s[1], n[2] * p.r * sz]) };
        };
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 12; j++) {
          const E = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
          K.push({ n: v.eins(E.reduce((a, e) => v.add(a, e.n), [0, 0, 0])), P: E.map(e => e.q), rund: true });
        }
    }
    return K;
  }
  const A = 0.62, // turned to the right …
    B = 0.4, // … and seen from above (radians)
    ca = Math.cos(A),
    sa = Math.sin(A),
    cb = Math.cos(B),
    sb = Math.sin(B);
  // to the picture: right, up, and how far in front (the front of a building is +y)
  const pr = q => {
    const x = -q[0] * ca + q[1] * sa,
      y = q[0] * sa + q[1] * ca;
    return [x, q[2] * cb - y * sb, y * cb + q[2] * sb];
  };
  function male(parts, w, h, o = {}) {
    const f = 2, // twice as fine, then averaged
      W = w * f,
      H = h * f,
      V = [];
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9,
      nr = 0;
    const L = [-0.35, 0.55, 0.76]; // the light, in the building's frame
    for (const p of parts) {
      nr++;
      for (const s of seiten(p)) {
        if (pr(s.n)[2] <= 1e-6) continue;
        // (what is in the ground is not seen)
        if (s.P.every(q => q[2] < 0.002)) continue;
        const P = s.P.map(q => pr([q[0], q[1], Math.max(0, q[2])])),
          t = TON[p.m] || TON.holz,
          e = 0.66 + 0.4 * Math.max(0, v.dot(s.n, L)) + 0.08 * s.n[2];
        for (const q of P) {
          x0 = Math.min(x0, q[0]);
          x1 = Math.max(x1, q[0]);
          y0 = Math.min(y0, q[1]);
          y1 = Math.max(y1, q[1]);
        }
        V.push({
          P,
          c: t.map(c => Math.min(255, c * e)),
          id: nr * 8 + (s.rund ? 0 : 1 + (K7(s.n) % 7)),
          a: p.m === 'glas' || p.m === 'dach_glas' ? 0.45 : 1,
        });
      }
    }
    if (!V.length) return new Uint8ClampedArray(w * h * 4);
    const k = Math.min((W * 0.9) / Math.max(0.5, x1 - x0), (H * 0.86) / Math.max(0.5, y1 - y0)),
      ox = W / 2 - ((x0 + x1) / 2) * k,
      oy = H * 0.5 + ((y0 + y1) / 2) * k;
    // the lawn: paler towards the back, a soft shade under the building
    const C = new Float32Array(W * H * 3),
      Z = new Float32Array(W * H).fill(-1e9),
      ID = new Int32Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x,
          t = y / H,
          c = [214 - 34 * t, 222 - 22 * t, 196 - 58 * t];
        C[3 * i] = c[0];
        C[3 * i + 1] = c[1];
        C[3 * i + 2] = c[2];
      }
    // the shade on the ground: every face laid down along the light
    const schatten = q => {
      const t = q[2] / L[2];
      return pr([q[0] - L[0] * t, q[1] - L[1] * t, 0]);
    };
    const S = new Uint8Array(W * H);
    const fuelle = (P, tu) => {
      // a convex or simple polygon, line by line
      const Q = P.map(q => [ox + q[0] * k, oy - q[1] * k, q[2]]);
      let a = 1e9,
        b = -1e9;
      for (const q of Q) {
        a = Math.min(a, q[1]);
        b = Math.max(b, q[1]);
      }
      for (let y = Math.max(0, Math.ceil(a - 0.5)); y <= Math.min(H - 1, Math.floor(b - 0.5)); y++) {
        const X = [];
        for (let i = 0; i < Q.length; i++) {
          const p = Q[i],
            q = Q[(i + 1) % Q.length];
          if (p[1] > y + 0.5 === q[1] > y + 0.5) continue;
          const t = (y + 0.5 - p[1]) / (q[1] - p[1]);
          X.push([p[0] + (q[0] - p[0]) * t, p[2] + (q[2] - p[2]) * t]);
        }
        X.sort((p, q) => p[0] - q[0]);
        for (let i = 0; i + 1 < X.length; i += 2) {
          const [xa, za] = X[i],
            [xb, zb] = X[i + 1],
            d = xb - xa || 1;
          for (let x = Math.max(0, Math.ceil(xa - 0.5)); x <= Math.min(W - 1, Math.floor(xb - 0.5)); x++)
            tu(y * W + x, za + ((zb - za) * (x + 0.5 - xa)) / d);
        }
      }
    };
    for (const p of parts)
      if (p.m !== 'glas')
        for (const s of seiten(p)) {
          if (v.dot(s.n, L) <= 0 || s.P.every(q => q[2] < 0.002)) continue;
          fuelle(
            s.P.map(q => schatten([q[0], q[1], Math.max(0, q[2])])),
            i => (S[i] = 1)
          );
        }
    for (let i = 0; i < W * H; i++) if (S[i]) for (let c = 0; c < 3; c++) C[3 * i + c] *= 0.8;
    const durch = V.filter(e => e.a < 1);
    for (const e of V)
      if (e.a === 1)
        fuelle(e.P, (i, z) => {
          if (z <= Z[i]) return;
          Z[i] = z;
          ID[i] = e.id;
          C[3 * i] = e.c[0];
          C[3 * i + 1] = e.c[1];
          C[3 * i + 2] = e.c[2];
        });
    // the edges: where another face begins
    const R = new Float32Array(C);
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (ID[i] === ID[i + 1] && ID[i] === ID[i + W]) continue;
        const j = Z[i] >= Math.max(Z[i + 1], Z[i + W]) ? i : Z[i + 1] >= Z[i + W] ? i + 1 : i + W;
        for (let c = 0; c < 3; c++) R[3 * j + c] = C[3 * j + c] * 0.62;
      }
    for (const e of durch)
      fuelle(e.P, (i, z) => {
        if (z > Z[i]) for (let c = 0; c < 3; c++) R[3 * i + c] = R[3 * i + c] * (1 - e.a) + e.c[c] * e.a;
      });
    const out = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = 4 * (y * w + x);
        for (let c = 0; c < 3; c++) {
          let s = 0;
          for (let b = 0; b < f; b++) for (let a = 0; a < f; a++) s += R[3 * ((y * f + b) * W + x * f + a) + c];
          out[i + c] = s / (f * f);
        }
        out[i + 3] = 255;
      }
    return out;
  }
  // a number for a direction (faces of one piece that lie differently get a line between them)
  const K7 = n => Math.abs(Math.round(n[0] * 3) + 5 * Math.round(n[1] * 3) + 11 * Math.round(n[2] * 3));
  return { male, seiten };
})();
if (typeof window !== 'undefined') window.GBFREIBILD = GBFREIBILD;
