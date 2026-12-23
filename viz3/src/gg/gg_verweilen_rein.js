// ===================== natur-verweilen: spending time in the garden – the reckoning (GGVREIN, pure) =====================
// Falko, 23.12.2026: „… auch tagsüber in der Hängematte liegen, die Seele baumeln lassen, vielleicht im Buch blättern, um einfach mal ein Gefühl
// dafür zu bekommen, wie es ist, … Zeit in dem Garten zu verbringen“. What gg/gg_verweilen.js and gg/gg_verweilen_matte.js need as numbers:
//   pendel({ H, z, k })          a body hanging under two hooks at height H, its middle at height z, k its radius of gyration about its long
//                                axis: { L, T } – the length and the time of a small swing (s): 2π·√((L² + k²) / (g·L))
//   schwing(s, dt, P, o)         one step of that pendulum: s { w: angle (rad), v: rad/s }; the cloth and the air take the swing away
//   form(t, q, last)             the hammock's cloth: t −1…1 along it, q −1…1 across it, last 0 (empty) … 1 (somebody lies in it) → [x, y, z]
//   stange(last)                 where the spreader bars and the rings are: { x, z, rx, rz } (the other end mirrored)
//   blick(auge, yaw, baeume)     where one looks when one lies down: into the crown over one's head, or just over one's feet → { pitch, krone }
//   ziel(t0, el, grad, faellt)   the next moment the sun sinks below (rises above) `grad` degrees; el(t) its height
//   fahrt(t0, t1, el)            the way there in 30 to 60 seconds, slowest while the light is at its best: { dauer, bei(s) → t }
//   lichter(L, fahrt, el)        when each lamp, candle and fire comes on: one after the other, the near ones first → [{ key, s }]
//   naeher(z, z1, dt)            the eye going nearer, softly;  atmen(t) −1…1, one breath in 5.4 s
// No page, no three: viz3/test/unit/natur_verweilen.test.mjs reads this file as it is.
export const GGVREIN = (() => {
  const G = 9.81,
    { sin, cos, PI, sqrt, abs, max, min, pow, atan2, hypot, sign } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    misch = (a, b, k) => a + (b - a) * k,
    glatt = k => {
      const c = clamp(k, 0, 1);
      return c * c * (3 - 2 * c);
    };
  // ---------------- the pendulum ----------------
  function pendel({ H, z, k = 0.13 }) {
    const L = max(0.05, H - z);
    return { L, k, T: 2 * PI * sqrt((L * L + k * k) / (G * L)) };
  }
  // o.zug: damping by the cloth and the air (1/s), o.reib: the rope's friction at the hooks (rad/s²) – it brings the last small swings to rest
  function schwing(s, dt, P, o = {}) {
    const zug = o.zug ?? 0.085,
      reib = o.reib ?? 0.012,
      f = (G * P.L) / (P.L * P.L + P.k * P.k),
      n = max(1, Math.ceil(dt / 0.004)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      let a = -f * sin(s.w) - 2 * zug * s.v;
      // dry friction: it stops the hammock, it never pushes it
      if (abs(s.v) > reib * h) a -= sign(s.v) * reib;
      else if (abs(f * sin(s.w)) < reib * 1.5) {
        s.v = 0;
        continue;
      }
      s.v += a * h;
      s.w += s.v * h;
    }
    return s;
  }
  // how far it still swings (rad): from its height and speed
  const weite = (s, P) => sqrt(s.w * s.w + (s.v * s.v * (P.L * P.L + P.k * P.k)) / (G * P.L));
  // ---------------- the cloth ----------------
  // The stand of gg/gg_dinge_daten.js BAU.haengematte: hooks at x ±1.497, z 1.139; empty the bars hang at ±1.0, 0.99 and the cloth sags 0.30 m.
  // With somebody in it the ropes are steeper (the bars lower and a little further out, at the same distance from the hooks), the middle of the
  // cloth carries the body – its edges stay up beside one: that is what curls around.
  const HAKEN = { x: 1.497, z: 1.139 };
  // Is there a tree at either end? B: trees in the hammock's own frame [{ x, y, r }] (x along it, r the trunk) → [left, right], each { p: where the
  // rope meets the bark, m: the trunk's middle, r }, or null: then it stays in its stand. A tree counts 0.35 to 3.2 m beyond the hook, near the line;
  // the rope goes on as the cords pull it, about 22° upwards.
  function zwischen(B) {
    const seite = s => {
      let best = null;
      for (const b of B) {
        const x = b.x * s - HAKEN.x;
        if (x < 0.35 || x > 3.2 || Math.abs(b.y) > 0.32 * (x + 0.8)) continue;
        if (!best || x < best.x) best = { x, b };
      }
      if (!best) return null;
      const b = best.b,
        dx = b.x - s * HAKEN.x,
        l = Math.hypot(dx, b.y),
        k = (l - b.r) / l;
      return { p: [s * HAKEN.x + dx * k, b.y * k, HAKEN.z + 0.4 * (l - b.r)], m: [b.x, b.y], r: b.r };
    };
    const a = seite(-1),
      c = seite(1);
    return a && c ? [a, c] : null;
  }
  const stange = last => ({
    x: misch(1.0, 1.022, last),
    z: misch(0.99, 0.93, last),
    rx: misch(1.36, 1.372, last),
    rz: misch(1.085, 1.07, last),
  });
  function form(t, q, last) {
    const S = stange(last),
      tief = max(0, 1 - t * t),
      // empty: as the thing is built
      y0 = q * (0.47 - 0.03 * tief),
      z0 = -0.3 * pow(tief, 0.9) + 0.06 * q * q * pow(tief, 0.6);
    if (last <= 0) return [t * S.x, y0, S.z + z0];
    // loaded: a trough as wide as a body, the edges nearly straight from bar to bar and drawn in
    const aq = abs(q),
      eng = 0.47 - 0.125 * pow(tief, 0.7),
      rund = pow(aq, 2.6), // flat under the back, then up
      y1 = sign(q) * eng * (aq < 1e-6 ? 0 : pow(aq, 0.92)),
      kante = -0.018 * tief,
      grund = -0.3 * pow(tief, 0.95),
      z1 = grund + (kante - grund) * rund,
      k = clamp(last, 0, 1);
    return [t * S.x, misch(y0, y1, k), S.z + misch(z0, z1, k)];
  }
  // ---------------- where one looks ----------------
  // baeume: [{ x, y, h, w }] (m; w the crown's width). Lying under a crown one looks up into it; a crown a few steps ahead draws the eye too
  function blick(auge, yaw, baeume) {
    let best = null;
    for (const b of baeume || []) {
      if (!(b.h > auge.z + 1.6)) continue;
      const dx = b.x - auge.x,
        dy = b.y - auge.y,
        d = hypot(dx, dy),
        r = max(0.6, (b.w || 2) / 2);
      if (d < r + 0.6) {
        const g = 100 - d;
        if (!best || g > best.g) best = { g, pitch: 46, krone: true };
        continue;
      }
      let a = (atan2(dx, dy) * 180) / PI - yaw;
      a = ((a % 360) + 540) % 360;
      a = abs(a - 180);
      if (d < r + 5 && a < 42) {
        const g = 20 - d - a / 20;
        if (!best || g > best.g)
          best = { g, pitch: clamp((atan2(b.h * 0.62 - auge.z, d) * 180) / PI, 14, 42), krone: true };
      }
    }
    return best ? { pitch: Math.round(best.pitch), krone: true } : { pitch: 13, krone: false };
  }
  // ---------------- till the evening ----------------
  function ziel(t0, el, grad, faellt = true) {
    const drueber = t => (faellt ? el(t) - grad : grad - el(t));
    let a = t0,
      war = drueber(t0) > 0;
    for (let m = 5; m <= 1500; m += 5) {
      const b = t0 + m,
        ist = drueber(b) > 0;
      if (war && !ist) {
        let lo = a,
          hi = b;
        for (let i = 0; i < 14; i++) {
          const c = (lo + hi) / 2;
          if (drueber(c) > 0) lo = c;
          else hi = c;
        }
        return hi;
      }
      war = ist;
      a = b;
    }
    return null;
  }
  // how much of the time each minute gets: the high sun passes quickly, the low sun and dusk take their time, most of all the minutes in which the sun
  // touches the hills and the lights come on
  const gewicht = h => 1 + 3 * glatt((14 - h) / 12) * glatt((h + 14) / 4) + 3.6 * Math.exp(-pow((h - 1) / 2.6, 2));
  function fahrt(t0, t1, el, dauer) {
    const N = 240,
      T = new Float64Array(N + 1),
      min1 = max(1, t1 - t0),
      D = dauer || clamp(30 + min1 / 24, 30, 60);
    let s = 0;
    for (let i = 1; i <= N; i++) {
      s += gewicht(el(t0 + (min1 * (i - 0.5)) / N));
      T[i] = s;
    }
    for (let i = 0; i <= N; i++) T[i] /= s;
    // the start and the end soft: a ramp of 2.5 s
    const r = min(0.12, 2.5 / D),
      weich = u =>
        (u < r ? (u * u) / (2 * r) : u > 1 - r ? 1 - r - ((1 - u) * (1 - u)) / (2 * r) : u - r / 2) / (1 - r);
    return {
      dauer: D,
      bei(sek) {
        const k = weich(clamp(sek / D, 0, 1));
        let lo = 0,
          hi = N;
        while (hi - lo > 1) {
          const m = (lo + hi) >> 1;
          if (T[m] <= k) lo = m;
          else hi = m;
        }
        const f = T[hi] > T[lo] ? (k - T[lo]) / (T[hi] - T[lo]) : 0;
        return t0 + (min1 * (lo + clamp(f, 0, 1))) / N;
      },
    };
  }
  // L: [{ key, art: 'feuer' | 'kerze' | 'lampe', d: metres from the seat }]. The fire while the sun still stands on the hills, then candles and lanterns
  // from the near ones outwards, the bulbs last – all before the garden's lights come on by themselves at −1.2° (gg/gg_dinge_abend.js)
  function lichter(L, F, el) {
    const RANG = { feuer: 0, kerze: 1, lampe: 2 },
      R = L.slice().sort((a, b) => (RANG[a.art] ?? 1) - (RANG[b.art] ?? 1) || a.d - b.d || (a.key < b.key ? -1 : 1)),
      wann = grad => {
        for (let s = 0; s <= F.dauer; s += 0.2) if (el(F.bei(s)) <= grad) return s;
        return F.dauer;
      },
      s0 = wann(3.2),
      s1 = max(s0 + 0.6, wann(-1.0)),
      schritt = R.length > 1 ? clamp((s1 - s0) / (R.length - 1), 0.12, 2.6) : 0;
    return R.map((l, i) => ({ key: l.key, art: l.art, s: s0 + i * schritt }));
  }
  // ---------------- the eye ----------------
  const naeher = (z, z1, dt) => (abs(z1 - z) < 1e-4 ? z1 : z + (z1 - z) * (1 - Math.exp(-dt * 5.5)));
  // the picture's angle for a nearer look
  const winkel = (fov, z) => (2 * Math.atan(Math.tan((fov * PI) / 360) / max(1, z)) * 180) / PI;
  // in (2.3 s), out (3.1 s): the chest rises quicker than it sinks
  function atmen(t) {
    const T = 5.4,
      u = (((t % T) + T) % T) / T,
      e = 0.43;
    return u < e ? -cos((u / e) * PI) : cos(((u - e) / (1 - e)) * PI);
  }
  // the way into the hammock: from where one stands over its edge onto the cloth – a curve through a point above the edge;
  // k 0…1 → { p, yaw, pitch } (from, to: { p: [x, y, z], yaw, pitch }; rand: that point)
  function hinein(von, rand, nach, k) {
    const u = glatt(k),
      w = 1 - u,
      a = w * w,
      b = 2 * w * u,
      c = u * u,
      dreh = (p, q, f) => {
        let d = q - p;
        while (d > 180) d -= 360;
        while (d < -180) d += 360;
        return p + d * f;
      },
      m = glatt((k - 0.12) / 0.8);
    // the point is where the curve passes in its middle
    const M = [0, 1, 2].map(i => 2 * rand[i] - (von.p[i] + nach.p[i]) / 2);
    return {
      p: [0, 1, 2].map(i => a * von.p[i] + b * M[i] + c * nach.p[i]),
      yaw: dreh(von.yaw, nach.yaw, m),
      // looking down at the cloth while one gets in, then up again
      pitch: misch(von.pitch, nach.pitch, m) - 26 * sin(PI * clamp(k * 1.15, 0, 1)) * (1 - m * 0.6),
      roll: 7 * sin(PI * u) * sin(PI * u),
    };
  }
  return {
    G,
    HAKEN,
    zwischen,
    clamp,
    misch,
    glatt,
    pendel,
    schwing,
    weite,
    stange,
    form,
    blick,
    ziel,
    gewicht,
    fahrt,
    lichter,
    naeher,
    winkel,
    atmen,
    hinein,
  };
})();
if (typeof window !== 'undefined') window.GGVREIN = GGVREIN;
