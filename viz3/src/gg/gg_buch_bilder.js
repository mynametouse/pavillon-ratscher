// ===================== natur-verweilen: the drawings of the garden book (GGBUCHBILDER, pure but for the paper it draws on) =====================
// Plants as in an old herbal: a twig with its leaves, its blossom and its fruit; a herb from the root up – ink lines that are not quite even, watercolour
// that pools at its edges. Everything is drawn with a 2D context `c` (fill, stroke, transform), so that the same code runs on the page's canvas and in the
// preview without a browser. Each drawing has its own seed: a plant looks the same every time one opens the book.
//   GGBUCHBILDER.art(p)                       which kind of drawing a plant gets: { form, blatt, frucht, bluete … }
//   GGBUCHBILDER.pflanze(c, B, w, h, seed)    B: { form …, farben: { laub, bluete, frucht } } into the box 0 … w, 0 … h (y down)
//   GGBUCHBILDER.vignette(c, name, w, h)      a small picture over a poem
//   GGBUCHBILDER.zierde(c, x, y, l)           the small ornament under a heading
export const GGBUCHBILDER = (() => {
  const { sin, cos, PI, min, max, floor, hypot, atan2, abs } = Math,
    TAU = 2 * PI;
  function zufall(seed) {
    let a = (Math.imul((seed | 0) + 77, 0x9e3779b1) ^ 0x1b873593) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const TINTE = 'rgba(58,50,36,0.78)';
  const zahl = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rgba = (h, a, k = 1) => {
    const [r, g, b] = (Array.isArray(h) ? h : zahl(h)).map(v => max(0, min(255, Math.round(v * k))));
    return `rgba(${r},${g},${b},${a})`;
  };
  const misch = (a, b, t) => zahl(a).map((v, i) => v + ((Array.isArray(b) ? b : zahl(b))[i] - v) * t);
  // a closed smooth line through points
  function weg(c, P, zu = true) {
    const n = P.length;
    c.beginPath();
    c.moveTo(P[0][0], P[0][1]);
    for (let i = 0; i < (zu ? n : n - 1); i++) {
      const g = k => (zu ? P[((k % n) + n) % n] : P[max(0, min(n - 1, k))]),
        a = g(i - 1),
        b = g(i),
        d = g(i + 1),
        e = g(i + 2);
      c.bezierCurveTo(
        b[0] + (d[0] - a[0]) / 6,
        b[1] + (d[1] - a[1]) / 6,
        d[0] - (e[0] - b[0]) / 6,
        d[1] - (e[1] - b[1]) / 6,
        d[0],
        d[1]
      );
    }
    if (zu) c.closePath();
  }
  // a shape in watercolour: a light wash, a second one that has run to one side, the pigment at the edge, ink round it (not everywhere)
  function lasur(c, P, farbe, R, o = {}) {
    const m = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]),
      k = o.kraft ?? 1;
    weg(c, P);
    // what lies on top of something hides it: a layer of the paper's colour first
    if (o.deck !== 0) {
      c.fillStyle = `rgba(245,237,218,${o.deck ?? 0.5})`;
      c.fill();
    }
    c.fillStyle = rgba(farbe, 0.62 * k);
    c.fill();
    const dx = (R() - 0.35) * 0.18,
      dy = (R() - 0.3) * 0.2,
      Q = P.map(p => [m[0] + (p[0] - m[0]) * (0.72 + dx), m[1] + (p[1] - m[1]) * (0.78 + dy) + (p[1] - m[1]) * 0.04]);
    if (o.zweite !== 0) {
      weg(c, Q);
      c.fillStyle = rgba(farbe, 0.34 * k, 0.8);
      c.fill();
    }
    weg(c, P);
    c.lineWidth = (o.rand ?? 1.5) * 1.1;
    c.strokeStyle = rgba(farbe, 0.4 * k, 0.62);
    c.stroke();
    if (o.tinte !== 0) {
      weg(
        c,
        P.map(p => [p[0] + (R() - 0.5) * 0.5, p[1] + (R() - 0.5) * 0.5])
      );
      c.lineWidth = o.tinte ?? 0.85;
      c.strokeStyle = TINTE;
      c.stroke();
    }
  }
  function strich(c, P, b, farbe) {
    weg(c, P, false);
    c.lineWidth = b;
    c.strokeStyle = farbe;
    c.stroke();
  }
  // a stem that gets thinner: a filled band along a line
  function stiel(c, P, b0, b1, farbe, R) {
    const L = [],
      Q = [],
      n = P.length;
    for (let i = 0; i < n; i++) {
      const a = P[max(0, i - 1)],
        d = P[min(n - 1, i + 1)],
        l = hypot(d[0] - a[0], d[1] - a[1]) || 1,
        b = (b0 + ((b1 - b0) * i) / (n - 1)) / 2,
        x = (-(d[1] - a[1]) / l) * b,
        y = ((d[0] - a[0]) / l) * b;
      L.push([P[i][0] + x, P[i][1] + y]);
      Q.push([P[i][0] - x, P[i][1] - y]);
    }
    lasur(c, [...L, ...Q.reverse()], farbe, R, { rand: 0.9, tinte: 0.7, zweite: 0, deck: 0.7, kraft: 1.25 });
  }
  const bogen = (x0, y0, x1, y1, krumm, n = 9) => {
    const dx = x1 - x0,
      dy = y1 - y0,
      out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        k = sin(PI * t) * krumm;
      out.push([x0 + dx * t - dy * k, y0 + dy * t + dx * k]);
    }
    return out;
  };
  const auf = (P, t) => {
    const u = t * (P.length - 1),
      i = min(P.length - 2, floor(u)),
      f = u - i,
      a = P[i],
      b = P[i + 1];
    return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, w: atan2(b[1] - a[1], b[0] - a[0]) };
  };
  function in_(c, x, y, w, s, f) {
    c.save();
    c.translate(x, y);
    c.rotate(w);
    if (s !== 1) c.scale(s, s);
    f();
    c.restore();
  }
  // ---------------- leaves: along +x from the stalk, length l, width b ----------------
  const FORM = {
    oval: t => Math.pow(sin(PI * Math.pow(t, 0.8)), 0.8),
    rund: t => Math.pow(sin(PI * Math.pow(t, 0.95)), 0.55),
    lanzett: t => Math.pow(sin(PI * Math.pow(t, 0.72)), 1.15),
    herz: t => (t < 0.12 ? 0.75 + t * 2 : Math.pow(1 - (t - 0.12) / 0.88, 0.8) * (1 + 0.25 * sin(PI * t))),
    spatel: t => Math.pow(sin(PI * Math.pow(t, 1.7)), 0.8),
  };
  function blatt(c, art, l, b, farbe, R, o = {}) {
    const dunkel = rgba(farbe, 0.6, 0.55);
    if (art === 'nadel') {
      // a tuft of needles
      const n = o.n || 9;
      for (let i = 0; i < n; i++) {
        const w = (i / (n - 1) - 0.5) * 1.5 + (R() - 0.5) * 0.1,
          k = l * (0.8 + 0.3 * R());
        strich(
          c,
          bogen(0, 0, cos(w) * k, sin(w) * k, (R() - 0.5) * 0.1, 3),
          max(1, b * 0.09),
          rgba(farbe, 0.85, 0.75 + 0.4 * R())
        );
      }
      return;
    }
    if (art === 'gefiedert') {
      const n = o.n || 4,
        S = bogen(0, 0, l, 0, 0.06);
      strich(c, S, 1.3, dunkel);
      for (let i = 0; i < n; i++) {
        const p = auf(S, 0.24 + (0.62 * i) / n);
        for (const s of [-1, 1])
          in_(c, p.x, p.y, p.w + s * (1.05 - 0.1 * i), 1, () =>
            blatt(c, o.fieder || 'oval', l * 0.36 * (1 - 0.07 * i), b * 0.42, farbe, R, { zahn: o.zahn, adern: 2 })
          );
      }
      const e = auf(S, 0.97);
      in_(c, e.x, e.y, e.w, 1, () =>
        blatt(c, o.fieder || 'oval', l * 0.38, b * 0.46, farbe, R, { zahn: o.zahn, adern: 2 })
      );
      return;
    }
    if (art === 'drei') {
      strich(
        c,
        [
          [0, 0],
          [l * 0.35, 0],
        ],
        1.3,
        dunkel
      );
      for (const s of [-1, 1, 0])
        in_(c, l * 0.33, 0, s * 1.15, 1, () =>
          blatt(c, o.fieder || 'oval', l * (s ? 0.52 : 0.62), b * 0.62, farbe, R, { zahn: o.zahn ?? 5, adern: 4 })
        );
      return;
    }
    if (art === 'fein') {
      // finely cut (carrot, dill, yarrow)
      const S = bogen(0, 0, l, 0, 0.08);
      strich(c, S, 1.2, dunkel);
      for (let i = 1; i < 10; i++) {
        const p = auf(S, i / 10),
          k = sin(PI * Math.pow(i / 10, 0.8)) * b * 0.55;
        for (const s of [-1, 1]) {
          const a = p.w + s * 0.95,
            Q = bogen(p.x, p.y, p.x + cos(a) * k, p.y + sin(a) * k, 0.1 * s, 4);
          strich(c, Q, 1.1, rgba(farbe, 0.85, 0.85));
          for (let j = 1; j < 4; j++) {
            const q = auf(Q, j / 3.4);
            for (const r of [-1, 1])
              strich(
                c,
                bogen(q.x, q.y, q.x + cos(a + r * 0.75) * k * 0.3, q.y + sin(a + r * 0.75) * k * 0.3, 0, 2),
                1,
                rgba(farbe, 0.8, 0.95)
              );
          }
        }
      }
      return;
    }
    const P = [],
      n = art === 'ahorn' || art === 'lappig' || art === 'eiche' ? 0 : 13;
    if (art === 'ahorn' || art === 'lappig') {
      const Z =
          art === 'ahorn'
            ? [
                [-2.2, 0.55],
                [-1.05, 0.9],
                [0, 1.08],
                [1.05, 0.9],
                [2.2, 0.55],
              ]
            : [
                [-1.75, 0.68],
                [-0.75, 0.92],
                [0, 1.0],
                [0.75, 0.92],
                [1.75, 0.68],
              ],
        tief = art === 'ahorn' ? 0.42 : 0.66;
      P.push([0, 0]);
      Z.forEach(([w, k], i) => {
        const m = l * 0.36;
        if (art === 'ahorn') P.push([m + cos(w - 0.24) * l * 0.44 * k, sin(w - 0.24) * b * 0.42 * k]);
        P.push([m + cos(w) * l * 0.62 * k, sin(w) * b * 0.6 * k]);
        if (art === 'ahorn') P.push([m + cos(w + 0.24) * l * 0.44 * k, sin(w + 0.24) * b * 0.42 * k]);
        if (i < 4) {
          const v = (w + Z[i + 1][0]) / 2;
          P.push([m + cos(v) * l * 0.62 * tief, sin(v) * b * 0.6 * tief]);
        }
      });
    } else if (art === 'eiche') {
      const K = 4;
      for (const s of [1, -1]) {
        const T = [];
        for (let i = 0; i <= K * 4; i++) {
          const t = i / (K * 4),
            u = 0.5 - 0.5 * cos(t * K * TAU);
          T.push([
            l * (0.04 + 0.96 * t),
            s * b * 0.5 * Math.pow(sin(PI * Math.pow(0.06 + t * 0.9, 1.25)), 0.75) * (0.5 + 0.5 * u),
          ]);
        }
        P.push(...(s > 0 ? T : T.reverse()));
      }
    } else if (art === 'herz') {
      const T = [
          [0.05, 0.02],
          [-0.05, 0.2],
          [0.0, 0.4],
          [0.16, 0.5],
          [0.38, 0.47],
          [0.6, 0.34],
          [0.8, 0.16],
          [1, 0],
        ],
        z = o.zahn || 0,
        E = T.map(([x, y], i) => [l * x, b * y * (z && i % 2 && i > 1 && i < 7 ? 1 + 0.016 * z : 1)]);
      P.push(
        ...E,
        ...E.slice(0, -1)
          .reverse()
          .map(([x, y]) => [x, -y])
      );
    } else {
      const f = FORM[art] || FORM.oval,
        z = o.zahn || 0;
      for (const s of [1, -1]) {
        const T = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n,
            zack = z && i % 2 && i > 1 && i < n - 1 ? 1 + 0.02 * z : 1;
          T.push([l * t, s * b * 0.5 * f(t) * zack * (0.96 + 0.08 * R())]);
        }
        P.push(...(s > 0 ? T : T.reverse().slice(1, -1)));
      }
    }
    lasur(c, P, farbe, R, { kraft: o.kraft });
    // the veins: lighter than the leaf where the paint was wiped, a hair of ink in the middle
    strich(c, bogen(0, 0, l * 0.94, 0, 0.015, 5), 1.1, dunkel);
    if (art === 'ahorn' || art === 'lappig') {
      for (const w of [-1.05, -0.5, 0.5, 1.05])
        strich(
          c,
          bogen(l * 0.06, 0, l * 0.36 + cos(w * 1.5) * l * 0.34, sin(w * 1.5) * b * 0.36, w * 0.06, 4),
          0.7,
          rgba(farbe, 0.6, 0.55)
        );
      return;
    }
    const A = o.adern ?? 5;
    for (let i = 1; i <= A; i++) {
      const t = (i / (A + 1)) * 0.86,
        br = b * 0.4 * (FORM[art] || FORM.oval)(min(0.96, t + 0.12));
      for (const s of [-1, 1])
        strich(
          c,
          [
            [l * t, 0],
            [l * (t + 0.07), s * br * 0.5],
            [l * (t + 0.11), s * br * 0.88],
          ],
          0.6,
          rgba(farbe, 0.55, 0.6)
        );
    }
  }
  // ---------------- blossoms: at the origin, size r; seen from the front ----------------
  function bluete(c, art, r, farbe, R, o = {}) {
    const hell = misch(farbe, '#fffdf6', 0.25);
    if (art === 'stern5' || art === 'korb' || art === 'sechs' || art === 'vier') {
      const n = art === 'korb' ? o.n || 15 : art === 'sechs' ? 6 : art === 'vier' ? 4 : 5,
        br = art === 'korb' ? o.breit || 0.26 : 0.72;
      for (let i = 0; i < n; i++)
        in_(c, 0, 0, (i / n) * TAU + (R() - 0.5) * 0.12, 1, () => {
          const l = r * (0.92 + 0.14 * R()),
            b = r * br,
            i0 = art === 'korb' ? r * 0.24 : r * 0.08;
          lasur(
            c,
            [
              [i0, 0],
              [i0 + (l - i0) * 0.5, -b * 0.42],
              [l * 0.92, -b * 0.34],
              [l, 0],
              [l * 0.92, b * 0.34],
              [i0 + (l - i0) * 0.5, b * 0.42],
            ],
            hell,
            R,
            { tinte: 0.6, rand: 1, deck: 0.92 }
          );
          if (art !== 'korb')
            strich(
              c,
              [
                [i0, 0],
                [l * 0.6, 0],
              ],
              0.6,
              rgba(farbe, 0.6, 0.7)
            );
        });
      const m = o.mitte || (art === 'korb' ? '#8a5a1e' : '#d9b440'),
        rm = art === 'korb' ? r * (o.kern || 0.34) : r * 0.16;
      const K = [];
      for (let i = 0; i < 9; i++) K.push([cos((i / 9) * TAU) * rm, sin((i / 9) * TAU) * rm]);
      lasur(c, K, m, R, { tinte: 0.6 });
      if (art !== 'korb')
        for (let i = 0; i < 9; i++) {
          const a = R() * TAU,
            k = r * (0.22 + 0.16 * R());
          strich(
            c,
            [
              [0, 0],
              [cos(a) * k, sin(a) * k],
            ],
            0.6,
            rgba('#8a8a3a', 0.8)
          );
          punkt(c, cos(a) * k, sin(a) * k, max(0.9, r * 0.04), rgba('#c9942a', 0.95));
        }
      else
        for (let i = 0; i < 22; i++)
          punkt(
            c,
            cos(i * 2.4) * rm * Math.sqrt(i / 22),
            sin(i * 2.4) * rm * Math.sqrt(i / 22),
            max(0.7, r * 0.022),
            rgba(m, 0.8, 0.55)
          );
      return;
    }
    if (art === 'kugel' || art === 'dolde') {
      const n = o.n || 26;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996,
          k = Math.sqrt(i / n) * r,
          y = art === 'dolde' ? sin(a) * k * 0.42 - ((r * r - k * k) * 0.16) / r : sin(a) * k;
        in_(c, cos(a) * k, y, R() * TAU, 1, () => {
          for (let q = 0; q < 4; q++)
            in_(c, 0, 0, (q / 4) * TAU, 1, () => fleck(c, r * 0.07, 0, r * 0.085, r * 0.05, hell, 0.75));
          punkt(c, 0, 0, r * 0.024, rgba(farbe, 0.9, 0.6));
        });
      }
      return;
    }
    if (art === 'glocke') {
      lasur(
        c,
        [
          [0, 0],
          [-r * 0.34, r * 0.2],
          [-r * 0.42, r * 0.8],
          [-r * 0.58, r * 1.12],
          [-r * 0.22, r * 1.0],
          [0, r * 1.16],
          [r * 0.22, r * 1.0],
          [r * 0.58, r * 1.12],
          [r * 0.42, r * 0.8],
          [r * 0.34, r * 0.2],
        ],
        hell,
        R,
        { tinte: 0.7 }
      );
      return;
    }
    if (art === 'trichter') {
      // a narcissus: six petals behind, the trumpet before them
      bluete(c, 'sechs', r, farbe, R, { mitte: farbe });
      const T = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU,
          k = r * (0.4 + (i % 2 ? 0.05 : 0));
        T.push([cos(a) * k, sin(a) * k]);
      }
      lasur(c, T, '#e8a31e', R);
      const I = [];
      for (let i = 0; i < 10; i++) I.push([cos((i / 10) * TAU) * r * 0.22, sin((i / 10) * TAU) * r * 0.22]);
      lasur(c, I, '#b9761a', R, { tinte: 0.5 });
      return;
    }
    if (art === 'schmetter') {
      lasur(
        c,
        [
          [0, 0],
          [-r * 0.7, -r * 0.5],
          [-r * 0.3, -r * 1.1],
          [r * 0.3, -r * 1.1],
          [r * 0.7, -r * 0.5],
        ],
        hell,
        R
      );
      lasur(
        c,
        [
          [0, 0],
          [-r * 0.35, -r * 0.1],
          [-r * 0.3, r * 0.4],
          [0, r * 0.55],
          [r * 0.3, r * 0.4],
          [r * 0.35, -r * 0.1],
        ],
        farbe,
        R
      );
    }
  }
  const punkt = (c, x, y, r, f) => {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = f;
    c.fill();
  };
  function fleck(c, x, y, a, b, farbe, k) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, TAU);
    c.fillStyle = rgba(farbe, k);
    c.fill();
    c.lineWidth = 0.5;
    c.strokeStyle = rgba(farbe, 0.6, 0.6);
    c.stroke();
  }
  // a spike of small flowers along +x
  function aehre(c, l, b, farbe, R, dicht = 26) {
    for (let i = 0; i < dicht; i++) {
      const t = i / dicht,
        k = b * (1 - t * 0.75);
      for (const s of [-1, 1])
        fleck(
          c,
          l * t + R() * 2,
          s * k * (0.25 + 0.35 * R()),
          k * 0.42,
          k * 0.3,
          misch(farbe, '#fffdf6', 0.15 + R() * 0.25),
          0.8
        );
    }
  }
  // ---------------- fruits: hanging from the origin, size r ----------------
  function rund(c, x, y, rx, ry, farbe, R, o = {}) {
    const P = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - PI / 2,
        kerbe = o.kerbe
          ? 1 - o.kerbe * Math.pow(max(0, cos(a + PI / 2)), 8) - (o.boden || 0) * Math.pow(max(0, cos(a - PI / 2)), 8)
          : 1,
        birne = o.birne ? 1 - o.birne * max(0, -sin(a)) : 1;
      P.push([x + cos(a) * rx * birne * (0.98 + 0.04 * R()), y + sin(a) * ry * kerbe]);
    }
    lasur(c, P, farbe, R, { kraft: 1.12, deck: 0.92 });
    // light on it: the paper left free
    c.beginPath();
    c.ellipse(x - rx * 0.36, y - ry * 0.3, rx * 0.17, ry * 0.26, 0.5, 0, TAU);
    c.fillStyle = 'rgba(255,252,240,0.72)';
    c.fill();
  }
  const HOLZ = '#7a5a3a';
  function frucht(c, art, r, farbe, R, laub) {
    const st = (x, y, l, k = 0.1) => strich(c, bogen(x, y, x, y + l, k, 4), 1.4, rgba(HOLZ, 0.95, 0.7));
    if (art === 'apfel' || art === 'quitte' || art === 'pfirsich' || art === 'mispel') {
      st(0, 0, r * 0.75);
      rund(c, 0, r * 1.55, r, r * 0.92, farbe, R, { kerbe: 0.16, boden: 0.07 });
      if (art === 'apfel')
        for (let i = 0; i < 7; i++)
          strich(
            c,
            bogen(r * (-0.6 + i * 0.2), r * 0.95, r * (-0.72 + i * 0.24), r * 2.05, (i - 3) * -0.05, 4),
            0.9,
            rgba(farbe, 0.35, 0.75)
          );
      if (art === 'pfirsich')
        strich(c, bogen(r * 0.1, r * 0.8, r * 0.05, r * 2.35, -0.28, 6), 1, rgba(farbe, 0.6, 0.6));
      strich(
        c,
        [
          [-r * 0.1, r * 2.42],
          [0, r * 2.5],
          [r * 0.12, r * 2.41],
        ],
        1.1,
        TINTE
      );
    } else if (art === 'birne') {
      st(0, 0, r * 0.7, 0.2);
      rund(c, 0, r * 1.95, r * 0.95, r * 1.32, farbe, R, { birne: 0.52 });
      strich(
        c,
        [
          [-r * 0.1, r * 3.22],
          [0, r * 3.3],
          [r * 0.12, r * 3.21],
        ],
        1.1,
        TINTE
      );
    } else if (art === 'kirsche') {
      for (const [x, l] of [
        [-r * 0.95, r * 2.5],
        [r * 0.85, r * 2.9],
      ]) {
        strich(c, bogen(0, 0, x, l, x > 0 ? -0.14 : 0.14, 6), 1.2, rgba(laub, 0.95, 0.75));
        rund(c, x, l + r * 0.72, r * 0.82, r * 0.78, farbe, R, { kerbe: 0.14 });
      }
    } else if (art === 'pflaume') {
      st(0, 0, r * 0.7);
      rund(c, 0, r * 1.75, r * 0.78, r * 1.08, farbe, R, { kerbe: 0.06 });
      strich(c, bogen(r * 0.05, r * 0.7, r * 0.02, r * 2.8, -0.2, 6), 0.9, rgba(farbe, 0.6, 0.55));
      c.beginPath();
      c.ellipse(-r * 0.2, r * 1.6, r * 0.4, r * 0.7, 0.2, 0, TAU);
      c.fillStyle = 'rgba(225,230,245,0.2)';
      c.fill();
    } else if (art === 'traube' || art === 'wein') {
      const n = art === 'wein' ? 24 : 9,
        L = r * (art === 'wein' ? 5 : 4.6);
      strich(c, bogen(0, 0, r * 0.15, L, 0.05, 5), 1.1, rgba(laub, 0.9, 0.8));
      for (let i = 0; i < n; i++) {
        const t = i / n,
          b = art === 'wein' ? r * 1.7 * (1 - t * 0.8) : r * 0.62;
        rund(
          c,
          art === 'wein' ? (R() - 0.5) * 2 * b : (i % 2 ? 1 : -1) * b,
          r * 0.8 + t * L * 0.95,
          r * 0.6 * (1 - t * 0.15),
          r * 0.6 * (1 - t * 0.15),
          farbe,
          R
        );
      }
    } else if (art === 'beeren' || art === 'dolde') {
      // a flat bunch on forked stalks
      const n = art === 'dolde' ? 19 : 7;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996,
          k = Math.sqrt((i + 0.4) / n) * r * (art === 'dolde' ? 3 : 1.9),
          x = cos(a) * k,
          y = r * 2.3 + sin(a) * k * 0.5;
        strich(c, bogen(0, 0, x, y, (x > 0 ? -1 : 1) * 0.08, 4), 0.9, rgba(laub, 0.75, 0.75));
      }
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996,
          k = Math.sqrt((i + 0.4) / n) * r * (art === 'dolde' ? 3 : 1.9);
        rund(c, cos(a) * k, r * 2.3 + sin(a) * k * 0.5, r * 0.5, r * 0.5, farbe, R);
      }
    } else if (art === 'sammel') {
      st(0, 0, r * 0.6);
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 5 - (j > 2 ? j - 2 : 0); i++) {
          const m = 5 - (j > 2 ? j - 2 : 0);
          rund(c, (i - (m - 1) / 2) * r * 0.42, r * 0.95 + j * r * 0.4, r * 0.25, r * 0.25, farbe, R);
        }
      for (const w of [-0.9, -0.3, 0.3, 0.9])
        in_(c, 0, r * 0.62, w + PI / 2, 1, () => blatt(c, 'lanzett', r * 0.6, r * 0.26, laub, R, { adern: 0 }));
    } else if (art === 'erdbeere') {
      st(0, 0, r * 0.7);
      const P = [
        [-r * 0.7, r * 0.95],
        [-r * 0.78, r * 1.4],
        [-r * 0.4, r * 2.1],
        [0, r * 2.5],
        [r * 0.4, r * 2.1],
        [r * 0.78, r * 1.4],
        [r * 0.7, r * 0.95],
        [0, r * 0.8],
      ];
      lasur(c, P, farbe, R, { kraft: 1.15 });
      for (let i = 0; i < 15; i++)
        punkt(c, (R() - 0.5) * r * 1.05, r * (1.15 + R() * 0.85), max(0.8, r * 0.05), 'rgba(250,226,150,0.95)');
      for (const w of [-1.25, -0.6, 0, 0.6, 1.25])
        in_(c, 0, r * 0.82, w + PI / 2, 1, () => blatt(c, 'lanzett', r * 0.7, r * 0.3, laub, R, { adern: 0 }));
    } else if (art === 'nuss') {
      for (const [x, y] of [
        [-r * 0.55, r * 1.1],
        [r * 0.6, r * 1.35],
      ]) {
        rund(c, x, y, r * 0.66, r * 0.7, farbe, R);
        for (let i = 0; i < 6; i++)
          in_(c, x, y - r * 0.62, PI / 2 + (i - 2.5) * 0.42, 1, () =>
            blatt(c, 'lanzett', r * 0.85, r * 0.3, laub, R, { adern: 1 })
          );
      }
    } else if (art === 'eichel') {
      for (const x of [-r * 0.6, r * 0.7]) {
        strich(c, bogen(0, 0, x, r * 1.1, 0.1, 4), 1.1, rgba(HOLZ, 0.9));
        rund(c, x, r * 2.0, r * 0.42, r * 0.8, '#a98a4a', R);
        lasur(
          c,
          [
            [x - r * 0.5, r * 1.5],
            [x - r * 0.4, r * 1.1],
            [x + r * 0.4, r * 1.1],
            [x + r * 0.5, r * 1.5],
            [x, r * 1.62],
          ],
          '#7a5f3a',
          R
        );
      }
    } else if (art === 'zapfen') {
      for (const [x, l] of [
        [-r * 0.8, r * 0.7],
        [r * 0.7, r * 1.0],
      ]) {
        strich(c, bogen(0, 0, x, l, 0.1, 4), 1.1, rgba(HOLZ, 0.9));
        rund(c, x, l + r * 0.75, r * 0.5, r * 0.72, farbe, R);
        for (let i = 0; i < 4; i++)
          strich(
            c,
            bogen(x - r * 0.45, l + r * (0.35 + i * 0.27), x + r * 0.45, l + r * (0.35 + i * 0.27), 0.18, 4),
            0.8,
            TINTE
          );
      }
    } else if (art === 'fluegel') {
      for (const s of [-1, 1])
        in_(c, 0, r * 0.7, PI / 2 - s * 0.95, 1, () => {
          rund(c, r * 0.28, 0, r * 0.28, r * 0.24, farbe, R);
          lasur(
            c,
            [
              [r * 0.45, -r * 0.12],
              [r * 1.5, -r * 0.42],
              [r * 2.2, -r * 0.1],
              [r * 1.9, r * 0.24],
              [r * 0.5, r * 0.14],
            ],
            misch(farbe, '#e8d8a0', 0.5),
            R,
            { kraft: 0.8 }
          );
        });
      st(0, 0, r * 0.7);
    } else if (art === 'kaetzchen') {
      in_(c, 0, 0, PI / 2 + 0.15, 1, () => aehre(c, r * 3.2, r * 0.8, farbe, R, 18));
    } else if (art === 'schote') {
      for (const s of [-1, 0.5])
        in_(c, 0, 0, PI / 2 + s * 0.35, 1, () => {
          lasur(
            c,
            [
              [0, 0],
              [r * 0.7, -r * 0.34],
              [r * 2.6, -r * 0.4],
              [r * 3.6, 0],
              [r * 2.6, r * 0.34],
              [r * 0.7, r * 0.28],
            ],
            farbe,
            R
          );
          for (let i = 0; i < 5; i++)
            rund(c, r * (0.9 + i * 0.46), 0, r * 0.2, r * 0.2, misch(farbe, '#ffffff', 0.12), R);
        });
    } else if (art === 'tomate') {
      st(0, 0, r * 0.6);
      rund(c, 0, r * 1.5, r * 1.08, r * 0.95, farbe, R, { kerbe: 0.08 });
      for (let i = 0; i < 5; i++)
        in_(c, 0, r * 0.66, PI / 2 + (i - 2) * 0.62, 1, () =>
          blatt(c, 'lanzett', r * 0.72, r * 0.2, laub, R, { adern: 0 })
        );
    }
  }
  // ================================================ which drawing for which plant ================================================
  const Z = (blatt_, frucht_, bluete_, m = {}) =>
      Object.assign({ form: 'zweig', blatt: blatt_, frucht: frucht_, bluete: bluete_ }, m),
    K = (form, blatt_, bluete_, m = {}) => Object.assign({ form, blatt: blatt_, bluete: bluete_ }, m);
  const TAFEL = [
    [/apfel/, Z('oval', 'apfel', 'stern5', { zahn: 5, br: 0.62 })],
    [/birne-|^birne/, Z('oval', 'birne', 'stern5', { br: 0.62 })],
    [/quitte/, Z('oval', 'quitte', 'stern5', { br: 0.75 })],
    [/mispel/, Z('lanzett', 'mispel', 'stern5', { br: 0.42 })],
    [/kornelkirsche/, Z('oval', 'beeren', 'kugel', { br: 0.55 })],
    [/kirsche/, Z('oval', 'kirsche', 'stern5', { zahn: 6, br: 0.5 })],
    [/zwetsch|reneklode|mirabelle|schlehe/, Z('oval', 'pflaume', 'stern5', { zahn: 4, br: 0.55 })],
    [/pfirsich|nektarine/, Z('lanzett', 'pfirsich', 'stern5', { zahn: 4, br: 0.26 })],
    [/aprikose/, Z('herz', 'pfirsich', 'stern5', { br: 0.85 })],
    [/walnuss/, Z('gefiedert', 'nuss', null, { gross: 1.5 })],
    [/hasel/, Z('herz', 'nuss', 'kaetzchen', { zahn: 7, br: 0.85 })],
    [/eiche/, Z('eiche', 'eichel', null, { br: 0.62 })],
    [/buche/, Z('oval', 'nuss', null, { br: 0.6, adern: 7 })],
    [/ahorn/, Z('ahorn', 'fluegel', null, { br: 1.05 })],
    [/linde/, Z('herz', null, 'dolde', { zahn: 5, br: 0.95 })],
    [/erle/, Z('rund', 'zapfen', 'kaetzchen', { zahn: 5, br: 0.88 })],
    [/weide/, Z('lanzett', null, 'kaetzchen', { br: 0.22, dicht: 1.5 })],
    [/eberesche|speierling/, Z('gefiedert', 'dolde', 'dolde', { fieder: 'lanzett', n: 5, gross: 1.4 })],
    [/holunder/, Z('gefiedert', 'dolde', 'dolde', { n: 3, gross: 1.4 })],
    [/elsbeere/, Z('ahorn', 'beeren', 'dolde')],
    [/schneeball/, Z('ahorn', 'dolde', 'dolde')],
    [/kiefer/, Z('nadel', 'zapfen', null, { dicht: 1.8, br: 0.4 })],
    [/laerche/, Z('nadel', 'zapfen', null, { dicht: 2, gross: 0.6, nadeln: 15 })],
    [/eibe/, Z('nadel', 'beeren', null, { dicht: 2.2, gross: 0.55 })],
    [/johannis|josta/, Z('lappig', 'traube', null, { br: 1 })],
    [/stachel/, Z('lappig', 'beeren', null, { br: 1, gross: 0.75 })],
    [/himbeere|brombeere/, Z('drei', 'sammel', 'stern5', { zahn: 6 })],
    [/hundsrose|rose/, Z('gefiedert', 'beeren', 'stern5', { n: 3, zahn: 4, gross: 1.25, bgross: 1.5 })],
    [/weissdorn/, Z('lappig', 'beeren', 'stern5', { gross: 0.8 })],
    [/wein/, Z('ahorn', 'wein', null, { br: 1.1, ranke: true })],
    [/kiwi/, Z('herz', 'beeren', 'stern5', { br: 0.95, ranke: true })],
    [/erbsenstrauch/, Z('gefiedert', 'schote', 'schmetter', { n: 4, gross: 1.2 })],
    [/sanddorn|goumi/, Z('lanzett', 'beeren', null, { br: 0.2, dicht: 1.6 })],
    [/maulbeere/, Z('herz', 'sammel', null, { zahn: 6, br: 0.9 })],
    [/felsenbirne|aronia|heidelbeere|maibeere|liguster|faulbaum|pfaffen/, Z('oval', 'beeren', 'stern5', { br: 0.52 })],
    // herbs, vegetables, flowers
    [/tomate/, Z('gefiedert', 'tomate', 'stern5', { n: 3, gross: 1.4, zahn: 5, krautig: true })],
    [/bohne|erbse/, Z('drei', 'schote', 'schmetter', { krautig: true, zahn: 0, ranke: true })],
    [/zucchini|kuerbis/, K('rosette', 'lappig', 'trichter', { zahn: 4, gross: 1.3, kugel: true })],
    [/kartoffel/, K('wurzel', 'gefiedert', 'stern5', { knolle: 'kartoffel' })],
    [/moehre/, K('wurzel', 'fein', null, { knolle: 'moehre' })],
    [/zwiebel|knoblauch|lauch|schnittlauch/, K('halme', 'halm', 'kugel', {})],
    [/baerlauch/, K('halme', 'lanzett', 'dolde', { breit: 0.24 })],
    [/narzisse/, K('halme', 'halm', 'trichter', {})],
    [/salat|mangold|gruenkohl|rhabarber/, K('rosette', 'spatel', null, { br: 0.62, dicht: 1.4 })],
    [/petersilie|liebstoeckel|akelei/, K('staude', 'drei', 'glocke', { zahn: 6 })],
    [/dill|schafgarbe/, K('staude', 'fein', 'dolde', {})],
    [/lavendel|rosmarin/, K('staude', 'nadel', 'aehre', { n: 7, gross: 0.5 })],
    [/salbei|minze|thymian|beinwell/, K('staude', 'oval', 'aehre', { br: 0.42, paar: true })],
    [/ringelblume/, K('staude', 'spatel', 'korb', { br: 0.3, blaetter: 24 })],
    [
      /sonnenblume/,
      K('staude', 'herz', 'korb', { br: 0.8, eine: true, blaetter: 22, kern: 0.5, bgross: 2.1, zahn: 4 }),
    ],
    [/sonnenhut/, K('staude', 'lanzett', 'korb', { br: 0.32, blaetter: 13, kern: 0.36, mitte: '#a5532a' })],
    [/phlox/, K('staude', 'lanzett', 'kugel', { br: 0.24, paar: true })],
    [/klee/, K('staude', 'drei', 'kugel', { zahn: 0 })],
    [/waldmeister/, K('staude', 'lanzett', 'dolde', { br: 0.24, quirl: true })],
    [/erdbeere/, K('rosette', 'drei', 'stern5', { zahn: 6, frucht: 'erdbeere' })],
    [/kresse/, K('rosette', 'rund', 'stern5', { br: 1, gross: 0.9, bgross: 1.4 })],
  ];
  function art(p) {
    const k = String(p.id || p.name || '').toLowerCase();
    for (const [re, B] of TAFEL) if (re.test(k)) return B;
    const t = (p.darstellung && p.darstellung.typ) || '';
    return /baum|strauch/.test(t)
      ? Z('oval', p.darstellung.frucht ? 'beeren' : null, 'stern5', { br: 0.5 })
      : K('staude', 'lanzett', 'korb', { br: 0.28 });
  }
  // ================================================ the drawings ================================================
  function pflanze(c, B, w, h, seed = 1) {
    const R = zufall(seed),
      F = B.farben || {},
      laub = F.laub || '#4f7a35',
      blu = F.bluete || '#f6e6e8',
      fru = F.frucht || '#b04030',
      s = (min(w, h) / 300) * (B.form === 'zweig' ? 0.9 : 0.97); // everything below is thought for a box of 300
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.translate(w / 2 - 150 * s, h / 2 - 150 * s);
    c.scale(s, s);
    (FORMEN[B.form] || FORMEN.staude)(c, B, laub, blu, fru, R);
    c.restore();
  }
  const FORMEN = {
    // a twig that comes in from below, leaves by turns, the fruit hanging where it bends, the blossom at its end
    zweig(c, B, laub, blu, fru, R) {
      const S = bogen(52, 276, 214, 26, -0.13, 12),
        n = Math.round(8 * (B.dicht || 1)),
        gr = 78 * (B.gross || 1),
        holz = B.krautig ? laub : HOLZ;
      const seite = bogen(...Object.values(auf(S, 0.36)).slice(0, 2), 268, 150, 0.12, 8);
      stiel(c, seite, 4.2, 1.6, holz, R);
      stiel(c, S, 7, 2, holz, R);
      const L = [];
      for (let i = 0; i < n; i++) L.push([S, 0.16 + (0.84 * i) / n, i % 2 ? 1 : -1, 1 - 0.28 * (i / n)]);
      for (let i = 0; i < Math.round(n * 0.5); i++)
        L.push([seite, 0.3 + (0.7 * i) / (n * 0.5), i % 2 ? 1 : -1, 0.82 - 0.2 * (i / n)]);
      for (const [P, t, z, k] of L) {
        const p = auf(P, t),
          a = p.w + z * (0.82 + (R() - 0.5) * 0.4),
          l = gr * k * (0.9 + 0.2 * R());
        in_(c, p.x, p.y, a, 1, () => {
          strich(
            c,
            [
              [0, 0],
              [l * 0.16, 0],
            ],
            1.5,
            rgba(laub, 0.9, 0.7)
          );
          c.translate(l * 0.14, 0);
          blatt(c, B.blatt, l, l * (B.br || 0.55), misch(laub, R() < 0.5 ? '#c9c56a' : '#2f5a34', R() * 0.3), R, {
            zahn: B.zahn,
            n: B.n || B.nadeln,
            fieder: B.fieder,
            adern: B.adern,
          });
        });
      }
      if (B.ranke) {
        const p = auf(S, 0.6),
          Q = [];
        for (let i = 0; i < 26; i++) {
          const t = i / 25,
            r = 15 * (1 - t);
          Q.push([p.x - 22 - 26 * t + cos(t * 13) * r * t, p.y - 6 + 16 * t + sin(t * 13) * r * t]);
        }
        strich(c, [[p.x, p.y], ...Q], 1.2, rgba(laub, 0.9, 0.85));
      }
      if (B.frucht && fru) {
        const O =
          B.frucht === 'apfel' ||
          B.frucht === 'birne' ||
          B.frucht === 'quitte' ||
          B.frucht === 'pfirsich' ||
          B.frucht === 'mispel'
            ? [
                [S, 0.5, 23],
                [seite, 0.72, 20],
              ]
            : [
                [S, 0.42, 15],
                [S, 0.66, 13],
                [seite, 0.75, 14],
              ];
        for (const [P, t, r] of O) {
          const p = auf(P, t);
          in_(c, p.x, p.y, 0, 1, () => frucht(c, B.frucht, r, fru, R, laub));
        }
      }
      if (B.bluete === 'kaetzchen') {
        for (const t of [0.52, 0.7, 0.86]) {
          const p = auf(S, t);
          in_(c, p.x, p.y, 0, 1, () => frucht(c, 'kaetzchen', 9, blu, R, laub));
        }
      } else if (B.bluete) {
        const g = 21 * (B.bgross || 1),
          e = auf(S, 1);
        for (const [dx, dy, k] of B.bluete === 'dolde' || B.bluete === 'kugel'
          ? [[2, -10, 1.55]]
          : [
              [6, -8, 1.1],
              [-24, 8, 0.86],
              [28, 16, 0.74],
            ])
          in_(c, e.x + dx, e.y + dy + 6, (R() - 0.5) * 0.6, k, () =>
            bluete(c, B.bluete, g, blu, R, { mitte: B.mitte })
          );
      }
    },
    // a herb from the ground up
    staude(c, B, laub, blu, fru, R) {
      const n = B.eine ? 1 : 5,
        St = [];
      boden(c, 150, 278, 74, R);
      for (let i = 0; i < n; i++) {
        const k = n === 1 ? 0 : i / (n - 1) - 0.5,
          hoch = n === 1 ? 214 : 186 + 46 * cos(k * 2.6) - R() * 26;
        St.push(bogen(150 + k * 26, 276, 150 + k * 176 + (R() - 0.5) * 12, 276 - hoch, k * 0.22, 10));
      }
      St.forEach(S => stiel(c, S, n === 1 ? 7 : 3.4, n === 1 ? 4 : 1.7, laub, R));
      const gr = 52 * (B.gross || 1) * (n === 1 ? 1.5 : 1);
      for (const S of St) {
        const m = B.quirl ? 4 : n === 1 ? 7 : 6;
        for (let i = 0; i < m; i++) {
          const t = 0.1 + (0.66 * i) / m,
            p = auf(S, t),
            l = gr * (1 - 0.42 * t) * (0.88 + 0.24 * R()),
            zs = B.quirl ? [-1.3, -0.5, 0.4, 1.2] : B.paar ? [-0.95, 0.95] : [i % 2 ? 0.95 : -0.95];
          for (const z of zs)
            in_(c, p.x, p.y, p.w + z + (R() - 0.5) * 0.25, 1, () =>
              blatt(c, B.blatt, l, l * (B.br || 0.34), misch(laub, '#c9c56a', R() * 0.24), R, {
                zahn: B.zahn,
                n: B.n,
                adern: 3,
              })
            );
        }
        const e = auf(S, 1);
        if (B.bluete === 'aehre') in_(c, auf(S, 0.74).x, auf(S, 0.74).y, e.w, 1, () => aehre(c, 58, 10, blu, R, 22));
        else if (B.bluete === 'glocke')
          for (const [dx, dy] of [
            [0, 0],
            [-16, 16],
            [15, 20],
          ])
            in_(c, e.x + dx, e.y + dy, (R() - 0.5) * 0.5, 1, () => bluete(c, 'glocke', 19, blu, R));
        else if (B.bluete)
          in_(c, e.x, e.y, B.bluete === 'dolde' ? 0 : (R() - 0.5) * 0.5, 1, () =>
            bluete(c, B.bluete, (B.bluete === 'kugel' ? 18 : 22) * (B.bgross || 1), blu, R, {
              n: B.blaetter,
              kern: B.kern,
              mitte: B.mitte,
            })
          );
      }
      void fru;
    },
    // leaves out of one point, close to the ground
    rosette(c, B, laub, blu, fru, R) {
      boden(c, 150, 252, 88, R);
      const n = Math.round(9 * (B.dicht || 1)),
        gr = 96 * (B.gross || 1);
      const O = Array.from({ length: n }, (_, i) => (i / (n - 1) - 0.5) * 2.5).sort((a, b) => abs(b) - abs(a));
      for (const k of O)
        in_(c, 150 + k * 9, 250, -PI / 2 + k + (R() - 0.5) * 0.12, 1, () => {
          const l = gr * (0.82 + 0.3 * R());
          if (!B.br || B.blatt !== 'spatel') {
            strich(c, bogen(0, 0, l * 0.55, 0, 0.05 * k, 4), 2.6, rgba(laub, 0.9, 0.85));
            c.translate(l * 0.5, 0);
          }
          blatt(
            c,
            B.blatt,
            B.blatt === 'spatel' ? l * 1.5 : l * 0.8,
            (B.blatt === 'spatel' ? l * 0.62 : l * 0.8) * (B.br || 1),
            misch(laub, '#cfd07a', R() * 0.3),
            R,
            { zahn: B.zahn, adern: 5 }
          );
        });
      if (B.bluete)
        for (const [x, y, r] of [
          [118, 118, 22],
          [196, 138, 18],
        ]) {
          strich(c, bogen(150, 250, x, y, x < 150 ? 0.12 : -0.12, 7), 2, rgba(laub, 0.9, 0.85));
          in_(c, x, y, R(), 1, () => bluete(c, B.bluete, r * (B.bgross || 1), blu, R));
        }
      if (B.kugel) rund(c, 224, 232, 44, 36, fru, R, { kerbe: 0.08 });
      if (B.kugel)
        for (let i = -2; i <= 2; i++)
          strich(c, bogen(224 + i * 5, 198, 224 + i * 5, 266, -i * 0.13, 6), 1, rgba(fru, 0.6, 0.62));
      if (B.frucht)
        for (const [x, y] of [
          [92, 196],
          [214, 190],
        ])
          in_(c, x, y, 0, 1, () => frucht(c, B.frucht, 17, fru, R, laub));
    },
    halme(c, B, laub, blu, fru, R) {
      boden(c, 150, 270, 60, R);
      const n = B.blatt === 'halm' ? 11 : 6;
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1) - 0.5,
          S = bogen(150 + k * 26, 268, 150 + k * 210, 268 - 150 - 44 * cos(k * 3) - R() * 26, k * 0.5, 9);
        if (B.blatt === 'halm') stiel(c, S, 7, 1.2, misch(laub, '#9ab86a', R() * 0.4), R);
        else
          in_(c, S[0][0], S[0][1], atan2(S[9][1] - S[0][1], S[9][0] - S[0][0]), 1, () =>
            blatt(c, 'lanzett', 175, 175 * (B.breit || 0.2), laub, R, { adern: 0 })
          );
      }
      for (const [dx, hh, r] of [
        [-18, 214, 27],
        [34, 190, 22],
      ]) {
        const S = bogen(150 + dx * 0.2, 268, 150 + dx, 268 - hh, dx > 0 ? 0.05 : -0.05, 8);
        stiel(c, S, 4, 2.6, laub, R);
        in_(c, 150 + dx, 268 - hh, 0, 1, () => bluete(c, B.bluete, r, blu, R));
      }
      void fru;
    },
    wurzel(c, B, laub, blu, fru, R) {
      // the ground cut open: below it what one digs for
      c.fillStyle = 'rgba(134,106,74,0.16)';
      c.fillRect(18, 176, 264, 108);
      strich(c, bogen(14, 176, 286, 176, 0.012, 14), 1.1, TINTE);
      for (let i = 0; i < 46; i++) punkt(c, 24 + R() * 252, 184 + R() * 96, 0.6 + R() * 1.1, rgba('#6e5236', 0.42));
      if (B.knolle === 'moehre')
        for (const [x, k] of [
          [106, 0.85],
          [152, 1],
          [201, 0.78],
        ]) {
          lasur(
            c,
            [
              [x - 13 * k, 178],
              [x - 11 * k, 214],
              [x - 5 * k, 258 * 0.96 + 10 * k],
              [x + 1, 281],
              [x + 6 * k, 250],
              [x + 12 * k, 212],
              [x + 13 * k, 178],
              [x, 173],
            ],
            fru,
            R,
            { kraft: 1.15 }
          );
          for (let i = 0; i < 5; i++)
            strich(
              c,
              bogen(x - 9 * k, 190 + i * 14, x + (i % 2 ? 3 : -2), 191 + i * 14, 0.1, 3),
              0.8,
              rgba(fru, 0.8, 0.6)
            );
          for (const a of [-0.42, -0.14, 0.12, 0.4])
            in_(c, x, 176, -PI / 2 + a, 1, () => blatt(c, 'fein', 132 * k, 62 * k, laub, R));
        }
      else {
        for (const [x, y, r] of [
          [92, 226, 25],
          [150, 248, 29],
          [206, 220, 23],
          [122, 200, 14],
        ]) {
          strich(c, bogen(150, 178, x, y - r * 0.7, 0.08, 6), 1.2, rgba('#b9a27a', 0.9));
          rund(c, x, y, r * 1.12, r * 0.86, fru, R);
          for (let i = 0; i < 4; i++)
            punkt(c, x + (R() - 0.5) * r * 1.4, y + (R() - 0.5) * r, 1.3, rgba(fru, 0.9, 0.55));
        }
        FORMEN.kraut(c, B, laub, blu, R);
      }
    },
    kraut(c, B, laub, blu, R) {
      for (const k of [-0.34, 0, 0.36]) {
        const S = bogen(150, 178, 150 + k * 210, 60 + abs(k) * 60, k * 0.2, 8);
        stiel(c, S, 4, 2, laub, R);
        for (let i = 0; i < 4; i++) {
          const p = auf(S, 0.2 + i * 0.2);
          in_(c, p.x, p.y, p.w + (i % 2 ? 1 : -1), 1, () => blatt(c, B.blatt, 64, 40, laub, R, { n: 2 }));
        }
        const e = auf(S, 1);
        if (B.bluete) in_(c, e.x, e.y, R(), 1, () => bluete(c, B.bluete, 14, blu, R));
      }
    },
  };
  // a little ground: some grass, a shadow of paint
  function boden(c, x, y, b, R) {
    c.beginPath();
    c.ellipse(x, y + 3, b, 9, 0, 0, TAU);
    c.fillStyle = 'rgba(122,104,70,0.2)';
    c.fill();
    for (let i = 0; i < 17; i++) {
      const u = x + (R() - 0.5) * 2 * b;
      strich(c, bogen(u, y + 5, u + (R() - 0.5) * 9, y - 6 - R() * 9, 0.1, 3), 1, rgba('#6f8548', 0.55));
    }
  }
  // ---------------- small pictures over the poems ----------------
  function vignette(c, name, w, h) {
    const R = zufall(name.length * 31 + name.charCodeAt(0)),
      s = min(w / 300, h / 110);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.translate(w / 2 - 150 * s, h / 2 - 55 * s);
    c.scale(s, s);
    const huegel = (y, a, f, k) => {
      const P = [[10, 104]];
      for (let i = 0; i <= 14; i++) P.push([10 + i * 20, y + sin(i * 0.7 + a) * 7 + sin(i * 1.9 + a * 2) * 3]);
      P.push([290, 104]);
      lasur(c, P, f, R, { kraft: k, tinte: 0 });
    };
    if (name === 'mond') {
      for (let i = 0; i < 26; i++) punkt(c, 20 + R() * 260, 6 + R() * 56, 0.6 + R() * 0.9, 'rgba(90,96,130,0.75)');
      rund(c, 196, 32, 17, 17, '#ecd48a', R);
      huegel(74, 0.4, '#6f7f9a', 0.6);
      huegel(88, 2.2, '#4f6a58', 0.8);
      for (let i = 0; i < 9; i++) {
        const x = 40 + i * 11 + R() * 5,
          y = 88 - R() * 5;
        lasur(
          c,
          [
            [x, y - 20 - R() * 8],
            [x - 6, y],
            [x + 6, y],
          ],
          '#33503f',
          R,
          { tinte: 0 }
        );
      }
    } else if (name === 'berge') {
      huegel(48, 0.2, '#8fa0ad', 0.5);
      huegel(66, 1.4, '#6f8a86', 0.65);
      huegel(84, 3, '#4d6f52', 0.85);
      for (let i = 0; i < 16; i++) {
        const x = 30 + i * 16 + R() * 8,
          y = 88 + sin(i) * 3;
        lasur(
          c,
          [
            [x, y - 17 - R() * 9],
            [x - 5, y],
            [x + 5, y],
          ],
          '#2f4d38',
          R,
          { tinte: 0 }
        );
      }
      for (const [x, y] of [
        [92, 22],
        [108, 28],
        [84, 32],
      ])
        strich(
          c,
          [
            [x - 6, y - 2],
            [x - 2, y - 4],
            [x, y],
            [x + 2, y - 4],
            [x + 6, y - 2],
          ],
          1,
          TINTE
        );
    } else if (name === 'aehren') {
      for (let i = 0; i < 9; i++) {
        const x = 70 + i * 20,
          S = bogen(x, 106, x + 16 + R() * 8, 24 + R() * 18, 0.08, 8);
        stiel(c, S, 1.8, 1, '#c2a552', R);
        const e = auf(S, 0.72);
        in_(c, e.x, e.y, auf(S, 1).w + 0.2, 1, () => {
          for (let q = 0; q < 6; q++)
            for (const z of [-1, 1])
              in_(c, q * 5, 0, z * 0.45, 1, () => blatt(c, 'lanzett', 9, 4, '#d2ae50', R, { adern: 0 }));
        });
        if (i % 4 === 1) in_(c, x + 6, 40, 0, 1, () => bluete(c, 'vier', 12, '#cf3a22', R, { mitte: '#2a1a22' }));
      }
    } else if (name === 'stern') {
      huegel(82, 1, '#c9d3de', 0.7);
      huegel(94, 3, '#e4e9ee', 0.9);
      for (let i = 0; i < 30; i++) punkt(c, 20 + R() * 260, 6 + R() * 62, 0.6 + R(), 'rgba(96,104,140,0.7)');
      for (let i = 0; i < 6; i++)
        strich(
          c,
          [
            [150 + cos((i / 6) * PI) * 16, 28 + sin((i / 6) * PI) * 16],
            [150 - cos((i / 6) * PI) * 16, 28 - sin((i / 6) * PI) * 16],
          ],
          1.3,
          'rgba(196,150,60,0.95)'
        );
      for (const x of [70, 84, 214, 236])
        lasur(
          c,
          [
            [x, 58],
            [x - 9, 92],
            [x + 9, 92],
          ],
          '#3f5d4c',
          R,
          { tinte: 0.5 }
        );
    } else if (name === 'wiesel') {
      // the brook, the pebble – and somebody on it
      for (let i = 0; i < 5; i++)
        strich(
          c,
          bogen(16 + i * 10, 84 + i * 4.5, 284 - i * 9, 82 + i * 4.5, 0.02 * (i % 2 ? 1 : -1), 10),
          1.2,
          'rgba(80,120,140,0.7)'
        );
      rund(c, 150, 84, 40, 15, '#9a948a', R);
      strich(
        c,
        [
          [140, 70],
          [126, 74],
          [112, 68],
          [106, 58],
        ],
        5,
        'rgba(160,104,58,0.95)'
      );
      strich(
        c,
        [
          [109, 62],
          [106, 56],
          [105, 51],
        ],
        5.5,
        'rgba(52,38,28,0.95)'
      );
      for (const [x, y] of [
        [149, 8],
        [157, 7],
      ])
        rund(c, x, y, 3, 3.4, '#a8703a', R);
      lasur(
        c,
        [
          [137, 74],
          [134, 58],
          [138, 42],
          [144, 30],
          [145, 19],
          [147, 11],
          [154, 7],
          [162, 9],
          [170, 15],
          [172, 19],
          [167, 23],
          [160, 25],
          [159, 32],
          [163, 46],
          [166, 60],
          [164, 74],
          [150, 77],
        ],
        '#a8703a',
        R,
        { deck: 0.95, kraft: 1.2 }
      );
      lasur(
        c,
        [
          [158, 25],
          [156, 34],
          [159, 48],
          [162, 60],
          [160, 71],
          [153, 70],
          [152, 54],
          [151, 38],
          [153, 27],
        ],
        '#f3e8cf',
        R,
        { tinte: 0, deck: 0.9 }
      );
      strich(c, bogen(156, 40, 168, 45, 0.2, 4), 2.6, 'rgba(160,104,58,0.95)');
      strich(c, bogen(155, 45, 165, 51, 0.2, 4), 2.4, 'rgba(140,90,48,0.95)');
      punkt(c, 160, 14.5, 1.4, '#1d1712');
      punkt(c, 171.5, 18, 1.2, '#1d1712');
      for (const y of [17, 20])
        strich(
          c,
          [
            [168, 19],
            [179, y],
          ],
          0.5,
          TINTE
        );
    } else {
      // a sprig of the plant the poem speaks of, lying on the page
      const B = {
          veilchen: ['herz', 'stern5', '#6f5bb0'],
          bluemchen: ['spatel', 'stern5', '#7fa2d8'],
          rose: ['gefiedert', 'stern5', '#e59aae'],
          tulpe: ['lanzett', 'glocke', '#d8573a'],
          apfel: ['oval', null, null],
          laub: ['ahorn', null, null],
        }[name] || ['oval', 'stern5', '#e8c0c8'],
        gruen = name === 'laub' ? '#c77a2e' : '#5d7f3c',
        S = bogen(44, 78, 250, 52, 0.1, 10);
      stiel(c, S, 3.4, 1.6, name === 'laub' || name === 'apfel' ? HOLZ : gruen, R);
      for (let i = 0; i < 8; i++) {
        const p = auf(S, 0.08 + i * 0.11);
        in_(c, p.x, p.y, p.w + (i % 2 ? 0.95 : -0.95), 1, () =>
          blatt(
            c,
            B[0],
            40,
            40 * ({ lanzett: 0.24, spatel: 0.34, herz: 0.8, ahorn: 1, gefiedert: 0.7 }[B[0]] || 0.5),
            name === 'laub' ? ['#c77a2e', '#d6a63a', '#a8472a'][i % 3] : gruen,
            R,
            { n: 2, adern: 3 }
          )
        );
      }
      if (B[1])
        for (const [t, r] of [
          [1, 20],
          [0.62, 16],
          [0.34, 13],
        ]) {
          const p = auf(S, t);
          in_(c, p.x, p.y - (t < 1 ? 16 : 0), B[1] === 'glocke' ? PI : R(), 1, () => bluete(c, B[1], r, B[2], R));
        }
      if (name === 'apfel')
        for (const t of [0.42, 0.78])
          in_(c, auf(S, t).x, auf(S, t).y, 0, 1, () => frucht(c, 'apfel', 13, '#c0452f', R, gruen));
    }
    c.restore();
  }
  // two leaves and a dot in a line
  function zierde(c, x, y, l) {
    const R = zufall(5);
    c.save();
    c.translate(x, y);
    strich(c, bogen(-l / 2, 0, -l * 0.09, 0, 0.03, 4), 0.9, 'rgba(120,92,52,0.75)');
    strich(c, bogen(l * 0.09, 0, l / 2, 0, -0.03, 4), 0.9, 'rgba(120,92,52,0.75)');
    for (const s of [0, PI])
      in_(c, 0, 0, s, 1, () => {
        c.translate(l * 0.014, 0);
        blatt(c, 'lanzett', l * 0.07, l * 0.026, '#8a9a5a', R, { adern: 0 });
      });
    c.restore();
  }
  return { art, pflanze, vignette, zierde, blatt, bluete, frucht, zufall, TAFEL };
})();
