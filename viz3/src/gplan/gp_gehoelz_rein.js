// ===================== V55: which shape, leaves and bark a planned tree or shrub has (GPGEHOELZ, pure) =====================
// Falko, 28.12.2026: „neue Baumsorten … höherwertige Grafiken … die sollen auch im Privatgartenprojekt zur Verfügung stehen“. Until V54 seven shapes stood for all hundred trees and shrubs of
// the library: a currant was a hazel was a lilac. Now each stands as what it is, in the shapes of the trees that stand already (gbau/gb_baumart_rein.js LOOK, BAU) and a few
// more for a garden's shrubs. Its colours, its blossom, its fruit and its size stay those of the database (gplan/gplan_model.js, gplan/gp_bluete_form.js).
//   GPGEHOELZ.wie(p, h)   → { key, form, bild, laub, rinde } of the plant p, h metres high; key: the same for all that can be drawn in one go. A tree lower than JUNG is still the whip
//                           from the nursery. Whoever adds a plant to the library need not do anything: a variety is told by the first word of its id (apfel-…, birne-…), an unknown kind by
//                           what the database says of its habit (darstellung.typ, .krone); `gehoelz: '<name of a look>'` in its data names one
//   GPGEHOELZ.WIE         the table: id, or its first word → the name of a look of the trees of today, or a look of its own
import { GBBAUMREIN } from '../gbau/gb_baumart_rein.js';
export const GPGEHOELZ = (() => {
  const { LOOK } = GBBAUMREIN,
    JUNG = 2.35,
    GRAU = ['birch', 0x9a948a, 1, 0.6],
    BRAUN = ['oak', 0x857a6c, 2, 1.2],
    RISSIG = ['oak', 0x7c7062, 3, 1.2];
  const WIE = {
    // ---- forest and street trees
    walnuss: 'walnuss',
    schwarzerle: 'alder',
    winterlinde: 'linde',
    stieleiche: 'eiche',
    rotbuche: 'buche',
    hainbuche: 'hainbuche',
    feldahorn: 'feldahorn',
    bergahorn: 'bergahorn',
    eberesche: { form: 'linde', bild: 'laub_esche', rinde: GRAU },
    salweide: 'salweide',
    birke: 'birch',
    speierling: { form: 'kuppel', bild: 'laub_esche', rinde: RISSIG },
    elsbeere: { form: 'dom', bild: 'laub_eiche', rinde: RISSIG },
    kugelahorn: { form: 'kugel', bild: 'laub_eiche' },
    kugeltrompetenbaum: { form: 'kugel', bild: 'laub_rund' },
    amberbaum: { form: 'birne', bild: 'laub_eiche', rinde: RISSIG },
    esskastanie: { form: 'kastanie', bild: 'laub_rund', rinde: RISSIG },
    // ---- fruit trees
    apfel: 'apple',
    wildapfel: { form: 'strauchbaum', bild: 'laub_rund', rinde: BRAUN },
    zierapfel: { form: 'apfel', bild: 'laub_rund' },
    birne: 'birne',
    quitte: { form: 'strauchbaum', bild: 'laub_rund', rinde: BRAUN },
    mispel: { form: 'faecher', bild: 'laub_rund' },
    zwetsche: 'pflaume',
    mirabelle: 'pflaume',
    reneklode: 'pflaume',
    blutpflaume: { form: 'pflaume', bild: 'laub_rund', rinde: ['oak', 0x5e5450, 2, 1.2] },
    suesskirsche: 'cherry',
    vogelkirsche: 'vogelkirsche',
    sauerkirsche: { form: 'apfel', bild: 'laub_rund', rinde: ['birch', 0x7c6456, 2, 0.8] },
    zierkirsche: { form: 'trichter', bild: 'laub_rund' },
    pfirsich: { form: 'trichter', bild: 'laub_weide', rinde: BRAUN },
    nektarine: { form: 'trichter', bild: 'laub_weide', rinde: BRAUN },
    aprikose: { form: 'trichter', bild: 'laub_rund', rinde: BRAUN },
    maulbeere: { form: 'kuppel', bild: 'laub_rund', rinde: RISSIG },
    // ---- conifers
    eibe: 'eibe',
    waldkiefer: 'kiefer',
    laerche: 'laerche',
    lebensbaum: 'thuja',
    bergkiefer: { form: 'latsche', bild: 'pine' },
    // ---- shrubs of the hedge
    korbweide: { form: 'gerte', bild: 'laub_weide' },
    weissdorn: 'weissdorn',
    schlehe: 'schlehe',
    liguster: 'liguster',
    hasel: 'hasel',
    holunder: 'holunder',
    hundsrose: 'hundsrose',
    flieder: 'flieder',
    forsythie: 'forsythie',
    'roter-hartriegel': 'hartriegel',
    kornelkirsche: { form: 'strauchbaum', bild: 'laub_rund', rinde: BRAUN },
    felsenbirne: { form: 'strauchbaum', bild: 'laub_rund', rinde: GRAU },
    pfaffenhuetchen: { form: 'flieder', bild: 'laub_rund' },
    'gemeiner-schneeball': { form: 'schwung', bild: 'laub_eiche' },
    faulbaum: { form: 'flieder', bild: 'laub_rund' },
    goumi: { form: 'schwung', bild: 'laub_rund' },
    sanddorn: { form: 'gerte', bild: 'laub_weide' },
    erbsenstrauch: { form: 'flieder', bild: 'laub_esche' },
    // ---- berries
    johannisbeere: { form: 'beere', bild: 'laub_eiche' },
    jostabeere: { form: 'beere', bild: 'laub_eiche' },
    stachelbeere: { form: 'beere', bild: 'laub_eiche' },
    aronia: { form: 'beere', bild: 'laub_rund' },
    maibeere: { form: 'beere', bild: 'laub_rund' },
    kulturheidelbeere: { form: 'beere', bild: 'laub_rund' },
    himbeere: { form: 'stangen', bild: 'laub_rund' },
    brombeere: 'brombeere',
    // ---- for flowers and leaves
    faecherahorn: { form: 'faecher', bild: 'laub_eiche' },
    tulpenmagnolie: { form: 'trichter', bild: 'laub_rund', rinde: GRAU },
    feige: { form: 'feige', bild: 'laub_eiche' },
    kirschlorbeer: { form: 'dicht', bild: 'laub_rund' },
    glanzmispel: { form: 'dicht', bild: 'laub_rund' },
    buchsbaum: { form: 'ballen', bild: 'laub_rund' },
    stechpalme: { form: 'dicht', bild: 'laub_eiche' },
    rhododendron: { form: 'dicht', bild: 'laub_rund' },
    bauernhortensie: { form: 'polster', bild: 'laub_rund' },
    rispenhortensie: { form: 'schwung', bild: 'laub_rund' },
    sommerflieder: { form: 'schwung', bild: 'laub_weide' },
    weigelie: { form: 'schwung', bild: 'laub_rund' },
    pfeifenstrauch: { form: 'schwung', bild: 'laub_rund' },
    berberitze: { form: 'schwung', bild: 'laub_rund' },
    garteneibisch: { form: 'flieder', bild: 'laub_eiche' },
    // ---- climbers
    wein: { form: 'kletter', bild: 'laub_eiche' },
    'wilder-wein': { form: 'kletter', bild: 'laub_eiche' },
    efeu: { form: 'kletter', bild: 'laub_eiche' },
    kiwibeere: { form: 'kletter', bild: 'laub_rund' },
    kletterrose: { form: 'kletter', bild: 'laub_rund' },
    clematis: { form: 'kletter', bild: 'laub_rund' },
    blauregen: { form: 'kletter', bild: 'laub_esche' },
    // ---- the south (grund/klima/arten_sued.js). klein: [the shape it has while it is lower than so many metres], voll: [the picture its crown wears in full blossom, its months],
    // silber: its leaves keep the colour the data say – the greens of a German crown are evened out, an olive's grey is what it is known by
    olivenbaum: { form: 'olive', bild: 'sued_olive', silber: true },
    zitronenbaum: { form: 'zitrus', bild: 'sued_zitrus' },
    orangenbaum: { form: 'zitrus', bild: 'sued_zitrus' },
    mandelbaum: { form: 'mandel', bild: 'laub_weide', voll: ['sued_mandelbluete', [1, 2]] },
    saeulenzypresse: { form: 'zypresse', bild: 'sued_zypresse' },
    pinie: { form: 'pinie', bild: 'sued_pinie' },
    dattelpalme: { form: 'palme', bild: 'sued_wedel', klein: ['palmejung', 4.5] },
    zwergpalme: { form: 'zwergpalme', bild: 'sued_faecher', silber: true },
    feigenkaktus: { form: 'opuntie', bild: 'sued_kaktus' },
    agave: { form: 'agave', bild: 'sued_kaktus' },
    oleander: { form: 'oleander', bild: 'sued_oleander' },
    bougainvillea: { form: 'bougainvillea', bild: 'sued_bougainlaub', voll: ['sued_bougainvillea', [4, 11]] },
  };
  // what nobody has named: by its habit
  const KRONE = {
    baum: {
      breit: 'bergahorn',
      rund: 'linde',
      oval: 'hainbuche',
      saeule: 'saeulenpappel',
      schirm: 'feldahorn',
      ueberhaengend: 'birch',
    },
    strauch: { breit: 'salweide', rund: 'weissdorn', oval: 'flieder', schirm: 'feldahorn', ueberhaengend: 'forsythie' },
  };
  function name(p) {
    const w = String(p.id || '').split('-')[0];
    for (const k of [p.gehoelz, p.id, w]) {
      if (k && Object.prototype.hasOwnProperty.call(WIE, k)) return WIE[k];
      if (k && k === p.gehoelz && Object.prototype.hasOwnProperty.call(LOOK, k)) return k;
    }
    const d = p.darstellung || {};
    if (d.typ === 'nadelbaum') return d.krone === 'saeule' ? 'thuja' : d.krone === 'schirm' ? 'kiefer' : 'tanne';
    if (d.typ === 'obstbaum') return 'apple';
    if (d.typ === 'kletter') return WIE.wein;
    if (d.typ === 'strauch' || p.schicht === 'strauch') return KRONE.strauch[d.krone] || 'busch';
    return KRONE.baum[d.krone] || 'tree';
  }
  const MERK = new Map();
  function wie(p, h = 99) {
    const baum = p.schicht === 'baum' || p.schicht === 'kleinbaum',
      // (a conifer and a holly are bushy from the first day)
      n = name(p),
      q = typeof n === 'string' ? LOOK[n] : n,
      klein = !!q.klein && h < q.klein[1],
      // (… and a palm is one: it has no whip)
      jung = baum && !q.klein && /laubbaum|obstbaum/.test((p.darstellung || {}).typ) && h < JUNG,
      k = p.id + (jung ? '|jung' : klein ? '|klein' : '');
    let L = MERK.get(k);
    if (L) return L;
    L = {
      form: jung ? 'jung' : klein ? q.klein[0] : q.form,
      bild: q.bild || null,
      laub: (p.darstellung || {}).laub || q.laub || '#5a6e45',
      rinde: q.rinde || null,
      voll: q.voll || null,
      silber: !!q.silber,
    };
    if (jung && !L.bild)
      L.bild =
        { ash: 'laub_esche', oakA: 'laub_eiche', oakB: 'laub_eiche', birke: 'laub_birke', weide: 'laub_weide' }[
          q.form
        ] || 'laub_rund';
    L.key = [L.form, L.bild || '', (L.rinde || []).join('/')].join('|');
    if (L.voll) L.key += '|' + L.voll[0];
    MERK.set(k, L);
    return L;
  }
  return { wie, name, WIE, JUNG };
})();
