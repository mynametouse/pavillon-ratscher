// ===================== planer: the whole screen for the garden (VOLLBILD) =====================
// Falko, 2.1.2027, 11:04, with his iPhone turned on its side: „… dann fehlt mir ein Vollbild-Button, denn dann ist fast der halbe Bildschirm voll mit meinen Browser-Tabs“ – Safari's two bars take
// 110 of 375 points there. One button, whatever the device: here is what it does. Needs nothing of the program, so any page may use it.
//   VOLLBILD.art()      'api'     the browser gives a page the whole screen: laptop, iPad, Android
//                       'wisch'   Safari on an iPhone does not, but it puts its bars away when a page is scrolled by a real finger
//                       'app'     opened from the home screen: there are no bars      ''   nothing helps (a page shown inside another app): no button then
//   VOLLBILD.an()       is it full now?
//   VOLLBILD.los()      fills the screen, .zurueck() gives it back; both within a tap      .schalte()   the one or the other
//   VOLLBILD.hoer(fn)   → off; fn(an) is called at every change, also when somebody leaves by himself (Escape, a gesture, a tap at the upper edge, the phone turned)
import { VOLLBILDREIN as RN } from './vollbild_rein.js';
export const VOLLBILD = (() => {
  const D = document,
    H = D.documentElement,
    N = navigator,
    HOERER = new Set(),
    mq = q => !!(window.matchMedia && matchMedia(q).matches),
    S = { an: false, el: null, voll: false, fertig: null, uhr: 0 };
  const art = () =>
    RN.art({
      ua: N.userAgent,
      platt: N.platform,
      tipp: N.maxTouchPoints,
      kann:
        !!(D.fullscreenEnabled || D.webkitFullscreenEnabled) && !!(H.requestFullscreen || H.webkitRequestFullscreen),
      allein: N.standalone === true || mq('(display-mode: standalone)'),
    });

  // ---------------- the real thing ----------------
  const echt = () => !!(D.fullscreenElement || D.webkitFullscreenElement);
  const ruf = (wer, was, mit) => {
    try {
      return Promise.resolve(was && was.call(wer, mit)).then(an, an);
    } catch (e) {
      return Promise.resolve(an());
    }
  };

  // ---------------- Safari on an iPhone: how high the page is now, without its bars, with them ----------------
  let latten = null;
  function hoehen() {
    if (!latten) {
      latten = ['100lvh', '100svh'].map(h => {
        const e = D.createElement('i');
        e.style.cssText = `position:fixed;left:0;top:0;width:0;height:${h};visibility:hidden;pointer-events:none`;
        e.setAttribute('aria-hidden', 'true');
        (D.body || H).append(e);
        return e;
      });
    }
    return { hoch: window.innerHeight, gross: latten[0].offsetHeight, klein: latten[1].offsetHeight };
  }
  const frei = () => RN.frei(hoehen());

  const an = () => {
    const a = art();
    return a === 'app' || echt() || (a === 'wisch' && frei());
  };
  function sag() {
    const v = an();
    if (v === S.an) return;
    S.an = v;
    for (const f of [...HOERER])
      try {
        f(v);
      } catch (e) {
        console.error(e);
      }
  }

  // The page of the garden never scrolls, so Safari has no reason to put its bars away. For one swipe it does: the page gets long, the garden stands still in it (body fixed), and over it lies
  // a sheet that says what to do. Once the bars are gone the page is held where it is: nothing scrolls any more, so nothing brings them back.
  const CSS = `
html.gp-lang,html.gp-voll{height:auto!important;overscroll-behavior:none}
html.gp-lang{overflow:hidden scroll!important}
html.gp-voll{overflow:hidden!important}
html:is(.gp-lang,.gp-voll)::after{content:"";display:block;height:300vh}
html:is(.gp-lang,.gp-voll)>body{position:fixed!important;inset:0!important;width:auto!important;height:auto!important}
#gpvoll{position:fixed;inset:0;z-index:2147483000;display:grid;place-content:center;justify-items:center;gap:10px;box-sizing:border-box;padding:max(14px,env(safe-area-inset-top,0px)) max(20px,env(safe-area-inset-right,0px)) max(14px,env(safe-area-inset-bottom,0px)) max(20px,env(safe-area-inset-left,0px));background:rgb(20 22 17/.8);color:#fbf7ec;font:400 16px/1.4 var(--f-body,"IBM Plex Sans",system-ui,-apple-system,sans-serif);text-align:center;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#gpvoll p{margin:0;max-width:34em;text-wrap:balance}
#gpvoll .gv-satz{font-size:20px;font-weight:600;line-height:1.3}
#gpvoll .gv-klein{font-size:14px;color:#d9d5c6}
#gpvoll button{min-height:48px;padding:0 24px;border:0;border-radius:24px;background:#fbf7ec;color:#23241f;font:600 16px/1 inherit;font-family:inherit}
#gpvoll svg{display:block;width:56px;height:84px;fill:none;stroke:#fbf7ec;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
@media (prefers-reduced-motion:no-preference){#gpvoll .gv-hand{animation:gv-hand 1.9s cubic-bezier(.4,0,.3,1) infinite}@keyframes gv-hand{0%{transform:translateY(20px);opacity:0}18%{transform:translateY(20px);opacity:1}64%{transform:translateY(-14px);opacity:1}88%,100%{transform:translateY(-14px);opacity:0}}}`;
  const HAND =
    '<svg viewBox="0 0 56 84" aria-hidden="true"><path d="M28 12V2m-5 5 5-5 5 5" opacity=".75"/><g class="gv-hand"><path d="M24 58V30a4.500 4.500 0 0 1 9 0v17l11 2.600a6 6 0 0 1 4.600 5.800V64c0 10-6 16-15.500 16H30c-5 0-8.500-2-11.500-6L11 62.500c-2.400-3.800 2.300-7.500 5.500-4.500z" fill="#23241f"/></g></svg>';
  const E = (was, klasse, text) => {
    const e = D.createElement(was);
    if (klasse) e.className = klasse;
    if (text) e.textContent = text;
    return e;
  };
  function zeige() {
    if (!D.getElementById('gp-voll-stil')) {
      const s = E('style');
      s.id = 'gp-voll-stil';
      s.textContent = CSS;
      D.head.append(s);
    }
    const el = E('div');
    el.id = 'gpvoll';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Vollbild');
    el.innerHTML = HAND;
    const nicht = E('button', '', 'Nicht jetzt');
    nicht.type = 'button';
    nicht.addEventListener('click', () => ende(false));
    el.append(
      E('p', 'gv-satz', 'Wisch einmal nach oben, dann verschwinden die Leisten von Safari.'),
      nicht,
      E('p', 'gv-klein', 'Ganz ohne Leisten: unten auf „Teilen“, dann „Zum Home-Bildschirm“.')
    );
    // (what is swiped here does not turn the garden behind it)
    for (const k of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'click', 'dblclick', 'contextmenu', 'touchstart', 'touchmove'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true }); // prettier-ignore
    for (const k of ['touchstart', 'touchend', 'touchcancel'])
      el.addEventListener(k, e => ((S.finger = e.touches.length), pruef()), { passive: true });
    D.body.append(el);
    S.el = el;
    H.classList.add('gp-lang');
  }
  // the bars are gone, and the finger is off the glass: whoever takes the long page away under a finger gets them back
  function pruef() {
    clearTimeout(S.uhr);
    if (S.el && !S.finger && frei()) S.uhr = setTimeout(() => (S.finger || !frei() ? pruef() : ende(true)), 250);
  }
  function ende(gut) {
    clearTimeout(S.uhr);
    if (S.el) S.el.remove();
    S.el = null;
    S.voll = !!gut;
    H.classList.remove('gp-lang');
    H.classList.toggle('gp-voll', S.voll);
    if (!gut) window.scrollTo(0, 0);
    const f = S.fertig;
    S.fertig = null;
    sag();
    if (f) f(!!gut);
  }
  // the page has another height: the bars went, or they came back (a tap at the upper edge, the phone turned)
  function groesse() {
    if (S.el) pruef();
    else if (S.voll && !frei()) ende(false);
    else sag();
  }

  function los() {
    if (an()) return Promise.resolve(true);
    const a = art();
    if (a === 'api') return ruf(H, H.requestFullscreen || H.webkitRequestFullscreen, { navigationUI: 'hide' });
    if (a !== 'wisch') return Promise.resolve(false);
    if (!S.el) zeige();
    return new Promise(f => {
      const vor = S.fertig;
      S.fertig = v => (vor && vor(v), f(v));
    });
  }
  function zurueck() {
    if (echt()) return ruf(D, D.exitFullscreen || D.webkitExitFullscreen);
    if (S.el || S.voll) ende(false);
    return Promise.resolve(an());
  }
  const schalte = () => (an() ? zurueck() : los());
  function hoer(fn) {
    HOERER.add(fn);
    return () => HOERER.delete(fn);
  }
  for (const k of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(k, sag);
  if (art() === 'wisch') {
    window.addEventListener('resize', groesse, { passive: true });
    if (window.visualViewport) visualViewport.addEventListener('resize', groesse, { passive: true });
  }
  S.an = echt() || art() === 'app';
  return { art, an, los, zurueck, schalte, hoer, hoehen, S };
})();
window.VOLLBILD = VOLLBILD;
