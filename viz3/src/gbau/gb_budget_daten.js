// ===================== natur-budget 1: what makes a building better – options, prices, hours, years (GBBDAT, pure, imports nothing) =====================
// Falko, 22.12.2026, 23:04: „Umso höher das Budget pro Gebäude, desto besser wird es. Bei weniger Budget geht es hauptsächlich um die Funktionen,
// bei mehr Budget bessere Funktionen, mehr Standhaftigkeit, aber ein besseres Aussehen, Langlebigkeit, höhere Qualität und so weiter.“
// The catalogue knows the big choices (foundation, roofing, cladding, door, windows, porch, gutter). What a carpenter spends the rest of the money on
// was missing: the kind of wood, stronger rafters, a stone base, flashings, insulation, an oak floor, glazing bars, a lantern, copper, shutters, smith's
// ironwork, carved barge boards, knee braces with oak pegs. Each is an option of its own (q…), shows in the model (gb_budget_bau.js, gb_budget_3d.js),
// stands in the timber and material list with its price, and is what the rules of gb_budget.js buy.
// Without a value an option is „as ever“: a plan from before looks and costs what it did.
export const GBBDAT = (() => {
  // ---------------------------------------------------------------- the options ----------------------------------------------------------------
  const OPT = {
    qHolz: [
      { id: 'fichte', name: 'Fichte, sägerau' },
      { id: 'laerche', name: 'Lärche, gehobelt' },
    ],
    qGeruest: [{ id: 'laerche', name: 'Gerüst aus Lärche' }],
    qBalken: [{ id: 'stark', name: 'Sparren 8 × 16 cm, Pfosten 12 × 12 cm' }],
    qAnker: [{ id: 'erd', name: 'Windanker an den Ecken' }],
    qSockel: [{ id: 'stein', name: 'Sockel aus Feldsteinen' }],
    qDeck: [{ id: 'biber', name: 'Biberschwanz, doppelt gedeckt' }],
    qBlech: [{ id: 'zink', name: 'Abdeckbleche über Fenstern und Tür' }],
    qDaemm: [{ id: 'faser', name: '6 cm Holzfaser, innen verkleidet' }],
    qBoden: [{ id: 'eiche', name: 'Dielen aus Eiche' }],
    qSprossen: [{ id: 'kreuz', name: 'Fenster mit Sprossen' }],
    qLicht: [{ id: 'laterne', name: 'Laterne neben der Tür' }],
    qRinne: [{ id: 'kupfer', name: 'Rinne aus Kupfer, Fass aus Eiche' }],
    qEisen: [{ id: 'schmied', name: 'Beschläge vom Schmied' }],
    qLaden: [{ id: 'klapp', name: 'Klappläden und Blumenkästen' }],
    qZier: [{ id: 'schnitt', name: 'Geschnitzte Ortgangbretter' }],
    qHahn: [{ id: 'hahn', name: 'Wetterhahn aus Kupfer' }],
    qVerb: [{ id: 'zapfen', name: 'Kopfbänder, mit Eiche verzapft' }],
    qBank: [{ id: 'rest', name: 'Bank aus Resten vor dem Haus' }],
  };
  const KEYS = Object.keys(OPT);
  const glasig = (T, r) => (r.wand || T.def.wand) === 'glas';
  // where an option makes sense (T: the type, r: its options so far)
  const PASST = {
    qHolz: () => true,
    qGeruest: T => T.kind === 'offen', // (in a house the frame stands dry: spruce is right there)
    qBalken: (T, r) => r.deck !== 'glas' && r.dach !== 'pergola',
    qAnker: (T, r) => T.kind === 'haus' && (r.fund === 'platten' || r.fund === 'punkt'), // (screws and a slab hold by themselves)
    qSockel: T => T.kind === 'haus' && !T.anbau,
    qDeck: (T, r) => r.deck === 'ziegel' && r.form !== 'giebel',
    qBlech: (T, r) => T.kind === 'haus' && !glasig(T, r),
    qDaemm: (T, r) => T.kind === 'haus' && !glasig(T, r) && r.innen !== 'sauna',
    qBoden: (T, r) => T.kind === 'haus' && !['orangerie', 'gewaechshaus'].includes(r.innen),
    qSprossen: (T, r) => T.kind === 'haus' && !glasig(T, r),
    qLicht: (T, r) => T.kind === 'haus' && !glasig(T, r),
    qRinne: (T, r) => !!r.regen,
    qEisen: (T, r) => T.kind === 'haus' && !glasig(T, r),
    qLaden: (T, r) => T.kind === 'haus' && !glasig(T, r),
    qZier: (T, r) => r.dach === 'sattel' && r.deck !== 'glas',
    qHahn: (T, r) => r.dach === 'sattel' && r.deck !== 'glas',
    qVerb: (T, r) => T.kind === 'haus' && r.veranda > 0,
    qBank: (T, r) => T.kind === 'haus' && !glasig(T, r) && !T.anbau && r.innen !== 'schuppen',
  };
  const klemm = (v, a, b) => Math.max(a, Math.min(b, v));
  // what the budget itself remembers in a plan: e – the sum in euro, v – what it set the last time (what differs from it now was chosen by hand),
  // fest – what stays as it is, gr – the size wished when the money only reached for a smaller one
  function budgetOk(b) {
    // (no sum: a building as the library set it – it has its level, and costs what it costs)
    if (!b || typeof b !== 'object' || Array.isArray(b) || (!Number.isFinite(b.e) && typeof b.s !== 'string'))
      return null;
    const r = Number.isFinite(b.e) ? { e: Math.round(klemm(b.e, 0, 99999)) } : {},
      name = k => typeof k === 'string' && /^[a-zA-Z]{1,12}$/.test(k);
    if (b.v && typeof b.v === 'object' && !Array.isArray(b.v)) {
      const v = {};
      for (const k of Object.keys(b.v).slice(0, 40)) {
        const w = b.v[k];
        if (k === 'stark' && w && typeof w === 'object') {
          // the strengthening against snow and storm (gbau/gb_last_bau.js cleans it where it is used): numbers, or two in a row
          const e = Object.entries(w).filter(([q, x]) => /^[a-z]$/.test(q) && [x].flat().every(Number.isFinite));
          v.stark = Object.fromEntries(e.map(([q, x]) => [q, Array.isArray(x) ? x.slice(0, 2) : x]));
        } else if (
          name(k) &&
          (w === null || typeof w === 'boolean' || Number.isFinite(w) || (typeof w === 'string' && w.length <= 24))
        )
          v[k] = w;
      }
      r.v = v;
    }
    const L = Array.isArray(b.fest) ? [...new Set(b.fest.filter(name))].slice(0, 30) : [];
    if (L.length) r.fest = L;
    if (typeof b.s === 'string' && /^[a-z]{3,12}\+?$/.test(b.s)) r.s = b.s; // the level it bought, a '+' when it reached for more
    if (Array.isArray(b.gr) && b.gr.length === 2 && b.gr.every(q => Number.isFinite(q) && q > 0.3 && q < 40))
      r.gr = b.gr.slice();
    return r;
  }
  // GBKAT.opts: the options of this file, kept where they are valid and make sense; a choice the type brings itself (T.wahl) of the same name wins
  function opts(T, o, r) {
    if (!o || (T.kind !== 'haus' && T.kind !== 'offen')) return r;
    const nein = new Set([...(T.fest || []), ...(T.wahl || []).map(e => e.k)]);
    for (const k of KEYS) if (!nein.has(k) && OPT[k].some(e => e.id === o[k]) && PASST[k](T, r)) r[k] = o[k];
    const b = budgetOk(o.budget);
    if (b) r.budget = b;
    return r;
  }
  // ---------------------------------------------------------------- how it looks ----------------------------------------------------------------
  const STEIN = 0.3; // the floor frame's height over the ground on a base of stone (without: 12 cm)
  // a painted or natural board by its wood: rough spruce takes the paint unevenly and is paler, planed larch is warmer and smoother
  const RAU = {
    fichte: { hell: 1.04, rot: 0.98, wear: 0.24, rauh: 0.96 },
    '': { hell: 0.88, rot: 1.12, wear: 0.08, rauh: 0.82 }, // Douglas fir: redder, a little darker
    laerche: { hell: 1.02, rot: 1.05, wear: 0.05, rauh: 0.74 },
  };
  const NATUR = new Set(['natur', 'honig']); // the wood itself shows: its own colour
  // is this a building money was thought about – drawn board by board and tile by tile (gb_budget_fein.js)? One without looks as before
  const hat = o => !!o && (!!o.budget || KEYS.some(k => o[k]));
  // the photo of boards its walls take (gb_budget_3d.js): rough spruce that of weathered wood, unpainted larch and Douglas fir that of larch with its
  // knots (burnt larch: the charred one), everything else the painted boards; [a board's width in it in metres, how many boards it has]
  const FOTO = { paintwood: [1.8 / 21, 21], weatherwood: [0.3, 5], larch: [1.89 / 13, 13], char: [0.16, 5] },
    ROH = new Set(['natur', 'honig', 'grau']);
  const foto = o =>
    (o.alter === 'grau' || o.alter === 'moos') && ROH.has(o.farbe)
      ? 'weatherwood'
      : o.qHolz === 'fichte'
        ? 'weatherwood'
        : ROH.has(o.farbe)
          ? 'larch'
          : o.qHolz === 'laerche' && o.farbe === 'schwarz'
            ? 'char'
            : 'paintwood';
  function brett(F, holz) {
    const q = RAU[holz || ''];
    if (!q) return null;
    const c = [(F.hex >> 16) & 255, (F.hex >> 8) & 255, F.hex & 255],
      n = NATUR.has(F.id) ? 1 : 0.35, // under paint only a breath of it
      f = [1 + (q.hell * q.rot - 1) * n, 1 + (q.hell - 1) * n, 1 + (q.hell * (2 - q.rot) - 1) * n],
      v = c.map((e, i) => Math.round(klemm(e * f[i], 0, 255)));
    return { hex: (v[0] << 16) | (v[1] << 8) | v[2], wear: q.wear, rauh: q.rauh };
  }
  // ---------------------------------------------------------------- prices ----------------------------------------------------------------
  // Guide values of 2026 for material from a builders' merchant, a saw mill, a tinsmith – ours („Annahme“) where no source is named. Checked against
  // baustoffshop.de „Gartenhaus Dacheindeckung“ (read 22.12.2026): roofing felt 5–10, shingles 10–20, tiles 15–30, sedum 25–35 €/m².
  // clean-invoice.com „Dachziegel-Arten“ (March 2026, read 23.12.2026): plain tiles 40–80 €/m² (35–40 a square metre laid double), 60–80 years, other clay
  // tiles 25–50; „Fundament gießen“ (March 2026): strips 50–100 € a metre for one who does it himself, concrete in sacks 100–200 €/m³; sanier.de
  // „Dachrinnen“ (April 2025): gutters of zinc from 8 €, of copper from 20 € a metre.
  const FASSADE = { fichte: 15, laerche: 37 }, // per m²; without: 26 (gb_liste.js PREIS.fassade_m2, Douglas fir, planed)
    BLOCK = { fichte: 33, laerche: 60 }, // … without: 42
    ROHBAU = { fichte: 1, laerche: 1 }; // the frame stays spruce: it stands dry
  // rows of this file in the list, by the beginning of their name (no other row may begin so – the unit test looks through every type): [€ per unit, is it wood one can saw oneself, hours per unit]
  const ZEILEN = [
    ['Natursteinsockel', 72, false, 2.6],
    ['Streifenfundament (Beton', 62, false, 1.5],
    ['Blockstufe aus Naturstein', 58, false, 1],
    ['Windanker', 28, false, 0.4], // (as in gb_last_bau.js)
    ['Bank aus Resten', 0, true, 1.5],
    ['Biberschwanzziegel, doppelt gedeckt', 52, false, 0.35],
    ['Firstziegel in Mörtel', 17, false, 0.3],
    ['Kiesstreifen am Rand', 6, false, 0.2],
    ['Dachrinne (halbrund, Kupfer)', 36, false, 0.1],
    ['Fallrohr (Kupfer)', 32, false, 0],
    ['Regenfass aus Eiche', 135, false, 0.3],
    ['Abdeckblech (', 9.5, false, 0.35],
    ['Dämmung aus Holzfaser, 6 cm', 15, false, 0.35],
    ['Innenverkleidung (Profilbretter 12 mm)', 15, true, 0.55],
    ['Dielen Eiche', 64, true, 0.25],
    ['Sprossen für ein Fenster', 32, false, 1.2],
    ['Laterne neben der Tür', 68, false, 0.8],
    ['Bänder, Riegel und Griff', 92, false, 1],
    ['Klappläden aus Lärche', 74, true, 3],
    ['Blumenkasten aus Lärche', 26, true, 0.8],
    ['Geschnitztes Ortgangbrett', 11, true, 0.9],
    ['Giebelspieß', 24, true, 1.5],
    ['Wetterhahn aus Kupfer', 145, false, 1.5],
    ['Traufstreifen aus Kies', 4, false, 0.25],
    ['Gesims über Fenstern', 7, true, 0.3],
    ['Holznägel aus Eiche', 0.9, false, 0.25],
  ];
  const zeile = b => ZEILEN.find(e => b.startsWith(e[0])) || null;
  const SCHALUNG = ['Boden-Deckel-Schalung', 'Stülpschalung', 'Blockbohlen', 'Schalung der Brüstung'];
  // … and what its rows are called in the list, so that one buys the right boards
  const HOLZ = { fichte: 'Fichte sägerau', '': 'Douglasie', laerche: 'Lärche gehobelt' };
  // beams of larch cost about 1.050 € per m³ against 560 for spruce (assumed)
  const balken = o => (o && o.qGeruest === 'laerche' ? 1.9 : 1);
  // GBLISTE.preis asks here first: [euro, is it wood] or null
  function preis(r, o) {
    if (r.q) return null;
    if (o && o.qHolz && r.kat === 'Wände' && SCHALUNG.some(s => r.bez.startsWith(s)))
      return [r.m2 * (o.wand === 'block' ? BLOCK : FASSADE)[o.qHolz] * (o.wand === 'stulp' ? 1.16 : 1), true];
    const z = zeile(r.bez);
    return z ? [r.m2 * z[1], z[2]] : null;
  }
  // the hours the rows of this file take on top of the building's own (gbau/gb_projekte.js arbeit)
  const stunden = L => L.reduce((s, r) => (r.q ? s : s + ((zeile(r.bez) || [])[3] || 0) * r.m2), 0);
  // what a carpenter asks: 65–95 € an hour with tax, 10–20 % less in the east and in the country (clean-invoice.com „Handwerker-Stundenlohn“,
  // March 2026, read 22.12.2026) – and he is faster than somebody who does it for the first time (assumed)
  const HAND = { std: 70, tempo: 0.55 };
  // ---------------------------------------------------------------- years ----------------------------------------------------------------
  // How long a part does its work before it must be done anew. q: where the number comes from.
  const QUELLE = {
    shk: 'HaustechnikDialog, „Technische Lebensdauer“ (gelesen 22.12.2026)',
    fh: 'fertighaus.de, „Lebensdauer von Bauteilen“ nach BBSR und älteren Tabellen (gelesen 22.12.2026)',
    bs: 'baustoffshop.de, „Gartenhaus Dacheindeckung“ (gelesen 22.12.2026)',
    an: 'Annahme',
  };
  const DACH = {
    pappe: [20, 'bs'], // „rund 20 Jahre“; shk: 20–30
    schindel: [25, 'an'], // „länger als Dachpappe“ (bs)
    well: [30, 'an'],
    blech: [40, 'shk'], // zinc roofs 10–40, cladding of zinc 30–60 (fh)
    gruen: [40, 'an'], // the roots shade the sealing
    ziegel: [80, 'shk'], // plain tiles 60–80 (clean-invoice.com, March 2026)
    glas: [30, 'shk'], // glass in its rebate 20–40
  };
  // cladding: softwood in the weather 40–50 years, hardwood 60–80 (fh) – with a roof that shelters it, behind paint or as heartwood
  const WAND = { fichte: [30, 'an'], '': [45, 'fh'], laerche: [60, 'an'] };
  const GERUEST = { '': [30, 'an'], laerche: [50, 'an'] }; // posts and beams under a roof, open to wind and rain
  const FUND = {
    platten: [15, 'an'], // frost lifts them: level them anew
    punkt: [50, 'an'],
    schraub: [50, 'an'],
    beton: [80, 'shk'],
    streifen: [80, 'shk'],
  };
  const RINNE = { zink: [30, 'shk'], kupfer: [50, 'shk'] };
  // a new coat of paint: every so many years, € and hours per m² of wall (assumed; wood paint outside 3–5 years by shk, thick and rough-sawn longer)
  const ANSTRICH = {
    rot: [9, 1.6, 0.25],
    ocker: [8, 1.8, 0.25],
    gruen: [8, 1.8, 0.25],
    blau: [7, 1.8, 0.25],
    weiss: [6, 2, 0.28],
    honig: [5, 1.4, 0.2],
    schwarz: [15, 1, 0.15],
  };
  // ---------------------------------------------------------------- the building plan ----------------------------------------------------------------
  // the strip foundation in two steps (gbau/gb_werk.js streifen)
  const zahl = (v, n = 1) => v.toFixed(n).replace('.', ',');
  const STREIFEN = {
    graben: c => ({
      titel: 'Gräben für die Streifen ausheben',
      was: `Unter den Außenwänden und unter der Mitte 30 cm breite Gräben ziehen, 80 cm tief, zusammen ${zahl(c.l)} m. Das sind ${zahl(c.m3)} m³ Erde oder etwa ${c.karren} Schubkarren. Der gute Boden kommt auf einen eigenen Haufen.`,
      achten: 'Die Wände der Gräben stehen gerade, und unten liegt keine lockere Erde mehr.',
      fehler: 'Bei 50 cm aufhören. Der Frost kommt darunter und drückt die Ecke hoch.',
      sicher: 'Vorher klären, ob dort Leitungen liegen. Offene Gräben über Nacht abdecken.',
      werkzeug: ['Spaten', 'schmale Schaufel', 'Schubkarre', 'Schnur', 'Meterstab'],
      material: [],
    }),
    giessen: c => ({
      titel: 'Streifen bewehren und betonieren',
      was: `Vier Stäbe Baustahl je Streifen auf Abstandhalter legen. Dann ${zahl(c.m3)} m³ Beton in einem Zug einfüllen, mit einer Latte stochern und oben abziehen. So viel fertig gemischt liefern lassen. In den frischen Beton alle 1,5 m eine Gewindestange stellen: Daran wird der Boden festgeschraubt.`,
      achten: 'Alle Streifen haben oben dieselbe Höhe, gemessen mit Schlauchwaage oder Laser.',
      fehler: 'An zwei Tagen gießen. An der Naht reißt der Streifen später.',
      sicher: 'Frischer Beton ätzt. Gummistiefel und Handschuhe tragen.',
      werkzeug: ['Schaufel', 'Abziehlatte', 'Bolzenschneider', 'Schlauchwaage'],
      material: [
        `${zahl(c.m3)} m³ Beton C20/25`,
        `${Math.ceil(c.l * 4.2)} m Baustahl 10 mm`,
        `${Math.max(4, Math.ceil(c.l / 1.5))} Gewindestangen M12`,
        'Folie zum Abdecken',
      ],
    }),
  };
  // What is built of this file, step by step (gbau/gb_werk.js rest): bt – the names of the parts, worte – what is said to a beginner
  const SCHRITTE = [
    {
      id: 'windanker',
      ph: 2,
      bt: ['Windanker', 'Ankerband'],
      worte: {
        titel: 'Vier Windanker gegen den Sturm',
        was: 'Neben jeder Ecke eine Erdschraube von 80 cm ganz in die Erde drehen und mit einem Stahlband an den äußeren Bodenbalken schrauben. Auf Platten steht das Haus sonst nur durch sein Gewicht.',
        achten: 'Das Band ist straff, bevor die Wände stehen.',
        fehler: 'Den Anker in den Kies der Platten drehen. Halt gibt nur gewachsener Boden daneben.',
        werkzeug: ['Eisenstange zum Drehen', 'Akkuschrauber', 'Wasserwaage'],
      },
    },
    {
      id: 'sockel',
      ph: 1,
      bt: ['Sockelstein', 'Sockelfuge'],
      worte: {
        titel: 'Sockel aus Feldsteinen mauern',
        was: 'Rundum einen Spaten tief ausheben und Kies hineinstampfen. Darauf zwei Lagen Feldsteine in Trasszementmörtel setzen, die flachste Seite nach außen, die großen Steine an die Ecken.',
        achten: 'Die Oberkante liegt überall auf gleicher Höhe, und keine Fuge läuft durch beide Lagen.',
        fehler: 'Rundum dicht mauern. Zwei handgroße Löcher je Seite bleiben offen, sonst fault der Boden von unten.',
        werkzeug: ['Kelle', 'Fäustel', 'Wasserwaage', 'Schnur'],
      },
    },
    {
      id: 'verzapfen',
      ph: 3,
      bt: ['Verandakopfband', 'Holznagel'],
      worte: {
        titel: 'Kopfbänder verzapfen',
        was: 'Die geschwungenen Kopfbänder zwischen Pfosten und Rähm einpassen, durchbohren und mit Holznägeln aus Eiche festschlagen. Die Bohrung im Zapfen sitzt 2 mm näher am Pfosten, so zieht der Nagel die Fuge zu.',
        achten: 'Der Pfosten steht im Lot, bevor der erste Nagel sitzt.',
        fehler: 'Nägel aus feuchtem Holz nehmen. Sie schwinden, und die Verbindung klappert nach dem ersten Sommer.',
        werkzeug: ['Stechbeitel', 'Klopfholz', 'Bohrer 20 mm', 'Japansäge'],
      },
    },
    {
      id: 'pappleisten',
      ph: 5,
      bt: ['Pappleiste'],
      worte: {
        titel: 'Leisten auf die Dachpappe',
        was: 'Alle 85 cm eine Dachlatte von der Traufe zum First auf die Pappe schrauben, durch in die Schalung. Vorher unter jede Schraube einen Tupfen Bitumenkleber.',
        achten: 'Die Leisten laufen mit dem Wasser, nie quer dazu.',
        fehler: 'Die Pappe nur am Rand nageln. Der erste Sturm fährt darunter und reißt sie in einem Stück ab.',
        werkzeug: ['Akkuschrauber', 'Säge', 'Leiter', 'Bitumenkleber'],
      },
    },
    {
      id: 'kiesrand',
      ph: 5,
      bt: ['Kiesstreifen'],
      worte: {
        titel: 'Kies an den Rand des Gründachs',
        was: 'Rundum einen Streifen von 16 cm ohne Erde lassen und mit gewaschenem Kies füllen. Er hält den Rand frei und das Wasser läuft in die Rinne.',
        achten: 'Der Kies liegt tiefer als die Kante des Dachs.',
        fehler:
          'Die Erde bis an die Kante ziehen. Wurzeln kriechen dann unter das Blech, und der Regen spült sie herunter.',
        werkzeug: ['Eimer', 'Schaufel', 'Leiter'],
      },
    },
    {
      id: 'zierbretter',
      ph: 5,
      bt: ['Zierbrett', 'Giebelspieß'],
      worte: {
        titel: 'Zierbretter und Giebelspieße',
        was: 'Die ausgesägten Bretter vor die Ortgangbretter schrauben, von der Traufe zum First. Der Giebelspieß deckt am First die Fuge zwischen beiden.',
        achten: 'Links und rechts beginnt das Muster gleich, am First treffen sich zwei halbe Bögen.',
        fehler: 'Erst schrauben, dann streichen. Die Schnittkanten ziehen Wasser und müssen vorher Farbe haben.',
        werkzeug: ['Stichsäge', 'Schleifpapier', 'Akkuschrauber', 'Leiter'],
      },
    },
    {
      id: 'wetterhahn',
      ph: 5,
      bt: ['Wetterhahn'],
      worte: {
        titel: 'Wetterhahn auf den First',
        was: 'Den Hahn nach der Zeichnung aus 1 mm Kupferblech schneiden und auf ein Rohr nieten. Das Rohr dreht sich auf einer Stange, die durch den First in den Giebelbalken geschraubt ist.',
        achten: 'Der Schwanz hat mehr Fläche als der Kopf, sonst zeigt er falsch herum.',
        fehler: 'Das Loch im Dach offen lassen. Um die Stange gehört eine Manschette aus Blei oder Gummi.',
        werkzeug: ['Blechschere', 'Nietzange', 'Bohrer', 'Dachleiter'],
      },
    },
    {
      id: 'traufstreifen',
      ph: 7,
      bt: ['Traufstreifen'],
      worte: {
        titel: 'Kies rund um das Haus',
        was: 'Rundum einen Streifen 30 cm breit und 15 cm tief ausheben, ein Vlies hineinlegen und mit grobem Kies füllen. Der Regen vom Dach versickert dort und spritzt nicht an die Wand.',
        achten: 'Der Streifen fällt ein wenig vom Haus weg.',
        fehler: 'Rasen bis an das Haus wachsen lassen. Er hält das Holz nass, und der Mäher stößt an den Sockel.',
        werkzeug: ['Spaten', 'Schubkarre', 'Rechen'],
      },
    },
    {
      id: 'daemmen',
      ph: 6,
      bt: ['Dämmung', 'Innenverkleidung', 'Innendecke'],
      worte: {
        titel: 'Dämmen und innen verkleiden',
        was: 'Holzfasermatten einen Zentimeter größer zuschneiden und zwischen die Pfosten und Sparren klemmen. Darüber eine Dampfbremse aus Papier, die Stöße verklebt, dann die Profilbretter.',
        achten: 'Die Matten klemmen ohne Lücke, und auf dem Papier ist kein Loch mehr offen.',
        fehler: 'Folie statt Papier nehmen. Feuchtes Holz kann dann nach innen nicht mehr trocknen.',
        werkzeug: ['Dämmstoffmesser', 'Tacker', 'Kappsäge', 'Akkuschrauber'],
      },
    },
    {
      id: 'bleche',
      ph: 6,
      bt: ['Abdeckblech', 'Sprosse', 'Gesims'],
      worte: {
        titel: 'Bleche und Sprossen',
        was: 'Über jede Fasche und auf jedes Fensterbrett ein gekantetes Blech setzen, vorn mit einer Tropfkante. Die Sprossen einpassen und mit Stiften sichern.',
        achten: 'Das Blech fällt nach außen, und ein Tropfen am Rand läuft nicht zurück ans Holz.',
        fehler:
          'Das Blech mit Silikon ankleben. Es arbeitet in der Sonne und reißt sich los, zwei Stifte unter der Schalung halten es.',
        werkzeug: ['Blechschere', 'Hammer', 'Feinsäge'],
      },
    },
    {
      id: 'laeden',
      ph: 6,
      bt: ['Klappladen', 'Blumenkasten'],
      worte: {
        titel: 'Klappläden und Blumenkästen',
        was: 'Die Kloben neben den Fenstern anschrauben, die Läden einhängen und offen feststellen. Unter die Fensterbretter kommen die Kästen auf zwei Konsolen, mit Löchern im Boden und einer Schicht Blähton.',
        achten: 'Beide Läden schließen über dem Fenster mit 5 mm Fuge.',
        fehler: 'Die Kästen direkt an die Schalung schrauben. Dahinter bleibt es nass, zwei Finger Luft genügen.',
        werkzeug: ['Akkuschrauber', 'Wasserwaage', 'Bohrer 8 mm'],
      },
    },
    {
      id: 'laterne',
      ph: 6,
      bt: ['Laterne'],
      worte: {
        titel: 'Laterne neben die Tür',
        was: 'Die Wandplatte auf Augenhöhe neben die Türklinke schrauben. Ohne Strom im Garten bekommt sie eine Kerze oder eine Leuchte mit Akku.',
        achten: 'Die offene Tür schlägt nicht dagegen.',
        fehler: 'Eine Kerze in eine Laterne ohne Dach und Glas stellen. Holz und Flamme brauchen Abstand.',
        werkzeug: ['Akkuschrauber', 'Bleistift'],
      },
    },
    {
      id: 'bank',
      ph: 8,
      bt: ['Bank'],
      worte: {
        titel: 'Eine Bank aus Resten',
        was: 'Zwei Stammstücke auf gleiche Höhe sägen, 40 cm. Das breiteste übrige Brett darauf, von oben je zwei lange Schrauben ins Hirnholz, die Köpfe versenkt.',
        achten: 'Sie wackelt nicht, auch wenn man sich an das Ende setzt.',
        fehler: 'Die Stücke nass in die Erde stellen. Auf einem Stein oder einer Platte halten sie Jahre länger.',
        werkzeug: ['Säge', 'Akkuschrauber', 'Wasserwaage'],
      },
    },
    // v25-roboter: a greenhouse that airs, shades and waters itself (pflege/rob_glas.js)
    {
      id: 'luefter',
      ph: 6,
      bt: ['Dachfenster', 'Schattentuch', 'Umluft'],
      worte: {
        titel: 'Dachfenster, Tuch und Umluft',
        was: 'Zwei Rahmen zwischen die Sparren setzen, die Fenster oben einhängen, darunter den Wachszylinder anschrauben. Unter den Sparren drei Drähte spannen und das Schattentuch daran aufhängen. Der Lüfter kommt hinten unter den First.',
        achten: 'Kalt sind die Fenster dicht zu. An einem warmen Mittag stehen sie nach einer Viertelstunde offen.',
        fehler: 'Den Zylinder in die Sonne hängen. Er soll die Luft messen, nicht das Licht.',
        werkzeug: ['Akkuschrauber', 'Drahtspanner', 'Schraubendreher'],
      },
    },
    {
      id: 'tropfrohr',
      ph: 8,
      bt: ['Tropfrohr'],
      worte: {
        titel: 'Tropfrohr ins Beet',
        was: 'Das Rohr an den Pflanzen entlanglegen, an jeder einen Tropfer eindrücken und die Enden verschließen. Von Beet zu Beet läuft es an der Rückwand am Boden entlang.',
        achten: 'Nach einer Stunde ist unter jedem Tropfer ein dunkler Fleck, so groß wie ein Teller.',
        fehler: 'Ohne Filter anschließen. Ein Sandkorn genügt, und eine Tomate bekommt nichts mehr.',
        werkzeug: ['Lochzange', 'Schere'],
      },
    },
  ];
  return {
    SCHRITTE,
    STREIFEN,
    SCHALUNG,
    HOLZ,
    balken,
    OPT,
    KEYS,
    PASST,
    STEIN,
    ZEILEN,
    FASSADE,
    ROHBAU,
    HAND,
    QUELLE,
    JAHRE: { dach: DACH, wand: WAND, geruest: GERUEST, fund: FUND, rinne: RINNE },
    ANSTRICH,
    opts,
    budgetOk,
    brett,
    hat,
    foto,
    FOTO,
    ROH,
    preis,
    stunden,
    name: (k, id) => ((OPT[k] || []).find(e => e.id === id) || {}).name || '',
  };
})();
