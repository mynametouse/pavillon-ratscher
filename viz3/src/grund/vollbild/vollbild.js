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
    S = { an: false, el: null };
  const art = () =>
    RN.art({
      ua: N.userAgent,
      platt: N.platform,
      tipp: N.maxTouchPoints,
      kann:
        !!(D.fullscreenEnabled || D.webkitFullscreenEnabled) && !!(H.requestFullscreen || H.webkitRequestFullscreen),
      allein: N.standalone === true || mq('(display-mode: standalone)'),
    });
  const an = () => (art() === 'app' ? true : !!(D.fullscreenElement || D.webkitFullscreenElement));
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
  const ruf = (wer, was, mit) => {
    try {
      const r = was && was.call(wer, mit);
      return Promise.resolve(r).then(an, () => an());
    } catch (e) {
      return Promise.resolve(an());
    }
  };
  function los() {
    if (an()) return Promise.resolve(true);
    if (art() === 'api') return ruf(H, H.requestFullscreen || H.webkitRequestFullscreen, { navigationUI: 'hide' });
    return Promise.resolve(false); // (the iPhone: to come)
  }
  function zurueck() {
    if (D.fullscreenElement || D.webkitFullscreenElement) return ruf(D, D.exitFullscreen || D.webkitExitFullscreen);
    return Promise.resolve(an());
  }
  const schalte = () => (an() ? zurueck() : los());
  function hoer(fn) {
    HOERER.add(fn);
    return () => HOERER.delete(fn);
  }
  S.an = an();
  for (const k of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(k, sag);
  return { art, an, los, zurueck, schalte, hoer, S };
})();
window.VOLLBILD = VOLLBILD;
