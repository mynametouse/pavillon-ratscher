// ===================== V29a: the press for the block (FPRESSE, pure) =====================
// Falko, 24.12.2026, 11:30: „… dass sie natürlich gut aneinander gepresst werden, die Leimholzplatten … auf der Fläche gut verteilt … Mit möglichst einfachen, aber effizienten
// Mitteln, die auch praktisch sind.“ Ten clamps on thin beams press the rim of a panel: a beam bends, and in the middle of 40 cm nothing arrives in the outer joints. With
// timbers down the length under those small beams, side by side, and the clamps pushed in to a quarter of the breadth it presses everywhere – for the price of ten timbers –, but on
// a wide panel ten clamps are too weak for hard wood.
// So a frame of timber from any store: under and over the stack a thick plate, on it two timbers down its length, each not quite a quarter of the breadth from the edge, across
// them five beams, through the slots in their ends ten threaded rods. However a beam bends, each of its two timbers gets exactly what the nut on its side pulls – so the load goes
// into the plate near its quarters, and from there it is even. One frame for all three boards: only the two timbers are shifted.
//   (w, t: breadth and height of the stack in mm; l: how long it is, 800 when nothing is said – since V33 the large block is as long as a third of a long panel)
//   FPRESSE.M                      its measures, metres      .TEILE .eur   what one buys for it
//   FPRESSE.nm(w, l)               how tight each nut goes, Nm: as many as the panel is centimetres wide (w in mm)
//   FPRESSE.werte(w, l)            { nm, kn: what one rod pulls, druck: N/mm² in the joints on an average }
//   FPRESSE.quer(w, t, art)        the pressure in the outermost joint across the breadth, 1 on an average, N places ('rahmen'; ten clamps: 'heute' at the
//                                  ends of small beams, 'laengs' with timbers under them)        .hinein(w)   how far in the clamps then stand, mm
//   FPRESSE.karte(w, t, f, art)    the same over the whole panel in N/mm²: NX × NY places; f: how tight each of the five beams is, 0 … 1
//   FPRESSE.spanne(w, t, art)      { min, max, mittel, unter: the share of the panel with less than 0.2 }
//   FPRESSE.wo(art, l)             where the five pairs of beams lie down the length, metres from the middle
//   FPRESSE.zwingen(w)             how many common clamps it would take, .mitZwingen(w): N/mm² with ten        .LAENGS   those timbers: how many for all three boards, measure, €
export const FPRESSE = (() => {
  const { min, max, abs, round, ceil, floor } = Math;
  const M = {
    lang: 0.8, // the plates: as long as the panels
    breit: 0.5, // … and as wide as the widest
    platte: 0.063, // three layers of plywood of 21 mm, glued to one: thinner and the middle of a wide panel gets too little
    laengs: [0.1, 0.08], // the timbers down the length: breadth, height
    balken: 0.12, // the beams across: square
    bl: 0.7, // … their length
    x: [0, 0.155, -0.155, 0.31, -0.31], // where they lie, from the middle outwards (the outer ones not at the very end, or the ends get twice as much)
    q: 0.28, // the timbers: this share of the panel's breadth from its middle, so 22 % from the edge – there they press the most evenly
    y: 0.295, // the rods: so far from the middle line
    schlitz: 0.018,
    stange: 0.016, // M16
    sl: 1, // … a metre long, as they are sold
    stahl: [0.08, 0.008], // a square of steel under every nut
    mutter: [0.024, 0.013], // across flats, height
  };
  const PLATTE = 800, // mm, the panels' length
    // how much a turning moment pulls: a published table has 229 Nm and 79 kN for M16, so F = M / (0.181 · d)
    K = 229 / (79000 * M.stange),
    E_QUER = 1000, // N/mm² oak across its grain, about (700 to 1500 between the two directions)
    E_PLATTE = 9000, // plywood
    E_HOLZ = 11000, // spruce along its grain
    ZWINGE = 6000, // N one common clamp gives (assumed)
    REICHT = 105, // mm it reaches over the edge with its throat of 12 cm
    ZX = [0, 0.17, -0.17, 0.34, -0.34], // where today's small beams lie, metres
    LAENGS = { n: 10, breit: 100, hoch: 80, eur: 65 }; // timbers 10 × 8 × 80 cm, five above and five below for the widest panel; 8 m at 8 €
  const hinein = w => min(REICHT, w / 4);
  // where the five pairs of beams lie on a stack l long: on a shorter one closer together, or its ends get twice as much as its middle
  const wo = (art, l = PLATTE) => (art === 'rahmen' ? M.x : ZX).map(x => (x * l) / PLATTE);
  // ten nuts pull as hard as the glue wants it: N/mm² × mm² shared by ten, times K·d – that comes to one newton metre per centimetre of the panel's breadth
  // (of a stack 80 cm long; on a shorter one a little less)
  const nm = (w, l = PLATTE) => round((w * l) / (10 * PLATTE));
  function werte(w, l = PLATTE) {
    const F = nm(w, l) / (K * M.stange);
    return { nm: nm(w, l), kn: F / 1000, druck: (10 * F) / (w * l) };
  }
  // ---- a beam on a bed that gives a little and does not hold on to it: LEN mm long, EI N mm², bed k N/mm² per mm of its length; loads [[middle, breadth, N]].
  // Finite pieces of a beam (deflection and slope at every place), solved with the band of the matrix only → N per mm at N places
  const N = 41;
  function bett(LEN, EI, k, lasten) {
    const L = LEN / (N - 1),
      n = 2 * N,
      B = 4, // half the band
      c = EI / L ** 3,
      KE = [
        [12, 6 * L, -12, 6 * L],
        [6 * L, 4 * L * L, -6 * L, 2 * L * L],
        [-12, -6 * L, 12, -6 * L],
        [6 * L, 2 * L * L, -6 * L, 4 * L * L],
      ],
      f = new Float64Array(n),
      stab = i => (i === 0 || i === N - 1 ? 0.5 : 1);
    for (const [m, b, F] of lasten) {
      const J = [];
      for (let i = 0; i < N; i++) if (abs(i * L - LEN / 2 - m) <= max(b / 2, L * 0.51)) J.push(i);
      for (const i of J) f[2 * i] += F / J.length;
    }
    let an = new Uint8Array(N).fill(1),
      w = null;
    for (let runde = 0; runde < 12; runde++) {
      const A = Array.from({ length: n }, () => new Float64Array(2 * B + 1)), // row i, column j at j − i + B
        r = Float64Array.from(f);
      for (let e = 0; e < N - 1; e++)
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) A[2 * e + a][b - a + B] += c * KE[a][b];
      for (let i = 0; i < N; i++) if (an[i]) A[2 * i][B] += k * L * stab(i);
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j <= min(n - 1, i + B - 1); j++) {
          const q = A[j][i - j + B] / A[i][B];
          if (!q) continue;
          for (let m = i; m <= min(n - 1, i + B - 1); m++) A[j][m - j + B] -= q * A[i][m - i + B];
          r[j] -= q * r[i];
        }
      for (let i = n - 1; i >= 0; i--) {
        let s = r[i];
        for (let m = i + 1; m <= min(n - 1, i + B - 1); m++) s -= A[i][m - i + B] * r[m];
        r[i] = s / A[i][B];
      }
      w = r;
      const neu = Uint8Array.from({ length: N }, (_, i) => (w[2 * i] > 0 ? 1 : 0));
      if (neu.every((v, i) => v === an[i])) break;
      an = neu;
    }
    return Float64Array.from({ length: N }, (_, i) => (an[i] ? k * w[2 * i] : 0));
  }
  const eins = p => {
    let s = 0;
    for (let i = 0; i < N; i++) s += p[i] * (i === 0 || i === N - 1 ? 0.5 : 1);
    s /= N - 1;
    return p.map(v => v / s);
  };
  // the outermost joint gives against the middle of the stack: half its height of oak across the grain
  const nachgiebig = t => E_QUER / (t / 2);
  const MERK = new Map();
  const merk = (k, fn) => {
    if (!MERK.has(k)) MERK.set(k, fn());
    return MERK.get(k);
  };
  function quer(w, t, art = 'rahmen', l = PLATTE) {
    return merk(`q ${w} ${t} ${art} ${l}`, () => {
      const s = l / 5, // one beam's share of the length
        k = nachgiebig(t) * s;
      if (art !== 'rahmen') {
        const x = w / 2 - (art === 'laengs' ? hinein(w) : 20),
          p = eins(bett(w, (E_HOLZ * 60 * 60 ** 3) / 12, k, [[-x, 40, 1000], [x, 40, 1000]])); // prettier-ignore
        if (art === 'heute') return p;
        // (a timber does not bend in its own ten centimetres: it hands on what it gets)
        const n = max(1, round(w / LAENGS.breit)),
          h = Array.from({ length: n }, () => [0, 0]),
          wo = i => min(n - 1, floor((i / (N - 1)) * n));
        for (const [i, v] of p.entries()) ((h[wo(i)][0] += v), h[wo(i)][1]++);
        return eins(p.map((_, i) => h[wo(i)][0] / h[wo(i)][1]));
      }
      const b = min(M.laengs[0] * 1000, w / 2);
      return eins(bett(w, (E_PLATTE * s * (M.platte * 1000) ** 3) / 12, k, [[-w * M.q, b, 1000], [w * M.q, b, 1000]])); // prettier-ignore
    });
  }
  // what one beam alone gives down the length; all five together come to 1 on an average
  function laengs(w, t, art, l = PLATTE) {
    return merk(`l ${w} ${t} ${art} ${l}`, () => {
      const k = (nachgiebig(t) * w) / 2, // one timber carries half the breadth
        holz = (b, h) => (E_HOLZ * b * h ** 3) / 12,
        EI = {
          heute: (E_PLATTE * (w / 2) * 18 ** 3) / 12,
          laengs: holz(w / 2, LAENGS.hoch),
          rahmen: holz(M.laengs[0] * 1000, M.laengs[1] * 1000) + (E_PLATTE * (w / 2) * (M.platte * 1000) ** 3) / 12,
        }[art],
        L = wo(art, l).map(x => bett(l, EI, k, [[x * 1000, art === 'rahmen' ? M.balken * 1000 : 60, 1000]])); // prettier-ignore
      let s = 0;
      for (const p of L) for (let i = 0; i < N; i++) s += p[i] * (i === 0 || i === N - 1 ? 0.5 : 1);
      s /= N - 1;
      return L.map(p => p.map(v => v / s));
    });
  }
  function karte(w, t, f = [1, 1, 1, 1, 1], art = 'rahmen', lang = PLATTE) {
    const q = quer(w, t, art, lang),
      l = laengs(w, t, art, lang),
      d = art !== 'rahmen' ? mitZwingen(w, lang) : werte(w, lang).druck,
      out = new Float64Array(N * N);
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (let b = 0; b < 5; b++) s += f[b] * l[b][i];
      for (let j = 0; j < N; j++) out[j * N + i] = d * s * q[j];
    }
    return out;
  }
  function spanne(w, t, art = 'rahmen', l = PLATTE) {
    return merk(`s ${w} ${t} ${art} ${l}`, () => {
      const L = [...karte(w, t, undefined, art, l)],
        s = L.slice().sort((a, b) => a - b);
      // (a corner more or less does not count: from the fiftieth to the fiftieth last of 1681 places)
      return {
        min: s[round(s.length * 0.03)],
        max: s[round(s.length * 0.97) - 1],
        mittel: L.reduce((a, b) => a + b, 0) / L.length,
        unter: L.filter(v => v < 0.2).length / L.length,
      };
    });
  }
  // what one buys for it: pieces, name, measure, € (looked up in stores 24.12.2026 where it says so, the rest reckoned)
  const TEILE = [
    {
      n: 10,
      was: 'Balken',
      mass: '12 × 12 cm, 70 cm lang, an jedem Ende ein Schlitz, 18 mm breit und 7 cm tief',
      eur: 98,
    }, // 7 m, KVH 13.95 €/m (Bauhaus), 13.99 €/m (OBI)
    { n: 4, was: 'Längshölzer', mass: '10 × 8 cm, 80 cm lang', eur: 26 }, // 3.2 m, reckoned with 8 €/m
    // six pieces out of one sheet 122 × 250: 146 € (Hornbach). Bare plywood, not the filmed kind: on the film no glue holds, and the three have to become one
    { n: 2, was: 'Druckplatten', mass: '50 × 80 cm, je drei Lagen Multiplex 21 mm, verleimt', eur: 146 },
    { n: 10, was: 'Gewindestangen', mass: 'M16, 1 m', eur: 44 }, // 2 m for 8.85 € (Hornbach)
    { n: 20, was: 'Stahlplatten', mass: '8 × 8 cm, 8 mm dick, Loch 17 mm', eur: 48 }, // from 2.10 to 2.60 € each (cut by laser)
    { n: 20, was: 'Muttern', mass: 'M16', eur: 7 },
  ];
  const eur = round(TEILE.reduce((a, t) => a + t.eur, 0) / 10) * 10;
  const mitZwingen = (w, l = PLATTE) => (10 * ZWINGE) / (w * l); // N/mm² on an average with ten of them
  // so many common clamps for 0.35 N/mm² on a panel w wide
  const zwingen = (w, l = PLATTE) => ceil((0.35 * w * l) / ZWINGE);
  return {
    M,
    N,
    NX: N,
    NY: N,
    K,
    TEILE,
    eur,
    nm,
    werte,
    quer,
    karte,
    spanne,
    zwingen,
    mitZwingen,
    hinein,
    wo,
    ZWINGE,
    ZX,
    LAENGS,
  };
})();
if (typeof window !== 'undefined') window.FPRESSE = FPRESSE;
