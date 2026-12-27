// planer: the steps after the border. start.js calls them with the panel, the map and the packet; whoever builds one of them puts it in here (the main thread joins the parts).
//   funde(el, karte, paket, { fertig(paket), zurueck() }) → { weg() }        step 3, „Das habe ich gefunden“ (docs/planer/AUFTRAEGE.md, package C with the data of B)
//   hinein(paket) → a sentence, if it did not work                           step 4, „Hineingehen“: onto the shelf (src/grund/ablage/), then the garden in 3D
// null: the step is not there yet, and the page says so.
import { ABLAGE } from '../src/grund/ablage/ablage.js';
async function hinein(paket) {
  const r = await ABLAGE.schreib(paket);
  if (!r.ok) return r.text;
  location.href = 'garten.html?g=' + encodeURIComponent(r.id || paket.id);
  return '';
}
export const WEITER = { funde: null, hinein };
