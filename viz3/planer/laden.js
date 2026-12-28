// planer: before the program of the 3D garden starts (…/planer/garten.html): reads the packet of the property and puts it where the program finds it.
//   ?beispiel=eben|hang|l-form   one of the invented ones (beispiele/)          ?g=<id>   a garden kept in this browser
// Then window.GRUNDSTUECK = the packet, window.SITE = what the program calls the site, and the program (window.PLANER_PROGRAMM) follows.
import { GRUND } from '../src/grund/grund_schema.js';
import { ortVon } from '../src/grund/grund_ort.js';
import { FRISCH } from '../src/grund/daten/frisch.js';
import { ABLAGE } from '../src/grund/ablage/ablage.js';
import { RAUM } from '../src/grund/ablage/raum.js';
import { RISS } from '../src/grund/ablage/ablage_riss.js';
import { ersterBlick } from '../src/grund/pruefer/erster_blick.js';
import { punkteVon, seiteVonOben } from '../src/grund/pruefer/blick_von_oben.js';
import { TEILFENSTER } from '../src/grund/ablage/teilen_fenster.js';
import { T } from '../src/grund/grund_text.js';
const Q = new URLSearchParams(location.search);
const zeige = s => {
  const l = document.getElementById('loading');
  if (!l) return;
  l.hidden = false;
  l.textContent = s;
};
window.PAV_T0 = performance.now();
// (how long it took, for the performance test: naht.py render/perf.js)
const uhr = setInterval(() => {
  if (!window.PAV_LOADED) return;
  window.PLANER_LADEZEIT = performance.now();
  clearInterval(uhr);
}, 100);
// the bar of the plain view („Modellansicht“, „Losgehen“) stays away until the garden mode is there – where that does not come (a phone), until a moment after the start
document.documentElement.classList.add('gp-laedt');
let offen = 0;
const vorhang = setInterval(() => {
  if (!document.body.dataset.gg && !(window.PAV_LOADED && ++offen > 30)) return;
  document.documentElement.classList.remove('gp-laedt');
  clearInterval(vorhang);
}, 200);
window.addEventListener('error', e => {
  if (window.PAV_LOADED || /ResizeObserver|^Script error/i.test(e.message || '')) return;
  zeige('Der Garten konnte nicht geladen werden (' + (e.message || 'Fehler') + ').');
});
// a garden of the shelf (src/grund/ablage/): what was planned in it lies in a room of its own in the small store, gp-<id>-…
async function vomRegal(id) {
  const p = await ABLAGE.lies(id);
  if (!p) throw Error(T('Diesen Garten gibt es in diesem Browser nicht.'));
  window.PAV_RAUM = 'gp-' + id;
  if (RAUM.vor(p).grund === 'voll') {
    await RAUM.raeum(id);
    RAUM.vor(p);
  }
  // „Teilen“ (src/grund/ersatz/gg/gg_teilen.js, world/siteplan.js): the garden as it is at that moment
  window.PLANER_TEILEN = () => TEILFENSTER.zeig({ ...p, entwurf: RAUM.nach(id) || p.entwurf });
  for (const a of document.querySelectorAll('[data-gp-teilen]')) {
    a.hidden = false; // (the line of the menu: naht_pruefer.py)
    a.addEventListener('click', e => (e.preventDefault(), window.PLANER_TEILEN()));
  }
  // … and goes back onto the shelf a few seconds after something was planned (window.PLANER_GESICHERT: what lies there now), and when the page is left – should that
  // come too late, the room is still there and the newer of the two holds (RAUM.vor)
  let stand = p.entwurf ? p.entwurf.stand : 0;
  const sichere = async () => {
    const e = window.PAV_LOADED && RAUM.nach(id);
    if (!e || e.stand === stand) return;
    const alt = stand;
    stand = e.stand;
    if ((await ABLAGE.schreib({ ...p, entwurf: e })).ok) window.PLANER_GESICHERT = stand;
    else if (stand === e.stand) stand = alt; // (once more at the next look)
  };
  setInterval(sichere, 3000);
  addEventListener('pagehide', sichere);
  document.addEventListener('visibilitychange', () => document.hidden && sichere());
  return p;
}
async function beispiel(b) {
  const r = await fetch(`beispiele/${b.replace(/[^a-z-]/g, '')}.json`);
  if (!r.ok) throw Error(T('Dieses Beispiel gibt es nicht.'));
  window.PAV_RAUM = 'gp-beispiel-' + b.replace(/[^a-z-]/g, '');
  return r.text();
}
// the welcome of the first garden is enough: the others do not greet again (gg/gg_neu.js keeps that per garden, this name for all of them)
function einmalWillkommen() {
  const alle = 'gp-willkommen',
    k = window.PAV_RAUM + '-gg-neu-v1';
  if (localStorage.getItem(alle) && !localStorage.getItem(k)) localStorage.setItem(k, localStorage.getItem(alle));
  addEventListener('pagehide', () => localStorage.getItem(k) && localStorage.setItem(alle, localStorage.getItem(k)));
}
// what one looks at until the garden stands there: its plan (the sentence and the bar lie below it)
function riss(p) {
  const el = document.getElementById('ladebild');
  if (!el) return;
  const i = new Image();
  i.alt = '';
  i.src = RISS.bild(RISS.svg(p, { b: Math.max(320, el.clientWidth), h: Math.max(180, el.clientHeight - 130) }));
  el.prepend(i);
}
const id = Q.get('g');
(id ? vomRegal(id) : beispiel(Q.get('beispiel') || 'eben'))
  .then(t => {
    const r = GRUND.lies(t);
    if (!r.paket) throw Error(r.fehler.join(' '));
    document.title = r.paket.name;
    const n = document.getElementById('gp-name');
    if (n) n.textContent = r.paket.name;
    riss(r.paket);
    einmalWillkommen();
    // the program is on its way while the true roofs are asked for (they may be shown but not kept: what is on the shelf stays as it is)
    document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: window.PLANER_PROGRAMM })); // prettier-ignore
    return FRISCH.hole(r.paket);
  })
  .then(p => {
    window.GRUNDSTUECK = p;
    window.SITE = ortVon(p);
    window.SITE.start = ersterBlick(p, window.SITE);
    // … and who looks from above: from the side that shows the most of the garden, all of it in the picture (naht_pruefer.py: gg_ansicht_rein.js, on a phone gb_modus.js)
    window.SITE.punkte = punkteVon(p);
    window.SITE.seite = seiteVonOben(p, innerWidth < 720 ? { W: innerWidth, H: innerHeight, rand: { t: 112, b: 76 }, el: 50, gross: 0.6 } : undefined); // prettier-ignore
    const s = document.createElement('script');
    s.type = 'module';
    s.src = window.PLANER_PROGRAMM;
    s.onerror = () => zeige(T('Das Programm konnte nicht geladen werden.'));
    document.body.append(s);
  })
  .catch(e => zeige(e.message));
