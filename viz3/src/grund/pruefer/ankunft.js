// ===================== planer: the first moment in a garden (ANKUNFT) =====================
// Whoever opens his garden for the first time sees his garden – no window before it (until 31.12.2026 a welcome with six pictures covered it at once; it stays in „Werkzeuge“: gg/gg_neu.js,
// naht.py). A small card at the lower edge says what stands there and offers the ways on: a whole garden laid with one click – the one that was chosen while it loaded (planer/laden_wahl.js,
// window.PLANER_WAHL), else the one that suits the plot best –, planning by oneself, or setting right what the maps got wrong. Once in each garden; not where somebody sent one, not where
// something is planned already, and it goes by itself as soon as somebody begins.
//   ANKUNFT.zeige()   the card          ANKUNFT.zu()   → was it open          ANKUNFT.offen   (tests; with a driver only with ?neu, as the welcome was)
//   ANKUNFT.neu   true: somebody sees this garden for the first time – other words wait until the next visit (naht_pruefer.py: gg/gg_bestand.js)
import { SAVE } from '../../core/save.js';
import { KERN } from '../../core/kern.js';
import { GGFINGER } from '../../gg/gg_finger.js';
import { ENTVORLAGEN } from '../../entwurf/entwurf_vorlagen.js';
import { T } from '../grund_text.js';
export const ANKUNFT = (() => {
  const KEY = 'pav-ankunft-v1',
    GEZEIGT = /[?&]zeig=/.test(location.search); // (who comes to be shown one thing sees that: alles_3d.js, ideen/ideen.js)
  SAVE.key(KEY, { owner: 'planer', kind: 'json', def: null, check: v => v === null || (!!v && v.v === 1) });
  const S = { el: null, uhr: 0, warte: 0, begonnen: false, neu: !SAVE.get(KEY) },
    safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        return d;
      }
    };
  const geplant = () => safe(() => GBAU.state.items.length + (GPLAN.state.items || []).length, 0) > 0;
  const STIL = `
#gpankunft{position:fixed;z-index:23;box-sizing:border-box;padding:15px 18px 16px;border:1px solid var(--line);border-radius:16px;background:var(--paper);color:var(--ink);box-shadow:0 12px 34px rgb(0 0 0/.22);font:400 14.5px/1.45 var(--f-body)}
#gpankunft h3{margin:0 34px 2px 0;font:600 18px/1.3 var(--f-body);text-wrap:balance}
#gpankunft p{margin:0 0 13px;color:var(--muted)}
#gpankunft div{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px}
#gpankunft button{font:500 14.5px/1.2 var(--f-body);color:inherit;min-height:40px;padding:0 16px;border:1px solid var(--line);border-radius:10px;background:none;cursor:pointer}
#gpankunft .pri{border-color:var(--ink);background:var(--ink);color:var(--paper);font-weight:600}
#gpankunft .leise{margin-left:auto;padding:0 4px;border:0;color:var(--muted);text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:4px}
#gpankunft .leise:hover{color:var(--ink);text-decoration-color:currentColor}
#gpankunft .film{display:flex;align-items:center;gap:11px;min-height:0;margin:0 0 14px;padding:0;border:0;border-radius:9px;font-weight:600;text-align:left}
#gpankunft .film span{text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:4px}
#gpankunft .film:hover span{text-decoration-color:currentColor}
#gpankunft .film i{position:relative;flex:none;width:78px;height:44px;border-radius:9px;overflow:hidden;background:#2b2d26}
#gpankunft .film img{display:block;width:100%;height:100%;object-fit:cover}
#gpankunft .film i::before,#gpankunft .film i::after{content:"";position:absolute;left:50%;top:50%}
#gpankunft .film i::before{width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgb(24 24 22/.8)}
#gpankunft .film i::after{width:9px;height:12px;margin:-6px 0 0 -3px;background:#fffaf0;clip-path:polygon(0 0,100% 50%,0 100%)}
#gpankunft .zu{position:absolute;top:8px;right:8px;min-height:0;width:36px;height:36px;padding:0;border:0;font-size:20px;color:var(--muted)}
#gpankunft :focus-visible{outline:2px solid var(--ink);outline-offset:2px}
@media (prefers-reduced-motion:no-preference){#gpankunft{animation:gp-ankunft .45s ease-out}@keyframes gp-ankunft{from{transform:translateY(14px);opacity:0}}}
@media (max-width:700px){#gpankunft{padding:13px 14px 14px}#gpankunft h3{font-size:17px}#gpankunft p{margin-bottom:11px}#gpankunft div button:not(.leise){flex:1 1 auto}#gpankunft .leise{margin:0 auto}}
@media print{#gpankunft{display:none}}`;
  const E = (was, o, ...kinder) => {
    const e = document.createElement(was);
    for (const [k, v] of Object.entries(o)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v); // prettier-ignore
    e.append(...kinder);
    return e;
  };

  // above the bar with the views, in the middle of what the shelf leaves of the garden
  function platz() {
    if (!S.el) return;
    const v = document.querySelector('#ggansicht, [data-v="vogel"]'),
      bar = v && (v.matches('[data-v]') ? v.parentElement : v),
      r = bar && bar.getBoundingClientRect(),
      schmal = innerWidth <= 700,
      da = !!r && r.width > 0,
      b = schmal ? innerWidth - 24 : Math.min(620, innerWidth - 40),
      m = da && !schmal ? r.left + r.width / 2 : innerWidth / 2;
    Object.assign(S.el.style, { width: b + 'px', left: Math.max(12, Math.min(innerWidth - b - 12, m - b / 2)) + 'px', bottom: innerHeight - (da ? r.top : innerHeight - 70) + 12 + 'px' }); // prettier-ignore
  }
  // on a phone the card takes the lower half of the picture: the plot is moved above it, and comes back when the card is gone (gg/gg_ansicht.js, blatt)
  const rahme = () => innerWidth <= 700 && safe(() => window.GG.ansichtNow() === 'vogel' && !geplant() && window.GGANSICHT.geh('vogel', { ganz: true })); // prettier-ignore
  function zu() {
    if (!S.el) return false;
    clearInterval(S.uhr);
    removeEventListener('resize', platz);
    S.el.remove();
    S.el = null;
    // (who has turned or moved the garden meanwhile keeps his view)
    if (window.GGANSICHT && window.GGANSICHT.unberuehrt && window.GGANSICHT.unberuehrt()) rahme();
    return true;
  }
  // the garden he has chosen while it loaded, or the first of the shelf: they stand there in the order of what suits the plot
  function vorschlag() {
    ENTEIN.vor();
    const L = ENTEIN.stand.plaetze,
      gewaehlt = L.includes(window.PLANER_WAHL);
    return { id: gewaehlt ? window.PLANER_WAHL : L[0], gewaehlt };
  }
  function lege() {
    const { id } = safe(vorschlag, {});
    zu();
    // (beside a garden wide enough the shelf stands open: its first cards are the next ideas. On a phone it would cover what is about to rise)
    if (innerWidth >= 900) safe(() => GG.bibliothek.zeige('gaerten'));
    if (id) ENTEIN.zeige(id);
  }
  function zeige() {
    if (S.el) return false;
    if (!document.getElementById('gp-ankunft-stil')) document.head.append(E('style', { id: 'gp-ankunft-stil' }, STIL));
    const V = safe(vorschlag, {}),
      wahl = V.gewaehlt && ENTVORLAGEN.finde(V.id),
      eigen = window.PLANER_EIGEN !== false;
    S.el = E(
      'section',
      { id: 'gpankunft', role: 'region', 'aria-label': T('Dein Garten') },
      E('h3', {}, eigen ? T('Das ist dein Garten, wie er heute ist.') : T('So sieht dieser Garten heute aus.')),
      E('p', {}, GGFINGER.an() ? T('Ein Finger dreht ihn, zwei Finger holen ihn näher.') : T('Ziehen dreht ihn, das Mausrad oder zwei Finger holen ihn näher.')), // prettier-ignore
      // (the one hint there is, and it looks like what it leads to, a short clip: how everything else is done, grund/zeigen/zeigen.js. The card waits behind that window)
      E(
        'button',
        { type: 'button', class: 'film', 'data-an': 'zeigen', onclick: () => safe(() => window.GGZEIG.auf()) },
        E('i', { 'aria-hidden': 'true' }, E('img', { src: safe(() => window.GGZEIG.pfad('zeigen/umsehen.webp'), ''), alt: '', onerror: e => e.target.remove() })), // prettier-ignore
        E('span', {}, T('Kurz zeigen, wie es geht'))
      ),
      E(
        'div',
        {},
        E('button', { type: 'button', class: 'pri', 'data-an': 'vorschlag', onclick: lege }, wahl ? T('{name} zeigen', { name: T(wahl.name) }) : T('Zeig mir einen Vorschlag')), // prettier-ignore
        E(
          'button',
          { type: 'button', 'data-an': 'selbst', onclick: zu },
          wahl ? T('Erst umschauen') : T('Ich plane selbst')
        ),
        E('button', { type: 'button', class: 'leise', 'data-an': 'heute', onclick: () => (zu(), GG.bibliothek.zeige('heute')) }, T('Etwas stimmt nicht')) // prettier-ignore
      ),
      E('button', { type: 'button', class: 'zu', 'aria-label': T('Schließen'), onclick: zu }, '×')
    );
    // (what is clicked here does not turn the garden behind it)
    for (const k of ['pointerdown', 'pointerup', 'mousedown', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      S.el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    document.body.append(S.el);
    platz();
    addEventListener('resize', platz);
    rahme();
    safe(() => SAVE.set(KEY, { v: 1 }));
    // somebody has begun, in whatever way: it is not needed any more. (Who is being shown how things are done finds it again afterwards, unless he tries one of them at once)
    const zeigt = () => !!(window.GGZEIG && window.GGZEIG.offen);
    S.uhr = setInterval(() => {
      if (geplant() || safe(() => ENTEIN.wird || (GG.fenster && !zeigt()) || window.GGZEIG.S.hin || GG.sel || !GG.on, false)) return zu(); // prettier-ignore
      S.el.style.visibility = zeigt() ? 'hidden' : '';
      platz();
    }, 400);
    return true;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.taste('escape', () => zu(), { wenn: () => !!S.el, fenster: 'gpankunft' });
    const los = () => {
      if (S.el || SAVE.get(KEY) || window.PLANER_GAST || GEZEIGT || geplant()) return;
      if (navigator.webdriver && !/[?&]neu\b/.test(location.search)) return;
      // when the opening flight is over; who has clicked by then has begun already – unless a garden waits that he has marked
      let n = 0;
      addEventListener('pointerdown', () => (S.begonnen = true), { once: true, capture: true });
      clearInterval(S.warte);
      const t = (S.warte = setInterval(() => {
        if (!GG.on || (S.begonnen && !window.PLANER_WAHL) || ++n > 60) return clearInterval(t);
        const D = document.body.dataset;
        if (D.ggFlug || D.ankommen || !window.PAV_LOADED) return;
        clearInterval(t);
        if (!geplant()) zeige();
      }, 300));
    };
    KERN.on('gg:modus', d => (d && d.on ? los() : zu()));
    if (GG.on) los();
  });
  return {
    zeige,
    zu,
    get offen() {
      return !!S.el;
    },
    get neu() {
      return S.neu;
    },
  };
})();
window.ANKUNFT = ANKUNFT;
