// ---------- the stream (Bach) along the north boundary: shared geometry for ground painting, terrain, walking and meshes ----------
// It runs parallel to the field path through all three plots (Hubert – owner – Ronald), 1.5 m below the meadow, and flows from east to west.
// Cross-section: gravel bed with ~1 m of water (15–21 cm deep), banks rising steeply from the water and rounding off into the meadow 2.25 m
// from the centre (4.5 m wide at the top). Asphalt bridge 2.5 m wide (no railing) north of the pavilion; west of it, on the garden side, the
// slab terrace with concrete steps down to a stone at the water (Falko's photos of 26.10.2026).
//
// With ?lage=echt (core/gartenrahmen.js, 22.12.2026; Falko: „… dass der Bach nicht wirklich da lang fließt, wo er in Wirklichkeit lang
// fließt“) the brook and the track lie where the official terrain model and the aerial photo have them, in one line past all plots: the axis
// is the middle of the real track (OSM 2026, checked against the photo), the brook 5–8 m beside it, 0.8 m below the meadow and 5.2 m wide
// from edge to edge. All of STREAM is in world coordinates then, SITE.path too (set here); SITE.garden and SITE.trees stay as drawn.
import { LAGE } from '../core/gartenrahmen.js';
import { LATE } from '../core/late.js';
export const STREAM = (() => {
  const S = window.SITE,
    ECHT = LAGE.an,
    AX0 = S.path; // the axis as it was modelled first (the vegetation maps were made with it, bewuchs/bw_karte.js)
  if (ECHT)
    S.path = [
      [-6.11, 50.25],
      [53.86, -17.73],
    ]; // the middle of the real track: from Hubert's western border to the Gartenweg
  const P1 = S.path[0],
    P2 = S.path[1],
    L0 = Math.hypot(P2[0] - P1[0], P2[1] - P1[1]);
  const U = [(P2[0] - P1[0]) / L0, (P2[1] - P1[1]) / L0];
  let N = [-U[1], U[0]];
  if (N[1] > 0) N = [-N[0], -N[1]]; // N: from the field path into the gardens
  const OFF = ECHT ? 6.06 : 4.6,
    WT = ECHT ? 2.6 : 2.25,
    WB = ECHT ? 0.28 : 0.4,
    D = ECHT ? 0.8 : 1.5,
    WZ = -D + 0.15,
    WW = 0.52; // centre line from the path axis (at the bridge), half width top / bed, depth, water level, water half width
  const loc = (x, y) => {
    const dx = x - P1[0],
      dy = y - P1[1];
    return [dx * U[0] + dy * U[1], dx * N[0] + dy * N[1]];
  }; // → [t along the path, o towards the garden]
  const wpt = (t, o) => [P1[0] + U[0] * t + N[0] * o, P1[1] + U[1] * t + N[1] * o];
  // the bridge: where the centre line crosses x = 2.8, due north of the pavilion; really (the crossing of the furrow in the terrain model,
  // the slab on the aerial photo) at the garden's north-east corner
  const TB = ECHT ? 34.1 : (2.8 - (P1[0] + N[0] * OFF)) / U[0];
  const ss = (a, b, x) => {
    const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  // East of the bridge (Karten-Chat, 19.11.2026, Falko 11:41 and 11:54: „der Bach fließt nicht korrekt, insbesondere im unteren Dorf
  // Richtung Garten … der Weg parallel zum Bach weicht auch ab“): the course of the 1 m terrain – the ditch's deepest line in DGM1
  // Thüringen (© GDI-Th, CC BY 4.0, tools/gelaende), every 2 m, smoothed – [t, o] of the centre line. The real field path and the brook run
  // ~22° further south than the modelled axis (OSM track 2026: 139° against the axis' 117°); the two cross at the gate, so east of it the
  // brook keeps 5–6 m beside the real track on the garden side. It comes out of a pipe at TE (OSM ditch: Falko – from the Schleuse at the
  // upper village entrance, piped under the village past the wells, out at the Gartenweg); before that nothing of it is open.
  const EAST = [
    [26, 3.3],
    [34, 6.2],
    [42, 9.3],
    [50, 11.6],
    [58, 14.4],
    [66, 17.6],
    [74, 21.0],
    [82, 24.9],
    [90, 28.0],
  ];
  const lin = (T, t) => {
    if (t <= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++)
      if (t <= T[i][0]) {
        const [t0, o0] = T[i - 1],
          [t1, o1] = T[i];
        return o0 + ((o1 - o0) * (t - t0)) / (t1 - t0);
      }
    const [t0, o0] = T[T.length - 2],
      [t1, o1] = T[T.length - 1];
    return o1 + ((o1 - o0) * (t - t1)) / (t1 - t0);
  };
  const TE = ECHT ? 86.2 : 86; // the pipe's mouth at the Gartenweg (OSM ditch from here west, the DGM1 ditch begins here)
  // The real course on the real axis: the furrow's deepest line in the 1 m terrain model (DGM1 Thüringen, © GDI-Th, dl-de/by-2-0; every 4 m
  // across the track, smoothed; where it is piped under a yard the line runs through) – ±0.5 m to the measured points, 0.5 m to ATKIS
  const REAL = [
    [-120, 34.63],
    [-110, 29.58],
    [-100, 24.49],
    [-90, 20.53],
    [-80, 17.37],
    [-70, 14.53],
    [-60, 11.97],
    [-50, 9.89],
    [-40, 8.52],
    [-30, 7.87],
    [-20, 7.7],
    [-10, 7.58],
    [0, 7.39],
    [10, 7.11],
    [20, 6.72],
    [30, 6.27],
    [40, 5.76],
    [50, 5.29],
    [60, 5.04],
    [70, 5.24],
    [80, 5.91],
    [90, 6.9],
    [100, 8.01],
  ];
  // … and the real track's middle: on the axis from Hubert's border east, west of it a little further from the brook (OSM way, model metres)
  const TRACK = [
    [-107, 19.6],
    [-57, 4.0],
    [-27, 0.3],
    [0, 0],
    [40, 0],
  ];
  // a smooth line through the points of a table (cubic, the tangent of its neighbours)
  // (laden: the tangents once per table – the lawn's map and the blades ask some millions of times)
  const TANG = new Map(),
    tangenten = T => {
      const n = T.length,
        M = T.map((p, k) => {
          const a = T[Math.max(0, k - 1)],
            b = T[Math.min(n - 1, k + 1)];
          return (b[1] - a[1]) / (b[0] - a[0]);
        });
      TANG.set(T, M);
      return M;
    };
  const curve = (T, t) => {
    const n = T.length;
    if (t <= T[0][0] || t >= T[n - 1][0]) return lin(T, Math.max(T[0][0], t));
    // the piece t lies in, by halving: T[i - 1] < t <= T[i]
    let i = n - 1,
      u0 = 0;
    while (i - u0 > 1) {
      const k = (i + u0) >> 1;
      if (t > T[k][0]) u0 = k;
      else i = k;
    }
    const M = TANG.get(T) || tangenten(T),
      p0 = T[i - 1],
      p1 = T[i],
      h = p1[0] - p0[0],
      u = (t - p0[0]) / h,
      u2 = u * u,
      u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * p0[1] +
      (u3 - 2 * u2 + u) * h * M[i - 1] +
      (3 * u2 - 2 * u3) * p1[1] +
      (u3 - u2) * h * M[i]
    );
  };
  // the field path: the modelled axis west of the gate, the real track east of it (OSM 2026, straight to the Ratschner Anger: o = 0 at
  // t = 34.2, 23.1 at t = 92.6), the turn rounded over 12 m – painted ground, labels and the guides follow it (garden/env.js, places.js)
  const PK = 34.2,
    PS = 0.395;
  const pathOff = t => {
    if (ECHT) return curve(TRACK, t);
    const u = t - PK;
    return u <= -6 ? 0 : u >= 6 ? PS * u : (PS * (u + 6) * (u + 6)) / 24;
  };
  const pathPt = t => wpt(t, pathOff(t));
  // where a yard crosses the brook, piped (?lage=echt; measured, [from t, to t]): Hubert's drive, the garden's gate, the second one east of it
  const QUER = ECHT
    ? [
        [-0.2, 7.6],
        [TB - 1.25, TB + 1.25],
        [45.0, 49.4],
      ]
    : [];
  const quer = (t, pad = 0) => QUER.some(q => t > q[0] - pad && t < q[1] + pad);
  // west of the gate the brook keeps 1.5 m further from the path (Falko's photos of 26.10.2026: the board stack stands between the path and
  // the water (7186, 7187, 7207; on the old aerial photo too), the slab terrace with its steps lies on the garden side (7204–7207)); it
  // bends back over the last metres before the bridge, where the gate and the culvert stay
  const WEST = t => 1.5 * (1 - ss(TB - 4.3, TB - 1.5, t));
  const kE = t => ss(TB + 1.5, TB + 7, t); // from the photo-set bridge into the measured course
  const cOff = ECHT
    ? t => curve(REAL, t)
    : t =>
        (OFF + WEST(t)) * (1 - kE(t)) +
        lin(EAST, t) * kE(t) +
        ss(6.5, 13, Math.abs(t - TB)) * (0.45 * Math.sin(t / 6.3 + 1.1) + 0.22 * Math.sin(t / 2.6 + 0.4)); // gentle meander, straight at the bridge
  function prof(a) {
    a = Math.abs(a);
    if (a >= WT) return 0;
    if (a <= WB) return -D - 0.06 * (1 - (a / WB) * (a / WB));
    const u = (a - WB) / (WT - WB);
    return -D + D * (1 - (1 - u) * (1 - u));
  }
  // stairs (garden side): landing YL0..YL1 from the centre, 6 treads of TG up to YT, 7 risers of RH; terrain under them is cut to a straight ramp
  // (?lage=echt: 4 risers of 14 cm on treads of 42 cm, the bank is only 0.6 m high there)
  const SR = ECHT ? 4 : 7,
    ZL = WZ + 0.08,
    RH = -ZL / SR,
    TG = ECHT ? 0.42 : 0.26,
    YL0 = 0.55,
    YL1 = 1.05,
    YT = YL1 + (SR - 1) * TG,
    SW = 0.55;
  // the steps: concrete slabs from the slab terrace down to the water, 4.75 m west of the bridge (photos 7205, 7207); the photos show no
  // stairs beside the bridge (V11 had oak sleepers 3 m left and right of it). TERR: the terrace, centre (t, o) and half sizes
  const STAIRS = [{ t: TB - 4.75, side: 1, kind: 'slab' }];
  const TERR = { t: TB - 5.5, o: (ECHT ? cOff(TB - 5.5) : OFF + 1.5) + WT + 0.35 + 1.1, ht: 1.1, ho: 1.1 };
  // (v26-blick, at the real place: a hollow in the bank, not a trench. Its sides fell at 43° – whoever came along the bank looked right along them, a black
  // hairline in the grass –, and beside the top step it ended in a 13 cm drop: now they slope at 20° and it rises to the lawn)
  const RAND = ECHT ? 1 : 0.45;
  function stairCut(t, a) {
    if (a < YL0 - 0.1 || a > YT + (ECHT ? 0.18 : 0.05)) return null;
    for (const s of STAIRS) {
      const dt = Math.abs(t - s.t);
      if (dt > SW + RAND) continue;
      const k = (1 - ss(SW + 0.05, SW + RAND, dt)) * (ECHT ? 1 - ss(YT - 0.06, YT + 0.18, a) : 1);
      const r = a <= YL1 ? ZL - 0.03 : ZL + (((ECHT ? Math.min(a, YT) : a) - YL1) / TG) * RH - 0.012;
      return [k, r];
    }
    return null;
  }
  const tZone = (() => {
    let a = -400,
      b = 400;
    const inside = t => {
      const p = wpt(t, cOff(t));
      return Math.abs(p[0]) < 119 && Math.abs(p[1]) < 119;
    };
    while (!inside(a)) a += 0.5;
    while (!inside(b)) b -= 0.5;
    return [a, b];
  })();
  // the open brook: from the zone's western edge to the pipe's mouth (the ditch ends there at a headwall, garden/stream.js)
  const tLim = [tZone[0], Math.min(tZone[1], TE)];
  const kD = t => (t > TE ? 0 : ss(tZone[0], tZone[0] + 15, t) * (1 - ss(tZone[1] - 15, tZone[1], t)));
  // natur-bach (23.12.2026): no ditch in a meadow has ruled edges – its foot and the water's edge swing by up to a hand and a half, on either side by
  // themselves: little bays, spits. Straight where something is built (crossings, today's steps), on the bed and at the top. Only at the real place: as
  // drawn every number stays as it was. bucht(t, side): how far the bank is pushed towards the water there (m); ufer(t, side): the
  // water's edge, its distance from the centre line.
  const ruhe = t => {
    let k = 1;
    for (const q of QUER) k = Math.min(k, ss(0.3, 1.5, Math.max(q[0] - t, t - q[1])));
    return k * ss(0.2, 1.6, TE - t);
  };
  const bucht = (t, sd) => {
    if (!ECHT) return 0;
    const f = sd > 0 ? 0 : 41.7;
    let k = ruhe(t);
    if (sd > 0) for (const s of STAIRS) k *= ss(SW + 0.1, SW + 0.9, Math.abs(t - s.t));
    return (
      k *
      (0.075 * Math.sin((t + f) * 1.31 + 0.6) +
        0.055 * Math.sin((t + f) * 2.93 + 1.9) +
        0.032 * Math.sin((t + f) * 6.1 + 0.3) +
        0.02)
    );
  };
  const buchtig = (t, a) => {
    if (!ECHT) return a;
    const q = Math.abs(a);
    if (q < 0.12 || q > 1.9) return a;
    const w = ss(0.12, 0.42, q) * (1 - ss(0.75, 1.9, q));
    return a + Math.sign(a) * bucht(t, Math.sign(a)) * w;
  };
  const ufer = (t, sd) => WW - bucht(t, sd);
  function zAtTA(t, o) {
    const a = o - cOff(t);
    let z = prof(buchtig(t, a));
    if (a > 0 && z < 0) {
      const c = stairCut(t, a);
      if (c) z += (Math.min(z, c[1]) - z) * c[0];
    }
    return z * kD(t);
  }
  const zAt = (x, y) => {
    const [t, o] = loc(x, y);
    const a = o - cOff(t);
    if (a <= -WT || a >= WT + 0.05) return 0;
    return zAtTA(t, o);
  };
  const across = (x, y) => {
    const [t, o] = loc(x, y);
    return o - cOff(t);
  }; // signed distance from the centre line (+ towards the garden)
  const open = (x, y, pad = 0) => loc(x, y)[0] <= TE + pad; // east of the pipe's mouth there is no ditch
  const inDitch = (x, y, pad = 0) => open(x, y, pad) && Math.abs(across(x, y)) < WT + pad;
  const inWater = (x, y) => open(x, y) && Math.abs(across(x, y)) < WW;
  // the bridge in its own frame: x along the stream (U), y across towards the field path (−N); deck 2.5 × 6.2 m
  const ang = Math.atan2(U[1], U[0]),
    BR = {
      t: TB,
      c: wpt(TB, OFF),
      w: 1.25,
      l: ECHT ? 3.6 : 3.1,
      ang,
      rot: { cx: wpt(TB, OFF)[0], cy: wpt(TB, OFF)[1], c: Math.cos(ang), s: Math.sin(ang) },
    };
  const onBridge = (x, y) => {
    const [t, o] = loc(x, y);
    return Math.abs(t - TB) < BR.w && Math.abs(o - OFF) < BR.l;
  };
  // trees from the aerial photo that would stand in the ditch move to the top of the nearer bank; none on the bridge or the stairs. Trees
  // set from Falko's photos (they carry a kind, site.js [4]) stand where they were set
  for (const tr of S.trees) {
    if (tr[4]) continue;
    const [t, o] = loc(...LAGE.nach(tr[0], tr[1])); // (the list stays in the drawing's coordinates, garden/trees.js turns them)
    const a = o - cOff(t);
    if (Math.abs(a) >= WT + 0.5) continue;
    let t2 = t;
    const a2 = (a < 0 ? -1 : 1) * (WT + (ECHT ? 0.15 : 0.55) + (ECHT ? 0.1 : 0.25) * Math.abs(Math.sin(t * 7.3))); // (really only 1.5 m lie between bank and track)
    if (Math.abs(t2 - TB) < 5.2) t2 = TB + (t2 < TB ? -5.2 : 5.2);
    const p = LAGE.zurueck(...wpt(t2, cOff(t2) + a2));
    tr[0] = +p[0].toFixed(2);
    tr[1] = +p[1].toFixed(2);
  }
  // trees from the aerial photo that stand where the workshop and its log store are now (south end) are left out – not the trees of today
  // that carry a last phase (site.js [5]: there until the hall is built, garden/trees.js)
  for (let i = S.trees.length - 1; i >= 0; i--) {
    const [x, y] = S.trees[i];
    if (S.trees[i][5] != null) continue;
    if ((x > -7.8 && x < 4.8 && y > -41.8 && y < -35.4) || (x > -11.6 && x < -6.4 && y > -41.2 && y < -36.0))
      S.trees.splice(i, 1);
  }
  // garden path from the bridge to the pavilion
  const bridgeGardenEnd = wpt(TB, OFF + BR.l);
  // ground painting (colour map and detail mask of the 240 m ground): bands between two offsets from the meandering centre line
  function band(g, toPx, a0, a1, step = 1) {
    const L = [],
      R = [],
      f0 = typeof a0 === 'function' ? a0 : () => a0, // natur-bach: an edge may swing
      f1 = typeof a1 === 'function' ? a1 : () => a1;
    for (let t = tLim[0]; t <= tLim[1] + step; t += step) {
      const tt = Math.min(t, tLim[1]);
      L.push(toPx(...wpt(tt, cOff(tt) + f0(tt))));
      R.push(toPx(...wpt(tt, cOff(tt) + f1(tt))));
    }
    g.beginPath();
    L.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
    for (let i = R.length - 1; i >= 0; i--) g.lineTo(...R[i]);
    g.closePath();
    g.fill();
  }
  // natur-bach: how far a painted band's edge at the half width w lies outside its line: it follows the water's edge and has its own unrest
  const rand = (t, sd, w) =>
    -bucht(t, sd) +
    ruhe(t) *
      (0.1 + 0.05 * w) *
      (Math.sin(t * 0.83 + sd * 2 + w * 5) * 0.6 + Math.sin(t * 2.17 + sd + w * 9) * 0.4) *
      ss(0.45, 0.75, w);
  function paint(g, toPx) {
    // banks shaded green, lower banks earthy, wet margin at the water
    for (const [w, c] of [
      [WT + 0.25, '#78904c'],
      [WT - 0.35, '#6c8546'],
      [1.25, '#66703f'],
      [0.85, '#5f5f3f'],
      [0.6, '#56523f'],
      [WW, '#4f4b3c'],
    ]) {
      g.fillStyle = c;
      // natur-bach: … each tone with an edge of its own at the real place
      if (ECHT)
        band(
          g,
          toPx,
          t => -w - rand(t, -1, w),
          t => w + rand(t, 1, w),
          0.35
        );
      else band(g, toPx, -w, w, 0.7);
    }
    // natur-bach: under long grass the ground is dark and never even – blotches on both slopes, a few dry ones between them
    if (ECHT) {
      const p0 = toPx(0, 0),
        p1 = toPx(1, 0),
        m = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), // px per metre
        h = (i, j) => {
          const v = Math.sin(i * 127.1 + j * 311.7 + 0.137) * 43758.5453;
          return v - Math.floor(v);
        };
      for (let t = tLim[0], i = 0; t < tLim[1]; t += 0.11, i++)
        for (const sd of [1, -1]) {
          const k = i * 2 + (sd > 0 ? 1 : 0),
            a = 0.68 + (WT - 0.74) * h(k, 1),
            q = toPx(...wpt(t, cOff(t) + sd * a));
          g.fillStyle = h(k, 3) < 0.74 ? 'rgba(46,58,26,0.25)' : 'rgba(158,164,96,0.15)';
          g.beginPath();
          g.arc(q[0], q[1], (0.09 + 0.17 * h(k, 2)) * m, 0, 6.2832);
          g.fill();
        }
    }
  }
  function paintMask(g, toPx) {
    const op = g.globalCompositeOperation;
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = 'rgb(0,255,0)';
    band(g, toPx, -(WT + 0.4), WT + 0.4, 0.7); // near detail on the banks
    g.fillStyle = 'rgb(255,0,0)';
    // gravel bed (natur-bach: at the real place its margin comes and goes – here the grass reaches the water, there a spit of pebbles lies)
    if (ECHT) {
      const kies = (t, sd) =>
        ufer(t, sd) - 0.05 + ruhe(t) * 0.42 * Math.pow(Math.max(0, Math.sin(t * 0.61 + sd * 1.3 + 0.5) - 0.15), 1.4);
      band(
        g,
        toPx,
        t => -kies(t, -1),
        t => kies(t, 1),
        0.25
      );
    } else band(g, toPx, -0.62, 0.62, 0.5);
    g.fillStyle = 'rgb(0,0,255)';
    band(g, toPx, -(WT - 0.08), WT - 0.08, 0.5); // the flat ground is cut away here (the ditch mesh takes over)
    for (const s of STAIRS) {
      const c = cOff(s.t),
        q = [
          [-SW - 0.4, WT - 0.2],
          [SW + 0.4, WT - 0.2],
          [SW + 0.4, YT + 0.12],
          [-SW - 0.4, YT + 0.12],
        ].map(([dt, a]) => toPx(...wpt(s.t + dt, c + a))); // and over the notch of each stair
      g.beginPath();
      q.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
      g.closePath();
      g.fill();
    }
    g.globalCompositeOperation = op;
  }
  // the brook's sound: one loop that follows the listener along the stream (always at the nearest point of the water)
  function listen(x, y) {
    try {
      const t = Math.min(TE, Math.max(tLim[0], loc(x, y)[0])), // (east of the pipe's mouth the brook runs in its pipe: no sound)
        p = wpt(t, cOff(t));
      if (!LATE.audio.hasLoop('brook')) LATE.audio.loopAt('brook', 'stream', p[0], p[1], { vol: 0.9, ref: 4.5 });
      else LATE.audio.moveLoop('brook', p[0], p[1]);
    } catch (e) {}
  }
  return {
    AX: [P1, P2], // the track's axis (world coordinates): t = 0 at its first point
    AX0,
    GARTEN: ECHT ? S.garden.map(q => LAGE.nach(q[0], q[1])) : S.garden, // the garden's border where it really runs (world coordinates)
    listen,
    tLim,
    tZone,
    TE,
    pathOff,
    pathPt,
    QUER,
    quer,
    kD,
    band,
    paint,
    paintMask,
    U,
    N,
    L0,
    OFF,
    WT,
    WB,
    D,
    WZ,
    WW,
    TB,
    loc,
    wpt,
    cOff,
    prof,
    bucht, // natur-bach
    ufer, // natur-bach
    zAt,
    zAtTA,
    across,
    inDitch,
    inWater,
    onBridge,
    BR,
    STAIRS,
    TERR,
    SR,
    ZL,
    RH,
    TG,
    YL0,
    YL1,
    YT,
    SW,
    bridgeGardenEnd,
  };
})();
window.STREAM = STREAM;
