// ===================== 2.1.2027: did it arrive on the graphics card? (BILDDA) =====================
// A picture that goes up as a whole arrives. What goes up piece by piece into a larger one – a layer of the ground, the leaf of a plant on the plants' sheet – gets lost in Safari now and
// then, mostly the first pieces, and nobody is told: in Apple's simulator the lawn was black in eleven gardens of seventeen, and of a lavender nothing was to be seen
// (tools/handy/probe_bild.py). So whoever fills a picture piece by piece looks after it there, and sends once more what is missing.
//   BILDDA.an                       is that to be expected here: a phone, a tablet, Safari on a Mac (GERAET.portion)
//   BILDDA.fehlt(texture, points)   → a promise: those of the points [{ x, y, z: layer, stufe: level, voll }] that lie there empty, all four values 0 – with voll: that let anything through. The
//                                   page goes on meanwhile: the card writes the answer into a buffer and says when it has (boot/laden_portion.js abwarten). What cannot be asked is not missing
import { GERAET } from '../boot/geraet.js';
import { PORTION } from '../boot/laden_portion.js';
import { R } from './head.js';
export const BILDDA = (() => {
  const S = { fragen: 0, punkte: 0, leer: 0, fehler: '' };
  async function fehlt(t, punkte) {
    const gl = R.getContext(),
      w = R.properties.get(t).__webglTexture;
    if (!punkte.length || !w || gl.isContextLost()) return [];
    const puffer = gl.createBuffer(),
      fb = gl.createFramebuffer(),
      // (bound past three, which remembers what it has bound: put back at once)
      vorher = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),
      px = new Uint8Array(punkte.length * 4);
    try {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, puffer);
      gl.bufferData(gl.PIXEL_PACK_BUFFER, px.length, gl.STREAM_READ);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
      punkte.forEach(({ x, y, z = 0, stufe = 0 }, i) => {
        if (t.isDataArrayTexture) gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, w, stufe, z);
        else gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, w, stufe);
        gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, i * 4);
      });
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, vorher);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      await PORTION.abwarten(gl);
      if (gl.isContextLost()) return [];
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, puffer);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    } catch (e) {
      S.fehler = String((e && e.message) || e);
      return [];
    } finally {
      gl.deleteFramebuffer(fb);
      gl.deleteBuffer(puffer);
    }
    const L = punkte.filter((p, i) => (p.voll ? px[i * 4 + 3] < 250 : !(px[i * 4] | px[i * 4 + 1] | px[i * 4 + 2] | px[i * 4 + 3]))); // prettier-ignore
    S.fragen++;
    S.punkte += punkte.length;
    S.leer += L.length;
    return L;
  }
  return { S, an: GERAET.portion, fehlt };
})();
window.BILDDA = BILDDA;
