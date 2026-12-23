// ===================== v26-fluss: work between the pictures, in bites (HAEPPCHEN) =====================
// What follows a click on a garden – its things, its ground, what grows round it – is made between the pictures, a few milliseconds at a time, so that the picture
// goes on. Where a picture takes a second (no graphics card, or a very weak one) bites of six milliseconds would take minutes: there a bite may last a fifth of a
// picture, but never more than 90 ms.
//   HAEPPCHEN.ms(klein)   how long a bite may last now; klein: where the pictures come quickly
import { KERN } from './kern.js';
export const HAEPPCHEN = (() => {
  const L = [0, 0, 0]; // ms between the last pictures; the shortest of them counts – one long gap is a rest of the page
  let t = 0,
    i = 0;
  KERN.tick(() => {
    const n = performance.now();
    if (t) L[i++ % 3] = n - t;
    t = n;
  }, 'core/haeppchen');
  return { ms: klein => Math.max(klein, Math.min(90, Math.min(...L) / 5)) };
})();
