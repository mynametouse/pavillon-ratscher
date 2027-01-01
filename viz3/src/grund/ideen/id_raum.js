// ===================== planer: exactly this thing of a picture, in three dimensions (IDRAUM) =====================
// Somebody taps the grill in a picture and wants this grill, not one like it. A network says how far away every pixel is (Depth Anything V2 Small), and out of that come the whole outline
// of the thing and its body (raum_*.js): on this device, beside the page (id_auge.js raum, koerper), no service is asked. What the picture does not show is added as such things are
// (raum_art.js), and the window says so.
//   await IDRAUM.gleich()                 may the network come without asking? 20 MB once: yes on a computer, or when it is here already; on a telephone, and where data is saved, it is said first
//   await IDRAUM.mache({ c, bild, punkte, maske, was, hoehe, M }, umriss)  → the body or null: none could be made; umriss(M): its whole outline, a few seconds earlier (as IDFORM.schneide);
//                                         M: that outline, when somebody knows it already (IDAUGE.ganz)
//   await IDRAUM.umriss({ c, bild, punkte, maske })  → that outline alone (id_ding.js ganzer), or null
//   IDRAUM.seite(K)                       the side the picture shows, in degrees from its front
//   IDRAUM.buehne(K)                      → a canvas on which it turns; a finger or the mouse turns it on
//   await IDRAUM.stueck(K, { was, name, hoehe, farbe, url })  → what IDEIGEN.dazu keeps of it
import { T } from '../grund_text.js';
import { SAVE } from '../../core/save.js';
import { FINGERWORT } from '../sprache/finger.js';
import { IDAUGE } from './id_auge.js';
import { IDBILD } from './id_bild.js';
import { IDFORM } from './id_form.js';
import { IDORT } from './id_ort.js';
import { RAUMART } from './raum_art.js';
export const IDRAUM = (() => {
  const S = { hier: null, ms: 0, K: null },
    // a photograph shows colours in the light, a material is given them without it (id_eigen.js)
    LICHT = 0.74;
  async function gleich() {
    if (S.hier) return true;
    const L = await (self.caches ? caches.open(IDORT.LAGER).then(c => c.keys()) : Promise.resolve([])).catch(() => []); // prettier-ignore
    S.hier = L.some(q => /\/tiefe-/.test(q.url));
    const spart = !!(navigator.connection && navigator.connection.saveData);
    return S.hier || !(FINGERWORT.nur() || spart);
  }
  async function mache({ c, bild, punkte, maske, was, hoehe, M: schon }, umriss) {
    const t = performance.now(),
      U = await IDAUGE.raum(c, bild, punkte, maske);
    if (U) S.hier = true;
    if (!U || !U.m) return null;
    // (what is cut out whole and sharp already stays as it is: the depth knows only its body better)
    const M = schon ? { ...schon } : IDFORM.schneide(U, null, c.width, c.height, 360);
    if (!M) return null;
    M.hoch = U.hoch; // how tall it is in the picture, in heights of the camera (0: no ground to measure it on)
    // (whoever knows better what it is, now that one sees all of it, says so)
    const q = (umriss && (await umriss(M))) || { was, hoehe },
      K = await IDAUGE.koerper(bild, { hoehe: q.hoehe, ...RAUMART.von(q.was) });
    S.ms = Math.round(performance.now() - t);
    // (what came out much deeper than broad and tall is a mistake of the depth, no thing)
    if (!K || !K.idx || K.idx.length < 300 || K.mass[2] > 4 * Math.max(K.mass[0], K.mass[1])) return null;
    // (nor is what falls to pieces, four chairs in a row or a chair before a hedge: raum_heil.js)
    if (K.eins < 0.85) return null;
    return (S.K = { ...K, M, bild });
  }

  async function umriss({ c, bild, punkte, maske }) {
    const U = await IDAUGE.raum(c, bild, punkte, maske);
    if (U) S.hier = true;
    return U && U.m ? IDFORM.schneide(U, null, c.width, c.height, 360) : null;
  }

  // from where the picture shows it, seen from its front, in degrees (the body was turned to stand square: raum_koerper.js dreh)
  const seite = K => Math.round((-(K.dreh || 0) * 180) / Math.PI);
  // … and a little round towards its front, so that one sees how deep it is
  const schraeg = K => -(K.dreh || 0) + (Math.abs(K.dreh || 0) < 0.15 ? -0.4 : 0.25 * Math.sign(K.dreh));

  // ---------------- it turns ----------------
  function buehne(K) {
    const c = IDBILD.flaeche(240, 200),
      g = c.getContext('2d'),
      ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
    c.className = 'dreht';
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', T('Das Ding aus dem Bild, räumlich'));
    c.title = T('Ziehen dreht es');
    let w = schraeg(K), // the angle that is wanted, the one that is seen
      zu = NaN,
      fragt = false,
      hand = null,
      ab = performance.now();
    async function male() {
      if (fragt || w === zu) return;
      fragt = true;
      const v = w,
        // (drawn larger than it is shown: soft edges)
        B = await IDAUGE.ansicht(K.bild, v, 330 * Math.min(1.5, window.devicePixelRatio || 1));
      fragt = false;
      if (!B) return;
      if (c.width !== B.b || c.height !== B.h) [c.width, c.height] = [B.b, B.h];
      g.putImageData(new ImageData(B.px, B.b, B.h), 0, 0);
      c.dataset.winkel = v.toFixed(2);
      zu = v;
      if (hand) male();
    }
    // two rounds, then it rests where one sees it best; whoever takes hold of it turns it
    const RUNDE = 9000;
    let v0 = w,
      weg = 0;
    function schritt() {
      // (the window is drawn anew at every change: gone is only what stays away)
      weg = c.isConnected ? 0 : weg + 1;
      if (weg > 40 || hand !== null) return;
      const t = (performance.now() - ab) / RUNDE;
      w = v0 + 2 * Math.PI * Math.min(2, t);
      if (c.isConnected && !document.hidden) male();
      if (t < 2) requestAnimationFrame(schritt);
    }
    if (ruhig) male();
    else requestAnimationFrame(schritt);
    c.addEventListener('pointerdown', e => {
      hand = [e.clientX, w];
      c.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    c.addEventListener('pointermove', e => {
      if (!hand || !e.buttons) return;
      w = hand[1] - (e.clientX - hand[0]) / 45;
      male();
    });
    return c;
  }

  // ---------------- as a thing that is kept ----------------
  async function stueck(K, { was, name, hoehe, farbe, url }) {
    const t = IDBILD.flaeche(K.tex.b, K.tex.h);
    t.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(K.tex.px), K.tex.b, K.tex.h), 0, 0);
    let karte = await IDBILD.blob(t, 'image/webp', 0.9);
    if (karte && karte.type !== 'image/webp') karte = await IDBILD.blob(t, 'image/jpeg', 0.92);
    const B = await IDAUGE.ansicht(K.bild, schraeg(K), 256),
      b = B && IDBILD.flaeche(B.b, B.h);
    if (b) b.getContext('2d').putImageData(new ImageData(B.px, B.b, B.h), 0, 0);
    return {
      art: 'modell',
      raum: true,
      hoehe,
      was,
      name,
      url,
      farbe,
      mass: K.mass.map(v => (v * hoehe) / K.mass[1]),
      bild: b && (await IDBILD.blob(b, 'image/png')),
      glb: [{ pos: K.pos.map(v => (v * hoehe) / K.mass[1]), nor: K.nor, uv: K.uv, far: null, idx: K.idx, stoff: { farbe: [LICHT, LICHT, LICHT], r: 0.88, m: 0, karte, normal: null, ns: [1, 1], rauh: null, alpha: 0, deck: 1, zwei: true, fest: 3 } }], // prettier-ignore
      dreiecke: [K.idx.length / 3, K.idx.length / 3],
    };
  }
  return { S, gleich, mache, umriss, seite, buehne, stueck };
})();
