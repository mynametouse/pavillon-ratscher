// ===================== natur-budget 4: a sum of money becomes the best building it can pay for (GBBUDGET, pure) =====================
// Falko, 22.12.2026, 23:04: „… festlegen können, wie hoch das Budget dann eben ist … pro Gebäude … wenigstens 3 oder mehrere oder vielleicht auch eine freie
// Budgetangabe … Umso höher das Budget pro Gebäude, desto besser wird es.“
// How: for every building there is one ladder. It begins with the simplest building that does what it is for, stands and stays dry; every rung is one
// thing a sensible builder would spend the next money on – first what carries it and keeps it dry (foundation, rafters, roof, overhang, gutter, better
// wood), then what makes it last a lifetime and good to use (strips of concrete and a base of stone, tiles, larch, insulation, windows, a glazed door),
// then what makes it beautiful (lapped boards, ironwork, shutters, carving, oak, a porch, copper). A sum climbs as far as it reaches and never skips a rung: more money never takes anything away. Four rungs have a name.
//   leiter(typ, o, { fest })            → { sprossen: [{ id, g, was, nutzen, o, eur, plus, B }], gr, fest }   (0: the simplest)
//   stufen(typ, o, { fest })            → the four levels with their price and the rung each ends on
//   fuer(typ, o, eur, { fest })         → { vals: what to set, eur, rest, stufe, naechste, kleiner, fehlt, i, n } – the building for that sum
//   wie(typ, o)                         → what one gets: money, hours, years, snow, storm, upkeep
//   garten(items, eur)                  → the whole garden: price and share of every building, and how far the money goes in which order
// The price is always the one of the timber and material list (gb_liste.js) of the building as it would be built: the panel and the list never differ.
import { GBKAT } from './gb_katalog.js';
import { GBBAU } from './gb_bau.js';
import { GBLISTE } from './gb_liste.js';
import { GBPROJ } from './gb_projekte.js';
import { GBBDAT } from './gb_budget_daten.js';
import { GBLAST } from './gb_last.js';
import { GBLASTHILF } from './gb_last_hilf.js';
import { GBBSOLIDE } from './gb_budget_solide.js';
export const GBBUDGET = (() => {
  const D = GBBDAT,
    klemm = (v, a, b) => Math.max(a, Math.min(b, v));
  const STUFEN = [
    { id: 'einfach', name: 'Einfach', text: 'steht, ist dicht und tut, was es soll' },
    { id: 'solide', name: 'Solide', text: 'sieht aus wie auf der Karte, hält Schnee und Sturm' },
    { id: 'hochwertig', name: 'Hochwertig', text: 'hält viel länger und ist besser zu benutzen' },
    { id: 'besonders', name: 'Besonders', text: 'schön bis ins Detail' },
  ];
  const STAND = 'Dezember 2026'; // of the prices
  // what a budget may set; everything else (kind of roof, its pitch, colour, where the door is …) is a matter of taste and stays
  const KEYS = ['fund', 'deck', 'ueb', 'tuer', 'fenster', 'regen', 'wand', 'veranda', ...D.KEYS];
  // the lock's words
  const NAME = {
    gr: 'Größe',
    fund: 'Fundament',
    deck: 'Dachdeckung',
    ueb: 'Dachüberstand',
    tuer: 'Tür',
    fenster: 'Fenster',
    regen: 'Regenrinne',
    wand: 'Fassade',
    veranda: 'Veranda',
    qHolz: 'Holz der Fassade',
    qGeruest: 'Holz des Gerüsts',
    qBalken: 'Sparren',
    qAnker: 'Windanker',
    qSockel: 'Sockel',
    qDeck: 'Ziegel',
    qBlech: 'Abdeckbleche',
    qDaemm: 'Dämmung',
    qBoden: 'Boden',
    qSprossen: 'Sprossen',
    qLicht: 'Laterne',
    qRinne: 'Kupfer',
    qEisen: 'Beschläge',
    qLaden: 'Klappläden',
    qZier: 'Schnitzwerk',
    qHahn: 'Wetterhahn',
    qVerb: 'Kopfbänder',
    qBank: 'Bank',
    stark: 'Verstärkung',
  };
  const deckMin = id => (GBKAT.DECKUNG.find(e => e.id === id) || { min: 0, max: 90 }).min,
    deckMax = id => (GBKAT.DECKUNG.find(e => e.id === id) || { min: 0, max: 90 }).max,
    traegt = (id, o) => o.neig >= deckMin(id) && o.neig <= deckMax(id),
    glas = o => o.wand === 'glas';
  // ---------------------------------------------------------------- the first rung ----------------------------------------------------------------
  // the simplest honest building of a type: it does what it is for, stands on slabs with ground anchors, has a tight roof of felt and boards of spruce
  function grund(T, o) {
    const d = T.def,
      r = { regen: false, fund: 'platten' };
    if (o.deck !== 'glas') r.deck = ['pappe', 'schindel', 'well', 'blech'].find(k => traegt(k, o)) || d.deck;
    r.ueb = Math.min(d.ueb, 0.2);
    r.tuer = glas(o) ? 'glas' : d.tuer === 'doppel' ? 'doppel' : 'einfach';
    if (T.kind === 'offen') r.fund = d.fund; // (its posts stand on footings anyway)
    r.fenster = d.fenster === 'keine' ? 'keine' : 'eins';
    r.wand = d.wand === 'stulp' ? 'deckel' : d.wand;
    r.veranda = d.veranda;
    for (const k of D.KEYS) r[k] = null;
    if (!glas(o)) r.qHolz = 'fichte';
    r.qAnker = 'erd';
    r.stark = null;
    r.qBank = 'rest'; // costs nothing, and the simplest house is a place to sit at once
    return r;
  }
  // ---------------------------------------------------------------- snow and storm ----------------------------------------------------------------
  // Whether a building bears the snow and the gusts of the place is said by one sum in the whole planner: natur-last's (gbau/gb_last.js – every timber,
  // the thrust of the roof, tipping, lifting, sliding). Its adviser (gb_last_hilf.js) finds the smallest strengthening, the option `stark`: here the
  // simplest level gets what holds it down in a storm (its snow has to be swept off), „Solide“ the timbers for everything that may come on the roof
  // later. The rough sums further down only choose footing and rafters.
  // strips of concrete, 30 × 80 cm, the floor bolted to them: at least 5 kN under every wall
  if (!GBLAST.FUND.streifen) GBLAST.FUND.streifen = { name: 'Streifenfundament', g: 5, zug: 0, reib: 0.001, quer: 5 };
  const keys = () => [...KEYS, 'stark'],
    gleich = (a, b) => a === b || JSON.stringify(a ?? null) === JSON.stringify(b ?? null),
    ohneAnker = s => {
      const { a, ...r } = s || {};
      return r;
    };
  // what it lacks to hold, over what it has: { f: [8, 16], a: 4 … } – {} when it holds as it is
  function fehltIhm(typ, o) {
    const plan = s => {
      const q = Object.assign({}, o, { moebel: [] });
      if (s) q.stark = Object.assign({}, o.stark, s);
      const P = GBLASTHILF.plan(typ, q);
      return { s: Object.assign({}, s, P && P.patch && P.patch.stark), rest: ((P && P.rest) || []).map(e => e.id) };
    };
    try {
      const A = plan();
      // (a lintel filled up to the plate carries the plate too; the adviser offers it for the lintel only)
      if (A.rest.includes('raehm')) {
        const B = plan({ z: 1 });
        if (B.rest.length < A.rest.length) return B.s;
      }
      return A.s;
    } catch (e) {
      return {};
    }
  }
  const traegts = B => {
    try {
      return GBLAST.von(B).stufe < 2;
    } catch (e) {
      return true;
    }
  };
  // the verdict for a building: { stufe 0 holds | 1 just about | 2 does not, cm, mehr, cmSoll, boe, boeSoll, ort }, null without natur-last
  function wetter(typ, o) {
    const e = bau(typ, o || {});
    if (!e) return null;
    try {
      const R = GBLAST.von(e.B),
        r = R.reserve,
        h = R.last.hoch * 100,
        kmh = v => Math.floor(v / 5) * 5;
      return {
        stufe: R.stufe,
        cm: r.schnee == null ? null : Math.round(Math.min(2, r.schnee) * h),
        mehr: r.schnee > 2,
        cmSoll: Math.round(h),
        boe: r.boe == null ? null : kmh(r.boe),
        boeSoll: kmh(R.last.boe),
        ort: GBLAST.ORT.name,
      };
    } catch (e2) {
      return null;
    }
  }
  const STUECK = ' ein zwei drei vier fünf sechs sieben acht neun zehn elf zwölf'.split(' ');
  // the rung of the timbers in words: „Stärkere Sparren, ein Firstbalken und vier Windanker“
  function tragWort(a, b) {
    const s = b.stark || {},
      v = a.stark || {},
      neu = k => s[k] && !gleich(s[k], v[k]),
      L = [
        b.qBalken && !a.qBalken && 'stärkere Sparren',
        neu('f') && 'ein Firstbalken',
        neu('p') && 'dickere Balken auf den Pfosten',
        neu('m') && 'ein Pfosten mehr',
        neu('q') && 'Streben quer',
        (neu('b') || neu('j')) && 'dickere Hölzer unter dem Boden',
        neu('z') && 'ein starker Sturz über der Tür',
        neu('a') && s.a > (v.a || 0) && `${STUECK[s.a] || s.a} Windanker`,
      ].filter(Boolean);
    if (!L.length || (L.length === 1 && L[0] === 'stärkere Sparren')) return 'Stärkere Sparren und Stürze';
    const t = reihe(L);
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  // ---------------------------------------------------------------- the ladder ----------------------------------------------------------------
  // g: the level a rung belongs to (1 Solide, 2 Hochwertig, 3 Besonders); o(T, o): what it sets on the options so far, or null; was: what one buys;
  // nutzen: why – when nothing is said, the years or the snow the building gains (nutzenVon)
  const SPROSSEN = [
    // ---- solid: what carries, the roof, dry walls
    {
      id: 'frost',
      g: 1,
      was: 'Punktfundamente statt Gehwegplatten',
      nutzen: 'der Frost hebt das Haus nicht mehr an',
      o: (T, o) => (o.fund === 'platten' ? { fund: 'punkt' } : null),
    },
    {
      id: 'sparren',
      g: 1,
      was: tragWort,
      sonst: 'das Dach biegt sich auch unter schweren Ziegeln nicht',
      o: () => ({ qBalken: 'stark' }),
    },
    {
      id: 'dach1',
      g: 1,
      was: (a, b) => `${GBKAT.nameOf(GBKAT.DECKUNG, b.deck)} statt ${GBKAT.nameOf(GBKAT.DECKUNG, a.deck)}`,
      // (what the building has on its card; felt stays felt)
      o: (T, o) =>
        o.deck !== 'pappe' || T.def.deck === 'pappe'
          ? null
          : traegt(T.def.deck, o)
            ? Object.assign({ deck: T.def.deck }, T.kind === 'offen' ? { qHolz: null } : null)
            : // (an open building has no boarded walls: with the better roof its boards along the roof are planed and painted)
              traegt('schindel', o)
              ? Object.assign({ deck: 'schindel' }, T.kind === 'offen' ? { qHolz: null } : null)
              : traegt('well', o)
                ? Object.assign({ deck: 'well' }, T.kind === 'offen' ? { qHolz: null } : null)
                : null,
    },
    {
      id: 'ueberstand',
      g: 1,
      was: (a, b) => `Das Dach steht ${Math.round(b.ueb * 100)} cm über`,
      nutzen: 'die Wände bleiben trocken',
      o: (T, o) => (o.ueb < T.def.ueb - 1e-6 ? { ueb: null } : null), // (null: as in the catalogue)
    },
    {
      id: 'bleche',
      g: 1,
      was: 'Bleche über Fenstern und Tür',
      nutzen: 'kein Wasser läuft in die Rahmen',
      o: () => ({ qBlech: 'zink' }),
    },
    {
      id: 'rinne',
      g: 1,
      was: 'Regenrinne aus Zink und eine Tonne',
      nutzen: 'trockener Sockel, Gießwasser vom Dach',
      o: (T, o) => (o.regen || !T.def.regen ? null : { regen: true }),
    },
    {
      id: 'holz1',
      g: 1,
      was: 'Douglasie statt Fichte an den Wänden',
      o: (T, o) => (o.qHolz === 'fichte' ? { qHolz: null } : null),
    },
    // … and the face it has on its card: the library sets it so (solide below)
    {
      id: 'tuer1',
      g: 1,
      was: (a, b) => (b.tuer === 'doppelglas' ? 'Doppeltür mit Glas' : 'Tür mit Glas'),
      nutzen: 'heller, und man sieht in den Garten',
      o: (T, o) =>
        (o.tuer === 'einfach' && T.def.tuer === 'glas') ||
        (['einfach', 'glas'].includes(o.tuer) && T.def.tuer === 'doppelglas')
          ? { tuer: T.def.tuer }
          : null,
    },
    {
      id: 'fenster1',
      g: 1,
      was: (a, b) =>
        ({ band: 'Ein Fensterband', tief: 'Ein Fenster bis zum Boden' })[b.fenster] || 'Ein zweites Fenster',
      nutzen: 'mehr Licht',
      o: (T, o) =>
        o.fenster === 'eins' && T.kind === 'haus' && !['eins', 'keine'].includes(T.def.fenster)
          ? { fenster: T.def.fenster }
          : null,
    },
    {
      id: 'wand1',
      g: 1,
      was: 'Stülpschalung, Brett über Brett',
      nutzen: 'der Regen läuft außen ab',
      o: (T, o) => (o.wand === 'deckel' && T.def.wand === 'stulp' ? { wand: 'stulp' } : null),
    },
    // ---- better: out of the frost, a roof for life, wood that lasts, then warm, then light
    {
      id: 'sockel',
      g: 2,
      was: (a, b) =>
        b.fund === 'streifen' && a.fund !== 'streifen'
          ? 'Streifenfundament, darauf ein Sockel aus Feldsteinen'
          : 'Ein Sockel aus Feldsteinen',
      nutzen: 'kein Frost darunter, und das Holz steht hoch über dem Spritzwasser',
      o: (T, o) => (T.anbau ? null : { fund: 'streifen', qSockel: 'stein' }),
    },
    {
      id: 'schraub',
      g: 2,
      was: 'Schraubfundamente',
      nutzen: 'halten auch im Sturm am Boden',
      o: (T, o) => (o.fund === 'punkt' ? { fund: 'schraub' } : null),
    },
    {
      id: 'dach2',
      g: 2,
      leicht: true, // (knows a light roof instead)
      was: (a, b, leicht) =>
        `${b.qDeck === 'biber' ? 'Biberschwanzziegel' : GBKAT.nameOf(GBKAT.DECKUNG, b.deck)} statt ${GBKAT.nameOf(GBKAT.DECKUNG, a.deck)}${leicht && b.dach === 'sattel' ? ', Ziegel wären bei dieser Größe zu schwer' : ''}`,
      o: (T, o, leicht) =>
        o.deck === 'glas'
          ? null
          : o.dach === 'sattel' && traegt('ziegel', o) && !leicht
            ? { deck: 'ziegel', qDeck: 'biber' }
            : o.deck === 'blech' || o.deck === 'gruen'
              ? null
              : traegt('blech', o)
                ? { deck: 'blech' }
                : traegt('gruen', o) && !leicht
                  ? { deck: 'gruen' }
                  : null,
    },
    {
      id: 'ueberstand2',
      g: 2,
      was: 'Das Dach steht 30 cm über',
      nutzen: 'die Wände bleiben trocken',
      o: (T, o) => (o.ueb < 0.3 && T.def.ueb >= 0.2 ? { ueb: 0.3 } : null),
    },
    {
      id: 'rinne2',
      g: 2,
      was: 'Regenrinne aus Zink und eine Tonne',
      nutzen: 'trockener Sockel, Gießwasser vom Dach',
      o: (T, o) => (o.regen ? null : { regen: true }),
    },
    {
      id: 'holz2',
      g: 2,
      was: 'Gehobelte Lärche statt Douglasie an den Wänden',
      o: (T, o) => (T.kind === 'offen' || glas(o) || o.qHolz === 'laerche' ? null : { qHolz: 'laerche' }),
    },
    {
      id: 'geruest',
      g: 2,
      was: 'Pfosten und Balken aus Lärche statt Fichte',
      nutzen: 'halten im Wetter etwa 20 Jahre länger und brauchen kein Öl',
      o: T => (T.kind === 'offen' ? { qGeruest: 'laerche' } : null),
    },
    {
      id: 'daemm',
      g: 2,
      was: 'Wände und Dach gedämmt und innen verkleidet',
      nutzen: 'im Sommer kühler, im Winter mit kleinem Ofen warm',
      o: (T, o) => (o.innen === 'schuppen' ? null : { qDaemm: 'faser' }),
    },
    {
      id: 'fenster',
      g: 2,
      was: (a, b) =>
        ({ band: 'Ein Fensterband', tief: 'Ein Fenster bis zum Boden' })[b.fenster] || 'Ein zweites Fenster',
      nutzen: 'mehr Licht',
      o: (T, o) => (T.def.fenster === 'keine' || o.fenster !== 'eins' ? null : { fenster: 'zwei' }),
    },
    {
      id: 'tuer',
      g: 2,
      was: (a, b) => (b.tuer === 'doppelglas' ? 'Doppeltür mit Glas' : 'Tür mit Glas'),
      nutzen: 'heller, und man sieht in den Garten',
      o: (T, o) => (o.tuer !== 'einfach' ? null : { tuer: 'glas' }),
    },
    {
      id: 'sprossen',
      g: 2,
      was: 'Fenster mit Sprossen',
      nutzen: 'das Gesicht des Hauses',
      o: () => ({ qSprossen: 'kreuz' }),
    },
    {
      id: 'licht',
      g: 2,
      was: 'Eine Laterne neben der Tür',
      nutzen: 'man findet abends das Schloss',
      o: () => ({ qLicht: 'laterne' }),
    },
    // ---- beautiful
    {
      id: 'fassade',
      g: 3,
      was: 'Stülpschalung, Brett über Brett',
      nutzen: 'die feinere Fassade',
      o: (T, o) => (o.wand === 'deckel' ? { wand: 'stulp' } : null),
    },
    {
      id: 'eisen',
      g: 3,
      was: 'Bänder, Riegel und Griff vom Schmied',
      nutzen: 'jeden Tag in der Hand',
      o: () => ({ qEisen: 'schmied' }),
    },
    {
      id: 'laden',
      g: 3,
      was: 'Klappläden und Blumenkästen',
      nutzen: 'im Winter zu, im Sommer voller Geranien',
      o: () => ({ qLaden: 'klapp' }),
    },
    {
      id: 'zier',
      g: 3,
      was: 'Geschnitzte Ortgangbretter',
      nutzen: 'Handwerk, das man vom Weg aus sieht',
      o: () => ({ qZier: 'schnitt' }),
    },
    {
      id: 'boden',
      g: 3,
      was: 'Ein Boden aus Eiche',
      nutzen: 'wird mit jedem Jahr schöner',
      o: () => ({ qBoden: 'eiche' }),
    },
    {
      id: 'veranda',
      g: 3,
      was: 'Eine kleine Veranda, 1,4 m tief',
      nutzen: 'ein trockener Platz vor der Tür',
      o: (T, o) =>
        o.veranda > 0 || T.anbau || glas(o) || o.innen === 'schuppen' || (o.dach === 'sattel' && o.first !== 'giebel')
          ? null
          : { veranda: 1.4 },
    },
    {
      id: 'zapfen',
      g: 3,
      was: 'Kopfbänder, mit Eiche verzapft',
      nutzen: 'hält ohne eine Schraube',
      o: () => ({ qVerb: 'zapfen' }),
    },
    {
      id: 'hahn',
      g: 3,
      was: 'Ein Wetterhahn auf dem First',
      nutzen: 'zeigt, woher der Regen kommt',
      o: () => ({ qHahn: 'hahn' }),
    },
    {
      id: 'kupfer',
      g: 3,
      was: 'Rinne aus Kupfer, Regenfass aus Eiche',
      o: () => ({ qRinne: 'kupfer' }),
    },
  ];
  // ---------------------------------------------------------------- a building and its price ----------------------------------------------------------------
  // (an overhang of 15 cm is the catalogue's own; set as an option it would be rounded to 20, and the cube cost 50 € more than in the list)
  const wieKatalog = (typ, q) => {
    if (q.ueb != null && gleich(q.ueb, (GBKAT.typ(typ) || { def: {} }).def.ueb)) delete q.ueb;
    return q;
  };
  const BAU = new Map();
  function bau(typ, o) {
    const q = wieKatalog(typ, Object.assign({}, o));
    delete q.budget;
    if (q.innen !== 'leer')
      q.moebel = []; // (loose furniture has no price in the list: nothing is laid out for the sum)
    else delete q.moebel;
    const k = typ + '|' + JSON.stringify(q);
    let e = BAU.get(k);
    if (!e) {
      const B = GBBAU.build(typ, q);
      if (!B) return null;
      if (BAU.size > 400) BAU.clear();
      const S = GBLISTE.summe(B);
      BAU.set(k, (e = { B, eur: S.alles, eigen: S.eigen, m3: S.m3, o: B.o }));
    }
    return e;
  }
  const voll = (typ, o, p) => {
    const q = wieKatalog(typ, Object.assign({}, o, p));
    delete q.budget;
    return GBKAT.opts(typ, q);
  };
  // a building (and not a path, a bed, a bench) …
  function bauwerk(typ) {
    const T = GBKAT.typ(typ);
    return !!T && (T.kind === 'haus' || T.kind === 'offen') && !!T.def;
  }
  // … and one a budget can work with: a yurt or a shepherd's wagon (T.ganz, gb_mehr.js) is built one way only
  const geht = typ => bauwerk(typ) && !GBKAT.typ(typ).ganz;
  const festVon = f => new Set(f instanceof Set ? f : f || []);
  // the wished size of a building: what its options say, or what was wished before the money made it smaller
  function wunschGr(typ, o) {
    const q = voll(typ, o),
      b = o && o.budget;
    return b && b.gr ? { w: b.gr[0], d: b.gr[1] } : { w: q.w, d: q.d };
  }
  const L_CACHE = new Map();
  function leiter(typ, o, opt = {}) {
    if (!geht(typ)) return null;
    const T = GBKAT.typ(typ),
      fest = festVon(opt.fest),
      gr = opt.gr || wunschGr(typ, o),
      o0 = Object.assign({}, o, gr);
    delete o0.budget;
    delete o0.moebel;
    const nur = p => Object.fromEntries(Object.entries(p).filter(([k]) => !fest.has(k) && !(T.fest || []).includes(k)));
    // what is fixed keeps its value; the rest starts at the bottom
    let cur = voll(typ, o0, nur(grund(T, voll(typ, o0))));
    // (whatever level it stands on now, the ladder is the same one)
    const H = !fest.has('stark'),
      key = [typ, [...fest].sort(), opt.ohne || [], H, JSON.stringify(cur)].join('|'),
      da = L_CACHE.get(key);
    if (da) return da;
    // it must stand here, however simple: a high or light one gets the better footing at once, a wide one the stronger rafters
    for (const p of [{ fund: 'punkt' }, { fund: 'schraub' }])
      if ((sturm(typ, cur) || { kmh: 999 }).kmh < 100) cur = voll(typ, cur, nur(p));
    if ((schnee(typ, cur) || { fach: 9 }).fach < 1.2) cur = voll(typ, cur, nur({ qBalken: 'stark' }));
    const ohne = new Set(opt.ohne || []),
      mit = (q, ...S) => voll(typ, q, { stark: Object.assign({}, ...S) }),
      // its footing holds it down by itself: strips, screws, a slab
      sitzt = q => T.kind === 'haus' && q.fund !== 'platten' && q.fund !== 'punkt';
    let trag = null; // the timbers for all that may come later, and the anchors on single blocks
    if (H) {
      // the storm: even the simplest one stands (anchors, braces across)
      const w = fehltIhm(typ, cur);
      cur = mit(cur, cur.stark, w.a && { a: w.a }, w.q && { q: w.q });
      // where the rungs lead, without building them: at the end of „Solide“, of „Hochwertig“ and at the very end – one frames a house only once
      const ziel = g =>
          SPROSSEN.reduce((q, s) => {
            const p = s.g > g || ohne.has(s.id) ? null : s.o(T, q);
            return p ? voll(typ, q, nur(p)) : q;
          }, cur),
        z3 = ziel(3),
        q3 = sitzt(z3) ? mit(z3, ohneAnker(z3.stark)) : z3,
        s3 = Object.assign({}, q3.stark, fehltIhm(typ, q3));
      // („Hochwertig“ may ask for more: the porch of „Besonders“ takes a part of the ridge beam's load)
      Object.assign(s3, fehltIhm(typ, mit(ziel(2), s3)));
      const q1 = mit(ziel(1), cur.stark, ohneAnker(s3)),
        s1 = Object.assign({}, q1.stark, fehltIhm(typ, q1));
      Object.assign(s3, ohneAnker(s1));
      if (!sitzt(z3)) s1.a = s3.a = Math.max(s1.a || 0, s3.a || 0);
      trag = { s1, s3 };
    }
    let E = bau(typ, cur);
    if (!E) return null;
    const S = [
      {
        id: 'grund',
        g: 0,
        was: 'Das Haus, wie es sein muss',
        nutzen: 'steht, ist dicht und tut, was es soll',
        o: wieKatalog(typ, Object.assign({}, cur)),
        eur: E.eur,
        plus: 0,
        E,
      },
    ];
    // one rung tried: { p what it sets, neu the options, N the building }, or null when it changes nothing
    const probe = (s, leicht) => {
      const p0 = s.o(T, cur, leicht);
      if (!p0) return null;
      const p = nur(p0);
      if (trag && s.id === 'sparren') p.stark = trag.s1;
      if (!Object.keys(p).length) return null;
      if (trag && cur.stark && !sitzt(cur) && sitzt(voll(typ, cur, p))) p.stark = trag.s3; // (bolts in the concrete, no anchors)
      const neu = voll(typ, cur, p);
      if (Object.keys(p).every(k => gleich(neu[k], cur[k]))) return null;
      const N = bau(typ, neu);
      // (a type that builds itself may not know an option: nothing changes in what is built, nothing is sold)
      return !N ||
        (N.eur === E.eur &&
          N.B.parts.length === E.B.parts.length &&
          JSON.stringify(N.B.list) === JSON.stringify(E.B.list))
        ? null
        : { p, neu, N, leicht };
    };
    let steht = false; // its timbers are in
    for (const s of SPROSSEN) {
      if (ohne.has(s.id)) continue;
      let X = probe(s, false);
      // what the walls cannot be made to bear is not sold: tiles too heavy (then sheet metal), a double door too wide under the ridge, a porch
      if (X && H && steht && traegts(E.B) && !traegts(X.N.B)) {
        X = s.leicht ? probe(s, true) : null;
        if (X && !traegts(X.N.B)) X = null;
      }
      if (s.id === 'sparren') steht = true;
      if (!X) continue;
      const { p, neu, N } = X;
      S.push({
        id: s.id,
        g: s.g,
        was: typeof s.was === 'function' ? s.was(cur, neu, X.leicht) : s.was,
        nutzen: s.nutzen || (s.id === 'sparren' && trag && haeltAus(typ, neu)) || '',
        sonst: s.sonst,
        o: wieKatalog(typ, Object.assign({}, neu)),
        eur: Math.max(N.eur, E.eur),
        plus: Math.max(0, N.eur - E.eur),
        E: N,
        k: Object.keys(p),
      });
      cur = neu;
      E = Object.assign({}, N, { eur: Math.max(N.eur, E.eur) });
    }
    for (let i = 1; i < S.length; i++) if (!S[i].nutzen) S[i].nutzen = nutzenVon(typ, S[i - 1], S[i]);
    const L = { typ, gr, fest, sprossen: S };
    if (L_CACHE.size > 120) L_CACHE.clear();
    L_CACHE.set(key, L);
    return L;
  }
  // what the timbers are for, when the sum says that they do it
  function haeltAus(typ, o) {
    const w = wetter(typ, o);
    return w && w.stufe < 2
      ? `hält ${w.cm == null ? '' : `${w.cmSoll} cm Schnee und `}Böen von ${w.boeSoll} km/h, wie sie in ${w.ort} vorkommen können`
      : '';
  }
  // why a rung is worth it, from what the building gains: years first, then what the rafters bear
  function nutzenVon(typ, a, b) {
    const A = jahre(typ, a.o),
      B = jahre(typ, b.o),
      N = [
        ['dach', 'Dach'],
        ['wand', 'Wände'],
        ['fund', 'Fundament'],
        ['rinne', 'Rinne'],
      ].map(([k, n]) => [n, (B[k] || 0) - (A[k] || 0)]);
    N.sort((p, q) => q[1] - p[1]);
    if (N[0][1] >= 3) return `hält etwa ${N[0][1]} Jahre länger`;
    const s0 = schnee(typ, a.o),
      s1 = schnee(typ, b.o);
    if (s1 && s0 && s1.fach > s0.fach * 1.15)
      return `Sparren und Stürze tragen ${de(s1.traegt / s0.traegt, 1)}-mal so viel`;
    return b.sonst || 'die bessere Ausführung';
  }
  // what it costs as it stands; and how many levels it has, from the options alone – both without building the ladder, which takes a moment
  const kosten = (typ, o) => (bau(typ, o || {}) || { eur: 0 }).eur;
  function anzahl(typ, o, opt = {}) {
    if (!geht(typ)) return 0;
    const T = GBKAT.typ(typ),
      fest = festVon(opt.fest),
      nur = p => Object.fromEntries(Object.entries(p).filter(([k]) => !fest.has(k) && !(T.fest || []).includes(k))),
      G = new Set([0]);
    let q = voll(typ, o, nur(grund(T, voll(typ, o))));
    for (const s of SPROSSEN) {
      const p = nur(s.o(T, q) || {}),
        n = voll(typ, q, p);
      if (Object.keys(p).every(k => gleich(n[k], q[k]))) continue;
      G.add(s.g);
      q = n;
    }
    return G.size;
  }
  // the levels: each ends on the last rung that belongs to it; one that adds nothing is left out (a pergola has two)
  function stufen(typ, o, opt = {}) {
    const L = leiter(typ, o, opt);
    if (!L) return [];
    const out = [];
    STUFEN.forEach((s, g) => {
      const i = letzte(L, g);
      if (!out.length || i > out[out.length - 1].i)
        out.push(Object.assign({ g, i, eur: L.sprossen[i].eur, o: L.sprossen[i].o }, s));
    });
    return out;
  }
  // ---------------------------------------------------------------- the building for a sum ----------------------------------------------------------------
  const r1 = v => Math.round(v * 10) / 10;
  // smaller sizes of the same shape, the largest first
  function kleinere(typ, gr) {
    const T = GBKAT.typ(typ),
      [w0, d0] = [T.lim.w[0], T.lim.d[0]],
      out = [],
      seen = new Set([gr.w + '×' + gr.d]);
    for (let i = 1; i <= 12; i++) {
      const w = Math.max(w0, r1(gr.w - ((gr.w - w0) * i) / 12)),
        d = Math.max(d0, r1(gr.d - ((gr.d - d0) * i) / 12)),
        k = w + '×' + d;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ w, d });
    }
    return out;
  }
  // what the ladder set in the finished options (null: „as ever“) – the plan remembers it (o.budget.v)
  const werte = (T, o, fest) => {
    const v = {};
    for (const k of keys())
      if (!(T.fest || []).includes(k) && !fest.has(k))
        v[k] = k === 'ueb' && gleich(o[k], T.def[k]) ? null : (o[k] ?? null);
    return v;
  };
  function fuer(typ, o, eur, opt = {}) {
    let L = leiter(typ, o, opt);
    if (!L) return null;
    const T = GBKAT.typ(typ),
      fest = L.fest,
      wunsch = L.gr;
    let kleiner = null,
      fehlt = 0;
    if (eur < L.sprossen[0].eur && !fest.has('gr')) {
      // the money does not reach for this size: the largest one it reaches for, simply built – never a worse roof
      let last = null;
      for (const g of kleinere(typ, wunsch)) {
        const M = leiter(typ, o, Object.assign({}, opt, { gr: g }));
        if (!M) break;
        last = M;
        if (M.sprossen[0].eur <= eur) break;
      }
      if (last) {
        L = last;
        kleiner = { w: L.gr.w, d: L.gr.d, statt: wunsch };
      }
    }
    if (eur < L.sprossen[0].eur) fehlt = L.sprossen[0].eur - eur;
    let i = 0;
    while (i + 1 < L.sprossen.length && L.sprossen[i + 1].eur <= eur) i++;
    const s = L.sprossen[i],
      n = L.sprossen[i + 1] || null,
      St = stufen(typ, o, Object.assign({}, opt, { gr: L.gr }));
    let st = St[0];
    for (const q of St) if (q.i <= i) st = q;
    return {
      typ,
      i,
      n: L.sprossen.length,
      o: s.o,
      eur: s.eur,
      rest: Math.max(0, eur - s.eur),
      stufe: st,
      genau: st.i === i, // exactly this level, or on the way to the next
      dazu: L.sprossen.slice(st.i + 1, i + 1).map(q => q.was),
      naechste: n ? { was: n.was, nutzen: n.nutzen, plus: n.eur - s.eur, eur: n.eur, id: n.id } : null,
      kleiner,
      fehlt,
      wunsch,
      vals: Object.assign(werte(T, s.o, fest), { w: L.gr.w, d: L.gr.d }),
    };
  }
  // ---------------------------------------------------------------- set from the library ----------------------------------------------------------------
  // Falko, 23.12.2026: what one sets has to make sense – a building from the library stands in „Solide“: it looks as on its card and bears the snow and
  // the storm of the place from the start. → its options, with the level it has (budget { s, v }, no sum: it costs what it costs). What the caller
  // chose otherwise than the catalogue (a style's roof, a door) stays. The ladder takes a moment, so the shapes of the catalogue are ready in
  // gb_budget_solide.js (tools/garten/solide.mjs writes it, the unit test compares it with the ladder); looks (colour, age) do not matter there.
  const AUSSEHEN = new Set(['farbe', 'alter', 'moebel', 'jahr', 'stand', 'notiz', 'stil', 'name']),
    FORM = new Map();
  // hand: what stays although it is the catalogue's own (a building that stands already)
  function solideV(typ, o, hand) {
    const T = GBKAT.typ(typ),
      bleibt0 = [...(hand || [])].sort(),
      form = Object.fromEntries(
        Object.entries(o).filter(([k, x]) => !AUSSEHEN.has(k) && x != null && !gleich(x, T.def[k]))
      );
    if (!Object.keys(form).length && !bleibt0.length && GBBSOLIDE[typ]) return GBBSOLIDE[typ];
    const key = typ + '|' + JSON.stringify([Object.entries(form).sort(), bleibt0]);
    if (!FORM.has(key)) {
      const fest = new Set([...vonHand(typ, form), ...bleibt0]),
        St = stufen(typ, form, { fest }),
        s = St[Math.min(1, St.length - 1)];
      if (FORM.size > 200) FORM.clear();
      const v = werte(T, voll(typ, s.o), fest);
      // (the bench of leftovers beside the door is not on the card: it comes when one thinks about the money)
      if ('qBank' in v) v.qBank = null;
      FORM.set(key, { s: s.id, v, fest: [...fest] });
    }
    return FORM.get(key);
  }
  function solide(typ, o, hand) {
    if (!geht(typ) || (o && o.budget)) return o || {};
    const T = GBKAT.typ(typ),
      { s, v, fest = [] } = solideV(typ, o || {}, hand),
      q = Object.assign({}, o),
      budget = { s, v: JSON.parse(JSON.stringify(v)) };
    for (const [k, x] of Object.entries(budget.v))
      if (x == null || gleich(x, T.def[k])) delete q[k];
      else q[k] = x;
    if (fest.length) budget.fest = fest.slice();
    q.budget = budget;
    return q;
  }
  // A building from the library that is changed keeps its level: another size, roof, door or window asks for other timbers. What was chosen by hand stays.
  // k: the options changed. One with a sum of its own is left alone: there the panel asks („Einfacher bauen“, „Budget erhöhen“)
  const EGAL = new Set([...AUSSEHEN, 'innen', 'einr', 'schilder', 'stark', 'x', 'y', 'az']);
  function bleibt(typ, o, k) {
    const b = o && o.budget;
    if (!b || !b.s || Number.isFinite(b.e) || k.includes('budget') || k.every(q => EGAL.has(q)) || !geht(typ)) return o;
    const hand = vonHand(typ, o),
      war = new Set([...(b.fest || []), ...k, 'stark', ...(o.oeff ? ['fenster', 'tuer'] : [])]),
      q = Object.assign({}, o);
    // (what changed along with it – shingles would leak on a flat roof, so the mode took felt – was not chosen by hand)
    for (const x of hand) if (!war.has(x)) hand.delete(x);
    for (const x of Object.keys(b.v || {})) if (!hand.has(x)) delete q[x];
    delete q.budget;
    return solide(typ, q, hand);
  }
  // ---------------------------------------------------------------- chosen by hand ----------------------------------------------------------------
  // What Falko set himself stays: the keys whose value is another one than the budget set the last time; in a plan without a budget what differs from
  // the catalogue. o: the thing's options as saved (it.o)
  function vonHand(typ, o) {
    const T = GBKAT.typ(typ);
    if (!T) return new Set();
    const b = (o && o.budget) || null,
      L = new Set((b && b.fest) || []),
      ist = voll(typ, o || {});
    if (b && b.v) {
      const soll = voll(typ, o, b.v),
        K = keys();
      // (what does not fit any more – plain tiles under a roof of sheet metal – was not chosen by hand)
      for (const k of Object.keys(b.v))
        if (K.includes(k) && !gleich(ist[k], soll[k]) && !(D.PASST[k] && !D.PASST[k](T, ist))) L.add(k);
      if (K.includes('stark') && ist.stark && !('stark' in b.v)) L.add('stark');
    } else for (const k of keys()) if (o && k in o && !gleich(ist[k], T.def[k])) L.add(k);
    if (o && o.oeff) {
      // windows and doors set one by one (gbau/gb_oeffnung_rein.js): theirs is the last word
      L.add('fenster');
      L.add('tuer');
    }
    return L;
  }
  // the value of a fixed thing in words, for its lock
  function wertText(typ, o, k) {
    const q = voll(typ, o),
      N = {
        fund: GBKAT.FUNDAMENTE,
        deck: GBKAT.DECKUNG,
        wand: GBKAT.WAENDE,
        tuer: GBKAT.TUEREN,
        fenster: GBKAT.FENSTER,
      }[k];
    if (k === 'gr') return `${de(q.w)} × ${de(q.d)} m`;
    if (k === 'tuer' && o && o.oeff) return 'selbst gesetzt';
    if (k === 'fenster' && o && o.oeff) return 'selbst gesetzt';
    if (k === 'stark') return q.stark ? 'selbst gewählt' : 'nein';
    if (N) return GBKAT.nameOf(N, q[k]).split(' (')[0];
    if (k === 'ueb') return Math.round(q.ueb * 100) + ' cm';
    if (k === 'veranda') return q.veranda > 0 ? de(q.veranda) + ' m tief' : 'keine';
    if (k === 'regen') return q.regen ? 'ja' : 'keine';
    return q[k] ? D.name(k, q[k]) : k === 'qHolz' ? 'Douglasie' : k === 'qGeruest' ? 'Fichte' : 'nein';
  }
  // ---------------------------------------------------------------- what one gets ----------------------------------------------------------------
  // years until a part must be done anew; the table and its sources: gb_budget_daten.js. An overhang, flashings and a base of stone keep the cladding
  // dry: each adds a tenth to it (assumed)
  function jahre(typ, o) {
    const q = voll(typ, o),
      J = D.JAHRE,
      T = GBKAT.typ(typ),
      dach = q.dach === 'pergola' ? null : (J.dach[q.deck] || [25, 'an'])[0],
      holz = glas(q)
        ? 45
        : T.kind === 'offen'
          ? J.geruest[q.qGeruest || ''][0]
          : (J.wand[q.qHolz || ''] || J.wand[''])[0],
      plus = 1 + (q.ueb >= 0.3 ? 0.1 : q.ueb < 0.15 ? -0.1 : 0) + (q.qBlech ? 0.1 : 0) + (q.qSockel ? 0.1 : 0);
    return {
      dach,
      wand: T.kind === 'haus' ? Math.round((holz * plus) / 5) * 5 : holz,
      fund: T.kind === 'haus' ? J.fund[q.fund][0] : 50,
      rinne: q.regen ? J.rinne[q.qRinne || 'zink'][0] : 0,
    };
  }
  const quelle = (typ, o) => {
    const q = voll(typ, o),
      J = D.JAHRE;
    return {
      dach: D.QUELLE[(J.dach[q.deck] || [0, 'an'])[1]],
      wand: D.QUELLE[
        glas(q) ? 'fh' : GBKAT.typ(typ).kind === 'offen' ? 'an' : (J.wand[q.qHolz || ''] || J.wand[''])[1]
      ],
      fund: D.QUELLE[(J.fund[q.fund] || [0, 'an'])[1]],
    };
  };
  // ---- snow: the rafters of C24 and the wall plate over the widest opening under the eaves, reckoned like every carpenter's table: bending with the
  // usual margins (1,35 own weight, 1,5 snow, kmod 0,9) and a sag of a three-hundredth. Here: zone 2, 400 m above the sea: 1,21 kN/m² on the ground,
  // 0,97 on the roof (as gb_frei_statik.js reckons)
  const SCHNEE = 0.97,
    NASS = 3.5, // kN per m³: old wet snow, the heavy kind (assumed)
    E = 11e6,
    FMD = (24e3 * 0.9) / 1.3;
  function schnee(typ, o) {
    const T = GBKAT.typ(typ),
      q = voll(typ, o);
    if (!T || q.dach === 'pergola' || q.deck === 'glas') return null;
    const stark = q.qBalken === 'stark',
      // (rafters the adviser of gb_last_hilf.js chose, in cm, count as what they are) // v25-werkstatt
      wahl = q.stark && q.stark.s,
      b = wahl ? wahl[0] / 100 : stark ? 0.08 : 0.06,
      h = wahl ? wahl[1] / 100 : stark || q.deck === 'gruen' ? 0.16 : 0.12,
      quer = q.dach === 'sattel' && q.first === 'giebel',
      l = q.dach === 'sattel' ? (quer ? q.w : q.d) / 2 : q.d + (q.veranda || 0),
      e = 0.64,
      g = ((GBKAT.DECKUNG.find(x => x.id === q.deck) || { kg: 10 }).kg + (q.qDeck ? 24 : 0) + 9 + 5) * 0.00981,
      W = (b * h * h) / 6,
      I = (b * h * h * h) / 12,
      kann = l => {
        const m = ((8 * FMD * W) / (e * l * l) - 1.35 * g) / 1.5,
          f = (384 * E * I) / (5 * 300 * l * l * l * e) - g;
        return Math.max(0, Math.min(m, f));
      };
    let traegt = kann(l),
      wo = 'Sparren';
    // a mono-pitch roof with a porch lies on the front wall too: the longer field counts
    if (q.dach !== 'sattel' && q.veranda > 0) traegt = kann(Math.max(q.d, q.veranda));
    if (T.kind === 'haus') {
      // the plate and the lintel over the widest opening in a wall that carries rafters: a door in the front (a mono-pitch roof, or the eaves in
      // front), else a window under the eaves; a porch leans on the front wall too. Strong rafters come with a lintel up to 14 cm high, as far as the
      // wall leaves room for it (gb_bau.js, 'Sturz')
      const vorn = q.dach !== 'sattel' || q.first !== 'giebel',
        tb = vorn ? (q.tuer.startsWith('doppel') ? Math.min(1.5, q.w - 0.7) : 0.85) : 0.8,
        feld = q.dach === 'sattel' ? l + q.ueb : (q.d + (q.veranda || 0)) / 2 + (q.veranda > 0 ? 0 : q.ueb),
        oben = q.h + (vorn && q.dach !== 'sattel' ? q.d * Math.tan((q.neig * Math.PI) / 180) : 0),
        kopf = vorn ? Math.min(1.95, q.h - 0.12) : Math.min(1.85, q.h - 0.2),
        hoch = stark ? klemm(oben - 0.07 - kopf, 0.07, 0.14) : 0.07,
        Wp = (0.07 ** 3 + 0.07 * hoch ** 2) / 6,
        m = ((8 * FMD * Wp) / (tb * tb * feld) - 1.35 * g) / 1.5;
      if (m < traegt) {
        traegt = m;
        wo = 'Sturz über der Öffnung';
      }
    }
    return { traegt, fach: traegt / SCHNEE, wo, soll: SCHNEE, cm: Math.round((traegt / NASS) * 20) * 5 };
  }
  // ---- storm: at what gust the house would begin to lift on its windward side – the wind on its long wall and the pull on its roof against its
  // weight and what holds it in the ground, with a margin of one and a half
  // kN each (assumed): a ground anchor screwed in 80 cm (as in gb_last.js); a block of concrete by its weight; a ground screw; a post's footing 30 × 30 cm, 80 cm deep
  const HALT = { erd: 2.5, punkt: 0.9, schraub: 2.6, pfosten: 1.9 };
  function sturm(typ, o) {
    const T = GBKAT.typ(typ),
      e = bau(typ, o || {});
    if (!T || !e) return null;
    const q = e.o,
      f = e.B.facts,
      dach = f.dach || 0,
      deck = q.deck === 'glas' ? 14 : (GBKAT.DECKUNG.find(x => x.id === q.deck) || { kg: 0 }).kg + (q.qDeck ? 24 : 0), // (plain tiles laid double: 70 kg)
      kn = e.m3 * 4.7 + (q.dach === 'pergola' ? 0 : dach * deck * 0.00981) + (q.qSockel ? 2 : 0),
      nF = e.B.list.filter(r => r.kat === 'Fundament' && r.einheit === 'Stück').reduce((s, r) => s + r.m2, 0),
      streifen = e.B.list.filter(r => r.bez.startsWith('Streifenfundament')).reduce((s, r) => s + r.m2, 0),
      // slabs hold nothing down, blocks their weight, screws and a slab much; four anchors come on top
      halt =
        T.kind === 'haus'
          ? (q.fund === 'beton'
              ? q.w * q.d * 3.4
              : q.fund === 'streifen'
                ? 5.6 * streifen // 30 × 80 cm of concrete
                : q.fund === 'platten'
                  ? 0
                  : nF * (HALT[q.fund] || 0.9)) + (q.qAnker ? 4 * HALT.erd : 0)
          : nF * HALT.pfosten,
      lang = Math.max(q.w, q.d + (q.veranda || 0)),
      kurz = Math.min(q.w, q.d + (q.veranda || 0)),
      hm = T.kind === 'haus' ? (f.wandMittel + f.first) / 2 : (f.first || q.h) * 0.35,
      auf = q.dach === 'pergola' ? 0.05 : T.kind === 'haus' ? 0.6 : 1,
      kipp = 1.5 * (1.3 * lang * hm * (hm / 2) + auf * (dach || q.w * q.d) * 0.95 * (kurz / 2)),
      qk = (0.9 * (kn + halt) * (kurz / 2)) / kipp;
    return { kmh: Math.round((Math.sqrt((2 * qk) / 0.00125) * 3.6) / 10) * 10, soll: 100, kn };
  }
  // the paint of a wall: [every so many years, € and hours per m², what it is called]; bare spruce wants oil, larch and Douglas fir may go grey
  // (offen: an open building – its spruce frame stands in the weather)
  const farbeVon = (q, offen) =>
    D.ANSTRICH[q.farbe] || ((offen ? !q.qGeruest : q.qHolz === 'fichte') ? [4, 1.2, 0.2, 'ölen'] : null);
  // ---- upkeep: what falls due over the years, by the year: paint, the roof and the cladding put by for, gutters cleaned
  function pflege(typ, o) {
    const e = bau(typ, o || {}),
      q = e.o,
      J = jahre(typ, q),
      m2W = e.B.list
        .filter(r => r.kat === 'Wände' && r.einheit === 'm²' && /schalung|Block/i.test(r.bez))
        .reduce((s, r) => s + r.m2, 0),
      m2D = e.B.facts.dach || 0,
      A = farbeVon(q, GBKAT.typ(typ).kind === 'offen'),
      dE = q.dach === 'pergola' ? 0 : (GBKAT.DECKUNG.find(x => x.id === q.deck) || { eur: 15 }).eur,
      wE = glas(q) ? 48 : D.FASSADE[q.qHolz] || GBLISTE.PREIS.fassade_m2;
    let eur = 0,
      std = 0.5;
    if (J.dach) {
      eur += (m2D * dE) / J.dach;
      std += (m2D * 0.6) / J.dach;
    }
    if (m2W) {
      eur += (m2W * wE) / J.wand;
      std += (m2W * 0.8) / J.wand;
    }
    const anstrich = A;
    if (anstrich && m2W) {
      eur += (m2W * anstrich[1]) / anstrich[0];
      std += (m2W * anstrich[2]) / anstrich[0];
    }
    if (q.regen) {
      eur += 3;
      std += 0.5;
    }
    if (q.fund === 'platten') std += 0.4;
    if (q.qLaden) {
      eur += 18; // new geraniums every spring
      std += 1.5;
    }
    return {
      eur: Math.round(eur / 5) * 5,
      std: Math.max(0.5, Math.round(std * 2) / 2),
      streichen: anstrich ? anstrich[0] : 0,
    };
  }
  // ---- in words: how long it lasts until the first big repair, and what there is to do on it in ten years. The rhythms are ours („Annahme“), the
  // years those of the table
  const MAL = ['', 'einmal', 'zweimal', 'dreimal', 'viermal', 'fünfmal'];
  function haelt(typ, o) {
    const J = jahre(typ, o),
      T = GBKAT.typ(typ),
      L = [
        [J.dach, 'ein neues Dach'],
        [J.wand, T.kind === 'haus' ? 'neue Bretter an den Wänden' : 'neues Holz'],
      ].filter(e => e[0]);
    L.sort((a, b) => a[0] - b[0]);
    return { jahre: L[0][0], was: L[0][1] };
  }
  function zehn(typ, o) {
    const q = voll(typ, o),
      A = farbeVon(q, GBKAT.typ(typ).kind === 'offen'),
      out = [];
    if (A && A[0] <= 10) {
      const n = Math.max(1, Math.round(10 / A[0]));
      out.push(`${MAL[Math.min(5, n)]} ${A[3] || 'streichen'}`);
    }
    if (q.dach !== 'pergola') {
      if (q.deck === 'pappe') out.push('zweimal die Dachpappe nachkleben');
      if (q.deck === 'well') out.push('einmal die Schrauben im Blech nachziehen');
      if (q.deck === 'gruen') out.push('jeden Frühling das Dach jäten');
    }
    if (GBKAT.typ(typ).kind === 'haus' && q.fund === 'platten') out.push('zweimal das Haus neu ausrichten');
    const w = wetter(typ, o);
    if (w && w.cm != null && w.cm < w.cmSoll) out.push(`ab ${Math.floor(w.cm / 5) * 5} cm Schnee das Dach abkehren`);
    if (q.regen) out.push('jeden Herbst die Rinne leeren');
    if (q.qLaden) out.push('jeden Mai neue Blumen pflanzen');
    return out;
  }
  const reihe = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1]);
  // one sentence: what it costs, how long it lasts, what one has to do on it in ten years
  function satz(typ, o) {
    const e = bau(typ, o || {});
    if (!e) return '';
    const H = haelt(typ, e.o),
      Z = zehn(typ, e.o);
    return (
      `Kostet ${euro(e.eur)} Material und hält etwa ${H.jahre} Jahre${H.jahre < 60 ? `, dann braucht es ${H.was}` : ''}; ` +
      (Z.length
        ? `in zehn Jahren musst du ${Z.length < 2 ? 'nur ' : ''}${reihe(Z)}.`
        : 'in zehn Jahren ist nichts daran zu tun.')
    );
  }
  // where the money goes: [{ id, name, eur, teil }] – screws and small parts are spread over all
  const TOPF = [
    ['fund', 'Fundament'],
    ['trag', 'Gerüst, Boden'],
    ['dach', 'Dach'],
    ['wand', 'Wände'],
    ['auf', 'Fenster, Türen'],
    ['warm', 'Dämmung'],
    ['schoen', 'Schönes'],
  ];
  const SCHOEN =
    /^(Klappläden|Blumenkasten|Bänder, Riegel|Sprossen für|Geschnitztes|Giebelspieß|Wetterhahn|Gesims|Laterne|Bank aus|Holznägel|Dielen Eiche|Dachrinne \(halbrund, Kupfer|Fallrohr \(Kupfer|Regenfass)/;
  function toepfe(typ, o) {
    const e = bau(typ, o || {});
    if (!e) return [];
    const S = Object.fromEntries(TOPF.map(t => [t[0], 0])),
      R = GBLISTE.rows(e.B);
    for (const r of [...R.holz, ...R.fl]) {
      const k = SCHOEN.test(r.bez)
        ? 'schoen'
        : r.kat === 'Fundament'
          ? 'fund'
          : /^(Dämmung|Innenverkleidung)/.test(r.bez) || r.kat === 'Sauna'
            ? 'warm'
            : r.kat === 'Regen' ||
                r.bez.startsWith('Abdeckblech') ||
                (r.kat === 'Dach' && !/^(Sparren|Firstpf)/.test(r.bez))
              ? 'dach'
              : r.kat === 'Türen und Fenster' || r.kat === 'Glas'
                ? 'auf'
                : r.kat === 'Wände' && !r.q
                  ? 'wand'
                  : 'trag';
      S[k] += GBLISTE.preis(r, e.o)[0];
    }
    const alles = Object.values(S).reduce((a, b) => a + b, 0) || 1;
    return TOPF.map(([id, name]) => ({ id, name, eur: S[id], teil: S[id] / alles })).filter(t => t.teil > 0.004);
  }
  function wie(typ, o) {
    const e = bau(typ, o || {});
    if (!e) return null;
    const std = GBPROJ.arbeit(e.B),
      profi = Math.max(1, Math.round(std * D.HAND.tempo));
    return {
      eur: e.eur,
      eigen: e.eigen,
      std,
      haelt: haelt(typ, e.o),
      zehn: zehn(typ, e.o),
      firma: Math.round((e.eur * 1.1 + profi * D.HAND.std) / 100) * 100, // the firm buys and brings the material: a tenth on top
      jahre: jahre(typ, e.o),
      quelle: quelle(typ, e.o),
      schnee: schnee(typ, e.o),
      sturm: sturm(typ, o),
      wetter: wetter(typ, o),
      pflege: pflege(typ, o),
    };
  }
  // ---------------------------------------------------------------- the whole garden ----------------------------------------------------------------
  // What one builds first: a roof for tools and wood, then what shelters people, then what is for pleasure; paths, beds and fences come when no
  // barrow drives over them any more. Things of an earlier year (o.jahr) come first, what stands already (o.stand 'gebaut') costs nothing now.
  const RANG = { schuppen: 1, holzlager: 2, 'anbau-vordach': 3, gewaechshaus: 4, 'anbau-raum': 5 },
    GRUPPE = { Häuser: 6, Anbauten: 7, 'Offene Bauten': 8, Sauna: 9, Glashäuser: 10 };
  const rang = typ => RANG[typ] || GRUPPE[(GBKAT.typ(typ) || {}).gruppe] || 8;
  function sortiert(items) {
    const Z = [],
      klein = { n: 0, eur: 0, ids: [] },
      steht = { n: 0, eur: 0 };
    for (const it of items || []) {
      const T = GBKAT.typ(it.typ),
        o = it.o || {};
      if (!T) continue;
      const e = it.B ? { B: it.B, eur: GBLISTE.summe(it.B).alles } : bau(it.typ, o);
      if (!e) continue;
      if (o.stand === 'gebaut') {
        steht.n++;
        steht.eur += e.eur;
      } else if (!bauwerk(it.typ)) {
        klein.n++;
        klein.eur += e.eur;
        klein.ids.push(it.id);
      } else
        Z.push({
          id: it.id,
          typ: it.typ,
          name: e.B.facts.name,
          eur: e.eur,
          idee: o.stand === 'idee',
          jahr: Number.isInteger(o.jahr) ? o.jahr : 0,
          rang: rang(it.typ),
          o,
        });
    }
    Z.sort((a, b) => a.idee - b.idee || a.jahr - b.jahr || a.rang - b.rang || a.eur - b.eur || a.id - b.id);
    return { Z, klein, steht };
  }
  // how far a sum goes when one builds as planned, one after the other: → { summe, zeilen: [{ id, name, eur, anteil, geht: 'ja' | 'teil' | 'nein',
  // einfach (its simplest price), fehlt }], klein: { n, eur, geht }, steht, rest, ganz (how many buildings stand as planned) }
  // (pfl: { n, eur } the trees and shrubs, gb_projekte.js pflanzSumme: they come with the paths and beds)
  function garten(items, eur, pfl) {
    const { Z, klein, steht } = sortiert(items);
    if (pfl && pfl.n) {
      klein.n += pfl.n;
      klein.eur += pfl.eur;
      klein.pfl = pfl.n;
    }
    const summe = Z.reduce((s, z) => s + z.eur, 0) + klein.eur;
    let da = eur,
      ganz = 0,
      aus = false; // the first that does not go: what comes later waits
    for (const z of Z) {
      z.anteil = summe ? z.eur / summe : 0;
      if (!aus && da >= z.eur) {
        z.geht = 'ja';
        da -= z.eur;
        ganz++;
        continue;
      }
      const L = leiter(z.typ, z.o, { fest: vonHand(z.typ, z.o) });
      z.einfach = L ? L.sprossen[0].eur : z.eur;
      z.geht = !aus && z.einfach <= da ? 'teil' : 'nein';
      z.fehlt = z.eur - (aus ? 0 : da);
      if (!aus) da = z.geht === 'teil' ? 0 : da;
      aus = true;
    }
    klein.anteil = summe ? klein.eur / summe : 0;
    klein.geht = !aus && da >= klein.eur;
    if (klein.geht) da -= klein.eur;
    return { summe, zeilen: Z, klein, steht, rest: aus ? 0 : da, ganz };
  }
  // the sum shared out over all buildings, by the same rule as inside one: first everything stands and is dry, then everything lasts, then it is good
  // to use, then beautiful – in the order of building. → { teile: [{ id, e, stufe, name }], spaeter: [ids there is no money for], rest }
  function verteile(items, eur) {
    const { Z, klein } = sortiert(items),
      // (one that is built one way only keeps its price)
      B = Z.map(z => {
        const L = leiter(z.typ, z.o, { fest: vonHand(z.typ, z.o) });
        return { z, L: L || { sprossen: [{ eur: z.eur, g: 0 }] }, i: 0, fix: !L };
      }),
      grundB = B.reduce((s, b) => s + b.L.sprossen[0].eur, 0),
      // paths and beds keep their money when all buildings can stand beside them
      M = eur - klein.eur >= grundB ? eur - klein.eur : eur;
    let da = M;
    const dabei = [],
      spaeter = [];
    for (const b of B) {
      const e = b.L.sprossen[0].eur;
      if (!spaeter.length && da >= e) {
        da -= e;
        dabei.push(b);
      } else spaeter.push(b.z.id);
    }
    // rung by rung over all of them: first every building gets its footing, then every one its rafters …; a level ends before the next begins.
    // While one cannot stand yet, the others get what makes them last and nothing finer: the rest is kept for it
    for (let g = 1; g <= (spaeter.length ? 1 : 3); g++)
      for (;;) {
        let w = null;
        for (const b of dabei) {
          const n = b.L.sprossen[b.i + 1];
          if (!n || n.g > g) continue;
          const plus = n.eur - b.L.sprossen[b.i].eur;
          if (plus <= da && (!w || REIHE[n.id] < REIHE[w.n.id])) w = { b, n, plus };
        }
        if (!w) break;
        da -= w.plus;
        w.b.i++;
      }
    return {
      teile: dabei.map(b => ({
        id: b.z.id,
        name: b.z.name,
        e: b.L.sprossen[b.i].eur,
        stufe: b.fix
          ? 'wie geplant'
          : STUFEN[Math.max(...STUFEN.map((_, g) => (b.L.sprossen.slice(0, b.i + 1).length > letzte(b.L, g) ? g : 0)))]
              .name,
      })),
      spaeter,
      rest: da,
    };
  }
  const REIHE = Object.fromEntries(SPROSSEN.map((q, i) => [q.id, i]));
  // the last rung of a level on a ladder
  const letzte = (L, g) => L.sprossen.reduce((i, q, j) => (q.g <= g ? j : i), 0);
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ','),
    euro = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.') + ' €';
  return {
    STUFEN,
    STAND,
    KEYS,
    NAME,
    SPROSSEN,
    geht,
    leiter,
    kosten,
    anzahl,
    solide,
    solideV,
    bleibt,
    stufen,
    fuer,
    vonHand,
    wertText,
    wie,
    satz,
    haelt,
    zehn,
    toepfe,
    jahre,
    schnee,
    sturm,
    wetter,
    pflege,
    garten,
    verteile,
    euro,
    klemm,
  };
})();
if (typeof window !== 'undefined') window.GBBUDGET = GBBUDGET;
