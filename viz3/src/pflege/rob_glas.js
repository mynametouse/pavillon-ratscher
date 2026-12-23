// ===================== v25-roboter 14: a greenhouse that looks after its air (ROBGLAS, pure) =====================
// Without a wire: two sashes in the roof, each pushed up by a cylinder filled with wax. When it gets warm the wax swells and presses the rod out, in the cool of
// the evening a spring closes the sash again. Under the rafters a cloth on wires draws itself down over the plants when the sun burns, and a small
// fan in the gable keeps the air moving, so that no leaf stays wet.
//   ROBGLAS.dach(parts)        what the roof of a built greenhouse is like: { w (its slope), zr, lang, S: the rafters' y, hd } or null
//   ROBGLAS.bau(K, o, B)       puts sashes, cloths and fan into it (gbau/gb_bau.js, option klima: 'wachs' | 'hand')
//   ROBGLAS.luken(D)           [{ s: side, y0, y1, t0, t1, h: hinge, f: foot of the cylinder, g: where its rod grips the sash }]
// Moves: 'luke0' … (the sashes), 'zyl0' …, 'stab0' … (cylinder, rod), 'tuch0', 'leiste0' … (cloth, its bar), 'fluegel' (pflege/rob_leben_glas.js).
import { ROBFORM } from './rob_form.js';
export const ROBGLAS = (() => {
  const { sin, cos, atan2, PI, max, min, hypot, abs } = Math;
  function dach(P) {
    const G = P.filter(p => p.m === 'dach_glas' && p.t === 'prism' && p.ax === 'y' && p.bt === 'Deckung');
    if (G.length < 2) return null;
    const q = G[0].poly,
      zr = max(...q.map(e => e[1])),
      a = q.reduce((e, p) => (Math.abs(p[0]) > Math.abs(e[0]) || (p[0] === e[0] && p[1] > e[1]) ? p : e), [0, 0]),
      br = Math.abs(a[0]),
      w = atan2(zr - a[1], br),
      S = [...new Set(P.filter(p => p.bt === 'Sparren' && p.t === 'prism' && p.ax === 'y').map(p => Math.round(((p.a0 + p.a1) / 2) * 1e4) / 1e4))].sort((x, y) => x - y); // prettier-ignore
    if (S.length < 4 || w < 0.2) return null;
    return { w, zr, lang: hypot(br, zr - a[1]), S, y0: G[0].a0, y1: G[0].a1 };
  }
  // a point of the roof: s its side, t metres down from the ridge, h above the glass
  const ort = (D, s, t, y, h = 0) => [s * (t * cos(D.w) + h * sin(D.w)), y, D.zr - t * sin(D.w) + h * cos(D.w)];
  const TIEF = 0.62, // m, a sash down the slope
    TUCH = { t0: 0.115, zu: 0.24 }; // the cloth: where it begins below the ridge, how long it is pushed together
  function luken(D) {
    const n = D.S.length - 1, // bays
      L = [];
    // one on either side, not opposite each other: the air goes through
    for (const [s, i] of [
      [1, max(1, Math.floor(n / 3))],
      [-1, min(n - 2, Math.ceil((2 * n) / 3) - 1)],
    ]) {
      if (i < 0 || i >= n) continue;
      const y0 = D.S[i] + 0.012,
        y1 = D.S[i + 1] - 0.012,
        ym = (y0 + y1) / 2,
        t0 = 0.075,
        t1 = min(D.lang - 0.25, t0 + TIEF);
      L.push({ s, y0, y1, ym, t0, t1, h: ort(D, s, t0, ym, 0.034), f: ort(D, s, t1 - 0.05, ym, -0.075), g: ort(D, s, t0 + (t1 - t0) * 0.52, ym, 0.026) }); // prettier-ignore
    }
    return L;
  }
  function bau(K, o) {
    const D = dach(K.P);
    if (!D) return null;
    const L = luken(D),
      R = ROBFORM.kit(K),
      { F } = R,
      eck = (b, h, k = 0.0025) => ROBFORM.eckig(b, h, k);
    K.teil('Dachfenster');
    L.forEach((l, i) => {
      const { s } = l,
        p = (t, y, h) => ort(D, s, t, y, h),
        n = [s * sin(D.w), 0, cos(D.w)];
      // the kerb on the rafters
      for (const y of [l.y0, l.y1]) R.zug('weiss', [p(l.t0 - 0.014, y, 0.014), p(l.t1 + 0.014, y, 0.014)], eck(0.03, 0.03), { biege: 0, auf: n }); // prettier-ignore
      for (const t of [l.t0, l.t1]) R.zug('weiss', [p(t, l.y0, 0.013), p(t, l.y1, 0.013)], eck(0.03, 0.028), { biege: 0, auf: n }); // prettier-ignore
      // the sash: frame, one bar, glass, two hinges at the ridge
      const Q = ROBFORM.kit(K, 'luke' + i);
      for (const y of [l.y0 - 0.004, l.y1 + 0.004]) Q.zug('weiss', [p(l.t0 - 0.01, y, 0.04), p(l.t1 + 0.024, y, 0.04)], eck(0.036, 0.021), { biege: 0, auf: n }); // prettier-ignore
      for (const t of [l.t0, l.t1 + 0.008]) Q.zug('weiss', [p(t, l.y0, 0.04), p(t, l.y1, 0.04)], eck(0.036, 0.02), { biege: 0, auf: n }); // prettier-ignore
      const g = [p(l.t0 + 0.012, 0, 0.042), p(l.t1 - 0.004, 0, 0.042), p(l.t1 - 0.004, 0, 0.046), p(l.t0 + 0.012, 0, 0.046)].map(q => [q[0], q[2]]); // prettier-ignore
      K.prism(`vsb:luke${i}:glas`, 'y', l.y0 + 0.01, l.y1 - 0.01, g, { glass: true });
      for (const y of [l.y0 + 0.07, l.y1 - 0.07]) {
        F.dreh('zink', p(l.t0 - 0.012, y - 0.022, 0.05), [[0, 0], [0.0052, 0], [0.0052, 0.044], [0, 0.044]], { ax: 'y', seg: 8 }); // prettier-ignore
        Q.zug('zink', [p(l.t0 - 0.01, y, 0.0515), p(l.t0 + 0.034, y, 0.0515)], eck(0.036, 0.0018, 0.0004), { biege: 0, auf: n }); // prettier-ignore
      }
      Q.zug('zink', [p(l.t0 + (l.t1 - l.t0) * 0.52, l.ym - 0.03, 0.0285), p(l.t0 + (l.t1 - l.t0) * 0.52, l.ym + 0.03, 0.0285)], eck(0.03, 0.003, 0.0006), { biege: 0, auf: n }); // prettier-ignore
      // the opener: its foot on the kerb, a dark cylinder with the wax in it, the bright rod that grips the sash, a spring round it
      const e = [l.g[0] - l.f[0], 0, l.g[2] - l.f[2]],
        len = hypot(e[0], e[2]),
        u = [e[0] / len, 0, e[2] / len],
        at = q => [l.f[0] + u[0] * q, l.ym, l.f[2] + u[2] * q];
      R.zug('alu', [p(l.t1 - 0.004, l.ym, -0.004), p(l.t1 - 0.018, l.ym, -0.06), l.f], eck(0.03, 0.004, 0.0008), { biege: 0.012, auf: [0, 1, 0] }); // prettier-ignore
      F.dreh(
        'stahl',
        [l.f[0], l.ym - 0.02, l.f[2]],
        [
          [0, 0],
          [0.0045, 0],
          [0.0045, 0.04],
          [0, 0.04],
        ],
        { ax: 'y', seg: 8 }
      );
      const Z = ROBFORM.kit(K, 'zyl' + i),
        lz = 0.195;
      Z.F.dreh('dunkel', at(-0.03), [[0, 0], [0.0125, 0], [0.0155, 0.006], [0.0155, lz - 0.02], [0.012, lz - 0.012], [0.009, lz - 0.01], [0.009, lz], [0, lz]], { ax: u, seg: 16 }); // prettier-ignore
      Z.F.dreh(
        'rot',
        at(-0.041),
        [
          [0, 0],
          [0.0085, 0],
          [0.0095, 0.003],
          [0.0095, 0.011],
          [0, 0.011],
        ],
        { ax: u, seg: 12 }
      );
      Z.F.dreh(
        'alu',
        at(0.02),
        [
          [0.015, 0],
          [0.0172, 0.001],
          [0.0172, 0.029],
          [0.015, 0.03],
        ],
        { ax: u, seg: 16 }
      );
      const T = ROBFORM.kit(K, 'stab' + i);
      T.F.dreh(
        'edelstahl',
        at(len - 0.26),
        [
          [0, 0],
          [0.0045, 0],
          [0.0045, 0.255],
          [0, 0.255],
        ],
        { ax: u, seg: 10 }
      );
      T.F.dreh(
        'stahl',
        [l.g[0], l.ym - 0.016, l.g[2]],
        [
          [0, 0],
          [0.005, 0],
          [0.005, 0.032],
          [0, 0.032],
        ],
        { ax: 'y', seg: 8 }
      );
    });
    // ---- the cloth under the rafters: in folds at the ridge, on two wires ----
    K.teil('Schattentuch');
    const ya = D.S[0] + 0.06,
      yb = D.S[D.S.length - 1] - 0.06,
      tl = D.lang - 0.2;
    for (const s of [-1, 1]) {
      const p = (t, y, h = 0) => ort(D, s, t, y, -0.165 + h);
      for (const y of [ya + 0.1, (ya + yb) / 2, yb - 0.1]) F.rohr('stahl', [p(0.1, y, 0.004), p(tl, y, 0.004)], 0.0011, { biege: 0, seg: 4 }); // prettier-ignore
      for (const t of [0.1, tl + 0.008]) R.zug('alu', [p(t, ya - 0.02, 0.012), p(t, yb + 0.02, 0.012)], eck(0.018, 0.012, 0.002), { biege: 0, lang: 1.4 }); // prettier-ignore
      // (built as it hangs when it is not needed: pushed together at the ridge)
      const k = s > 0 ? 0 : 1;
      ROBFORM.kit(K, 'tuch' + k).put({ art: 'tuch', s, w: D.w, zr: D.zr, h: -0.165, t0: TUCH.t0, t1: TUCH.t0 + TUCH.zu, y0: ya, y1: yb, n: 11, hoch: 0.012 }); // prettier-ignore
      ROBFORM.kit(K, 'leiste' + k).zug('alu', [p(TUCH.t0 + TUCH.zu + 0.004, ya - 0.012, -0.002), p(TUCH.t0 + TUCH.zu + 0.004, yb + 0.012, -0.002)], eck(0.012, 0.009, 0.002), { biege: 0, lang: 1.4 }); // prettier-ignore
    }
    // ---- the fan in the back gable ----
    K.teil('Umluft');
    const yv = D.y0 + 0.36,
      zv = D.zr - 0.62,
      rv = 0.15;
    for (const y of [yv - 0.03, yv + 0.03]) F.ring('dunkel', [0, y, zv], rv, 0.0045, { ax: 'y', seg: 30 });
    for (const r of [0.045, 0.08, 0.115]) for (const y of [yv - 0.034, yv + 0.034]) F.ring('dunkel', [0, y, zv], r, 0.0014, { ax: 'y', seg: 24 }); // prettier-ignore
    for (let q = 0; q < 8; q++) {
      const a = (q * PI) / 4,
        c = [cos(a), sin(a)];
      F.rohr('dunkel', [[c[0] * 0.03, yv + 0.036, zv + c[1] * 0.03], [c[0] * rv, yv + 0.032, zv + c[1] * rv], [c[0] * rv, yv - 0.032, zv + c[1] * rv], [c[0] * 0.03, yv - 0.036, zv + c[1] * 0.03]], 0.0015, { biege: 0.006, seg: 4 }); // prettier-ignore
    }
    F.dreh('dunkel', [0, yv - 0.085, zv], [[0, 0], [0.024, 0], [0.03, 0.006], [0.03, 0.05], [0.012, 0.056], [0, 0.056]], { ax: 'y', seg: 18 }); // prettier-ignore
    F.rohr(
      'dunkel',
      [
        [0, yv - 0.05, zv + 0.028],
        [0, yv - 0.05, D.zr - 0.17],
      ],
      0.006,
      { biege: 0, seg: 8 }
    );
    F.rohr('schwarz', [[0.008, yv - 0.06, zv + 0.028], [0.012, yv - 0.07, D.zr - 0.2], [0.02, D.y0 + 0.13, D.zr - 0.22]], 0.003, { biege: 0.03, seg: 5 }); // prettier-ignore
    const V = ROBFORM.kit(K, 'fluegel');
    V.F.dreh(
      'dunkel',
      [0, yv - 0.02, zv],
      [
        [0, 0],
        [0.026, 0],
        [0.026, 0.026],
        [0.016, 0.036],
        [0, 0.037],
      ],
      { ax: 'y', seg: 16 }
    );
    for (let q = 0; q < 4; q++) {
      const a = (q * PI) / 2 + 0.3,
        c = [cos(a), sin(a)],
        qv = [-sin(a), cos(a)];
      V.zug('grau', [[c[0] * 0.022, yv - 0.004, zv + c[1] * 0.022], [c[0] * 0.075, yv - 0.002, zv + c[1] * 0.075], [c[0] * 0.136, yv, zv + c[1] * 0.136]], eck(0.056, 0.0022, 0.0006), { auf: [qv[0] * 0.55, 0.84, qv[1] * 0.55], biege: 0, gross: [0.7, 1.25] }); // prettier-ignore
    }
    K.teil('');
    K.fl('Versorgung', 'Dachfenster fürs Glashaus mit Rahmen', L.length, 'Stück');
    K.fl('Versorgung', 'Fensteröffner mit Wachszylinder', L.length, 'Stück');
    K.fl('Versorgung', 'Schattentuch auf Spanndrähten', Math.round(2 * tl * (yb - ya) * 10) / 10, 'm²');
    K.fl('Versorgung', 'Umluftgebläse 15 W', 1, 'Stück');
    return D;
  }
  // ---- a drip pipe in its beds: past every plant, a dripper at each, wet earth under it (after the room is furnished: gbau/gb_bau.js) ----
  function tropf(K) {
    const E = K.P.filter(p => p.m === 'erde' && p.t === 'box' && p.a[5] - p.a[4] > 0.1 && p.a[4] > 0.1),
      Pf = K.P.filter(p => p.t === 'pflanze');
    if (!E.length || !Pf.length) return;
    const R = ROBFORM.kit(K),
      { F } = R,
      w01 = (...v) => ROBFORM.wurf(...v);
    K.teil('Tropfrohr');
    let lang = 0;
    const RX = [], // where its pipes lie
      y0 = min(...E.map(p => p.a[2])) + 0.05;
    for (const p of E) {
      const [x0, x1, , y1, , z] = p.a,
        da = Pf.filter(q => q.c[0] > x0 && q.c[0] < x1 && q.c[1] > p.a[2] && q.c[1] < y1),
        // its columns: plants that stand behind one another share a pipe
        X = [...new Set(da.map(q => Math.round(q.c[0] * 5) / 5))]
          .sort((a, b) => a - b)
          .filter((v, i, L) => !i || v - L[i - 1] > 0.15);
      const R1 = X.length > 2 ? [X[0], X[X.length - 1]] : X;
      R1.forEach((x, i) => {
        const xr = max(x0 + 0.05, min(x1 - 0.05, x - 0.075)),
          L = [];
        RX.push(xr);
        for (let k = 0; k <= 8; k++) L.push([xr + 0.012 * sin(k * 2.3 + i), y0 + ((y1 - 0.09 - y0) * k) / 8, z + 0.009 + 0.004 * w01(k, i)]); // prettier-ignore
        F.rohr('pe', L, 0.008, { biege: 0.12, seg: 7 });
        F.kasten('schwarz', L[8][0] - 0.011, L[8][0] + 0.011, L[8][1] - 0.004, L[8][1] + 0.014, z, z + 0.02, 0.003);
        lang += y1 - y0;
        for (const q of da) {
          if (abs(q.c[0] - x) > 0.21) continue;
          // the spot is dark because it drips there every morning
          const c = [xr + 0.012, q.c[1] + 0.03],
            r = 0.07 + 0.025 * w01(q.c[1], x);
          R.kuppel({ c, a: r, b: r * (0.86 + 0.3 * w01(q.c[1], 3)), n: 2.2, p: 2, q: 2, z0: z - 0.004, top: [[-1, z + 0.0045], [1, z + 0.0045]], ringe: 3, seg: 18, feld: 'nass' }); // prettier-ignore
          F.dreh('schwarz', [xr - 0.012, q.c[1] + 0.03, z + 0.009], [[0, 0], [0.0105, 0], [0.0115, 0.003], [0.0115, 0.02], [0.0105, 0.023], [0, 0.023]], { ax: 'x', seg: 10 }); // prettier-ignore
        }
      });
      // from pipe to pipe across the bed
      if (R1.length > 1) F.rohr('pe', [[R1[0] - 0.075, y0, z + 0.01], [R1[1] - 0.075, y0, z + 0.01]], 0.008, { biege: 0, seg: 7 }); // prettier-ignore
    }
    // along the back wall from bed to bed, down to the floor between them
    if (E.length > 1 && RX.length > 1) {
      const [l, r] = [E[0], E[E.length - 1]].sort((a, b) => a.a[0] - b.a[0]),
        z = l.a[5] + 0.01,
        a = l.a[1] + 0.045,
        b = r.a[0] - 0.045,
        links = max(...RX.filter(x => x < a)),
        rechts = min(...RX.filter(x => x > b));
      F.rohr('pe', [[links, y0, z], [a, y0, z + 0.012], [a, y0, 0.03], [b, y0, 0.03], [b, y0, z + 0.012], [rechts, y0, z]], 0.008, { biege: 0.05, seg: 7 }); // prettier-ignore
      lang += b - a + 0.9;
    }
    K.teil('');
    K.fl('Versorgung', 'Tropfrohr mit Tropfern fürs Glashaus', Math.max(1, Math.round(lang)), 'm');
  }
  // how far down the cloth reaches when it is drawn
  const tuchLang = D => D.lang - 0.2 - 0.01 - TUCH.t0;
  return { dach, ort, luken, bau, tropf, tuchLang, TUCH };
})();
if (typeof window !== 'undefined') window.ROBGLAS = ROBGLAS;
