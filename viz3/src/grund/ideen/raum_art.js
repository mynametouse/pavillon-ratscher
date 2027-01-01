// ===================== planer: what a thing is like where the picture does not show it (RAUMART, pure) =====================
// A picture shows the front of a grill; that it goes 60 cm back, that a bench is open behind and a pot round, is what everybody knows of such things. By concept (id_worte.js):
//   RAUMART.von(concept) → { hinten, tief } for RAUMKOERPER.koerper; hinten 'selbst': the body's own form decides      RAUMART.zuerst(concept, group) → is exactly this thing what one wants
//     first? Not for what grows (the library's plants have seasons and grow with the years) and not for what lies in the ground (paving is laid as long and as wide as one likes)
export const RAUMART = (() => {
  const L = s => new Set(s.split(' ')),
    // one looks through it, or into it
    OFFEN = L('pergola gewaechshaus altglas orangerie rosenbogen gartentor rankgitter sichtschutz holzzaun flechtzaun lounge paletten esstisch bistro picknicktisch bank baumbank haengematte haengesessel schaukel liege holzsessel schirm segel spielturm trampolin windspiel ampel lichterkette wimpel dusche bruecke'), // prettier-ignore
    // the same from behind as from the front
    GEDREHT = L('pavillon gartenhaus sauna badezuber teehaus wagen jurte brunnen kuebel hochbeet fass laterne kerze leuchtkugel wegleuchte vogelbad vogelhaus feuerschale feuerstelle pizzaofen kamin grill aussenkueche miniteich spielhaus tipi bienen huehner baumhaus insektenhotel holzlager blumenkasten sandkasten pool kino'), // prettier-ignore
    // closed and plain behind
    FIGUR = L('skulptur zwerg tier findling strandkorb kissen'),
    // how far back a thing with a flat front goes, in its own widths
    TIEF = { aussenkueche: 0.34, kamin: 0.55, pizzaofen: 0.95, holzlager: 0.34, insektenhotel: 0.36, bienen: 0.95, huehner: 0.65, spielhaus: 0.9, gartenhaus: 0.85, sauna: 1.1, teehaus: 0.95, pavillon: 1, wagen: 0.5, badezuber: 1, baumhaus: 0.9, vogelhaus: 0.9, blumenkasten: 0.28, sandkasten: 0.95, hochbeet: 0.55, kino: 0.08, laterne: 1, kuebel: 1, fass: 1, kerze: 1, wegleuchte: 1 }; // prettier-ignore
  const von = c => ({ hinten: OFFEN.has(c) ? 'offen' : GEDREHT.has(c) ? 'gedreht' : FIGUR.has(c) ? 'figur' : 'selbst', tief: TIEF[c] || 0.6 }); // prettier-ignore
  const NICHT = L('pflanze boden stil zeit stoff'),
    // (what is built of ground, water or a row of plants, and what the planner itself draws just as it is in the picture)
    AUCH = L('altglas teich bachlauf pool gemuesebeet staudenbeet graeser schattenbeet steingarten blumenwiese obst beeren hecke steinmauer mensch drinnen plan text stadt landschaft'); // prettier-ignore
  const zuerst = (c, g) => !NICHT.has(g) && !AUCH.has(c);
  return { von, zuerst };
})();
