// ===================== natur-szenen: the things only the ready-made corners need (GGSZDINGE, pure) =====================
// Falko, 22.12.2026: „wirklich schöne kleine Details“; 23.12.: „alles was sozusagen gemütlich macht“. A tent for children, beehives, a spiral of herbs, a
// telescope, a guitar on its stand, a chopping block with its axe, sheepskins, blankets, a set breakfast … – what gg_dinge_daten.js and the files of
// natur-aussen do not have. Made with the same kit (gg_dinge_daten.js sammler, gg_dinge_hilf.js) and handed to the same lists: from then on they are things
// like all others – on the shelf „Einrichtung“, to be set alone, in GGDINGE. A thing's frame: x across, y deep with the front at +y, z up, metres.
import { GGDATEN } from './gg_dinge_daten.js';
import { GGHILF as H } from './gg_dinge_hilf.js';
export const GGSZDINGE = (() => {
  const { sin, cos, PI, max, min, floor, sqrt, abs, pow } = Math,
    TAU = PI * 2,
    rad = d => (d * PI) / 180,
    D = 'draussen',
    LB = 'laube',
    G = 'glas';
  const STOFF = {
    sz_zelt: { c: 0xe9dcc0, r: 0.96, zwei: true },
    sz_rost: { c: 0xb4573a, r: 0.95, zwei: true },
    sz_senf: { c: 0xd3a548, r: 0.95, zwei: true },
    sz_salbei: { c: 0x93a883, r: 0.95, zwei: true },
    sz_taube: { c: 0x7f9ab2, r: 0.95, zwei: true },
    sz_rosa: { c: 0xd79c95, r: 0.95, zwei: true },
    sz_teddy: { c: 0xa67646, r: 1 },
    sz_mint: { c: 0xa9c4b0, r: 0.75 },
    sz_ocker: { c: 0xd2a553, r: 0.75 },
    sz_blau: { c: 0x7d9db8, r: 0.75 },
    sz_weiss: { c: 0xe9e4d6, r: 0.75 },
    sz_biene: { c: 0x8a5a1e, r: 0.7 },
    sz_flasche: { c: 0x27381f, r: 0.12 },
    sz_wein: { c: 0x5a0f1c, r: 0.12 },
    sz_etikett: { c: 0xe6dcc2, r: 0.9 },
    sz_kruste: { c: 0x9a5c2a, r: 0.9 },
    // (brushed steel as a colour: a mirror on the table shows nothing but blue sky)
    sz_klinge: { c: 0xb9bdbf, r: 0.38 },
    sz_krume: { c: 0xecd9ae, r: 0.95 },
    sz_kaese: { c: 0xe6bb52, r: 0.6 },
    sz_butter: { c: 0xf2dc8c, r: 0.5 },
    sz_marmelade: { c: 0x8e1f2b, r: 0.2 },
    sz_honiglack: { c: 0xc98a3f, r: 0.28 },
    sz_nussbaum: { c: 0x5a3622, r: 0.35 },
    sz_schwarz: { c: 0x191716, r: 0.6 },
    sz_nadel: { c: 0x3f6140, r: 0.9, zwei: true },
    sz_nadelhell: { c: 0x587d4c, r: 0.9, zwei: true },
    sz_lila: { c: 0x8f74b8, r: 0.9, zwei: true },
    sz_thymian: { c: 0x6f8a56, r: 0.95, zwei: true },
    sz_pilz: { c: 0x8a5a34, r: 0.8 }, // v27-insel
    sz_pilzdunkel: { c: 0x6d4527, r: 0.8 },
    sz_auster: { c: 0xb3a798, r: 0.75 },
    sz_lamelle: { c: 0xeadfc8, r: 0.9 },
    sz_rotglas: { c: 0x5a120c, r: 0.25, glow: 0xff2d14, kraft: 1.0 },
    sz_licht: { c: 0xfff0cf, r: 0.3, glow: 0xffc874, kraft: 1.1 },
  };
  const sitzend = 'Kissen Decke Fell gemütlich Sitz';
  const DINGE = [
    {
      id: 'sz-tipi',
      name: 'Tipi für Kinder',
      text: 'Haselstangen, festes Leinen, drinnen Kissen und ein Teddy – und am Abend leuchtet innen eine Akkulampe.',
      kat: 'draussen',
      bau: 'sztipi',
      passt: [D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0, 0.95], farbe: 0xffb868, weite: 3.4, staerke: 0.9 }],
      such: 'Zelt Kinder Spielen Wigwam Höhle',
      preis: 85,
    },
    ...[
      ['', 'Bienenstock, drei Zargen', ['sz_mint', 'sz_weiss', 'sz_mint'], 3],
      ['-ocker', 'Bienenstock in Ocker', ['sz_ocker', 'sz_ocker', 'sz_weiss'], 3],
      ['-blau', 'Bienenstock, zwei Zargen', ['sz_blau', 'sz_weiss'], 2],
    ].map(([k, name, farben, n]) => ({
      id: 'sz-bienenstock' + k,
      name,
      text: 'Magazinbeute auf zwei Balken, das Flugloch nach Südosten; vor ihr zwei Meter frei lassen.',
      kat: 'draussen',
      bau: 'szbienen',
      par: { farben, n, s: k.length * 7 + 3 },
      passt: [D],
      such: 'Biene Imker Honig Beute Magazin',
      preis: 160,
    })),
    {
      id: 'sz-kraeuterspirale',
      name: 'Kräuterspirale',
      text: 'Trocken gesetzte Steine, oben Rosmarin und Thymian, unten Minze und eine Schale Wasser.',
      kat: 'pflanze',
      bau: 'szspirale',
      passt: [D],
      such: 'Kräuter Spirale Kräuterschnecke Thymian Rosmarin Steine',
      preis: 190,
    },
    {
      id: 'sz-fernrohr',
      name: 'Fernrohr auf Holzstativ',
      text: 'Zeigt Saturns Ringe und die Krater am Mondrand; nachts eine halbe Stunde auskühlen lassen.',
      kat: 'draussen',
      bau: 'szfernrohr',
      passt: [D, LB],
      such: 'Teleskop Sterne Mond Himmel Astronomie',
      preis: 320,
    },
    {
      id: 'sz-hackklotz',
      name: 'Hackklotz mit Axt',
      text: 'Ein Stück Eichenstamm, die Axt steckt darin, die Scheite liegen, wie sie gefallen sind.',
      kat: 'geraet',
      bau: 'szhackklotz',
      passt: [D],
      such: 'Holz hacken Spaltklotz Beil Scheite Brennholz',
      preis: 65,
    },
    {
      id: 'sz-gartenbank',
      name: 'Alte Gartenbank',
      text: 'Lärche, grau geworden, die Lehne leicht geschwungen: breit genug für zwei und ein Buch.',
      kat: 'sitzen',
      bau: 'szbank',
      passt: [D, G, LB],
      nutzen: [
        { art: 'sitzen', at: [-0.36, 0.03], eye: 1.19, yaw: 0 },
        { art: 'sitzen', at: [0.36, 0.03], eye: 1.19, yaw: 0 },
      ],
      such: 'Bank Sitzbank Holz Lehne Garten',
      preis: 220,
    },
    {
      id: 'sz-klotz',
      name: 'Holzklotz als Tisch',
      text: 'Ein Abschnitt vom Stamm, oben glatt – für ein Glas, ein Buch, eine Kerze.',
      kat: 'tisch',
      bau: 'szklotz',
      passt: [D, LB, G],
      such: 'Baumstumpf Hocker Beistelltisch Stamm',
      preis: 15,
    },
    {
      id: 'sz-schaffell',
      name: 'Schaffell',
      text: 'Warm von unten: über den Stuhl gelegt, sitzt man auch im Januar draußen.',
      kat: 'schlafen',
      bau: 'szfell',
      klein: true,
      passt: [D, LB],
      such: sitzend,
      preis: 65,
    },
    {
      id: 'sz-wolldecke',
      name: 'Wolldecke, gefaltet',
      text: 'Kariert, mit Fransen, groß genug für zwei.',
      kat: 'schlafen',
      bau: 'szdecke',
      klein: true,
      passt: [D, LB],
      such: sitzend,
      preis: 55,
    },
    ...[
      ['', 'Sitzkissen, salbeigrün', 'sz_salbei', 'altweiss', 1],
      ['-rost', 'Sitzkissen, rostrot', 'sz_rost', 'altweiss', 2],
      ['-leinen', 'Sitzkissen aus Leinen', 'leinen', 'sz_taube', 3],
    ].map(([k, name, m, p, s]) => ({
      id: 'sz-kissen' + k,
      name,
      text: 'Flaches Kissen mit Paspel und Bändern, das auf jeden Stuhl passt.',
      kat: 'schlafen',
      bau: 'szkissen',
      par: { m, p, s },
      klein: true,
      passt: [D, LB, G],
      such: sitzend,
      preis: 18,
    })),
    {
      id: 'sz-buch',
      name: 'Aufgeschlagenes Buch mit Brille',
      text: 'Umgedreht wird später – die Seite ist gerade gut.',
      kat: 'deko',
      bau: 'szbuch',
      klein: true,
      passt: [D, LB],
      such: 'Lesen Roman Brille',
      preis: 12,
    },
    {
      id: 'sz-wein',
      name: 'Wein und zwei Gläser',
      text: 'Eine Flasche Roter, zwei Gläser, eines schon angetrunken.',
      kat: 'deko',
      bau: 'szwein',
      klein: true,
      passt: [D, LB, G],
      such: 'Rotwein Flasche Glas Abend zu zweit',
      preis: 24,
    },
    {
      id: 'sz-fruehstueck',
      name: 'Frühstück für zwei',
      text: 'Brötchen im Körbchen, Butter, Kirschmarmelade, zwei Becher Kaffee.',
      kat: 'deko',
      bau: 'szfruehstueck',
      klein: true,
      passt: [D, LB, G],
      such: 'Kaffee Brötchen Marmelade Morgen',
      preis: 22,
    },
    {
      id: 'sz-wiesendecke',
      name: 'Decke im Gras mit zwei Kissen',
      text: 'Zum Hinlegen und Hochschauen: dicke Wolldecke, zwei Kissen, eine zweite Decke für später.',
      kat: 'schlafen',
      bau: 'szwiesendecke',
      passt: [D],
      nutzen: [
        { art: 'liegen', at: [-0.42, -0.4], eye: 0.32, yaw: 0 },
        { art: 'liegen', at: [0.4, -0.42], eye: 0.32, yaw: 0 },
      ],
      such: 'Decke Wiese liegen Sterne Kissen Picknick',
      preis: 90,
    },
    {
      id: 'sz-smoker',
      name: 'Smoker und Stockmeißel',
      text: 'Ein paar Züge kühler Rauch, und die Bienen bleiben sitzen.',
      kat: 'geraet',
      bau: 'szsmoker',
      klein: true,
      passt: [D, 'schuppen'],
      such: 'Imker Biene Rauch Honig Werkzeug',
      preis: 42,
    },
    {
      id: 'sz-kraeuterkorb',
      name: 'Erntekorb mit Kräutern',
      text: 'Frisch geschnitten: Minze, Salbei, Schnittlauch – und die Schere gleich dabei.',
      kat: 'deko',
      bau: 'szkorb',
      klein: true,
      passt: [D, LB, G],
      such: 'Kräuter Ernte Korb Schere',
      preis: 28,
    },
    {
      id: 'sz-brotzeit',
      name: 'Brotzeitbrett',
      text: 'Bauernbrot, Käse, Tomaten und ein Messer auf dem Stirnholzbrett.',
      kat: 'deko',
      bau: 'szbrotzeit',
      klein: true,
      passt: [D, LB, G],
      such: 'Brot Käse Brett Vesper Picknick',
      preis: 30,
    },
    {
      id: 'sz-wimpelkette',
      name: 'Wimpelkette an zwei Pfosten',
      text: 'Aus Stoffresten genäht – macht aus jedem Nachmittag ein Fest.',
      kat: 'deko',
      bau: 'szwimpel',
      passt: [D],
      such: 'Girlande Fest Geburtstag Fahnen',
      preis: 45,
    },
    {
      id: 'sz-sandspielzeug',
      name: 'Sandspielzeug',
      text: 'Eimer, Schaufel, Förmchen, ein Holzlaster – und die erste Burg.',
      kat: 'draussen',
      bau: 'szsand',
      passt: [D],
      such: 'Kinder Eimer Schaufel Förmchen Sandburg',
      preis: 25,
    },
    {
      id: 'sz-gitarre',
      name: 'Gitarre im Ständer',
      text: 'Fichtendecke, Hals aus Mahagoni, sechs Saiten – abends wieder mit ins Haus nehmen.',
      kat: 'deko',
      bau: 'szgitarre',
      passt: [D, LB],
      such: 'Musik Gitarre Lied Lagerfeuer',
      preis: 180,
    },
    {
      id: 'sz-notenstaender',
      name: 'Notenständer',
      text: 'Klappbar, mit zwei Blättern, die eine Klammer hält.',
      kat: 'deko',
      bau: 'sznoten',
      passt: [D, LB],
      such: 'Musik Noten Lied',
      preis: 25,
    },
    {
      id: 'sz-lichterbaum',
      name: 'Fichte im Korb mit Lichtern',
      text: 'Eine kleine Fichte mit Ballen, vierzig warme Punkte mit Batterie darin; im Frühling kommt sie in die Erde.',
      kat: 'licht',
      bau: 'szbaum',
      passt: [D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0, 0.9], farbe: 0xffc070, weite: 4.5, staerke: 1.2 }],
      such: 'Weihnachten Tannenbaum Winter Lichterkette Advent',
      preis: 60,
    },
    {
      id: 'sz-rotlicht',
      name: 'Rote Lampe für Sterngucker',
      text: 'Taschenlampe mit Batterie: Rotes Licht lässt die Augen im Dunkeln – die Milchstraße bleibt sichtbar.',
      kat: 'licht',
      bau: 'szrot',
      klein: true,
      passt: [D, LB],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0, 0.09], farbe: 0xff3a1c, weite: 2.2, staerke: 0.45 }],
      such: 'Astronomie Sterne Nacht rot',
      preis: 15,
    },
    {
      id: 'sz-hobelbank',
      name: 'Hobelbank',
      text: 'Buche, vorn die Zange, unten ein Ablagebrett; darauf Hobel, Klüpfel und lange Späne.',
      kat: 'geraet',
      bau: 'szhobelbank',
      passt: [D, 'schuppen'],
      such: 'Werkbank Schreiner Tischler Hobel Werkstatt',
      preis: 280,
    },
    {
      id: 'sz-bretterstapel',
      name: 'Bretterstapel mit Leisten',
      text: 'Luftig gestapelt, zwischen jeder Lage zwei Leisten – so trocknet Holz ein Jahr je Zentimeter.',
      kat: 'geraet',
      bau: 'szbretter',
      passt: [D, 'schuppen'],
      such: 'Holz Bretter trocknen Stapel',
      preis: 40,
    },
    // v27-insel: what a forest garden's shade is good for
    {
      id: 'sz-pilzstaemme',
      name: 'Stämme mit Pilzen',
      text: 'Buchenstämme, mit gekaufter Brut beimpft: Shiitake und Austernseitlinge, ab dem zweiten Herbst.',
      kat: 'draussen',
      bau: 'szpilze',
      passt: [D],
      such: 'Pilze Shiitake Austernseitling Pilzzucht Stamm Waldgarten Schatten',
      preis: 60,
    },
    {
      id: 'sz-totholz',
      name: 'Totholz',
      text: 'Ein alter Stamm, der liegen bleiben darf: Wildbienen und Käfer wohnen darin, Kröten darunter.',
      kat: 'draussen',
      bau: 'sztotholz',
      passt: [D],
      such: 'Totholz Baumstamm Käfer Wildbienen Insekten Kröte Waldgarten Baumstumpf',
      preis: 10,
    },
  ];
  // ---------------------------------------------------------------- helpers of this file ----------------------------------------------------------------
  // a clump of leaves standing on c: n blades of the form f in the radius r, longer in the middle, bent outwards
  function busch(K, m, f, c, r, h, n, R, o = {}) {
    const B = [];
    for (let i = 0; i < n; i++) {
      const t = sqrt((i + 0.5) / n),
        a = i * 2.39996 + R.r(-0.3, 0.3),
        q = r * t * 0.72,
        z = (o.dicht ?? 0) * h * R();
      B.push([
        c[0] + cos(a) * q,
        c[1] + sin(a) * q,
        c[2] + z * (1 - t * 0.6),
        90 - (a * 180) / PI + R.r(-25, 25),
        88 - (o.weit ?? 55) * t + R.r(-9, 9),
        h * (1 - 0.35 * t) * R.r(0.75, 1.1) * (o.g ?? 1),
        R.r(-20, 20),
      ]);
    }
    K.blatt(m, f, B);
  }
  // small heads on stalks: n of them over c
  function koepfe(K, m, c, r, h, n, g, R, stiel, seg = [4, 2]) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + R(),
        q = r * sqrt((i + 0.4) / n),
        z = c[2] + h * R.r(0.82, 1.08),
        p = [c[0] + cos(a) * q, c[1] + sin(a) * q, z];
      if (stiel)
        K.rund(stiel, [c[0] + cos(a) * q * 0.45, c[1] + sin(a) * q * 0.45, c[2]], p, 0.0016, { seg: 3, offen: true });
      K.kugel(m, p, g * R.r(0.8, 1.15), { seg, s: [1, 1, 0.9] });
    }
  }
  // a cloth of a stuff with one side only: turned, so that the side one sees is the right one
  const kehr = f => (u, v) => f(1 - u, v);
  const netz3 = (K, m, a, b, c, o) => K.netz(m, [...a, ...b, ...c], [0, 1, 2], Object.assign({ flach: true }, o));
  // a post of a string between two: weathered, a little crooked, a tuft of grass at its foot
  function pfosten(K, x, y, h, R) {
    const P = H.stamm(K, 'grau', [x, y, 0], [x + R.r(-0.03, 0.03), y + R.r(-0.03, 0.03), h], 0.047, 0.036, R, {
      krumm: 0.024,
      ende: 'stirn',
      enden: [1],
      ast: 0.07,
    });
    H.halme(K, 'halmgruen', [x, y, 0], 0.075, 12, 0.07, 0.17, R, { n0: 48, n1: 84 });
    return P;
  }

  const BAU = {
    // ================================================================ for children ================================================================
    // six hazel poles crossing under the top, cloth over five of the six sides, its two flaps tied back, a mat, cushions and a bear inside
    sztipi: K => {
      const R = GGDATEN.zufall(701),
        r = 0.79,
        zk = 1.74, // where the poles cross
        n = 6,
        W = [64, 4, 304, 244, 184, 124].map(rad), // the door is between the first and the last
        fuss = W.map((a, i) => [cos(a) * r * [1, 1.02, 0.97, 1.03, 0.98, 1][i], sin(a) * r, 0]),
        kopf = W.map((a, i) => [cos(a + PI + 0.35) * 0.045, sin(a + PI + 0.35) * 0.045, zk + 0.012 * i]);
      for (let i = 0; i < n; i++) {
        const l = R.r(1.16, 1.24),
          q = [0, 1, 2].map(k => fuss[i][k] + (kopf[i][k] - fuss[i][k]) * l);
        H.stamm(K, 'weide', fuss[i], q, 0.017, 0.0105, R, { krumm: 0.02, seg: 6, n: 7, ast: 0.09, oval: 0.08 });
      }
      for (let i = 0; i < 3; i++)
        K.ring('seil', [0, 0, zk + 0.01 + i * 0.012], 0.062 - i * 0.002, 0.0062, 'z', { seg: 18, rad: 5 });
      K.rohr(
        'seil',
        [
          [0.05, 0.03, zk + 0.01],
          [0.075, 0.05, zk - 0.08],
          [0.07, 0.055, zk - 0.2],
        ],
        0.005,
        { seg: 12, rad: 5 }
      );
      // the cloth: from pole to pole, drawn in a little between them, above it ends in a frayed rim
      const an = (i, v) =>
        [0, 1, 2].map(k => fuss[i][k] * 1.012 + (kopf[i][k] - fuss[i][k]) * v * 0.955 + (k === 2 ? 0.015 : 0));
      for (let i = 0; i < n - 1; i++) {
        const f = R() * 6;
        K.tuch(
          'sz_zelt',
          9,
          13,
          (u, v) => {
            const a = an(i, v),
              b = an(i + 1, v),
              s = sin(u * PI),
              p = [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u),
              ein = 0.075 * s * (1 - v * 0.8) + 0.012 * sin(u * 9 + f + v * 3) * (1 - v),
              l = Math.hypot(p[0], p[1]) || 1;
            return [p[0] - (p[0] / l) * ein, p[1] - (p[1] / l) * ein, p[2] + (v < 0.01 ? 0.012 * sin(u * 11 + f) : 0)];
          },
          { uv: [0.8, 1.7] }
        );
        // a border of triangles near the hem
        for (let j = 0; j < 5; j++) {
          const u0 = (j + 0.12) / 5,
            u1 = (j + 0.88) / 5,
            P = (u, v) => {
              const a = an(i, v),
                b = an(i + 1, v),
                s = sin(u * PI),
                p = [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u),
                ein = 0.075 * s * (1 - v * 0.8) - 0.006,
                l = Math.hypot(p[0], p[1]) || 1;
              return [p[0] - (p[0] / l) * ein, p[1] - (p[1] / l) * ein, p[2]];
            };
          netz3(K, ['sz_rost', 'sz_senf', 'sz_taube'][(i + j) % 3], P(u0, 0.12), P(u1, 0.12), P((u0 + u1) / 2, 0.23));
        }
      }
      // the flaps, folded back and tied to the poles of the door
      for (const [i, s] of [
        [0, 1],
        [5, -1],
      ])
        K.tuch(
          'sz_zelt',
          6,
          11,
          (u, v) => {
            const a = an(i, 0.03 + v * 0.93),
              w = 0.24 * (1 - v) * (0.55 + 0.45 * abs(v - 0.38) * 2) * u;
            return [
              a[0] + s * w * 0.75,
              a[1] + 0.035 * sin(u * PI) + 0.05 * u * (1 - v) + 0.012 * sin(v * 14 + u * 3),
              a[2] - 0.012 * u,
            ];
          },
          { uv: [0.3, 1.7] }
        );
      for (const [i, s] of [
        [0, 1],
        [5, -1],
      ]) {
        const a = an(i, 0.4);
        K.ring('sz_rost', [a[0] + s * 0.02, a[1] + 0.02, a[2]], 0.035, 0.006, 'z', { seg: 10, rad: 5, s: [1.6, 1] });
      }
      // a string of small lights down both poles of the door, a warm lamp under the top: at dusk the tent glows
      for (const [i, s] of [
        [0, 1],
        [5, -1],
      ]) {
        const L = [];
        for (let j = 0; j <= 8; j++) {
          const p = an(i, 0.86 - j * 0.093),
            q = [p[0] + s * 0.012 * (j % 2 ? 1 : -0.4), p[1] + 0.03, p[2] - 0.012 * (j % 2)];
          L.push(q);
          K.kugel('sz_licht', q, 0.0095, { gl: true, seg: [5, 3], s: [1, 1, 1.35] });
          if (K.hof) K.hof(q, 0.17, { stumm: true });
        }
        K.rohr('kordel', L, 0.0019, { seg: 16, rad: 4 });
      }
      if (K.lampe) K.lampe([0, -0.12, 0.95], { cd: 9, weite: 3.4, gr: 0.3, farbe: 0xffb868 });
      // inside: the mat, cushions, the bear
      K.dreh(
        'flicken',
        [0, -0.02, 0.004],
        [
          [0, 0.012],
          [0.6, 0.012],
          [0.63, 0.006],
          [0.63, 0],
        ],
        { seg: 24 }
      );
      H.kissen(K, 'sz_senf', [-0.26, -0.3, 0.018], 0.42, 0.4, 0.14, R, {
        paspel: 'altweiss',
        kipp: [['z', 20, [-0.26, -0.3, 0]]],
      });
      H.kissen(K, 'leinensalbei', [0.24, -0.34, 0.03], 0.4, 0.38, 0.13, R, {
        kipp: [
          ['x', 38, [0.24, -0.4, 0.02]],
          ['z', -16, [0.24, -0.34, 0]],
        ],
      });
      const t = [0.03, -0.02, 0.018];
      K.kugel('sz_teddy', [t[0], t[1], t[2] + 0.085], 0.078, { s: [1, 0.9, 1.1], seg: [10, 7] });
      K.kugel('sz_teddy', [t[0], t[1] + 0.012, t[2] + 0.215], 0.06, { s: [1.05, 0.95, 0.95], seg: [10, 7] });
      K.kugel('altweiss', [t[0], t[1] + 0.066, t[2] + 0.203], 0.024, { seg: [8, 6] });
      K.kugel('sz_schwarz', [t[0], t[1] + 0.087, t[2] + 0.209], 0.007, { seg: [6, 4] });
      for (const s of [-1, 1]) {
        K.kugel('sz_teddy', [t[0] + s * 0.048, t[1], t[2] + 0.262], 0.021, { s: [1, 0.6, 1], seg: [8, 6] });
        K.kugel('sz_schwarz', [t[0] + s * 0.021, t[1] + 0.063, t[2] + 0.228], 0.0058, { seg: [6, 4] });
        K.kugel('sz_teddy', [t[0] + s * 0.078, t[1] + 0.03, t[2] + 0.115], 0.026, { s: [1, 1, 1.9], seg: [8, 6] });
        K.kugel('sz_teddy', [t[0] + s * 0.05, t[1] + 0.085, t[2] + 0.028], 0.03, { s: [1, 1.7, 0.95], seg: [8, 6] });
      }
      for (const a of [30, 150, 210, 320])
        H.halme(K, 'halmgruen', [cos(rad(a)) * r * 1.03, sin(rad(a)) * r * 1.03, 0], 0.06, 7, 0.06, 0.13, R);
    },
    // a bucket, a spade, moulds, a wooden truck, a castle turned out of the bucket
    szsand: K => {
      const R = GGDATEN.zufall(733);
      const eimer = (m, c, k, o) =>
        K.dreh(
          m,
          c,
          [
            [0, 0],
            [0.058 * k, 0],
            [0.062 * k, 0.006],
            [0.086 * k, 0.15 * k],
            [0.092 * k, 0.15 * k],
            [0.092 * k, 0.157 * k],
            [0.083 * k, 0.157 * k],
            [0.058 * k, 0.01],
            [0, 0.01],
          ],
          Object.assign({ seg: 18 }, o)
        );
      eimer('rotlack', [-0.2, 0.06, 0], 1, {
        kipp: [
          ['x', 78, [-0.2, 0.06, 0.06]],
          ['z', 32, [-0.2, 0.06, 0]],
        ],
      });
      K.ring('blank', [-0.2, 0.08, 0.075], 0.088, 0.0022, 'x', {
        a0: 200,
        bogen: 170,
        seg: 14,
        rad: 4,
        kipp: [['z', 32, [-0.2, 0.06, 0]]],
      });
      // the castle: two turned-out buckets, a tower, a flag, damp sand round it
      K.dreh(
        'sand',
        [0.12, -0.05, 0],
        [
          [0, 0.024],
          [0.12, 0.02],
          [0.2, 0.004],
          [0.21, 0],
        ],
        { seg: 20 }
      );
      const burg = (x, y, k) =>
        K.dreh(
          'sand',
          [x, y, 0.012],
          [
            [0.09 * k, 0],
            [0.064 * k, 0.135 * k],
            [0.06 * k, 0.14 * k],
            [0, 0.141 * k],
          ],
          { seg: 14 }
        );
      burg(0.07, -0.09, 0.9);
      burg(0.2, -0.04, 0.72);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        K.box(
          'sand',
          0.07 + cos(a) * 0.048 - 0.009,
          0.07 + cos(a) * 0.048 + 0.009,
          -0.09 + sin(a) * 0.048 - 0.009,
          -0.09 + sin(a) * 0.048 + 0.009,
          0.136,
          0.158,
          { r: 0.003 }
        );
      }
      K.rund('holzzweig', [0.07, -0.09, 0.12], [0.074, -0.088, 0.27], 0.0025, { seg: 4 });
      netz3(K, 'sz_senf', [0.074, -0.088, 0.268], [0.074, -0.088, 0.22], [0.15, -0.075, 0.248]);
      // the spade
      K.rund('sz_honiglack', [-0.02, 0.2, 0.014], [0.17, 0.235, 0.02], 0.0085, { seg: 7 });
      K.platte(
        'gruenlack',
        [
          [-0.115, -0.03],
          [-0.1, -0.038],
          [-0.02, -0.034],
          [-0.005, -0.012],
          [-0.005, 0.012],
          [-0.02, 0.034],
          [-0.1, 0.038],
          [-0.115, 0.03],
        ].map(p => [p[0] - 0.01, p[1] + 0.195]),
        0.006,
        0.0095,
        { kipp: [['y', 4, [0, 0.2, 0.01]]] }
      );
      // moulds: a star, a fish-ish oval
      K.platte(
        'sz_senf',
        Array.from({ length: 10 }, (_, i) => [
          -0.29 + cos((i / 10) * TAU) * (i % 2 ? 0.02 : 0.043),
          -0.14 + sin((i / 10) * TAU) * (i % 2 ? 0.02 : 0.043),
        ]),
        0,
        0.028
      );
      K.dreh(
        'sz_blau',
        [-0.13, -0.19, 0],
        [
          [0, 0.03],
          [0.022, 0.03],
          [0.036, 0.02],
          [0.042, 0],
        ],
        { seg: 10, s: [1.5, 1] }
      );
      // the truck: a sawn block, a cab, four turned wheels
      const x = 0.24,
        y = 0.13,
        kp = [['z', -24, [x, y, 0]]];
      K.box('fichte', x - 0.1, x + 0.09, y - 0.042, y + 0.042, 0.03, 0.05, { r: 0.004, g: 'x', kipp: kp });
      K.box('sz_rost', x + 0.03, x + 0.09, y - 0.04, y + 0.04, 0.05, 0.105, { r: 0.008, kipp: kp });
      for (const [a, b, c, d] of [
        [-0.1, 0.025, -0.042, -0.034],
        [-0.1, 0.025, 0.034, 0.042],
        [-0.1, -0.092, -0.042, 0.042],
      ])
        K.box('fichte', x + a, x + b, y + c, y + d, 0.05, 0.08, { r: 0.002, kipp: kp });
      K.kugel('sand', [x - 0.036, y, 0.062], 0.05, { s: [1.05, 0.72, 0.5], seg: [10, 6], kipp: kp });
      for (const a of [-0.066, 0.056])
        for (const s of [-1, 1])
          K.rund('sz_nussbaum', [x + a, y + s * 0.046, 0.024], [x + a, y + s * 0.06, 0.024], 0.024, {
            seg: 14,
            kipp: kp,
          });
      for (let i = 0; i < 9; i++)
        K.fels('sand', [R.r(-0.3, 0.32), R.r(-0.2, 0.24), 0.004], R.r(0.006, 0.013), i + 3, { det: 0 });
    },
    // two posts and a cord with fifteen pennants, no two folded alike
    szwimpel: K => {
      const R = GGDATEN.zufall(751),
        w = 2.02,
        A = pfosten(K, -w, 0, 2.28, R),
        B = pfosten(K, w, 0.02, 2.22, R),
        a = H.plus(A(0.955), [0.045, 0, 0]),
        b = H.plus(B(0.96), [-0.045, 0, 0]),
        s = H.seil(a, b, 0.36, 0.52),
        pts = [];
      for (let i = 0; i <= 28; i++) pts.push(s(i / 28));
      K.rohr('seil', pts, 0.0042, { seg: 56, rad: 5 });
      const F = ['sz_rost', 'sz_zelt', 'sz_senf', 'sz_taube', 'sz_rosa', 'sz_salbei'];
      for (let i = 0; i < 15; i++) {
        const t = (i + 0.5) / 15,
          p = s(t - 0.023),
          q = s(t + 0.023),
          l = R.r(0.23, 0.27),
          y0 = R.r(-0.05, 0.07),
          m = [(p[0] + q[0]) / 2 + R.r(-0.015, 0.015), p[1] + y0, (p[2] + q[2]) / 2 - l];
        K.tuch(
          F[(i * 5 + floor(i / 3)) % F.length],
          4,
          6,
          (u, v) => {
            const o = [0, 1, 2].map(k => p[k] + (q[k] - p[k]) * u);
            return [0, 1, 2].map(k => o[k] + (m[k] - o[k]) * v + (k === 1 ? sin(v * PI) * 0.022 * sin(u * 5 + i) : 0));
          },
          { uv: [0.2, 0.26] }
        );
      }
      // the ends tied, a rest of cord hanging down
      for (const [p, k] of [
        [a, -1],
        [b, 1],
      ])
        K.rohr(
          'seil',
          [
            p,
            [p[0] + k * 0.05, p[1] + 0.045, p[2] - 0.01],
            [p[0] + k * 0.06, p[1] + 0.05, p[2] - 0.12],
            [p[0] + k * 0.055, p[1] + 0.055, p[2] - 0.24],
          ],
          0.0038,
          { seg: 16, rad: 5 }
        );
    },
    // ================================================================ useful ================================================================
    // a hive on two beams: floor with its flight board, boxes in worn paint, each a hair off the other, a tin lid under a stone, the bees at the slot
    szbienen: (K, par) => {
      const R = GGDATEN.zufall(par.s * 13 + 600),
        z0 = 0.3;
      for (const [x, y] of [
        [-0.22, -0.16],
        [0.21, -0.17],
        [-0.21, 0.17],
        [0.22, 0.16],
      ])
        H.brocken(K, 'stein_b', [x - 0.095, x + 0.095, y - 0.08, y + 0.08, 0, 0.215], R, { f: 0.2 });
      for (const y of [-0.165, 0.165])
        K.box('grau', -0.33 + R.r(-0.02, 0.02), 0.33 + R.r(-0.02, 0.02), y - 0.04, y + 0.04, 0.215, z0, {
          r: 0.005,
          g: 'x',
        });
      K.box('grau', -0.262, 0.262, -0.225, 0.225, z0, z0 + 0.055, { r: 0.004, g: 'x' });
      K.box('grau', -0.215, 0.215, 0.215, 0.35, z0 + 0.012, z0 + 0.03, {
        r: 0.003,
        g: 'x',
        kipp: [['x', -11, [0, 0.225, z0 + 0.03]]],
      });
      K.box('ritze', -0.16, 0.16, 0.2235, 0.2275, z0 + 0.034, z0 + 0.054);
      let z = z0 + 0.055;
      par.farben.forEach((m, i) => {
        const h = i === par.n - 1 && par.n === 3 ? 0.17 : 0.232,
          dx = R.r(-0.004, 0.004),
          dy = R.r(-0.004, 0.004),
          kipp = [['z', R.r(-0.7, 0.7), [0, 0, 0]]];
        K.box(m, -0.255 + dx, 0.255 + dx, -0.21 + dy, 0.21 + dy, z + 0.002, z + h, { r: 0.004, kipp });
        // finger joints at the front corners, a grip routed into three sides
        for (const s of [-1, 1])
          for (let j = 0; j < 4; j++) {
            const zz = z + 0.018 + j * ((h - 0.03) / 4);
            K.box(
              'esche',
              dx + s * 0.2445 - 0.0115,
              dx + s * 0.2445 + 0.0115,
              0.2095 + dy,
              0.2108 + dy,
              zz,
              zz + (h - 0.03) / 8,
              { kipp }
            );
          }
        K.box('ritze', dx - 0.055, dx + 0.055, 0.2098 + dy, 0.2106 + dy, z + h * 0.58, z + h * 0.58 + 0.024, { kipp });
        for (const s of [-1, 1])
          K.box(
            'ritze',
            dx + s * 0.2552 - 0.0006,
            dx + s * 0.2552 + 0.0006,
            -0.05,
            0.05,
            z + h * 0.58,
            z + h * 0.58 + 0.024,
            { kipp }
          );
        z += h;
      });
      K.box('zinkblech', -0.272, 0.272, -0.228, 0.228, z - 0.022, z + 0.034, {
        r: 0.004,
        kipp: [['z', 0.8, [0, 0, 0]]],
      });
      H.brocken(K, 'stein_a', [-0.1, 0.09, -0.08, 0.06, z + 0.034, z + 0.115], R, {
        f: 0.4,
        fase: 0.3,
        kipp: [['z', 24, [0, 0, 0]]],
      });
      // the bees: some at the slot and on the board, a few in the air before it
      for (let i = 0; i < 26; i++) {
        const luft = i > 15,
          p = luft
            ? [R.r(-0.24, 0.24), R.r(0.34, 0.62), z0 + R.r(0.03, 0.42)]
            : [R.r(-0.18, 0.18), R.r(0.24, 0.335), z0 + 0.034 - 0.01];
        K.kugel(i % 3 ? 'sz_biene' : 'sz_schwarz', p, 0.0062, {
          s: [0.75, 1.5, 0.8],
          seg: [5, 4],
          kipp: [['z', R.r(-60, 60), p]],
        });
      }
      H.halme(K, 'halmgruen', [-0.26, 0.24, 0], 0.09, 10, 0.08, 0.2, R);
      H.halme(K, 'halmgruen', [0.27, -0.2, 0], 0.08, 9, 0.08, 0.18, R);
    },
    // a dry wall winding up in one and three quarter turns, earth between, dry and sunny herbs on top, mint and a bowl of water at its foot
    szspirale: K => {
      const R = GGDATEN.zufall(811),
        T = 1.72 * TAU,
        w0 = rad(62), // where it begins (front right)
        rr = t => 0.9 - 0.7 * pow(t / T, 0.92),
        hh = t => 0.15 + 0.56 * pow(t / T, 0.9),
        P = (t, r, z) => [cos(w0 - t) * r - 0.12, sin(w0 - t) * r - 0.07, z];
      // one stone of the wall: bent with it, from the angle a to b, its faces a little uneven, its upper edges worn off
      // (zu: earth lies against its inner side and the next course on its top – those two sides are not made)
      const stein = (m, a, b, z, zo, dick, oben, zu) => {
        const n = b - a > 0.42 ? 2 : 1, // (a long one round a tight bend is bent in its middle)
          V = [],
          I = [],
          f = min(0.016, (zo - z) * 0.32),
          aus = R.r(-0.006, 0.011),
          ein = R.r(-0.006, 0.006),
          kante = 0.007;
        // rings of points: the foot, under the worn edge, the top
        for (const [h, e] of [
          [z, 0],
          [zo - f, 0],
          [zo, f * 0.85],
        ])
          for (const s of [1, -1])
            for (let k = 0; k <= n; k++) {
              const q = a + ((b - a) * (s > 0 ? k : n - k)) / n,
                am = (s > 0 ? k === 0 : k === n) ? e : (s > 0 ? k === n : k === 0) ? -e : 0,
                r0 = rr(q),
                r = r0 + s * (dick / 2 - e) + (s > 0 ? aus : ein) + R.r(-0.004, 0.004) - h * 0.03;
              V.push(
                ...P(
                  q + (am + (e ? 0 : R.r(-kante, kante) * 0.25)) / max(0.16, r0),
                  r,
                  h + (oben && h === zo ? R.r(-0.006, 0.006) : 0)
                )
              );
            }
        const M = 2 * (n + 1);
        for (let l = 0; l < 2; l++)
          for (let k = 0; k < M; k++) {
            if (zu && k > n && k < M - 1) continue;
            const p = l * M + k,
              q = l * M + ((k + 1) % M);
            I.push(p, p + M, q, q, p + M, q + M);
          }
        if (!zu) for (let k = 1; k + 1 < M; k++) I.push(2 * M, 2 * M + k + 1, 2 * M + k);
        if (m) K.netz(m, V, I, { flach: true });
      };
      const boden = u => hh(u) - 0.035; // how high the earth lies behind it
      // the wall, course by course: stone against stone, every joint over the middle of the stone below; each course begins further up the ramp
      const LAGE = [0, 0.088, 0.164, 0.252, 0.33, 0.416, 0.492, 0.578, 0.654, 0.735],
        FUGE = 0.0045;
      let fugen = [];
      for (let l = 0; l + 1 < LAGE.length; l++) {
        const z = LAGE[l],
          zo = LAGE[l + 1];
        // where the ramp has risen to this course
        let t0 = 0;
        while (t0 < T && hh(t0) < z + (zo - z) * 0.45) t0 += 0.01;
        if (t0 >= T - 0.05) break;
        const da = [];
        let t = t0;
        while (t < T - 0.02) {
          const r = max(0.17, rr(t));
          let b = min(R.r(0.13, 0.235), r * 0.95) / r;
          // (no joint over a joint)
          for (const q of fugen) if (abs(t + b - q) < 0.045 / r) b += (0.06 / r) * (t + b >= q ? 1 : -1);
          let e = t + b;
          if (T - e < 0.09 / r) e = T;
          const erster = t === t0 && l > 0,
            // the first stone of a course is a low one: a step half as high
            hoch = erster ? z + (zo - z) * 0.55 : zo + R.r(-0.003, 0.003),
            deck = hh((t + e) / 2) < zo + (LAGE[l + 2] ?? zo + 0.08) * 0.5 - zo * 0.5;
          const stoff = R() < 0.34 ? 'stein_b' : 'stein_a',
            dick = R.r(0.115, 0.14) + (deck ? 0.012 : 0),
            zu = !deck && boden(t) > zo + 0.008;
          // (the inner turn's foot stands in the earth of the outer one, earth on both sides: nobody sees those stones, they are not made)
          const drin = zu && t >= TAU && boden(t - TAU) > zo + 0.02;
          stein(
            drin ? null : stoff,
            t + FUGE / r / 2,
            e - FUGE / r / 2,
            z + (l ? 0.002 : 0),
            hoch - 0.002,
            dick,
            deck,
            zu
          );
          da.push(t, e);
          t = e;
        }
        fugen = da;
      }
      // two stones across where the ramp begins: they hold its earth
      {
        const ri = rr(TAU) + 0.066,
          ra = rr(0) - 0.062,
          m = ri + (ra - ri) * 0.46,
          w = (w0 * 180) / PI;
        for (const [r0, r1, h, st] of [
          [ri, m - 0.003, 0.118, 'stein_a'],
          [m + 0.003, ra, 0.106, 'stein_b'],
        ]) {
          const c = P(0.075, (r0 + r1) / 2, 0),
            l = (r1 - r0) / 2;
          H.brocken(K, st, [c[0] - l, c[0] + l, c[1] - 0.055, c[1] + 0.055, 0, h], R, {
            f: 0.14,
            eben: true,
            kipp: [['z', w - 4.3, [c[0], c[1], 0]]],
          });
        }
      }
      // the earth: a ramp from wall to wall, and what one sees of it through the joints
      H.flaeche(
        K,
        'erde',
        48,
        1,
        (u, v) => {
          const q = u * T,
            unten = q < TAU ? 0 : boden(q - TAU) - 0.03;
          return P(q, rr(q) - 0.042, unten + (boden(q) - unten) * v);
        },
        { um: true }
      );
      H.flaeche(
        K,
        'erde',
        48,
        3,
        (u, v) => {
          const q = u * T,
            ra = rr(q) - 0.04,
            ri = q + TAU < T ? rr(q + TAU) + 0.03 : 0.02;
          return P(q, ra + (ri - ra) * v, boden(q) + 0.018 * sin(v * PI) + 0.006 * sin(u * 60 + v * 5));
        },
        { um: true, uv: [5, 0.4] }
      );
      // what grows there: [share of the way, kind]
      const ort = (s, v = 0.5) => {
        const q = s * T,
          ra = rr(q) - 0.06,
          ri = q + TAU < T ? rr(q + TAU) + 0.07 : 0.05;
        return P(q, ra + (ri - ra) * v, boden(q) + 0.01);
      };
      const A = {
        minze: c => (
          busch(K, 'blattdunkel', 'klein', c, 0.18, 0.082, 44, R, { dicht: 2.0, weit: 70 }),
          busch(K, 'blatt', 'klein', c, 0.15, 0.078, 24, R, { dicht: 2.5, weit: 58 })
        ),
        petersilie: c => busch(K, 'blatthell', 'drei', c, 0.15, 0.08, 30, R, { dicht: 1.8, weit: 66 }),
        schnittlauch: c => (
          busch(K, 'halmgruen', 'halm', c, 0.09, 0.3, 54, R, { weit: 26 }),
          koepfe(K, 'sz_lila', c, 0.1, 0.3, 8, 0.015, R, 'stiel', [5, 3])
        ),
        salbei: c => (
          busch(K, 'blattgrau', 'klein', c, 0.19, 0.105, 54, R, { dicht: 1.6, weit: 62 }),
          koepfe(K, 'sz_lila', c, 0.12, 0.3, 8, 0.009, R, 'stiel')
        ),
        thymian: c => (
          busch(K, 'sz_thymian', 'klein', c, 0.18, 0.038, 70, R, { dicht: 1.6, weit: 74 }),
          koepfe(K, 'sz_rosa', c, 0.16, 0.066, 16, 0.0075, R)
        ),
        rosmarin: c => (
          busch(K, 'sz_nadel', 'nadel', c, 0.12, 0.12, 120, R, { dicht: 2.9, weit: 60 }),
          busch(K, 'sz_nadelhell', 'nadel', c, 0.08, 0.12, 34, R, { dicht: 3.2, weit: 40 })
        ),
        ringel: c => (
          busch(K, 'blatthell', 'klein', c, 0.12, 0.09, 22, R, { dicht: 1.2, weit: 66 }),
          K.blatt(
            'sz_ocker',
            'strahl',
            [0, 1, 2, 3].map(i => [
              c[0] + cos(i * 1.7) * 0.075,
              c[1] + sin(i * 1.7) * 0.075,
              c[2] + 0.17 + i * 0.012,
              i * 97,
              R.r(58, 84),
              0.031,
              0,
            ])
          )
        ),
        lavendel: c => {
          busch(K, 'blattgrau', 'halm', c, 0.12, 0.24, 50, R, { weit: 40, g: 1 });
          for (let i = 0; i < 15; i++) {
            const a = i * 2.4,
              q = 0.15 * sqrt((i + 0.5) / 15),
              z = c[2] + R.r(0.3, 0.38),
              p = [c[0] + cos(a) * q, c[1] + sin(a) * q, z];
            K.rund('stiel', [c[0] + cos(a) * q * 0.4, c[1] + sin(a) * q * 0.4, c[2]], p, 0.0014, {
              seg: 3,
              offen: true,
            });
            K.kugel('sz_lila', p, 0.0085, { s: [1, 1, 3.6], seg: [4, 3] });
          }
        },
      };
      // from the wet foot to the dry top; what creeps sits near the edge and hangs over the stones
      for (const [s, a, v = 0.5] of [
        [0.045, 'minze'],
        [0.105, 'schnittlauch', 0.35],
        [0.15, 'petersilie', 0.7],
        [0.2, 'minze', 0.3],
        [0.255, 'ringel', 0.6],
        [0.305, 'schnittlauch', 0.35],
        [0.35, 'petersilie', 0.62],
        [0.405, 'salbei', 0.4],
        [0.455, 'thymian', 0.08],
        [0.5, 'ringel', 0.6],
        [0.55, 'schnittlauch', 0.4],
        [0.6, 'salbei', 0.55],
        [0.65, 'thymian', 0.1],
        [0.7, 'lavendel', 0.5],
        [0.76, 'thymian', 0.2],
        [0.82, 'salbei', 0.5],
        [0.885, 'thymian', 0.25],
        [0.965, 'rosmarin', 0.6],
      ])
        A[a](ort(s, v));
      for (const [s, v] of [
        [0.02, 0.75],
        [0.075, 0.6],
        [0.125, 0.15],
        [0.175, 0.55],
        [0.23, 0.2],
        [0.285, 0.72],
        [0.33, 0.25],
        [0.43, 0.7],
      ]) {
        const c = ort(s, v);
        busch(K, 'blatt', 'klein', c, 0.12, 0.05, 20, R, { dicht: 0.5, weit: 78 });
        if (s < 0.24)
          K.blatt(
            'altweiss',
            'stern',
            [0, 1, 2].map(i => [
              c[0] + cos(i * 2.1) * 0.06,
              c[1] + sin(i * 2.1) * 0.06,
              c[2] + 0.055,
              i * 50,
              84,
              0.012,
              0,
            ])
          );
      }
      // moss in the joints, a bowl of water where it begins
      const w = P(-0.32, 0.8, 0);
      K.dreh(
        'basalt',
        [w[0], w[1], 0],
        [
          [0, 0],
          [0.1, 0],
          [0.15, 0.03],
          [0.165, 0.075],
          [0.15, 0.078],
          [0.135, 0.05],
          [0, 0.04],
        ],
        { seg: 16 }
      );
      K.scheibe('nass', [w[0], w[1], 0.066], 0.146, 'z', { seg: 16 });
      for (let i = 0; i < 7; i++) {
        const q = R() * T * 0.8;
        H.halme(K, 'halmgruen', P(q, rr(q) + 0.09, 0), 0.05, 7, 0.05, 0.12, R);
      }
    },
    // a length of trunk, its rings, cracks from the middle, the axe stuck in it, split wood as it fell, chips
    szhackklotz: K => {
      const R = GGDATEN.zufall(853),
        c = [-0.12, 0.02],
        h = 0.43;
      H.stamm(K, 'rinde', [c[0], c[1], 0], [c[0], c[1], h], 0.255, 0.238, R, {
        krumm: 0,
        seg: 20,
        n: 3,
        ende: 'stirn',
        enden: [1],
        ast: 0.03,
        oval: 0.04,
      });
      for (let i = 0; i < 4; i++)
        K.box('ritze', c[0] + 0.012, c[0] + R.r(0.1, 0.19), c[1] - 0.0018, c[1] + 0.0018, h - 0.004, h + 0.0012, {
          kipp: [['z', i * 87 + R.r(0, 40), [c[0], c[1], 0]]],
        });
      // the axe, stuck in the wood by its edge: a wedge that flares downwards, the long handle rising from its eye
      const a = [c[0] + 0.02, c[1] - 0.015],
        kp = [
          ['y', -29, [a[0], a[1], h]],
          ['z', 34, [a[0], a[1], 0]],
        ],
        axt = [
          [-0.029, 0.0135, 0.148],
          [0.03, 0.0135, 0.148],
          [-0.027, 0.0125, 0.075],
          [0.031, 0.0125, 0.075],
          [-0.056, 0.0012, -0.042],
          [0.068, 0.0012, -0.042],
        ],
        V = [...axt.map(q => [q[0], q[1], q[2]]), ...axt.map(q => [q[0], -q[1], q[2]])];
      K.netz(
        'stahl',
        V.flatMap(q => [a[0] + q[0], a[1] + q[1], h + q[2]]),
        [
          0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 6, 8, 7, 7, 8, 9, 8, 10, 9, 9, 10, 11, 0, 6, 1, 1, 6, 7, 4, 5, 10, 5, 11,
          10, 0, 2, 6, 2, 8, 6, 2, 4, 8, 4, 10, 8, 1, 7, 3, 3, 7, 9, 3, 9, 5, 5, 9, 11,
        ],
        { flach: true, kipp: kp }
      );
      K.box('blank', a[0] - 0.05, a[0] + 0.062, a[1] - 0.0034, a[1] + 0.0034, h - 0.03, h - 0.002, { kipp: kp });
      K.rohr(
        'esche',
        [
          [a[0] - 0.036, a[1], h + 0.112],
          [a[0] + 0.1, a[1], h + 0.107],
          [a[0] + 0.3, a[1], h + 0.126],
          [a[0] + 0.5, a[1], h + 0.12],
          [a[0] + 0.63, a[1], h + 0.096],
          [a[0] + 0.665, a[1], h + 0.076],
        ],
        0.0158,
        { seg: 22, rad: 8, kipp: kp }
      );
      // split logs round it, one leaning
      for (const [x, y, w, r, l, z] of [
        [0.36, 0.23, 20, 0.075, 0.33, 0.05],
        [0.34, 0.36, 48, 0.07, 0.34, 0.046],
        [0.44, 0.1, -35, 0.068, 0.32, 0.045],
        [-0.05, 0.42, 95, 0.072, 0.33, 0.05],
        [0.38, 0.28, 60, 0.062, 0.31, 0.135],
        [-0.44, 0.3, -20, 0.07, 0.32, 0.048],
      ])
        H.scheit(K, [x, y, z], [cos(rad(w)), sin(rad(w)), R.r(-0.05, 0.05)], r, l, R, { auf: R.r(1.4, 2.4) });
      const B = [];
      for (let i = 0; i < 46; i++) {
        const w = R() * TAU,
          q = R.r(0.24, 0.55);
        B.push([
          c[0] + cos(w) * q + 0.08,
          c[1] + sin(w) * q * 0.85 + 0.05,
          0.006,
          R.r(0, 360),
          R.r(-6, 16),
          R.r(0.02, 0.055),
          R.r(-40, 40),
        ]);
      }
      K.blatt('span', 'lanze', B);
    },
    // a bench of grey larch: two frames with arms, five slats to sit on, upright ones in the back under a rail that rises to its middle
    szbank: K => {
      const m = 'grau',
        b = 0.76;
      const kp = [['x', 11, [0, -0.2, 0.42]]];
      for (const s of [-1, 1]) {
        const x = s * b;
        K.box(m, x - 0.029, x + 0.029, 0.2, 0.258, 0, 0.625, { r: 0.006, g: 'z' });
        K.stab(m, [x, -0.265, 0], [x, -0.215, 0.43], 0.058, 0.058, { u: [1, 0, 0], r: 0.006 });
        K.box(m, x - 0.027, x + 0.027, -0.23, -0.176, 0.4, 0.86, { r: 0.006, g: 'z', kipp: kp });
        K.box(m, x - 0.022, x + 0.022, -0.21, 0.21, 0.345, 0.41, { r: 0.004, g: 'y' });
        K.box(m, x - 0.018, x + 0.018, -0.23, 0.22, 0.135, 0.185, { r: 0.004, g: 'y' });
        // the arm: a board, wider in front, its end rounded
        K.platte(
          m,
          [
            [x - 0.03, -0.27],
            [x + 0.03, -0.27],
            [x + 0.043, 0.18],
            [x + 0.04, 0.272],
            [x + 0.02, 0.292],
            [x - 0.02, 0.292],
            [x - 0.04, 0.272],
            [x - 0.043, 0.18],
          ],
          0.625,
          0.652
        );
      }
      K.box(m, -b, b, 0.205, 0.243, 0.34, 0.408, { r: 0.004, g: 'x' });
      K.box(m, -b, b, -0.222, -0.19, 0.34, 0.408, { r: 0.004, g: 'x' });
      K.box(m, -b, b, -0.03, 0.002, 0.14, 0.18, { r: 0.004, g: 'x' });
      for (let i = 0; i < 6; i++) {
        const y = -0.172 + i * 0.0815;
        K.box(
          m,
          -b - 0.022,
          b + 0.022,
          y - 0.035,
          y + 0.035,
          0.41 - [0, 0.004, 0.007, 0.008, 0.005, 0][i],
          0.431 - [0, 0.004, 0.007, 0.008, 0.005, 0][i],
          { r: 0.005, g: 'x' }
        );
      }
      // the back
      const bogen = x => 0.862 + 0.062 * (1 - pow(x / b, 2));
      K.box(m, -b, b, -0.222, -0.186, 0.485, 0.535, { r: 0.004, g: 'x', kipp: kp });
      const oben = [],
        unten = [];
      for (let i = 0; i <= 14; i++) {
        const x = -b - 0.03 + (i / 14) * (2 * b + 0.06);
        oben.push([x, bogen(x)]);
        unten.unshift([x, bogen(x) - 0.066]);
      }
      K.prisma(m, 'y', -0.226, -0.182, [...oben, ...unten], { kipp: kp });
      for (let i = 0; i < 13; i++) {
        const x = -0.66 + i * 0.11;
        K.box(m, x - 0.021, x + 0.021, -0.212, -0.196, 0.53, bogen(x) - 0.06, { r: 0.003, g: 'z', kipp: kp });
      }
      const R = GGDATEN.zufall(887);
      for (const s of [-1, 1]) H.halme(K, 'halmgruen', [s * b, 0.23, 0], 0.05, 7, 0.05, 0.13, R);
    },
    szklotz: K => {
      const R = GGDATEN.zufall(877);
      H.stamm(K, 'rinde', [0, 0, 0], [0.006, -0.004, 0.455], 0.205, 0.19, R, {
        krumm: 0,
        seg: 18,
        n: 4,
        ende: 'stirn',
        enden: [1],
        ast: 0.06,
        oval: 0.05,
      });
      for (let i = 0; i < 2; i++)
        K.box('ritze', 0.01, R.r(0.09, 0.16), -0.0014, 0.0014, 0.4535, 0.4562, {
          kipp: [['z', 40 + i * 150, [0, 0, 0]]],
        });
      H.halme(K, 'halmgruen', [-0.17, 0.1, 0], 0.05, 8, 0.05, 0.12, R);
    },
    // v27-insel: logs of beech leaning from both sides on a cross piece between two stakes, shiitake on some, oyster mushrooms in tiers on the others
    szpilze: K => {
      const R = GGDATEN.zufall(941);
      for (const x of [-0.52, 0.54])
        H.stamm(K, 'rinde', [x, 0.02, 0], [x + R.r(-0.02, 0.02), 0, 0.62], 0.034, 0.027, R, {
          krumm: 0.012,
          seg: 7,
          n: 2,
          ende: 'stirn',
          enden: [1],
        });
      H.stamm(K, 'rinde', [-0.68, 0, 0.605], [0.7, 0.012, 0.605], 0.042, 0.035, R, {
        krumm: 0.018,
        seg: 7,
        n: 3,
        ende: 'stirn',
      });
      const pilz = (c, d, r, hut) => {
        const q = [c[0] + d[0] * (r * 0.9), c[1] + d[1] * (r * 0.9), c[2] + 0.012];
        K.kugel(hut, q, r, { s: [1, 1, 0.52], seg: [8, 4] });
        K.kugel('sz_lamelle', [q[0] + d[0] * 0.001, q[1] + d[1] * 0.001, q[2] - r * 0.13], r * 0.9, {
          s: [1, 1, 0.42],
          seg: [6, 3],
        });
      };
      for (const [i, [x, s]] of [
        [-0.43, 1],
        [-0.27, -1],
        [-0.13, 1],
        [0.05, -1],
        [0.17, 1],
        [0.34, -1],
        [0.44, 1],
      ].entries()) {
        const r = R.r(0.055, 0.078),
          M = H.stamm(
            K,
            'rinde',
            [x + R.r(-0.03, 0.03), s * R.r(0.36, 0.44), 0.022],
            [x + R.r(-0.05, 0.05), -s * R.r(0.03, 0.07), R.r(0.78, 0.92)],
            r,
            r * 0.93,
            R,
            { seg: 10, n: 3, krumm: 0.012, ende: 'stirn', enden: [1], ast: 0.05 }
          ),
          auster = i % 3 === 2;
        // out of the side that looks outwards, a little to the left and right of it
        if (auster)
          for (const [t0, a0] of [
            [0.34, -0.3],
            [0.66, 0.4],
          ])
            for (let k = 0; k < 4; k++) {
              const a = a0 + (k - 1.5) * 0.32 + R.r(-0.08, 0.08),
                c = M(min(0.95, t0 + (k % 2) * 0.05 + R.r(0, 0.03))),
                d = [sin(a), s * cos(a)],
                g = R.r(0.028, 0.045),
                q = [c[0] + d[0] * (r + g * 0.45), c[1] + d[1] * (r + g * 0.45), c[2]];
              K.kugel('sz_auster', q, g, { s: [1.05, 1.05, 0.34], seg: [8, 4] });
              K.kugel('sz_lamelle', [q[0], q[1], q[2] - g * 0.12], g * 0.88, { s: [1, 1, 0.26], seg: [7, 3] });
            }
        else
          for (let k = 0; k < (s > 0 ? 5 : 2); k++) {
            const a = R.r(-1.05, 1.05),
              c = M(0.18 + (k + R.r(0.1, 0.8)) * (s > 0 ? 0.15 : 0.34)),
              d = [sin(a), s * cos(a)];
            pilz([c[0] + d[0] * r, c[1] + d[1] * r, c[2]], d, R.r(0.022, 0.04), k % 3 ? 'sz_pilz' : 'sz_pilzdunkel');
          }
      }
      H.halme(K, 'halmgruen', [-0.35, 0.44, 0], 0.09, 9, 0.05, 0.14, R);
      H.halme(K, 'halmgruen', [0.36, -0.4, 0], 0.07, 7, 0.05, 0.12, R);
    },
    // an old trunk on the ground and what is left of the one it broke from: moss on its back, brackets of fungus, the round doors of wild bees and beetles
    sztotholz: K => {
      const R = GGDATEN.zufall(953),
        M = H.stamm(K, 'rinde', [-0.86, 0.1, 0.16], [0.62, -0.12, 0.16], 0.175, 0.145, R, {
          krumm: 0.05,
          seg: 15,
          n: 8,
          ende: 'stirn',
          ast: 0.1,
          oval: 0.08,
        }),
        S = H.stamm(K, 'rinde', [0.68, 0.24, 0], [0.71, 0.23, 0.55], 0.15, 0.12, R, {
          krumm: 0.015,
          seg: 14,
          n: 4,
          ende: 'stirn',
          enden: [1],
          ast: 0.12,
          oval: 0.09,
        });
      // a bough that still leans on it
      H.stamm(K, 'rinde', [-0.52, 0.44, 0.03], [0.04, -0.22, 0.56], 0.038, 0.02, R, {
        krumm: 0.04,
        seg: 7,
        n: 4,
        ende: 'stirn',
        enden: [1],
      });
      for (let i = 0; i < 34; i++) {
        const c = M(R.r(0.05, 0.95)),
          a = R.r(-0.75, 0.9);
        K.kugel('moos', [c[0] + R.r(-0.02, 0.02), c[1] + sin(a) * 0.145, c[2] + cos(a) * 0.145], R.r(0.022, 0.05), {
          s: [1.5, 1, 0.5],
          seg: [6, 4],
        });
      }
      // brackets on the stump, one above the other
      for (const [a, z, r] of [
        [0.5, 0.2, 0.062],
        [0.25, 0.29, 0.052],
        [0.75, 0.36, 0.044],
        [2.3, 0.24, 0.05],
      ]) {
        const c = S(z / 0.55),
          q = [c[0] + sin(a) * 0.135, c[1] + cos(a) * 0.135, z];
        K.kugel('sz_pilzdunkel', q, r, { s: [1, 1, 0.34], seg: [10, 5] });
        K.kugel('sz_lamelle', [q[0], q[1], z - r * 0.12], r * 0.93, { s: [1, 1, 0.26], seg: [9, 4] });
      }
      // holes: beetles went out, wild bees moved in
      for (let i = 0; i < 13; i++) {
        const c = S(R.r(0.25, 0.92)),
          a = R.r(-1.2, 1.6),
          q = [c[0] + sin(a) * 0.131, c[1] + cos(a) * 0.131, c[2]];
        K.kugel('sz_schwarz', q, R.r(0.005, 0.009), { s: [1, 1, 1], seg: [6, 4] });
      }
      H.halme(K, 'halmgruen', [-0.7, 0.3, 0], 0.12, 12, 0.07, 0.2, R);
      H.halme(K, 'halmgruen', [0.45, -0.28, 0], 0.1, 9, 0.06, 0.17, R);
      H.halme(K, 'halmgruen', [0.9, 0.3, 0], 0.08, 8, 0.06, 0.18, R);
    },
    // beech on four legs, the vice in front, a shelf below; on it a plane, a mallet, a rule and long shavings
    szhobelbank: K => {
      const R = GGDATEN.zufall(907),
        z = 0.86;
      K.box('eiche', -0.76, 0.76, -0.12, 0.25, z - 0.055, z, { r: 0.004, g: 'x' });
      K.box('eiche', -0.76, 0.76, -0.27, -0.125, z - 0.055, z - 0.035, { g: 'x' });
      K.box('eiche', -0.76, 0.76, -0.295, -0.27, z - 0.055, z + 0.002, { r: 0.003, g: 'x' });
      for (const x of [-0.55, 0.5])
        for (const y of [-0.2, 0.16])
          K.box('fichte', x - 0.04, x + 0.04, y - 0.035, y + 0.035, 0, z - 0.055, { r: 0.004, g: 'z' });
      for (const x of [-0.55, 0.5])
        for (const zz of [0.12, z - 0.16])
          K.box('fichte', x - 0.022, x + 0.022, -0.17, 0.13, zz, zz + 0.07, { g: 'y' });
      for (const y of [-0.2, 0.16]) K.box('fichte', -0.52, 0.47, y - 0.018, y + 0.018, 0.2, 0.28, { r: 0.003, g: 'x' });
      for (let i = 0; i < 3; i++)
        K.box('fichte', -0.6 + R.r(-0.01, 0.01), 0.56, -0.17 + i * 0.105, -0.075 + i * 0.105, 0.28, 0.3, {
          r: 0.003,
          g: 'x',
        });
      // the vice
      K.box('eiche', -0.74, -0.4, 0.29, 0.345, z - 0.15, z, { r: 0.006, g: 'x' });
      K.rund('blank', [-0.57, 0.2, z - 0.085], [-0.57, 0.4, z - 0.085], 0.013, { seg: 10 });
      K.rund('eiche', [-0.57, 0.345, z - 0.085], [-0.57, 0.4, z - 0.085], 0.026, { seg: 12 });
      K.rund('esche', [-0.665, 0.378, z - 0.12], [-0.475, 0.378, z - 0.05], 0.0085, { seg: 8 });
      for (let i = 0; i < 6; i++)
        K.box('ritze', -0.3 + i * 0.16, -0.275 + i * 0.16, 0.19, 0.215, z - 0.002, z + 0.0006);
      // the plane and what it has cut
      const kp = [['z', 12, [0.08, 0.08, 0]]];
      K.box('sz_honiglack', -0.05, 0.19, 0.05, 0.11, z, z + 0.055, { r: 0.006, g: 'x', kipp: kp });
      K.rohr(
        'sz_honiglack',
        [
          [-0.03, 0.08, z + 0.05],
          [-0.045, 0.08, z + 0.09],
          [-0.025, 0.08, z + 0.115],
        ],
        0.0125,
        { seg: 10, rad: 7, kipp: kp }
      );
      K.kugel('sz_nussbaum', [0.155, 0.08, z + 0.072], 0.017, { seg: [8, 6], kipp: kp });
      K.box('blank', 0.045, 0.052, 0.058, 0.102, z + 0.02, z + 0.115, {
        kipp: [['y', 40, [0.05, 0.08, z + 0.03]], ...kp],
      });
      const locke = (x, y, zz, r, n, w, b) =>
        K.tuch(
          'span',
          4,
          n * 9,
          (u, v) => {
            const a = v * n * TAU,
              q = r * (0.6 + 0.4 * v);
            return [
              x + cos(rad(w)) * (u - 0.5) * b + sin(rad(w)) * cos(a) * q,
              y + sin(rad(w)) * (u - 0.5) * b - cos(rad(w)) * cos(a) * q,
              zz + r + sin(a) * q * 0.95,
            ];
          },
          { uv: [0.04, 0.4] }
        );
      for (const [x, y, r, n, w, zz] of [
        [0.3, 0.12, 0.019, 2, 20, z],
        [0.36, 0.02, 0.016, 2, 70, z],
        [0.27, 0.0, 0.021, 3, -30, z],
        [0.42, 0.14, 0.014, 2, 110, z],
        [0.2, 0.36, 0.02, 2, 40, 0],
        [0.34, 0.42, 0.024, 3, -10, 0],
        [0.05, 0.4, 0.018, 2, 80, 0],
        [-0.1, 0.34, 0.021, 2, 130, 0],
        [0.46, 0.33, 0.017, 2, 0, 0],
      ])
        locke(x, y, zz, r, n, w, 0.036);
      K.box('eiche', 0.5, 0.6, -0.02, 0.05, z, z + 0.06, { r: 0.006, g: 'x', kipp: [['z', -32, [0.55, 0, 0]]] });
      K.rund('esche', [0.55, 0.015, z + 0.03], [0.34, -0.1, z + 0.02], 0.0125, { seg: 8 });
      K.box('messing', -0.34, 0.0, -0.05, -0.028, z, z + 0.003, { kipp: [['z', -6, [-0.2, -0.04, 0]]] });
      K.rund('sz_rost', [-0.2, 0.02, z + 0.004], [-0.06, 0.035, z + 0.004], 0.0036, { seg: 6 });
      // boards on the shelf below
      for (let i = 0; i < 3; i++)
        K.box(
          ['laerche', 'fichte', 'laerche'][i],
          -0.4 + i * 0.03,
          0.3 - i * 0.05,
          -0.12,
          0.02 + i * 0.012,
          0.3 + i * 0.024,
          0.322 + i * 0.024,
          { r: 0.002, g: 'x', kipp: [['z', i * 2 - 2, [0, 0, 0]]] }
        );
    },
    // boards in four layers with battens between, no two of one length
    szbretter: K => {
      const R = GGDATEN.zufall(929);
      for (const x of [-0.52, 0.5]) K.box('grau', x - 0.05, x + 0.05, -0.26, 0.26, 0, 0.09, { r: 0.006, g: 'y' });
      let z = 0.09;
      for (let i = 0; i < 5; i++) {
        let y = -0.25;
        while (y < 0.2) {
          const b = R.r(0.12, 0.19);
          K.box(
            ['laerche', 'fichte', 'grau', 'fichte'][floor(R() * 4)],
            -0.78 + R.r(-0.05, 0.04),
            0.76 + R.r(-0.06, 0.05),
            y,
            min(0.27, y + b - 0.008),
            z,
            z + 0.026,
            { r: 0.002, g: 'x' }
          );
          y += b;
        }
        z += 0.026;
        if (i < 4)
          for (const x of [-0.52, 0.0, 0.5])
            K.box('fichte', x - 0.012 + R.r(-0.012, 0.012), x + 0.012, -0.27, 0.27, z, z + 0.02, { g: 'y' });
        z += i < 4 ? 0.02 : 0;
      }
      for (const [x, y] of [
        [-0.3, -0.05],
        [0.35, 0.05],
      ])
        H.brocken(K, 'stein_b', [x - 0.08, x + 0.08, y - 0.07, y + 0.07, z, z + 0.075], R, { f: 0.35, fase: 0.28 });
    },
    // ================================================================ soft things ================================================================
    // a hide: broad with four rounded corners where the legs were, wool in tufts, its rim shaggy
    szfell: K => {
      const R = GGDATEN.zufall(941),
        f = R() * 6,
        rand = a => (0.255 + 0.035 * cos(2 * a) + 0.04 * cos(4 * a) + 0.012 * sin(5 * a + f)) * (1 + 0.02 * sin(9 * a)),
        P = (a, t, oben) => {
          const r = rand(a) * t,
            z = oben
              ? 0.012 + 0.034 * pow(max(0, 1 - pow(t, 4)), 0.6) * (1 + 0.22 * sin(r * 46 + a * 3) * sin(a * 7 + f))
              : 0;
          return [cos(a) * r * 1.03, sin(a) * r * 0.94, z];
        },
        T = [0.001, 0.2, 0.42, 0.62, 0.8, 0.92, 1];
      H.flaeche(K, 'fell', 28, 6, (i, j) => P(i * TAU, T[Math.round(j * 6)], true), {
        uv: [1.2, 0.3],
        zu: true,
        um: true,
      });
      const B = [];
      for (let i = 0; i < 150; i++) {
        const am = i < 90,
          a = am ? (i / 90) * TAU + R.r(-0.03, 0.03) : R() * TAU,
          t = am ? R.r(0.93, 1.02) : sqrt(R()) * 0.9,
          p = P(a, min(1, t), true);
        B.push([
          p[0],
          p[1],
          p[2] - 0.004,
          90 - (a * 180) / PI + R.r(-40, 40),
          am ? R.r(-14, 24) : R.r(20, 62),
          R.r(0.03, 0.055),
          R.r(-60, 60),
        ]);
      }
      K.blatt('fellspitze', 'lanze', B);
    },
    // folded to a quarter: four layers that lie not quite over each other, a stripe, fringes at one side
    szdecke: K => {
      const R = GGDATEN.zufall(947);
      for (let i = 0; i < 4; i++) {
        const z = i * 0.0165,
          d = i % 2 ? 0.005 : -0.004,
          m = i === 3 ? 'wolle' : ['wolle', 'wollhell', 'wolle'][i];
        H.polster(K, m, [R.r(-0.006, 0.006), d, z], 0.44 - i * 0.004, 0.3 - i * 0.003, 0.02, R, {
          nu: 10,
          nv: 8,
          quer: [],
          paspel: null,
        });
      }
      for (const x of [-0.13, 0.1]) K.box('sz_rost', x - 0.013, x + 0.013, -0.139, 0.139, 0.0694, 0.0709);
      for (const y of [-0.06, 0.07]) K.box('altweiss', -0.21, 0.21, y - 0.007, y + 0.007, 0.0692, 0.0706);
      const B = [];
      for (let i = 0; i < 44; i++)
        B.push([
          -0.215 + i * 0.01 + R.r(-0.003, 0.003),
          0.143,
          0.015 + 0.0165 * (i % 3),
          R.r(-16, 16),
          R.r(-19, -4),
          R.r(0.03, 0.045),
          0,
        ]);
      K.blatt('wollhell', 'halm', B);
      K.blatt(
        'fellspitze',
        'halm',
        B.map(q => [q[0] + 0.004, q[1], q[2], q[3], q[4], q[5] * 0.9, q[6]])
      );
    },
    szkissen: (K, par) => {
      const R = GGDATEN.zufall(par.s * 31 + 950);
      H.kissen(K, par.m, [0, 0, 0], 0.41, 0.4, 0.075, R, {
        paspel: par.p,
        pr: 0.0042,
        ein: 0.05,
        voll: 0.24,
        knopf: [
          [-0.32, -0.32],
          [0.32, -0.32],
          [0, 0.05],
          [-0.32, 0.36],
          [0.32, 0.36],
        ],
      });
      for (const s of [-1, 1])
        K.rohr(
          par.p,
          [
            [s * 0.185, -0.18, 0.035],
            [s * 0.2, -0.215, 0.03],
            [s * 0.19, -0.225, 0.006],
          ],
          0.003,
          { seg: 8, rad: 4 }
        );
    },
    // a thick checked blanket flat on the grass, two cushions at its head, a second one rolled up (no corner turned over: in the same
    // colour that read as the side of a box)
    szwiesendecke: K => {
      const R = GGDATEN.zufall(953),
        w = 1.86,
        d = 1.62,
        welle = (x, y) => 0.014 + 0.007 * sin(x * 4.7 + y * 2.1) * sin(y * 3.9 - x * 1.3) + 0.004 * sin(x * 11 + y * 8),
        rx = (x, y) => x + 0.016 * sin(y * 5 + 2) * abs((2 * x) / w),
        ry = (x, y) => y + 0.016 * sin(x * 6) * abs((2 * y) / d);
      K.tuch(
        'wolle',
        18,
        16,
        kehr((u, v) => {
          const x = (u - 0.5) * w,
            y = (v - 0.5) * d;
          return [rx(x, y), ry(x, y), welle(x, y)];
        }),
        { uv: [w, d] }
      );
      // a wide check: bands along it, narrower ones across
      for (const [y0, b, m] of [
        [-0.55, 0.05, 'sz_rost'],
        [-0.46, 0.02, 'altweiss'],
        [-0.03, 0.05, 'sz_rost'],
        [0.06, 0.02, 'altweiss'],
        [0.5, 0.05, 'sz_rost'],
        [0.59, 0.02, 'altweiss'],
      ])
        K.tuch(
          m,
          18,
          2,
          kehr((u, v) => {
            const x = (u - 0.5) * w * 0.985,
              y = y0 + v * b;
            return [rx(x, y), ry(x, y), welle(x, y) + 0.0035];
          })
        );
      for (const x0 of [-0.62, -0.02, 0.58])
        K.tuch(
          'altweiss',
          2,
          16,
          kehr((u, v) => {
            const x = x0 + u * 0.028,
              y = (v - 0.5) * d * 0.985;
            return [rx(x, y), ry(x, y), welle(x, y) + 0.005];
          })
        );
      const F = [];
      for (const s of [-1, 1])
        for (let i = 0; i < 56; i++)
          F.push([
            rx(s * (w / 2 - 0.004), (i / 55 - 0.5) * d),
            (i / 55 - 0.5) * d,
            0.016,
            s * 90 + R.r(-16, 16),
            R.r(-9, 3),
            R.r(0.035, 0.055),
            0,
          ]);
      K.blatt('wollhell', 'halm', F);
      H.kissen(K, 'sz_senf', [-0.42, -0.53, welle(-0.42, -0.53)], 0.44, 0.4, 0.14, R, {
        paspel: 'altweiss',
        kipp: [['z', 9, [-0.42, -0.53, 0]]],
      });
      H.kissen(K, 'leinensalbei', [0.4, -0.55, welle(0.4, -0.55)], 0.46, 0.38, 0.13, R, {
        kipp: [['z', -12, [0.4, -0.55, 0]]],
      });
      // rolled up beside it: a spiral of wool round its own axis (it runs 60° off the x axis), two bands that fit it
      const S = [],
        [ex, ey] = [0.5, 0.866],
        m = [0.56, 0.4, 0.074];
      for (let i = 0; i <= 26; i++) {
        const a = (i / 26) * TAU * 2.4,
          q = 0.018 + 0.0165 * (a / TAU);
        S.push([cos(a) * q, sin(a) * q]);
      }
      K.tuch('wollhell', 5, 27, (u, v) => {
        const q = S[Math.round(v * 26)],
          t = (u - 0.5) * 0.44;
        return [m[0] + ex * t - ey * q[0], m[1] + ey * t + ex * q[0], m[2] + q[1]];
      });
      for (const t of [-0.13, 0.12])
        K.ring('sz_rost', [m[0] + ex * t, m[1] + ey * t, m[2]], 0.057, 0.0045, 'x', {
          seg: 16,
          rad: 4,
          kipp: [['z', 60, [m[0] + ex * t, m[1] + ey * t, 0]]],
        });
    },
    // the beekeeper's smoker: a tin with a crooked lid, a bellows of leather, the hive tool beside it
    szsmoker: K => {
      K.dreh(
        'blank',
        [-0.03, 0, 0],
        [
          [0, 0.004],
          [0.05, 0],
          [0.052, 0.006],
          [0.052, 0.15],
          [0.055, 0.152],
          [0.055, 0.158],
          [0.05, 0.158],
        ],
        { seg: 18 }
      );
      K.dreh(
        'blank',
        [-0.03, 0, 0.156],
        [
          [0.054, 0],
          [0.05, 0.012],
          [0.022, 0.052],
          [0.011, 0.082],
          [0.009, 0.086],
        ],
        { seg: 16, kipp: [['y', -13, [-0.03, 0, 0.156]]] }
      );
      for (const z of [0.04, 0.115]) K.ring('zinkblech', [-0.03, 0, z], 0.0535, 0.0018, 'z', { seg: 18, rad: 4 });
      const kp = [['y', 5, [0.05, 0, 0.09]]];
      for (const x of [0.045, 0.096])
        K.box('sz_honiglack', x, x + 0.009, -0.042, 0.042, 0.018, 0.158, {
          r: 0.004,
          g: 'z',
          kipp: x > 0.05 ? [['y', 12, [0.1, 0, 0.018]]] : kp,
        });
      K.netz(
        'sz_nussbaum',
        [
          0.054, -0.036, 0.024, 0.054, 0.036, 0.024, 0.054, -0.036, 0.15, 0.054, 0.036, 0.15, 0.098, -0.036, 0.024,
          0.098, 0.036, 0.024, 0.126, -0.036, 0.15, 0.126, 0.036, 0.15,
        ],
        [0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5, 2, 6, 3, 3, 6, 7, 0, 1, 4, 1, 5, 4],
        { flach: true }
      );
      K.box('sz_rost', 0.112, 0.27, -0.062, -0.034, 0, 0.0035, { r: 0.0012, kipp: [['z', 24, [0.16, -0.05, 0]]] });
      K.box('blank', 0.25, 0.278, -0.066, -0.03, 0.0005, 0.003, { kipp: [['z', 24, [0.16, -0.05, 0]]] });
    },
    // a flat basket with a high handle, bundles of mint, sage and chives, the scissors on the rim
    szkorb: K => {
      const R = GGDATEN.zufall(971);
      K.dreh(
        'korbweide',
        [0, 0, 0],
        [
          [0, 0.004],
          [0.12, 0.004],
          [0.158, 0.085],
          [0.166, 0.09],
          [0.158, 0.096],
          [0.148, 0.085],
          [0.112, 0.014],
          [0, 0.014],
        ],
        { seg: 24, s: [1.12, 0.8] }
      );
      K.ring('korbweide', [0, 0, 0.085], 0.15, 0.0072, 'x', { a0: 0, bogen: 180, seg: 18, rad: 5, s: [1, 1.25] });
      const bund = (m, f, x, y, w, l, n, b) => {
        const B = [];
        for (let i = 0; i < n; i++) {
          const t = R();
          B.push([
            x + sin(rad(w)) * l * (t - 0.4) * 0.7 + R.r(-0.02, 0.02),
            y + cos(rad(w)) * l * (t - 0.4) * 0.7 + R.r(-0.02, 0.02),
            0.055 + R.r(0, 0.05),
            w + R.r(-42, 42),
            R.r(-4, 46),
            b * R.r(0.75, 1.15),
            R.r(-40, 40),
          ]);
        }
        K.blatt(m, f, B);
      };
      bund('blattdunkel', 'laub', -0.06, 0.02, -58, 0.2, 40, 0.062);
      bund('blattgrau', 'laub', 0.05, -0.02, 62, 0.2, 34, 0.07);
      bund('halmgruen', 'halm', 0.02, 0.04, 100, 0.12, 40, 0.16);
      bund('blatthell', 'feige', -0.01, -0.045, 150, 0.14, 14, 0.07);
      for (let i = 0; i < 6; i++)
        K.kugel('sz_lila', [0.11 + R.r(-0.02, 0.05), 0.02 + R.r(-0.03, 0.03), 0.1 + R.r(-0.01, 0.04)], 0.011, {
          seg: [5, 4],
        });
      for (const s of [-1, 1]) {
        K.ring('sz_rost', [0.05 + s * 0.016, 0.098, 0.1], 0.0135, 0.0032, 'z', { seg: 10, rad: 5, s: [0.8, 1.2] });
        K.stab('blank', [0.05 + s * 0.012, 0.084, 0.1], [0.05 - s * 0.007, 0.005, 0.102], 0.008, 0.0016, {
          u: [1, 0, 0],
        });
      }
    },
    // ================================================================ on the table ================================================================
    szbuch: K => {
      const R = GGDATEN.zufall(967),
        seite = (s, u) => 0.007 + 0.021 * pow(sin(min(1, u * 1.02) * PI), 0.5) * (1 - 0.5 * u) * (s < 0 ? 1 : 0.85);
      K.box('buch3', -0.152, 0.152, -0.108, 0.108, 0, 0.004, { r: 0.0015 });
      for (const s of [-1, 1]) {
        K.tuch(
          'papier',
          9,
          2,
          kehr((u, v) => [s * (0.002 + (s > 0 ? u : 1 - u) * 0.142), (v - 0.5) * 0.206, seite(s, s > 0 ? u : 1 - u)]),
          { uv: [0.14, 0.2] }
        );
        for (const y of [-0.103, 0.103])
          K.tuch('papier', 9, 2, (u, v) => [
            s * (0.002 + u * 0.142),
            y,
            0.004 + (seite(s, u) - 0.004) * (y > 0 === s > 0 ? v : 1 - v),
          ]);
        K.box('papier', s * 0.144 - 0.0008, s * 0.144 + 0.0008, -0.103, 0.103, 0.004, seite(s, 1));
        // lines of print: a paragraph, a gap, a paragraph
        for (let i = 0; i < 15; i++) {
          if (i === 6 && s < 0) continue;
          const l = i === 5 || i === 14 ? R.r(0.04, 0.08) : 0.108,
            z = seite(s, 0.5) + 0.0006;
          K.box(
            'stein2',
            s > 0 ? 0.02 : -0.13,
            (s > 0 ? 0.02 : -0.13) + l,
            0.083 - i * 0.0115,
            0.0845 - i * 0.0115,
            z - 0.0008,
            z,
            { kipp: [['y', s * 3, [s * 0.075, 0, z]]] }
          );
        }
      }
      K.box('sz_rost', 0.0, 0.006, -0.135, 0.1, 0.0125, 0.0133);
      // the glasses, folded open on the right page
      for (const x of [0.055, 0.103])
        K.ring('sz_nussbaum', [x, -0.02, 0.031], 0.0205, 0.0017, 'z', { seg: 18, rad: 5, s: [1, 0.85] });
      K.rohr(
        'sz_nussbaum',
        [
          [0.0755, -0.016, 0.031],
          [0.079, -0.012, 0.033],
          [0.0825, -0.016, 0.031],
        ],
        0.0016,
        { seg: 6, rad: 4 }
      );
      for (const [x, k] of [
        [0.0345, 1],
        [0.1235, -1],
      ])
        K.rohr(
          'sz_nussbaum',
          [
            [x, -0.018, 0.031],
            [x + k * 0.012, 0.05, 0.03],
            [x + k * 0.03, 0.09, 0.027],
          ],
          0.0014,
          { seg: 10, rad: 4 }
        );
    },
    szwein: K => {
      K.dreh(
        'sz_flasche',
        [0, -0.035, 0],
        [
          [0, 0.006],
          [0.034, 0],
          [0.037, 0.006],
          [0.037, 0.19],
          [0.032, 0.213],
          [0.0165, 0.238],
          [0.0145, 0.252],
          [0.0142, 0.3],
          [0.0162, 0.301],
          [0.0162, 0.311],
          [0.011, 0.311],
          [0.011, 0.29],
        ],
        { seg: 18 }
      );
      K.dreh(
        'sz_etikett',
        [0, -0.035, 0],
        [
          [0.0374, 0.06],
          [0.0376, 0.062],
          [0.0376, 0.148],
          [0.0374, 0.15],
        ],
        { seg: 18 }
      );
      K.box('sz_rost', -0.016, 0.016, 0.0021, 0.0034, 0.108, 0.112);
      K.box('stein2', -0.013, 0.013, 0.0021, 0.0032, 0.093, 0.0955);
      const glas = (x, y, f) => {
        const p = [x, y, 0];
        K.dreh(
          'glas',
          p,
          [
            [0, 0.002],
            [0.032, 0.001],
            [0.033, 0.003],
            [0.006, 0.008],
            [0.0035, 0.02],
            [0.0035, 0.085],
            [0.012, 0.094],
            [0.032, 0.118],
            [0.0375, 0.145],
            [0.034, 0.182],
            [0.0315, 0.2],
            [0.0305, 0.2],
            [0.033, 0.18],
            [0.0362, 0.145],
            [0.031, 0.12],
            [0.01, 0.097],
            [0, 0.0955],
          ],
          { seg: 18 }
        );
        const z = 0.1 + f * 0.05;
        K.dreh(
          'sz_wein',
          p,
          [
            [0, 0.0965],
            [0.01, 0.0985],
            [0.0305, 0.121],
            [0.0345, z],
            [0, z],
          ],
          { seg: 16 }
        );
      };
      glas(-0.082, 0.045, 0.8);
      glas(0.088, 0.03, 0.55);
      K.rund('sz_kruste', [0.036, 0.075, 0.0105], [0.058, 0.078, 0.0105], 0.0105, { seg: 9 });
    },
    // rolls in a small basket, butter, cherry jam, two mugs, an egg each
    szfruehstueck: K => {
      const R = GGDATEN.zufall(983);
      K.dreh(
        'korbweide',
        [0.0, 0.05, 0],
        [
          [0, 0.004],
          [0.078, 0.004],
          [0.098, 0.05],
          [0.104, 0.054],
          [0.098, 0.058],
          [0.09, 0.05],
          [0.074, 0.01],
          [0, 0.01],
        ],
        { seg: 22, s: [1.22, 0.86] }
      );
      for (const [x, y, z, w] of [
        [-0.045, 0.04, 0.04, 20],
        [0.045, 0.045, 0.042, -35],
        [0.0, 0.075, 0.046, 70],
        [0.0, 0.035, 0.07, 100],
      ]) {
        K.kugel('sz_kruste', [x, y, z], 0.036, { s: [1.3, 0.9, 0.78], seg: [12, 8], kipp: [['z', w, [x, y, z]]] });
        K.box('sz_krume', x - 0.028, x + 0.028, y - 0.0028, y + 0.0028, z + 0.0235, z + 0.0285, {
          r: 0.002,
          kipp: [['z', w, [x, y, z]]],
        });
      }
      const tasse = (x, y, w) => {
        K.dreh(
          'emaille',
          [x, y, 0],
          [
            [0, 0.002],
            [0.034, 0],
            [0.037, 0.004],
            [0.039, 0.078],
            [0.0365, 0.078],
            [0.034, 0.008],
            [0, 0.008],
          ],
          { seg: 16 }
        );
        K.ring('emailleblau', [x, y, 0.078], 0.0378, 0.0021, 'z', { seg: 16, rad: 4 });
        K.scheibe('kaffee', [x, y, 0.066], 0.0355, 'z', { seg: 14 });
        K.ring('emaille', [x + 0.052, y, 0.043], 0.019, 0.004, 'y', {
          a0: -80,
          bogen: 200,
          seg: 9,
          rad: 5,
          kipp: [['z', w, [x, y, 0]]],
        });
      };
      tasse(-0.185, -0.02, 210);
      tasse(0.19, 0.02, -30);
      // jam in its jar with a cloth cap taken off, a spoon in it; butter on a dish
      K.dreh('glas', [0.105, -0.075, 0], H.glasForm(0.031, 0.075), { seg: 14 });
      K.dreh(
        'sz_marmelade',
        [0.105, -0.075, 0],
        [
          [0, 0.004],
          [0.027, 0.004],
          [0.0275, 0.05],
          [0, 0.052],
        ],
        { seg: 14 }
      );
      K.rund('blank', [0.105, -0.075, 0.045], [0.128, -0.05, 0.125], 0.0024, { w2: 0.0036, seg: 5 });
      K.dreh(
        'porzellan',
        [-0.03, -0.095, 0],
        [
          [0, 0.004],
          [0.05, 0.002],
          [0.066, 0.01],
          [0.064, 0.012],
          [0.05, 0.006],
          [0, 0.007],
        ],
        { seg: 20 }
      );
      K.box('sz_butter', -0.058, 0.0, -0.112, -0.078, 0.007, 0.032, {
        r: 0.004,
        kipp: [['z', 14, [-0.03, -0.095, 0]]],
      });
      K.stab('blank', [-0.09, -0.06, 0.014], [0.03, -0.128, 0.014], 0.012, 0.0016, { u: [0, 0, 1] });
      for (const [x, y] of [
        [-0.115, 0.085],
        [0.135, 0.105],
      ]) {
        K.dreh(
          'porzellan',
          [x, y, 0],
          [
            [0, 0],
            [0.018, 0],
            [0.0085, 0.014],
            [0.021, 0.034],
            [0.018, 0.034],
            [0, 0.02],
          ],
          { seg: 12 }
        );
        K.kugel('sz_krume', [x, y, 0.043], 0.0205, { s: [1, 1, 1.32], seg: [10, 8] });
      }
      for (let i = 0; i < 9; i++)
        K.fels('sz_kruste', [R.r(-0.12, 0.1), R.r(-0.04, -0.01), 0.0015], R.r(0.002, 0.004), i, { det: 0 });
    },
    szbrotzeit: K => {
      const R = GGDATEN.zufall(991);
      K.box('stirn', -0.21, 0.21, -0.13, 0.13, 0, 0.034, { r: 0.007 });
      // the loaf, its end cut off: a lumpy crust, three cuts that opened in the oven, flour on it
      const L = [-0.105, 0.03, 0.034],
        [la, lb, lh] = [0.094, 0.068, 0.098],
        // the crust over a point of the loaf's base (0 at its rim)
        haut = (x, y) => lh * sqrt(max(0, 1 - ((x - L[0]) / la) ** 2 - ((y - L[1]) / lb) ** 2));
      K.tuch(
        'sz_kruste',
        22,
        12,
        kehr((u, v) => {
          const a = u * TAU,
            t = v * PI * 0.5,
            q = 1 + 0.018 * sin(a * 5 + v * 4) + 0.014 * sin(a * 9 - v * 7),
            x = cos(a) * cos(t) * la * q;
          return [L[0] + min(x, 0.078), L[1] + sin(a) * cos(t) * lb * q, L[2] + sin(t) * lh * (0.97 + 0.03 * q)];
        })
      );
      K.rund('sz_kruste', [L[0] + 0.074, L[1], L[2] + 0.042], [L[0] + 0.0785, L[1], L[2] + 0.042], 0.0405, { seg: 20 });
      K.rund('sz_krume', [L[0] + 0.0786, L[1], L[2] + 0.042], [L[0] + 0.0798, L[1], L[2] + 0.042], 0.036, { seg: 20 });
      for (const [x0, w0] of [
        [-0.047, 0.8],
        [-0.004, 1],
        [0.038, 0.85],
      ])
        K.tuch(
          'sz_krume',
          3,
          9,
          kehr((u, v) => {
            const y = (v - 0.5) * 0.085 * w0,
              x = x0 + y * 0.35 + (u - 0.5) * 0.013 * sin(v * PI);
            return [L[0] + x, L[1] + y, L[2] + haut(L[0] + x, L[1] + y) + 0.003];
          })
        );
      for (let i = 0; i < 26; i++) {
        const x = R.r(-0.068, 0.055),
          y = R.r(-0.042, 0.042);
        K.fels('altweiss', [L[0] + x, L[1] + y, L[2] + haut(L[0] + x, L[1] + y) + 0.0006], R.r(0.0012, 0.0032), i, {
          det: 0,
        });
      }
      // two slices beside it, the second leaning on the first
      for (const [x, y, z, kipp] of [
        [0.035, 0.052, 0.0405, 0],
        [0.052, 0.062, 0.0525, 9],
      ]) {
        const o = { seg: 20, kipp: [['y', kipp, [x, y, z]]] };
        K.rund('sz_kruste', [x, y, z - 0.006], [x, y, z + 0.0055], 0.0475, o);
        K.rund('sz_krume', [x, y, z - 0.0064], [x, y, z + 0.0064], 0.0425, o);
      }
      K.prisma('sz_kaese', 'x', 0.075, 0.18, [
        [-0.095, 0.034],
        [-0.015, 0.034],
        [-0.095, 0.088],
      ]);
      for (let i = 0; i < 6; i++)
        K.kugel('stein3', [R.r(0.085, 0.17), -0.0958, R.r(0.042, 0.075)], R.r(0.003, 0.006), {
          s: [1, 0.3, 1],
          seg: [6, 4],
        });
      for (const [x, y] of [
        [-0.06, -0.085],
        [-0.025, -0.1],
        [-0.035, -0.062],
        [0.005, -0.075],
      ]) {
        K.kugel('tomate', [x, y, 0.05], 0.0165, { seg: [10, 8], s: [1, 1, 0.94] });
        K.blatt(
          'blattdunkel',
          'lanze',
          [0, 72, 144, 216, 288].map(a => [x, y, 0.0655, a, 6, 0.012, 0])
        );
      }
      K.platte(
        'sz_klinge',
        [
          [0.06, 0.0785],
          [0.186, 0.0785],
          [0.203, 0.0885],
          [0.198, 0.0965],
          [0.06, 0.0975],
        ],
        0.0355,
        0.0371,
        { kipp: [['z', -14, [0.1, 0.09, 0]]] }
      );
      K.box('sz_nussbaum', -0.03, 0.06, 0.078, 0.096, 0.034, 0.048, {
        r: 0.004,
        g: 'x',
        kipp: [['z', -14, [0.1, 0.09, 0]]],
      });
      for (let i = 0; i < 12; i++)
        K.fels('sz_kruste', [R.r(-0.05, 0.12), R.r(-0.03, 0.12), 0.035], R.r(0.0018, 0.004), i, { det: 0 });
    },
    // ================================================================ music, stars ================================================================
    // the body in outline, a spruce top, the rosette, neck, head with six pegs, strings; it leans back in its stand
    szgitarre: K => {
      const kp = [['x', 13, [0, 0.03, 0.12]]],
        z0 = 0.13,
        F = v => {
          // half the width along the body's height v (0 … 1)
          const a = 0.19 * sqrt(max(0, 1 - pow((v - 0.3) / 0.31, 2))),
            b = 0.142 * sqrt(max(0, 1 - pow((v - 0.79) / 0.215, 2)));
          const taille = v > 0.42 && v < 0.72 ? 0.118 + 0.02 * pow(abs(v - 0.57) / 0.15, 2) : 0;
          return max(a, b, taille);
        },
        um = k => {
          const L = [],
            Rr = [];
          for (let i = 0; i <= 22; i++) {
            const v = 0.5 - 0.5 * cos((i / 22) * PI),
              w = F(v) * k;
            L.push([w, z0 + v * 0.49]);
            Rr.unshift([-w, z0 + v * 0.49]);
          }
          return [...L, ...Rr];
        };
      K.prisma('sz_nussbaum', 'y', -0.055, 0.04, um(1), { kipp: kp });
      K.prisma('sz_honiglack', 'y', 0.04, 0.0435, um(0.985), { kipp: kp });
      const mitte = z0 + 0.32;
      K.ring('sz_schwarz', [0, 0.044, mitte], 0.053, 0.0022, 'y', { seg: 26, rad: 4, kipp: kp });
      K.ring('altweiss', [0, 0.044, mitte], 0.0575, 0.0016, 'y', { seg: 26, rad: 4, kipp: kp });
      K.scheibe('sz_schwarz', [0, 0.0442, mitte], 0.05, 'y', { seg: 24, kipp: kp });
      K.box('sz_schwarz', -0.066, 0.066, 0.043, 0.052, z0 + 0.125, z0 + 0.15, { r: 0.002, kipp: kp });
      K.box('altweiss', -0.036, 0.036, 0.051, 0.0535, z0 + 0.143, z0 + 0.146, { kipp: kp });
      K.box('sz_nussbaum', -0.027, 0.027, 0.012, 0.044, z0 + 0.44, z0 + 0.8, { r: 0.007, g: 'z', kipp: kp });
      K.box('sz_schwarz', -0.0265, 0.0265, 0.044, 0.0495, z0 + 0.375, z0 + 0.8, { r: 0.0015, kipp: kp });
      for (let i = 0; i < 13; i++) {
        const z = z0 + 0.8 - 0.42 * (1 - pow(0.9439, i)) * 1.72;
        if (z > z0 + 0.39) K.box('messing', -0.0262, 0.0262, 0.0493, 0.0503, z - 0.0007, z + 0.0007, { kipp: kp });
      }
      const kk = [['x', 14, [0, 0.03, z0 + 0.8]], ...kp];
      K.prisma(
        'sz_nussbaum',
        'y',
        0.022,
        0.038,
        [
          [-0.025, z0 + 0.8],
          [0.025, z0 + 0.8],
          [0.037, z0 + 0.85],
          [0.034, z0 + 0.965],
          [0.0, z0 + 0.98],
          [-0.034, z0 + 0.965],
          [-0.037, z0 + 0.85],
        ],
        { kipp: kk }
      );
      K.box('altweiss', -0.026, 0.026, 0.044, 0.0515, z0 + 0.8, z0 + 0.805, { kipp: kp });
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const z = z0 + 0.862 + i * 0.036;
          K.rund('blank', [s * 0.03, 0.03, z], [s * 0.052, 0.03, z], 0.0026, { seg: 5, kipp: kk });
          K.kugel('altweiss', [s * 0.057, 0.03, z], 0.0085, { s: [0.7, 0.6, 1.1], seg: [7, 5], kipp: kk });
          K.rund('blank', [s * 0.018, 0.036, z], [s * 0.018, 0.047, z], 0.003, { seg: 5, kipp: kk });
        }
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 0.0082;
        K.rund(
          i < 3 ? 'messing' : 'blank',
          [x * 1.25, 0.0535, z0 + 0.145],
          [x, 0.0525, z0 + 0.803],
          0.0007 + (5 - i) * 0.00012,
          { seg: 3, kipp: kp }
        );
      }
      // the stand: a yoke under the body, a fork at the neck, three feet
      K.rohr(
        'schwarzstahl',
        [
          [0, -0.2, 0.012],
          [0, -0.13, 0.35],
          [0, -0.115, 0.62],
          [0, -0.105, 0.76],
        ],
        0.0075,
        { seg: 10, rad: 6 }
      );
      for (const s of [-1, 1]) {
        K.rohr(
          'schwarzstahl',
          [
            [0, -0.155, 0.2],
            [s * 0.12, 0.05, 0.105],
            [s * 0.125, 0.115, 0.095],
            [s * 0.125, 0.12, 0.13],
          ],
          0.0065,
          { seg: 12, rad: 5 }
        );
        K.rund('gummi', [s * 0.122, 0.04, 0.112], [s * 0.125, 0.11, 0.1], 0.0105, { seg: 7 });
        K.rohr(
          'schwarzstahl',
          [
            [0, -0.155, 0.2],
            [s * 0.1, 0.0, 0.07],
            [s * 0.19, 0.13, 0.012],
          ],
          0.0065,
          { seg: 8, rad: 5 }
        );
        K.kugel('gummi', [s * 0.19, 0.13, 0.012], 0.012, { seg: [7, 5] });
        K.rohr(
          'schwarzstahl',
          [
            [0, -0.105, 0.75],
            [s * 0.045, -0.09, 0.755],
            [s * 0.05, -0.05, 0.757],
          ],
          0.006,
          { seg: 6, rad: 5 }
        );
      }
      K.kugel('gummi', [0, -0.2, 0.012], 0.012, { seg: [7, 5] });
    },
    sznoten: K => {
      const m = 'schwarzstahl';
      for (let i = 0; i < 3; i++) {
        const a = rad(90 + i * 120);
        K.rohr(
          m,
          [
            [0, 0, 0.3],
            [cos(a) * 0.12, sin(a) * 0.12, 0.17],
            [cos(a) * 0.245, sin(a) * 0.245, 0.008],
          ],
          0.0055,
          { seg: 10, rad: 6 }
        );
        K.kugel('gummi', [cos(a) * 0.245, sin(a) * 0.245, 0.009], 0.0095, { seg: [6, 5] });
        K.rund(m, [0, 0, 0.11], [cos(a) * 0.155, sin(a) * 0.155, 0.128], 0.0032, { seg: 5 });
      }
      K.rund(m, [0, 0, 0.1], [0, 0, 0.66], 0.0095, { seg: 9 });
      K.rund('blank', [0, 0, 0.62], [0, 0, 1.0], 0.0065, { seg: 8 });
      K.kugel(m, [0.014, 0, 0.655], 0.012, { seg: [7, 5] });
      const kp = [['x', 24, [0, 0.01, 1.0]]];
      K.box(m, -0.235, 0.235, 0.0, 0.004, 0.965, 1.24, { r: 0.0018, kipp: kp });
      K.box(m, -0.235, 0.235, 0.0, 0.048, 0.96, 0.966, { r: 0.002, kipp: kp });
      for (const s of [-1, 1]) {
        const w = [['y', s * 1.6, [s * 0.108, 0, 1.1]], ...kp];
        K.box('papier', s * 0.108 - 0.104, s * 0.108 + 0.104, 0.0055, 0.0065, 0.968, 1.258, { kipp: w });
        for (let i = 0; i < 6; i++) {
          for (let j = 0; j < 5; j++)
            K.box(
              'stein3',
              s * 0.108 - 0.088,
              s * 0.108 + 0.088,
              0.0066,
              0.0069,
              1.235 - i * 0.043 - j * 0.0042,
              1.2356 - i * 0.043 - j * 0.0042,
              { kipp: w }
            );
          for (let j = 0; j < 7; j++)
            K.box(
              'sz_schwarz',
              s * 0.108 - 0.076 + j * 0.0235,
              s * 0.108 - 0.0725 + j * 0.0235,
              0.0067,
              0.0071,
              1.2185 - i * 0.043 + ((j * 5 + i * 3) % 4) * 0.0042,
              1.2215 - i * 0.043 + ((j * 5 + i * 3) % 4) * 0.0042,
              { kipp: w }
            );
        }
      }
    },
    // three legs of ash with a brass hinge each, the tube pointing up to where Saturn stands
    szfernrohr: K => {
      const zk = 1.12,
        kp = [];
      for (let i = 0; i < 3; i++) {
        const a = rad(-90 + i * 120),
          f = [cos(a) * 0.47, sin(a) * 0.47, 0.03],
          k = [cos(a) * 0.055, sin(a) * 0.055, zk - 0.02],
          q = [-sin(a), cos(a), 0];
        for (const s of [-1, 1]) {
          const o = p => [p[0] + q[0] * s * 0.022, p[1] + q[1] * s * 0.022, p[2]];
          K.stab(
            'sz_honiglack',
            o(k),
            o([k[0] + (f[0] - k[0]) * 0.62, k[1] + (f[1] - k[1]) * 0.62, k[2] + (f[2] - k[2]) * 0.62]),
            0.02,
            0.012,
            { u: q, r: 0.002 }
          );
        }
        // (in five lengths: the ground's soft shade is worked out from the corner points near the ground, GGDINGE.fuss)
        const am = t => [k[0] + (f[0] - k[0]) * t, k[1] + (f[1] - k[1]) * t, k[2] + (f[2] - k[2]) * t];
        for (let i = 0; i < 5; i++)
          K.stab('sz_honiglack', am(0.42 + i * 0.116), am(0.42 + (i + 1) * 0.116), 0.026, 0.016, { u: q, r: 0.002 });
        K.rund(
          'messing',
          [
            k[0] + (f[0] - k[0]) * 0.6 + q[0] * -0.032,
            k[1] + (f[1] - k[1]) * 0.6 + q[1] * -0.032,
            k[2] + (f[2] - k[2]) * 0.6,
          ],
          [
            k[0] + (f[0] - k[0]) * 0.6 + q[0] * 0.04,
            k[1] + (f[1] - k[1]) * 0.6 + q[1] * 0.04,
            k[2] + (f[2] - k[2]) * 0.6,
          ],
          0.009,
          { seg: 8 }
        );
        K.rund('messing', f, [f[0] + (f[0] - k[0]) * 0.035, f[1] + (f[1] - k[1]) * 0.035, 0], 0.0085, {
          w2: 0.002,
          seg: 7,
        });
        const p = [k[0] + (f[0] - k[0]) * 0.5, k[1] + (f[1] - k[1]) * 0.5, k[2] + (f[2] - k[2]) * 0.5];
        K.rund('messing', [0, 0, p[2] - 0.05], p, 0.0035, { seg: 5 });
      }
      K.dreh(
        'messing',
        [0, 0, zk - 0.035],
        [
          [0, 0],
          [0.07, 0],
          [0.074, 0.008],
          [0.074, 0.03],
          [0.03, 0.04],
          [0.026, 0.085],
          [0, 0.085],
        ],
        { seg: 20 }
      );
      // the tube: its axis rises 47° to the front
      const e = rad(47),
        A = [0, cos(e), sin(e)],
        c = [0, 0.02, zk + 0.115],
        P = (t, x = 0, h = 0) => [c[0] + x, c[1] + A[1] * t - sin(e) * h, c[2] + A[2] * t + cos(e) * h];
      K.box('schwarzstahl', -0.06, -0.048, -0.03, 0.05, zk + 0.03, zk + 0.14, { r: 0.004 });
      K.box('schwarzstahl', 0.048, 0.06, -0.03, 0.05, zk + 0.03, zk + 0.14, { r: 0.004 });
      K.rund('messing', [-0.075, c[1], c[2]], [0.075, c[1], c[2]], 0.012, { seg: 9 });
      K.rund('altweiss', P(-0.34), P(0.36), 0.0425, { seg: 20 });
      K.rund('altweiss', P(0.33), P(0.5), 0.051, { seg: 20 });
      K.rund('sz_schwarz', P(0.497), P(0.502), 0.046, { seg: 20 });
      for (const t of [-0.08, 0.09]) K.rund('messing', P(t - 0.012), P(t + 0.012), 0.046, { seg: 20 });
      K.rund('sz_schwarz', P(-0.42), P(-0.33), 0.03, { seg: 14 });
      K.rund('messing', P(-0.39, -0.045), P(-0.39, 0.045), 0.0055, { seg: 7 });
      for (const s of [-1, 1]) K.rund('messing', P(-0.39, s * 0.045), P(-0.39, s * 0.057), 0.0115, { seg: 9 });
      // the prism and the eyepiece, up to the eye
      K.box(
        'sz_schwarz',
        -0.021,
        0.021,
        P(-0.445)[1] - 0.02,
        P(-0.445)[1] + 0.02,
        P(-0.445)[2] - 0.02,
        P(-0.445)[2] + 0.02,
        { r: 0.004, kipp: [['x', 47, P(-0.445)]] }
      );
      K.rund('blank', P(-0.445, 0, 0.015), P(-0.445, 0, 0.06), 0.0155, { seg: 12 });
      K.rund('sz_schwarz', P(-0.445, 0, 0.05), P(-0.445, 0, 0.095), 0.0185, { seg: 12 });
      // the finder on top
      for (const t of [-0.17, -0.06])
        K.stab('messing', P(t, 0.02, 0.036), P(t, 0.026, 0.068), 0.008, 0.004, { u: [1, 0, 0] });
      K.rund('altweiss', P(-0.24, 0.026, 0.073), P(0.0, 0.026, 0.073), 0.0125, { seg: 10 });
      K.rund('sz_schwarz', P(-0.265, 0.026, 0.073), P(-0.235, 0.026, 0.073), 0.0095, { seg: 9 });
      return kp;
    },
    // ================================================================ light ================================================================
    // a young spruce in a basket: whorls of branches with needles, forty small lights wound through them, a star of straw
    szbaum: K => {
      const R = GGDATEN.zufall(1009),
        z0 = 0.27,
        h = 1.32;
      K.dreh(
        'korbweide',
        [0, 0, 0],
        [
          [0, 0.004],
          [0.165, 0.004],
          [0.2, 0.25],
          [0.212, 0.262],
          [0.2, 0.275],
          [0.186, 0.25],
          [0.15, 0.03],
          [0, 0.03],
        ],
        { seg: 26 }
      );
      K.dreh(
        'erde',
        [0, 0, 0.215],
        [
          [0, 0.03],
          [0.12, 0.022],
          [0.185, 0],
        ],
        { seg: 16 }
      );
      H.stamm(K, 'rinde', [0, 0, 0.2], [0.01, 0.006, z0 + h], 0.021, 0.004, R, { seg: 6, n: 6, krumm: 0.012 });
      const N = [],
        N2 = [],
        W = 13;
      for (let w = 0; w < W; w++) {
        const t = w / (W - 1),
          z = z0 + 0.1 + t * (h - 0.17),
          l = (0.45 * (1 - t) + 0.045) * R.r(0.93, 1.06),
          n = w < 4 ? 8 : w < 9 ? 7 : 5,
          a0 = R() * TAU;
        for (let i = 0; i < n; i++) {
          const a = a0 + ((i + R.r(-0.16, 0.16)) / n) * TAU,
            lz = l * R.r(0.86, 1.08),
            sink = 0.1 - 0.42 * t,
            Q = s => [cos(a) * lz * s, sin(a) * lz * s, z - lz * sink * s + 0.1 * lz * s * s];
          K.rund('holzzweig', Q(0), Q(0.8), 0.0036, { w2: 0.0012, seg: 3 });
          const m = Math.round(6 + lz * 24);
          for (let j = 0; j < m; j++) {
            const s = 0.12 + (0.88 * (j + 0.5)) / m,
              p = Q(s),
              seit = j % 3 === 0 ? 0 : j % 3 === 1 ? 1 : -1,
              g = (0.066 + 0.062 * (1 - s) * (seit ? 1 : 0.5)) * R.r(0.85, 1.15);
            (j / m > 0.72 ? N2 : N).push([
              p[0],
              p[1],
              p[2],
              90 - (a * 180) / PI + seit * R.r(34, 58),
              R.r(-10, 22) + (seit ? 0 : 20),
              g,
              R.r(-50, 50),
            ]);
          }
        }
      }
      for (let i = 0; i < 9; i++)
        N2.push([0.008, 0.005, z0 + h - 0.08 + R.r(-0.03, 0.02), i * 40, R.r(48, 80), R.r(0.05, 0.085), 0]);
      K.blatt('sz_nadel', 'laub', N);
      K.blatt('sz_nadelhell', 'laub', N2);
      // the lights: a cord wound upwards, points in the outer needles
      for (let i = 0; i < 40; i++) {
        const t = (i + 0.5) / 40,
          a = i * 1.93 + R.r(-0.2, 0.2),
          z = z0 + 0.09 + t * (h - 0.16),
          q = (0.45 * (1 - t) + 0.05) * R.r(0.72, 0.98),
          p = [cos(a) * q, sin(a) * q, z + 0.012 - q * 0.05];
        K.kugel('sz_licht', p, 0.0092, { gl: true, seg: [5, 3], s: [1, 1, 1.3] });
        if (K.hof) K.hof(p, 0.15, { stumm: true });
      }
      if (K.lampe) K.lampe([0, 0.1, 0.75], { cd: 7, weite: 4.5, gr: 0.35, farbe: 0xffbe6c });
      K.blatt('strohhalm', 'strahl', [
        [0.01, 0.01, z0 + h + 0.05, 0, 90, 0.075, 0],
        [0.01, 0.008, z0 + h + 0.05, 180, 90, 0.075, 22],
      ]);
    },
    szrot: K => {
      K.dreh(
        'schmiede',
        [0, 0, 0],
        [
          [0, 0],
          [0.046, 0],
          [0.048, 0.006],
          [0.046, 0.028],
          [0.036, 0.034],
          [0, 0.034],
        ],
        { seg: 16 }
      );
      K.dreh(
        'sz_rotglas',
        [0, 0, 0],
        [
          [0.031, 0.034],
          [0.034, 0.05],
          [0.034, 0.105],
          [0.03, 0.118],
        ],
        { seg: 16, gl: true }
      );
      K.dreh(
        'schmiede',
        [0, 0, 0],
        [
          [0.036, 0.116],
          [0.038, 0.122],
          [0.03, 0.136],
          [0, 0.142],
        ],
        { seg: 16 }
      );
      K.ring('schmiede', [0, 0, 0.142], 0.022, 0.0025, 'y', { a0: 0, bogen: 180, seg: 12, rad: 4 });
      if (K.hof) K.hof([0, 0, 0.078], 0.34, { farbe: 0xff3218 });
    },
  };

  // ---------------------------------------------------------------- handed to the lists of the garden's things ----------------------------------------------------------------
  Object.assign(GGDATEN.STOFF, STOFF);
  Object.assign(GGDATEN.BAU, BAU);
  // the sizes as measured from the parts themselves (viz3/test/unit/natur_szenen_dinge.test.mjs keeps them true)
  const MASS = {
    'sz-tipi': [1.61, 2.18, 1.5],
    'sz-bienenstock': [0.73, 1.09, 0.89],
    'sz-bienenstock-ocker': [0.72, 1.1, 0.86],
    'sz-bienenstock-blau': [0.74, 0.93, 0.88],
    'sz-kraeuterspirale': [1.65, 1.06, 1.79],
    'sz-fernrohr': [0.84, 1.64, 0.88],
    'sz-hackklotz': [1.17, 0.86, 0.93],
    'sz-klotz': [0.43, 0.46, 0.45],
    'sz-schaffell': [0.75, 0.08, 0.57],
    'sz-wolldecke': [0.45, 0.07, 0.34],
    'sz-wiesendecke': [1.99, 0.15, 1.65],
    'sz-kissen': [0.42, 0.07, 0.43],
    'sz-kissen-rost': [0.42, 0.07, 0.43],
    'sz-kissen-leinen': [0.42, 0.07, 0.43],
    'sz-buch': [0.3, 0.03, 0.24],
    'sz-wein': [0.24, 0.31, 0.16],
    'sz-fruehstueck': [0.5, 0.13, 0.3],
    'sz-brotzeit': [0.42, 0.13, 0.26],
    'sz-smoker': [0.36, 0.24, 0.14],
    'sz-kraeuterkorb': [0.4, 0.28, 0.32],
    'sz-wimpelkette': [4.23, 2.28, 0.19],
    'sz-sandspielzeug': [0.66, 0.29, 0.5],
    'sz-gitarre': [0.4, 1.07, 0.38],
    'sz-notenstaender': [0.47, 1.24, 0.38],
    'sz-lichterbaum': [1.02, 1.71, 1.06],
    'sz-gartenbank': [1.64, 0.92, 0.64],
    'sz-rotlicht': [0.1, 0.17, 0.1],
    'sz-hobelbank': [1.52, 0.98, 0.74],
    'sz-bretterstapel': [1.64, 0.37, 0.54],
    'sz-pilzstaemme': [1.38, 0.91, 1.01],
    'sz-totholz': [1.89, 0.59, 0.84],
  };
  for (const d of DINGE) {
    d.mass = MASS[d.id];
    d.neu = true;
    if (GGDATEN.byId.has(d.id)) continue;
    GGDATEN.DINGE.push(d);
    GGDATEN.byId.set(d.id, d);
  }
  // where a thing with a way through is solid: from its middle out to its sides nothing for so many metres, then a post – [x from, to, y from, to, height] in its
  // own frame. One walks under the string of lights and through the arch of roses.
  const FREI = { 'lichterkette-pfosten': 1.94, 'sz-wimpelkette': 1.92, lichterbogen: 0.6, 'rosenbogen-alt': 0.54 },
    FEST = {};
  for (const [id, frei] of Object.entries(FREI)) {
    const d = GGDATEN.byId.get(id);
    if (!d) continue;
    const [w, , t] = d.mass.map(v => v / 2);
    FEST[id] = d.fest = d.fest || [
      [-w, -frei, -t, t, 2.2],
      [frei, w, -t, t, 2.2],
    ];
  }
  return { DINGE, STOFF, BAU, MASS, FEST };
})();
