// ===================== Standbild wie ein Foto (16.12.2026): a still view is drawn again and again, each time a fraction of a pixel aside =====================
// Falko, 16.12.2026 (picked „Standbild wie ein Foto“, then „nur eine Sache schnell fertig“): when the camera stands, the picture should
// turn into a photo. Until now a still view was one full frame – leaves, fences, wires and roof edges stepped and shimmered (the
// composer's SMAA finds edges, not the holes of a leaf card), the half-resolution AO left a grain. Here every still frame of the
// composer is drawn again with the camera shifted by a fraction of a pixel (Halton 2, 3) and the frames are averaged in a texture of
// their own – after a dozen the edges are what a camera's lens would give, the leaves of the hedges and crowns stand calm, the AO's
// grain is gone. Nothing changes while the view moves: the first movement stops it, the moving frames are drawn as before.
//
// How it fits the frame loop (game/game.js, three marked lines): the first still frame after a movement is sample 0 of the average (no
// shift, so it looks exactly as before); while nothing asks for a frame, one more sample every frame until the tier's count (and
// about 1.2 s of the card's work for one still frame at most); a frame asked for by something animated (the water's ripples, a
// figure) while the camera stands adds a sample to a running average in the model and plan views (ripples look like a photo of a
// second's exposure, a far figure leaves no trail to see), and starts anew when walking (a figure next to you would leave a trail).
// Off: without a graphics card (software graphics draws a frame in seconds – the tests' browser; ?standbild=an switches it on
// there), ?nostandbild, the time journey's split view (RENDER.draw), a camera whose view is shifted by someone else.
// The composer renders into its own buffers for a sample (renderToScreen off), the sample goes into the average (two half-float
// targets, ping-pong), the average is copied to the screen; both little programs are compiled while loading – no shader program is
// added while the view stands. The camera's shift is taken back after every sample (cam.view as before).
// planer/scharf (2.1.2027): a phone draws its still picture four times as fine now (render/render.js sizeStill). There one target is enough, the card itself lays the sample over the average;
// and no sample is asked for while the card still works at the one before: what it took is known from a mark behind it (S.karte), and decides with the page's own time how many follow.
import * as THREE from 'three';
import { cam, OFFLINE, QS, R } from '../core/head.js';
import { LOAD, whenLoaded } from '../core/assets.js';
import { GLINFO, MOTION, RENDER, renderFrame, SPARSAM, warmUp } from './render.js';

const MAXN = { hoch: 16, mittel: 12, schnell: 8 }; // samples of one still view per tier
const S = {
  an: !OFFLINE && !QS.has('nostandbild') && (QS.get('standbild') === 'an' || !GLINFO.soft),
  k: 0, // samples in the average (0: none yet)
  n: 0, // how many this view gets
  t: 0, // when the last sample was drawn (performance.now)
  t0: 0, // when the still view began
  warten: 300, // ms after the still frame before the first extra sample (a pause between two drags draws nothing more)
  amin: 1 / 8, // the least weight of a new sample in the running average (model and plan views, while something animates)
  ms: 0, // one sample's time (running mean)
  karte: 0, // … and what the card took for the last one, on a phone (ms, as well as one can tell from one call of the browser to the next)
  limit: 200, // ms: a card that needs longer for one still frame gets no further samples (the frame loop would stand for seconds –
  // software graphics behind a test's renderer name, a weak device)
  proben: 0, // samples drawn since loading
  ansichten: 0, // still views that reached their count
  fehler: '',
};
let rtA = null,
  rtB = null;
const qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const blendM = new THREE.ShaderMaterial({
  name: 'standbild-mittel',
  uniforms: { tAcc: { value: null }, tNew: { value: null }, w: { value: 1 } },
  vertexShader: VS,
  fragmentShader:
    'uniform sampler2D tAcc; uniform sampler2D tNew; uniform float w; varying vec2 vUv;\n' +
    'void main() { gl_FragColor = mix( texture2D( tAcc, vUv ), texture2D( tNew, vUv ), w ); }',
  depthTest: false,
  depthWrite: false,
  toneMapped: false,
});
const copyM = new THREE.ShaderMaterial({
  name: 'standbild-zeigen',
  uniforms: { tAcc: { value: null } },
  vertexShader: VS,
  fragmentShader: 'uniform sampler2D tAcc; varying vec2 vUv; void main() { gl_FragColor = texture2D( tAcc, vUv ); }',
  depthTest: false,
  depthWrite: false,
  toneMapped: false,
});
// (a phone: so much of the sample as it counts, the rest of what lies there)
const legM = SPARSAM ? copyM.clone() : null;
if (legM)
  Object.assign(legM, {
    name: 'standbild-legen',
    blending: THREE.CustomBlending,
    blendSrc: THREE.ConstantAlphaFactor,
    blendDst: THREE.OneMinusConstantAlphaFactor,
  });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blendM);
quad.frustumCulled = false;
const qscene = new THREE.Scene();
qscene.add(quad);

// Halton (2, 3): well spread sub-pixel shifts, -0.5 … 0.5
function halton(i, b) {
  let f = 1,
    r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
}
const shift = k => (k === 0 ? [0, 0] : [halton(k, 2) - 0.5, halton(k, 3) - 0.5]);

function mode() {
  return (window.GAME && GAME.P && GAME.P.mode) || 'walk';
}
// may a sample be drawn now?
function bereit() {
  const C = RENDER.composer;
  if (!S.an || !LOAD.ready || !C || RENDER.draw) return false;
  if (cam.view && cam.view.enabled) return false; // someone else shifts the view
  return true;
}
function ziele(w, h) {
  if (rtA && rtA.width === w && rtA.height === h) return;
  if (rtA) rtA.dispose();
  if (rtB) rtB.dispose();
  const o = { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false };
  rtA = new THREE.WebGLRenderTarget(w, h, o);
  if (!SPARSAM) rtB = new THREE.WebGLRenderTarget(w, h, o);
  S.k = 0;
}
// one sample: the composer's picture with the camera shifted, into the average (weight a), the average onto the screen
function probe(a) {
  const C = RENDER.composer,
    t0 = performance.now();
  // the shift in pixels of the composer's own buffers (its picture is what is averaged)
  const W = C.readBuffer.width,
    H = C.readBuffer.height;
  const [jx, jy] = shift(S.k);
  if (jx || jy) cam.setViewOffset(W, H, jx, jy, W, H);
  C.renderToScreen = false;
  try {
    renderFrame('still');
  } finally {
    C.renderToScreen = true;
    if (jx || jy) cam.clearViewOffset();
  }
  const src = C.readBuffer;
  ziele(src.width, src.height);
  const prev = R.getRenderTarget(),
    ac = R.autoClear;
  try {
    if (legM) {
      quad.material = legM;
      legM.uniforms.tAcc.value = src.texture;
      legM.blendAlpha = S.k === 0 ? 1 : a;
      R.autoClear = false;
      R.setRenderTarget(rtA);
      R.render(qscene, qcam);
    } else {
      quad.material = blendM;
      blendM.uniforms.tAcc.value = rtA.texture;
      blendM.uniforms.tNew.value = src.texture;
      blendM.uniforms.w.value = S.k === 0 ? 1 : a;
      R.setRenderTarget(rtB);
      R.render(qscene, qcam);
      const t = rtA;
      rtA = rtB;
      rtB = t;
    }
    quad.material = copyM;
    copyM.uniforms.tAcc.value = rtA.texture;
    R.setRenderTarget(null);
    R.render(qscene, qcam);
  } finally {
    R.autoClear = ac;
    R.setRenderTarget(prev);
  }
  S.k++;
  S.t = performance.now();
  S.proben++;
  const dt = S.t - t0;
  S.ms = S.ms ? S.ms * 0.8 + dt * 0.2 : dt;
  if (SPARSAM) setzeMarke();
}
// a phone: a mark behind the sample in the row of the graphics, asked after at every call of the browser (schau), never waited for. The card was done somewhere between the last time the answer
// was no and now
let marke = null,
  markeT = 0,
  neinT = 0;
function setzeMarke() {
  const gl = R.getContext();
  if (marke || !gl.fenceSync) return;
  marke = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  markeT = neinT = performance.now();
}
function schau() {
  if (!marke) return;
  const gl = R.getContext(),
    jetzt = performance.now();
  if (!gl.isContextLost() && jetzt - markeT < 3000 && gl.clientWaitSync(marke, 0, 0) === gl.TIMEOUT_EXPIRED) {
    neinT = jetzt;
    return;
  }
  gl.deleteSync(marke);
  marke = null;
  S.karte = MOTION.stillKarte = (neinT + jetzt) / 2 - markeT;
}
// how many samples this still view gets: the tier's count, at most about 1.2 s of the card's work for one still frame
function anzahl() {
  const max = MAXN[RENDER.tier] || 8,
    one = Math.max(S.ms || MOTION.stillMs || 30, S.karte, 20);
  if (one > S.limit) return 1;
  return Math.max(4, Math.min(max, Math.round(1200 / one)));
}

export const STANDBILD = {
  S,
  // a still frame is due (game/game.js): drawn here as a sample – true, or false and the loop draws it as before. nurAnim: only
  // something animated asked for it while the camera stands (the water's ripples, core/assets.js DIRTY.echt false) – in the model and
  // plan views one more sample of a running average; after a change, a movement or when walking the average starts anew
  still(now, nurAnim) {
    if (!bereit()) return false;
    try {
      if (!nurAnim || mode() === 'walk' || S.k === 0) {
        S.k = 0;
        S.t0 = now;
        probe(1);
        S.n = anzahl(); // after sample 0: its time decides how many follow
      } else probe(Math.max(1 / (S.k + 1), S.amin)); // a new sample counts at least amin: the ripples are a short exposure
      return true;
    } catch (e) {
      S.fehler = String((e && e.message) || e);
      S.an = false;
      console.warn('Standbild aus', e);
      return false;
    }
  },
  // nothing asked for a frame (game/game.js): one more sample while this still view has fewer than its count
  weiter(now) {
    if (marke || S.k === 0 || S.k >= S.n || !bereit()) return false;
    if (now - S.t0 < S.warten) return false;
    if (Math.max(S.ms, S.karte) > S.limit) {
      S.n = S.k; // too slow for more (measured on the samples of this view)
      return false;
    }
    try {
      probe(1 / (S.k + 1));
      if (S.k >= S.n) S.ansichten++;
      return true;
    } catch (e) {
      S.fehler = String((e && e.message) || e);
      S.an = false;
      console.warn('Standbild aus', e);
      return false;
    }
  },
  schau, // every call of the browser (game/game.js)
  // the view moves: a moving frame was drawn – the average starts anew with the next still frame
  halt() {
    S.k = 0;
  },
  schalte(an) {
    S.an = !!an && !OFFLINE;
    S.k = 0;
  },
  state() {
    return {
      an: S.an,
      k: S.k,
      n: S.n,
      ms: +S.ms.toFixed(1),
      karte: Math.round(S.karte),
      proben: S.proben,
      ansichten: S.ansichten,
      ziel: rtA ? [rtA.width, rtA.height] : null,
      fehler: S.fehler,
    };
  },
};
window.STANDBILD = STANDBILD;
// both little programs while loading (warmUp: compiled into a target of 4 × 4), so a standing view adds none
// (the average into a half-float target like warmUp's; the copy onto the screen – three keys a program also by its target's colour space)
whenLoaded(() => {
  if (!S.an) return;
  try {
    quad.material = legM || blendM;
    warmUp(quad);
    quad.material = copyM;
    const prev = R.getRenderTarget();
    R.setRenderTarget(null);
    try {
      R.compile(qscene, qcam);
    } finally {
      R.setRenderTarget(prev);
    }
  } catch (e) {
    console.warn('Standbild: vorbereiten', e);
  }
});
