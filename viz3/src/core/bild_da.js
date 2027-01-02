// ===================== 2.1.2027: did it arrive on the graphics card? (BILDDA) =====================
// A picture that goes up as a whole arrives. What goes up piece by piece into a larger one – a layer of the ground, the leaf of a plant on the plants' sheet – gets lost in Safari now and
// then, mostly the first pieces, and nobody is told: in Apple's simulator the lawn was black in eleven gardens of seventeen, and of a lavender nothing was to be seen
// (tools/handy/probe_bild.py). So whoever fills a picture piece by piece looks after it there, and sends once more what is missing.
//   BILDDA.an                       is that to be expected here: a phone, a tablet, Safari on a Mac (GERAET.portion)
//   BILDDA.fehlt(texture, points)   → a promise: those of the points [{ x, y, z: layer, stufe: level, voll }] that lie there empty, all four values 0 – with voll: that let anything through. The
//                                   page goes on meanwhile: the card writes the answer into a buffer and says when it has (boot/laden_portion.js abwarten). What cannot be asked is not missing
//   BILDDA.etc2()                   → false: pictures packed as ETC2 do not arrive here as they should. In Apple's simulator stone, wood, plaster and roofs were black from a few metres on, and clothes coloured
//                                   noise: of ETC2 the largest level is wrong there and the smaller ones are empty, of ASTC that is so for the colours (sRGB), what is unpacked is whole. Nobody has seen it on a
//                                   telephone, and nobody has to guess: before the first real picture goes up, one whose every level has a grey of its own says it (core/assets.js TEX2 then lets the
//                                   colours go up unpacked, 28 MB more on a phone). S.etc2: the answer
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
  function etc2() {
    if (S.etc2 !== undefined) return S.etc2;
    S.etc2 = true;
    const gl = R.getContext(),
      E = gl.getExtension('WEBGL_compressed_texture_etc'),
      B = 256,
      N = 9,
      soll = l => Math.min(255, 17 * (15 - l) + 2); // (four bits for each colour, and the block's smallest step on top)
    if (!E || !gl.texStorage2D) return true;
    const t = gl.createTexture(),
      ziel = gl.createTexture(),
      fb = gl.createFramebuffer(),
      netz = gl.createVertexArray(),
      p = gl.createProgram(),
      px = new Uint8Array((N + 1) * 4);
    try {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, N, E.COMPRESSED_SRGB8_ETC2, B, B);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST);
      for (let l = 0; l < N; l++) {
        const n = B >> l,
          d = new Uint8Array(Math.ceil(n / 4) ** 2 * 8);
        for (let i = 0; i < d.length; i += 8) d.fill(17 * (15 - l), i, i + 3);
        gl.compressedTexSubImage2D(gl.TEXTURE_2D, l, 0, 0, n, n, E.COMPRESSED_SRGB8_ETC2, d);
      }
      // (one point a level, and a last one without the picture: does the asking itself work?)
      for (const [art, x] of [
        [gl.VERTEX_SHADER, 'void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }'], // prettier-ignore
        [gl.FRAGMENT_SHADER, `precision highp float; uniform sampler2D s; out vec4 o; void main() { float l = floor(gl_FragCoord.x); vec3 c = textureLod(s, vec2(.5), l).rgb; o = vec4(l > ${N - 1}.5 ? vec3(.5) : mix(1.055 * pow(c, vec3(1. / 2.4)) - .055, c * 12.92, lessThan(c, vec3(.0031308))), 1.); }`], // prettier-ignore
      ]) {
        const h = gl.createShader(art);
        gl.shaderSource(h, '#version 300 es\n' + x);
        gl.compileShader(h);
        gl.attachShader(p, h);
        gl.deleteShader(h);
      }
      gl.linkProgram(p);
      gl.bindTexture(gl.TEXTURE_2D, ziel);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, N + 1, 1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ziel, 0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.useProgram(p);
      gl.bindVertexArray(netz);
      gl.viewport(0, 0, N + 1, 1);
      for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(k);
      gl.colorMask(true, true, true, true);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, N + 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      S.grau = [...px].filter((_, i) => i % 4 === 0);
      if (!gl.getError() && Math.abs(px[N * 4] - 128) < 4) S.etc2 = px.every((v, i) => i % 4 > 2 || i >= N * 4 || Math.abs(v - soll(i >> 2)) < 14); // prettier-ignore
    } catch (e) {
      S.fehler = String((e && e.message) || e);
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindVertexArray(null);
      gl.deleteFramebuffer(fb);
      gl.deleteVertexArray(netz);
      gl.deleteTexture(t);
      gl.deleteTexture(ziel);
      gl.deleteProgram(p);
      R.resetState();
    }
    return S.etc2;
  }
  return { S, an: GERAET.portion, fehlt, etc2 };
})();
window.BILDDA = BILDDA;
