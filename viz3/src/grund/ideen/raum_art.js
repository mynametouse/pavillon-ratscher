// ===================== planer: what a thing is like where the picture does not show it (RAUMART, pure) =====================
// A picture shows the front of a grill; that it goes 60 cm back, that a bench is open behind and a pot round, is what everybody knows of such things. By concept (id_worte.js):
//   RAUMART.von(concept) → { hinten, form, tief } for RAUMKOERPER.koerper; hinten 'selbst': the body's own form decides      RAUMART.zuerst(concept, group) → is exactly this thing what one wants
//     first? Not for what grows (the library's plants have seasons and grow with the years) and not for what lies in the ground (paving is laid as long and as wide as one likes)
export const RAUMART = (() => {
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
  return { von, zuerst };
})();
