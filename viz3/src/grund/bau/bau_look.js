// ===================== bau3d: how a house looks (BAULOOK, pure) =====================
// Of a house in the official data only outline, heights and use are known. What it looks like is invented here: fitting to its use, its size and the part of the country, and always
// the same for the same house (seed: its place). Whoever shows a house says so (BAULOOK.HINWEIS).
//   BAULOOK.von(haus, { land: BAULOOK.land(packet.ort), fern, stadt: it stands in an old town }) → L            haus.dachfarbe '#8f4a34': known, not drawn by lot
//       haus.quelle 'hand': a dwelling somebody has drawn, because no map knows it, is a new one
//     { art, saat, wand: { stoff, farbe }, sockel: { stoff, farbe, hoehe }, dach: { stoff, farbe }, holz: colour of boards and soffit, rahmen, tuer, laeden (null: none): colours,
//       geschoss: height of a storey, eg: floor of the ground floor above the ground, fenster: { b, h, bruestung, achse }, kamin: true | false, ueberstand: [eaves, verge],
//       giebel: null | { stoff, farbe }: the gable above the eaves, faschen: null | colour, sprossen: 0 none, 1 a cross, 2 two bars, alter: 'alt' | 'neu', rollladen, bank: colour of the
//       window sills, tor: colour of a gate, eck: null | colour of the corner boards, fachwerk: null | { farbe, ab: 0 from the ground, 1 from the first floor } }
//   colours are linear [r, g, b] as they shall be seen in white light (the materials take the mean of their picture out, bau_wand.js)
//   BAULOOK.art(haus) → 'wohnhaus' | 'mehrfamilienhaus' | 'garage' | 'schuppen' | 'scheune' | 'gewerbe' | 'oeffentlich' | 'kirche' | 'gewaechshaus' | 'technik' (a hut of the power or
//     water works) | 'dach' (a roof on posts, open all round)
//   BAULOOK.zufall(saat) → () → 0 … 1, always the same row     BAULOOK.saat(haus)
// The colours of plaster, boards and sheet are those of today's village (world/village.js: PASTEL, BOARDS, SHEET).
import { AUSSEHEN } from './bau_aussehen.js';
import { BAUNETZ } from './bau_netz.js';
export const BAULOOK = (() => {
  const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
    // a colour as in a photo (sRGB 0 … 1) → its albedo: a white wall in the sun throws back four fifths
    ton = (c, k = 0.82) => c.map(v => lin(v) * k),
    f = (h, k = 1) => BAUNETZ.farbe(h).map(v => v * k);
  const PASTEL = [
      [0.93, 0.89, 0.78],
      [0.93, 0.84, 0.56],
      [0.92, 0.77, 0.63],
      [0.8, 0.88, 0.76],
      [0.95, 0.94, 0.91],
      [0.84, 0.83, 0.8],
      [0.93, 0.81, 0.77],
      [0.87, 0.76, 0.53],
      [0.87, 0.9, 0.86],
      [0.96, 0.92, 0.85],
    ].map(c => ton(c)),
    HELL = [PASTEL[4], PASTEL[9], PASTEL[4], PASTEL[0], PASTEL[9], PASTEL[5], PASTEL[4], PASTEL[1]],
    KLINKER = ['#8f5c4b', '#7d5043', '#9b6a55', '#6f4c44', '#a5775c', '#63504b'].map(h => f(h)),
    BRETT = ['#857a6e', '#73604a', '#948c80', '#5f4a38', '#6b5b4d'].map(h => f(h)),
    BLECH = [
      [0.8, 0.81, 0.8],
      [0.52, 0.6, 0.52],
      [0.72, 0.68, 0.62],
      [0.5, 0.3, 0.26],
      [0.45, 0.5, 0.55],
    ].map(c => ton(c, 0.85)),
    // roofs as they look from the street
    ROT = ['#8f4a34', '#9a5238', '#83412f', '#a35f43'].map(h => f(h)),
    BRAUN = ['#6b473a', '#5e4238', '#74503f'].map(h => f(h)),
    GRAU = ['#4c4d50', '#57585a', '#434549'].map(h => f(h)),
    SCHIEFER = f('#4a4e54'),
    TUER = ['#5b4330', '#6e2f27', '#2f4a3c', '#e8e6df', '#44505c', '#7a5a3a', '#3a3d41'].map(h => f(h)),
    LADEN = ['#3f5a46', '#6b3f2c', '#59708a', '#7b2f2a', '#5f6f5a', '#8a6a48'].map(h => f(h));
  // how often: brick walls, white plaster, slate (roof and gable), shutters, wood on the upper wall, red roofs (else brown and grey)
  const LAND = {
    SH: { klinker: 0.75, rot: 0.55, hell: 0.5 },
    HH: { klinker: 0.6, rot: 0.5, hell: 0.6 },
    HB: { klinker: 0.7, rot: 0.6, hell: 0.5 },
    NI: { fachwerk: 0.1, klinker: 0.62, rot: 0.65, hell: 0.45 },
    NW: { fachwerk: 0.1, klinker: 0.38, rot: 0.3, hell: 0.65, schiefer: 0.12 },
    MV: { klinker: 0.3, rot: 0.7, hell: 0.35 },
    BB: { klinker: 0.1, rot: 0.62, hell: 0.3 },
    BE: { klinker: 0.08, rot: 0.6, hell: 0.4 },
    ST: { fachwerk: 0.14, klinker: 0.12, rot: 0.68, hell: 0.25 },
    SN: { fachwerk: 0.07, klinker: 0.04, rot: 0.5, hell: 0.3, schiefer: 0.2 },
    TH: { fachwerk: 0.16, klinker: 0.03, rot: 0.55, hell: 0.25, schiefer: 0.28, giebel: 0.3 },
    HE: { fachwerk: 0.24, klinker: 0.04, rot: 0.62, hell: 0.5, schiefer: 0.12, laeden: 0.2 },
    RP: { fachwerk: 0.14, klinker: 0.05, rot: 0.45, hell: 0.6, schiefer: 0.3, laeden: 0.2 },
    SL: { klinker: 0.04, rot: 0.55, hell: 0.6, schiefer: 0.1, laeden: 0.25 },
    BW: { fachwerk: 0.13, klinker: 0.02, rot: 0.75, hell: 0.72, laeden: 0.42, holz: 0.18 },
    BY: { fachwerk: 0.05, klinker: 0.01, rot: 0.8, hell: 0.85, laeden: 0.4, holz: 0.38 },
    // parts of large states that look unlike the rest: Harz and Weser hills; Muensterland and Lower Rhine; Sauerland and Siegerland; Franconia
    'NI-S': { fachwerk: 0.2, klinker: 0.08, rot: 0.6, hell: 0.35, schiefer: 0.14, giebel: 0.2 },
    'NW-N': { fachwerk: 0.05, klinker: 0.62, rot: 0.55, hell: 0.6 },
    'NW-S': { fachwerk: 0.18, klinker: 0.04, rot: 0.15, hell: 0.75, schiefer: 0.4, giebel: 0.3 },
    'BY-N': { fachwerk: 0.15, klinker: 0.02, rot: 0.85, hell: 0.55, laeden: 0.3, holz: 0.06 },
    // Italy: all of it in sueden() below
    IT: { klinker: 0, rot: 1, hell: 1, laeden: 0 },
  };
  // the state of a place, or the part of it, or the country
  function land(ort) {
    const l = (ort && ort.bundesland) || '',
      { lat, lon } = ort || {};
    if (ort && ort.land === 'IT') return 'IT';
    if (!lat || !lon) return l;
    if (l === 'NI' && lat < 52.2) return 'NI-S';
    if (l === 'NW' && (lat > 51.65 || lon < 6.9)) return lon > 8.7 ? l : 'NW-N';
    if (l === 'NW' && lat < 51.45 && lon > 7.3) return 'NW-S';
    if (l === 'BY' && lat > 49.1) return 'BY-N';
    return l;
  }
  const inhalt = P => {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return Math.abs(s / 2);
  };
  // the same house keeps its look whichever corner its outline begins with: the seed is its middle on a half-metre grid
  const saat = d => {
    const P = d.grundriss || [[d.x || 0, d.y || 0]];
    let x = 0,
      y = 0;
    for (const p of P) ((x += p[0] / P.length), (y += p[1] / P.length));
    return (Math.imul(Math.round(x * 2) + 7919, 374761393) ^ Math.imul(Math.round(y * 2) + 104729, 668265263)) >>> 0;
  };
  function zufall(s) {
    let a = s >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------------- what kind of house: the words and codes of the official data (ALKIS 31001_…) and of OpenStreetMap, else the size ----------------
  const ART = [
    [/(ü|ue)berdach|carport|unterstand|canopy|\broof\b/, 'dach'],
    [/parkhaus|parkdeck|tiefgarage/, 'gewerbe'],
    [/gew(ä|ae)chshaus|treibhaus|greenhouse|glasshouse|274\d/, 'gewaechshaus'],
    [/garage|carport|parken|parkhaus|246\d/, 'garage'],
    [/schuppen|gartenhaus|gartenhütte|h(ü|ue)tte|laube|geräte|wochenend|shed|\bhut\b|cabin|2723|131[23]/, 'schuppen'],
    [/technik|trafo|umspann|pumpwerk|transformer|substation|\bservice\b/, 'technik'],
    [/kirche|kapelle|gottes|religi|church|chapel|304\d/, 'kirche'],
    [/scheune|stall|landwirt|land- und forst|forstwirt|barn|stable|cowshed|farm_auxiliary|sty\b|27\d\d/, 'scheune'],
    [/mehrfamilien|geschosswohn|wohnblock|wohnheim|apartments|dormitory|1020/, 'mehrfamilienhaus'],
    [
      /wohn|bauernhaus|forsthaus|ferienhaus|gasthaus|house|detached|residential|terrace|bungalow|\bfarm\b|1[012]\d\d/,
      'wohnhaus',
    ],
    [/schule|kinder|bildung|verwaltung|büro|buero$|rathaus|(ö|oe)ffentlich|kranken|klinik|sozial|kultur|feuerwehr|bahnhof|schwimm|sporthalle|schloss|burg|turm|school|office|civic|public|hospital|3[0-3]\d\d/, 'oeffentlich'], // prettier-ignore
    [/gewerbe|wirtschaft|industrie|halle|lager|werkstatt|handel|geschäft|fabrik|industrial|warehouse|retail|commercial|2\d{3}/, 'gewerbe'], // prettier-ignore
  ];
  const LADEN_WORT = /gewerbe|wirtschaft|handel|gesch(ä|ae)ft|^laden|gast|retail|commercial/i;
  const HALLE = /halle|lager|werkstatt|fabrik|industr|parkhaus|parkdeck|tiefgarage|warehouse/;
  // stadt: it stands in an old town (BAUHAUS.stadt)
  function art(d, stadt = false) {
    const w = String(d.funktion || d.nutzung || '')
        .toLowerCase()
        .replace(/^31001_/, ''),
      F = d.grundriss ? inhalt(d.grundriss) : 90,
      t = d.traufe || 3;
    let a = '';
    for (const [r, n] of ART)
      if (r.test(w)) {
        a = n;
        break;
      }
    if (!a) {
      if (F < 13 || (F < 30 && t < 2.45)) a = 'schuppen';
      else if (F < 48 && t < 3.3) a = 'garage';
      else if (F > 520 || (F > 260 && t < 3.6 && d.dach === 'flach')) a = 'gewerbe';
      else a = 'wohnhaus';
    }
    // many a list calls everything that is no dwelling a building for trade and industry: a shed, a barn, and half of an old town
    if (a === 'gewerbe') {
      const steil = d.dach !== 'flach' && d.first - t > 0.2 * Math.sqrt(F),
        halle = HALLE.test(w);
      if (F < 14 || (F < 30 && t < 2.45)) a = 'schuppen';
      else if (F < 48 && t < 3.3) a = 'garage';
      else if (!halle && F < 700 && (t > 7.2 || (steil && t > 4.4 && (stadt || F < 130)))) a = 'wohnhaus';
      else if (!halle && F < 700 && (steil || (F < 130 && d.first - t > 1.5))) a = 'scheune';
      // (a department store, a bank; four storeys of offices are no shed of sheet metal either)
      else if (!halle && ((stadt && t > 4.4) || t > 11)) a = 'oeffentlich';
    }
    if (/^laden|^tankstelle/.test(w)) a = w[0] === 't' && t > 3.9 ? 'dach' : F > 260 ? 'gewerbe' : 'wohnhaus';
    if (a === 'schuppen' && F > 95 && d.funktion !== 'laube') a = 'scheune';
    if (a === 'scheune' && F < 20 && t < 3) a = 'schuppen';
    if (a === 'technik' && F > 120) a = 'gewerbe';
    if (a === 'wohnhaus' && F < 16 && t < 3) a = 'schuppen';
    if (a === 'wohnhaus' && ((t > 8.2 && F > 150) || (t > 5.2 && F > 330))) a = 'mehrfamilienhaus';
    return a;
  }

  // ---------------- the look ----------------
  // the hut of an allotment (karte/schreber_laube.js) is no tool shed: somebody spends the summer there, has stained its boards (l), painted them (b) or had it plastered (p), and looks out of
  // a window. No two neighbours have the same wall: seventeen of them lie over the land in a pattern in which one comes again after nine metres at the earliest
  const LAUBEN = 'l8b6b4f pe6dfcd b6c7a60 la3825f pe9e7e0 l6b503d b86453a pe3d3a6 l8b8073 bd6d1c3 l7a5a45 pcfd5c2 b71828c l96775a pdcd7cf b5f6b55 pe2cdb8'.split(' '); // prettier-ignore
  function laube(L, d, r, eins) {
    const P = d.grundriss || [[d.x || 0, d.y || 0]],
      [x, y] = [0, 1].map(k => Math.floor(P.reduce((s, p) => s + p[k] / P.length, 0) / 3)),
      w = LAUBEN[(((x + 4 * y) % 17) + 17) % 17],
      farbe = f('#' + w.slice(1)),
      holz = f('#' + LAUBEN[[0, 3, 5, 10, 13][Math.floor(r[2] * 5)]].slice(1)),
      weiss = f('#dedace'),
      dunkler = k => farbe.map(v => v * k);
    L.wand = { stoff: w[0] === 'p' ? 'putz' : 'holz', farbe };
    L.giebel = w[0] === 'p' && r[20] < 0.5 ? { stoff: 'holz', farbe: holz } : null;
    L.eck = { p: null, l: dunkler(0.72), b: weiss }[w[0]];
    L.laeden = r[17] < 0.28 ? (w[0] === 'b' ? weiss : eins(LADEN, r[18])) : null;
    L.tor = L.tuer = L.laeden || (w[0] === 'p' ? holz : w[0] === 'l' && r[8] < 0.5 ? dunkler(0.75) : weiss);
    L.rahmen = f(r[7] < 0.75 ? '#eceae4' : '#5a4232');
    L.fenster = { b: 1.0, h: 0.95, bruestung: 0.95, achse: 2.7 };
    L.ueberstand = [0.3, 0.25];
    if (L.dach.stoff === 'ziegel' && /flach|pult/.test(d.dach)) L.dach = { stoff: 'bitumen', farbe: f('#54534f') };
    L.laube = true; // (its doors and windows: bau_wand_plan.js)
  }
  // Italy, as far as Sicily: plaster in the colours of sand and ochre or the bare stone of the place, pale clay tiles that hardly reach beyond the wall, tall windows with wooden shutters;
  // no timber framing, no slate, seldom a chimney
  const SUED = {
    PUTZ: ['#efe6d2', '#e9d9b6', '#e6cb9c', '#e0bd94', '#ead6c4', '#f1ece0', '#dcc7a5', '#e4bfa8'].map(h => f(h, 0.85)),
    STEIN: ['#cbbb9a', '#bfae8c', '#d3c6aa'].map(h => f(h, 0.85)),
    COPPI: ['#b98f68', '#c49c75', '#a97f5c', '#bd8a63', '#cbab86', '#b3835f'].map(h => f(h)),
    LADEN: ['#4f6b52', '#6b4a33', '#7d5a3f', '#3f5a4a', '#8c8f86', '#5b6f7a'].map(h => f(h)),
  };
  function sueden(L, d, r, eins) {
    const a = L.art,
      wohnt = /^(wohnhaus|mehrfamilienhaus|oeffentlich)$/.test(a),
      stein = a === 'scheune' ? r[1] < 0.75 : a === 'kirche' ? r[1] < 0.6 : a === 'wohnhaus' && L.alter === 'alt' && r[1] < 0.3; // prettier-ignore
    if (a === 'gewaechshaus' || a === 'dach') return;
    if (a !== 'gewerbe' || L.wand.stoff === 'putz') L.wand = stein ? { stoff: 'stein', farbe: eins(SUED.STEIN, r[2]) } : { stoff: 'putz', farbe: eins(SUED.PUTZ, r[2]) }; // prettier-ignore
    L.sockel = { stoff: L.wand.stoff === 'stein' ? 'stein' : 'putz', farbe: L.wand.farbe.map(v => v * 0.78), hoehe: Math.min(0.3, L.sockel.hoehe) }; // prettier-ignore
    L.eg = Math.min(L.eg, wohnt ? 0.18 : 0.08);
    L.fachwerk = L.giebel = L.eck = null;
    if (/^(ziegel|schiefer|eternit)$/.test(L.dach.stoff)) L.dach = { stoff: 'ziegel', farbe: eins(SUED.COPPI, r[5]) };
    L.ueberstand = [0.25, 0.08];
    L.holz = f('#8a6f55');
    L.kamin = L.kamin && r[16] < 0.3;
    L.bank = f('#cfc9bb');
    L.tuer = eins([SUED.LADEN[1], SUED.LADEN[2], SUED.LADEN[0], SUED.LADEN[3]], r[8]);
    if (wohnt) {
      L.fenster = a === 'oeffentlich' ? L.fenster : { b: 1.05, h: 1.55, bruestung: 0.75, achse: 3 + r[14] * 0.6 };
      L.sprossen = L.alter === 'alt' ? 1 : 0;
      L.faschen = r[19] < 0.25 && L.wand.stoff === 'putz' ? L.wand.farbe.map(v => v * 0.55 + 0.4) : null;
      L.laeden = a === 'wohnhaus' && r[17] < 0.6 ? eins(SUED.LADEN, r[18]) : null;
      L.rollladen = !L.laeden;
      L.rahmen = f(r[7] < 0.55 ? '#eceae4' : '#6b4a33');
    } else L.tor = eins(SUED.LADEN, r[10]);
  }
  function von(d, { land = '', fern = false, stadt = false } = {}) {
    const s = saat(d),
      z = zufall(s),
      r = Array.from({ length: 25 }, z), // (a fixed row: a new use of chance takes a new place and leaves the others as they are)
      eins = (L, k) => L[Math.min(L.length - 1, Math.floor(k * L.length))],
      G = { klinker: 0.08, rot: 0.6, hell: 0.45, schiefer: 0, giebel: 0, laeden: 0.06, holz: 0, ...(LAND[land] || {}) },
      a = art(d, stadt),
      F = d.grundriss ? inhalt(d.grundriss) : 90,
      t = d.traufe || 3,
      steil = d.first && d.first - t > 1.6 && d.dach !== 'flach',
      // one somebody has drawn by hand is in no map yet: it was built in these years, or is to be (in an old town a map just misses one)
      neubau = d.quelle === 'hand' && a === 'wohnhaus' && !stadt,
      alt = !neubau && r[0] < (stadt && steil ? 0.85 : a !== 'wohnhaus' ? 0.4 : steil ? 0.5 : 0.12);
    const L = {
      art: a,
      saat: s,
      solar: d.solar === true,
      alter: alt ? 'alt' : 'neu',
      wand: { stoff: 'putz', farbe: r[1] < G.hell ? eins(HELL, r[2]) : eins(PASTEL, r[2]) },
      sockel: {
        stoff: 'putz',
        farbe: f(eins(['#8d8880', '#7d7a75', '#9a917f', '#6f6c69', '#87796a'], r[3])),
        hoehe: 0.35,
      },
      dach: { stoff: 'ziegel', farbe: r[4] < G.rot ? eins(ROT, r[5]) : r[4] < G.rot + (1 - G.rot) * 0.5 ? eins(BRAUN, r[5]) : eins(GRAU, r[5]) }, // prettier-ignore
      holz: f(eins(['#5a4634', '#6a5644', '#e9e6de', '#4b3c30', '#8a6f55'], r[6])),
      rahmen: f(r[7] < 0.8 ? '#eceae4' : r[7] < 0.9 ? '#5a4232' : '#3b3f43'),
      tuer: eins(TUER, r[8]),
      laeden: null,
      faschen: null,
      giebel: null,
      eck: null,
      fachwerk: null,
      bank: f(r[9] < 0.55 ? '#b9b8b3' : '#8f8a82'),
      tor: f(eins(['#e6e4dd', '#8b8f92', '#5c4a3b', '#4f5459', '#7d6248'], r[10])),
      geschoss: 2.75,
      eg: 0.35,
      sprossen: 0,
      rollladen: false,
      fenster: { b: 1.0, h: 1.3, bruestung: 0.88, achse: 2.8 },
      kamin: true,
      ueberstand: [0.5, 0.3],
    };
    if (a === 'wohnhaus' || a === 'mehrfamilienhaus') {
      if (r[11] < G.klinker) {
        L.wand = { stoff: 'klinker', farbe: eins(KLINKER, r[12]) };
        L.sockel = { stoff: 'klinker', farbe: L.wand.farbe.map(v => v * 0.72), hoehe: 0.3 };
        L.bank = L.wand.farbe.map(v => v * 0.8);
      }
      if (r[13] < (G.schiefer || 0)) L.dach = { stoff: 'schiefer', farbe: SCHIEFER };
      if (alt) {
        L.fenster = { b: 0.95, h: 1.35, bruestung: 0.85, achse: 2.55 + r[14] * 0.45 };
        L.sprossen = r[15] < 0.62 ? 1 : 2;
        L.sockel.hoehe = L.eg = r[16] < 0.5 ? 0.6 : 0.42;
        const darf = a === 'wohnhaus' || (stadt && steil && F < 300);
        if (L.wand.stoff === 'putz' && darf && r[22] < (G.fachwerk || 0) * (stadt ? 3.2 : 2)) {
          L.fachwerk = {
            farbe: f(eins(['#4a3527', '#3b2c22', '#6a2f26', '#5a4030'], r[23])),
            ab: t > 4.6 && r[21] < 0.5 ? 1 : 0,
          };
          L.wand.farbe = eins([PASTEL[4], PASTEL[9], PASTEL[0]], r[2]);
          L.sockel.stoff = 'stein';
        } else if (L.wand.stoff === 'putz') {
          if (r[17] < (G.laeden || 0) * 1.6) L.laeden = eins(LADEN, r[18]);
          else if (r[17] < 0.62) L.faschen = L.wand.farbe.map(v => v * 0.55 + 0.42);
          if (r[19] < 0.45) L.sockel.stoff = 'stein';
        }
      } else {
        L.fenster = { b: 1.2, h: 1.3, bruestung: 0.88, achse: 3.1 + r[14] * 0.5 };
        L.rollladen = true;
        L.ueberstand = [0.55, 0.35];
        if (L.wand.stoff === 'putz' && r[17] < (G.laeden || 0) * 0.6) L.laeden = eins(LADEN, r[18]);
      }
      if (steil && L.wand.stoff !== 'klinker' && !L.fachwerk) {
        if (r[20] < (G.giebel || 0)) L.giebel = { stoff: 'schiefer', farbe: SCHIEFER };
        else if (r[20] < (G.giebel || 0) + (G.holz || 0)) L.giebel = { stoff: 'holz', farbe: eins(BRETT, r[21]) };
        else if (r[20] > 0.92) L.giebel = { stoff: 'holz', farbe: eins(BRETT, r[21]) };
      }
      if (t < 2.75) L.eg = L.sockel.hoehe = Math.max(0.12, Math.min(L.eg, t - 2.35));
      if (neubau) {
        // light smooth plaster, a dark roof, large windows, a floor one enters without steps; frames, door and eaves in the grey of these years, or in white
        const grau = r[7] < 0.65;
        if (L.wand.stoff === 'putz') L.wand.farbe = eins([PASTEL[4], PASTEL[9], PASTEL[4], PASTEL[5]], r[2]);
        L.dach = { stoff: 'ziegel', farbe: r[4] < G.rot * 0.45 ? eins(ROT, r[5]) : eins(GRAU, r[5]) };
        L.rahmen = f(grau ? '#3b3f43' : '#eceae4');
        L.tuer = f(grau ? '#3a3d41' : '#e8e6df');
        L.holz = f(grau ? '#4b4f52' : '#e9e6de');
        L.laeden = L.faschen = L.giebel = null;
        L.fenster = { b: 1.45, h: 1.45, bruestung: 0.75, achse: 3.3 + r[14] * 0.5 };
        L.eg = L.sockel.hoehe = Math.min(0.15, L.eg);
        L.kamin = r[16] < 0.35;
        L.ueberstand = [0.4, 0.2];
      }
      if (a === 'mehrfamilienhaus') {
        L.fenster = { b: 1.25, h: 1.35, bruestung: 0.85, achse: 3.2 + r[14] * 0.5 };
        L.eg = L.sockel.hoehe = t > 5 ? 0.75 : L.eg;
        L.geschoss = 2.8;
        L.laeden = null;
      }
    } else if (a === 'garage') {
      L.eg = 0.08;
      L.sockel.hoehe = 0.12;
      L.kamin = false;
      L.fenster = { b: 0.8, h: 0.6, bruestung: 1.35, achse: 3 };
      L.ueberstand = [0.25, 0.15];
      if (d.dach === 'flach') L.dach = { stoff: 'bitumen', farbe: f('#5d5c5a') };
    } else if (a === 'technik') {
      L.wand = { stoff: 'putz', farbe: eins(HELL, r[2]).map(v => v * 0.9) };
      L.sockel = { stoff: 'putz', farbe: f('#83817c'), hoehe: 0.3 };
      L.eg = 0.12;
      L.kamin = false;
      L.tuer = L.tor = f(r[8] < 0.5 ? '#6b7278' : '#4a5a4e');
      L.ueberstand = [0.2, 0.12];
      if (d.dach === 'flach') L.dach = { stoff: 'bitumen', farbe: f('#5d5c5a') };
    } else if (a === 'dach') {
      L.wand = r[1] < 0.75 ? { stoff: 'holz', farbe: eins(BRETT, r[2]) } : { stoff: 'lack', farbe: f('#9a9ea0') };
      if (/^tankstelle/i.test(d.funktion || '')) L.wand = { stoff: 'lack', farbe: f('#c9cbca') };
      L.sockel.hoehe = L.eg = 0;
      L.kamin = false;
      L.holz = L.wand.farbe.map(v => v * 0.9);
      L.ueberstand = [0.3, 0.2];
      if (d.dach === 'flach' || !steil) L.dach = { stoff: 'bitumen', farbe: f('#5d5c5a') };
    } else if (a === 'schuppen') {
      L.wand = r[1] < 0.86 ? { stoff: 'holz', farbe: eins(BRETT, r[2]) } : L.wand;
      L.eck = L.wand.stoff === 'holz' ? L.wand.farbe.map(v => Math.min(0.8, v * (r[3] < 0.5 ? 0.7 : 1.5))) : null;
      L.sockel = { stoff: 'putz', farbe: f('#8d8880'), hoehe: 0.06 };
      L.eg = 0.06;
      L.kamin = false;
      L.rahmen = f(r[7] < 0.6 ? '#eceae4' : '#5a4232');
      L.tuer = L.wand.farbe.map(v => v * 0.86);
      L.tor = L.tuer;
      L.sprossen = 1;
      L.fenster = { b: 0.7, h: 0.65, bruestung: 1.05, achse: 2.4 };
      L.ueberstand = [0.22, 0.18];
      if (d.dach === 'pult' || d.dach === 'flach' || t < 2.4)
        L.dach = r[4] < 0.55 ? { stoff: 'bitumen', farbe: f('#54534f') } : r[4] < 0.8 ? { stoff: 'eternit', farbe: f('#807b74') } : L.dach; // prettier-ignore
      if (d.funktion === 'laube') laube(L, d, r, eins);
    } else if (a === 'scheune') {
      L.wand = r[1] < 0.5 ? { stoff: 'holz', farbe: eins(BRETT, r[2]) } : r[1] < 0.5 + 0.3 + G.klinker ? { stoff: 'klinker', farbe: eins(KLINKER, r[2]) } : { stoff: 'putz', farbe: eins(PASTEL, r[2]).map(v => v * 0.8) }; // prettier-ignore
      L.sockel = { stoff: 'stein', farbe: f('#94846c'), hoehe: 0.5 };
      L.eg = 0.05;
      L.kamin = false;
      L.giebel = L.wand.stoff === 'holz' ? null : r[20] < 0.6 ? { stoff: 'holz', farbe: eins(BRETT, r[21]) } : null;
      L.eck = L.wand.stoff === 'holz' ? L.wand.farbe.map(v => v * 0.8) : null;
      L.rahmen = f('#5a4b3c');
      L.tor = eins(BRETT, r[10]).map(v => v * 0.8);
      L.tuer = L.tor;
      L.sprossen = 1;
      L.fenster = { b: 0.8, h: 0.6, bruestung: 1.5, achse: 3.6 };
      if (r[4] > 0.7) L.dach = { stoff: 'eternit', farbe: f('#8a857d') };
    } else if (a === 'gewerbe') {
      L.wand = r[1] < 0.62 ? { stoff: 'blech', farbe: eins(BLECH, r[2]) } : { stoff: 'putz', farbe: eins(HELL, r[2]) };
      L.sockel = { stoff: 'putz', farbe: f('#83817c'), hoehe: 0.4 };
      L.eg = 0.1;
      L.kamin = false;
      L.geschoss = F > 400 ? 3.6 : 3.2;
      L.rahmen = f(r[7] < 0.6 ? '#dfe0de' : '#4a5055');
      L.tuer = f('#5a6167');
      L.tor = f(eins(['#d8d9d6', '#8b9298', '#3f5a78', '#c9c5ba'], r[10]));
      L.fenster = { b: 2.2, h: 1.0, bruestung: 1.35, achse: 4.8 };
      L.dach = d.dach === 'flach' || !steil ? { stoff: 'bitumen', farbe: f('#66645f') } : { stoff: 'blech', farbe: eins(BLECH, r[5]) }; // prettier-ignore
      L.ueberstand = [0.15, 0.1];
    } else if (a === 'oeffentlich') {
      L.eg = L.sockel.hoehe = 0.45;
      // storeys as high as the wall divides: a villa turned museum has two low ones where a school has high ones; one storey under high eaves is a hall with tall windows
      const n = Math.max(1, Math.round((t - L.eg) / 3.4)),
        hoch = Math.max(2.55, Math.min(3.9, (t - L.eg) / n));
      L.geschoss = hoch;
      L.fenster = { b: 1.5, h: n > 1 ? Math.min(1.7, hoch - 1.2) : Math.max(1.3, Math.min(2.4, hoch - 1.4)), bruestung: 0.85, achse: 2.9 }; // prettier-ignore
      if (r[11] < G.klinker) L.wand = { stoff: 'klinker', farbe: eins(KLINKER, r[12]) };
      if (/burg|turm/i.test(d.funktion || '')) L.wand = { stoff: 'stein', farbe: f('#a3957c') };
      L.laeden = null;
    } else if (a === 'kirche') {
      L.wand = r[11] < G.klinker * 1.2 ? { stoff: 'klinker', farbe: eins(KLINKER, r[12]) } : { stoff: 'putz', farbe: PASTEL[9] }; // prettier-ignore
      L.sockel = { stoff: 'stein', farbe: f('#94846c'), hoehe: 0.8 };
      L.fenster = { b: 1.1, h: 3.4, bruestung: 1.8, achse: 4.2 };
      L.geschoss = 8;
      L.eg = 0.3;
      L.sprossen = 2;
      L.kamin = false;
      L.rahmen = f('#54504a');
      L.tuer = f('#4b382a');
    } else if (a === 'gewaechshaus') {
      L.wand = { stoff: 'glas', farbe: [1, 1, 1] };
      L.dach = { stoff: 'glas', farbe: [1, 1, 1] };
      L.sockel.hoehe = 0.2;
      L.eg = 0.05;
      L.kamin = false;
      L.ueberstand = [0.05, 0.05];
    }
    if (a === 'schuppen' || a === 'scheune') L.bank = (L.eck || L.rahmen).map(v => v * 0.9);
    if (land === 'IT') sueden(L, d, r, eins);
    // a house of trade: shop windows on the ground floor
    if (/^(wohn|mehr|oeff)/.test(a) && LADEN_WORT.test(d.funktion || '') && t > 4.4 && r[24] < 0.7)
      L.schaufenster = true;
    // the colour its tiles have in the aerial photo (welt/dachfarbe.js) goes before the lot; nobody has red slate
    if (d.dachfarbe && !(neubau && d.dachfarbeGeschaetzt) && /^(ziegel|schiefer)$/.test(L.dach.stoff)) {
      const c = f(d.dachfarbe);
      L.dach = { stoff: c[0] > 1.6 * c[2] ? 'ziegel' : L.dach.stoff, farbe: c };
    } else if (d.dachfarbe && d.funktion === 'laube') L.dach = { ...L.dach, farbe: f(d.dachfarbe) };
    if (fern) L.fern = true;
    // … and what somebody knows of the house before all of it (bau_aussehen.js)
    return d.aussehen ? AUSSEHEN.auf(L, d.aussehen) : L;
  }
  const HINWEIS = 'Farben, Fenster und Türen sind geschätzt. Die amtlichen Daten kennen nur Umriss, Höhe und Dachform.';
  return { von, art, land, saat, zufall, inhalt, HINWEIS, LAND };
})();
