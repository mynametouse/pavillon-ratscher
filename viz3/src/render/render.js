// ---------------- rendering: one fixed pipeline (scene with ambient occlusion → tone mapping → SMAA) for every frame ----------------
// The quality tier (resolution, AO quality) is chosen once while the loading screen is up, by timing a few frames on this GPU; it never
// changes on its own while someone looks around (switching looked like flicker). The "Grafik" button cycles the tiers by hand.
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { SMAABlendShader, SMAAWeightsShader } from 'three/examples/jsm/shaders/SMAAShader.js'; // v25-fluss
import { N8AOPass } from 'n8ao';
import { LATE } from '../core/late.js';
import { SAVE } from '../core/save.js';
import { COARSE, BASE, cam, DPR, HQ0, OFFLINE, QS, R, scene, stage, VARIANT } from '../core/head.js';
import { b64bytes, CULL, FIGSH, GI, LM, LOAD, LOADLOG, markDirty, SV, VEG } from '../core/assets.js';
import { PHN } from '../core/geo.js';
import { GLCHECK } from '../core/detail.js';
import { pmrem, sun, sunDir } from '../garden/env.js';
import { LADEBILDER } from '../boot/laden_bilder.js'; // laden
import { LADESHADER } from '../boot/laden_shader.js'; // laden
import { LADESTUFE } from '../boot/laden_stufe.js'; // laden
import { OHNE3D } from '../boot/ohne_3d.js';
import { LADETAKT } from '../boot/laden_takt.js'; // v25-fluss
import { PORTION } from '../boot/laden_portion.js'; // V64
import { GERAET } from '../boot/geraet.js';
import { MATRIZEN } from '../core/matrizen.js'; // v25-fluss
import { PROGRAMME } from './programme.js'; // v25-fluss
import { FEINREIN } from './feinheit_rein.js'; // planer/scharf
// v25-fluss: three says „level zero“ in the smoothing of the edges with a bias, for Direct3D a lookup with screen derivatives: it unrolled the four searches
// along an edge. These pictures have one level – the same pixels
for (const S of [SMAAWeightsShader, SMAABlendShader])
  S.fragmentShader = S.fragmentShader.replace(/texture2D\( (\w+), (.+?), 0\.0 \)/g, 'textureLod( $1, $2, 0.0 )');
// V16b2: what draws the pictures. A software renderer (no graphics card: SwiftShader, Windows' "Microsoft Basic Render Driver", llvmpipe)
// draws every frame on the processor – seconds per frame at full size. There the lightest tier is set at once and nothing is timed:
// timing six frames per tier took minutes and looked like a hang at "100 %" (22.10.2026).
export const GLINFO = (() => {
  let r = '';
  try {
    const gl = R.getContext(),
      d = gl.getExtension('WEBGL_debug_renderer_info');
    r = String((d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
  } catch (e) {}
  return { renderer: r, soft: /swiftshader|basic render|llvmpipe|softpipe|software/i.test(r) };
})();
LATE.GLINFO = GLINFO;
window.GLINFO = GLINFO;
export const TIERS = {
  hoch: { label: 'hoch', pr: Math.min(DPR, 1.5), ao: 'Medium' },
  mittel: { label: 'mittel', pr: Math.min(DPR, 1.0), ao: 'Performance' },
  schnell: { label: 'schnell', pr: Math.min(DPR, 1.0) * 0.8, ao: null },
};
// planer/scharf (2.1.2027): a phone and a tablet draw finer than that, still and moving, as fine as their page is large (render/feinheit_rein.js dichte; sizeStill, sizeMotion). What these tiers
// say about points does not hold there. Not where the processor draws (the tests: four times the points take four times as long); ?fein=1 there too, ?fein=0 as it was
const FEIN = !OFFLINE && (QS.has('fein') ? QS.get('fein') !== '0' : GERAET.finger && !GLINFO.soft);
export const TIER_ORDER = ['hoch', 'mittel', 'schnell'];
export let TIER_USER = null;
try {
  const t = SAVE.raw('pav-tier');
  if (TIERS[t]) TIER_USER = t;
} catch (e) {}
if (OHNE3D.einfach) TIER_USER = 'schnell'; // (for this visit, nothing of it is kept)
// laden: what the test of the graphics card found on this machine last time – it holds from the first line on, the test is left out
// (V64: a phone or a tablet begins with the lightest level and is not timed, boot/laden_portion.js)
const GEMERKT = TIER_USER || OFFLINE || GERAET.finger ? null : LADESTUFE.lies(R);
export const RENDER = {
  tier: TIER_USER || (GEMERKT ? GEMERKT.tier : GERAET.finger ? 'schnell' : HQ0 ? 'hoch' : 'mittel'),
  composer: null,
  ao: null,
  rp: null,
  smaa: null,
  bench: null,
  // feat/zeitreise-regie: a frame drawn by someone else (the split screen of the time journey, zukunft/zk_regie_bild.js) – true when it drew
  /** @type {null | ((kind?: string) => boolean)} */
  draw: null,
  get hq() {
    return this.tier !== 'schnell';
  },
};
const seite = () => [
  Math.max(2, stage.clientWidth || window.innerWidth),
  Math.max(2, stage.clientHeight || window.innerHeight),
];
// the simple view stays at one point for one, and the soft shade in the corners takes as many buffers again (chosen by hand only)
const fein = () => (OHNE3D.einfach ? 1 : TIERS[RENDER.tier].ao ? 1.5 : undefined);
// … and its buffers are made for less memory (GERAET.leicht). Of a composer's two only the one the scene is drawn into needs a depth of its own, four bytes a point. three hands the two on from
// pass to pass and begins the next picture with whichever it ended with (three passes over the still picture: the other one each time), so every picture puts them back first. With the soft
// shade both keep theirs: what somebody holds in his hand is drawn after it (game/play.js)
export const SPARSAM = GERAET.leicht && !OFFLINE;
function sparsam(comp) {
  if (!SPARSAM) return;
  const male = comp.render;
  comp.render = function (dt) {
    this.writeBuffer = this.renderTarget1;
    this.readBuffer = this.renderTarget2;
    male.call(this, dt);
  };
  tiefe(comp, false);
}
function tiefe(comp, beide) {
  const t = comp.renderTarget1;
  if (!SPARSAM || t.depthBuffer === beide) return;
  t.depthBuffer = beide;
  t.dispose();
}
function buildComposer() {
  const [w, h] = seite();
  if (FEIN) R.setPixelRatio(FEINREIN.dichte(w, h, DPR, fein()).still);
  const comp = new EffectComposer(R);
  sparsam(comp);
  RENDER.composer = comp;
  const rp = new RenderPass(scene, cam);
  comp.addPass(rp);
  RENDER.rp = rp;
  try {
    const ao = new N8AOPass(scene, cam, w, h);
    ao.configuration.aoRadius = 0.4;
    ao.configuration.distanceFalloff = 1.0;
    ao.configuration.intensity = 2.2;
    ao.configuration.color = new THREE.Color(0x0d0b09);
    ao.configuration.gammaCorrection = false;
    // no extra transparency passes (they re-render the scene twice per frame); glass simply shows the AO of what is behind it
    ao.autoDetectTransparency = false;
    ao.configuration.transparencyAware = false;
    ao.configuration.halfRes = true;
    ao.configuration.depthAwareUpsampling = true;
    comp.addPass(ao);
    RENDER.ao = ao;
  } catch (e) {
    console.warn('AO aus', e);
    RENDER.ao = null;
  }
  comp.addPass(new OutputPass());
  comp.addPass(gradePass());
  try {
    const sm = new SMAAPass(w * R.getPixelRatio(), h * R.getPixelRatio());
    // (where an edge runs and how much of it a point takes: a byte each is what the method was made for, three takes two)
    if (SPARSAM) for (const t of [sm.edgesRT, sm.weightsRT]) t.texture.type = THREE.UnsignedByteType;
    comp.addPass(sm);
    RENDER.smaa = sm;
  } catch (e) {
    console.warn('SMAA aus', e);
  }
}
// photographic finish after tone mapping: a touch of contrast and colour (AgX alone is a little flat) and a soft lens vignette
export const GRADE = { contrast: { value: 1.06 }, sat: { value: 1.08 }, vig: { value: 0.32 }, lift: { value: 0.0 } };
// natur-stimmung: the mood of the moment (render/stimmung.js) – typed arrays, which three shares between the passes instead of cloning
// them: a (colour, contrast, corners, brightness), s the tint of the shade, l of the light; all ones: the picture as before
export const STIMFARBE = {
  a: new Float32Array([1, 1, 1, 1]),
  s: new Float32Array([1, 1, 1]),
  l: new Float32Array([1, 1, 1]),
};
function gradePass() {
  return new ShaderPass({
    uniforms: Object.assign(
      {
        tDiffuse: { value: null },
        stA: { value: STIMFARBE.a },
        stS: { value: STIMFARBE.s },
        stL: { value: STIMFARBE.l },
      }, // natur-stimmung
      GRADE
    ),
    vertexShader:
      'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float contrast, sat, vig, lift; uniform vec4 stA; uniform vec3 stS, stL; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 x = c.rgb; float l = dot(x, vec3(0.2126, 0.7152, 0.0722));
      x *= mix(mix(stS, stL, smoothstep(0.12, 0.62, l)), vec3(1.0), clamp((x.r - x.b - 0.12) * 3.0, 0.0, 0.85) * step(stS.r, 0.95)) * stA.w; l = dot(x, vec3(0.2126, 0.7152, 0.0722));
      // v25-blick: warm sun and blue sky together turn grey things violet in the evening (gravel, tin, bark) – nothing out there is; petals (strong colours) stay
      float hi = max(x.r, max(x.g, x.b)), lila = max(0.0, min(x.r, x.b) - x.g); x.g += 0.8 * lila * (1.0 - smoothstep(0.16, 0.38, (hi - x.g) / max(hi, 0.01)));
      x = mix(vec3(l), x, sat * stA.x); x = (x - 0.5) * contrast * stA.y + 0.5 + lift; vec2 d = vUv - 0.5; x *= 1.0 - vig * stA.z * dot(d, d) * 1.4;
      gl_FragColor = vec4(clamp(x, 0.0, 1.0), c.a); }`,
  });
}
buildComposer();
// ---- motion quality: while the camera moves, frames come from a cheaper path (lower resolution, no ambient occlusion, no SMAA);
// as soon as it stands still for a moment, one full-quality frame. The motion resolution adapts to the measured frame rate (target ≥ 50 fps). ----
export const MLEVELS = [0, 1.0, 0.85, 0.72, 0.6, 0.5]; // 0 = moving frames in full quality (fast GPUs); then resolution factors of the still quality (on a phone: sizeStill)
// which of them: render/feinheit_rein.js judges it by the distance of the moving pictures, and whether the last step brought anything. A phone never moves in full quality by itself
const REGLER = FEINREIN.regler({ letzte: MLEVELS.length - 1, ...(FEIN && { erste: 1, geduld: 2, gegen: true }) });
export const MOTION = {
  comp: null,
  level: 2,
  lastMove: -1e9,
  bis: -1e9, // V39b: until then the picture counts as moving though the camera stands (a film runs: gg/gg_fertigung_block.js); else people in it move a dozen times a second
  stillDue: false,
  lastStill: -1e9,
  stillMs: 30,
  stillKarte: 0, // planer/scharf: what the card itself takes for a still picture, where somebody asked (render/standbild.js, a phone)
  sig: new Float64Array(8),
  frames: 0,
  // feat/cockpit: the player's choice „Beim Bewegen“ (null: automatic) and the level the automatic chose at load (setMotionUser)
  user: null,
  auto: 2,
};
function buildMotion() {
  const comp = new EffectComposer(R);
  comp.addPass(new RenderPass(scene, cam));
  comp.addPass(new OutputPass());
  comp.addPass(gradePass());
  sparsam(comp);
  MOTION.comp = comp;
  sizeMotion();
}
// planer/scharf: how finely a phone draws the page as large as it is now: the still picture, and the steps of the moving one as parts of it. Called with every change of size (game/camera.js
// resize) and of tier. What was made for the other way round goes with it: every buffer of another size gives back what it had (three: setSize), the average of the still picture too
// (render/standbild.js)
export function sizeStill() {
  if (!FEIN) return;
  const D = FEINREIN.dichte(...seite(), DPR, fein()),
    C = RENDER.composer;
  for (const k in TIERS) TIERS[k].pr = D.still;
  MLEVELS.splice(0, MLEVELS.length, 0, ...D.bewegt.slice(1).map(v => v / D.still));
  REGLER.S.letzte = MLEVELS.length - 1;
  MOTION.level = Math.min(MOTION.level, MLEVELS.length - 1);
  if (C && C._pixelRatio !== D.still) C.setPixelRatio(D.still);
  if (R.getPixelRatio() !== D.still) R.setPixelRatio(D.still);
}
export function sizeMotion() {
  if (!MOTION.comp) return;
  const [w, h] = seite();
  const f = MLEVELS[MOTION.level] || 1;
  MOTION.comp.setPixelRatio(OFFLINE ? 1 : Math.max(0.42, TIERS[RENDER.tier].pr * f));
  MOTION.comp.setSize(w, h);
}
function setMotionLevel(l) {
  l = Math.max(0, Math.min(MLEVELS.length - 1, l));
  if (l === MOTION.level) return;
  MOTION.level = l;
  sizeMotion();
}
// feat/cockpit: Menü → Einstellungen → Grafik „Beim Bewegen“ (vehicles/cockpit_set.js): null = automatic (the level follows the frame rate,
// motionTrack), else a fixed level of MLEVELS – at once after the load, during it at the end of prepareGPU (the motion path is compiled first)
export function setMotionUser(l) {
  MOTION.user = l == null || !Number.isFinite(l) ? null : Math.max(0, Math.min(MLEVELS.length - 1, Math.round(l)));
  if (!LOAD.ready || OFFLINE) return;
  setMotionLevel(MOTION.user != null ? MOTION.user : MOTION.auto);
  REGLER.neu();
  markDirty(true);
}
// camera signature: did the view change since the last frame?
export function camMoved() {
  const s = MOTION.sig,
    p = cam.position,
    q = cam.quaternion,
    v = [p.x, p.y, p.z, q.x, q.y, q.z, q.w, cam.fov];
  let m = false;
  for (let i = 0; i < 8; i++) {
    if (Math.abs(v[i] - s[i]) > 1e-5) m = true;
    s[i] = v[i];
  }
  return m;
}
// a moving picture comes: the resolution follows the distance of the last thirty (render/feinheit_rein.js)
export function motionTrack(now) {
  // feat/cockpit: a level chosen by hand stays
  const fest = TIER_USER === 'fix' || MOTION.user != null,
    l = REGLER.bild(now, MOTION.level, now < MOTION.bis, fest);
  if (!fest) setMotionLevel(l);
}
// planer/scharf: the page's own work for a moving picture (ms), and how often the browser calls while nothing is drawn: two calls without a picture between them (game/game.js)
export const motionWork = ms => REGLER.arbeit(ms);
let rufT = 0,
  rufN = -1;
export function ruf(now) {
  REGLER.takt(rufT && rufN === MOTION.frames ? now - rufT : 0);
  rufT = now;
  rufN = MOTION.frames;
}
buildMotion();
// the sun's shadow map size the page started with (garden/env.js: 4096² on computers, 2048² on phones and tablets)
const SHS0 = sun.shadow.mapSize.x;
export function applyTier(name, save) {
  const T = TIERS[name] || TIERS.mittel;
  RENDER.tier = name;
  sizeStill();
  // V17g: below „hoch“ a smaller sun shadow map (2048², „schnell“ 1024²: onboard graphics fill every texel of each new one), the trees'
  // coarser levels and the thinner lawn nearer, small things drawn less far
  {
    const n = OFFLINE ? SHS0 : name === 'hoch' ? SHS0 : name === 'mittel' ? Math.min(SHS0, 2048) : 1024;
    if (sun.shadow.mapSize.x !== n) {
      sun.shadow.mapSize.set(n, n);
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
    }
    VEG.lodK = OFFLINE || name === 'hoch' ? 1 : name === 'mittel' ? 0.8 : 0.6;
    CULL.k = OFFLINE || name === 'hoch' ? 1 : name === 'mittel' ? 0.75 : 0.55;
    VEG.last.set(1e9, 0, 0);
    CULL.last.set(1e9, 0, 0);
  }
  const aoOn = !!(T.ao && RENDER.ao);
  if (RENDER.ao) {
    RENDER.ao.enabled = aoOn;
    if (aoOn) RENDER.ao.setQualityMode(T.ao);
  }
  if (RENDER.composer) tiefe(RENDER.composer, aoOn);
  if (RENDER.rp) RENDER.rp.enabled = !aoOn;
  // garten-echt (16.12.2026): the still picture is computed at the composer's own pixel ratio (set once at the start) – on „schnell“ a
  // smaller canvas (0.8) only blurred it without saving work; moving pictures keep the tier's smaller size (sizeMotion)
  R.setPixelRatio(
    OFFLINE ? 1 : Math.max(T.pr, RENDER.composer && RENDER.composer._pixelRatio ? RENDER.composer._pixelRatio : T.pr)
  );
  if (save) {
    TIER_USER = name;
    try {
      SAVE.setRaw('pav-tier', name);
    } catch (e) {}
  }
  if (window._resize) window._resize();
  sizeMotion();
  markDirty(true); // a new shadow map (its size may have changed)
}
export function setQuality(v) {
  const name = typeof v === 'string' ? v : v ? 'hoch' : 'schnell';
  applyTier(name, true);
}
export function nextTier() {
  const i = TIER_ORDER.indexOf(RENDER.tier);
  setQuality(TIER_ORDER[(i + 1) % TIER_ORDER.length]);
}
applyTier(RENDER.tier, false);
export function renderFrame(kind) {
  MOTION.frames++; // feat/cockpit: frames drawn (the frame-rate counter, vehicles/cockpit_set.js)
  if (window.PREFRAME) window.PREFRAME();
  if (window.FIGSHADOW) window.FIGSHADOW();
  if (RENDER.draw && RENDER.draw(kind)) return; // feat/zeitreise-regie: the time journey draws its frame (one world or the split)
  MATRIZEN.S.bewegt = kind === 'motion'; // v25-fluss: a moving picture does not ask after what is hidden and still
  // (a picture of the loop may leave something for the next one, a complete one may not)
  MATRIZEN.S.schleife = kind !== undefined && LOAD.ready;
  PROGRAMME.S.prueft = PROGRAMME.S.an && kind !== undefined && (LOAD.ready || PROGRAMME.S.offen0); // … and none of the loop's pictures waits for a shader program
  if (kind === 'motion' && MOTION.level > 0 && MOTION.comp) MOTION.comp.render();
  else if (RENDER.composer) RENDER.composer.render();
  else R.render(scene, cam);
  MATRIZEN.S.bewegt = MATRIZEN.S.schleife = PROGRAMME.S.prueft = false;
}
MATRIZEN.szene(scene); // v25-fluss
{
  // v25-fluss: may this kind of picture be read back? three asks the graphics card anew at every question (insekten_wiese.js: several a second),
  // and the page stands still until the card has worked off all that waits. The answer never changes.
  const C = R.capabilities;
  for (const k of ['textureFormatReadable', 'textureTypeReadable']) {
    const f = C[k],
      ja = new Set();
    C[k] = t => {
      if (ja.has(t)) return true;
      const a = f(t);
      if (a) ja.add(t);
      return a;
    };
  }
  C.textureTypeReadable(THREE.HalfFloatType); // (asked now, while nothing waits yet)
  C.textureTypeReadable(THREE.FloatType);
}
// ---- GPU preparation while the loading screen is visible: compile every shader in parallel, upload every texture, then time a few frames ----
const nextFrame = () => LADETAKT.bild(); // v25-fluss: also while nobody looks
if (GLINFO.soft) PROGRAMME.aus(); // v25-fluss: no graphics card – everything made before the first picture, as before
// V16b3: decided at once, not only after loading – every frame on a software renderer is cheap from the start
if (GLINFO.soft && !TIER_USER && !OFFLINE && RENDER.tier !== 'schnell') applyTier('schnell', false);
// and the sun's shadow map smaller and with the plain filter there: its one-time drawing took ~14 s on a PC without graphics card
if (GLINFO.soft && !OFFLINE) {
  R.shadowMap.type = THREE.PCFShadowMap;
  if (sun.shadow.mapSize.x > 1024) sun.shadow.mapSize.set(1024, 1024);
}
// v25-fluss: before the page opens the pictures go without what has no shader program yet, too (render/programme.js)
const vorab = () => (PROGRAMME.S.offen0 ? 'still' : undefined);
function timeOne() {
  const gl = R.getContext(),
    px = new Uint8Array(4),
    a = performance.now();
  renderFrame(vorab());
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  return performance.now() - a;
}
function timeFrames(n) {
  const gl = R.getContext(),
    px = new Uint8Array(4),
    ts = [],
    t0 = performance.now();
  for (let i = 0; i < n + 2; i++) {
    const a = performance.now();
    renderFrame(vorab());
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    if (i >= 2) ts.push(performance.now() - a);
    if (ts.length && performance.now() - t0 > 600) break; // v25-fluss: a slow card has shown it by now
  }
  ts.sort((a, b) => a - b);
  return ts[Math.floor(ts.length / 2)];
}
// V71: how long one picture takes, without reading it back: the page waits for a mark in the row of the graphics (boot/laden_portion.js), some milliseconds more than it really was
async function zeitOhneHalt(n) {
  const ts = [];
  for (let i = 0; i < n + 1; i++) {
    LOAD.alive = performance.now();
    renderFrame(vorab());
    ts.push(await PORTION.abwarten(R.getContext()));
    if (ts[i] > 400) return ts[i];
  }
  ts.shift(); // (the first one still brings along what was not there yet)
  ts.sort((a, b) => a - b);
  return ts[Math.floor(ts.length / 2)];
}
// V16b3: nothing in the preparation may block the page for long. On Windows every shader goes through Direct3D's compiler (0.3–1.4 s each
// on a PC without graphics card, 129 programs), and the old "one frame with everything" uploaded ~300 megapixels of textures in one go
// (65 s there) – the page froze for minutes at "100 %" (Falko, 22.10.2026). Now: shaders compile in the background with a count on the
// loading screen (KHR_parallel_shader_compile: readiness is asked without waiting), textures go up one by one between short pauses, and a
// software renderer uploads only what the first picture shows (the rest when it comes into view). LOAD.alive marks progress: the boot
// fallback opens the page only when nothing has moved for a while, never in the middle of a running step.
const sleep = ms => LADETAKT.warte(ms); // v25-fluss
// V16b4: compile() of the whole scene handed every program to the driver in one go and the page waited until the GPU process had taken
// them all – half a minute frozen on the test PC, minutes on Falko's laptop, and the screen still said „Modell wird aufgebaut …“ (the new text
// is only painted after the task). Now object by object: a few new programs, then wait (without blocking) until the driver has them, paint
// the count, go on. The same programs as before, in the render-target variant the composer uses.
async function compileShown(say, vorBild) {
  const gl = R.getContext(),
    ext = gl.getExtension('KHR_parallel_shader_compile');
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  // one object per material (compile() walks the whole scene for its lights on every call: objects whose materials have a program already
  // are skipped), at the end one pass over everything for the few variants left (instanced, skinned …)
  // laden: first the shadow's programs of the finished pavilion, then the garden is set up as it will be shown (vorBild, boot/boot.js) – before the
  // world takes its next step (game/game.js), so that what follows the building phase (the lawn's map) is worked out once
  LADESHADER.schatten(rt);
  if (vorBild) vorBild();
  // v25-fluss: where the driver works beside the page the loading screen waits only for what the first pictures show (render/programme.js makes the rest
  // behind the start screen)
  const bilder = () => {
      LATE.applyCam();
      renderFrame();
      renderFrame('motion');
    },
    sicht = PROGRAMME.S.an ? LADESHADER.sicht(bilder) : null,
    hell = sicht && sicht.size > 20 ? [...sicht.values()].sort((a, b) => b[3] - a[3]) : null, // the largest things first
    gross = hell && hell.filter(x => x[3] > PROGRAMME.GROSS);
  const objs = [],
    seen = new Set(),
    mats = o => (Array.isArray(o.material) ? o.material : [o.material]);
  if (gross) objs.push(...gross);
  else
    scene.traverse(o => {
      if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material && mats(o).some(m => m && !seen.has(m))) {
        mats(o).forEach(m => seen.add(m));
        objs.push(o);
      }
    });
  const has = o =>
    mats(o).every(m => {
      const mp = m && R.properties.get(m);
      return !m || (mp && mp.programs && mp.programs.size);
    });
  // laden: compile() looks through its whole target scene for the lamps, every time – some ten thousand things, once per material. Here the scene
  // stands in for itself with its lamps alone (its light, sky and haze are the real ones')
  const lampen = [];
  scene.traverseVisible(o => {
    if (o.isLight) lampen.push(o);
  });
  const buehne = Object.create(scene, { traverseVisible: { value: f => lampen.forEach(f) } });
  const progs = () => R.info.programs || [],
    ready = p => {
      if (p._pavReady) return true;
      try {
        if (
          ext
            ? gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR)
            : (gl.getProgramParameter(p.program, gl.LINK_STATUS), true)
        )
          p._pavReady = true;
      } catch (e) {
        p._pavReady = true;
      }
      return !!p._pavReady;
    };
  const tell = i => {
    LOAD.alive = performance.now();
    say && say('Grafik wird vorbereitet … Shader ' + Math.min(i, objs.length) + ' von ' + objs.length);
  }; // counted by material
  // the new programs: with the extension ask without waiting until they are done; without it the driver finishes each one when asked
  const settle = async (fresh, i) => {
    if (ext) {
      const w0 = performance.now();
      while (fresh.some(p => !ready(p))) {
        tell(i);
        await sleep(30);
        if (performance.now() - w0 > 30000) {
          console.warn('compile: a program takes > 30 s');
          break;
        }
      }
    } else
      for (const p of fresh) {
        const a = performance.now();
        ready(p);
        if (performance.now() - a > 40) {
          tell(i);
          await sleep(0);
        }
      }
  }; // one at a time, a breath after a slow one
  // farb-buendel (22.12.2026): with the extension the driver compiles on several cores at once – always as many programs under way as it can
  // work on (three quarters of the cores, 3 to 8), a new one as soon as one is done. Before, three were handed over and all three waited
  // for: 195 s for 160 programs on a laptop with four cores. (Phones keep three: memory.)
  const zugleich = COARSE ? 3 : Math.max(3, Math.min(8, Math.round((navigator.hardwareConcurrency || 4) * 0.75)));
  let i = 0,
    unterwegs = [];
  const platz = async i => {
    const w0 = performance.now();
    while (unterwegs.length >= zugleich && performance.now() - w0 < 30000) {
      unterwegs = unterwegs.filter(p => !ready(p));
      if (unterwegs.length < zugleich) break;
      tell(i);
      await sleep(12);
    }
    if (unterwegs.length >= zugleich) {
      console.warn('compile: a program takes > 30 s');
      unterwegs = [];
    }
  };
  while (i < objs.length) {
    // a portion: objects until as many new programs were made as there is room for, or 30 ms have passed
    const n0 = progs().length,
      frei = ext ? Math.max(1, zugleich - unterwegs.length) : 1,
      t0 = performance.now();
    try {
      R.setRenderTarget(rt);
      while (i < objs.length && progs().length - n0 < frei && performance.now() - t0 < 30) {
        if (gross) LADESHADER.uebersetze(objs[i][0], objs[i][1], objs[i][2], buehne);
        else if (!has(objs[i])) R.compile(objs[i], cam, buehne);
        i++;
      }
    } catch (e) {
      console.warn('compile', e);
      i++;
    } finally {
      R.setRenderTarget(null);
    }
    if (ext) {
      unterwegs.push(...progs().slice(n0));
      await platz(i);
    } else await settle(progs().slice(n0), i);
    tell(i);
    await sleep(0);
  }
  if (ext) await settle(unterwegs, objs.length);
  if (gross) {
    // v25-fluss: the shadow's programs and the passes' are waited for too; then what is small in the first view, and all the rest, is written down
    const n0 = progs().length;
    LADESHADER.schatten(rt);
    LADESHADER.bild(bilder);
    const noetig = new Set(progs().slice(n0));
    for (const [, m] of gross) {
      const mp = R.properties.get(m);
      if (mp.programs) for (const p of mp.programs.values()) noetig.add(p);
    }
    await settle(
      [...noetig].filter(p => !p._pavReady),
      objs.length
    );
    const L = hell.slice(gross.length),
      da = new Set(sicht.keys());
    scene.traverse(o => {
      if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material || !o.geometry) return;
      const a = LADESHADER.art(o, o.geometry);
      for (const m of mats(o)) {
        const k = m && m.uuid + '|' + a;
        if (!m || da.has(k)) continue;
        da.add(k);
        L.push([o, m, o.geometry]);
      }
    });
    PROGRAMME.rest(L.concat(LADESHADER.DAZU), () => performance.now() - MOTION.lastMove > 400);
    PROGRAMME.S.offen0 = true; // (the first pictures go without what is not there yet)
    LOADLOG.note(
      'Shader: ' +
        noetig.size +
        ' für das erste Bild (' +
        gross.length +
        ' von ' +
        hell.length +
        ' Materialien), ' +
        L.length +
        ' danach',
      true
    );
  } else {
    // (laden: one thing for every way a material is drawn – plain, instanced, skinned … – not all ten thousand)
    const da = new Set(),
      rest = [];
    scene.traverse(o => {
      if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material || !o.geometry) return;
      const a = LADESHADER.art(o, o.geometry);
      let neu = false;
      for (const m of mats(o)) {
        const k = m && m.uuid + '|' + a;
        if (m && !da.has(k)) {
          da.add(k);
          neu = true;
        }
      }
      if (neu) rest.push(o);
    });
    try {
      R.setRenderTarget(rt);
      R.compile({ traverse: f => rest.forEach(f), traverseVisible() {} }, cam, scene);
    } catch (e) {
      console.warn('compile', e);
    } finally {
      R.setRenderTarget(null);
    }
    // laden: the shadow's programs too, now for the garden as it will be shown, and those of the passes over the picture – made with the others
    // instead of one by one in the first picture
    LADESHADER.schatten(rt);
    LADESHADER.bild(bilder);
    for (const mach of LADESHADER.DAZU) {
      const n0 = progs().length;
      try {
        mach();
      } catch (e) {
        console.warn('compile', e);
      }
      await settle(progs().slice(n0), objs.length); // altlasten: what no thing of the scene has
    }
    await settle(
      progs().filter(p => !p._pavReady), // laden: those asked for while the files came as well (LADESHADER.frueh)
      objs.length
    );
  }
  tell(objs.length);
  rt.dispose();
}
// (laden: which textures – everything's, or only those of what the camera sees – apart from the upload)
function texturesOf(seenOnly) {
  const set = new Set(),
    add = t => {
      if (t && t.isTexture && !t.isRenderTargetTexture && t.image && (t.image.width || t.image.data || t.image.length))
        set.add(t);
    };
  let fr = null;
  if (seenOnly) {
    LATE.applyCam();
    cam.updateMatrixWorld();
    fr = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    );
  }
  (fr ? scene.traverseVisible : scene.traverse).call(scene, o => {
    if (fr && (o.isMesh || o.isPoints || o.isLine) && o.frustumCulled && !fr.intersectsObject(o)) return;
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) {
      for (const k in m) {
        const v = m[k];
        if (v && v.isTexture) add(v);
      }
      // (laden: with the ones a material adds to its shader itself – the ground's aerial photos, 3072 × 3072: they used to be unpacked in the first
      // picture)
      const un = m.uniforms || (m && R.properties.get(m).uniforms);
      if (un)
        for (const k in un) {
          const u = un[k];
          if (u && u.value) Array.isArray(u.value) ? u.value.forEach(add) : add(u.value);
        }
    }
  });
  return [...set];
}
async function uploadTextures(say, seenOnly) {
  // (natur-start: not what went up already, beside the shaders)
  const list = texturesOf(seenOnly).filter(t => R.properties.get(t).__version !== t.version);
  let n = 0,
    slice = performance.now();
  const hoch = LADEBILDER.reihe(list); // laden: the next pictures are unpacked beside the page meanwhile
  for (const t of list) {
    try {
      await hoch(n, () => R.initTexture(t));
    } catch (e) {}
    n++;
    if (performance.now() - slice > 40) {
      LOAD.alive = performance.now();
      say && say('Grafik wird vorbereitet … Texturen ' + n + ' von ' + list.length);
      if (GERAET.portion)
        await PORTION.abwarten(R.getContext()); // (V64: what is asked for does not pile up)
      else await sleep(0);
      slice = performance.now();
    }
  }
  return list.length;
}
// A figure or thing that comes later (the village's people, the traffic, the passengers, the zombie night): its programs made when it is
// built – in the render-target variant the composer uses, as compileShown does at load – not in the first frame that shows it (the
// people's hair and lashes, „f0xx_opacity“, cost a hitch there and a new program in several tests, 6.11.2026). Cheap when the programs exist.
// compile(), not compileAsync(): the async one polls every material's program in its own setTimeout, and a material disposed meanwhile (a
// figure switched or unloaded) throws there – „reading 'isReady'“, a page error nobody can catch (feat/strategie's test, 6.11. ~2:00).
// compile() starts the same compiles; where the driver compiles in parallel (KHR_parallel_shader_compile) it finishes them in the background.
let warmRT = null;
// ankunft: the thing comes over the network at a time of its own (a person, the tractor); its programs are marked, so that a test that counts the
// programs of its own topic can leave them out (feat/ruckler; they are made here, not in the frame that shows the thing)
export function warmUp(obj, ankunft) {
  if (!obj) return;
  const vorher = ankunft ? new Set(R.info.programs) : null;
  try {
    if (!warmRT) warmRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    const prev = R.getRenderTarget();
    R.setRenderTarget(warmRT);
    try {
      R.compile(obj, cam, scene);
    } finally {
      R.setRenderTarget(prev);
    }
    if (vorher) for (const p of R.info.programs) if (!vorher.has(p)) p.pavAnkunft = true;
  } catch (e) {
    console.warn('warmUp', e);
  }
}
// laden: vorBild is called once every program of the scene is asked for and before the first picture is prepared
export async function prepareGPU(say, vorBild) {
  const t0 = performance.now(),
    step = t => say && say('Grafik wird vorbereitet … ' + t);
  const soft = GLINFO.soft && !TIER_USER && !OFFLINE;
  if (soft) {
    applyTier('schnell', false);
    LATE.resize();
    RENDER.bench = { soft: 1 };
  }
  // V16b4: the light way (as for a software renderer) on every device: only the textures in view, no frame of everything – that frame was
  // seconds of GPU work on a laptop, enough for a driver reset, and the full upload is too much graphics memory for a phone
  const qp = (location.search.match(/[?&]prep=(lite|full)/) || [])[1],
    mobile =
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // (Falko's laptop hung while loading, 22.10.2026; ?prep=full for comparisons)
  const lite = !OFFLINE && (soft || qp !== 'full');
  RENDER.lite = lite;
  LOADLOG.note(
    'Vorbereitung ' +
      (lite ? 'sparsam' : 'voll') +
      (mobile ? ' (Mobilgerät)' : '') +
      (LOADLOG.prev ? ' (nach abgebrochenem Versuch)' : ''),
    true
  );
  // 1) all scene materials in the render-target variant the composer uses – in the background, the count on the loading screen
  step('Shader');
  LOAD.alive = performance.now();
  // laden: what only the finished pavilion shows is not waited for any more – its pictures go up one by one when the page is open (LADEBILDER.nach)
  let spaeter = [];
  // natur-start: while the driver makes the programs the page mostly waits. The pictures of the first view go up meanwhile, unpacked by the browser's helpers; what only a finished shader
  // names (the ground's aerial photos) follows afterwards as before. Not on a phone: there one thing after the other (memory). ?nachbilder: all of them afterwards
  let nebenher = null;
  const neben = lite && PROGRAMME.S.an && !GERAET.portion && !/[?&]nachbilder\b/.test(location.search);
  await compileShown(say, () => {
    if (lite && !soft && vorBild) spaeter = texturesOf(true);
    if (vorBild) vorBild();
    if (neben) nebenher = uploadTextures(null, true).catch(e => console.warn('laden: Bilder nebenher', e));
  });
  if (nebenher) RENDER.texNeben = await nebenher;
  // 2) textures to the GPU one by one; then (hardware) one frame with culling off for the shadow-map programs and post passes, with the hidden
  //    design variant shown for this one frame (switching variants later uploads nothing). A software renderer skips both: every texture
  //    there costs a second, and a frame of everything many more – the first picture comes first, the rest when it is seen
  if (!lite) {
    RENDER.texN = await uploadTextures(say);
    step('erstes Bild');
    LOAD.alive = performance.now();
    await nextFrame();
    const off = [],
      shown = [],
      phOn = o =>
        o.userData.ph === undefined ||
        (o.userData.ph <= LATE.PHASE && (o.userData.phEnd === undefined || LATE.PHASE < o.userData.phEnd));
    scene.traverse(o => {
      if (o.isMesh && o.frustumCulled) {
        off.push(o);
        o.frustumCulled = false;
      }
      if (o.userData.var && !o.visible && phOn(o)) {
        shown.push(o);
        o.visible = true;
      }
    });
    R.shadowMap.needsUpdate = true;
    LATE.applyCam();
    renderFrame(vorab());
    for (const o of off) o.frustumCulled = true;
    for (const o of shown) o.visible = false;
    R.shadowMap.needsUpdate = true;
  } else {
    RENDER.texN = await uploadTextures(say, true);
    step('erstes Bild');
    LOAD.alive = performance.now();
    await nextFrame();
    R.shadowMap.needsUpdate = true;
    LATE.applyCam();
  }
  LOAD.alive = performance.now();
  await nextFrame();
  if (GERAET.portion && !OFFLINE) {
    // (planer/scharf: what these pictures are for does not hang on their size)
    if (FEIN) RENDER.composer.setPixelRatio(0.5);
    await PORTION.bild(scene, R.getContext(), () => {
      R.shadowMap.needsUpdate = true;
      renderFrame(vorab());
    });
    if (FEIN) RENDER.composer.setPixelRatio(R.getPixelRatio());
  }
  R.shadowMap.needsUpdate = true;
  renderFrame(vorab());
  if (GERAET.portion) await PORTION.abwarten(R.getContext());
  await nextFrame();
  renderFrame('motion');
  await nextFrame();
  LOAD.alive = performance.now();
  // 3) pick the tier once (unless chosen by hand earlier): one probe frame first – a slow GPU goes straight to the lightest tier
  //    (still frames are drawn only when the view stops, so they may take longer; moving frames get their own, cheaper path)
  if (GEMERKT && !soft && !TIER_USER) RENDER.bench = { gemerkt: GEMERKT.ms }; // laden
  if (!TIER_USER && !OFFLINE && !soft && !GEMERKT && !GERAET.finger) {
    step('Grafikkarte testen');
    LOAD.alive = performance.now();
    await nextFrame();
    // (V71: Safari on a Mac is asked without holding up its process that draws)
    const eins = () => (GERAET.portion ? zeitOhneHalt(1) : timeOne()),
      viele = n => (GERAET.portion ? zeitOhneHalt(n) : timeFrames(n));
    let name = RENDER.tier,
      ms = await eins();
    RENDER.bench = { probe: Math.round(ms) };
    if (ms > 250 && name !== 'schnell') {
      name = 'schnell';
      applyTier(name, false);
      LATE.resize();
      renderFrame(vorab());
      await nextFrame();
      ms = await eins();
      RENDER.bench[name] = Math.round(ms);
    } else {
      ms = await viele(4);
      RENDER.bench[name] = Math.round(ms);
      while (ms > 45 && name !== 'schnell') {
        name = ms > 150 ? 'schnell' : TIER_ORDER[TIER_ORDER.indexOf(name) + 1];
        applyTier(name, false);
        LATE.resize();
        renderFrame(vorab());
        await nextFrame();
        ms = await viele(name === 'schnell' ? 1 : 4);
        RENDER.bench[name] = Math.round(ms);
      }
    }
    LADESTUFE.merke(RENDER.tier, ms); // laden: for the next visit
  }
  {
    const ms = soft ? 999 : (RENDER.bench && Object.values(RENDER.bench).pop()) || 30;
    MOTION.stillMs = Math.min(ms, 400);
    MOTION.auto = OFFLINE ? 0 : FEIN ? 1 : ms <= 12 ? 0 : ms <= 18 ? 1 : ms <= 26 ? 2 : ms <= 36 ? 3 : 4;
    // feat/cockpit: or the level chosen by hand (Menü → Einstellungen → Grafik „Beim Bewegen“)
    setMotionLevel(MOTION.user != null && !OFFLINE ? MOTION.user : MOTION.auto);
  }
  if (window.GLCHECK) GLCHECK.guard(); // V16b1: a program with more textures than this GPU allows → plain ground instead of none
  RENDER.prepMs = Math.round(performance.now() - t0);
  markDirty(true);
  // laden: the rest in the background, only while the view stands still
  if (spaeter.length)
    LADEBILDER.nach(
      spaeter.filter(t => R.properties.get(t).__version !== t.version),
      t => R.initTexture(t),
      () => LOAD.ready && performance.now() - MOTION.lastMove > 700
    );
}
// ---------------- HDRI per time of day (aligned with the modelled sun) ----------------
const HDRI = window.HDRIMAN || {}; // {day:{file,sun_u}, ...}
const envCache = {},
  envBusy = {};
let envWant = null;
// a prefiltered image light per mood: the render target when it is there, else null (and it is fetched and prefiltered once)
export function envLoad(mode) {
  const h = HDRI[mode];
  if (!h) return null;
  if (envCache[mode]) return envCache[mode];
  if (envBusy[mode]) return null;
  envBusy[mode] = true;
  const url = BASE + 'hdri/' + h.file,
    nimm = img => {
      if (!img) {
        delete envBusy[mode];
        return;
      }
      // the sun disc is drawn by the shadow-casting light; clip it out of the image light so shadows stay crisp
      {
        const d = img.data,
          cap = h.cap || 6.0;
        for (let i = 0; i < d.length; i += 4) {
          const l = Math.max(d[i], d[i + 1], d[i + 2]);
          if (l > cap) {
            const k = cap / l;
            d[i] *= k;
            d[i + 1] *= k;
            d[i + 2] *= k;
          }
        }
      }
      const tex = new THREE.DataTexture(img.data, img.width, img.height, THREE.RGBAFormat, THREE.FloatType);
      tex.colorSpace = THREE.LinearSRGBColorSpace;
      tex.flipY = true;
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.needsUpdate = true;
      const rt = pmrem.fromEquirectangular(tex);
      tex.dispose();
      tex.image.data = null; // (v60: what makes the light keeps the last picture it was given – eight megabytes nobody looks at again)
      envCache[mode] = rt;
      delete envBusy[mode];
      if (window.DN && LATE.DN.active) LATE.DN.update(true);
      else envUse(mode, rt);
    },
    hole = () =>
      new THREE.FileLoader(LM).setResponseType('json').load(
        url,
        j => {
          const u8 = b64bytes(j.b64); // laden (core/assets.js)
          const rl = new RGBELoader().setDataType(THREE.FloatType);
          nimm(rl.parse(u8.buffer));
        },
        undefined,
        () => {
          delete envBusy[mode];
        }
      ),
    // planer: the same light as a picture of a fifteenth of the weight (planer/leicht.js); where it cannot be read, the file itself
    leicht = window.LEICHT && window.LEICHT.licht(url);
  if (!leicht) hole();
  else {
    LM.itemStart(url);
    leicht.then(nimm, hole).finally(() => LM.itemEnd(url));
  }
  return null;
}
function envUse(mode, rt) {
  if (envWant !== mode || (window.DN && LATE.DN.active)) return;
  const h = HDRI[mode];
  scene.environment = rt.texture;
  // three: equirect u -> phi = 2π(u-0.5) measured from +X towards +Z; our sun: phi_s = atan2(Z, X)
  const phiH = 2 * Math.PI * (h.sun_u - 0.5),
    phiS = Math.atan2(sunDir.z, sunDir.x);
  scene.environmentRotation.set(0, -(phiS - phiH) * (window.ENV_SIGN || 1), 0);
  markDirty();
}
export function setEnvFor(mode) {
  envWant = mode;
  const rt = envLoad(mode);
  if (rt) envUse(mode, rt);
}
// ---------------- baked sky-visibility volume (soft room-scale occlusion indoors) ----------------
// one volume per design variant (A: tower, B: ladder stairs); the active one is bound to the shared uniforms
const SVTEX = {};
export function svApply(key) {
  const e = SVTEX[key] || SVTEX.A || SVTEX.B;
  if (!e) return;
  const sv = e.man;
  SV.tex.value = e.t;
  SV.min.value.set(...sv.min);
  SV.size.value.set(...sv.size);
  SV.on.value = (window.PHASE ?? 99) >= PHN.egOSB ? 1 : 0;
  SV.floor.value = sv.floor ?? 0.15;
  if (sv.gain) SV.gain.value = sv.gain;
  markDirty();
}
function svLoad(sv, key) {
  if (!sv) return;
  const img = new Image();
  img.onload = () => {
    const [nx, ny, nz] = sv.dims,
      c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, img.width, img.height).data;
    const data = new Uint8Array(nx * ny * nz);
    const tilesX = sv.tilesX;
    for (let k = 0; k < nz; k++) {
      const tx = (k % tilesX) * nx,
        ty = Math.floor(k / tilesX) * ny;
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) data[(k * ny + j) * nx + i] = d[((ty + j) * img.width + tx + i) * 4];
    }
    const t = new THREE.Data3DTexture(data, nx, ny, nz);
    t.format = THREE.RedFormat;
    t.type = THREE.UnsignedByteType;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    // volume axes: tex x = three X, tex y = three Y(up), tex z = three Z
    SVTEX[key] = { t, man: sv };
    if (key === VARIANT || !SVTEX[VARIANT]) svApply(VARIANT);
  };
  img.src = (window.EMBED_URL && window.EMBED_URL[BASE + sv.file]) || BASE + sv.file;
}
svLoad(window.SVMAN, 'A');
svLoad(window.SVMAN_B, 'B');
// ---------------- baked global illumination (per design variant and light mode; only in the finished state, not in the plan view) ----------------
const GIMAN = { A: window.GIMAN_A || null, B: window.GIMAN_B || null },
  GITEX = {};
function giImg(file, man, cb) {
  const img = new Image();
  img.onload = () => {
    const [nx, ny, nz] = man.dims,
      c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, img.width, img.height).data;
    const data = new Uint8Array(nx * ny * nz * 4),
      tilesX = man.tilesX;
    for (let k = 0; k < nz; k++) {
      const tx = (k % tilesX) * nx,
        ty = Math.floor(k / tilesX) * ny;
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const o = ((k * ny + j) * nx + i) * 4,
            q = ((ty + j) * img.width + tx + i) * 4;
          data[o] = d[q];
          data[o + 1] = d[q + 1];
          data[o + 2] = d[q + 2];
          data[o + 3] = 255;
        }
    }
    const t = new THREE.Data3DTexture(data, nx, ny, nz);
    t.format = THREE.RGBAFormat;
    t.type = THREE.UnsignedByteType;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    cb(t);
  };
  img.onerror = () => cb(null);
  img.src = (window.EMBED_URL && window.EMBED_URL[BASE + file]) || BASE + file;
}
function giLoad(v, m) {
  const man = GIMAN[v],
    mm = man && man.modes && man.modes[m];
  if (!mm) return null;
  const key = v + '_' + m,
    e = GITEX[key];
  if (e === 'loading') return null;
  if (e) return e;
  GITEX[key] = 'loading';
  let a = null,
    b = null,
    n = 0;
  const done = () => {
    if (++n < 2) return;
    if (a && b) {
      GITEX[key] = { a, b, lo: mm.lo, hi: mm.hi };
      giApply();
    } else delete GITEX[key];
  };
  giImg(mm.a, man, t => {
    a = t;
    done();
  });
  giImg(mm.b, man, t => {
    b = t;
    done();
  });
  return null;
}
// V16a: between two moods the two baked volumes are mixed on the CPU (8 slices per frame) into one of two buffers; the other stays bound meanwhile.
// E = (1−k)·E1 + k·E2 per colour (decoded from the log encoding), the direction term weighted by brightness.
export const GIMIX = { job: null, ready: null, buf: [null, null] };
function giMix(v, man, ea, eb, key, k, pair) {
  if (GIMIX.ready && GIMIX.ready.key === key) return GIMIX.ready;
  const stale = GIMIX.ready && GIMIX.ready.pair === pair ? GIMIX.ready : null; // the same two moods at a nearby mix: shown until the new one is done
  if (GIMIX.job && GIMIX.job.key === key) return stale;
  const [nx, ny, nz] = man.dims,
    N = nx * ny * nz,
    bi = GIMIX.ready ? 1 - GIMIX.ready.bi : 0;
  let B = GIMIX.buf[bi];
  if (!B || B.n !== N) {
    const mk = () => {
      const t = new THREE.Data3DTexture(new Uint8Array(N * 4), nx, ny, nz);
      t.format = THREE.RGBAFormat;
      t.type = THREE.UnsignedByteType;
      t.minFilter = t.magFilter = THREE.LinearFilter;
      t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
      t.unpackAlignment = 1;
      return t;
    };
    B = GIMIX.buf[bi] = { a: mk(), b: mk(), n: N };
  }
  const lut = e => {
    const f = new Float32Array(256);
    for (let i = 0; i < 256; i++) f[i] = Math.pow(2, e.lo + (i / 255) * (e.hi - e.lo));
    return f;
  };
  GIMIX.job = {
    key,
    pair,
    bi,
    B,
    ea,
    eb,
    k,
    lo: Math.min(ea.lo, eb.lo),
    hi: Math.max(ea.hi, eb.hi),
    la: lut(ea),
    lb: lut(eb),
    z: 0,
    nz,
    sl: nx * ny,
  };
  return stale;
}
function giMixStep() {
  const J = GIMIX.job;
  if (!J) return;
  const A1 = J.ea.a.image.data,
    B1 = J.ea.b.image.data,
    A2 = J.eb.a.image.data,
    B2 = J.eb.b.image.data,
    OA = J.B.a.image.data,
    OB = J.B.b.image.data;
  const k = J.k,
    k1 = 1 - k,
    inv = 255 / (J.hi - J.lo),
    lo = J.lo,
    la = J.la,
    lb = J.lb,
    z1 = Math.min(J.nz, J.z + 8),
    cl = x => (x < 0 ? 0 : x > 255 ? 255 : Math.round(x));
  for (let i = J.z * J.sl * 4, e = z1 * J.sl * 4; i < e; i += 4) {
    const r1 = la[A1[i]],
      g1 = la[A1[i + 1]],
      b1 = la[A1[i + 2]],
      r2 = lb[A2[i]],
      g2 = lb[A2[i + 1]],
      b2 = lb[A2[i + 2]];
    OA[i] = cl((Math.log2(k1 * r1 + k * r2) - lo) * inv);
    OA[i + 1] = cl((Math.log2(k1 * g1 + k * g2) - lo) * inv);
    OA[i + 2] = cl((Math.log2(k1 * b1 + k * b2) - lo) * inv);
    OA[i + 3] = 255;
    const w1 = k1 * (r1 * 0.2126 + g1 * 0.7152 + b1 * 0.0722),
      w2 = k * (r2 * 0.2126 + g2 * 0.7152 + b2 * 0.0722),
      ws = 1 / Math.max(1e-12, w1 + w2);
    for (let c = 0; c < 3; c++)
      OB[i + c] = cl(((w1 * (B1[i + c] / 127.5 - 1) + w2 * (B2[i + c] / 127.5 - 1)) * ws + 1) * 127.5);
    OB[i + 3] = 255;
  }
  J.z = z1;
  if (J.z >= J.nz) {
    J.B.a.needsUpdate = true;
    J.B.b.needsUpdate = true;
    GIMIX.ready = { key: J.key, pair: J.pair, bi: J.bi, a: J.B.a, b: J.B.b, lo: J.lo, hi: J.hi };
    GIMIX.job = null;
    giApply();
  }
}
(window.TICKS = window.TICKS || []).push(giMixStep);
let GIVAR = null;
export function giApply() {
  const v = VARIANT,
    man = GIMAN[v];
  const W = window.DN && LATE.DN.active ? LATE.DN.giWant() : { a: window.MODE_NOW || 'day', b: null, k: 0, g: 1 };
  const want =
    !!(man && man.modes && man.modes[W.a]) &&
    !QS.get('nogi') &&
    (window.PHASE ?? 99) >= LATE.PHASES.length - 1 &&
    !(typeof LATE.P !== 'undefined' && LATE.P.mode === 'top');
  if (!want) {
    if (GI.on.value) {
      GI.on.value = 0;
      markDirty();
    }
    return;
  }
  const ea = giLoad(v, W.a),
    eb = W.b ? giLoad(v, W.b) : null;
  // while loading or mixing the volume shown stays (same variant); after a variant switch nothing is shown until the new one is there
  const hold = () => {
    if (GIVAR !== v && GI.on.value) {
      GI.on.value = 0;
      markDirty();
    }
    GI.k.value = W.g;
  };
  if (!ea || (W.b && !eb)) {
    hold();
    return;
  }
  const src = eb ? giMix(v, man, ea, eb, v + W.a + W.b + W.k, W.k, v + W.a + W.b) : ea;
  if (!src) {
    hold();
    return;
  }
  GI.a.value = src.a;
  GI.b.value = src.b;
  GI.lo.value = src.lo;
  GI.hi.value = src.hi;
  GI.min.value.set(...man.min);
  GI.size.value.set(...man.size);
  GI.k.value = W.g;
  GI.on.value = 1;
  GIVAR = v;
  markDirty();
}
window.giApply = giApply;
window.GI = GI;
window.FIGSH = FIGSH;
// planer/scharf: what it does just now and why: for the report (boot/report.js), the performance test (render/perf.js), the testers' page (planer/erprobung/mitmachen.js)
export const BILDSTAND = {
  stand() {
    const C = RENDER.composer,
      M = MOTION.level > 0 ? MOTION.comp : C,
      g = c => [Math.floor(c.renderTarget1.width), Math.floor(c.renderTarget1.height), c._pixelRatio];
    return {
      still: g(C),
      bewegt: g(M),
      stufe: MOTION.level,
      stufen: MLEVELS.length - 1,
      ...REGLER.stand(),
      karte: Math.round(MOTION.stillKarte),
    };
  },
  zeilen: () => FEINREIN.zeilen(BILDSTAND.stand()),
};
window.BILDSTAND = BILDSTAND;
window.MOTION = MOTION; // (tests, tools/handy/tempo_mess.js)
