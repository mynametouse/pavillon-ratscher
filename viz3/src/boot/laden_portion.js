// ===================== V64: the first picture of a phone in small helpings (PORTION) =====================
// Apple's iPhone simulator, 30.12.2026: again and again the garden's graphics went away while it loaded or as soon as one walked. It was no crash and no lack of memory; Safari's own log says
// „GPUProcess … became unresponsive, terminating it“. The process that draws had not answered for some fifteen seconds, because all of the garden was handed to it in one go: 430 nets, 260 pictures,
// a hundred programs (each is finished only when something is drawn with it for the first time), the shadows – and then the same picture up to six times more, to see how fast the device is.
// GitHub's machines are slower than an iPhone. But a warm phone with a low battery is slow as well, and there the limit is the same. So on a phone or a tablet, and since V71 in Safari on a Mac
// (GERAET.portion):
//   abwarten(gl)            waits until everything asked for so far is drawn, without holding up the page → ms
//   bild(scene, gl, male)   draws the first picture a few things at a time and waits after each helping: every net, picture and program is there before the whole is drawn. male(): draws the scene
//   S                       { n helpings, ms, laengste } for the tests
// (gbau/gb_3d.js steige waits with abwarten too, V69b: a whole garden goes up as fast as it is drawn.)
// (render/render.js prepareGPU calls it; no speed test there: a phone gets the lightest level unless somebody chose another one)
import { LADETAKT } from './laden_takt.js';
export const PORTION = (() => {
  const S = { n: 0, ms: 0, laengste: 0, fehler: '' },
    VIEL = 24; // things at a time
  async function abwarten(gl, max = 9000) {
    if (!gl || !gl.fenceSync || gl.isContextLost()) return 0;
    const t0 = performance.now(),
      f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!f) return 0;
    gl.flush();
    while (performance.now() - t0 < max) {
      await LADETAKT.warte(6);
      if (window.LOAD) window.LOAD.alive = performance.now(); // (core/assets.js loads later)
      const s = gl.clientWaitSync(f, 0, 0);
      if (s !== gl.TIMEOUT_EXPIRED) break; // (done – or there is no answer any more)
    }
    gl.deleteSync(f);
    const ms = performance.now() - t0;
    S.laengste = Math.max(S.laengste, Math.round(ms));
    return ms;
  }
  async function bild(scene, gl, male) {
    const t0 = performance.now(),
      L = [];
    scene.traverseVisible(o => {
      if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material && o.layers.mask) L.push([o, o.layers.mask]);
    });
    try {
      for (const [o] of L) o.layers.mask = 0;
      for (let i = 0; i < L.length && !gl.isContextLost(); i += VIEL) {
        const T = L.slice(i, i + VIEL);
        for (const [o, m] of T) o.layers.mask = m;
        male();
        for (const [o] of T) o.layers.mask = 0;
        S.n++;
        await abwarten(gl);
      }
    } catch (e) {
      S.fehler = String((e && e.message) || e);
      console.warn('PORTION', e);
    } finally {
      for (const [o, m] of L) o.layers.mask = m;
    }
    S.ms = Math.round(performance.now() - t0);
  }
  return { S, abwarten, bild };
})();
window.PORTION = PORTION;
