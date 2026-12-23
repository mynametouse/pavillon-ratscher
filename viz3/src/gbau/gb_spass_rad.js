// ===================== natur-spass 13: the water wheel with its chimes (GBSPRAD, pure) =====================
// An overshot wheel of larch under a flume; on its shaft a lantern pinion that drives a pegged drum four times slower; the pegs lift seven little
// hammers, and each falls against a copper tube: „Fuchs, du hast die Gans gestohlen“ (Ernst Anschütz, 1824 – born at Goldlauter near Suhl).
// A pond pump lifts the water again. The wheel is worked out: every bucket fills under the lip of the flume and empties on its way down, the
// weight on the falling side turns it against bearings, brake and hammers – so it hesitates, starts with a jerk and settles at its own pace.
//   plan(o)            where everything is          neu() / schritt(S, dt, q)   the wheel under q litres a second
//   hammer(walze, k)   how far the hammer k is lifted when the drum has turned so far (0 … 1), and when it last fell
//   bau(H, …), TYP, bild, rat, PREISE   as in gb_spass_murmel.js
export const GBSPRAD = (() => {
  const G = 9.81,
    TAU = 2 * Math.PI,
    N = 16, // buckets
    KRANZ = 0.14, // depth of the rim
    B = 0.28, // width of the wheel
    TRIEB = 4, // 32 cogs on 8 staves
    QN = 0.385, // l/s: a small pond pump, 1400 l an hour
    R0 = 0.62;
  // the tune: a quarter each, seven notes, once round the drum
  const LIED =
      'C D E F G G G G A F c A G - - - A F c A G - - - G F F F F E E E E D E D C E G - G F F F F E E E E D E D C - - -'.split(
        ' '
      ),
    REIHE = ['C', 'D', 'E', 'F', 'G', 'A', 'c'],
    HALB = [0, 2, 4, 5, 7, 9, 12],
    SCHRITTE = LIED.length,
    TEIL = TAU / SCHRITTE,
    // a free tube's pitch falls with the square of its length
    rohr = k => 0.42 * Math.pow(2, -HALB[k] / 24);
  // for every hammer the angles of the drum at which it falls (a little run before the first)
  const VOR = 0.1,
    FAELLT = REIHE.map(n => LIED.flatMap((q, i) => (q === n ? [i * TEIL + VOR] : [])));
  function plan(o) {
    const R = R0 * (o.h / 2.2),
      zA = R + 0.17,
      zD = zA + 0.325, // the drum's shaft: right above the wheel's
      H = Math.max(zA + 1.15, zA + R + 0.42);
    return {
      R,
      zA,
      zD,
      H,
      yA: 0.42,
      x1: -0.92, // trestle, wheel, trestle, gear, drum, trestle
      xw: -0.605,
      x2: -0.29,
      xg: -0.07,
      xd: [0.1, 0.72],
      x3: 0.91,
      zL: zA + R + 0.055, // the flume's bottom at its lip …
      yL: 0.38,
      y0: -1.2, // … and where it begins
      zO: H - 0.12, // the tubes' upper ends
      gelenk: [0.42 + 0.185, zD + 0.235],
      xk: k => 0.17 + 0.08 * k,
      trog: [-0.605 - 0.245, -0.605 + 0.245, 0.42 - R - 0.06, 0.42 + R + 0.16, 0.24],
      spiegel: 0.13,
    };
  }
  // ---------------------------------------------------------------- the wheel ----------------------------------------------------------------
  // th: turned by (the top moves to the front), w: rad/s, m[i]: litres in every bucket, voll: what one holds, weg: litres that ran out in this step
  const neu = (R = R0) => ({ R, th: 0, w: 0, m: new Float64Array(N), voll: 1.4 * R * R, weg: 0, t: 0 });
  // where the bucket i is: 0 at the top, π/2 in front, half way down
  const lage = (S, i) => (((S.th + (i * TAU) / N) % TAU) + TAU) % TAU;
  // The bucket at the angle a, seen from the side (the axle at y = z = 0): the floor, its own board in front (its outer end stands back against the
  // way it turns, so that it still holds its water below half way), the open rim, the board behind
  const VORN = 1.45, // where a board begins at the floor and ends at the rim, in sixteenths of a turn from its bucket's beginning
    HINTEN = 0.45;
  const kuebel = (R, a) => {
    const c = TAU / N,
      am = (q, w) => [q * Math.sin(w), q * Math.cos(w)],
      ri = R - KRANZ + 0.016,
      ra = R - 0.008;
    return [
      am(ri, a + (VORN - 1) * c),
      am(ri, a + (VORN - 0.5) * c),
      am(ri, a + VORN * c),
      am(ra, a + HINTEN * c),
      am(ra, a + (HINTEN - 0.5) * c),
      am(ra, a + (HINTEN - 1) * c),
    ];
  };
  // what of it lies below the height z: its area, and from where to where it reaches there
  const unter = (Q, z) => {
    let F = 0,
      l = 1e9,
      r = -1e9;
    const P = [];
    Q.forEach((q, k) => {
      const w = Q[(k + 1) % Q.length];
      if (q[1] <= z) P.push(q);
      if (q[1] <= z !== w[1] <= z) {
        const y = q[0] + ((w[0] - q[0]) * (z - q[1])) / (w[1] - q[1]);
        P.push([y, z]);
        l = Math.min(l, y);
        r = Math.max(r, y);
      }
    });
    P.forEach((q, k) => {
      const w = P[(k + 1) % P.length];
      F += q[0] * w[1] - w[0] * q[1];
    });
    return [Math.abs(F) / 2, l, r];
  };
  // it is full when the water stands at the lower end of its open side
  const lippe = Q => Math.min(Q[3][1], Q[4][1], Q[5][1]) - 0.001;
  // how many litres it holds at the angle a: none any more where its lip lies below the floor
  const FASST = new Map();
  function fasst(R, a) {
    if (!FASST.has(R))
      FASST.set(
        R,
        Float32Array.from({ length: 257 }, (_, k) => {
          const Q = kuebel(R, (k / 256) * TAU),
            z = lippe(Q);
          // (upside down the open side is below)
          return z <= Math.min(Q[0][1], Q[1][1], Q[2][1]) ? 0 : unter(Q, z)[0] * B * 1000;
        })
      );
    const T = FASST.get(R),
      u = (a / TAU) * 256,
      k = Math.min(255, Math.floor(u));
    return T[k] + (T[k + 1] - T[k]) * (u - k);
  }
  // where the water stands in the bucket i: [y from, y to, z] from the axle, null: nothing in it
  function pegel(S, i) {
    if (S.m[i] < 0.004) return null;
    const Q = kuebel(S.R, lage(S, i)),
      soll = (S.m[i] * 1e-3) / B; // the area its litres take
    let z0 = Math.min(...Q.map(q => q[1])),
      z1 = lippe(Q);
    if (z1 <= z0) return null;
    for (let k = 0; k < 16; k++) {
      const z = (z0 + z1) / 2;
      if (unter(Q, z)[0] < soll) z0 = z;
      else z1 = z;
    }
    const [, l, r] = unter(Q, z1);
    return r > l ? [l, r, z1] : null;
  }
  function schritt(S, dt, q) {
    const n = Math.max(1, Math.ceil(dt / 0.01)),
      h = dt / n,
      r = S.R - KRANZ / 2,
      // wheel and shaft 45 kg, the drum turns four times slower
      I0 = 42 * r * r;
    S.weg = 0;
    for (let k = 0; k < n; k++) {
      let zu = q * h,
        M = 0,
        I = I0;
      // under the lip: the bucket between 3° and 25° past the top; what does not go in runs on into the next one down
      let j = 0;
      for (let i = 0; i < N; i++) {
        const a = lage(S, i) - 0.05;
        if (a >= 0 && a < TAU / N) j = i;
      }
      for (let i = 0; i < 5 && zu > 1e-12; i++) {
        const b = (j + i) % N,
          p = Math.min(zu, Math.max(0, S.voll - S.m[b]));
        S.m[b] += p;
        zu -= p;
      }
      S.weg += zu;
      for (let i = 0; i < N; i++) {
        const a = lage(S, i);
        // tilting it empties: past half way down its lip sinks below the water
        const haelt = Math.min(S.voll, fasst(S.R, a));
        if (S.m[i] > haelt) {
          S.weg += S.m[i] - haelt;
          S.m[i] = haelt;
        }
        M += S.m[i] * G * r * Math.sin(a);
        I += S.m[i] * r * r;
      }
      // wooden bearings and the brake shoe: a little more to start than to keep going; air, the cogs, the hammers with the speed
      const fest = 2.5,
        los = 3.1;
      if (Math.abs(S.w) < 0.004 && Math.abs(M) < los) S.w = 0;
      else {
        const s = Math.sign(S.w || M),
          w1 = S.w + ((M - s * fest - 0.95 * S.w) / I) * h;
        S.w = S.w * w1 < 0 ? 0 : w1;
      }
      S.th += S.w * h;
      S.t += h;
    }
    return S;
  }
  // ---------------------------------------------------------------- the hammers ----------------------------------------------------------------
  const HEBT = 0.085; // rad of the drum: so long a peg pushes the tail before it slips off
  // walze: how far the drum has turned (rad); → { hub: 0 … 1 while a peg lifts it, seit: rad since the last peg let go }
  function hammer(walze, k) {
    const a = ((walze % TAU) + TAU) % TAU;
    let vor = 9,
      nach = 9;
    for (const f of FAELLT[k]) {
      const d = (((f - a) % TAU) + TAU) % TAU;
      vor = Math.min(vor, d);
      nach = Math.min(nach, TAU - d);
    }
    return { hub: vor < HEBT ? 1 - vor / HEBT : 0, seit: nach };
  }
  // ---------------------------------------------------------------- the construction ----------------------------------------------------------------
  function bau(H, K, T0, o) {
    const { teil, fuss, balken, de } = H,
      P = plan(o),
      { R, zA, zD, yA, x1, x2, x3, xw } = P,
      hoch = P.H,
      L = [],
      e = 0.46,
      r = 0.045,
      kopf = 0.03 + r,
      y = z => kopf + (e - kopf) * (1 - (z - 0.06) / (hoch - 0.06)),
      // a tie on the side s of a trestle, its upper edge at z
      riegel = (x, s, z) =>
        balken(
          [x + s * (r + 0.025), yA - y(z) - 0.07, z - 0.04],
          [x + s * (r + 0.025), yA + y(z) + 0.07, z - 0.04],
          [5, 8]
        );
    for (const x of [x1, x2, x3])
      for (const s of [-1, 1])
        L.push(
          fuss(x, yA + s * e, [30, 30]),
          teil('rund', [x, yA + s * e, 0.06], [x, yA + s * kopf, hoch], { q: [9, 9] })
        );
    L.push(balken([x1 - 0.14, yA, hoch - 0.01], [x3 + 0.14, yA, hoch - 0.01], [6, 12]));
    // what carries the two shafts, and a low tie each
    L.push(riegel(x1, 1, zA - 0.045), riegel(x2, -1, zA - 0.045), riegel(x2, 1, zD - 0.02), riegel(x3, -1, zD - 0.02));
    for (const [x, s] of [
      [x1, 1],
      [x2, 1],
      [x3, -1],
    ])
      L.push(riegel(x, s, 0.36));
    // the beam behind the wheel on which the flume lies
    const zq = P.zL - 0.052,
      yq = yA - y(zq) - r - 0.025;
    L.push(balken([x1 - 0.09, yq, zq], [x2 + 0.09, yq, zq], [5, 7]));
    // braces between the second and the third trestle, in front and behind
    for (const s of [-1, 1])
      L.push(teil('strebe', [x2 + r, yA + s * y(0.4), 0.4], [x3 - r, yA + s * y(zA + 0.12), zA + 0.12], { q: [5, 7] }));
    // ---- the wheel: two rims of short boards, a floor between them, sixteen buckets, six spokes on each side ----
    const rad = [],
      at = (q, a) => [yA + q * Math.sin(a), zA + q * Math.cos(a)],
      b2 = B / 2,
      holz = (poly, a0, a1) => rad.push({ t: 'prism', m: 'sp:rad:fun_nass', ax: 'x', a0, a1, poly });
    for (let i = 0; i < N; i++) {
      const a = (i * TAU) / N,
        c = TAU / N;
      for (const s of [-1, 1])
        holz(
          [at(R - KRANZ, a + 0.004), at(R, a + 0.003), at(R, a + c - 0.003), at(R - KRANZ, a + c - 0.004)],
          xw + s * b2 - (s > 0 ? 0 : 0.028),
          xw + s * b2 + (s > 0 ? 0.028 : 0)
        );
      // the floor board, then the bucket's own board (kuebel above)
      holz(
        [at(R - KRANZ, a), at(R - KRANZ + 0.016, a), at(R - KRANZ + 0.016, a + c), at(R - KRANZ, a + c)],
        xw - b2,
        xw + b2
      );
      const p = at(R - KRANZ + 0.012, a + c * VORN),
        q = at(R - 0.006, a + c * HINTEN),
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        n = [(-(q[1] - p[1]) / l) * 0.008, ((q[0] - p[0]) / l) * 0.008];
      holz(
        [
          [p[0] - n[0], p[1] - n[1]],
          [q[0] - n[0], q[1] - n[1]],
          [q[0] + n[0], q[1] + n[1]],
          [p[0] + n[0], p[1] + n[1]],
        ],
        xw - b2,
        xw + b2
      );
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 + 0.16,
        p = at(0.055, a),
        q = at(R - KRANZ + 0.05, a),
        n = [Math.cos(a) * 0.026, -Math.sin(a) * 0.026];
      for (const s of [-1, 1])
        holz(
          [
            [p[0] - n[0], p[1] - n[1]],
            [q[0] - n[0], q[1] - n[1]],
            [q[0] + n[0], q[1] + n[1]],
            [p[0] + n[0], p[1] + n[1]],
          ],
          xw + s * (b2 + 0.028) - (s > 0 ? 0 : 0.032),
          xw + s * (b2 + 0.028) + (s > 0 ? 0.032 : 0)
        );
    }
    const rohrX = (m, x0, xe, yy, zz, ra, seg = 14) => ({
      t: 'pipe',
      m,
      ax: 'x',
      c: [(x0 + xe) / 2, yy, zz],
      len: xe - x0,
      r: ra,
      seg,
      cap: true,
    });
    // the shaft with its iron rings, at its end the lantern pinion: eight staves between two discs
    rad.push(Object.assign(rohrX('sp:rad:scheit', x1 - 0.1, P.xg + 0.1, yA, zA, 0.045), { gerade: true }));
    for (const x of [x1 + 0.07, x2 - 0.07, x1 - 0.085])
      rad.push(rohrX('sp:rad:stahl', x - 0.012, x + 0.012, yA, zA, 0.0475));
    for (const x of [-0.055, 0.055])
      rad.push(rohrX('sp:rad:fun_esche', P.xg + x - 0.011, P.xg + x + 0.011, yA, zA, 0.086, 20));
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      rad.push(
        rohrX(
          'sp:rad:fun_esche',
          P.xg - 0.05,
          P.xg + 0.05,
          yA + 0.065 * Math.sin(a),
          zA + 0.065 * Math.cos(a),
          0.0095,
          7
        )
      );
    }
    // ---- the drum: a cog wheel with thirty-two pegs, staves, a steel pin for every note ----
    const walze = [rohrX('sp:walze:stahl', x2 - 0.06, x3 + 0.06, yA, zD, 0.02, 10)],
      aw = (q, a) => [yA + q * Math.cos(a), zD + q * Math.sin(a)],
      esche = (poly, a0, a1) => walze.push({ t: 'prism', m: 'sp:walze:fun_esche', ax: 'x', a0, a1, poly });
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      esche(
        [aw(0.165, a + 0.006), aw(0.236, a + 0.004), aw(0.236, a + TAU / 8 - 0.004), aw(0.165, a + TAU / 8 - 0.006)],
        P.xg - 0.02,
        P.xg + 0.02
      );
    }
    for (const a of [0.3, 0.3 + Math.PI / 2]) {
      const c = Math.cos(a),
        s = Math.sin(a);
      esche(
        [
          [-0.18, -0.022],
          [0.18, -0.022],
          [0.18, 0.022],
          [-0.18, 0.022],
        ].map(([u, v]) => [yA + u * c - v * s, zD + u * s + v * c]),
        P.xg - 0.016,
        P.xg + 0.016
      );
    }
    for (let i = 0; i < 32; i++) {
      const a = ((i + 0.5) * TAU) / 32,
        p = aw(0.225, a),
        q = aw(0.284, a);
      walze.push({
        t: 'stab',
        m: 'sp:walze:fun_klang',
        von: [P.xg, p[0], p[1]],
        bis: [P.xg, q[0], q[1]],
        q: [0.019, 0.019],
        rund: 6,
      });
    }
    const nd = 14;
    for (let i = 0; i < nd; i++) {
      const a = (i * TAU) / nd,
        c = TAU / nd;
      esche([aw(0.15, a), aw(0.182, a), aw(0.182, a + c), aw(0.15, a + c)], P.xd[0], P.xd[1]);
    }
    for (const x of [P.xd[0] + 0.006, P.xd[1] - 0.03])
      walze.push(rohrX('sp:walze:fun_esche', x, x + 0.024, yA, zD, 0.152, 18));
    // (the pin that lets go at the drum's angle f stands at SLIP − f)
    LIED.forEach((n, i) => {
      const k = REIHE.indexOf(n);
      if (k < 0) return;
      const a = SLIP - i * TEIL - VOR,
        p = aw(0.176, a),
        q = aw(0.201, a);
      walze.push({
        t: 'stab',
        m: 'sp:walze:fun_messing',
        von: [P.xk(k), p[0], p[1]],
        bis: [P.xk(k), q[0], q[1]],
        q: [0.007, 0.007],
        rund: 5,
      });
    });
    // ---- the hammers on their rod: a tail towards the drum, an arm up to the tube, a head of beech ----
    const [gy, gz] = P.gelenk,
      hammerT = [],
      rohre = [],
      schnuere = [],
      sp = aw(0.193, SLIP);
    REIHE.forEach((n, k) => {
      const x = P.xk(k),
        kopfY = yA + 0.0115 + 0.024,
        kopfZ = zD + 0.485,
        arm = (a, b, d) =>
          hammerT.push({
            t: 'stab',
            m: 'sp:hammer:fun_esche',
            von: [x, a[0], a[1]],
            bis: [x, b[0], b[1]],
            q: [0.013, d],
            n: null,
          });
      arm([gy, gz], [kopfY + 0.012, kopfZ], 0.018);
      arm([gy + 0.012, gz + 0.012], [sp[0], sp[1] + 0.004], 0.016);
      hammerT.push({
        t: 'pipe',
        m: 'sp:hammer:fun_esche',
        ax: 'y',
        c: [x, kopfY, kopfZ],
        len: 0.048,
        r: 0.0155,
        seg: 10,
        cap: true,
      });
      const l = rohr(k);
      rohre.push({
        t: 'pipe',
        m: 'sp:rohre:fun_kupfer',
        ax: 'z',
        c: [x, yA, P.zO - l / 2],
        len: l,
        r: 0.0115,
        seg: 12,
      });
      for (const s of [-1, 1])
        schnuere.push({
          t: 'stab',
          m: 'fun_schnur',
          von: [x + s * 0.011, yA, P.zO - 0.03],
          bis: [x + s * 0.004, yA, hoch - 0.065],
          q: [0.003, 0.003],
          rund: 4,
        });
    });
    schnuere.push(rohrX('stahl', x2 - 0.03, x3 + 0.03, gy, gz, 0.006, 8));
    // ---- the flume, its trestle at the back, the pipe with its tap, the trough ----
    const lief = 0.035,
      zF = yy => P.zL + (P.yL - yy) * lief,
      rinne = [],
      brett = (x, z, q, n) =>
        rinne.push({
          t: 'stab',
          m: 'moebel',
          von: [xw + x, P.y0, zF(P.y0) + z],
          bis: [xw + x, P.yL, zF(P.yL) + z],
          q,
          n,
        });
    brett(0, -0.01, [0.24, 0.02], [0, lief, 1]);
    for (const s of [-1, 1]) brett(s * 0.109, 0.05, [0.022, 0.12], [0, lief, 1]);
    rinne.push({
      t: 'box',
      m: 'moebel',
      a: [xw - 0.12, xw + 0.12, P.y0 - 0.02, P.y0, zF(P.y0) - 0.02, zF(P.y0) + 0.11],
      g: 'x',
    });
    // two crossed poles hold its end
    const yb = P.y0 + 0.22,
      zb = zF(yb) - 0.055,
      kreuz = [-1, 1].map(s => ({
        t: 'stab',
        m: 'scheit',
        von: [xw - s * 0.47, yb + s * 0.036, -0.18],
        bis: [xw + s * 0.17, yb + s * 0.036, zb + 0.3],
        q: [0.068, 0.068],
        rund: 9,
      }));
    kreuz.push({ t: 'form', art: 'bund', m: 'fun_schnur', c: [xw, yb, zb - 0.13], r: 0.072, quer: true });
    const yr = P.y0 - 0.1,
      zr = zF(P.y0) + 0.27,
      zh = 1.08,
      kupfer = pts => ({ t: 'form', art: 'rohr', m: 'fun_kupfer', c: [xw, yr, 0.6], p: pts, r: 0.0125 }),
      leitung = [
        kupfer([
          [xw - 0.3, P.trog[2] + 0.2, 0.05],
          [xw - 0.3, P.trog[2] - 0.12, 0.05],
          [xw - 0.3, yr + 0.06, 0.05],
          [xw - 0.27, yr, 0.05],
          [xw - 0.06, yr, 0.055],
          [xw - 0.008, yr, 0.07],
          [xw, yr, 0.12],
          [xw, yr, zr - 0.06],
          [xw, yr + 0.02, zr - 0.012],
          [xw, yr + 0.07, zr],
          [xw, yr + 0.15, zr - 0.006],
          [xw, yr + 0.185, zr - 0.04],
        ]),
        { t: 'pipe', m: 'fun_messing', ax: 'z', c: [xw, yr, zh], len: 0.07, r: 0.021, seg: 10, cap: true },
        { t: 'pipe', m: 'fun_messing', ax: 'y', c: [xw, yr - 0.03, zh], len: 0.05, r: 0.011, seg: 8, cap: true },
        {
          t: 'box',
          m: 'sp:hahn:bl_rot',
          a: [xw - 0.012, xw + 0.1, yr - 0.062, yr - 0.052, zh - 0.011, zh + 0.011],
          g: 'x',
        },
      ];
    const [t0, t1, u0, u1, th] = P.trog,
      trog = [
        { t: 'box', m: 'moebel', a: [t0, t1, u0, u1, 0, 0.03], g: 'y' },
        ...[-1, 1].flatMap(s => [
          {
            t: 'box',
            m: 'moebel',
            a: s > 0 ? [t1 - 0.028, t1, u0, u1, 0.03, th] : [t0, t0 + 0.028, u0, u1, 0.03, th],
            g: 'y',
          },
          {
            t: 'box',
            m: 'moebel',
            a:
              s > 0
                ? [t0 + 0.028, t1 - 0.028, u1 - 0.028, u1, 0.03, th]
                : [t0 + 0.028, t1 - 0.028, u0, u0 + 0.028, 0.03, th],
            g: 'x',
          },
        ]),
        {
          t: 'box',
          m: 'wasser',
          a: [t0 + 0.028, t1 - 0.028, u0 + 0.028, u1 - 0.028, P.spiegel - 0.02, P.spiegel],
          g: 'y',
        },
      ];
    // ---- the water while it runs (gg/gg_spass_rad.js shows and hides it): in the flume, over its lip, out of the pipe ----
    const nass = [
      {
        t: 'form',
        art: 'lauf',
        m: 'sp:lauf:w_bach',
        c: [xw, 0, P.zL],
        b: 0.19,
        y0: P.y0,
        y1: P.yL,
        z0: zF(P.y0) + 0.035,
        z1: P.zL + 0.028,
      },
      {
        t: 'form',
        art: 'fall',
        m: 'sp:fall:fun_strahl',
        c: [xw, P.yL, P.zL + 0.028],
        b: 0.185,
        v: 0.62,
        tief: 0.155,
      },
      {
        t: 'form',
        art: 'rohr',
        m: 'sp:strahl:fun_strahl',
        c: [xw, yr, zr],
        p: [
          [xw, yr + 0.187, zr - 0.045],
          [xw, yr + 0.196, zr - 0.1],
          [xw, yr + 0.202, zF(P.y0) + 0.03],
        ],
        r: 0.0105,
      },
    ];
    return H.bau(K, T0, o, L, {
      extra: [
        { id: 'trog', name: 'Trog aus Lärchenbohlen', kg: 24, lager: 'bretter', p: trog },
        { id: 'rad', name: `Wasserrad, ${de(2 * R, 2)} m`, kg: 45, lager: 'holz', p: rad },
        { id: 'walze', name: 'Stiftwalze mit Kammrad', kg: 13, lager: 'holz', p: walze },
        { id: 'rinne', name: 'Rinne mit Kreuzbock', kg: 14, lager: 'bretter', p: rinne.concat(kreuz) },
        { id: 'rohre', name: 'sieben Kupferrohre mit Hämmern', kg: 4, p: rohre.concat(schnuere, hammerT) },
        { id: 'leitung', name: 'Steigrohr mit Hahn', kg: 3, p: leitung.concat(nass) },
      ],
      cols: [
        [t0, t1, u0, u1, 0, th],
        [xw - b2 - 0.05, xw + b2 + 0.05, yA - R * 0.8, yA + R * 0.8, 0, zA + R],
        [x2, x3, yA - 0.2, yA + 0.2, zA - 0.2, zD + 0.2],
      ],
      schritte: [
        {
          id: 'rad',
          titel: 'Trog stellen, Rad einhängen',
          was: `Das Rad auf dem Boden bauen: zwei Kränze aus je 16 Brettstücken, dazwischen Boden und 16 Schaufeln. Dann zu dritt mit der Welle auf die Riegel heben. Der Trog darunter bekommt innen Teichfolie, das Wasser steht drei Finger unter dem Rad.`,
          achten:
            'Das Rad läuft frei, wenn man es anstößt, und bleibt jedes Mal woanders stehen: Dann ist es ausgewuchtet.',
          fehler: 'Trockenes Holz press einbauen. Nass quillt es und klemmt, zwei Millimeter Luft genügen.',
          sicher: 'Beim Einheben greift niemand zwischen die Speichen.',
          werkzeug: ['Stichsäge', 'Akkuschrauber', 'Zirkel aus einer Leiste', 'Raspel'],
          material: ['Lärchenbretter 28 mm', 'Rundholz 9 cm für die Welle', 'Eisenringe', 'Teichfolie'],
          leute: 3,
          minuten: 480,
          setzt: ['trog', 'rad'],
        },
        {
          id: 'walze',
          titel: 'Walze stiften, Hämmer und Rohre',
          was: `Die Walze ist eine Notenrolle: Einmal herum sind ${SCHRITTE} Schläge, für jeden Ton sitzt ein Stift. Das Kammrad mit 32 Zapfen greift in acht Stäbe auf der Radwelle, so dreht sich die Walze viermal langsamer. Kupferrohr 22 mm auf Länge sägen: 42 cm klingen als tiefes C, 30 cm eine Oktave höher.`,
          achten: 'Jeder Hammer fällt frei zurück und berührt das Rohr nur einen Augenblick.',
          fehler:
            'Die Rohre am Ende aufhängen. Gut ein Fünftel vom Ende steht das Kupfer still, dort gehört die Schnur hin.',
          sicher: 'Sägekanten am Kupferrohr entgraten, sie sind scharf.',
          werkzeug: ['Rohrabschneider', 'Bohrer 7 mm', 'Winkelmesser', 'Feile'],
          material: ['Kupferrohr 22 mm, 3 m', 'Messingstifte', 'Eschenleisten', 'Stahlwelle 40 mm'],
          minuten: 420,
          setzt: ['walze', 'rohre'],
        },
        {
          id: 'wasser',
          titel: 'Rinne auflegen, Pumpe anschließen',
          was: `Die Rinne liegt vorn auf dem Querbalken und hinten im Kreuzbock, ${de(lief * 100, 1)} cm Gefälle je Meter. Eine Teichpumpe im Trog drückt das Wasser durch das Steigrohr hinauf: 25 Liter in der Minute reichen.`,
          achten: 'Das Wasser trifft kurz hinter dem Scheitel in die Schaufeln. Davor würde es das Rad bremsen.',
          fehler: 'Den Hahn gleich ganz öffnen, bevor das Holz gequollen ist. Einen Tag lang tropft jede Fuge.',
          sicher: 'Pumpe nur an einer Steckdose mit FI-Schutzschalter.',
          werkzeug: ['Wasserwaage', 'Rohrzange', 'Löschwasserkanne'],
          material: ['Teichpumpe 1500 l/h', 'Kupferrohr 22 mm, 4 m', 'Kugelhahn', 'Rinnenbretter'],
          minuten: 150,
          setzt: ['rinne', 'leitung'],
        },
      ],
      phasen: {
        1: [
          'fundament',
          'Fundamente',
          'Fundament',
          'Sechs Fundamente, 80 cm tief: Ein Wasserrad rüttelt nicht viel, aber es rüttelt immer. Alle Oberkanten auf einer Höhe.',
        ],
        2: [
          'boecke',
          'Drei Böcke',
          'Böcke',
          `Je zwei geschälte Stangen an den Firstbalken lehnen, ${de(hoch)} m hoch. Auf den Riegeln laufen zwei Wellen: unten die des Rades, 32 cm darüber die der Walze. Dieser Abstand muss auf den Millimeter stimmen.`,
        ],
        3: [
          'werk',
          'Rad, Walze, Rinne',
          'Werk',
          'Trog, Wasserrad, Stiftwalze, sieben Hämmer, sieben Kupferrohre, Rinne und Pumpe. Zuerst ohne Wasser von Hand drehen und zuhören.',
        ],
      },
      spass: { art: 'glockenrad', h: o.h, plan: P, hahn: [xw, yr, zh] },
      info: { toene: REIHE.length, d: Math.round(200 * R) / 100, liter: Math.round((QN * 3600) / 50) * 50 },
      hoch: hoch + 0.05,
      liste: [
        ['Lärchenbretter für Rad, Rinne und Trog', Math.round(26 * R * 2) / 2, 'm²'],
        ['Stahlwelle, Eisenringe, Lager', 1, 'Satz'],
        ['Kupferrohr 22 mm', 7, 'm'],
        ['Messingstifte für die Walze', FAELLT.reduce((s, f) => s + f.length, 0)],
        ['Teichpumpe 1500 l/h, 25 Watt', 1],
        ['Kugelhahn und Verschraubungen', 1, 'Satz'],
      ],
    });
  }
  // where on the drum a pin slips off the hammer's tail (from the front, upwards)
  const SLIP = 0.907;
  // ---------------------------------------------------------------- catalogue, plan, adviser, prices ----------------------------------------------------------------
  const TYP = {
    id: 'glockenrad',
    name: 'Glockenrad',
    text: 'Ein Wasserrad, das Musik macht: Wasser läuft aus der Rinne in die Schaufeln, ein hölzernes Zahnrad dreht die Stiftwalze, sieben kleine Hämmer schlagen auf Kupferrohre. Gespielt wird „Fuchs, du hast die Gans gestohlen“, solange der Hahn offen ist.',
    w: 2.4,
    d: 2.7,
    h: 2.2,
    gr: [
      ['klein', 2.4, 2.6, 2],
      ['mittel', 2.4, 2.7, 2.2],
      ['groß', 2.4, 2.9, 2.5],
    ],
    lim: { w: [2.4, 2.4], d: [2.6, 3], h: [2, 2.6] },
  };
  function bild({ strich, zug, kreis }, B) {
    const P = B.spass.plan,
      { x1, x2, x3, xw, yA, R } = P,
      f = 0.46,
      eck = (x0, xe, y0, ye) =>
        zug(
          [
            [x0, y0],
            [xe, y0],
            [xe, ye],
            [x0, ye],
          ],
          true
        );
    let stab = '';
    for (let i = -4; i <= 4; i++) {
      const yy = yA + R * Math.sin(i * 0.36);
      stab += zug([
        [xw - B0, yy],
        [xw + B0, yy],
      ]);
    }
    let rohre = '';
    REIHE.forEach((_, k) => (rohre += kreis(P.xk(k), yA + 0.1, 0.03, '#c07a4c')));
    return (
      strich(eck(...P.trog.slice(0, 4)), 1, '#8fb0bd') +
      strich(eck(xw - 0.12, xw + 0.12, P.y0, P.yL), 1, '#9cc3d2') +
      [x1, x2, x3]
        .map(x =>
          strich(
            zug([
              [x, yA - f],
              [x, yA + f],
            ]),
            2
          )
        )
        .join('') +
      strich(eck(xw - B0, xw + B0, yA - R, yA + R), 1.2, '#a9763f') +
      strich(stab, 1) +
      strich(eck(P.xd[0], P.xd[1], yA - 0.18, yA + 0.18), 1, '#d9b98a') +
      strich(eck(P.xg - 0.03, P.xg + 0.03, yA - 0.28, yA + 0.28), 1, '#c8a06a') +
      rohre
    );
  }
  const B0 = B / 2 + 0.03;
  const rat = (B, x = {}) => {
    const I = B.extra;
    return [
      [
        'tipp',
        'glockenrad',
        `Glockenrad: ein Rad von ${I.d.toFixed(2).replace('.', ',')} m, das eine Teichpumpe mit ${I.liter} Litern in der Stunde antreibt.`,
        `${x.bach ? 'Vom Bach darf man das Wasser nicht einfach abzweigen, das erlaubt nur die untere Wasserbehörde; im Kreis gepumpt braucht es niemanden zu fragen. ' : 'Das Wasser läuft im Kreis, an heißen Tagen zehn Liter nachfüllen. '}Vor dem ersten Frost ablassen und die Schaufeln trocknen lassen. Sicherheitshinweis: Hahn zu, bevor die Nachbarn die zweite Strophe können.`,
      ],
    ];
  };
  const PREISE = [
    ['Lärchenbretter für Rad', 34],
    ['Stahlwelle, Eisenringe', 48],
    ['Kupferrohr 22 mm', 11],
    ['Messingstifte für die Walze', 0.25],
    ['Teichpumpe', 65],
    ['Kugelhahn', 28],
  ];
  return {
    TYP,
    bild,
    rat,
    PREISE,
    plan,
    neu,
    lage,
    pegel,
    fasst,
    schritt,
    hammer,
    bau,
    rohr,
    LIED,
    REIHE,
    HALB,
    FAELLT,
    SCHRITTE,
    TEIL,
    TRIEB,
    VOR,
    HEBT,
    SLIP,
    QN,
    N,
    KRANZ,
    B,
  };
})();
if (typeof window !== 'undefined') window.GBSPRAD = GBSPRAD;
