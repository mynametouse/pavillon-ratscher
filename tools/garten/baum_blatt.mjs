// ===================== natur-baeume (22.12.2026): the pictures on the leaf cards (BAUMBLATT) =====================
// The tree kit's leaf pictures (viz3/dist/tree: one twig each of ash, aspen, oak, photographed, ez-tree) hold some thirty leaves on a card:
// drawn as large as a crown needs its cards, an alder's leaves were as big as a hand's span and the crown was a few dark rags with sky between.
// Here such a twig becomes a spray: a dozen and a half small copies of it along a stem, those behind darker, each throwing a little shade on
// what lies under it. Some four hundred leaves a card, each as large as it is in reality; fewer cards make a fuller crown.
// Painted by tools/garten/baum_bilder.py into viz3/extra/natur-baeume/dist/tree/laub_<name>.webp (512 px), plain pixel arithmetic (the unit test
// runs it without a page); eztree/textures.js hands a picture to the kinds that ask for one (options.leaves.type 'laub_…').
//   BAUMBLATT.ARTEN            name → { von: the twig's picture, … } the recipes
//   BAUMBLATT.male(name, Q)    Q: { w, h, d: RGBA } the twig → { w, h, d } the spray (RGBA, not premultiplied)
//   BAUMBLATT.HECKE            the hedge's pictures: name → its four sprays;  viertel([S, S, S, S]) → one picture of them
//   BAUMBLATT.streu(name)      a patch of what has fallen (BODEN: round and fine leaves, petals, leaves a winter old) – garden/baum_boden.js
//   BAUMBLATT.gruen(r, g, b)   the aspen's yellow leaf as a green one (the kit's aspen twig is an autumn twig)
export const BAUMBLATT = (() => {
  const PX = 512;
  const ARTEN = {
    // oak: lobed leaves, tufts at the ends of short twigs
    eiche: {
      von: 'oak',
      n: 9,
      s: 0.46,
      oeffnen: 78,
      bend: 0.05,
      ein: 0.12,
      farbe: [1.0, 1.0, 0.92],
    },
    // ash (and elder): feathered leaves, airy
    esche: {
      von: 'ash',
      n: 9,
      s: 0.52,
      oeffnen: 72,
      bend: 0.05,
      ein: 0.24,
      farbe: [1.08, 1.04, 0.9],
    },
    // round and oval leaves: apple, cherry, hazel, alder, birch – the aspen's twig turned green
    rund: {
      von: 'aspen',
      gruen: true,
      n: 11,
      s: 0.5,
      oeffnen: 76,
      bend: 0.05,
      ein: 0.16,
      farbe: [1, 1, 1],
    },
    // the aspen in its yellow (garden/laub_jahr.js and the village tint it through the year)
    espe: {
      von: 'aspen',
      n: 11,
      s: 0.5,
      oeffnen: 76,
      bend: 0.05,
      ein: 0.16,
      farbe: [1, 1, 1],
    },
    // fruit trees through the year: blossom (few leaves yet), apples, cherries
    bluete: {
      von: 'aspen',
      gruen: true,
      n: 12,
      s: 0.36,
      oeffnen: 70,
      bend: 0.05,
      ein: 0.16,
      farbe: [1.12, 1.08, 0.9],
      deko: 'bluete',
    },
    apfel: { wie: 'rund', deko: 'apfel' },
    kirsche: { wie: 'rund', deko: 'kirsche' },
    // the hedge's shrubs: hazel, elder, dog rose, hawthorn – four to a picture (HECKE), as in summer, in bloom, with berries
    h_hasel: {
      von: 'aspen',
      gruen: true,
      n: 8,
      s: 0.66,
      oeffnen: 70,
      bend: 0.05,
      ein: 0.16,
      farbe: [1.02, 1.0, 0.95],
    },
    h_holunder: {
      von: 'ash',
      n: 7,
      s: 0.72,
      oeffnen: 66,
      bend: 0.05,
      ein: 0.24,
      farbe: [0.98, 1.0, 0.86],
    },
    h_rose: {
      von: 'ash',
      n: 12,
      s: 0.42,
      oeffnen: 78,
      bend: 0.1,
      ein: 0.24,
      farbe: [1.12, 1.06, 0.95],
    },
    h_weissdorn: {
      von: 'oak',
      n: 13,
      s: 0.34,
      oeffnen: 80,
      bend: 0.08,
      ein: 0.12,
      farbe: [0.95, 0.98, 0.9],
    },
    h_holunder_b: { wie: 'h_holunder', deko: 'dolden' },
    h_rose_b: { wie: 'h_rose', deko: 'rosen' },
    h_weissdorn_b: { wie: 'h_weissdorn', deko: 'schnee' },
    h_holunder_f: { wie: 'h_holunder', deko: 'beeren' },
    h_rose_f: { wie: 'h_rose', deko: 'hagebutten' },
    h_weissdorn_f: { wie: 'h_weissdorn', deko: 'mehlbeeren' },
    // willow: long narrow leaves on a hanging rod (drawn, there is no such picture)
    // … and birch, drawn too: leaves on long thin rods that hang – n leaves a rod, l long and b wide (shares of the card), ab: how far they
    // stand off the rod (rad), seite: twigs at the rods' sides, form: 0 narrow, 1 a rhombic egg
    weide: {
      von: 'ash',
      rute: { stangen: 6, n: 36, l: 0.125, b: 0.0165, ab: 0.52, breit: 0.7, seite: 3, form: 0 },
      farben: [
        [98, 122, 60],
        [120, 145, 70],
        [142, 164, 90],
        [156, 172, 118],
      ],
    },
    // a bare twig in winter: a stem, side twigs, their twigs, buds at the tips (garden/laub_jahr.js shows it on the crowns that have lost their leaves)
    reisig: { von: 'ash', kahl: true },
    birke: {
      von: 'ash',
      rute: { stangen: 7, n: 30, l: 0.05, b: 0.038, ab: 0.95, breit: 0.86, seite: 7, form: 1 },
      farben: [
        [84, 112, 42],
        [110, 142, 52],
        [130, 160, 62],
        [152, 176, 80],
      ],
    },
  };
  // the hedge's pictures: four quarters each
  const HECKE = {
    hecke: ['h_hasel', 'h_holunder', 'h_rose', 'h_weissdorn'],
    hecke_bluete: ['h_hasel', 'h_holunder_b', 'h_rose_b', 'h_weissdorn_b'],
    hecke_beeren: ['h_hasel', 'h_holunder_f', 'h_rose_f', 'h_weissdorn_f'],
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
            const t = 1 - (0.3 * al) / 255;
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
  function blatt(D, x, y, a, l, b, f, form = 0) {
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
          w =
            (b / 2) *
            (form
              ? v < 0.36
                ? Math.pow(v / 0.36, 0.6)
                : Math.pow((1 - v) / 0.64, 1.1)
              : Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8)), 0.8));
        if (Math.abs(u) > w) continue;
        const rippe = Math.abs(u) < 0.7 ? 1.18 : u > 0 ? 1 : 0.86,
          o = (py * PX + px) * 4;
        D[o] = f[0] * rippe;
        D[o + 1] = f[1] * rippe;
        D[o + 2] = f[2] * rippe;
        D[o + 3] = 1;
      }
  }
  // ---- what sits on the leaves: blossoms, umbels, fruit – painted over the finished spray, where there are leaves
  const punkt = (D, x, y, f) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= PX || y >= PX) return;
    const o = (y * PX + x) * 4;
    D[o] = f[0];
    D[o + 1] = f[1];
    D[o + 2] = f[2];
    D[o + 3] = 1;
  };
  // a round thing lit from the upper left; f: its colour in the light, g: in its shade
  function kugel(D, x, y, r, f, g, ry = r) {
    for (let py = Math.floor(y - ry); py <= y + ry; py++)
      for (let px = Math.floor(x - r); px <= x + r; px++) {
        const u = (px - x) / r,
          v = (py - y) / ry,
          q = u * u + v * v;
        if (q > 1) continue;
        const l = klemm(0.62 - 0.45 * u - 0.55 * v - 0.25 * q, 0, 1),
          gl = q < 0.9 && Math.hypot(u + 0.35, v + 0.42) < 0.2 ? 38 : 0;
        punkt(
          D,
          px,
          py,
          [0, 1, 2].map(i => g[i] + (f[i] - g[i]) * l + gl)
        );
      }
  }
  // a blossom of five petals, r pixels large, seen a little from the side (k: how round), its heart yellow
  function blume(D, x, y, r, a, k, f, herz) {
    for (let py = Math.floor(y - r); py <= y + r; py++)
      for (let px = Math.floor(x - r); px <= x + r; px++) {
        const u = px - x,
          v = (py - y) / k,
          q = Math.hypot(u, v) / r;
        if (q > 1) continue;
        const w = Math.atan2(v, u) + a,
          rand = 0.66 + 0.34 * Math.abs(Math.cos(2.5 * w));
        if (q > rand) continue;
        const rinne = 0.82 + 0.18 * Math.abs(Math.cos(2.5 * w)),
          t = q / rand;
        punkt(D, px, py, q < 0.2 ? herz : f.map((c, i) => c * rinne * (i === 0 ? 1 : 1 - f.zart * t)));
      }
  }
  // places on the leaves: n of them, no two nearer than ab, between the heights v0 and v1 of the card (0 foot, 1 tip)
  function orte(D, z, n, ab, v0 = 0.2, v1 = 0.97) {
    const L = [];
    for (let t = 0; t < 4000 && L.length < n; t++) {
      const x = 14 + z() * (PX - 28),
        y = PX * (1 - v0 - (v1 - v0) * z());
      if (D[(Math.round(y) * PX + Math.round(x)) * 4 + 3] < 0.9) continue;
      if (L.some(q => Math.hypot(q[0] - x, q[1] - y) < ab)) continue;
      L.push([x, y]);
    }
    return L;
  }
  const DEKO = {
    bluete(D, z) {
      const weiss = Object.assign([252, 243, 243], { zart: 0.1 }),
        rosa = Object.assign([250, 226, 232], { zart: 0.16 });
      for (const [x, y] of orte(D, z, 46, 34, 0.12, 0.99))
        for (let i = 0; i < 5; i++)
          blume(
            D,
            x + (z() - 0.5) * 34,
            y + (z() - 0.5) * 30,
            10 + 4 * z(),
            z() * 6,
            0.7 + 0.3 * z(),
            z() < 0.4 ? rosa : weiss,
            [214, 190, 92]
          );
    },
    apfel(D, z) {
      for (const [x, y] of orte(D, z, 2, 150, 0.25, 0.7)) {
        holz(D, x, y - 30, x + 2, y - 16, 2.4, 2, [0.9, 0.9, 0.7]);
        const rot = z();
        kugel(D, x, y, 21, [226, 176 - 90 * rot, 84 - 26 * rot], [118, 40, 30], 19.5);
      }
    },
    kirsche(D, z) {
      for (const [x, y] of orte(D, z, 13, 58, 0.15, 0.85))
        for (const s of [-1, 1]) {
          holz(D, x, y - 26, x + s * 7, y - 4, 1.8, 1.6, [1.1, 1.3, 0.7]);
          kugel(D, x + s * 7, y + s * 2, 7.5, [214, 34, 38], [92, 8, 16]);
        }
    },
    // elder: flat cream umbels, broader than high
    dolden(D, z) {
      for (const [x, y] of orte(D, z, 7, 92, 0.32, 0.93)) {
        const R = 38 + 16 * z();
        for (let i = 0; i < 190; i++) {
          const a = z() * 6.283,
            q = Math.sqrt(z()),
            h = 0.86 + 0.14 * z() - 0.12 * Math.max(0, Math.sin(a) * q);
          kugel(
            D,
            x + Math.cos(a) * q * R,
            y + Math.sin(a) * q * R * 0.5,
            2.3 + z(),
            [252 * h, 248 * h, 226 * h],
            [206 * h, 206 * h, 168 * h]
          );
        }
      }
    },
    // the dog rose: single pink blossoms
    rosen(D, z) {
      const f = [
        Object.assign([250, 196, 210], { zart: -0.1 }),
        Object.assign([246, 172, 194], { zart: -0.14 }),
        Object.assign([252, 224, 228], { zart: 0.02 }),
      ];
      for (const [x, y] of orte(D, z, 17, 56, 0.12, 0.98))
        blume(D, x, y, 17 + 5 * z(), z() * 6, 0.72 + 0.28 * z(), f[Math.floor(z() * 3)], [232, 196, 74]);
    },
    // hawthorn: bunches of small white blossoms along the twigs
    schnee(D, z) {
      const w = Object.assign([252, 250, 242], { zart: 0.03 });
      for (const [x, y] of orte(D, z, 36, 40, 0.1, 0.98))
        for (let i = 0; i < 9; i++)
          blume(D, x + (z() - 0.5) * 34, y + (z() - 0.5) * 22, 5.5 + 2 * z(), z() * 6, 0.9, w, [214, 176, 150]);
    },
    beeren(D, z) {
      for (const [x, y] of orte(D, z, 7, 90, 0.25, 0.85)) {
        const R = 30 + 12 * z();
        for (let i = 0; i < 9; i++)
          holz(D, x, y - 20, x + (z() - 0.5) * 2 * R, y + (z() - 0.4) * R, 1.6, 1.2, [1.7, 0.6, 0.8]);
        for (let i = 0; i < 95; i++) {
          const a = z() * 6.283,
            q = Math.sqrt(z());
          kugel(D, x + Math.cos(a) * q * R, y + Math.sin(a) * q * R * 0.55, 3.1, [70, 58, 88], [18, 12, 26]);
        }
      }
    },
    hagebutten(D, z) {
      for (const [x, y] of orte(D, z, 24, 42, 0.12, 0.95)) kugel(D, x, y, 5, [236, 84, 34], [140, 24, 14], 8);
    },
    mehlbeeren(D, z) {
      for (const [x, y] of orte(D, z, 24, 44, 0.12, 0.95))
        for (let i = 0; i < 5; i++)
          kugel(D, x + (z() - 0.5) * 26, y + (z() - 0.5) * 18, 4.2, [206, 44, 34], [112, 14, 16]);
    },
  };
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
    const A0 = ARTEN[name];
    if (!A0) return null;
    // (the same spray with something on it: the seasons' pictures of one kind lie leaf on leaf)
    const A = A0.wie ? Object.assign({}, ARTEN[A0.wie], { deko: A0.deko }) : A0,
      saat = A0.wie || name,
      z = zufall(saat.length * 7 + saat.charCodeAt(0)),
      D = new Float32Array(PX * PX * 4);
    if (A.kahl) {
      const zweig = (x, y, w, l, d, st) => {
        const n = Math.max(4, Math.round(l / 11)),
          bieg = (z() - 0.5) * (st ? 0.9 : 0.25),
          P = [[x, y, w]];
        for (let i = 0; i < n; i++) {
          const [a, b, c] = P[i],
            v = c + (bieg / n) * 1.4 + (z() - 0.5) * 0.16;
          P.push([a + Math.sin(v) * (l / n), b - Math.cos(v) * (l / n), v]);
        }
        const f = [1.06, 1.0, 0.98].map(q => q * (0.72 + 0.4 * z()));
        const m = [13, 6, 3][st] || 0;
        for (let i = 0; i < m; i++) {
          const t = (st ? 0.18 : 0.12) + ((st ? 0.8 : 0.84) * (i + 0.6 * z())) / m,
            q = P[Math.min(n, Math.floor(t * n))],
            s = i % 2 ? 1 : -1;
          zweig(
            q[0],
            q[1],
            q[2] + s * (0.62 + 0.42 * z()) * (1 - 0.3 * t),
            l * [0.5, 0.46, 0.5][st] * (1.08 - 0.62 * t) * (0.7 + 0.5 * z()),
            Math.max(1.5, d * 0.6),
            st + 1
          );
        }
        for (let i = 0; i < n; i++) {
          const a = d * (1 - (0.55 * i) / n),
            b = d * (1 - (0.55 * (i + 1)) / n);
          holz(D, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], a, b, f);
        }
        // a bud
        kugel(D, P[n][0], P[n][1], 1.3, [128, 88, 62], [70, 44, 32], 2);
      };
      zweig(PX / 2, PX - 1, 0, PX * 0.93, 5.4, 0);
      return fertig(D);
    }
    if (A.rute) {
      // rods from the card's foot, spreading and drooping to their tips, each a little different; leaves by turns at both sides, some of them
      // paler (their backs), short twigs in between; the rods behind darker, laid first
      const U = A.rute,
        F = A.farben,
        stange = (x0, y0, x1, y1, krumm, dick, n, l, lag) => {
          const at = t => {
            const q = Math.pow(t, 0.8),
              w = Math.sin(t * 3.1416) * krumm;
            return [x0 + (x1 - x0) * q + w * (y1 - y0) * -0.6, y0 + (y1 - y0) * t + w * (x1 - x0) * 0.6];
          };
          for (let i = 0; i < 26; i++) {
            const [a, b] = at(i / 26),
              [c, d] = at((i + 1) / 26),
              h = [lag, 0.86 * lag, 0.7 * lag];
            holz(D, a, b, c, d, dick * (1 - (0.65 * i) / 26), dick * (1 - (0.65 * (i + 1)) / 26), h);
          }
          let s = z() < 0.5 ? 1 : -1;
          for (let i = 1; i <= n; i++) {
            const t = Math.min(1, (i + 0.7 * (z() - 0.5)) / n),
              [a, b] = at(t),
              [c, d] = at(Math.min(1, t + 0.03)),
              [e, g] = at(Math.max(0, t - 0.03)),
              r = Math.atan2(c - e, g - d);
            s = z() < 0.86 ? -s : s;
            const f = F[Math.min(F.length - 1, Math.floor((z() * 0.62 + 0.38 * z()) * F.length))],
              v = lag * (0.8 + 0.34 * z()) * (0.86 + 0.2 * t),
              k = PX * U.l * l * (0.62 + 0.55 * z()) * (1 - 0.3 * t * t),
              w = r + s * U.ab * (0.45 + 0.95 * z()),
              br = PX * U.b * l * (0.72 + 0.5 * z());
            blatt(
              D,
              a,
              b,
              w,
              k,
              br,
              f.map(q => q * v),
              U.form
            );
          }
          return at;
        };
      for (let r = 0; r < U.stangen; r++) {
        const lag = 0.68 + (0.36 * r) / (U.stangen - 1),
          x0 = PX * (0.5 + (z() - 0.5) * 0.07),
          // (from left to right in a mixed order)
          o = ((r * 5 + 1) % U.stangen) / (U.stangen - 1) - 0.5,
          x1 = PX * (0.5 + o * U.breit + (z() - 0.5) * 0.08),
          y1 = PX * (0.03 + 0.3 * z() * z() + 0.18 * Math.abs(o)),
          at = stange(x0, PX - 1, x1, y1, (z() - 0.5) * 0.24, 3.6, U.n, 1, lag);
        for (let i = 0; i < U.seite; i++) {
          const t = 0.16 + (0.68 * (i + z())) / U.seite,
            [a, b] = at(t),
            w = (z() < 0.5 ? -1 : 1) * (0.5 + 0.5 * z()),
            k = PX * (0.13 + 0.1 * z()) * (1.1 - 0.5 * t),
            m = Math.round(U.n * 0.24);
          stange(a, b, a + Math.sin(w) * k, b - Math.cos(w) * k, (z() - 0.5) * 0.3, 2, m, 0.92, lag * 0.96);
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
    // the stem: from the middle of the card's foot upwards, bent a little; at its sides twigs, each standing free of the next – so the spray
    // stays feathered when it is only two dozen pixels large (a full mass of leaves became a cabbage at 20 m)
    const stiel = t => [PX * (0.5 + A.bend * Math.sin(t * 4.4 + 0.4) - A.bend * 0.39), PX * (1 - 0.9 * t)],
      n = A.n,
      L = [];
    for (let i = 0; i < 24; i++) {
      const [a, b] = stiel((i / 24) * 0.86),
        [c, d] = stiel(((i + 1) / 24) * 0.86);
      holz(D, a, b, c, d, 6.4 - 0.2 * i, 6.2 - 0.2 * i, [1, 1, 1]);
    }
    let s = z() < 0.5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      // from the foot to the tip: longer below, shorter above; the angle closes towards the tip
      const t = 0.06 + (0.76 * (i + 0.35 * (z() - 0.5))) / (n - 1);
      s = -s;
      L.push({
        t,
        a: (s * (A.oeffnen * (1 - 0.5 * t) + 20 * (z() - 0.5)) * Math.PI) / 180,
        k: A.s * (1.16 - 0.5 * t) * (0.72 + 0.5 * z()),
        hell: 0.7 + 0.38 * z(),
      });
    }
    L.push({ t: 0.8, a: (z() - 0.5) * 0.3, k: A.s * 0.66, hell: 1.04 });
    // those behind first and darker
    L.sort((p, q) => p.hell - q.hell);
    L.forEach((q, i) => {
      const [x, y] = stiel(q.t),
        k = PX * q.k,
        v = q.hell,
        g = (z() - 0.5) * 0.16; // a little yellower or bluer
      // (the twig's own stalk is bare for a while: it starts inside the stem's leaves)
      lege(
        D,
        Q,
        x - Math.sin(q.a) * k * A.ein,
        y + Math.cos(q.a) * k * A.ein,
        q.a,
        k,
        [v * A.farbe[0] * (1 + g), v * A.farbe[1], v * A.farbe[2] * (1 - g)],
        z() < 0.5,
        i > 0
      );
    });
    if (A.deko) DEKO[A.deko](D, zufall(name.length * 31 + name.charCodeAt(name.length - 1)));
    return fertig(D);
  }
  // what lies under the trees: four patches of a good metre in one picture – fallen round leaves, fallen leaves of ash and oak on their twigs, both
  // thinner towards the edge, blossom petals, and leaves a winter old
  const BODEN = {
    rund: {
      n: 120,
      l: [22, 38],
      f: [
        [216, 170, 54],
        [196, 138, 44],
        [168, 104, 40],
        [126, 80, 40],
        [206, 116, 44],
        [172, 156, 66],
        [224, 188, 84],
      ],
    },
    fein: {
      n: 150,
      l: [16, 30],
      f: [
        [150, 106, 54],
        [122, 82, 44],
        [172, 128, 62],
        [96, 66, 40],
        [164, 146, 78],
      ],
    },
    blueten: {
      n: 430,
      l: [8, 13],
      f: [
        [252, 244, 244],
        [248, 226, 232],
        [255, 250, 248],
        [240, 206, 216],
      ],
    },
    alt: {
      n: 130,
      l: [18, 34],
      f: [
        [92, 66, 44],
        [112, 82, 54],
        [76, 56, 40],
        [128, 100, 70],
        [98, 84, 62],
      ],
    },
  };
  function streu(name) {
    const B = BODEN[name],
      z = zufall(name.length * 13 + name.charCodeAt(0)),
      D = new Float32Array(PX * PX * 4);
    for (let i = 0; i < B.n; i++) {
      const r = PX * 0.47 * Math.pow(z(), 0.62),
        a = z() * 6.283,
        f = B.f[Math.floor(z() * B.f.length)],
        v = 0.74 + 0.36 * z(),
        l = B.l[0] + (B.l[1] - B.l[0]) * z(),
        w = z() * 6.283;
      blatt(
        D,
        PX / 2 + Math.cos(a) * r,
        PX / 2 + Math.sin(a) * r,
        w,
        l,
        l * (name === 'fein' ? 0.36 : 0.66) * (0.6 + 0.5 * z()),
        f.map(q => q * v),
        name === 'fein' ? 0 : 1
      );
    }
    return fertig(D);
  }
  // four sprays in one picture (each half as large): column and row of quarter i: i % 2, i >> 1 (from the top)
  function viertel(L) {
    const d = new Uint8ClampedArray(PX * PX * 4),
      h = PX / 2;
    L.forEach((S, i) => {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < h; x++) {
          let r = 0,
            g = 0,
            b = 0,
            a = 0;
          for (let e = 0; e < 4; e++) {
            const o = ((y * 2 + (e >> 1)) * PX + x * 2 + (e & 1)) * 4,
              al = S.d[o + 3];
            r += S.d[o] * al;
            g += S.d[o + 1] * al;
            b += S.d[o + 2] * al;
            a += al;
          }
          // (an empty rim of two pixels between the quarters)
          if (!a || x < 2 || y < 2 || x > h - 3 || (i < 2 && y > h - 1)) continue;
          const o = ((y + (i >> 1) * h) * PX + x + (i & 1) * h) * 4;
          d[o] = r / a;
          d[o + 1] = g / a;
          d[o + 2] = b / a;
          d[o + 3] = a / 4;
        }
    });
    return { w: PX, h: PX, d };
  }
  return { PX, ARTEN, HECKE, BODEN, male, viertel, streu, gruen };
})();
