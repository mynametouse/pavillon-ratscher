// planer: before the program of the 3D garden starts (…/planer/garten.html): reads the packet of the property and puts it where the program finds it.
//   ?beispiel=eben|hang|l-form   one of the invented ones (beispiele/)          ?g=<id>   a garden kept in this browser          &zeig=<entry>   of „Was alles geht“ (alles.html)
// Then window.GRUNDSTUECK = the packet, window.SITE = what the program calls the site, and the program (window.PLANER_PROGRAMM) follows.
import { GRUND } from '../src/grund/grund_schema.js';
import { ortVon } from '../src/grund/grund_ort.js';
import { FRISCH } from '../src/grund/daten/frisch.js';
import { DACHFARBE } from '../src/grund/welt/dachfarbe.js';
import { ABLAGE } from '../src/grund/ablage/ablage.js';
import { AENDERN } from '../src/grund/ablage/aendern_rein.js';
import { RAUM } from '../src/grund/ablage/raum.js';
import { RISS } from '../src/grund/ablage/ablage_riss.js';
import { RISSPLAN } from '../src/grund/ablage/riss_plan.js';
import { ersterBlick } from '../src/grund/pruefer/erster_blick.js';
import { punkteVon, seiteVonOben } from '../src/grund/pruefer/blick_von_oben.js';
import { GPFENSTER } from '../src/grund/ablage/gaerten_fenster.js';
import { TEILFENSTER } from '../src/grund/ablage/teilen_fenster.js';
import { TEILEN } from '../src/grund/ablage/teilen.js';
import { LADEWAHL } from './laden_wahl.js';
import { SCHAU } from './schau.js';
import { T } from '../src/grund/grund_text.js';
import { VOLLBILD } from '../src/grund/vollbild/vollbild.js';
const Q = new URLSearchParams(location.search);
// (an iPhone turned on its side puts Safari's bars away by itself from now on, also while the garden loads; the program takes the same VOLLBILD over)
VOLLBILD.bereit();
// (a website with accounts: its module keeps this shelf and the account alike, planer/konto/konto.js)
window.PLANER_ABLAGE = ABLAGE;
// Ways out of the garden. On a phone the page one goes to takes its place in the history: Safari would keep the garden for „back“, more than a gigabyte of it, in the same memory the next
// garden opens in – and close the page (1.1.2027, in Apple's simulator). Everywhere else „back“ leads into the garden, as it always did
const klein = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches,
  geh = (window.PLANER_GEH = wohin => location[klein ? 'replace' : 'assign'](wohin));
if (klein)
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]'),
      u = a && !a.target && !a.hasAttribute('download') && new URL(a.href, location.href);
    if (!u || e.defaultPrevented || e.button || u.origin !== location.origin || u.pathname === location.pathname)
      return;
    e.preventDefault();
    geh(u.href);
  });
// No garden to show: a window says why and leads on. (The program's own line, #loading, lies behind the picture, and what would bring it to the front, boot/laden_bild.js, is part of
// the program that did not come.) Should the garden come after all, the window goes by itself
const fehler = (titel, satz, mehr) => Object.assign(Error(titel), { titel, satz, ...mehr });
let halt = null;
function halte({ titel, satz, message, konto, nochmal = !titel }) {
  if (halt || window.PAV_LOADED) return;
  const { E, knopf } = GPFENSTER,
    KO = konto && window.PLANER_KONTO,
    anmelden = KO && !KO.mail && knopf(T('Anmelden'), { tu: 'anmelden', pri: true, onclick: () => (window.addEventListener('gp-konto', () => KO.mail && location.reload()), KO.oeffne('an')) }), // prettier-ignore
    zurueck = () => geh('./'),
    unten = document.querySelector('#ladebild .lb-unten');
  if (unten) unten.hidden = true;
  halt = GPFENSTER.auf().fenster(
    titel || T('Der Garten konnte nicht geladen werden'),
    E('p', {}, satz || T('Lade die Seite noch einmal. Bleibt es dabei, hilft oft ein anderer Browser.')),
    anmelden && E('p', { style: 'margin-top:10px' }, T('Oder melde dich an, dann kommt er aus deinem Konto.')),
    !titel && E('p', { class: 'gp-klein' }, message),
    E(
      'div',
      { class: 'gp-tasten' },
      knopf(T('Meine Gärten'), { tu: 'gaerten', pri: !nochmal && !anmelden, onclick: zurueck }),
      anmelden,
      nochmal && knopf(T('Neu laden'), { tu: 'neu', pri: true, onclick: () => location.reload() })
    )
  );
  halt.addEventListener('close', () => window.PAV_LOADED || zurueck());
  halt.querySelector('.pri').focus();
}
window.PAV_T0 = performance.now();
// (how long it took, for the performance test: naht.py render/perf.js)
const uhr = setInterval(() => {
  if (!window.PAV_LOADED) return;
  window.PLANER_LADEZEIT = performance.now();
  clearInterval(uhr);
  if (halt) halt.close();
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
  // (no 3D picture, or it was lost while loading: boot/ohne_3d.js says so in the page, with this way back)
  if (window.PAV_LOADED || window.PAV_OHNE3D || /ResizeObserver|^Script error/i.test(e.message || '')) return;
  halte({ message: String(e.message || '').replace(/^Uncaught\s*/, '') });
});
window.PAV_ZURUECK = { href: './', text: T('Meine Gärten') };
let aendern = '';
// a garden of the shelf (src/grund/ablage/): what was planned in it lies in a room of its own in the small store, gp-<id>-…
async function vomRegal(id) {
  // (with an account another device may have a newer one: it comes first)
  if (window.PLANER_VORHER) await window.PLANER_VORHER(id).catch(() => 0);
  const p = await ABLAGE.lies(id);
  if (!p)
    throw fehler(
      T('Dieser Garten liegt nicht in diesem Browser'),
      T('Ein Garten bleibt in dem Browser, in dem er geplant wurde. Zum Weitergeben gibt es dort im Menü „Garten teilen“: Dieser Link öffnet ihn überall.'), // prettier-ignore
      { konto: true }
    );
  window.PAV_RAUM = 'gp-' + id;
  let r = RAUM.vor(p);
  if (r.grund === 'voll') {
    await RAUM.raeum(id);
    r = RAUM.vor(p);
  }
  // (a garden somebody sent, opened for the first time: one sees it at once, no welcome stands before it – GGTEILEN.gast, src/grund/ersatz/gg/gg_teilen.js; who comes from
  // „Was alles geht“ is shown one thing: src/grund/pruefer/alles_3d.js)
  window.PLANER_GAST = Q.has('zeig') || (r.neu && RISSPLAN.ausPlan(p.entwurf.lager).length > 0);
  // „Teilen“ (src/grund/ersatz/gg/gg_teilen.js, world/siteplan.js): the garden as it is at that moment
  window.PLANER_TEILEN = () => TEILFENSTER.zeig({ ...p, entwurf: RAUM.nach(id) || p.entwurf });
  // … is it a plot out of the map, or one of the invented ones?
  window.PLANER_EIGEN = !(p.quellen || []).some(q => /erfunden/.test(q.von || ''));
  // … and its link without a window (the product test: somebody sends his garden along with a message, planer/erprobung/mitmachen.js)
  window.PLANER_GARTENLINK = () => TEILEN.alsLink({ ...p, entwurf: RAUM.nach(id) || p.entwurf }).link;
  for (const a of document.querySelectorAll('[data-gp-teilen]')) {
    a.hidden = false; // (the line of the menu: naht_pruefer.py)
    a.addEventListener('click', e => (e.preventDefault(), window.PLANER_TEILEN()));
  }
  // „Grundstück ändern“: its border and what stands there, on the map once more (start.js). An invented one is on no map
  aendern = GRUND.erfunden(p) ? '' : 'neu.html?g=' + encodeURIComponent(id);
  for (const a of document.querySelectorAll('[data-gp-aendern]')) if (aendern) Object.assign(a, { hidden: false, href: aendern }); // prettier-ignore
  // … and goes back onto the shelf a few seconds after something was planned (window.PLANER_GESICHERT: what lies there now), and when the page is left – should that
  // come too late, the room is still there and the newer of the two holds (RAUM.vor)
  let stand = p.entwurf ? p.entwurf.stand : 0,
    fort = false;
  const sichere = async () => {
    if (fort) return;
    // (PLANER_WECHSEL: the garden is about to be opened anew with what was planned on another device, konto/konto.js)
    const e = window.PAV_LOADED && !window.PLANER_WECHSEL && RAUM.nach(id);
    if (!e || e.stand === stand) return;
    const alt = stand;
    stand = e.stand;
    // (only the plan is from here: name, border and trees may have been changed in another window since this one was opened. It counts the trees of this one: AENDERN tells it the numbers they have now)
    const p1 = (await ABLAGE.lies(id).catch(() => null)) || p;
    if (window.PLANER_WECHSEL) return;
    if ((await ABLAGE.schreib(AENDERN.fertig({ ...p, entwurf: e }, p1))).ok) window.PLANER_GESICHERT = stand;
    else if (stand === e.stand) stand = alt; // (once more at the next look)
  };
  setInterval(sichere, 3000);
  // Left: nobody begins anything with the database now. Safari keeps the page as it is for „back“, with what it has begun still open, and the next page waits for it for ever – „Meine
  // Gärten“ stayed white on an iPhone after the first garden (iOS 26, in the simulator, 1.1.2027; tools/handy/probe_idb.py). The room gets its mark, which needs no waiting; the first
  // page brings what is in it onto the shelf (RAUM.heim)
  addEventListener('pagehide', () => {
    fort = true;
    if (window.PAV_LOADED && !window.PLANER_WECHSEL) RAUM.nach(id);
  });
  addEventListener('pageshow', e => e.persisted && ((fort = false), sichere()));
  // … only out of sight, another app or another tab: a blink later, where a page that is being left does not come any more
  document.addEventListener('visibilitychange', () => document.hidden && setTimeout(sichere, 250));
  return p;
}
async function beispiel(b) {
  const r = await fetch(`beispiele/${b.replace(/[^a-z-]/g, '')}.json`);
  if (r.status === 404)
    throw fehler(T('Dieses Beispiel gibt es nicht'), T('Alle Beispiele stehen bei „Meine Gärten“.'));
  if (!r.ok) throw Error('HTTP ' + r.status);
  window.PAV_RAUM = 'gp-beispiel-' + b.replace(/[^a-z-]/g, '');
  return r.text();
}
// the welcome of the first garden is enough: the others do not greet again (gg/gg_neu.js keeps that per garden, this name for all of them)
function einmalWillkommen() {
  const alle = 'gp-willkommen',
    k = window.PAV_RAUM + '-gg-neu-v1',
    trag = (von, nach, neu) => {
      try {
        const w = localStorage.getItem(von);
        if (w && (neu || !localStorage.getItem(nach))) localStorage.setItem(nach, w);
      } catch (e) {} // (a store that is full or closed: the garden opens all the same and greets once more)
    };
  trag(alle, k);
  addEventListener('pagehide', () => trag(k, alle, true));
}
// what one looks at until the garden stands there: the plan of one's plot (the sentence and the bar lie below it), over it the show (schau.js) – and, the first time, beside it what one could
// begin with (laden_wahl.js)
function riss(p) {
  const el = document.getElementById('ladebild');
  if (!el) return;
  const wahl = LADEWAHL.auf(el, p),
    i = new Image(),
    // (asked again when a phone is turned meanwhile)
    lege = () => {
      const F = SCHAU.frei(el, wahl),
        { l, r, o, u } = F || { l: wahl.links, r: 0, o: 0, u: 130 + wahl.unten };
      i.style.top = o + 'px';
      i.src = RISS.bild(RISS.svg(p, { b: Math.max(320, el.clientWidth), h: Math.max(180, el.clientHeight - o - u), links: l, rechts: r })); // prettier-ignore
      return F;
    },
    F = lege();
  i.alt = '';
  el.prepend(i);
  if (F)
    try {
      SCHAU.auf(el, p, F, lege);
    } catch (e) {
      console.warn('no show while loading:', e); // (then the plan)
      el.classList.remove('mit-schau', 'ls-hand', 'ls-quer');
    }
}
const id = Q.get('g');
(id ? vomRegal(id) : beispiel(Q.get('beispiel') || 'eben'))
  .then(t => {
    const r = GRUND.lies(t);
    if (!r.paket) throw fehler(T('Dieser Garten lässt sich nicht öffnen'), r.fehler.join(' '));
    document.title = r.paket.name;
    const n = document.getElementById('gp-name');
    if (n) n.textContent = r.paket.name;
    riss(r.paket);
    einmalWillkommen();
    // the program is on its way while the true roofs are asked for (they may be shown but not kept: what is on the shelf stays as it is)
    document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: window.PLANER_PROGRAMM })); // prettier-ignore
    // … and the photo of the land round it, once: the houses are built in the colours of its roofs, then it becomes the ground (welt/dachfarbe.js, welt/luftboden.js)
    window.GP_UMLAND = DACHFARBE.hole(r.paket);
    SCHAU.foto(window.GP_UMLAND);
    return Promise.all([
      FRISCH.hole(r.paket, { foto: window.GP_UMLAND }), // (the photo is a witness too: is there a slope at all?)
      Promise.race([window.GP_UMLAND, new Promise(ja => setTimeout(ja, 5000, null))]),
    ]).then(([p, foto]) => DACHFARBE.lege(p, foto));
  })
  .then(async p => {
    // (which functions this visitor has, src/grund/funktionen.js: asked when the page began, long since answered)
    await Promise.race([window.SEITE_ICH, new Promise(ja => setTimeout(ja, 4000))]);
    return p;
  })
  .then(p => {
    window.GRUNDSTUECK = p;
    window.SITE = ortVon(p);
    if (aendern) window.SITE.aendern = aendern; // (said in the shelf „Bestand“ too: gg/gg_bibliothek.js)
    window.SITE.start = ersterBlick(p, window.SITE);
    // … and who looks from above: from the side that shows the most of the garden, all of it in the picture (naht_pruefer.py: gg_ansicht_rein.js, on a phone gb_modus.js)
    window.SITE.punkte = punkteVon(p);
    window.SITE.seite = seiteVonOben(p, innerWidth < 720 ? { W: innerWidth, H: innerHeight, rand: { t: 112, b: 76 }, el: 50, gross: 0.6 } : undefined); // prettier-ignore
    const s = document.createElement('script');
    s.type = 'module';
    s.src = window.PLANER_PROGRAMM;
    s.onerror = () => halte({ message: T('Das Programm ist nicht angekommen.') });
    document.body.append(s);
  })
  .catch(halte);
