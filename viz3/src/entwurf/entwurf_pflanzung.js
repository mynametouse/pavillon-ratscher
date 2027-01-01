// ===================== entwurf 6: what grows and what stands in a design (ENTPFLANZ, pure) =====================
// Order again: hedges and trees give the garden its walls and its roof, shrubs fill the depth along the border, perennials lie along everything one walks or sits by.
//   ENTPFLANZ.pflanze(D, o)    adds to a design (ENTPLAN.entwirf): D.hecken, D.beete (the planted rest, shared out), D.straeucher, D.baeume, D.tuffs (for the drawing), D.beetreihen
//   ENTPFLANZ.randhecke(L, K, W, o, { vorn })   → the hedge along the border before anything is planted: { art, b, h, m, innen }, so that the rooms can keep off it (entwurf_plan.js)
//   ENTPFLANZ.richte(D)        adds D.bauten (sheds, huts, compost …) and D.moebel, each on the area it belongs to
//     o.abstand(hoehe, art, id, breit) → metres to the border the middle of a plant has to keep (the law of the state; a careful general rule without it); art: 'baum', 'strauch', 'hecke' (that one has no id, but a width)
//     o.licht(id) → hours of sun it asks for (on the scale of L.sonne);  o.darf(id) → does it suit the place at all
//     o.nachsehen([{ id, x, y }]) → [{ k: 'licht' | 'krone' | …, i: indices }]: what somebody who knows plants objects to. It gets another kind or gives way
import { GBFORM } from '../gbau/gb_form.js';
import { KLEINGARTEN } from '../gbau/gb_kleingarten.js';
import { ENTFORM } from './entwurf_form.js';
import { ENTRASTER } from './entwurf_raster.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTPFLANZ = (() => {
  const RAD = Math.PI / 180,
    SPIEL = 0.06,
    // how many find a seat at the table
    SITZE = {
      6: 'Platz für einen Tisch mit sechs Stühlen und zum Vorbeigehen.',
      4: 'Platz für einen Tisch mit vier Stühlen und zum Vorbeigehen.',
      2: 'Platz für einen kleinen Tisch mit zwei Stühlen.',
    },
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    r2 = v => Math.round(v * 100) / 100,
    zufall = (i, k) => {
      const v = Math.sin(i * 127.1 + k * 311.7 + 7.7) * 43758.5453;
      return v - Math.floor(v);
    };
  // a rule that is on the safe side nearly everywhere; the planner puts the law of the state in its place
  const abstandAllgemein = h => (h <= 1.2 ? 0.5 : h <= 2 ? 0.75 : h <= 3 ? 1.25 : h <= 5 ? 2 : h <= 9 ? 3 : 4.5);
  // [id, name, crown when grown up (m), height (m)] – the middle of what the plant database says (extra/pflanzen/dist/gartenplaner/pflanzen.json; the test compares them)
  const BAEUME = {
      haus: [['felsenbirne', 'Felsenbirne', 3.5, 5], ['kornelkirsche', 'Kornelkirsche', 4, 5], ['quitte', 'Quitte', 3.5, 3.5], ['mispel', 'Mispel', 4, 4]], // prettier-ignore
      hain: [['eberesche', 'Eberesche', 6.5, 11.5], ['feldahorn', 'Feldahorn', 4, 4.5], ['hainbuche', 'Hainbuche', 6.5, 11.5], ['kornelkirsche', 'Kornelkirsche', 4, 5]], // prettier-ignore
      rand: [['kornelkirsche', 'Kornelkirsche', 4, 5], ['felsenbirne', 'Felsenbirne', 3.5, 5], ['feldahorn', 'Feldahorn', 4, 4.5], ['eberesche', 'Eberesche', 6.5, 11.5]], // prettier-ignore
      obst: [['apfel-rewena', 'Apfel', 6.5, 6], ['apfel-remo', 'Apfel', 6.5, 6], ['birne-clapps', 'Birne', 6, 7.5], ['birne-williams', 'Birne', 6, 6], ['apfel-topaz', 'Apfel', 6, 6], ['zwetsche-jojo', 'Zwetsche', 3.8, 4], ['zwetsche-stanley', 'Zwetsche', 5, 5], ['sauerkirsche-jade', 'Sauerkirsche', 4.5, 5], ['quitte', 'Quitte', 3.5, 3.5], ['mirabelle', 'Mirabelle', 3, 3]], // prettier-ignore
      // … and those of the parts of a large plot, where there is room for them
      gross: [['winterlinde', 'Winterlinde', 10, 20], ['walnuss-nr26', 'Walnuss', 10, 12.5], ['stieleiche', 'Stieleiche', 11, 20], ['vogelkirsche', 'Vogelkirsche', 10, 12.5]], // prettier-ignore
      gruppe: [['eberesche', 'Eberesche', 6.5, 11.5], ['wildapfel', 'Wildapfel', 4.5, 5.5], ['feldahorn', 'Feldahorn', 4, 4.5], ['kornelkirsche', 'Kornelkirsche', 4, 5]], // prettier-ignore
      wald: [['hainbuche', 'Hainbuche', 6.5, 11.5], ['eberesche', 'Eberesche', 6.5, 11.5], ['vogelkirsche', 'Vogelkirsche', 10, 12.5], ['feldahorn', 'Feldahorn', 4, 4.5], ['winterlinde', 'Winterlinde', 10, 20]], // prettier-ignore
      saum: [['kornelkirsche', 'Kornelkirsche', 4, 5], ['feldahorn', 'Feldahorn', 4, 4.5], ['wildapfel', 'Wildapfel', 4.5, 5.5], ['felsenbirne', 'Felsenbirne', 3.5, 5], ['salweide', 'Salweide', 4, 4.5]], // prettier-ignore
      ufer: [['salweide', 'Salweide', 4, 4.5], ['schwarzerle', 'Schwarzerle', 8, 20], ['felsenbirne', 'Felsenbirne', 3.5, 5]], // prettier-ignore
      allee: [
        ['hainbuche', 'Hainbuche', 6.5, 11.5],
        ['eberesche', 'Eberesche', 6.5, 11.5],
      ],
    },
    STRAUCH = {
      wild: [['hasel', 'Hasel', 3.3, 4.5], ['holunder', 'Holunder', 4, 4.5], ['hundsrose', 'Hundsrose', 2.5, 2.5], ['gemeiner-schneeball', 'Schneeball', 2.3, 3.8], ['pfaffenhuetchen', 'Pfaffenhütchen', 2.3, 2.3], ['weissdorn', 'Weißdorn', 3.3, 4.5]], // prettier-ignore
      sonne: [['aronia', 'Aronia', 2, 2], ['hundsrose', 'Hundsrose', 2.5, 2.5], ['gemeiner-schneeball', 'Schneeball', 2.3, 3.8], ['johannisbeere-gold', 'Goldjohannisbeere', 2, 2], ['liguster', 'Liguster', 2.3, 3]], // prettier-ignore
      schatten: [['pfaffenhuetchen', 'Pfaffenhütchen', 2.3, 2.3], ['faulbaum', 'Faulbaum', 2.3, 3], ['liguster', 'Liguster', 2.3, 3], ['hasel', 'Hasel', 3.3, 4.5]], // prettier-ignore
      beeren: [['johannisbeere-rot', 'Rote Johannisbeere', 1.3, 1.3], ['aronia', 'Aronia', 2, 2], ['himbeere-sommer', 'Himbeere', 1.3, 1.5], ['jostabeere', 'Jostabeere', 2, 2], ['johannisbeere-gold', 'Goldjohannisbeere', 2, 2]], // prettier-ignore
    },
    // … those only a template asks for (K.pflanz.haus, hain, rand: trees; strauch: shrubs)
    ZIER = [
      ['faecherahorn', 'Fächerahorn', 3.5, 3.5],
      ['zierkirsche', 'Japanische Zierkirsche', 6.5, 8],
      ['zierapfel', 'Zierapfel', 4, 5],
      ['tulpenmagnolie', 'Tulpenmagnolie', 5.5, 5.5], // prettier-ignore
      ['kugelahorn', 'Kugelahorn', 4.5, 5],
      ['kugeltrompetenbaum', 'Kugel-Trompetenbaum', 4, 4.5],
      ['feige', 'Feige', 3, 3],
      ['birke', 'Sand-Birke', 7.5, 20],
      ['salweide', 'Sal-Weide', 4, 4.5], // prettier-ignore
      ['wildapfel', 'Holzapfel', 4.5, 5.5],
      ['flieder', 'Flieder', 2.8, 3.8],
      ['forsythie', 'Forsythie', 2.5, 2.5],
      ['sommerflieder', 'Sommerflieder', 2, 2.5],
      ['weigelie', 'Weigelie', 2.3, 2.3], // prettier-ignore
      ['pfeifenstrauch', 'Pfeifenstrauch', 2.3, 2.8],
      ['roter-hartriegel', 'Roter Hartriegel', 3, 3.3],
      ['berberitze', 'Berberitze', 1.5, 1.5],
      ['rispenhortensie', 'Rispenhortensie', 2, 2.5], // prettier-ignore
      ['bauernhortensie', 'Bauernhortensie', 1.5, 1.6],
      ['rhododendron', 'Rhododendron', 2.3, 2.3],
      ['fargesia', 'Schirmbambus', 1.3, 2.8],
      ['garteneibisch', 'Garteneibisch', 2, 2.5],
      ['eibe', 'Eibe', 3.5, 5.5], // prettier-ignore
    ],
    // … and those for a soil the others do not like: sand, bog
    KARG = [
      ['waldkiefer', 'Waldkiefer', 11, 15],
      ['korbweide', 'Korbweide', 3, 4.5],
      ['schlehe', 'Schlehe', 2.8, 3.5],
      ['kulturheidelbeere', 'Heidelbeere', 1.3, 1.4],
    ],
    GEHOELZ = new Map([...KARG, ...ZIER, ...Object.values(BAEUME).flat(), ...Object.values(STRAUCH).flat()].map(w => [w[0], w])), // prettier-ignore
    OBST = new Map(BAEUME.obst.map(w => [w[0], w])),
    // … which bear without a second one, and how far the bees go between two that need each other (m)
    ALLEIN = ['zwetsche-jojo', 'sauerkirsche-jade', 'quitte', 'mirabelle'],
    BIENEN = 28,
    // … which of them bear wet feet for a while
    NASS = new Set(['felsenbirne', 'holunder', 'gemeiner-schneeball', 'faulbaum']);
  // which fruit for n trees: one alone has to bear by itself; apples and pears only in pairs that pollinate each other; what does not suit the place is passed over
  function sorten(n, saat, erlaubt = () => true) {
    const geht = m => m.every(id => erlaubt(OBST.get(id))),
      eins = ALLEIN,
      allein = eins.filter(id => geht([id]));
    if (n < 2 || !geht(['apfel-rewena', 'apfel-remo'])) {
      const E = allein.length ? allein : eins;
      return Array.from({ length: n }, (_, i) => OBST.get(E[(Math.abs(saat) + i) % E.length]));
    }
    const L = ['apfel-rewena', 'apfel-remo'];
    for (const m of [['zwetsche-jojo'], ['sauerkirsche-jade'], ['birne-clapps', 'birne-williams'], ['quitte'], ['apfel-topaz'], ['mirabelle'], ['zwetsche-stanley']]) if (L.length + m.length <= n && geht(m)) L.push(...m); // prettier-ignore
    while (L.length < n) L.push(['apfel-remo', geht(['zwetsche-stanley']) ? 'zwetsche-stanley' : 'apfel-remo', 'apfel-rewena'][L.length % 3]); // prettier-ignore
    return L.map(id => OBST.get(id));
  }
  // what the ground under shrubs is planted with: for the shade, for the sun, for the sun in chippings (gbau/gb_pflanzung.js)
  const DECKE = ['teppich', 'polster', 'kiesbeet'];
  // the colours a planting has from above in June, for the drawing only
  const TON = {
    stauden: ['#5f8f4f', '#7fae5c', '#c65f86', '#e9b44c', '#f2ede0', '#7a63a8'],
    graeser: ['#b9b77a', '#9fae6a', '#cdbf86', '#7f9f5c', '#d9c79a', '#8d6fa8'],
    praerie: ['#d98a3d', '#e8c14f', '#a5b56a', '#8f5f9f', '#7f9f5c', '#c9a15a'],
    rosen: ['#d9788f', '#f0c6cf', '#6f9a5c', '#8f78b8', '#f5efe6', '#5f8f4f'],
    lavendel: ['#8f78b8', '#a893cc', '#7f9f6c', '#c9c3dd', '#8f78b8', '#6f8f5c'],
    bauern: ['#d8605f', '#e9b44c', '#f2ede0', '#7a63a8', '#7fae5c', '#e58fb0'],
    falter: ['#8f63a8', '#d98fc0', '#e9b44c', '#7fae5c', '#f2ede0', '#b56fc0'],
    schatten: ['#4f7a52', '#6f9a66', '#93b77f', '#dfe7d2', '#5f8a70', '#a9c3a0'],
    wild: ['#4f7a52', '#7fa862', '#93b77f', '#f2efe2', '#5f8a70', '#c9505a'],
    feucht: ['#7a63a8', '#5f8f6a', '#b56fc0', '#8fb37a', '#e9d37a', '#4f7a62'],
    weiss: ['#f4f3ec', '#e4e8dc', '#cfd8c4', '#9db08a', '#fbfaf4', '#b9c6ad'],
    essbar: ['#7fae5c', '#9bbf62', '#d8605f', '#5f8f4f', '#b6c96a', '#e9b44c'],
    gemuese: ['#5f9a4e', '#a6bf5c', '#7fb04a', '#c9705a', '#8fae6a', '#6d8f3f'],
    kraeuter: ['#8fae7c', '#a893cc', '#7f9f6c', '#c9d3b0', '#8f78b8', '#6f8f5c'],
    steingarten: ['#c9c2b2', '#a9b78a', '#d9a0b8', '#b8ae9c', '#8fa06f', '#e0c98a'],
    gehoelz: ['#4f7f45', '#5f8f4f', '#6f9f58', '#456f40', '#7fa862'],
  };
  // ---------------- the soil ----------------
  // what of the beds a soil does not bear, and what grows in it by itself. (Lavender drowns in wet clay, roses starve in sand; the woody plants are asked one by one: o.gern)
  const MIX = {
      nass: {
        ohne: ['lavendel', 'steingarten', 'praerie', 'kraeuter', 'rosen'],
        statt: ['falter', 'graeser', 'stauden'],
      },
      moor: {
        ohne: ['lavendel', 'steingarten', 'praerie', 'kraeuter', 'rosen', 'bauern'],
        statt: ['graeser', 'falter', 'stauden'],
      },
      ton: { ohne: ['lavendel', 'steingarten'], statt: ['stauden', 'graeser'] },
      sand: { ohne: ['rosen'], statt: ['lavendel', 'praerie', 'graeser'] },
    },
    // trees and shrubs that are not in the plant data, and those the lists lack for a soil like this: [liebt, scheut]
    LIEBT = {
      moor: [['birke', 'rhododendron', 'rispenhortensie', 'roter-hartriegel', 'faecherahorn'], ['flieder', 'sommerflieder', 'feige', 'zierkirsche', 'zierapfel', 'berberitze', 'forsythie', 'garteneibisch', 'kugeltrompetenbaum']], // prettier-ignore
      sand: [['birke', 'sommerflieder', 'berberitze', 'feige'], ['rispenhortensie', 'rhododendron', 'faecherahorn', 'tulpenmagnolie', 'weigelie']], // prettier-ignore
      ton: [
        ['roter-hartriegel', 'forsythie', 'weigelie', 'zierapfel'],
        ['feige', 'sommerflieder', 'rhododendron'],
      ],
      nass: [['roter-hartriegel', 'birke'], ['feige', 'sommerflieder', 'flieder', 'berberitze', 'garteneibisch', 'zierkirsche']], // prettier-ignore
    },
    DAZU = {
      moor: { baum: ['birke', 'salweide', 'eberesche', 'waldkiefer'], strauch: ['roter-hartriegel', 'hasel', 'korbweide'], beeren: ['kulturheidelbeere'] }, // prettier-ignore
      nass: { baum: ['schwarzerle', 'salweide', 'eberesche'], strauch: ['roter-hartriegel', 'gemeiner-schneeball', 'faulbaum'] }, // prettier-ignore
      sand: { baum: ['birke', 'eberesche', 'waldkiefer'], strauch: ['hundsrose', 'schlehe', 'weissdorn'] },
    };
  const bodenArt = L => {
    const E = L.erde || {};
    return E.art === 'moor' ? 'moor' : E.nass ? 'nass' : E.art === 'ton' || E.art === 'sand' ? E.art : '';
  };
  // the template with the beds this soil bears: its own order, and what falls out is filled from what grows there
  function fuerBoden(K, L) {
    const M = MIX[bodenArt(L)],
      P = K.pflanz;
    if (!M || !P || K.boden || !(P.sonne || []).some(x => M.ohne.includes(x))) return K;
    const S = P.sonne.filter(x => !M.ohne.includes(x)),
      F = M.statt.filter(x => !S.includes(x));
    while (S.length < Math.min(2, P.sonne.length) && F.length) S.push(F.shift());
    return { ...K, boden: bodenArt(L), pflanz: { ...P, sonne: S } };
  }
  // V65: a plot in a colony of allotments feeds its people. Every second bed in the sun bears something, berries stand along the border, and the trees are fruit trees that stay small:
  // clubs do not want woodland trees (docs/features/kleingarten.md)
  const KLEINOBST = ['sauerkirsche-jade', 'quitte', 'zwetsche-jojo', 'mirabelle'];
  function fuerSchreber(K, L) {
    const P = K.pflanz;
    if (!P || !KLEINGARTEN.gilt(L.site.kleingarten)) return K;
    const S = (P.sonne || []).filter(x => x !== 'essbar' && x !== 'kraeuter');
    return {
      ...K,
      pflanz: {
        ...P,
        sonne: ['essbar', S[0] || 'bauern', 'kraeuter', 'essbar', ...S.slice(1)],
        hecke: 'beeren',
        haus: KLEINOBST,
        hain: KLEINOBST,
        rand: [...KLEINOBST].reverse(),
        strauch: STRAUCH.beeren.map(w => w[0]),
      },
    };
  }
  // so many square metres of a design bear fruit and vegetables: beds by their ground, trees and bushes by their crown (as gbau/gb_kleingarten.js counts them)
  function ertrag(D) {
    const kreis = L => L.filter(p => OBST.has(p.id) || STRAUCH.beeren.some(w => w[0] === p.id)).reduce((s, p) => s + Math.PI * p.r * p.r, 0); // prettier-ignore
    // (in a garden drawn to the centimetre a bed of herbs or strawberries is an area of its own, and counts as well)
    return (D.beetreihen || []).reduce((s, r) => s + r.w * r.d, 0) + (D.beete || []).filter(b => (!b.flaeche || D.gezeichnet) && /^(essbar|kraeuter|lavendel|gemuese)$/.test(b.pflanzung)).reduce((s, b) => s + b.m2, 0) + kreis(D.baeume || []) + kreis(D.straeucher || []); // prettier-ignore
  }
  // what suits a garden → { boden, erlaubt, gern, von: of a list of woody plants those that suit it, those it likes first }
  function auswahl(L, o) {
    const // (a plant the place does not suit is passed over: o.darf, the planner asks climate, soil and law)
      erlaubt = w => !o.darf || o.darf(w[0]),
      // … and of those that would live, those it likes: o.gern(id) → true, false, or null where nobody knows
      boden = bodenArt(L),
      gern = w => {
        const g = o.gern ? o.gern(w[0]) : null,
          [liebt, scheut] = LIEBT[boden] || [[], []];
        return g ?? (scheut.includes(w[0]) ? false : liebt.includes(w[0]) || !boden);
      },
      von = liste => {
        const G = liste.filter(erlaubt),
          J = G.filter(gern);
        // (one kind alone makes no wood: what else likes this soil comes to it)
        const wo = liste === BAEUME.obst ? '' : liste === STRAUCH.beeren ? 'beeren' : Object.values(BAEUME).includes(liste) ? 'baum' : 'strauch', // prettier-ignore
          mehr = (G.length && J.length < Math.min(2, liste.length) && (DAZU[boden] || {})[wo]) || [],
          gross = Math.max(...liste.map(w => w[2]));
        for (const id of mehr) {
          const w = GEHOELZ.get(id);
          if (w && !J.includes(w) && erlaubt(w) && w[2] <= gross + 2) J.push(w);
        }
        return J.length ? J : G.length ? G : liste;
      };
    return { boden, erlaubt, gern, von };
  }
  // the hedge along the border → { art, b: its width, h: its height, m: how far its middle runs from the border, innen: from there on nothing lies on its line }
  //   vorn: the one of the front garden, low and nearer to the street;  klar: a garden drawn to the centimetre;  duenn: as narrow as a hedge can be clipped
  // (half a metre behind the hedge to cut it, or as much as the law asks for its height. A row of berries is no hedge for the law: every bush keeps the distance of its kind.
  // Who has little time does not cut one twice a year)
  function randhecke(L, K, W, o = {}, { vorn, klar, duenn } = {}) {
    const abstand = o.abstand || abstandAllgemein,
      art = (klar || duenn) && !W.schreber
        ? 'schnitt'
        : (W.natur || W.pflege < 2) && K.pflanz.hecke === 'schnitt' && L.typ.breite > 12
          ? 'wild'
          : K.pflanz.hecke || 'schnitt',
      breit = (klar || duenn) && !W.schreber ? 0.55 : art === 'wild' ? 1.7 : art === 'beeren' ? 1.3 : art === 'wolke' ? 1.1 : 0.8,
      b = vorn ? Math.min(breit, 0.8) : breit,
      h = vorn ? 0.9 : art === 'beeren' ? 1.5 : Math.min(1.8, W.hecke || 1.6),
      m = Math.max(0.5 + b / 2, abstand(h, 'hecke', undefined, b), ...(art === 'beeren' ? auswahl(L, o).von(STRAUCH.beeren).map(w => abstand(w[3], 'strauch', w[0])) : [])) + SPIEL; // prettier-ignore
    return { art, b, h, m, innen: m + Math.min(0.3, b / 2) }; // (its leaves may hang over the edge of a lawn)
  }
  // what stands in its place where it finds no room: [thing, name, options], as the template builds
  // (at a fire nothing of wood: ivy on wire, evergreen and a hand wide. A wall of stone right on the border would need the neighbour's word first: gb_linie.js mauer-grenze)
  const WAND_AM_FEUER = { typ: 'zaun-frei', name: 'Efeuwand hinter dem Feuer', b: 0.2, farbe: '#4c6b3f', o: { zaun: 'maschendraht', h: 1.8, ranke: 'efeu', saum: 'kahl' } }, // prettier-ignore
    schirm = K => {
      const zaun = (name, farbe, o) => ({ typ: 'zaun-frei', name, b: 0.12, farbe, o: { saum: 'gras', ...o } });
      if (/^(rosengarten|landhaus|tafelgarten|gartenzimmer)$/.test(K.id)) return zaun('Sichtschutz mit Kletterrosen', '#a08a6c', { zaun: 'sichtschutz', h: 1.8, holz: 'grau', ranke: 'rosen' }); // prettier-ignore
      if (/^(naturgarten|waldgarten|bauerngarten|selbstversorger|haengematte|regengarten)$/.test(K.id)) return zaun('Flechtzaun aus Hasel', '#8a6a44', { zaun: 'haselzaun', h: 1.6, holz: 'grau', ranke: 'waldrebe' }); // prettier-ignore
      return zaun('Sichtschutz aus Holz', '#a98a62', { zaun: 'sichtschutz', h: 1.8, holz: 'neu', ranke: 'waldrebe' });
    };
  // the low fence where no hedge goes round, of the same make as the screen beside the terrace: one looks over it, and still the garden ends somewhere
  const zaunart = K => {
    const z = (name, zaun, q) => ({
      typ: 'zaun-frei',
      name,
      b: 0.1,
      farbe: '#8a7355',
      o: { zaun, h: 1, holz: 'grau', saum: 'kahl', ...q },
    });
    if (/^(bauerngarten|landhaus|familiengarten|tafelgarten|gartenzimmer)$/.test(K.id))
      return z('Lattenzaun', 'lattenzaun');
    if (K.id === 'rosengarten') return z('Lattenzaun mit Rosen', 'lattenzaun', { ranke: 'rosen' });
    if (/^(naturgarten|waldgarten|haengematte|regengarten|selbstversorger|kiesgarten)$/.test(K.id))
      return z('Staketenzaun', 'kastanie');
    if (K.id === 'abendgarten') return z('Niedriger Holzzaun mit Waldreben', 'sichtschutz', { ranke: 'waldrebe' });
    return z('Niedriger Holzzaun', 'sichtschutz', { holz: 'neu' });
  };
  // … and whether one goes round the garden at all: a narrow one has hedges across it instead (entwurf_plan.js quer; all round there would be no garden left between them), a small court green walls
  const ohneRing = (L, K, quer) => L.typ.breite < 7.5 || quer || (!!K.hofbaum && L.typ.breite < 10);
  function pflanze(D, o = {}) {
    D.licht = o.licht || null; // (for the plants a ready-made corner brings: entwurf_dinge.js)
    const { L, K, W, art, flaechen, raum } = D,
      R = L.R,
      abstand = o.abstand || abstandAllgemein,
      braucht = id => (o.licht && id ? o.licht(id) : 0),
      { boden, erlaubt, gern, von } = auswahl(L, o),
      // the trees and shrubs of the template, where it names some that suit the place
      ausVorlage = (was, sonst) => {
        const G = (K.pflanz[was] || []).map(id => GEHOELZ.get(id)).filter(w => w && erlaubt(w)),
          J = G.filter(gern);
        return J.length ? J : G.length && !boden ? G : sonst;
      },
      B0 = { haus: ausVorlage('haus', BAEUME.haus), hain: ausVorlage('hain', BAEUME.hain), rand: ausVorlage('rand', BAEUME.rand) }, // prettier-ignore
      maske = f => {
        const m = new Uint8Array(R.n);
        for (let k = 0; k < R.n; k++) m[k] = f(k) ? 1 : 0;
        return m;
      },
      feld = (F, p) => {
        const k = R.zelle(p[0], p[1]);
        return k < 0 ? 0 : F[k];
      },
      bd = L.site.boundary,
      gate = L.gate ? R.lok(...L.gate) : null,
      schmal = L.typ.breite < 7.5,
      // a small garden, or only the few metres before a front door, that is drawn to the centimetre (entwurf_vorn.js): what stands in it has its place already, and all that
      // is left is one planting. immer: the ground where that is so
      klein = D.klein || { sachen: [], hecken: [], baeume: [], straeucher: [] },
      klar = !!(D.nurVorn || D.gezeichnet),
      immer = k => klar || (!!klein.vorn && L.gebiet[k] === L.vorn),
      RUHE = 0.1, // … so much more than the law asks for, for trees and shrubs: nobody plants to the centimetre, and who pushes one a little afterwards gets no remark at once
      LUFT = 0.05, // (… and where a garden is drawn to the centimetre)
      // a cell is up to half a metre wide: what the law and the walls ask for is measured on the border and the walls themselves (metres inside the border, before the next wall)
      vomRand = p => GBFORM.abstand(bd, p[0], p[1]),
      // (V65: and before a gate that has moved)
      // the new way over which something that wide, standing with its middle at p, would hang by more than a hand (the shrubs of a hedge close a path in three years) → its number, or 0
      WEGNEU = D.o && D.o.wand ? flaechen.filter(f => f.art === 'weg' && f.dicht && f.dicht.length > 1) : [],
      ueberWeg = (p, b) => {
        const f = !klar && WEGNEU.find(f => f.dicht.some((c, i) => i && ENTFORM.segD(p[0], p[1], f.dicht[i - 1], c) < (f.b + b) / 2 - 0.12)); // prettier-ignore
        return f ? f.nr : 0;
      },
      vomHaus = p => Math.min(99, ...[...(L.site.buildings || []).map(b => b.foot), ...(L.site.vorTor || []).map(v => v.P)].map(P => -GBFORM.abstand(P, p[0], p[1]))); // prettier-ignore
    D.hecken = [];
    D.luecken = []; // where the hedge along the border stops because somewhere people sit, play or grow something lies on its line: [{ nr: that area, l: metres, m, L: its line, zu: what closes it }]
    D.beete = [];
    D.straeucher = [];
    D.baeume = [];
    D.tuffs = [];
    // ---------------- hedges: the walls of the garden ----------------
    const duenn = !!(D.o && D.o.duenn), // (a narrow garden had no room for a wide one: entwurf.js)
      artH = randhecke(L, K, W, o, { klar, duenn }).art,
      heck = new Uint8Array(R.n),
      dHart = R.weite(L.hart),
      steht = R.weite(maske(k => L.stamm[k] && !L.krone[k])); // walls and hedges of today
    const quer = D.kulissen || [],
      kranz = !D.nurVorn && !ohneRing(L, K, quer.length), // (does one go round it)
      // (a hedge before the wall of a neighbour would be a second wall: there something climbs instead)
      WAND = klar ? (L.site.neigh || []).filter(P => P.length > 2) : [],
      vorWand = p => WAND.some(P => GBFORM.abstand(P, p[0], p[1]) > -1.5);
    if (!schmal && o.hecken !== false) {
      if (kranz) hecke(false);
      // (beside the house, where the template's hedge would take the way from the street to the terrace, a clipped one as thin as it goes)
      if (kranz && D.o && D.o.wand && !klar && !duenn) hecke(false, true);
      if (L.vorn && !klein.vorn) hecke(true);
    }
    if (o.hecken !== false) for (const q of quer) kulisse(q);
    // (an allotment has its low fence all round: nothing higher than that stands at its border)
    if (D.o && D.o.wand && !W.schreber) schliesse();
    if (D.o && D.o.wand && !W.schreber && !kranz && !D.nurVorn) nebenan();
    // one of them: clipped, as high as the eyes of somebody who sits, from the distance the law asks for at one side to its end in the garden
    function kulisse({ v, von, bis, seite }) {
      const b = 0.6,
        h = 1.6,
        m = Math.max(0.35 + b / 2, abstand(h, 'hecke', undefined, b)) + SPIEL,
        S = [];
      for (let i = 0; i <= 60; i++) {
        const u = seite > 0 ? von + ((bis - von) * i) / 60 : bis - ((bis - von) * i) / 60,
          p = R.welt(u, v),
          k = R.zelle(u, v);
        if (k < 0 || vomRand(p) < m || art[k] || L.bau[k] || L.stamm[k] || L.krone[k] || L.dH[k] < 0.7) {
          if (S.length) break;
          continue;
        }
        S.push(p);
      }
      if (S.length < 2 || weit(S[0], S[S.length - 1]) < 1) return;
      D.hecken.push({ art: 'schnitt', L: glatt(S, SPIEL), dicht: S, b, h, quer: true, farbe: '#4f7a45' });
      const Z = R.linie(S, b + 0.1);
      for (let k = 0; k < R.n; k++) if (Z[k] && !art[k]) heck[k] = 1;
    }
    // round the garden, and in the front garden a low clipped one, nearer to the border: one looks over it
    function hecke(vorn, schmal) {
      const { b, h: hoch, m } = randhecke(L, K, W, o, { vorn, klar, duenn: duenn || schmal }),
        // one always gets from the street to the terrace with a wheelbarrow and a cake: a good metre stays free between hedge and house
        luft = D.o && D.o.wand && !klar ? b / 2 + 1.25 : 0.9,
        da = schmal ? D.hecken.slice() : [],
        // (a strip of paving narrower than a cell, along the street: asked at its own outline)
        aufBelag = p => (L.site.belag || []).some(q => GBFORM.abstand(q.P, p[0], p[1]) > -b / 2 - 0.05) || (L.site.wege || []).some(w => w.L.slice(1).some((c, i) => ENTFORM.segD(p[0], p[1], w.L[i], c) < ((w.b || 1.2) + b) / 2 + 0.05)), // prettier-ignore
        P0 = einzug(bd, m),
        ring = P0
          ? { P: P0 }
          : R.umriss(
              maske(k => L.innen[k] && L.dG[k] >= m),
              { tol: 0.6 * R.q, kanten: [] }
            )[0];
      if (!ring) return;
      // (a border with many small corners: the ring of the cells, every point of it moved to exactly that distance)
      const Q0 = GBFORM.kurve(ring.P.map(p => [p[0], p[1], 1]), true, 0.35), // prettier-ignore
        Q = P0 ? Q0 : Q0.map(p => aufAbstand(bd, p, m)),
        weg = Q.map(p => ueberWeg(p, b)),
        gut = Q.map((p, i) => {
          const l = R.lok(p[0], p[1]),
            k = R.zelle(l[0], l[1]);
          if (k < 0 || art[k] || L.bau[k] || dHart[k] < b / 2 || L.wasser[k] || L.dH[k] < luft || aufBelag(p)) return false; // prettier-ignore
          if (L.vorn && (L.gebiet[k] === L.vorn) !== vorn) return false;
          if (weg[i]) return false;
          if (schmal && (L.dH[k] > 3 || da.some(h => h.dicht.slice(1).some((c, n) => ENTFORM.segD(p[0], p[1], h.dicht[n], c) < h.b / 2 + 0.2)))) return false; // prettier-ignore
          if (!P0 && Math.abs(vomRand(p) - m) > 0.05) return false; // (a nook too narrow for a hedge)
          if (gate && weit(l, gate) < 2.2) return false;
          if ((L.blick || []).some(q => weit(l, q) < 4)) return false;
          if (steht[k] < 1.2 && L.dG[k] < 2) return false;
          return !vorWand(p);
        });
      // pieces of at least two metres, beginning where the first gap is
      const i0 = Math.max(0, gut.indexOf(false)),
        liegt = Q.map((p, i) => {
          const k = gut[i] ? -1 : R.zelle(...R.lok(p[0], p[1]));
          return k < 0 || (L.vorn && (L.gebiet[k] === L.vorn) !== vorn) ? 0 : art[k] || weg[i];
        });
      // (a stump of less than two metres beside a place, mostly round a corner of the border, is no hedge: what closes the gap goes on there)
      for (let i = 0; i < Q.length; i++) {
        const an = j => (i0 + i + j + Q.length) % Q.length;
        let n = 0;
        while (i + n < Q.length && gut[an(n)]) n++;
        const nr = n && n <= 6 ? liegt[an(-1)] || liegt[an(n)] : 0;
        for (let j = 0; nr && j < n; j++) [gut[an(j)], liegt[an(j)]] = [false, nr];
        i += n;
      }
      for (let i = 0; i < Q.length && !schmal; i++) {
        const nr = liegt[(i0 + i) % Q.length];
        if (!nr) continue;
        let n = 1;
        while (i + n < Q.length && liegt[(i0 + i + n) % Q.length] === nr) n++;
        const S = Array.from({ length: n + 2 }, (_, j) => Q[(i0 + i + j - 1 + Q.length) % Q.length]); // (it begins and ends behind the hedge)
        D.luecken.push({ nr, l: r2(GBFORM.laenge(S.slice(1, -1))), m: S[(n >> 1) + 1], L: S, vorn });
        i += n - 1;
      }
      const dunkel = p => {
        const k = R.zelle(...R.lok(p[0], p[1]));
        return artH === 'beeren' && (L.sonne[k] < 6 || L.krone[k] || (L.feucht && L.feucht[k]));
      };
      let S = [];
      const fertig = () => {
        // (in an allotment a fence stands there anyway: no lone piece of clipped hedge where it is too dark for berries)
        if (S.length > 6 && !(W.schreber && dunkel(S[S.length >> 1]))) {
          const artS = schmal || dunkel(S[S.length >> 1]) || (vorn && artH !== 'beeren') ? 'schnitt' : artH;
          // (a row of thirty metres and more is planted as several: a thing has a size it can have)
          for (const T of inStuecken(S, 28)) D.hecken.push({ art: artS, L: glatt(T, SPIEL), dicht: T, b, h: hoch, vorn, farbe: artS === 'wild' ? '#5c8a4c' : artS === 'beeren' ? '#8fb070' : '#4f7a45' }); // prettier-ignore
          const Z = R.linie(S, b + 0.1);
          for (let k = 0; k < R.n; k++) if (Z[k] && !art[k]) heck[k] = 1;
        }
        S = [];
      };
      for (let i = 0; i <= Q.length; i++) {
        const j = (i0 + i) % Q.length;
        if (i < Q.length && gut[j]) {
          if (S.length > 6 && dunkel(Q[j]) !== dunkel(S[S.length - 1])) fertig();
          S.push(Q[j]);
        } else fertig();
      }
    }
    // a bed with an edge of box ends beside a way that was laid across it: cut along the way, so that as much of it stays as can (rest: too little for an edge of its own, it grows into the planting)
    function vorDemWeg(f) {
      const alt = f.P,
        ohneRand = (P, n, d) => {
          // the part of P on the side of n from the line n·x = d
          const aus = [];
          P.forEach((a, i) => {
            const b = P[(i + 1) % P.length],
              [x, y] = [a, b].map(q => q[0] * n[0] + q[1] * n[1] - d);
            if (x >= 0) aus.push(a);
            if (x >= 0 !== y >= 0) aus.push([r2(a[0] + ((b[0] - a[0]) * x) / (x - y)), r2(a[1] + ((b[1] - a[1]) * x) / (x - y)), 1]); // prettier-ignore
          });
          return aus;
        };
      for (const w of flaechen.filter(q => q.art === 'weg' && q.dicht && q.dicht.length > 1))
        for (let i = 1; i < w.dicht.length; i++) {
          const [a, b] = [w.dicht[i - 1], w.dicht[i]],
            l = weit(a, b);
          if (l < 0.02) continue;
          const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
            n = [-t[1], t[0]],
            an = (q, c) => q[0] * c[0] + q[1] * c[1],
            drin = P => Array.from({ length: Math.ceil(l / 0.1) + 1 }, (_, j) => [a[0] + t[0] * Math.min(l, j * 0.1), a[1] + t[1] * Math.min(l, j * 0.1)]).some(c => GBFORM.abstand(P, c[0], c[1]) > 0.05 - w.b / 2); // prettier-ignore
          if (!drin(f.P)) continue;
          const luft = w.b / 2 + 0.04,
            T = [
              [n, an(a, n) + luft],
              [[-n[0], -n[1]], luft - an(a, n)],
              [t, an(b, t) + luft],
              [[-t[0], -t[1]], luft - an(a, t)],
            ]
              .map(([q, d]) => ohneRand(f.P, q, d))
              .filter(P => P.length > 2)
              .sort((x, y) => Math.abs(GBFORM.inhalt(y)) - Math.abs(GBFORM.inhalt(x)));
          if (T.length) f.P = T[0];
        }
      if (f.P === alt) return;
      const M = R.maske(f.P);
      for (let k = 0; k < R.n; k++) if (art[k] === f.nr && !M[k]) art[k] = 0;
      f.m2 = r2(Math.abs(GBFORM.inhalt(f.P)));
      f.rest = f.m2 < 1 || f.m2 / GBFORM.laenge([...f.P, f.P[0]]) < 0.19;
    }
    // a piece of the hedge's line moved to another distance from the border, round its corners
    function amRand(S, m) {
      const P = einzug(bd, m);
      if (!P) return S.map(p => aufAbstand(bd, p, m));
      const C = GBFORM.kurve(P.map(p => [p[0], p[1], 1]), true, 0.2), // prettier-ignore
        nah = p => C.reduce((a, c, i) => (weit(c, p) < weit(C[a], p) ? i : a), 0),
        [a, h, z] = [S[0], S[S.length >> 1], S[S.length - 1]].map(nah),
        n = C.length,
        vor = (h - a + n) % n <= (z - a + n) % n;
      return Array.from(
        { length: (vor ? (z - a + n) % n : (a - z + n) % n) + 1 },
        (_, i) => C[(a + (vor ? i : -i) + n) % n]
      );
    }
    // where a way runs close to the border, or an island of fruit trees lies there, the hedge goes on beside it, only narrower. (Where the way leads out of the garden it stays open)
    function schmaler(q, b) {
      const h = Math.min(1.8, W.hecke || 1.6),
        insel = flaechen[q.nr - 1].insel || /^insel/.test(flaechen[q.nr - 1].ecke || ''),
        m = Math.max(0.5 + b / 2, abstand(h, 'hecke', undefined, b)) + SPIEL;
      let S = [],
        lang = 0;
      const n0 = D.hecken.length,
        fertig = () => {
          if (S.length > 3) {
            D.hecken.push({ art: 'schnitt', L: glatt(S, SPIEL), dicht: S, b, h, farbe: '#4f7a45' });
            lang += GBFORM.laenge(S);
            const Z = R.linie(S, b + 0.1);
            for (let k = 0; k < R.n; k++) if (Z[k] && !art[k]) heck[k] = 1;
          }
          S = [];
        };
      for (const p of amRand(q.L, m)) {
        const k = R.zelle(...R.lok(...p));
        if (
          k < 0 ||
          (art[k] && !(insel && art[k] === q.nr)) ||
          ueberWeg(p, b) ||
          L.bau[k] ||
          L.wasser[k] ||
          L.dH[k] < 0.9 ||
          (steht[k] < 1.2 && L.dG[k] < 2)
        )
          fertig(); // prettier-ignore
        else S.push(p);
      }
      fertig();
      if (lang > 0.7 * q.l) return 'hecke';
      if (b > 0.6) {
        D.hecken.length = n0;
        return schmaler(q, 0.55);
      }
    }
    // (along running water no fence and no wall: a flood piles up behind it, and whoever sits there has come for the view of the water)
    function amBach(p) {
      const B = L.site.bach;
      return !!B && !!B.line && B.line.length > 1 && Math.min(...B.line.slice(1).map((c, i) => ENTFORM.segD(p[0], p[1], B.line[i], c))) - (B.w || 1) / 2 < 5.3; // prettier-ignore
    }
    // … and what closes the gap it leaves beside a terrace, a place to sit, the vegetables: a screen as the template has it, and ivy on wire where a fire burns
    function schliesse() {
      const wo = schirm(K);
      for (const q of D.luecken) {
        const f = flaechen[q.nr - 1];
        // (the far parts of a large plot have borders of their own: entwurf_ausbau.js)
        if (q.vorn || q.l < 0.8 || f.zone) continue;
        if (f.art === 'weg' || f.art === 'beet') q.zu = schmaler(q, artH === 'schnitt' ? 0.55 : 0.8);
        if (!/^(platz|terrasse|kueche|spiel|rasen|wiese|wasser)$/.test(f.art)) continue;
        // (a wall, a fence or a hedge of today stands there, or the house of a neighbour)
        const k = R.zelle(...R.lok(...q.m));
        if (
          (steht[k] < 1.2 && L.dG[k] < 2) ||
          (L.site.neigh || []).some(P => P.length > 2 && GBFORM.abstand(P, ...q.m) > -1.5)
        ) {
          q.zu = 'heute';
          continue;
        }
        const w = f.feuer || f.id === 'feuer' || /feuer|grill/.test(f.ecke || '') ? WAND_AM_FEUER : wo;
        let S = [];
        const fertig = () => {
          const P = S.length > 1 ? glatt(S, 0.04) : [];
          if (P.length > 1 && (!q.zu || GBFORM.laenge(P) > 1.5)) {
            q.zu = w.typ;
            klein.linien = klein.linien || [];
            klein.linien.push({ typ: w.typ, name: w.name, L: P, b: w.b, o: { ...w.o }, farbe: w.farbe, schirm: q.nr });
            const Z = R.linie(S, w.b);
            for (let i = 0; i < R.n; i++) if (Z[i] && !art[i]) heck[i] = 1;
          }
          S = [];
        };
        for (const p of amRand(q.L, w.b / 2 + 0.06))
          if (amBach(p)) fertig();
          else S.push(p);
        fertig();
        q.zu = q.zu || 'bach';
      }
    }
    // terraced houses and courts, where no hedge goes round: whoever sits on the terrace sits beside the table of the neighbours. Along its first metres stands a screen, farther out planting is enough
    function nebenan() {
      const ter = flaechen.find(f => f.art === 'terrasse' && f.P);
      if (!ter) return;
      const P = ter.P.map(p => R.lok(p[0], p[1])),
        [u0, v0] = [0, 1].map(i => Math.min(...P.map(p => p[i]))),
        [u1, v1] = [0, 1].map(i => Math.max(...P.map(p => p[i]))),
        w = schirm(K),
        m = w.b / 2 + 0.05,
        // (the wall of a house right on the border, or a wall or a hedge of today: there it is closed already. aussen: a step beyond the border)
        zu = (q, aussen) =>
          [...(L.site.neigh || []), ...(L.site.buildings || []).map(b => b.foot)].some(N => N.length > 2 && GBFORM.abstand(N, aussen[0], aussen[1]) > -0.1) || // prettier-ignore
          (L.site.linien || []).some(d => d.typ !== 'zaun' && d.L && d.L.slice(1).some((c, i) => ENTFORM.segD(q[0], q[1], d.L[i], c) < 0.9)); // prettier-ignore
      let da = 0;
      for (const s of [-1, 1]) {
        let S = [];
        const fertig = () => {
          const G = S.length > 1 ? glatt(S, 0.04) : [];
          if (G.length > 1 && GBFORM.laenge(G) > 1.1) {
            klein.linien = klein.linien || [];
            klein.linien.push({ typ: w.typ, name: w.name, L: G, b: w.b, o: { ...w.o, saum: 'kahl' }, farbe: w.farbe, schirm: ter.nr }); // prettier-ignore
            const Z = R.linie(S, w.b);
            for (let i = 0; i < R.n; i++) if (Z[i] && !art[i]) heck[i] = 1;
            da++;
          }
          S = [];
        };
        for (let v = v0 + 0.05; v <= v0 + clamp(v1 - v0, 3, 3.8) + 0.01; v += 0.25) {
          // (from the edge of the terrace out to the border: farther than a good metre and a half there is a garden between the two)
          const u = s < 0 ? u0 : u1,
            a = [-0.3, 0, 0.4, 0.8, 1.2, 1.6].find(t => vomRand(R.welt(u + s * t, v)) < 0.45);
          if (a === undefined) {
            fertig();
            continue;
          }
          const p = R.welt(u + s * a, v),
            q = aufAbstand(bd, p, m),
            k = R.zelle(...R.lok(q[0], q[1]));
          if (k < 0 || zu(q, R.welt(u + s * (a + vomRand(p) + 0.3), v)) || (L.vorn && L.gebiet[k] === L.vorn))
            fertig(); // prettier-ignore
          else S.push(q);
        }
        fertig();
      }
      if (!da) return;
      const satz = [ENTWORTE.T('Zum Nachbarn steht ein Sichtschutz, {h} m hoch.', { h: w.o.h }), ENTWORTE.T('Sprich ihn vorher mit ihm ab.')].join(' '); // prettier-ignore
      if (ter.saetze) ter.saetze[3] = satz;
      ter.grund = ter.saetze ? ter.saetze.filter(Boolean).join(' ') : `${ter.grund || ''} ${satz}`.trim();
    }
    // the hedge of a part keeps the distance the law asks for, as the one round the garden does; where that one already stands it needs none of its own → the pieces that are left
    function vomNachbarn(h, aussen) {
      const Q = GBFORM.kurve(h.L, false, 0.3),
        soll = Math.max(0.5 + h.b / 2, abstand(h.h, 'hecke', undefined, h.b)) + SPIEL;
      if (Q.every(p => vomRand(p) >= soll - 0.01)) return [{ ...h, dicht: Q }];
      const doppelt = p => aussen.some(x => x.dicht.some(e => Math.hypot(e[0] - p[0], e[1] - p[1]) < (x.b + h.b) / 2 + 0.5)); // prettier-ignore
      let S = [];
      const aus = [],
        fertig = () => {
          if (S.length > 6) aus.push({ ...h, L: glatt(S, SPIEL), dicht: S });
          S = [];
        };
      for (const p of Q) {
        const q = vomRand(p) < soll ? aufAbstand(bd, p, soll) : p;
        if (vomRand(q) < soll - 0.05 || (q !== p && doppelt(q))) fertig();
        else S.push([q[0], q[1]]);
      }
      fertig();
      return aus;
    }
    // (what is drawn into a small garden opens where a way goes through that was laid after it)
    function offenAmWeg(h) {
      const W = flaechen.filter(f => f.art === 'weg' && f.dicht && f.dicht.length > 1),
        Q = GBFORM.kurve(h.L, false, 0.1),
        zu = Q.map(p => W.some(f => Q.length && f.dicht.some((c, i) => i && ENTFORM.segD(p[0], p[1], f.dicht[i - 1], c) < (f.b + h.b) / 2 - 0.03))); // prettier-ignore
      if (!zu.some(Boolean)) return [h];
      const aus = [];
      for (let i = 0; i < Q.length;) {
        let j = i;
        while (j < Q.length && zu[j] === zu[i]) j++;
        if (!zu[i] && GBFORM.laenge(Q.slice(i, j)) > 0.6) aus.push({ ...h, L: glatt(Q.slice(i, j), 0.03) });
        i = j;
      }
      return aus;
    }
    if (klein.linien) klein.linien = klein.linien.flatMap(q => (q.typ === 'lichterkette-frei' ? [q] : offenAmWeg(q)));
    // the hedges somebody has drawn into a small garden
    if (o.hecken !== false)
      for (const h of klein.hecken.flatMap(offenAmWeg))
        for (const q of vomNachbarn(h, D.hecken.slice())) {
          D.hecken.push({ ...q, farbe: h.art === 'wolke' ? '#5b8a4f' : '#4f7a45' });
          const Z = R.linie(q.dicht, h.b + 0.1);
          for (let k = 0; k < R.n; k++) if (Z[k] && !art[k]) heck[k] = 1;
        }
    // the hedges of the parts of a large plot, and the beds in them (entwurf_ausbau.js)
    if (D.ausbau) {
      const aussen = [...D.hecken];
      for (const h of D.ausbau.hecken)
        for (const q of vomNachbarn(h, aussen))
          D.hecken.push({ ...q, farbe: h.art === 'wild' ? '#5c8a4c' : '#4f7a45' });
      D.ausbau.beete.forEach((b, i) => D.beete.push({ id: 'zb' + i, nr: 600 + i, ...b }));
    }
    // ---- a large plot is a room too: along its far borders grows a hedge as it likes, in pieces. Between neighbours with windows of five metres in it; where the land is open only its corners
    // are closed and its long sides held in the middle, so that the view out has a frame. (None round a pasture, which has its fence.) The parts stand already: it takes what they leave
    const rahmen = new Uint8Array(R.n);
    if (D.ausbau && o.hecken !== false) rahmenhecke();
    const dRahmen = R.weite(rahmen),
      // (no trunk stands in a hedge, in this one or in one of the parts)
      dHecke = R.weite(hecken());
    function hecken() {
      const Z = Uint8Array.from(rahmen);
      for (const h of D.ausbau ? D.hecken : []) {
        if (h.zone === undefined) continue;
        const M = R.linie(h.dicht || h.L, h.b, true);
        for (let k = 0; k < R.n; k++) if (M[k]) Z[k] = 1;
      }
      return Z;
    }
    function rahmenhecke() {
      const offen = (W.hecke || 1.6) <= 1,
        streng = artH === 'schnitt' && ['gerade', 'achse'].includes(D.form),
        [art0, b, h] = streng ? ['schnitt', 0.9, 1.8] : ['wild', 1.9, 1.9],
        m = Math.max(0.5 + b / 2, abstand(h, 'hecke', undefined, b)) + SPIEL,
        P0 = einzug(bd, m),
        n = Math.round(L.typ.m2) + K.id.length * 7;
      if (!P0) return;
      // ring: [x, y, metres from its beginning]; wo: the same of its corners
      const Q = GBFORM.kurve(P0.map(p => [p[0], p[1], 1]), true, 0.5), // prettier-ignore
        S = [0];
      for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + weit(Q[i - 1], Q[i]));
      const ganz = S[Q.length - 1] + weit(Q[Q.length - 1], Q[0]),
        um = (a, c) => Math.min(Math.abs(a - c), ganz - Math.abs(a - c)),
        ecken = P0.map((p, i) => {
          const [v, w] = [P0[(i + P0.length - 1) % P0.length], P0[(i + 1) % P0.length]],
            d = Math.atan2(p[0] - v[0], p[1] - v[1]) - Math.atan2(w[0] - p[0], w[1] - p[1]);
          return { p, dreh: Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / RAD, v, w };
        })
          .filter(e => e.dreh > 35)
          .map(e => ({ ...e, s: S[Q.reduce((a, q, i) => (weit(q, e.p) < weit(Q[a], e.p) ? i : a), 0)] })), // prettier-ignore
        // (the middle of a side, a little off it)
        mitten = ecken.flatMap((e, i) => {
          const l = (ecken[(i + 1) % ecken.length].s - e.s + ganz) % ganz || ganz,
            t = Math.floor(l / 42);
          return Array.from({ length: Math.min(t, 4) }, (_, j) => (e.s + (l * (j + 1)) / (t + 1) + 5 * (zufall(i, n + j) - 0.5)) % ganz); // prettier-ignore
        }),
        soll = s => (offen ? ecken.some(e => um(e.s, s) < 8) || mitten.some(c => um(c, s) < 6.5) : (s + 3 * zufall(Math.floor(s / 26), n)) % 26 > 5); // prettier-ignore
      const Z = new Map(D.ausbau.zonen.map(z => [z.nr, z])),
        wegNah = R.weite(maske(k => art[k] && flaechen[art[k] - 1].art === 'weg')),
        bach = R.weite(L.wasser),
        blick = D.ausbau.weitblick,
        tm1 = [(D.tb.u0 + D.tb.u1) / 2, D.tb.v1],
        // (the long look goes on over the border)
        imBlick = q => {
          if (!blick) return false;
          const l = weit(tm1, blick.m) || 1,
            e = [(blick.m[0] - tm1[0]) / l, (blick.m[1] - tm1[1]) / l],
            [x, y] = [q[0] - tm1[0], q[1] - tm1[1]];
          return x * e[0] + y * e[1] > 0 && Math.abs(x * e[1] - y * e[0]) < 5;
        },
        fest = [...D.ausbau.sachen.map(q => q.flaeche || q.P), ...D.beete.filter(q => q.zone && q.P).map(q => q.P)].filter(Boolean), // prettier-ignore
        gut = Q.map((p, i) => {
          if (!soll(S[i])) return false;
          const l = R.lok(p[0], p[1]),
            k = R.zelle(l[0], l[1]),
            f = k >= 0 && art[k] ? flaechen[art[k] - 1] : null;
          if (!f || !f.basis || /^(weide|tiere)$/.test((Z.get(f.zone) || {}).art || '')) return false;
          if (L.dH[k] < 7 || wegNah[k] < b / 2 + 0.5 || bach[k] < 3 || dHart[k] < b / 2 + 0.3 || L.stamm[k] || (L.krone[k] && L.sonne[k] < 3)) return false; // prettier-ignore
          if ((gate && weit(l, gate) < 4) || imBlick(l) || (L.blick || []).some(q => weit(l, q) < 4)) return false;
          if ((L.site.trees || []).some(t => Math.hypot(t[0] - p[0], t[1] - p[1]) < b / 2 + 0.9)) return false;
          if (D.hecken.some(x => x.dicht.some(e => Math.hypot(e[0] - p[0], e[1] - p[1]) < (x.b + b) / 2 + 0.5))) return false; // prettier-ignore
          return !fest.some(P => GBFORM.abstand(P, p[0], p[1]) > -b / 2 - 0.4);
        });
      const i0 = Math.max(0, gut.indexOf(false));
      let T = [];
      for (let i = 0; i <= Q.length; i++) {
        const j = (i0 + i) % Q.length;
        if (i < Q.length && gut[j]) {
          T.push(Q[j]);
          continue;
        }
        // (shorter than five metres it would be a bush, and no hedge)
        if (T.length > 2 && GBFORM.laenge(T) >= 5) for (const X of inStuecken(T, 26)) {
          D.hecken.push({ art: art0, L: glatt(X, SPIEL), dicht: X, b, h, rahmen: true, farbe: streng ? '#4f7a45' : '#5c8a4c' }); // prettier-ignore
          const M = R.linie(X, b, true);
          for (let k = 0; k < R.n; k++) if (M[k]) rahmen[k] = 1;
        } // prettier-ignore
        T = [];
      }
      // a tree or two before each closed corner: a group, as it grows at the edge of a field
      for (const [i, e] of ecken.entries()) {
        const [x, y] = [e.v, e.w].reduce((a, q) => { const l = weit(q, e.p) || 1; return [a[0] + (q[0] - e.p[0]) / l, a[1] + (q[1] - e.p[1]) / l]; }, [0, 0]), // prettier-ignore
          l = Math.hypot(x, y) || 1,
          q = R.lok(e.p[0] + (x / l) * 5.4, e.p[1] + (y / l) * 5.4),
          k = R.zelle(...q),
          f = k >= 0 && art[k] ? flaechen[art[k] - 1] : null;
        if (f && f.basis && !/^(weide|tiere|nutz|feld)$/.test((Z.get(f.zone) || {}).art || '') && feld(R.weite(rahmen), q) < 6) D.ausbau.baeume.push({ m: q, zone: f.zone, liste: 'saum', wozu: 'hain', i: i + n, r: 3, dicht: 0.8 }); // prettier-ignore
      }
    }
    // the fence for a dog: along the border, open at the gate, and only where none stands today
    D.zaun = [];
    if (W.hund) {
      const alt = (L.site.fences || [])
          .map(f => (Array.isArray(f) ? f : f.L || f.line || []))
          .filter(f => f.length > 1),
        // (the line of the fence: the border, a hand's breadth inside, with whole corners)
        LINIE = innenlinie(bd, 0.16);
      let S = [];
      const zu = () => {
        if (S.length > 1 && weit(S[0], S[S.length - 1]) > 0.8) D.zaun.push(glatt(S, 0.05));
        S = [];
      };
      LINIE.forEach((a, i) => {
        const b = LINIE[(i + 1) % LINIE.length],
          l = weit(a, b);
        for (let d = 0; d <= l; d += 0.4) {
          const p = [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l],
            k = R.zelle(...R.lok(p[0], p[1]));
          if (GBFORM.abstand(bd, p[0], p[1]) < 0.1) continue; // (a corner with sides shorter than that)
          if (
            (L.gate && weit(p, L.gate) < 0.8) ||
            (k >= 0 && L.bau[k]) ||
            alt.some(f => f.slice(1).some((c, j) => ENTFORM.segD(p[0], p[1], f[j], c) < 0.7))
          )
            zu(); // prettier-ignore
          else S.push(p);
        }
      });
      zu();
    }
    if (D.o && D.o.wand && !W.hund && !D.nurVorn) einfriedung();
    // a low fence along every side where no hedge goes round: a narrow garden lies open in the meadow next door without it. An allotment has one all round, its hedge of berries behind it
    // (most sites ask for that, 1.25 m at most). Not in the front garden, which ends in its own manner (entwurf_vorn.js), not before a wall, and with a gap where one goes in and out
    function einfriedung() {
      const w = zaunart(K),
        LINIE = innenlinie(bd, w.b / 2 + 0.06),
        HAUS = [...(L.site.neigh || []), ...(L.site.buildings || []).map(b => b.foot)].filter(P => P.length > 2),
        strich = (p, Q, d) => Q.slice(1).some((c, i) => ENTFORM.segD(p[0], p[1], Q[i], c) < d),
        // (a wall, a hedge or a fence of today – drawn by hand or found on the aerial photo – closes that side already: how far from its middle that reaches)
        HEUTE = [...(L.site.linien || []).map(d => ({ L: d.L, b: d.b })), ...(L.site.fences || []).map(f => ({ L: Array.isArray(f) ? f : f.L || f.line }))].filter(f => f.L && f.L.length > 1), // prettier-ignore
        WEGE = [...flaechen.filter(f => f.art === 'weg' && f.linie).map(f => ({ L: f.linie, b: f.b })), ...(L.site.wege || []).filter(q => q.L && q.L.length > 1)], // prettier-ignore
        SCHIRME = (klein.linien || []).filter(q => /^(zaun|mauer|hecke)-frei$/.test(q.typ) && !q.luft).map(q => q.L),
        SACHEN = klein.sachen.filter(q => q.P && !q.ueber).map(q => q.P),
        // (an allotment is entered through its fence: a garden gate hangs in it where the way comes in)
        vorTor = p => (gate ? weit(R.lok(p[0], p[1]), gate) : 99),
        zu = p => {
          const k = R.zelle(...R.lok(p[0], p[1])),
            t = vorTor(p) < 0.9;
          if (k >= 0 && L.vorn && L.gebiet[k] === L.vorn) return true;
          // (in a garden with a hedge only where that has no room: beside the house, and where a way takes its place)
          if (kranz && !W.schreber && !(k >= 0 && (L.dH[k] < 2.8 || WEGE.some(q => strich(p, q.L, (q.b || 1) / 2 + 1.1))))) return true; // prettier-ignore
          if (amBach(p) || HAUS.some(P => GBFORM.abstand(P, p[0], p[1]) > -0.25) || HEUTE.some(f => strich(p, f.L, (f.b || 0.1) / 2 + 0.65))) return true; // prettier-ignore
          if (t) return !W.schreber;
          return (
            SCHIRME.some(Q => strich(p, Q, 0.12)) ||
            SACHEN.some(P => GBFORM.abstand(P, p[0], p[1]) > -0.07) ||
            WEGE.some(q => strich(p, q.L, 0.3)) ||
            (!W.schreber && D.hecken.some(h => !h.quer && strich(p, h.dicht || h.L, h.b / 2 + 0.6)))
          );
        },
        Q = LINIE.flatMap((a, i) => {
          const b = LINIE[(i + 1) % LINIE.length],
            n = Math.max(1, Math.round(weit(a, b) / 0.2));
          return Array.from({ length: n }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
        }),
        frei = Q.map(p => vomRand(p) > 0.02 && !zu(p)),
        // where in a piece the gate hangs, and whether it has a post and a field of fence on both sides
        tor = T => {
          const i = T.reduce((n, p, i) => (vorTor(p) < (n < 0 ? 1 : vorTor(T[n])) ? i : n), -1),
            s = i < 0 ? 0 : GBFORM.laenge(T.slice(0, i + 1));
          return i < 0 ? null : { s, gut: s > 0.9 && GBFORM.laenge(T) - s > 0.9 };
        };
      // the pieces begin where the first gap is; a ring without one begins opposite the gate
      let i0 = frei.indexOf(false),
        S = [];
      if (i0 < 0)
        i0 = gate ? (Q.reduce((n, p, i) => (vorTor(p) < vorTor(Q[n]) ? i : n), 0) + (Q.length >> 1)) % Q.length : 0;
      const fertig = () => {
        const t = tor(S);
        if (t && !t.gut) S = S.filter(p => vorTor(p) > 0.8);
        if (S.length > 5) {
          klein.linien = klein.linien || [];
          const X =
            [28, 23, 18, 14].map(m => inStuecken(S, m)).find(X => X.every(T => (tor(T) || { gut: true }).gut)) ||
            inStuecken(S, 28);
          for (const T of X) {
            const t = tor(T);
            klein.linien.push({ typ: w.typ, name: w.name, L: glatt(T, 0.03).map(p => [p[0], p[1], 1]), b: w.b, o: { ...w.o, ...(t && { tor: r2(t.s), torw: 1.1 }) }, farbe: w.farbe, rand: true }); // prettier-ignore
          }
        }
        S = [];
      };
      for (let i = 0; i <= Q.length; i++) {
        const j = (i0 + i) % Q.length;
        if (i < Q.length && frei[j]) S.push(Q[j]);
        else fertig();
      }
      const m = (klein.linien || []).filter(q => q.rand).reduce((n, q) => n + GBFORM.laenge(q.L), 0);
      if (m > 2) D.einfriedung = { name: w.name, h: w.o.h, m, schreber: !!W.schreber };
    }
    // the strip outside the hedge belongs to it
    const zurHecke = klar && kranz && R.weite(heck),
      rest = maske(
        k => D.rest[k] && !heck[k] && !(L.dG[k] < 0.62 && kranz && !(zurHecke && zurHecke[k] > 0.7)) && L.dH[k] >= 0.32
      ), // (a hand and a half along the walls stays bare: splash water)
      offen = R.weite(maske(k => art[k] > 0)),
      halb = R.weite(rest.map(v => 1 - v)),
      bandS = [0.55, 1.3, 2][clamp(W.pflege || 2, 1, 3) - 1];
    // ---------------- trees: the roof ----------------
    const sued = L.lat < 0 ? 0 : 180,
      baeume = (L.site.trees || []).map(t => ({ m: R.lok(t[0], t[1]), r: t[2], alt: true })),
      kuecheN = raum.kueche;
    // a view stays open from the terrace outwards, and what is to stay free stays free
    const tm0 = [(D.tb.u0 + D.tb.u1) / 2, D.tb.v1 - 0.5],
      // (… and so does the one to the pond that has always been there)
      blicke = [...(L.blick || []), ...(raum.wasser && raum.wasser.see ? [raum.wasser.m] : [])],
      offenerBlick = (m, r) => !blicke.some(b => ENTFORM.segD(m[0], m[1], tm0, [b[0] + (b[0] - tm0[0]) * 0.3, b[1] + (b[1] - tm0[1]) * 0.3]) < r * 0.8 + 0.6); // prettier-ignore
    // no trunk within reach of a way or of what stands in a yard, no leaves over the pond
    const zumWeg = R.weite(
        maske(k => art[k] && ['weg', 'bach', 'bestand', 'terrasse', 'platz', 'hof', 'stell', 'spiel'].includes(flaechen[art[k] - 1].art)) // prettier-ignore
      ),
      zumAlten = R.weite(maske(k => art[k] && flaechen[art[k] - 1].art === 'bestand' && flaechen[art[k] - 1].linie)),
      // (nor over the hollow of the rain: what blooms there wants the sun)
      zumTeich = R.weite(
        maske(k => L.wasser[k] || (art[k] && (flaechen[art[k] - 1].art === 'wasser' || flaechen[art[k] - 1].mulde)))
      ),
      zumGemuese = R.weite(
        maske(k => art[k] && (flaechen[art[k] - 1].art === 'kueche' || flaechen[art[k] - 1].id === 'haeuschen'))
      ),
      zumSchuppen = R.weite(maske(k => raum.hof && raum.hof.schuppen && art[k] === raum.hof.nr)),
      // (where a fire burns: a place of its own, or the bowl at the seat)
      feuer = raum.feuer ? raum.feuer.m : raum.ziel && raum.ziel.feuerschale ? raum.ziel.m : null;
    // no branch within two and a half metres of a flue (half a metre more: the hut has yet to find its spot on its place)
    const ofen = raum.haeuschen && raum.haeuschen.haus.was === 'sauna' ? raum.haeuschen.m : null,
      oefen = ((D.ausbau || {}).sachen || []).filter(q => q.typ === 'sauna').map(q => q.m),
      amOfen = (m, r) => (!!ofen && weit(m, ofen) < r * 1.1 + 3.2) || oefen.some(o => weit(m, o) < r * 1.12 + 2.7);
    // (a shrub stands on the ground of a part, never in a bed or on a place)
    const art_zu = k => art[k] && !flaechen[art[k] - 1].basis;
    // the things and the beds of the parts of a large plot are there first: no trunk in a heap of stones, no crown over a glass roof, over vegetables or over flowers that need the sun
    const DINGE = [...((D.ausbau || {}).sachen || []), ...klein.sachen.filter(q => !q.ueber)].filter(q => q.P).map(q => ({ P: q.P, m: q.m, r: Math.hypot(q.w, q.d) / 2, frei: !!q.bau || /^(hochbeet|huegel-frei)$/.test(q.typ) })), // prettier-ignore
      // (the bands across a slope are flowers that need the sun as well. A crown may grow an eighth wider than the middle the table has)
      SONNIG = [...((D.ausbau || {}).beete || []).filter(b => /^(stauden|praerie|gemuese)$/.test(b.pflanzung)), ...flaechen.filter(f => f.band && /^(stauden|praerie|rosen|lavendel)$/.test(f.pflanzung))].map(b => ({ P: b.P, K: GBFORM.kasten(b.P) })), // prettier-ignore
      imDing = (m, r, luft) => {
        const p = R.welt(m[0], m[1]);
        return (
          DINGE.some(q => weit(q.m, m) < q.r + Math.max(luft, q.frei ? 1.12 * r + 0.25 : 0) && GBFORM.abstand(q.P, p[0], p[1]) > -Math.max(luft, q.frei ? 1.12 * r + 0.25 : 0)) || // prettier-ignore
          (r > 1 && SONNIG.some(b => p[0] > b.K[0] - 1.12 * r && p[0] < b.K[1] + 1.12 * r && p[1] > b.K[2] - 1.12 * r && p[1] < b.K[3] + 1.12 * r && GBFORM.abstand(b.P, p[0], p[1]) > -1.12 * r - 0.1)) // prettier-ignore
        );
      };
    // (what is drawn to the centimetre is measured to the centimetre: how far from the edge of everything one walks on)
    const GEHT = klar || klein.vorn ? flaechen.filter(f => !f.licht && /^(weg|bach|bestand|terrasse|platz|hof|kueche|spiel|stell)$/.test(f.art)).map(f => (f.dicht ? { L: f.dicht, b: f.b } : f.P ? { P: GBFORM.kurve(f.P, true, 0.25) } : null)).filter(Boolean) : [], // prettier-ignore
      zurLinie = (q, Q) => Q.reduce((b, c, i) => (i ? Math.min(b, ENTFORM.segD(q[0], q[1], Q[i - 1], c)) : b), 1e9),
      zuWegen = m => {
        const p = R.welt(m[0], m[1]);
        return GEHT.reduce((b, g) => Math.min(b, g.L ? zurLinie(p, g.L) - g.b / 2 : -GBFORM.abstand(g.P, p[0], p[1])), 1e9); // prettier-ignore
      };
    // (a hollow for the rain is dry on most days: a tree somebody has drawn beside it stands there well, as long as no real water is near)
    const NASSE = R.weite(maske(k => L.wasser[k] || (art[k] && flaechen[art[k] - 1].art === 'wasser'))),
      MULDE = m => NASSE[R.zelle(m[0], m[1])] > 2;
    const passt = (m, r, h, q = {}) => {
      const k = R.zelle(m[0], m[1]);
      if (amOfen(m, r)) return false;
      if (
        k >= 0 &&
        ((q.genau ? zuWegen(m) < 0.42 : zumWeg[k] < 0.7) ||
          zumAlten[k] < r * 1.1 ||
          dHecke[k] < 0.9 ||
          (zumTeich[k] < r + 0.6 && !(q.genau && MULDE(m))) ||
          zumGemuese[k] < r + 0.3 ||
          // (no leaves in the gutter of the shed: one tree grows wider than the next of its kind, and its roof stands out; and three metres from the flames to the edge of the grown crown)
          zumSchuppen[k] < 1.12 * r + 0.35 ||
          (feuer && weit(m, feuer) < r * 1.1 + 3.2) ||
          L.sonne[k] < (q.licht ?? braucht(q.id)))
      )
        return false;
      if (k >= 0 && L.freiHalten && L.freiHalten[k] > 0.25) return false;
      if (h > 1.4 && !offenerBlick(m, r)) return false;
      if (k >= 0 && L.feucht && L.feucht[k] && !NASS.has(q.id)) return false;
      if (k < 0 || !L.innen[k] || L.bau[k] || L.wasser[k] || (!q.genau && (L.dG[k] < Math.max(abstand(h, 'baum', q.id) + RUHE, q.rand || 0) || L.dH[k] < Math.max(2, r * 1.08 + 0.3)))) return false; // prettier-ignore
      if (baeume.some(b => weit(b.m, m) < (b.r + r) * (q.dicht || 0.88)) || imDing(m, r, q.genau ? 0.45 : 0.9))
        return false;
      // (a ready-made corner that lives in the sun keeps it: no crown over its beds)
      if (flaechen.some(f => f.ecke && /^(morgen|abend|sonne|offen)$/.test(f.sucht) && weit(f.m, m) < r + f.r * 0.6))
        return false;
      const f = art[k] ? flaechen[art[k] - 1].art : 'rest';
      if (!(q.auf || ['rest', 'wiese', 'obst', 'hain', 'beet']).includes(f) && !(q.genau && art[k] && flaechen[art[k] - 1].licht) && !(k >= 0 && art[k] && flaechen[art[k] - 1].basis)) return false; // prettier-ignore
      // not so that the vegetables stand in its shade at noon
      const p = R.welt(...m);
      if (raum.hof && raum.hof.schuppen && raum.hof.P && -GBFORM.abstand(raum.hof.P, p[0], p[1]) < 1.12 * r + 0.1)
        return false; // (cells are coarse: to the centimetre at last)
      if (vomRand(p) < Math.max(abstand(h, 'baum', q.id) + (q.genau ? -0.005 : RUHE), q.rand || 0) || vomHaus(p) < (q.wand || Math.max(2, r * 1.15 + 0.3))) return false; // prettier-ignore
      if (kuecheN && h > 3) {
        const kg = R.welt(...kuecheN.m),
          s = [Math.sin(sued * RAD), Math.cos(sued * RAD)],
          v = [p[0] - kg[0], p[1] - kg[1]],
          laengs = v[0] * s[0] + v[1] * s[1],
          quer = Math.abs(v[0] * s[1] - v[1] * s[0]);
        if (laengs > 0 && laengs < h * 0.9 + 1.5 && quer < r + (kuecheN.w || 4) * 0.45) return false;
      }
      return true;
    };
    const setzeB = (m, w, wozu, grund, zone, licht) => {
      const p = R.welt(...m);
      baeume.push({ m, r: w[2] / 2, licht });
      D.baeume.push({ m, x: licht === undefined ? r2(p[0]) : Math.round(p[0] * 1000) / 1000, y: licht === undefined ? r2(p[1]) : Math.round(p[1] * 1000) / 1000, r: w[2] / 2, h: w[3], id: w[0], name: w[1], wozu, grund: ENTWORTE.T(grund), farbe: wozu === 'obst' ? '#7ba64f' : wozu === 'haus' ? '#5f9a4e' : '#4f8a48', ...(zone && { zone }) }); // prettier-ignore
    };
    const suche = (w, wert, q) => {
      let best = null;
      const s = Math.max(1, Math.round(0.6 / R.q));
      for (let j = 0; j < R.nv; j += s)
        for (let i = 0; i < R.nu; i += s) {
          const k = j * R.nu + i;
          if (!L.innen[k]) continue;
          // (whether it may stand there is asked where it would stand best so far)
          const m = R.ort(k),
            x = wert(m, k);
          if (x > 0 && (!best || x > best.x) && passt(m, w[2] / 2, w[3], { ...q, id: w[0] })) best = { x, m };
        }
      return best && best.m;
    };
    const glocke = (x, m, b) => Math.exp(-(((x - m) / b) ** 2)),
      tm = [(D.tb.u0 + D.tb.u1) / 2, D.tb.v1],
      baum = (liste, i) => von(liste)[Math.abs(i) % von(liste).length],
      saat = Math.round(L.typ.m2) + K.id.length * 7;
    // a tree for the house: shade on the terrace in the afternoon, and beside the view, not in it
    const nachmittag = (L.lat < 0 ? 315 : 235) * RAD,
      sv = [Math.sin(nachmittag), Math.cos(nachmittag)],
      su = [sv[0] * R.U[0] + sv[1] * R.U[1], sv[0] * R.V[0] + sv[1] * R.V[1]];
    // the tree of a court stands in the paving: round it a circle of gravel lets the rain through to its roots, and a bench runs round the trunk. The middle of the paving would be the
    // dullest place for it, one step aside it gives the court a side to sit on
    if (K.hofbaum && !D.gezeichnet && raum.mitte && raum.mitte.art === 'platz') hofbaum(raum.mitte);
    for (const w of klein.baeume) {
      if (w.hof ? hofbaum(flaechen[w.hof - 1]) : wunschbaum(w)) continue;
      // (the law of this state, the soil or a wall allows none of them: then what needs less room)
      if (typeof w.sonst === 'function') w.sonst();
      else klein.sachen.push(...(w.sonst || []));
    }
    // a tree somebody has drawn: of the kinds he thought of the first that may stand there, a step aside where the law, a wall or a way asks for it
    function wunschbaum(w) {
      // (who knows plants is asked beforehand: a maple that late frost takes would be struck out afterwards, and the bench round its trunk would stand round nothing)
      const [wx, wy] = R.welt(...w.m),
        A = w.arten.map(id => GEHOELZ.get(id)).filter(x => x && !(x[2] > w.breit) && erlaubt(x) && !(o.nachsehen && o.nachsehen([{ id: x[0], x: wx, y: wy }]).length)), // prettier-ignore
        N = Math.ceil((w.streu || 0.6) / 0.2);
      for (const x of [...A.filter(gern), ...A.filter(x => !gern(x))])
        for (const mitte of [w.m, ...(w.auch || [])]) for (let i = 0; i <= N; i++)
          for (const m of i ? ENTFORM.rund(mitte, (i * w.streu) / N, 6 + 2 * i) : [mitte])
            if (passt(m, x[2] / 2, x[3], { id: x[0], auf: ['rest', 'beet', 'wiese', 'rasen', ...(w.auf || [])], genau: true, wand: w.vorn ? Math.max(1.6, x[2] * 0.45 + 0.2) : 0 })) {
              // (a bench round the trunk goes where the trunk went)
              for (const t of w.mit || []) {
                const [a, b] = [R.welt(...m), [t.x, t.y]];
                Object.assign(t, { m, baum: m, x: r2(a[0]), y: r2(a[1]), P: t.P.map(q => [r2(q[0] + a[0] - b[0]), r2(q[1] + a[1] - b[1])]) }); // prettier-ignore
                klein.sachen.push(t);
              }
              setzeB(m, x, w.wozu, w.grund, 0, x[2] < 4.1);
              return true;
            } // prettier-ignore
      return false;
    }
    function hofbaum(f) {
      const RUND = 1.5,
        tief = R.weite(maske(k => art[k] !== f.nr)),
        mitte = [0, 1].map(i => f.P.map(p => R.lok(p[0], p[1])[i]).reduce((a, b) => a + b, 0) / f.P.length);
      for (const w of [...von(B0.haus), ...von(BAEUME.haus)]) {
        let best = null;
        for (let k = 0; k < R.n; k++) {
          if (art[k] !== f.nr || tief[k] < RUND + 0.1 || L.krone[k] || L.sonne[k] < braucht(w[0])) continue;
          const m = R.ort(k),
            p = R.welt(...m);
          if (vomRand(p) < abstand(w[3], 'baum', w[0]) + RUHE || vomHaus(p) < Math.max(2, (w[2] / 2) * 1.05 + 0.2)) continue; // prettier-ignore
          const d = weit(m, mitte),
            r = ((m[0] - tm[0]) * su[0] + (m[1] - tm[1]) * su[1]) / (weit(m, tm) || 1),
            x = 0.6 * glocke(d, 1.3, 1.2) + 0.3 * clamp(r, 0, 1) + 0.1 * clamp(tief[k] / 3, 0, 1);
          if (!best || x > best.x) best = { x, m };
        }
        if (!best) continue;
        const P = Array.from({ length: 16 }, (_, i) => R.welt(best.m[0] + RUND * Math.cos((i * Math.PI) / 8), best.m[1] + RUND * Math.sin((i * Math.PI) / 8)).map(r2)), // prettier-ignore
          Z = R.maske(P),
          q = { id: 'hofbaum', art: 'platz', name: 'Baum im Hof', belag: 'splitt', m: best.m, r: RUND, w: 2 * RUND, d: 2 * RUND, klein: true, P }; // prettier-ignore
        flaechen.push(q);
        q.nr = flaechen.length;
        let n = 0;
        for (let k = 0; k < R.n; k++)
          if (Z[k] && art[k] === f.nr) {
            art[k] = q.nr;
            n++;
          }
        q.m2 = r2(n * R.q * R.q);
        f.m2 = r2(f.m2 - q.m2);
        f.loecher = [...(f.loecher || []), P];
        q.grund = ENTWORTE.T('Eine Bank rund um den Stamm: Irgendwo ist immer Schatten. Der Kreis aus Splitt lässt den Regen an die Wurzeln.'); // prettier-ignore
        raum.hofbaum = q;
        setzeB(best.m, w, 'hof', 'Im Sommer ein Dach aus Laub, im Winter lässt er die Sonne in den Hof.');
        return true;
      }
      return false;
    }
    if (!klar && !raum.hofbaum && !baeume.some(b => b.r > 1.8 && weit(b.m, tm) < 9)) {
      const w = baum(B0.haus, saat),
        m = suche(w, (p, k) => {
          const d = weit(p, tm),
            r = ((p[0] - tm[0]) * su[0] + (p[1] - tm[1]) * su[1]) / (d || 1);
          return (0.5 * glocke(d, 6.5, 2.6) + 0.35 * clamp(r, 0, 1) + 0.15 * (Math.abs(p[0] - tm[0]) > 2 ? 1 : 0)) * (offen[k] < 2.2 ? 1 : 0.7); // prettier-ignore
        }, { rand: 1.5 }); // prettier-ignore
      if (m)
        setzeB(m, w, 'haus', 'Hausbaum: nachmittags Schatten auf der Terrasse, im Winter lässt er die Sonne durch.');
    }
    // somebody looks in: a tree exactly between that window and the terrace
    for (const p of (!klar && L.info && L.info.einblick) || []) {
      const e = R.lok(p[0], p[1]),
        w = baum(B0.rand, saat + 2),
        m = suche(w, (q, k) => {
          const d = ENTFORM.segD(q[0], q[1], tm, e);
          return d > 2.4 ? 0 : (1 - d / 2.4) * (0.5 + 0.5 * glocke(L.dG[k], abstand(w[3], 'baum') + 0.6, 2.5));
        }, { auf: ['rest', 'wiese', 'beet', 'obst', 'hain', 'rasen'] }); // prettier-ignore
      if (m) setzeB(m, w, 'schutz', 'Steht genau zwischen der Terrasse und dem Fenster, aus dem jemand hereinsieht.');
    }
    // the orchard in rows, the grove without
    for (const f of flaechen.filter(q => !q.zone && (q.art === 'obst' || q.art === 'hain'))) {
      const X = maske(k => art[k] === f.nr),
        d = R.weite(X.map(v => 1 - v)),
        a = f.art === 'obst' ? 5.9 : 4.6,
        max = clamp(Math.floor(f.m2 / (f.art === 'obst' ? 27 : 18)), 1, 14),
        // (which fruit goes where is decided when it is known how many there are: every place is good for every kind)
        O = von(BAEUME.obst),
        jedes = { rand: Math.max(...O.map(w => abstand(w[3], 'baum', w[0]))) + RUHE, licht: Math.max(7, ...O.map(w => braucht(w[0]))) }, // prettier-ignore
        S = [];
      // one after the other, each as near to the last ones as its crown allows: rows appear by themselves, whatever outline the meadow has
      for (let n = 0; n < max; n++) {
        const w = f.art === 'obst' ? ['', '', 6.4, 6] : baum(B0.hain, n + saat);
        let best = null;
        for (let j = 0; j < R.nv; j += 2)
          for (let i = 0; i < R.nu; i += 2) {
            const k = j * R.nu + i;
            if (!X[k] || d[k] < (f.art === 'obst' ? 1.3 : 0.9)) continue;
            const m = R.ort(k),
              e = S.length ? Math.min(...S.map(p => weit(p, m))) : a;
            if (e < a) continue;
            const x =
              -Math.abs(e - a) -
              0.12 * weit(m, f.m) * (S.length ? 1 : -1) +
              (f.art === 'hain' ? 1.5 * zufall(i + saat, j) : 0);
            if (
              (!best || x > best.x) &&
              passt(m, w[2] / 2, w[3], {
                dicht: f.art === 'hain' ? 0.78 : 0.88,
                id: w[0],
                ...(f.art === 'obst' ? jedes : {}),
              })
            )
              // prettier-ignore
              best = { x, m };
          }
        if (!best) break;
        S.push(best.m);
        if (f.art === 'hain') setzeB(best.m, w, 'hain', 'Leichte Bäume, unter denen man noch gehen kann.');
        else baeume.push({ m: best.m, r: 2.8, platz: true });
      }
      if (f.art === 'obst' && S.length) {
        for (let i = baeume.length - 1; i >= 0; i--) if (baeume[i].platz) baeume.splice(i, 1);
        sorten(S.length, saat, erlaubt).forEach((w, i) => setzeB(S[i], w, 'obst', 'Obst im Gras, weit genug gepflanzt, dass jeder Baum Licht hat. Äpfel und Birnen stehen zu zweit, damit sie sich befruchten.')); // prettier-ignore
      }
    }
    if (D.ausbau) landBaeume();
    // the edge of the garden: one to a hundred and fifty square metres, in the far corners first
    // fruit was asked for, and no meadow was big enough for it: one tree finds its place all the same
    if (W.fest && W.fest.obst && !D.baeume.some(b => b.wozu === 'obst')) {
      const w = sorten(1, D.gartenM2 < 160 ? 3 : saat, erlaubt)[0],
        m = suche(w, (p, k) => clamp(L.sonne[k] / 10, 0, 1) * (0.6 + 0.4 * clamp(D.dT[k] / D.tief, 0, 1)), { auf: ['rest', 'wiese', 'beet', 'rasen'] }); // prettier-ignore
      if (m) setzeB(m, w, 'obst', 'Ein Obstbaum am sonnigsten freien Platz.');
    }
    const soll = klar ? 0 : clamp(Math.round(D.gartenM2 / 150) - baeume.filter(b => !b.alt || feld(L.innen, b.m)).length, 0, 7); // prettier-ignore
    for (let i = 0; i < soll; i++) {
      const w = baum(B0.rand, i * 3 + saat),
        m = suche(w, (p, k) => {
          if (!D.garten[k]) return 0;
          let d = 30;
          for (const b of baeume) {
            const u = b.m[0] - p[0],
              v = b.m[1] - p[1],
              e = d + b.r + 1e-9;
            // (the root only for those near enough)
            if (u < e && -u < e && v < e && -v < e) d = Math.min(d, weit(b.m, p) - b.r);
          }
          return 0.45 * glocke(L.dG[k], abstand(w[3], 'baum') + 0.4, 2.2) + 0.3 * clamp(D.dT[k] / D.tief, 0, 1) + 0.25 * clamp(d / 12, 0, 1); // prettier-ignore
        }, { auf: ['rest', 'wiese', 'beet'] }); // prettier-ignore
      if (!m) break;
      setzeB(m, w, 'rand', 'Hohes am Rand gibt dem Garten Tiefe und verdeckt, was dahinter steht.');
    }
    if (L.vorn && L.m2[L.vorn] > 26 && !klein.vorn) {
      const w = baum(B0.haus, saat + 1),
        m = suche(w, (p, k) => (L.gebiet[k] === L.vorn ? 0.5 + 0.5 * glocke(L.dH[k], 3.4, 2) - (gate && weit(p, gate) < 2.5 ? 0.4 : 0) : 0), {}); // prettier-ignore
      if (m) setzeB(m, w, 'haus', 'Ein kleiner Baum vor dem Haus sagt, wo der Eingang ist.');
    }

    // the trees of the parts of a large plot: where they shall stand is known (entwurf_ausbau.js), whether they may is asked here
    function landBaeume() {
      const O = von(BAEUME.obst),
        jedes = { rand: Math.max(...O.map(w => abstand(w[3], 'baum', w[0]))) + RUHE, licht: Math.max(7, ...O.map(w => braucht(w[0]))) }, // prettier-ignore
        GRUND = { obst: 'Obst im Gras, weit genug gepflanzt, dass jeder Baum Licht hat. Äpfel und Birnen stehen zu zweit, damit sie sich befruchten.', hain: 'Leichte Bäume, unter denen man noch gehen kann.', solitaer: 'Ein Baum, der allein stehen darf: Er wird mit den Jahren das Ziel des Blicks.', rand: 'Hohes am Rand gibt dem Garten Tiefe und verdeckt, was dahinter steht.' }, // prettier-ignore
        obst = new Map();
      for (const w of D.ausbau.baeume) {
        if (w.liste === 'obst') {
          // (a step to one side, where its own place misses the law or a crown by a hand's breadth)
          const m = [w.m, ...[0.4, 0.8, 1.3].flatMap(d => ENTFORM.rund(w.m, d, 8))].find(p => feld(L.dG, p) >= 2.4 && passt(p, 3.2, 6, { dicht: 0.88, ...jedes })); // prettier-ignore
          if (!m) continue;
          baeume.push({ m, r: 2.8, platz: true });
          obst.set(w.zone, [...(obst.get(w.zone) || []), m]);
          continue;
        }
        // (where a hedge runs it takes a step aside)
        const ort = [w.m, ...[1, 1.7].flatMap(d => ENTFORM.rund(w.m, d, 8))].find(p => feld(dHecke, p) >= 0.9 && feld(L.dG, p) > 1) || w.m; // prettier-ignore
        // (where a great one has no room a small one stands)
        const erst = von(BAEUME[w.liste] || BAEUME.rand),
          n1 = erst.length,
          liste = ['gross', 'wald', 'gruppe'].includes(w.liste) ? [...erst, ...von(BAEUME.saum)] : erst,
          i0 = Math.abs(w.i || 0),
          raum = feld(L.dG, ort);
        // (the crown stays over one's own land: the law asks for a distance of the trunk, the neighbour sweeps the leaves. Only where nothing smaller fits it may hang over by a metre)
        suche: for (const drueber of [0.3, 1.1])
          for (let j = 0; j < liste.length; j++) {
            const b = liste[j < n1 ? (i0 + j) % n1 : j];
            if (raum < b[2] / 2 - drueber || !passt(ort, b[2] / 2, b[3], { dicht: w.dicht || 0.88, id: b[0] }))
              continue;
            setzeB(ort, b, w.wozu, GRUND[w.wozu] || GRUND.rand, w.zone);
            break suche;
          }
      }
      for (let i = baeume.length - 1; i >= 0; i--) if (baeume[i].platz) baeume.splice(i, 1);
      for (const [z, S] of obst)
        sorten(S.length, saat + z, erlaubt).forEach((w, i) => setzeB(S[i], w, 'obst', GRUND.obst, z));
    }
    // somebody who knows plants looks at them: what stands too dark becomes a kind that bears it, of two crowns that grow into each other the smaller one gives way, all else goes
    function nachsehen() {
      paare();
      for (let r = 0; o.nachsehen && r < 5; r++) {
        const P = [...D.baeume, ...D.straeucher],
          weg = new Set();
        for (const w of o.nachsehen(P.map(p => ({ id: p.id, x: p.x, y: p.y })))) {
          const N = [].concat(w.i).map(i => P[i]).filter(p => p && !weg.has(p)); // prettier-ignore
          if (w.k === 'krone') {
            if (N.length > 1) weg.add(N.sort((a, b) => a.r - b.r)[0]);
          } else
            for (const p of N) {
              const n = w.k === 'licht' && !r && p.wozu === undefined && von(STRAUCH.schatten).find(x => !braucht(x[0]) && x[2] / 2 <= p.r + 0.2 && !D.straeucher.some(t => t !== p && weit([t.x, t.y], [p.x, p.y]) < (t.r + x[2] / 2) * 0.86) && vomRand([p.x, p.y]) >= abstand(x[3], 'strauch', x[0]) + RUHE); // prettier-ignore
              if (n) Object.assign(p, { id: n[0], name: n[1], r: n[2] / 2, h: n[3] });
              else weg.add(p);
            }
        }
        if (!weg.size && r) break;
        D.baeume = D.baeume.filter(p => !weg.has(p));
        D.straeucher = D.straeucher.filter(p => !weg.has(p));
        const da = new Set(D.baeume.map(p => p.m));
        for (let i = baeume.length - 1; i >= 0; i--) if (!baeume[i].alt && !da.has(baeume[i].m)) baeume.splice(i, 1);
        paare();
      }
      for (let i = klein.sachen.length - 1; i >= 0; i--) if (klein.sachen[i].baum && !klein.sachen[i].alt && !D.baeume.some(b => b.m === klein.sachen[i].baum)) klein.sachen.splice(i, 1); // prettier-ignore
    }
    // an apple or a pear bears where another kind of it stands so near that the bees go from one to the other. Two of one kind: one of them becomes that other.
    // One that stands alone becomes a fruit that needs nobody (smaller ones, all of them: they have room wherever an apple has)
    function paare() {
      const O = D.baeume.filter(b => b.wozu === 'obst'),
        nah = b => O.filter(c => c !== b && c.name === b.name && weit([b.x, b.y], [c.x, c.y]) <= BIENEN),
        werde = (b, w) => Object.assign(b, { id: w[0], name: w[1], r: w[2] / 2, h: w[3] }),
        einsam = b => /^(Apfel|Birne)$/.test(b.name) && !nah(b).some(c => c.id !== b.id);
      for (let b, n = 0; n < 20 && (b = O.find(einsam)); n++) {
        const andere = nah(b).length && BAEUME.obst.find(w => w[1] === b.name && w[0] !== b.id && w[2] <= 2 * b.r + 0.1 && erlaubt(w)), // prettier-ignore
          allein = ALLEIN.map(id => OBST.get(id)).filter(w => erlaubt(w) && w[2] <= 2 * b.r),
          oft = w => O.filter(c => c.id === w[0]).length,
          w = andere || allein.sort((x, y) => oft(x) - oft(y))[0];
        if (!w) break;
        werde(b, w);
      }
    }
    nachsehen();
    // ---------------- the planted rest: perennials along what is open, shrubs behind ----------------
    const klasse = new Uint8Array(R.n), // 1 perennials 2 shrubs, + 2 where it is shady
      unter = new Uint8Array(R.n), // under a crown, one of today or one to come
      saum = new Uint8Array(R.n); // … and where its edge reaches in good years
    for (const b of baeume) {
      // (under a small tree with a light crown only the foot is shady: the morning and the evening come in below it)
      const r = b.licht ? b.r * 0.55 : b.r * 1.02 + 0.1,
        r1 = b.licht ? b.r + 0.1 : b.r * 1.18 + 0.35,
        n = Math.ceil(r1 / R.q),
        c = R.zelle(b.m[0], b.m[1]);
      if (c < 0) continue;
      const i0 = c % R.nu,
        j0 = (c / R.nu) | 0;
      for (let j = Math.max(0, j0 - n); j <= Math.min(R.nv - 1, j0 + n); j++)
        for (let i = Math.max(0, i0 - n); i <= Math.min(R.nu - 1, i0 + n); i++)
          {
            const d = Math.hypot(i - i0, j - j0) * R.q;
            if (d <= r) unter[j * R.nu + i] = 1;
            if (d <= r1) saum[j * R.nu + i] = 1;
          } // prettier-ignore
    }
    for (let k = 0; k < R.n; k++) {
      if (!rest[k]) continue;
      const nah = offen[k] <= bandS || halb[k] < 0.35 || (L.dH[k] < 1.1 && W.pflege > 1) || immer(k);
      klasse[k] = (nah ? 1 : 2) + (L.sonne[k] < 5 || unter[k] ? 2 : 0);
    }
    // little pieces go to their neighbours
    for (let r = 0; r < 2; r++)
      for (const c of [1, 2, 3, 4]) {
        const T = R.teile(klasse.map(v => (v === c ? 1 : 0)));
        for (let k = 0; k < R.n; k++) {
          if (klasse[k] !== c || T.m2[T.nr[k]] >= 2.2) continue;
          const n = [k - 1, k + 1, k - R.nu, k + R.nu].map(i => klasse[i]).find(v => v && v !== c);
          if (n) klasse[k] = n;
        }
      }
    // (what is left over a foot wide between a way and a place is no bed: there the grass goes up to the edge)
    {
      const lauf = (a, d, n) => {
          for (let i = 0; i < n;) {
            let j = i;
            while (j < n && klasse[a + j * d]) j++;
            for (let x = i; x < j; x++) breit[a + x * d] = Math.min(breit[a + x * d], (j - i) * R.q);
            i = j + 1;
          }
        },
        breit = new Float32Array(R.n).fill(1e9);
      for (let j = 0; j < R.nv; j++) lauf(j * R.nu, 1, R.nu);
      for (let i = 0; i < R.nu; i++) lauf(i, R.nu, R.nv);
      for (let k = 0; k < R.n; k++) if (klasse[k] && breit[k] < (immer(k) ? 0.3 : 0.5)) klasse[k] = 0;
    }
    // how much of it becomes beds: as much as there is time for, and a big garden has hardly more than a small one – some fifty euros a square metre, ten minutes a year. Those one
    // walks past and sits beside come first. What is left lies as tall grass with flowers in front of the shrubs (where lines are straight, the shrubs come up to the lawn)
    const g0 = D.gartenM2,
      p0 = clamp(W.pflege || 2, 1, 3) - 1,
      weich = /^(fluss|kreis)$/.test(K.sprache),
      dichtM2 = (K.beete || 1) * [0.6, 1, 1.65][p0] * (clamp(0.39 - g0 * 0.00049, 0.17, 0.34) * Math.min(g0, 450) + 0.035 * Math.max(0, g0 - 450)); // prettier-ignore
    {
      const sicht = R.weite(maske(k => art[k] && /^(weg|terrasse|platz|hof|kueche|spiel|bestand)$/.test(flaechen[art[k] - 1].art))), // prettier-ignore
        S = [];
      for (const c of [1, 3]) {
        // (a small garden has nothing behind its perennials: whoever has little time gets high grass there)
        const M = klasse.map((v, k) => (v === c && !(immer(k) && W.pflege > 1) ? 1 : 0)),
          zu = seeds(M, R.teile(M), 6.5);
        for (let k = 0; k < R.n; k++) {
          if (zu[k] < 0) continue;
          const q = S[c * 4096 + zu[k]] || (S[c * 4096 + zu[k]] = { c, Z: [], d: 0 });
          q.Z.push(k);
          q.d += sicht[k];
        }
      }
      let sum = 0;
      for (const q of S.filter(Boolean).sort((a, b) => a.d / a.Z.length - b.d / b.Z.length)) {
        const m2 = q.Z.length * R.q * R.q;
        if (!sum || sum + m2 <= dichtM2 * 1.08) sum += m2;
        else for (const k of q.Z) klasse[k] = (weich && !K.strauchig) || immer(k) ? 5 : q.c + 1;
      }
    }
    const kanten = [
        ...L.altKanten,
        // … and the edges of the new ways, where they run straight
        ...flaechen
          .filter(f => f.art === 'weg' && f.eckig)
          .flatMap(f =>
            f.linie.slice(1).flatMap((c, i) => {
              const a = f.linie[i],
                l = weit(a, c),
                n = [(-(c[1] - a[1]) / l) * f.b * 0.5, ((c[0] - a[0]) / l) * f.b * 0.5];
              return l > 1 ? [1, -1].map(s => [[a[0] + s * n[0], a[1] + s * n[1]], [c[0] + s * n[0], c[1] + s * n[1]]]) : []; // prettier-ignore
            })
          ),
        // (a hand inside the border, three from the walls)
        ...[einzug(bd, 0.1) || bd, ...L.site.buildings.map(b => einzug(b.foot, -0.3)).filter(Boolean)].flatMap(P => P.map((p, i) => [p, P[(i + 1) % P.length]])), // prettier-ignore
        ...flaechen.filter(f => f.P && f.art !== 'weg').flatMap(f => f.P.map((p, i) => [p, f.P[(i + 1) % f.P.length]]).filter(e => (e[0][2] || e[1][2]) && weit(e[0], e[1]) > 1.2)), // prettier-ignore
      ],
      kreise = flaechen.flatMap(f => f.kreise || []);
    let nr = 0;
    const GARTEN = W.natur ? ['falter', ...K.pflanz.sonne.filter(x => x !== 'falter')] : K.pflanz.sonne;
    for (const c of [1, 3, 2, 4]) {
      const M = klasse.map(v => (v === c ? 1 : 0)),
        T = R.teile(M),
        zu = seeds(M, T, c === 1 || c === 3 ? 6.5 : 9);
      const max = zu.reduce((a, b) => Math.max(a, b), -1);
      for (let i = 0; i <= max; i++) {
        const X = maske(k => zu[k] === i),
          m2 = X.reduce((a, b) => a + b, 0) * R.q * R.q;
        if (m2 < 0.7) continue;
        for (const U of umrisse(X, m2)) {
          const inh = GBFORM.inhalt(U.P);
          if (inh < 0.7 || U.P.length < 3) continue;
          let u = 0,
            u1 = 0;
          for (let k = 0; k < R.n; k++) {
            if (!X[k]) continue;
            if (unter[k]) u++;
            if (saum[k]) u1++;
          }
          const FOLGE = klein.vorn && R.zelle(...R.lok(...GBFORM.mitte(U.P))) >= 0 && (D.nurVorn || X.some((x, k) => x && L.gebiet[k] === L.vorn)) ? klein.vorn.pflanz : GARTEN, // prettier-ignore
            schatten = c > 2 || (u * R.q * R.q) / m2 > 0.35,
            holz = c === 2 || c === 4,
            b = { id: 'beet' + nr, nr: 200 + nr, art: holz ? 'gehoelz' : 'beet', schatten, P: U.P, loecher: U.loecher, m2: r2(m2), pflanzung: holz ? (schatten ? 'schatten' : 'wild') : schatten ? 'schatten' : FOLGE[nr % FOLGE.length] }; // prettier-ignore
          // (a crown over its edge: then the kinds that bear a little shade)
          if (!holz && !schatten && /^(stauden|praerie)$/.test(b.pflanzung) && (u1 || D.baeume.some(t => GBFORM.abstand(U.P, t.x, t.y) > -1.12 * t.r))) b.pflanzung = FOLGE.find(x => !/^(stauden|praerie)$/.test(x)) || 'graeser'; // prettier-ignore
          if (WEGNEU.length) b.P = vomWeg(U.P);
          b.name = holz ? 'Sträucher' : schatten ? 'Schattenbeet' : { stauden: 'Staudenbeet', graeser: 'Gräserbeet', praerie: 'Präriebeet', rosen: 'Rosenbeet', lavendel: 'Lavendel', bauern: 'Bauerngartenbeet', falter: 'Schmetterlingsbeet', weiss: 'Weißes Beet', essbar: 'Essbares Beet', kraeuter: 'Kräuterbeet', steingarten: 'Steingarten' }[b.pflanzung] || 'Staudenbeet'; // prettier-ignore
          D.beete.push(b);
          nr++;
        }
      }
    }
    // … and what lies under and before the shrubs, in few large pieces: high grass, mown once a year, or bark
    // (in a garden of the planner no bark lies open: it is planted where one sits beside it or walks past, with what suits the garden, and grass grows farther off)
    D.grund = [];
    {
      const grund = K.grund || (weich ? 'saum' : 'mulch'),
        dicht = grund === 'mulch' && (L.site.formen || L.site.ring) && K.unter,
        NAME = { saum: 'Hohes Gras', mulch: 'Rindenmulch', teppich: 'Bodendecker', polster: 'Bodendecker', kiesbeet: 'Kiesbeet' }, // prettier-ignore
        ins = (was, X) => {
          for (const U of R.umriss(X, { tol: 1.05 * R.q, kanten, kreise, ecke: 32 })) {
            const m2 = GBFORM.inhalt(U.P) - (U.loecher || []).reduce((a, Q) => a + GBFORM.inhalt(Q), 0);
            if (m2 > 0.7 && U.P.length > 2) D.grund.push({ art: was, P: U.P, loecher: U.loecher, m2: r2(m2), nr: 400 + D.grund.length, name: NAME[was] }); // prettier-ignore
          }
        },
        X = maske(k => klasse[k] === 2 || klasse[k] > 3);
      if (dicht) {
        const N = nahbei(X),
          U = decke(N);
        DECKE.forEach((was, i) =>
          ins(
            was,
            maske(k => N[k] && U[k] === i)
          )
        );
        ins(
          'saum',
          maske(k => X[k] && !N[k])
        );
      } else ins(grund, X);
    }
    // what closes the ground there: in the shade other kinds than in the sun, and chippings only where they stay lying (up to one in five). One kind for every few steps, little pieces go along
    // with the larger one beside them
    function decke(N) {
      const U = new Uint8Array(R.n),
        hell = maske(k => N[k] && klasse[k] === 2),
        zu = seeds(hell, R.teile(hell), 7),
        H = [];
      for (let k = 0; k < R.n; k++) {
        if (!N[k]) continue;
        U[k] = 0;
        if (zu[k] < 0) continue;
        const h = H[zu[k]] || (H[zu[k]] = { n: 0, s: 0 });
        h.n++;
        h.s += L.relief ? L.relief.steil[k] : 0;
      }
      for (let k = 0; k < R.n; k++) if (N[k] && zu[k] >= 0) U[k] = K.unter === 'kiesbeet' && H[zu[k]].s / H[zu[k]].n <= 0.2 ? 2 : 1; // prettier-ignore
      for (const i of [0, 1, 2]) {
        const T = R.teile(maske(k => N[k] && U[k] === i)),
          neben = T.m2.map(() => [0, 0, 0]);
        for (let k = 0; k < R.n; k++)
          if (T.nr[k] >= 0) for (const j of [k - 1, k + 1, k - R.nu, k + R.nu]) if (N[j] && U[j] !== i) neben[T.nr[k]][U[j]]++; // prettier-ignore
        for (let k = 0; k < R.n; k++) {
          const B = T.nr[k] >= 0 && T.m2[T.nr[k]] < 4 ? neben[T.nr[k]] : null,
            b = B ? B.indexOf(Math.max(...B)) : -1;
          if (b >= 0 && B[b]) U[k] = b;
        }
      }
      return U;
    }
    // the part of it beside which one sits or walks. What is left over in little pieces goes to the larger one beside it
    function nahbei(X) {
      const ist = re => maske(k => art[k] && re.test(flaechen[art[k] - 1].art)),
        sitz = R.weite(ist(/^(terrasse|platz)$/)),
        lauf = R.weite(ist(/^(weg|bestand|hof|kueche|spiel)$/)),
        N = maske(k => X[k] && (sitz[k] <= 4 || lauf[k] <= 1.7));
      for (const [an, m2] of [
        [1, 3],
        [0, 7],
      ]) {
        // prettier-ignore
        const T = R.teile(maske(k => X[k] && !!N[k] === !!an)),
          neben = new Uint8Array(T.m2.length);
        for (let k = 0; k < R.n; k++)
          if (T.nr[k] >= 0 && [k - 1, k + 1, k - R.nu, k + R.nu].some(i => X[i] && !!N[i] !== !!an)) neben[T.nr[k]] = 1;
        for (let k = 0; k < R.n; k++) if (T.nr[k] >= 0 && T.m2[T.nr[k]] < m2 && neben[T.nr[k]]) N[k] = an ? 0 : 1;
      }
      return N;
    }
    // the outline of a bed lies on the straight edges beside it. (A narrow one between two of them may be drawn to the wrong one and shrink to a thread: then it reaches less far for them)
    function umrisse(X, m2) {
      const inhalt = U => U.reduce((a, u) => a + GBFORM.inhalt(u.P) - (u.loecher || []).reduce((b, Q) => b + GBFORM.inhalt(Q), 0), 0); // prettier-ignore
      for (const fang of [1.5, 1, 0.7]) {
        const U = R.umriss(X, { tol: (fang < 1.5 ? 0.8 : 1.05) * R.q, kanten, kreise, ecke: 32, fang: fang * R.q });
        if (Math.abs(inhalt(U) - m2) < 0.35 * m2 + 0.4) return U;
      }
      return R.umriss(X, { tol: 0.8 * R.q, ecke: 32 });
    }
    // (an outline comes from cells of half a metre: where it lies over a new way it steps back to the edge of that, or the flowers stand where one walks)
    function vomWeg(P, mal = 3) {
      const C = GBFORM.kurve(P, true, 0.25),
        ging = []; // which way a point of it went: back behind the end of that one, or to its side
      let n = 0;
      for (const f of WEGNEU) {
        if (f.wart === 'tritt') continue;
        for (const [j, p] of C.entries())
          for (let i = 1; i < f.dicht.length; i++) {
            const [a, b] = [f.dicht[i - 1], f.dicht[i]],
              l = weit(a, b) || 1e-6,
              [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
              t = (p[0] - a[0]) * ux + (p[1] - a[1]) * uy,
              z = clamp(t, 0, l),
              [x, y] = [p[0] - a[0] - z * ux, p[1] - a[1] - z * uy],
              d = Math.hypot(x, y),
              // (both ends of a way are blunt)
              [vorn, hinten] = [i === 1, i === f.dicht.length - 1];
            if (d > f.b / 2 || (vorn && t <= 0) || (hinten && t >= l)) continue;
            const seitlich = f.b / 2 + 0.03 - d,
              ende = Math.min(vorn ? t : 9, hinten ? l - t : 9);
            if (Math.min(seitlich, ende) > 0.08) n++;
            if (ende < seitlich || d < 0.01) {
              const v = vorn && t === ende ? -ende - 0.03 : ende < 9 ? ende + 0.03 : 0;
              [p[0], p[1]] = [p[0] + ux * v, p[1] + uy * v];
              ging[j] = { f, e: v < 0 ? [a[0] - 0.03 * ux, a[1] - 0.03 * uy] : [b[0] + 0.03 * ux, b[1] + 0.03 * uy] };
            } else {
              [p[0], p[1]] = [p[0] + (x / d) * seitlich, p[1] + (y / d) * seitlich];
              ging[j] = { f, s: [(x / d) * (f.b / 2 + 0.03), (y / d) * (f.b / 2 + 0.03)] };
            }
          }
      }
      if (!n) return P;
      // (one went behind its end and the next one to its side: the line between them goes round the corner)
      const Q = C.flatMap((p, j) => {
        const [A, B] = [ging[j], ging[(j + 1) % C.length]];
        if (!A || !B || A.f !== B.f || !!A.e === !!B.e) return [p];
        const [e, q] = [A.e || B.e, A.s || B.s];
        return [p, [e[0] + q[0], e[1] + q[1], 1]];
      });
      // (two points that went to different sides leave a line right across it: that one is moved in the next round)
      const neu = glatt([...Q, Q[0]], 0.03).slice(0, -1);
      return mal > 1 ? vomWeg(neu, mal - 1) : neu;
    }
    // farthest points first, then every cell to the nearest: pieces of a size one can plant on a Saturday, cut straight across
    function seeds(M, T, abst) {
      const zu = new Int32Array(R.n).fill(-1);
      let n = 0;
      T.m2.forEach((m2, t) => {
        if (m2 < 0.7) return;
        const Z = [];
        for (let k = 0; k < R.n; k++) if (T.nr[k] === t) Z.push(k);
        const S = [R.ort(Z[0])],
          d = Z.map(k => weit(R.ort(k), S[0]));
        for (let r = 0; r < 60; r++) {
          let b = 0;
          for (let i = 1; i < d.length; i++) if (d[i] > d[b]) b = i;
          if (d[b] < abst) break;
          const s = R.ort(Z[b]);
          S.push(s);
          for (let i = 0; i < Z.length; i++) d[i] = Math.min(d[i], weit(R.ort(Z[i]), s));
        }
        for (const k of Z) {
          const p = R.ort(k);
          let b = 0,
            e = 1e9;
          S.forEach((s, i) => {
            const x = weit(p, s);
            if (x < e) {
              e = x;
              b = i;
            }
          });
          zu[k] = n + b;
        }
        n += S.length;
      });
      return zu;
    }
    // shrubs with room for each, the big ones to the back
    // (a yew grows into a tree: it stands where its crown darkens neither vegetables nor flowers that need the sun, nor hangs over a roof)
    const dunkelt = (x, p, k) =>
      x[3] > 5 &&
      (zumGemuese[k] < x[2] / 2 + 0.6 ||
        zumSchuppen[k] < 0.56 * x[2] + 0.2 ||
        imDing(R.lok(p[0], p[1]), x[2] / 2, 0.4) ||
        D.beete.some(b => b.P && /^(stauden|praerie|gemuese)$/.test(b.pflanzung) && GBFORM.abstand(b.P, p[0], p[1]) > -x[2] / 2 - 0.3)); // prettier-ignore
    const S0 = ausVorlage('strauch', K.pflanz.hecke === 'beeren' ? STRAUCH.beeren : K.pflanz.hecke === 'wild' ? STRAUCH.wild : STRAUCH.sonne); // prettier-ignore
    let i = 0;
    const G2 = D.beete.filter(q => q.art === 'gehoelz'),
      // (a hedge's worth of them round a small garden, groups with grass between them in a large one)
      dicht = clamp(1.5 + G2.reduce((a, b) => a + b.m2, 0) / 420, 1.7, 2.2);
    for (const b of G2) {
      const liste = b.schatten ? STRAUCH.schatten : S0;
      for (const q of GBFORM.streu(b.P, dicht, b.nr, 0.3)) {
        const w = baum(liste, i * 5 + (i >> 2)),
          m = R.lok(q[0], q[1]),
          k = R.zelle(m[0], m[1]),
          s = [w, ...liste, ...(L.feucht && L.feucht[k] ? [...STRAUCH.wild, ...STRAUCH.schatten] : [])].find(x => k >= 0 && !amOfen(m, x[2] / 2) && !dunkelt(x, q, k) && (!L.feucht || !L.feucht[k] || NASS.has(x[0])) && L.sonne[k] >= braucht(x[0]) && vomRand(q) >= abstand(x[3], 'strauch', x[0]) + RUHE && zumTeich[k] > x[2] * 0.6 + 0.3 && !D.straeucher.some(t => weit([t.x, t.y], q) < (t.r + x[2] / 2) * 0.86) && vomHaus(q) > x[2] * 0.6 + 0.1 && offen[k] > x[2] * 0.34 && (x[3] < 1.4 || offenerBlick(m, x[2] / 2)) && erlaubt(x) && !baeume.some(t => weit(t.m, m) < (t.alt ? 1.4 : Math.max(1.4, (t.r + x[2] / 2) * 0.55)))); // prettier-ignore
        i++;
        if (s) D.straeucher.push({ x: r2(q[0]), y: r2(q[1]), r: s[2] / 2, h: s[3], id: s[0], name: s[1] });
      }
    }
    // … and those of the parts of a large plot, each on the place it was given
    if (D.ausbau)
      D.ausbau.straeucher.forEach((w, n) => {
        const q = R.welt(w.m[0], w.m[1]),
          k = R.zelle(w.m[0], w.m[1]),
          liste = von(STRAUCH[w.was] || STRAUCH.wild),
          s = [liste[(n * 5 + (n >> 2)) % liste.length], ...liste].find(x => k >= 0 && dRahmen[k] > x[2] * 0.35 && !art_zu(k) && !amOfen(w.m, x[2] / 2) && !imDing(w.m, 0, 0.4) && !dunkelt(x, q, k) && (!L.feucht || !L.feucht[k] || NASS.has(x[0])) && L.sonne[k] >= braucht(x[0]) && vomRand(q) >= abstand(x[3], 'strauch', x[0]) + RUHE && zumTeich[k] > x[2] * 0.6 + 0.3 && zumWeg[k] > x[2] * 0.42 && !D.straeucher.some(t => weit([t.x, t.y], q) < (t.r + x[2] / 2) * 0.86) && vomHaus(q) > x[2] * 0.6 + 0.1); // prettier-ignore
        if (s)
          D.straeucher.push({ x: r2(q[0]), y: r2(q[1]), r: s[2] / 2, h: s[3], id: s[0], name: s[1], zone: w.zone });
      });
    // … and those somebody has drawn into a small garden: only what stays small
    klein.straeucher.forEach((w, n) => {
      const q = R.welt(w.m[0], w.m[1]),
        k = R.zelle(w.m[0], w.m[1]),
        liste = von(STRAUCH[w.was] || STRAUCH.wild).filter(x => x[2] <= (w.eng ? 1.4 : 2.4)),
        s = [liste[(n * 5 + (n >> 2)) % (liste.length || 1)], ...liste].find(x => x && k >= 0 && !art[k] && !imDing(w.m, 0, 0.3) && L.sonne[k] >= braucht(x[0]) && vomRand(q) >= abstand(x[3], 'strauch', x[0]) + RUHE && zumTeich[k] > x[2] * 0.6 + 0.2 && zumWeg[k] > x[2] * 0.3 && !D.straeucher.some(t => weit([t.x, t.y], q) < (t.r + x[2] / 2) * 0.86) && !baeume.some(t => weit(t.m, w.m) < 0.9)); // prettier-ignore
      if (s) D.straeucher.push({ x: r2(q[0]), y: r2(q[1]), r: s[2] / 2, h: s[3], id: s[0], name: s[1] });
    });
    if (D.gezeichnet) buesche();
    // a row of berries instead of a hedge: each as far from the next as both grow
    for (const h of D.hecken.filter(x => x.art === 'beeren')) {
      const B = von(STRAUCH.beeren),
        Z = h.dicht;
      let s = 0.7,
        n = 0;
      for (let i = 1; i < Z.length; i++) {
        const l = weit(Z[i], Z[i - 1]);
        while (s <= l) {
          const w = B[n % B.length],
            nach = B[(n + 1) % B.length];
          const p = [
              r2(Z[i - 1][0] + ((Z[i][0] - Z[i - 1][0]) * s) / l),
              r2(Z[i - 1][1] + ((Z[i][1] - Z[i - 1][1]) * s) / l),
            ],
            m = R.lok(p[0], p[1]);
          // (not under a crown, and round a corner not into the one before)
          if (!amOfen(m, w[2] / 2) && !baeume.some(t => weit(t.m, m) < t.r + 0.9) && feld(zumTeich, m) > w[2] * 0.6 + 0.3 && feld(L.sonne, m) >= braucht(w[0]) && vomHaus(p) > w[2] * 0.6 + 0.1 && !D.straeucher.some(t => weit([t.x, t.y], p) < (t.r + w[2] / 2) * 0.86)) D.straeucher.push({ x: p[0], y: p[1], r: w[2] / 2, h: w[3], id: w[0], name: w[1], wozu: 'hecke' }); // prettier-ignore
          n++;
          s += (w[2] + nach[2]) * 0.5;
        }
        s -= l;
      }
    }
    // the beds that face each other on the axis, with a low hedge round them
    if (D.o && D.o.wand) for (const f of flaechen.filter(q => q.P && q.id === 'parterre')) vorDemWeg(f);
    // (areas of the design that are beds: they grow what the template says; here as beds for the drawing, dinge.js lays the area itself)
    for (const f of flaechen.filter(q => q.P && (q.id === 'parterre' || q.insel || q.mulde || q.beet || q.band))) {
      f.pflanzung = f.pflanzung || GARTEN[0];
      // (the flower bed of an allotment that lies mostly below a crown grows what likes the shade, at the edge of one the flowers of old cottage gardens)
      if (W.schreber && f.beet && /^(stauden|rosen|bauern)$/.test(f.pflanzung)) {
        const zahl = M => M.reduce((a, v) => a + (v ? 1 : 0), 0),
          M = R.maske(f.P),
          u = zahl(M.map((v, k) => v && unter[k])) / Math.max(1, zahl(M));
        if (u > 0.4) f.pflanzung = 'schatten';
        else if (u && f.pflanzung === 'stauden') f.pflanzung = 'bauern';
      }
      // (a wave of clipped evergreens across a slope, as in the hillside gardens of Kyoto: bark lies under it)
      if (f.pflanzung === 'wolke') {
        D.hecken.push({ art: 'wolke', L: f.linie, dicht: GBFORM.kurve(f.linie, false, 0.35), b: r2(f.b * 0.82), h: 0.9, farbe: '#4f7a45' }); // prettier-ignore
        continue;
      }
      D.beete.push({ id: 'beet' + nr, nr: 200 + nr, art: 'beet', P: f.P, ...(W.schreber && f.loecher && { loecher: f.loecher }), m2: f.m2, pflanzung: f.pflanzung, name: f.name, flaeche: f.id }); // prettier-ignore
      nr++;
      if (f.id !== 'parterre' || f.rest) continue;
      const m = GBFORM.mitte(f.P),
        kante = fein => f.P.map(p => [r2(p[0] + (m[0] - p[0]) * (fein / (weit(p, m) || 1))), r2(p[1] + (m[1] - p[1]) * (fein / (weit(p, m) || 1))), 1]), // prettier-ignore
        // (half a metre from a neighbour it has to keep by law, measured from the middle of its plants)
        nah = Q => Math.min(...Q.map(p => GBFORM.abstand(L.site.boundary, p[0], p[1]))) < 0.52;
      let fein = f.vorn ? 0.17 : 0.2; // (before a front door the beds are small, and so is their edge)
      while (fein < 0.5 && nah(kante(fein))) fein += 0.05;
      const Q = kante(fein);
      D.hecken.push({ art: 'buchs', L: [...Q, Q[0]], dicht: [...Q, Q[0]], b: f.vorn ? 0.24 : 0.34, h: f.vorn ? 0.35 : 0.45, farbe: '#3f6b3a' }); // prettier-ignore
    }
    if (K.ranken) ranken();
    nachsehen();
    // a hazel bears only with a second one near by
    const H = D.straeucher.filter(x => x.id === 'hasel');
    for (const h of H)
      if (!H.some(x => x !== h && weit([x.x, x.y], [h.x, h.y]) < 28)) Object.assign(h, { id: 'pfaffenhuetchen', name: 'Pfaffenhütchen', r: 1.15, h: 2.3 }); // prettier-ignore
    // perennials reach to the knee: what gives a small garden its depth are a few shrubs as high as a man, in its corners and behind its seat, one kind again and again
    function buesche() {
      const arten = [...new Set([...(klein.busch || []), ...(K.pflanz.strauch || [])])].map(id => GEHOELZ.get(id)).filter(w => w && w[2] <= 2 && erlaubt(w)), // prettier-ignore
        A = [...arten.filter(gern), ...arten.filter(w => !gern(w))],
        M = [];
      let m2 = 0;
      for (let k = 0; k < R.n; k++) if (rest[k] && L.gebiet[k] !== L.vorn) ((m2 += R.q * R.q), M.push(k));
      const soll = clamp(Math.round(m2 / 8), 0, 6),
        // (so many steps before the terrace stay low, fewer in a garden of six metres)
        nahe = clamp(0.28 * L.typ.laenge, 1.2, 2.2),
        // (what stands in the front garden is no shrub of this one)
        hinten = D.straeucher.filter(s => L.gebiet[Math.max(0, R.zelle(...R.lok(s.x, s.y)))] !== L.vorn).length;
      let eng = false; // (nothing tall found a place: then one at the side, a step from the terrace)
      for (let n = hinten; n < soll; n++) {
        let best = null;
        for (const k of M) {
          const m = R.ort(k),
            p = R.welt(...m),
            [du, dv] = [Math.max(D.tb.u0 - m[0], 0, m[0] - D.tb.u1), m[1] - D.tb.v1],
            weg = Math.hypot(du, Math.max(0, dv)),
            nah = Math.min(9, ...D.straeucher.map(s => weit([s.x, s.y], p)));
          // (straight before the terrace nothing stands in one's view, and for the next steps only what stands at the side)
          if ((du < 0.3 && (dv < (eng ? 0.8 : nahe) || (dv < 6 && vomRand(p) > (eng ? 1.2 : 1.4)))) || nah < 1.5)
            continue;
          const wert = (0.6 * Math.min(offen[k], 1.3)) / 1.3 + 0.35 * Math.min(1, weg / 7) + (vomRand(p) < 1.4 ? 0.2 : 0) - 0.7 * Math.exp(-nah / 2); // prettier-ignore
          if (best && wert <= best.wert) continue;
          // (and what whoever knows plants would take out again is not put there: the next kind may do)
          const w = A.find(x => platz(x, m, p, k) && !(o.nachsehen && o.nachsehen([{ id: x[0], x: p[0], y: p[1] }]).length)); // prettier-ignore
          if (w) best = { wert, w, p };
        }
        if (!best) {
          if (eng || n > hinten || hinten || baeume.length) break;
          eng = true;
          n--;
          continue;
        }
        const { w, p } = best;
        D.straeucher.push({ x: r2(p[0]), y: r2(p[1]), r: w[2] / 2, h: w[3], id: w[0], name: w[1] });
      }
      // (a court so dark that no shrub would bloom there: yew, clipped to cushions, grows in the deepest shade and is green in winter. It is poisonous: where children play ostrich ferns stand there
      // instead, three together, as high as the children)
      if (soll < 2 || D.straeucher.some(s => L.gebiet[Math.max(0, R.zelle(...R.lok(s.x, s.y)))] !== L.vorn)) return;
      const farn = W.kinder || W.hund || raum.spiel || K.id === 'familiengarten',
        [lang, b, h] = [1.7, 0.85, 1.3],
        soweit = abstand(h, 'hecke', undefined, b) + SPIEL,
        da = [];
      for (let n = 0; n < Math.min(3, soll); n++) {
        let best = null;
        for (const k of M)
          for (const [a, c] of [
            [1, 0],
            [0, 1],
          ]) {
            const m = R.ort(k),
              Q = [-1, -0.5, 0, 0.5, 1].map(s => [m[0] + (a * s * (lang - b)) / 2, m[1] + (c * s * (lang - b)) / 2]),
              [du, dv] = [Math.max(D.tb.u0 - m[0], 0, m[0] - D.tb.u1), m[1] - D.tb.v1],
              nah = Math.min(9, ...da.map(q => weit(q, m)));
            if ((du < 0.3 && dv < 1.6) || nah < 2.4) continue;
            const wert = 0.3 * Math.min(1, Math.hypot(du, Math.max(0, dv)) / 5) + 0.2 * Math.min(1, nah / 5) - 0.25 * vomRand(R.welt(...m)) + 0.15 * Math.min(1.5, offen[k]); // prettier-ignore
            if (best && wert <= best.wert) continue;
            if (Q.every(q => { const [i, p] = [R.zelle(...q), R.welt(...q)]; return i >= 0 && rest[i] && offen[i] >= b / 2 && vomRand(p) >= soweit && vomHaus(p) >= b / 2 + 0.3 && zumTeich[i] > b / 2 + 0.2 && zuWegen(q) >= b / 2 + 0.05 && !imDing(q, 0, b / 2) && !baeume.some(t => weit(t.m, q) < 1.2); })) best = { wert, Q, m }; // prettier-ignore
          }
        if (!best) break;
        da.push(best.m);
        if (farn) {
          for (const i of [0, 2, 4]) {
            const p = R.welt(...best.Q[i]);
            D.straeucher.push({ x: r2(p[0]), y: r2(p[1]), r: 0.5, h: 1.3, id: 'straussenfarn', name: 'Straußenfarn' });
          }
          continue;
        }
        const L0 = [best.Q[0], best.Q[4]].map(q => [...R.welt(...q).map(r2), 1]);
        D.hecken.push({ art: 'wolke', kissen: true, L: L0, dicht: L0, b, h, farbe: '#3f6b3a' });
      }
      function platz(w, m, p, k) {
        const r = w[2] / 2;
        return (
          offen[k] >= r * 0.6 &&
          L.sonne[k] >= braucht(w[0]) &&
          !(w[0] === 'bauernhortensie' && L.sonne[k] > 6.5) &&
          vomRand(p) >= Math.max(abstand(w[3], 'strauch', w[0]) + LUFT, r - 0.15) &&
          vomHaus(p) >= r * 0.9 + 0.1 &&
          zumTeich[k] > r + 0.1 &&
          zumGemuese[k] > r + 0.4 &&
          zuWegen(m) >= r * 0.75 &&
          !imDing(m, 0, 0.35) &&
          !baeume.some(t => weit(t.m, m) < 1.2) &&
          !D.straeucher.some(s => weit([s.x, s.y], p) < (s.r + r) * 0.95) &&
          !D.hecken.some(h => h.dicht && zurLinie(p, h.dicht) < (h.b || 0.5) / 2 + r * 0.75)
        );
      }
    }
    // what climbs up the walls of a court: two and a half metres apart, not at a door, what loves the sun where it shines
    function ranken() {
      D.ranken = [];
      const arten = was => von((K.ranken[was] || []).map(id => [id])),
        zaehler = { sonne: 0, schatten: 0 };
      for (const h of [L.haus, ...(L.site.buildings || []).filter(x => x !== L.haus)].filter(Boolean)) {
        if ((h.h || 3) < 2.4) continue;
        const F = h.foot,
          s = Math.sign(ENTRASTER.gerichtet(F)) || 1;
        F.forEach((a, i) => {
          const c = F[(i + 1) % F.length],
            l = weit(a, c);
          if (l < 1.6) return;
          const u = [(c[0] - a[0]) / l, (c[1] - a[1]) / l],
            n = [u[1] * s, -u[0] * s], // (out of the wall)
            zahl = Math.max(1, Math.floor((l - 0.8) / 2.5));
          for (let j = 0; j < zahl && D.ranken.length < 6; j++) {
            const t = (l * (j + 0.5)) / zahl,
              p = [a[0] + u[0] * t + n[0] * 0.3, a[1] + u[1] * t + n[1] * 0.3],
              m = R.lok(p[0], p[1]),
              // (whether there is soil is asked half a metre before the wall: the strip along it stays bare)
              k = R.zelle(...R.lok(p[0] + n[0] * 0.35, p[1] + n[1] * 0.35));
            if (k < 0 || !L.innen[k] || !D.garten[k] || !D.rest[k] || vomRand(p) < 0.4) continue;
            if ((L.site.doors || []).some(d => weit([d.x, d.y], p) < 1.3) || (L.kueche && weit(L.kueche, m) < 1)) continue; // prettier-ignore
            // (the law measures a climber as it does a shrub)
            const was = L.sonne[k] >= 5 ? 'sonne' : 'schatten',
              A = arten(was).filter(
                a => L.sonne[k] >= braucht(a[0]) && vomRand(p) >= abstand(3, 'strauch', a[0]) + RUHE
              );
            if (A.length) D.ranken.push({ id: A[zaehler[was]++ % A.length][0], x: r2(p[0]), y: r2(p[1]) });
          }
        });
      }
    }
    // for the drawing: clumps in the colours of June
    for (const b of D.beete) {
      const ton = b.art === 'gehoelz' ? TON.gehoelz : TON[b.pflanzung] || TON.stauden,
        P = b.P,
        frei = q => !(b.loecher || []).some(Q => GBFORM.abstand(Q, q[0], q[1]) > -0.1); // (not over the pool a bed lies round)
      if (b.art === 'gehoelz')
        for (const q of GBFORM.streu(P, 0.8, b.nr, 0.1).slice(0, 160).filter(frei)) D.tuffs.push([q[0], q[1], 0.3 + 0.16 * q[2], ton[Math.floor(q[2] * 97) % ton.length], 0.5]); // prettier-ignore
      else if (b.reihe); // (entwurf_bild.js draws its rows)
      else if (b.pflanzung === 'gemuese') {
        // vegetables stand in rows, along the longer side of their bed, each row of one kind
        const Pk = GBFORM.kurve(P, true, 0.3),
          Q = Pk.map(p => R.lok(p[0], p[1])),
          K = GBFORM.kasten(Q),
          laengs = K[3] - K[2] > K[1] - K[0],
          [s0, s1, t0, t1] = laengs ? K : [K[2], K[3], K[0], K[1]],
          n = Math.max(1, Math.round((s1 - s0) / 0.45));
        for (let i = 0; i < n; i++)
          for (let t = t0 + 0.2; t < t1; t += 0.3) {
            const s = s0 + ((i + 0.5) * (s1 - s0)) / n,
              q = R.welt(...(laengs ? [s, t] : [t, s]));
            if (GBFORM.abstand(Pk, q[0], q[1]) > 0.14 && frei(q)) D.tuffs.push([r2(q[0]), r2(q[1]), 0.15, ton[(i + b.nr) % ton.length]]); // prettier-ignore
          }
      } else {
        const g = GBFORM.gruppen(P, ton.map((_, n) => (n < 3 ? 1.3 : 0.8)), b.nr); // prettier-ignore
        for (const q of GBFORM.streu(P, 0.46, b.nr, 0.14).slice(0, 420).filter(frei)) D.tuffs.push([q[0], q[1], 0.17 + 0.12 * q[2], ton[g(q[0], q[1])]]); // prettier-ignore
      }
    }
    for (const q of D.ranken || []) for (const v of [-0.4, 0, 0.4]) D.tuffs.push([q.x + v * 0.8, q.y + v * 0.3, 0.3, v ? '#5f8f4f' : '#c65f86']); // prettier-ignore
    for (const s of D.straeucher)
      D.tuffs.push([s.x, s.y, s.r * 0.92, TON.gehoelz[Math.floor(s.x * 7 + s.y * 3) & 3], 0.92]);
    return D;
  }
  // the point moved straight away from the border, or towards it, until it lies m metres inside
  function aufAbstand(bd, p, m) {
    let q = p;
    for (let r = 0; r < 4; r++) {
      let n = null;
      bd.forEach((a, i) => {
        const b = bd[(i + 1) % bd.length],
          l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1,
          t = clamp(((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / l2, 0, 1),
          f = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])],
          d = weit(q, f);
        if (!n || d < n.d) n = { d, f };
      });
      const d = GBFORM.drin(bd, q[0], q[1]) ? n.d : -n.d;
      if (Math.abs(d - m) < 0.01 || n.d < 1e-6) break;
      q = [n.f[0] + ((q[0] - n.f[0]) / d) * m, n.f[1] + ((q[1] - n.f[1]) / d) * m];
    }
    return q;
  }
  // the border moved in by m metres, edge by edge (null where that makes no clean outline: then the raster does it)
  function einzug(bd, m) {
    const n = bd.length,
      s = Math.sign(ENTRASTER.gerichtet(bd)) || 1,
      E = bd.map((a, i) => {
        const b = bd[(i + 1) % n],
          l = weit(a, b) || 1,
          v = [(-(b[1] - a[1]) / l) * s * m, ((b[0] - a[0]) / l) * s * m];
        return [[a[0] + v[0], a[1] + v[1]], [b[0] + v[0], b[1] + v[1]]]; // prettier-ignore
      }),
      P = bd.map((_, i) => {
        const [a, b] = E[(i + n - 1) % n],
          [c, d] = E[i],
          u = [b[0] - a[0], b[1] - a[1]],
          w = [d[0] - c[0], d[1] - c[1]],
          x = u[0] * w[1] - u[1] * w[0];
        if (Math.abs(x) < 0.03 * Math.hypot(...u) * Math.hypot(...w)) return b;
        const t = ((c[0] - a[0]) * w[1] - (c[1] - a[1]) * w[0]) / x;
        return [a[0] + t * u[0], a[1] + t * u[1]];
      });
    return P.every((p, i) => {
      const q = P[(i + 1) % n],
        z = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      // (outwards – round a house – a corner lies farther out than the sides)
      return (m < 0 ? GBFORM.abstand(bd, p[0], p[1]) < 0 : GBFORM.abstand(bd, p[0], p[1]) > m - 0.08) && GBFORM.abstand(bd, z[0], z[1]) > m - 0.08 && (q[0] - p[0]) * (bd[(i + 1) % n][0] - bd[i][0]) + (q[1] - p[1]) * (bd[(i + 1) % n][1] - bd[i][1]) > 0; // prettier-ignore
    })
      ? P
      : null;
  }
  // a long line in pieces of at most so many metres, all about as long
  function inStuecken(S, max) {
    const lang = GBFORM.laenge(S),
      n = Math.ceil(lang / max),
      aus = [];
    if (n < 2) return [S];
    let T = [S[0]],
      s = 0;
    for (let i = 1; i < S.length; i++) {
      s += weit(S[i - 1], S[i]);
      T.push(S[i]);
      if (aus.length < n - 1 && s >= (lang * (aus.length + 1)) / n) {
        aus.push(T);
        T = [S[i]];
      }
    }
    aus.push(T);
    return aus;
  }
  // an outline d metres further in, every corner as far from both of its sides
  function innenlinie(P, d) {
    const n = P.length,
      sinn = Math.sign(P.reduce((s, a, i) => s + a[0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * a[1], 0)) || 1,
      quer = (a, b) => {
        const l = (weit(a, b) || 1) * sinn;
        return [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
      };
    return P.map((b, i) => {
      const v = quer(P[(i + n - 1) % n], b),
        w = quer(b, P[(i + 1) % n]),
        // (round a corner that points inwards with a little more room: what stands on the line has a width)
        hohl = v[0] * w[1] - v[1] * w[0] < 0 ? 1.7 : 1,
        k = Math.min(2.5, hohl / Math.max(0.1, 1 + v[0] * w[0] + v[1] * w[1])) * d;
      return [b[0] + (v[0] + w[0]) * k, b[1] + (v[1] + w[1]) * k];
    });
  }
  function glatt(S, tol) {
    const aus = [S[0]],
      teil = (i, j) => {
        let w = -1,
          d = tol;
        for (let l = i + 1; l < j; l++) {
          const e = ENTFORM.segD(S[l][0], S[l][1], S[i], S[j]);
          if (e > d) {
            d = e;
            w = l;
          }
        }
        if (w >= 0) {
          teil(i, w);
          teil(w, j);
        } else aus.push(S[j]);
      };
    teil(0, S.length - 1);
    return aus.map(p => [r2(p[0]), r2(p[1]), 1]);
  }

  // ---------------- what stands ----------------
  function richte(D) {
    const { L, raum, W } = D,
      R = L.R,
      klein = D.klein || {},
      klar = !!(D.nurVorn || D.gezeichnet), // (what stands there has its place already: entwurf_vorn.js)
      az0 = L.typ.az, // the way out of the house
      kopf = g => (az0 + g + 720) % 360, // a direction of the house grid as a compass heading: 0 away from the house, 90 to the right
      eck = (m, w, d, g = 0) => {
        // a rectangle in the grid: w along its own x, d towards its front; g: where its front looks (house grid, degrees)
        const f = [Math.sin(g * RAD), Math.cos(g * RAD)],
          x = [f[1], -f[0]];
        return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => R.welt(m[0] + (a * w * x[0]) / 2 + (b * d * f[0]) / 2, m[1] + (a * w * x[1]) / 2 + (b * d * f[1]) / 2).map(r2)); // prettier-ignore
      },
      welt = m => R.welt(m[0], m[1]).map(r2),
      // moved away from the border until every corner of it lies so many metres inside (what smells stands a metre from the neighbour)
      // (how near a rectangle comes to the border, and which way leads away from there: one of its corners is nearest, or a corner of the border that points inwards)
      zurGrenze = E => {
        const bd = L.site.boundary,
          T = E.map(p => GBFORM.abstand(bd, p[0], p[1])),
          i = T.indexOf(Math.min(...T)),
          steil = f => {
            const n = [f(0.05, 0) - f(0, 0), f(0, 0.05) - f(0, 0)],
              l = Math.hypot(...n) || 1;
            return n.map(v => v / l);
          };
        let r = { d: T[i], an: () => steil((a, b) => GBFORM.abstand(bd, E[i][0] + a, E[i][1] + b)) };
        for (const v of bd) {
          const d = -GBFORM.abstand(E, v[0], v[1]);
          if (d < r.d) r = { d, an: () => steil((a, b) => GBFORM.abstand(E, v[0] + a, v[1] + b)) };
        }
        return r;
      },
      abGrenze = (m, w, d, g, soll) => {
        let q = m;
        for (let r = 0; r < 8; r++) {
          const z = zurGrenze(eck(q, w, d, g));
          if (z.d >= soll) return q;
          const n = z.an(),
            p = R.welt(q[0], q[1]);
          q = R.lok(p[0] + n[0] * (soll - z.d + 0.01), p[1] + n[1] * (soll - z.d + 0.01));
        }
        return q;
      };
    D.bauten = [];
    D.moebel = [];
    D.beetreihen = [];
    const bau = (typ, name, m, w, d, g, q = {}) => {
        const p = welt(m);
        D.bauten.push({
          typ,
          name,
          x: p[0],
          y: p[1],
          az: (kopf(g) + 90) % 360,
          w: r2(w),
          d: r2(d),
          P: eck(m, w, d, g),
          ...q,
        });
      },
      ding = (was, m, w, d, g, farbe, q = {}) => {
        const p = welt(m);
        D.moebel.push({ was, x: p[0], y: p[1], az: (kopf(g) + 90) % 360, w, d, P: eck(m, w, d, g), farbe, ...q });
      },
      rundes = (was, m, r, farbe) => {
        const p = welt(m);
        D.moebel.push({ was, x: p[0], y: p[1], r, farbe });
      };
    // where one walks: the new ways, each of them half a metre on into the room it comes to – or as far as its stair reaches (f.hinein, entwurf_plan.js). Nothing stands there
    const gehen = halb => D.flaechen.filter(f => f.art === 'weg' && f.linie && f.linie.length > 1).map(f => {
        const K = GBFORM.kurve(f.linie, false, 0.15).map(p => R.lok(p[0], p[1])),
          weiter = (a, b, tief = 0) => {
            const v = Math.max(0, Math.max(f.wart === 'tritt' ? 0.55 : halb, tief) - f.b / 2),
              n = Math.ceil(v / 0.2);
            return Array.from({ length: n }, (_, i) => a.map((c, j) => c + ((c - b[j]) * v * (n - i)) / n / (weit(a, b) || 1)));
          };
        return { b: f.b / 2, K: [...weiter(K[0], K[1], f.hinein && f.hinein[0]), ...K, ...weiter(K[K.length - 1], K[K.length - 2], f.hinein && f.hinein[1])] };
      }), // prettier-ignore
      GEH = gehen(0.55),
      // (on the terrace one arrives with a wheelbarrow and with guests: there the first step is longer)
      GEHT = D.o && D.o.wand && !klar ? gehen(1.15) : GEH,
      // how many metres a thing reaches into a way (below zero: as far as it stands beside it); g as in eck()
      imWeg = (m, w, d, g = 0, wege = GEH) => {
        const [vx, vy] = [Math.sin(g * RAD), Math.cos(g * RAD)];
        let tief = -9;
        for (const W of wege)
          for (const p of W.K) {
            const [x, y] = [p[0] - m[0], p[1] - m[1]];
            tief = Math.max(tief, W.b - Math.hypot(Math.max(0, Math.abs(x * vy - y * vx) - w / 2), Math.max(0, Math.abs(x * vx + y * vy) - d / 2))); // prettier-ignore
          }
        return tief;
      };
    // the terrace: a table to walk round, a deck chair where there is room
    const t = D.tb,
      tw = t.u1 - t.u0,
      td = t.v1 - t.v0,
      gross = klein.tisch ? klein.tisch.fuer > 4 : tw * td > 17,
      tisch = klein.tisch ? klein.tisch.m : [t.u0 + (tw > 5.5 ? tw * 0.36 : tw / 2), t.v0 + td * 0.55],
      // what stands there today stays: a table with its chairs is the terrace's table, anything else is walked round
      da = L.klein.filter(q => q.K[0] < t.u1 && q.K[1] > t.u0 && q.K[2] < t.v1 && q.K[3] > t.v0),
      alterTisch = da.find(q => q.tisch);
    // (a way of today that runs over the terrace stays free: the table moves aside, the deck chairs come only where there is room)
    const wege = (L.site.wege || []).map(w => ({ b: (w.b || 1.2) / 2 + 0.05, K: GBFORM.kurve(w.L.map(p => [...R.lok(p[0], p[1]), 1]), false, 0.3) })), // prettier-ignore
      steht = [
        ...da.map(({ K }) => ({ m: [(K[0] + K[1]) / 2, (K[2] + K[3]) / 2], w: K[1] - K[0] + 0.2, d: K[3] - K[2] + 0.2 })), // prettier-ignore
        ...(klein.sachen || []).filter(q => q.terrasse).map(q => { const K = GBFORM.kasten(q.P.map(p => R.lok(p[0], p[1]))); return { m: q.m, w: K[1] - K[0] + 0.1, d: K[3] - K[2] + 0.1 }; }), // prettier-ignore
      ],
      auf = (p, m, w, d, b) => Math.hypot(Math.max(0, Math.abs(p[0] - m[0]) - w / 2), Math.max(0, Math.abs(p[1] - m[1]) - d / 2)) < b, // prettier-ignore
      // (the terrace may be cut off by the border or by another house: the edge of a thing's place, all round)
      rund8 = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].flatMap(t => [
        [t, -1],
        [1, t],
        [-t, 1],
        [-1, -t],
      ]),
      drauf = p => {
        const q = R.welt(p[0], p[1]);
        return GBFORM.abstand(L.site.boundary, q[0], q[1]) > 0.05 && !(L.site.buildings || []).some(b => GBFORM.drin(b.foot, q[0], q[1])); // prettier-ignore
      },
      frei = (m, w, d) =>
rund8.every(s => drauf([m[0] + (s[0] * w) / 2, m[1] + (s[1] * d) / 2])) &&
        !steht.some(q => Math.abs(q.m[0] - m[0]) < (q.w + w) / 2 && Math.abs(q.m[1] - m[1]) < (q.d + d) / 2) &&
        // (whoever steps out of the door walks on: a metre stays free all through the small terrace)
        !(klein.gasse && Math.abs(m[0]) < (w + klein.gasse) / 2) &&
        imWeg(m, w, d, 0, GEHT) < 0.02 &&
        !wege.some(W => W.K.some((c, i) => i && [0, 0.25, 0.5, 0.75, 1].some(s => auf([W.K[i - 1][0] + (c[0] - W.K[i - 1][0]) * s, W.K[i - 1][1] + (c[1] - W.K[i - 1][1]) * s], m, w, d, W.b)))), // prettier-ignore
      platzFuer = (m, w, d) => {
        let best = null;
        const u1 = Math.max(0, tw / 2 - w / 2 - 0.2),
          v1 = Math.max(0, td / 2 - d / 2 - 0.2),
          mu = t.u0 + tw / 2,
          mv = t.v0 + td / 2;
        for (let u = -u1; u <= u1 + 0.01; u += Math.max(0.1, u1 / 8))
          for (let v = -v1; v <= v1 + 0.01; v += Math.max(0.1, v1 / 5)) {
            const p = [mu + u, mv + v],
              x = weit(p, m);
            if ((!best || x < best.x) && frei(p, w, d)) best = { x, p };
          }
        const p = frei(m, w, d) ? m : best && best.p;
        if (p) steht.push({ m: p, w, d });
        return p;
      };
    if (td > 1.9 && !D.nurVorn) {
      // (a long table for six, one for four, a small one for two where the way takes the middle, and none where it takes all: the garden gets the same, entwurf_dinge.js)
      const lang = !alterTisch && gross && platzFuer(tisch, 2.4, 1.75),
        T = !alterTisch && !lang && platzFuer(tisch, 1.15, 1.85),
        S = !alterTisch && !lang && !T && platzFuer(tisch, 1.75, 0.8);
      if (lang) {
        ding('tisch', lang, 2.2, 0.85, 0, '#a97c50', { fuer: 6 });
        for (const s of [-0.73, 0, 0.73]) for (const b of [-1, 1]) ding('stuhl', [lang[0] + s, lang[1] + b * 0.72], 0.45, 0.45, b > 0 ? 180 : 0, '#7d5c3c'); // prettier-ignore
      } else if (T) {
        ding('tisch', T, 1.05, 0.66, 0, '#a97c50', { fuer: 4 });
        for (const s of [-0.27, 0.27]) for (const b of [-1, 1]) ding('stuhl', [T[0] + s, T[1] + b * 0.63], 0.45, 0.5, b > 0 ? 180 : 0, '#7d5c3c'); // prettier-ignore
      } else if (S) {
        ding('tisch', S, 0.7, 0.7, 0, '#a97c50', { fuer: 2 });
        for (const b of [-1, 1]) ding('stuhl', [S[0] + b * 0.7, S[1]], 0.45, 0.45, b > 0 ? 270 : 90, '#7d5c3c');
      }
      // … and the words say what stands there
      const wieviel = lang ? 6 : T ? 4 : S ? 2 : 0;
      if (D.terrasse && D.terrasse.saetze) {
        D.terrasse.saetze[1] = alterTisch ? ENTWORTE.T('Der Tisch von heute bleibt stehen.') : wieviel ? ENTWORTE.T(SITZE[wieviel]) : ''; // prettier-ignore
        D.terrasse.grund = D.terrasse.saetze.filter(Boolean).join(' ');
      }
      if (tw > 5.8 && td > 2.6 && !klar) {
        const m = platzFuer([t.u1 - 1.575, t.v0 + td * 0.52], 1.7, 1.85);
        if (m) for (const s of [0.475, -0.475]) ding('liege', [m[0] + s, m[1]], 0.65, 1.75, 0, '#e8e0d0');
      }
    }
    // seats: a bench with its back to the planting, looking to where the garden is open
    const blick = (m, ziel) => {
      const g = (Math.atan2(ziel[0] - m[0], ziel[1] - m[1]) / RAD + 360) % 360;
      return D.form === 'gerade' || D.form === 'achse'
        ? Math.round(g / 90) * 90
        : D.form === 'diagonal'
          ? Math.round((g - 45) / 90) * 90 + 45
          : g;
    };
    const mitteM = raum.mitte && (raum.mitte.m || schwer(raum.mitte)),
      ziel = raum.ziel;
    function schwer(f) {
      let u = 0,
        v = 0,
        n = 0;
      for (let k = 0; k < R.n; k++)
        if (D.art[k] === f.nr) {
          const p = R.ort(k);
          u += p[0];
          v += p[1];
          n++;
        }
      return n ? [u / n, v / n] : [0, 5];
    }
    // (a ready-made corner brings its own seats, its own fire, its own sand)
    for (const z of [ziel, raum.ufersitz]) if (z && !z.ecke && !z.fertig) bankHin(z);
    function bankHin(z) {
      // (where the way comes in behind the bench, that turns aside: a little on a round place, to the next side on one with corners)
      // (richt: a deck lies as its shore does, and the bench with it)
      const g0 = z.richt ?? blick(z.m, z.schau || (L.blick || [])[0] || mitteM || [0, 0]),
        r = Math.min(z.w, z.d) / 2,
        lang = z.bank ? 1.4 : Math.min(1.7, r * 1.3),
        hin = g => [z.m[0] - Math.sin(g * RAD) * (r - 0.45), z.m[1] - Math.cos(g * RAD) * (r - 0.45)],
        g = [0, ...(['gerade', 'achse', 'diagonal'].includes(D.form) ? [90, -90, 180] : [15, -15, 30, -30, 45, -45, 60, -60, 75, -75, 90, -90, 120, -120])].map(v => g0 + v).reduce((b, v) => (Math.max(0.03, imWeg(hin(v), lang, 0.5, v)) < Math.max(0.03, imWeg(hin(b), lang, 0.5, b)) - 1e-6 ? v : b)), // prettier-ignore
        f = [Math.sin(g * RAD), Math.cos(g * RAD)];
      // (at a pool one lies: two loungers, their feet to the water)
      if (z.liegen) {
        const a = g0 * RAD;
        for (const e of [-0.75, 0.75])
          ding('liege', [z.m[0] + e * Math.cos(a), z.m[1] - e * Math.sin(a)], 0.7, 1.9, g0, '#e9e2d2');
        return;
      }
      ding('bank', hin(g), lang, 0.5, g, '#8a6240');
      if (z.feuerschale) rundes('feuerschale', [z.m[0] + f[0] * 0.45, z.m[1] + f[1] * 0.45], 0.36, '#d9662f');
      else if (!z.bank) rundes('tischrund', [z.m[0] + f[0] * 0.25, z.m[1] + f[1] * 0.25], 0.42, '#a97c50');
    }
    // the sun goes down behind house and trees: where neither the terrace nor that seat has any of the evening, a bench at the edge of the lawn that has it
    if (!klar) abendbank();
    function abendbank() {
      const { art, flaechen } = D,
        bei = m => Math.max(0, R.zelle(m[0], m[1])),
        ist = (...A) => art.map(a => (a && A.includes(flaechen[a - 1].art) ? 1 : 0)),
        hat = [...D.moebel.filter(m => m.was === 'tisch' || m.was === 'bank').map(m => R.lok(m.x, m.y)), ...flaechen.filter(f => f.ecke && f.art === 'platz').map(f => f.m)], // prettier-ignore
        hier = Math.max(0, ...hat.map(m => L.abend[bei(m)])),
        baum = [...(D.baeume || []).map(b => ({ m: b.m, r: b.r + 0.4 })), ...(L.site.trees || []).map(b => ({ m: R.lok(b[0], b[1]), r: 1.2 }))], // prettier-ignore
        auf = ist('rasen', 'wiese', 'obst', 'hain').map((v, k) => v || (raum.mitte && art[k] === raum.mitte.nr ? 1 : 0)), // prettier-ignore
        tief = R.weite(auf.map(v => 1 - v)),
        zumWeg = R.weite(ist('weg', 'bestand', 'terrasse'));
      let meist = 0,
        best = null;
      for (let k = 0; k < R.n; k++) if (L.frei[k] && L.dG[k] > 1 && L.dH[k] > 0.6 && L.abend[k] > meist) meist = L.abend[k]; // prettier-ignore
      if (hier >= Math.min(2.2, 0.6 * meist)) return;
      // (as much sun as there is to be had, a little less only where that lies nowhere at an edge)
      for (const teil of [0.95, 0.7])
        for (let k = 0; k < R.n && !(best && best.teil > teil); k += 2) {
          if (!auf[k] || tief[k] < 0.55 || tief[k] > 1.1 || L.dG[k] < 1.4 || L.abend[k] < Math.max(2.2, teil * meist)) continue; // prettier-ignore
          const m = R.ort(k);
          if (baum.some(b => weit(b.m, m) < b.r) || hat.some(q => weit(q, m) < 5) || imWeg(m, 1.5, 0.5, blick(m, mitteM || [0, 5])) > -0.15) continue; // prettier-ignore
          // (dry feet on the way there, and not at the far end of the plot)
          const x = L.abend[k] / meist - 0.12 * Math.min(6, zumWeg[k]) - 0.012 * D.dT[k];
          if (!best || x > best.x) best = { x, m, k, teil };
        }
      if (!best) return;
      ding('abendbank', best.m, 1.5, 0.5, blick(best.m, mitteM || [0, 5]), '#8a6240');
      D.abendbank = Math.round(L.abend[best.k]);
    }
    // a hammock garden too small for the whole grove: the hammock itself, on the grass near the second seat, half in the shade, where nobody looks in
    if (D.K.id === 'haengematte' && !raum['ecke-haengematte'] && !klar) matte();
    function matte() {
      const gras = D.art.map(a => (a && ['rasen', 'wiese', 'obst', 'hain'].includes(D.flaechen[a - 1].art) ? 1 : 0)),
        tief = R.weite(gras.map(v => 1 - v)),
        baum = [...(D.baeume || []).map(b => b.m), ...(L.site.trees || []).map(b => R.lok(b[0], b[1]))],
        busch = D.straeucher.map(s => ({ m: R.lok(s.x, s.y), r: s.r })),
        hat = [...D.moebel.filter(m => m.was !== 'stuhl'), ...((D.ausbau && D.ausbau.sachen) || []).filter(s => !s.flaeche)].map(m => R.lok(m.x, m.y)), // prettier-ignore
        kurs = ['gerade', 'achse'].includes(D.form) ? [0, 90] : D.form === 'diagonal' ? [45, 135] : [0, 30, 60, 90, 120, 150]; // prettier-ignore
      let best = null;
      for (let k = 0; k < R.n; k += 3) {
        if (tief[k] < 0.8 || L.dG[k] < 1.2 || L.dH[k] < 1.6) continue;
        const m = R.ort(k),
          zumSitz = ziel ? weit(m, ziel.m) : D.dT[k] / 2,
          x = 0.45 * (1 - L.schau[k]) + 0.25 * Math.exp(-(((L.sonne[k] - 6) / 4) ** 2)) + 0.3 * Math.exp(-(((zumSitz - 5) / 4) ** 2)) + 0.2 * clamp(D.dT[k] / 9, 0, 1) - 0.08 * Math.min(3, tief[k]); // prettier-ignore
        if ((best && x <= best.x) || hat.some(q => weit(q, m) < 2.6)) continue;
        for (const g of kurs) {
          const [vx, vy] = [Math.sin(g * RAD), Math.cos(g * RAD)],
            P = [-1.85, -0.92, 0, 0.92, 1.85].flatMap(a => [-0.75, 0, 0.75].map(b => R.zelle(m[0] + a * vy + b * vx, m[1] - a * vx + b * vy))), // prettier-ignore
            // (no trunk under it, nor where one gets in)
            fern = q => Math.hypot(Math.max(0, Math.abs((q[0] - m[0]) * vy - (q[1] - m[1]) * vx) - 1.7), Math.max(0, Math.abs((q[0] - m[0]) * vx + (q[1] - m[1]) * vy) - 0.5)); // prettier-ignore
          if (P.some(c => c < 0 || !gras[c]) || baum.some(q => fern(q) < 0.55) || busch.some(s => fern(s.m) < 0.6 * s.r) || imWeg(m, 3.5, 1.2, g) > -0.2) continue; // prettier-ignore
          best = { x, m, g };
          break;
        }
      }
      if (best) ding('haengematte', best.m, 3.32, 1, best.g, '#c96a5a');
    }
    if (raum.feuer && !raum.feuer.ecke && !raum.feuer.fertig) {
      // (three metres from the stones to the border keep the smoke here: a little out of the middle of its place, if need be)
      const m0 = raum.feuer.m,
        p0 = R.welt(m0[0], m0[1]),
        m1 = R.lok(...aufAbstand(L.site.boundary, p0, Math.max(4.88, GBFORM.abstand(L.site.boundary, p0[0], p0[1])))),
        m = weit(m1, m0) < 0.5 ? m1 : m0;
      rundes('feuerstelle', m, 0.5, '#d9662f');
      // (the stools let the way in between two of them)
      const kreis = a =>
          Array.from({ length: 5 }, (_, i) => [
            m[0] + 1.35 * Math.sin(i * 1.257 + a),
            m[1] + 1.35 * Math.cos(i * 1.257 + a),
          ]),
        eng = a => Math.max(...kreis(a).map(p => imWeg(p, 0.4, 0.4))),
        a = [0.4, 0.6, 0.2, 0.8, 0, 1].reduce((b, v) => (eng(v) < eng(b) - 0.02 && eng(b) > 0 ? v : b));
      for (const p of kreis(a)) rundes('hocker', p, 0.2, '#9a744a');
    }
    if (raum.spiel && !raum.spiel.ecke && !raum.spiel.fertig) {
      // sand at one end, the swing at the other – where there is no room to swing, only sand
      const f = raum.spiel,
        q = f.quer ? -45 : 0, // (the slanted raster is turned against the clock)
        lang = f.r ? 2 * f.r : Math.max(f.w, f.d),
        a = (f.r ? 0 : f.w >= f.d ? 90 : 0) + q,
        sw = clamp(Math.min(f.w, f.d) - 1, 1.2, 2),
        // (how much of a thing lies on the place: a place set slantwise, or cut by a way, has another shape than its measures say)
        drauf = (m, w, d, g) => {
          const [vx, vy] = [Math.sin(g * RAD), Math.cos(g * RAD)],
            T = [-0.48, -0.16, 0.16, 0.48];
          let n = 0;
          for (const a of T)
            for (const b of T) if (GBFORM.drin(f.P, ...R.welt(m[0] + a * w * vy + b * d * vx, m[1] - a * w * vx + b * d * vy))) n++; // prettier-ignore
          return n / 16;
        };
      // (two metres before and behind a swing nothing hard, no water and no fence: its beam lies along the place, so nobody swings into the sand)
      const luft = (m, g) => {
        const [vx, vy] = [Math.sin(g * RAD), Math.cos(g * RAD)];
        let n = 0;
        for (const b of [-2.9, -2.2, -1.5, 1.5, 2.2, 2.9])
          for (const a of [-0.6, 0, 0.6]) {
            const k = R.zelle(m[0] + a * vy + b * vx, m[1] - a * vx + b * vy),
              was = k >= 0 && D.art[k] ? D.flaechen[D.art[k] - 1].art : '';
            if (k >= 0 && L.innen[k] && !L.bau[k] && !L.wasser[k] && !L.stamm[k] && L.dG[k] > 0.6 && !['platz', 'hof', 'kueche', 'terrasse', 'wasser', 'weg'].includes(was)) n++; // prettier-ignore
          }
        return n / 18;
      };
      let gut = null;
      for (const g of f.r ? [0, 45, 90, 135, 180, 225, 270, 315] : [a, a + 180])
        for (const k of [sw, 1.6, 1.4])
          for (const ein of [0, 0.2, 0.4]) {
            const e = [Math.sin(g * RAD), Math.cos(g * RAD)],
              s = lang / 2 - k / 2 - 0.2 - ein,
              w = lang / 2 - 1.3 - ein;
            if (k > sw || s + w < k / 2 + 1.45) continue;
            const S = [f.m[0] - e[0] * s, f.m[1] - e[1] * s],
              W = [f.m[0] + e[0] * w, f.m[1] + e[1] * w],
              da = Math.min(drauf(W, 2.4, 2, g + 90), drauf(S, k, k, f.r ? g : q)),
              frei = luft(W, g + 90);
            if (da < 0.92 || frei < 0.85) continue;
            const wert = da + frei + 0.1 * k - 0.05 * ein - 3 * Math.max(0, imWeg(S, k, k, f.r ? g : q), imWeg(W, 2.4, 1.8, g + 90)); // prettier-ignore
            if (!gut || wert > gut.wert + 1e-6) gut = { wert, S, W, k, g: g + 90 };
          }
      // (a swing that finds no room of its own stays away; the sand is what small children need)
      f.schaukel = !!gut;
      if (gut) {
        ding('sandkasten', gut.S, gut.k, gut.k, f.r ? gut.g : q, '#efdca2');
        ding('schaukel', gut.W, 2.4, 1.8, gut.g, '#b0573c');
      } else ding('sandkasten', f.m, sw, sw, q, '#efdca2');
    }
    // the kitchen garden: beds of 1.2 m, reached from both sides, along the longer side
    // (drawn to the centimetre, entwurf_schreber_plaene.js: in frames of planks, or rows in the earth)
    (klein.reihen || []).forEach((r, i) => {
      if (r.kasten) D.beetreihen.push({ P: r.P, m: r.m, w: r.w, d: r.d, farbe: r.farbe });
      else D.beete.push({ id: 'reihe' + i, nr: 700 + i, art: 'beet', P: r.P, m2: r2(r.w * r.d), pflanzung: r.pflanzung, name: 'Gemüse', reihe: true, farbe: r.farbe }); // prettier-ignore
    });
    if (raum.kueche && !raum.kueche.fertig) {
      const f = raum.kueche,
        laengs = Math.abs(Math.cos(az0 * RAD)) > 0.7 ? f.d > 2.3 || f.d > f.w : f.w <= 2.3 && f.d > f.w, // beds run along v: north to south where the room lets them
        // (a hand's breadth to stand on all round, and half a metre where a way comes in: there the beds draw back on that side which costs the least)
        kasten = GEH.reduce(
          (K, W) => {
            const eng = Q => imWeg([(Q[0] + Q[1]) / 2, (Q[2] + Q[3]) / 2], Q[1] - Q[0], Q[3] - Q[2], 0, [W]);
            if (eng(K) < 0.02) return K;
            let best = null;
            for (const s of [0, 1, 2, 3])
              for (let t = 0.05; t < 9; t += 0.05) {
                const Q = K.map((v, i) => (i === s ? v + (s % 2 ? -t : t) : v)),
                  [w, d] = [Q[1] - Q[0], Q[3] - Q[2]];
                if (Math.min(w, d) < 0.8 || Math.max(w, d) < 1) break;
                if (eng(Q) >= 0.02) continue;
                if (!best || w * d > best.m2) best = { m2: w * d, Q };
                break;
              }
            return best ? best.Q : K;
          },
          [
            f.m[0] - f.w / 2 + (laengs ? 0.25 : 0.35),
            f.m[0] + f.w / 2 - (laengs ? 0.25 : 0.35),
            f.m[1] - f.d / 2 + (laengs ? 0.35 : 0.25),
            f.m[1] + f.d / 2 - (laengs ? 0.35 : 0.25),
          ]
        ),
        mk = [(kasten[0] + kasten[1]) / 2, (kasten[2] + kasten[3]) / 2],
        lang = laengs ? kasten[3] - kasten[2] : kasten[1] - kasten[0],
        quer = laengs ? kasten[1] - kasten[0] : kasten[3] - kasten[2],
        n = Math.max(1, Math.floor(D.gezeichnet ? (quer + 0.5) / 1.45 : (quer + 0.45) / 1.6)),
        b = Math.min(1.25, (quer - (n - 1) * 0.45) / n),
        // (in a small garden they fill their frame: the first and the last at its edge, one alone in its middle)
        takt = D.gezeichnet ? (n > 1 ? (quer - b) / (n - 1) : 0) : b + 0.45,
        q0 = D.gezeichnet && n < 2 ? 0 : b / 2 - quer / 2,
        teil = Math.max(1, Math.ceil((lang + 0.6) / 4.6)), // (four metres are the longest one walks round)
        FARBEN = ['#7fb04a', '#5f9a4e', '#a6bf5c', '#c9705a', '#8fae6a', '#6d8f3f'],
        // (a young tree, an old fire pit in the way of a bed: the longer piece beside it is the bed)
        daneben = (m, b, l, laengs) => {
          const [i, j] = laengs ? [0, 1] : [1, 0],
            [a, z] = [m[j] - l / 2, m[j] + l / 2],
            weg = L.klein.map(({ K }) => [K.slice(2 * i, 2 * i + 2), K.slice(2 * j, 2 * j + 2)]).filter(([Q, V]) => Q[0] < m[i] + b / 2 + 0.2 && Q[1] > m[i] - b / 2 - 0.2 && V[0] < z && V[1] > a).map(([, V]) => [V[0] - 0.2, V[1] + 0.2]).sort((p, q) => p[0] - q[0]); // prettier-ignore
          let best = [a, a],
            von = a;
          for (const [p, q] of [...weg, [z, z]]) {
            if (p - von > best[1] - best[0]) best = [von, p];
            von = Math.max(von, q);
          }
          const c = (best[0] + best[1]) / 2;
          return [laengs ? [m[0], c] : [c, m[1]], best[1] - best[0]];
        };
      for (let i = 0; i < n; i++)
        for (let j = 0; j < teil; j++) {
          const q = q0 + i * takt,
            l0 = (lang - (teil - 1) * 0.6) / teil,
            s = -lang / 2 + l0 / 2 + j * (l0 + 0.6),
            m0 = laengs ? [mk[0] + q, mk[1] + s] : [mk[0] + s, mk[1] + q],
            [m, l] = daneben(m0, b, l0, laengs);
          if (l < 1) continue;
          // (one that can only lie east to west is two or three short ones: then the sun comes in between them, too)
          const ow = Math.abs(Math.sin(((L.typ.az + (laengs ? 0 : 90)) * Math.PI) / 180)) > 0.86 && l > 1.5 * b,
            k = ow ? Math.ceil((l + 0.4) / (1.49 * b + 0.4)) : 1,
            lk = (l - (k - 1) * 0.4) / k;
          for (let c = 0; c < k; c++) {
            const t = (c - (k - 1) / 2) * (lk + 0.4),
              mc = laengs ? [m[0], m[1] + t] : [m[0] + t, m[1]];
            D.beetreihen.push({ P: laengs ? eck(mc, b, lk, 0) : eck(mc, lk, b, 0), m: mc, w: laengs ? b : lk, d: laengs ? lk : b, farbe: FARBEN[(i * 2 + j + c) % FARBEN.length] }); // prettier-ignore
          }
        }
    }
    // the working yard: the shed with its back to the nearest border, compost beside it
    if (raum.hof && !raum.hof.fertig) {
      const f = raum.hof,
        hinten = f.hinten, // (g: the front looks away from the nearest border, entwurf_plan.js vomHof)
        laengs = hinten.r[0] === 0 ? f.w : f.d, // along the back
        tief = hinten.r[0] === 0 ? f.d : f.w,
        v = [Math.sin(hinten.g * RAD), Math.cos(hinten.g * RAD)],
        x = [v[1], -v[0]],
        // so far along the back, so far in front of the middle
        an = (a, b) => [f.m[0] + x[0] * a + v[0] * b, f.m[1] + x[1] * a + v[1] * b],
        kompost = (c, n, quer) => {
          for (const s of n > 1 ? [-0.5, 0.5] : [0]) bau('kompost', 'Kompost', quer ? [c[0] + x[0] * s, c[1] + x[1] * s] : [c[0] + v[0] * s, c[1] + v[1] * s], 0.9, 0.9, hinten.g, { farbe: '#6f5236', flach: true, klein: true }); // prettier-ignore
        };
      if (f.schuppen) {
        const sw = clamp(laengs - 1.25, 1.6, 3.6),
          sd = clamp(tief - 0.9, 1.4, 2.4),
          // the shed at one end, the compost at the other, a metre from the neighbour: further to the front, or one box instead of two, where both do not fit – and round the other way where the way comes in on that side
          lage = (s, n) => {
            const m = an((-s * (laengs - sw)) / 2, (sd - tief) / 2),
              schuppen = eck(m, sw, sd, hinten.g),
              stoesst = P => [...P, ...P.map((p, i) => [(p[0] + P[(i + 1) % 4][0]) / 2, (p[1] + P[(i + 1) % 4][1]) / 2]), [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2]].some(p => GBFORM.abstand(schuppen, p[0], p[1]) > -0.04) || schuppen.some(p => GBFORM.abstand(P, p[0], p[1]) > -0.04), // prettier-ignore
              passt = [0, 0.4, 0.8, 1.2].map(t => abGrenze(an((s * (laengs - 1)) / 2, (1.9 - tief) / 2 + t), 1, n - 0.05, hinten.g, 1.02)).filter(q => !stoesst(eck(q, 1, n - 0.05, hinten.g))), // prettier-ignore
              wegfrei = q => imWeg(q, 1, n - 0.05, hinten.g) < 0.03,
              c = passt.find(wegfrei) || passt[0];
            // (… and no crown over its roof, where it can stand beside it)
            return { m, c, n, schlecht: Math.max(0, imWeg(m, sw, sd, hinten.g) - 0.03, c && !wegfrei(c) ? imWeg(c, 1, n - 0.05, hinten.g) : 0) + (c ? 0 : 0.3) + (n > 1 ? 0 : 0.1) + (D.baeume.some(b => GBFORM.abstand(schuppen, ...R.lok(b.x, b.y)) > -b.r) ? 0.15 : 0) }; // prettier-ignore
          },
          wahl = [[1, 2], [-1, 2], [1, 1], [-1, 1]].filter(q => tief > 2.4 || q[1] < 2).map(q => lage(...q)).reduce((a, b) => (b.schlecht < a.schlecht - 1e-6 ? b : a)); // prettier-ignore
        // a metre to the wall of the house, or nobody gets between the two to paint them: it gives way by a few hand's breadths and gets so much smaller
        const haeuser = (L.site.buildings || []).map(b => b.foot),
          luft = E => Math.min(...haeuser.flatMap(H => [...E.map(p => -GBFORM.abstand(H, p[0], p[1])), ...H.map(p => -GBFORM.abstand(E, p[0], p[1]))]), 99), // prettier-ignore
          V = [{ m: wahl.m, w: sw, d: sd }];
        for (let e = 0.1; e < 0.75; e += 0.1)
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) V.push({ m: [wahl.m[0] + ((x[0] * a + v[0] * b) * e) / 2, wahl.m[1] + ((x[1] * a + v[1] * b) * e) / 2], w: sw - (a ? e : 0), d: sd - (b ? e : 0) }); // prettier-ignore
        const h = V.find(q => q.w > 1.5 && q.d > 1.3 && luft(eck(q.m, q.w, q.d, hinten.g)) >= 1.02) || V[0];
        bau('geraeteschuppen', 'Schuppen', h.m, h.w, h.d, hinten.g, { farbe: '#a8825a', first: null });
        if (wahl.c) kompost(wahl.c, wahl.n);
      } else {
        const vor = tief / 2 - 0.6 - clamp(0.9 - hinten.d, 0, Math.max(0, tief - 1.1)),
          O = [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1].filter(t => !t || Math.abs(t) <= laengs / 2 - 1).map(t => abGrenze(an(t, -vor), 2, 0.95, hinten.g, 1.02)); // prettier-ignore
        kompost(O.find(c => imWeg(c, 2, 0.95, hinten.g) < 0.03) || O[0], 2, true);
      }
    }
    if (raum.haeuschen) {
      const f = raum.haeuschen,
        h = f.haus,
        g = blick(f.m, mitteM || [0, 0]);
      const g4 = Math.round(g / 90) * 90,
        // (three metres from wall to border, to the centimetre: the hut moves on its place as far as that is wide)
        soll = h.was === 'gewaechs' ? 1 : 3.02,
        steht = dreh => {
          const [bx, by] = Math.abs(dreh % 180) === 90 ? [h.d, h.w] : [h.w, h.d],
            frei = [(f.w - bx) / 2 - 0.05, (f.d - by) / 2 - 0.05].map(v => Math.max(0, v)),
            m = abGrenze(f.m, h.w, h.d, dreh, soll).map((v, a) => clamp(v, f.m[a] - frei[a], f.m[a] + frei[a]));
          return { dreh, m, d: zurGrenze(eck(m, h.w, h.d, dreh)).d };
        },
        // (in a narrow garden its door may have to look to the side for that)
        quer = h.was === 'sauna' ? [g4 + 90, g4 - 90].map(steht).find(q => q.d > soll - 0.02) : null,
        gerade = steht(h.g ?? g4),
        { dreh, m, d } = gerade.d < soll - 0.02 && quer ? quer : gerade,
        nah = d < soll - 0.02;
      // (a workshop nearer than that is a shed with a bench in it: a room to stay in has to keep the distance)
      bau({ pavillon: 'gartenlaube', sauna: 'saunahaus', gewaechs: 'gewaechshaus', werkstatt: nah ? 'geraeteschuppen' : 'gartenhaus-pult' }[h.was] || 'gartenlaube', f.name, m, h.w, h.d, dreh, { farbe: h.was === 'gewaechs' ? '#cfe6ea' : '#a8825a' }); // prettier-ignore
    }
    // (the slab of a hut that is gone: a roof of beams over a long table, open to all sides)
    if (raum.platte) {
      const m = raum.platte.m;
      bau('pergola', 'Pergola', m, 3.8, 3.7, 0, { luftig: true });
      ding('plattentafel', m, 2.2, 0.9, 0, '#a97c50');
      for (const s of [0.72, -0.72]) ding('plattenbank', [m[0], m[1] + s], 2, 0.34, 0, '#8a6240');
    }
    if (raum.stell && !raum.stell.vorn) {
      const f = raum.stell,
        l = f.w >= f.d;
      for (let i = 0; i < 3; i++) ding('tonne', l ? [f.m[0] - f.w / 2 + 0.4 + i * 0.62, f.m[1] - f.d / 2 + 0.4] : [f.m[0] - f.w / 2 + 0.4, f.m[1] - f.d / 2 + 0.4 + i * 0.62], 0.55, 0.6, 0, ['#4f5a50', '#3f5f86', '#7d5c3c'][i]); // prettier-ignore
    }
    if (raum.hofbaum) rundes('baumbank', raum.hofbaum.m, 0.95, '#8a6240');
    if (raum.rondell) rundes('schale', raum.rondell.m, 0.45, '#8f8a80');
    for (const f of D.flaechen) f.belag = f.belag || (f.art === 'terrasse' ? D.K.belag.terrasse : f.art === 'platz' ? D.K.belag.platz : f.art === 'weg' ? (f.wart === 'haupt' ? D.K.belag.weg : f.wart === 'tritt' ? 'gras' : D.K.belag.neben) : f.art === 'hof' ? 'splitt' : undefined); // prettier-ignore
    // easy to walk on for everybody: firm ground everywhere, no gravel, no bark
    if (W.stufenlos) for (const f of D.flaechen) if ((f.art === 'weg' && f.wart !== 'tritt') || f.art === 'platz' || f.art === 'hof') f.belag = 'platten'; // prettier-ignore
    return D;
  }
  return {
    pflanze,
    richte,
    fuerBoden,
    fuerSchreber,
    ertrag,
    randhecke,
    ohneRing,
    BAEUME,
    STRAUCH,
    KARG,
    GEHOELZ,
    sorten,
    abstandAllgemein,
  };
})();
