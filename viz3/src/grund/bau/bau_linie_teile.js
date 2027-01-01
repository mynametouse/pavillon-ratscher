// ===================== bau3d: hedges, fences, walls – what today's makers do not have, and their materials (BAULINTEILE) =====================
// The shapes are pure (no three, no document); only the mach() of a STOFFE entry draws pictures.
//   .matte .gitter .bretter .weide (N, Z, P, H, k)            welded mesh panels, wrought iron, boards, posts with wires
//   .ziegel .beton .putz .gabione (N, Z, P, H, k)             walls in level steps on a slope
//   .schlicht(N, typ, Z, P, H)                                anything seen from far: a few triangles a metre, a picture for the rest
//   .mauergrund(P, b, hoehe) → (x, y) → z   .erdstreifen(N, P, b, hoehe)   .fuss(N, stoff, P, b, hoehe, { uv, farbe })   .saumlaub(part)   .weg(P)   .jahr(art, day) → { farbe, alpha, da }   .STOFFE
//   Z: as BAULINIE.sorte(d) says (hoehe, breite, art …), P: the line [[x, y, corner?] …], k: a seed
import { GBLINIE } from '../../gbau/gb_linie.js';
import { BAUNETZ } from './bau_netz.js';
import { FOTO } from '../tempo/foto.js';
import { BODENSTOFFE } from './bau_boden_stoff.js';
export const BAULINTEILE = (() => {
  const { farbe, mal } = BAUNETZ,
    { max, min, hypot, floor, ceil, round, abs, sin, cos, sqrt, PI } = Math;
  const rnd = (i, k = 0) => {
      const v = sin(i * 127.1 + k * 311.7 + 4.1) * 43758.5453;
      return v - floor(v);
    },
    pm = (i, k) => rnd(i, k) * 2 - 1;
  // the line as a way of straight pieces: the place at s metres { x, y, tx, ty, nx, ny (left), i }
  function weg(P) {
    const S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const at = s => {
      let i = 0;
      while (i < P.length - 2 && S[i + 1] < s) i++;
      const l = S[i + 1] - S[i] || 1,
        tx = (P[i + 1][0] - P[i][0]) / l,
        ty = (P[i + 1][1] - P[i][1]) / l,
        u = s - S[i];
      return { x: P[i][0] + tx * u, y: P[i][1] + ty * u, tx, ty, nx: -ty, ny: tx, i };
    };
    return { P, S, G: S[S.length - 1], at };
  }
  // the ground under a wall: the lower side of it, the same across its thickness
  function mauergrund(P, b, hoehe) {
    let hint = 0;
    const quer = (x, y, nx, ny) => min(hoehe(x + (nx * b) / 2, y + (ny * b) / 2), hoehe(x - (nx * b) / 2, y - (ny * b) / 2)); // prettier-ignore
    return (x, y) => {
      // the nearest piece of the line, from where it was last
      let best = 1e9,
        q = null;
      for (let k = 0; k < P.length - 1; k++) {
        const i = (hint + k) % (P.length - 1),
          a = P[i],
          c = P[i + 1],
          dx = c[0] - a[0],
          dy = c[1] - a[1],
          l2 = dx * dx + dy * dy || 1,
          t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)),
          px = a[0] + dx * t,
          py = a[1] + dy * t,
          e = (x - px) ** 2 + (y - py) ** 2;
        if (e < best) {
          best = e;
          const l = sqrt(l2);
          q = [px, py, -dy / l, dx / l, i];
        }
      }
      hint = q[4];
      return quer(q[0], q[1], q[2], q[3]);
    };
  }
  // the foot of a cut hedge: its dark body from two hands above the ground down into it, on both sides and round the ends; downwards it stands back behind the leaves.
  // Its ends are as round as those of the leaves (gbau/gb_linie.js koerper): the square foot of a hedge three metres wide stood out beside them, black
  function fuss(N, stoff, P, b, hoehe, { uv, farbe: f }) {
    const W = weg(P),
      rund = min(b * 0.46, W.G / 2.2),
      n = max(1, ceil((W.G - 2 * rund) / 0.45)),
      A = [0, 0.05, 0.16, 0.34, 0.62].map(t => t * rund),
      S = [...A, ...Array.from({ length: n + 1 }, (_, i) => rund + ((W.G - 2 * rund) * i) / n), ...A.map(s => W.G - s).reverse()], // prettier-ignore
      m = S.length - 1,
      ring = (r, e, k) => {
        const R = [];
        for (const s of [-1, 1])
          for (let j = 0; j <= m; j++) {
            const i = s < 0 ? j : m - j,
              q = W.at(e + ((W.G - 2 * e) * S[i]) / W.G),
              t = min(1, min(S[i], W.G - S[i]) / rund),
              v = s * (r - k * rnd(i, s)) * sqrt(max(0.004, 1 - (1 - t) ** 2));
            R.push([q.x + q.nx * v, q.y + q.ny * v]);
          }
        return R;
      },
      oben = ring(b / 2 - 0.07, 0.06, 0),
      unten = ring(max(0.03, b / 2 - 0.19), min(0.2, W.G / 3), min(0.05, b / 8));
    oben.forEach((a, i) => {
      const j = (i + 1) % oben.length,
        [c, d, e] = [oben[j], unten[j], unten[i]],
        o = { uv: [uv, uv, uv, uv], farbe: f };
      N.viereck(stoff, [...e, hoehe(...e) - 0.02], [...d, hoehe(...d) - 0.02], [...c, hoehe(...c) + 0.24], [...a, hoehe(...a) + 0.24], o); // prettier-ignore
      N.viereck(stoff, [...e, hoehe(...e) - 0.3], [...d, hoehe(...d) - 0.3], [...d, hoehe(...d) - 0.02], [...e, hoehe(...e) - 0.02], o); // prettier-ignore
    });
  }
  // the maker's leaves end a hand above the ground: his part and the lowest of them once more, a hand further down
  function saumlaub(p) {
    const q = { ...p, pos: [...p.pos], nor: [...p.nor], uv: [...p.uv], c: [...p.c], tri: [...p.tri] };
    for (let i = 0; i < p.tri.length; i += 3) {
      const D = [p.tri[i], p.tri[i + 1], p.tri[i + 2]],
        z = min(...D.map(k => p.pos[k * 3 + 2]));
      if (z < 0.1 || z > 0.36) continue;
      for (const k of D) {
        q.tri.push(q.pos.length / 3);
        q.pos.push(p.pos[k * 3], p.pos[k * 3 + 1], p.pos[k * 3 + 2] - 0.19);
        q.nor.push(p.nor[k * 3], p.nor[k * 3 + 1], p.nor[k * 3 + 2]);
        q.uv.push(p.uv[k * 2], p.uv[k * 2 + 1]);
        for (const c of [0, 1, 2]) q.c.push(p.c[k * 3 + c] * 0.8); // (less light comes down there)
      }
    }
    return q;
  }
  // the bare earth a hedge stands in: the soil of the beds (bau_boden_stoff.js). It frays towards its edge – the second number of its colour is the way there in metres
  function erdstreifen(N, P, b, hoehe) {
    const W = weg(P),
      e = 0.15,
      r = b / 2 + 0.12,
      n = max(1, ceil((W.G - 0.5) / 0.7)),
      S = [-e, ...(W.G < 0.8 ? [W.G / 2] : Array.from({ length: n + 1 }, (_, i) => 0.25 + ((W.G - 0.5) * i) / n)), W.G + e], // prettier-ignore
      t = N.teil('erde'),
      k = t.pos.length / 3;
    S.forEach((s, i) => {
      const q = W.at(s);
      [-1, -0.45, 0, 0.45, 1].forEach((c, j) => {
        const v = c * r * (0.93 + 0.07 * rnd(i, j)),
          x = q.x + q.nx * v,
          y = q.y + q.ny * v;
        t.pos.push(x, y, hoehe(x, y) + 0.05 - 0.03 * abs(c));
        t.nor.push(q.nx * c * 0.2, q.ny * c * 0.2, 0.98);
        t.uv.push(x, y);
        t.col.push(0.9, abs(c) === 1 ? 0 : min(r - abs(v), s + e, W.G + e - s), 1);
      });
    });
    for (let i = 0; i < S.length - 1; i++)
      for (let j = 0; j < 4; j++) {
        const a = k + i * 5 + j;
        t.idx.push(a, a + 5, a + 6, a, a + 6, a + 1);
      }
  }

  // ---------------------------------------------------------------- posts and fields ----------------------------------------------------------------
  // the line cut at its corners (points with a third number): the stretches between them. (The makers bend a fence, they do not fold it: at a corner in the middle of a line they
  // set posts at every hand's breadth.)
  function strecken(P) {
    const L = [[P[0]]];
    for (let i = 1; i < P.length; i++) {
      L[L.length - 1].push(P[i].slice(0, 2));
      if (P[i][2] && i < P.length - 1) L.push([P[i].slice(0, 2)]);
    }
    return L;
  }
  const geschlossen = P => hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 0.15;
  // posts as the trade sets them (gb_linie.js posten), straight fields between them; g: the ground at a post
  function felder(P, hoehe, feld, winkel = 0.35, stich = 0.08) {
    const PO = [],
      FE = [];
    let s0 = 0;
    strecken(P).forEach((L, n) => {
      const W = GBLINIE.linie({ p: L }, 0.1),
        Q = GBLINIE.posten(W, { feld, winkel, stich }).map(p => ({ ...p, s: p.s + s0, nx: -p.ty, ny: p.tx, g: hoehe(p.x, p.y) })); // prettier-ignore
      Q.slice(1).forEach((b, i) => {
        const a = Q[i],
          L_ = hypot(b.x - a.x, b.y - a.y) || 1,
          tx = (b.x - a.x) / L_,
          ty = (b.y - a.y) / L_;
        FE.push({
          i: FE.length,
          a,
          b,
          L: L_,
          tx,
          ty,
          nx: -ty,
          ny: tx, // prettier-ignore
          at: u => ({ x: a.x + tx * u, y: a.y + ty * u, tx, ty, nx: -ty, ny: tx, s: a.s + u, g: a.g + ((b.g - a.g) * u) / L_ }), // prettier-ignore
        });
      });
      PO.push(...(n ? Q.slice(1) : Q));
      s0 += W.G;
    });
    if (geschlossen(P)) PO.pop();
    return { PO, FE };
  }
  // an upright square bar at q from z0 to z1 (above its ground), half sizes a along and c across the line
  const stab = (N, stoff, q, z0, z1, a, c, f, ohne = 'C-') =>
    N.kasten(stoff, [q.x, q.y, q.g + (z0 + z1) / 2], [q.tx * a, q.ty * a, 0], [q.nx * c, q.ny * c, 0], [0, 0, (z1 - z0) / 2], { farbe: f, ohne }); // prettier-ignore
  // a bar lying from field place u0 to u1 at the height z, half sizes c across and h up
  function holm(N, stoff, F, u0, u1, z, c, h, f, weit = 0) {
    const a = F.at(u0),
      b = F.at(u1),
      dz = b.g - a.g,
      m = [(a.x + b.x) / 2 + F.nx * weit, (a.y + b.y) / 2 + F.ny * weit, (a.g + b.g) / 2 + z];
    N.kasten(stoff, m, [(b.x - a.x) / 2, (b.y - a.y) / 2, dz / 2], [F.nx * c, F.ny * c, 0], [0, 0, h], { farbe: f, ohne: 'A+ A-' }); // prettier-ignore
  }
  // a sheet between two posts from z0 to z1; its picture in metres: u along the fence, v up (o.v: other heights of the picture)
  function blech(N, stoff, F, z0, z1, f, o = {}) {
    const a = F.at(0),
      b = F.at(F.L),
      [v0, v1] = o.v || [z0, z1],
      w = o.weit || 0,
      p = (q, z) => [q.x + F.nx * w, q.y + F.ny * w, q.g + z];
    N.viereck(stoff, p(a, z0), p(b, z0), p(b, z1), p(a, z1), {
      farbe: f,
      uv: [
        [a.s, v0],
        [b.s, v0],
        [b.s, v1],
        [a.s, v1],
      ],
    });
  }
  // a net of the planner's own helpers (x, up, −y) into the bag, on its ground
  function ausNetz(N, stoff, M, hoehe) {
    const t = N.teil(stoff),
      k = t.pos.length / 3,
      n = M.p.length / 3;
    for (let i = 0; i < n; i++) {
      const x = M.p[i * 3],
        y = -M.p[i * 3 + 2];
      t.pos.push(x, y, M.p[i * 3 + 1] + hoehe(x, y));
      t.nor.push(M.n[i * 3], -M.n[i * 3 + 2], M.n[i * 3 + 1]);
      t.uv.push(M.t[i * 2], M.t[i * 2 + 1]);
      t.col.push(M.c[i * 3], M.c[i * 3 + 1], M.c[i * 3 + 2]);
      t.idx.push(k + i);
    }
  }
  const LACK = ['#33383b', '#24432f', '#33383b', '#4a4f52'].map(farbe); // anthracite, moss green
  function matte(N, Z, P, H, k) {
    const h = Z.hoehe,
      f = LACK[k % 4],
      { PO, FE } = felder(P, H.hoehe, 2.5);
    for (const p of PO) stab(N, 'linie-stahl', p, -0.1, h + 0.03, 0.02, 0.03, f);
    for (const F of FE) blech(N, 'linie-matte', F, 0.05, h, f, { weit: 0.032 });
  }
  function gitter(N, Z, P, H, k) {
    const h = Z.hoehe,
      f = farbe(k % 3 ? '#1c1e1f' : '#23382c'),
      { PO, FE } = felder(P, H.hoehe, 2.3);
    for (const p of PO) {
      stab(N, 'linie-stahl', p, -0.1, h + 0.06, 0.022, 0.022, f);
      N.kasten('linie-stahl', [p.x, p.y, p.g + h + 0.075], [p.tx * 0.03, p.ty * 0.03, 0], [p.nx * 0.03, p.ny * 0.03, 0], [0, 0, 0.012], { farbe: f }); // prettier-ignore
    }
    for (const F of FE) {
      for (const z of [0.13, h - 0.16]) holm(N, 'linie-stahl', F, 0, F.L, z, 0.006, 0.02, f);
      const n = max(1, round(F.L / 0.125));
      for (let i = 1; i < n; i++) {
        const q = F.at((F.L * i) / n),
          r = 0.007,
          e = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, c]) => [q.x + (q.tx * a + q.nx * c) * r, q.y + (q.ty * a + q.ny * c) * r]), // prettier-ignore
          z0 = q.g + 0.06,
          z1 = q.g + h - 0.02,
          spitze = [q.x, q.y, q.g + h + 0.05];
        for (let j = 0; j < 4; j++) {
          const a = e[j],
            b = e[(j + 1) % 4];
          N.viereck('linie-stahl', [...a, z0], [...b, z0], [...b, z1], [...a, z1], { farbe: f });
          N.dreieck('linie-stahl', [...a, z1], [...b, z1], spitze, { farbe: f });
        }
      }
    }
  }
  const HOLZALTER = ['grau', 'neu', 'grau', 'moos'];
  function bretter(N, Z, P, H, k) {
    const h = Z.hoehe,
      alter = HOLZALTER[k % 4],
      { PO, FE } = felder(P, H.hoehe, 2),
      M = GBLINIE.netz(),
      T = GBLINIE.ton;
    for (const p of PO)
      GBLINIE.scheit(M, p, [[-0.045, -0.045], [0.045, -0.045], [0.045, 0.045], [-0.045, 0.045]], h - 0.04, k + p.s * 9, { ton: mal(T(k + p.s * 9, alter), 0.92), weit: -0.057, krumm: 0.003, dreh: 0.03, schief: 0.008, z0: -0.1 }); // prettier-ignore
    for (const F of FE) {
      for (const z of h > 1.3 ? [0.25, h / 2, h - 0.25] : [0.25, h - 0.25]) {
        const A = F.at(-0.03),
          B = F.at(F.L + 0.03);
        GBLINIE.riegel(M, [A.x + A.nx * 0.009, A.y + A.ny * 0.009, z], [B.x + B.nx * 0.009, B.y + B.ny * 0.009, z], k + F.i * 11 + z * 50, { b: 0.036, h: 0.08, ton: mal(T(F.i * 7 + z, alter), 0.9) }); // prettier-ignore
      }
      const n = max(1, round(F.L / 0.135));
      for (let i = 0; i < n; i++) {
        const s = k + F.i * 97 + i,
          b = (F.L / n) * (0.88 + 0.06 * rnd(s, 1)),
          sch = 0.006 * pm(s, 3);
        GBLINIE.latte(M, F.at((F.L * (i + 0.5)) / n), b, 0.02, h + 0.008 * pm(s, 2), [[b / 2, 0.006 + sch], [-b / 2, 0.006 - sch]], s, { weit: 0.028, ton: T(s, alter), schief: 0.005 }); // prettier-ignore
      }
    }
    ausNetz(N, 'linie-holz', M, H.hoehe);
  }
  function weide(N, Z, P, H, k) {
    const h = Z.hoehe,
      { PO, FE } = felder(P, H.hoehe, 3.4, 0.5, 0.15),
      M = GBLINIE.netz(),
      f = farbe('#9a9c98');
    PO.forEach((p, i) => GBLINIE.rundpfosten(M, p, h + 0.08 + 0.05 * pm(i, k), p.art ? 0.065 : 0.05, k + i * 7, { alter: 'grau', spitz: false, schief: 0.03 })); // prettier-ignore
    ausNetz(N, 'linie-rinde', M, H.hoehe);
    for (const F of FE)
      for (const z of [0.36, 0.68, 1].map(v => v * h)) {
        const a = F.at(0),
          b = F.at(F.L),
          m = F.at(F.L / 2),
          w = 0.055;
        N.rohr('linie-stahl', [[a.x + F.nx * w, a.y + F.ny * w, a.g + z], [m.x + F.nx * w, m.y + F.ny * w, m.g + z - 0.012], [b.x + F.nx * w, b.y + F.ny * w, b.g + z]], 0.0022, { n: 3, farbe: f }); // prettier-ignore
      }
  }

  // ---------------------------------------------------------------- walls ----------------------------------------------------------------
  // the outline of a wall seen from above, mitred at its corners: the points left (+1) and right (−1) of the line at s
  function rand(W, halb) {
    const { P } = W,
      n = P.length,
      // direction and stretch across at every corner of the line
      E = P.map((_, i) => {
        const a = P[max(0, i - 1)],
          b = P[i],
          c = P[min(n - 1, i + 1)],
          e = (p, q) => {
            const l = hypot(q[0] - p[0], q[1] - p[1]) || 1;
            return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
          },
          u = i ? e(a, b) : e(b, c),
          v = i < n - 1 ? e(b, c) : u,
          m = [u[0] + v[0], u[1] + v[1]],
          l = hypot(...m) || 1,
          k = min(2.5, 2 / max(0.3, l * l * 0.5)) / 1; // 1 / cos(half the turn), along the mean
        return [(m[0] / l) * min(2.5, l > 0.05 ? 2 / l : 1), (m[1] / l) * min(2.5, l > 0.05 ? 2 / l : 1), k];
      });
    return (s, seite) => {
      const q = W.at(s),
        i = abs(s - W.S[q.i]) < 1e-6 ? q.i : abs(s - W.S[q.i + 1]) < 1e-6 ? q.i + 1 : -1,
        m = i >= 0 ? E[i] : [q.nx, q.ny];
      return [q.x + m[0] * halb * seite, q.y + m[1] * halb * seite];
    };
  }
  // where a wall is cut: at its corners, and in stretches of about `je` metres between them
  function schnitte(W, je) {
    const S = [0];
    for (let i = 1; i < W.S.length; i++) {
      const n = max(1, round((W.S[i] - W.S[i - 1]) / je));
      for (let j = 1; j <= n; j++) S.push(W.S[i - 1] + ((W.S[i] - W.S[i - 1]) * j) / n);
    }
    return S;
  }
  // a wall h high and 2 · halb thick along P: on level or nearly level ground its top follows it, on a slope it goes in level steps (o.stufe: how long).
  // o: { stoff, farbe(s) → colour, uvk (how large the picture is laid), kappe: { stoff, farbe, h, ueber, sattel } }
  // vorher: the ground it was built on. Where somebody has dug before it since, its top stays where it was and it reaches down to the ground of now
  function mauerkoerper(N, P, { hoehe, vorher }, h, halb, o) {
    const W = weg(P),
      z = mauergrund(P, halb * 2, hoehe),
      z0 = vorher ? mauergrund(P, halb * 2, vorher) : z,
      grund = s => {
        const q = W.at(s);
        return z(q.x, q.y);
      },
      // no step is higher than a hand's length and a bit
      neig = max(0.001, ...schnitte(W, 3).map((s, i, L) => (i ? abs(grund(s) - grund(L[i - 1])) / (s - L[i - 1] || 1) : 0))), // prettier-ignore
      S = schnitte(W, max(0.7, min(o.stufe || 2.4, 0.24 / neig))),
      G = S.map(grund),
      GK = S.map((s, i) => max(G[i], z0(W.at(s).x, W.at(s).y))),
      steil = S.slice(1).some((s, i) => abs(GK[i + 1] - GK[i]) / (s - S[i]) > 0.045) && !o.folgt,
      R = rand(W, halb),
      kh = o.kappe ? o.kappe.h : 0,
      n = S.length - 1;
    // the top of each stretch at its two ends
    const T = [];
    for (let i = 0; i < n; i++) T.push(steil ? [max(GK[i], GK[i + 1]) + h - kh, max(GK[i], GK[i + 1]) + h - kh] : [GK[i] + h - kh, GK[i + 1] + h - kh]); // prettier-ignore
    const uv = (s, v) => [s * (o.uvk || 1), v * (o.uvk || 1)],
      hell = (f, v) => mal(f, v);
    for (let i = 0; i < n; i++) {
      const s0 = S[i],
        s1 = S[i + 1],
        f = o.farbe ? o.farbe(i) : [1, 1, 1],
        fuss = [G[i], G[i + 1]];
      for (const e of [1, -1]) {
        const a = R(e > 0 ? s1 : s0, e),
          b = R(e > 0 ? s0 : s1, e),
          [ga, gb] = e > 0 ? [fuss[1], fuss[0]] : fuss,
          [ta, tb] = e > 0 ? [T[i][1], T[i][0]] : T[i],
          [ua, ub] = e > 0 ? [s1, s0] : [s0, s1],
          // under the ground, the splashed foot, the face
          Q = [
            [-0.45, 0.7],
            [0.02, 0.62],
            [min(0.3, (h - kh) * 0.5), 0.94],
          ];
        let u0 = [ga + Q[0][0], gb + Q[0][0], Q[0][1]];
        for (const [v, w] of [...Q.slice(1), [null, 1]]) {
          const u1 = v === null ? [ta, tb, w] : [min(ga + v, ta), min(gb + v, tb), w],
            sp = e > 0 ? -1 : 1;
          N.viereck(o.stoff, [...a, u0[0]], [...b, u0[1]], [...b, u1[1]], [...a, u1[0]], {
            farbe: [hell(f, u0[2]), hell(f, u0[2]), hell(f, u1[2]), hell(f, u1[2])],
            uv: [uv(ua * sp, u0[0]), uv(ub * sp, u0[1]), uv(ub * sp, u1[1]), uv(ua * sp, u1[0])],
          });
          u0 = u1;
        }
      }
      // the ends: at the beginning and the end of the wall, and where a step shows
      const stirn = (s, t, u, vor) => {
        if (u - t < 1e-3) return;
        const a = R(s, vor),
          b = R(s, -vor);
        N.viereck(o.stoff, [...a, t], [...b, t], [...b, u], [...a, u], { farbe: hell(f, 0.92), uv: [uv(0, t), uv(halb * 2, t), uv(halb * 2, u), uv(0, u)] }); // prettier-ignore
      };
      stirn(s0, i ? T[i - 1][1] : G[0] - 0.45, T[i][0], 1);
      stirn(s1, i < n - 1 ? T[i + 1][0] : G[n] - 0.45, T[i][1], -1);
      if (!kh) N.viereck(o.stoff, [...R(s0, -1), T[i][0]], [...R(s1, -1), T[i][1]], [...R(s1, 1), T[i][1]], [...R(s0, 1), T[i][0]], { farbe: hell(f, 1.04), uv: [uv(s0, 0), uv(s1, 0), uv(s1, halb * 2), uv(s0, halb * 2)] }); // prettier-ignore
    }
    if (!kh) return;
    // the coping: a slab that stands out a little, or a small saddle
    const K = o.kappe,
      ue = K.ueber ?? 0.03,
      Rk = rand(W, halb + ue),
      Rm = rand(W, 0);
    for (let i = 0; i < n; i++) {
      const vor = !i || abs(T[i - 1][1] - T[i][0]) > 1e-3 ? ue : 0,
        nach = i === n - 1 || abs(T[i + 1][0] - T[i][1]) > 1e-3 ? ue : 0,
        ende = (s, d, seite, Rr) => {
          const q = W.at(s),
            p = Rr(s, seite);
          return [p[0] + q.tx * d, p[1] + q.ty * d];
        },
        [ta, tb] = T[i],
        f = K.farbe,
        kf = K.sattel ? kh * 0.45 : kh, // height of its edge
        q = (e, s, d, z_) => [...ende(s, d, e, Rk), z_],
        A = [q(-1, S[i], -vor, ta), q(-1, S[i + 1], nach, tb), q(1, S[i + 1], nach, tb), q(1, S[i], -vor, ta)],
        B = A.map((p, j) => [p[0], p[1], (j === 0 || j === 3 ? ta : tb) + kf]);
      for (let j = 0; j < 4; j++) {
        if ((j === 1 && !nach) || (j === 3 && !vor)) continue;
        N.viereck(K.stoff, A[j], A[(j + 1) % 4], B[(j + 1) % 4], B[j], { farbe: mal(f, 0.9) });
      }
      N.viereck(K.stoff, A[3], A[2], A[1], A[0], { farbe: mal(f, 0.6) });
      if (!K.sattel) N.viereck(K.stoff, B[0], B[1], B[2], B[3], { farbe: f });
      else {
        const C = [
          [...ende(S[i], -vor, 1, Rm), ta + kh],
          [...ende(S[i + 1], nach, 1, Rm), tb + kh],
        ];
        N.viereck(K.stoff, B[0], B[1], C[1], C[0], { farbe: f });
        N.viereck(K.stoff, B[2], B[3], C[0], C[1], { farbe: f });
        if (nach) N.dreieck(K.stoff, B[1], B[2], C[1], { farbe: mal(f, 0.92) });
        if (vor) N.dreieck(K.stoff, B[3], B[0], C[0], { farbe: mal(f, 0.92) });
      }
    }
  }
  const BETON = [0.74, 0.81, 0.75], // (a factor on the fine plaster's picture)
    KAPPE = { stoff: 'linie-beton', farbe: BETON, h: 0.06, ueber: 0.035 };
  const ZIEGELTON = ['#ffffff', '#e8d6cc', '#ffe9dc', '#d9c4b8'].map(farbe),
    PUTZTON = ['#efe9dc', '#e6dcc4', '#dcd8d0', '#ead9bd', '#d9cfc0'].map(farbe);
  const ziegel = (N, Z, P, H, k) => mauerkoerper(N, P, H, Z.hoehe, Z.breite / 2, { stoff: 'linie-ziegel', farbe: () => ZIEGELTON[k % 4], kappe: KAPPE }); // prettier-ignore
  const beton = (N, Z, P, H) => mauerkoerper(N, P, H, Z.hoehe, Z.breite / 2, { stoff: 'linie-beton', farbe: i => mal(BETON, 0.97 + 0.05 * rnd(i, 3)), stufe: 2.5 }); // prettier-ignore
  const putz = (N, Z, P, H, k) => mauerkoerper(N, P, H, Z.hoehe, Z.breite / 2, { stoff: 'linie-putz', farbe: () => PUTZTON[k % 5], kappe: { ...KAPPE, h: 0.11, sattel: true } }); // prettier-ignore
  function gabione(N, Z, P, H) {
    const o = { stoff: 'linie-schotter', farbe: i => mal([1, 0.97, 0.92], 0.92 + 0.14 * rnd(i, 5)), stufe: 1 };
    mauerkoerper(N, P, H, Z.hoehe, Z.breite / 2, o);
    if (H.fein) mauerkoerper(N, P, H, Z.hoehe + 0.006, Z.breite / 2 + 0.006, { ...o, stoff: 'linie-korb', farbe: () => [1, 1, 1] }); // prettier-ignore
  }

  // ---------------------------------------------------------------- seen from far ----------------------------------------------------------------
  // a hedge as one body: at every step a section of six corners, no two alike; the leaves are a picture (linie-wand). nah: a long hedge on the property itself – closer steps, and
  // sprays of leaves on its skin that break its outline
  function heckenkoerper(N, Z, P, H, nah) {
    const W = weg(P),
      wild = Z.form === 'wild' || Z.form === 'benjes',
      S = schnitte(W, nah ? 0.5 : H.fern ? 1.9 : 1.1),
      R = rand(W, 1),
      b = Z.breite / 2,
      h = Z.hoehe,
      blatt = wild ? 'fa' : Z.blatt || 'ig',
      t = N.teil(`linie-wand:${blatt}${Z.zelle ? '-n' : ''}`),
      k = t.pos.length / 3,
      f = mal(Z.ton || [1.2, 1.4, 0.95], 0.95),
      // across (in half widths), up (in heights), how light
      Q = [[1.02, 0, 0.42], [1.08, 0.45, 0.72], [0.86, 0.95, 1], [-0.86, 0.95, 1.02], [-1.08, 0.45, 0.72], [-1.02, 0, 0.42]], // prettier-ignore
      n = S.length,
      E = [];
    S.forEach((s, i) => {
      const ende = i === 0 || i === n - 1,
        q = W.at(s),
        m = R(s, 1),
        mx = m[0] - q.x,
        my = m[1] - q.y,
        w0 = floor(s / 1.6), // (what grows as it likes: shrub by shrub)
        t_ = s / 1.6 - w0,
        zug = z => rnd(w0, z) * (1 - t_) + rnd(w0 + 1, z) * t_,
        hoch = wild ? 0.72 + 0.4 * zug(1) : 1 + 0.03 * pm(i, 1),
        weit = (wild ? 0.75 + 0.4 * zug(2) : 1 + 0.05 * pm(i, 2)) * (ende ? 0.72 : 1),
        vor = ende ? (i ? -1 : 1) * -b * 0.25 : 0;
      let lauf = 0;
      Q.forEach(([c, u, l], j) => {
        const w = c * b * weit * (1 + 0.05 * pm(i + j * 7, 3)),
          x = q.x + mx * w + q.tx * vor,
          y = q.y + my * w + q.ty * vor,
          z = u * h * hoch * (ende ? 0.94 : 1);
        if (j) lauf += hypot(c * b - Q[j - 1][0] * b, (u - Q[j - 1][1]) * h);
        const p = [x, y, H.hoehe(x, y) + z - (u ? 0 : 0.08)],
          quer = u > 0.9 ? 0.55 : 1,
          stirn = ende ? (i ? 0.6 : -0.6) : 0,
          nn = BAUNETZ.eins([mx * c * quer + q.tx * stirn, my * c * quer + q.ty * stirn, u > 0.9 ? 0.85 : 0.18]);
        t.pos.push(...p);
        t.nor.push(...nn);
        t.uv.push(s, lauf);
        t.col.push(...mal(f, l * (0.92 + 0.16 * rnd(i * 3 + j, 4))));
        E.push({ p, n: nn, l, u });
      });
    });
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < 5; j++) {
        const a = k + i * 6 + j;
        t.idx.push(a, a + 1, a + 7, a, a + 7, a + 6);
      }
    // its two ends, with corners of their own: there the picture of the leaves lies across the hedge (in the corners of the sides one column of it would be drawn out over the whole end)
    for (const i of [0, n - 1]) {
      const e = t.pos.length / 3,
        q = W.at(S[i]),
        r = i ? 1 : -1;
      Q.forEach(([c, u, l], j) => {
        const { p, n: m } = E[i * 6 + j];
        t.pos.push(...p);
        t.nor.push(...BAUNETZ.eins([m[0] * 0.5 + q.tx * r, m[1] * 0.5 + q.ty * r, m[2]]));
        t.uv.push(S[i] + c * b, u * h);
        t.col.push(...mal(f, l * 0.95));
      });
      for (let j = 1; j < 5; j++) t.idx.push(e, e + (i ? j : j + 1), e + (i ? j + 1 : j));
    }
    if (!nah) return;
    const dv = Z.zelle ? -0.5 : 0,
      je = 9 + 5 * h; // sprays a metre
    for (let q = 0, m = floor(W.G * je); q < m; q++) {
      const u = rnd(q, 21) * (n - 1) * 0.9999,
        v = rnd(q, 22) < 0.45 ? 1.6 + 1.8 * rnd(q, 23) : rnd(q, 23) * 4.999,
        i = floor(u),
        j = floor(v),
        [fu, fv] = [u - i, v - j],
        L = [E[i * 6 + j], E[i * 6 + 6 + j], E[i * 6 + 7 + j], E[i * 6 + 1 + j]],
        G = [(1 - fu) * (1 - fv), fu * (1 - fv), fu * fv, (1 - fu) * fv],
        mix = g => L.reduce((s, x, z) => s + g(x) * G[z], 0),
        nn = BAUNETZ.eins([0, 1, 2].map(x => mix(g => g.n[x]))),
        o = [0, 1, 2].map(x => mix(g => g.p[x]) + nn[x] * 0.03),
        g = 0.13 + 0.07 * rnd(q, 24),
        hoch = mix(g_ => g_.u) * h,
        [U, V] = BAUNETZ.achsen(
          BAUNETZ.eins([nn[0] + 0.5 * pm(q, 25), nn[1] + 0.5 * pm(q, 26), nn[2] + 0.4 * pm(q, 27)])
        ),
        w = rnd(q, 28) * 6.3,
        A = [0, 1, 2].map(x => (U[x] * cos(w) + V[x] * sin(w)) * g),
        B = [0, 1, 2].map(x => (V[x] * cos(w) - U[x] * sin(w)) * g),
        ecke = (x, y) => [0, 1, 2].map(z => o[z] + A[z] * x + B[z] * y);
      if (hoch < g * 1.1) continue; // (not into the ground)
      N.viereck(`linie-blatt:${blatt}`, ecke(-1, -1), ecke(1, -1), ecke(1, 1), ecke(-1, 1), {
        farbe: mal(Z.ton || [1.2, 1.4, 0.95], mix(x => x.l) * (0.8 + 0.4 * rnd(q, 29))),
        n: BAUNETZ.eins([nn[0], nn[1], nn[2] + 0.25]),
        uv: [[0.006, 0.506 + dv], [0.494, 0.506 + dv], [0.494, 0.994 + dv], [0.006, 0.994 + dv]], // prettier-ignore
      });
    }
  }
  // a long wooden fence on the property itself, piece by piece but every piece a plain box: [width, gap, thickness, how uneven its head] of what stands on the rails
  const STAEBE = { lattenzaun: [0.088, 0.056, 0.02, 0.012], kastanie: [0.04, 0.06, 0.025, 0.05], jaegerzaun: null, sichtschutz: null, bretter: [0.125, 0.01, 0.02, 0.006] }; // prettier-ignore
  function kistenzaun(N, Z, P, H, k) {
    const h = Z.hoehe,
      art = Z.form || Z.teil,
      B = STAEBE[art],
      { PO, FE } = felder(P, H.hoehe, 2),
      ton = (i, v = 1) => mal(GBLINIE.ton(i, HOLZALTER[k % 4]), v);
    for (const p of PO) stab(N, 'linie-holz', { ...p, x: p.x - p.nx * 0.05, y: p.y - p.ny * 0.05 }, -0.1, h - 0.03, 0.045, 0.045, ton(p.s * 9, 0.9)); // prettier-ignore
    for (const F of FE) {
      if (art === 'sichtschutz') {
        for (let z = 0.08, i = 0; z < h - 0.02; z += 0.085, i++) holm(N, 'linie-holz', F, 0, F.L, z + 0.034, 0.01, 0.034, ton(F.i * 41 + i), 0.012); // prettier-ignore
        continue;
      }
      for (const z of [0.25, h - 0.25]) holm(N, 'linie-holz', F, 0, F.L, z, 0.017, 0.035, ton(F.i * 7 + z, 0.88), 0.012); // prettier-ignore
      if (art === 'jaegerzaun') {
        const n = max(2, round((F.L * 1.02) / 0.17));
        for (const s of [1, -1])
          for (let i = -4; i < n + 1; i++) {
            // half-round bars at a slant, cut off at the posts
            const u0 = (F.L * i) / n,
              l = h * 0.72,
              a = max(0, u0),
              e = min(F.L, u0 + l);
            if (e - a < 0.06) continue;
            const zz = u => (s > 0 ? u - u0 : l - (u - u0)) * (h / l),
              A = F.at(a),
              C = F.at(e),
              w = 0.036 + (s > 0 ? 0 : 0.016),
              q = 0.017,
              p = (Q, z) => [Q.x + F.nx * w, Q.y + F.ny * w, Q.g + z];
            const m = BAUNETZ.mal(BAUNETZ.plus(p(A, zz(a)), p(C, zz(e))), 0.5),
              r = BAUNETZ.mal(BAUNETZ.minus(p(C, zz(e)), p(A, zz(a))), 0.5),
              quer = BAUNETZ.eins(BAUNETZ.kreuz([F.nx, F.ny, 0], r));
            N.kasten('linie-holz', m, r, [F.nx * 0.008, F.ny * 0.008, 0], BAUNETZ.mal(quer, -q), { farbe: ton(F.i * 31 + i + s), u: quer, ohne: 'A-' }); // prettier-ignore
          }
        continue;
      }
      const n = max(1, round(F.L / (B[0] + B[1])));
      for (let i = 0; i < n; i++) {
        const q = F.at((F.L * (i + 0.5)) / n),
          s = F.i * 97 + i;
        stab(N, 'linie-holz', { ...q, x: q.x + q.nx * 0.039, y: q.y + q.ny * 0.039 }, 0.05, h + B[3] * pm(s, 2), B[0] / 2, B[2] / 2, ton(s), 'C-'); // prettier-ignore
      }
    }
  }
  // the rows of the picture of fences seen from far (linie-zaunbild): 1 m along, from the foot to the head
  const REIHE = { lattenzaun: 0, kastanie: 1, bretter: 2, sichtschutz: 3, koppelzaun: 4, jaegerzaun: 5, gitter: 6, weidenzaun: 7 }; // prettier-ignore
  function schlicht(N, typ, Z, P, H, k = 3) {
    if (typ === 'hecke') return heckenkoerper(N, Z, P, H);
    if (typ === 'mauer') {
      if (Z.form) return mauerkoerper(N, P, H, Z.hoehe, Z.breite / 2, { stoff: 'linie-bruch', farbe: i => mal([1.15, 1.13, 1.1], 0.9 + 0.2 * rnd(i, 1)), stufe: 3, folgt: true }); // prettier-ignore
      return { ziegel, beton, putz, gabione }[Z.teil](N, Z, P, { ...H, fein: false }, k);
    }
    const draht = Z.form === 'maschendraht' || Z.teil === 'matte' || Z.teil === 'weide',
      { PO, FE } = felder(P, H.hoehe, draht ? (H.fern ? 5 : 2.5) : 2.4, 0.6, 0.2),
      h = Z.hoehe;
    if (draht) {
      const f = Z.teil === 'matte' ? LACK[0] : farbe('#2b4429');
      if (Z.teil === 'weide') {
        for (const p of PO) stab(N, 'linie-holz', p, -0.1, h, 0.045, 0.045, [1.6, 1.45, 1.25], 'C- C+');
        return FE.forEach(F => [0.68, 1].forEach(v => N.rohr('linie-stahl', [F.at(0), F.at(F.L)].map(q => [q.x, q.y, q.g + v * h - 0.05]), 0.004, { n: 3, farbe: farbe('#9a9c98') }))); // prettier-ignore
      }
      for (const p of PO) stab(N, 'linie-stahl', p, -0.1, h + 0.04, 0.02, 0.02, f, 'C- C+');
      return FE.forEach(F => blech(N, Z.teil === 'matte' ? 'linie-matte' : 'linie-maschen', F, 0.04, h, f));
    }
    const r = REIHE[Z.form || Z.teil] ?? 0,
      ton = Z.teil === 'gitter' ? [0.12, 0.125, 0.13] : mal([1, 0.98, 0.95], 0.8 + 0.3 * rnd(k, 2));
    for (const F of FE) blech(N, 'linie-zaunbild', F, 0, h, ton, { v: [(r + 0.02) / 8, (r + 0.98) / 8] });
  }

  // ---------------------------------------------------------------- materials ----------------------------------------------------------------
  // the year of the leaves: factors on the picture (June: 1), as in gbau/gb_linie_bild.js JAHR; the third number is the alpha test, 9 – none
  const JAHR = {
    hb: [[1, [2.7, 0.74, 1.25]], [105, [2.7, 0.74, 1.25]], [128, [1.7, 1.6, 1.15]], [160, [1, 1, 1]], [262, [1.05, 0.96, 0.95]], [288, [3.4, 1.5, 0.85]], [312, [3.2, 0.98, 1]], [366, [2.7, 0.74, 1.25]]], // prettier-ignore
    ig: [[1, [1.05, 0.88, 0.95]], [100, [1.05, 0.9, 0.95]], [135, [1.25, 1.25, 1.05]], [170, [1, 1, 1]], [300, [1, 0.96, 0.98]], [366, [1.05, 0.88, 0.95]]], // prettier-ignore
    so: [[1, [1.6, 1.5, 0.95], 9], [102, [1.6, 1.5, 0.95], 9], [103, [1.6, 1.5, 0.95], 0.94], [128, [1.32, 1.34, 1], 0.5], [156, [1, 1, 1], 0.42], [262, [1.02, 0.94, 0.9], 0.42], [286, [2.1, 1.16, 0.7], 0.45], [306, [2.5, 1, 0.6], 0.66], [318, [2.2, 0.82, 0.6], 0.95], [319, [2.2, 0.82, 0.6], 9], [366, [2.2, 0.82, 0.6], 9]], // prettier-ignore
    // privet keeps half its leaves through a mild winter, dull and thin
    lg: [[1, [1.25, 0.86, 0.95], 0.62], [95, [1.25, 0.9, 0.95], 0.62], [120, [1.3, 1.35, 1], 0.46], [156, [1, 1, 1], 0.42], [290, [1.02, 0.95, 0.92], 0.42], [335, [1.2, 0.88, 0.92], 0.56], [366, [1.25, 0.86, 0.95], 0.62]], // prettier-ignore
  };
  // from which day to which flowers and berries are seen
  const ZEIT = { fr: [96, 128], ma: [122, 158], ju: [146, 188], ro: [150, 288], he: [232, 345] };
  // leaves → [picture of gbau/linie/, their year]
  const BLATT = { hb: ['hecke', 'hb'], ig: ['hecke', 'ig'], lg: ['hecke', 'lg'], fa: ['hecke', 'so'], sk: ['hecke', 'so'], so: ['wild', 'so'], ef: ['mauer', 'ig'] }; // prettier-ignore
  // → { farbe, alpha (null: as it is), da }
  function jahr(art, d) {
    if (ZEIT[art]) return { farbe: [1, 1, 1], alpha: null, da: d >= ZEIT[art][0] && d <= ZEIT[art][1] };
    const J = JAHR[(BLATT[art] || BLATT.ig)[1]];
    let i = 0;
    while (i < J.length - 2 && d > J[i + 1][0]) i++;
    const t = max(0, min(1, (d - J[i][0]) / max(1, J[i + 1][0] - J[i][0]))),
      a = J[i].length > 2 ? J[i][2] + (J[i + 1][2] - J[i][2]) * t : null;
    return { farbe: J[i][1].map((v, c) => v + (J[i + 1][1][c] - v) * t), alpha: a === null ? null : min(a, 0.98), da: a === null || a < 1 }; // prettier-ignore
  }
  const leinwand = (b, h = b) => Object.assign(document.createElement('canvas'), { width: b, height: h });
  function textur(S, THREE, c, farbig, je) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = farbig ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (je) t.repeat.set(1 / je[0], 1 / je[1]);
    return t;
  }
  // a skin of leaves whose corners all look the same way would shine as one body: a fifth of the highlight is left (gb_linie_bild.js). And its shady side is not black: leaves let
  // light through and look up to the sky one by one, which the one direction of the skin does not know
  const MATT = [0.2, 2.2];
  function matt(m) {
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>\n  reflectedLight.directSpecular *= ${MATT[0]}; reflectedLight.indirectSpecular *= ${MATT[0]}; reflectedLight.indirectDiffuse *= ${MATT[1]};`
      );
    };
    m.customProgramCacheKey = () => 'linienblatt';
    return m;
  }
  const spaeter = (S, f) => (S.fertig ? S.fertig().then(f) : 0);
  // bare twigs in the places of the leaf sprays (the four cells of hecke.webp)
  function reisig(S, THREE) {
    if (S.linReisig) return S.linReisig;
    const c = leinwand(512),
      t = textur(S, THREE, c, true),
      b = S.bild('tree/laub_reisig.webp', { farbe: true });
    spaeter(S, () => {
      const q = c.getContext('2d');
      if (!b.image) return;
      for (let z = 0; z < 4; z++) {
        const mx = 128 + (z & 1) * 256,
          my = 128 + (z >> 1) * 256;
        q.save();
        q.beginPath();
        q.rect(mx - 126, my - 126, 252, 252);
        q.clip();
        for (let i = 0; i < (z & 1 ? 2 : 9); i++) {
          q.save();
          q.translate(mx, my);
          q.rotate(z & 1 ? 0.2 * i : i * 2.4);
          for (const [dx, dy] of [[0, 0], [1.2, 0], [0, 1.2]]) q.drawImage(b.image, -118 + dx, (z & 1 ? -122 : -150) + dy, 236, 244); // prettier-ignore
          q.restore();
        }
        q.restore();
      }
      t.needsUpdate = true;
    });
    return (S.linReisig = t);
  }
  // leaves: a picture of sprays with a colour at every corner; a cut hedge that sheds its leaves shows its twigs in winter
  function blattwerk(S, THREE, name) {
    const art = name.split(':')[1],
      laub = S.bild(`gbau/linie/${(BLATT[art] || ['wild'])[0]}.webp`, { farbe: true }),
      kahl = art === 'fa' ? reisig(S, THREE) : null,
      m = matt(new THREE.MeshStandardMaterial({ map: laub, alphaTest: 0.42, vertexColors: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.55 })); // prettier-ignore
    S.beiZeit(({ tag }) => {
      const J = jahr(art, tag),
        zweige = kahl && (!J.da || J.alpha > 0.8);
      m.map = zweige ? kahl : laub;
      m.visible = J.da || !!zweige;
      if (zweige) {
        m.color.setRGB(1.5, 1.15, 1.2);
        m.alphaTest = 0.3;
      } else {
        m.color.setRGB(...J.farbe);
        if (J.alpha !== null) m.alphaTest = J.alpha;
      }
    });
    return m;
  }
  // a wall of leaves for hedges seen from far: the sprays of the same picture, many over each other, 1.4 m a repeat; in winter a thicket of twigs
  function blattwand(S, THREE, name) {
    const [art, nadel] = name.split(':')[1].split('-'),
      c = leinwand(512),
      t = textur(S, THREE, c, true, [1.4, 1.4]),
      b = S.bild('gbau/linie/hecke.webp', { farbe: true }),
      so = BLATT[art] && BLATT[art][1] === 'so',
      w = so ? leinwand(256) : null,
      tw = so ? textur(S, THREE, w, true, [1.1, 1.1]) : null,
      m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.95, envMapIntensity: 0.55 });
    FOTO.kleide(FOTO.weiss(THREE, m), { mittel: [1, 1, 1], blatt: MATT }); // (the program of walls and roofs)
    const q = c.getContext('2d');
    q.fillStyle = nadel ? '#17240f' : '#1b2c10';
    q.fillRect(0, 0, 512, 512);
    spaeter(S, () => {
      if (!b.image) return;
      for (const [n, dunkel] of [
        [60, 0.34],
        [46, 0.16],
        [44, 0],
      ]) {
        // prettier-ignore
        for (let i = 0; i < n; i++) {
          const g = 105 + 45 * rnd(i, n),
            x = rnd(i, n + 1) * 512,
            y = rnd(i, n + 2) * 512,
            d = rnd(i, n + 3) * 6.3;
          for (const ox of [-512, 0, 512])
            for (const oy of [-512, 0, 512]) {
              if (x + ox < -90 || x + ox > 602 || y + oy < -90 || y + oy > 602) continue;
              q.save();
              q.translate(x + ox, y + oy);
              q.rotate(d);
              q.drawImage(b.image, 8, nadel ? 262 : 6, 240, 244, -g / 2, -g / 2, g, g);
              q.restore();
            }
        }
        q.fillStyle = `rgba(8,16,4,${dunkel})`;
        q.fillRect(0, 0, 512, 512);
      }
      t.needsUpdate = true;
    });
    if (w) {
      const z = w.getContext('2d');
      z.fillStyle = '#3b342b';
      z.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 420; i++) {
        z.strokeStyle = ['#5d5145', '#4a4036', '#6f6152', '#2a251f'][i % 4];
        z.lineWidth = 0.8 + 1.4 * rnd(i, 1);
        const x = rnd(i, 2) * 256,
          y = rnd(i, 3) * 256,
          a = -PI / 2 + pm(i, 4) * 1.1,
          l = 20 + 40 * rnd(i, 5);
        for (const o of [-256, 0, 256]) {
          z.beginPath();
          z.moveTo(x + o, y);
          z.lineTo(x + o + cos(a) * l, y + sin(a) * l);
          z.stroke();
        }
      }
      tw.needsUpdate = true;
    }
    S.beiZeit(({ tag }) => {
      const J = jahr(art, tag),
        kahl = so && (!J.da || J.alpha > 0.7);
      m.map = kahl ? tw : t;
      if (kahl) m.color.setRGB(0.95, 0.75, 0.95);
      else m.color.setRGB(...J.farbe);
    });
    return m;
  }
  // a sheet of wire: the picture of its wires is drawn here (as gbau/gb_3d.js draht), its uv are metres, `je` a repeat; the colour comes from its corners
  function draht(je, male, gebaut) {
    return (S, THREE) => {
      const c = leinwand(128),
        q = c.getContext('2d');
      q.fillStyle = q.strokeStyle = '#fff';
      male(q, 128);
      return new THREE.MeshStandardMaterial({
        alphaMap: textur(S, THREE, c, false, [je, je]),
        vertexColors: true,
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.55,
        metalness: gebaut ? 0.5 : 0.25,
        depthWrite: false,
        forceSinglePass: true,
      });
    };
  }
  // fences seen from far: eight rows one above the other, each 1 m along and from the foot to the head of its fence
  function zaunbild(S, THREE) {
    const b = 512,
      r = 128,
      c = leinwand(b, r * 8),
      q = c.getContext('2d'),
      HOLZ = ['#8f8578', '#a3988a', '#7d7468', '#978a78', '#b0a492'],
      stueck = (i, x, y, w, h, f) => {
        q.fillStyle = f || HOLZ[(i * 7) % 5];
        q.fillRect(x, y, w, h);
        q.fillStyle = 'rgba(40,32,22,.28)';
        q.fillRect(x + w - max(1, w * 0.12), y, max(1, w * 0.12), h);
      },
      reihe = (z, f) => {
        q.save();
        q.translate(0, r * (7 - z));
        q.beginPath();
        q.rect(0, 0, b, r);
        q.clip();
        f();
        q.restore();
      };
    reihe(0, () => {
      for (const y of [30, 92]) stueck(3, 0, y, b, 9, '#6f665a');
      for (let i = 0; i < 7; i++) stueck(i, i * 73.14 + 12, 3 + 3 * rnd(i, 1), 45, r);
    });
    reihe(1, () => {
      for (const y of [34, 90]) stueck(3, 0, y, b, 3, '#55585a');
      for (let i = 0; i < 9; i++) stueck(i, i * 56.9 + 8, 2 + 12 * rnd(i, 1), 27 + 6 * rnd(i, 2), r);
    });
    reihe(2, () => {
      for (let i = 0; i < 7; i++) stueck(i, i * 73.14, 2 + 2 * rnd(i, 1), 70, r);
    });
    reihe(3, () => {
      for (let i = 0; i < 14; i++) stueck(i + 2, 0, 3 + i * 9, b, 7.4);
    });
    reihe(4, () => {
      for (const y of [14, 50, 86]) stueck(y, 0, y, b, 14);
      stueck(4, 0, 0, 40, r);
    });
    reihe(5, () => {
      q.lineWidth = 15;
      for (const s of [1, -1])
        for (let i = -3; i < 9; i++) {
          q.strokeStyle = HOLZ[(i + 6) % 5];
          q.beginPath();
          q.moveTo(i * 85.33 + (s > 0 ? 0 : 128), 0);
          q.lineTo(i * 85.33 + (s > 0 ? 128 : 0), r);
          q.stroke();
        }
      for (const y of [26, 96]) stueck(1, 0, y, b, 7);
    });
    reihe(6, () => {
      q.fillStyle = '#fff';
      for (const y of [16, 108]) q.fillRect(0, y, b, 5);
      for (let i = 0; i < 8; i++) q.fillRect(i * 64 + 28, 1, 8, r);
    });
    reihe(7, () => {
      for (let i = 0; i < 20; i++) stueck(i, 0, 4 + i * 6.2, b, 6.4, ['#6b5a45', '#7d6a52', '#5a4b3a'][i % 3]);
      for (let i = 0; i < 3; i++) stueck(i, i * 170 + 60, 0, 14, r, '#4f4335');
    });
    const t = textur(S, THREE, c, true);
    t.wrapT = THREE.ClampToEdgeWrapping;
    return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true, roughness: 0.9, envMapIntensity: 0.75 }); // prettier-ignore
  }
  // a wall as a picture: its courses [height px …] and the stones in them, the joints lie deeper. Brick: stretcher bond, eight courses and four bricks to a repeat of 1 × 0.61 m
  function mauerbild(S, THREE, o) {
    const b = 512,
      h = o.lagen.reduce((x, y) => x + y, 0),
      c = leinwand(b, h),
      d = leinwand(b, h),
      q = c.getContext('2d'),
      e = d.getContext('2d'),
      f = o.fuge;
    q.fillStyle = o.fugenton;
    e.fillStyle = '#444';
    q.fillRect(0, 0, b, h);
    e.fillRect(0, 0, b, h);
    let y = 0;
    o.lagen.forEach((l, r) => {
      const B = o.steine(r),
        summe = B.reduce((x, z) => x + z, 0),
        ver = o.versatz(r) * b;
      let x = 0;
      B.forEach((w0, i) => {
        const w = (w0 / summe) * b,
          k = r * 17 + i,
          ton = o.toene[floor(rnd(k, 1) * o.toene.length)],
          g = 180 + 60 * rnd(k, 6);
        for (const ox of [ver - b, ver]) {
          const X = x + ox + f,
            Y = y + f,
            [bw, bh] = [w - 2 * f, l - 2 * f];
          if (X > b || X + bw < 0) continue;
          q.fillStyle = ton;
          q.fillRect(X, Y, bw, bh);
          for (let j = 0; j < o.korn; j++) {
            q.fillStyle = `rgba(${rnd(j, k) > 0.5 ? '30,16,10' : '235,205,175'},${0.04 + 0.1 * rnd(j, k + 1)})`;
            q.fillRect(X + rnd(j, k + 2) * bw * 0.9, Y + rnd(j, k + 3) * bh * 0.85, 3 + bw * 0.09 * rnd(j, k + 4), 2 + bh * 0.14 * rnd(j, k + 5)); // prettier-ignore
          }
          e.fillStyle = `rgb(${g},${g},${g})`;
          e.fillRect(X + 1, Y + 1, bw - 2, bh - 2);
        }
        x += w;
      });
      y += l;
    });
    return new THREE.MeshStandardMaterial({ map: textur(S, THREE, c, true, o.je), bumpMap: textur(S, THREE, d, false, o.je), bumpScale: o.tief, vertexColors: true, roughness: 0.92, envMapIntensity: 0.8 }); // prettier-ignore
  }
  const backstein = (S, THREE) =>
    mauerbild(S, THREE, {
      lagen: Array(8).fill(39),
      steine: () => [1, 1, 1, 1],
      versatz: r => (r & 1) / 8,
      toene: ['#8b5444', '#96604c', '#80493b', '#9c6b57', '#885a4b', '#754739'],
      fuge: 3,
      fugenton: '#a39c90',
      korn: 26,
      tief: 1.6,
      je: [1, 0.61],
    });
  // … and rubble in courses, for a dry or natural stone wall seen from far: 2 × 1.2 m
  const bruchstein = (S, THREE) =>
    mauerbild(S, THREE, {
      lagen: [34, 46, 28, 40, 52, 30, 42, 36],
      steine: r => Array.from({ length: 6 + (r % 3) }, (_, i) => 0.6 + rnd(r * 9 + i, 8)),
      versatz: r => rnd(r, 9),
      toene: ['#a08c6a', '#93805f', '#b3a07c', '#85745a', '#9a8468', '#8f877a', '#a89272'],
      fuge: 2,
      fugenton: '#3d352a',
      korn: 20,
      tief: 2.2,
      je: [2, 1.2],
    });
  const STOFFE = {
    'linie-holz': { tex: 'deck', kachel: [1, 1], rau: 1.25, glanz: 0.75 },
    'linie-rinde': { tex: 'bark', kachel: [1, 1], rau: 1.1, relief: 1.1, glanz: 0.75 },
    'linie-stein': { tex: 'flagstone', kachel: [1.5, 1.5], rau: 1.3, relief: 1.1, glanz: 0.75 },
    erde: BODENSTOFFE.erde,
    'linie-beton': { tex: 'plaster_ext', kachel: [2, 2], relief: 0.5, glanz: 0.8 }, // (the photo „concrete“ is an old, blotched floor)
    'linie-putz': { tex: 'plaster_ext', kachel: [2, 2], glanz: 0.9 },
    'linie-schotter': { tex: 'gravel', kachel: [7.5, 7.5], relief: 1.8, glanz: 0.8 },
    'linie-stahl': { metall: 0.35, rau: 0.5 },
    'linie-ziegel': { mach: backstein },
    'linie-bruch': { mach: bruchstein },
    'linie-blatt': { mach: blattwerk },
    'linie-wand': { mach: blattwand },
    'linie-zaunbild': { mach: zaunbild },
    'linie-maschen': {
      schatten: false,
      mach: draht(0.2, (q, n) => {
        q.lineWidth = 3.2;
        q.lineCap = 'round';
        for (let k = -2; k <= 6; k++)
          for (const s of [-1, 1]) {
            q.beginPath();
            q.moveTo(k * 32 + s * 64, 0);
            q.lineTo(k * 32 - s * 64, n);
            q.stroke();
          }
      }),
    },
    'linie-matte': {
      schatten: false,
      mach: draht(0.2, (q, n) => {
        for (let k = 0; k < 4; k++) q.fillRect(k * 32 + 12, 0, 7, n);
        q.fillRect(0, 54, n, 7);
        q.fillRect(0, 66, n, 7);
      }),
    },
    'linie-korb': {
      schatten: false,
      mach: (S, THREE) => {
        const m = draht(
          0.2,
          (q, n) => {
            for (const k of [29, 93]) {
              q.fillRect(k, 0, 6, n);
              q.fillRect(0, k, n, 6);
            }
          },
          true
        )(S, THREE);
        m.color.set(0xa9acab);
        m.side = THREE.FrontSide;
        return m;
      },
    },
  };
  return { STOFFE, HOLZALTER, jahr, weg, felder, strecken, geschlossen, mauergrund, mauerkoerper, heckenkoerper, kistenzaun, erdstreifen, fuss, saumlaub, schlicht, matte, bretter, gitter, weide, ziegel, beton, putz, gabione, rnd, BLATT, JAHR }; // prettier-ignore
})();
