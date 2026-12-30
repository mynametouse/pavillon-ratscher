// ===================== V64: a photo that lies compressed on the graphics card, on a canvas again (bildVon) =====================
// On a phone the photos of the models lie compressed on the graphics card (core/assets.js TEX2), and no canvas can draw such a picture: whoever recolours one – Hubert's tractor from red to
// green, his can to olive – got nothing, and it stayed as it came. The graphics card can draw it: once, dot by dot, onto a sheet of the same size, and from there it is read back.
//   bildVon(texture)       → an image or a canvas, to be drawn on another one
//   nachBild(texture, c)   → a texture with the canvas c in the place of this one's picture, everything else the same
//   kleinSpaeter(texture, n)  → a promise: this picture n × n, its bytes as in the file (from the card; for whoever only wants to know what colour it is)
//   leseSpaeter(target, x, y, w, h, px)   → a promise: px holds what is drawn on the target. The page goes on meanwhile; the ordinary reading waits until the card has drawn all it was asked for
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
// the picture of a texture on a sheet of w × h dots (scharf: its finest step, dot by dot) → the sheet; lies(sheet) reads it, then it is thrown away
function blatt(t, w, h, scharf, lies) {
  const R = window.GAME.R,
    ziel = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }),
    vorher = R.getRenderTarget(),
    m = new THREE.ShaderMaterial({
      uniforms: { tBild: { value: t } },
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
      // (a colour picture comes out as light: written down as it stood in the file)
      fragmentShader: `uniform sampler2D tBild; varying vec2 v; void main() { vec4 c = texture2D( tBild, v${scharf ? ', -16.0' : ''} );
        gl_FragColor = ${t.colorSpace === THREE.SRGBColorSpace ? 'vec4( mix( pow( c.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), c.rgb * 12.92, vec3( lessThanEqual( c.rgb, vec3( 0.0031308 ) ) ) ), c.a )' : 'c'}; }`,
      depthTest: false,
      depthWrite: false,
    }),
    q = new FullScreenQuad(m);
  R.setRenderTarget(ziel);
  q.render(R);
  const e = lies(R, ziel);
  R.setRenderTarget(vorher);
  q.dispose();
  m.dispose();
  if (e && e.finally) e.finally(() => ziel.dispose()).catch(() => {});
  else ziel.dispose();
  return e;
}
export function bildVon(t) {
  if (!t.isCompressedTexture) return t.image;
  const { width: w, height: h } = t.image,
    c = document.createElement('canvas'),
    px = new Uint8Array(w * h * 4);
  blatt(t, w, h, true, (R, z) => void R.readRenderTargetPixels(z, 0, 0, w, h, px));
  c.width = w;
  c.height = h;
  // (the first row read is the first row of the file: such a picture is never turned over)
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0);
  return c;
}
export const kleinSpaeter = (t, n) =>
  blatt(t, n, n, false, (R, z) => leseSpaeter(z, 0, 0, n, n, new Uint8Array(n * n * 4)));
export function leseSpaeter(ziel, x, y, w, h, px) {
  const R = window.GAME.R,
    gl = R.getContext(),
    p = R.readRenderTargetPixelsAsync(ziel, x, y, w, h, px);
  // (three leaves its buffer in the card's hand until the answer is there, and whoever reads in the ordinary way in between gets an error and a black picture)
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  return p;
}
export function nachBild(t0, c) {
  const t = new THREE.CanvasTexture(c);
  for (const k of ['name', 'mapping', 'channel', 'wrapS', 'wrapT', 'anisotropy', 'colorSpace', 'flipY', 'rotation'])
    t[k] = t0[k];
  for (const k of ['offset', 'repeat', 'center']) t[k].copy(t0[k]);
  return t;
}
