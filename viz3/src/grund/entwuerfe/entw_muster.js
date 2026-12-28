// ===================== planer: invented properties for the ready-made gardens (ENTWMUSTER, pure) =====================
// Only for the tests, the probe page and the pictures: five very different properties and as many random ones as one likes – none of them is anybody's.
//   ENTWMUSTER.ORTE            { reihe, steil, hof, teich, klein }: name → { name, paket() }
//   ENTWMUSTER.KLEIN           { innenhof, handtuch } two more: a court in the town and a long narrow garden, for the templates made for such plots (V57) – their tests and their photos
//   ENTWMUSTER.zufall(saat)    a property nobody drew: its outline, size, turn, slope, houses, trees, ways and gate come from the seed
// Everything goes through GRUND.lies by the caller, as a file from somebody would.
const RAD = Math.PI / 180;
const cm = v => Math.round(v * 100) / 100;
const dreh = (P, x, y, w) => {
  const c = Math.cos(w * RAD),
    s = Math.sin(w * RAD);
  return P.map(([a, b]) => [cm(x + a * c - b * s), cm(y + a * s + b * c)]);
};
const eck = (x0, x1, y0, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
// the ground as a grid of a metre, 20 m beyond the border: hoehe(x, y) in metres
function gelaende(grenze, hoehe, rand = 20) {
  const X = grenze.map(p => p[0]),
    Y = grenze.map(p => p[1]),
    x0 = Math.floor(Math.min(...X)) - rand,
    y0 = Math.floor(Math.min(...Y)) - rand,
    nx = Math.ceil(Math.max(...X)) + rand - x0 + 1,
    ny = Math.ceil(Math.max(...Y)) + rand - y0 + 1,
    z = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z.push(Math.round(100 * hoehe(x0 + i, y0 + j)));
  return { x0, y0, schritt: 1, nx, ny, z };
}
const haus = (id, grundriss, q = {}) => ({
  id,
  typ: 'haus',
  dach: 'sattel',
  sicher: 1,
  grundriss,
  traufe: 4.6,
  first: 8.2,
  az: 90,
  funktion: 'wohnhaus',
  ...q,
});
const baum = (id, x, y, krone, hoehe, art) => ({ id, typ: 'baum', x, y, krone, hoehe, art });
const ort = (hoehe, lat = 51.2, lon = 10.4) => ({
  lat,
  lon,
  land: 'DE',
  bundesland: 'TH',
  hoehe,
  zeitzone: 'Europe/Berlin',
});
const paket = (id, name, o, grenze, bestand, umgebung, boden, h) => ({
  v: 1,
  id,
  name,
  ort: o,
  grenze,
  gelaende: gelaende(grenze, h || (() => 0)),
  bestand,
  umgebung: { radius: 120, haeuser: [], baeume: [], wege: [], ...umgebung },
  boden: boden || { art: 'lehm', ph: 6.8 },
  quellen: [{ was: 'alles', von: 'erfunden', lizenz: 'frei', stand: '2026-12' }],
});

const ORTE = {
  // a house in a row: six metres wide, the neighbours' walls on both sides, no way round the house – the garden begins at the door to the terrace
  reihe: {
    name: 'Reihenhausgarten',
    paket() {
      const G = eck(-3, 3, -14, 14),
        nachbar = x => ({ typ: 'haus', grundriss: eck(x - 3, x + 3, 1.5, 11), traufe: 5.6, first: 8.8, dach: 'sattel', az: 90, funktion: 'wohnhaus' }); // prettier-ignore
      return paket(
        'reihe',
        this.name,
        ort(120, 51.05, 7.1),
        G,
        [
          haus('haus1', eck(-3, 3, 1.5, 11), { traufe: 5.6, first: 8.8 }),
          haus('haus2', eck(1, 2.8, -13.8, -12), { traufe: 2, first: 2.4, dach: 'pult', funktion: 'schuppen' }),
          baum('baum1', -1.4, -10.6, 3, 4.2, 'kirsche'),
          { id: 'zaun1', typ: 'zaun', linie: [[-3, 1.4], [-3, -14], [3, -14], [3, 1.4]], hoehe: 1.6, art: 'holz' }, // prettier-ignore
        ],
        {
          haeuser: [-12, -6, 6, 12].map(nachbar).concat({ typ: 'haus', grundriss: eck(-9, 9, -38, -29), traufe: 5.6, first: 8.8, dach: 'sattel', az: 90 }), // prettier-ignore
          wege: [{ typ: 'weg', linie: [[-60, 17], [60, 17]], breite: 5, belag: 'asphalt' }], // prettier-ignore
        }
      );
    },
  },
  // a garden so steep that a table rolls down it: one metre in four, the house at the top
  steil: {
    name: 'Steiler Hang',
    paket() {
      const G = [[-11, -19], [10.5, -20], [12, 0], [11, 19.5], [-10, 20], [-12, 2]]; // prettier-ignore
      return paket(
        'steil',
        this.name,
        ort(380, 50.6, 11.1),
        G,
        [
          haus('haus1', dreh(eck(-5, 5, -4, 4), 0.5, 12.5, 4), { az: 86 }),
          haus('haus2', eck(-10.6, -7.6, 5, 10.5), { traufe: 2.3, first: 2.6, dach: 'flach', funktion: 'garage' }),
          baum('baum1', -6.5, -9, 6.5, 6.5, 'apfel'),
          baum('baum2', 7.5, -14.5, 9, 12, 'eiche'),
          { id: 'mauer1', typ: 'mauer', linie: [[-9, 2.2], [0, 1.6], [6, 2]], breite: 0.4, hoehe: 0.8, art: 'trocken' }, // prettier-ignore
          { id: 'weg1', typ: 'weg', linie: [[8.6, 19.4], [8.4, 9], [7.4, 0.5]], breite: 1, belag: 'platten' }, // prettier-ignore
        ],
        {
          haeuser: [haus('n1', eck(-32, -22, 6, 15)), haus('n2', eck(23, 33, 7, 16))],
          baeume: [[-20, -26, 9, 14, 'buche'], [14, -30, 11, 17, 'eiche']], // prettier-ignore
          wege: [{ typ: 'weg', linie: [[-60, 25], [60, 22]], breite: 4, belag: 'asphalt' }], // prettier-ignore
        },
        null,
        (x, y) => 0.25 * y + 0.02 * x + 0.35 * Math.sin(x / 9 + y / 14)
      );
    },
  },
  // a farm: house, barn and stable round a yard, the orchard behind it
  hof: {
    name: 'Großer Hof',
    paket() {
      const G = [[-26, -34], [24, -36], [27, 6], [25, 29], [-22, 31], [-25, 4]]; // prettier-ignore
      return paket(
        'hof',
        this.name,
        ort(290, 51.6, 11.9),
        G,
        [
          haus('haus1', eck(-19, -8, 9, 24), { traufe: 4.4, first: 9.6, az: 0 }),
          haus('haus2', eck(-4, 19, 18, 28), { traufe: 5.2, first: 10.4, funktion: 'scheune' }),
          haus('haus3', eck(14, 22, -4, 14), { traufe: 3.2, first: 6.4, az: 0, funktion: 'stall' }),
          { id: 'flaeche1', typ: 'flaeche', art: 'hof', umriss: eck(-7.4, 13.4, 3, 17.4) },
          baum('baum1', 2, 6.5, 10.5, 15, 'linde'),
          baum('baum2', -16, -8, 6.2, 6.4, 'apfel'),
          baum('baum3', -8, -12, 6.8, 7, 'apfel'),
          baum('baum4', -17, -19, 5.6, 6, 'birne'),
          baum('baum5', -7, -23, 6.4, 6.6, 'pflaume'),
          baum('baum6', 18, -26, 11, 16, 'walnuss'),
          { id: 'hecke1', typ: 'hecke', linie: [[-24.6, -32], [-24, 2]], breite: 1.4, hoehe: 2.4, art: 'wild' }, // prettier-ignore
          { id: 'weg1', typ: 'weg', linie: [[-6, 30], [-6, 16]], breite: 3, belag: 'pflaster' }, // prettier-ignore
        ],
        {
          haeuser: [haus('n1', eck(38, 50, 10, 22)), haus('n2', eck(-52, -40, 12, 22))],
          baeume: [[-34, -20, 8, 11, 'esche'], [32, -30, 9, 13, 'eiche']], // prettier-ignore
          wege: [{ typ: 'weg', linie: [[-80, 34], [80, 32]], breite: 5, belag: 'asphalt' }], // prettier-ignore
        },
        null,
        (x, y) => 0.012 * y - 0.006 * x
      );
    },
  },
  // round the corner, with water in the bend
  teich: {
    name: 'L-Form mit Teich',
    paket() {
      const G = [[-17, -15], [16, -15.5], [16.5, 0], [-1, 0.5], [-1.5, 21], [-16.5, 20.5]]; // prettier-ignore
      return paket(
        'teich',
        this.name,
        ort(60, 53.4, 9.8),
        G,
        [
          haus('haus1', eck(-14.5, -4, 9, 18), { traufe: 3, first: 7.4 }),
          haus('haus2', eck(11.5, 15.5, -13.5, -10.5), { traufe: 2.2, first: 3, funktion: 'gartenhaus' }),
          { id: 'wasser1', typ: 'wasser', art: 'teich', umriss: [[-9.5, -10], [-6, -11], [-2.8, -9.6], [-2.4, -6.8], [-5.2, -5.4], [-8.8, -6.4]] }, // prettier-ignore
          baum('baum1', -13.4, -2.5, 7, 9, 'weide'),
          baum('baum2', 7.6, -5.6, 4.6, 5.2, 'apfel'),
          { id: 'hecke1', typ: 'hecke', linie: [[-16.2, -14.4], [15.4, -14.8]], breite: 0.9, hoehe: 1.8, art: 'hainbuche' }, // prettier-ignore
          { id: 'weg1', typ: 'weg', linie: [[-2.6, 20.4], [-2.8, 7.2]], breite: 1.1, belag: 'klinker' }, // prettier-ignore
        ],
        {
          haeuser: [haus('n1', eck(4, 15, 8, 17)), haus('n2', eck(-36, -26, 6, 15))],
          baeume: [[-24, -12, 8, 12, 'erle']], // prettier-ignore
          wege: [{ typ: 'weg', linie: [[-60, 25], [60, 25]], breite: 5, belag: 'asphalt' }], // prettier-ignore
        },
        { art: 'sand', ph: 6 },
        (x, y) => 0.008 * (y - x)
      );
    },
  },
  // an allotment: 300 m², an arbour at the far end, the way from the gate to its door
  klein: {
    name: 'Kleingarten',
    paket() {
      const G = [[-6, -12.4], [6, -12.6], [6.1, 12.4], [-6, 12.5]]; // prettier-ignore
      return paket(
        'klein',
        this.name,
        ort(45, 51.35, 12.35),
        G,
        [
          haus('haus1', eck(-5, 1, 6.6, 10.6), { traufe: 2.3, first: 3, dach: 'pult', funktion: 'laube' }),
          { id: 'flaeche1', typ: 'flaeche', art: 'terrasse', umriss: eck(-5, 1, 4.2, 6.6) },
          baum('baum1', 3.4, 0.5, 4.4, 4.6, 'apfel'),
          baum('baum2', -3.8, -8.4, 3.6, 4, 'pflaume'),
          { id: 'hecke1', typ: 'hecke', linie: [[-5.6, -12], [1.2, -12.1]], breite: 0.8, hoehe: 1.2, art: 'liguster' }, // prettier-ignore
          { id: 'hecke2', typ: 'hecke', linie: [[3.2, -12.1], [5.6, -12.2]], breite: 0.8, hoehe: 1.2, art: 'liguster' }, // prettier-ignore
          { id: 'weg1', typ: 'weg', linie: [[2.2, -12.4], [2, -4], [0.4, 4]], breite: 0.9, belag: 'kies' }, // prettier-ignore
          { id: 'zaun1', typ: 'zaun', linie: [[-5.9, -12.3], [-5.9, 12.4], [6, 12.3], [5.9, -12.4]], hoehe: 1.1, art: 'draht' }, // prettier-ignore
        ],
        {
          haeuser: [
            haus('n1', eck(-17, -12, 6.5, 10.5), { traufe: 2.3, first: 3, dach: 'pult', funktion: 'laube' }),
            haus('n2', eck(8, 13, 6.5, 10.5), { traufe: 2.3, first: 3, dach: 'pult', funktion: 'laube' }),
          ],
          baeume: [[-9.5, 2, 4, 4.5, 'apfel'], [10, -4, 4.6, 5, 'kirsche']], // prettier-ignore
          wege: [{ typ: 'weg', linie: [[-60, -14], [60, -14]], breite: 2.4, belag: 'kies' }], // prettier-ignore
        },
        { art: 'sand', ph: 6.4 }
      );
    },
  },
};
for (const k of Object.keys(ORTE)) ORTE[k].id = k;
const KLEIN = {
  // a court behind a town house: ten metres by ten, walls of the neighbours on both sides, the afternoon sun comes over the lower house at the back
  innenhof: {
    name: 'Hof in der Stadt',
    paket() {
      const G = eck(-5.2, 5.2, -10.2, 12);
      return paket(
        'innenhof',
        this.name,
        ort(140, 51.34, 12.37),
        G,
        [
          haus('haus1', eck(-5.2, 5.2, 0, 12), { traufe: 7.2, first: 10.6 }),
          { id: 'mauer1', typ: 'mauer', linie: [[-5.1, -0.1], [-5.1, -10.1], [5.1, -10.1], [5.1, -0.1]], breite: 0.24, hoehe: 1.9, art: 'ziegel' }, // prettier-ignore
        ],
        {
          haeuser: [-15.6, 5.2, 15.6].map(x => haus('n' + x, eck(x, x + 10.4, 0, 12), { traufe: 7.2, first: 10.6 })).concat(haus('n4', eck(-13, 14, -34, -24), { traufe: 5, first: 8 })), // prettier-ignore
          baeume: [[-9.5, -14, 5, 7, 'kirsche'], [10.5, -8, 4.4, 6, 'apfel']], // prettier-ignore
          wege: [{ typ: 'weg', linie: [[-70, 17], [70, 17]], breite: 6, belag: 'asphalt' }], // prettier-ignore
        }
      );
    },
  },
  // one half of a double house: eight metres wide, thirty long behind the house
  handtuch: {
    name: 'Garten wie ein Handtuch',
    paket() {
      const G = eck(-4.4, 4.2, -31, 16);
      return paket(
        'handtuch',
        this.name,
        ort(85, 52.3, 9.8),
        G,
        [
          haus('haus1', eck(-4.4, 2.2, 0.5, 10.5), { traufe: 5.2, first: 8.4 }),
          baum('baum1', 2.2, -27.4, 4.6, 5, 'apfel'),
          { id: 'zaun1', typ: 'zaun', linie: [[-4.3, 0.4], [-4.3, -30.9], [4.1, -30.9], [4.1, 10]], hoehe: 1.5, art: 'holz' }, // prettier-ignore
          {
            id: 'weg1',
            typ: 'weg',
            linie: [
              [3.2, 15.8],
              [3.2, 1.2],
            ],
            breite: 1.1,
            belag: 'platten',
          },
        ],
        {
          haeuser: [haus('n1', eck(-11, -4.4, 0.5, 10.5), { traufe: 5.2, first: 8.4 }), haus('n2', eck(8.6, 15.4, 0.5, 10.5), { traufe: 5.2, first: 8.4 }), haus('n3', eck(-9, 5, -58, -49))], // prettier-ignore
          baeume: [[-9, -12, 5, 6, 'birke'], [9.5, -20, 5.4, 6.5, 'apfel'], [-8, -26, 4.4, 5, 'kirsche']], // prettier-ignore
          wege: [{ typ: 'weg', linie: [[-70, 20], [70, 20]], breite: 5, belag: 'asphalt' }], // prettier-ignore
        }
      );
    },
  },
};
for (const k of Object.keys(KLEIN)) KLEIN[k].id = k;

// ---------------- properties nobody drew ----------------
function zufall(saat) {
  let s = Math.imul(saat + 11, 2654435761) >>> 0;
  const z = () => {
      // (mulberry32)
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    von = (a, b) => a + (b - a) * z(),
    eins = L => L[Math.floor(z() * L.length)];
  const drin = (P, x, y) => {
      let c = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++)
        if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
          c = !c;
      return c;
    },
    kante = (P, x, y) =>
      P.reduce((m, a, i) => {
        const b = P[(i + 1) % P.length],
          ux = b[0] - a[0],
          uy = b[1] - a[1],
          t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1)));
        return Math.min(m, Math.hypot(x - a[0] - t * ux, y - a[1] - t * uy));
      }, Infinity);
  // the outline in its own frame, the street above it (+y): a rectangle, a trapezium, an L, a corner cut off, a tongue at the back
  const b = von(8, 34),
    t = von(18, 50),
    art = eins(['rechteck', 'trapez', 'l', 'ecke', 'zunge', 'rechteck']),
    w = b / 2,
    h = t / 2,
    k = () => von(-0.6, 0.6);
  let P =
    art === 'l' && b > 16
      ? [[-w, -h], [w, -h], [w, h - t * von(0.4, 0.6)], [w - b * von(0.35, 0.5), h - t * 0.5], [w - b * 0.42, h], [-w, h]] // prettier-ignore
      : art === 'ecke' && b > 12
        ? [[-w, -h], [w * 0.3, -h], [w, -h + t * 0.3], [w, h], [-w, h]] // prettier-ignore
        : art === 'zunge' && b > 14
          ? [[-w * 0.5, -h], [w * 0.5, -h], [w * 0.55, -h + t * 0.3], [w, -h + t * 0.34], [w, h], [-w, h], [-w, -h + t * 0.36], [-w * 0.52, -h + t * 0.3]] // prettier-ignore
          : art === 'trapez'
            ? [[-w * von(0.6, 1), -h], [w, -h * von(0.8, 1)], [w * von(0.7, 1), h], [-w, h]] // prettier-ignore
            : [[-w, -h], [w, -h], [w, h], [-w, h]]; // prettier-ignore
  P = P.map(([x, y]) => [x + k(), y + k()]);
  // the house towards the street, an outbuilding or two, trees, a hedge, a way from the street
  const bestand = [],
    H = [],
    passt = (Q, rand) => {
      const K = [0, 1, 2, 3].flatMap(i => [Q[i], [(Q[i][0] + Q[(i + 1) % 4][0]) / 2, (Q[i][1] + Q[(i + 1) % 4][1]) / 2]]); // prettier-ignore
      return (
        K.every(q => drin(P, ...q) && kante(P, ...q) > rand) &&
        H.every(R => !K.some(q => drin(R, ...q) || kante(R, ...q) < 2.2) && !R.some(q => drin(Q, ...q)))
      );
    };
  const stelle = (hb, ht, yMin, yMax, w0, rand) => {
    for (let i = 0; i < 60; i++) {
      const Q = dreh(eck(-hb / 2, hb / 2, -ht / 2, ht / 2), von(-w, w), von(yMin, yMax), w0);
      if (passt(Q, rand)) return Q;
    }
    return null;
  };
  const hb = Math.min(b - 1.6, von(7, 13)),
    ht = Math.min(t * 0.4, von(7, 11));
  if (hb > 4 && z() < 0.94) {
    const Q = stelle(hb, ht, h * 0.2, h, von(-4, 4), 0.7);
    if (Q) (H.push(Q), bestand.push(haus('haus1', Q, { traufe: cm(von(2.8, 6)), first: cm(von(6.4, 9.8)) })));
  }
  for (let i = 0, n = Math.floor(von(0, 3)); i < n; i++) {
    const f = eins(['schuppen', 'garage', 'gartenhaus']),
      Q = stelle(f === 'garage' ? 3.2 : von(2, 3.6), f === 'garage' ? 5.8 : von(2, 3), -h, h, eins([0, 90]), 0.4);
    if (Q) (H.push(Q), bestand.push(haus('neben' + (i + 1), Q, { traufe: 2.3, first: 2.9, dach: 'pult', funktion: f }))); // prettier-ignore
  }
  for (let i = 0, n = Math.floor(von(0, (b * t) / 130)); i < n; i++) {
    const kr = von(2.6, 9),
      x = von(-w, w),
      y = von(-h, h);
    if (drin(P, x, y) && kante(P, x, y) > 1 && H.every(Q => !drin(Q, x, y) && kante(Q, x, y) > 1.6 + kr * 0.2) && bestand.every(d => d.typ !== 'baum' || Math.hypot(d.x - x, d.y - y) > 2.6)) // prettier-ignore
      bestand.push(baum('baum' + (i + 1), cm(x), cm(y), cm(kr), cm(2 + kr * 1.1), eins(['apfel', 'birne', 'kirsche', 'linde', 'birke', 'ahorn', 'fichte']))); // prettier-ignore
  }
  const innen = (x, y) => drin(P, x, y);
  if (z() < 0.5) {
    const L = [[-w + 1.2, -h * 0.8], [-w + 1.2, h * 0.1]].filter(q => innen(...q)); // prettier-ignore
    if (L.length > 1) bestand.push({ id: 'hecke1', typ: 'hecke', linie: L, breite: 0.8, hoehe: 1.7, art: 'hainbuche' });
  }
  if (z() < 0.6) {
    const x = von(-w * 0.8, w * 0.8),
      L = [];
    for (let y = h + 1; y > -h * 0.2; y -= 1)
      if (innen(x, y) && H.every(Q => !drin(Q, x, y) && kante(Q, x, y) > 0.8)) L.push([cm(x), cm(y)]);
      else if (L.length) break;
    if (L.length > 4)
      bestand.push({ id: 'weg1', typ: 'weg', linie: [L[0], L[L.length - 1]], breite: 1.1, belag: 'platten' });
  }
  if (z() < 0.25) {
    const r = von(1.4, 2.6),
      x = von(-w * 0.6, w * 0.6),
      y = von(-h * 0.8, 0),
      U = Array.from({ length: 9 }, (_, i) => [cm(x + r * Math.cos(i * 0.698)), cm(y + r * 0.8 * Math.sin(i * 0.698))]); // prettier-ignore
    if (
      U.every(q => innen(...q) && kante(P, ...q) > 1 && H.every(Q => !drin(Q, ...q) && kante(Q, ...q) > 1.5)) &&
      bestand.every(d => d.typ !== 'baum' || Math.hypot(d.x - x, d.y - y) > r + 1.2) &&
      bestand.every(d => d.typ !== 'weg' || Math.abs(d.linie[0][0] - x) > r + 1)
    )
      // prettier-ignore
      bestand.push({ id: 'wasser1', typ: 'wasser', art: 'teich', umriss: U });
  }
  // the whole turned by any angle, on a slope or not
  const dr = von(0, 360),
    D = L => dreh(L, 0, 0, dr),
    steig = eins([0, 0, 0.03, 0.08, 0.15, 0.24]),
    rw = von(0, 6.283),
    nachbarn = [[-1, 0], [1, 0], [0, 1.6]].map(([sx, sy], i) => haus('n' + i, eck(sx * (b + 5) - 5, sx * (b + 5) + 5, sy * h + h * 0.3 - 4 + (sy ? 14 : 0), sy * h + h * 0.3 + 4 + (sy ? 14 : 0)))); // prettier-ignore
  for (const d of [...bestand, ...nachbarn]) {
    if (d.typ === 'baum') [d.x, d.y] = D([[d.x, d.y]])[0];
    for (const f of ['linie', 'umriss', 'grundriss']) if (d[f]) d[f] = D(d[f]);
    if (d.typ === 'haus') d.az = (((90 - dr) % 180) + 180) % 180;
  }
  const G = D(P);
  return paket(
    'zufall' + saat,
    'Zufall ' + saat,
    ort(100, von(47.6, 54.6), von(6.5, 14)),
    G,
    bestand,
    { haeuser: nachbarn, wege: [{ typ: 'weg', linie: D([[-60, h + 4], [60, h + 4]]), breite: 5, belag: 'asphalt' }] }, // prettier-ignore
    null,
    (x, y) => steig * (x * Math.cos(rw) + y * Math.sin(rw)) + 0.15 * steig * 4 * Math.sin(x / 7) * Math.cos(y / 8)
  );
}
export const ENTWMUSTER = { ORTE, KLEIN, zufall };
