// ===================== natur-innen: the things for inside of 22.12.2026, gathered (INNEN2, pure) =====================
// Falko, 22.12.2026: „mehr Interieur … aller Couleur, die man sich nur vorstellen kann und möglichst sehr realistisch“. gg/gg_dinge_daten.js calls
// INNEN2(H) once and adds what comes back to its own lists: DINGE (entries), BAU (builders), STOFF (kinds of stuff). H: { sitz, zufall }.
// The pictures and cloths the new kinds of stuff name (`mat`, `bild`) come from gg/gg_dinge_innen_bild.js, on the page only.
import { INNENWERK } from './gg_dinge_innen_werk.js';
import { INNEN_A } from './gg_dinge_innen_a.js';
import { INNEN_B } from './gg_dinge_innen_b.js';
import { INNEN_C } from './gg_dinge_innen_c.js';
export const INNEN2 = H => {
  const W = INNENWERK(H),
    a = INNEN_A(H, W),
    b = INNEN_B(H, W),
    c = INNEN_C(H, W, a.hilfe);
  const matt = (col, o = {}) => Object.assign({ c: col, r: 0.92 }, o),
    lack = col => ({ c: col, r: 0.38 }),
    glasur = col => ({ c: col, r: 0.24 }),
    foto = (mat, col, o) => Object.assign({ mat, c: col }, o),
    bild = (name, col, r = 0.92, o = {}) => Object.assign({ bild: name, c: col, r }, o);
  const STOFF = {
    // linen and wool from the page's photographs, dyed
    leinenweiss: foto('i-weiss', 0xf4f1ea),
    leinensenf: foto('i-senf', 0xc9983f),
    leinenrost: foto('i-rost', 0xa8593a),
    leinensalbei: foto('i-salbei', 0x8b987c),
    leinenblau: foto('i-blau', 0x5a7288),
    wollhell: foto('i-wolle', 0xefe6d6),
    wollbraun: foto('i-braun', 0x8a6242),
    buche: foto('i-buche', 0xcfa878),
    mahagoni: foto('i-mahagoni', 0x7a4530),
    schwarzholz: foto('i-schwarzholz', 0x2c2723),
    weissholz: foto('i-weissholz', 0xeae6dc),
    holzsalbei: foto('i-holzsalbei', 0x93a08a),
    fichtedecke: foto('i-fichtedecke', 0xe0b878),
    // painted cloth, one picture each
    bettzeug: bild('bettzeug', 0xe8e4da),
    bettzeugblau: bild('bettzeugblau', 0xaebccb),
    quilt: bild('quilt', 0xc7a98a),
    wollplaid: bild('wollplaid', 0x6f7f74),
    plaidtuch: bild('wollplaid', 0x6f7f74, 0.95, { zwei: true }),
    karotuch: bild('karotuch', 0x9fb0bd, 0.9, { zwei: true }),
    frotteetuch: bild('frotteeweich', 0xefebe2, 0.95, { zwei: true }),
    frotteeweiss: bild('frotteeweich', 0xefebe2, 0.95),
    frotteeblau: { c: 0x6f8798, r: 0.96 },
    strick: bild('strick', 0xd9cdb8, 0.96, { zwei: true }),
    kelim: bild('kelim', 0xa8553c, 0.95),
    rundgeflecht: bild('rundgeflecht', 0x8d8a78, 0.95),
    webtuch: bild('webtuch', 0xd9cdb2, 0.95, { zwei: true }),
    vorhangleinen: bild('vorhangleinen', 0xe9e2d2, 0.95, { zwei: true }),
    zelttuch: bild('zelttuch', 0xefe8d8, 0.95, { zwei: true }),
    regenjacke: { c: 0xc79a2e, r: 0.55, zwei: true },
    fell: bild('fell', 0xefe6d4, 1),
    fblatt: { c: 0x558a3a, r: 0.7, zwei: true },
    fblattd: { c: 0x3a6330, r: 0.72, zwei: true },
    glasklar: { mat: 'i-glas', c: 0xd8e2de },
    katzenfell: bild('katzenfell', 0xb87a45, 1),
    klarwasser: { c: 0x8ba09a, r: 0.06 },
    // pictures and prints
    gemaelde1: bild('gemaelde1', 0x8d9a78, 0.6),
    gemaelde2: bild('gemaelde2', 0x6f8a96, 0.6),
    gemaelde3: bild('gemaelde3', 0x6a7690, 0.6),
    blaetterbild: bild('blaetterbild', 0xe9e2d2, 0.8),
    kinderbild: bild('kinderbild', 0xf3efe4, 0.85),
    uhrblatt: bild('uhrblatt', 0xf3efe4, 0.55),
    muehlbrett: bild('muehlbrett', 0xc79a66, 0.6),
    jahrringe: bild('jahrringe', 0xd9b98a, 0.75),
    schrift: bild('schrift', 0xf3eee0, 0.9),
    spiegel: { mat: 'i-spiegel', c: 0xb9c4c6 },
    // plain colours
    buch5: { c: 0x8a7d64, r: 0.75 },
    buch6: { c: 0x3c4a4f, r: 0.72 },
    buch7: { c: 0xa9623f, r: 0.75 },
    seiten: { c: 0xeee6d3, r: 0.95 },
    papierzwei: { c: 0xf0e8d4, r: 0.9, zwei: true },
    messingmatt: { c: 0xb5975a, r: 0.5, me: 0.7 },
    schwarzeisen: { c: 0x26262a, r: 0.55, me: 0.4 },
    schwarzholz1: { c: 0x2c241e, r: 0.5 },
    wollfaden: matt(0xe2d6c0),
    fellspitze: { c: 0xefe5d2, r: 1, zwei: true },
    zopfhell: matt(0xc9bda2),
    zopfdunkel: matt(0x6b7a72),
    leinenband: matt(0xd8ccb4),
    katze: matt(0xb5713c, { r: 1 }),
    katzehell: matt(0xf0e4d2, { r: 1 }),
    rindebraun: matt(0x5d4633, { r: 1 }),
    rotlack: lack(0xa53a2c),
    senflack: lack(0xd6a02f),
    blaulack: lack(0x3c628a),
    orangelack: lack(0xcf6a2a),
    lackgruen: lack(0x34503f),
    blattdunkel1: lack(0x3f6b3c),
    glasurblau: glasur(0x48708a),
    glasurcreme: glasur(0xeae1cc),
    glasursalbei: glasur(0x9aa886),
    glasursenf: glasur(0xc7953c),
    glasurrot: glasur(0x9c3227),
    tee: { c: 0x7a4a1c, r: 0.12 },
    kork: matt(0xb68d5e),
    linsen: matt(0x8a5a3a),
    nudel: matt(0xe3c77c),
    mehl: matt(0xf3eee2),
    honig: { c: 0xc7821c, r: 0.2 },
    gurke: { c: 0x7f8f3f, r: 0.4 },
    marmelade: { c: 0x6e1f2c, r: 0.3 },
    keks: matt(0xc58f4e),
    kruste: matt(0x9c6330, { r: 0.8 }),
    krume: matt(0xead9b4),
    apfelgelb: { c: 0xd9b24a, r: 0.4 },
    seife: { c: 0xe6dcc0, r: 0.5 },
    wachs: { c: 0xf2e7cd, r: 0.45 },
    weide: matt(0xb48a57, { r: 0.8 }),
    leder: matt(0x7a5334, { r: 0.7 }),
    textilkabel: matt(0x8a7f6c),
    schamotte: matt(0xb39a7c),
    bernsteinglas: { mat: 'i-bernstein', c: 0xc98a3a },
    stroh: { c: 0xd8c08a, r: 0.95, zwei: true },
    vinyl: { c: 0x141416, r: 0.28 },
    klebeband: { c: 0xd9c9a2, r: 0.5 },
    span: matt(0xe8cb9a),
    torftopf: matt(0x7b5a3d),
    tondunkel1: { c: 0x3c3f3e, r: 0.7 },
    blattstiel: { c: 0x56783a, r: 0.7 },
    kaktus: { c: 0x4f7a4c, r: 0.75, zwei: true },
    lavendelblau: matt(0x6f69a8),
    strohblumegelb: matt(0xd9a93a),
    strohblumerosa: matt(0xc9838a),
    strohblumeweiss: matt(0xefe6d2),
    strohblumerost: matt(0xa8542e),
    strohblumegelb2: { c: 0xe2b84a, r: 0.95, zwei: true },
    strohblumerosa2: { c: 0xd79aa0, r: 0.95, zwei: true },
    strohblumeweiss2: { c: 0xf3ecdc, r: 0.95, zwei: true },
    strohblumerost2: { c: 0xb8663c, r: 0.95, zwei: true },
    bluetenweiss: { c: 0xf6f3ea, r: 0.85, zwei: true },
    kornblume: { c: 0x4a66b8, r: 0.85, zwei: true },
    blueterosaz: { c: 0xd97fa2, r: 0.85, zwei: true },
    leinenrostz: { c: 0xa8593a, r: 0.95, zwei: true },
    leinensenfz: { c: 0xc9983f, r: 0.95, zwei: true },
    leinensenf1: { c: 0xc9983f, r: 0.95 },
    stoffblauz: { c: 0x557190, r: 0.95, zwei: true },
    stoffgruenz: { c: 0x7f8f70, r: 0.95, zwei: true },
    // what glows through: paper, a cloth shade (their light picture: gg_dinge_innen_bild.js)
    reispapier: { c: 0xf4eee0, glow: 0xffcf96, bildglut: 'reispapier' },
    schirmstoff: { c: 0xe9dcc2, glow: 0xffc486, bildglut: 'schirmstoff' },
  };
  // the new kinds of stuff under names of their own ('i_…'): other files of things add theirs to the same table
  const DEIN = new Set(Object.keys(STOFF));
  const EIG = Object.fromEntries(Object.entries(STOFF).map(([k, v]) => ['i_' + k, v]));
  const bau =
    f =>
    (K, par, ...x) => {
      f(K, par, ...x);
      for (const p of K.P) if (DEIN.has(p.m)) p.m = 'i_' + p.m;
    };
  // … and so are the builders
  const alle = Object.assign({}, a.BAU, b.BAU, c.BAU),
    BAU = Object.fromEntries(Object.entries(alle).map(([k, f]) => ['i_' + k, bau(f)])),
    DINGE = []
      .concat(a.DINGE, b.DINGE, c.DINGE)
      .map(d => (alle[d.bau] ? Object.assign({}, d, { bau: 'i_' + d.bau }) : d));
  return { STOFF: EIG, DINGE, BAU };
};
