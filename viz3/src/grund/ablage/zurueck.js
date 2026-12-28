// ===================== planer: the garden somebody came from (ZURUECK) =====================
// Falko starts the planner out of the main menu of his own garden: …/planer/?von=ratscher (docs/planer/von-falko.md, F1 and F4). From then on this browser knows: his garden is the
// first card of „Meine Gärten“ – one of his gardens as the others are, only that it lives at the main address –, and the menu of the 3D garden has a line that leads back. Whoever got
// only the planner never reads a word of it. The word leaves the address at once, so that no copied link and no bookmark takes it along.
//   ZURUECK.gemerkt()      came from there, once?       ZURUECK.merke()   reads the address of this page (done once by itself)
//   ZURUECK.lies(suche)    pure: '?von=ratscher&g=1' → { von: true, rest: '?g=1' }
//   ZURUECK.garten()       its card: { name, text, bild (at the main address, not a copy), ziel } or null
import { T } from '../grund_text.js';
export const ZURUECK = (() => {
  const NAME = 'gp-von',
    WERT = 'ratscher',
    HAUPT = '../'; // the main address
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
      localStorage.setItem(NAME, WERT);
    } catch (e) {}
    try {
      history.replaceState(history.state, '', location.pathname + rest + location.hash);
    } catch (e) {}
  }
  function gemerkt() {
    try {
      return hier || localStorage.getItem(NAME) === WERT;
    } catch (e) {
      return hier;
    }
  }
  const garten = () =>
    gemerkt()
      ? { name: 'Ratscher', text: T('Falkos Garten'), bild: HAUPT + 'modus/garten.jpg', ziel: HAUPT + '?modus=garten' }
      : null;
  if (typeof window !== 'undefined' && window.location) {
    merke();
    // the menu of the 3D garden has the line, hidden (planer/naht_pruefer.py)
    for (const a of document.querySelectorAll('[data-gp-zurueck]')) a.hidden = !gemerkt();
  }
  return { lies, merke, gemerkt, garten };
})();
