// ===================== v25-roboter 8: the bed robot (ROBBEET, pure) =====================
// Falko, 23.12.2026: „… mit wenig menschlichem Aufwand … bewässern, vielleicht sogar ernten … was überhaupt möglich ist“. A raised bed whose rims carry two
// rails; over it runs a portal of aluminium, on its beam a slide, on that a post that goes down to the soil. In a rack at the end of the bed hang four
// tools, held by magnets: a needle that sows, a rose that waters every plant by itself, blades that chop weeds while they are small, a sensor that feels how
// wet the soil is. It exists as a kit one screws together over a weekend; it cannot harvest.
//   ROBBEET.bau(K, o)      o.w length, o.bett 'hoch' | 'flach'   → { top, b, t, dreh }
//   ROBBEET.masse(o)       every measure the model and the runtime share
//   ROBBEET.pflanzen(M, o)  [{ art, x, y, k, gr }]     ROBBEET.unkraut(M) [[x, y, z, size, k]]
//   ROBBEET.programm(M, was, k)  what it does in one round: 'messen' | 'giessen' | 'hacken' | 'saeen' | 'bilder' → pieces of a way with times (fahrplan)
//   ROBBEET.wo(F, t)       → { x, y, z, werk (tool in its hand or ''), tut, i }
// The thing's frame: x along the bed, y across, z up. Moves: 'portal' (x), 'schlitten' (x, y), 'achse' (x, y, z), 'wz0' … 'wz3' the tools.
import { ROBFORM } from './rob_form.js';
export const ROBBEET = (() => {
  const { min, max, abs, hypot, sin, cos, PI, sqrt, floor, round } = Math;
  const WERKZEUG = ['saat', 'brause', 'hacke', 'fuehler'],
    STRAHL = 0.131; // m the water falls
  // ---------------- the measures ----------------
  function masse(o) {
    const hw = o.w / 2,
      hd = 0.7,
      h = o.bett === 'flach' ? 0.24 : 0.47;
    const M = {
      hw,
      hd,
      h,
      bd: hd - 0.085, // the outer face of the long boards
      x0: -hw + 0.03,
      x1: hw - 0.17, // … of the short ones (beside the last: the control box)
      di: 0.038, // boards
      erde: h - 0.045,
      schiene: h + 0.028 + 0.01, // the middle of a rail
      balken: h + 0.9, // the middle of the beam
      oben: h + 0.5, // the mount while it travels
      vor: 0.052, // the post stands so far in front of the middle of the portal
    };
    M.gleis = M.bd - 0.045; // y of a rail
    M.innen = { x0: M.x0 + M.di + 0.004, x1: M.x1 - M.di - 0.004, y: M.bd - M.di - 0.004 };
    M.regal = { x: M.x0 + 0.125, z: h + 0.155, y: [-0.27, -0.09, 0.09, 0.27], schale: 0.43 }; // the rack with the tools, the bowl with seeds
    M.fahr = { x0: M.x0 + 0.06, x1: M.x1 - 0.1, y: M.gleis - 0.13 }; // where the middle of the mount can be
    M.start = [M.x1 - 0.16, 0, M.oben];
    M.bettform = { x0: M.innen.x0, x1: M.innen.x1, y0: -M.innen.y, y1: M.innen.y, z: M.erde, c: 0.047, k: 3 };
    return M;
  }
  const w01 = (...v) => ROBFORM.wurf(...v);
  // what grows there: rows along the bed, neighbours that suit each other; near the rack a strip where it sows again and again
  const REIHEN = [
      ['salat', 0.27, 'mangold', 0.33],
      ['moehre', 0.14, 'moehre', 0.14],
      ['kohl', 0.42, 'salat', 0.27],
      ['zwiebel', 0.13, 'petersilie', 0.2],
      ['erdbeere', 0.3, 'buschbohne', 0.27],
    ],
    SAAT = 0.36; // m: the strip for sowing beside the rack
  function pflanzen(M) {
    const L = [],
      I = M.innen,
      a = I.x0 + 0.24 + SAAT,
      b = I.x1 - 0.13,
      mitte = (a + b) / 2;
    REIHEN.forEach((R, r) => {
      const y = -I.y + 0.115 + (r * (2 * I.y - 0.23)) / (REIHEN.length - 1);
      for (const [von, bis, art, ab] of [
        [a, mitte - 0.08, R[0], R[1]],
        [mitte + 0.08, b, R[2], R[3]],
      ]) {
        const n = max(1, floor((bis - von) / ab) + 1),
          s = n > 1 ? (bis - von) / (n - 1) : 0;
        for (let i = 0; i < n; i++) {
          const x = von + i * s,
            k = L.length * 13 + r * 101;
          L.push({
            art,
            x: x + 0.022 * (w01(k, 1) - 0.5),
            y: y + 0.022 * (w01(k, 2) - 0.5),
            k,
            gr: 0.8 + 0.28 * w01(k, 3),
          });
        }
      }
    });
    return L;
  }
  function saatstellen(M) {
    const out = [],
      I = M.innen;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 7; j++)
        out.push([I.x0 + 0.27 + i * 0.12, -I.y + 0.13 + (j * (2 * I.y - 0.26)) / 6, i * 7 + j]);
    return out;
  }
  function unkraut(M) {
    const P = pflanzen(M),
      I = M.innen,
      L = [];
    for (let i = 0; L.length < 34 && i < 400; i++) {
      const x = I.x0 + 0.2 + (I.x1 - I.x0 - 0.3) * w01(i, 41),
        y = (2 * w01(i, 42) - 1) * (I.y - 0.07);
      if (P.some(p => hypot(p.x - x, p.y - y) < 0.1) || L.some(p => hypot(p[0] - x, p[1] - y) < 0.09)) continue;
      L.push([x, y, ROBFORM.erdhoehe(M.bettform, x, y), 0.02 + 0.022 * w01(i, 43), i]);
    }
    return L;
  }

  // ---------------- the way of its hand ----------------
  const V = { xy: 0.3, z: 0.16, a: 0.7 }; // m/s, m/s² (belts are quick, the spindle is not)
  const dauer = (s, v) => (s < 1e-6 ? 0 : s < (v * v) / V.a ? 2 * sqrt(s / V.a) : s / v + v / V.a);
  // how far after t seconds on a stretch s: up to speed, along, slower again
  const strecke = (s, v, t) => {
    const T = dauer(s, v);
    if (t <= 0 || !T) return 0;
    if (t >= T) return s;
    const ta = min(T / 2, v / V.a);
    if (t < ta) return 0.5 * V.a * t * t;
    if (t > T - ta) return s - 0.5 * V.a * (T - t) ** 2;
    return 0.5 * V.a * ta * ta + V.a * ta * (t - ta);
  };
  // L [{ nach: [x, y, z], halt (s it stays there), tut, i (which plant …), werk (from here on in its hand) }] → { L with times, T }
  function fahrplan(L, p0, werk0 = '') {
    let p = p0,
      t = 0,
      w = werk0;
    const out = L.map(l => {
      const q = l.nach || p,
        s = hypot(q[0] - p[0], q[1] - p[1]),
        dz = abs(q[2] - p[2]),
        fahr = max(dauer(s, V.xy), dauer(dz, V.z)),
        e = Object.assign({}, l, { t, von: p, nach: q, s, dz, fahr, ende: t + fahr + (l.halt || 0), hand: w });
      if (l.werk !== undefined) w = l.werk;
      e.danach = w;
      p = q;
      t = e.ende;
      return e;
    });
    return { L: out, T: t, i: 0 };
  }
  function wo(F, t) {
    if (!F || !F.L.length) return null;
    if (F.i >= F.L.length || F.L[F.i].t > t) F.i = 0;
    while (F.i + 1 < F.L.length && F.L[F.i].ende <= t) F.i++;
    const l = F.L[F.i],
      a = max(0, t - l.t),
      f = l.s ? strecke(l.s, V.xy, a) / l.s : 1,
      g = l.dz ? strecke(l.dz, V.z, a) / l.dz : 1,
      da = a >= l.fahr - 1e-6;
    return {
      x: l.von[0] + (l.nach[0] - l.von[0]) * f,
      y: l.von[1] + (l.nach[1] - l.von[1]) * f,
      z: l.von[2] + (l.nach[2] - l.von[2]) * g,
      werk: t >= l.ende ? l.danach : l.hand,
      tut: da && l.halt ? l.tut || '' : '',
      seit: da ? a - l.fahr : 0, // how long it has been doing it
      i: l.i ?? -1,
      nr: F.i,
      ende: t >= F.T,
    };
  }
  // to the rack, onto the tool, out of its fork – and the other way round
  const holen = (M, w) => {
    const R = M.regal,
      y = R.y[WERKZEUG.indexOf(w)];
    return [
      { nach: [R.x, y, R.z + 0.09] },
      { nach: [R.x, y, R.z], halt: 0.7, tut: 'greift', werk: w },
      { nach: [R.x + 0.1, y, R.z] },
      { nach: [R.x + 0.1, y, M.oben] },
    ];
  };
  const weg = (M, w) => {
    const R = M.regal,
      y = R.y[WERKZEUG.indexOf(w)];
    return [
      { nach: [R.x + 0.1, y, M.oben] },
      { nach: [R.x + 0.1, y, R.z] },
      { nach: [R.x, y, R.z], halt: 0.6, tut: 'legt ab', werk: '' },
      { nach: [R.x, y, R.z + 0.09] },
      { nach: [R.x + 0.1, y, M.oben] },
    ];
  };
  // how long each tool is below the mount
  const LANG = { saat: 0.078, brause: 0.034, hacke: 0.06, fuehler: 0.075 };
  function programm(M, was, k = 1) {
    const L = [],
      F = M.fahr,
      rein = (x, y) => [max(F.x0, min(F.x1, x)), max(-F.y, min(F.y, y))],
      e = (x, y) => ROBFORM.erdhoehe(M.bettform, x, y);
    // the plants one after the other, up one strip and down the next
    const reihum = P =>
      P.map((p, i) => ({ p, i, b: floor((p.x - F.x0) / 0.3) })).sort(
        (a, b) => a.b - b.b || (a.b % 2 ? b.p.y - a.p.y : a.p.y - b.p.y)
      );
    if (was === 'giessen') {
      L.push(...holen(M, 'brause'));
      for (const { p, i } of reihum(pflanzen(M))) {
        // beside the plant, at its foot, not over its leaves
        const [x, y] = rein(p.x + 0.055, p.y + 0.03);
        L.push({ nach: [x, y, M.h + 0.24] });
        L.push({
          nach: [x, y, e(x, y) + LANG.brause + 0.13],
          halt: 2.6 + 0.9 * w01(i, k),
          tut: 'giesst',
          i,
          ziel: [x, y],
        });
        L.push({ nach: [x, y, M.h + 0.24] });
      }
      L.push(...weg(M, 'brause'));
    } else if (was === 'hacken') {
      L.push(...holen(M, 'hacke'));
      for (const { p, i } of reihum(unkraut(M).map(u => ({ x: u[0], y: u[1] })))) {
        const [x, y] = rein(p.x, p.y);
        L.push({ nach: [x, y, M.h + 0.2] });
        L.push({ nach: [x, y, e(x, y) + LANG.hacke - 0.012], halt: 1.9, tut: 'hackt', i, ziel: [x, y] });
        L.push({ nach: [x, y, M.h + 0.2] });
      }
      L.push(...weg(M, 'hacke'));
    } else if (was === 'messen') {
      L.push(...holen(M, 'fuehler'));
      for (let i = 0; i < 6; i++) {
        const [x, y] = rein(
          F.x0 + 0.45 + ((F.x1 - F.x0 - 0.5) * (i + 0.5)) / 6,
          (i % 2 ? 1 : -1) * (0.13 + 0.1 * w01(i, k, 5))
        );
        L.push({ nach: [x, y, M.h + 0.2] });
        L.push({ nach: [x, y, e(x, y) + LANG.fuehler - 0.045], halt: 3, tut: 'misst', i, ziel: [x, y] });
        L.push({ nach: [x, y, M.h + 0.2] });
      }
      L.push(...weg(M, 'fuehler'));
    } else if (was === 'saeen') {
      L.push(...holen(M, 'saat'));
      const S = saatstellen(M);
      for (let i = 0; i < 7; i++) {
        const s = S[((((k % 3) + 3) % 3) * 7 + i) % S.length],
          sch = [M.regal.x, M.regal.schale, M.regal.z];
        L.push({ nach: [sch[0], sch[1], M.oben - 0.1] });
        L.push({ nach: [sch[0], sch[1], M.h + 0.07 + LANG.saat], halt: 0.7, tut: 'nimmt ein Korn' });
        L.push({ nach: [sch[0], sch[1], M.oben - 0.1] });
        L.push({ nach: [s[0], s[1], M.oben - 0.1] });
        L.push({
          nach: [s[0], s[1], e(s[0], s[1]) + LANG.saat - 0.014],
          halt: 1.1,
          tut: 'sät',
          i: s[2],
          ziel: [s[0], s[1]],
        });
        L.push({ nach: [s[0], s[1], M.oben - 0.1] });
      }
      L.push(...weg(M, 'saat'));
    } else if (was === 'bilder') {
      // with nothing in its hand: it takes a picture of every corner of the bed
      const n = max(3, round((F.x1 - F.x0) / 0.38));
      for (let i = 0; i <= n; i++)
        for (const y of i % 2 ? [F.y, 0, -F.y] : [-F.y, 0, F.y])
          L.push({
            nach: [F.x0 + 0.12 + ((F.x1 - F.x0 - 0.12) * i) / n, y, M.oben + 0.06],
            halt: 0.8,
            tut: 'fotografiert',
          });
    }
    L.push({ nach: M.start });
    return L;
  }

  // ---------------- its body ----------------
  const eck = (b, h, k) => ROBFORM.eckig(b, h, k);
  // a plate with soft corners, across a, up b, holes are drawn as dark discs elsewhere
  const rundeck = (a, b, r, n = 3) => {
    const P = [];
    for (const [sx, sy, w0] of [
      [1, -1, -90],
      [1, 1, 0],
      [-1, 1, 90],
      [-1, -1, 180],
    ])
      for (let i = 0; i <= n; i++) {
        const w = ((w0 + (90 * i) / n) * PI) / 180;
        P.push([sx * (a / 2 - r) + r * cos(w), sy * (b / 2 - r) + r * sin(w)]);
      }
    return P;
  };
  // a stepper motor with its cap: black block, its end plates of steel, the plug
  function motor(R, x, y, z, ax, s, f = 'lack') {
    const a = 0.021,
      l = 0.046,
      d = (u, v, w) =>
        ax === 'x' ? [x + s * w, y + u, z + v] : ax === 'y' ? [x + u, y + s * w, z + v] : [x + u, y + v, z + s * w],
      auf = ax === 'z' ? [0, 1, 0] : [0, 0, 1];
    R.zug('gehaeuse', [d(0, 0, 0.006), d(0, 0, l - 0.006)], eck(2 * a, 2 * a, 0.006), { biege: 0, auf });
    for (const [p, q] of [
      [0, 0.006],
      [l - 0.006, l],
    ])
      R.zug('edelstahl', [d(0, 0, p), d(0, 0, q)], eck(2 * a, 2 * a, 0.006), { biege: 0, auf });
    if (f) R.zug(f, [d(0, 0, l), d(0, 0, l + 0.013)], rundeck(2 * a + 0.004, 2 * a + 0.004, 0.009), { biege: 0, auf });
  }
  const schraube = (R, c, ax, s, r = 0.0042) =>
    R.F.dreh('stahl', c.map((v, i) => v + (s < 0 && i === (ax === 'x' ? 0 : ax === 'y' ? 1 : 2) ? -0.003 : 0)), [[0, 0], [r, 0], [r, 0.0022], [r * 0.7, 0.003], [0, 0.003]], { ax, seg: 8 }); // prettier-ignore
  const rolle = (R, c, ax, r = 0.0125, b = 0.01) => {
    const q = c.slice();
    q[ax === 'y' ? 1 : ax === 'x' ? 0 : 2] -= b / 2;
    R.F.dreh(
      'schwarz',
      q,
      [
        [0, 0],
        [r * 0.72, 0],
        [r, b * 0.36],
        [r, b * 0.64],
        [r * 0.72, b],
        [0, b],
      ],
      { ax, seg: 16 }
    );
    R.F.dreh(
      'stahl',
      q,
      [
        [0, -0.001],
        [r * 0.32, -0.001],
        [r * 0.32, b + 0.001],
        [0, b + 0.001],
      ],
      { ax, seg: 8 }
    );
  };

  function kiste(K, R, M, o) {
    const { F } = R,
      n = o.bett === 'flach' ? 1 : 3,
      bh = M.h / n;
    K.phase(1);
    const brett = (a, b, br, di, auf, k) =>
      R.zug('holz', [a, b], eck(br, di, 0.003), { biege: 0, auf, lang: 1.3, ab: 2 * w01(k, 17) });
    const lx = M.x1 - M.x0;
    for (let i = 0; i < n; i++) {
      const z = (i + 0.5) * bh;
      K.teil('Bohle');
      for (const s of [-1, 1]) {
        // long ones are joined over a post, in every row somewhere else
        const st = lx > 3.3 ? [M.x0, M.x0 + lx * (i % 2 ? 0.36 : 0.62), M.x1] : [M.x0, M.x1];
        for (let q = 1; q < st.length; q++)
          brett([st[q - 1] + (q > 1 ? 0.001 : 0), s * (M.bd - M.di / 2), z], [st[q] - 0.001, s * (M.bd - M.di / 2), z], M.di, bh - 0.004, [0, 0, 1], i * 7 + s + q * 3); // prettier-ignore
        const xe = s < 0 ? M.x0 + M.di / 2 : M.x1 - M.di / 2;
        brett(
          [xe, -M.bd + M.di + 0.001, z],
          [xe, M.bd - M.di - 0.001, z],
          M.di,
          bh - 0.004,
          [0, 0, 1],
          i * 11 + s + 40
        );
      }
      // screws of steel, two in every board at every post
      const np = max(2, Math.ceil(lx / 1.4) + 1);
      for (let q = 0; q < np; q++) {
        const x = M.x0 + 0.055 + ((lx - 0.11) * q) / (np - 1);
        for (const s of [-1, 1]) for (const dz of [-0.28, 0.28]) schraube(R, [x + 0.012 * dz, s * M.bd, z + dz * bh], 'y', s, 0.0048); // prettier-ignore
      }
      for (const s of [-1, 1])
        for (const y of [-M.bd + 0.075, M.bd - 0.075])
          for (const dz of [-0.28, 0.28]) schraube(R, [s < 0 ? M.x0 : M.x1, y, z + dz * bh], 'x', s, 0.0048);
    }
    K.teil('Folie');
    // the dimpled sheet that keeps the wet earth off the wood shows a finger's breadth
    const f = 0.003,
      I = M.innen;
    for (const s of [-1, 1]) F.kasten('schwarz', I.x0 - 0.004, I.x1 + 0.004, s * (I.y + 0.002) - f / 2, s * (I.y + 0.002) + f / 2, M.erde - 0.03, M.h - 0.006, 0.001); // prettier-ignore
    for (const x of [I.x0 - 0.002, I.x1 + 0.002]) F.kasten('schwarz', x - f / 2, x + f / 2, -I.y, I.y, M.erde - 0.03, M.h - 0.006, 0.001); // prettier-ignore
    K.teil('Randbrett');
    for (const s of [-1, 1]) brett([M.x0 - 0.012, s * M.gleis, M.h + 0.014], [M.x1 + 0.012, s * M.gleis, M.h + 0.014], 0.108, 0.028, [0, 0, 1], 60 + s); // prettier-ignore
    for (const s of [-1, 1]) {
      const x = s < 0 ? M.x0 + 0.03 : M.x1 - 0.03;
      brett([x, -M.gleis + 0.055, M.h + 0.013], [x, M.gleis - 0.055, M.h + 0.013], 0.085, 0.026, [0, 0, 1], 70 + s);
    }
    // ---- soil, clods, a little straw ----
    K.phase(2);
    K.teil('Erde');
    const E = ROBFORM.kit(K, 'erde');
    E.erdbett(M.bettform);
    const L = [];
    for (let i = 0; i < 150; i++) {
      const x = I.x0 + 0.03 + (I.x1 - I.x0 - 0.06) * w01(i, 21),
        y = (2 * w01(i, 22) - 1) * (I.y - 0.03),
        r = 0.005 + 0.011 * w01(i, 23) ** 2;
      L.push([x, y, ROBFORM.erdhoehe(M.bettform, x, y), r, i % 17 === 0 ? 'stein' : 'erde', i]);
    }
    E.brocken({ orte: L });
  }

  function gleise(K, R, M) {
    const { F } = R;
    K.phase(3);
    K.teil('Schiene');
    for (const s of [-1, 1]) {
      const y = s * M.gleis,
        a = M.x0 + 0.01,
        b = M.x1 - 0.01;
      R.zug('alu', [[a, y, M.schiene], [b, y, M.schiene]], ROBFORM.nut(0.04, 0.02, 0.0045, 0.0062), { biege: 0, lang: 1.4, ab: 0.3 * s + 0.4 }); // prettier-ignore
      // the toothed belt lies on it, clamped at both ends
      R.zug('gurt', [[a + 0.02, y + s * 0.011, M.schiene + 0.0112], [b - 0.02, y + s * 0.011, M.schiene + 0.0112]], eck(0.006, 0.0014), { biege: 0 }); // prettier-ignore
      for (const x of [a + 0.018, b - 0.018]) {
        F.kasten('lack', x - 0.016, x + 0.016, y - 0.023, y + 0.023, M.schiene + 0.008, M.schiene + 0.021, 0.004);
        schraube(R, [x, y - s * 0.008, M.schiene + 0.021], 'z', 1, 0.004);
      }
      for (let x = a + 0.22; x < b - 0.1; x += 0.44) schraube(R, [x, y - s * 0.006, M.schiene + 0.009], 'z', 1, 0.0042);
    }
    // the tray in which the cables of the portal lie
    const y = -M.bd - 0.022;
    F.kasten('hellgrau', M.x0 + 0.02, M.x1 - 0.02, y - 0.016, y + 0.016, M.h - 0.02, M.h - 0.016, 0.001);
    F.kasten('hellgrau', M.x0 + 0.02, M.x1 - 0.02, y - 0.0165, y - 0.0145, M.h - 0.02, M.h + 0.004, 0.0008);
  }

  function regal(K, R, M) {
    const { F } = R,
      G = M.regal,
      x = G.x - 0.034;
    K.phase(4);
    K.teil('Werkzeugregal');
    // two short posts on the end board, a bar across, on it four forks of green plastic
    for (const s of [-1, 1]) R.zug('alu', [[x - 0.02, s * 0.36, M.h + 0.026], [x - 0.02, s * 0.36, G.z + 0.012]], ROBFORM.nut(0.02, 0.02, 0.0035, 0.006), { biege: 0 }); // prettier-ignore
    R.zug('alu', [[x - 0.02, -0.375, G.z - 0.008], [x - 0.02, 0.375, G.z - 0.008]], ROBFORM.nut(0.02, 0.04, 0.0035, 0.006), { biege: 0, lang: 1.4 }); // prettier-ignore
    for (const y of G.y) {
      F.kasten('lack', x - 0.008, x + 0.006, y - 0.041, y + 0.041, G.z - 0.022, G.z + 0.006, 0.004);
      for (const s of [-1, 1]) F.kasten('lack', x + 0.004, G.x + 0.02, y + s * 0.0345 - 0.0055, y + s * 0.0345 + 0.0055, G.z - 0.0205, G.z - 0.0125, 0.003); // prettier-ignore
      schraube(R, [x + 0.006, y, G.z - 0.008], 'x', 1, 0.0036);
    }
    // a tray of larch with three bowls of seeds
    const ys = G.schale;
    R.zug('holz', [[G.x, ys - 0.062, M.h + 0.036], [G.x, ys + 0.062, M.h + 0.036]], eck(0.1, 0.022, 0.003), { biege: 0, lang: 1.2, ab: 0.4 }); // prettier-ignore
    for (const [dx, dy, f, k] of [
      [0, 0, 'saat', 1],
      [0.028, 0.034, 'samen', 2],
      [-0.026, -0.036, 'schilf', 3],
    ]) {
      const r = k === 1 ? 0.019 : 0.0145,
        c = [G.x + dx, ys + dy, M.h + 0.0475];
      F.dreh('weiss', c, [[0, 0], [r * 0.8, 0], [r, 0.011], [r - 0.0014, 0.0112], [r * 0.74, 0.0025], [0, 0.002]], { seg: 18 }); // prettier-ignore
      const L = [];
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4,
          q = r * 0.66 * sqrt(w01(i, k, 3));
        L.push([
          c[0] + q * cos(a),
          c[1] + q * sin(a),
          c[2] + 0.004 + 0.0015 * w01(i, 9),
          0.0017 + 0.0009 * w01(i, k),
          f,
          i,
        ]);
      }
      R.brocken({ orte: L });
    }
  }
  // the four tools, each hanging in its fork: the middle of its plate lies at the mount
  function werkzeuge(K, M) {
    const G = M.regal;
    K.teil('Werkzeug');
    WERKZEUG.forEach((w, i) => {
      const R = ROBFORM.kit(K, 'wz' + i),
        { F } = R,
        c = [G.x, G.y[i], G.z];
      // the plate: grey, three magnets, the holes for water and air, a green ring that says it is a tool
      F.dreh('dunkel', [c[0], c[1], c[2] - 0.014], [[0, 0], [0.029, 0], [0.031, 0.002], [0.031, 0.0115], [0.0295, 0.0135], [0, 0.0135]], { seg: 26 }); // prettier-ignore
      F.ring('lack', [c[0], c[1], c[2] - 0.007], 0.0308, 0.0013, { seg: 26 });
      for (const a of [0.5, 2.6, 4.7]) F.dreh('chrom', [c[0] + 0.021 * cos(a), c[1] + 0.021 * sin(a), c[2] - 0.001], [[0, 0], [0.0045, 0], [0.0045, 0.0014], [0, 0.0014]], { seg: 12 }); // prettier-ignore
      const z = c[2] - 0.014;
      if (w === 'saat') {
        F.dreh('hellgrau', [c[0], c[1], z - 0.05], [[0, 0], [0.0035, 0], [0.006, 0.008], [0.012, 0.03], [0.017, 0.05], [0, 0.05]], { seg: 18 }); // prettier-ignore
        F.dreh('edelstahl', [c[0], c[1], z - 0.0645], [[0, 0], [0.0009, 0], [0.0014, 0.004], [0.0014, 0.0155], [0, 0.0155]], { seg: 8 }); // prettier-ignore
      } else if (w === 'brause') {
        F.dreh('hellgrau', [c[0], c[1], z - 0.02], [[0, 0.0012], [0.022, 0.0012], [0.0255, 0], [0.0268, 0.002], [0.026, 0.009], [0.014, 0.02], [0, 0.02]], { seg: 24 }); // prettier-ignore
        for (let q = 0; q < 19; q++) {
          const r = q < 1 ? 0 : q < 7 ? 0.0085 : 0.0172,
            a = q < 7 ? (q * PI) / 3 : (q * PI) / 6;
          R.scheibe({
            c: [c[0] + r * cos(a), c[1] + r * sin(a), z - 0.0192],
            r: 0.0014,
            ax: 'z',
            s: -1,
            f: 'schwarz',
            seg: 6,
          });
        }
      } else if (w === 'hacke') {
        F.dreh('hellgrau', [c[0], c[1], z - 0.012], [[0, 0], [0.022, 0], [0.024, 0.003], [0.024, 0.012], [0, 0.012]], { seg: 20 }); // prettier-ignore
        for (let q = 0; q < 4; q++) {
          const a = (q * PI) / 2 + 0.4,
            d = [cos(a), sin(a)],
            p = (r, h) => [c[0] + d[0] * r, c[1] + d[1] * r, z + h];
          R.zug('edelstahl', [p(0.016, -0.008), p(0.018, -0.03), p(0.012, -0.046)], eck(0.013, 0.0016, 0.0004), { auf: [d[0], d[1], 0], biege: 0.008, gross: [1, 0.72] }); // prettier-ignore
        }
      } else {
        F.kasten('hellgrau', c[0] - 0.017, c[0] + 0.017, c[1] - 0.009, c[1] + 0.009, z - 0.02, z + 0.001, 0.004);
        for (const s of [-1, 1]) {
          R.zug('leuchtgruen', [[c[0] + s * 0.0085, c[1], z - 0.018], [c[0] + s * 0.0085, c[1], z - 0.054], [c[0] + s * 0.0085, c[1], z - 0.061]], eck(0.0075, 0.0016), { auf: [0, 1, 0], biege: 0 }); // prettier-ignore
          F.kasten('messing', c[0] + s * 0.0085 - 0.0024, c[0] + s * 0.0085 + 0.0024, c[1] - 0.0012, c[1] + 0.0012, z - 0.052, z - 0.024, 0.0003); // prettier-ignore
        }
      }
    });
  }

  function portal(K, M) {
    const R = ROBFORM.kit(K, 'portal'),
      { F } = R,
      x = M.start[0] - M.vor;
    K.phase(5);
    K.teil('Portal');
    for (const s of [-1, 1]) {
      const y = s * M.gleis,
        ya = y + s * 0.031, // the plate runs outside the rail
        zs = M.schiene;
      R.blech('alu', [x, ya, zs + 0.062], rundeck(0.142, 0.176, 0.014), [0, 1, 0], 0.005);
      for (const dx of [-0.05, 0.05]) {
        rolle(R, [x + dx, y + s * 0.021, zs + 0.0235], 'y');
        rolle(R, [x + dx, y + s * 0.021, zs - 0.0235 + 0.001], 'y', 0.0105);
        for (const dz of [0.0235, -0.0225]) schraube(R, [x + dx, ya + s * 0.0025, zs + dz], 'y', s, 0.0045);
      }
      // the motor behind its cap, the pinion on the belt
      motor(R, x + 0.028, ya + s * 0.003, zs + 0.1, 'y', s);
      F.dreh('edelstahl', [x + 0.028, y + (s > 0 ? 0.004 : -0.018), zs + 0.1], [[0, 0], [0.008, 0], [0.0095, 0.001], [0.0082, 0.0025], [0.0082, 0.0115], [0.0095, 0.013], [0.0095, 0.014], [0, 0.014]], { ax: 'y', seg: 16 }); // prettier-ignore
      // the upright, bolted to the plate, a gusset at its head
      R.zug('alu', [[x - 0.03, y + s * 0.0155, zs + 0.03], [x - 0.03, y + s * 0.0155, M.balken - 0.031]], ROBFORM.nut(0.04, 0.02, 0.0045, 0.0062), { biege: 0, auf: [0, 1, 0], lang: 1.3, ab: 0.2 }); // prettier-ignore
      for (const dz of [0.05, 0.13]) for (const dx of [-0.04, -0.02]) schraube(R, [x + dx, ya + s * 0.0025, zs + dz], 'y', s, 0.004); // prettier-ignore
      R.blech('alu', [x - 0.0085, y - s * 0.012, M.balken - 0.032], rundeck(0.098, 0.128, 0.012), [1, 0, 0], 0.004);
      for (const [dy, dz] of [[0.02, -0.075], [0.02, -0.05], [-0.03, 0], [0.0, 0], [0.024, 0]]) schraube(R, [x - 0.0065, y - s * (0.012 - dy * 0.8), M.balken + dz + 0.002], 'x', 1, 0.0036); // prettier-ignore
      F.kasten(
        'lack',
        x - 0.043,
        x + 0.003,
        y + s * 0.027 - 0.004,
        y + s * 0.027 + 0.004,
        M.balken - 0.033,
        M.balken + 0.033,
        0.003
      );
    }
    // the beam: aluminium with two slots, a belt on it, the plate with the name of the plant kit
    R.zug('alu', [[x - 0.02, -M.gleis - 0.022, M.balken], [x - 0.02, M.gleis + 0.022, M.balken]], ROBFORM.nut(0.02, 0.06, 0.0045, 0.0062), { biege: 0, lang: 1.4 }); // prettier-ignore
    R.zug('gurt', [[x - 0.012, -M.gleis - 0.01, M.balken + 0.0306], [x - 0.012, M.gleis + 0.01, M.balken + 0.0306]], eck(0.006, 0.0013), { biege: 0 }); // prettier-ignore
    // behind it a narrow shelf for the chain of the slide
    F.kasten(
      'hellgrau',
      x - 0.062,
      x - 0.03,
      -M.gleis + 0.03,
      M.gleis - 0.03,
      M.balken - 0.002,
      M.balken + 0.0005,
      0.0008
    );
    F.kasten(
      'hellgrau',
      x - 0.0635,
      x - 0.0615,
      -M.gleis + 0.03,
      M.gleis - 0.03,
      M.balken - 0.002,
      M.balken + 0.016,
      0.0008
    );
    // the lamp under the beam: for its pictures, and for a look at the lettuce in the evening
    F.kasten('hellgrau', x - 0.03, x - 0.012, -0.24, 0.24, M.balken - 0.041, M.balken - 0.0305, 0.003);
    R.licht('rob_lampe', { art: 'kasten', f: 'weiss', q: [x - 0.027, x - 0.015, -0.232, 0.232, M.balken - 0.0425, M.balken - 0.0405], r: 0.0005 }); // prettier-ignore
    // where the chain from the bed comes in: an arm down to the tray
    R.zug('hellgrau', [[x - 0.02, -M.gleis - 0.03, M.schiene + 0.12], [x - 0.02, -M.bd - 0.022, M.schiene + 0.1], [x - 0.02, -M.bd - 0.022, M.schiene + 0.047]], eck(0.026, 0.004, 0.001), { auf: [1, 0, 0], biege: 0.02 }); // prettier-ignore
    // cables and the hose go up at the upright
    F.rohr('schlauch', [[x - 0.022, -M.bd - 0.022, M.schiene + 0.05], [x - 0.052, -M.gleis - 0.034, M.schiene + 0.14], [x - 0.054, -M.gleis - 0.018, M.balken - 0.12], [x - 0.05, -M.gleis + 0.03, M.balken + 0.012]], 0.0036, { biege: 0.04, seg: 6 }); // prettier-ignore
    F.rohr('schwarz', [[x - 0.016, -M.bd - 0.022, M.schiene + 0.05], [x - 0.056, -M.gleis - 0.03, M.schiene + 0.15], [x - 0.057, -M.gleis - 0.01, M.balken - 0.12], [x - 0.054, -M.gleis + 0.04, M.balken + 0.012]], 0.0026, { biege: 0.04, seg: 5 }); // prettier-ignore
  }
  function schlitten(K, M) {
    const R = ROBFORM.kit(K, 'schlitten'),
      { F } = R,
      x = M.start[0] - M.vor,
      y = M.start[1];
    K.teil('Schlitten');
    R.blech('alu', [x + 0.0135, y, M.balken - 0.004], rundeck(0.1, 0.142, 0.012), [1, 0, 0], 0.005);
    for (const dy of [-0.034, 0.034]) {
      rolle(R, [x + 0.0015, y + dy, M.balken + 0.0425], 'x');
      rolle(R, [x + 0.0015, y + dy, M.balken - 0.0425], 'x');
      for (const dz of [0.0425, -0.0425]) schraube(R, [x + 0.016, y + dy, M.balken + dz], 'x', 1, 0.0045);
    }
    motor(R, x - 0.012, y + 0.0, M.balken + 0.052, 'z', 1);
    // the guide of the post, the motor that turns its spindle
    for (const dz of [-0.05, 0.045]) F.kasten('lack', x + 0.016, x + M.vor + 0.013, y - 0.017, y + 0.017, M.balken + dz - 0.009, M.balken + dz + 0.009, 0.004); // prettier-ignore
    motor(R, x + M.vor - 0.004, y - 0.041, M.balken + 0.01, 'z', 1, null);
    F.dreh('edelstahl', [x + M.vor - 0.004, y - 0.041, M.balken - 0.012], [[0, 0], [0.0075, 0], [0.0075, 0.02], [0.004, 0.022], [0, 0.022]], { seg: 14 }); // prettier-ignore
    // to the chain behind the beam
    R.zug('hellgrau', [[x - 0.005, y + 0.02, M.balken + 0.05], [x - 0.046, y + 0.02, M.balken + 0.05], [x - 0.046, y + 0.02, M.balken + 0.036]], eck(0.024, 0.0035, 0.001), { auf: [0, 0, 1], biege: 0.006 }); // prettier-ignore
    F.rohr('schlauch', [[x - 0.044, y + 0.014, M.balken + 0.05], [x - 0.02, y + 0.034, M.balken + 0.13], [x + 0.03, y + 0.036, M.balken + 0.12], [x + M.vor, y + 0.024, M.balken + 0.04]], 0.0034, { biege: 0.05, seg: 6 }); // prettier-ignore
    F.rohr('schwarz', [[x - 0.044, y + 0.026, M.balken + 0.05], [x - 0.02, y + 0.042, M.balken + 0.12], [x + 0.02, y + 0.03, M.balken + 0.11], [x + M.vor - 0.004, y - 0.026, M.balken + 0.055]], 0.0024, { biege: 0.04, seg: 5 }); // prettier-ignore
  }
  function achse(K, M) {
    const R = ROBFORM.kit(K, 'achse'),
      { F } = R,
      [x, y, z] = M.start,
      lang = M.balken - M.erde + 0.12;
    K.teil('Hubachse');
    R.zug('alu', [[x, y, z + 0.03], [x, y, z + lang]], ROBFORM.nut(0.02, 0.02, 0.0035, 0.006), { biege: 0, auf: [0, 1, 0], lang: 1.3 }); // prettier-ignore
    F.zyl('schwarz', [x, y, z + lang], 0.0145, 0.006);
    // its spindle, bright with grease
    F.rohr('edelstahl', [[x - 0.004, y - 0.041, z + 0.05], [x - 0.004, y - 0.041, z + lang - 0.03]], 0.004, { biege: 0, seg: 8 }); // prettier-ignore
    for (const h of [0.044, lang - 0.026]) F.kasten('lack', x - 0.011, x + 0.011, y - 0.05, y + 0.012, z + h - 0.006, z + h + 0.006, 0.003); // prettier-ignore
    // the mount: a dark head with three magnets, water and air come in from the side
    F.dreh('dunkel', [x, y, z], [[0, 0], [0.0295, 0], [0.031, 0.0015], [0.031, 0.014], [0.027, 0.02], [0.018, 0.034], [0.016, 0.05], [0, 0.05]], { seg: 26 }); // prettier-ignore
    F.ring('leuchtblau', [x, y, z + 0.0165], 0.0295, 0.0011, { seg: 26 });
    F.dreh('messing', [x + 0.012, y + 0.022, z + 0.024], [[0, 0], [0.0055, 0], [0.0055, 0.008], [0.004, 0.009], [0.004, 0.016], [0, 0.016]], { seg: 10 }); // prettier-ignore
    F.rohr('schlauch', [[x + 0.012, y + 0.022, z + 0.036], [x + 0.014, y + 0.0215, z + 0.09], [x + 0.012, y + 0.0165, z + 0.3], [x + 0.008, y + 0.016, z + lang - 0.06]], 0.0034, { biege: 0.05, seg: 6 }); // prettier-ignore
    for (const h of [0.16, 0.34, 0.52]) if (h < lang - 0.08) F.kasten('schwarz', x - 0.012, x + 0.016, y - 0.0115, y + 0.0205, z + h - 0.003, z + h + 0.003, 0.001); // prettier-ignore
    // the camera looks down past the tool
    F.kasten('hellgrau', x + 0.012, x + 0.05, y - 0.03, y + 0.004, z + 0.058, z + 0.084, 0.004);
    F.dreh('schwarz', [x + 0.034, y - 0.013, z + 0.0445], [[0, 0.002], [0.007, 0], [0.0085, 0], [0.0085, 0.0135], [0, 0.0135]], { seg: 16 }); // prettier-ignore
    F.dreh('dunkelblau', [x + 0.034, y - 0.013, z + 0.0438], [[0, 0], [0.005, 0.0012], [0.0068, 0.0028], [0, 0.0028]], { seg: 12 }); // prettier-ignore
  }

  // the chains that lead cables and water along: what they are made of (pflege/rob_leben.js bends them anew as the portal moves)
  function ketten(M, x = M.start[0], y = M.start[1]) {
    const lx = M.x1 - M.x0,
      px = x - M.vor - 0.02,
      ry = M.gleis - 0.05;
    return {
      x: { art: 'kette', achse: 'x', fest: (M.x0 + M.x1) / 2, port: px, n: Math.ceil((lx / 2 + PI * 0.03 + 0.06) / 0.021), teil: 0.021, r: 0.031, quer: -M.bd - 0.022, z: M.h - 0.0065, b: 0.022, h: 0.0165, seite: 1 }, // prettier-ignore
      y: { art: 'kette', achse: 'y', fest: 0, port: y + 0.02, n: Math.ceil((ry + PI * 0.0165 + 0.04) / 0.016), teil: 0.016, r: 0.0165, quer: M.start[0] - M.vor - 0.046, z: M.balken + 0.0065, b: 0.017, h: 0.0115, seite: 1 }, // prettier-ignore
    };
  }

  function kasten(K, R, M) {
    const { F } = R,
      x = M.x1,
      zb = M.h - 0.1,
      hoch = M.h > 0.4;
    K.phase(6);
    K.teil('Steuerkasten');
    const z0 = hoch ? zb - 0.2 : 0.16,
      z1 = z0 + 0.27,
      xk = x + 0.012;
    if (!hoch)
      for (const s of [-1, 1]) R.zug('alu', [[xk + 0.012, s * 0.09, -0.06], [xk + 0.012, s * 0.09, z1 - 0.03]], ROBFORM.nut(0.02, 0.02, 0.0035, 0.006), { biege: 0 }); // prettier-ignore
    else for (const h of [0.04, 0.22]) F.kasten('zink', x, xk + 0.004, -0.12, 0.12, z0 + h, z0 + h + 0.018, 0.001);
    F.kasten('hellgrau', xk, xk + 0.068, -0.105, 0.105, z0, z1, 0.008);
    F.kasten('weiss', xk + 0.069, xk + 0.112, -0.107, 0.107, z0 - 0.002, z1 + 0.002, 0.012); // its lid
    for (const s of [-1, 1]) for (const h of [0.02, 0.25]) F.dreh('grau', [xk + 0.1095, s * 0.094, z0 + h], [[0, 0], [0.0055, 0], [0.0055, 0.003], [0, 0.0035]], { ax: 'x', seg: 12 }); // prettier-ignore
    F.kasten('dunkel', xk + 0.108, xk + 0.1145, -0.052, 0.052, z0 + 0.158, z0 + 0.222, 0.004);
    R.tafel({ c: [xk + 0.1152, 0, z0 + 0.19], w: 0.092, h: 0.05, n: [1, 0, 0], feld: 'stand' });
    F.dreh(
      'gelb',
      [xk + 0.11, -0.05, z0 + 0.075],
      [
        [0, 0],
        [0.021, 0],
        [0.021, 0.004],
        [0, 0.004],
      ],
      { ax: 'x', seg: 24 }
    );
    F.dreh('rot', [xk + 0.114, -0.05, z0 + 0.075], [[0, 0], [0.009, 0], [0.009, 0.007], [0.0155, 0.009], [0.016, 0.014], [0.013, 0.018], [0, 0.0195]], { ax: 'x', seg: 22 }); // prettier-ignore
    R.licht('vs_gruen', { art: 'dreh', f: 'leuchtgruen', c: [xk + 0.111, 0.045, z0 + 0.085], p: [[0, 0.0035], [0.0042, 0.003], [0.0048, 0], [0, 0]].reverse(), ax: 'x', seg: 12 }); // prettier-ignore
    R.tafel({ c: [xk + 0.1125, 0.045, z0 + 0.055], w: 0.05, h: 0.019, n: [1, 0, 0], feld: 'typ' });
    // glands, the cable into the ground, the hose with its valve that opens by itself
    for (const [y, f, r] of [
      [-0.07, 'schwarz', 0.0045],
      [0.0, 'schwarz', 0.0036],
    ]) {
      F.dreh('schwarz', [xk + 0.034, y, z0 - 0.018], [[0, 0], [0.007, 0], [0.0105, 0.004], [0.0105, 0.012], [0.012, 0.013], [0.012, 0.0185], [0, 0.0185]], { seg: 12 }); // prettier-ignore
      if (y) F.rohr(f, [[xk + 0.034, y, z0 - 0.012], [xk + 0.034, y, 0.05], [xk + 0.05, y, -0.05]], r, { biege: 0.03 });
      else F.rohr(f, [[xk + 0.034, y, z0 - 0.012], [xk + 0.03, y, z0 - 0.06], [x + 0.02, -0.2, max(0.04, z0 - 0.07)], [x + 0.016, -M.bd - 0.022, max(0.06, z0 - 0.02)], [x - 0.01, -M.bd - 0.024, M.h - 0.03], [x - 0.05, -M.bd - 0.022, M.h - 0.008]], r, { biege: 0.05, seg: 6 }); // prettier-ignore
    }
    const yv = -0.33,
      zv = min(0.2, M.h * 0.5);
    F.rohr('schlauch', [[x + 0.07, yv, -0.06], [x + 0.055, yv, 0.03], [x + 0.035, yv, zv - 0.05]], 0.0085, { biege: 0.03 }); // prettier-ignore
    F.dreh('messing', [x + 0.035, yv, zv - 0.06], [[0, 0], [0.0125, 0], [0.0125, 0.012], [0.0105, 0.014], [0.0105, 0.024], [0, 0.024]], { seg: 6 }); // prettier-ignore
    F.dreh('schwarz', [x + 0.035, yv, zv - 0.036], [[0, 0], [0.017, 0], [0.019, 0.003], [0.019, 0.026], [0.017, 0.029], [0, 0.029]], { seg: 18 }); // prettier-ignore
    F.zyl('blau', [x + 0.035, yv, zv - 0.007], 0.0125, 0.03);
    F.dreh('messing', [x + 0.035, yv + 0.019, zv - 0.021], [[0, 0], [0.0085, 0], [0.0085, 0.014], [0, 0.014]], { ax: 'y', seg: 6 }); // prettier-ignore
    F.rohr('schlauch', [[x + 0.035, yv + 0.03, zv - 0.021], [x + 0.035, yv + 0.07, zv - 0.01], [x + 0.016, yv + 0.05, zv + 0.06], [x + 0.014, -M.bd - 0.012, M.h - 0.07], [x - 0.012, -M.bd - 0.02, M.h - 0.02], [x - 0.06, -M.bd - 0.018, M.h - 0.008]], 0.0045, { biege: 0.03, seg: 7 }); // prettier-ignore
  }

  function bau(K, o) {
    const M = masse(o),
      R = ROBFORM.kit(K);
    kiste(K, R, M, o);
    K.phase(2);
    K.teil('Pflanze');
    for (const p of pflanzen(M))
      K.pflanze(p.art, [p.x, p.y, ROBFORM.erdhoehe(M.bettform, p.x, p.y) - 0.004], p.gr, p.k);
    K.teil('Beikraut');
    ROBFORM.kit(K, 'kraut').kraut({ orte: unkraut(M) });
    // what came up from the seeds it put into its strip
    ROBFORM.kit(K, 'saat').kraut({ orte: saatstellen(M).map(([x, y, k]) => [x, y, ROBFORM.erdhoehe(M.bettform, x, y), 0.012 + 0.012 * (k < 7 ? 1 : k < 14 ? 0.55 : 0.2), k + 90]) }); // prettier-ignore
    gleise(K, R, M);
    regal(K, R, M);
    werkzeuge(K, M);
    portal(K, M);
    schlitten(K, M);
    achse(K, M);
    K.teil('Energiekette');
    const E = ketten(M);
    ROBFORM.kit(K, 'ketteX').kette(E.x);
    ROBFORM.kit(K, 'ketteY').kette(E.y);
    // what falls from the rose: seen only while it waters
    K.teil('Wasser');
    const W = ROBFORM.kit(K, 'strahl'),
      [x, y] = M.start,
      z = M.erde - 0.03; // (it waits in the soil, where nobody sees it)
    for (let q = 0; q < 13; q++) {
      const r = q < 1 ? 0 : q < 5 ? 0.0085 : 0.0172,
        a = q < 5 ? (q * PI) / 2 : (q * PI) / 4 + 0.3;
      W.put({ art: 'rohr', f: 'hellblau', p: [[x + r * cos(a), y + r * sin(a), z], [x + r * 1.5 * cos(a), y + r * 1.5 * sin(a), z - 0.066], [x + r * 1.75 * cos(a), y + r * 1.75 * sin(a), z - STRAHL]], r: 0.0011, biege: 0, seg: 4, zu: false }, 'vsw_nass'); // prettier-ignore
    }
    kasten(K, R, M);
    K.col(-M.hw, M.hw, -M.bd, M.bd, 0, M.h + 0.05);
    K.col(M.x1, M.hw, -0.13, 0.13, 0, M.h + 0.1);
    return { top: M.balken + 0.1, b: o.w, t: 1.4, dreh: { beet: o.bett, w: o.w } };
  }
  return {
    bau,
    masse,
    pflanzen,
    saatstellen,
    unkraut,
    programm,
    fahrplan,
    wo,
    holen,
    weg,
    ketten,
    WERKZEUG,
    LANG,
    strecke,
    dauer,
  };
})();
if (typeof window !== 'undefined') window.ROBBEET = ROBBEET;
