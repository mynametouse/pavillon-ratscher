// ===================== natur-spass 1: the physics of what is fun (GBSPREIN, pure, imports nothing) =====================
// Falko, 22.12.2026: „lustige Features, verrückte Sachen, die gebaut werden können“ – funny because one can really use them. So they follow
// the laws the real ones follow; what is drawn (gg/gg_spass*.js) only plays what is worked out here, and the unit tests hold it against
// numbers worked out by hand. Metres, seconds, kilograms, newtons; angles in radians; x runs forward, z up.
//   SEIL     a steel rope between two points and the trolley on it: both halves together keep the rope's length, so the trolley runs on an
//            ellipse round the two ends (elastic rope: a little lower under the load) – seil(o) → { z(x), zug(x), leer(x), … }
//   FAHRT    the ride: gravity along that way, bearings, air, a spring at the end; the seat swings below the trolley
//   BLIDE    a trebuchet with a hinged counterweight and a sling: three angles, worked out in milliseconds, the ball first dragged along
//            its trough, then swung round; the sling slips off its nail at a given angle
//   FLUG     what flies: gravity and the drag of the air
//   SCHAUKEL a swing: the pendulum of any amplitude; leaning into the movement lifts it, against it brakes
export const GBSPREIN = (() => {
  const G = 9.81,
    LUFT = 1.2; // kg/m³
  const klemm = (v, a, b) => Math.max(a, Math.min(b, v));
  // ---------------------------------------------------------------- the rope ----------------------------------------------------------------
  // l: distance of the ends on the level (m), za, zb: their heights, d: diameter (mm), m: what hangs on it when it is laid out (kg), f: how deep
  // it then hangs in the middle, as a share of l.
  // A rope of steel wire: 0,4 · d² mm² of metal, 100 kN/mm² (it stretches more than a solid bar), 0,0038 · d² kg per metre.
  function seil({ l, za, zb, d = 12, m = 85, f = 0.05 }) {
    const dh = zb - za,
      EA = 0.4 * d * d * 100e3,
      q = 0.0038 * d * d * G,
      sehne = Math.hypot(l, dh),
      gerade = x => za + (dh * x) / l;
    // the pull when a weight P hangs at x and z: the ends pull along the two halves, their upward shares carry it. The trolley is free to
    // roll, so the pull is the same in both halves; what is left over drives it along
    const zugBei = (x, z, P) => {
      const a = Math.hypot(x, za - z) || 1e-6,
        b = Math.hypot(l - x, zb - z) || 1e-6,
        s = (za - z) / a + (zb - z) / b;
      return P / Math.max(1e-4, s);
    };
    // laid out for its load in the middle …
    const zm = gerade(l / 2) - f * l,
      Tm = zugBei(l / 2, zm, m * G),
      lang0 = (Math.hypot(l / 2, za - zm) + Math.hypot(l / 2, zb - zm)) / (1 + Tm / EA);
    // … it is this long without any pull. Where the trolley hangs at x under the weight P: both halves are as long as the stretched rope
    function lage(x, P = m * G) {
      x = klemm(x, 0.02, l - 0.02);
      let lo = 0,
        hi = l; // how deep under the straight line
      for (let i = 0; i < 46; i++) {
        const t = (lo + hi) / 2,
          z = gerade(x) - t,
          L = Math.hypot(x, za - z) + Math.hypot(l - x, zb - z),
          T = zugBei(x, z, P);
        // too short for this depth: the rope would have to be longer than it is under its pull
        if (L > lang0 * (1 + T / EA)) hi = t;
        else lo = t;
      }
      const z = gerade(x) - (lo + hi) / 2;
      return { z, T: zugBei(x, z, P) };
    }
    // without a load it hangs in a parabola of its own weight: 8 f² / 3 l longer than the straight line
    const f0 = Math.sqrt(Math.max(0, lang0 - sehne) * 0.375 * l * (sehne / l)),
      leer = x => gerade(x) - (4 * f0 * x * (l - x)) / (l * l);
    // the way as a table: fine enough for 2 mm
    const N = Math.max(60, Math.round(l * 8)),
      Z = new Float64Array(N + 1),
      T = new Float64Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const e = lage((l * i) / N);
      Z[i] = e.z;
      T[i] = e.T;
    }
    const aus = (A, x) => {
      const u = klemm((x / l) * N, 0, N - 1e-9),
        i = Math.floor(u);
      return A[i] + (A[i + 1] - A[i]) * (u - i);
    };
    return {
      l,
      za,
      zb,
      d,
      f0,
      lang: lang0,
      gerade,
      leer,
      lage,
      z: x => aus(Z, x),
      zug: x => aus(T, x),
      // the slope of the way (rise per metre), over 20 cm
      steig: x => {
        const a = klemm(x - 0.1, 0, l - 0.2);
        return (aus(Z, a + 0.2) - aus(Z, a)) / 0.2;
      },
      // the shape of the rope while the trolley is at x0: two halves, each hanging a finger's breadth through under its own weight
      form(x, x0) {
        const z0 = aus(Z, x0),
          H = Math.max(300, aus(T, x0));
        return x < x0
          ? za + ((z0 - za) * x) / Math.max(0.01, x0) - (q * x * (x0 - x)) / (2 * H)
          : z0 + ((zb - z0) * (x - x0)) / Math.max(0.01, l - x0) - (q * (x - x0) * (l - x)) / (2 * H);
      },
      // the greatest pull of the rope on its ends (N), and the lowest point of the way
      get zugMax() {
        return Math.max(...T);
      },
      get tief() {
        let k = 0;
        for (let i = 1; i <= N; i++) if (Z[i] < Z[k]) k = i;
        return { x: (l * k) / N, z: Z[k] };
      },
    };
  }
  // ---------------------------------------------------------------- the ride ----------------------------------------------------------------
  // S: the rope; o: m rider and seat (kg), lager: the bearings (a share of the weight), cw: the air's grip (m²), von: where one starts,
  // bremse: so far before the end the coil of the brake begins, l: how far below the rope the seat hangs
  const FAHRT = { m: 85, lager: 0.022, cw: 0.5, von: 0.9, bremse: 4.3, haengt: 1.75 };
  function fahrt(S, o = {}) {
    const e = Object.assign({}, FAHRT, o);
    return { S, e, x: e.von, v: 0, a: 0, phi: 0, w: 0, t: 0, weit: e.von, vmax: 0, ruhe: 0, bremst: false };
  }
  // one step of the ride; stoss: a push along the way (m/s², one pushes off with the feet)
  function fahre(F, dt, stoss = 0) {
    const { S, e } = F,
      n = Math.max(1, Math.ceil(dt / 0.005)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      const s = S.steig(F.x),
        c = 1 / Math.sqrt(1 + s * s); // cosine of the slope
      let a = -G * s * c + stoss - (LUFT * e.cw * F.v * Math.abs(F.v)) / (2 * e.m);
      // the brake: a long coil on the rope before the end (and a short stop at the start), it gives way and swallows
      const k0 = S.l - e.bremse;
      F.bremst = F.x > k0;
      if (F.x > k0) a -= (F.x - k0) * 1.9 + F.v * 1.4;
      if (F.x < 0.6) a += (0.6 - F.x) * 60 - F.v * 6;
      const halt = e.lager * G * c;
      // the bearings hold it where it would hardly roll
      if (Math.abs(F.v) < 0.03 && Math.abs(a) < halt) {
        F.v = 0;
        a = 0;
      } else {
        const v1 = F.v + (a - Math.sign(F.v || a) * halt) * h;
        if (F.v * v1 < 0 && Math.abs(a) < halt) F.v = 0;
        else F.v = v1;
      }
      F.a = a * c;
      F.x = klemm(F.x + F.v * c * h, 0.1, S.l - 0.3);
      // the seat below the trolley: a pendulum whose hook is pulled along
      const l = e.haengt * 0.82; // from the hook to the middle of the weight
      F.w += (-(G / l) * Math.sin(F.phi) - (F.a / l) * Math.cos(F.phi) - 0.55 * F.w) * h;
      F.phi = klemm(F.phi + F.w * h, -1.1, 1.1);
      F.t += h;
      F.vmax = Math.max(F.vmax, Math.abs(F.v));
      F.weit = Math.max(F.weit, F.x);
      F.ruhe = Math.abs(F.v) < 0.04 ? F.ruhe + h : 0;
    }
    return F;
  }
  // ---------------------------------------------------------------- the trebuchet ----------------------------------------------------------------
  // o: lang (axle to the tip, m), kurz (axle to the counterweight), achse (its height), schlinge (the sling), haengt (the counterweight below its
  //    bolt), mg (counterweight, kg), mk (the ball), ma (the arm's own weight), am (its middle, from the axle to the tip), boden (height of the ball
  //    in the trough), los: at which angle between arm and sling it slips off (rad, 0 = one straight line)
  const BLIDE = {
    lang: 2.35,
    kurz: 0.55,
    achse: 1.75,
    schlinge: 1.75,
    haengt: 0.42,
    mg: 90,
    mk: 2,
    ma: 14,
    am: 0.75,
    boden: 0.1,
    los: 0.5,
    reib: 0.02,
  };
  // the arm cocked: its tip down at the back, a hand's breadth over the trough
  const gespannt = o => Math.PI + Math.asin(klemm((o.achse - o.boden - 0.1) / o.lang, -0.98, 0.98));
  // solve A·x = b (n small, with pivoting)
  function loese(A, b) {
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      if (p !== i) {
        [A[i], A[p]] = [A[p], A[i]];
        [b[i], b[p]] = [b[p], b[i]];
      }
      const d = A[i][i] || 1e-12;
      for (let j = i + 1; j < n; j++) {
        const f = A[j][i] / d;
        if (!f) continue;
        for (let k = i; k < n; k++) A[j][k] -= f * A[i][k];
        b[j] -= f * b[i];
      }
    }
    for (let i = n - 1; i >= 0; i--) {
      for (let k = i + 1; k < n; k++) b[i] -= A[i][k] * b[k];
      b[i] /= A[i][i] || 1e-12;
    }
    return b;
  }
  // the accelerations of the three angles (a: arm, b: sling, c: counterweight – each a direction from +x), auf: the ball lies in its trough
  function kraefte(o, q, m, auf) {
    const [a, b, c, da, db, dc] = q,
      M = o.mg,
      Ia = o.ma * (o.am * o.am + (o.lang + o.kurz) ** 2 / 12),
      k = m * o.lang * o.schlinge,
      K = M * o.kurz * o.haengt,
      ab = a - b,
      ac = a - c,
      A = [
        [
          Ia + m * o.lang * o.lang + M * o.kurz * o.kurz + 0.02 * M,
          k * Math.cos(ab),
          -K * Math.cos(ac),
          o.lang * Math.cos(a),
        ],
        [k * Math.cos(ab), m * o.schlinge * o.schlinge + 0.01, 0, o.schlinge * Math.cos(b)],
        [-K * Math.cos(ac), 0, M * o.haengt * o.haengt + 0.02 * M, 0],
        [o.lang * Math.cos(a), o.schlinge * Math.cos(b), 0, 0],
      ],
      r = [
        -G * Math.cos(a) * (o.ma * o.am + m * o.lang - M * o.kurz) -
          k * Math.sin(ab) * db * db +
          K * Math.sin(ac) * dc * dc -
          (auf === null ? 0.95 * (Ia + M * o.kurz * o.kurz) : o.reib * M) * da,
        -m * G * o.schlinge * Math.cos(b) + k * Math.sin(ab) * da * da - (auf === null ? 1.1 * db : 0),
        -M * G * o.haengt * Math.cos(c) -
          K * Math.sin(ac) * da * da -
          (auf === null ? 1.1 * M * o.haengt * o.haengt : 0.5) * dc,
      ];
    if (!auf) return { dd: loese([A[0].slice(0, 3), A[1].slice(0, 3), A[2].slice(0, 3)], r), N: 0 };
    // the trough holds the ball at its height: the force it needs for that is the fourth unknown
    r.push(o.lang * Math.sin(a) * da * da + o.schlinge * Math.sin(b) * db * db);
    const x = loese(A, r);
    return { dd: x.slice(0, 3), N: -x[3] };
  }
  const spitze = (o, a) => [o.lang * Math.cos(a), o.achse + o.lang * Math.sin(a)],
    kugel = (o, q) => {
      const t = spitze(o, q[0]);
      return [t[0] + o.schlinge * Math.cos(q[1]), t[1] + o.schlinge * Math.sin(q[1])];
    };
  const tempo = (o, q) => [
    -o.lang * Math.sin(q[0]) * q[3] - o.schlinge * Math.sin(q[1]) * q[4],
    o.lang * Math.cos(q[0]) * q[3] + o.schlinge * Math.cos(q[1]) * q[4],
  ];
  const ruhe = o => {
    const a = gespannt(o),
      t = spitze(o, a);
    return [a, -Math.asin(klemm((t[1] - o.boden) / o.schlinge, -1, 1)), -Math.PI / 2, 0, 0, 0];
  };
  function schritt(o, q, h, m, auf) {
    const f = p => {
        const { dd, N } = kraefte(o, p, m, auf);
        return { d: [p[3], p[4], p[5], dd[0], dd[1], dd[2]], N };
      },
      plus = (d, k) => q.map((v, i) => v + d[i] * k),
      k1 = f(q),
      k2 = f(plus(k1.d, h / 2)),
      k3 = f(plus(k2.d, h / 2)),
      k4 = f(plus(k3.d, h));
    return {
      q: q.map((v, i) => v + (h / 6) * (k1.d[i] + 2 * k2.d[i] + 2 * k3.d[i] + k4.d[i])),
      N: k1.N,
    };
  }
  // until it lets go: { bilder: [[t, a, b, c] …] every 1/120 s, los: { t, p: [x, z], v: [vx, vz], winkel, v0 }, q: how it stands then }
  function wurf(o) {
    let q = ruhe(o),
      auf = true,
      t = 0;
    const h = 0.001,
      bilder = [[0, q[0], q[1], q[2]]],
      ab = zu => {
        const v = zu ? [0, 0] : tempo(o, q);
        return {
          bilder,
          q,
          los: { t, p: kugel(o, q), v, winkel: Math.atan2(v[1], v[0]), v0: Math.hypot(v[0], v[1]), zu },
        };
      };
    for (let n = 1; t < 5; n++) {
      const s = schritt(o, q, h, o.mk, auf);
      if (auf && s.N <= 0) {
        auf = false;
        continue;
      }
      q = s.q;
      t += h;
      if (n % 8 === 0) bilder.push([t, q[0], q[1], q[2]]);
      // the loop slides off the nail when the sling has swung round to it: the angle still missing to one straight line with the arm
      if (!auf && q[1] - q[0] + 2 * Math.PI <= o.los && q[0] < Math.PI) return ab(false);
      // (swung over or back without letting go: it stays in the sling)
      if (q[0] < 0.3 || (q[3] > 0.2 && t > 0.3)) break;
    }
    return ab(true);
  }
  // the whole shot with the arm swinging out until it rests, the empty sling whipping after it: wurf() and dauer (s), energie: the share of the
  // counterweight's fall that flies away
  const SCHUSS = new Map();
  function schuss(o0 = {}) {
    const o = Object.assign({}, BLIDE, o0),
      key = JSON.stringify(o);
    if (SCHUSS.has(key)) return SCHUSS.get(key);
    const W = wurf(o),
      bilder = W.bilder.slice(),
      h = 0.002;
    let q = W.q.slice(),
      t = W.los.t;
    for (let n = 1; t < W.los.t + 11; n++) {
      q = schritt(o, q, h, 0.15, null).q;
      t += h;
      if (n % 6 === 0) bilder.push([t, q[0], q[1], q[2]]);
      if (n % 6 === 0 && t > W.los.t + 2 && Math.abs(q[3]) + Math.abs(q[4]) + Math.abs(q[5]) < 0.05 && q[0] > 1.2)
        break;
    }
    const fall = -o.kurz * Math.sin(gespannt(o)) + o.kurz,
      S = {
        o,
        bilder,
        los: W.los,
        dauer: t,
        energie: (0.5 * o.mk * W.los.v0 ** 2) / Math.max(1, o.mg * G * fall),
      };
    if (SCHUSS.size > 40) SCHUSS.clear();
    SCHUSS.set(key, S);
    return S;
  }
  // the pose at the time t of a shot (between two pictures)
  function pose(S, t) {
    const B = S.bilder,
      u = klemm(t / (B.length > 1 ? B[1][0] - B[0][0] || 0.0085 : 1), 0, B.length - 1);
    // (the pictures after the shot come at half the pace: search)
    let i = Math.min(B.length - 2, Math.floor(u));
    while (i > 0 && B[i][0] > t) i--;
    while (i < B.length - 2 && B[i + 1][0] <= t) i++;
    const A = B[Math.max(0, i)],
      C = B[Math.min(B.length - 1, Math.max(0, i) + 1)],
      k = klemm((t - A[0]) / Math.max(1e-6, C[0] - A[0]), 0, 1);
    return [1, 2, 3].map(j => A[j] + (C[j] - A[j]) * k);
  }
  // ---------------------------------------------------------------- flying ----------------------------------------------------------------
  // a ball in the air { x, z, vx, vz, t }: r its radius, m its weight (k: the air's grip per kg)
  const griff = (m, r) => (0.5 * LUFT * 0.47 * Math.PI * r * r) / m;
  function fliege(B, h, k) {
    const u = Math.hypot(B.vx, B.vz),
      ax = -k * u * B.vx,
      az = -G - k * u * B.vz;
    B.x += B.vx * h + 0.5 * ax * h * h;
    B.z += B.vz * h + 0.5 * az * h * h;
    B.vx += ax * h;
    B.vz += az * h;
    B.t += h;
    return B;
  }
  // from p with the speed v until it touches the ground at the height boden: { p: [[t, x, z] …], weit, t, v, hoch }
  function flug({ p, v, m = 2, r = 0.09, luft = true, boden = 0, h = 0.004 }) {
    const k = luft ? griff(m, r) : 0,
      B = { x: p[0], z: p[1], vx: v[0], vz: v[1], t: 0 },
      out = [[0, B.x, B.z]];
    let hoch = B.z;
    for (let n = 1; B.t < 20; n++) {
      const x = B.x,
        z = B.z,
        t = B.t;
      fliege(B, h, k);
      if (B.z <= boden + r && B.vz < 0) {
        const e = klemm((z - boden - r) / Math.max(1e-9, z - B.z), 0, 1);
        Object.assign(B, { x: x + (B.x - x) * e, z: boden + r, t: t + h * e });
        out.push([B.t, B.x, B.z]);
        break;
      }
      hoch = Math.max(hoch, B.z);
      if (n % 4 === 0) out.push([B.t, B.x, B.z]);
    }
    return { p: out, weit: B.x, t: B.t, v: Math.hypot(B.vx, B.vz), hoch };
  }
  // how far a trebuchet throws (from its axle), and the best angle for the nail: tried from 0,1 to 1,3 rad
  const BEST = new Map();
  function bester(o0 = {}) {
    const o = Object.assign({}, BLIDE, o0);
    delete o.los;
    const key = JSON.stringify(o);
    if (BEST.has(key)) return BEST.get(key);
    let b = null;
    for (let k = 0; k <= 12; k++) {
      const los = 0.05 + k * 0.1,
        w = weite(Object.assign({}, o, { los }));
      if (!b || w > b.weit) b = { los, weit: w };
    }
    if (BEST.size > 60) BEST.clear();
    BEST.set(key, b);
    return b;
  }
  function weite(o0 = {}) {
    const o = Object.assign({}, BLIDE, o0),
      L = wurf(o).los;
    return L.zu ? 0 : flug({ p: L.p, v: L.v, m: o.mk, r: o.rk || 0.09 }).weit;
  }
  // ---------------------------------------------------------------- the swing ----------------------------------------------------------------
  // l: rope from the beam to the middle of the weight; phi: the angle (forward positive). druck: −1 leaning back … +1 forward: with the
  // movement it lifts, against it brakes. Leaning back on the way forward (legs out) and forward on the way back is what children do.
  const SCHWUNG = { l: 3, luft: 0.012, seil: 0.018, kraft: 0.42, max: 1.22 };
  function schaukel(o = {}) {
    return Object.assign({ phi: 0, w: 0, t: 0, hoch: 0 }, SCHWUNG, o);
  }
  function schwinge(S, dt, druck = 0) {
    const n = Math.max(1, Math.ceil(dt / 0.005)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      // the push of the body: strongest at the lowest point, nothing at the turning points
      const mit = druck * Math.max(0, Math.cos(S.phi)) * S.kraft,
        // near the top the ropes would go slack: nobody swings higher
        zu = Math.abs(S.phi) > S.max ? 0 : 1,
        a =
          -(G / S.l) * Math.sin(S.phi) -
          S.seil * S.w -
          S.luft * S.l * S.w * Math.abs(S.w) +
          (Math.abs(S.w) > 0.02 || Math.abs(S.phi) < 0.05 ? (mit * zu) / S.l : 0);
      S.w += a * h;
      S.phi += S.w * h;
      S.t += h;
    }
    // how high it goes now: from the energy
    S.hoch = Math.acos(klemm(Math.cos(S.phi) - (S.w * S.w * S.l) / (2 * G), -1, 1));
    return S;
  }
  // the time there and back at the amplitude A (the exact pendulum: arithmetic–geometric mean)
  function periode(l, A = 0) {
    let a = 1,
      b = Math.cos(A / 2);
    for (let i = 0; i < 8; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
    return (2 * Math.PI * Math.sqrt(l / G)) / a;
  }
  // ---------------------------------------------------------------- balls on a gravel court ----------------------------------------------------------------
  // A ball flies its parabola, lands (the gravel swallows most of the bounce and brakes it into rolling), is slowed by the grains giving way
  // under it, knocks others away and stops at the timber. x, y of the court, z over its gravel (at rest z = r). Falls: { hx, hy: inside of
  // the frame, bande: the board at the far end, hoch: how high it stands }. ton(art, ball, speed): what one hears
  const BOULE = {
    sprung: 0.14, // how much of the fall comes back
    reib: 0.42, // sliding on gravel
    roll: 0.055, // rolling: a heavy ball sinks in a little
    leicht: 0.1, // … the small wooden one is held up by every grain
    gras: 0.2,
    grasZ: -0.055, // the meadow beside the court
    stahl: 0.82, // steel on steel
    holz: 0.35, // against the timber
    rahmen: 0.065, // how far the frame stands over the gravel
    korn: 0.2, // rad per metre: the grains turn a rolling ball a little
  };
  const boule = (o = {}) =>
    Object.assign({ x: 0, y: 0, z: 0.037, vx: 0, vy: 0, vz: 0, r: 0.037, m: 0.7, da: true, ruht: true }, o);
  // the same grain always turns a ball the same way
  const korn = (x, y) => {
    const a = Math.floor(x / 0.04),
      b = Math.floor(y / 0.04);
    let n = Math.imul(a, 374761393) + Math.imul(b, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
  };
  function werfe(k, v, winkel, seite = 0) {
    const h = v * Math.cos(winkel);
    k.vx = h * Math.sin(seite);
    k.vy = h * Math.cos(seite);
    k.vz = v * Math.sin(winkel);
    k.da = true;
    k.ruht = false;
    return k;
  }
  function rolle(Q, dt, F, ton) {
    const n = Math.max(1, Math.ceil(dt / 0.003)),
      h = dt / n,
      laut = ton || (() => 0);
    let lebt = 0;
    for (let s = 0; s < n; s++) {
      lebt = 0;
      for (const k of Q) {
        if (!k.da || k.ruht) continue;
        lebt++;
        const innen = Math.abs(k.x) < F.hx && Math.abs(k.y) < F.hy,
          unten = (innen ? 0 : BOULE.grasZ) + k.r;
        if (k.z > unten + 1e-6 || k.vz > 0) {
          k.vz -= G * h;
          k.z += k.vz * h;
          if (k.z <= unten && k.vz <= 0) {
            const v0 = -k.vz,
              v = Math.hypot(k.vx, k.vy),
              // sliding turns into rolling: a solid ball keeps at least 5/7 of its speed
              f = v > 1e-9 ? Math.max(5 / 7, 1 - (BOULE.reib * (1 + BOULE.sprung) * v0) / v) : 0;
            k.z = unten;
            k.vx *= f;
            k.vy *= f;
            k.vz = v0 > 1.1 ? v0 * BOULE.sprung : 0;
            if (v0 > 0.45) laut('plumps', k, v0);
          }
        } else {
          const v = Math.hypot(k.vx, k.vy),
            a = (innen ? (k.m < 0.1 ? BOULE.leicht : BOULE.roll) : BOULE.gras) * G * h;
          if (v <= a || v < 0.01) {
            k.vx = k.vy = 0;
            k.ruht = true;
            continue;
          }
          const w = innen ? BOULE.korn * korn(k.x, k.y) * v * h : 0,
            f = (v - a) / v,
            vx = k.vx * f,
            vy = k.vy * f;
          k.vx = vx - vy * w;
          k.vy = vy + vx * w;
        }
        k.x += k.vx * h;
        k.y += k.vy * h;
        if (!innen) continue;
        // the timber: what comes over it lies in the grass
        const tief = k.z - k.r * 0.4;
        if (Math.abs(k.x) > F.hx - k.r && k.vx * k.x > 0 && tief < BOULE.rahmen) {
          k.x = Math.sign(k.x) * (F.hx - k.r);
          if (Math.abs(k.vx) > 0.25) laut('holz', k, Math.abs(k.vx));
          k.vx *= -BOULE.holz;
        }
        const y1 = F.bande - k.r;
        if (k.y > y1 && k.vy > 0 && tief < (F.hoch || BOULE.rahmen)) {
          k.y = y1;
          if (k.vy > 0.25) laut('holz', k, k.vy);
          k.vy *= -BOULE.holz;
        } else if (k.y < k.r - F.hy && k.vy < 0 && tief < BOULE.rahmen) {
          k.y = k.r - F.hy;
          k.vy *= -BOULE.holz;
        }
      }
      for (let i = 0; i < Q.length; i++)
        for (let j = i + 1; j < Q.length; j++) {
          const a = Q[i],
            b = Q[j];
          if (!a.da || !b.da || (a.ruht && b.ruht)) continue;
          const dx = b.x - a.x,
            dy = b.y - a.y,
            dz = b.z - a.z,
            d = Math.hypot(dx, dy, dz),
            s0 = a.r + b.r;
          if (d >= s0 || d < 1e-9) continue;
          const nx = dx / d,
            ny = dy / d,
            nz = dz / d,
            zu = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + (a.vz - b.vz) * nz,
            wa = b.m / (a.m + b.m),
            wb = 1 - wa;
          // apart again, the lighter one gives way
          a.x -= nx * (s0 - d) * wa;
          a.y -= ny * (s0 - d) * wa;
          b.x += nx * (s0 - d) * wb;
          b.y += ny * (s0 - d) * wb;
          if (zu <= 0) continue;
          const J = ((1 + BOULE.stahl) * zu) / (1 / a.m + 1 / b.m);
          a.vx -= (J / a.m) * nx;
          a.vy -= (J / a.m) * ny;
          a.vz -= (J / a.m) * nz;
          b.vx += (J / b.m) * nx;
          b.vy += (J / b.m) * ny;
          b.vz += (J / b.m) * nz;
          for (const k of [a, b]) {
            // (nobody is pushed into the ground)
            if (k.ruht || k.z <= k.r + 1e-4) k.vz = Math.max(0, k.vz);
            k.ruht = false;
          }
          if (zu > 0.04) laut('klack', a, zu);
        }
    }
    return lebt;
  }
  // how it stands: Q[0] the small one, then light and dark in turn → { vorn: 0 light | 1 dark, punkte, nah: gap of the best (m) } or null
  function stand(Q) {
    const L = Q.slice(1)
      .map((k, i) => ({
        f: i % 2,
        d: Math.max(0, Math.hypot(k.x - Q[0].x, k.y - Q[0].y) - k.r - Q[0].r),
        da: k.da && k.liegt,
      }))
      .filter(k => k.da)
      .sort((a, b) => a.d - b.d);
    if (!L.length) return null;
    const f = L[0].f,
      i = L.findIndex(k => k.f !== f);
    return { vorn: f, punkte: i < 0 ? L.length : i, nah: L[0].d };
  }
  // ---------------------------------------------------------------- a hanging walkway under somebody's steps ----------------------------------------------------------------
  // Its two ropes cannot stretch: where one stands they run straight to both ends, so it goes down there and up elsewhere (tief: the ellipse of all
  // points a rope of that length reaches). On top of that it swings in its first three shapes, driven by every step, and sideways like a
  // pendulum of its own sag. o: { l, s: sag empty, m: kg per metre, p: kg of the walker }
  const STEG = { daempf: 0.07, quer: 0.06, schritt: 0.34, seite: 0.05 };
  function steg(o = {}) {
    const l = o.l,
      s = o.s,
      m = o.m || 17,
      p = o.p || 80,
      lang = l * (1 + (8 / 3) * (s / l) * (s / l) - (32 / 5) * Math.pow(s / l, 4)),
      // half axes of the ellipse with the two ends as its foci
      A = lang / 2,
      b = Math.sqrt(A * A - (l * l) / 4),
      last = p / (p + (m * l) / 2), // how much the walker's weight tells against the walkway's own
      zug = (m * G * l * l) / (8 * s) + (p * G * l) / (4 * b), // pull of the ropes with somebody on it (N)
      om = [1, 2, 3].map(n => ((n * Math.PI) / l) * Math.sqrt(zug / (m + (p / l) * 0.6))),
      omQ = Math.sqrt(G / (0.8 * s));
    const S = {
      l,
      s,
      zug,
      om,
      omQ,
      q: [0, 0, 0],
      v: [0, 0, 0],
      y: 0,
      vy: 0,
      auf: 0, // 0 … 1: is somebody on it
      x0: l / 2,
      phase: 0,
      t: 0,
      // empty: a parabola
      leer: x => -4 * s * (x / l) * (1 - x / l),
      tief: x => -b * Math.sqrt(Math.max(0, 1 - Math.pow((x - l / 2) / A, 2))),
      // the shape under a weight at x0
      form(x, x0) {
        const z = S.tief(x0);
        return x <= x0 ? (z * x) / Math.max(0.05, x0) : (z * (l - x)) / Math.max(0.05, l - x0);
      },
      // how much higher (+) or lower (−) than empty it stands at x now
      dz(x) {
        const u = klemm(x / l, 0, 1),
          w = Math.PI * u;
        return (
          S.auf * last * (S.form(u * l, S.x0) - S.leer(u * l)) +
          S.q[0] * Math.sin(w) +
          S.q[1] * Math.sin(2 * w) +
          S.q[2] * Math.sin(3 * w)
        );
      },
      dy: x => S.y * Math.sin(Math.PI * klemm(x / l, 0, 1)),
      // how far it still is from hanging still (m)
      get unruhe() {
        let e = Math.abs(S.y) + Math.abs(S.vy) / omQ;
        for (let i = 0; i < 3; i++) e += Math.abs(S.q[i]) + Math.abs(S.v[i]) / om[i];
        return e;
      },
    };
    S.lang = lang;
    S.last = last;
    S.p = p;
    S.m = m;
    return S;
  }
  // one frame: x0 where the walker is (null: nobody), tempo m/s, stoss: speed of a landing (m/s, down)
  function stegSchritt(S, dt, x0, tempo = 0, stoss = 0) {
    const n = Math.max(1, Math.ceil(dt / 0.006)),
      h = dt / n,
      da = x0 !== null && x0 !== undefined;
    if (stoss)
      for (let i = 0; i < 3; i++) {
        const f = Math.sin(((i + 1) * Math.PI * S.x0) / S.l);
        S.v[i] -= (stoss * f * S.p) / ((S.m * S.l) / 2 + S.p);
      }
    for (let k = 0; k < n; k++) {
      S.t += h;
      if (da) S.x0 += (klemm(x0, 0.15, S.l - 0.15) - S.x0) * Math.min(1, h * 14);
      S.auf += ((da ? 1 : 0) - S.auf) * Math.min(1, h * 9);
      const geht = da && tempo > 0.15;
      if (geht) S.phase += h * 2 * Math.PI * (1.15 + 0.45 * Math.min(3, tempo));
      const kraft = geht ? STEG.schritt * S.p * G * Math.sin(S.phase) : 0,
        seite = geht ? STEG.seite * S.p * G * Math.sin(S.phase / 2) : 0,
        pa = S.p * S.auf;
      for (let i = 0; i < 3; i++) {
        const f = Math.sin(((i + 1) * Math.PI * S.x0) / S.l),
          M = (S.m * S.l) / 2 + pa * f * f,
          w = S.om[i],
          // the ropes grind on their thimbles the more, the farther it swings
          z = STEG.daempf * (1 + Math.pow(S.q[i] / 0.055, 2));
        S.v[i] += (-w * w * S.q[i] - 2 * z * w * S.v[i] - (kraft * f) / M) * h;
        S.q[i] += S.v[i] * h;
      }
      const M = (S.m * S.l) / 2 + pa,
        z = STEG.quer * (1 + Math.pow(S.y / 0.06, 2));
      S.vy += (-S.omQ * S.omQ * S.y - 2 * z * S.omQ * S.vy + seite / M) * h;
      S.y += S.vy * h;
    }
    return S;
  }
  return {
    G,
    klemm,
    seil,
    FAHRT,
    fahrt,
    fahre,
    BLIDE,
    gespannt,
    ruhe,
    kraefte,
    schritt,
    spitze,
    kugel,
    schuss,
    wurf,
    pose,
    griff,
    fliege,
    flug,
    weite,
    bester,
    SCHWUNG,
    schaukel,
    schwinge,
    periode,
    BOULE,
    boule,
    werfe,
    rolle,
    stand,
    STEG,
    steg,
    stegSchritt,
  };
})();
if (typeof window !== 'undefined') window.GBSPREIN = GBSPREIN;
