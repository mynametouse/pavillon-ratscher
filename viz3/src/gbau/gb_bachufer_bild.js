// ===================== natur-bach: what grows at the bank as one picture, painted here (GBUFERBILD, pure, imports nothing) =====================
// The herbs, the plants of the rock garden and of the water's edge are built of many small cards – one sprig, one leaf, one flower each – and of
// real blades (gb_bachufer.js); this is the picture they share: 512 × 512 px, painted point by point when the first plant at the brook is set
// (no file to fetch, about a quarter of a second), always the same. A sprig fills 64 × 128 px and stands for 10 to 25 cm – fine enough to kneel
// before it. Drawn from the look of the living plants, nothing copied.
//   GBUFERBILD.Z            { name: [x, y, w, h] } the cells (px, y from the top)
//   GBUFERBILD.uv(name)     [u0, v0, u1, v1] – v0 the cell's foot, v1 its head, for a texture whose first row is v = 0
//   GBUFERBILD.kies()       the gravel's picture, seamless, 256 px for KIES_M metres
//   GBUFERBILD.male()       { w, h, data: Uint8ClampedArray RGBA } (sRGB; the colours run on under the clear parts: no pale rims)
export const GBUFERBILD = (() => {
  const N = 512;
  const Z = {
    rosmarin: [0, 0, 64, 128],
    salbei: [64, 0, 64, 128],
    minze: [128, 0, 64, 128],
    thymian: [192, 0, 48, 64],
    thymianbl: [192, 64, 48, 64],
    lavendel: [240, 0, 40, 128],
    weiderich: [280, 0, 48, 128],
    weiderichblatt: [328, 0, 48, 128],
    farn: [376, 0, 72, 128],
    halm: [448, 0, 16, 128],
    schwert: [464, 0, 16, 128],
    roehre: [480, 0, 16, 128],
    stroh: [496, 0, 16, 128],
    dotterblatt: [0, 128, 64, 64],
    dotterbluete: [0, 192, 32, 32],
    kugelbluete: [32, 192, 32, 32],
    irisgelb: [64, 128, 64, 64],
    irisblau: [64, 192, 64, 64],
    wurz: [128, 128, 64, 64],
    wurzrot: [128, 192, 64, 64],
    funkie: [192, 128, 64, 128],
    bachbunge: [256, 128, 64, 128],
    salbeibl: [320, 128, 32, 128],
    seggebl: [352, 128, 24, 128],
    minzebl: [376, 128, 40, 128],
    rosmarinbl: [416, 128, 32, 64],
    vergiss: [416, 192, 32, 64],
    sedumtrieb: [448, 128, 32, 64],
    sedumbl: [448, 192, 32, 64],
    schilfrispe: [480, 128, 32, 128],
    mattesedum: [0, 256, 128, 128],
    mattethymian: [128, 256, 128, 128],
    mattemoos: [256, 256, 128, 128],
    kiesel: [384, 256, 128, 128],
    schild0: [0, 384, 128, 42],
    schild1: [0, 427, 128, 42],
    schild2: [0, 470, 128, 42],
    schild3: [128, 384, 128, 42],
    schild4: [128, 427, 128, 42],
    schild5: [128, 470, 128, 42],
    maedesuess: [256, 384, 64, 64],
    fettblatt: [256, 448, 32, 64],
    dolde: [288, 448, 32, 32],
    sternchen: [288, 480, 32, 32],
    maedesuessblatt: [320, 384, 48, 128],
    bueschel: [384, 384, 64, 128],
    schaum: [448, 384, 64, 64],
    geflecht: [448, 448, 64, 64],
  };
  const SCHILDER = ['Rosmarin', 'Salbei', 'Schnittlauch', 'Minze', 'Thymian', 'Lavendel'];
  const uv = name => {
    const c = Z[name],
      e = 0.75;
    return [(c[0] + e) / N, (c[1] + c[3] - e) / N, (c[0] + c[2] - e) / N, (c[1] + e) / N];
  };
  let P = null,
    K = null, // the cell painted now: [x0, y0, x1, y1]
    seed = 1;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rr = (a, b) => a + (b - a) * rnd();
  // a colour '#rrggbb' or [r, g, b] 0 … 1; brighter by f, warmer by w
  const F = (c, f = 1, w = 0) => {
    const q = Array.isArray(c) ? c : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
    return [clamp(q[0] * f * (1 + w), 0, 1), clamp(q[1] * f, 0, 1), clamp(q[2] * f * (1 - w), 0, 1)];
  };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // a value noise for the fine unevenness of living things
  const hash = (x, y) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const rausch = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = ss(0, 1, x - i),
      v = ss(0, 1, y - j),
      a = hash(i, j),
      b = hash(i + 1, j),
      c = hash(i, j + 1),
      d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
  };
  function punkt(x, y, c, a) {
    if (a <= 0.003 || x < K[0] || y < K[1] || x >= K[2] || y >= K[3]) return;
    const i = (y * N + x) * 4,
      A = P[i + 3],
      n = a + A * (1 - a);
    for (let j = 0; j < 3; j++) P[i + j] = (c[j] * a + P[i + j] * A * (1 - a)) / n;
    P[i + 3] = n;
  }
  // ---------------- a leaf: from its foot (x, y) in the direction w (0 up, clockwise, degrees), l long, b wide (px) ----------------
  // form: 'lanz' (widest in the lower middle, pointed), 'oval', 'nadel' (even, blunt), 'ei' (broad at the foot), 'keil' (widest near the tip)
  // zahn: teeth along the edge [number, depth 0 … 1], ader: veins [strength, side veins], krumm: bent sideways by this share of its length,
  // hell: how much one half catches the light, spitze: the tip's colour, rand: a pale edge
  const FORM = {
    lanz: u => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.95),
    oval: u => Math.sqrt(Math.max(0, 1 - Math.pow(2 * u - 1, 2))),
    nadel: u => Math.min(1, u * 9, (1 - u) * 7),
    ei: u => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.5)), 0.85),
    keil: u => Math.pow(Math.sin(Math.PI * Math.pow(u, 1.55)), 0.8),
  };
  function blatt(x, y, l, b, w, farbe, o = {}) {
    const a = (w * Math.PI) / 180,
      dx = Math.sin(a),
      dy = -Math.cos(a),
      nx = -dy,
      ny = dx,
      f = FORM[o.form || 'lanz'],
      kr = (o.krumm || 0) * l,
      c0 = F(farbe),
      ad = o.ader || [0.18, 0],
      hell = o.hell ?? 0.16,
      R = l + b + Math.abs(kr) + 2,
      sp = o.spitze ? F(o.spitze) : null,
      zahn = o.zahn || null,
      nk = rnd() * 99;
    const X0 = Math.max(K[0], Math.floor(x + Math.min(0, dx * l) - b - Math.abs(kr) - 1)),
      X1 = Math.min(K[2] - 1, Math.ceil(x + Math.max(0, dx * l) + b + Math.abs(kr) + 1)),
      Y0 = Math.max(K[1], Math.floor(y + Math.min(0, dy * l) - b - Math.abs(kr) - 1)),
      Y1 = Math.min(K[3] - 1, Math.ceil(y + Math.max(0, dy * l) + b + Math.abs(kr) + 1));
    if (R <= 0) return;
    for (let j = Y0; j <= Y1; j++)
      for (let i = X0; i <= X1; i++) {
        const px = i + 0.5 - x,
          py = j + 0.5 - y,
          u = (px * dx + py * dy) / l;
        if (u < -0.03 || u > 1.03) continue;
        const uu = clamp(u, 0, 1);
        let v = px * nx + py * ny - kr * uu * uu;
        let h = (f(uu) * b) / 2;
        if (zahn) h *= 1 - zahn[1] * (0.5 + 0.5 * Math.cos(uu * zahn[0] * 6.283 + (v > 0 ? 0 : 1.5)));
        const d = h - Math.abs(v),
          al = clamp(d + 0.55, 0, 1) * clamp((1.02 - u) * l + 0.3, 0, 1) * clamp((u + 0.02) * l + 0.5, 0, 1);
        if (al <= 0) continue;
        const s = h > 0.3 ? clamp(v / h, -1, 1) : 0;
        let k =
          0.92 +
          hell * ss(-0.15, 0.35, s) -
          hell * 0.45 * ss(0.55, 1, Math.abs(s)) -
          0.16 * (1 - ss(0, 0.28, uu)) +
          (rausch(i * 0.45 + nk, j * 0.45) - 0.5) * 0.14;
        let c = c0;
        if (sp) c = mix(c, sp, ss(0.55, 1, uu) * 0.75);
        // the midrib: a pale line in a dark one; side veins leave it towards the tip
        const m = Math.exp(-(v * v) / 0.55) * ad[0];
        let sv = 0;
        if (ad[1] && b > 6) {
          const q = uu * ad[1] - Math.abs(s) * 0.55;
          sv = Math.pow(0.5 + 0.5 * Math.cos(q * 6.283), 9) * ad[0] * 0.75 * (1 - Math.abs(s) * 0.5);
        }
        k += m * 1.1 - sv * 0.7;
        if (o.rand && d < 1.6) k += o.rand;
        punkt(i, j, F(c, k), al * (o.alpha ?? 1));
      }
  }
  // ---------------- a stem along points [[x, y] …], w0 wide at its foot, w1 at its head ----------------
  function stiel(L, w0, w1, farbe, o = {}) {
    const n = L.length - 1;
    for (let k = 0; k < n; k++) {
      const [ax, ay] = L[k],
        [bx, by] = L[k + 1],
        wa = w0 + ((w1 - w0) * k) / n,
        wb = w0 + ((w1 - w0) * (k + 1)) / n,
        r = Math.max(wa, wb) / 2 + 1,
        dx = bx - ax,
        dy = by - ay,
        q = dx * dx + dy * dy || 1;
      for (let j = Math.max(K[1], Math.floor(Math.min(ay, by) - r)); j <= Math.min(K[3] - 1, Math.max(ay, by) + r); j++)
        for (
          let i = Math.max(K[0], Math.floor(Math.min(ax, bx) - r));
          i <= Math.min(K[2] - 1, Math.max(ax, bx) + r);
          i++
        ) {
          const t = clamp(((i + 0.5 - ax) * dx + (j + 0.5 - ay) * dy) / q, 0, 1),
            ex = i + 0.5 - ax - dx * t,
            ey = j + 0.5 - ay - dy * t,
            h = (wa + (wb - wa) * t) / 2,
            d = h - Math.hypot(ex, ey);
          if (d > -0.55)
            punkt(i, j, F(farbe, 0.88 + (0.3 * -ex) / Math.max(1, h)), clamp(d + 0.55, 0, 1) * (o.alpha ?? 1));
        }
    }
  }
  const bogen = (x0, y0, x1, y1, k, n = 8) => {
    const L = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      L.push([x0 + (x1 - x0) * t + k * Math.sin(Math.PI * t), y0 + (y1 - y0) * t]);
    }
    return L;
  };
  // a round, slightly shaded spot: a bud, a berry, a grain
  function perle(x, y, r, farbe, licht = 0.35) {
    for (let j = Math.floor(y - r - 1); j <= y + r + 1; j++)
      for (let i = Math.floor(x - r - 1); i <= x + r + 1; i++) {
        const dx = i + 0.5 - x,
          dy = j + 0.5 - y,
          d = r - Math.hypot(dx, dy);
        if (d < -0.55) continue;
        punkt(i, j, F(farbe, 0.82 + licht * clamp((-dx - dy * 1.4) / (r * 1.7) + 0.5, 0, 1)), clamp(d + 0.55, 0, 1));
      }
  }
  // a flower seen from the front or a little from the side (flach: 1 round … 0.4 nearly from the side)
  function bluete(x, y, r, n, farbe, mitte, o = {}) {
    const fl = o.flach ?? 1,
      w0 = rnd() * 360;
    for (let k = 0; k < n; k++) {
      const w = w0 + (360 * k) / n + rr(-7, 7),
        a = (w * Math.PI) / 180,
        l = r * rr(0.9, 1.06) * Math.hypot(Math.sin(a), Math.cos(a) * fl);
      blatt(
        x,
        y,
        l,
        r * (o.breit ?? 0.75),
        (Math.atan2(Math.sin(a), Math.cos(a) * fl) * 180) / Math.PI,
        F(farbe, rr(0.9, 1.08)),
        {
          form: o.form || 'keil',
          ader: [0.1, 0],
          hell: 0.12,
          spitze: o.spitze,
        }
      );
    }
    if (mitte) perle(x, y, r * (o.mr ?? 0.24), mitte, 0.3);
  }
  // ---------------------------------------------------------------- the cells ----------------------------------------------------------------
  const MALER = {
    // needles all round a woody shoot, grey below, the shoot's tip fresh
    rosmarin(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx + 2, y + 5, 2), 3.4, 1.4, '#6d5f49');
      for (let i = 0; i < 62; i++) {
        const t = i / 61,
          yy = y + h - 6 - t * (h - 14),
          sd = i % 2 ? 1 : -1,
          l = (17 - 7 * t) * rr(0.8, 1.15),
          f = mix(F('#5d7352'), F('#86a56a'), ss(0.45, 1, t));
        blatt(cx + 2 * t, yy, l, 3.4, sd * (62 - 34 * t) + rr(-13, 13), F(f, rr(0.78, 1.12)), {
          form: 'nadel',
          ader: [0.22, 0],
          hell: 0.22,
        });
      }
    },
    rosmarinbl(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx, y + 8, 1), 2, 1, '#74805a');
      for (let i = 0; i < 20; i++) {
        const t = i / 19,
          yy = y + h - 5 - t * (h - 16),
          sd = i % 2 ? 1 : -1;
        blatt(cx, yy, 10 - 3 * t, 2.8, sd * (56 - 26 * t) + rr(-10, 10), F('#73905f', rr(0.85, 1.15)), {
          form: 'nadel',
        });
        if (i % 3 === 1) bluete(cx + sd * rr(3, 6), yy - 2, 4.2, 5, '#8fa3da', '#e6e9fa', { flach: 0.8 });
      }
    },
    // broad, grey-green, felted leaves in pairs
    salbei(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx, y + 26, -2), 3, 2, '#8a8f70');
      for (let i = 0; i < 7; i++) {
        const t = i / 6,
          yy = y + h - 8 - t * (h - 44),
          l = 34 - 13 * t;
        for (const sd of [-1, 1])
          blatt(cx, yy, l * rr(0.9, 1.1), 12 - 3.5 * t, sd * (68 - 44 * t) + rr(-9, 9), F('#8d9f80', rr(0.86, 1.1)), {
            form: 'oval',
            ader: [0.2, 9],
            hell: 0.17,
            rand: 0.07,
            krumm: sd * 0.1,
          });
      }
      for (const a of [-16, 14, 0])
        blatt(cx, y + 34, 25, 8.5, a, F('#a3b391', rr(0.95, 1.08)), { form: 'oval', ader: [0.18, 8], rand: 0.08 });
    },
    salbeibl(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx, y + 4, 2), 2, 1.2, '#7d7a68');
      for (let i = 0; i < 8; i++) {
        const yy = y + h * 0.72 - i * 11;
        for (const sd of [-1, 1, 0]) {
          blatt(cx + sd * 2, yy, 8, 4, sd * 62 + rr(-10, 10), '#6d6a78', { form: 'oval' });
          blatt(cx + sd * 5, yy - 3, 8.5, 5.4, sd * 58 + rr(-14, 14), F('#8468bd', rr(0.88, 1.18)), {
            form: 'keil',
            spitze: '#b49be0',
          });
        }
      }
    },
    // fresh green, toothed, veined leaves in crossed pairs
    minze(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx + 1, y + 16, 2), 3, 1.8, '#7b6a55');
      for (let i = 0; i < 7; i++) {
        const t = i / 6,
          yy = y + h - 12 - t * (h - 36),
          l = 27 - 11 * t;
        for (const sd of [-1, 1])
          blatt(
            cx + sd,
            yy,
            l * rr(0.92, 1.08),
            15 - 5 * t,
            sd * (72 - 30 * t) + rr(-8, 8),
            F('#5c9446', rr(0.82, 1.1)),
            {
              form: 'ei',
              zahn: [8, 0.16],
              ader: [0.24, 7],
              hell: 0.2,
            }
          );
        blatt(cx, yy - 4, l * 0.55, 9 - 3 * t, rr(-28, 28), F('#6aa44f', rr(0.85, 1.05)), {
          form: 'ei',
          zahn: [6, 0.14],
          ader: [0.2, 6],
        });
      }
      for (const a of [-24, 22, 0]) blatt(cx + 1, y + 21, 15, 7, a, F('#86ba62'), { form: 'ei', ader: [0.2, 5] });
    },
    minzebl(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx, y + 6, 1), 2.4, 1.6, '#6f7352');
      for (let i = 0; i < 3; i++)
        for (const sd of [-1, 1])
          blatt(cx, y + h - 14 - i * 22, 17 - i * 2, 9, sd * 66 + rr(-8, 8), F('#5a8f48', rr(0.85, 1.1)), {
            form: 'ei',
            zahn: [7, 0.15],
            ader: [0.22, 6],
          });
      for (const [yy, r] of [
        [y + 52, 8],
        [y + 33, 9.5],
        [y + 14, 9],
      ])
        for (let k = 0; k < 34; k++) {
          const a = rnd() * 6.283,
            q = Math.sqrt(rnd()) * r;
          perle(cx + Math.cos(a) * q, yy + Math.sin(a) * q * 0.85, rr(1.1, 2.1), F('#b79bd2', rr(0.8, 1.2)), 0.4);
        }
    },
    // a creeping shoot with tiny leaves
    thymian(x, y, w, h) {
      for (const [bx, k] of [
        [w * 0.5, 0],
        [w * 0.3, -9],
        [w * 0.7, 9],
      ]) {
        stiel(bogen(x + w / 2, y + h, x + bx + k, y + 8 + Math.abs(k), k * 0.3), 1.6, 0.8, '#7a5f49');
        for (let i = 0; i < 15; i++) {
          const t = i / 14,
            px = x + w / 2 + (bx + k - w / 2) * t + k * 0.3 * Math.sin(Math.PI * t),
            py = y + h - 2 - t * (h - 12 - Math.abs(k));
          for (const sd of [-1, 1])
            blatt(px, py, rr(5, 7.5), 3.4, sd * rr(48, 82), F(t > 0.75 ? '#8fae67' : '#658153', rr(0.82, 1.14)), {
              form: 'oval',
              ader: [0.1, 0],
            });
        }
      }
    },
    thymianbl(x, y, w, h) {
      MALER.thymian(x, y, w, h);
      for (const [px, py] of [
        [w * 0.5, 10],
        [w * 0.24, 17],
        [w * 0.77, 17],
      ])
        for (let i = 0; i < 15; i++)
          bluete(x + px + rr(-8, 8), y + py + rr(-6, 9), 2.9, 5, F('#c884bd', rr(0.88, 1.16)), '#f3dbef', { mr: 0.3 });
    },
    lavendel(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx, y + 6, 1.5), 1.8, 1.2, '#8c9a72');
      for (const sd of [-1, 1]) blatt(cx, y + h - 14, 24, 3.2, sd * 24, '#8b9c79', { form: 'nadel' });
      for (let i = 0; i < 7; i++) {
        const yy = y + 48 - i * 6.6;
        for (const sd of [-1, 1, -0.4, 0.4])
          blatt(cx, yy, 9.5, 5, sd * 44 + rr(-9, 9), F('#7563b4', rr(0.82, 1.2)), { form: 'keil', spitze: '#a897da' });
      }
      for (const sd of [-1, 0, 1]) blatt(cx, y + 74, 7, 4, sd * 40, '#8473bd', { form: 'keil' });
    },
    // purple loosestrife: a candle of crumpled flowers
    weiderich(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx, y + 3, 1), 2.6, 1.2, '#7d5a4c');
      for (let i = 0; i < 27; i++) {
        const t = i / 26,
          yy = y + h - 6 - t * (h - 10),
          b = t < 0.1 ? 0.6 : 1 - ss(0.55, 1, t) * 0.8;
        for (let k = 0; k < 3; k++) {
          const sd = rr(-1, 1);
          if (t > 0.88) perle(cx + sd * 3, yy, 1.8, '#a3547f');
          else
            bluete(cx + sd * 13 * b, yy + rr(-2, 2), 7.4 * (0.6 + 0.4 * b), 6, F('#c4559f', rr(0.8, 1.16)), '#7d2f63', {
              flach: 0.85,
              breit: 0.5,
              mr: 0.16,
            });
        }
        if (i % 3 === 0) blatt(cx, yy + 3, 9 * b, 4, (i % 2 ? 1 : -1) * 70, '#66803f', { form: 'lanz' });
      }
    },
    weiderichblatt(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx, y, 0), 3, 2.4, '#86604c');
      for (let i = 0; i < 10; i++) {
        const yy = y + h - 5 - (i * (h - 12)) / 9.4;
        for (const sd of [-1, 1])
          blatt(cx, yy, rr(19, 23), 6.2, sd * rr(54, 74), F('#5f8240', rr(0.82, 1.12)), {
            form: 'lanz',
            ader: [0.24, 0],
            krumm: sd * 0.16,
          });
      }
    },
    // a frond: feathered twice, the feathers apart, the tips paler
    farn(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx, y + 3, 0), 2.2, 0.8, '#7d6b3e');
      const n = 17;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1),
          yy = y + h - 15 - t * (h - 20),
          l = w * 0.47 * Math.pow(Math.sin(Math.PI * Math.pow(0.12 + 0.88 * t, 0.62)), 0.85) + 1.5;
        for (const sd of [-1, 1]) {
          const a = sd * (74 - 34 * t),
            ra = (a * Math.PI) / 180,
            m = Math.max(3, Math.round(l / 2.5)),
            bx = cx + Math.sin(ra) * l,
            by = yy - Math.cos(ra) * l;
          stiel(
            [
              [cx, yy],
              [bx, by],
            ],
            1,
            0.5,
            '#6d7f38'
          );
          for (let k = 0; k < m; k++) {
            const q = (k + 0.3) / m,
              ll = (1 - q * 0.86) * 3.1 + 0.9;
            for (const s2 of [-1, 1])
              blatt(
                cx + (bx - cx) * q,
                yy + (by - yy) * q,
                ll,
                1.9,
                a + s2 * 66,
                F(mix(F('#44702f'), F('#7aa148'), t * 0.55 + q * 0.3), rr(0.84, 1.1)),
                { form: 'oval', ader: [0, 0], hell: 0.22 }
              );
          }
        }
      }
    },
    // blades: the full width is the blade, base at the foot – its shape is the geometry's
    halm(x, y, w, h) {
      klinge(x, y, w, h, '#8aa757', '#5f8a36', '#8fae4e', 5);
    },
    schwert(x, y, w, h) {
      klinge(x, y, w, h, '#b3b98a', '#5d8452', '#76985a', 8);
    },
    roehre(x, y, w, h) {
      klinge(x, y, w, h, '#a9bd86', '#4c7a40', '#5b8a4a', 3);
    },
    stroh(x, y, w, h) {
      klinge(x, y, w, h, '#a08e60', '#b9a672', '#cbbb8c', 5);
    },
    // marsh marigold: a round, glossy leaf with a notch at the stalk
    dotterblatt(x, y, w, h) {
      const cx = x + w / 2,
        cy = y + h * 0.5,
        R = w * 0.47;
      for (let j = y; j < y + h; j++)
        for (let i = x; i < x + w; i++) {
          const dx = i + 0.5 - cx,
            dy = j + 0.5 - cy,
            a = Math.atan2(dx, -dy),
            r = Math.hypot(dx, dy),
            kerbe = ss(0.42, 0, Math.PI - Math.abs(a)),
            Ra = R * (1 - 0.55 * kerbe) * (1 + 0.022 * Math.cos(a * 34)),
            d = Ra - r;
          if (d < -0.55) continue;
          const v = Math.pow(0.5 + 0.5 * Math.cos(a * 9), 14) * ss(2, 12, r) * (1 - r / R) * 0.5;
          punkt(
            i,
            j,
            F(
              '#4f8a37',
              0.86 + 0.2 * ss(-R, R, -dx - dy) + v + (rausch(i * 0.3, j * 0.3) - 0.5) * 0.12 + (d < 1.8 ? 0.08 : 0)
            ),
            clamp(d + 0.55, 0, 1)
          );
        }
      stiel(
        [
          [cx, cy + 2],
          [cx, y + h],
        ],
        2.4,
        2.8,
        '#86a352'
      );
    },
    dotterbluete(x, y, w) {
      bluete(x + w / 2, y + w / 2, w * 0.47, 5, '#f3bf12', '#d99a08', { breit: 0.95, mr: 0.26, form: 'oval' });
      for (let k = 0; k < 22; k++) {
        const a = rnd() * 6.283,
          r = rr(2.5, 5.2);
        perle(x + w / 2 + Math.cos(a) * r, y + w / 2 + Math.sin(a) * r, 0.9, '#fbe27a', 0.2);
      }
    },
    // chives: a ball of narrow pointed petals
    kugelbluete(x, y, w) {
      const c = [x + w / 2, y + w / 2];
      for (let k = 0; k < 74; k++) {
        const a = rnd() * 360,
          r = Math.sqrt(rnd()) * w * 0.27;
        blatt(
          c[0] + Math.sin((a * Math.PI) / 180) * r,
          c[1] - Math.cos((a * Math.PI) / 180) * r,
          w * 0.21,
          3,
          a + rr(-20, 20),
          F('#b57fc6', rr(0.78, 1.2)),
          {
            form: 'lanz',
            ader: [0.14, 0],
          }
        );
      }
    },
    irisgelb(x, y, w, h) {
      iris(x, y, w, h, '#efc624', '#f6dd66', '#8a5a12');
    },
    irisblau(x, y, w, h) {
      iris(x, y, w, h, '#5a49a8', '#8877cf', '#e9c53a');
    },
    // houseleek from above: a rosette of pointed fleshy leaves
    wurz(x, y, w) {
      rosette(x, y, w, '#7f9d5c', '#a5bd78', '#8c5148');
    },
    wurzrot(x, y, w) {
      rosette(x, y, w, '#93604f', '#a6845f', '#7c3036');
    },
    // hosta: one broad leaf with deep, curved veins
    funkie(x, y, w, h) {
      const cx = x + w / 2,
        L = h * 0.8,
        y0 = y + L;
      stiel(bogen(cx, y + h, cx, y0 - 4, 0), 4, 3.4, '#8fa85f');
      for (let j = y; j < y0 + 3; j++)
        for (let i = x; i < x + w; i++) {
          const u = clamp((y0 - j - 0.5) / L, 0, 1),
            hb = w * 0.485 * FORM.ei(clamp(0.02 + u * 0.98, 0, 1)),
            v = i + 0.5 - cx,
            d = hb - Math.abs(v);
          if (d < -0.55) continue;
          const s = hb > 1 ? v / hb : 0,
            r = Math.pow(0.5 + 0.5 * Math.cos(s * 6.5 * 6.283 * 0.5), 3);
          punkt(
            i,
            j,
            F(
              '#5f8f55',
              0.82 +
                0.17 * r +
                0.1 * ss(-0.6, 0.6, s) -
                (Math.abs(v) < 1.2 ? 0.16 : 0) +
                (rausch(i * 0.2, j * 0.2) - 0.5) * 0.1
            ),
            clamp(d + 0.55, 0, 1)
          );
        }
    },
    // brooklime: round shiny leaves in pairs, small sky-blue flowers
    bachbunge(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx - 2, y + 18, 4), 3.4, 2, '#8c6b4c');
      for (let i = 0; i < 7; i++) {
        const t = i / 6,
          yy = y + h - 10 - t * (h - 40),
          bx = cx + 4 * Math.sin(Math.PI * t);
        for (const sd of [-1, 1])
          blatt(bx, yy, 23 - 9 * t, 14 - 5 * t, sd * (70 - 22 * t) + rr(-7, 7), F('#5c9a45', rr(0.84, 1.1)), {
            form: 'oval',
            ader: [0.18, 0],
            hell: 0.24,
          });
      }
      for (const sd of [-1, 1]) {
        stiel(bogen(cx + sd * 3, y + 62, cx + sd * 21, y + 16, sd * 4), 1.4, 0.9, '#7f9a55');
        for (let k = 0; k < 7; k++)
          bluete(cx + sd * rr(12, 25), y + rr(8, 38), 4.2, 4, F('#5f86d6', rr(0.9, 1.15)), '#eef3ff', { breit: 0.95 });
      }
    },
    seggebl(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx, y + 6, 1), 1.8, 1, '#7d9150');
      for (const [yy, l] of [
        [y + 6, 27],
        [y + 36, 25],
        [y + 62, 21],
      ])
        for (let k = 0; k < 58; k++) {
          const t = rnd();
          perle(
            cx + rr(-3.4, 3.4) * Math.sin(Math.PI * clamp(t, 0.08, 0.92)),
            yy + t * l,
            1.15,
            F('#7a5a34', rr(0.7, 1.35)),
            0.3
          );
        }
    },
    vergiss(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx, y + 12, 2), 1.8, 1, '#7b9a52');
      for (let i = 0; i < 4; i++)
        for (const sd of [-1, 1])
          blatt(cx, y + h - 6 - i * 9, 12 - i, 4, sd * 55 + rr(-8, 8), F('#6d9a4e', rr(0.88, 1.1)), { form: 'oval' });
      for (let k = 0; k < 24; k++)
        bluete(cx + rr(-12, 12), y + rr(3, 22), 2.5, 5, F('#6d9fe6', rr(0.88, 1.14)), '#f7dd55', {
          breit: 0.95,
          form: 'oval',
          mr: 0.3,
        });
    },
    sedumtrieb(x, y, w, h) {
      sedum(x, y, w, h, false);
    },
    sedumbl(x, y, w, h) {
      sedum(x, y, w, h, true);
    },
    schilfrispe(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx + 3, y + 5, 2), 1.8, 0.8, '#a08a5c');
      for (let k = 0; k < 90; k++) {
        const t = rnd(),
          b = Math.sin(Math.PI * clamp(0.1 + t * 0.85, 0, 1)) * 12;
        blatt(
          cx + rr(-1, 1) * b * 0.4,
          y + 8 + t * 74,
          rr(8, 14),
          2,
          rr(-46, 46) + (rnd() < 0.5 ? 24 : -24),
          F('#a38a63', rr(0.75, 1.25)),
          { form: 'lanz' }
        );
      }
    },
    // mats seen from above: thousands of tiny leaves, the edge frayed (the cloth of a cushion)
    mattesedum(x, y, w, h) {
      matte(
        x,
        y,
        w,
        h,
        (px, py, r) => {
          const f = F(rnd() < 0.16 ? '#a8754e' : rnd() < 0.5 ? '#86a24c' : '#6d8d44', rr(0.78, 1.18));
          perle(px, py, rr(1.7, 2.9) * r, f, 0.55);
        },
        1750
      );
    },
    mattethymian(x, y, w, h) {
      matte(
        x,
        y,
        w,
        h,
        (px, py, r) =>
          blatt(px, py, rr(4, 6.4) * r, 3, rnd() * 360, F(rnd() < 0.3 ? '#8aa468' : '#5f7c4c', rr(0.76, 1.16)), {
            form: 'oval',
            ader: [0.1, 0],
          }),
        1700
      );
    },
    mattemoos(x, y, w, h) {
      matte(
        x,
        y,
        w,
        h,
        (px, py, r) => {
          const a = rnd() * 360,
            f = F(rnd() < 0.35 ? '#a0a83c' : '#74892f', rr(0.68, 1.2));
          for (let k = 0; k < 4; k++)
            blatt(px, py, rr(2.6, 4.2) * r, 1.5, a + k * 90 + rr(-15, 15), f, { form: 'lanz', ader: [0, 0] });
        },
        1500
      );
    },
    // rounded pebbles lying loose on a clear ground: the frayed edge of a gravel bed
    kiesel(x, y, w, h) {
      const L = [];
      for (let k = 0; k < 900 && L.length < 150; k++) {
        const r = k < 60 ? rr(5, 8.5) : rr(2, 4.6),
          px = x + rr(r + 1, w - r - 1),
          py = y + rr(r + 1, h - r - 1);
        if (L.some(q => Math.hypot(q[0] - px, q[1] - py) < q[2] + r * 0.9)) continue;
        L.push([px, py, r]);
        stein(px, py, r, r * rr(0.62, 0.92), rnd() * 3.14);
      }
    },
    // meadowsweet: loose creamy plumes of tiny flowers on red stalks
    maedesuess(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx + 1, y + 20, 1), 2, 1.2, '#8a5f4a');
      for (const [bx, by, r] of [
        [0, 11, 9],
        [-14, 19, 8],
        [14, 17, 8.5],
        [-7, 29, 7.5],
        [9, 32, 7],
        [-21, 31, 5.5],
        [22, 30, 5.5],
      ]) {
        stiel(bogen(cx, y + 46, cx + bx, y + by + 4, bx * 0.15), 1, 0.7, '#8f7a4e');
        for (let k = 0; k < 44; k++) {
          const a = rnd() * 6.283,
            q = Math.sqrt(rnd()) * r;
          perle(
            cx + bx + Math.cos(a) * q,
            y + by + Math.sin(a) * q * 0.8,
            rr(0.9, 1.9),
            F(rnd() < 0.2 ? '#d5cc98' : '#f1ead2', rr(0.82, 1.04)),
            0.3
          );
        }
      }
    },
    // … its leaves: pairs of toothed leaflets, a bigger one at the end, dark above
    maedesuessblatt(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx + 1, y, 0), 2.6, 1.8, '#8d5a48');
      for (let i = 0; i < 5; i++) {
        const yy = y + h - 10 - i * 23.5,
          sd = i % 2 ? 1 : -1,
          a = sd * rr(48, 62),
          ra = (a * Math.PI) / 180,
          L = 15 - i * 1.2,
          ex = cx + Math.sin(ra) * L,
          ey = yy - Math.cos(ra) * L;
        stiel(
          [
            [cx, yy],
            [ex, ey],
          ],
          1.4,
          0.9,
          '#7d8a4a'
        );
        for (const t of [0.42, 0.8])
          for (const s2 of [-1, 1])
            blatt(cx + (ex - cx) * t, yy + (ey - yy) * t, 8.5, 5, a + s2 * 60, F('#4c7b3a', rr(0.84, 1.1)), {
              form: 'ei',
              zahn: [6, 0.18],
              ader: [0.22, 5],
            });
        blatt(ex, ey, 13, 9.5, a, F('#558743', rr(0.88, 1.08)), { form: 'ei', zahn: [7, 0.2], ader: [0.24, 6] });
      }
    },
    // stonecrop, the tall one: fleshy blue-green leaves up a thick stalk
    fettblatt(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx, y + 3, 0), 3.6, 2.8, '#9db184');
      for (let i = 0; i < 6; i++)
        for (const sd of [-1, 1])
          blatt(
            cx,
            y + h - 5 - i * 9.6,
            14.5 - i * 0.9,
            8.4 - i * 0.4,
            sd * (70 - 7 * i),
            F('#8dac85', rr(0.86, 1.1)),
            {
              form: 'oval',
              zahn: [5, 0.07],
              ader: [0.12, 0],
              hell: 0.26,
              rand: 0.06,
            }
          );
    },
    // a flat head of many tiny stars, pale: its colour comes with the season (stonecrop: green buds, rose, rust)
    dolde(x, y, w, h) {
      const cx = x + w / 2;
      stiel(bogen(cx, y + h, cx, y + 17, 0), 2.4, 2, '#b9c0a0');
      for (const q of [-0.8, -0.45, 0.45, 0.8]) stiel(bogen(cx, y + 24, cx + q * 13, y + 14, q), 1.3, 1, '#b9c0a0');
      for (let k = 0; k < 150; k++) {
        const q = rr(-1, 1);
        perle(
          cx + q * 14,
          y + 13 - 7 * Math.sqrt(1 - q * q) * rnd() + rr(-1, 4) * (1 - Math.abs(q) * 0.6),
          rr(0.9, 1.7),
          F('#e9e4dc', rr(0.7, 1.06)),
          0.4
        );
      }
    },
    // small five-petalled flowers close together, white: pinks, aubrieta, bellflowers, ragged robin take their tint
    sternchen(x, y, w, h) {
      const cx = x + w / 2;
      for (const [bx, by] of [
        [-8, 11],
        [7, 8],
        [0, 17],
        [-3, 5],
        [11, 18],
        [-12, 20],
      ]) {
        stiel(bogen(cx, y + h, cx + bx, y + by, bx * 0.1), 1, 0.8, '#9fb089');
        bluete(cx + bx, y + by, 5.1, 5, F('#f4f0f2', rr(0.88, 1.03)), '#e8dfae', { breit: 0.85, mr: 0.2 });
      }
    },
    // a whole tuft of long grass on one card: two dozen blades out of one foot, the outer ones bowing, dry ones among them, a few in ear
    bueschel(x, y, w, h) {
      const cx = x + w / 2;
      for (let i = 0; i < 34; i++) {
        const q = rr(-1, 1),
          hoch = h * rr(0.42, 0.97) * (1 - 0.28 * Math.abs(q)),
          x1 = cx + q * w * 0.44,
          alt = i % 8 === 3,
          c = alt ? '#b7a873' : rnd() < 0.4 ? '#7f9f4a' : rnd() < 0.5 ? '#5f8437' : '#6d9140',
          L = [];
        for (let k = 0; k <= 9; k++) {
          const t = k / 9;
          // up first, then over to its side, the tip hanging
          L.push([
            cx + q * 5 + (x1 - cx - q * 5) * Math.pow(t, 1.9),
            y + h - 1 - hoch * (t - 0.24 * Math.abs(q) * Math.pow(t, 3.2)),
          ]);
        }
        stiel(L, 2.5, 0.75, F(c, rr(0.8, 1.14)));
        if (i % 7 === 5)
          for (let k = 0; k < 11; k++) {
            const [ex, ey] = L[9];
            perle(ex + rr(-1.4, 1.4), ey + k * 1.5, 1, F('#a18d5c', rr(0.8, 1.2)), 0.3);
          }
      }
      // the foot: closed, a little darker
      for (let i = 0; i < 26; i++)
        blatt(cx + rr(-7, 7), y + h, rr(16, 40), 2.4, rr(-24, 24), F('#567a33', rr(0.7, 1)), {
          form: 'nadel',
          ader: [0.1, 0],
        });
    },
    // foam behind a stone: lace the current draws out – threads closing round dark holes, a few bubbles, thinning out downstream and to the sides
    schaum(x, y, w, h) {
      for (let j = y; j < y + h; j++)
        for (let i = x; i < x + w; i++) {
          const u = ((i + 0.5 - x) / w) * 2 - 1,
            v = (y + h - j - 0.5) / h, // 0 at the stone … 1 downstream
            n1 = rausch(i * 0.15 + 3, j * 0.075 + 1),
            n2 = rausch(i * 0.34 + 21, j * 0.19 + 7),
            faden = 1 - Math.abs(2 * (n1 * 0.6 + n2 * 0.4) - 1) * 5,
            da = (1 - Math.pow(Math.abs(u), 2.4)) * ss(0, 0.07, v) * (1 - 0.95 * ss(0.3, 1, v)),
            q = faden * (0.5 + 0.7 * da) - (1 - da) * 0.95;
          punkt(i, j, F('#dde6e4', 0.78 + 0.26 * n2), clamp(q * 1.7, 0, 1));
        }
      for (let k = 0; k < 95; k++) {
        const t = Math.pow(rnd(), 1.8);
        perle(
          x + w / 2 + rr(-1, 1) * w * 0.36 * (1 - t * 0.5),
          y + h - 3 - t * (h - 12),
          rr(0.7, 1.9) * (1.1 - 0.5 * t),
          F('#e9efee', rr(0.84, 1)),
          0.2
        );
      }
    },
    // wickerwork: flat strands over and under each other, the holes between them open
    geflecht(x, y, w, h) {
      const n = 8,
        q = w / n;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const auf = (i + j) % 2,
            c = F('#a98a5f', 0.8 + 0.28 * hash(i * 7 + j, 3));
          for (const quer of auf ? [0, 1] : [1, 0]) {
            const cx = x + (i + 0.5) * q,
              cy = y + (j + 0.5) * q,
              hl = q * 0.5,
              hb = q * 0.33;
            for (let b = Math.floor(cy - q / 2); b < cy + q / 2; b++)
              for (let a = Math.floor(cx - q / 2); a < cx + q / 2; a++) {
                const u = (quer ? a + 0.5 - cx : b + 0.5 - cy) / hl,
                  v = (quer ? b + 0.5 - cy : a + 0.5 - cx) / hb;
                if (Math.abs(v) > 1) continue;
                punkt(a, b, F(c, 0.62 + 0.45 * Math.sqrt(Math.max(0, 1 - v * v)) + 0.12 * Math.cos(u * 3.14)), 1);
              }
          }
        }
    },
  };
  SCHILDER.forEach((t, k) => {
    MALER['schild' + k] = (x, y, w, h) => schild(x, y, w, h, t);
  });
  // a blade: pale at the foot, its own green, lighter at the tip, fine lines along it
  function klinge(x, y, w, h, fuss, mitte, spitze, linien) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) {
        const t = (y + h - j) / h,
          s = ((i + 0.5 - x) / w) * 2 - 1,
          c = mix(mix(F(fuss), F(mitte), ss(0, 0.28, t)), F(spitze), ss(0.62, 1, t)),
          l = 0.5 + 0.5 * Math.cos(s * linien * 3.1416);
        punkt(
          i,
          j,
          F(
            c,
            0.86 +
              0.16 * ss(-0.2, 0.3, s) +
              0.07 * l -
              0.13 * Math.exp(-s * s * 60) +
              (rausch(i * 0.9, j * 0.12) - 0.5) * 0.12
          ),
          1
        );
      }
  }
  function iris(x, y, w, h, haenge, dom, mal) {
    const cx = x + w / 2,
      cy = y + h * 0.5;
    stiel(bogen(cx, y + h, cx, cy, 0), 3, 2.6, '#7d9a55');
    blatt(cx, cy + 13, 17, 7, 6, '#93a565', { form: 'lanz' });
    for (const a of [-11, 13])
      blatt(cx, cy + 2, h * 0.42, 11, a, F(dom, rr(0.95, 1.06)), { form: 'keil', ader: [0.12, 0] });
    for (const a of [-112, 114, 168]) {
      blatt(cx, cy, h * 0.42, 20, a, F(haenge, rr(0.92, 1.06)), {
        form: 'keil',
        ader: [0.12, 6],
        krumm: a < 0 ? -0.18 : 0.14,
        hell: 0.2,
      });
      blatt(cx, cy, h * 0.19, 6, a, mal, { form: 'keil', ader: [0, 0], alpha: 0.75 });
    }
  }
  function rosette(x, y, w, f1, f2, sp) {
    const cx = x + w / 2,
      cy = y + w / 2;
    for (let ring = 0; ring < 6; ring++) {
      const R = w * (0.48 - ring * 0.071),
        n = 13 - ring;
      for (let k = 0; k < n; k++) {
        const a = (360 * k) / n + ring * 17 + rr(-4, 4);
        blatt(
          cx,
          cy,
          R,
          w * (0.19 - ring * 0.014),
          a,
          F(mix(F(f1), F(f2), ring / 5), rr(0.88, 1.08) * (0.74 + 0.062 * ring)),
          {
            form: 'keil',
            spitze: sp,
            ader: [0.05, 0],
            hell: 0.26,
            rand: 0.06,
          }
        );
      }
    }
  }
  function sedum(x, y, w, h, bl) {
    const cx = x + w / 2,
      top = bl ? y + 18 : y + 8;
    stiel(bogen(cx, y + h, cx, top, 1.5), 2.2, 1.6, '#9c7a55');
    for (let i = 0; i < 30; i++) {
      const t = i / 29,
        yy = y + h - 3 - t * (y + h - 6 - top);
      blatt(
        cx,
        yy,
        rr(6.5, 9) * (1 - 0.25 * t),
        4.2,
        (i % 2 ? 1 : -1) * rr(38, 78),
        F(t > 0.8 ? '#a9b95d' : '#7a9848', rr(0.82, 1.14)),
        { form: 'oval', ader: [0, 0], hell: 0.28 }
      );
    }
    if (bl)
      for (let k = 0; k < 11; k++)
        bluete(cx + rr(-10, 10), y + rr(5, 19), 4.6, 5, F('#efcb2c', rr(0.92, 1.08)), '#c79a16', {
          form: 'lanz',
          breit: 0.5,
        });
  }
  function matte(x, y, w, h, was, n) {
    const cx = x + w / 2,
      cy = y + h / 2;
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.283,
        q = Math.sqrt(rnd()),
        R = (w / 2 - 4) * (0.86 + 0.14 * Math.sin(a * 5 + 1) * Math.sin(a * 3)),
        t = k / n;
      // the lower layers lie darker
      const r0 = q * R;
      was(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, 0.8 + 0.3 * t);
      if (k === Math.floor(n * 0.45)) dunkel(x, y, w, h, 0.62);
    }
  }
  function dunkel(x, y, w, h, f) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) {
        const o = (j * N + i) * 4;
        P[o] *= f;
        P[o + 1] *= f;
        P[o + 2] *= f;
      }
  }
  const KIES = ['#8d857a', '#a39a8a', '#6f6c66', '#94796a', '#b3a78f', '#7a6257', '#5e6363'];
  function stein(x, y, a, b, w) {
    const c = F(KIES[Math.floor(rnd() * KIES.length)], rr(0.85, 1.12)),
      cw = Math.cos(w),
      sw = Math.sin(w),
      nk = rnd() * 50;
    for (let j = Math.floor(y - a - 1); j <= y + a + 1; j++)
      for (let i = Math.floor(x - a - 1); i <= x + a + 1; i++) {
        const dx = i + 0.5 - x,
          dy = j + 0.5 - y,
          u = (dx * cw + dy * sw) / a,
          v = (-dx * sw + dy * cw) / b,
          q = Math.hypot(u, v),
          d = (1 - q) * b;
        if (d < -0.55) continue;
        punkt(
          i,
          j,
          F(c, 0.7 + 0.42 * ss(1.1, -0.6, q + (dx + dy) / (a * 2.2)) + (rausch(i * 0.7 + nk, j * 0.7) - 0.5) * 0.2),
          clamp(d + 0.55, 0, 1)
        );
      }
  }
  // ---------------- a small slate with a name in chalk: letters as strokes on a 4 × 7 grid (y up, 0 the line, −2 below it) ----------------
  const SCHRIFT = {
    R: [
      [0, 0, 0, 7, 2.6, 7, 3.4, 6, 3.4, 4.6, 2.6, 3.7, 0, 3.7],
      [1.6, 3.7, 3.5, 0],
    ],
    S: [[3.4, 6.1, 2.4, 7, 1, 7, 0.1, 6.1, 0.1, 4.9, 1, 4, 2.5, 3.3, 3.5, 2.4, 3.5, 1, 2.5, 0, 1, 0, 0, 0.9]],
    M: [[0, 0, 0.3, 7, 2.2, 2.6, 4.1, 7, 4.4, 0]],
    T: [
      [0, 7, 4, 7],
      [2, 7, 2, 0],
    ],
    L: [[0.2, 7, 0.2, 0, 3.2, 0]],
    a: [
      [3, 3.6, 2, 4.4, 0.9, 4.2, 0.1, 2.9, 0.1, 1.3, 0.9, 0.1, 2, 0.1, 3, 1.2],
      [3, 4.4, 3, 0.9, 3.6, 0],
    ],
    b: [
      [0.2, 7, 0.2, 0],
      [0.2, 3, 1.1, 4.3, 2.3, 4.3, 3.2, 3, 3.2, 1.3, 2.3, 0, 1.1, 0, 0.2, 1.1],
    ],
    c: [[3, 3.6, 2.1, 4.4, 1, 4.2, 0.1, 2.9, 0.1, 1.3, 1, 0, 2.2, 0, 3.1, 0.8]],
    d: [
      [3, 7, 3, 0],
      [3, 3, 2.1, 4.3, 0.9, 4.2, 0.1, 2.9, 0.1, 1.3, 0.9, 0, 2.1, 0, 3, 1.1],
    ],
    e: [[0.2, 2.3, 3, 2.5, 2.8, 3.8, 1.9, 4.4, 0.9, 4.2, 0.1, 2.9, 0.1, 1.4, 1, 0.1, 2.2, 0, 3.1, 0.7]],
    h: [
      [0.2, 7, 0.2, 0],
      [0.2, 2.8, 1.2, 4.2, 2.3, 4.3, 3, 3.4, 3, 0],
    ],
    i: [
      [0.6, 4.3, 0.6, 0.6, 1.1, 0],
      [0.6, 5.9, 0.65, 6.1],
    ],
    l: [[0.5, 7, 0.5, 0.7, 1.1, 0]],
    m: [
      [0.2, 4.3, 0.2, 0],
      [0.2, 2.9, 1, 4.2, 1.8, 4.2, 2.3, 3.4, 2.3, 0],
      [2.3, 2.9, 3.1, 4.2, 3.9, 4.2, 4.4, 3.4, 4.4, 0],
    ],
    n: [
      [0.2, 4.3, 0.2, 0],
      [0.2, 2.9, 1.2, 4.2, 2.3, 4.3, 3, 3.4, 3, 0],
    ],
    o: [[1.5, 4.4, 0.6, 4, 0.1, 2.9, 0.1, 1.4, 0.7, 0.2, 1.6, 0, 2.6, 0.3, 3.1, 1.4, 3.1, 2.9, 2.5, 4, 1.5, 4.4]],
    r: [
      [0.3, 4.3, 0.3, 0],
      [0.3, 2.7, 1.1, 4, 2.3, 4.3],
    ],
    s: [[2.7, 3.7, 1.8, 4.4, 0.7, 4.2, 0.3, 3.3, 1, 2.5, 2.2, 2, 2.8, 1.2, 2.3, 0.2, 1.1, 0, 0.1, 0.6]],
    t: [
      [1.1, 6, 1.1, 0.8, 1.7, 0, 2.4, 0.2],
      [0, 4.3, 2.3, 4.3],
    ],
    u: [
      [0.2, 4.3, 0.2, 1, 0.9, 0, 2, 0, 3, 1.2],
      [3, 4.3, 3, 0],
    ],
    v: [[0.1, 4.3, 1.6, 0, 3.1, 4.3]],
    y: [
      [0.1, 4.3, 1.6, 0.4],
      [3.1, 4.3, 1.4, -1.2, 0.4, -2],
    ],
    z: [[0.2, 4.2, 2.8, 4.2, 0.1, 0.1, 3, 0.1]],
  };
  const WEIT = { M: 5.4, m: 5.4, i: 1.9, l: 1.9, t: 2.9, r: 2.8, T: 4.6, R: 4.4, S: 4.4, L: 3.9 };
  function schild(x, y, w, h, text) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) {
        // a broken edge, the slate's grain, chalk dust
        const e = Math.min(i - x, x + w - 1 - i, j - y, y + h - 1 - j) - 2.2 * rausch(i * 0.35, j * 0.35);
        if (e < 0) continue;
        punkt(
          i,
          j,
          F('#4a4f52', 0.8 + 0.3 * rausch(i * 0.12, j * 0.5) + 0.14 * rausch(i * 1.1, j * 1.3) + (e < 2 ? 0.22 : 0)),
          clamp(e + 0.4, 0, 1)
        );
      }
    const breit = [...text].reduce((s, c) => s + (WEIT[c] || 4), 0) - 0.8,
      k = Math.min(3.05, (w - 14) / breit);
    let cx = x + (w - breit * k) / 2;
    const y0 = y + h / 2 + 2.9 * k;
    for (const c of text) {
      for (const L of SCHRIFT[c] || []) {
        const Q = [];
        for (let i = 0; i < L.length; i += 2) Q.push([cx + L[i] * k, y0 - L[i + 1] * k]);
        stiel(Q, 1.9, 1.7, '#eceae0', { alpha: 0.92 });
      }
      cx += (WEIT[c] || 4) * k;
    }
  }
  // the colours run on under the clear parts (pull: every coarser level the mean of what is painted; push: what is clear takes it)
  function fuellen(D) {
    const E = [{ n: N, d: D }];
    for (let n = N / 2; n >= 1; n /= 2) {
      const v = E[E.length - 1],
        d = new Float32Array(n * n * 4);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          let a = 0,
            r = 0,
            g = 0,
            b = 0;
          for (const [p, q] of [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
          ]) {
            const o = ((j * 2 + q) * v.n + i * 2 + p) * 4,
              s = v.d[o + 3];
            a += s;
            r += v.d[o] * s;
            g += v.d[o + 1] * s;
            b += v.d[o + 2] * s;
          }
          const o = (j * n + i) * 4;
          if (a > 0) {
            d[o] = r / a;
            d[o + 1] = g / a;
            d[o + 2] = b / a;
          }
          d[o + 3] = Math.min(1, a);
        }
      E.push({ n, d });
    }
    for (let k = E.length - 2; k >= 0; k--) {
      const f = E[k],
        g = E[k + 1];
      for (let j = 0; j < f.n; j++)
        for (let i = 0; i < f.n; i++) {
          const o = (j * f.n + i) * 4,
            q = ((j >> 1) * g.n + (i >> 1)) * 4,
            a = f.d[o + 3];
          if (a >= 1) continue;
          for (let c = 0; c < 3; c++) f.d[o + c] = f.d[o + c] * a + g.d[q + c] * (1 - a);
          if (k > 0) f.d[o + 3] = 1;
        }
    }
  }
  // ---------------- the gravel of a bed: pebbles of 8 to 40 mm of the brook's own colours, seamless, 256 px for KIES_M metres ----------------
  const KIES_M = 0.72;
  let KIESBILD = null;
  function kies() {
    if (KIESBILD) return KIESBILD;
    const n = 256,
      D = new Float32Array(n * n * 3);
    seed = 4242;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const c = F('#4c443a', 0.55 + 0.5 * hash(i, j)),
          o = (j * n + i) * 3;
        D[o] = c[0];
        D[o + 1] = c[1];
        D[o + 2] = c[2];
      }
    // small ones first, the big ones lie on top of them, each with its shade below and its light above
    const L = [];
    for (let k = 0; k < 2300; k++) L.push(rr(1.5, 3.4));
    for (let k = 0; k < 620; k++) L.push(rr(3, 5.6));
    for (let k = 0; k < 130; k++) L.push(rr(5.2, 8.6));
    for (const a of L) {
      const x = rnd() * n,
        y = rnd() * n,
        b = a * rr(0.6, 0.92),
        w = rnd() * 3.1416,
        cw = Math.cos(w),
        sw = Math.sin(w),
        c = F(KIES[Math.floor(rnd() * KIES.length)], rr(0.72, 1.12)),
        nk = rnd() * 60;
      for (let j = Math.floor(y - a - 2); j <= y + a + 3; j++)
        for (let i = Math.floor(x - a - 2); i <= x + a + 3; i++) {
          const o = ((((j % n) + n) % n) * n + (((i % n) + n) % n)) * 3,
            maske = (ox, oy) => {
              const dx = i + 0.5 - x - ox,
                dy = j + 0.5 - y - oy,
                u = (dx * cw + dy * sw) / a,
                v = (-dx * sw + dy * cw) / b;
              return [Math.hypot(u, v), dx, dy];
            },
            [qs] = maske(0.9, 1.2),
            sch = clamp((1.12 - qs) * b + 0.2, 0, 1) * 0.5;
          for (let e = 0; e < 3; e++) D[o + e] *= 1 - sch;
          const [q, dx, dy] = maske(0, 0),
            al = clamp((1 - q) * b + 0.5, 0, 1);
          if (al <= 0) continue;
          const f = F(
            c,
            0.7 + 0.42 * ss(1.15, -0.5, q + (dx + dy) / (a * 2.1)) + (rausch(i * 0.6 + nk, j * 0.6) - 0.5) * 0.18
          );
          for (let e = 0; e < 3; e++) D[o + e] = D[o + e] * (1 - al) + f[e] * al;
        }
    }
    const data = new Uint8ClampedArray(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      for (let e = 0; e < 3; e++) data[i * 4 + e] = D[i * 3 + e] * 255;
      data[i * 4 + 3] = 255;
    }
    return (KIESBILD = { w: n, h: n, data });
  }
  let FERTIG = null;
  // cell by cell: the caller may take a breath between them
  function* malen() {
    if (FERTIG) return FERTIG;
    const Q = new Float32Array(N * N * 4),
      namen = Object.keys(Z);
    for (let i = 0; i < namen.length; i++) {
      const name = namen[i],
        [x, y, w, h] = Z[name];
      P = Q;
      K = [x, y, x + w, y + h];
      seed = 7919 + i * 104729;
      if (MALER[name]) MALER[name](x, y, w, h);
      yield i;
    }
    fuellen(Q);
    const data = new Uint8ClampedArray(N * N * 4);
    for (let i = 0; i < data.length; i++) data[i] = Q[i] * 255;
    P = null;
    return (FERTIG = { w: N, h: N, data });
  }
  function male() {
    const G = malen();
    let r = G.next();
    while (!r.done) r = G.next();
    return r.value;
  }
  return { N, Z, uv, male, malen, kies, KIES_M, SCHILDER, rausch };
})();
