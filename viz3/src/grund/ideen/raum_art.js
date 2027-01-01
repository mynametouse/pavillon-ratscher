// ===================== planer: what a thing is like where the picture does not show it (RAUMART, pure) =====================
// A picture shows the front of a grill; that it goes 60 cm back, that a bench is open behind and a pot round, is what everybody knows of such things. By concept (id_worte.js):
//   RAUMART.von(concept) → { hinten, form, tief } for RAUMKOERPER.koerper; hinten 'selbst': the body's own form decides      RAUMART.zuerst(concept, group) → is exactly this thing what one wants
//     first? Not for what grows (the library's plants have seasons and grow with the years) and not for what lies in the ground (paving is laid as long and as wide as one likes)
//   RAUMART.bau(concept)                       is it a building: a house, a hut, a greenhouse, a pavilion? One photograph shows two walls of it at most; a body out of that is its front, bulged
//   RAUMART.istBau([[concept, group, how likely] …])   … when nobody has said what it is: the likeliest is one, or one is nearly as likely
//   RAUMART.passt(concept, group, [w, h, d])   can a thing of these measures be one? Gravel does not stand there as high as broad, and where only one can sit is no bench
//   RAUMART.name(concepts, mass)               the first of [[concept, group, how likely] …] that can be one; '' when none of them is likely enough
export const RAUMART = (() => {
  const { max } = Math;
  const L = s => new Set(s.split(' ')),
    // one looks through it, or into it
    OFFEN = L('pergola pavillon altglas rosenbogen gartentor rankgitter sichtschutz holzzaun flechtzaun lounge paletten esstisch bistro picknicktisch bank baumbank haengematte haengesessel schaukel liege holzsessel schirm segel spielturm trampolin windspiel ampel lichterkette wimpel dusche bruecke'), // prettier-ignore
    // closed, and from behind as from the front (round, with walls and corners, or as deep as such things are: its own form decides, raum_koerper.js)
    GEDREHT = L('gewaechshaus orangerie gartenhaus sauna badezuber teehaus wagen jurte brunnen kuebel hochbeet fass kerze leuchtkugel wegleuchte vogelbad vogelhaus feuerschale feuerstelle grill aussenkueche miniteich spielhaus tipi bienen huehner baumhaus insektenhotel holzlager blumenkasten sandkasten pool kino'), // prettier-ignore
    // closed and plain behind
    FIGUR = L('skulptur zwerg tier findling strandkorb kissen'),
    // plain behind as well, whatever burns in front
    OFEN = L('pizzaofen kamin'),
    // what such things mostly are
    RUND = L('brunnen kuebel fass vogelbad feuerschale badezuber jurte tipi leuchtkugel kerze wegleuchte tier'),
    ECKIG = L('gewaechshaus orangerie gartenhaus sauna teehaus wagen hochbeet vogelhaus grill aussenkueche spielhaus bienen huehner insektenhotel holzlager blumenkasten sandkasten baumhaus'), // prettier-ignore
    // how far back a thing with a flat front goes, in its own widths
    TIEF = { aussenkueche: 0.34, kamin: 0.55, pizzaofen: 0.75, holzlager: 0.34, insektenhotel: 0.36, bienen: 0.95, huehner: 0.65, spielhaus: 0.9, gartenhaus: 0.85, gewaechshaus: 0.8, orangerie: 0.6, sauna: 1.1, teehaus: 0.95, pavillon: 1, wagen: 0.5, badezuber: 1, baumhaus: 0.9, vogelhaus: 0.9, blumenkasten: 0.28, sandkasten: 0.95, hochbeet: 0.55, kino: 0.08, laterne: 1, kuebel: 1, fass: 1, kerze: 1, wegleuchte: 1 }; // prettier-ignore
  const von = c => ({
    hinten: OFFEN.has(c) ? 'offen' : GEDREHT.has(c) ? 'gedreht' : FIGUR.has(c) ? 'figur' : OFEN.has(c) ? 'ofen' : 'selbst', // prettier-ignore
    form: RUND.has(c) ? 'rund' : ECKIG.has(c) ? 'eckig' : '',
    tief: TIEF[c] || 0.6,
  });
  const NICHT = L('pflanze boden stil zeit stoff'),
    // (what is built of ground, water or a row of plants, and what the planner itself draws just as it is in the picture)
    AUCH = L('altglas teich bachlauf pool gemuesebeet staudenbeet graeser schattenbeet steingarten blumenwiese obst beeren hecke steinmauer mensch drinnen plan text stadt landschaft'); // prettier-ignore
  const zuerst = (c, g) => !NICHT.has(g) && !AUCH.has(c);
  const BAU = L('gewaechshaus altglas orangerie gartenhaus sauna teehaus wagen jurte baumhaus spielhaus huehner pavillon pergola'), // prettier-ignore
    bau = c => BAU.has(c),
    istBau = Q => !!Q.length && Q.some(([c, , v]) => BAU.has(c) && v > 0.25 && v >= 0.7 * Q[0][2]);
  // its longer side on the ground in its own heights, from … to
  const BREIT = { bank: [1.25, 9], liege: [1.35, 9], lounge: [1.2, 9], paletten: [1, 9], picknicktisch: [1.2, 9], esstisch: [0.9, 9], baumbank: [1.3, 9], stammbank: [1.1, 9], holzsessel: [0, 1.32], haengesessel: [0, 1.1], strandkorb: [0, 1.3], laterne: [0, 1.2], kerze: [0, 1.6], fackel: [0, 0.5], wegleuchte: [0, 1], schirm: [0.5, 2.2], kino: [0.9, 9], holzlager: [0.5, 9], kuebel: [0.2, 2.5], fass: [0.4, 1.4], vogelhaus: [0.3, 2], haengematte: [1.2, 9], kamin: [0.2, 2.6], blumenkasten: [1.2, 12], hochbeet: [0.7, 9] }; // prettier-ignore
  function passt(c, g, [w, h, d]) {
    const l = max(w, d) / (h || 1);
    if (g === 'boden') return l > 2.6;
    return !BREIT[c] || (l >= BREIT[c][0] && l <= BREIT[c][1]);
  }
  // (somewhere to sit: the small model takes an armchair for a bench as often as not. How broad it is knows that better)
  const SITZ = L('bank liege lounge holzsessel schaukel strandkorb haengesessel stammbank'),
    ALLEIN = ['strandkorb', 'haengesessel', 'schaukel'];
  function name(Q, mass) {
    const K = Q.filter(([c, , v]) => c !== 'ding' && v > 0.08),
      wie = c => (K.find(e => e[0] === c) || [0, 0, 0])[2],
      kann = ([, , v]) => v > 0.3 * K[0][2],
      da = K.find(e => kann(e) && passt(e[0], e[1], mass)),
      // (the likeliest that fits, or that is a seat of any kind)
      vorn = K.find(e => kann(e) && (e === da || SITZ.has(e[0]))),
      l = max(mass[0], mass[2]) / (mass[1] || 1);
    if (!K.length) return '';
    if (vorn && SITZ.has(vorn[0]) && l > 0.45 && l <= BREIT.holzsessel[1]) {
      const sessel = max(...['holzsessel', 'bank', 'liege', 'lounge'].map(wie)),
        a = ALLEIN.reduce((p, c) => (wie(c) > wie(p) ? c : p));
      return wie(a) > 1.15 * sessel ? a : 'holzsessel';
    }
    return da ? da[0] : K[0][1] === 'boden' ? '' : K[0][0];
  }
  return { von, zuerst, bau, istBau, passt, name };
})();
