// ===================== bau3d: which tree is which, how it looks on a day, who is drawn how finely (BAUBAUMREIN, pure) =====================
//   BAUBAUMREIN.art(thing)          → a kind of today's planner (gbau/gb_baumart_rein.js LOOK): from its name (German or botanical), else from its shape – never nothing
//   BAUBAUMREIN.masse(thing, art)   → { r: radius of its crown, h: height } (m); what is missing comes from the kind (gbau/gb_bestand_rein.js ARTEN)
//   BAUBAUMREIN.los(x, y, k)        → 0 … 1: a tree's own chance from its place (its turn, its lean, its green)
//   BAUBAUMREIN.jahr(L, tag)        → what a kind wears on a day of the year: { bild: null (its leaves) | 'laub_bluete' | 'laub_reisig', anteil: share of its cards, f: colour factors |
//                                     null: each tree its own (eigen), bl, frucht: 0 … 1, kahl }
//   BAUBAUMREIN.nachbarn(L, abstand, kosten, max) → { arten: [the few kinds they are drawn with], je: [[number of the kind, level 0 (nearer) | 1] …], paar }
//                                     the trees round about: at most five kinds, two levels each, together no more than `max` triangles
import { GBBAUMREIN } from '../../gbau/gb_baumart_rein.js';
import { LAUBREIN } from '../../garden/laub_jahr_rein.js';
import { GBBESTREIN } from '../../gbau/gb_bestand_rein.js';
export const BAUBAUMREIN = (() => {
  const LOOK = GBBAUMREIN.LOOK;
  // kind → its names, German and botanical; shapes the planner does not have go to the nearest one
  const NAMEN = {
    apple: 'apfel malus quitte cydonia mispel mespilus',
    birne: 'birne pyrus nashi',
    cherry:
      'kirsche suesskirsche sauerkirsche weichsel prunusavium prunuscerasus zierkirsche japanischekirsche serrulata magnolie magnolia',
    pflaume:
      'pflaume zwetschge zwetsche mirabelle reneklode aprikose marille pfirsich nektarine prunusdomestica prunuscerasifera blutpflaume mandelbaum persica armeniaca',
    walnuss: 'walnuss nussbaum juglans',
    birch: 'birke haengebirke betula',
    alder: 'erle schwarzerle grauerle alnus',
    willow: 'weide bruchweide salix',
    silberweide: 'silberweide salixalba',
    kopfweide: 'kopfweide',
    trauerweide: 'trauerweide babylonica',
    salweide: 'salweide caprea',
    eiche: 'eiche stieleiche traubeneiche roteiche quercus',
    buche: 'buche rotbuche blutbuche fagus',
    hainbuche: 'hainbuche weissbuche carpinus',
    linde:
      'linde winterlinde sommerlinde tilia ulme ulmus maulbeere morus trompetenbaum catalpa blauglockenbaum paulownia',
    bergahorn: 'bergahorn pseudoplatanus platane platanus tulpenbaum liriodendron amberbaum liquidambar',
    spitzahorn: 'spitzahorn platanoides ahorn acer zuckerahorn silberahorn',
    feldahorn: 'feldahorn campestre faecherahorn japanischerahorn palmatum',
    esche: 'esche fraxinus goetterbaum ailanthus schnurbaum sophora',
    robinie: 'robinie scheinakazie akazie robinia gleditschie gleditsia lederhuelsenbaum',
    kastanie: 'kastanie rosskastanie aesculus edelkastanie esskastanie castanea',
    eberesche: 'eberesche vogelbeere sorbus mehlbeere speierling elsbeere essigbaum rhus',
    vogelkirsche: 'vogelkirsche traubenkirsche padus',
    espe: 'espe zitterpappel tremula ginkgo',
    pappel: 'pappel schwarzpappel populus',
    saeulenpappel: 'saeulenpappel pyramidenpappel italica saeuleneiche saeulenhainbuche',
    spruce: 'fichte rotfichte picea douglasie pseudotsuga nadelbaum hemlocktanne tsuga',
    blaufichte: 'blaufichte stechfichte pungens blautanne',
    tanne: 'tanne nordmanntanne weisstanne abies mammutbaum sequoia metasequoia weihnachtsbaum',
    kiefer: 'kiefer foehre waldkiefer schwarzkiefer pinus zeder cedrus',
    laerche: 'laerche larix sumpfzypresse taxodium',
    thuja: 'thuja lebensbaum zypresse scheinzypresse cypressus chamaecyparis wacholder juniperus leylandii',
    eibe: 'eibe taxus stechpalme ilex buchs buchsbaum buxus kirschlorbeer lorbeerkirsche laurocerasus rhododendron',
    hasel: 'hasel haselnuss corylus baumhasel zaubernuss hamamelis',
    holunder: 'holunder sambucus',
    weissdorn: 'weissdorn rotdorn crataegus feuerdorn pyracantha',
    schlehe: 'schlehe schwarzdorn spinosa felsenbirne amelanchier spiere spierstrauch spiraea deutzie deutzia',
    flieder: 'flieder syringa sommerflieder schmetterlingsflieder buddleja hibiskus hibiscus',
    forsythie: 'forsythie forsythia kornelkirsche mas winterjasmin ginster',
    hundsrose: 'rose hundsrose wildrose rosa strauchrose kartoffelrose weigelie weigela kolkwitzie',
    hartriegel: 'hartriegel cornus schneeball viburnum hortensie hydrangea pfeifenstrauch philadelphus',
    liguster: 'liguster ligustrum',
    brombeere: 'brombeere himbeere rubus johannisbeere stachelbeere ribes heidelbeere',
    busch: 'busch strauch gebuesch',
    tree: 'baum laubbaum obstbaum',
  };
  const rein = s =>
    String(s || '')
      .toLowerCase()
      .replace(/ä/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ü/g, 'ue')
      .replace(/ß/g, 'ss')
      .replace(/[^a-z]/g, '');
  const NAME = new Map();
  for (const k in NAMEN) for (const n of [k, ...NAMEN[k].split(' ')]) if (!NAME.has(n)) NAME.set(n, k);
  // (the longest name first: „hainbuche“ is no „buche“)
  const TEILE = [...NAME.keys()].filter(n => n.length > 4).sort((a, b) => b.length - a.length);
  const los = (x, y, k) => {
    const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };
  function vonName(s) {
    const n = rein(s);
    if (!n) return null;
    if (LOOK[n]) return n;
    if (NAME.has(n)) return NAME.get(n);
    const t = TEILE.find(q => n.includes(q));
    return t ? NAME.get(t) : null;
  }
  // nobody said what it is: a guess from its shape, the same one each time
  function vonForm(d) {
    const h = d.hoehe || 0,
      k = d.krone || 1,
      u = los(d.x || 0, d.y || 0, 11),
      blatt = rein(d.laub || d.blatt || d.leaf_type);
    if (d.typ === 'strauch' || (h && h < 3.2 && k < 3.5)) return 'busch';
    if (/nadel|needle|conif/.test(blatt)) return u < 0.7 ? 'spruce' : 'kiefer';
    const laub = /laub|broad|decid/.test(blatt);
    if (h && !laub && h / k > 2.1 && u < 0.7) return 'spruce';
    if (h && h < 7.5 && k > 0.75 * h) return u < 0.6 ? 'apple' : 'pflaume';
    if (h && h / k > 1.55 && u < 0.45) return 'birch';
    return u < 0.55 ? 'tree' : 'linde';
  }
  const art = d => {
    const a = vonName(d.art);
    // (a „Baum“ says nothing)
    if (a && !((a === 'tree' || a === 'busch') && rein(d.art) !== a)) return a;
    if (a === 'busch') return 'busch';
    return vonForm(d);
  };
  function masse(d, a) {
    const A = GBBESTREIN.ARTEN[a] || GBBESTREIN.ARTEN.tree,
      r = d.krone > 0 ? d.krone / 2 : d.hoehe > 0 ? (A.r * d.hoehe) / A.h : A.r,
      h = d.hoehe > 0 ? d.hoehe : Math.max(r * 0.9, Math.min(A.h * 1.6, (A.h * r) / A.r));
    return { r, h };
  }

  // ---------------- the year (as gbau/gb_baumart.js jahr) ----------------
  function jahr(L, tag) {
    const J = L.jahr,
      Z = J.immer
        ? { phase: 'sommer', sichtbar: true, anteil: 1, farbe: [1, 1, 1], f: 0 }
        : LAUBREIN.zustand(tag, J),
      schmuck = q => (q && !q.voll && tag >= q.von && tag < q.bis ? Math.min(1, (tag - q.von + 2) / 6, (q.bis - tag + 1) / 5) : 0), // prettier-ignore
      o = { bild: null, anteil: Z.sichtbar ? Z.anteil : 0, f: Z.farbe.slice(), hell: false, eigen: false, kahl: !Z.sichtbar, bl: schmuck(L.bl), frucht: schmuck(L.frucht), phase: Z.phase }; // prettier-ignore
    if (L.bl && L.bl.voll && tag >= L.bl.von && tag < L.bl.bis)
      Object.assign(o, {
        bild: 'laub_bluete',
        anteil: Math.max(o.anteil, 0.92),
        hell: true,
        f: [1, 1, 1],
        kahl: false,
      });
    else if (!Z.sichtbar)
      Object.assign(o, {
        bild: 'laub_reisig',
        anteil: LAUBREIN.KAHLREIS.anteil,
        f: (L.reisig || LAUBREIN.KAHLREIS.ton).slice(),
      });
    else o.eigen = !J.immer && (Z.phase !== 'sommer' || Z.f > 0.8);
    return o;
  }
  // a colour factor for the material `farbe` (blossom: white, whatever the kind's green; twigs: their own colour)
  function faktor(o, farbe) {
    if (o.hell) {
      const v = 0.92 / Math.max(0.2, 0.3 * farbe[0] + 0.6 * farbe[1] + 0.1 * farbe[2]);
      return [v, v, v];
    }
    if (o.bild === 'laub_reisig') return o.f.map((v, i) => v / Math.max(0.2, farbe[i]));
    return o.f;
  }
  const eigen = (L, tag, x, y) => LAUBREIN.eigen(tag, L.jahr, Math.round((los(x, y, 5) - 0.5) * 15)).farbe;

  // ---------------- the trees round about ----------------
  // L: [[x, y, krone, hoehe, art?] …], abstand(x, y): metres from the property's border, kosten(art) → [triangles at the three levels]
  const NADEL = new Set(['spruce', 'blaufichte', 'tanne', 'kiefer', 'laerche', 'thuja', 'eibe']),
    KLEIN = new Set(['apple', 'birne', 'cherry', 'pflaume', 'eberesche', 'feldahorn', 'salweide', 'kopfweide']),
    klasse = a => (GBBESTREIN.ARTEN[a] || {}).gruppe === 'strauch' ? 'busch' : NADEL.has(a) ? 'nadel' : KLEIN.has(a) ? 'klein' : 'laub'; // prettier-ignore
  function nachbarn(L, abstand, kosten, max = 150000, arten = 5) {
    const D = L.map(([x, y, krone, hoehe, a]) => ({ x, y, krone, hoehe, art: a, a: art({ typ: 'baum', x, y, krone, hoehe, art: a }) })), // prettier-ignore
      Z = new Map();
    for (const d of D) Z.set(d.a, (Z.get(d.a) || 0) + 1);
    // the commonest kinds, but first one of each class
    const reihe = [...Z.keys()].sort((a, b) => Z.get(b) - Z.get(a) || (a < b ? -1 : 1)),
      W = [];
    for (const k of ['laub', 'nadel', 'klein', 'busch']) {
      const e = reihe.find(a => klasse(a) === k);
      if (e && W.length < arten) W.push(e);
    }
    for (const a of reihe) if (W.length < arten && !W.includes(a)) W.push(a);
    const ersatz = a => (W.includes(a) ? a : W.find(w => klasse(w) === klasse(a)) || W[0]),
      nr = D.map(d => W.indexOf(ersatz(d.a))),
      K = W.map(kosten),
      weit = D.map(d => abstand(d.x, d.y)),
      summe = s => nr.reduce((t, n) => t + K[n][s], 0),
      // two levels: middle and far while that is affordable, else far and hardly anything
      grob = summe(2) > 0.75 * max,
      fern = grob ? Math.max(0, Math.min(1, (0.6 * max) / Math.max(1, summe(2)))) : 1,
      nah = grob ? 2 : 1,
      grenze = grob ? 60 : 45;
    let frei = max - (grob ? 0.6 * max : summe(2));
    const stufe = D.map(() => 1);
    for (const i of D.map((_, i) => i).sort((a, b) => weit[a] - weit[b])) {
      const mehr = K[nr[i]][nah] - (grob ? K[nr[i]][2] * fern : K[nr[i]][2]);
      if (weit[i] > grenze || mehr > frei) break;
      stufe[i] = 0;
      frei -= mehr;
    }
    // keep: the share of the far level's triangles a very far crown may have
    return { arten: W, je: D.map((d, i) => [nr[i], stufe[i]]), dinge: D, grob, keep: fern };
  }
  return { art, vonName, masse, los, jahr, faktor, eigen, nachbarn, klasse, NAMEN };
})();
