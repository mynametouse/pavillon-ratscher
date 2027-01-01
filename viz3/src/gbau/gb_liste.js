// ===================== feat/gartenbau 5: timber list, material list and a rough cost of the planned buildings (GBLISTE, pure) =====================
// Falko, 2.12.2026: „Holz- und Materialliste“ for building it himself with the family's own timber (band saw mill, stored wood), and a
// „Kostenschätzung“. The list is what gbau/gb_bau.js builds: every timber of the drawn frame with cross-section, length and count; the
// areas of boards, roofing and glass; doors, windows, foundations, the sauna stove. Prices are rough guide values of 2026 (material from a
// builders' merchant or a saw mill, no labour) – they give the order of magnitude, not an offer.
import { GBBDAT } from './gb_budget_daten.js'; // natur-budget
import { TIERE2 } from './gb_mehr_tierchen.js'; // natur-tierchen
import { GBKAT } from './gb_katalog.js';
import { VSPROD } from '../vs/vs_produkte.js'; // natur-versorgung
import { GBKETTE } from './gb_kette.js'; // natur-aussen
import { GBUFER } from './gb_bachufer.js'; // natur-bach
import { GBLASTBAU } from './gb_last_bau.js'; // natur-last
import { GBSPASS } from './gb_spass.js'; // natur-spass
import { hausPreis } from './gb_mehr_haeuser.js'; // natur-haeuser
import { GBKAUF } from './gb_kauf.js'; // v25-praxis
import { GBSAUNA } from './gb_sauna.js'; // planer: a sauna that runs on current
export const GBLISTE = (() => {
  const de = (v, n = 1) => v.toFixed(n).replace('.', ',');
  const eur = v => Math.round(v / 10) * 10;
  const PREIS = {
    holz_m3: 560, // construction timber, per m³
    laerche: 1.6, // v25-praxis: … of larch, rough sawn, against spruce (assumed; planed: 1.9, gb_budget_daten.js)
    bretter_m2: 15, // rough boards 20 mm (sheathing)
    fassade_m2: 26, // cladding boards, larch or spruce, planed
    block_m2: 42, // block planks 28–44 mm
    dielen_m2: 27,
    glas_m2: 48,
    fenster: 190,
    tuer: 260,
    tuerglas: 120, // extra for a glazed leaf
    rinne_m: 13,
    fallrohr_m: 10,
    tonne: 45,
    ofen: 1250,
    ofenrohr_m: 120,
    sauna_m2: 38, // lining, insulation, vapour barrier
    kies_m2: 6,
    stein_m2: 55,
    sitz: 190, // v25-praxis: a table and two benches the plan builds itself: 0.14 m³ of planed larch (assumed; it was 380, the price of a finished set)
    kleinteile: 0.08, // screws, brackets, hinges, paint: share of the material (v25-praxis: of what has no line in GBKAUF.ANTEIL)
  };
  const KATS = [
    'Fundament',
    'Boden',
    'Wände',
    'Tragwerk',
    'Dach',
    'Veranda',
    'Türen und Fenster',
    'Glas',
    'Regen',
    'Sauna',
    'Garten',
    'Ausstattung',
    'Wintergarten',
    'Material', // echt-bauen baukasten
    'Spiel', // natur-spass
    'Versorgung', // natur-versorgung
    'Werkstatt', // v25-maschinen
  ];
  // the list of one building: timber rows summed by (kat, bez, q, len), area rows by (kat, bez)
  function rows(B) {
    const T = new Map(),
      A = new Map();
    for (const e of B.list) {
      if (e.q) {
        const k = [e.kat, e.bez, e.q.join('×'), e.len].join('|'),
          r = T.get(k) || { kat: e.kat, bez: e.bez, q: e.q, len: e.len, n: 0 };
        r.n += e.n;
        if (e.hs) r.hs = 1; // natur-haeuser: a row of its round houses
        T.set(k, r);
      } else {
        const k = e.kat + '|' + e.bez + '|' + e.einheit,
          r = A.get(k) || { kat: e.kat, bez: e.bez, einheit: e.einheit, m2: 0 };
        r.m2 += e.m2;
        if (e.hs) r.hs = 1;
        if (e.eur) r.eur = e.eur; // v25-maschinen: a machine brings its price along
        A.set(k, r);
      }
    }
    const holz = [...T.values()].map(r =>
      Object.assign(r, { m3: (r.q[0] / 100) * (r.q[1] / 100) * r.len * r.n, lfm: r.len * r.n })
    );
    holz.sort(
      (a, b) => KATS.indexOf(a.kat) - KATS.indexOf(b.kat) || b.q[0] * b.q[1] - a.q[0] * a.q[1] || b.len - a.len
    );
    const fl = [...A.values()].sort((a, b) => KATS.indexOf(a.kat) - KATS.indexOf(b.kat));
    return { holz, fl };
  }
  // what one row costs (rough): returns [euro, isTimber]
  function preis(r, o) {
    // (v25-praxis: what stands in the garden itself is larch or robinia, never spruce – the steps say so, the price has to)
    if (r.q) return [r.m3 * PREIS.holz_m3 * (r.kat === 'Garten' ? PREIS.laerche : GBBDAT.balken(o)), true]; // natur-budget: an open building's frame of larch
    const nb = GBBDAT.preis(r, o); // natur-budget: the cladding by its wood, base, copper, shutters …
    if (nb) return nb;
    const b = r.bez;
    const hp = r.hs && hausPreis(b); // natur-haeuser: wheels, felt, stoves … of its own houses only
    if (hp) return [r.m2 * hp[0], hp[1]];
    if (r.kat === 'Fundament') {
      const nl = GBLASTBAU.preis(r); // natur-last
      if (nl) return nl;
      const f = GBKAT.FUNDAMENTE.find(e => b.startsWith(e.name.split(' (')[0]));
      // (echt-bauen assistent: the small slabs under a veranda's joists are pieces, not a poured slab by the square metre)
      if (b.startsWith('Betonplatten 30')) return [r.m2 * 3.5, false];
      if (b.startsWith('Betonplatte')) return [r.m2 * 95, false];
      return [r.m2 * (f ? f.eur : 12), false];
    }
    if (r.kat === 'Innenausbau' && b.startsWith('Ofenrohr')) return [r.m2 * PREIS.ofenrohr_m + 180, false]; // natur-innen: as the sauna's
    if (r.kat === 'Dach') {
      if (b.startsWith('Dachschalung')) return [r.m2 * PREIS.bretter_m2, true];
      if (b.startsWith('Firstabdeckung')) return [r.m2 * 9, false];
      const d = GBKAT.DECKUNG.find(e => e.name === b);
      return [r.m2 * (d ? d.eur : 15), false];
    }
    if (r.kat === 'Wände') return [r.m2 * (o.wand === 'block' ? PREIS.block_m2 : PREIS.fassade_m2), true];
    if (r.kat === 'Boden')
      return /^(Terrassend|D)ielen/.test(b) // (echt-bauen assistent: a veranda's deck is timber too)
        ? [r.m2 * PREIS.dielen_m2, true]
        : b.startsWith('Kies')
          ? [r.m2 * PREIS.kies_m2, false]
          : [r.m2 * (b.startsWith('Betonplatte') ? 95 : PREIS.stein_m2), false]; // v25-werkstatt: a slab costs what it costs as a footing
    if (r.kat === 'Veranda') return [r.m2 * PREIS.dielen_m2, true];
    if (r.kat === 'Glas') return [r.m2 * PREIS.glas_m2, false];
    if (r.kat === 'Türen und Fenster')
      return b.startsWith('Fenster')
        ? [r.m2 * PREIS.fenster, false]
        : [(/^(Doppel|Schiebetor)/.test(b) ? 1.75 : 1) * PREIS.tuer + (b.includes('Glas') ? PREIS.tuerglas : 0), false]; // (v25-werkstatt: a sliding gate as wide as two leaves)
    if (r.kat === 'Regen')
      return [
        r.m2 * (b.startsWith('Dachrinne') ? PREIS.rinne_m : b.startsWith('Fallrohr') ? PREIS.fallrohr_m : PREIS.tonne),
        false,
      ];
    if (r.kat === 'Sauna' && GBSAUNA.preis(b)) return [GBSAUNA.preis(b), false]; // planer: one that runs on current
    if (r.kat === 'Sauna')
      return b.startsWith('Holz-Saunaofen')
        ? [PREIS.ofen, false]
        : b.startsWith('Ofenrohr')
          ? [r.m2 * PREIS.ofenrohr_m + 180, false]
          : b.startsWith('Hitzeschutz')
            ? [160, false]
            : [r.m2 * PREIS.sauna_m2, false];
    if (r.kat === 'Ausstattung' && b === 'Tisch und zwei Bänke') return [PREIS.sitz, true]; // v25-praxis: the plan builds them, so their timber has its price
    if (r.kat === 'Spiel') return [GBSPASS.preis(r), false]; // natur-spass
    // echt-bauen baukasten: what a free building is made of beside its timber (gbau/gb_frei.js) – rough prices of 2026, assumed
    if (r.kat === 'Material') {
      const P = [
        ['Beton', 190, false],
        ['Stützenfüße', 15, false],
        ['Gehwegplatten', 14, false],
        ['Natursteine', 28, false],
        ['Erde', 38, false],
        ['Dielen', 34, true],
        ['Terrassenschrauben', 0.12, false],
        ['Holzbauschrauben', 0.45, false],
        ['Holzplatte', 24, false],
        ['Stegplatten', 32, false],
        ['VSG-Scheibe', 95, false],
        ['Glasscheibe', 0, false],
        ['Stahlseil', 5.5, false],
        ['Tau', 3.5, false],
        ['Seilbeschläge', 9, false],
        ['Leitersprossen', 3, false],
        ['Teichfolie', 11, false],
      ].find(e => b.startsWith(e[0]));
      return P ? [r.m2 * P[1], P[2]] : [0, false];
    }
    // echt-bauen: what a winter garden is made of beside its timber (gbau/gb_wg.js) – rough prices of 2026, assumed
    if (r.kat === 'Wintergarten') {
      const P = [
        ['Stegplatten', 32, false],
        ['Überkopfglas', 115, false],
        ['Deckprofile', 14, false],
        ['Firsthaube', 19, false],
        ['Dreischichtplatten', 34, false],
        ['Stahlband', 28, false],
        ['Fensterflügel gebraucht', 0, false],
        ['Isolierglas', 95, false],
        ['Scheiben der Giebel', 60, false],
        ['Fugendichtband', 6, false],
        ['Schlüsselschrauben', 2.5, false],
        ['Windrispenband', 2, false],
        ['Randsteine', 5, false],
        ['Trittplatten', 14, false],
        ['Winkelverbinder', 160, false],
        ['Gehwegplatten', 14, false],
        ['Splitt und Schotter', 12, false],
      ].find(e => b.startsWith(e[0]));
      return P ? [r.m2 * P[1], P[2]] : [0, false];
    }
    if (r.kat === 'Garten' && GBUFER.preis(r.bez) != null) return [r.m2 * GBUFER.preis(r.bez), false]; // natur-bach
    if (r.kat === 'Versorgung') return [r.m2 * VSPROD.preis(b), false]; // natur-versorgung
    if (r.kat === 'Werkstatt') return [r.m2 * (r.eur || 0), false]; // v25-maschinen
    if (r.kat === 'Garten') {
      // small things of the garden: [price per unit, is it wood one can saw oneself]
      const P = [
        ['Lärchenbohlen', 38, true],
        ['Erde', 40, false],
        ['Wühlmausgitter', 4, false],
        ['Feldsteine', 3, false],
        ['Kies', PREIS.kies_m2, false],
        ['Sitzklötze', 8, true],
        ['Badefass', 2900, false],
        ['Außenofen', 900, false],
        ['Treppe', 350, false],
        ['Einfassung', 12, false],
        ['Tisch', PREIS.sitz, true],
        ['Solardusche', 60, false],
        ['Rasensaat', 0.6, false],
        ['Blumenwiesen-Saatgut', 1, false],
        ['Kompost', 35, false],
        ['Saatgut', 2.5, false],
        ['Stauden', 3.5, false],
        ['Sandthymian', 3.5, false],
        ['Thymian und Blauschwingel', 3.5, false],
        ['Rindenmulch', 4.5, true],
        ['Natursteinplatten', 55, false],
        ['Splittbett', 9, false],
        ['Dielen', 32, true],
        ['Punktfundamente', 18, false],
        ['IBC-Tank', 95, false],
        ['Auslaufhahn', 25, false],
        ['Schaukelsitze', 35, false],
        ['Spielsand', 45, false],
        ['Unkrautvlies', 2.5, false],
        ['Rosenbogen', 70, false],
        ['Kletterrosen', 22, false],
        ['Frühbeetfenster', 30, false],
        ['Klinker', 0.9, false],
        ['Grillrost', 90, false],
        ['Streifenfundament', 160, false],
        ['Fundament aus Schotter und Beton', 130, false], // v25-praxis: the pit with gravel, cement, mesh
        ['Insektenhotel', 25, false],
        ...TIERE2.PREISE, // natur-tierchen
        ['Teichfolie', 11, false],
        ['Wasserpflanzen', 70, false],
        ['Heckenpflanzen', 3.2, false],
        ['Wildsträucher', 14, false],
        ['Staketen', 0.9, true],
        ['Einschlaghülsen', 9, false],
        // garten-zaeune (V21e)
        ['Maschendrahtgeflecht', 4.2, false],
        ['Zaunpfosten Stahlrohr', 13, false],
        ['Zaunstreben', 12, false],
        ['Spanndraht', 0.35, false],
        ['Doppelstabmatten', 42, false],
        ['Stabmattenpfosten', 26, false],
        ['Jägerzaun', 13, false],
        ['Tellerkopfschrauben', 0.45, false],
        ['Weidenruten', 14, false],
        ['Haselpfähle', 1.8, true],
        // natur-linien: what a fence along a curve is made of
        ['Kastanienpfähle', 6.5, false],
        ['Pfosten aus Astholz', 4, true],
        ['Äste und Treibholz', 0.6, true],
        ['Kokosstrick', 0.4, false],
        ['Kastanienzaun', 17, false],
        ['Spaltpfosten Eiche', 24, true],
        ['Spaltriegel Eiche', 13, true],
        ['Torbeschlag', 48, false],
        ['Lesesteine', 55, false],
        ['Polsterstauden', 3.4, false],
        ['Clematis', 19, false],
        ['Efeu im', 3.2, false],
        ['Farne für', 4.6, false],
        ['Haselruten', 16, false],
        ['Lavendel', 3.4, false],
        // garten-wasser2: the spring stone with what belongs to it, by its class (gb_bau.js QUELLE)
        ['Quellstein 40', 95, false],
        ['Quellstein 50', 150, false],
        ['Quellstein 60', 220, false],
        ['Quellstein 70', 320, false],
        ['Wasserbecken 90', 70, false],
        ['Wasserbecken 150', 110, false],
        ['Wasserbecken 240', 160, false],
        ['Wasserbecken 400', 250, false],
        ['Quellsteinpumpe', 35, false],
        ['Bachlaufpumpe 3500', 80, false],
        ['Bachlaufpumpe 6000', 120, false],
        ['Bachlaufpumpe 10000', 190, false],
        ['Spiralschlauch 13', 1.5, false],
        ['Spiralschlauch 25', 3, false],
        ['Spiralschlauch 32', 4, false],
        ['Spiralschlauch 38', 5.5, false],
        // garten-wasser2: weir step, footbridge, stepping stones
        ['Trasszementmörtel', 12, false],
        ['Gehwegplatten', 6, false],
        ['Terrassenschrauben', 0.12, false],
        ['Trittplatten', 14, false],
        // echt-bauen gelaende: walls, terraces, steps (natural stone from the quarry, by the tonne)
        ['Mauersteine Naturstein', 165, false],
        ['Hintermauerung', 45, false],
        ['Decksteine Naturstein', 48, false],
        ['Schotter 0/32', 52, false],
        ['Dränagekies', 58, false],
        ['Filtervlies', 2, false],
        ['Dränrohr', 4, false],
        // (soil that comes or goes by lorry costs something, estimated: docs/planer/formen.md; what is dug in the own garden stays free)
        ['Füllboden anliefern', 18, false],
        ['Boden abfahren', 40, false],
        ['Füllboden', 0, false],
        ['Noppenbahn', 6, false],
        ['Gabionenkörbe', 58, false],
        ['Gabionensteine', 62, false],
        ['Blockstufen Naturstein', 48, false],
        // (steps, railings and handrails where a way climbs: grund/formen)
        ['Blockstufen Beton', 95, false],
        ['Eichenbalken 16', 36, true],
        ['Eichenbohlen 4', 14, true],
        ['Geländer aus Stahl', 190, false],
        ['Geländer aus Lärche', 75, true],
        ['Handlauf aus Stahl', 95, false],
        ['Handlauf aus Lärche', 38, true],
        ['Pfostenträger', 9, false],
        ['Findlinge', 85, false],
        ['Mutterboden', 0, false],
        ['Betonplatten als Auflager', 3.5, false],
        // v65-dinge: paving (gbau/gb_pflaster.js) – estimated, plain ware of the builders' merchant at the end of 2026; clinker on edge takes 88 instead of 48 stones
        ['Betonpflaster grau', 19, false],
        ['Betonpflaster anthrazit', 22, false],
        ['Betonpflaster sandsteinfarben', 29, false],
        ['Pflasterklinker hochkant', 84, false],
        ['Pflasterklinker', 46, false],
        ['Rasengittersteine', 6.5, false],
        ['Randsteine aus Beton, 100 × 25 × 8', 8.5, false],
        ['Randsteine aus Beton', 5.5, false],
        ['Beton für die Randsteine', 160, false],
        ['Beton unter der Randreihe', 160, false],
        // natur-wege: ways along a hand-drawn line – gravel and chippings by the cubic metre, delivered; edgings by the metre
        ['Wegekies', 62, false],
        ['Wegesplitt', 52, false],
        ['Mulch oder Häcksel', 45, true],
        ['Wegevlies', 1.6, false],
        ['Antrittsplatte', 95, false],
        ['Randband aus Stahl', 14, false],
        ['Randholz Robinie', 9, true],
        ['Pflöcke Robinie', 1.6, true],
        ['Mähen', 0, false],
        // natur-hirnholz: from one's own trunk (a trunk of furniture quality at the forest road; cut oneself it costs nothing)
        ['Stammholz', 180, true],
        ['Holzpflaster', 620, true],
        ['Fugensand', 45, false],
        ['Holzbauschrauben', 0.6, false],
        ['Hartwachsöl', 5, false],
        ['Leinöl', 8, false],
        ['Wasserfester Holzleim', 14, false],
        ['Tau, 22 mm', 4, false],
        ['Bodenhülsen', 18, false],
        ['Leuchtband', 16, false],
        ['Gewindestange', 12, false],
        ['Baustahl 20 mm', 6, false],
        ['Pflanzerde', 75, false],
        ['Kräuter und Stauden', 3.5, false],
        ['Stehfalzblech für', 38, false],
        ['Klinker und Schamotte', 260, false],
        ['Herdplatte aus Guss', 320, false],
        ['Gaskochfeld', 120, false],
        ['Spülbecken', 140, false],
        ['Stirnholzbrett', 90, true],
        ['Hügelerde', 22, false], // natur-flaechen
        // natur-aussen: strings of lights by the metre, their posts
        ...Object.values(GBKETTE.ARTEN).map(k => ['Seil und Licht: ' + k.name, k.eur, false]),
        ['Pfosten für die Lichterkette', 14, true],
      ].find(e => b.startsWith(e[0]));
      return P ? [r.m2 * P[1], P[2]] : [0, false];
    }
    return [0, false];
  }
  // sums of one building
  function summe(B) {
    const R = rows(B);
    let m3 = 0,
      holzEur = 0,
      restEur = 0;
    for (const r of R.holz) {
      m3 += r.m3;
      holzEur += preis(r, B.o)[0];
    }
    let bretter = 0,
      fertig = 0; // v25-maschinen: a machine is bought whole, no screws on top
    for (const r of R.fl) {
      const [e, wood] = preis(r, B.o);
      if (r.kat === 'Werkstatt') fertig += e;
      if (wood) {
        holzEur += e;
        // boards as timber volume too: 20–27 mm thick
        if (r.einheit === 'm²')
          bretter +=
            r.m2 *
            (r.bez.startsWith('Lärchenbohlen')
              ? 0.04
              : /^(Dauben|Stirnwände)/.test(r.bez) // natur-haeuser: the barrel's staves and ends
                ? 0.043
                : r.bez.startsWith('Rindenmulch')
                  ? 0
                  : /^(Terrassend|D)ielen/.test(r.bez) || r.kat === 'Veranda'
                    ? 0.027
                    : 0.02);
      } else restEur += e;
    }
    const klein = (holzEur + restEur - fertig) * GBKAUF.anteil(B.typ), // v25-praxis: what the steps really ask for (it was 8 % for everything)
      // feat/einrichtung-draussen: a thing on its own in the garden (gbau/gb_katalog.js 'ding') is bought as it is
      ding = (B.innen && B.innen.preis) || 0;
    return {
      m3: m3 + bretter,
      kant: m3,
      bretter,
      // round timber for it from one's own wood: about 55 % of a log becomes sawn timber on a band saw mill (rule of thumb)
      rund: (m3 + bretter) / 0.55,
      alles: eur(holzEur + restEur + klein + ding),
      eigen: eur(restEur + klein + ding),
      holzEur: eur(holzEur),
    };
  }
  // „…, 640 € mit eigenem Holz“ is said where that is less, and where there is timber of one's own at all: SITE.eigenHolz === false is a garden without (every
  // garden of the planner, grund/grund_ort.js) – there the list is what one buys. S: summe(), a draft's or a year's sums
  const eigenes = S =>
    S.eigen < S.alles && !(typeof window !== 'undefined' && window.SITE && window.SITE.eigenHolz === false);
  // „1.440 €“
  const geld = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.') + ' €';
  // one thing: its line of measures and the rows of what it takes. L: [thing], or areas, ways and hedges of one kind (planer-pruefer): what they take together
  function einzeln(L, o) {
    const B = L.length > 1 ? { ...L[0], list: L.flatMap(q => q.list) } : L[0],
      R = rows(B),
      S = L.map(summe).reduce((a, b) => Object.fromEntries(Object.keys(a).map(k => [k, a[k] + b[k]]))),
      f = B.facts,
      lae = GBBDAT.balken(B.o) > 1, // natur-budget
      sum = k => L.reduce((s, q) => s + (q.facts[k] || 0), 0),
      grund = f.linie ? 0 : sum('grund'),
      von = (F, n, e) => {
        const [a, b] = [Math.min(...F), Math.max(...F)].map(v => de(v, n));
        return a === b ? a + e : `${a} bis ${b}${e}`;
      },
      kopf =
        L.length > 1
          ? `${L.length} × ${f.name}: zusammen ${f.linie || f.lang ? `${de(L.reduce((s, q) => s + (q.facts.lang || q.o.w), 0))} m lang` : `${de(grund)} m², einzeln ${von(L.map(q => q.facts.grund), 1, ' m²')}`}${f.linie ? `, ${von(L.map(q => q.o.h), 2, ' m')} hoch` : f.lang ? `, ${de(grund)} m²` : ''}` // prettier-ignore
          : f.linie
            ? `${f.name}: ${de(f.lang || B.o.w)} m lang, ${de(B.o.h, 2)} m hoch` // natur-linien: f.lang – the way along a curve
            : B.foot && B.foot.form && f.flaeche // natur-wege: a free form
              ? `${f.name}: ${f.lang ? de(f.lang) + ' m lang, ' + de(f.breit) + ' m breit, ' : ''}${de(f.grund)} m²`
              : f.flaeche
                ? `${f.name}: ${de(B.o.w)} × ${de(B.o.d)} m, ${de(B.o.w * B.o.d)} m²`
                : f.klein
                  ? `${f.name}: ${de(B.o.w)} × ${de(B.o.d)} m, Höhe ${de(f.first, 2)} m`
                  : `${f.name}: ${de(B.o.w)} × ${de(B.o.d)} m, Wandhöhe ${de(B.o.h, 2)} m, First ${de(f.first, 2)} m, Grundfläche ${de(f.grund)} m²`,
      Z = [];
    if (R.holz.length) Z.push(`  Konstruktionsholz${lae ? ' aus Lärche' : ''} (Querschnitt in cm, Länge in m)`);
    let kat = '';
    for (const r of R.holz) {
      // (planer-pruefer: that a thing of the garden is one for the garden needs no word)
      if (r.kat !== kat && !(f.klein && r.kat === 'Garten' && !kat)) Z.push('  ' + r.kat);
      kat = r.kat;
      Z.push(
        `    ${String(r.n).padStart(3)} × ${r.bez} ${de(r.q[0], r.q[0] % 1 ? 1 : 0)}/${de(r.q[1], r.q[1] % 1 ? 1 : 0)}, ${de(r.len, 2)} m  (${de(r.lfm)} lfm)`
      );
    }
    if (R.fl.length && !f.flaeche) Z.push('  Flächen, Bauteile, Zubehör');
    for (const r of R.fl) {
      const topf = /^Stauden im/.test(r.bez),
        arten = topf && o.bett ? o.bett(L) : ''; // (which kinds of them: gbau/gb_einkauf.js)
      Z.push(
        `    ${f.klein && r.kat === 'Garten' ? '' : r.kat + ': '}${r.bez} – ${r.einheit === 'Stück' || r.einheit === 'Satz' ? Math.round(r.m2) : de(r.m2)} ${r.einheit}${topf && grund > 0.5 ? `, etwa ${Math.max(1, Math.round(r.m2 / grund))} je m²` : ''}`,
        ...(arten ? ['      ' + arten] : [])
      );
    }
    if (S.m3 >= 0.005)
      Z.push(
        `  Holz gesamt: ${de(S.kant, 2)} m³ Kantholz + ${de(S.bretter, 2)} m³ Bretter = ${de(S.m3, 2)} m³ Schnittholz`
      );
    return { kopf, L: Z, S, f };
  }
  // the text of the timber and material list of all buildings (copy, download, print)
  // items: [{ B, nr }]   nr: its number in the plan (gbau/gb_massblatt.js; many beds of one kind have one: they are one entry then)   o: { datum, zusammen, bett, nummern: name the numbers }
  function text(items, o = {}) {
    const L = o.ohneKopf ? [] : ['Holz- und Materialliste – Garten & Bau, ' + (o.datum || ''), ''],
      tot = { m3: 0, rund: 0, alles: 0, eigen: 0 },
      G = new Map(),
      // planer-pruefer: four raised beds alike are one entry with „4 ×“ before it
      M = new Map();
    if (o.zusammen) L.push(o.zusammen, '', 'Einzeln, Stück für Stück', ''); // (gbau/gb_einkauf.js: everything together, by the shop)
    for (const it of items) {
      const k = it.nr != null && (it.B.facts.flaeche || it.B.facts.linie) ? it.nr : it;
      G.has(k) ? G.get(k).B.push(it.B) : G.set(k, { nr: it.nr, B: [it.B] });
    }
    for (const { nr, B } of o.nummern ? [...G.values()].sort((a, b) => a.nr - b.nr) : G.values()) {
      const e = einzeln(B, o),
        k = [e.kopf, ...e.L, e.S.alles].join('\n');
      M.has(k) ? M.get(k).n++ : M.set(k, Object.assign(e, { n: 1, nr: new Set() }));
      M.get(k).nr.add(nr);
      for (const f of ['m3', 'rund', 'alles', 'eigen']) tot[f] += e.S[f];
    }
    for (const { kopf, L: Z, S, f, n, nr } of M.values()) {
      const je = v => (n > 1 ? `${n} × ${geld(v)} = ${geld(n * v)}` : geld(v));
      L.push((o.nummern ? `Nr. ${[...nr].join(', ')} · ` : '') + (n > 1 ? `${n} × ${kopf} (Mengen für ein Stück)` : kopf), ...Z); // prettier-ignore
      if (eigenes(S)) {
        L.push(
          `  Aus eigenem Holz: rund ${de(S.rund)} Festmeter Rundholz (Faustwert: 55 % Ausbeute an der Blockbandsäge)`
        );
        L.push(
          `  Kosten grob: alles gekauft etwa ${je(S.alles)}; mit eigenem Holz etwa ${je(S.eigen)} (${f.klein ? 'Zubehör, Schrauben' : 'Dach, Glas, Türen, Fundament, Schrauben'})`
        );
      } else L.push(`  Kosten grob: etwa ${je(S.alles)}`);
      L.push('');
    }
    if (items.length > 1) {
      L.push(
        eigenes(tot)
          ? `Zusammen: ${de(tot.m3, 2)} m³ Schnittholz (rund ${de(tot.rund)} Festmeter Rundholz); etwa ${geld(tot.alles)} gekauft, etwa ${geld(tot.eigen)} mit eigenem Holz.`
          : tot.m3 >= 0.005
            ? `Zusammen: ${de(tot.m3, 2)} m³ Schnittholz, etwa ${geld(tot.alles)}.`
            : `Zusammen: etwa ${geld(tot.alles)}.`
      );
      L.push('');
    }
    L.push(
      'Preise: grobe Richtwerte 2026 für Material ohne Arbeit – vor dem Kauf Angebote einholen. Statik und Querschnitte für leichte Gartenbauten; bei Schnee- und Windlast im Zweifel einen Zimmerer fragen.'
    );
    return L.join('\n');
  }
  return { rows, summe, eigenes, text, PREIS, de, geld, preis }; // echt-bauen heft: preis – the booklet's shopping list names the price of every row
})();
