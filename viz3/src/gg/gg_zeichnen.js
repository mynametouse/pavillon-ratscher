// ===================== natur-wege 4: free forms drawn by hand and changed by their points (GGZEICHNEN) =====================
// Falko, 22.12.2026: „die Kieswege sollen rund sein können … also Rundungen sollen integriert werden, beziehungsweise sich ergeben, auch beim Ziehen der
// Wege“. Every type with frei: 'linie' | 'flaeche' (gb_mehr_formen.js) is drawn here – nothing to register: arming it (a card of the library, GBAU.arm,
// GG.arm) starts the tool, in the plan and in the Vogelblick:
//   · mouse held down: the line follows and calms itself; let go, and it stands there – one step of „Rückgängig“. A closed form closes by itself.
//   · or click by click: every click a point, double click or Eingabe ends, Rücktaste takes the last one back, Esc gives up.
//   · afterwards, while it is chosen: its points are handles. Drag one; drag the small dot between two of them (or the line itself): a new point;
//     Entf takes the chosen one out; Alt + click makes a corner sharp or round; the two squares at the band change its width.
// For other modules:
//   GGZEICHNEN.starte(typ, o, { f })   arms the type with these options (o.belag, o.rand, …; f.b: its width) → true
//   GGZEICHNEN.fuer(id)            the free form of a planned thing: { it, T, f, zu, b, lang, punkte: [[x, y, s?] …] in site metres }, or null
//   GGZEICHNEN.setze(id, punkte, { b, name })   its line anew through these site points (its box and place follow), one step → true
//   GGZEICHNEN.neu(typ, punkte, o, { b })  a new thing along site points (without the mouse) → id
//   GGZEICHNEN.ruhiger(id) · .geschwungener(id)
//   GGZEICHNEN.fuehrt              true while the tool has the pointer (a free type is armed, a stroke or a point is under way)
//   GGZEICHNEN.faengt(e)           will this press be its own (gg/gg_griff.js asks before it takes a thing)
//   GGZEICHNEN.S                   its state (tests)
export const GGZEICHNEN = (() => {
  const S = { an: false };
  return {
    S,
    get fuehrt() {
      return false;
    },
    faengt: () => false,
    starte: () => false,
    fuer: () => null,
  };
})();
window.GGZEICHNEN = GGZEICHNEN;
