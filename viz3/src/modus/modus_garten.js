// ===================== v25-menue: „Weitermachen“ on the start page, with a picture of one's own garden (MODGARTEN) =====================
// The start page (modus/modus.js) offers the garden someone has begun with one click. Its picture is the garden itself, as one last looked at it in the
// Vogelblick: taken a few seconds after the last change while nothing moves, small (400 × 250), kept in this browser only (pav-modus-garten-v1, never in
// SAVE.dump). What stands beside it is read from the saved plans: modus/modus_garten_rein.js.
import { SAVE } from '../core/save.js';
import { KERN } from '../core/kern.js';
import { MODGREIN as F } from './modus_garten_rein.js';
export const MODGARTEN = (() => {
  const KF = SAVE.key('pav-modus-garten-v1', {
    owner: 'Startseite: Bild des eigenen Gartens',
    def: null,
    check: v => v === null || (!!v && v.v === 1 && typeof v.bild === 'string' && v.bild.startsWith('data:image/jpeg')),
    secret: true,
  });
  const W = window,
    B = 400,
    H = 250;
  const S = { t: 0, neu: false, letzt: -1e9 };
  // what the start page shows, or null: { k, name, dinge, pflanzen, bestand, satz, bild }
  function karte() {
    try {
      const d = F.entwurf(SAVE.get('pav-gbau-v1'), SAVE.get('pav-gplan-v1'));
      if (!d) return null;
      const f = SAVE.get(KF),
        meins = f && f.k === d.k ? f : null;
      d.satz = F.satz(d, meins ? meins.t : 0, Date.now());
      d.bild = meins ? meins.bild : '';
      return d;
    } catch (e) {
      console.warn('MODGARTEN', e);
      return null;
    }
  }
  // a small picture of what is on the screen now; false when it did not work out
  function nimm() {
    const G = W.GAME;
    if (!G || !G.shot || !G.R || !W.GBAU) return false;
    try {
      // (not with the place finder's colours on the ground)
      if (W.GGZONEN) W.GGZONEN.ohne(() => G.shot());
      else G.shot();
      const cv = G.R.domElement,
        k = Math.min(cv.width / B, cv.height / H),
        c = document.createElement('canvas');
      c.width = B;
      c.height = H;
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(cv, (cv.width - B * k) / 2, (cv.height - H * k) / 2, B * k, H * k, 0, 0, B, H);
      const bild = c.toDataURL('image/jpeg', 0.72);
      // (an empty picture – the graphics card has just been taken away – is a tenth of a real one)
      if (bild.length < 5000) return false;
      S.letzt = performance.now();
      return SAVE.set(KF, { v: 1, k: W.GBAU.state.entw.cur, t: Date.now(), bild });
    } catch (e) {
      console.warn('MODGARTEN', e);
      return false;
    }
  }
  const geaendert = () => {
    S.neu = true;
    S.t = performance.now();
  };
  for (const k of ['gbau:geaendert', 'gplan:geaendert', 'gbau:entwurf']) KERN.on(k, geaendert);
  let acc = 0;
  KERN.tick(dt => {
    acc += dt;
    if (acc < 1) return;
    acc = 0;
    const G = W.GG,
      jetzt = performance.now();
    if (!S.neu || !G || !G.on || navigator.webdriver) return;
    if (jetzt - S.t < 6000 || jetzt - S.letzt < 45000 || document.visibilityState !== 'visible') return;
    // (nor on the way in by the gate and in the film of a day: natur-erleben)
    const D = document.body.dataset;
    if (G.ansichtNow() !== 'vogel' || G.armiert || G.ziehtSeit < 3000 || D.ggFlug || D.ankommen || D.rundgang) return;
    S.neu = false;
    if (F.entwurf(SAVE.get('pav-gbau-v1'), SAVE.get('pav-gplan-v1'))) nimm();
  }, 'modus/modus_garten');
  return { karte, nimm };
})();
window.MODGARTEN = MODGARTEN;
