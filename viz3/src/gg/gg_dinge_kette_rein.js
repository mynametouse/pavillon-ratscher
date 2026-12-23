// ===================== natur-aussen: a string of lights in parts (GGKETTEREIN, pure) =====================
// What gbau/gb_kette.js laid out – supports and how the cord sags between them – as parts of the garden's things (GGDATEN.sammler): the posts in the
// grass with their hooks, the rope round a trunk, the hook in the wall, the cord and what hangs on it. Lengths in metres, z up, all round the origin O.
//   GGKETTEREIN.teile(St, o, O)   St: [{ art, x, y, z over the ground, zb: the ground, r, um: points round the trunk, n: the wall's normal }], o: { kette }
//   GGKETTEREIN.imBaum(St, A, O)  lanterns in the boughs A[i] = [{ x, y, z, r } …] of the tree St[i]
//   GGKETTEREIN.scheibe(S)        S: cuts [[x, y], [x, y]] of a level through a tree → { x, y, r, um } of its thickest ring | null;  .ringe(S): all
import { GBKETTE } from '../gbau/gb_kette.js';
import { GGDATEN as D } from './gg_dinge_daten.js';
import { GGHILF as H } from './gg_dinge_hilf.js';
import { GGBLUMEN as BL } from './gg_dinge_blumen.js';
export const GGKETTEREIN = (() => {
  const { sin, cos, PI, max, min, hypot, round } = Math;
  const PAPIER = ['lampion1', 'lampion2', 'lampion3', 'lampion4'],
    SCHEIN = [0xffc27a, 0xff9f86, 0xb9e0a0, 0xffa04a],
    TUCH = ['stoffrot', 'stoffhell', 'wimpelblau', 'wimpelgelb', 'wimpelgruen'];
  // a lantern hanging with its ring at p, g times the usual size
  function laterne(K, p, g, m) {
    const c = [p[0], p[1], p[2] - 0.235 * g],
      d = (mm, pr, o) =>
        K.dreh(
          mm,
          c,
          pr.map(q => [q[0] * g, q[1] * g]),
          Object.assign({ seg: 10 }, o)
        );
    K.ring(m, [p[0], p[1], p[2] - 0.012 * g], 0.012 * g, 0.0016, 'y', { seg: 10, rad: 3 });
    // foot, glass, hat with a rim, its little chimney
    d(m, [
      [0, 0],
      [0.05, 0],
      [0.053, 0.006],
      [0.047, 0.021],
      [0, 0.022],
    ]);
    d('glas', [
      [0.042, 0.021],
      [0.05, 0.05],
      [0.051, 0.11],
      [0.038, 0.152],
    ]);
    d(m, [
      [0.036, 0.148],
      [0.06, 0.158],
      [0.056, 0.164],
      [0.03, 0.19],
      [0.022, 0.194],
      [0.022, 0.207],
      [0.03, 0.21],
      [0, 0.222],
    ]);
    // three wires hold hat and foot together
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.4,
        r = 0.0535 * g;
      K.rund(
        m,
        [c[0] + cos(a) * r, c[1] + sin(a) * r, c[2] + 0.012 * g],
        [c[0] + cos(a) * r, c[1] + sin(a) * r, c[2] + 0.158 * g],
        0.0014,
        { seg: 3 }
      );
    }
    d(
      'wachs',
      [
        [0.02, 0.022],
        [0.02, 0.068],
        [0.016, 0.07],
        [0, 0.066],
      ],
      { seg: 9, gl: true }
    );
    K.lohe([c[0], c[1], c[2] + 0.07 * g], 0.0085, 0.036, { n: 2 });
    K.hof([c[0], c[1], c[2] + 0.088 * g], 0.4);
  }
  // ---------------------------------------------------------------- what holds it ----------------------------------------------------------------
  // e: the direction of the string there → [where it arrives, where it leaves]
  function baum(K, s, t, e, O) {
    // the rope lies twice round the trunk as it is drawn; a knot, a short end leads out to the string
    const um = (
        s.um ||
        Array.from({ length: 16 }, (_, k) => [
          s.x + cos((k / 8) * PI) * (s.r + 0.012),
          s.y + sin((k / 8) * PI) * (s.r + 0.012),
        ])
      ).map(p => [p[0] - O[0], p[1] - O[1]]),
      n = um.length,
      pts = [];
    for (let k = 0; k <= 2 * n; k++)
      pts.push([um[k % n][0], um[k % n][1], t[2] - 0.012 + (0.024 * k) / n + 0.004 * sin(k)]);
    K.rohr('seil', pts, 0.0085, { seg: 5 * n, rad: 5 });
    const w = max(...um.map(p => (p[0] - t[0]) * e[0] + (p[1] - t[1]) * e[1])),
      p = [t[0] + e[0] * w, t[1] + e[1] * w, t[2]],
      q = [t[0] + e[0] * (w + 0.13), t[1] + e[1] * (w + 0.13), t[2] - 0.05];
    K.kugel('seil', p, 0.017, { s: [1, 1, 1.2], seg: [7, 5] });
    K.rohr('seil', [p, H.mix(p, q, 0.5), q], 0.0055, { seg: 6, rad: 4 });
    return [q, q];
  }
  function wand(K, s, t) {
    // a forged hook, its plate on the wall
    const n = s.n || [0, 1],
      a = (k, z) => [t[0] + n[0] * k, t[1] + n[1] * k, t[2] + z];
    K.rund('schmiede', a(0, 0.012), a(0.005, 0.012), 0.016, { seg: 10 });
    K.rohr('schmiede', [a(0.002, 0.012), a(0.034, 0.01), a(0.05, -0.008), a(0.042, -0.026), a(0.026, -0.024)], 0.0036, {
      seg: 14,
      rad: 5,
    });
    const q = a(0.044, -0.024);
    return [q, q];
  }
  function pfosten(K, s, t, e, R, mitte, O) {
    // a post of robinia as it grew, a hook at its head, stones and grass at its foot
    const zb = t[2] - s.z,
      A = H.stamm(
        K,
        'grau',
        [t[0], t[1], zb - 0.03],
        [t[0] + R.r(-0.03, 0.03), t[1] + R.r(-0.03, 0.03), t[2] + 0.07],
        0.044,
        0.034,
        R,
        { krumm: 0.022, ende: 'stirn', enden: [1], ast: 0.07, n: 8, seg: 9 }
      ),
      k = A(0.965),
      q = A(0.93);
    // where another string may be tied to it (a post leans a little as it grew): its middle there, in site metres
    s.kopf = [q[0] + O[0], q[1] + O[1], q[2] + O[2], 0.036];
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + R();
      K.fels(
        'stein' + (1 + i),
        [t[0] + cos(a) * 0.07, t[1] + sin(a) * 0.07, zb + 0.018],
        R.r(0.022, 0.034),
        5 + i * 3 + round(R() * 9),
        { s: [1.2, 1, 0.6] }
      );
    }
    H.halme(K, 'halmgruen', [t[0], t[1], zb], 0.075, 12, 0.07, 0.17, R, { n0: 48, n1: 84 });
    const haken = v => {
      const a = (d, z) => [k[0] + e[0] * d * v, k[1] + e[1] * d * v, k[2] + z];
      K.rohr('schmiede', [a(0.02, 0.012), a(0.056, 0.014), a(0.07, -0.004), a(0.06, -0.02), a(0.046, -0.016)], 0.0032, {
        seg: 12,
        rad: 5,
      });
      return a(0.062, -0.019);
    };
    const weiter = haken(1);
    return mitte ? [haken(-1), weiter] : [weiter, weiter];
  }
  // ---------------------------------------------------------------- what hangs on it ----------------------------------------------------------------
  // B: the cord t → point, l its length, R random numbers, N: { n } counts through the whole string
  const HAENGT = {
    birnen(K, B, l, R, reihe) {
      for (const t of reihe(0.42, 0.12)) {
        const p = B(t),
          kipp = [
            ['x', R.r(-11, 11), p],
            ['y', R.r(-11, 11), p],
          ];
        K.rund('kunststoff', [p[0], p[1], p[2] - 0.05], [p[0], p[1], p[2] + 0.004], 0.0125, {
          w2: 0.009,
          seg: 6,
          kipp,
        });
        K.kugel('birnenglas', [p[0], p[1], p[2] - 0.08], 0.03, { s: [1, 1, 1.22], gl: true, seg: [9, 6], kipp });
        K.hof([p[0], p[1], p[2] - 0.08], 0.4, { stumm: true, k: 1.25 });
      }
      for (const t of reihe(1.9, 0)) lampe(K, B(t), 0.12, { cd: 3.4, weite: 4.8, gr: 0.5, farbe: 0xffbe70 });
    },
    punkte(K, B, l, R, reihe) {
      for (const t of reihe(0.105, 0.3)) {
        const p = B(t),
          e = [p[0] + R.r(-0.012, 0.012), p[1] + R.r(-0.012, 0.012), p[2] - R.r(0.004, 0.02)];
        K.kugel('gluehbirne', e, 0.0056, { s: [1, 1, 1.5], gl: true, seg: [5, 3] });
        K.hof(e, 0.095, { stumm: true, k: 0.9 });
      }
      for (const t of reihe(2.2, 0)) lampe(K, B(t), 0.1, { cd: 1.8, weite: 3.6, gr: 0.6, farbe: 0xffc47c });
    },
    lampions(K, B, l, R, reihe, N) {
      for (const t of reihe(0.92, 0.1)) {
        const p = B(t),
          r = R.r(0.095, 0.155),
          f = N.n++ % 4,
          dr = R.r(0.04, 0.2),
          c = [p[0], p[1], p[2] - dr - r],
          pr = [];
        K.rund('seil', p, [c[0], c[1], c[2] + r * 0.9], 0.0013, { seg: 3 });
        // paper over hoops of bamboo: drawn in a little between them
        for (let k = 0; k <= 14; k++) {
          const w = -PI / 2 + (0.06 + 0.88 * (k / 14)) * PI;
          pr.push([r * cos(w) ** 0.86 * (k % 2 ? 1 : 0.962), r * 0.93 * sin(w)]);
        }
        K.dreh(PAPIER[f], c, pr, { seg: 16, gl: true });
        for (const s of [-1, 1])
          K.ring('bambusring', [c[0], c[1], c[2] + pr[s < 0 ? 0 : 14][1]], pr[0][0], 0.0036, 'z', { seg: 10, rad: 3 });
        K.hof(c, r * 4.2, { farbe: SCHEIN[f], k: 0.5, stumm: true });
        // the candle behind the paper
        K.hof([c[0], c[1], c[2] - r * 0.12], r * 2.9, { vor: r * 1.04, k: 0.9, farbe: SCHEIN[f], stumm: true });
        K.lampe(c, { cd: 14 * r, weite: 3.2 + 6 * r, gr: r * 1.5, farbe: SCHEIN[f] });
      }
    },
    laternen(K, B, l, R, reihe, N) {
      for (const t of reihe(1.15, 0.12)) {
        const p = B(t),
          q = [p[0], p[1], p[2] - R.r(0.08, 0.5)];
        K.rund('seil', p, q, 0.002, { seg: 4 });
        K.kugel('seil', p, 0.007, { seg: [5, 4] });
        laterne(K, q, R.r(0.95, 1.35), N.n++ % 2 ? 'schmiede' : 'bronze');
      }
    },
    wimpel(K, B, l, R, reihe, N) {
      for (const t of reihe(0.255, 0.03)) {
        const u = B(max(0, t - 0.105 / l)),
          v = B(min(1, t + 0.105 / l)),
          m = H.mix(u, v, 0.5),
          b = hypot(v[0] - u[0], v[1] - u[1]) || 1,
          nx = (v[1] - u[1]) / b,
          ny = -(v[0] - u[0]) / b,
          weht = R.r(-0.06, 0.06),
          q = R.r(0.2, 0.25),
          k0 = N.n++;
        // cotton, a hem over the cord, blown a little aside
        K.tuch(TUCH[k0 % 5], 5, 5, (s, f) => {
          const c = H.mix(u, v, 0.5 + (s - 0.5) * (1 - f * 0.985)),
            aus = weht * f * f + 0.014 * sin(s * 5 + f * 3 + k0) * f;
          return [c[0] + nx * aus, c[1] + ny * aus, m[2] * f + c[2] * (1 - f) + 0.004 - q * f];
        });
      }
    },
    laub(K, B, l, R, reihe, N, dir) {
      // sprays of leaves all round the cord, here and there a tendril, small roses among them, tiny lights
      const E = [],
        Ra = [];
      for (const t of reihe(0.042, 0.5)) {
        const p = B(t),
          w = R() * 6.283,
          quer = [cos((dir * PI) / 180), -sin((dir * PI) / 180)],
          a = R.r(0.01, 0.035);
        E.push([
          p[0] + quer[0] * cos(w) * a,
          p[1] + quer[1] * cos(w) * a,
          p[2] + sin(w) * a - 0.006,
          dir + R.r(-90, 90),
          R.r(-70, 60),
          R.r(0.1, 0.155),
          R.r(-90, 90),
          R.r(0, 360),
        ]);
        if (N.n++ % 9 === 4) Ra.push([p[0], p[1], p[2] - 0.17, dir + 90 * (N.n % 2 ? 1 : -1), 84, 0.18, R.r(-30, 30)]);
      }
      K.karte('laubkarte', H.LAUB.busch, E);
      if (Ra.length) K.karte('laubkarte', H.LAUB.ranke, Ra, { fuss: true });
      for (const t of reihe(0.45, 0.25)) {
        const p = B(t),
          w = R() * 6.283;
        BL.kopf(
          K,
          R,
          'roeschen',
          [p[0] + cos(w) * 0.045, p[1] + sin(w) * 0.045, p[2] - 0.01],
          [cos(w), sin(w), -0.15],
          R.r(0.036, 0.05),
          N.n++ % 2 ? ['rosa3', 'rosa2', 'rosa1'] : ['creme2', 'creme1', 'bluetenweiss']
        );
      }
      for (const t of reihe(0.2, 0.25)) {
        const p = B(t),
          e = [p[0] + R.r(-0.06, 0.06), p[1] + R.r(-0.06, 0.06), p[2] + R.r(-0.07, 0.05)];
        K.kugel('gluehbirne', e, 0.0064, { s: [1, 1, 1.4], gl: true, seg: [5, 3] });
        K.hof(e, 0.11, { stumm: true });
      }
      for (const t of reihe(2.0, 0)) lampe(K, B(t), 0.15, { cd: 1.9, weite: 3.6, gr: 0.6, farbe: 0xffc47c });
    },
  };
  const lampe = (K, p, tief, o) => K.lampe([p[0], p[1], p[2] - tief], o);
  const SCHNUR = {
    birnen: ['kordel', 0.0042],
    punkte: ['schilfhalm', 0.0017],
    laub: ['schilfhalm', 0.0034],
  };
  // ---------------------------------------------------------------- the whole string ----------------------------------------------------------------
  function teile(St, o, O) {
    const K = D.sammler(),
      // (lanterns for a tree where no tree is: on a cord)
      art = o.kette === 'baum' ? 'laternen' : HAENGT[o.kette] ? o.kette : 'birnen',
      A = GBKETTE.ARTEN[art],
      R = D.zufall(1 + Math.abs(round((O[0] * 31 + O[1] * 17) * 10)) + art.length * 131),
      T = St.map(s => [s.x - O[0], s.y - O[1], (s.zb || 0) + s.z - O[2]]),
      N = { n: 0 };
    const H0 = St.map((s, i) => {
      const nach = T[i + 1] || T[i - 1] || [T[i][0] + 1, T[i][1]],
        l = hypot(nach[0] - T[i][0], nach[1] - T[i][1]) || 1,
        e = [(nach[0] - T[i][0]) / l, (nach[1] - T[i][1]) / l],
        mitte = i > 0 && i < St.length - 1;
      if (s.art === 'baum' || s.art === 'mast') {
        // in the middle of the string it is tied on both sides
        const h = baum(K, s, T[i], e, O);
        return mitte ? [baum(K, s, [T[i][0], T[i][1], T[i][2] + 0.03], zurueck(T, i), O)[0], h[1]] : h;
      }
      if (s.art === 'wand') return wand(K, s, T[i]);
      return pfosten(K, s, T[i], e, R, mitte, O);
    });
    const [stoff, r] = SCHNUR[art] || ['seil', 0.0034];
    for (let i = 0; i < St.length - 1; i++) {
      const a = H0[i][1],
        b = H0[i + 1][0],
        l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (l < 0.15) continue;
      // above the heads of those who walk below, paper lanterns and glass ones a little higher
      const unten =
          max(St[i].zb || 0, St[i + 1].zb || 0) - O[2] + (art === 'lampions' || art === 'laternen' ? 2.15 : 1.95),
        B = GBKETTE.bogen(a, b, A.durch, unten),
        m = max(6, Math.ceil(l / 0.35)),
        pts = [];
      for (let k = 0; k <= m; k++) pts.push(B(k / m));
      // a span and all that hangs on it swings about the line between its two hooks (gg_dinge_kette.js moves it in the wind)
      K.teil('schwingt' + i, a, H.norm(H.minus(b, a)));
      K.rohr(stoff, pts, r, { seg: max(10, Math.ceil(l * 6)), rad: 4 });
      // n places along it about `ab` metres apart, each a little off its place
      const reihe = (ab, wild) => {
        const n = max(1, round(l / ab));
        return Array.from({ length: n }, (_, k) => (k + 0.5 + R.r(-wild, wild)) / n);
      };
      HAENGT[art](K, B, l, R, reihe, N, (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI);
      K.teil(null);
    }
    return K.P;
  }
  const zurueck = (T, i) => {
    const l = hypot(T[i - 1][0] - T[i][0], T[i - 1][1] - T[i][1]) || 1;
    return [(T[i - 1][0] - T[i][0]) / l, (T[i - 1][1] - T[i][1]) / l];
  };
  // ---- lanterns in a tree: A its boughs [{ x, y, z, r }] (z over the origin's height), chosen well apart, the lower ones first; none found: hung out of
  // the crown on long cords, which its leaves hide ----
  function imBaum(St, A, O, n = 6) {
    const K = D.sammler(),
      R = D.zufall(7 + Math.abs(round((O[0] * 13 + O[1] * 29) * 10)));
    St.forEach((s, i) => {
      const fuss = (s.zb || 0) - O[2],
        W = [];
      for (const a of (A[i] || []).slice().sort((p, q) => p.z - q.z + (p.r < 0.03 ? 0.2 : 0) - (q.r < 0.03 ? 0.2 : 0)))
        if (
          W.length < n &&
          W.every(b => hypot(a.x - b.x, a.y - b.y) > 0.55 && hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 0.7)
        )
          W.push(a);
      for (let k = W.length; k < n; k++) {
        const w = k * 2.39996 + 0.5,
          r = min(1.9, 0.75 + 0.22 * k);
        W.push({ x: s.x + cos(w) * r, y: s.y + sin(w) * r, z: fuss + s.z + 1.1, r: 0, lang: true });
      }
      W.forEach((a, k) => {
        const p = [a.x - O[0], a.y - O[1], a.z],
          // the lantern hangs at the height of a head or higher
          q = [p[0], p[1], max(fuss + 1.75 + 0.16 * (k % 4), p[2] - (a.lang ? 1.2 : 0.22) - R.r(0, 0.4))];
        if (q[2] > p[2] - 0.08) q[2] = p[2] - 0.08;
        if (a.r) {
          // the cord goes round the bough
          const L = [];
          for (let j = 0; j <= 12; j++) {
            const w = (j / 12) * 2 * PI;
            L.push([p[0] + cos(w) * (a.r + 0.006), p[1] + 0.004 * sin(w * 0.5), p[2] + sin(w) * (a.r + 0.006)]);
          }
          K.rohr('seil', L, 0.0032, { seg: 14, rad: 3 });
        }
        K.rund('seil', [p[0], p[1], p[2] - (a.r || 0)], q, 0.0022, { seg: 4 });
        laterne(K, q, R.r(1.1, 1.6), k % 2 ? 'schmiede' : 'bronze');
      });
    });
    return K.P;
  }
  // ---- a level cut through a tree: its short lines hang together in rings – the trunk, boughs –; a string is tied to the thickest ----
  function ringe(S) {
    const key = p => round(p[0] * 400) + ':' + round(p[1] * 400),
      V = new Map(),
      find = k => {
        while (V.get(k) !== k) k = V.get(k);
        return k;
      };
    for (const s of S) {
      const [a, b] = s.map(key);
      for (const k of [a, b]) if (!V.has(k)) V.set(k, k);
      const p = find(a),
        q = find(b);
      if (p !== q) V.set(p, q);
    }
    const G = new Map();
    for (const s of S) {
      const k = find(key(s[0]));
      if (!G.has(k)) G.set(k, []);
      G.get(k).push(...s);
    }
    const out = [];
    for (const L of G.values()) {
      if (L.length < 6) continue;
      const u = L.map(p => p[0]),
        v = L.map(p => p[1]),
        c = [(min(...u) + max(...u)) / 2, (min(...v) + max(...v)) / 2];
      out.push({ L, c, r: L.reduce((s, p) => s + hypot(p[0] - c[0], p[1] - c[1]), 0) / L.length });
    }
    return out;
  }
  function scheibe(S) {
    const dick = ringe(S)
      .filter(g => g.L.length >= 8 && g.r > 0.02 && g.r < 0.6)
      .sort((a, b) => b.r - a.r)[0];
    if (!dick) return null;
    const um = [];
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * 2 * PI,
        d = [cos(a), sin(a)];
      let w = -1,
        p = null;
      for (const q of dick.L) {
        const e = (q[0] - dick.c[0]) * d[0] + (q[1] - dick.c[1]) * d[1];
        if (e > w) {
          w = e;
          p = q;
        }
      }
      const q = [p[0] + d[0] * 0.012, p[1] + d[1] * 0.012],
        v = um[um.length - 1];
      if (!v || hypot(v[0] - q[0], v[1] - q[1]) > 0.012) um.push(q);
    }
    return { x: dick.c[0], y: dick.c[1], r: dick.r, um };
  }
  return { teile, scheibe, ringe, imBaum };
})();
