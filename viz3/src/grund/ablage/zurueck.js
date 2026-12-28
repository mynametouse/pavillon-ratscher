// ===================== planer: the way back to the garden somebody came from (ZURUECK) =====================
// Falko starts the planner out of the main menu of his own garden: …/planer/?von=ratscher (docs/planer/von-falko.md, F1). As long as this tab lives, the first page and the
// menu of the 3D garden then offer the way back. Whoever got only the planner never reads a word of it: the note stays in this tab (sessionStorage) and leaves the address at
// once, so that no copied link and no bookmark takes it along.
//   ZURUECK.gemerkt()      came from there?       ZURUECK.merke()   reads the address of this page (done once by itself)
//   ZURUECK.lies(suche)    pure: '?von=ratscher&g=1' → { von: true, rest: '?g=1' }
//   ZURUECK.weg()          the link for the first page, or null
import { T } from '../grund_text.js';
export const ZURUECK = (() => {
  const NAME = 'gp-von',
    WERT = 'ratscher',
    ZIEL = '../';
  let hier = false; // (a browser that keeps nothing: at least on this page)
  function lies(suche) {
    const teile = String(suche || '')
        .replace(/^\?/, '')
        .split('&')
        .filter(Boolean),
      rest = teile.filter(t => !/^von=/.test(t));
    return { von: teile.includes('von=' + WERT), rest: rest.length ? '?' + rest.join('&') : '' };
  }
  function merke() {
    const { von, rest } = lies(location.search);
    if (!von) return;
    hier = true;
    try {
      sessionStorage.setItem(NAME, WERT);
    } catch (e) {}
    try {
      history.replaceState(history.state, '', location.pathname + rest + location.hash);
    } catch (e) {}
  }
  function gemerkt() {
    try {
      return hier || sessionStorage.getItem(NAME) === WERT;
    } catch (e) {
      return hier;
    }
  }
  function weg() {
    if (!gemerkt()) return null;
    const a = document.createElement('a');
    a.className = 'gp-zurueck';
    a.href = ZIEL;
    a.textContent = T('Zurück zu Falkos Garten'); // (its arrow: gaerten_stil.js)
    return a;
  }
  if (typeof window !== 'undefined' && window.location) {
    merke();
    // the menu of the 3D garden has the line, hidden (planer/naht_pruefer.py)
    for (const a of document.querySelectorAll('[data-gp-zurueck]')) a.hidden = !gemerkt();
  }
  return { lies, merke, gemerkt, weg };
})();
