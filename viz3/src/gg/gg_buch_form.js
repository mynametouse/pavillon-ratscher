// ===================== natur-verweilen: the garden book as nets (GGBUCHFORM, pure) =====================
// The open book in its own frame, metres: x from the fold to the right, y up the page, z towards the reader. Two boards that rise to their outer edges, a block
// of paper on each (its surface GGBUCHREIN.flaeche), the sheet that turns, a ribbon, and the two hands that hold it: fingers behind the boards, the thumbs on
// the margins. Colours of cover, paper edges and ribbon are fields of one small picture (FELD: v in the picture's upper part …).
//   GGBUCHFORM.seite(rechts, dicke)     the paper one reads: { pos, uv, idx, nor }
//   GGBUCHFORM.koerper(dR, dL)          boards, blocks, ribbon in one net
//   GGBUCHFORM.blatt(k, dR, dL, m)      the turning sheet written into m = { pos, nor } (both sides share it); .blattNetz() its uv and index
//   GGBUCHFORM.haende()                 { haut, aermel } both hands in the book's frame, posed
import { GGBUCHREIN } from './gg_buch_rein.js';
import { GGKOERPER } from './gg_verweilen_koerper.js';
export const GGBUCHFORM = (() => {
  const { sin, cos, max, min, hypot, floor } = Math,
    B = GGBUCHREIN,
    K = GGKOERPER,
    { w, h } = B.MASS,
    NU = 32,
    NV = 24, // fine enough for the soft shadow of a thumb
    UEBER = 0.0045, // m: the boards stand out over the paper
    BRETT = 0.0026;
  // where in the picture the plain colours lie: [u0, v0, u1, v1]
  const FELD = {
    leinen: [0.02, 0.52, 0.98, 0.98],
    schnitt: [0.02, 0.27, 0.98, 0.48],
    band: [0.06, 0.05, 0.2, 0.2],
    innen: [0.3, 0.05, 0.9, 0.2],
  };
  const leer = () => ({ pos: [], uv: [], idx: [] });
  const fertig = m => {
    const pos = Float32Array.from(m.pos),
      idx = Uint32Array.from(m.idx),
      nor = K.normalen(pos, idx);
    // (a face that runs out to nothing at the fold has a corner without a direction: it takes that of its neighbours – four corners a face)
    for (let i = 0; i < nor.length; i += 3)
      if (!(nor[i] || nor[i + 1] || nor[i + 2])) {
        const v = floor(i / 12) * 12,
          j = [v, v + 3, v + 6, v + 9].find(q => nor[q] || nor[q + 1] || nor[q + 2]);
        nor.set(j === undefined ? [0, 0, 1] : nor.slice(j, j + 3), i);
      }
    return { pos, uv: Float32Array.from(m.uv), idx, nor };
  };
  // a four-cornered face (counter-clockwise seen from outside) with a field of the picture on it
  function vier(m, a, b, c, d, f, su = 1, sv = 1) {
    const i = m.pos.length / 3,
      [u0, v0, u1, v1] = f,
      U = u0 + (u1 - u0) * min(1, su),
      W = v0 + (v1 - v0) * min(1, sv);
    m.pos.push(...a, ...b, ...c, ...d);
    m.uv.push(u0, v0, U, v0, U, W, u0, W);
    m.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // the page one reads, lying on its block: rechts true/false
  function seite(rechts, dicke) {
    const P = B.flaeche(dicke, NU),
      m = leer(),
      s = rechts ? 1 : -1;
    const n = NU + 1;
    for (let j = 0; j <= NV; j++)
      for (let i = 0; i <= NU; i++) {
        m.pos.push(P[i][0] * w * s, (j / NV - 0.5) * h, P[i][1] * w);
        m.uv.push(rechts ? i / NU : 1 - i / NU, j / NV);
        if (!i || !j) continue;
        const d = j * n + i,
          c = d - 1,
          b = d - n,
          a = b - 1;
        if (rechts) m.idx.push(a, b, c, b, d, c);
        else m.idx.push(b, a, c, b, c, d);
      }
    return fertig(m);
  }
  function koerper(dR, dL) {
    const m = leer();
    for (const s of [1, -1]) {
      const dicke = s > 0 ? dR : dL,
        P = B.flaeche(dicke, NU),
        cw = cos(B.NEIG),
        sw = sin(B.NEIG),
        // the board's upper face runs from the fold straight out; the paper lies on it
        brett = t => [t * cw, t * sw],
        L = w + UEBER,
        H = h / 2 + UEBER,
        // corners in the order that faces outwards on either side
        f = (a, b, c, d, F, su, sv) => (s > 0 ? vier(m, a, b, c, d, F, su, sv) : vier(m, b, a, d, c, F, su, sv)),
        p = (x, y, z) => [x * s, y, z];
      // paper: the edge one's thumb lies at, head and foot (a strip under the curve of the surface)
      const e = P[NU],
        E = brett(w);
      f(
        p(E[0], -h / 2, E[1]),
        p(E[0], h / 2, E[1]),
        p(e[0] * w, h / 2, max(E[1] + 0.0006, e[1] * w)),
        p(e[0] * w, -h / 2, max(E[1] + 0.0006, e[1] * w)),
        FELD.schnitt,
        1,
        1
      );
      for (const kopf of [1, -1])
        for (let i = 0; i < NU; i += 2) {
          const a = P[i],
            b = P[i + 2],
            A = brett(hypot(a[0], a[1]) * w * 0.999),
            C = brett(hypot(b[0], b[1]) * w * 0.999),
            y = (kopf * h) / 2,
            q = [
              p(A[0], y, A[1]),
              p(C[0], y, C[1]),
              p(b[0] * w, y, max(C[1], b[1] * w)),
              p(a[0] * w, y, max(A[1], a[1] * w)),
            ];
          if (kopf > 0) q.reverse();
          f(...q, [FELD.schnitt[0], FELD.schnitt[1], FELD.schnitt[2], FELD.schnitt[3]], 0.08, 1);
        }
      // the board: its inner rim (seen round the paper), its edges, its back
      const o = [-sw * BRETT, cw * BRETT],
        R0 = brett(-0.002),
        R1 = brett(L),
        u = q => [q[0] - o[0], q[1] - o[1]],
        U0 = u(R0),
        U1 = u(R1);
      f(p(R0[0], -H, R0[1]), p(R1[0], -H, R1[1]), p(R1[0], H, R1[1]), p(R0[0], H, R0[1]), FELD.leinen, 1, 1);
      f(p(U1[0], -H, U1[1]), p(U0[0], -H, U0[1]), p(U0[0], H, U0[1]), p(U1[0], H, U1[1]), FELD.leinen, 1, 1);
      f(p(R1[0], -H, R1[1]), p(U1[0], -H, U1[1]), p(U1[0], H, U1[1]), p(R1[0], H, R1[1]), FELD.leinen, 0.04, 1);
      f(p(R0[0], H, R0[1]), p(R1[0], H, R1[1]), p(U1[0], H, U1[1]), p(U0[0], H, U0[1]), FELD.leinen, 1, 0.04);
      f(p(U0[0], -H, U0[1]), p(U1[0], -H, U1[1]), p(R1[0], -H, R1[1]), p(R0[0], -H, R0[1]), FELD.leinen, 1, 0.04);
    }
    // the ribbon: out of the fold over the foot, hanging, its end cut to a point – seen from both sides
    const G = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      G.push([
        0.004 + 0.011 * t + 0.004 * sin(t * 5),
        -h / 2 + 0.03 - 0.115 * t,
        0.0075 - 0.02 * t * t + 0.004 * sin(t * 4),
      ]);
    }
    for (let i = 0; i < 12; i++) {
      const a = G[i],
        b = G[i + 1],
        l = 0.0028;
      vier(
        m,
        [a[0] - l, a[1], a[2]],
        [b[0] - l, b[1], b[2]],
        [b[0] + l, b[1], b[2] + 0.0006],
        [a[0] + l, a[1], a[2] + 0.0006],
        FELD.band
      );
      vier(
        m,
        [a[0] + l, a[1], a[2] + 0.0004],
        [b[0] + l, b[1], b[2] + 0.0004],
        [b[0] - l, b[1], b[2] - 0.0002],
        [a[0] - l, a[1], a[2] - 0.0002],
        FELD.band
      );
    }
    return fertig(m);
  }
  // the sheet: uv of its two sides (a right page in front, a left page behind) and one index for each
  function blattNetz() {
    const vorn = [],
      hinten = [],
      iv = [],
      ih = [],
      n = NU + 1;
    for (let j = 0; j <= NV; j++)
      for (let i = 0; i <= NU; i++) {
        vorn.push(i / NU, j / NV);
        hinten.push(1 - i / NU, j / NV);
        if (i && j) {
          const a = (j - 1) * n + i - 1,
            b = a + 1,
            c = a + n,
            d = c + 1;
          iv.push(a, b, c, b, d, c);
          ih.push(b, a, c, b, c, d);
        }
      }
    return {
      n: n * (NV + 1),
      vorn: Float32Array.from(vorn),
      hinten: Float32Array.from(hinten),
      iv: Uint32Array.from(iv),
      ih: Uint32Array.from(ih),
    };
  }
  // its place at k (0 right … 1 left) into pos and the two sides' normals; a hair above the page it lies on
  function blatt(k, dR, dL, pos, nv, nh) {
    const n = NU + 1;
    for (let j = 0; j <= NV; j++) {
      const v = j / NV,
        P = B.bogen(k, v, dR, dL, NU);
      for (let i = 0; i <= NU; i++) {
        const q = (j * n + i) * 3,
          a = P[max(0, i - 1)],
          b = P[min(NU, i + 1)],
          l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
          nx = -(b[1] - a[1]) / l,
          nz = (b[0] - a[0]) / l,
          auf = 0.00035 * min(1, i / 3);
        pos[q] = P[i][0] * w + nx * auf * (1 - 2 * k);
        pos[q + 1] = (v - 0.5) * h;
        pos[q + 2] = P[i][1] * w + auf + (0.0004 * i) / NU;
        nv[q] = nx;
        nv[q + 1] = 0;
        nv[q + 2] = nz;
        nh[q] = -nx;
        nh[q + 1] = 0;
        nh[q + 2] = -nz;
      }
    }
  }
  // ---------------- the hands ----------------
  const dreh = (p, a) => [p[0] * cos(a) - p[2] * sin(a), p[1], p[0] * sin(a) + p[2] * cos(a)];
  let HAENDE = null;
  function haende() {
    if (HAENDE) return HAENDE;
    // in the frame of the right board (x along it, z off it): the wrist below its outer corner, the fingers up behind it, the thumb over the edge onto the margin
    const o = [0.137, -0.192, -0.0325],
      x = [-0.33, 0.94, 0.03],
      l = hypot(...x),
      X = x.map(v => v / l),
      Z0 = [0, 0, -1],
      d = X[0] * Z0[0] + X[1] * Z0[1] + X[2] * Z0[2],
      zz = Z0.map((v, i) => v - X[i] * d),
      zl = hypot(...zz),
      Z = zz.map(v => v / zl),
      Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]],
      inHand = p => {
        const q = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
        return [X, Y, Z].map(e => q[0] * e[0] + q[1] * e[1] + q[2] * e[2]);
      },
      richt = p => [X, Y, Z].map(e => p[0] * e[0] + p[1] * e[1] + p[2] * e[2]);
    const H = K.hand({
      finger: [
        [-3, 5, 4, 5],
        [-4, 5, 3, 1],
        [-3, 5, 4, -4],
        [0, 6, 5, -10],
      ],
      gelenke: [inHand([0.163, -0.13, -0.004]), inHand([0.1545, -0.1015, 0.0185]), inHand([0.1365, -0.0775, 0.0215])],
      nagel: richt([0.25, 0.1, 1].map(v => v / hypot(0.25, 0.1, 1))),
      arm: 0.1,
      h: 0.0034,
    });
    // the sleeve from the wrist down
    const S = K.rohr(
      K.linie(
        [
          { p: [-0.058, 0, -0.002], a: 0.041, b: 0.033 },
          { p: [-0.066, 0, -0.002], a: 0.0425, b: 0.0345 },
          { p: [-0.1, 0, -0.004], a: 0.044, b: 0.037 },
          { p: [-0.17, 0.004, -0.014], a: 0.05, b: 0.044 },
          { p: [-0.27, 0.01, -0.04], a: 0.057, b: 0.052 },
        ],
        34
      ),
      [0, 0, 1],
      {
        seg: 26,
        falten: (a, s, u) => {
          const f = t => 1 - Math.pow(Math.abs(sin(t)), 0.55);
          return (
            (u < 0.09 ? 0.0022 : 0) +
            0.0042 * f(s * 62 + sin(a) * 1.4) * min(1, u * 4) * (0.5 + 0.5 * sin(a + 1)) +
            0.0025 * f(s * 27 - a * 0.8)
          );
        },
      }
    );
    const M = { o, x: X, y: Y, z: Z },
      rechts = m => {
        // into the board's frame, then up with the board; the net was made for a counter-clockwise frame: keep it so
        const g = K.gestellt(m, M);
        for (const a of [g.pos, g.nor])
          for (let i = 0; i < a.length; i += 3) {
            const q = dreh([a[i], a[i + 1], a[i + 2]], B.NEIG);
            a[i] = q[0];
            a[i + 2] = q[2];
          }
        return g;
      },
      spiegel = g => {
        const p = g.pos.slice(),
          n = g.nor.slice(),
          idx = g.idx.slice();
        for (let i = 0; i < p.length; i += 3) {
          p[i] = -p[i];
          n[i] = -n[i];
        }
        for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
        return { pos: p, nor: n, uv: g.uv.slice(), idx };
      },
      hr = rechts(H),
      sr = rechts(S);
    HAENDE = { haut: [hr, spiegel(hr)], aermel: [sr, spiegel(sr)] };
    return HAENDE;
  }
  return { NU, NV, FELD, seite, koerper, blattNetz, blatt, haende };
})();
