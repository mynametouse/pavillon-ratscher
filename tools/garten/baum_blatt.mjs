// ===================== natur-baeume (22.12.2026): the pictures on the leaf cards (BAUMBLATT) =====================
// The tree kit's leaf pictures (viz3/dist/tree: one twig each of ash, aspen, oak, photographed, ez-tree) hold some thirty leaves on a card:
// drawn as large as a crown needs its cards, an alder's leaves were as big as a hand's span and the crown was a few dark rags with sky between.
// Here such a twig becomes a spray: a dozen and a half small copies of it along a stem, those behind darker, each throwing a little shade on
// what lies under it. Some four hundred leaves a card, each as large as it is in reality; fewer cards make a fuller crown.
// Painted once at the load from the pictures that are loaded anyway (no file more), 512 px, plain pixel arithmetic (the unit test and the
// sketches run it without a page); eztree/textures.js hands the picture to the kinds that ask for one (options.leaves.type).
//   BAUMBLATT.ARTEN            name → { von: the twig's picture, … } the recipes
//   BAUMBLATT.male(name, Q)    Q: { w, h, d: RGBA } the twig → { w, h, d } the spray (RGBA, not premultiplied)
//   BAUMBLATT.gruen(r, g, b)   the aspen's yellow leaf as a green one (the kit's aspen twig is an autumn twig)
export const BAUMBLATT = (() => {
  const PX = 512;
  const ARTEN = {
    // oak: lobed leaves, tufts at the ends of short twigs
    eiche: { von: 'oak', n: 13, s: 0.56, oeffnen: 64, bend: 0.05, farbe: [1.0, 1.0, 0.92] },
    // ash (and elder): feathered leaves, airy
    esche: { von: 'ash', n: 18, s: 0.58, oeffnen: 60, bend: 0.04, farbe: [1.08, 1.04, 0.9] },
    // round and oval leaves: apple, cherry, hazel, alder, birch – the aspen's twig turned green
    rund: { von: 'aspen', gruen: true, n: 24, s: 0.47, oeffnen: 68, bend: 0.04, farbe: [1, 1, 1] },
    // the aspen in its yellow (garden/laub_jahr.js and the village tint it through the year)
    espe: { von: 'aspen', n: 21, s: 0.48, oeffnen: 64, bend: 0.04, farbe: [1, 1, 1] },
    // willow: long narrow leaves on a hanging rod (drawn, there is no such picture)
    weide: { rute: true, von: 'ash', farbe: [1, 1, 1] },
  };
  const klemm = (v, a, b) => (v < a ? a : v > b ? b : v);
  function zufall(s) {
    let a = (s * 2654435761) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // a yellow or orange leaf as the same leaf in June: its light and dark stay, the hue goes to leaf green
  function gruen(r, g, b) {
    const mx = Math.max(r, g, b),
      mn = Math.min(r, g, b),
      dd = mx - mn;
    if (dd < 26 || mx < 60) return [r, g, b];
    // (how yellow: orange leaves become the darker green)
    const gelb = klemm((g - 0.45 * r) / (0.4 * r + 1), 0, 1),
      l = (0.3 * r + 0.59 * g + 0.11 * b) / 255,
      L = l * (0.78 + 0.16 * gelb);
    return [L * (138 + 34 * gelb), L * (222 + 6 * gelb), L * (72 - 14 * gelb)];
  }
  // a twig's picture laid into the spray: its foot at (x, y), turned by a (0 up, clockwise), k pixels large; f: factors on its colour;
  // schatten: first a little shade on what is there already
  function lege(D, Q, x, y, a, k, f, spiegel, schatten) {
    const { w, h, d } = Q,
      c = Math.cos(a),
      s = Math.sin(a),
      R = k * 1.12,
      x0 = Math.max(0, Math.floor(x - R)),
      x1 = Math.min(PX - 1, Math.ceil(x + R)),
      y0 = Math.max(0, Math.floor(y - R)),
      y1 = Math.min(PX - 1, Math.ceil(y + R));
    for (let gang = schatten ? 0 : 1; gang < 2; gang++) {
      const ox = gang ? 0 : -k * 0.018,
        oy = gang ? 0 : k * 0.035;
      for (let py = y0; py <= y1; py++)
        for (let px = x0; px <= x1; px++) {
          const dx = px + 0.5 - x - ox,
            dy = y + oy - py - 0.5,
            u = (dx * c - dy * s) / k,
            v = (dx * s + dy * c) / k;
          if (v <= 0 || v >= 1 || u <= -0.5 || u >= 0.5) continue;
          const sx = (spiegel ? 0.5 - u : 0.5 + u) * w - 0.5,
            sy = (1 - v) * h - 0.5,
            i = klemm(Math.floor(sx), 0, w - 2),
            j = klemm(Math.floor(sy), 0, h - 2),
            fx = klemm(sx - i, 0, 1),
            fy = klemm(sy - j, 0, 1);
          let r = 0,
            g = 0,
            b = 0,
            al = 0;
          for (let e = 0; e < 4; e++) {
            const q = ((j + (e >> 1)) * w + i + (e & 1)) * 4,
              t = (e & 1 ? fx : 1 - fx) * (e >> 1 ? fy : 1 - fy) * d[q + 3];
            r += t * d[q];
            g += t * d[q + 1];
            b += t * d[q + 2];
            al += t;
          }
          if (al < 20) continue;
          const o = (py * PX + px) * 4;
          if (!gang) {
            const t = 1 - (0.42 * al) / 255;
            D[o] *= t;
            D[o + 1] *= t;
            D[o + 2] *= t;
            continue;
          }
          const A = al / 255,
            n = 1 - A;
          D[o] = D[o] * n + (r / al) * f[0] * A;
          D[o + 1] = D[o + 1] * n + (g / al) * f[1] * A;
          D[o + 2] = D[o + 2] * n + (b / al) * f[2] * A;
          D[o + 3] = D[o + 3] * n + A;
        }
    }
  }
  // a stroke of wood from (x, y) to (x2, y2), b wide at its foot, b2 at its end
  function holz(D, x, y, x2, y2, b, b2, f) {
    const L = Math.hypot(x2 - x, y2 - y) || 1,
      n = Math.ceil(L);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        cx = x + (x2 - x) * t,
        cy = y + (y2 - y) * t,
        r = (b + (b2 - b) * t) / 2;
      for (let py = Math.floor(cy - r); py <= cy + r; py++)
        for (let px = Math.floor(cx - r); px <= cx + r; px++) {
          if (px < 0 || py < 0 || px >= PX || py >= PX || Math.hypot(px + 0.5 - cx, py + 0.5 - cy) > r) continue;
          const o = (py * PX + px) * 4,
            h = 0.75 + (0.5 * (px + 0.5 - cx + r)) / (2 * r + 0.01);
          D[o] = 88 * f[0] * h;
          D[o + 1] = 74 * f[1] * h;
          D[o + 2] = 54 * f[2] * h;
          D[o + 3] = 1;
        }
    }
  }
  // a narrow leaf, l long and b wide, from (x, y) at the angle a (0 up, clockwise), its colour with a light midrib
  function blatt(D, x, y, a, l, b, f) {
    const c = Math.cos(a),
      s = Math.sin(a),
      R = l * 1.05;
    for (let py = Math.max(0, Math.floor(y - R)); py <= Math.min(PX - 1, y + R); py++)
      for (let px = Math.max(0, Math.floor(x - R)); px <= Math.min(PX - 1, x + R); px++) {
        const dx = px + 0.5 - x,
          dy = y - py - 0.5,
          v = (dx * s + dy * c) / l;
        if (v < 0 || v > 1) continue;
        // (a little bent)
        const u = dx * c - dy * s - 0.09 * l * v * v,
          w = (b / 2) * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8)), 0.8);
        if (Math.abs(u) > w) continue;
        const rippe = Math.abs(u) < 0.7 ? 1.18 : u > 0 ? 1 : 0.86,
          o = (py * PX + px) * 4;
        D[o] = f[0] * rippe;
        D[o + 1] = f[1] * rippe;
        D[o + 2] = f[2] * rippe;
        D[o + 3] = 1;
      }
  }
  const fertig = D => {
    const d = new Uint8ClampedArray(PX * PX * 4);
    for (let i = 0; i < D.length; i += 4) {
      const a = D[i + 3];
      if (a <= 0.003) continue;
      // (the colours lie premultiplied in D from the laying; wood and drawn leaves are opaque)
      d[i] = D[i] / a;
      d[i + 1] = D[i + 1] / a;
      d[i + 2] = D[i + 2] / a;
      d[i + 3] = a * 255;
    }
    return { w: PX, h: PX, d };
  };
  function male(name, Q0) {
    const A = ARTEN[name];
    if (!A) return null;
    const z = zufall(name.length * 7 + name.charCodeAt(0)),
      D = new Float32Array(PX * PX * 4);
    if (A.rute) {
      // hanging rods: three beside each other, leaves alternating along each, tips down the rod
      const F = [
        [104, 128, 62],
        [122, 147, 70],
        [140, 164, 84],
      ];
      for (let r = 0; r < 5; r++) {
        const lag = Math.min(2, r >> 1),
          x0 = PX * (0.5 + (z() - 0.5) * 0.1),
          x1 = PX * (0.18 + 0.16 * r + (z() - 0.5) * 0.06),
          at = t => [x0 + (x1 - x0) * Math.pow(t, 0.7), PX * (1 - 0.975 * t)],
          n = 24;
        for (let i = 0; i < n; i++) {
          const [a, b] = at(i / n),
            [c, d] = at((i + 1) / n);
          holz(D, a, b, c, d, 3.4 - (2.2 * i) / n, 3.4 - (2.2 * (i + 1)) / n, [1.15, 1.2, 0.8]);
        }
        for (let i = 1; i < 34; i++) {
          const t = i / 34,
            [a, b] = at(t),
            s = i % 2 ? 1 : -1,
            f = F[Math.min(2, lag + (z() < 0.3 ? 1 : 0))],
            v = 0.88 + 0.24 * z();
          blatt(D, a, b, s * (0.42 + 0.3 * z()), PX * (0.115 + 0.035 * z()), PX * 0.017, [
            f[0] * v,
            f[1] * v,
            f[2] * v,
          ]);
        }
      }
      return fertig(D);
    }
    let Q = Q0;
    if (A.gruen) {
      const d = new Uint8ClampedArray(Q0.d.length);
      for (let i = 0; i < d.length; i += 4) {
        const g = Q0.d[i + 3] ? gruen(Q0.d[i], Q0.d[i + 1], Q0.d[i + 2]) : [0, 0, 0];
        d[i] = g[0];
        d[i + 1] = g[1];
        d[i + 2] = g[2];
        d[i + 3] = Q0.d[i + 3];
      }
      Q = { w: Q0.w, h: Q0.h, d };
    }
    // the stem: from the middle of the card's foot upwards, bent a little
    const stiel = t => [PX * (0.5 + A.bend * Math.sin(t * 5.2)), PX * (1 - 0.92 * t)];
    for (let i = 0; i < 20; i++) {
      const [a, b] = stiel(i / 26),
        [c, d] = stiel((i + 1) / 26);
      holz(D, a, b, c, d, 7 - 0.24 * i, 6.8 - 0.24 * i, [1, 1, 1]);
    }
    const lagen = [0.6, 0.8, 1.0],
      je = Math.ceil(A.n / 3);
    let s = 1;
    lagen.forEach((hell, l) => {
      for (let i = 0; i < je; i++) {
        const t = klemm(0.02 + (0.72 * (i + 0.2 + 0.6 * z())) / je, 0, 0.74),
          [x, y] = stiel(t),
          k = PX * A.s * (1.06 - 0.42 * t) * (0.86 + 0.28 * z());
        s = -s;
        const a = ((s * (A.oeffnen * (1 - 0.62 * t) + 16 * (z() - 0.5)) + (l === 2 ? s * -14 : 0)) * Math.PI) / 180,
          v = hell * (0.93 + 0.14 * z()),
          g = (z() - 0.5) * 0.14; // a little yellower or bluer
        lege(D, Q, x, y, a, k, [v * A.farbe[0] * (1 + g), v * A.farbe[1], v * A.farbe[2] * (1 - g)], z() < 0.5, l > 0);
      }
      // the end of the stem
      const [x, y] = stiel(0.6 + 0.04 * l);
      lege(
        D,
        Q,
        x,
        y,
        ((l - 1) * 17 * Math.PI) / 180,
        PX * A.s * 0.74,
        [hell * 1.04 * A.farbe[0], hell * 1.03 * A.farbe[1], hell * A.farbe[2]],
        l === 1,
        l > 0
      );
    });
    return fertig(D);
  }
  return { PX, ARTEN, male, gruen };
})();
