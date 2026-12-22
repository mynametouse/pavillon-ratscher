// ===================== echt-bauen spiel: the sounds of a building site as numbers (GGKLANG, pure) =====================
// Falko, 22.12.2026: „qualitativ extrem genau und dennoch gut spielbar mit Spaßeffekt“. Every stroke of work has its own sound: the nail
// that rings higher the less of it stands out, the clutch of the cordless drill, the teeth of a handsaw, soil cut and thrown, gravel,
// concrete, water into a cup, a ukulele at the topping-out. No recordings and no download: small physical models – struck modes that die
// away (wood, steel, stone, glass), grains (gravel, soil, splinters), bubbles (water, wet concrete), teeth and motors as trains of
// pulses, plucked strings. Each sound is computed once into a mono buffer (a few milliseconds) and then only played (gg_schau_ton.js).
//   GGKLANG.SR                    sample rate of all buffers (32 kHz)
//   GGKLANG.rechne(art, o)        → Float32Array: o.nr variant, o.p progress of the nail 0…1, o.kg weight, o.f a note …; null: unknown
//   GGKLANG.ARTEN                 { art: { n: variants, db: loudness aim, raum: share of reflections } } – the loudness is that of the loudest
//                                 60 ms above 220 Hz (dB re full scale): what the small speakers of a laptop can give
//   GGKLANG.laut(x)               that loudness of a buffer; GGKLANG.TON the building blocks (tests, tuning)
export const GGKLANG = (() => {
  const SR = 32000,
    TAU = Math.PI * 2,
    LN60 = Math.log(1000); // a decay time d is the time to −60 dB
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // repeatable chance: the same variant sounds the same on every machine
  function zufall(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const leer = s => new Float32Array(Math.ceil(s * SR));
  const SIN = Float32Array.from({ length: 4096 }, (_, i) => Math.sin((i * TAU) / 4096)); // (ten partials per sample: a table is fast)
  const zw = (R, a, b) => a + (b - a) * R(); // between
  const lw = (R, a, b) => a * Math.pow(b / a, R()); // between, on a logarithmic scale (frequencies)
  // ---------------- building blocks ----------------
  // a struck mode: frequency f, amplitude a, decay d (s to −60 dB); an = how soft the striker is (s until it has given its push);
  // gl = glide (the frequency ends at f × (1 + gl): a tamped ground sinks, a bubble rises)
  function mode(out, t0, f, a, d, an = 0.0003, gl = 0) {
    if (!(f < SR * 0.46) || !(a !== 0)) return;
    const i0 = Math.max(0, Math.round(t0 * SR)),
      n = Math.min(out.length - i0, Math.ceil(d * 1.1 * SR)),
      k = Math.exp(-LN60 / (d * SR)),
      ka = 1 / Math.max(1, an * SR);
    let e = a,
      ph = 0;
    if (!gl) {
      // rotating pointer: no sine per sample
      const c = Math.cos((TAU * f) / SR),
        s = Math.sin((TAU * f) / SR);
      let x = 1,
        y = 0;
      for (let i = 0; i < n; i++) {
        out[i0 + i] += y * e * (1 - Math.exp(-i * ka));
        const nx = x * c - y * s;
        y = x * s + y * c;
        x = nx;
        e *= k;
      }
      return;
    }
    for (let i = 0; i < n; i++) {
      out[i0 + i] += Math.sin(ph) * e * (1 - Math.exp(-i * ka));
      ph += (TAU * f * (1 + (gl * i) / n)) / SR;
      e *= k;
    }
  }
  // state-variable filter (stable while its frequency moves): f in Hz, a number or a function of the time in s
  function filter(x, art, f, q) {
    const fest = typeof f === 'number',
      k = 1 / q;
    let g = Math.tan((Math.PI * clamp(fest ? f : f(0), 20, SR * 0.45)) / SR),
      a1 = 1 / (1 + g * (g + k)),
      a2 = g * a1,
      a3 = g * a2,
      s1 = 0,
      s2 = 0;
    for (let i = 0; i < x.length; i++) {
      if (!fest && (i & 15) === 0) {
        g = Math.tan((Math.PI * clamp(f(i / SR), 20, SR * 0.45)) / SR);
        a1 = 1 / (1 + g * (g + k));
        a2 = g * a1;
        a3 = g * a2;
      }
      const v3 = x[i] - s2,
        v1 = a1 * s1 + a2 * v3,
        v2 = s2 + a2 * s1 + a3 * v3;
      s1 = 2 * v1 - s1;
      s2 = 2 * v2 - s2;
      x[i] = art === 'bp' ? v1 * k : art === 'lp' ? v2 : x[i] - k * v1 - v2;
    }
    return x;
  }
  // filtered noise with an envelope env(u), u = 0…1 over dur
  const HUEGEL =
    (p = 1) =>
    u =>
      Math.pow(Math.sin(Math.PI * clamp(u, 0, 1)), p);
  const STOSS =
    (an = 0.02, ab = 5) =>
    u =>
      Math.min(1, u / an) * Math.exp(-ab * u);
  // (unr: [Hz, depth] – a scrape sticks and slips: its strength wavers by chance; hoch: a second filter takes the hiss above it)
  function rauschen(out, R, t0, dur, { art = 'bp', f = 1000, q = 0.8, a = 0.3, env = STOSS(), unr = null, hoch = 0 }) {
    const i0 = Math.max(0, Math.round(t0 * SR)),
      n = Math.min(out.length - i0, Math.ceil(dur * SR));
    if (n <= 0) return;
    const x = new Float32Array(n);
    for (let i = 0; i < n; i++) x[i] = R() * 2 - 1;
    filter(x, art, typeof f === 'function' ? t => f(t / dur) : f, q);
    if (hoch) filter(x, 'lp', hoch, 0.7);
    if (unr) {
      const N = Math.max(2, Math.ceil(dur * unr[0]) + 2),
        W = Array.from({ length: N }, () => 1 - unr[1] * R());
      for (let i = 0; i < n; i++) {
        const u = (i / SR) * unr[0],
          k = Math.min(N - 2, Math.floor(u)),
          v = u - k,
          w = v * v * (3 - 2 * v);
        x[i] *= W[k] * (1 - w) + W[k + 1] * w;
      }
    }
    for (let i = 0; i < n; i++) out[i0 + i] += x[i] * a * env(i / n);
  }
  // a body with many modes close together (boards, a plate, a stone slab): n modes from fa to fb, the high ones weaker (neig) and shorter
  function koerper(out, R, t0, fa, fb, n, a, da, db, neig = 0.5, an = 0.0005) {
    for (let k = 0; k < n; k++) {
      const u = (k + R()) / n,
        f = fa * Math.pow(fb / fa, u);
      mode(
        out,
        t0,
        f,
        a * Math.pow(fa / f, neig) * zw(R, 0.45, 1) * (R() < 0.5 ? -1 : 1) * Math.sqrt(8 / n),
        da * Math.pow(db / da, u) * zw(R, 0.8, 1.2),
        an
      );
    }
  }
  // out of doors: the ground sends a sound back after 2–4 ms, the house's wall after 15–45 ms, behind them a short scatter – without
  // it a computed blow sounds as if it came out of a tin
  function raum(x, R, stark) {
    if (!stark) return x;
    const y = filter(x.slice(), 'lp', 3400, 0.6),
      H = [
        [zw(R, 0.0022, 0.0038), 0.34],
        [zw(R, 0.014, 0.021), 0.2],
        [zw(R, 0.027, 0.045), -0.15],
      ];
    for (let k = 0; k < 34; k++) {
      const t = 0.012 + Math.pow(R(), 1.4) * 0.19;
      H.push([t, 0.1 * Math.exp(-t * 17) * (R() < 0.5 ? -1 : 1)]);
    }
    for (const [t, g0] of H) {
      const d = Math.round(t * SR),
        g = g0 * stark;
      for (let i = x.length - 1; i >= d; i--) x[i] += y[i - d] * g;
    }
    return x;
  }
  // grains: n small knocks, spread over dur after the density dichte(u); each a very short mode – stones, soil, splinters, screws
  function koerner(out, R, t0, dur, n, { dichte = () => 1, f = [1500, 6000], a = 0.1, d = [0.004, 0.012] }) {
    let mx = 0;
    for (let k = 0; k <= 20; k++) mx = Math.max(mx, dichte(k / 20));
    for (let k = 0; k < n; k++) {
      let u = R();
      for (let v = 0; v < 12 && R() * mx > dichte(u); v++) u = R();
      const g = R();
      mode(
        out,
        t0 + u * dur,
        lw(R, f[0], f[1]),
        a * (0.15 + g * g * g * 0.95) * (R() < 0.5 ? -1 : 1),
        lw(R, d[0], d[1])
      );
    }
  }
  // bubbles: water poured, wet concrete – each a short tone that rises (Minnaert); fuell(u) shifts the pitch while a vessel fills
  function blasen(
    out,
    R,
    t0,
    dur,
    n,
    { f = [400, 1800], a = 0.12, d = [0.018, 0.07], dichte = () => 1, fuell = null }
  ) {
    for (let k = 0; k < n; k++) {
      let u = R();
      for (let v = 0; v < 8 && R() > dichte(u); v++) u = R();
      const fr = lw(R, f[0], f[1]) * (fuell ? fuell(u) : 1);
      mode(out, t0 + u * dur, fr, a * Math.pow(f[0] / fr, 0.35) * (0.25 + R() * 0.75), lw(R, d[0], d[1]), 0.002, 0.16);
    }
  }
  // a plucked string (Karplus–Strong with a fractional delay): f, amplitude, how bright (0…1), how long it rings
  function saite(out, R, t0, f, a, hell = 0.5, kling = 0.996) {
    const L = SR / f - 0.5,
      N = Math.floor(L),
      fr = L - N,
      D = new Float32Array(N + 1),
      i0 = Math.round(t0 * SR);
    let lp = 0,
      dc = 0;
    for (let i = 0; i <= N; i++) {
      lp += ((R() * 2 - 1 - lp) * (0.25 + 0.7 * hell)) / 1;
      D[i] = lp;
    }
    // where the finger plucks: the partials with a node there are missing (a fifth of the string)
    const z = Math.max(1, Math.round(N / 5)),
      E = D.slice();
    for (let i = 0; i <= N; i++) D[i] = E[i] - 0.85 * E[(i + z) % (N + 1)];
    for (const v of D) dc += v;
    dc /= N + 1;
    for (let i = 0; i <= N; i++) D[i] -= dc;
    let p = 0,
      last = 0;
    for (let i = i0; i < out.length; i++) {
      const q = (p + 1) % (N + 1),
        y = D[p] * (1 - fr) + D[q] * fr,
        m = (y * (1 + hell * 0.6) + last * (1 - hell * 0.6)) * 0.5 * kling;
      last = y;
      D[p] = m;
      p = q;
      out[i] += y * a;
    }
  }
  // the loudness of the loudest 60 ms above 220 Hz (dB): what is below, a laptop's speakers do not give
  function laut(x) {
    const y = filter(x.slice(), 'hp', 220, 0.7),
      W = Math.min(x.length, Math.round(0.06 * SR));
    let s = 0,
      mx = 1e-12;
    for (let i = 0; i < y.length; i++) {
      s += y[i] * y[i];
      if (i >= W) s -= y[i - W] * y[i - W];
      if (s > mx) mx = s;
    }
    return 10 * Math.log10(mx / W);
  }
  // no click at the ends, no offset, as loud as it should be (never clipped)
  function fertig(x, db, ein = 0.0004, aus = 0.012) {
    let m = 0;
    for (const v of x) m += v;
    m /= x.length;
    const ne = Math.max(1, Math.round(ein * SR)),
      na = Math.max(1, Math.round(aus * SR));
    let pk = 1e-9;
    for (let i = 0; i < x.length; i++) {
      x[i] -= m;
      if (i < ne) x[i] *= i / ne;
      const r = x.length - 1 - i;
      if (r < na) x[i] *= r / na;
      if (Math.abs(x[i]) > pk) pk = Math.abs(x[i]);
    }
    const g = Math.min(Math.pow(10, (db - laut(x)) / 20), 0.97 / pk);
    for (let i = 0; i < x.length; i++) x[i] *= g;
    return x;
  }
  // ---------------- the sounds ----------------
  // the partials of a free wooden beam, struck: 1 : 2.76 : 5.40 : 8.93
  const BALKEN = [1, 2.756, 5.404, 8.933];
  function balken(out, R, t0, f1, a, d) {
    for (let k = 0; k < 4; k++)
      mode(out, t0, f1 * BALKEN[k] * zw(R, 0.98, 1.02), a * [0.8, 0.62, 0.36, 0.18][k], d * [1, 0.7, 0.42, 0.25][k]);
    koerper(out, R, t0, f1 * 1.3, Math.min(4200, f1 * 14), 16, a * 0.36, d * 0.6, d * 0.16, 0.45);
    rauschen(out, R, t0, 0.016, { f: 1500, q: 0.5, a: a * 0.4, env: STOSS(0.04, 6) });
  }
  // how low a wooden part sounds when it is set down: 1 kg about 500 Hz, 20 kg 200 Hz, 100 kg 125 Hz
  const tiefe = kg => 500 * Math.pow(clamp(kg || 6, 0.5, 260), -0.3);
  // the motor of a cordless drill: rotation f(t) (Hz), its partials with a little unrest, the gear's rush in the beat of the rotation
  function motor(out, R, t0, dur, f, a, rausch = 0.5) {
    const i0 = Math.round(t0 * SR),
      n = Math.min(out.length - i0, Math.round(dur * SR)),
      P = [1, 2, 3, 4, 6, 9, 12, 18, 24, 27],
      A = [0.2, 0.34, 0.2, 0.26, 0.34, 0.24, 0.26, 0.13, 0.08, 0.05],
      ph = Float64Array.from(P, () => R() * 4096),
      N = P.length,
      x = new Float32Array(n);
    let j = 0,
      jz = 0,
      w = 0,
      e = 0,
      rot = 0;
    for (let i = 0; i < n; i++) {
      if ((i & 63) === 0) jz = (R() - 0.5) * 0.02;
      if ((i & 7) === 0) {
        j += (jz - j) * 0.15;
        w = f(i / SR) * (1 + j);
        e = a * Math.min(1, w / 90);
      }
      const d = (4096 * w) / SR;
      rot += d;
      let y = 0;
      for (let k = 0; k < N; k++) {
        ph[k] += d * P[k];
        if (w * P[k] < SR * 0.42) y += SIN[ph[k] & 4095] * A[k];
      }
      x[i] = (R() * 2 - 1) * rausch * (0.6 + 0.4 * SIN[rot & 4095]) * e;
      out[i0 + i] += y * e * 0.5;
    }
    const z = x.slice();
    filter(x, 'bp', t => 5.2 * f(t) + 500, 1.1);
    filter(z, 'bp', t => 15 * f(t) + 400, 0.8);
    for (let i = 0; i < n; i++) out[i0 + i] += x[i] + z[i] * 0.42;
  }
  const RECHNE = {
    // a nail driven into wood: the head's click, the nail's ring – the shorter it stands out, the higher –, the plank's body. p = 1: the
    // head sits, the hammer meets wood: dull
    nagel(R, { p = 0.3 }) {
      const x = leer(0.4),
        q = clamp(p, 0, 1),
        sitzt = q > 0.95,
        st = zw(R, 0.97, 1.03),
        klang = sitzt ? 0.3 : 1 - 0.3 * q;
      rauschen(x, R, 0, 0.007, { art: 'hp', f: 2300, q: 0.7, a: sitzt ? 0.7 : 1.1, env: STOSS(0.03, 6) });
      for (const [f, a, d] of [
        [1480, 0.26, 0.07],
        [1960, 0.42, 0.085],
        [2540, 0.26, 0.06],
        [3170, 0.4, 0.066],
        [4010, 0.22, 0.05],
        [4710, 0.28, 0.048],
        [5850, 0.16, 0.036],
        [6830, 0.17, 0.032],
        [8450, 0.09, 0.024],
      ])
        mode(x, 0.0002, f * st * (1 + 0.34 * q) * zw(R, 0.992, 1.008), a * klang * zw(R, 0.6, 1.1), d * (1 - 0.3 * q));
      balken(x, R, 0.0004, (sitzt ? 214 : 262) * st, sitzt ? 0.95 : 0.6, sitzt ? 0.15 : 0.11);
      mode(x, 0.0004, 118 * st, sitzt ? 0.5 : 0.3, 0.1, 0.002);
      return x;
    },
    // a wooden mallet or the hammer on a beam that is driven home
    schlag(R) {
      const x = leer(0.42),
        st = zw(R, 0.95, 1.05);
      balken(x, R, 0.0005, 292 * st, 1, 0.14);
      koerper(x, R, 0.0005, 420, 2300, 14, 0.4, 0.08, 0.03, 0.3);
      mode(x, 0.0005, 124 * st, 0.5, 0.13, 0.002);
      return x;
    },
    // the rubber mallet on a slab or a wooden edge: soft, deep, hardly a click
    gummi(R) {
      const x = leer(0.36),
        st = zw(R, 0.94, 1.06);
      rauschen(x, R, 0, 0.034, { art: 'lp', f: 900, q: 0.7, a: 0.6, env: STOSS(0.16, 5) });
      mode(x, 0, 152 * st, 0.8, 0.13, 0.004);
      mode(x, 0, 318 * st, 0.62, 0.085, 0.003);
      koerper(x, R, 0, 380, 1500, 10, 0.3, 0.06, 0.025, 0.5, 0.0025);
      koerner(x, R, 0.012, 0.09, 14, { dichte: u => Math.exp(-3 * u), f: [1200, 3800], a: 0.09 });
      return x;
    },
    // the tamper on crushed stone: a deep blow that sinks, the stones settle after it
    stampfer(R) {
      const x = leer(0.55),
        st = zw(R, 0.95, 1.05),
        D = u => Math.exp(-4.2 * u);
      mode(x, 0, 96 * st, 0.9, 0.22, 0.003, -0.3);
      mode(x, 0, 188 * st, 0.7, 0.13, 0.002, -0.2);
      koerper(x, R, 0, 260, 900, 10, 0.45, 0.07, 0.03, 0.4, 0.0015);
      rauschen(x, R, 0, 0.11, { f: 520, q: 0.5, a: 0.9, env: STOSS(0.05, 5) });
      koerner(x, R, 0.003, 0.24, 150, { dichte: D, f: [700, 4600], a: 0.5 });
      rauschen(x, R, 0.002, 0.2, { f: 2100, q: 0.5, a: 0.22, env: D, unr: [60, 0.7] });
      // a small bounce
      mode(x, 0.17, 130 * st, 0.2, 0.08, 0.003);
      koerner(x, R, 0.17, 0.13, 24, { dichte: D, f: [900, 3600], a: 0.16 });
      return x;
    },
    // the spade into the ground: the foot on its edge, the blade cuts through roots and crumbs
    spaten(R) {
      const x = leer(0.5);
      mode(x, 0, 128 * zw(R, 0.94, 1.06), 0.4, 0.1, 0.003);
      koerper(x, R, 0, 240, 760, 6, 0.25, 0.05, 0.025, 0.4, 0.002);
      rauschen(x, R, 0.01, 0.26, {
        f: u => 2300 - 1300 * u,
        q: 0.8,
        a: 0.75,
        env: u => Math.min(1, u / 0.14) * Math.exp(-3 * u),
        unr: [85, 0.75],
        hoch: 5200,
      });
      rauschen(x, R, 0, 0.22, { f: 480, q: 0.6, a: 0.42, env: STOSS(0.1, 4), unr: [50, 0.6] });
      koerner(x, R, 0.015, 0.3, 90, { dichte: u => Math.exp(-2.6 * u), f: [480, 2900], a: 0.34, d: [0.004, 0.014] });
      // the blade meets a little stone, now and then
      if (R() < 0.45) for (const f of [1720, 2890, 4650]) mode(x, zw(R, 0.05, 0.1), f, 0.12, 0.07);
      return x;
    },
    // soil thrown on the heap: a soft patter
    erdwurf(R) {
      const x = leer(0.66),
        D = u => Math.min(1, u / 0.08) * Math.exp(-3.4 * u);
      rauschen(x, R, 0.02, 0.42, {
        f: u => 950 - 420 * u,
        q: 0.5,
        a: 0.45,
        env: u => Math.min(1, u / 0.12) * Math.exp(-4.2 * u),
        unr: [45, 0.7],
        hoch: 3600,
      });
      mode(x, 0.045, 141, 0.3, 0.09, 0.006);
      koerner(x, R, 0.03, 0.56, 170, { dichte: D, f: [380, 2300], a: 0.28 });
      return x;
    },
    // the shovel into gravel: steel scrapes, the stones roll over each other
    schaufel(R) {
      const x = leer(0.62);
      rauschen(x, R, 0, 0.36, {
        f: u => 1700 + 1300 * u,
        q: 0.9,
        a: 0.36,
        env: u => Math.min(1, u / 0.18) * Math.pow(1 - u, 1.2),
        unr: [95, 0.8],
        hoch: 5600,
      });
      for (const [f, a] of [
        [870, 0.14],
        [1580, 0.12],
        [2630, 0.08],
      ])
        mode(x, 0.004, f * zw(R, 0.97, 1.03), a, 0.16, 0.002);
      koerner(x, R, 0, 0.5, 300, {
        dichte: u => Math.min(1, u / 0.1) * Math.exp(-2.2 * u),
        f: [900, 5600],
        a: 0.36,
        d: [0.003, 0.011],
      });
      rauschen(x, R, 0, 0.3, { f: 430, q: 0.6, a: 0.22, env: HUEGEL(1), unr: [60, 0.6] });
      return x;
    },
    // gravel falls: off the shovel, out of the barrow (kg: how much)
    kies(R, { kg = 8 }) {
      const L = clamp(0.45 + Math.log2(1 + kg) * 0.17, 0.5, 1.7),
        x = leer(L + 0.15),
        D = u => Math.min(1, u / 0.1) * Math.exp(-3.1 * u);
      koerner(x, R, 0, L, Math.round(420 * L), { dichte: D, f: [800, 5400], a: 0.36, d: [0.003, 0.012] });
      rauschen(x, R, 0, L, { f: 1300, q: 0.5, a: 0.2, env: D, unr: [70, 0.8], hoch: 5000 });
      rauschen(x, R, 0, L * 0.7, { f: 360, q: 0.6, a: 0.34, env: D, unr: [30, 0.6] });
      return x;
    },
    // the cordless drill drives a screw: starts, bites (slower), the clutch rattles, stops. p: how long (−0.4 in the time lapse, 0 short …
    // 1 long screw); the clutch lets go after 0.8 + 0.75 p seconds
    schrauber(R, { p = 0.5 }) {
      const L = 0.75 + 0.75 * clamp(p, -0.4, 1),
        x = leer(L + 0.5),
        voll = zw(R, 205, 222),
        tk = L + 0.05; // the clutch lets go
      const f = t =>
        t < 0.13
          ? voll * Math.pow(t / 0.13, 0.7)
          : t < tk
            ? voll * (1 - 0.27 * Math.pow((t - 0.13) / (tk - 0.13), 1.6))
            : t < tk + 0.2
              ? voll * 0.7
              : voll * 0.7 * Math.max(0, 1 - (t - tk - 0.2) / 0.17);
      motor(x, R, 0, L + 0.45, f, 0.42, 0.62);
      // the bit in the screw's head, the thread in the wood
      rauschen(x, R, 0.1, L - 0.05, { f: 760, q: 0.9, a: 0.13, env: u => 0.35 + 0.65 * u });
      for (let k = 0; k < 11; k++) {
        const t = tk + k * 0.0185;
        mode(x, t, 940 * zw(R, 0.97, 1.03), 0.5, 0.022);
        mode(x, t, 2380 * zw(R, 0.97, 1.03), 0.3, 0.014);
        mode(x, t, 300, 0.3, 0.02);
        rauschen(x, R, t, 0.004, { art: 'hp', f: 1800, q: 0.7, a: 0.35 });
      }
      return x;
    },
    // the drill running on, as a loop (gg_schau_leben.js: its speed follows the hand)
    motorlauf(R) {
      const x = leer(1.35);
      motor(x, R, 0, 1.35, () => 205, 0.42, 0.62);
      rauschen(x, R, 0, 1.35, { f: 900, q: 0.8, a: 0.12, env: () => 1 });
      return x;
    },
    // drilling: the same machine without the clutch, chips, and faster again when the bit comes out
    bohrer(R, { p = 0.5 }) {
      const L = 1.1 + 0.9 * clamp(p, -0.5, 1),
        x = leer(L + 0.32),
        voll = zw(R, 238, 256);
      const f = t =>
        t < 0.14
          ? voll * Math.pow(t / 0.14, 0.7)
          : t < L * 0.78
            ? voll * (0.94 - 0.13 * Math.sin((Math.PI * (t - 0.14)) / (L * 0.78 - 0.14)))
            : t < L
              ? voll * (0.94 + 0.08 * ((t - L * 0.78) / (L * 0.22)))
              : voll * 1.02 * Math.max(0, 1 - (t - L) / 0.24);
      motor(x, R, 0, L + 0.27, f, 0.4, 0.6);
      rauschen(x, R, 0.14, L * 0.72, { f: 1350, q: 0.7, a: 0.34, env: u => Math.min(1, u / 0.1) * (1 - 0.5 * u) });
      koerner(x, R, 0.16, L * 0.7, Math.round(70 * L), { f: [700, 2600], a: 0.12, d: [0.004, 0.012] });
      return x;
    },
    // one stroke of a handsaw: teeth as a train of tiny knocks – their rate follows the speed of the blade –, the board sings along.
    // zug: true = the stroke back (lighter)
    saege(R, { zug = false }) {
      const L = zug ? 0.36 : 0.45,
        x = leer(L + 0.12),
        vm = zug ? 1.5 : 1.35, // m/s at the middle of the stroke
        je = 210, // teeth per metre of the blade (a coarse saw, about 5 per inch)
        st = zw(R, 0.94, 1.06),
        stark = zug ? 0.4 : 1;
      let t = 0.004;
      while (t < L) {
        const v = vm * Math.pow(Math.sin((Math.PI * t) / L), 0.75) + 0.1,
          a = stark * Math.pow(v / vm, 0.9) * zw(R, 0.6, 1);
        mode(x, t, zw(R, 1050, 1700) * st, 0.42 * a, 0.007);
        mode(x, t, zw(R, 2100, 3100) * st, 0.24 * a, 0.004);
        mode(x, t, 640 * st, 0.24 * a, 0.012);
        mode(x, t, 335 * st, 0.17 * a, 0.022);
        t += (1 / (je * v)) * zw(R, 0.93, 1.07);
      }
      rauschen(x, R, 0, L, {
        f: u => 1900 + 900 * Math.sin(Math.PI * u),
        q: 0.8,
        a: 0.2 * stark,
        env: HUEGEL(0.9),
        unr: [70, 0.6],
        hoch: 4600,
      });
      rauschen(x, R, 0, L, { f: 520, q: 0.7, a: 0.17 * stark, env: HUEGEL(1.1), unr: [40, 0.5] });
      return x;
    },
    // the piece that falls when it is through
    abschnitt(R) {
      const x = leer(0.6),
        f = zw(R, 430, 520);
      balken(x, R, 0, f, 0.7, 0.13);
      balken(x, R, 0.13, f * 1.02, 0.34, 0.1);
      balken(x, R, 0.215, f * 0.99, 0.16, 0.09);
      rauschen(x, R, 0, 0.02, { art: 'lp', f: 1500, q: 0.7, a: 0.3 });
      return x;
    },
    // the tape: the hook clicks on the edge, the steel band runs out of its case
    massband(R) {
      const x = leer(0.8);
      for (const f of [2950, 4480, 6300]) mode(x, 0.004, f * zw(R, 0.98, 1.02), 0.2, 0.05);
      mode(x, 0.004, 720, 0.2, 0.03);
      rauschen(x, R, 0.1, 0.62, {
        f: u => 1900 + 700 * u,
        q: 1.3,
        a: 0.34,
        env: u => HUEGEL(0.6)(u) * (0.7 + 0.3 * Math.sin(u * TAU * 21)),
        unr: [90, 0.6],
        hoch: 5200,
      });
      koerner(x, R, 0.1, 0.6, 60, { f: [2200, 4600], a: 0.09, d: [0.006, 0.02] });
      return x;
    },
    // … and back: quicker and quicker, the hook knocks on the case
    massbandzu(R) {
      const x = leer(0.62);
      rauschen(x, R, 0, 0.42, {
        f: u => 1800 + 2100 * u * u,
        q: 1.3,
        a: 0.4,
        env: u => (0.3 + 0.7 * u) * Math.min(1, u / 0.06, (1 - u) / 0.03) * (0.72 + 0.28 * Math.sin(u * u * TAU * 34)),
        unr: [110, 0.5],
        hoch: 5600,
      });
      for (const [f, a] of [
        [1390, 0.42],
        [2870, 0.3],
        [5080, 0.16],
      ])
        mode(x, 0.425, f * zw(R, 0.98, 1.02), a, 0.055);
      koerper(x, R, 0.425, 300, 1100, 6, 0.3, 0.05, 0.025);
      return x;
    },
    // the level is laid on and moved a little: a light hollow profile on wood
    waage(R) {
      const x = leer(0.42),
        tipp = (t, a) => {
          koerper(x, R, t, 330, 1500, 9, 0.55 * a, 0.07, 0.03, 0.4);
          for (const [f, k] of [
            [1180, 0.3],
            [2320, 0.2],
            [3640, 0.1],
          ])
            mode(x, t, f * zw(R, 0.98, 1.02), k * a, 0.075);
        };
      tipp(0.002, 1);
      tipp(0.085, 0.55);
      rauschen(x, R, 0.15, 0.17, { f: 1200, q: 0.6, a: 0.07, env: HUEGEL(1), unr: [60, 0.6], hoch: 3600 });
      return x;
    },
    // water out of a can: many small bubbles over a fine rush. Meant to be laid end over end (gg_schau_ton.js)
    wasser(R) {
      const x = leer(2.3),
        rand = u => Math.min(1, u / 0.05, (1 - u) / 0.05);
      rauschen(x, R, 0, 2.3, {
        f: u => 1700 + 350 * Math.sin(u * TAU * 3),
        q: 0.5,
        a: 0.085,
        env: rand,
        unr: [14, 0.6],
        hoch: 4200,
      });
      blasen(x, R, 0.02, 2.2, 520, { f: [430, 2700], a: 0.23, dichte: rand });
      blasen(x, R, 0.05, 2.1, 60, { f: [260, 520], a: 0.16, d: [0.05, 0.1] });
      return x;
    },
    // fresh concrete slides off: heavy slaps, stones in it
    beton(R) {
      const x = leer(1.7);
      for (let k = 0; k < 5; k++) {
        const t = 0.02 + k * 0.29 + R() * 0.1,
          a = zw(R, 0.6, 1);
        rauschen(x, R, t, 0.16, { f: 620, q: 0.5, a: 0.8 * a, env: STOSS(0.07, 5), hoch: 2600 });
        mode(x, t, zw(R, 118, 160), 0.36 * a, 0.12, 0.006, -0.2);
        blasen(x, R, t + 0.02, 0.24, 12, { f: [210, 760], a: 0.36 * a, d: [0.035, 0.09] });
      }
      koerner(x, R, 0, 1.6, 210, { f: [700, 2800], a: 0.18 });
      rauschen(x, R, 0, 1.65, { f: 800, q: 0.5, a: 0.13, env: HUEGEL(0.4), unr: [24, 0.7], hoch: 2800 });
      return x;
    },
    // the shovel turns the mix in the trough
    mischen(R) {
      const x = leer(1.05);
      rauschen(x, R, 0, 0.55, {
        f: u => 1150 + 450 * Math.sin(Math.PI * u),
        q: 0.7,
        a: 0.36,
        env: HUEGEL(0.8),
        unr: [80, 0.8],
        hoch: 4200,
      });
      koerner(x, R, 0, 0.62, 200, { dichte: HUEGEL(0.7), f: [700, 3900], a: 0.27 });
      for (const f of [640, 1130, 1890]) mode(x, 0.01, f * zw(R, 0.97, 1.03), 0.09, 0.2, 0.004);
      rauschen(x, R, 0.6, 0.22, { f: 560, q: 0.5, a: 0.75, env: STOSS(0.08, 5), hoch: 2400 });
      blasen(x, R, 0.62, 0.3, 12, { f: [210, 700], a: 0.3, d: [0.035, 0.08] });
      return x;
    },
    // the straight board drawn over gravel or concrete
    abziehen(R) {
      const x = leer(1.35);
      rauschen(x, R, 0, 1.3, {
        f: u => 820 + 240 * Math.sin(u * TAU * 1.5),
        q: 0.6,
        a: 0.42,
        env: HUEGEL(0.5),
        unr: [65, 0.75],
        hoch: 3400,
      });
      koerner(x, R, 0, 1.3, 330, { dichte: HUEGEL(0.5), f: [800, 4000], a: 0.23 });
      return x;
    },
    // a broad brush, one stroke
    pinsel(R) {
      const x = leer(0.62);
      rauschen(x, R, 0, 0.58, {
        f: u => 1100 + 900 * Math.sin(Math.PI * u),
        q: 0.5,
        a: 0.4,
        env: HUEGEL(1.3),
        unr: [55, 0.6],
        hoch: 3600,
      });
      return x;
    },
    // the knife through film or fleece
    messer(R) {
      const x = leer(0.5);
      rauschen(x, R, 0, 0.44, {
        f: u => 1700 + 2000 * u,
        q: 1.3,
        a: 0.4,
        env: HUEGEL(0.7),
        unr: [110, 0.8],
        hoch: 5400,
      });
      return x;
    },
    // a wooden part comes to rest: first one end, then the other (kg: the heavier, the deeper and the farther apart)
    holz(R, { kg = 8 }) {
      const x = leer(0.62),
        f1 = tiefe(kg) * zw(R, 0.96, 1.04),
        dt = 0.035 + 0.05 * clamp(Math.log2(1 + kg) / 6, 0, 1) + R() * 0.02,
        d = 0.13 + 0.05 * clamp(kg / 80, 0, 1);
      for (const [t, a] of [
        [0.001, 0.62],
        [dt, 1],
      ]) {
        balken(x, R, t, f1, a, d);
        mode(x, t, f1 * 0.52, 0.36 * a, d * 0.9, 0.003);
        koerper(x, R, t, 420, 2100, 9, 0.3 * a, 0.06, 0.02, 0.4);
      }
      return x;
    },
    // a board or a sheet laid flat: the air goes out, then many modes at once
    platte(R, { kg = 8 }) {
      const x = leer(0.5),
        f1 = 0.75 * tiefe(kg);
      rauschen(x, R, 0, 0.06, { art: 'lp', f: 600, q: 0.7, a: 0.3, env: u => u * u });
      koerper(x, R, 0.055, f1, f1 * 12, 24, 0.55, 0.12, 0.03, 0.4, 0.0008);
      rauschen(x, R, 0.055, 0.06, { f: 900, q: 0.4, a: 0.7, env: STOSS(0.03, 5), hoch: 4200 });
      return x;
    },
    // a pane on its rubber blocks: a soft thud, the glass answers very quietly
    glas(R) {
      const x = leer(0.5);
      mode(x, 0, 168, 0.5, 0.09, 0.008);
      mode(x, 0, 342, 0.42, 0.065, 0.006);
      koerper(x, R, 0, 300, 900, 6, 0.16, 0.05, 0.03, 0.4, 0.005);
      for (const [f, a] of [
        [790, 0.16],
        [1430, 0.15],
        [2210, 0.12],
        [3260, 0.08],
        [4720, 0.04],
      ])
        mode(x, 0.004, f * zw(R, 0.98, 1.02), a, 0.26, 0.003);
      return x;
    },
    // stone on stone: short and bright, the weight under it
    stein(R, { kg = 12 }) {
      const x = leer(0.46),
        s = Math.pow(clamp(kg, 1, 200) / 12, -0.16);
      const knack = (t, a) => {
        koerper(x, R, t, 780 * s, 5200 * s, 15, 0.7 * a, 0.045, 0.014, 0.25);
        mode(x, t, 148 * s, 0.34 * a, 0.08, 0.002);
        mode(x, t, 330 * s, 0.4 * a, 0.055, 0.001);
        rauschen(x, R, t, 0.014, { f: 2100, q: 0.4, a: 0.4 * a, env: STOSS(0.08, 5) });
      };
      knack(0.001, 1);
      knack(zw(R, 0.05, 0.08), 0.42);
      koerner(x, R, 0.02, 0.24, 26, { dichte: u => Math.exp(-3 * u), f: [1300, 4800], a: 0.13 });
      return x;
    },
    // a sheet of metal: it wobbles
    blech(R) {
      const x = leer(0.75);
      for (const [f, a, d] of [
        [118, 0.4, 0.4],
        [231, 0.34, 0.42],
        [417, 0.26, 0.36],
        [742, 0.2, 0.3],
        [1210, 0.13, 0.22],
        [2040, 0.08, 0.15],
      ])
        mode(x, 0.002, f * zw(R, 0.97, 1.03), a, d, 0.002, zw(R, -0.05, 0.05));
      rauschen(x, R, 0, 0.03, { art: 'hp', f: 900, q: 0.7, a: 0.3 });
      return x;
    },
    // a hand full of screws into the tin
    schrauben(R) {
      const x = leer(0.55);
      koerner(x, R, 0, 0.42, 34, { dichte: u => Math.exp(-3 * u), f: [2300, 8200], a: 0.3, d: [0.012, 0.06] });
      koerner(x, R, 0, 0.42, 22, { dichte: u => Math.exp(-3 * u), f: [600, 1500], a: 0.12, d: [0.01, 0.03] });
      return x;
    },
    // from the flask into a cup: the fuller, the higher
    einschenken(R) {
      const x = leer(1.9),
        hoch = u => 0.8 + 0.9 * u * u;
      rauschen(x, R, 0, 1.75, {
        f: u => 780 * hoch(u),
        q: 2.6,
        a: 0.34,
        env: u => Math.min(1, u / 0.06, (1 - u) / 0.08),
      });
      rauschen(x, R, 0, 1.75, { f: 3600, q: 0.6, a: 0.045, env: u => Math.min(1, u / 0.06, (1 - u) / 0.08) });
      blasen(x, R, 0.04, 1.66, 150, { f: [560, 1900], a: 0.16, fuell: hoch });
      blasen(x, R, 1.72, 0.12, 4, { f: [900, 1700], a: 0.2 });
      return x;
    },
    // enamel cups together
    becher(R) {
      const x = leer(0.6),
        s = zw(R, 0.94, 1.08);
      for (const [f, a, d] of [
        [1610, 0.42, 0.34],
        [2870, 0.3, 0.28],
        [4390, 0.17, 0.2],
        [6240, 0.08, 0.12],
      ]) {
        mode(x, 0.001, f * s, a, d);
        mode(x, 0.012, f * s * 1.07, a * 0.5, d * 0.8);
      }
      return x;
    },
    // the glass thrown down after the speech: shards bring luck
    scherben(R) {
      const x = leer(1.3);
      rauschen(x, R, 0, 0.05, { art: 'hp', f: 2600, q: 0.7, a: 0.7, env: STOSS(0.03, 6) });
      mode(x, 0, 190, 0.25, 0.06, 0.002);
      koerner(x, R, 0.002, 0.14, 40, { dichte: u => Math.exp(-3 * u), f: [2400, 9000], a: 0.34, d: [0.02, 0.09] });
      koerner(x, R, 0.12, 1.0, 44, { dichte: u => Math.exp(-3.6 * u), f: [2900, 9600], a: 0.2, d: [0.03, 0.16] });
      return x;
    },
    // tools laid into the box at the end of the day
    werkzeugkiste(R) {
      const x = leer(1.1);
      for (const [t, a, f] of [
        [0.0, 0.8, 1],
        [0.24, 0.5, 1.3],
        [0.62, 0.9, 0.85],
      ]) {
        for (const g of [980, 1730, 2810, 4270]) mode(x, t, g * f * zw(R, 0.95, 1.05), 0.17 * a, 0.12);
        balken(x, R, t, 190 * f, 0.5 * a, 0.1);
        rauschen(x, R, t, 0.02, { art: 'lp', f: 2500, q: 0.7, a: 0.35 * a });
      }
      return x;
    },
    // wooden bars, struck softly (1 : 3.93 : 9.4): „Sitzt!“ – f: [notes], dt between them
    stab(R, { f = [392, 523.25], dt = 0.12 }) {
      const x = leer(dt * (f.length - 1) + 0.75);
      f.forEach((g, i) => {
        const t = i * dt;
        mode(x, t, g, 0.62, 0.62, 0.0015);
        mode(x, t, g * 3.93, 0.14, 0.16);
        mode(x, t, g * 9.4, 0.04, 0.05);
        rauschen(x, R, t, 0.012, { art: 'lp', f: 1500, q: 0.7, a: 0.12 });
      });
      return x;
    },
    // a ukulele: noten = [[time, MIDI note, strength], …] – the strings, then the small wooden body
    ukulele(R, { noten = [[0, 60, 1]], ende = 1.6 }) {
      let L = 0;
      for (const [t] of noten) L = Math.max(L, t);
      const x = leer(L + ende),
        S = new Map(), // one plucked string per pitch, softly and firmly plucked – then only added at its times
        n = Math.ceil(ende * SR);
      for (const [t, m, v] of noten) {
        const k = m * 2 + (v > 0.68 ? 1 : 0);
        let e = S.get(k);
        if (!e) {
          e = new Float32Array(n);
          saite(
            e,
            R,
            0,
            440 * Math.pow(2, (m - 69) / 12) * (1 + (R() - 0.5) * 0.0016),
            0.5,
            k & 1 ? 0.62 : 0.5,
            0.9925
          );
          for (let i = Math.max(0, n - 900); i < n; i++) e[i] *= (n - i) / 900;
          S.set(k, e);
        }
        const i0 = Math.round(t * SR),
          N = Math.min(n, x.length - i0);
        for (let i = 0; i < N; i++) x[i0 + i] += e[i] * v;
      }
      const tief = filter(x.slice(), 'bp', 255, 1.6),
        mitte = filter(x.slice(), 'bp', 540, 1.4);
      filter(x, 'lp', 5200, 0.7);
      for (let i = 0; i < x.length; i++) x[i] = 0.62 * x[i] + 0.55 * tief[i] + 0.42 * mitte[i];
      return x;
    },
  };
  // n: how many variants to keep apart; db: how loud (the loudest 60 ms), so that a site sounds like one place – a hammer stands out,
  // a brush is hardly there
  const ARTEN = {
    nagel: { n: 3, db: -16, raum: 0.8 },
    schlag: { n: 3, db: -16, raum: 0.8 },
    gummi: { n: 3, db: -20, raum: 0.6 },
    stampfer: { n: 3, db: -18, raum: 0.7 },
    spaten: { n: 4, db: -22, raum: 0.4 },
    erdwurf: { n: 3, db: -26, raum: 0.3 },
    schaufel: { n: 3, db: -22, raum: 0.4 },
    kies: { n: 3, db: -23, raum: 0.4 },
    schrauber: { n: 3, db: -20, raum: 0.4 },
    bohrer: { n: 2, db: -20, raum: 0.4 },
    motorlauf: { n: 1, db: -24, raum: 0.3, rund: 0.15 },
    saege: { n: 3, db: -20, raum: 0.4 },
    abschnitt: { n: 2, db: -22, raum: 0.7 },
    massband: { n: 2, db: -29, raum: 0.3 },
    massbandzu: { n: 2, db: -26, raum: 0.4 },
    waage: { n: 2, db: -27, raum: 0.5 },
    wasser: { n: 2, db: -26, raum: 0 },
    beton: { n: 2, db: -23, raum: 0.3 },
    mischen: { n: 3, db: -23, raum: 0.3 },
    abziehen: { n: 2, db: -25, raum: 0.3 },
    pinsel: { n: 3, db: -33, raum: 0.2 },
    messer: { n: 2, db: -30, raum: 0.2 },
    holz: { n: 2, db: -19, raum: 0.7 },
    platte: { n: 2, db: -21, raum: 0.7 },
    glas: { n: 2, db: -25, raum: 0.5 },
    stein: { n: 3, db: -19, raum: 0.7 },
    blech: { n: 2, db: -22, raum: 0.6 },
    schrauben: { n: 2, db: -28, raum: 0.4 },
    einschenken: { n: 1, db: -28, raum: 0 },
    becher: { n: 3, db: -27, raum: 0.4 },
    scherben: { n: 1, db: -23, raum: 0.7 },
    werkzeugkiste: { n: 1, db: -23, raum: 0.7 },
    stab: { n: 1, db: -22, raum: 0.3 },
    ukulele: { n: 1, db: -20, raum: 0.3 },
  };
  function rechne(art, o = {}) {
    const A = ARTEN[art];
    if (!A) return null;
    const R = zufall(
      1 + (o.nr || 0) * 97 + art.length * 1009 + art.charCodeAt(0) * 31 + art.charCodeAt(art.length - 1)
    );
    for (let k = 0; k < 4; k++) R();
    if (A.rund) {
      // a loop: its last piece is faded into its first, no edge to hear
      const x = raum(RECHNE[art](R, o), R, A.raum),
        n = Math.round(A.rund * SR),
        y = x.slice(n);
      for (let i = 0; i < n; i++)
        y[y.length - n + i] =
          y[y.length - n + i] * Math.cos((i / n) * (Math.PI / 2)) + x[i] * Math.sin((i / n) * (Math.PI / 2));
      const g = Math.pow(10, (A.db - laut(y)) / 20);
      for (let i = 0; i < y.length; i++) y[i] *= g;
      return y;
    }
    return fertig(raum(RECHNE[art](R, o), R, A.raum), A.db, 0.0003, art === 'ukulele' ? 0.25 : 0.02);
  }
  // ---------------- the two small tunes ----------------
  // the ukulele's chords (g–c–e–a), a strum: down from the low string, up from the high one
  const GRIFFE = {
    C: [67, 60, 64, 72],
    F: [69, 60, 65, 69],
    G7: [67, 62, 65, 71],
    Am: [69, 60, 64, 69],
    C2: [67, 64, 67, 72],
  };
  function schrumm(N, t, name, v, auf = false, breit = 0.016) {
    const g = GRIFFE[name].map((m, i) => [m, i]);
    if (auf) g.reverse();
    g.forEach(([m], i) => N.push([t + i * breit, m, v * (auf ? 0.75 : 1) * (1 - i * 0.05)]));
  }
  // the topping-out: four bars, down–down–up, up–down–up, and a last long chord
  function richtfest() {
    const N = [],
      s = 0.2; // an eighth, swung
    ['C', 'F', 'G7', 'C'].forEach((g, b) => {
      const t = b * 8 * s;
      if (b === 3) {
        schrumm(N, t, g, 0.95);
        schrumm(N, t + 2 * s, g, 0.7);
        schrumm(N, t + 3.15 * s, g, 0.6, true);
        schrumm(N, t + 4.1 * s, 'C2', 1, false, 0.05);
        return;
      }
      for (const [k, v, auf] of [
        [0, 0.95, false],
        [2, 0.7, false],
        [3.15, 0.55, true],
        [5.15, 0.6, true],
        [6, 0.75, false],
        [7.15, 0.5, true],
      ])
        schrumm(N, t + k * s, g, v, auf);
    });
    return { noten: N, ende: 2.4 };
  }
  // the end of the day: picked slowly, one string after the other
  function feierabend() {
    const N = [],
      s = 0.29;
    ['C', 'Am', 'F', 'G7'].forEach((g, b) => {
      const [g4, c4, e4, a4] = GRIFFE[g];
      [c4, e4, g4, a4, g4, e4].forEach((m, k) => N.push([(b * 6 + k) * s, m, k ? 0.6 : 0.85]));
    });
    schrumm(N, 24 * s, 'C2', 0.9, false, 0.085);
    return { noten: N, ende: 2.8 };
  }
  return {
    SR,
    ARTEN,
    rechne,
    richtfest,
    feierabend,
    laut,
    TON: { zufall, mode, filter, rauschen, koerner, koerper, blasen, saite, raum, fertig, tiefe },
  };
})();
if (typeof window !== 'undefined') window.GGKLANG = GGKLANG;
