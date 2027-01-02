// planer: the first page (…/planer/): „Meine Gärten“ (src/grund/ablage/gaerten.js) – a new property (neu.html), one of the gardens of this browser or an example, in 3D
// (garten.html?g=<id>). A garden is put on the shelf before the page changes: garten.html reads it from there.
import { ABLAGE } from '../src/grund/ablage/ablage.js';
import { PROGRAMMEVOR } from './programme_vor.js';
import { GAERTEN } from '../src/grund/ablage/gaerten.js';
import { RAUM } from '../src/grund/ablage/raum.js';
import { T } from '../src/grund/grund_text.js';
import { FILM } from './film.js';
document.title = (window.PLANER_NAME ? window.PLANER_NAME + ': ' : '') + T('Gartenplaner für dein Grundstück');
// (a website with accounts: its module keeps this shelf and the account alike, planer/konto/konto.js)
window.PLANER_ABLAGE = ABLAGE;
const g = GAERTEN.baue(document.body, {
  // (window.PLANER_FILM: a site without the file says false, a test brings its own)
  film: window.PLANER_FILM === undefined ? FILM.da && FILM : window.PLANER_FILM,
  // (what was typed goes along behind the #: it stays in the browser)
  neu: ort => (location.href = 'neu.html' + (ort ? '#suche=' + encodeURIComponent(ort) : '')),
  aendere: (id, was) => (location.href = `neu.html?${was}=${encodeURIComponent(id)}`),
  async oeffne(paket) {
    const r = await ABLAGE.schreib(paket);
    if (!r.ok) return g.melde(r.text);
    location.href = 'garten.html?g=' + encodeURIComponent(r.id || paket.id);
  },
});
// the small store is shared by all pages of this address: rooms of gardens that are safe on the shelf go
RAUM.raeum();
// (whichever garden is opened next: what it has to be drawn with is made meanwhile)
PROGRAMMEVOR.bald();
