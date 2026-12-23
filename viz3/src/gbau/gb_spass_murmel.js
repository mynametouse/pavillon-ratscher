// ===================== natur-spass 11: the marble run that plays Bach (GBSPMURMEL, pure) =====================
// Split logs with a groove, one below the other between two trestles; a turned bowl in which the ball goes round and round until it finds the
// hole; then a flight of tuned wooden bars resting in forked branches – every bar one note, one beat apart: „Jesus bleibet meine Freude“
// (Johann Sebastian Bach, Leipzig 1723 – from Thuringia like this garden). A bell, a zinc pail. The ball is worked out, not animated: rolling
// down a slope, falling on the next log, bouncing off its end board, spiralling down the cone, and on the bars the balance of what it gains
// by falling and loses by landing: after two or three bars it always runs at the same speed – that is why the tune keeps its time.
//   plan(o)    where everything is, from the length of the thing    lauf(P)   one ball's way: { dt, x, y, z, w (turned by), ev: [[t, art, …]], dauer }
//   bau(H, …)  the construction, from the helpers of gb_spass.js
export const GBSPMURMEL = (() => {
  const G = 9.81,
    RB = 0.026, // the ball
    D = 0.09, // from bar to bar …
    HS = 0.014, // … and down
    R = 0.056, // a log, half of it …
    RI = 0.036, // … and its groove
    WAND = R - RI,
    M = 0.075, // slope of the logs
    TAN = 0.42, // slope of the bowl
    R0 = 0.185, // where the ball enters it
    RH = 0.034, // its hole
    MU = 0.013; // rolling on wood
  // the melody, as everybody whistles it: two halves
  const LIED = [
    'G4 A4 B4 D5 C5 C5 E5 D5 D5 G5 F#5 G5 D5 B4 G4 A4 B4 C5 D5 E5 D5 C5 B4 A4 B4 G4 F#4 G4 A4 D4 F#4 A4 C5 B4 A4 B4',
    'G4 A4 B4 D5 C5 C5 E5 D5 D5 G5 F#5 G5 D5 B4 G4 A4 B4 E4 D5 C5 B4 A4 G4 D4 G4 F#4 G4',
  ].map(s => s.split(' '));
  const TON = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  // semitones above a¹ (440 Hz)
  const halb = n => TON[n[0]] + (n[1] === '#' ? 1 : 0) + 12 * (+n[n.length - 1] - 4),
    hz = n => 440 * Math.pow(2, halb(n) / 12),
    // a free bar's pitch falls with the square of its length
    stab = n => 0.36 * Math.sqrt(hz('D4') / hz(n));
  function plan(o) {
    const noten = o.w < 6.5 ? LIED[1] : o.w < 8.2 ? LIED[0] : [...LIED[0], ...LIED[1]],
      n = noten.length,
      lang = 3.44 + n * D,
      xa = -lang / 2 + 0.55, // the two trestles
      xb = xa + 1.7,
      xF = xb + 0.36, // the bowl
      xT = xF + 0.36, // the first bar
      xE = xT + n * D, // behind the last one
      yT = -R0, // the line of the bars: under the middle of the bowl
      zE = 0.5,
      z1 = zE + (n - 1) * HS,
      zH = z1 + 0.112; // the lower edge of the hole
    // the logs: groove's bottom from (x0, z0) to (x1, z1); they fall towards x1
    const e2 = zH + 0.078,
      x2 = [xa - 0.135, xF - 0.05],
      s2 = e2 + M * (x2[1] - x2[0]),
      x1 = [xb + 0.135, xa + 0.03],
      e1 = s2 - M * (x1[1] - x2[0]) + 0.088,
      s1 = e1 + M * (x1[0] - x1[1]),
      x0 = [xa - 0.44, xb - 0.03],
      e0 = s1 - M * (x1[0] - x0[1]) + 0.088,
      s0 = e0 + M * (x0[1] - x0[0]),
      rinnen = [
        { x0: x0[0], x1: x0[1], z0: s0, z1: e0 },
        { x0: x1[0], x1: x1[1], z0: s1, z1: e1 },
        { x0: x2[0], x1: x2[1], z0: s2, z1: e2 },
      ];
    return { noten, n, lang, xa, xb, xF, xT, xE, yT, zE, z1, zH, rinnen, tor: xa - 0.03, H: s0 + 0.3 };
  }
  const grund = (r, x) => r.z0 + ((r.z1 - r.z0) * (x - r.x0)) / (r.x1 - r.x0);
  // ---------------------------------------------------------------- the ball ----------------------------------------------------------------
  function lauf(P) {
    const h = 1 / 480,
      JE = 8,
      X = [],
      Y = [],
      Z = [],
      W = [],
      ev = [];
    let t = 0,
      n = 0,
      x = P.tor - RB - 0.004,
      y = 0,
      z = grund(P.rinnen[0], x) + RB,
      dreh = 0;
    const merke = () => {
        if (n++ % JE) return;
        X.push(x);
        Y.push(y);
        Z.push(z);
        W.push(dreh);
      },
      tick = () => {
        t += h;
        merke();
      };
    merke();
    ev.push([0, 'los']);
    // ---- down the three logs ----
    let vx = 0,
      sch = 0, // how far it climbs the groove's side (after a fall), and since when
      ts = 0;
    for (let k = 0; k < 3; k++) {
      const r = P.rinnen[k],
        ab = Math.sign(r.x1 - r.x0),
        m = (r.z1 - r.z0) / (r.x1 - r.x0),
        brett = r.x0 + ab * RB; // its end board
      for (let i = 0; i < 48000; i++) {
        const a = (-5 / 7) * G * m - Math.sign(vx || ab) * (5 / 7) * MU * G;
        vx += a * h;
        x += vx * h;
        if (k && ab * (x - brett) < 0) {
          x = brett;
          if (Math.abs(vx) > 0.08) ev.push([t, 'holz', Math.abs(vx), x]);
          vx *= -0.3;
        }
        dreh += (vx * h) / RB;
        ts += h;
        y = sch * Math.exp(-ts * 1.1) * Math.sin(ts * 11 + k);
        z = grund(r, x) + RB + (y * y) / (2 * (RI - RB));
        tick();
        if (ab * (x - r.x1) >= 0) break;
      }
      ev.push([t, 'kante', Math.abs(vx), x]);
      if (k === 2) break;
      // over the edge: a short fall onto the next log, it hops once or twice
      const q = P.rinnen[k + 1],
        ab2 = Math.sign(q.x1 - q.x0),
        b2 = q.x0 + ab2 * RB;
      let vz = 0;
      for (let i = 0; i < 4800; i++) {
        vz -= G * h;
        x += vx * h;
        z += vz * h;
        dreh += (vx * h) / RB;
        if (ab2 * (x - b2) < 0) {
          x = b2;
          ev.push([t, 'holz', Math.abs(vx), x]);
          vx *= -0.3;
        }
        const b = grund(q, x) + RB;
        if (z <= b) {
          z = b;
          ev.push([t, 'murmel', -vz, x]);
          vz *= -0.24;
          if (vz < 0.22) {
            tick();
            break;
          }
        }
        tick();
      }
      sch = 0.009 * (k ? -1 : 1);
      ts = 0;
    }
    // ---- round the bowl: on a cone a ball keeps its height as long as it is fast enough, v² = g r tan β; the wood takes a little every turn ----
    const t1 = t;
    let v = Math.abs(vx),
      ro = R0,
      phi = Math.atan2(R0, x - P.xF);
    ro = Math.hypot(x - P.xF, R0);
    const zK = q => P.zH + (q - RH) * TAN + RB * Math.sqrt(1 + TAN * TAN);
    let hub = z - zK(ro);
    for (let i = 0; i < 9600 && ro > 0.026; i++) {
      const gl = Math.sqrt(G * ro * TAN);
      v += (gl - v) * 3.2 * h;
      // too fast it climbs, else it sinks slowly; a rim keeps it in
      ro = Math.min(0.196, ro + (0.16 * (v - gl) - 0.095 * gl) * h);
      phi -= (v / ro) * h;
      hub *= 1 - 9 * h;
      x = P.xF + ro * Math.cos(phi);
      y = P.yT + ro * Math.sin(phi);
      z = zK(Math.max(ro, RH)) + hub - (ro < RH ? (RH - ro) * 2.4 : 0);
      dreh += (v * h) / RB;
      tick();
    }
    const t2 = t;
    ev.push([t1, 'schale', t2 - t1]);
    // ---- through the hole onto the little chute, up to the first bar ----
    let vz = -0.25;
    const rinne = q => P.z1 + 0.012 + 0.05 * (P.xT - q);
    vx = 0.05;
    for (let i = 0; i < 2400; i++) {
      vz -= G * h;
      z += vz * h;
      x += (P.xF - x) * 12 * h;
      y += (P.yT - y) * 14 * h;
      if (z <= rinne(x) + RB) {
        z = rinne(x) + RB;
        ev.push([t, 'murmel', -vz, x]);
        break;
      }
      tick();
    }
    while (x < P.xT) {
      vx += (5 / 7) * G * (0.05 - MU) * h;
      x += vx * h;
      y += (P.yT - y) * 8 * h;
      z = rinne(x) + RB;
      dreh += (vx * h) / RB;
      tick();
    }
    // ---- the bars: what it gains by falling HS it loses again when it lands ----
    const t3 = t;
    vz = 0;
    let stufe = -1,
      e = vx * vx;
    const oben = i => P.z1 - i * HS + RB;
    for (let i = 0; i < 48000; i++) {
      const j = Math.min(P.n - 1, Math.floor((x - P.xT) / D));
      if (x >= P.xE) break;
      vz -= G * h;
      z += vz * h;
      x += vx * h;
      dreh += (vx * h) / RB;
      if (z <= oben(j)) {
        z = oben(j);
        if (j > stufe) {
          // landed on the next one: its note
          stufe = j;
          e = 0.28 * e + 0.0706;
          vx = Math.sqrt(e);
          ev.push([t, 'ton', j, x]);
          vz = 0.36 * -vz;
        } else vz = vz < -0.12 ? -0.3 * vz : 0;
      }
      tick();
    }
    const t4 = t;
    // ---- off the last one: the bell, the pail ----
    const gl = [P.xE + 0.052, P.zE - 0.115]; // the dome's middle
    let gong = false;
    for (let i = 0; i < 4800; i++) {
      vz -= G * h;
      x += vx * h;
      z += vz * h;
      dreh += (vx * h) / RB;
      const dx = x - gl[0],
        dz = z - gl[1],
        d = Math.hypot(dx, dz);
      if (!gong && d < 0.05 + RB) {
        gong = true;
        ev.push([t, 'glocke', 0, x]);
        // it springs off the dome, to the right
        vx = 0.74;
        vz = 0.62;
      }
      if (z <= 0.05 + RB + 0.004) {
        z = 0.05 + RB + 0.004;
        ev.push([t, 'eimer', -vz, x]);
        tick();
        break;
      }
      tick();
    }
    const dauer = t;
    return {
      dt: h * JE,
      x: Float32Array.from(X),
      y: Float32Array.from(Y),
      z: Float32Array.from(Z),
      w: Float32Array.from(W),
      ev,
      dauer,
      schale: [t1, t2],
      treppe: [t3, t4],
    };
  }
  const LAUF = new Map();
  const laufVon = P => {
    if (!LAUF.has(P.n)) LAUF.set(P.n, lauf(P));
    return LAUF.get(P.n);
  };
  // where the ball is after t seconds: [x, y, z, turned by]
  function wo(L, t) {
    const u = Math.max(0, Math.min(L.x.length - 1.001, t / L.dt)),
      i = Math.floor(u),
      k = u - i,
      a = A => A[i] + (A[i + 1] - A[i]) * k;
    return [a(L.x), a(L.y), a(L.z), a(L.w)];
  }
  // the middle of the waiting ball i (0: the next one), of a ball resting in the pail
  const wartet = (P, i) => {
    const x = P.tor - RB - 0.004 - i * (2 * RB + 0.0006);
    return [x, 0, grund(P.rinnen[0], x) + RB];
  };
  const EIMER = P => [P.xE + 0.33, P.yT];
  const ruht = (P, i) => {
    const e = EIMER(P),
      a = i * 1.2566 + 0.4;
    return i < 5
      ? [e[0] + 0.062 * Math.cos(a), e[1] + 0.062 * Math.sin(a), 0.054 + RB]
      : [e[0] + 0.01, e[1] - 0.008, 0.054 + RB + 0.034];
  };
  const KUGELN = 6;
  // ---------------------------------------------------------------- the construction ----------------------------------------------------------------
  function bau(H, K, T0, o) {
    const { teil, fuss, balken, de, cm } = H,
      P = plan(o),
      { xa, xb, xF, xT, xE, yT } = P,
      L = [],
      e = 0.44, // the legs' feet
      hoch = P.H,
      y0 = 0.07, // … and heads, on both sides of the ridge
      r = 0.04,
      y = z => y0 + (e - y0) * (1 - (z - 0.06) / (hoch - 0.06));
    const riegel = (x, s, z) =>
      balken([x + s * (r + 0.025), -y(z) - 0.07, z], [x + s * (r + 0.025), y(z) + 0.07, z], [5, 7]);
    for (const [x, s] of [
      [xa, 1],
      [xb, -1],
    ]) {
      for (const v of [-1, 1])
        L.push(fuss(x, v * e, [30, 30]), teil('rund', [x, v * e, 0.06], [x, v * y0, hoch], { q: [8, 8] }));
      // a low tie, and one under every log
      L.push(riegel(x, s, 0.3));
      for (const q of P.rinnen) L.push(riegel(x, s, grund(q, x + s * (r + 0.025)) - WAND - 0.036));
    }
    L.push(balken([xa - 0.3, 0, hoch - 0.02], [xb + 0.25, 0, hoch - 0.02], [6, 10]));
    // a brace on both long sides, from leg to leg: they keep it from racking lengthwise
    const zo = grund(P.rinnen[2], xb) - WAND - 0.21;
    for (const s of [-1, 1])
      L.push(teil('strebe', [xa + r, s * y(0.42), 0.42], [xb - r, s * y(zo), zo], { q: [5, 7] }));
    // ---- the logs with their end boards ----
    const rinnen = [];
    P.rinnen.forEach((q, i) => {
      const u = Math.sign(q.x1 - q.x0),
        a = [q.x0 - (i ? 0 : u * 0.012), 0, q.z0],
        b = [q.x1, 0, q.z1];
      for (const [m, s] of [
        ['scheit', 'borke'],
        ['fun_stamm', 'holz'],
      ])
        rinnen.push({ t: 'form', art: 'rinne', m, c: a, a, b, r: R, ri: RI, s, k: i + 3 });
      const x = q.x0 - u * 0.007;
      rinnen.push({
        t: 'box',
        m: 'moebel',
        a: [x - 0.008, x + 0.008, -0.062, 0.062, q.z0 - 0.045, q.z0 + 0.075],
        g: 'y',
      });
    });
    // the gate: a rocker with two pins, it lets one ball through and holds the next
    const zt = grund(P.rinnen[0], P.tor),
      tor = [
        { t: 'box', m: 'sp:tor:fun_esche', a: [P.tor - 0.055, P.tor + 0.035, -0.012, 0.012, zt + 0.094, zt + 0.112] },
        ...[
          [0.02, 0.04],
          [-0.04, 0.062],
        ].map(([d, z]) => ({
          t: 'pipe',
          m: 'sp:tor:stahl',
          ax: 'z',
          c: [P.tor + d, 0, zt + (z + 0.098) / 2],
          len: 0.098 - z,
          r: 0.004,
          seg: 6,
          cap: true,
        })),
        { t: 'pipe', m: 'stahl', ax: 'y', c: [P.tor - 0.01, 0, zt + 0.103], len: 0.12, r: 0.004, seg: 6, cap: true },
        ...[-1, 1].map(s => ({
          t: 'box',
          m: 'moebel',
          a: [P.tor - 0.026, P.tor + 0.006, s * 0.05 - 0.007, s * 0.05 + 0.007, zt + 0.03, zt + 0.118],
          g: 'z',
        })),
        // a cord to pull it, a wooden bead at its end
        {
          t: 'form',
          art: 'schnur',
          m: 'fun_schnur',
          c: [P.tor, 0.06, zt],
          p: [
            [P.tor - 0.05, 0, zt + 0.108],
            [P.tor - 0.052, 0.05, zt + 0.112],
            [P.tor - 0.054, 0.083, zt + 0.07],
            [P.tor - 0.054, 0.086, zt - 0.24],
          ],
          r: 0.0025,
          nw: 4,
        },
        { t: 'ball', m: 'bl_rot', c: [P.tor - 0.054, 0.086, zt - 0.25], r: 0.014, det: 2 },
      ];
    const kugeln = [];
    for (let i = 0; i < KUGELN; i++)
      kugeln.push({ t: 'form', art: 'kugel', m: `sp:murmel${i}:fun_buche`, c: wartet(P, i), r: RB, k: i });
    // ---- the bowl, turned from ash, on two chocks; the chute below its hole ----
    const zs = x => P.z1 - 0.018 - ((x - xT - D / 2) * HS) / D, // upper side of the poles under the bars
      schale = [
        { t: 'form', art: 'schale', m: 'fun_esche', c: [xF, yT, P.zH], ri: RH, ra: 0.212, tan: TAN, r: 0.23 },
        ...[-1, 1].map(s => ({
          t: 'box',
          m: 'moebel',
          a: [xF + s * 0.12 - 0.02, xF + s * 0.12 + 0.02, yT - 0.13, yT + 0.13, zs(xF + s * 0.12) - 0.01, P.zH + 0.012],
          g: 'y',
        })),
        ...['borke', 'holz'].map(s => ({
          t: 'form',
          art: 'rinne',
          m: s === 'borke' ? 'scheit' : 'fun_stamm',
          a: [xF - 0.07, yT, P.z1 + 0.012 + 0.05 * (xT - xF + 0.07)],
          b: [xT - 0.004, yT, P.z1 + 0.012],
          c: [xF, yT, P.z1],
          r: 0.047,
          ri: RI,
          s,
          k: 9,
        })),
      ];
    // ---- the bars: ash, the lower the note the longer; pinned at the two points that stand still while they sound ----
    const staebe = [],
      stifte = [];
    P.noten.forEach((n, i) => {
      const l = stab(n),
        x = xT + i * D,
        z = P.z1 - i * HS;
      staebe.push({
        t: 'box',
        m: 'fun_klang',
        a: [x + 0.004, x + D - 0.01, yT - l / 2, yT + l / 2, z - 0.018, z],
        g: 'y',
      });
      for (const s of [-1, 1])
        stifte.push({
          t: 'pipe',
          m: 'fun_messing',
          ax: 'z',
          c: [x + D / 2 - 0.003, yT + s * 0.276 * l, z + 0.0012],
          len: 0.0035,
          r: 0.0055,
          seg: 6,
          cap: true,
        });
    });
    // two thin peeled poles carry them, in forked branches that stand in the ground
    const xs = xb + 0.055,
      // (a round pole of the kit: gb_spass.js peels it)
      stange = (von, bis, d) => ({ t: 'stab', m: 'scheit', von, bis, q: [d, d], rund: 9 }),
      stangen = [-1, 1].map(s =>
        stange([xs, yT + s * 0.08, zs(xs) - 0.021], [xE + 0.02, yT + s * 0.08, zs(xE + 0.02) - 0.021], 0.042)
      ),
      nG = Math.max(2, Math.round((xE - xT) / 0.95)),
      gabeln = [];
    for (let i = 0; i < nG; i++) {
      const x = xT + 0.3 + ((xE - 0.08 - xT - 0.3) * i) / (nG - 1),
        z = zs(x) - 0.042;
      for (const s of [-1, 1])
        gabeln.push({
          t: 'form',
          art: 'gabel',
          m: 'scheit',
          c: [x, yT + s * 0.1, 0.3],
          a: [x + ((i * 7 + s * 3) % 5) * 0.012 - 0.02, yT + s * (0.13 + 0.12 * z), -0.12],
          b: [x, yT + s * 0.08, z],
          r: 0.019,
          k: i * 2 + (s > 0 ? 1 : 0),
        });
    }
    // the stick across the second trestle on which the poles begin
    gabeln.push(
      stange([xb + r + 0.02, yT - 0.2, zs(xs) - 0.06], [xb + r + 0.02, y(zs(xs)) + 0.09, zs(xs) - 0.06], 0.036)
    );
    for (const s of [-1, 1])
      gabeln.push({
        t: 'form',
        art: 'bund',
        m: 'fun_schnur',
        c: [xb + r * 0.6, s * y(zs(xs) - 0.06), zs(xs) - 0.06],
        r: 0.046,
        r2: 0.022,
      });
    // ---- the bell on its stick, the zinc pail ----
    const ex = EIMER(P),
      ende = [
        { t: 'form', art: 'kuppel', m: 'sp:glocke:fun_messing', c: [xE + 0.052, yT, P.zE - 0.115], r: 0.05 },
        stange([xE + 0.052, yT, -0.1], [xE + 0.052, yT, P.zE - 0.085], 0.018),
        { t: 'form', art: 'eimer', m: 'zink', c: [ex[0], ex[1], 0.02], r: 0.15, h: 0.27 },
        // straw in it, so that nothing rattles; a flat stone below, so that it stands level
        { t: 'form', art: 'kissen', m: 'fun_stroh', c: [ex[0], ex[1], 0.024], r: 0.099, h: 0.03 },
        { t: 'box', m: 'beton', a: [ex[0] - 0.17, ex[0] + 0.17, ex[1] - 0.16, ex[1] + 0.16, -0.12, 0.02], g: null },
      ];
    return H.bau(K, T0, o, L, {
      extra: [
        { id: 'rinnen', name: 'drei halbe Stämme mit Rinne', kg: 16, lager: 'holz', p: rinnen },
        { id: 'tor', name: 'Wippe für die Kugeln', kg: 0.4, p: tor },
        { id: 'schale', name: 'gedrechselte Schale', kg: 2.2, p: schale },
        { id: 'stangen', name: 'Stangen und Astgabeln', kg: 11, lager: 'holz', p: gabeln.concat(stangen) },
        { id: 'klangstaebe', name: `${P.n} Klangstäbe`, kg: 6, lager: 'bretter', p: staebe.concat(stifte) },
        { id: 'glocke', name: 'Glocke und Zinkeimer', kg: 2.5, p: ende },
        { id: 'kugeln', name: 'sechs Holzkugeln', kg: 0.4, p: kugeln },
      ],
      cols: [
        [xT, xE + 0.1, yT - 0.2, yT + 0.2, 0, P.z1],
        [ex[0] - 0.15, ex[0] + 0.15, ex[1] - 0.15, ex[1] + 0.15, 0, 0.27],
      ],
      schritte: [
        {
          id: 'rinnen',
          titel: 'Rinnen aushöhlen und auflegen',
          was: `Drei Stämme von 11 cm mit Keilen spalten, in jede Hälfte mit dem Hohleisen eine ${de(2 * RI * 100, 0)} cm breite Rinne schlagen und glatt schleifen. Sie liegen mit ${de(M * 100)} % Gefälle auf den Riegeln, am Anfang jeder Rinne sitzt ein Prallbrett.`,
          achten: 'Eine Kugel, ganz oben losgelassen, läuft bis unten durch und springt nirgends heraus.',
          fehler: 'Zu steil auflegen. Dann ist die Kugel unten, bevor jemand hinsieht.',
          sicher: 'Mit dem Hohleisen immer vom Körper weg arbeiten, die andere Hand bleibt dahinter.',
          werkzeug: ['Spaltkeile', 'Hohleisen', 'Klüpfel', 'Schleifpapier'],
          material: ['drei halbe Lärchenstämme, 11 cm', 'Prallbretter'],
          minuten: 240,
          setzt: ['rinnen', 'tor', 'kugeln'],
        },
        {
          id: 'staebe',
          titel: 'Klangstäbe stimmen und legen',
          was: `Jeder der ${P.n} Stäbe ist ein Ton: der tiefste ${cm(stab('D4'))} cm lang, der höchste ${cm(stab('G5'))} cm. Zu tief: ein Ende kürzen. Zu hoch: in der Mitte unten etwas ausschaben. Zwei Stifte halten jeden Stab gut ein Fünftel vom Ende, dort steht das Holz beim Klingen still.`,
          achten: `Von Stab zu Stab geht es ${de(HS * 1000, 0)} mm hinunter, auf ganzer Länge gleich: Nur dann bleibt die Kugel im Takt.`,
          fehler: 'Die Stäbe fest anschrauben. Dann klopft es nur, statt zu klingen.',
          sicher: 'Astgabeln beim Einschlagen festhalten, nicht die Finger dazwischen.',
          werkzeug: ['Säge', 'Raspel', 'Stimmgerät', 'Hammer'],
          material: ['Esche oder Robinie, astfrei, 8 × 1,8 cm', 'Messingstifte', 'Astgabeln', 'zwei Stangen'],
          minuten: 40 + P.n * 9,
          setzt: ['stangen', 'schale', 'klangstaebe', 'glocke'],
        },
      ],
      phasen: {
        1: [
          'fundament',
          'Fundamente',
          'Fundament',
          'Vier kleine Fundamente für die beiden Böcke, 80 cm tief. Die Astgabeln unter den Klangstäben werden nur in die Erde geschlagen.',
        ],
        2: [
          'boecke',
          'Zwei Böcke',
          'Böcke',
          `Je zwei geschälte Stangen oben an den Firstbalken lehnen, ${de(hoch)} m hoch. Darunter vier Riegel je Bock: Drei tragen die Rinnen, deshalb stimmt ihre Höhe auf den Zentimeter. Auf beiden Seiten eine lange Strebe von Bein zu Bein.`,
        ],
        3: [
          'bahn',
          'Rinnen, Schale, Klangstäbe',
          'Bahn',
          `Drei Rinnen, eine gedrechselte Schale, ${P.n} gestimmte Stäbe, eine Glocke, ein Eimer. Das Gefälle vor dem Festschrauben mit einer Kugel prüfen, immer wieder.`,
        ],
      },
      spass: { art: 'murmelbahn', w: o.w, plan: P, start: [xa - 0.25, 0.75, 0], eimer: [ex[0], ex[1], 0.27] },
      info: { toene: P.n, sekunden: Math.round(laufVon(P).dauer) },
      hoch: hoch + 0.05,
      liste: [
        ['Halbe Lärchenstämme für die Rinnen', 3],
        ['Klangstäbe aus Esche', P.n],
        ['Messingstifte', 2 * P.n],
        ['Gedrechselte Holzschale', 1],
        ['Glocke, Zinkeimer, sechs Holzkugeln', 1, 'Satz'],
      ],
    });
  }
  // ---------------------------------------------------------------- catalogue, plan, adviser, prices ----------------------------------------------------------------
  const TYP = {
    id: 'murmelbahn',
    name: 'Murmelbahn',
    text: 'Eine Holzkugel rollt durch drei halbe Stämme, kreist in einer gedrechselten Schale und hüpft dann über gestimmte Klangstäbe, jeder ein Ton: Bach, „Jesus bleibet meine Freude“. Lässt man die nächste Kugel gleich hinterher, wird es ein Kanon. Am Ende eine Glocke und ein Eimer.',
    w: 6.7,
    d: 1.3,
    h: 2.1,
    gr: [
      ['27 Töne', 5.9, 1.3, 2],
      ['36 Töne', 6.7, 1.3, 2.1],
      ['63 Töne', 9.1, 1.3, 2.5],
    ],
    lim: { w: [5.9, 9.2], d: [1.3, 1.3], h: [2, 2.5] },
  };
  // drawn into the plan; Z: { strich, zug, kreis } of gb_spass.js
  function bild({ strich, zug, kreis }, B) {
    const P = B.spass.plan,
      { xa, xb, xF, xT, yT } = P,
      f = 0.44;
    let staebe = '';
    P.noten.forEach((n, i) => {
      const x = xT + (i + 0.5) * D,
        l = stab(n) / 2;
      staebe += zug([
        [x, yT - l],
        [x, yT + l],
      ]);
    });
    const [ex, ey] = EIMER(P);
    return (
      strich(
        zug([
          [xa, -f],
          [xa, f],
        ]) +
          zug([
            [xb, -f],
            [xb, f],
          ]),
        2
      ) +
      strich(
        zug([
          [P.rinnen[0].x0, 0],
          [xF - 0.05, 0],
        ]),
        3.4,
        'none',
        '#a9763f'
      ) +
      strich(staebe, 2, 'none', '#b9803f') +
      kreis(xF, yT, 0.23, '#d9b98a') +
      kreis(xF, yT, 0.05, '#5b4632') +
      kreis(ex, ey, 0.15, '#aab0b4')
    );
  }
  const rat = B => {
    const I = B.extra;
    return [
      [
        'tipp',
        'murmelbahn',
        `Murmelbahn: ${I.toene} Klangstäbe, eine Kugel ist ${I.sekunden} Sekunden unterwegs.`,
        'Die Stäbe klingen, solange sie trocken sind; nach einem Regen dauert es einen halben Tag, im Winter liegen sie besser im Haus. Unter Bäumen verstopfen Blätter die Rinnen. Sicherheitshinweis: Vor acht Uhr morgens hat auch Bach Ruhe.',
      ],
    ];
  };
  const PREISE = [
    ['Halbe Lärchenstämme', 14],
    ['Klangstäbe', 4.5],
    ['Messingstifte', 0.25],
    ['Gedrechselte Holzschale', 58],
    ['Glocke, Zinkeimer', 46],
  ];
  return {
    TYP,
    bild,
    rat,
    PREISE,
    plan,
    lauf,
    laufVon,
    wo,
    wartet,
    ruht,
    grund,
    bau,
    noten: LIED,
    hz,
    halb,
    stab,
    RB,
    D,
    HS,
    R,
    RI,
    KUGELN,
  };
})();
if (typeof window !== 'undefined') window.GBSPMURMEL = GBSPMURMEL;
