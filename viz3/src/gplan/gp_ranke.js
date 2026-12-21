// ===================== Gartenplaner 5: Kletterpflanze – die Ranke als reine Rechnung (GPRANKE) =====================
// Reine Rechnung (kein window/DOM/three; node-geprüft: test/unit/gp_ranke.test.mjs):
// form({ h, w, seed, f, laub }) → { trieb: [[[x,y,z], …], …], blatt: [[x,y,z,gr,dreh], …] }
// Ursprung am Fuß der Pflanze: x entlang des Gitters (±0,5·w), y in die Tiefe (±0,12·w), z nach oben (0 bis h).
// Der Haupttrieb windet sich in 1–3 Windungen um eine senkrechte Stütze (Radius 0,03·h, höchstens 0,12 m) bis auf
// 0,85·h·f und läuft oben waagerecht nach beiden Seiten bis ±0,45·w·f; dazu 3–7 Seitentriebe, die bogig nach außen
// und leicht nach unten hängen und kürzer sind als der halbe Haupttrieb. Eine junge Pflanze (f < 0,3) bleibt ein
// kurzer Trieb ohne Arme und Seitentriebe. Die Blätter sitzen an den Trieben, dichter oben und an den Seitentrieben;
// ihre Zahl wächst mit laub und f. Höchstens 450 Punkte in allen Trieben zusammen und 220 Blätter, keine NaN; bei
// laub 0 bleibt das Gerüst (die Triebe). Zeichnen in gplan_3d.js folgt in einem zweiten Auftrag.

export const GPRANKE = (() => {
  // a small hash of a number or text → [0, 1) (FNV-1a, then one mulberry32 step) – the module imports nothing, so the
  // computation stays testable on its own (pattern: M.hash01 in gplan_model.js, here copied to keep the module pure)
  function hash01(v) {
    let h = 2166136261;
    const s = String(v);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let t = (h + 0x6d2b79f5) | 0;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // a deterministic stream of [0, 1) from a seed: the same input always yields the same rank
  function rng(seed) {
    let a = Math.floor(hash01(seed) * 4294967296);
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const num = (v, d) => {
    const x = +v;
    return Number.isFinite(x) ? x : d;
  };
  // keep every point inside the plant's bounds: x along the trellis, y in the depth, z above the ground
  const pnt = (x, y, z, w, h) => [clamp(x, -0.49 * w, 0.49 * w), clamp(y, -0.12 * w, 0.12 * w), clamp(z, 0, h)];
  // the point of a polyline at position t (0..1), to place the leaves along the shoots
  function at(pts, t) {
    const u = clamp(t, 0, 1) * (pts.length - 1);
    const j = Math.min(pts.length - 2, Math.floor(u));
    const v = u - j;
    return [
      pts[j][0] + (pts[j + 1][0] - pts[j][0]) * v,
      pts[j][1] + (pts[j + 1][1] - pts[j][1]) * v,
      pts[j][2] + (pts[j + 1][2] - pts[j][2]) * v,
    ];
  }
  function form(o) {
    o = o || {};
    const h = Math.max(0.2, num(o.h, 2)),
      w = Math.max(0.3, num(o.w, 1)),
      f = clamp(num(o.f, 0.5), 0, 1),
      laub = clamp(num(o.laub, 1), 0, 1),
      seed = o.seed == null ? 1 : o.seed,
      rnd = rng(seed),
      R = Math.min(0.12, 0.03 * h), // radius of the upright support the main shoot winds around
      H = 0.85 * h * f, // the height the main shoot reaches; young plants (small f) stay short
      young = f < 0.3,
      a0 = rnd() * 2 * Math.PI,
      n = 1 + Math.floor(rnd() * 3), // 1 to 3 turns
      s = young ? 0 : 3 + Math.floor(rnd() * 5), // 3 to 7 side shoots
      main = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      main.push(pnt(R * Math.cos(a0 + 2 * Math.PI * n * t), R * Math.sin(a0 + 2 * Math.PI * n * t), H * t, w, h));
    }
    const trieb = [main],
      top = main[main.length - 1];
    let lmain = Math.hypot(H, 2 * Math.PI * n * R);
    if (!young) {
      // at the top the shoot runs horizontally along the grid or the beam, to both sides up to ±0,45·w·f
      for (const sx of [1, -1]) {
        const gx = clamp(sx * 0.45 * w * f, -0.49 * w, 0.49 * w);
        const arm = [];
        for (let i = 0; i <= 20; i++) {
          const t = i / 20;
          arm.push([top[0] + (gx - top[0]) * t, top[1] * (1 - t), H]);
        }
        trieb.push(arm);
        lmain += Math.abs(gx - top[0]);
      }
    }
    const half = lmain / 2; // a side shoot stays shorter than half of the main shoot
    for (let i = 0; i < s; i++) {
      const z0 = H * (0.2 + 0.7 * ((i + rnd()) / (s + 1))),
        phi = a0 + (2 * Math.PI * (i + rnd())) / s,
        len = (0.25 + 0.5 * rnd()) * half,
        bend = (0.4 + 0.6 * rnd()) * 0.9,
        droop = 0.15 * len,
        shoot = [];
      for (let k = 0; k <= 16; k++) {
        const t = k / 16,
          rho = R + len * t;
        shoot.push(pnt(rho * Math.cos(phi + bend * t), rho * Math.sin(phi + bend * t), z0 - droop * t * t, w, h));
      }
      trieb.push(shoot);
    }
    // leaves along the shoots, denser toward the top and on the side shoots; the number grows with laub and f
    const blatt = [];
    const N = Math.round(200 * laub * (0.2 + 0.8 * f));
    if (N > 0) {
      const lr = rng(seed + ':blatt');
      for (let i = 0; i < N; i++) {
        const pick = lr();
        let p;
        if (pick < 0.4) p = at(main, Math.pow(lr(), 0.7));
        else if (s > 0) p = at(trieb[3 + Math.floor(lr() * s)], 0.3 + 0.7 * lr());
        else if (!young) p = at(trieb[1 + (lr() < 0.5 ? 0 : 1)], 0.2 + 0.8 * lr());
        else p = at(main, Math.pow(lr(), 0.7));
        const c = Math.hypot(p[0], p[1]) || 1,
          off = (0.02 + 0.04 * lr()) / c,
          q = pnt(p[0] * (1 + off), p[1] * (1 + off), p[2] + 0.01 * lr(), w, h);
        blatt.push([q[0], q[1], q[2], 0.08 + 0.08 * lr(), lr() * 2 * Math.PI]);
      }
    }
    return { trieb, blatt };
  }
  return { form, hash01 };
})();
