// ===================== planer: the whole screen for the garden (VOLLBILD) =====================
// Falko, 2.1.2027, 11:04, with his iPhone turned on its side: „… dann fehlt mir ein Vollbild-Button, denn dann ist fast der halbe Bildschirm voll mit meinen Browser-Tabs“ – Safari's two bars take
// 110 of 375 points there. One button, whatever the device: here is what it does. Needs nothing of the program, so any page may use it.
//   VOLLBILD.art()      'api'     the browser gives a page the whole screen: laptop, iPad, Android
//                       'wisch'   Safari on an iPhone does not, but it puts its bars away when a page is scrolled by a real finger
//                       'app'     opened from the home screen: there are no bars      ''   nothing helps (a page shown inside another app): no button then
//   VOLLBILD.an()       is it full now?
//   VOLLBILD.los()      fills the screen, .zurueck() gives it back; both within a tap, both → promise of .an()      .schalte()   the one or the other
//   VOLLBILD.hoer(fn)   → off; fn(an) is called at every change, also when somebody leaves by himself (Escape, a gesture, a tap at the upper edge, the phone turned)
//   VOLLBILD.bereit()   once, by a page that fills the screen and never scrolls: on an iPhone the bars then go by themselves as soon as the phone is turned on its side. Elsewhere it does nothing
//   css: html.gp-voll   while Safari's bars are away, with --voll-oben: the strip along the upper edge that is still hers, a tap there brings the bars back. Nothing to tap belongs there
//
// What Safari does (iOS 26.5, iPhone 12 mini, a real finger: tools/handy/finger/, 2.1.2027):
//   · on its side with two tabs the page is 265 points high, without the bars 375. 100svh and 100lvh say both, and html { height: 100% } stays 265 whatever the bars do: only what is fixed to all
//     four edges fills the screen
//   · the bars go as soon as a finger scrolls the page, and they stay away as long as the page is longer than the screen. It need not scroll for that: with overflow hidden no drag on the garden,
//     however fast, no list pulled beyond its end brings them back
//   · a page that gets short has them back within a tenth of a second, without a finger: that is .zurueck()
//   · a tap at the upper edge brings them back, and so does turning the phone upright. Turned on its side it loses them by itself if the page could be scrolled at that moment (long with overflow
//     hidden is not enough). The garden's page never could: that is why it had them every time, and what .bereit() is for
//   · upright they come back, too, when the page is scrolled to its beginning: so nobody scrolls it back after the swipe
import { VOLLBILDREIN as RN } from './vollbild_rein.js';
function baue() {
  const D = document,
    H = D.documentElement,
    N = navigator,
    HOERER = new Set(),
    mq = q => !!(window.matchMedia && matchMedia(q).matches),
    // (el: the sheet; finger, wisch, fehl: what happens on it; breit, vorher: the page as it was when it came; fertig: who waits for the end)
    S = { an: false, bereit: false, el: null, finger: 0, wisch: 0, fehl: 0, breit: 0, vorher: 0, fertig: null, uhr: 0, probe: 0 }; // prettier-ignore
  const art = () =>
    RN.art({
      ua: N.userAgent,
      platt: N.platform,
      tipp: N.maxTouchPoints,
      kann: !!(D.fullscreenEnabled || D.webkitFullscreenEnabled) && !!(H.requestFullscreen || H.webkitRequestFullscreen), // prettier-ignore
      allein: N.standalone === true || mq('(display-mode: standalone)'),
    });
  const an = () => {
    const a = art();
    return a === 'app' || echt() || (a === 'wisch' && frei());
  };
  function sag() {
    const v = an();
    if (v === S.an) return;
    S.an = v;
    H.classList.toggle('gp-voll', v && art() === 'wisch');
    for (const f of [...HOERER])
      try {
        f(v);
      } catch (e) {
        console.error(e);
      }
  }

  // ---------------- the real thing ----------------
  const echt = () => !!(D.fullscreenElement || D.webkitFullscreenElement);
  const ruf = (wer, was, mit) => {
    try {
      return Promise.resolve(was && was.call(wer, mit)).then(an, an);
    } catch (e) {
      return Promise.resolve(an());
    }
  };

  // ---------------- Safari on an iPhone ----------------
  // how high the page is now, without the bars, with them (not innerHeight: that gets smaller, too, when somebody enlarges the page with two fingers)
  let latten = null;
  function hoehen() {
    if (!latten)
      latten = ['100dvh', '100lvh', '100svh'].map(h => {
        const e = D.createElement('i');
        e.style.cssText = `position:fixed;left:0;top:0;width:0;height:${h};visibility:hidden;pointer-events:none`;
        e.setAttribute('aria-hidden', 'true');
        (D.body || H).append(e);
        return e;
      });
    const [hoch, gross, klein] = latten.map(e => e.offsetHeight);
    return { hoch, gross, klein, vorher: S.vorher };
  }
  const frei = () => RN.frei(hoehen());

  // The garden's page never scrolls, so Safari has no reason to put its bars away. Made long, it gives her one, and the garden stands still in it (body fixed):
  //   gp-lang     for one swipe it does scroll, and over the garden lies a sheet that says what to do
  //   gp-bereit   it could, but no finger gets at it: so a page waits for the phone to be turned
  //   gp-still    long, but nothing scrolls: while the bars are away
  //   gp-kurz     short for a moment: the bars come back, and the garden follows them down
  const KLASSEN = ['gp-lang', 'gp-bereit', 'gp-still', 'gp-kurz'],
    CSS = `
@media screen{
html:is(.gp-lang,.gp-bereit,.gp-still,.gp-kurz){height:auto!important;overscroll-behavior:none}
html:is(.gp-lang,.gp-bereit){overflow:hidden scroll!important}
html:is(.gp-still,.gp-kurz){overflow:hidden!important}
html:is(.gp-lang,.gp-bereit,.gp-still)::after{content:"";display:block;height:300vh}
html:is(.gp-lang,.gp-bereit,.gp-still,.gp-kurz)>body{position:fixed!important;inset:0!important;width:auto!important;height:auto!important}
html.gp-bereit>body{touch-action:pinch-zoom}
html.gp-bereit.gp-lupe>body{touch-action:auto}
}
html.gp-voll{--voll-oben:22px}
#gpvoll{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;box-sizing:border-box;padding:max(12px,env(safe-area-inset-top,0px)) max(20px,env(safe-area-inset-right,0px)) max(12px,env(safe-area-inset-bottom,0px)) max(20px,env(safe-area-inset-left,0px));overflow:hidden;background:rgb(20 22 17/.84);color:#fbf7ec;font:400 16px/1.4 var(--f-body,"IBM Plex Sans",system-ui,-apple-system,sans-serif);text-align:center;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#gpvoll>div{max-width:396px}
#gpvoll p{margin:0;text-wrap:balance}
#gpvoll .gv-satz{font-size:21px;font-weight:600;line-height:1.3}
#gpvoll .gv-klein{margin-top:14px;font-size:14.5px;color:#dcd8ca}
#gpvoll button{min-height:48px;margin-top:16px;padding:0 24px;border:1.5px solid rgb(251 247 236/.6);border-radius:24px;background:none;color:inherit;font:600 16px/1 inherit;font-family:inherit}
#gpvoll svg{flex:none;display:block;width:112px;height:210px}
@media (orientation:landscape){#gpvoll{flex-direction:row;gap:38px;text-align:left}#gpvoll svg{height:min(210px,100%)}#gpvoll .gv-klein{margin-top:12px}}
#gpvoll .gv-hand{transform:translateY(-30px)}
@media (prefers-reduced-motion:no-preference){#gpvoll .gv-hand{animation:gv-hand 2.1s cubic-bezier(.45,0,.25,1) infinite}#gpvoll .gv-spur{transform-origin:0 158px;animation:gv-spur 2.1s cubic-bezier(.45,0,.25,1) infinite}@keyframes gv-hand{0%,8%{transform:translateY(34px);opacity:0}22%{transform:translateY(34px);opacity:1}70%{transform:translateY(-30px);opacity:1}86%,100%{transform:translateY(-30px);opacity:0}}@keyframes gv-spur{0%,22%{transform:scaleY(.2);opacity:0}30%{opacity:1}70%{transform:scaleY(1);opacity:1}86%,100%{transform:scaleY(1);opacity:0}}}`;
  // (whoever draws the garden listens to „resize“: should the page have another height now although the window has not, it is told all the same)
  function setze(klasse) {
    if (!D.getElementById('gp-voll-stil')) {
      const s = E('style', '', CSS);
      s.id = 'gp-voll-stil';
      D.head.append(s);
    }
    if (H.classList.contains(klasse)) return;
    const h = D.body.clientHeight;
    for (const k of KLASSEN) H.classList.toggle(k, k === klasse);
    if (D.body.clientHeight !== h) window.dispatchEvent(new Event('resize'));
  }
  const still = () => H.classList.contains('gp-still');

  // ---------------- the sheet ----------------
  // a finger that goes up, its track behind it
  const HAND =
    '<svg viewBox="0 0 96 180" aria-hidden="true"><defs><linearGradient id="gv-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf7ec" stop-opacity=".5"/><stop offset="1" stop-color="#fbf7ec" stop-opacity="0"/></linearGradient></defs><path d="m38 13 10-9 10 9" fill="none" stroke="#fbf7ec" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/><rect class="gv-spur" x="38" y="24" width="20" height="134" rx="10" fill="url(#gv-g)"/><g class="gv-hand"><path d="M42.500 124V79.500a5.500 5.500 0 0 1 11 0V107v-5a5 5 0 0 1 10 0v6-3a4.800 4.800 0 0 1 9.600 0v5-2a4.400 4.400 0 0 1 8.800 0V129c0 13-7.500 21-20 21h-4c-7.500 0-12.500-3-16.500-9.500L30.100 128c-2.600-4.200 2.900-8.400 6.400-5z" fill="#fbf7ec" stroke="#fbf7ec" stroke-width="2.600" stroke-linejoin="round"/><path d="M53.500 107v9M63.500 108v8M73.100 110v6" stroke="#3a3d33" stroke-width="2.200" stroke-linecap="round" fill="none"/></g></svg>';
  function E(was, klasse, text) {
    const e = D.createElement(was);
    if (klasse) e.className = klasse;
    if (text) e.textContent = text;
    return e;
  }
  function zeige() {
    const el = E('div'),
      text = E('div'),
      nicht = E('button', '', 'Nicht jetzt');
    el.id = 'gpvoll';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Vollbild');
    el.innerHTML = HAND;
    nicht.type = 'button';
    nicht.addEventListener('click', () => ende(false));
    text.append(
      E('p', 'gv-satz', RN.safari(N.userAgent) ? 'Wisch einmal nach oben, dann verschwinden die Leisten von Safari.' : 'Wisch einmal nach oben, dann verschwinden die Leisten des Browsers.'), // prettier-ignore
      nicht,
      E('p', 'gv-klein', 'Ganz ohne Leisten: auf „Teilen“ tippen, dann auf „Zum Home-Bildschirm“ (manchmal erst hinter „Mehr anzeigen“).') // prettier-ignore
    );
    el.append(text);
    // (what is swiped here does not turn the garden behind it)
    for (const k of [
      'pointerdown',
      'pointermove',
      'pointerup',
      'mousedown',
      'click',
      'dblclick',
      'contextmenu',
      'touchstart',
      'touchmove',
    ])
      // prettier-ignore
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    for (const k of ['touchstart', 'touchend', 'touchcancel']) el.addEventListener(k, beruehrt, { passive: true });
    D.body.append(el);
    Object.assign(S, { el, finger: 0, fehl: 0, breit: window.innerWidth, vorher: hoehen().hoch });
    setze('gp-lang');
  }
  function beruehrt(e) {
    S.finger = e.touches.length;
    if (e.type === 'touchstart') {
      S.wisch = window.scrollY;
      clearTimeout(S.probe);
    }
    // swiped, and the bars are still there a moment later: once more; then it is said that they stay
    else if (!S.finger && window.scrollY - S.wisch > 20) S.probe = setTimeout(nochmal, 1200);
    pruef();
  }
  function nochmal() {
    if (!S.el || S.finger || frei()) return;
    S.fehl++;
    S.el.querySelector('.gv-satz').textContent =
      S.fehl < 2 ? 'Wisch noch einmal nach oben, mit etwas mehr Schwung.' : 'Hier bleiben die Leisten leider stehen.';
  }
  // the bars are gone, and the finger is off the glass: whoever takes the sheet away under a finger pulls the garden along
  function pruef() {
    clearTimeout(S.uhr);
    if (S.el && !S.finger && frei()) S.uhr = setTimeout(() => (S.finger || !frei() ? pruef() : ende(true)), 250);
  }
  function ende(gut) {
    clearTimeout(S.uhr);
    clearTimeout(S.probe);
    if (S.el) S.el.remove();
    S.el = null;
    if (gut) setze('gp-still');
    else heim();
    const f = S.fertig;
    S.fertig = null;
    sag();
    if (f) f(!!gut);
  }
  // the bars back: short until they are there, then as the page wants to be
  function heim() {
    const t0 = Date.now();
    clearTimeout(S.uhr);
    setze('gp-kurz');
    (function warte() {
      const { hoch, klein } = hoehen();
      if (S.el) return;
      if (hoch > klein + 2 && Date.now() - t0 < 900) return void (S.uhr = setTimeout(warte, 60));
      S.vorher = S.breit = 0;
      setze(S.bereit ? 'gp-bereit' : '');
      sag();
    })();
  }
  // the page has another height: the bars went, or they came back
  function groesse() {
    // (the phone was turned: how high the page was before says nothing any more)
    if (S.breit && S.breit !== window.innerWidth) Object.assign(S, { breit: window.innerWidth, vorher: hoehen().hoch });
    // (enlarged with two fingers: then one finger has to be able to move it)
    H.classList.toggle('gp-lupe', !!window.visualViewport && visualViewport.scale > 1.01);
    if (S.el) return pruef();
    if (S.bereit && !H.classList.contains('gp-kurz')) setze(frei() ? 'gp-still' : 'gp-bereit');
    else if (still() && !frei()) heim();
    sag();
  }

  // ---------------- what the button does ----------------
  function los() {
    if (S.el) ende(false);
    if (an()) return Promise.resolve(true);
    const a = art();
    if (a === 'api') return ruf(H, H.requestFullscreen || H.webkitRequestFullscreen, { navigationUI: 'hide' });
    if (a !== 'wisch') return Promise.resolve(false);
    zeige();
    return new Promise(f => (S.fertig = f));
  }
  function zurueck() {
    if (echt()) return ruf(D, D.exitFullscreen || D.webkitExitFullscreen);
    if (S.el) ende(false);
    else if (still()) heim();
    return new Promise(f => setTimeout(() => f(an()), art() === 'wisch' ? 400 : 0));
  }
  const schalte = () => (an() ? zurueck() : los());
  function hoer(fn) {
    HOERER.add(fn);
    return () => HOERER.delete(fn);
  }
  function bereit() {
    if (S.bereit || art() !== 'wisch') return;
    S.bereit = true;
    if (!S.el) setze(frei() ? 'gp-still' : 'gp-bereit');
    sag();
  }
  for (const k of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(k, sag);
  if (art() === 'wisch') {
    window.addEventListener('resize', groesse, { passive: true });
    if (window.visualViewport) visualViewport.addEventListener('resize', groesse, { passive: true });
  }
  S.an = echt() || art() === 'app';
  return { art, an, los, zurueck, schalte, hoer, bereit, hoehen, S };
}
// (one for the page: what runs while the garden loads brings it along before the program does, planer/laden.js)
export const VOLLBILD = window.VOLLBILD || baue();
window.VOLLBILD = VOLLBILD;
