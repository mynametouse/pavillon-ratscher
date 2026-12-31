// planer: the show while a garden loads, drawn beside the page (lazy/schau-….js, made by bauen3d.py). As a worker it owns the canvas and goes on while the page computes;
// a browser that cannot do that takes SCHAUBILD out of this same file into the page (schau.js).
//   in: { cv, M, opt, start }  then  { klick: [x, y] }  { dreh: dx, los }  { farben }  { ende: true }  { stand: true }        out: { da: true } with the first frame, { stand } when asked
import { SCHAUBILD } from './schau_bild.js';
export { SCHAUBILD };
// one frame after the other, no more than the machine has room for: what is loaded comes first
export const LAUF = { bilder: 0, kosten: 0 };
export function laufe(bild, jetzt, melde) {
  let zuletzt = -1e9,
    kosten = 8,
    an = true,
    erst = true;
  const bald = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : f => setTimeout(f, 33);
  (function schlag() {
    if (!an) return;
    bald(schlag);
    const t = jetzt(),
      pause = kosten < 12 ? 30 : kosten < 22 ? 46 : kosten < 45 ? 90 : 240;
    if (t - zuletzt < pause) return;
    zuletzt = t;
    const a = performance.now();
    bild.male(t);
    kosten += (performance.now() - a - kosten) * (erst ? 0 : 0.12);
    ((LAUF.bilder += 1), (LAUF.kosten = kosten));
    if (erst) ((erst = false), melde && melde());
  })();
  return () => (an = false);
}
if (typeof document === 'undefined') {
  let bild = null,
    jetzt = null;
  self.onmessage = ({ data: d }) => {
    if (d.cv) {
      jetzt = () => performance.timeOrigin + performance.now() - d.start;
      bild = SCHAUBILD.neu(d.cv, d.M, d.opt);
      laufe(bild, jetzt, () => self.postMessage({ da: true }));
    } else if (!bild) return;
    else if (d.klick) bild.klick(...d.klick, jetzt());
    else if (d.ende) bild.ende(jetzt());
    else if (d.farben) bild.farben(d.farben, jetzt());
    else if (d.stand) self.postMessage({ stand: { ...bild.stand(), ...LAUF } });
    else if ('dreh' in d) bild.dreh(d.dreh, d.los);
  };
}
