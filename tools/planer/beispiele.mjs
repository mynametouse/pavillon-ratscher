// The four invented properties of the general garden planner (viz3/planer/beispiele/*.json): flat, on a slope, L-shaped, an allotment. Nobody lives there: the gardens are made up, only their
// coordinates lie in public parks, so that sun and climate fit.   node tools/planer/beispiele.mjs
import fs from "node:fs";
import { GRUND } from "../../viz3/src/grund/grund_schema.js";
import { BAULOOK } from "../../viz3/src/grund/bau/bau_look.js";
const ZIEL = new URL("../../viz3/planer/beispiele/", import.meta.url);
const gitter = (x0, y0, schritt, nx, ny, h) => {
  const z = [];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++)
      z.push(Math.round(h(x0 + i * schritt, y0 + j * schritt) * 100));
  return { x0, y0, schritt, nx, ny, z };
};
const kasten = (x, y, w, d, az = 0) => {
  const a = (-az * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a);
  return [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [w / 2, d / 2],
    [-w / 2, d / 2],
  ].map((p) => [
    GRUND.r2(x + p[0] * c - p[1] * s),
    GRUND.r2(y + p[0] * s + p[1] * c),
  ]);
};
const ERFUNDEN = [
  {
    was: "Grundstück, Häuser, Bäume",
    von: "erfunden für Tests",
    lizenz: "frei",
    stand: "2026-12-27",
    link: "",
  },
];
const haus = (id, o) => ({ id, typ: "haus", dach: "sattel", sicher: 1, ...o });
const baum = (id, x, y, krone, hoehe, art) => ({
  id,
  typ: "baum",
  x,
  y,
  krone,
  hoehe,
  art,
});

// 1. flat land: a plot of 24 × 40 m behind a house in a row of houses
const ebenH = (x, y) => 0.05 * Math.sin(x / 19) + 0.04 * Math.cos(y / 23);
const eben = {
  v: 1,
  id: "beispiel-eben",
  name: "Garten auf ebenem Land",
  ort: {
    lat: 52.4042,
    lon: 13.0385,
    land: "DE",
    bundesland: "BB",
    hoehe: 35,
    zeitzone: "Europe/Berlin",
  },
  grenze: [
    [-12, -20],
    [12.4, -20.3],
    [12.1, 20],
    [-11.8, 20.4],
  ],
  gelaende: {
    ...gitter(-32, -40, 1, 65, 81, ebenH),
    fern: gitter(
      -300,
      -300,
      20,
      31,
      31,
      (x, y) => ebenH(x, y) + 0.9 * Math.sin(x / 170) * Math.cos(y / 140),
    ),
  },
  bestand: [
    haus("haus1", {
      grundriss: kasten(-1, 12.2, 10.5, 8.6),
      traufe: 4.6,
      first: 8.4,
      az: 90,
      funktion: "wohnhaus",
    }),
    haus("haus2", {
      grundriss: kasten(8.6, -16.4, 4, 3),
      traufe: 2.2,
      first: 2.9,
      dach: "pult",
      az: 90,
      funktion: "schuppen",
    }),
    baum("baum1", -7.5, -9, 6.4, 6.8, "apfel"),
    baum("baum2", 6.8, -6.5, 4.2, 5.2, "kirsche"),
    baum("baum3", -8.4, -16.2, 9, 13, "birke"),
    {
      id: "hecke1",
      typ: "hecke",
      linie: [
        [-11.6, -19.6],
        [-11.4, 6],
      ],
      breite: 0.8,
      hoehe: 1.8,
      art: "hainbuche",
    },
    {
      id: "zaun1",
      typ: "zaun",
      linie: [
        [-12, -20],
        [12.4, -20.3],
        [12.2, 6],
      ],
      hoehe: 1.2,
      art: "draht",
    },
    {
      id: "weg1",
      typ: "weg",
      linie: [
        [5.6, 19.8],
        [5.6, 6.5],
        [7.4, -14.5],
      ],
      breite: 1.1,
      belag: "platten",
    },
    {
      id: "flaeche1",
      typ: "flaeche",
      art: "terrasse",
      umriss: kasten(-1, 5.9, 7, 3.6),
    },
  ],
  umgebung: {
    radius: 120,
    haeuser: [-58, -31, 28, 55]
      .map((x, i) => ({
        grundriss: kasten(x, 12.4 + (i % 2), 10, 9),
        traufe: 4.4 + 0.3 * i,
        first: 8.2 + 0.2 * i,
        dach: i === 2 ? "walm" : "sattel",
        az: 90,
        funktion: "wohnhaus",
      }))
      .concat(
        [-44, -14, 18, 49].map((x, i) => ({
          grundriss: kasten(x, 47, 11, 9),
          traufe: 4.8,
          first: 8.6 + 0.2 * i,
          dach: "sattel",
          az: 90,
          funktion: "wohnhaus",
        })),
      ),
    baeume: [
      [-25, -8, 7, 9],
      [-38, -15, 9, 12],
      [22, -14, 6, 7],
      [37, -4, 8, 10],
      [44, -18, 10, 14],
      [-20, 58, 9, 12],
      [8, 60, 7, 9],
      [-3, -34, 11, 15],
      [14, -38, 9, 12],
    ],
    wege: [
      {
        linie: [
          [-120, 29],
          [0, 28],
          [120, 28.6],
        ],
        breite: 5.5,
        belag: "asphalt",
      },
    ],
  },
  boden: { art: "sand", ph: 6 },
  quellen: ERFUNDEN,
};

// 2. on a slope: it falls 7 m from the street in the north to a brook in the south
const hangH = (x, y) =>
  0.145 * y +
  0.018 * x +
  0.35 * Math.sin((x + y) / 14) -
  1.1 * Math.exp(-(((y + 31.5 + 0.06 * x) / 2.1) ** 2));
const hang = {
  v: 1,
  id: "beispiel-hang",
  name: "Garten am Hang",
  ort: {
    lat: 50.9762,
    lon: 11.3338,
    land: "DE",
    bundesland: "TH",
    hoehe: 214,
    zeitzone: "Europe/Berlin",
  },
  grenze: [
    [-13, -29],
    [4, -30.5],
    [15.5, -28],
    [17, -3],
    [14.2, 22.5],
    [-9.5, 24.5],
    [-15.2, 3],
  ],
  gelaende: {
    ...gitter(-36, -52, 1, 74, 98, hangH),
    fern: gitter(
      -400,
      -400,
      20,
      41,
      41,
      (x, y) =>
        hangH(x * 0.7, Math.max(-60, Math.min(160, y))) +
        2.5 * Math.sin(x / 120),
    ),
  },
  bestand: [
    haus("haus1", {
      grundriss: kasten(2.5, 14.5, 9.4, 8, 6),
      traufe: 3.4,
      first: 7.6,
      az: 96,
      funktion: "wohnhaus",
    }),
    haus("haus2", {
      grundriss: kasten(-9, 6.4, 3.2, 5, 6),
      traufe: 2.3,
      first: 3.4,
      az: 6,
      funktion: "garage",
    }),
    baum("baum1", -7.5, -8, 7.5, 7.5, "apfel"),
    baum("baum2", 7.5, -13, 6.2, 6.5, "birne"),
    baum("baum3", 11.2, -22.5, 10.5, 16, "erle"),
    baum("baum4", -9.8, -23.5, 8, 13, "weide"),
    {
      id: "mauer1",
      typ: "mauer",
      linie: [
        [-10, 1.4],
        [-2, 0.4],
        [6, 1],
        [13, 2.4],
      ],
      breite: 0.45,
      hoehe: 0.9,
      art: "trocken",
    },
    {
      id: "wasser1",
      typ: "wasser",
      art: "bach",
      linie: [
        [-36, -29.4],
        [-12, -30.8],
        [6, -31.9],
        [37, -33.7],
      ],
      breite: 1.4,
    },
    {
      id: "hecke1",
      typ: "hecke",
      linie: [
        [-9.2, 23.8],
        [-4.2, 23.4],
      ],
      breite: 0.9,
      hoehe: 1.5,
      art: "liguster",
    },
    {
      id: "weg1",
      typ: "weg",
      linie: [
        [8.8, 22.6],
        [8.6, 9],
        [4, 3.4],
        [-1.5, -6],
        [2.5, -19],
        [0, -28],
      ],
      breite: 1,
      belag: "kies",
    },
  ],
  umgebung: {
    radius: 150,
    haeuser: [
      [-34, 18, 9, 11, 0],
      [38, 15, 10, 8, 95],
      [-22, 52, 12, 9, 88],
      [14, 55, 9, 8, 92],
      [52, 49, 11, 9, 85],
    ].map(([x, y, w, d, az], i) => ({
      grundriss: kasten(x, y, w, d, 4),
      traufe: 3.6 + 0.2 * i,
      first: 7.8 + 0.2 * i,
      dach: "sattel",
      az,
      funktion: "wohnhaus",
    })),
    baeume: [
      [-28, -36, 9, 14],
      [-19, -38, 10, 15],
      [20, -39, 9, 13],
      [31, -41, 11, 17],
      [-31, -6, 7, 8],
      [29, -10, 6, 7],
      [34, -18, 7, 8],
      [-48, -58, 12, 19],
      [-10, -62, 13, 20],
      [24, -66, 12, 18],
    ],
    wege: [
      {
        linie: [
          [-150, 31],
          [-20, 30],
          [30, 28.5],
          [150, 24],
        ],
        breite: 4.5,
        belag: "asphalt",
      },
    ],
  },
  boden: { art: "lehm", ph: 7 },
  quellen: ERFUNDEN,
};

// 3. L-shaped: behind an old farmhouse round the corner of a barn
const lH = (x, y) => 0.02 * x + 0.12 * Math.sin(x / 11) * Math.cos(y / 13);
const lform = {
  v: 1,
  id: "beispiel-l-form",
  name: "Garten um die Ecke",
  ort: {
    lat: 48.1524,
    lon: 11.5925,
    land: "DE",
    bundesland: "BY",
    hoehe: 507,
    zeitzone: "Europe/Berlin",
  },
  grenze: [
    [-18, -14],
    [14, -14.6],
    [14.4, 1.2],
    [-2.2, 1.6],
    [-2, 19],
    [-17.4, 19.2],
  ],
  gelaende: {
    ...gitter(-38, -35, 1, 73, 75, lH),
    fern: gitter(
      -300,
      -300,
      20,
      31,
      31,
      (x, y) =>
        lH(Math.max(-60, Math.min(60, x)), y / 3) + 1.2 * Math.sin(y / 150),
    ),
  },
  bestand: [
    haus("haus1", {
      grundriss: [
        [-16.6, 9.4],
        [-4.4, 9.2],
        [-4.3, 17.6],
        [-16.4, 17.9],
      ],
      traufe: 3.2,
      first: 8.1,
      dach: "krueppelwalm",
      az: 91,
      funktion: "wohnhaus",
    }),
    haus("haus2", {
      grundriss: kasten(11, -11.4, 3, 2.4),
      traufe: 2.1,
      first: 2.7,
      az: 0,
      funktion: "schuppen",
    }),
    baum("baum1", -11.5, -6.5, 8.6, 9.5, "walnuss"),
    baum("baum2", 4.5, -8.2, 4.6, 5, "pflaume"),
    baum("baum3", 8.8, -4.6, 3.8, 4.4, "apfel"),
    {
      id: "strauch1",
      typ: "strauch",
      x: -15.6,
      y: 2.4,
      krone: 2.4,
      hoehe: 2.6,
      art: "flieder",
    },
    {
      id: "hecke1",
      typ: "hecke",
      linie: [
        [-17.6, -13.6],
        [13.6, -14.2],
      ],
      breite: 0.9,
      hoehe: 1.7,
      art: "thuja",
    },
    {
      id: "zaun1",
      typ: "zaun",
      linie: [
        [14, -14.4],
        [14.3, 1],
        [-2, 1.4],
      ],
      hoehe: 1.1,
      art: "latten",
    },
    {
      id: "flaeche1",
      typ: "flaeche",
      art: "hof",
      umriss: [
        [-17.2, 4.6],
        [-4.2, 4.4],
        [-4.3, 9],
        [-17, 9.2],
      ],
    },
  ],
  umgebung: {
    radius: 120,
    haeuser: [
      {
        grundriss: [
          [0, 3],
          [12, 2.8],
          [12.3, 18.4],
          [0.2, 18.8],
        ],
        traufe: 4.4,
        first: 9.8,
        dach: "sattel",
        az: 0,
        funktion: "scheune",
      },
      {
        grundriss: kasten(-32, 10, 10, 13, 3),
        traufe: 3.8,
        first: 8.6,
        dach: "sattel",
        az: 3,
        funktion: "wohnhaus",
      },
      {
        grundriss: kasten(30, 8, 12, 9, -4),
        traufe: 4,
        first: 8,
        dach: "walm",
        az: 86,
        funktion: "wohnhaus",
      },
      {
        grundriss: kasten(-8, -36, 9, 9, 8),
        traufe: 5.6,
        first: 8.9,
        dach: "zelt",
        funktion: "wohnhaus",
      },
    ],
    baeume: [
      [-27, -14, 8, 10],
      [24, -16, 9, 12],
      [-30, -28, 10, 14],
      [10, -30, 6, 7],
      [38, -24, 12, 17],
    ],
    wege: [
      {
        linie: [
          [-120, 26],
          [0, 24.6],
          [120, 25.4],
        ],
        breite: 5,
        belag: "asphalt",
      },
    ],
  },
  boden: { art: "lehm", ph: 7.4 },
  quellen: ERFUNDEN,
};
// The neighbours, so that the plot does not lie in an empty meadow: each has a drive, a path to the door, a terrace, a few beds and a shed inside a hedge or a fence. As the
// houses they are invented. Nothing of it touches the border of the plot itself, and trees stay well away from it (their shade counts when a garden is laid out).
//   haus: [x, y, w, d] as above      lot: [x0, x1, rear y]      vorn: +1 the street lies north of the house, -1 south      dreh: turned as the house is
//   seite: +1 the drive lies east of the house, -1 west          offen: 'w' | 'o' the side where the plot itself or the next neighbour stands (no fence of its own there)
const strasseBei = (S, x) => {
  const L = S.linie,
    i = Math.max(
      1,
      L.findIndex((q) => q[0] >= x),
    ),
    [a, b] = [L[i - 1], L[i]];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
};
function nachbar(paket, o) {
  const U = paket.umgebung;
  const { haus: [hx, hy, w, d], lot: [x0, x1, hinten], vorn = 1, dreh = 0, seite = 1, art = 0, offen = "", gehweg = 1.4, strasse = U.wege[0] } = o; // prettier-ignore
  const a = (-dreh * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    P = (x, y) => [
      GRUND.r2(hx + (x - hx) * c - (y - hy) * s),
      GRUND.r2(hy + (x - hx) * s + (y - hy) * c),
    ],
    // where the street (or its pavement) begins, straight ahead of a point
    vor = ([x], weit = 0) => [
      x,
      GRUND.r2(
        strasseBei(strasse, x) -
          vorn * (strasse.breite / 2 + gehweg - 0.15 + weit),
      ),
    ],
    kiste = (ax, ay, bx, by) => [P(ax, ay), P(bx, ay), P(bx, by), P(ax, by)],
    wand = hy + (vorn * d) / 2,
    gart = hy - (vorn * d) / 2,
    fahrt = hx + seite * (w / 2 + 2.1),
    tuer = hx - seite * 1.5;
  U.flaechen ??= [];
  U.linien ??= [];
  const [l, r] = [P(fahrt - 1.5, hy), P(fahrt + 1.5, hy)];
  U.flaechen.push(
    { art: "rasen", umriss: [vor(P(x0, wand), 0.4), vor(P(x1, wand), 0.4), P(x1, hinten), P(x0, hinten)] }, // prettier-ignore
    { art: "hof", umriss: [l, r, vor(r), vor(l)] },
    { art: "terrasse", umriss: kiste(hx - w * 0.36, gart, hx + w * 0.3, gart - vorn * 3.4) }, // prettier-ignore
  );
  U.wege.push({ linie: [P(tuer, wand), vor(P(tuer, wand))], breite: 1.3, belag: "platten" }); // prettier-ignore
  if (Math.abs(gart - hinten) > 13) {
    // the kitchen garden at the back, on the side away from the drive, a row of something green in each bed; the shed opposite
    const bx = seite > 0 ? x0 + 2.4 : x1 - 2.4,
      y = (i) => hinten + vorn * (2.6 + i * 2.2);
    for (let i = 0; i < 2 + (art % 2); i++) {
      U.flaechen.push({ art: "beet", umriss: kiste(bx, y(i) - 0.7, bx + seite * 6.4, y(i) + 0.7) }); // prettier-ignore
      U.linien.push({ typ: "hecke", linie: [P(bx + seite * 0.5, y(i)), P(bx + seite * 5.9, y(i))], breite: 0.5, hoehe: 0.4, art: "hainbuche" }); // prettier-ignore
    }
    U.wege.push({ linie: [P(hx, gart - vorn * 3.3), P(hx - seite * 1.2, (gart + hinten) / 2), P(bx + seite * 7.6, y(0.5))], breite: 0.9, belag: "platten" }); // prettier-ignore
    // (roofed like the houses around: felt or fibre cement would be pictures of their own, for sheds next door. What a shed wears hangs on its place, bau_look.js)
    const dach = (h) =>
        BAULOOK.von(h, { land: BAULOOK.land(paket.ort), fern: true }).dach
          .stoff,
      da = new Set(
        U.haeuser.filter((h) => h.funktion !== "schuppen").map(dach),
      );
    for (let q = 0; ; q += 0.1) {
      const s = { grundriss: kiste(fahrt - 1.9, hinten + vorn * (1.8 + q), fahrt + 1.7, hinten + vorn * (4.8 + q)), traufe: 2.1, first: 3.3, dach: "sattel", funktion: "schuppen" }; // prettier-ignore
      if (q < 6 && !da.has(dach(s))) continue;
      U.haeuser.push(s);
      break;
    }
  }
  // what grew there over the years: a fruit tree or two behind the house, shrubs at the front, by the terrace and before the hedge at the back
  const tief = Math.abs(gart - hinten),
    frei = ([x, y], k) => U.baeume.every((b) => Math.hypot(b[0] - x, b[1] - y) > 0.42 * (b[2] + k)),
    pflanze = (x, y, k, h, was) => { const p = P(x, y); if (frei(p, k)) U.baeume.push([...p, k, h, was]); }, // prettier-ignore
    bunt = (i) => ["flieder", "forsythie", "hartriegel", "hundsrose"][(i + art + Math.abs(Math.round(hx))) % 4]; // prettier-ignore
  if (tief > 9) pflanze(hx + seite * (w / 2 + 1.2), gart - vorn * (0.3 * tief + 1.5), 4.6 + (art % 3) * 0.5, 5.2, art % 2 ? "kirsche" : "apfel"); // prettier-ignore
  if (tief > 16) pflanze(hx - seite * (w / 2 + 2.6), gart - vorn * 0.52 * tief, 4.2, 4.8, art % 2 ? "apfel" : "pflaume"); // prettier-ignore
  pflanze(tuer - seite * 2.6, wand + vorn * 1.3, 1.7, 1.6, bunt(0));
  pflanze(hx + seite * (w / 2 - 1), wand + vorn * 1.2, 1.4, 1.3, bunt(1));
  pflanze(hx + (seite > 0 ? -w * 0.36 - 1.3 : w * 0.3 + 1.3), gart - vorn * 1.5, 1.9, 2, bunt(2)); // prettier-ignore
  if (tief > 9) for (let i = 0; i < 3; i++) pflanze(hx + seite * (0.4 + i * 2), hinten + vorn * (1.6 + 0.3 * (i % 2)), 2 + 0.3 * ((i + art) % 2), 2.1 + 0.3 * i, bunt(i + 1)); // prettier-ignore
  const rand = (typ, L) => U.linien.push({ typ, linie: L, breite: typ === "hecke" ? 0.8 : 0.08, hoehe: typ === "hecke" ? 1.5 : 1.1, art: typ === "hecke" ? "hainbuche" : "latten" }), // prettier-ignore
    [sw, so] = [P(x0, hinten), P(x1, hinten)],
    um = art % 2 ? "zaun" : "hecke";
  const seiten = [
    ...(offen.includes("w") ? [] : [vor(P(x0, wand), 0.5)]),
    sw,
    so,
    ...(offen.includes("o") ? [] : [vor(P(x1, wand), 0.5)]),
  ];
  if (um === "hecke") rand("hecke", seiten);
  else {
    // a fence at the side, the hedge at the back
    rand("hecke", [sw, so]);
    if (!offen.includes("w"))
      rand("zaun", [seiten[0], P(x0, hinten + vorn * 0.6)]);
    if (!offen.includes("o")) rand("zaun", [P(x1, hinten + vorn * 0.6), seiten[seiten.length - 1]]); // prettier-ignore
  }
}
// a pavement on both sides of the street
function gehwege(U) {
  const { linie, breite } = U.wege[0];
  for (const v of [1, -1]) U.wege.push({ linie: linie.map(([x, y]) => [x, GRUND.r2(y + v * (breite / 2 + 0.65))]), breite: 1.5, belag: "pflaster" }); // prettier-ignore
}
{
  const U = eben.umgebung;
  nachbar(eben, { haus: [-31, 13.4, 10, 9], lot: [-43.8, -13.4, -21], seite: -1, offen: "o" }); // prettier-ignore
  nachbar(eben, { haus: [28, 12.4, 10, 9], lot: [13.8, 41, -21], seite: 1, offen: "w", art: 1 }); // prettier-ignore
  nachbar(eben, { haus: [-58, 12.4, 10, 9], lot: [-72, -44.6, -19], seite: 1, offen: "o", art: 1 }); // prettier-ignore
  nachbar(eben, {
    haus: [55, 13.4, 10, 9],
    lot: [41.8, 70, -19],
    seite: -1,
    offen: "w",
  });
  for (const [i, x] of [-44, -14, 18, 49].entries())
    nachbar(eben, { haus: [x, 47, 11, 9], lot: [i ? x - 15.5 : x - 17, x + 14.3, 74], vorn: -1, seite: i % 2 ? 1 : -1, art: i, offen: i < 3 ? "o" : "" }); // prettier-ignore
  gehwege(U);
}
{
  const U = hang.umgebung;
  nachbar(hang, { haus: [-34, 18, 9, 11], lot: [-47, -20.5, -13], dreh: 4, seite: -1, offen: "o", gehweg: 0 }); // prettier-ignore
  nachbar(hang, { haus: [38, 15, 10, 8], lot: [22, 52, -12], dreh: 4, seite: 1, offen: "w", art: 1, gehweg: 0 }); // prettier-ignore
  for (const [i, [x, y, w, d]] of [[-22, 52, 12, 9], [14, 55, 9, 8], [52, 49, 11, 9]].entries()) // prettier-ignore
    nachbar(hang, { haus: [x, y, w, d], lot: [x - 16, x + 15, 78], vorn: -1, dreh: 4, seite: i % 2 ? 1 : -1, art: i, gehweg: 0 }); // prettier-ignore
}
{
  const U = lform.umgebung;
  U.haeuser.push(
    { grundriss: kasten(-24, 44, 11, 9, 2), traufe: 4.2, first: 8.4, dach: "sattel", az: 92, funktion: "wohnhaus" }, // prettier-ignore
    { grundriss: kasten(12, 43, 10, 9, 0), traufe: 4.6, first: 8.6, dach: "walm", az: 90, funktion: "wohnhaus" }, // prettier-ignore
  );
  nachbar(lform, { haus: [-32, 10, 10, 13], lot: [-45, -19.5, -18], dreh: 3, seite: -1, offen: "o" }); // prettier-ignore
  nachbar(lform, { haus: [30, 8, 12, 9], lot: [16.6, 44, -18], dreh: -4, seite: 1, offen: "w", art: 1 }); // prettier-ignore
  nachbar(lform, {
    haus: [-24, 44, 11, 9],
    lot: [-40, -7, 70],
    vorn: -1,
    dreh: 2,
    seite: 1,
  });
  nachbar(lform, { haus: [12, 43, 10, 9], lot: [-6, 28, 70], vorn: -1, seite: 1, art: 1, offen: "w" }); // prettier-ignore
  U.baeume.push([-34, 60, 7, 8, "apfel"], [20, 60, 6, 7, "kirsche"]);
  gehwege(U);
  // … and the house to the south, at the end of a track that leaves the road in the east (from west to east, as `nachbar` reads a street)
  const bogen = Array.from({ length: 11 }, (_, i) => [30 + 68 * Math.sin((i * Math.PI) / 20), 24.8 - 79 * Math.cos((i * Math.PI) / 20)].map(GRUND.r2)); // prettier-ignore
  const feldweg = { linie: [[-21, -54.2], [-8, -54.2], ...bogen], breite: 3, belag: "kies", typ: "weg" }; // prettier-ignore
  U.wege.push(feldweg);
  nachbar(lform, { haus: [-8, -36, 9, 9], lot: [-23, 7, -24], vorn: -1, dreh: 8, seite: 1, strasse: feldweg, gehweg: 0 }); // prettier-ignore
}
// 4. an allotment (V65, docs/features/kleingarten.md): 300 m² in a colony, a hut at the end of the path, fruit trees, a few beds, and round it more of the same
const klein = {
  v: 1,
  id: "beispiel-schrebergarten",
  name: "Schrebergarten mit Laube",
  ort: { lat: 51.3286, lon: 12.3561, land: "DE", bundesland: "SN", hoehe: 109, zeitzone: "Europe/Berlin" }, // prettier-ignore
  grenze: [[-6.2, -12], [6.3, -12.1], [6.2, 12], [-6.3, 11.9]], // prettier-ignore
  gelaende: {
    ...gitter(-32, -38, 1, 65, 77, ebenH),
    fern: gitter(-300, -300, 20, 31, 31, (x, y) => ebenH(x, y) + 0.7 * Math.sin(x / 160) * Math.cos(y / 150)), // prettier-ignore
  },
  bestand: [
    haus("haus1", { grundriss: kasten(2.6, 8.5, 5, 4.4), traufe: 2.25, first: 2.95, dach: "sattel", az: 90, funktion: "laube", aussehen: { wand: { stoff: "holz", farbe: "#8f6242" }, dach: { stoff: "ziegel", farbe: "#9c5640" }, rahmen: "#f2efe6", sprossen: 1, laeden: "#4a6f55", tuer: "#4a6f55" } }), // prettier-ignore
    { id: "flaeche1", typ: "flaeche", art: "terrasse", umriss: [[0.1, 3.7], [5.1, 3.7], [5.1, 6.3], [0.1, 6.3]] }, // prettier-ignore
    { id: "weg1", typ: "weg", linie: [[1.4, -12], [1.4, 3.8]], breite: 0.9, belag: "platten" }, // prettier-ignore
    baum("baum1", -3.5, 3.6, 4.4, 4.6, "apfel"),
    baum("baum2", 4.2, -5.4, 3.4, 3.9, "pflaume"),
    { id: "strauch1", typ: "strauch", x: -5.1, y: 9.6, krone: 1.9, hoehe: 2.2, art: "flieder" }, // prettier-ignore
    { id: "hecke1", typ: "hecke", linie: [[-5.8, -11.5], [0.4, -11.6]], breite: 0.7, hoehe: 1.1, art: "liguster" }, // prettier-ignore
    { id: "hecke2", typ: "hecke", linie: [[2.4, -11.6], [5.8, -11.7]], breite: 0.7, hoehe: 1.1, art: "liguster" }, // prettier-ignore
    { id: "zaun1", typ: "zaun", linie: [[-6.1, -11.9], [-6.2, 11.8], [6.1, 11.9], [6.2, -12]], hoehe: 1, art: "draht" }, // prettier-ignore
  ],
  umgebung: { radius: 120, haeuser: [], baeume: [], wege: [], flaechen: [], linien: [] }, // prettier-ignore
  boden: { art: "lehm", ph: 6.8 },
  kleingarten: { name: "", stand: "2026-12-30" },
  quellen: ERFUNDEN.map((q) => ({ ...q, was: "Garten, Laube, Bäume", stand: "2026-12-30" })), // prettier-ignore
};
{
  const U = klein.umgebung,
    r = GRUND.r2,
    z = (i, j, k) => (((i * 7919 + j * 104729 + k * 31337) % 1009) + 1009) % 1009 / 1009, // prettier-ignore
    B = 12.5,
    // rows of gardens: the way they open to, the far end, and which side of it they lie on
    REIHEN = [
      { y0: -12, y1: 12, weg: -1 },
      { y0: 36.2, y1: 12.2, weg: 1 },
      { y0: -15, y1: -39, weg: 1 },
      { y0: -66, y1: -42, weg: 1 },
    ];
  REIHEN.forEach(({ y0, y1 }, j) => {
    const v = Math.sign(y1 - y0),
      y = (t) => r(y0 + v * t); // metres from the way into the garden
    for (let i = -5; i <= 5; i++) {
      if (!i && !j) continue;
      const x = i * B,
        rechts = z(i, j, 1) > 0.5 ? 1 : -1,
        lw = r(4.2 + z(i, j, 2) * 1.2),
        ld = r(3.6 + z(i, j, 3) * 1),
        hinten = z(i, j, 4) > 0.3, // the hut at the far end, or near the way
        lx = r(x + rechts * (B / 2 - 1.2 - lw / 2)),
        ly = hinten ? 24 - 1.3 - ld / 2 : 4 + ld / 2,
        kiste = (a, b, c, d) => [[r(a), y(b)], [r(c), y(b)], [r(c), y(d)], [r(a), y(d)]]; // prettier-ignore
      U.flaechen.push({ art: "rasen", umriss: kiste(x - B / 2 + 0.3, 0.5, x + B / 2 - 0.3, 23.7) }); // prettier-ignore
      U.haeuser.push({ grundriss: kiste(lx - lw / 2, ly - ld / 2, lx + lw / 2, ly + ld / 2), traufe: 2.2, first: r(2.8 + z(i, j, 5) * 0.4), dach: z(i, j, 6) > 0.4 ? "sattel" : "pult", az: 90, funktion: "laube" }); // prettier-ignore
      U.flaechen.push({ art: "terrasse", umriss: kiste(lx - lw / 2, hinten ? ly - ld / 2 - 2.4 : ly + ld / 2 + 2.4, lx + lw / 2, hinten ? ly - ld / 2 - 0.1 : ly + ld / 2 + 0.1) }); // prettier-ignore
      const gx = r(x + rechts * 0.6);
      U.wege.push({ linie: [[gx, y(0)], [gx, y(hinten ? ly - ld / 2 - 2.3 : 16)]], breite: 0.8, belag: z(i, j, 7) > 0.5 ? "platten" : "kies" }); // prettier-ignore
      // the beds, on the side away from the hut
      const bx = x - rechts * (B / 2 - 1),
        n = 3 + Math.floor(z(i, j, 8) * 4),
        b0 = hinten ? 3 : 8;
      for (let k = 0; k < n; k++) {
        const [a, c] = [bx, bx + rechts * 4].sort((p, q) => p - q);
        U.flaechen.push({ art: "beet", umriss: kiste(a, b0 + k * 1.75, c, b0 + k * 1.75 + 1.2) }); // prettier-ignore
        if (k % 2) U.linien.push({ typ: "hecke", linie: [[r(a + 0.3), y(b0 + k * 1.75 + 0.6)], [r(c - 0.3), y(b0 + k * 1.75 + 0.6)]], breite: 0.5, hoehe: r(0.35 + 0.4 * z(i, j, 9 + k)), art: "hainbuche" }); // prettier-ignore
      }
      // one or two fruit trees and a few berries
      const ob = ["apfel", "pflaume", "kirsche", "apfel"];
      U.baeume.push([r(x - rechts * 3), y(hinten ? 17 + z(i, j, 14) * 3 : 20), r(3.4 + z(i, j, 15) * 1.4), r(3.6 + z(i, j, 16)), ob[(i + 9) % 4]]); // prettier-ignore
      if (z(i, j, 17) > 0.45) U.baeume.push([r(x + rechts * 3.4), y(hinten ? 8 + z(i, j, 18) * 3 : 17), 3.4, 3.8, ob[(i + j + 10) % 4]]); // prettier-ignore
      for (let k = 0; k < 3; k++) U.baeume.push([r(x - rechts * (B / 2 - 1.1)), y(15 + k * 1.7), 1.3, 1.3, ["hartriegel", "hundsrose", "forsythie"][(i + k + 9) % 3]]); // prettier-ignore
      // a clipped hedge at the way with a gate in it, wire to the next one
      const h = r(0.9 + z(i, j, 19) * 0.4);
      for (const [a, c] of [[x - B / 2 + 0.3, gx - 0.8], [gx + 0.8, x + B / 2 - 0.3]]) if (c - a > 0.6) U.linien.push({ typ: "hecke", linie: [[r(a), y(0.5)], [r(c), y(0.5)]], breite: 0.7, hoehe: h, art: z(i, j, 20) > 0.5 ? "liguster" : "hainbuche" }); // prettier-ignore
      if (i < 5 && !(j === 0 && (i === -1 || i === 0))) U.linien.push({ typ: "zaun", linie: [[r(x + B / 2), y(0.3)], [r(x + B / 2), y(23.8)]], breite: 0.08, hoehe: 1, art: "draht" }); // prettier-ignore
    }
  });
  // the ways of the colony, the road to it, and what stands round its edge
  for (const [L, breite, belag] of [
    [[[-74, -13.5], [74, -13.6]], 2.7, "kies"], // prettier-ignore
    [[[-74, 37.8], [74, 37.7]], 2.7, "kies"], // prettier-ignore
    [[[-74, -40.5], [74, -40.6]], 2.7, "kies"], // prettier-ignore
    [[[-74, 40], [-74, -68]], 3, "kies"], // prettier-ignore
    [[[74, 40], [74, -68]], 3, "kies"], // prettier-ignore
    [[[-140, -72], [140, -73]], 5.5, "asphalt"], // prettier-ignore
  ])
    U.wege.push({ linie: L, breite, belag });
  for (let k = 0; k < 13; k++) U.baeume.push([r(-72 + k * 12 + 3 * z(k, 7, 1)), r(44 + 4 * z(k, 7, 2)), r(6.5 + 3 * z(k, 7, 3)), r(9 + 5 * z(k, 7, 4)), ["linde", "ahorn", "birke", "eberesche"][k % 4]]); // prettier-ignore
  for (const x of [-80, 80]) for (let k = 0; k < 7; k++) U.baeume.push([r(x + 3 * z(k, x, 1)), r(-60 + k * 15), r(6 + 3 * z(k, x, 2)), r(8 + 5 * z(k, x, 3)), ["hainbuche", "birke", "ahorn"][k % 3]]); // prettier-ignore
}
fs.mkdirSync(ZIEL, { recursive: true });
for (const [name, p] of Object.entries({ eben, hang, "l-form": lform, schrebergarten: klein })) {
  const r = GRUND.lies(p);
  if (r.fehler.length || r.hinweise.length)
    throw new Error(name + ": " + [...r.fehler, ...r.hinweise].join(" · "));
  fs.writeFileSync(
    new URL(name + ".json", ZIEL),
    JSON.stringify(r.paket) + "\n",
  );
  console.log(
    name,
    Math.round(GRUND.inhalt(r.paket.grenze)),
    "m²",
    r.paket.bestand.length,
    "Dinge",
    JSON.stringify(r.paket).length >> 10,
    "kB",
  );
}
