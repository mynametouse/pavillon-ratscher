// ===================== V60: the garden on the phone – how it gets there (GGHANDYLINK) =====================
// Falko, 30.12.2026, 0:54: „… eine vollständige Version, die fürs Handy geeignet ist, z. B. für iPhone 12 mini“. It is the same address; nobody types that on a phone. So one window on the
// laptop shows it as a code the phone's camera reads, and says how the page gets a place on the home screen and how a draft comes along. On the phone itself: the same without the code.
//   GGHANDYLINK.zeige()     from „Was ist neu?“ (gg/gg_neu.js), the search and a tip on the phone (gg/gg_einf.js)      .zu()  → true when it was open      .app()  started from the home screen?
import { $, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { GGFINGER } from './gg_finger.js';
export const GGHANDYLINK = (() => {
  const LIVE = 'https://mynametouse.github.io/pavillon-ratscher/',
    // LIVE as a code (qrcode 1.5.4, error correction M, made once: 33 × 33 fields)
    FELDER = 33,
    CODE =
      'M0 0h7v1h-7zM8 0h1v1h-1zM13 0h1v1h-1zM17 0h4v1h-4zM23 0h1v1h-1zM26 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM8 1h2v1h-2zM12 1h2v1h-2zM16 1h1v1h-1zM18 1h1v1h-1zM23 1h2v1h-2zM26 1h1v1h-1zM32 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM10 2h2v1h-2zM15 2h1v1h-1zM17 2h1v1h-1zM20 2h1v1h-1zM22 2h1v1h-1zM24 2h1v1h-1zM26 2h1v1h-1zM28 2h3v1h-3zM32 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h1v1h-1zM10 3h2v1h-2zM14 3h1v1h-1zM16 3h1v1h-1zM20 3h1v1h-1zM22 3h3v1h-3zM26 3h1v1h-1zM28 3h3v1h-3zM32 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM10 4h2v1h-2zM13 4h2v1h-2zM20 4h1v1h-1zM24 4h1v1h-1zM26 4h1v1h-1zM28 4h3v1h-3zM32 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM9 5h2v1h-2zM14 5h1v1h-1zM19 5h2v1h-2zM24 5h1v1h-1zM26 5h1v1h-1zM32 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h1v1h-1zM24 6h1v1h-1zM26 6h7v1h-7zM8 7h1v1h-1zM10 7h1v1h-1zM12 7h1v1h-1zM17 7h2v1h-2zM20 7h1v1h-1zM22 7h1v1h-1zM0 8h1v1h-1zM2 8h2v1h-2zM5 8h3v1h-3zM9 8h4v1h-4zM14 8h1v1h-1zM16 8h4v1h-4zM21 8h1v1h-1zM26 8h1v1h-1zM29 8h1v1h-1zM31 8h2v1h-2zM1 9h1v1h-1zM4 9h1v1h-1zM7 9h1v1h-1zM9 9h1v1h-1zM11 9h2v1h-2zM14 9h1v1h-1zM16 9h1v1h-1zM19 9h5v1h-5zM26 9h2v1h-2zM29 9h2v1h-2zM32 9h1v1h-1zM1 10h4v1h-4zM6 10h1v1h-1zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h2v1h-2zM20 10h1v1h-1zM22 10h4v1h-4zM27 10h3v1h-3zM31 10h2v1h-2zM1 11h1v1h-1zM3 11h1v1h-1zM9 11h1v1h-1zM11 11h1v1h-1zM13 11h2v1h-2zM16 11h1v1h-1zM18 11h1v1h-1zM20 11h1v1h-1zM27 11h1v1h-1zM29 11h1v1h-1zM31 11h2v1h-2zM1 12h1v1h-1zM3 12h1v1h-1zM5 12h2v1h-2zM8 12h2v1h-2zM11 12h2v1h-2zM18 12h2v1h-2zM22 12h1v1h-1zM24 12h2v1h-2zM27 12h3v1h-3zM31 12h1v1h-1zM0 13h2v1h-2zM3 13h2v1h-2zM8 13h1v1h-1zM11 13h1v1h-1zM16 13h3v1h-3zM22 13h1v1h-1zM24 13h2v1h-2zM29 13h3v1h-3zM0 14h2v1h-2zM4 14h1v1h-1zM6 14h1v1h-1zM10 14h1v1h-1zM13 14h1v1h-1zM15 14h2v1h-2zM18 14h1v1h-1zM24 14h1v1h-1zM26 14h1v1h-1zM29 14h1v1h-1zM3 15h3v1h-3zM8 15h1v1h-1zM10 15h2v1h-2zM13 15h1v1h-1zM16 15h1v1h-1zM18 15h4v1h-4zM23 15h4v1h-4zM28 15h3v1h-3zM0 16h1v1h-1zM2 16h3v1h-3zM6 16h6v1h-6zM13 16h3v1h-3zM18 16h6v1h-6zM25 16h2v1h-2zM28 16h3v1h-3zM0 17h2v1h-2zM5 17h1v1h-1zM7 17h1v1h-1zM9 17h4v1h-4zM14 17h2v1h-2zM17 17h1v1h-1zM22 17h5v1h-5zM28 17h2v1h-2zM32 17h1v1h-1zM2 18h2v1h-2zM5 18h2v1h-2zM9 18h1v1h-1zM12 18h1v1h-1zM15 18h1v1h-1zM17 18h1v1h-1zM20 18h1v1h-1zM24 18h1v1h-1zM27 18h2v1h-2zM30 18h2v1h-2zM4 19h2v1h-2zM8 19h1v1h-1zM11 19h2v1h-2zM15 19h2v1h-2zM24 19h1v1h-1zM28 19h1v1h-1zM31 19h2v1h-2zM0 20h1v1h-1zM2 20h1v1h-1zM5 20h3v1h-3zM10 20h6v1h-6zM18 20h7v1h-7zM29 20h3v1h-3zM0 21h1v1h-1zM4 21h1v1h-1zM7 21h1v1h-1zM9 21h3v1h-3zM13 21h1v1h-1zM15 21h1v1h-1zM17 21h2v1h-2zM23 21h1v1h-1zM26 21h1v1h-1zM29 21h1v1h-1zM32 21h1v1h-1zM2 22h1v1h-1zM5 22h2v1h-2zM9 22h2v1h-2zM14 22h1v1h-1zM16 22h2v1h-2zM21 22h3v1h-3zM25 22h1v1h-1zM27 22h3v1h-3zM31 22h2v1h-2zM1 23h1v1h-1zM5 23h1v1h-1zM10 23h1v1h-1zM13 23h1v1h-1zM16 23h1v1h-1zM19 23h1v1h-1zM24 23h1v1h-1zM27 23h1v1h-1zM29 23h1v1h-1zM31 23h1v1h-1zM0 24h1v1h-1zM3 24h1v1h-1zM6 24h3v1h-3zM11 24h3v1h-3zM15 24h1v1h-1zM17 24h1v1h-1zM22 24h1v1h-1zM24 24h5v1h-5zM8 25h1v1h-1zM11 25h2v1h-2zM14 25h2v1h-2zM17 25h3v1h-3zM21 25h4v1h-4zM28 25h2v1h-2zM0 26h7v1h-7zM8 26h2v1h-2zM11 26h4v1h-4zM16 26h1v1h-1zM19 26h3v1h-3zM23 26h2v1h-2zM26 26h1v1h-1zM28 26h1v1h-1zM0 27h1v1h-1zM6 27h1v1h-1zM8 27h1v1h-1zM11 27h1v1h-1zM13 27h1v1h-1zM19 27h1v1h-1zM21 27h4v1h-4zM28 27h3v1h-3zM0 28h1v1h-1zM2 28h3v1h-3zM6 28h1v1h-1zM9 28h3v1h-3zM13 28h2v1h-2zM17 28h1v1h-1zM20 28h1v1h-1zM23 28h6v1h-6zM30 28h1v1h-1zM32 28h1v1h-1zM0 29h1v1h-1zM2 29h3v1h-3zM6 29h1v1h-1zM8 29h1v1h-1zM13 29h1v1h-1zM18 29h3v1h-3zM22 29h2v1h-2zM27 29h1v1h-1zM29 29h2v1h-2zM32 29h1v1h-1zM0 30h1v1h-1zM2 30h3v1h-3zM6 30h1v1h-1zM8 30h3v1h-3zM13 30h2v1h-2zM19 30h1v1h-1zM21 30h2v1h-2zM25 30h3v1h-3zM30 30h1v1h-1zM0 31h1v1h-1zM6 31h1v1h-1zM9 31h1v1h-1zM11 31h1v1h-1zM15 31h5v1h-5zM22 31h1v1h-1zM24 31h1v1h-1zM26 31h3v1h-3zM32 31h1v1h-1zM0 32h7v1h-7zM8 32h3v1h-3zM12 32h1v1h-1zM14 32h5v1h-5zM20 32h2v1h-2zM23 32h1v1h-1zM28 32h1v1h-1zM30 32h1v1h-1z';
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let el = null;
  function zu() {
    if (!el || el.hidden) return false;
    el.hidden = true;
    el.innerHTML = '';
    return true;
  }
  // (another garden of the same planner has an address of its own, and no code)
  const hier = () => (/\/planer(\/|$)/.test(location.pathname) ? location.origin + location.pathname : LIVE);
  // started from the home screen, on its own?
  const istApp = () =>
    GGFINGER.an() &&
    (navigator.standalone === true || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches));
  function zeige() {
    if (!el) {
      el = document.createElement('div');
      el.id = 'gghandy';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-labelledby', 'gghandy-t');
      (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
      for (const k of ['pointerdown', 'pointerup', 'mousedown', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
        el.addEventListener(k, e => e.stopPropagation(), { passive: true });
      el.addEventListener('click', e => {
        if (e.target === el || e.target.closest('[data-hl]')) zu();
      });
    }
    const a = hier(),
      handy = GGFINGER.an(),
      app = istApp(),
      code = !handy && a === LIVE,
      L = [];
    if (!handy)
      L.push(
        (code
          ? 'Halt die Kamera deines Handys auf das Muster und tippe auf den Link. Es ist dieselbe Adresse wie hier:'
          : 'Öffne auf deinem Handy dieselbe Adresse wie hier:') +
          ` <span class="hl-a" translate="no">${esc(a.replace(/^https:\/\//, ''))}</span>`
      );
    if (!app)
      L.push(
        handy
          ? 'Tippe im Browser auf <b>Teilen</b>, dann auf <b>Zum Home-Bildschirm</b>. Danach öffnet er sich wie eine App.'
          : 'Leg ihn dir dort auf den Home-Bildschirm: im Browser auf <b>Teilen</b>, dann <b>Zum Home-Bildschirm</b>. Danach öffnet er sich wie eine App.',
        // (Safari empties what a page has stored after seven days of use without a visit; a page on the home screen counts its own days: webkit.org, „Full Third-Party Cookie Blocking and More“)
        'Plane am besten gleich in dieser App, sie behält deine Entwürfe. Der Browser kann sie löschen, wenn du die Seite eine Woche lang nicht benutzt.'
      );
    // V62: it lies down on the phone and opens without a network (gg/gg_ohne_netz.js)
    const netz = window.GGOHNENETZ && window.GGOHNENETZ.satz();
    if (netz) L.push(netz);
    else if (code) L.push('Beim ersten Mal am besten im WLAN, es sind rund 85 MB. Danach öffnet er sich dort auch <b>ohne Netz</b>, zum Beispiel draußen im Garten.'); // prettier-ignore
    L.push(
      'Jedes Gerät hat seine eigenen Entwürfe. Willst du einen mitnehmen, sichere ihn unter <b>Entwürfe</b> als Datei und lade ihn auf dem anderen Gerät.'
    );
    el.innerHTML = `<div class="hl-k"><header><h3 id="gghandy-t">${app ? 'Der Garten auf diesem Gerät' : handy ? 'Auf den Home-Bildschirm' : 'Der Garten auf dem Handy'}</h3><button type="button" class="gg-sq sm" data-hl="zu" aria-label="Schließen" title="Schließen"><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></header>
<div class="hl-in">${code ? `<svg class="hl-qr" viewBox="-3 -3 ${FELDER + 6} ${FELDER + 6}" role="img" aria-label="QR-Code zur Adresse des Gartens" shape-rendering="crispEdges"><path d="M-3-3h${FELDER + 6}v${FELDER + 6}h-${FELDER + 6}z" fill="#fff"/><path d="${CODE}" fill="#1d1f1a"/></svg>` : ''}<ol${L.length < 2 ? ' class="eins"' : ''}>${L.map(z => `<li>${z}</li>`).join('')}</ol></div></div>`; // prettier-ignore
    el.hidden = false;
    const b = el.querySelector('[data-hl]');
    if (b && !handy) b.focus();
    return el;
  }
  KERN.on('gg:modus', d => !(d && d.on) && zu());
  // one of the windows (gg/gg_fenster.js): it has the page to itself, Esc closes it
  (window.GGQ = window.GGQ || []).push(GG => {
    const offen = () => !!el && !el.hidden;
    if (GG.melde) GG.melde({ id: 'gghandy', name: 'Der Garten auf dem Handy', platz: 'ganz', el: () => el, offen, zu });
    if (GG.taste) GG.taste('escape', () => zu(), { wenn: offen, fenster: 'gghandy' });
  });
  return { zeige, zu, app: istApp, LIVE };
})();
window.GGHANDYLINK = GGHANDYLINK;
