// ===================== entwurf 14: every sentence, whole, with places for its numbers (ENTWORTE, pure) =====================
// A second language translates whole sentences, not pieces. So whatever the engine says goes through here as a fixed text with { places }:
//   ENTWORTE.T('Hier scheint im Mai rund {h} Stunden die Sonne.', { h: 9 })       numbers are written the German way
//   ENTWORTE.sprache(T)       another translator with the same call (the planner: grund/grund_text.js T); without an argument German again. Before a garden is drawn: a design carries its sentences
// Names of areas, ideas, questions and answers stay German in the design; who shows them translates them.
export const ENTWORTE = (() => {
  const zahl = v => (typeof v === 'number' ? v.toLocaleString('de-DE', { maximumFractionDigits: 1 }) : String(v)),
    deutsch = (satz, werte) => (werte ? satz.replace(/\{(\w+)\}/g, (ganz, k) => (werte[k] === undefined ? ganz : zahl(werte[k]))) : satz); // prettier-ignore
  let wandle = deutsch;
  return { T: (satz, werte) => wandle(satz, werte), sprache: f => (wandle = f || deutsch) };
})();
