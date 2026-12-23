// ===================== natur-verweilen: smoke and steam as many small pale clouds (GGRAUCH, pure – imports nothing) =====================
// Seen in the night pictures of 23.12.2026: single star-shaped orange patches stood over the fire. Real smoke is a plume: a great many small wisps, each hardly
// there, that rise quickly over the flames, slow down, drift with the air all in the same bends, grow and lose themselves. Red from the fire only just over
// it; above one's head grey, by night darker than one thinks. gg/gg_feuer.js draws them in one go, two fields (smoke, steam).
//   GGRAUCH.bild(n)                 four little clouds, 2 × 2, n × n pixels: opacity only (Uint8, one byte each)
//   GGRAUCH.neu(art, x, y, z, R)    a wisp: art 0 smoke over an open fire, 1 smoke from a flue, 2 steam; R: random numbers
//   GGRAUCH.schritt(p, dt, T)       moves it on; false: it is gone. T: the garden's seconds (all bend alike)
//   GGRAUCH.sicht(p, hell, aus)     aus = [r, g, b (linear), opacity, width in metres]; hell: how light the day is, 0 … 1
export const GGRAUCH = (() => {
  const { sin, cos, max, min, floor, exp, pow, hypot, PI } = Math;
  const glatt = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  // ---------------- the little clouds ----------------
  const wurf = (x, y) => {
    const s = sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - floor(s);
  };
  function rausch(x, y) {
    const i = floor(x),
      j = floor(y),
      u = glatt(x - i),
      v = glatt(y - j),
      a = wurf(i, j) + (wurf(i + 1, j) - wurf(i, j)) * u,
      b = wurf(i, j + 1) + (wurf(i + 1, j + 1) - wurf(i, j + 1)) * u;
    return a + (b - a) * v;
  }
  const wolkig = (x, y) =>
    0.52 * rausch(x, y) +
    0.27 * rausch(x * 2.1 + 3.7, y * 2.1 + 1.3) +
    0.14 * rausch(x * 4.3 + 9.2, y * 4.3 + 5.1) +
    0.07 * rausch(x * 8.9, y * 8.9 + 2.2);
  function bild(n = 256) {
    const A = new Uint8ClampedArray(n * n),
      h = n / 2;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const k = (x >= h ? 1 : 0) + (y >= h ? 2 : 0),
          u = (((x % h) + 0.5) / h) * 2 - 1,
          v = (((y % h) + 0.5) / h) * 2 - 1,
          // its outline is pushed about by a slow noise: no two alike, none round, none with points
          a = u + (wolkig(u * 1.4 + k * 17, v * 1.4) - 0.5) * 0.7,
          b = v + (wolkig(u * 1.4 + 31, v * 1.4 + k * 13) - 0.5) * 0.7,
          r = hypot(a, b),
          rand = glatt((1 - hypot(u, v)) / 0.35),
          kern = pow(max(0, 1 - r * r * 1.15), 1.6);
        A[y * n + x] = 255 * min(1, kern * rand * (0.35 + 1.05 * wolkig(u * 2.6 + k * 7, v * 2.6 + 11)));
      }
    return A;
  }
  // ---------------- one wisp ----------------
  const ART = [
    // life (s), speed at first and later (m/s), width from … to (m), opacity, spread at its birth (m)
    { life: 6.5, v0: 1.25, v1: 0.42, w0: 0.15, w1: 1.05, o: 0.2, weit: 0.13 },
    { life: 6.5, v0: 0.95, v1: 0.45, w0: 0.13, w1: 0.95, o: 0.24, weit: 0.045 },
    { life: 2.4, v0: 0.8, v1: 0.45, w0: 0.18, w1: 0.62, o: 0.3, weit: 0.1 },
  ];
  function neu(art, x, y, z, R = Math.random) {
    const A = ART[art],
      a = R() * 2 * PI,
      r = Math.sqrt(R()) * A.weit;
    return {
      art,
      x: x + cos(a) * r,
      y: y + sin(a) * r,
      z,
      z0: z,
      t: 0,
      life: A.life * (0.75 + 0.5 * R()),
      vx: (R() - 0.5) * 0.09,
      vy: (R() - 0.5) * 0.09,
      hub: 0.85 + 0.3 * R(),
      dreh: R() * 2 * PI,
      dv: (R() - 0.5) * 0.7,
      bild: floor(R() * 4) % 4,
      gross: 0.75 + 0.5 * R(),
    };
  }
  function schritt(p, dt, T) {
    const A = ART[p.art];
    p.t += dt;
    if (p.t >= p.life) return false;
    const h = p.z - p.z0,
      // the air: hardly moves at the ground, carries it off higher up, and swings – the whole plume bends as one
      wind = 0.04 + 0.09 * min(3, h);
    p.x += (p.vx + wind + 0.11 * sin(h * 1.5 - T * 0.75) * min(1, h * 1.4)) * dt;
    p.y += (p.vy + 0.35 * wind + 0.09 * sin(h * 1.15 - T * 0.55 + 1.7) * min(1, h * 1.4)) * dt;
    p.z += (A.v1 + (A.v0 - A.v1) * exp(-p.t * 1.1)) * p.hub * dt;
    p.dreh += p.dv * dt;
    return true;
  }
  function sicht(p, hell, aus) {
    const A = ART[p.art],
      u = p.t / p.life,
      h = p.z - p.z0;
    // light grey, a little blue in the shade of the night; steam nearly white
    const [r, g, b] = p.art === 2 ? [0.88, 0.89, 0.9] : [0.46, 0.45, 0.44],
      nacht = 1 - hell;
    aus[0] = r * hell;
    aus[1] = g * (hell + 0.004 * nacht);
    aus[2] = b * (hell + 0.02 * nacht);
    if (p.art === 0) {
      // the fire lights it from below: over at 0.9 m above the flames, so nothing above one's head is red
      const f = pow(max(0, 1 - h / 0.9), 2) * nacht;
      aus[0] += 0.2 * f;
      aus[1] += 0.085 * f;
      aus[2] += 0.03 * f;
    }
    aus[3] = A.o * glatt(min(1, u / 0.12)) * pow(1 - u, 1.25) * (p.art === 0 ? 0.6 + 0.4 * min(1, h) : 1);
    aus[4] = (A.w0 + (A.w1 - A.w0) * pow(u, 0.7)) * p.gross;
    return aus;
  }
  // how many a second: over an open fire, from a flue; far away (d metres) fewer
  const rate = (art, d) => (art === 0 ? 11 : 9) * (d < 18 ? 1 : d < 45 ? 0.6 : d < 90 ? 0.25 : 0);
  return { ART, bild, neu, schritt, sicht, rate };
})();
