// ===================== planer: the plants of the 3D garden, seen from where it lies (STANDORT, pure) =====================
// Reads the packet (globalThis.GRUNDSTUECK) at every call. Its climate, or the built-in map's; its soil, or nothing: what nobody knows is not spoken of.
// Put into gplan/ and gg/ by planer/naht_klima.py; the shelf's head and the three questions about the soil: standort_regal.js. docs/planer/klima.md
//   STANDORT.hier({ ort })                 for a page without a packet (V56: Falko's own garden)
//   STANDORT.klima()  .boden()             as KLIMA and BODEN give them, or null        .setze({ klima, boden })  what was found out later goes into the packet
//   STANDORT.urteil(p)                     → PASST.pflanze of this place, or null       .kopf() → [the climate, the soil], a line each
//   STANDORT.reihe(list, nurJa)            → the plants, what suits first (and where it is mild – .mild(klima) – what comes from the Mediterranean – .sued(p) – before the rest)
//   .zahlen(list)                          → { ja, knapp, nein }
//   the adviser   rat([{ p, items }])      → [[level, items, text, why, key] …], one for all plants with the same trouble
//                 frostblueht(p)           may its blossom freeze here, one year in ten? (true while nobody knows)      frostsatz() → ''      bodenwort(p) → 'passt zu deinem Lehmboden' | ''
//                 bodenart(soil)           → 'Lehmboden, kalkhaltig, pH 6,5'        bodennass(soil) → 'Das Grundwasser steht hier oft hoch.' | ''
//   the data      daten({ pflanzen, regeln, gilden })  → with the sixty of arten_neu.js, and without the words of the garden the data were written for (WORTE)
import { ARTENNEU } from './arten_neu.js';
import { BODEN } from './boden.js';
import { KLIMA } from './klima.js';
import { PASST } from './passt.js';
import { T } from '../grund_text.js';
export const STANDORT = (() => {
  // of the plants from the first garden only what their table does not say (trocken, hitze as in arten_neu.js): an ostrich fern „prefers constant moisture“,
  // plants.ces.ncsu.edu/plants/onoclea-struthiopteris, read 2026-12-28
  const ALTE = { straussenfarn: { trocken: 0 } },
    // what the library had already and the gardens round the Mediterranean are full of (arten_sued.js says it of its own)
    SUED = new Set('feige lavendel rosmarin salbei thymian oregano basilikum wein-venus wein-regent maulbeere garteneibisch aprikose pfirsich nektarine tomate paprika zucchini'.split(' ')), // prettier-ignore
    sued = p => SUED.has(p.id) || !!(ARTENNEU.mehr[p.id] || {}).sued;
  const RANG = { ja: 0, knapp: 1, nein: 2 },
    paket = () => globalThis.GRUNDSTUECK || OHNE;
  let OHNE = null, // { ort } a page without a packet says where its garden lies (hier)
    karte = [], // [place, what the map says of it]
    stand = [], // [climate, soil] the verdicts below are for
    urteile = new Map();

  function klima() {
    const P = paket();
    if (!P || !P.ort) return null;
    if (P.klima) return P.klima;
    if (karte[0] !== P.ort) karte = [P.ort, KLIMA.schaetze(P.ort)];
    return karte[1];
  }
  // (the program beside the page gets only the place: grund_ideen.js puts the soil into it)
  const boden = () => {
    const P = paket() || {},
      b = P.boden || (P.ort || {}).boden;
    return b && b.art ? b : null;
  };
  function setze(neu) {
    const P = paket();
    if (P) for (const k of ['klima', 'boden']) if (neu[k]) P[k] = neu[k];
  }
  function urteil(p) {
    const k = klima(),
      b = boden();
    if (!k && !b) return null;
    if (stand[0] !== k || stand[1] !== b) ((stand = [k, b]), urteile.clear());
    let u = urteile.get(p.id);
    if (!u)
      urteile.set(p.id, (u = PASST.pflanze({ ...p, ...(ARTENNEU.mehr[p.id] || ALTE[p.id]) }, { klima: k, boden: b })));
    return u;
  }
  const grund = (p, was) => ((urteil(p) || {}).gruende || []).find(g => g.was === was);

  // ---------------- the shelf ----------------
  // (the coldest night of a winter is above −4 °C: the coasts of the Mediterranean and most of Sicily. There an olive stands before a lime, in Germany behind everything that suits as well)
  const mild = k => !!k && k.tmin >= -4;
  function reihe(L, nurJa) {
    const k = klima();
    if (!k && !boden()) return L.slice();
    const m = mild(k),
      S = L.map(p => [RANG[urteil(p).passt], sued(p) === m || (!m && !(ARTENNEU.mehr[p.id] || {}).sued) ? 0 : 1, p]);
    return S.filter(s => !nurJa || !s[0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(s => s[2]); // prettier-ignore
  }
  function zahlen(L) {
    const Z = { ja: 0, knapp: 0, nein: 0 };
    for (const p of L) {
      const u = urteil(p);
      if (u) Z[u.passt]++;
    }
    return Z;
  }
  // (what the soil map says it says of the neighbourhood: BODENKARTE)
  const WASSER = {
    grund: T('Das Grundwasser steht hier oft hoch.'),
    stau: T('Nach langem Regen steht hier oft Wasser.'),
  };
  const bodenname = b => (BODEN.ART[b.art] || { name: T('Boden') }).name,
    bodenart = b => {
      const karte = b.quelle === 'Bodenkarte',
        kalk = b.kalk && (karte ? T('kalkhaltig') : T('laut Karte kalkhaltig')),
        stein = b.stein && (karte ? T('steinig') : T('laut Karte steinig')),
        ph = b.ph && 'pH ' + String(b.ph).replace('.', ',');
      return [bodenname(b), kalk, stein, ph].filter(Boolean).join(', ');
    },
    bodennass = b => (Object.hasOwn(WASSER, b.nass) ? WASSER[b.nass] : ''),
    bodensatz = b => {
      const name = bodenart(b),
        satz = b.quelle === 'Bodenkarte' ? T('Dein Boden laut Bodenkarte: {name}.', { name }) : T('Dein Boden: {name}.', { name }); // prettier-ignore
      return [satz, bodennass(b)].filter(Boolean).join(' ');
    };
  const frostsatz = () => {
    const k = klima();
    if (!k || !k.frostfrei || !k.spaet || KLIMA.frei(k) >= KLIMA.NIE) return '';
    return T('Der letzte Frost kommt hier meist um den {a}, in einem von zehn Jahren erst nach dem {b}.', { a: KLIMA.wort(k.frostfrei[0]), b: KLIMA.wort(k.spaet) }); // prettier-ignore
  };
  const kopf = () => {
    const k = klima(),
      b = boden();
    return [k ? KLIMA.saetze(k)[0] : '', b ? bodensatz(b) : ''];
  };

  // ---------------- the adviser ----------------
  // (in a full garden three names are enough)
  const liste = N =>
    N.length > 4
      ? T('{namen} und {n} weitere', { namen: N.slice(0, 3).join(', '), n: N.length - 3 })
      : (N.length > 1 ? N.slice(0, -1).join(', ') + ' ' + T('und') + ' ' : '') + N[N.length - 1];
  function rat(gruppen) {
    const L = new Map(),
      k = klima(),
      b = boden(),
      S = k ? KLIMA.saetze(k) : [],
      WARUM = {
        frost: () => S[0],
        sommer: () => S[1],
        wasser: () => (b && b.nass ? bodensatz(b) : S.find(s => / mm /.test(s)) || S[0]), // (from below, or from above)
        hitze: () => S[S.length - 1],
        boden: () => bodensatz(b),
        ph: () => bodensatz(b),
      };
    for (const { p, items } of gruppen)
      for (const g of (urteil(p) || { gruende: [] }).gruende) {
        if (g.passt === 'ja' || !g.text || !WARUM[g.was]) continue; // (the blossom has a rule of its own in gplan_rules.js; light goes by the spot, not by the garden)
        const e = L.get(g.text) || { g, N: [], items: [] };
        if (!e.N.includes(p.name)) e.N.push(p.name);
        e.items.push(...items);
        L.set(g.text, e);
      }
    return [...L.values()].map(({ g, N, items }) => {
      const kalt = g.was === 'frost' || g.was === 'sommer';
      return [
        kalt && g.passt === 'nein' ? 'warn' : 'hint',
        items,
        N.length > 1 ? g.text + ' ' + T('Das gilt für {namen}.', { namen: liste(N) }) : N[0] + ': ' + g.text,
        WARUM[g.was](),
        kalt ? 'frost' : 'boden',
      ];
    });
  }
  // (some years are enough to say so: the date after which it freezes only in one year of ten)
  const frostblueht = p => {
    const k = klima(),
      m = ((p.bluete || {}).monate || [])[0];
    return !k || !k.spaet || !m || KLIMA.tag(KLIMA.nord(k).spaet) > KLIMA.tag(String(m).padStart(2, '0') + '-10');
  };
  function bodenwort(p) {
    const b = boden(),
      G = [grund(p, 'boden'), grund(p, 'ph')].filter(Boolean);
    if (!b || !G.length) return '';
    const r = Math.max(...G.map(g => RANG[g.passt])),
      name = bodenname(b);
    return r === 2 ? T('passt nicht zu deinem {name}', { name }) : r ? T('passt nur bedingt zu deinem {name}', { name }) : T('passt zu deinem {name}', { name }); // prettier-ignore
  }

  // ---------------- the data ----------------
  // [as it stands in pflanzen.json and gilden.json, once; for every garden]
  const WORTE = [
    ['die passende Zwetsche für die Tallage', 'auch etwas für Lagen mit Spätfrost'],
    ['Nie an die Grenze zur Ziegenweide setzen', 'Nie neben eine Weide setzen'],
    ['passt in die Tallage', 'passt auch in kühle Lagen'],
    ['in der Tallage nicht in die tiefste Senke setzen', 'nicht in eine Senke setzen, in der sich kalte Luft sammelt'],
    ['in der Tallage Mitte/Ende Mai', 'in kühlen Lagen Mitte/Ende Mai'],
    ['in der kühlen Tallage reifen', 'in kühlen Lagen reifen'],
    ['In der frostigen Tallage übersteht', 'In kalten Lagen übersteht'],
    ['in der Tallage ein bis drei Wochen später', 'in kühleren Lagen ein bis drei Wochen später'],
    ['passt an die Südseite des Pavillons oder auf eine Pergola', 'passt an eine warme Südwand oder auf eine Pergola'],
    ['z. B. Pavillonwand', 'z. B. an eine Südwand'],
    ['In der Tallage erfriert', 'Wo es spät noch friert, erfriert'],
    ['In der Tallage nur an einer warmen Südwand', 'In kühlen Lagen nur an einer warmen Südwand'],
    ['am ehesten etwas für die Tallage', 'am ehesten etwas für kühle Lagen'],
    ['Hecke entlang der Ostgrenze (Ziegen beim Nachbarn): Kornelkirsche in der Mitte, nach Norden und Süden Hasel', 'Hecke entlang einer Grenze: Kornelkirsche in der Mitte, zu beiden Seiten Hasel'],
    ['Auf der Gartenseite (West) Walderdbeere', 'Auf der Gartenseite Walderdbeere'],
    [' Grenzabstände beachten (Hasel, Holunder, Hundsrose 1 m; bei landwirtschaftlich genutztem Nachbargrund doppelt).', ' Den Abstand zur Grenze nennt der Berater.'],
    ['Warme Südwand am Pavillon', 'Warme Südwand'],
    ['Für die Südseite des Pavillons, den wärmsten', 'Für eine Südwand, den wärmsten'],
  ]; // prettier-ignore
  const allgemein = x => x && JSON.parse(WORTE.reduce((t, [a, b]) => t.split(a).join(b), JSON.stringify(x)));
  function daten({ pflanzen, regeln, gilden }) {
    const P = allgemein(pflanzen);
    if (P && P.arten) {
      const da = new Set(P.arten.map(a => a.id));
      P.arten = [...P.arten, ...ARTENNEU.arten.filter(a => !da.has(a.id))];
      P.quellen = { ...ARTENNEU.quellen, ...P.quellen };
    }
    return { pflanzen: P, regeln, gilden: allgemein(gilden) };
  }
  const hier = o => {
    OHNE = o;
    karte = [];
  };
  return {
    hier,
    sued,
    mild,
    klima,
    boden,
    setze,
    urteil,
    reihe,
    zahlen,
    kopf,
    rat,
    frostblueht,
    frostsatz,
    bodenwort,
    bodenart,
    bodennass,
    daten,
    WORTE,
  };
})();
