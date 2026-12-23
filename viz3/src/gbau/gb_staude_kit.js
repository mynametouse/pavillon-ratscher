// ===================== natur-stauden 1: the tools the near plants are made with (GBSTAUDEKIT, pure) =====================
// Falko, 22.12.2026: „absolutes Top-Niveau …, was Detailliertheit und wirklich auch Details der Objekte angeht“. The plants of the beds were pictures of
// 128 px on two crossed cards: from two metres melted plasticine. Now each kind is built the way it grows (gb_staude_a.js …: stems, the leaves in
// their places on them, the flower head from its florets) out of pictures of its own leaves and petals, painted here in the browser: veins, a paler
// midrib, teeth, spots, the light side of a fold – colour, height (→ normals), how much light comes through, how it shines.
//   Zelle(w, h)       a picture being painted: .blatt(o) a leaf or petal along a bent midrib, .rund(o) a round lobed leaf or a flower seen from
//                     above, .strich(P, o) a stalk, .punkt(x, y, r, o) a bead; every shape may throw a soft shadow on what lies under it
//   laub(o), blueh(o) the colour of a leaf (veins, patches, margin) and of a petal (streaks, a paler edge) as functions for the shapes
//   ATLAS             the one big picture all kinds share: melde(name, w, h, mal) a cell; male(names) paints; .px colour + alpha, .nx normal.xy + how
//                     much light comes through + shine (half the size)
//   Bau()             the triangles of a plant: .blatt a bent leaf (folded along its midrib), .band a stalk or a spike that always shows its broad side
//                     (round to the eye, two triangles a piece), .teller a flower seen as a dish, .kuppel a dome
// Colours are painted as the eye sees them in soft daylight (sRGB); no three, no page.
export const GBSTAUDEKIT = (() => {
  const { sin, cos, PI, min, max, sqrt, abs, floor, hypot, pow, atan2, round, ceil, exp } = Math,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    misch = (a, b, t) => a + (b - a) * t,
    glatt = (a, b, v) => {
      const t = clamp((v - a) / (b - a || 1e-9), 0, 1);
      return t * t * (3 - 2 * t);
    };
  // random numbers of a seed, one after the other
  function zufall(k) {
    let a = (Math.imul((k | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ 0x5bd1e995) >>> 0;
    const r = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    // between two numbers; round a middle
    r.v = (a0, b0) => a0 + (b0 - a0) * r();
    r.um = (m, d) => m + (r() * 2 - 1) * d;
    return r;
  }
  const HEX = new Map(),
    hex = s => {
      let c = HEX.get(s);
      if (!c) {
        const n = parseInt(s.slice(1), 16);
        HEX.set(s, (c = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]));
      }
      return c;
    },
    lin1 = v => (v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4)),
    lin = s => hex(s).map(lin1);
  // smooth noise 0 … 1 (a fixed table: always the same picture)
  const T = new Float32Array(65536);
  {
    const r = zufall(90210);
    for (let i = 0; i < 65536; i++) T[i] = r();
  }
  function rausch(x, y) {
    const i = floor(x),
      j = floor(y);
    let u = x - i,
      v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const a = ((j & 255) << 8) | (i & 255),
      b = ((j & 255) << 8) | ((i + 1) & 255),
      c = (((j + 1) & 255) << 8) | (i & 255),
      d = (((j + 1) & 255) << 8) | ((i + 1) & 255);
    return (T[a] * (1 - u) + T[b] * u) * (1 - v) + (T[c] * (1 - u) + T[d] * u) * v;
  }

  // ------------------------------------------------ painting ------------------------------------------------
  // the colour a shape's function hands back: r, g, b, height (px)
  const Q = new Float32Array(4);
  class Zelle {
    constructor(w, h) {
      this.w = w;
      this.h = h;
      const n = w * h;
      this.c = new Float32Array(n * 3);
      this.a = new Float32Array(n);
      this.z = new Float32Array(n);
      this.d = new Float32Array(n);
      this.g = new Float32Array(n);
    }
    // one pixel: Q's colour with cover a; d light coming through, g shine
    tupf(i, a, d, g, z0) {
      const a0 = this.a[i],
        b = a + a0 * (1 - a),
        f = a / b,
        c = this.c,
        j = i * 3;
      c[j] += (Q[0] - c[j]) * f;
      c[j + 1] += (Q[1] - c[j + 1]) * f;
      c[j + 2] += (Q[2] - c[j + 2]) * f;
      this.z[i] += (z0 + Q[3] - this.z[i]) * f;
      this.d[i] += (d - this.d[i]) * f;
      this.g[i] += (g - this.g[i]) * f;
      this.a[i] = b;
    }
    dunkel(i, k) {
      const j = i * 3,
        f = 1 - k;
      this.c[j] *= f;
      this.c[j + 1] *= f;
      this.c[j + 2] *= f;
    }
    // a leaf from (x, y) in direction w (0 up the cell, + to the right), l long, b its greatest half breadth, prof(t) 0 … 1 the breadth along it,
    // zahn(t, s) a factor on it (teeth, waves), kerbe(s) how much is missing at its end there (a notched petal), bieg how far the tip bends aside
    // (share of l); far(t, s, X, Y) writes the colour into Q;
    // d, g: light coming through, shine; z: how high it lies; sch: [dx, dy, soft, strength] its shadow on what lies under it
    blatt(o) {
      const {
          x,
          y,
          w = 0,
          l,
          b,
          prof,
          zahn = null,
          kerbe = null,
          bieg = 0,
          far,
          d = 0.5,
          g = 0.4,
          z = 0,
          sch = null,
          a: deck = 1,
        } = o,
        dx = sin(w),
        dy = cos(w),
        W = this.w,
        H = this.h;
      let x0 = 1e9,
        x1 = -1e9,
        y0 = 1e9,
        y1 = -1e9;
      for (let i = 0; i <= 6; i++) {
        const t = i / 6,
          q = bieg * l * t * t,
          X = x + dx * l * t + dy * q,
          Y = y + dy * l * t - dx * q;
        x0 = min(x0, X);
        x1 = max(x1, X);
        y0 = min(y0, Y);
        y1 = max(y1, Y);
      }
      const rs = sch ? max(abs(sch[0]), abs(sch[1])) + sch[2] : 0,
        xa = max(0, floor(x0 - b - 1 - rs)),
        xb = min(W - 1, ceil(x1 + b + 1 + rs)),
        ya = max(0, floor(y0 - b - 1 - rs)),
        yb = min(H - 1, ceil(y1 + b + 1 + rs));
      for (let run = sch ? 0 : 1; run < 2; run++) {
        const ox = run ? 0 : sch[0],
          oy = run ? 0 : sch[1],
          weich = run ? 1 : max(1, sch[2]);
        for (let py = ya; py <= yb; py++)
          for (let px = xa; px <= xb; px++) {
            const ux = px + 0.5 - x - ox,
              uy = py + 0.5 - y - oy,
              t = (ux * dx + uy * dy) / l;
            if (t < -0.03 || t > 1.03) continue;
            const tt = clamp(t, 0, 1),
              st = 2 * bieg * tt,
              q = (ux * dy - uy * dx - bieg * l * tt * tt) / sqrt(1 + st * st);
            if (q > b + weich || q < -b - weich) continue;
            let hb = b * prof(tt);
            if (zahn) hb *= zahn(tt, q);
            const e = hb - abs(q),
              ende = kerbe ? 1 - kerbe(q / b) : 1;
            if (run) {
              const cov = clamp(e + 0.5, 0, 1) * clamp((ende - t) * l + 0.5, 0, 1) * clamp(t * l + 0.5, 0, 1) * deck;
              if (cov <= 0.004) continue;
              Q[3] = 0;
              far(tt, hb > 0.2 ? clamp(q / hb, -1, 1) : 0, px, py, e);
              this.tupf(py * W + px, cov, d, g, z);
            } else {
              const k =
                clamp(e / weich + 0.5, 0, 1) * clamp((1 - t) * l + 0.5, 0, 1) * clamp(t * l + 0.5, 0, 1) * sch[3];
              if (k > 0.004 && this.a[py * W + px] > 0) this.dunkel(py * W + px, k);
            }
          }
      }
    }
    // seen from above round (x, y): R(φ) how far it reaches in the direction φ (0 up, clockwise); far(ρ, φ, X, Y) into Q
    rund(o) {
      const { x, y, r, R = null, far, d = 0.5, g = 0.4, z = 0, sch = null, loch = 0 } = o,
        W = this.w,
        H = this.h,
        rs = sch ? max(abs(sch[0]), abs(sch[1])) + sch[2] : 0,
        xa = max(0, floor(x - r - 1 - rs)),
        xb = min(W - 1, ceil(x + r + 1 + rs)),
        ya = max(0, floor(y - r - 1 - rs)),
        yb = min(H - 1, ceil(y + r + 1 + rs));
      for (let run = sch ? 0 : 1; run < 2; run++) {
        const ox = run ? 0 : sch[0],
          oy = run ? 0 : sch[1],
          weich = run ? 1 : max(1, sch[2]);
        for (let py = ya; py <= yb; py++)
          for (let px = xa; px <= xb; px++) {
            const ux = px + 0.5 - x - ox,
              uy = py + 0.5 - y - oy,
              q = hypot(ux, uy);
            if (q > r + weich) continue;
            const f = atan2(ux, uy),
              rr = r * (R ? R(f) : 1),
              e = rr - q;
            if (run) {
              const cov = clamp(e + 0.5, 0, 1) * (loch ? clamp(q - loch + 0.5, 0, 1) : 1);
              if (cov <= 0.004) continue;
              Q[3] = 0;
              far(rr > 0.1 ? min(1, q / rr) : 0, f, px, py, e);
              this.tupf(py * W + px, cov, d, g, z);
            } else {
              const k = clamp(e / weich + 0.5, 0, 1) * sch[3];
              if (k > 0.004 && this.a[py * W + px] > 0) this.dunkel(py * W + px, k);
            }
          }
      }
    }
    // a stalk along the points P [[x, y], …], half breadth from b0 to b1, round: light in its middle, darker to its sides
    strich(P, { b0, b1 = b0, c, c1 = c, d = 0.2, g = 0.35, z = 0, k = 0.35, sch = null, haar = 0 }) {
      const A = hex(c),
        B = hex(c1),
        n = P.length - 1;
      for (let i = 0; i < n; i++) {
        const [xa, ya] = P[i],
          [xb, yb] = P[i + 1],
          l = hypot(xb - xa, yb - ya) || 1e-3;
        this.blatt({
          x: xa,
          y: ya,
          w: atan2(xb - xa, yb - ya),
          l: l + 0.6,
          b: max(b0, b1),
          prof: t => misch(b0, b1, (i + t) / n) / max(b0, b1),
          far: (t, s, X, Y) => {
            const q = (i + t) / n,
              h = 1 - k * s * s + haar * (rausch(X * 0.9, Y * 0.5) - 0.5) - 0.1 * s;
            Q[0] = misch(A[0], B[0], q) * h;
            Q[1] = misch(A[1], B[1], q) * h;
            Q[2] = misch(A[2], B[2], q) * h;
            Q[3] = b0 * sqrt(max(0, 1 - s * s));
          },
          d,
          g,
          z,
          sch,
        });
      }
    }
    // a bead: a floret's middle, a bud, a berry
    punkt(x, y, r, { c, c1 = null, d = 0.2, g = 0.4, z = 0, sch = null, licht = 0.5, hoch = 1 }) {
      const A = hex(c),
        B = c1 ? hex(c1) : A;
      this.rund({
        x,
        y,
        r,
        far: (q, f) => {
          const h = 1 + licht * (0.5 * (1 - q * q) - 0.3 + 0.22 * q * cos(f + 0.6));
          for (let j = 0; j < 3; j++) Q[j] = clamp(misch(A[j], B[j], q * q) * h, 0, 1);
          Q[3] = hoch * r * sqrt(max(0, 1 - q * q));
        },
        d,
        g,
        z,
        sch,
      });
    }
  }
  // the breadth of common shapes along the leaf
  const PROF = {
    lanz: t => pow(sin(PI * pow(t, 0.72)), 0.9), // lance: broadest a little below the middle
    ei: t => pow(sin(PI * pow(t, 0.52)), 0.72), // egg: broad at the foot
    verkehrt: t => pow(sin(PI * pow(t, 1.6)), 0.7), // broad near the tip
    lineal: t => min(1, pow(t * 9, 0.6)) * pow(max(0, 1 - pow(t, 5)), 0.6), // a strap with a blunt tip
    halm: t => min(1, 0.72 + t * 1.2) * pow(max(0, 1 - pow(t, 2.6)), 0.75), // a blade of grass
    zunge: t => min(1, 0.32 + pow(t, 0.8) * 1.05) * pow(max(0, 1 - pow(t, 7)), 0.5), // a petal: narrow foot, broad blunt tip
    herz: t => (t < 0.15 ? pow(t / 0.15, 0.5) : pow(max(0, 1 - pow((t - 0.15) / 0.85, 1.6)), 0.72)), // a heart: broadest just above its round foot
    bluete: t => pow(sin(PI * pow(0.06 + 0.94 * t, 1.4) * 0.95), 0.6) * pow(max(0, 1 - pow(t, 9)), 0.5), // a petal of a dish: narrow foot, round end
  };
  // teeth along the margin: n on a side, tief how deep; haken: leaning to the tip
  const zahn =
    (n, tief, haken = true) =>
    (t, s) => {
      const x = t * n + (s < 0 ? 0.37 : 0),
        f = x - floor(x);
      return 1 - tief * (haken ? 1 - f : abs(2 * f - 1)) * min(1, (1 - t) * 6 + 0.25);
    };
  // the colour of a leaf: c0 at its foot, c1 at its tip, ader the veins' colour (k how clear, n pairs, auf their slant, bog bent to the tip, w how
  // broad), rib the midrib's half breadth, rand the margin's colour, fleck how patchy, falte one half a little darker (a fold), hoch how much the
  // blade swells between its veins
  function laub(o) {
    const a = hex(o.c0),
      b = hex(o.c1 || o.c0),
      v = hex(o.ader || o.c1 || o.c0),
      r = o.rand ? hex(o.rand) : null,
      {
        n = 6,
        auf = 0.34,
        bog = 0.12,
        k = 0.5,
        w = 0.16,
        rib = 0.08,
        fleck = 0.2,
        falte = 0.08,
        hoch = 1,
        s0 = 0,
        netz = 0.05,
      } = o;
    return (t, s, x, y) => {
      const as = abs(s),
        ph = (t - auf * as + bog * as * as) * n + (s < 0 ? 0.5 : 0),
        f = abs(ph - floor(ph) - 0.5) * 2,
        ve = glatt(1 - w, 1, f) * (1 - as * 0.55) * min(1, (1 - t) * 5),
        mi = 1 - glatt(rib * 0.35, rib * (1.2 - 0.7 * t), as),
        m = rausch(x * 0.05 + s0, y * 0.05 + s0 * 0.7) * 0.62 + rausch(x * 0.19 + s0, y * 0.19) * 0.38 - 0.5,
        fein = (rausch(x * 0.62, y * 0.62) - 0.5) * netz * 2,
        h = 1 + fleck * m + fein + falte * (s > 0 ? 1 : -1) * (1 - 0.4 * as) - 0.1 * (1 - f) * as * k + 0.05 * f * k,
        vk = max(ve * k, mi * min(1, k * 1.35)),
        gelb = m * fleck * 0.5;
      for (let j = 0; j < 3; j++) {
        let c = misch(a[j], b[j], t) * h;
        c += (v[j] - c) * vk;
        if (r) c += (r[j] - c) * glatt(0.82, 1, as) * 0.6;
        Q[j] = c;
      }
      Q[0] = clamp(Q[0] * (1 + gelb), 0, 1);
      Q[1] = clamp(Q[1], 0, 1);
      Q[2] = clamp(Q[2] * (1 - gelb), 0, 1);
      Q[3] = hoch * ((1 - f * f) * (1 - as * as) * 1.6 * k * 2 - mi * 1.6 + (1 - as * as) * 1.2);
    };
  }
  // the colour of a petal: c0 at its foot, c1 its blade, c2 its rim; fine streaks along it (n, k), folds along it (furche)
  function blueh(o) {
    const a = hex(o.c0),
      b = hex(o.c1 || o.c0),
      e = hex(o.c2 || o.c1 || o.c0),
      { n = 9, k = 0.12, furche = 0.05, s0 = 0, uebergang = 0.35, hoch = 1, spitze = 0.75 } = o;
    return (t, s, x, y) => {
      const u = s * n * 0.5,
        st = (rausch(u * 1.7 + s0, t * 3.1 + s0) - 0.5) * 2,
        fu = cos(u * 2 * PI * 0.5),
        m = rausch(x * 0.06 + s0, y * 0.06) - 0.5,
        h = 1 + k * st + furche * fu + 0.08 * m - 0.05 * s,
        f1 = glatt(0, uebergang, t),
        f2 = glatt(spitze, 1, max(t, abs(s) * 0.96));
      for (let j = 0; j < 3; j++) {
        let c = misch(a[j], b[j], f1);
        c = misch(c, e[j], f2) * h;
        Q[j] = clamp(c, 0, 1);
      }
      Q[3] = hoch * (fu * 0.8 + st * 0.5);
    };
  }
  // one plain colour with a little grain
  const glatte = (c, k = 0.1, c1 = c) => {
    const a = hex(c),
      b = hex(c1);
    return (t, s, x, y) => {
      const h = 1 + k * (rausch(x * 0.23, y * 0.23) - 0.5) * 2 - 0.1 * s * s;
      for (let j = 0; j < 3; j++) Q[j] = clamp(misch(a[j], b[j], t) * h, 0, 1);
      Q[3] = 0;
    };
  };

  // ------------------------------------------------ the big picture ------------------------------------------------
  const NX = 2048, // the big picture: width, height
    NY = 3072,
    RAND = 8, // clear pixels round a cell (cells lie on a grid of 8): the smaller pictures of the distance do not mix neighbours
    CELLS = new Map(); // name → { w, h, mal, x, y, ok, st }
  let gepackt = false;
  const ATLAS = {
    n: NX,
    m: NY,
    px: null,
    nx: null,
    klein: null, // px at a half, a quarter, an eighth – for the pictures of the distance (gb_staude_karte.js)
    gemalt: 0,
    ms: 0,
    v: 0, // goes up with every change
    melde(name, w, h, mal, st = 1) {
      if (CELLS.has(name)) return;
      CELLS.set(name, { name, w, h, mal, st, x: 0, y: 0, ok: false });
      gepackt = false;
    },
    // the places of all cells: rows, the tallest first
    packe() {
      if (gepackt) return;
      const L = [...CELLS.values()].sort((a, b) => b.h - a.h || b.w - a.w || (a.name < b.name ? -1 : 1));
      let x = 0,
        y = 0,
        zh = 0;
      for (const c of L) {
        const w = c.w + 2 * RAND,
          h = c.h + 2 * RAND;
        if (x + w > NX) {
          x = 0;
          y += zh;
          zh = 0;
        }
        c.x = x + RAND;
        c.y = y + RAND;
        x += w;
        zh = max(zh, h);
      }
      ATLAS.voll = (y + zh) / NY;
      gepackt = true;
    },
    voll: 0,
    zelle(name) {
      ATLAS.packe();
      const c = CELLS.get(name);
      if (!c) throw new Error('Staude: keine Zelle ' + name);
      return c;
    },
    // u0, v0, u1, v1 of a cell
    uv(name) {
      const c = ATLAS.zelle(name);
      return [c.x / NX, c.y / NY, (c.x + c.w) / NX, (c.y + c.h) / NY];
    },
    fehlt: names => names.filter(n => !ATLAS.zelle(n).ok),
    // paints one cell (a few milliseconds)
    male(name) {
      const c = ATLAS.zelle(name);
      if (c.ok) return false;
      if (!ATLAS.px) {
        ATLAS.px = new Uint8Array(NX * NY * 4);
        ATLAS.nx = new Uint8Array((NX / 2) * (NY / 2) * 4);
        ATLAS.klein = [1, 2, 3].map(l => new Uint8Array((NX >> l) * (NY >> l) * 4));
        for (let i = 0; i < ATLAS.nx.length; i += 4) {
          ATLAS.nx[i] = ATLAS.nx[i + 1] = 128;
          ATLAS.nx[i + 2] = 90;
          ATLAS.nx[i + 3] = 90;
        }
      }
      const Z = new Zelle(c.w, c.h);
      let s = 0;
      for (let i = 0; i < name.length; i++) s = (Math.imul(s, 31) + name.charCodeAt(i)) | 0;
      c.mal(Z, zufall(s), c);
      schreibe(Z, c);
      c.ok = true;
      ATLAS.gemalt++;
      ATLAS.v++;
      return true;
    },
  };
  // a painted cell into the big picture: what is clear takes the colour of what lies nearest (no pale or dark fringe when it gets small)
  function schreibe(Z, c) {
    const W = c.w + 2 * RAND,
      H = c.h + 2 * RAND,
      F = [];
    let w = W,
      h = H,
      C = new Float32Array(w * h * 4);
    for (let y = 0; y < Z.h; y++)
      for (let x = 0; x < Z.w; x++) {
        const i = y * Z.w + x,
          a = Z.a[i],
          j = ((y + RAND) * W + x + RAND) * 4;
        if (a <= 0) continue;
        C[j] = Z.c[i * 3] * a;
        C[j + 1] = Z.c[i * 3 + 1] * a;
        C[j + 2] = Z.c[i * 3 + 2] * a;
        C[j + 3] = a;
      }
    F.push([C, w, h]);
    while (w > 1 || h > 1) {
      const w2 = max(1, (w + 1) >> 1),
        h2 = max(1, (h + 1) >> 1),
        D = new Float32Array(w2 * h2 * 4);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4,
            j = ((y >> 1) * w2 + (x >> 1)) * 4;
          D[j] += C[i];
          D[j + 1] += C[i + 1];
          D[j + 2] += C[i + 2];
          D[j + 3] += C[i + 3];
        }
      for (let i = 0; i < D.length; i += 4) {
        const a = D[i + 3];
        if (a > 1) for (let j = 0; j < 4; j++) D[i + j] /= a;
      }
      C = D;
      w = w2;
      h = h2;
      F.push([C, w, h]);
    }
    for (let l = F.length - 2; l >= 0; l--) {
      const [A, wa, ha] = F[l],
        [B, wb] = F[l + 1];
      for (let y = 0; y < ha; y++)
        for (let x = 0; x < wa; x++) {
          const i = (y * wa + x) * 4,
            a = A[i + 3];
          if (a >= 1) continue;
          const j = ((y >> 1) * wb + (x >> 1)) * 4,
            f = 1 - a;
          A[i] += B[j] * f;
          A[i + 1] += B[j + 1] * f;
          A[i + 2] += B[j + 2] * f;
          A[i + 3] = 1;
        }
    }
    const [E] = F[0],
      { px, nx } = ATLAS,
      X0 = c.x - RAND,
      Y0 = c.y - RAND;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4,
          j = ((Y0 + y) * NX + X0 + x) * 4,
          zx = x - RAND,
          zy = y - RAND,
          a = zx >= 0 && zy >= 0 && zx < Z.w && zy < Z.h ? Z.a[zy * Z.w + zx] : 0;
        px[j] = round(clamp(E[i], 0, 1) * 255);
        px[j + 1] = round(clamp(E[i + 1], 0, 1) * 255);
        px[j + 2] = round(clamp(E[i + 2], 0, 1) * 255);
        px[j + 3] = round(a * 255);
      }
    // … and its smaller copies
    for (let l = 1; l <= 3; l++) {
      const o = l > 1 ? ATLAS.klein[l - 2] : px,
        q = ATLAS.klein[l - 1],
        n = NX >> (l - 1),
        m = NX >> l;
      for (let y = Y0 >> l; y < (Y0 + H) >> l; y++)
        for (let x = X0 >> l; x < (X0 + W) >> l; x++) {
          const i = (y * 2 * n + x * 2) * 4,
            j = (y * m + x) * 4;
          for (let k = 0; k < 4; k++)
            q[j + k] = (o[i + k] + o[i + 4 + k] + o[i + n * 4 + k] + o[i + n * 4 + 4 + k] + 2) >> 2;
        }
    }
    // normals from the heights, in half the size
    const st = 0.55 * c.st,
      n2 = NX / 2,
      hz = (x, y, z0) => {
        x = clamp(x, 0, Z.w - 1);
        y = clamp(y, 0, Z.h - 1);
        const i = y * Z.w + x;
        return Z.a[i] > 0.3 ? Z.z[i] : z0;
      };
    for (let y = 0; y < Z.h >> 1; y++)
      for (let x = 0; x < Z.w >> 1; x++) {
        const X = x * 2,
          Y = y * 2,
          i = Y * Z.w + X;
        let a = Z.a[i] + Z.a[i + 1] + Z.a[i + Z.w] + Z.a[i + Z.w + 1];
        const j = (((c.y >> 1) + y) * n2 + (c.x >> 1) + x) * 4;
        if (a < 0.2) continue;
        const z0 = Z.z[i],
          gx = clamp((hz(X + 2, Y, z0) - hz(X - 1, Y, z0)) * st * 0.4, -1.2, 1.2),
          gy = clamp((hz(X, Y + 2, z0) - hz(X, Y - 1, z0)) * st * 0.4, -1.2, 1.2),
          q = 1 / sqrt(1 + gx * gx + gy * gy);
        nx[j] = round((-gx * q * 0.5 + 0.5) * 255);
        nx[j + 1] = round((-gy * q * 0.5 + 0.5) * 255);
        nx[j + 2] = round(clamp(Z.d[i], 0, 1) * 255);
        nx[j + 3] = round(clamp(Z.g[i], 0, 1) * 255);
        a = 0;
      }
  }

  // ------------------------------------------------ building ------------------------------------------------
  const norm = v => {
      const l = hypot(v[0], v[1], v[2]) || 1;
      return [v[0] / l, v[1] / l, v[2] / l];
    },
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dreh = (v, k, w) => {
      // v turned round the unit axis k by w
      const c = cos(w),
        s = sin(w),
        d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c),
        q = kreuz(k, v);
      return [v[0] * c + q[0] * s + k[0] * d, v[1] * c + q[1] * s + k[1] * d, v[2] * c + q[2] * s + k[2] * d];
    },
    // the direction with azimuth a (0 = +x) and height above the ground el
    richt = (a, el) => [cos(a) * cos(el), sin(el), sin(a) * cos(el)];
  // The plant stands at 0, y up, metres. A corner: position, normal (a band: the direction of its axis), picture, tint r g b (1 = as painted) and
  // the shade of its place (1 open … 0 deep inside), wind, half breadth of a band (0: a leaf), shine, light coming through (factors).
  class Bau {
    constructor() {
      this.P = [];
      this.N = [];
      this.U = [];
      this.F = [];
      this.Z = [];
      this.I = [];
      this.blueten = [];
      this.n = 0;
      this.ao = null; // (x, y, z) → 0 … 1, set by the plant's builder
      this.wind = null; // (x, y, z) → 0 … 1
      this.zellen = new Set();
    }
    uv(name) {
      this.zellen.add(name);
      return ATLAS.uv(name);
    }
    ecke(p, n, u, v, f, br = 0, gl = 1, du = 1) {
      this.P.push(p[0], p[1], p[2]);
      this.N.push(n[0], n[1], n[2]);
      this.U.push(u, v);
      const ao = (this.ao ? this.ao(p[0], p[1], p[2]) : 1) * (f[3] ?? 1);
      this.F.push(f[0], f[1], f[2], clamp(ao, 0.04, 1));
      this.Z.push(this.wind ? this.wind(p[0], p[1], p[2]) : 0, br, gl, du);
      return this.n++;
    }
    // a leaf: from p in direction d, its upper side towards n; l long, b half broad; bog how much it bends down on its way (rad), seg pieces, falte
    // the fold along the midrib (rad); f its tint [r, g, b, shade]; f1 at the tip; dreh a twist along it (rad)
    blatt(o) {
      const {
          p,
          d,
          l,
          b,
          zelle,
          f,
          f1 = f,
          seg = 1,
          falte = 0,
          bog = 0,
          drall = 0,
          gl = 1,
          du = 1,
          b1 = b,
          kurve = null,
        } = o,
        [u0, v0, u1, v1] = this.uv(zelle);
      let t = norm(d),
        s = norm(kreuz(t, o.n || [0, 1, 0])),
        q = p.slice();
      if (!Number.isFinite(s[0]) || hypot(s[0], s[1], s[2]) < 0.5) s = [1, 0, 0];
      const spalt = falte ? 3 : 2,
        I0 = this.n,
        cf = cos(falte),
        sf = sin(falte);
      for (let i = 0; i <= seg; i++) {
        const k = i / seg;
        let sd = s;
        if (drall) sd = dreh(s, t, drall * k);
        const n = kreuz(sd, t),
          B = misch(b, b1, k),
          fk = [misch(f[0], f1[0], k), misch(f[1], f1[1], k), misch(f[2], f1[2], k), misch(f[3] ?? 1, f1[3] ?? 1, k)],
          v = misch(v0, v1, k);
        if (falte) {
          const L = [0, 1, 2].map(j => q[j] - sd[j] * B * cf + n[j] * B * sf),
            R = [0, 1, 2].map(j => q[j] + sd[j] * B * cf + n[j] * B * sf);
          this.ecke(
            L,
            [0, 1, 2].map(j => n[j] * cf + sd[j] * sf),
            u0,
            v,
            fk,
            0,
            gl,
            du
          );
          this.ecke(q, n, (u0 + u1) / 2, v, fk, 0, gl, du);
          this.ecke(
            R,
            [0, 1, 2].map(j => n[j] * cf - sd[j] * sf),
            u1,
            v,
            fk,
            0,
            gl,
            du
          );
        } else {
          this.ecke(
            [0, 1, 2].map(j => q[j] - sd[j] * B),
            n,
            u0,
            v,
            fk,
            0,
            gl,
            du
          );
          this.ecke(
            [0, 1, 2].map(j => q[j] + sd[j] * B),
            n,
            u1,
            v,
            fk,
            0,
            gl,
            du
          );
        }
        if (i < seg) {
          const w = kurve ? kurve[i] : bog / seg;
          // half the bend before the piece, half after it
          t = dreh(t, s, -w / 2);
          for (let j = 0; j < 3; j++) q[j] += (t[j] * l) / seg;
          t = dreh(t, s, -w / 2);
        }
      }
      for (let i = 0; i < seg; i++)
        for (let j = 0; j < spalt - 1; j++) {
          const a = I0 + i * spalt + j;
          this.I.push(a, a + 1, a + spalt + 1, a, a + spalt + 1, a + spalt);
        }
      return q;
    }
    // a stalk, a spike, a plume: a band along the points P that turns its broad side to whoever looks; r half breadths, f tints per point (or one),
    // v: the part of the cell along it
    band(o) {
      const { P, r, zelle, f, v = [0, 1], gl = 1, du = 1, links = false } = o,
        [u0, v0, u1, v1] = this.uv(zelle),
        n = P.length,
        I0 = this.n;
      let L = 0;
      const S = [0];
      for (let i = 1; i < n; i++)
        S.push((L += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])));
      for (let i = 0; i < n; i++) {
        const a = P[max(0, i - 1)],
          b = P[min(n - 1, i + 1)],
          t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
          k = L ? S[i] / L : 0,
          V = misch(v0, v1, misch(v[0], v[1], k)),
          R = Array.isArray(r) ? r[min(i, r.length - 1)] : r,
          fk = Array.isArray(f[0]) ? f[min(i, f.length - 1)] : f;
        this.ecke(P[i], t, links ? u1 : u0, V, fk, -R, gl, du);
        this.ecke(P[i], t, links ? u0 : u1, V, fk, R, gl, du);
      }
      for (let i = 0; i < n - 1; i++) {
        const a = I0 + i * 2;
        this.I.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    }
    // a flower or a head seen as a dish: round c, facing n, radius r; hoch how much higher its rim lies (share of r; < 0: hanging), seg corners, ringe
    // more rings with their heights [[ρ, height], …]
    teller(o) {
      const { c, n, r, zelle, f, f1 = f, hoch = 0, seg = 8, gl = 1, du = 1, w0 = 0, ringe = null, well = 0, k = 0 } = o,
        [u0, v0, u1, v1] = this.uv(zelle),
        N = norm(n),
        a = norm(abs(N[1]) < 0.9 ? kreuz(N, [0, 1, 0]) : kreuz(N, [1, 0, 0])),
        b = kreuz(N, a),
        uc = (u0 + u1) / 2,
        vc = (v0 + v1) / 2,
        M = this.ecke(c, N, uc, vc, f, 0, gl, du),
        L = ringe || [[1, hoch]];
      let vor = null;
      for (let j = 0; j < L.length; j++) {
        const [q, h] = L[j],
          I0 = this.n,
          hv = j ? L[j - 1] : [0, 0],
          st = atan2(h - hv[1], q - hv[0]), // the slope of this ring
          fk = [misch(f[0], f1[0], q), misch(f[1], f1[1], q), misch(f[2], f1[2], q), misch(f[3] ?? 1, f1[3] ?? 1, q)];
        for (let i = 0; i < seg; i++) {
          const w = w0 + (i / seg) * 2 * PI,
            cw = cos(w),
            sw = sin(w),
            hh = h + (well ? well * sin(i * 2.4 + k) * q : 0),
            R = r / (seg < 7 ? cos(PI / seg) * 0.5 + 0.5 : 1);
          this.ecke(
            [0, 1, 2].map(m => c[m] + (a[m] * cw + b[m] * sw) * R * q + N[m] * r * hh),
            norm([0, 1, 2].map(m => N[m] * cos(st) - (a[m] * cw + b[m] * sw) * sin(st))),
            uc + ((u1 - u0) / 2) * cw * q,
            vc + ((v1 - v0) / 2) * sw * q,
            fk,
            0,
            gl,
            du
          );
        }
        for (let i = 0; i < seg; i++) {
          const x = I0 + i,
            y = I0 + ((i + 1) % seg);
          if (vor === null) this.I.push(M, x, y);
          else this.I.push(vor + i, x, y, vor + i, y, vor + ((i + 1) % seg));
        }
        vor = I0;
      }
    }
    // a dome over c, facing n: radius r, height h; the cell lies on it from its top
    kuppel(o) {
      const { c, n, r, h, zelle, f, seg = 7, ringe = 2, gl = 1, du = 0, tief = 0, w0 = 0 } = o,
        L = [];
      for (let i = 1; i <= ringe; i++) {
        const w = (i / ringe) * (PI / 2 + tief);
        L.push([sin(w), (cos(w) * h - h) / r]);
      }
      const N = norm(n);
      this.teller({
        c: [0, 1, 2].map(m => c[m] + N[m] * h),
        n,
        r,
        zelle,
        f,
        f1: [f[0], f[1], f[2], (f[3] ?? 1) * 0.72],
        seg,
        gl,
        du,
        w0,
        ringe: L,
      });
    }
    // an open flower for the insects: where, which way it looks, how far one can crawl on it
    offen(p, n, r) {
      this.blueten.push({ x: p[0], y: p[1], z: p[2], n: norm(n), r });
    }
    fertig() {
      let h = 0,
        b = 0;
      for (let i = 0; i < this.P.length; i += 3) {
        // what bends below its foot lies on the ground
        if (this.P[i + 1] < 0.003) this.P[i + 1] = 0.003 + (this.P[i + 1] - 0.003) * 0.08;
        h = max(h, this.P[i + 1]);
        b = max(b, hypot(this.P[i], this.P[i + 2]));
      }
      return {
        n: this.n,
        tris: this.I.length / 3,
        pos: new Float32Array(this.P),
        nor: new Float32Array(this.N),
        uv: new Float32Array(this.U),
        far: new Float32Array(this.F),
        zus: new Float32Array(this.Z),
        idx: new Uint32Array(this.I),
        blueten: this.blueten,
        zellen: [...this.zellen],
        hoch: h,
        breit: b,
      };
    }
  }
  return {
    Zelle,
    Bau,
    ATLAS,
    Q,
    PROF,
    zahn,
    laub,
    blueh,
    glatte,
    zufall,
    rausch,
    hex,
    lin,
    lin1,
    clamp,
    misch,
    glatt,
    norm,
    kreuz,
    dreh,
    richt,
    exp,
  };
})();
