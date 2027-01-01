// planer: one's own plot lights up beside the page (lazy/schau-….js, made by bauen3d.py): the canvas belongs to this worker, and so the light runs on while the page computes. (schau.js)
//   in: { cv, M, opt, schrift }  { foto: bitmap, kasten }  { los: ms (Date), tempo, weg: ms (Date) when the numbers go, or 0 }  { worte, sprache }  { halt: true }  { stand: true }        out: { stand }
import { SCHAUBILD } from './schau_bild.js';
const LAUF = { bilder: 0, kosten: 0, t: 0 };
let bild = null,
  los = 0,
  tempo = 1,
  weg = 0, // (then the film opens over them)
  an = false,
  zuletzt = 0;
const bald = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : f => setTimeout(f, 33),
  jetzt = () => performance.timeOrigin + performance.now();
// one frame after the other, no more than the machine has room for: what is loaded comes first
function schlag() {
  if (!an) return;
  const t = jetzt(),
    pause = LAUF.kosten < 12 ? 30 : LAUF.kosten < 22 ? 46 : LAUF.kosten < 45 ? 90 : 240;
  if (t - zuletzt < pause) return bald(schlag);
  zuletzt = t;
  LAUF.t = los ? (t - los) * tempo : 0;
  const a = performance.now(),
    geht = weg ? Math.min(1, Math.max(0, (t - weg) / 320)) : 0,
    weiter = bild.male(LAUF.t, t, 1 - geht) || (geht > 0 && geht < 1);
  LAUF.kosten += (performance.now() - a - LAUF.kosten) * (LAUF.bilder++ ? 0.12 : 1);
  if (weiter && (los || LAUF.bilder < 40)) bald(schlag);
  else an = false; // (everything stands there)
}
const male = () => an || ((an = true), schlag());
self.onmessage = ({ data: d }) => {
  if (d.cv) {
    bild = SCHAUBILD.neu(d.cv, d.M, d.opt);
    if (d.schrift && self.fonts)
      new FontFace('Schau', `url(${d.schrift})`, { weight: '600' }).load().then(f => (self.fonts.add(f), los && male()), () => 0); // prettier-ignore
  } else if (!bild) return;
  else if (d.foto) (bild.foto(d.foto, d.kasten), male());
  else if (d.los) {
    los = d.los;
    tempo = d.tempo || 1;
    weg = d.weg || 0;
    male();
    if (weg) setTimeout(male, Math.max(0, weg - jetzt()) + 30);
  } else if (d.sprache) (bild.sprich(d.worte, d.sprache), los && male());
  else if (d.halt) an = false;
  else if (d.stand) self.postMessage({ stand: { ...LAUF, foto: bild.mitFoto(), worte: bild.worte(), an } });
};
