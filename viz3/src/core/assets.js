// ---------------- asset loading ----------------
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GERAET } from '../boot/geraet.js';
import { LADEZEIT } from '../boot/laden_zeit.js';
import { LADETAKT } from '../boot/laden_takt.js'; // v25-fluss
import { LADEECKEN } from '../boot/laden_ecken.js'; // natur-start
import { LADEBILDER } from '../boot/laden_bilder.js';
import { LADEVORRAT } from '../boot/laden_vorrat.js';
import { OHNE3D } from '../boot/ohne_3d.js';
import { LATE } from './late.js';
import { SAVE } from './save.js';
import { LAGE } from './gartenrahmen.js';
import { vergroebert } from './grob.js'; // altlasten
import { $, BASE, COARSE, R, rnd, scene, V } from './head.js';
import { TEMPO } from '../grund/tempo/an.js'; // planer
import { FEIN } from '../grund/tempo/fein.js';
import { HOCH } from '../grund/tempo/hoch.js';
export const LM = new THREE.LoadingManager();
export const LOAD = { done: 0, total: 0, finished: false, cbs: [] };
// V16b4: load log – every step of loading with its time, written to localStorage while the page loads ('pav-loadlog'). If the browser kills the
// page (iPhone: out of memory) or it hangs, the next visit knows where the last attempt stopped; boot.js shows it on the loading screen.
export const LOADLOG = (() => {
  const L = { t0: performance.now(), steps: [], errs: [], prev: null, open: true, last: '', lastT: -1e9 };
  try {
    const p = JSON.parse(SAVE.raw('pav-loadlog') || 'null');
    if (p && p.open && Date.now() - p.at < 3 * 3600e3) L.prev = p;
  } catch (e) {}
  L.save = () => {
    try {
      SAVE.setRaw(
        'pav-loadlog',
        JSON.stringify({
          open: L.open,
          at: Date.now(),
          t: Math.round(performance.now() - L.t0),
          steps: L.steps.slice(-40),
          errs: L.errs.slice(-6),
          z: LADEZEIT.kurz(), // laden: the sums per section
          tex: window.TEXHALF ? window.TEXHALF.level : 0,
          gl: window.GLINFO ? LATE.GLINFO.renderer.slice(0, 90) : '',
          ua: navigator.userAgent.slice(0, 140),
          mem: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null,
        })
      );
    } catch (e) {}
  };
  // a step: kept when it is a new kind of step (text before the numbers) or a second has passed since the last one
  L.note = (txt, force) => {
    LADEZEIT.schritt(String(txt)); // laden: the section it begins
    const now = performance.now(),
      kind = String(txt)
        .replace(/[\d\s.,%()]+/g, ' ')
        .trim();
    if (!force && kind === L.last && now - L.lastT < 1000) return;
    L.last = kind;
    L.lastT = now;
    L.steps.push([Math.round(now - L.t0), String(txt).slice(0, 120)]);
    L.save();
  };
  L.err = e => {
    L.errs.push(String((e && (e.stack || e.message)) || e).slice(0, 300));
    L.save();
  };
  L.end = () => {
    L.open = false;
    L.note('fertig', true);
  };
  window.addEventListener('error', e => L.err(e.error || e.message));
  window.addEventListener('unhandledrejection', e => L.err(e.reason));
  return L;
})();
window.LOADLOG = LOADLOG;
// V16b5: Web Audio throws on a value that is not finite (NaN, Infinity) – one bad number from a position (a vehicle near a felled tree)
// stopped the whole page. Such a value is dropped now (the parameter keeps its course) and noted in the log (once in 10 s).
if (window.AudioParam) {
  const AP = AudioParam.prototype;
  let badT = -1e9;
  const bad = (k, v) => {
    const now = performance.now();
    if (now - badT < 10000) return;
    badT = now;
    console.warn('audio: ' + k + '(' + v + ') dropped');
    LOADLOG.err('Ton: ' + k + '(' + v + ') verworfen');
  };
  for (const k of ['setValueAtTime', 'setTargetAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime']) {
    const f = AP[k];
    if (typeof f !== 'function') continue;
    AP[k] = function (v, t, c) {
      if (!isFinite(v) || !isFinite(t) || (arguments.length > 2 && !isFinite(c))) {
        bad(k, v);
        return this;
      }
      return f.apply(this, arguments);
    };
  } // isFinite converts like the browser does
  const d = Object.getOwnPropertyDescriptor(AP, 'value');
  if (d && d.set && d.configurable)
    Object.defineProperty(AP, 'value', {
      configurable: true,
      enumerable: d.enumerable,
      get: d.get,
      set(v) {
        if (!isFinite(v)) {
          bad('value', v);
          return;
        }
        d.set.call(this, v);
      },
    });
}
// V16b4: which files are still on the way (a file that never arrives keeps the page at „Modell wird geladen … 100 %“ – the info line names it)
LOAD.pending = new Map();
{
  const s0 = LM.itemStart,
    e0 = LM.itemEnd,
    x0 = LM.itemError;
  LM.itemStart = u => {
    LOAD.pending.set(u, performance.now());
    s0.call(LM, u);
  };
  LM.itemEnd = u => {
    LOAD.pending.delete(u);
    e0.call(LM, u);
  };
  LM.itemError = u => {
    LOAD.pending.delete(u);
    x0.call(LM, u);
  };
}
LM.onProgress = (u, d, t) => {
  LOAD.done = d;
  LOAD.total = t;
  LOAD.alive = performance.now();
  const l = $('loading');
  if (l && !l.hidden && !LOAD.finished && !LOAD.allIn)
    l.textContent = 'Modell wird geladen … ' + Math.round((100 * d) / Math.max(t, 1)) + ' %'; // V16b2: later loads do not overwrite the next steps
  if (!LOAD.allIn) LOADLOG.note('Dateien ' + d + ' von ' + t);
};
// V16b3: after the last file the scene is built from them (up to half a minute on a slow PC): say so, and let the page show it before the work
// starts (LOAD.finished – and with it whenLoaded's run-at-once – only from the moment the callbacks run, so nothing sees a half-built scene)
// V16b4: one callback at a time with a breath in between – the page stays responsive, the loading text counts the steps (a step that hangs
// shows which one it is), every step goes to the load log. Callbacks registered while the scene is built run at once, as before.
LM.onLoad = () => {
  if (LOAD.flushT || LOAD.flushing) return;
  const l = $('loading');
  if (!LOAD.finished && l && !l.hidden) l.textContent = 'Modell wird aufgebaut …';
  LOAD.allIn = true;
  LADEVORRAT.sichere(); // natur-start: what was worked out now goes to the browser's store before the pictures need the room
  LOAD.alive = performance.now();
  LOAD.flushT = setTimeout(
    () => {
      if (LOAD.finished) flushLoaded();
      else breathe().then(flushLoaded);
    },
    LOAD.finished ? 0 : 40
  );
}; // the new text is painted first
const breathe = () =>
  new Promise(r => {
    let d = 0;
    const go = () => {
      if (!d) {
        d = 1;
        r();
      }
    };
    requestAnimationFrame(() => setTimeout(go, 0));
    LADETAKT.nach(document.hidden ? 4 : 80, go);
  }); // a paint, or 80 ms (v25-fluss: in a hidden tab a moment – its own timers would make a second of it)
async function flushLoaded() {
  LOAD.flushT = 0;
  LOAD.finished = true;
  LOAD.flushing = true;
  let k = 0,
    luft = -1e9; // laden: when the page last drew itself
  while (LOAD.cbs.length) {
    const f = LOAD.cbs.shift(),
      n = ++k + LOAD.cbs.length,
      l = $('loading');
    if (l && !l.hidden && n > 1) l.textContent = 'Modell wird aufgebaut … ' + k + ' von ' + n;
    LOADLOG.note('Aufbau ' + k + '/' + n + ': ' + String(f).replace(/\s+/g, ' ').slice(0, 70), true);
    // the count above is on the screen while the steps run. (laden: a breath every 120 ms, not before each of some sixty steps, most of them a
    // millisecond long – each breath waited for the next picture. Which step hangs still stands in the log.)
    if (performance.now() - luft > 120) {
      await breathe();
      luft = performance.now();
    }
    const a = performance.now();
    try {
      f();
    } catch (e) {
      console.error(e);
      LOADLOG.err(e);
    }
    LADEZEIT.bau(f, performance.now() - a); // laden
    LOAD.alive = performance.now();
    if (performance.now() - a > 400)
      LOADLOG.note('Aufbau ' + k + ' fertig nach ' + Math.round(performance.now() - a) + ' ms', true);
  }
  LOAD.flushing = false;
  LOAD.alive = performance.now();
}
LM.onError = u => {
  console.warn('Datei fehlt:', u);
  LOADLOG.err('Datei fehlt: ' + u);
};
export function whenLoaded(f) {
  if (LOAD.finished) f();
  else {
    LOAD.cbs.push(f);
    LADEZEIT.merke(f); // laden: which module it belongs to
  }
}
// standalone single-file version: assets come from blob URLs built from the embedded data
if (window.EMBED_URL) {
  const mod = u => window.EMBED_URL[u] || u;
  LM.setURLModifier(mod);
  THREE.DefaultLoadingManager.setURLModifier(mod);
}
export const TXL = new THREE.TextureLoader(LM);
// natur-start: on the first visit of a version the pictures' files are on their way while the modules still run (boot/laden_bilder.js)
LADEBILDER.S.voraus =
  LADEVORRAT.S.an && LADEVORRAT.S.erst && !window.EMBED_URL && !/[?&]novoraus\b/.test(location.search);
if (LADEBILDER.S.voraus) {
  const IL = THREE.ImageLoader.prototype,
    lade = IL.load;
  IL.load = function (url, ...a) {
    LADEBILDER.voraus(this.manager.resolveURL((this.path || '') + url));
    return lade.call(this, url, ...a);
  };
}
// V16b6: phones and tablets get every image from 512 px up at half its size, right when it is loaded – a quarter of the memory on the CPU and
// the GPU (iPhone: ~880 MB of decoded images made Safari drop the page while the textures went up). Desktop unchanged. Did a load at that level
// break off anyway (the previous load log is still open and names its level), the next attempt takes a quarter (from 256 px up: half) and keeps
// it (pav-texlevel). ?tex=full / half / quarter to check by hand. Data images (baked light, sky visibility), 360° and gallery pictures keep their size.
const TEXHALF = { level: 0, n: 0, mb: 0 };
window.TEXHALF = TEXHALF;
{
  const q = (location.search.match(/[?&]tex=(full|half|quarter)/) || [])[1],
    mobile =
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (q) TEXHALF.level = { full: 0, half: 1, quarter: 2 }[q];
  else if (mobile) {
    let kept = 1;
    try {
      kept = Math.max(1, +SAVE.raw('pav-texlevel') || 1);
    } catch (e) {}
    // (v60: cut off, that is – a page somebody closed while it was loading says nothing about the memory of the phone)
    const P = LOADLOG.prev;
    if (OHNE3D.S.abbruch && P && (P.tex || 0) >= kept) {
      kept = Math.min(2, (P.tex || 0) + 1);
      try {
        SAVE.setRaw('pav-texlevel', String(kept));
      } catch (e) {}
    }
    TEXHALF.level = OHNE3D.S.abbruch ? 2 : kept;
  }
  TEXHALF.on = TEXHALF.level > 0;
}
// (planer: the page's lighter pictures, below; elsewhere there are none)
const LEICHT = window.LEICHT;
// schon: how often it is halved already (a light picture for phones)
function halfImage(im, schon = 0) {
  const w = im.naturalWidth || im.width || 0,
    h = im.naturalHeight || im.height || 0,
    m = Math.max(w, h) << schon,
    L = TEXHALF.level;
  const sh = (m >= 512 ? L : m >= 256 && L >= 2 ? 1 : 0) - schon;
  if (sh <= 0) return im;
  try {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w >> sh);
    c.height = Math.max(1, h >> sh);
    const x = c.getContext('2d');
    if (!x) return im;
    x.imageSmoothingQuality = 'high';
    x.drawImage(im, 0, 0, c.width, c.height);
    if (typeof im.close === 'function') im.close();
    TEXHALF.n++;
    TEXHALF.mb += ((w * h - c.width * c.height) * 4) / 1e6;
    return c;
  } catch (e) {
    return im;
  }
}
if (TEXHALF.on) {
  const IL = THREE.ImageLoader.prototype,
    load0 = IL.load,
    keep = /\/(gi|pano|img)\/|\bsv(_b)?\.png/;
  IL.load = function (url, onLoad, onProgress, onError) {
    const schon = LEICHT ? LEICHT.teil(url) : 0;
    return load0.call(this, url, onLoad && !keep.test(url) ? im => onLoad(halfImage(im, schon)) : onLoad, onProgress, onError); // prettier-ignore
  };
  LOADLOG.note('Texturen auf Mobilgerät: ' + (TEXHALF.level > 1 ? 'Viertel' : 'halbe Größe'), true);
  whenLoaded(() =>
    LOADLOG.note('Texturen verkleinert: ' + TEXHALF.n + ', ' + Math.round(TEXHALF.mb) + ' MB gespart', true)
  );
}
// planer (docs/planer/tempo.md): a page may know lighter versions of some pictures and models (window.LEICHT, planer/leicht.js; phones at half the size at once). Such a one is asked
// for first; if this browser cannot read it, or it is not there, the file itself comes, and nobody hears of it. Without LEICHT nothing changes
function zuerstLeicht(lader) {
  const lade = lader.load;
  lader.load = function (url, onLoad, onProgress, onError) {
    const l = this.path ? null : LEICHT.fuer(url);
    if (!l) return lade.call(this, url, onLoad, onProgress, onError);
    // (the same manager counts it, but no file is reported as missing)
    const still = Object.create(this.manager, { itemError: { value() {} } });
    return lade.call(Object.create(this, { manager: { value: still } }), l, onLoad, onProgress, () => {
      LEICHT.fehlt(l);
      lade.call(this, url, onLoad, onProgress, onError);
    });
  };
}
if (LEICHT) {
  LEICHT.klein = TEXHALF.on;
  zuerstLeicht(THREE.ImageLoader.prototype);
}
// ---------- GPU-compressed textures (KTX2 with Basis Universal, docs/features/texturen.md) ----------
// The PBR images tex/<name>_{col,nrm,orm} also exist as tex2/<name>.ktx2 (tools/tex/ktx2.py; window.TEX2MAN lists those that belong to the
// current images). Uploading ~430 decoded images (decode, mipmaps) was most of the start on a PC without graphics card, and the decoded
// RGBA images were what made Safari drop the page on the iPhone. A KTX2 file is transcoded in a worker (three's KTX2Loader) to what the GPU
// samples directly – BC7/BC1 on desktops, ASTC/ETC2 on phones – with every mip level made by the encoder: a quarter (BC1/ETC: an eighth)
// of the memory, nothing decoded on the main thread. Phones load tex2/h/ (half size, as TEXHALF did with the images) and leave out one
// more mip level after a broken-off attempt. The texture objects stay the same: a loaded KTX2 texture is turned into a compressed texture
// in place (clones made before included), so wrap, repeat, rotation, anisotropy, colour space – and the shader programs – stay as they are.
// Any problem (file, transcoder, no compressed format on this GPU) falls back to the image, per texture. ?tex2=0 switches it off.
// Where it is on by default – until Falko has checked it on his iPhone (Safari) and laptop (Chrome): in the preview (/vorschau/) and on
// the test servers (localhost, so the CI tests cover it); on the live site only with ?tex2=1. For everyone: TEX2_LIVE = true.
const TEX2_LIVE = false;
// on PCs without a graphics card (software rendering): BC7 from KTX2 (true) or the images as before (false); ?tex2=1 forces KTX2 there too
const TEX2_SOFT = true;
// the images inside the glTF models as KTX2 on desktops too (true), or only on phones and tablets (false: ~50 MB less to download on a
// first visit there – the models still carry their own images, the KTX2 files come on top)
const TEX2_MODELS = true;
export const TEX2 = (() => {
  // TEX2MAN (build): { t: tex/ stems, g: { key of a glTF image: its larger side } } (an array: the tex/ stems only)
  const M = window.TEX2MAN || [];
  const S = {
    on: false,
    why: '',
    names: new Set(Array.isArray(M) ? M : M.t || []),
    g: (!Array.isArray(M) && M.g && (TEX2_MODELS || TEXHALF.on) && M.g) || {},
    n: 0,
    gn: 0,
    fails: 0,
    back: 0,
    mb: 0,
    fmt: {},
    ms: 0,
  };
  window.TEX2 = S;
  const q = (location.search.match(/[?&]tex2=(\d)/) || [])[1];
  // (v60) on phones and tablets everywhere: decoded to plain RGBA the same pictures take four to eight times the memory, and Safari closes a page that takes too much. After two
  // crashes in a row „Nochmal versuchen“ takes the images instead (boot/ohne_3d.js): the one thing that is then different
  const bilder = TEXHALF.on && OHNE3D.bilder();
  S.dflt = TEX2_LIVE || /\/vorschau\//.test(location.pathname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (TEXHALF.on) S.dflt = true;
  if (q === '0') S.why = 'aus (?tex2=0)';
  else if (bilder && q !== '1') S.why = 'aus nach zwei Abstürzen';
  else if (q !== '1' && !S.dflt) S.why = 'aus auf der Live-Seite (an mit ?tex2=1)';
  else if (!S.names.size && !Object.keys(S.g).length) S.why = 'keine KTX2-Dateien im Build';
  else if (window.EMBED_URL) S.why = 'eingebettete Fassung';
  else if (typeof WebAssembly !== 'object' || typeof Worker !== 'function') S.why = 'kein WebAssembly/Worker';
  else
    try {
      const L = new KTX2Loader(LM).setTranscoderPath(BASE + 'basis/').detectSupport(R),
        c = L.workerConfig;
      // colour maps are sRGB: as BC1/BC3 they need the sRGB variant of S3TC (three finds no format without it)
      if (c.dxtSupported && !R.extensions.has('WEBGL_compressed_texture_s3tc_srgb')) c.dxtSupported = false;
      c.etc1Supported = false; // ETC1 has no sRGB variant – ETC2 covers the same files
      c.pvrtcSupported = false;
      // On an iPhone or iPad every picture goes up as ASTC. Half of them are packed in a way three's loader makes ETC2 of there, and in Apple's simulator only the largest level of an ETC2 picture ever
      // arrived: stone, wood, plaster and roofs were right before one's nose and black from a few metres on (2.1.2027; a small trial picture was whole, so nothing can be asked in advance). The
      // transcoder makes ASTC of the same files, the loader only never asks for it: here its way to ETC2 leads there. 4 MB more on the card
      const apfel = c.astcSupported && c.etc2Supported && /^Apple/.test(navigator.vendor || '');
      if (apfel) {
        const { ASTC_4x4 } = KTX2Loader.TranscoderFormat,
          { RGBA_ASTC_4x4_Format: F } = KTX2Loader.EngineFormat;
        Object.assign(KTX2Loader.TranscoderFormat, { ETC1: ASTC_4x4, ETC2: ASTC_4x4 });
        Object.assign(KTX2Loader.EngineFormat, { RGB_ETC2_Format: F, RGBA_ETC2_EAC_Format: F });
      }
      S.gpu = Object.keys(c).filter(k => c[k]);
      // ?tex2fmt=astc|bc7|bc1|etc2|rgba: one target family only (comparisons; rgba = transcoded to plain RGBA, nothing compressed)
      const ff = (location.search.match(/[?&]tex2fmt=(astc|bc7|bc1|etc2|rgba)/) || [])[1],
        FAM = { astc: 'astcSupported', bc7: 'bptcSupported', bc1: 'dxtSupported', etc2: 'etc2Supported' };
      if (ff)
        for (const k of Object.values(FAM))
          c[k] = c[k] && (FAM[ff] === k || (apfel && ff === 'astc' && k === FAM.etc2));
      if (ff) S.fam = ff;
      // without a graphics card (the same test as GLINFO in render/render.js) every compressed texture is decoded on the processor when
      // it goes up. Measured with SwiftShader (docs/features/texturen.md: warm-up, interleaved, median of 3): BC7 is the cheapest there,
      // ASTC the dearest; BC7 about as fast as the images (with the models' images too: 3 s faster on a slower machine). So BC7 only,
      // the images where there is none – or the images always with TEX2_SOFT = false.
      let soft = false;
      try {
        const gl = R.getContext(),
          d = gl.getExtension('WEBGL_debug_renderer_info');
        soft = /swiftshader|basic render|llvmpipe|softpipe|software/i.test(
          String((d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '')
        );
      } catch (e) {}
      S.soft = soft;
      if (soft && !ff) c.astcSupported = c.etc2Supported = c.dxtSupported = false;
      if (soft && !ff && !TEX2_SOFT && q !== '1') S.why = 'Software-Grafik: die Bilder (TEX2_SOFT)';
      else if (soft && !ff && !c.bptcSupported) S.why = 'Software-Grafik ohne BC7 (dort sind die Bilder schneller)';
      else if (!(c.astcSupported || c.bptcSupported || c.etc2Supported || c.dxtSupported) && ff !== 'rgba')
        S.why = 'keine komprimierten Formate auf dieser GPU';
      else {
        // workers: each holds the transcoder's WebAssembly memory – one on phones, up to three on desktops; ended once nothing waits
        L.setWorkerLimit(TEXHALF.on ? 1 : Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)));
        S.L = L;
        S.on = true;
        // the transcoder (~0.6 MB) comes at once, alongside the first files (a failure shows per texture → its image)
        L.init().catch(() => {});
      }
    } catch (e) {
      S.why = 'Fehler: ' + ((e && e.message) || e);
    }
  // tex2/ lives only at the site root (one copy on gh-pages): the preview (/vorschau/) loads it from there
  S.base = !BASE && /\/vorschau\//.test(location.pathname) ? '../' : BASE;
  // phones: the half-size files; after a broken-off attempt one mip level less (the same rule as halfImage for the 1024 px images)
  S.half = TEXHALF.on;
  S.drop = TEXHALF.level > 1 ? 1 : 0;
  S.stem = file => {
    const m = /^tex\/([\w-]+)\.(webp|jpg|png)$/.exec(file);
    return m && S.names.has(m[1]) ? m[1] : null;
  };
  const NAMES = {
    [THREE.RGBA_BPTC_Format]: 'BC7',
    [THREE.RGBA_S3TC_DXT1_Format]: 'BC1',
    [THREE.RGBA_S3TC_DXT5_Format]: 'BC3',
    [THREE.RGBA_ASTC_4x4_Format]: 'ASTC',
    [THREE.RGB_ETC2_Format]: 'ETC2',
    [THREE.RGBA_ETC2_EAC_Format]: 'ETC2A',
    [THREE.RGBAFormat]: 'RGBA',
  };
  // a texture object (Texture) becomes a compressed texture with the transcoded levels – in place, so every reference stays valid
  const morph = (t, mips, fmt) => {
    Object.setPrototypeOf(t, THREE.CompressedTexture.prototype);
    t.isCompressedTexture = true;
    t.mipmaps = mips;
    t.format = fmt;
    t.type = THREE.UnsignedByteType;
    t.flipY = false;
    t.generateMipmaps = false;
    t.premultiplyAlpha = false;
    t.minFilter = mips.length > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
  };
  // the transcoder must answer: no texture transcoded 40 s after the first file arrived (a worker that cannot start its WebAssembly) →
  // every waiting texture takes its image. A timer that fires late (the page was busy building the scene) waits once more.
  const waiting = new Set();
  let watch = 0;
  const giveUp = why => {
    S.on = false;
    S.why = why;
    LOADLOG.note('KTX2 aus: ' + why, true);
    for (const w of [...waiting]) w.bad(why);
  };
  const arm = (ms, late) => {
    const due = performance.now() + ms;
    watch = setTimeout(() => {
      if (S.n || S.gn || !S.on) return;
      if (!late && performance.now() - due > 2000) arm(10000, true);
      else giveUp('Transkodierer antwortet nicht');
    }, ms);
  };
  // the workers end 3 s after the last texture (their WebAssembly memory is freed); a later texture starts one again
  let idleT = 0;
  const idle = () => {
    clearTimeout(idleT);
    idleT = setTimeout(() => {
      if (waiting.size || !S.L) return;
      S.L.workerPool.dispose();
      S.ended = (S.ended || 0) + 1;
    }, 3000);
  };
  // ---- v60: on a phone a picture is let go of once the graphics card has it: the copy in the page's own memory is as large again, and Safari counts it. The two largest levels go (nineteen
  // twentieths of it). Asked for once more – a copy with other edges made later, a graphics card that has to be told again – it shows its mean colour (the block of the smallest level, over
  // and over) until the file is there anew, from the browser's store. S.leicht: { n, mb } let go, geholt: fetched again
  S.leicht = { n: 0, mb: 0, geholt: 0, dateien: 0 };
  // … and the files themselves, which three keeps for whoever asks a second time: once the garden stands nobody does (24 MB)
  if (TEXHALF.on)
    whenLoaded(() =>
      setTimeout(() => {
        for (const f of Object.values(THREE.Cache.files || {})) S.leicht.dateien += (f && f.byteLength) || 0;
        THREE.Cache.clear();
        THREE.Cache.enabled = false;
      }, 9000)
    );
  const WARTET = new Set();
  let feger = 0;
  function feg() {
    const t = performance.now();
    for (const r of [...WARTET]) {
      // (V63: … and one that nothing in sight has asked for in forty seconds: sixteen megabytes. When it is wanted it comes from the browser's store)
      if (r.t ? t - r.t < 6000 : !GERAET.leicht || t - r.da < 40000) continue;
      WARTET.delete(r);
      S.leicht.n++;
      for (const l of r.L) {
        S.leicht.mb += l.d ? l.n / 1e6 : 0;
        l.d = null;
      }
    }
    if (!WARTET.size) feger = clearInterval(feger) || 0;
  }
  // T: the textures that show these levels; neu(fn): the levels anew → fn(mips)
  function leicht(mips, T, neu) {
    if (!TEXHALF.on || mips.length < 3) return;
    const m = mips[mips.length - 1],
      je = Math.max(1, Math.round(m.data.byteLength / (Math.ceil(m.width / 4) * Math.ceil(m.height / 4)))),
      block = m.data.slice(0, je),
      r = { t: 0, L: [], holt: false };
    const warte = () => {
      r.da = performance.now();
      WARTET.add(r);
      if (!feger) feger = setInterval(feg, 3000);
    };
    const hole = () => {
      if (r.holt) return;
      r.holt = true;
      S.leicht.geholt++;
      neu(m2 => {
        r.holt = false;
        r.t = 0;
        r.L.forEach((l, i) => (l.d = m2[i].data));
        for (const q of T) q.needsUpdate = true;
        markDirty(); // (a garden that stands still is not drawn: until somebody moved, stone and wood were one plain colour, 2.1.2027)
        warte();
      });
    };
    for (const q of mips.slice(0, 2)) {
      const l = { d: q.data, n: q.data.byteLength };
      r.L.push(l);
      Object.defineProperty(q, 'data', {
        configurable: true,
        enumerable: true,
        get() {
          if (l.d) return l.d;
          hole();
          const a = new Uint8Array(l.n);
          a.set(block.subarray(0, Math.min(je, l.n)));
          for (let k = je; k < l.n; k *= 2) a.copyWithin(k, 0, Math.min(k, l.n - k));
          return a;
        },
        set(v) {
          l.d = v;
        },
      });
    }
    const dazu = q => {
      T.add(q);
      q.onUpdate = () => (r.t = performance.now());
      const c = q.clone;
      q.clone = function () {
        const e = c.call(this);
        dazu(e);
        return e;
      };
    };
    for (const q of [...T]) dazu(q);
    warte();
  }
  // one KTX2 file: transcoded in a worker, then use(ct, mips) with the mip levels left after dropping `drop`; bad(why) → the image instead
  const get = (path, tag, drop, use, bad) => {
    const key = 'ktx2:' + tag;
    let over = false;
    if (!S.t0) S.t0 = Math.round(performance.now());
    LM.itemStart(key);
    const w = {
      bad: why => {
        if (over) return;
        over = true;
        waiting.delete(w);
        idle();
        S.fails++;
        console.warn('KTX2', tag, why);
        try {
          bad(why);
        } finally {
          LM.itemEnd(key);
        }
      },
    };
    waiting.add(w);
    new THREE.FileLoader(LM).setResponseType('arraybuffer').load(
      S.base + path,
      buf => {
        if (over) return;
        if (!watch && !S.n && !S.gn) arm(40000);
        const a = performance.now();
        S.L.parse(
          buf,
          ct => {
            if (over) return;
            let mips = (ct && ct.mipmaps) || [];
            if (!mips.length || !mips[0].data || !ct.isCompressedTexture) {
              w.bad('leer');
              return;
            }
            if (drop && mips.length > 1) mips = mips.slice(Math.min(drop, mips.length - 1));
            over = true;
            waiting.delete(w);
            idle();
            try {
              S.ms += performance.now() - a;
              S.last = Math.round(performance.now());
              if (!S.t1) S.t1 = S.last;
              const f = NAMES[ct.format] || String(ct.format);
              S.fmt[f] = (S.fmt[f] || 0) + 1;
              S.mb += mips.reduce((s, m) => s + m.data.byteLength, 0) / 1e6;
              const T = use(ct, mips);
              // (v60: the way back to the image holds the image itself, written out as text – 17 MB of a model's pictures on a phone, kept alive by the line below)
              use = bad = null;
              if (T) leicht(mips, T, fn => wieder(path, drop, fn));
            } finally {
              LM.itemEnd(key);
            }
          },
          e => w.bad((e && e.message) || String(e))
        );
      },
      undefined,
      () => w.bad('Datei fehlt')
    );
  };
  // the same file once more, for levels that were let go
  function wieder(path, drop, fn) {
    const L = new THREE.FileLoader().setResponseType('arraybuffer');
    L.load(
      S.base + path,
      buf =>
        S.L.parse(
          buf,
          ct => {
            const mips = (ct && ct.mipmaps) || [];
            if (mips.length) fn(drop && mips.length > 1 ? mips.slice(Math.min(drop, mips.length - 1)) : mips);
            idle();
          },
          e => console.warn('KTX2 noch einmal', path, e)
        ),
      undefined,
      () => console.warn('KTX2 noch einmal: fehlt', path)
    );
  }
  // phones: a texture from a half-size file counts as halved like the images (TEXHALF: count, RGBA megabytes saved)
  const shrunk = (m, sh) => {
    TEXHALF.n++;
    TEXHALF.mb += ((m.width * m.height * 4) / 1e6) * ((1 << (2 * sh)) - 1);
  };
  // a texture of tex/: into rec.tex (and its clones) in place; ok() after it is there
  S.load = (stem, rec, ok, bad) =>
    get(
      'tex2/' + (S.half ? 'h/' : '') + stem + '.ktx2',
      stem,
      S.drop,
      (ct, mips) => {
        rec.tex.image = { width: mips[0].width, height: mips[0].height };
        const T = new Set([rec.tex, ...rec.clones]);
        for (const t of T) morph(t, mips, ct.format);
        S.n++;
        if (S.half) shrunk(mips[0], 1 + S.drop);
        ok();
        return T;
      },
      bad
    );
  // key of a glTF image (data URI): the length of its base64 text and FNV-1a over 4096 evenly spaced characters (tools/tex/ktx2.py gkey)
  S.gkey = uri => {
    const i0 = uri.indexOf(',') + 1,
      n = uri.length - i0,
      step = Math.max(1, Math.floor(n / 4096));
    let h = 0x811c9dc5;
    for (let i = 0; i < n; i += step) h = Math.imul(h ^ uri.charCodeAt(i0 + i), 16777619) >>> 0;
    return n.toString(16) + h.toString(16).padStart(8, '0');
  };
  // an image of a glTF model: ok(texture) with a new compressed texture – the glTF loader sets its sampler and colour space like for an
  // image. Phones: the rule of halfImage (from 512 px half size, after a broken-off attempt a quarter, from 256 px half) by mip levels
  S.loadG = (key, dim, ok, bad) => {
    const L = TEXHALF.level,
      sh = dim >= 512 ? L : dim >= 256 && L >= 2 ? 1 : 0;
    get(
      'tex2/g/' + (sh ? 'h/' : '') + key + '.ktx2',
      'g/' + key,
      Math.max(0, sh - 1),
      (ct, mips) => {
        ct.mipmaps = mips;
        ct.image = { width: mips[0].width, height: mips[0].height };
        ct.minFilter = mips.length > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
        ct.colorSpace = THREE.NoColorSpace;
        ct.needsUpdate = true;
        S.gn++;
        if (sh) shrunk(mips[0], sh);
        ok(ct);
        return new Set([ct]);
      },
      bad
    );
  };
  whenLoaded(() => {
    if (S.names.size || S.gn)
      LOADLOG.note(
        S.n || S.gn
          ? 'Texturen KTX2: ' +
              S.n +
              ' + ' +
              S.gn +
              ' Modellbilder (' +
              Object.entries(S.fmt)
                .map(([k, v]) => v + ' ' + k)
                .join(', ') +
              '), ' +
              Math.round(S.mb) +
              ' MB' +
              (S.fails ? ', ' + S.fails + ' als Bild' : '')
          : 'Texturen KTX2 aus: ' + (S.why || 'keine geladen'),
        true
      );
  });
  return S;
})();
// The glTF files carry geometry and images as data: URIs. Strict content-security policies (the artifact viewer in the Claude app) refuse
// to fetch() data: URIs, so every model failed there. The parser now decodes them itself: buffers with atob, images through
// createImageBitmap from a Blob (an <img> where that is missing). The loading manager stays busy until a model is fully parsed.
export function b64bytes(uri) {
  // laden: the browser's own way where it has one (Chrome since 2025) – ten times as fast, and no text of the same length in between
  if (Uint8Array.fromBase64)
    try {
      return Uint8Array.fromBase64(uri.slice(uri.indexOf(',') + 1));
    } catch (e) {}
  const s = atob(uri.slice(uri.indexOf(',') + 1));
  const u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u;
}
let GLTF_N = 0;
export function gltfDataURIs(loader) {
  loader.register(parser => {
    const man = parser.options.manager || THREE.DefaultLoadingManager,
      key = 'gltf-parse-' + ++GLTF_N;
    let ended = false;
    man.itemStart(key);
    const done = () => {
      if (!ended) {
        ended = true;
        man.itemEnd(key);
      }
    };
    const op = parser.parse;
    parser.parse = function (onLoad, onError) {
      return op.call(
        this,
        r => {
          try {
            onLoad(r);
          } finally {
            done();
          }
        },
        e => {
          done();
          if (onError) onError(e);
        }
      );
    };
    const lb = parser.loadBuffer;
    parser.loadBuffer = function (i) {
      const d = this.json.buffers[i];
      if (d && d.uri && d.uri.startsWith('data:')) {
        try {
          return Promise.resolve(b64bytes(d.uri).buffer);
        } catch (e) {
          return Promise.reject(e);
        }
      }
      return lb.call(this, i);
    };
    const tl = parser.textureLoader;
    // the loader hands the glTF parser a finished texture (not an image): an image as before, or – where tex2/g/ has the image as KTX2
    // (TEX2.g, key from the data URI) – a compressed texture; the parser sets sampler, flipY and colour space on either
    const texOf = im => {
      const t = new THREE.Texture(im);
      t.needsUpdate = true;
      return t;
    };
    parser.textureLoader = {
      isImageBitmapLoader: false,
      setCrossOrigin() {
        return this;
      },
      setRequestHeader() {
        return this;
      },
      setPath() {
        return this;
      },
      load(url, onLoad0, onProgress, onError) {
        if (!url.startsWith('data:'))
          return tl.isImageBitmapLoader
            ? tl.load(url, bm => onLoad0(texOf(bm)), onProgress, onError)
            : tl.load(url, onLoad0, onProgress, onError);
        const k = TEX2.on && TEX2.g ? TEX2.gkey(url) : null;
        if (k && TEX2.g[k]) {
          TEX2.loadG(k, TEX2.g[k], onLoad0, () => fromImage(url, onLoad0, onError));
          return;
        }
        fromImage(url, onLoad0, onError);
      },
    };
    const schon = LEICHT ? LEICHT.teil(parser.options.path || '') : 0; // (planer: the pictures of a light model for phones are halved)
    const fromImage = (url, onLoad0, onError) => {
      const onLoad = im => onLoad0(texOf(im));
      const viaImg = () => {
        const im = new Image();
        im.onload = () => onLoad(halfImage(im, schon));
        im.onerror = onError;
        im.src = url;
      }; // V16b6: halved on phones
      let blob;
      try {
        blob = new Blob([b64bytes(url)], { type: url.slice(5, url.indexOf(';')) });
      } catch (e) {
        viaImg();
        return;
      }
      if (typeof createImageBitmap !== 'function') {
        viaImg();
        return;
      }
      let p;
      try {
        p = createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      } catch (e) {
        viaImg();
        return;
      }
      p.then(bm => onLoad(halfImage(bm, schon)), viaImg);
    };
    return { name: 'PAV_data_uri' };
  });
  return loader;
}
export const GLL = gltfDataURIs(new GLTFLoader(LM));
GLL.setMeshoptDecoder(MeshoptDecoder); // models: meshopt-compressed geometry and WebP images inside the JSON
if (LEICHT) zuerstLeicht(GLL);
export const TEXMAN = window.TEXMAN || {}; // {name:{tile:[w,h], rot}} injected at build
export const ANISO = Math.min(8, R.capabilities.getMaxAnisotropy());
const texCache = {};
// for the tests: every texture file and how it came (compressed or image, size of the base level)
TEX2.files = () =>
  Object.entries(texCache).map(([k, r]) => ({
    file: k,
    k2: !!r.tex.isCompressedTexture,
    ok: r.ok,
    w: (r.tex.image && r.tex.image.width) || 0,
    mb: r.tex.isCompressedTexture ? r.tex.mipmaps.reduce((s, m) => s + m.data.byteLength, 0) / 1e6 : 0,
  }));
// planer: photos that wait until something made of them is seen (SITE.tempo; grund/tempo/bilder.js fetches them): { tex, hol(manager), fein: relief or shine }
export const VORRAT = new Set();
// img: always the image (pixels on the CPU – the ground's detail array draws them into a canvas)
// spaeter: this photo may wait, if the garden lets photos wait; whoever asks without it gets it at once
export function texFile(file, srgb, img, spaeter) {
  const key = file + (srgb ? '|s' : '|l') + (img ? '|i' : '');
  if (texCache[key]) {
    if (!spaeter && texCache[key].hol) texCache[key].hol();
    return texCache[key];
  }
  const rec = { tex: null, ok: null, fails: [], clones: [] };
  const done = () => {
      rec.ok = true;
      rec.clones.forEach(c => (c.needsUpdate = true));
      markDirty(true);
    },
    fail = () => {
      rec.ok = false;
      rec.fails.forEach(f => f());
    };
  const stem = TEX2.on && !img ? TEX2.stem(file) : null;
  if (stem) {
    rec.tex = new THREE.Texture();
    rec.k2 = stem;
    TEX2.load(
      stem,
      rec,
      () => {
        rec.ok = true;
        markDirty(true);
      },
      () => {
        rec.k2 = null;
        TEX2.back++;
        new THREE.ImageLoader(LM).setCrossOrigin('anonymous').load(
          BASE + file,
          im => {
            rec.tex.image = im;
            rec.tex.needsUpdate = true;
            done();
          },
          undefined,
          fail
        );
      }
    );
  } else if (spaeter && TEMPO.an) {
    const art = FEIN.art(file);
    rec.fein = !!art;
    rec.tex = art ? FEIN.leer(art) : FEIN.farbe(new THREE.Texture(), LEICHT && LEICHT.ton(BASE + file));
    VORRAT.add(rec);
    rec.hol = (manager = LM) => {
      rec.hol = null;
      VORRAT.delete(rec);
      return new Promise(fertig =>
        new THREE.ImageLoader(manager).setCrossOrigin('anonymous').load(
          BASE + file,
          im => HOCH.nimm(rec.tex, im, () => (done(), fertig())),
          undefined,
          () => (fail(), fertig())
        )
      );
    };
  } else rec.tex = TXL.load(BASE + file, done, undefined, fail);
  rec.tex.wrapS = rec.tex.wrapT = THREE.RepeatWrapping;
  rec.tex.anisotropy = ANISO;
  if (srgb) rec.tex.colorSpace = THREE.SRGBColorSpace;
  texCache[key] = rec;
  return rec;
}
export function texUse(file, srgb, rep, rot = 0, spaeter = false) {
  const rec = texFile(file, srgb, false, spaeter);
  const t = rec.tex.clone();
  t.repeat.set(rep[0], rep[1]);
  t.rotation = rot;
  // (v60: a copy shows the picture the graphics card has already – „needsUpdate“ would hand it over once more, for every copy)
  if (rec.ok && t.isCompressedTexture) t.version++;
  else if (rec.ok) t.needsUpdate = true;
  else rec.clones.push(t);
  return { t, rec };
}
// ---------- sky-visibility volume (baked ambient occlusion for the house, see bake) ----------
export const SV = {
  tex: { value: null },
  min: { value: new THREE.Vector3() },
  size: { value: new THREE.Vector3(1, 1, 1) },
  on: { value: 0 },
  floor: { value: 0.15 },
  gain: { value: 2.8 },
};
// baked global illumination around the pavilion (test/gi.py): irradiance from sky and two bounces of sun and sky light, per light mode;
// replaces the image-based diffuse light inside its box (E(n) = A · (1 + B·n), A log-encoded RGB, B direction term)
// v25-drinnen: the light of the garden's room the eye is in or looks into (drinnen/raumlicht.js): daylight from its windows, what floor and walls throw back, its
// lamps – on a small grid, in the room's own box (m: from the world into it, 0 … 1; its alpha says how deep a point lies in the room, so that the wall's
// outer side, the roof and the lawn stay as they are). It is read through the two places of the pavilion's pictures (a shader may have
// sixteen, and some have them all): while a room is on, those hold the room's. k: x on, y and z the range of the powers of two, w one over the light outside
export const RAUMU = {
  a: null,
  b: null,
  m: { value: new THREE.Matrix4() },
  k: { value: new THREE.Vector4(0, 0, 1, 1) },
};
const giPlatz = q => ({
  v: null,
  get value() {
    return RAUMU.k.value.x > 0.5 ? RAUMU[q] : this.v;
  },
  set value(t) {
    this.v = t;
  },
});
export const GI = {
  a: giPlatz('a'),
  b: giPlatz('b'),
  on: { value: 0 },
  lo: { value: 0 },
  hi: { value: 1 },
  k: { value: 1 },
  tint: { value: new THREE.Vector3(1, 1, 1) },
  min: { value: new THREE.Vector3() },
  size: { value: new THREE.Vector3(1, 1, 1) },
};
// sun shadows of the moving figures: the sun's own shadow map only changes with the buildings (it is redrawn on demand), so people, goats
// and the tractor get a small depth map of their own from the sun's direction (npc/npc_real.js, redrawn every frame around the figures near
// the camera); every patched material multiplies the sun's light by it: real shadows on lawn, grass blades, walls and the figures themselves.
// Soft edge like the sun's half-degree disc: a short blocker search sets the filter width from the distance to the occluder.
export const FIGSH = {
  map: { value: null },
  mat: { value: new THREE.Matrix4() },
  on: { value: 0 },
  texel: { value: 1 / 1024 },
  wtexel: { value: 0.01 },
  range: { value: 40 },
  bias: { value: 0.001 },
};
// (v25-fluss: textureLod – this map and the volumes below have one level. With screen derivatives Direct3D unrolled both loops in 94 shaders and ran them for
// every pixel, also where no figure is near)
const FIGSH_GLSL = `uniform sampler2D uFSMap; uniform mat4 uFSMat; uniform float uFSOn, uFSTexel, uFSWTexel, uFSRange, uFSBias;
float figSh() {
  if ( uFSOn < 0.5 ) return 1.0;
  vec3 c = ( uFSMat * vec4( vSVW, 1.0 ) ).xyz;
  if ( c.x <= 0.004 || c.x >= 0.996 || c.y <= 0.004 || c.y >= 0.996 || c.z <= 0.0 || c.z >= 1.0 ) return 1.0;
  if ( unpackRGBAToDepth( textureLod( uFSMap, vec2( 0.5 * uFSTexel ), 0.0 ) ) < 0.99 ) return 1.0;   // its corner is always empty: a map that failed (low memory) casts nothing
  float z = c.z - uFSBias, bs = 0.0, bn = 0.0;
  for ( int k = 0; k < 5; k ++ ) { vec2 o = k == 0 ? vec2( 0.0 ) : vec2( k == 1 ? 5.0 : ( k == 2 ? -5.0 : 0.0 ), k == 3 ? 5.0 : ( k == 4 ? -5.0 : 0.0 ) );
    float d = unpackRGBAToDepth( textureLod( uFSMap, c.xy + o * uFSTexel, 0.0 ) ); if ( d < z ) { bs += d; bn += 1.0; } }
  if ( bn < 0.5 ) return 1.0;
  float r = clamp( ( 0.0047 * ( z - bs / bn ) * uFSRange + 0.004 ) / uFSWTexel, 1.0, 5.0 );
  float s = 0.0;
  for ( int i = -1; i <= 1; i ++ ) for ( int j = -1; j <= 1; j ++ ) s += step( z, unpackRGBAToDepth( textureLod( uFSMap, c.xy + vec2( float( i ), float( j ) ) * r * uFSTexel, 0.0 ) ) );
  return s / 9.0; }
`;
// the sun is the only directional light: its shadow term gets the figures' shadow as a second factor
const LFB_FIG = (() => {
  const s = THREE.ShaderChunk.lights_fragment_begin,
    rx =
      /(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (?:get|sun)Shadow\( directionalShadowMap\[ i \][^;]*;)/g; // (every place: the sun stands there twice, core/head.js) feat/fotorealismus: sunShadow() – the sun's shadow in cascades (foto/schatten_glsl.js)
  if (!rx.test(s)) {
    console.warn('Figurenschatten: three-Shader geändert, aus');
    return null;
  }
  return s.replace(rx, '$1\n\t\tif ( directLight.visible ) directLight.color *= figSh();');
})();
// V16a: lawn and gravel near the pavilion get only a little of the room lamps (point lights have no shadows: without this the whole gravel bed
// glowed at night as if the walls were glass); the spill through windows and doors stays as a faint glow
const LFB_P = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
const LFB_LEAK = (() => {
  if (window.SITE && window.SITE.pavillon === false) return null; // (planer: a garden without the pavilion dims no lamp at its place)
  const s = LFB_FIG || THREE.ShaderChunk.lights_fragment_begin;
  // (every place: the lamps stand there twice, once as three writes them out and once as a loop – core/head.js)
  return s.includes(LFB_P) ? s.split(LFB_P).join(LFB_P + '\n\t\tdirectLight.color *= svLeakF();') : null;
})();
const LEAK_GLSL = `float svLeakF() { return mix( 0.16, 1.0, smoothstep( 4.6, 9.0, length( vSVW.xz - vec2( ${LAGE.an ? LAGE.C[0].toFixed(3) + ', ' + (-LAGE.C[1]).toFixed(3) : '2.0, -2.0'} ) ) ) ); }\n`;
// lage (22.12.2026): the volumes (sky visibility, bounced light) were baked in the axes of the garden's drawing. With the garden turned to its real
// place a point and its normal are turned back before the lookup – as constants (?lage=echt holds for the whole visit); without it LGS is null and
// the shader's text is what it was.
const LGS = LAGE.an
  ? (() => {
      const e = LAGE.M.clone().invert().elements,
        n = v => v.toFixed(6),
        zeile = (a, b, t) => `${n(e[a])} * v.x + ${n(e[b])} * v.z` + (t == null ? '' : ` + ${n(e[t])}`);
      return `vec3 lagP( vec3 v ) { return vec3( ${zeile(0, 8, 12)}, v.y, ${zeile(2, 10, 14)} ); }
vec3 lagN( vec3 v ) { return vec3( ${zeile(0, 8)}, v.y, ${zeile(2, 10)} ); }\n`;
    })()
  : null;
const SVP = LGS ? 'lagP( vSVW )' : 'vSVW';
// natur-aussen (23.12.2026): the small lamps of the garden – candles, lanterns, torches, fires, strings of bulbs (gg/gg_dinge_abend.js writes them). Not
// three's point lights, which every shader reckons one by one day and night: up to NAHLICHT.n of them in one array of numbers, passed over with a
// single comparison while nothing burns (v[3] = 0) and where none of them reaches. Diffuse light, added to the sky's – no new program, no new lamp.
// v: [x, y, z, r] a ball round all they reach, then per lamp [x, y, z, reach] [r, g, b, softness²], in three's world
export const NAHLICHT = { n: 14, v: { value: new Float32Array(4 * (1 + 2 * 14)) } };
const NAHL_U = `uniform vec4 uNahL[ ${1 + 2 * NAHLICHT.n} ];\n`,
  NAHL_GLSL = `
       if ( uNahL[ 0 ].w > 0.0 ) { vec3 nd = vSVW - uNahL[ 0 ].xyz;
         if ( dot( nd, nd ) < uNahL[ 0 ].w * uNahL[ 0 ].w ) { vec3 nn = normalize( inverseTransformDirection( geometryNormal, viewMatrix ) );
           for ( int i = 1; i < ${2 * NAHLICHT.n}; i += 2 ) { vec4 np = uNahL[ i ], nc = uNahL[ i + 1 ]; if ( np.w <= 0.0 ) break;
             vec3 nl = np.xyz - vSVW; float n2 = dot( nl, nl ), nq = n2 / ( np.w * np.w );
             if ( nq < 1.0 ) { nq = 1.0 - nq * nq; float ns = dot( nn, nl ) * inversesqrt( n2 + nc.w );
             #ifdef USE_ALPHATEST
               ns = 0.24 + ( ns > 0.0 ? 0.76 * ns : -0.2 * ns ); // leaves, grass: the light of a fire comes through them
             #else
               ns = max( 0.0, ns * 0.82 + 0.18 );
             #endif
               irradiance += nc.rgb * ( nq * nq / ( n2 + nc.w ) * ns ); } } } }`;
// planer (28.12.2026): a garden without baked light (SVMAN, GIMAN) and without the light of rooms (drinnen/raumlicht.js) says SITE.lichtraum === false. Then no surface
// carries the lines for them, nor their three volumes: a third less for every program to translate, and three places for pictures free in each
const LICHTRAUM = !(window.SITE && window.SITE.lichtraum === false);
// v25-drinnen: in a room (RAUMU) the light of the open sky gives way to the room's own; what shines mirrors as much of the sky as comes from there
// raumE: how much of the mean light a face gets that looks along n, for the way b it comes from (RAUMREIN.licht)
const RAUM_KOPF = `uniform mat4 uRL; uniform vec4 uRLK;
float raumE( vec3 b, vec3 n ) { float l = min( 0.999, length( b ) + 1e-4 ), e = 1.0 + 2.0 * l, a = ( 1.0 - l ) / ( 1.0 + l );
  return a + ( 1.0 - a ) * ( e + 1.0 ) * pow( max( 1e-4, 0.5 + 0.5 * dot( b, n ) / l ), e ); }
// in the lit room (1) or not: for rain and snow (render/stimmung.js), asked only while there are some
float raumDrin( vec3 p, vec3 n ) { if ( uRLK.x < 0.5 ) return 0.0; vec3 t = ( uRL * vec4( p + n * 0.07, 1.0 ) ).xyz;
  if ( any( lessThan( t, vec3( 0.0 ) ) ) || any( greaterThan( t, vec3( 1.0 ) ) ) ) return 0.0; return smoothstep( 0.494, 0.512, textureLod( uGIA, t, 0.0 ).a ); }
#define RAUM_DRIN raumDrin( vSVW, inverseTransformDirection( normal, viewMatrix ) )\n`;
const RAUM_GLSL = `
       float rlH = 0.0;
       if ( uRLK.x > 0.5 ) {
         // (read 7 cm before the face: a wall's inner side gets the room's light, its outer side the garden's, however thin it is; RAUMREIN.VOR)
         vec3 rN = normalize( inverseTransformDirection( geometryNormal, viewMatrix ) ), rt = ( uRL * vec4( vSVW + rN * 0.07, 1.0 ) ).xyz;
         if ( all( greaterThan( rt, vec3( 0.0 ) ) ) && all( lessThan( rt, vec3( 1.0 ) ) ) ) {
           vec4 rA = textureLod( uGIA, rt, 0.0 ); rlH = smoothstep( 0.494, 0.512, rA.a );
           if ( rlH > 0.0 ) {
             vec3 rB = textureLod( uGIB, rt, 0.0 ).rgb * 2.0 - 1.0, rE = exp2( mix( vec3( uRLK.y ), vec3( uRLK.z ), rA.rgb ) );
             // (curtains, leaves, shades: what is thin and seen from both sides shines when the light stands behind it)
             float rE1 = raumE( rB, rN );
             if ( uSvDim.z > 0.5 ) rE1 = mix( rE1, raumE( rB, - rN ), 0.36 );
             vec3 rF = rE * rE1;
             irradiance *= 1.0 - rlH;
             #if defined( RE_IndirectSpecular )
               iblIrradiance = mix( iblIrradiance, rF, rlH );
               vec3 rR = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
               // (what shines in a room mirrors the room; of the sky only a last gleam – a stove's plate was blue as the night)
               vec3 rS = rE * raumE( rB, rR );
               radiance = mix( radiance, mix( radiance * min( 1.0, dot( rS, vec3( 0.2126, 0.7152, 0.0722 ) ) * uRLK.w ), rS * RECIPROCAL_PI, 0.8 ), rlH );
             #else
               irradiance += rF * rlH;
             #endif
           } } }`;
function svDimVon(m) {
  const v = new THREE.Vector3();
  return {
    get value() {
      const d = m.userData.svDim;
      // (z, v25-drinnen: thin and seen from both sides – a curtain, a leaf; DOUBLE_SIDED no longer says so, one program serves both: build.py)
      return v.set(d ? +d[0].toFixed(3) : 1, d ? +d[1].toFixed(3) : 0, m.side === THREE.DoubleSide ? 1 : 0);
    },
  };
}
function grimeVon(m) {
  const v = new THREE.Vector4();
  return {
    get value() {
      const g = m.userData.grime;
      return g ? v.set(+g[0].toFixed(3), +g[1].toFixed(3), +g[2].toFixed(3), +(g[3] || 0).toFixed(3)) : v;
    },
  };
}
export function patchSV(m) {
  if (m.userData.svPatched) return m;
  m.userData.svPatched = true;
  const prev = m.onBeforeCompile;
  // garten-stile (V20p): what the material did before this patch, kept on it (own properties – a clone copies neither): an aged twin of
  // a planned building starts from it and gets a patch of its own (gbau/gb_3d.js alt)
  m.svPrev = prev;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    if (m.svMoos) sh.uniforms.uGMoos = m.svMoos; // garten-stile (V20p): moss of „bemoost“ (grime below)
    if (m.userData.grime) Object.assign(sh.uniforms, { uNahK: m.nahK || NAH0, uNahAn: NAHAN }); // natur-nah
    sh.uniforms.uSV = SV.tex;
    sh.uniforms.uSVMin = SV.min;
    sh.uniforms.uSVSize = SV.size;
    sh.uniforms.uSVOn = SV.on;
    sh.uniforms.uSVFloor = SV.floor;
    sh.uniforms.uSVGain = SV.gain;
    sh.uniforms.uGIA = GI.a;
    sh.uniforms.uGIB = GI.b;
    sh.uniforms.uGIOn = GI.on;
    sh.uniforms.uGILo = GI.lo;
    sh.uniforms.uGIHi = GI.hi;
    sh.uniforms.uGIK = GI.k;
    sh.uniforms.uGITint = GI.tint;
    sh.uniforms.uGIMin = GI.min;
    sh.uniforms.uGISize = GI.size;
    sh.uniforms.uFSMap = FIGSH.map;
    sh.uniforms.uFSMat = FIGSH.mat;
    sh.uniforms.uFSOn = FIGSH.on;
    sh.uniforms.uFSTexel = FIGSH.texel;
    sh.uniforms.uFSWTexel = FIGSH.wtexel;
    sh.uniforms.uFSRange = FIGSH.range;
    sh.uniforms.uFSBias = FIGSH.bias;
    sh.uniforms.uNahL = NAHLICHT.v; // natur-aussen
    sh.uniforms.uRL = RAUMU.m; // v25-drinnen
    sh.uniforms.uRLK = RAUMU.k;
    // v25-fluss: a material's own numbers as uniforms, not in the text – thirteen kinds of weathered wood, metal and stone were thirteen programs with the
    // same lines (Direct3D takes half a second for each). Read from userData whenever they are handed over: other modules write them there
    sh.uniforms.uSvDim = svDimVon(m);
    if (m.userData.grime) sh.uniforms.uGrime = grimeVon(m);
    sh.vertexShader =
      'varying vec3 vSVW;\n' +
      sh.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
       { vec4 sw = vec4( transformed, 1.0 );
       #ifdef USE_INSTANCING
         sw = instanceMatrix * sw;
       #endif
         vSVW = ( modelMatrix * sw ).xyz + normalize( mat3( modelMatrix ) * objectNormal ) * 0.06; }`
      );
    const G = m.userData.grime;
    sh.fragmentShader =
      (LICHTRAUM
        ? 'precision highp sampler3D;\nuniform sampler3D uSV, uGIA, uGIB; uniform vec3 uSVMin, uSVSize, uGIMin, uGISize, uGITint; uniform float uSVOn, uSVFloor, uSVGain, uGIOn, uGILo, uGIHi, uGIK; uniform vec3 uSvDim; varying vec3 vSVW;\n' +
          RAUM_KOPF // v25-drinnen
        : 'uniform vec3 uSvDim; varying vec3 vSVW;\n') +
      NAHL_U + // natur-aussen
      (LGS || '') +
      (G ? 'uniform vec4 uGrime;\n' + GRIME_GLSL : '') +
      (G && m.svMoos ? 'uniform float uGMoos;\n' : '') +
      (G ? 'uniform vec4 uNahK; uniform float uNahAn;\n' : '') + // natur-nah
      (G
        ? sh.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
       vec2 nahS = vec2( 0.0 );${NAH_GLSL}
       { float h = vSVW.y - 0.06; float g = 1.0 - smoothstep(0.0, uGrime.y, h); float n = gNoise(vSVW.xz * 3.1 + vec2(vSVW.y * 2.3, 0.0));
         float splash = g * (0.55 + 0.45 * n);   // rain splash and soil near the ground
         vec3 dirt = vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(0.78, 0.72, 0.62);
         diffuseColor.rgb = mix(diffuseColor.rgb, dirt, splash * uGrime.x);
         float m2 = gNoise(vSVW.xz * 0.45 + vec2(0.0, vSVW.y * 0.6)) * 0.6 + gNoise(vSVW.xz * 1.7 + vec2(vSVW.y * 2.1)) * 0.4;   // weathering patches
         diffuseColor.rgb *= 1.0 - uGrime.z + 2.0 * uGrime.z * m2;
         if ( uGrime.w > 0.0 ) {
         float sk = gNoise(vec2((vSVW.x + vSVW.z) * 7.0, vSVW.y * 0.45)) * 0.65 + gNoise(vec2((vSVW.x - vSVW.z) * 17.0, vSVW.y * 0.9)) * 0.35;   // rain streaks running down
         diffuseColor.rgb *= 1.0 - uGrime.w * smoothstep(0.5, 0.9, sk); }${m.svMoos ? MOOS_GLSL : ''} }`
          )
        : sh.fragmentShader
      ).replace(
        '#include <lights_fragment_maps>',
        '#include <lights_fragment_maps>' +
          (LICHTRAUM
            ? `
       float giHit = 0.0; vec3 giE = vec3( 0.0 );
       if ( uGIOn > 0.5 && uRLK.x < 0.5 ) { vec3 gt = ( ${SVP} - uGIMin ) / uGISize;
         if ( all( greaterThan( gt, vec3( 0.0 ) ) ) && all( lessThan( gt, vec3( 1.0 ) ) ) ) {
           vec3 nW = ${LGS ? 'lagN( normalize( inverseTransformDirection( geometryNormal, viewMatrix ) ) )' : 'normalize( inverseTransformDirection( geometryNormal, viewMatrix ) )'};
           vec3 gA = exp2( mix( vec3( uGILo ), vec3( uGIHi ), textureLod( uGIA, gt, 0.0 ).rgb ) ); vec3 gB = ( textureLod( uGIB, gt, 0.0 ).rgb * 2.0 - 1.0 ) * 1.5;
           vec3 ge = min( gt, 1.0 - gt ) * uGISize;   // V16a: the volume fades out over its last 1.5 m sideways (no rectangle on the lawn)
           giE = gA * max( 0.0, 1.0 + dot( gB, nW ) ) * uGIK * uGITint; giHit = smoothstep( 0.0, 1.5, min( ge.x, ge.z ) ); } }
       if ( uSVOn > 0.5 ) { vec3 st = ( ${SVP} - uSVMin ) / uSVSize;
         if ( all( greaterThan( st, vec3( 0.0 ) ) ) && all( lessThan( st, vec3( 1.0 ) ) ) ) {
           float sv = textureLod( uSV, st, 0.0 ).r; sv = uSVFloor + ( 1.0 - uSVFloor ) * clamp( sv * uSVGain, 0.0, 1.0 );
           irradiance *= sv;
           #if defined( RE_IndirectSpecular )
             iblIrradiance = mix( iblIrradiance * sv, giE, giHit ); radiance *= sv;
           #endif
         } }${RAUM_GLSL}`
            : `
       const float rlH = 0.0;`) +
          `
       { const vec3 LW = vec3( 0.2126, 0.7152, 0.0722 ); float K = mix( uSvDim.x, 1.0, rlH ), D = uSvDim.y * ( 1.0 - rlH );   // indoors: weaker sky light with less colour (dimIndoor) – not in a room that has its own (rlH)
         irradiance = mix( irradiance, vec3( dot( irradiance, LW ) ), D ) * K;
         #if defined( RE_IndirectSpecular )
           iblIrradiance = mix( iblIrradiance, vec3( dot( iblIrradiance, LW ) ), D ) * K; radiance *= K;
         #endif
       }` +
          NAHL_GLSL // natur-aussen
      );
    // natur-nah: the fine grain's slopes added to the photo's
    if (G) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', NFM_NAH);
    const lfb = m.userData.leak && LFB_LEAK ? LFB_LEAK : LFB_FIG;
    if (lfb && sh.fragmentShader.includes('#include <lights_fragment_begin>'))
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <lights_fragment_begin>', lfb)
        .replace('void main() {', (LFB_FIG ? FIGSH_GLSL : '') + (lfb === LFB_LEAK ? LEAK_GLSL : '') + 'void main() {');
  };
  m.svObc = m.onBeforeCompile; // laden: nothing else was added to the shader as long as this is still it (boot/laden_shader.js)
  const key = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : null;
  m.svKeyPrev = key; // garten-stile (V20p): see svPrev
  m.customProgramCacheKey = () =>
    (key ? key() : '') +
    '|sv' +
    (m.userData.grime ? '|g' : '') + // (v25-fluss: its numbers are uniforms)
    (m.svMoos ? '|gm' : '') +
    (m.userData.leak && LFB_LEAK ? '|lk' : '');
  return m;
}
// natur-nah (23.12.2026): the photos of wood and stone have 500 to 1000 pixels a metre – from 50 cm a picture point of the screen is finer than theirs
// and the grain goes soft. Within arm's reach (2.4 m) the weathered surfaces (grime) get a finer grain by rule: fibres and pores along the wood's grain,
// sand and pits in stone, with their relief. Only there (a branch), only in shaders that have the grime already: no new program, no texture.
// NAHAN: one switch for all of them – 1 only while render/nah.js runs on the tiers „mittel“ and „hoch“, so the fast tier pays nothing for it
// uNahK (pbrMat): metres a repeat of the photo in both directions, z: 1 the grain runs up the picture, 2 across it, 3 stone, 0 nothing; w: how strong
export const NAHAN = { value: 0 };
const NAH0 = { value: new THREE.Vector4(1, 1, 0, 0) },
  NAH_ART = {
    larch: 2,
    oak: 1,
    deck: 1,
    paintwood: 1,
    weatherwood: 1,
    char: 1,
    barndoor: 1,
    concrete: 3,
    flagstone: 3,
    plaster_ext: 3,
    fibrecement: 3,
  };
const NFM_NAH = THREE.ShaderChunk.normal_fragment_maps.replace(
  'mapN.xy *= normalScale;',
  'mapN.xy = mapN.xy * normalScale + nahS;'
);
const NAH_GLSL = `
       #ifdef USE_MAP
       { float nahD = length( vViewPosition ); vec2 nahG = fwidth( vMapUv ) * uNahK.xy;   // metres one pixel covers on the surface
         if ( uNahAn > 0.0 && nahD < 2.4 && uNahK.z > 0.5 ) {
           // each size of grain only while a pixel is finer than it: a fibre between two pixels flickers and draws patterns over the wall
           float nk = ( 1.0 - smoothstep( 0.7, 2.4, nahD ) ) * uNahK.w * uNahAn; vec2 np = vMapUv * uNahK.xy;
           if ( uNahK.z < 2.5 ) {
             vec2 q = uNahK.z < 1.5 ? np : np.yx;   // q.x across the fibres, q.y along them, metres
             vec4 da = 1.0 - smoothstep( vec4( 0.35 ), vec4( 0.9 ), ( uNahK.z < 1.5 ? nahG.x : nahG.y ) * vec4( 210.0, 640.0, 1750.0, 1100.0 ) );
             float c = gNoise( vec2( q.x * 210.0 + 11.0, q.y * 3.0 ) );
             float a = gNoise( vec2( q.x * 640.0, q.y * 9.0 ) ), a2 = gNoise( vec2( q.x * 640.0 + 0.45, q.y * 9.0 ) ), b = gNoise( vec2( q.x * 1750.0 + 7.0, q.y * 52.0 ) );
             float po = smoothstep( 0.74, 0.95, gNoise( vec2( q.x * 1100.0 + 3.0, q.y * 31.0 ) ) ) * da.w;
             diffuseColor.rgb *= ( 1.0 + nk * ( 0.17 * ( c - 0.5 ) * da.x + 0.30 * ( a - 0.5 ) * da.y + 0.26 * ( b - 0.5 ) * da.z ) ) * ( 1.0 - nk * 0.34 * po );
             nahS = ( uNahK.z < 1.5 ? vec2( 1.0, 0.0 ) : vec2( 0.0, 1.0 ) ) * ( a - a2 ) * nk * da.y * 0.85;
           } else {
             vec3 da = 1.0 - smoothstep( vec3( 0.35 ), vec3( 0.9 ), max( nahG.x, nahG.y ) * vec3( 170.0, 430.0, 1250.0 ) );
             float a = gNoise( np * 430.0 ), a2 = gNoise( np * 430.0 + vec2( 0.5, 0.0 ) ), a3 = gNoise( np * 430.0 + vec2( 0.0, 0.5 ) ), b = gNoise( np * 1250.0 + 5.0 );
             float pit = smoothstep( 0.8, 0.96, gNoise( np * 170.0 + 9.0 ) ) * da.x;
             diffuseColor.rgb *= ( 1.0 + nk * ( 0.24 * ( a - 0.5 ) * da.y + 0.3 * ( b - 0.5 ) * da.z ) ) * ( 1.0 - nk * 0.4 * pit );
             nahS = vec2( a - a2, a - a3 ) * nk * da.y * 0.9;
           }
         } }
       #endif`;
// weathering of outdoor surfaces: soil and splash near the ground (strength k up to height h m), large soft patches (variation v)
const GRIME_GLSL = `float gHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gNoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(gHash(i), gHash(i + vec2(1.0, 0.0)), u.x), mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), u.x), u.y); }
`;
// garten-stile (V20p): moss of an aged planned building („bemoost“), strength by the uniform uGMoos (0 for „vergraut“: the same program).
// Cushions in patches on what faces up (roofs, sills, rims), more where it faces north (model north is three's −z); a green foot on the
// walls where the rain splashes (h: the height over the ground, from the grime block); their colour from dark in the hollows to
// yellow-green where the cushions catch the light – the cushion's grain finer than the patches.
const MOOS_GLSL = `
         if (uGMoos > 0.001) {
         #ifndef FLAT_SHADED
           vec3 nW = normalize(inverseTransformDirection(vNormal, viewMatrix)) * (gl_FrontFacing ? 1.0 : -1.0);
         #else
           vec3 nW = normalize(cross(dFdx(vSVW), dFdy(vSVW)));
         #endif
           float up = smoothstep(0.3, 0.75, nW.y), north = smoothstep(-0.35, 0.65, -nW.z);
           // value noise in turned and warped coordinates: no edges along the grid of the noise
           vec2 pw = vSVW.xz + vec2(vSVW.y * 0.7, -vSVW.y * 0.4), r1 = mat2(0.8, -0.6, 0.6, 0.8) * pw, r2 = mat2(0.28, -0.96, 0.96, 0.28) * pw;
           float w = gNoise(r2 * 2.3 + 7.1) - 0.5;
           float q1 = gNoise(r1 * 1.1 + 3.7), q2 = gNoise(r1 * 4.6 + w * 1.4 + 11.2);
           float q3 = gNoise(r2 * 17.0 + w * 3.0 + 5.3) * 0.7 + gNoise(r1 * 33.0 + 2.1) * 0.3, q4 = gNoise(r2 * 63.0 + 1.9);
           float cov = q3 * 0.6 + q2 * 0.4, t = mix(0.7, 0.6, north) - 0.1 * q1;   // cushions of a few cm in groups, where it is damp
           float onTop = up * smoothstep(t - 0.07, t + 0.07, cov);
           float atFoot = (1.0 - up) * (1.0 - smoothstep(0.02, 0.45, h)) * smoothstep(0.42, 0.6, q2 * 0.6 + q3 * 0.4) * mix(0.55, 1.0, north);
           float mo = uGMoos * clamp(max(onTop, 0.75 * atFoot) * (0.8 + 0.2 * q4), 0.0, 1.0);
           diffuseColor.rgb *= mix(vec3(1.0), vec3(0.82, 0.9, 0.66), uGMoos * up * 0.35 * smoothstep(0.35, 0.7, q1));   // a film of algae around
           vec3 mc = mix(vec3(0.022, 0.036, 0.008), vec3(0.085, 0.115, 0.024), clamp(q4 * 0.45 + q3 * 0.35 + q2 * 0.2, 0.0, 1.0));
           diffuseColor.rgb = mix(diffuseColor.rgb, mc, mo);
         }`;
// moos (garten-stile, V20p): a uniform { value } – the material gets the moss above, as strong as its value
export function grime(m, k = 0.45, h = 0.45, v = 0.08, st = 0, moos = null) {
  if (!m || !m.isMaterial) return m;
  m.userData.grime = [k, h, v, st];
  if (moos) m.svMoos = moos;
  patchSV(m);
  m.needsUpdate = true;
  return m;
}
// interior surfaces outside the baked volume (site buildings): weaker, desaturated sky light – a room is not lit by the green lawn below it
export function dimIndoor(m, k = 0.5, desat = 0.6) {
  m.userData.svDim = [k, desat];
  m.needsUpdate = true;
  return m;
}
// ---------- PBR material from texture set tex/<name>_{col,nrm,orm}.jpg|webp (world-metre UVs) ----------
export const texFileOf = (name, ch) => `tex/${name}_${ch}.${((TEXMAN[name] || {}).ext || {})[ch] || 'jpg'}`;
export function pbrMat(name, o = {}) {
  const tm = TEXMAN[name];
  const tile = o.tile || (tm && tm.tile) || [1, 1];
  const rep = [1 / tile[0], 1 / tile[1]];
  const rot = o.rot !== undefined ? o.rot : (tm && tm.rot) || 0;
  const m = new THREE.MeshStandardMaterial({
    color: o.color ?? 0xffffff,
    roughness: o.rough ?? 1,
    metalness: o.metal ?? 0,
    envMapIntensity: o.env ?? 1,
    side: o.side ?? THREE.FrontSide,
  });
  if (o.transparent) {
    m.transparent = true;
    m.opacity = o.opacity ?? 1;
  }
  if (o.wash) {
    const wc = new THREE.Color(o.wash[0]),
      k = o.wash[1],
      v = `vec3(${wc.r.toFixed(4)},${wc.g.toFixed(4)},${wc.b.toFixed(4)})`; // whitewash / glaze: blend the albedo towards a colour, grain stays visible
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>\n diffuseColor.rgb = mix( diffuseColor.rgb, ${v}, ${k.toFixed(3)} );`
      );
    };
    m.customProgramCacheKey = () => 'wash' + o.wash[0] + '_' + k;
  }
  if (o.grade) {
    const G = (m.userData.grade = { d: { value: 0 }, c: { value: new THREE.Color(0xffffff) }, k: { value: 0 } }); // live colour grading of the albedo (facade options: greyed / glazed wood)
    m.onBeforeCompile = sh => {
      sh.uniforms.uGD = G.d;
      sh.uniforms.uGC = G.c;
      sh.uniforms.uGK = G.k;
      sh.fragmentShader =
        'uniform float uGD, uGK; uniform vec3 uGC;\n' +
        sh.fragmentShader.replace(
          '#include <map_fragment>',
          '#include <map_fragment>\n { float gl = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ); diffuseColor.rgb = mix( mix( diffuseColor.rgb, vec3( gl ), uGD ), uGC, uGK ); }'
        );
    };
    m.customProgramCacheKey = () => 'grade';
  }
  m.name = name;
  // natur-nah: how the photo lies on the surface (patchSV reads it for the grain finer than the photo)
  if (NAH_ART[name]) m.nahK = { value: new THREE.Vector4(tile[0], tile[1], NAH_ART[name], o.nah ?? 1) };
  if (!tm) {
    m.color.set(o.fallback ?? 0x888888);
    m.roughness = o.fbRough ?? 0.85;
    return patchSV(m);
  }
  const ex = tm.ext || {},
    c = texUse(`tex/${name}_col.${ex.col || 'jpg'}`, true, rep, rot, true),
    n = texUse(`tex/${name}_nrm.${ex.nrm || 'jpg'}`, false, rep, rot, true),
    r = texUse(`tex/${name}_orm.${ex.orm || 'jpg'}`, false, rep, rot, true);
  m.map = c.t;
  m.normalMap = n.t;
  const ns = o.nrm ?? 1;
  m.normalScale.set(ns, ns);
  m.roughnessMap = r.t;
  m.aoMap = r.t;
  m.aoMapIntensity = o.ao ?? 0.7;
  if ((o.metal ?? 0) > 0 && o.metalMap) m.metalnessMap = r.t;
  c.rec.fails.push(() => {
    m.map = null;
    m.color.set(o.fallback ?? 0x888888);
    m.needsUpdate = true;
  });
  n.rec.fails.push(() => {
    m.normalMap = null;
    m.needsUpdate = true;
  });
  r.rec.fails.push(() => {
    m.roughnessMap = null;
    m.aoMap = null;
    m.metalnessMap = null;
    m.roughness = o.fbRough ?? 0.85;
    m.needsUpdate = true;
  });
  return patchSV(m);
}
export function plain(o) {
  return patchSV(new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o)));
}
// ---------- glTF models ----------
export const MODELS = window.MODELMAN || {}; // {id:{file,bbox:[x,y,z]}} injected at build
// each glTF is parsed once (textures decoded once, shared by every copy); a copy merges its meshes per material (one draw call per material, not per part)
const GLB_CACHE = {};
// quantized glTF attributes (KHR_mesh_quantization: normalized integers, scale in the node) → plain floats before baking a transform into them
export function toFloatAttrs(g) {
  for (const n of Object.keys(g.attributes)) {
    const a = g.attributes[n];
    if (a.array instanceof Float32Array && !a.normalized) continue;
    g.setAttribute(n, new THREE.BufferAttribute(LADEECKEN.zahlen(a), a.itemSize));
  }
  return g;
}
// natur-haus2 (23.12.2026): a model with bones that nobody moves (the bench vice). clone() leaves every copy on the original's skeleton, and that
// lies at the world's origin: the vices of both workshops and of Hubert's shed were all drawn there – since the garden stands at its real place in
// the middle of the tin garage's floor – and never on their benches. The pose of the bones goes into the mesh, the bones go.
export function ohneKnochen(root) {
  root.updateMatrixWorld(true);
  const list = [];
  root.traverse(o => o.isSkinnedMesh && list.push(o));
  const M = new THREE.Matrix4(),
    E = new THREE.Matrix4(),
    T = new THREE.Matrix4(),
    N = new THREE.Matrix3(),
    v = new THREE.Vector3(),
    ix = new THREE.Vector4(),
    wt = new THREE.Vector4();
  for (const o of list) {
    const sk = o.skeleton,
      a0 = o.geometry.attributes,
      g = toFloatAttrs(o.geometry.clone()),
      P = g.attributes.position,
      Q = g.attributes.normal,
      R3 = g.attributes.tangent;
    for (let i = 0; i < P.count; i++) {
      ix.fromBufferAttribute(a0.skinIndex, i);
      wt.fromBufferAttribute(a0.skinWeight, i);
      E.elements.fill(0);
      for (let k = 0; k < 4; k++) {
        const w = wt.getComponent(k),
          b = ix.getComponent(k);
        if (!w || !sk.bones[b]) continue;
        T.multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]);
        for (let e = 0; e < 16; e++) E.elements[e] += T.elements[e] * w;
      }
      M.copy(o.bindMatrixInverse).multiply(E).multiply(o.bindMatrix);
      v.fromBufferAttribute(P, i).applyMatrix4(M);
      P.setXYZ(i, v.x, v.y, v.z);
      if (Q) {
        v.fromBufferAttribute(Q, i).applyMatrix3(N.getNormalMatrix(M)).normalize();
        Q.setXYZ(i, v.x, v.y, v.z);
      }
      if (R3) {
        v.fromBufferAttribute(R3, i).transformDirection(M);
        R3.setXYZ(i, v.x, v.y, v.z);
      }
    }
    for (const n of ['skinIndex', 'skinWeight']) g.deleteAttribute(n);
    g.boundingBox = g.boundingSphere = null;
    const m = new THREE.Mesh(g, o.material);
    m.name = o.name;
    m.position.copy(o.position);
    m.quaternion.copy(o.quaternion);
    m.scale.copy(o.scale);
    o.parent.add(m);
    for (const c of o.children.slice()) m.add(c);
    o.parent.remove(o);
  }
  if (list.length) {
    const bones = [];
    root.traverse(o => o.isBone && !(o.parent && o.parent.isBone) && bones.push(o));
    for (const b of bones) b.parent && b.parent.remove(b);
  }
  return root;
}
function mergeByMaterial(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const groups = new Map();
  root.traverse(o => {
    if (
      o.isMesh &&
      !o.isSkinnedMesh &&
      !o.isInstancedMesh &&
      !Array.isArray(o.material) &&
      !(o.morphTargetInfluences && o.morphTargetInfluences.length)
    ) {
      const k = o.material.uuid;
      let a = groups.get(k);
      if (!a) groups.set(k, (a = []));
      a.push(o);
    }
  });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    try {
      let geos = list.map(o => {
        // (natur-start: every row read once into plain numbers of its own; the corners' order is only looked at)
        const q = o.geometry,
          g = new THREE.BufferGeometry();
        for (const [n, a] of Object.entries(q.attributes))
          g.setAttribute(n, new THREE.BufferAttribute(LADEECKEN.zahlen(a), a.itemSize));
        g.index = q.index;
        g.morphTargetsRelative = q.morphTargetsRelative;
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
        g.morphAttributes = {};
        return g;
      });
      const names = Object.keys(geos[0].attributes).filter(n =>
        geos.every(g => g.attributes[n] && g.attributes[n].itemSize === geos[0].attributes[n].itemSize)
      );
      for (const g of geos) for (const n of Object.keys(g.attributes)) if (!names.includes(n)) g.deleteAttribute(n);
      if (!geos.every(g => g.index)) geos = geos.map(g => (g.index ? g.toNonIndexed() : g));
      const mg = BufferGeometryUtils.mergeGeometries(geos, false);
      if (!mg) continue;
      const m = new THREE.Mesh(mg, list[0].material);
      m.castShadow = list.some(o => o.castShadow);
      m.receiveShadow = true;
      m.name = list[0].name;
      root.add(m);
      for (const o of list) o.parent.remove(o);
    } catch (e) {
      /* keep the separate parts */
    }
  }
  return root;
}
export function loadModel(id, cb, matFix) {
  const mm = MODELS[id];
  if (!mm) {
    cb(null);
    return;
  }
  const done = src => {
    if (!src) {
      cb(null);
      return;
    }
    const sc = src.clone(true);
    sc.traverse(o => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (matFix) o.material = matFix(o.material, o) || o.material;
      }
    });
    cb(mergeByMaterial(sc));
  };
  let c = GLB_CACHE[id];
  if (c) {
    if (c.scene) done(c.scene);
    else c.wait.push(done);
    return;
  }
  c = GLB_CACHE[id] = { scene: null, wait: [done] };
  GLL.load(
    BASE + 'models/' + mm.file,
    g => {
      ohneKnochen(g.scene); // natur-haus2
      g.scene.traverse(o => {
        if (o.isMesh) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach(mt => {
            // garten-tempo (V20u): no glTF material lets light through (KHR_materials_transmission) – with one such thing in view
            // three draws every opaque thing a second time for it (the compost bags in the workshop doubled the whole frame)
            if (mt.transmission > 0) mt.transmission = 0;
            // natur-haus2: the panes of the lanterns – their pictures lost the channel that lets one see through (WebP without alpha): the
            // lantern on the table was a black box, its candle never seen
            if (mt.transparent && /glass/i.test(mt.name)) {
              mt.map = mt.roughnessMap = mt.metalnessMap = mt.normalMap = null;
              mt.color.set(0xc9d2cf);
              mt.opacity = 0.14;
              mt.roughness = 0.08;
              mt.metalness = 0;
              mt.depthWrite = false;
            }
            if (mt.isMeshStandardMaterial) {
              patchSV(mt);
              if (mt.map) mt.map.anisotropy = ANISO;
              if (mt.alphaTest > 0 || mt.transparent) {
                mt.side = THREE.DoubleSide;
              }
            }
          });
        }
      });
      c.scene = g.scene;
      c.wait.splice(0).forEach(f => f(g.scene));
    },
    undefined,
    () => {
      c.wait.splice(0).forEach(f => f(null));
      delete GLB_CACHE[id];
    }
  );
}
// render requests: a new frame (frame) and a new shadow map (shadow) are due – set through markDirty, cleared by the render loops
// echt (render/standbild.js, 16.12.2026): something changed since the last frame – not only an animation that asked with
// markDirty(false, true) (the water's ripples): a still picture's average starts anew then, otherwise it takes the frame as one more sample
export const DIRTY = { frame: true, shadow: true, echt: true };
window.DIRTY = DIRTY; // tests: who asks for a new frame or a new shadow map (scratch probes, viz3/test/leistung.py)
export function markDirty(shadow, anim) {
  DIRTY.frame = true;
  if (shadow) DIRTY.shadow = true;
  if (!anim) DIRTY.echt = true; // standbild: anim – only something animated asks (the picture is the same otherwise)
}
// ---------- vegetation: one InstancedMesh per spatial cell, so frustum culling works; small detail additionally fades out of the draw list beyond maxD ----------
// Inside the house (walls all round) the far rule is halved; near tree cells switch between full and thinned leaf cards (lod pairs).
// V17g: a set may have several levels – { ms: [near, …, far], d: [beyond d[0] the second, …], sh } (one visible at a time; sh: the level the
// sun's shadow map is drawn with when the one in view is finer, VEG.shadowLOD around the shadow pass); and CULL below. ?nolod keeps the
// finest level everywhere and the lawn unthinned (to compare).
const NOLOD = /[?&]nolod\b/.test(location.search);
export const VEG = {
  far: [],
  lod: [],
  last: new THREE.Vector3(1e9, 0, 0),
  k: -1,
  lodK: 1, // the level distances and the lawn's thinning scaled by the render tier (render/render.js applyTier)
  update(p) {
    CULL.update(p);
    const k = window.inHouseNow && inHouseNow() ? 0.5 : 1;
    if (p.distanceToSquared(this.last) < 1 && k === this.k) return;
    this.last.copy(p);
    this.k = k;
    for (const im of this.far) {
      const bs = im.boundingSphere;
      if (!bs) continue;
      const d = bs.center.distanceTo(p) - bs.radius,
        th = im.userData.thin;
      im.visible = d < im.userData.maxD * k;
      // V17g: thinned with distance (userData.thin [d1, d2]: half beyond d1, a quarter beyond d2 – the instances lie in random order)
      if (th && !NOLOD)
        im.count =
          d < th[0] * this.lodK ? im.userData.n0 : d < th[1] * this.lodK ? im.userData.n0 >> 1 : im.userData.n0 >> 2;
    }
    // the plan and model views look from far: there the second level at most (the crowns as before)
    const lim = window.GAME && GAME.P && GAME.P.mode !== 'walk' ? 1 : 9;
    for (const L of this.lod) {
      if (L.ms) {
        const bs = L.bs || (L.bs = L.ms[0].boundingSphere);
        if (!bs) continue;
        const d = bs.center.distanceTo(p) - bs.radius;
        let i = 0;
        while (!NOLOD && i < L.d.length && i < lim && d >= L.d[i] * this.lodK) i++;
        L.cur = i;
        for (let j = 0; j < L.ms.length; j++) L.ms[j].visible = j === i;
        continue;
      }
      const bs = L.hi.boundingSphere;
      if (!bs) continue;
      const near = bs.center.distanceTo(p) - bs.radius < L.d;
      L.hi.visible = near;
      L.lo.visible = !near;
    }
  },
  // a new set: its first level shows until the next update, which comes at once
  add(L) {
    L.cur = 0;
    L.ms.forEach((m, j) => (m.visible = j === 0));
    this.lod.push(L);
    this.last.set(1e9, 0, 0);
    return L;
  },
  shadowLOD(on) {
    if (NOLOD) return;
    for (const L of this.lod) {
      if (!L.ms || L.sh == null) continue;
      const i = on ? Math.max(L.cur || 0, L.sh) : L.cur || 0;
      for (let j = 0; j < L.ms.length; j++) L.ms[j].visible = j === i;
    }
  },
};
window.VEG = VEG;
// the sun's shadow map is drawn with the coarser levels (it is drawn rarely, but then all at once: the cost was a stutter); SHADOWN keeps
// the direction it was last drawn with (time/daynight.js asks for a new one only when the sun has turned a visible step since – whoever
// asked for the last one) and how many there were
export const SHADOWN = { dir: new THREE.Vector3(), n: 0 };
window.SHADOWN = SHADOWN;
{
  const sm = R.shadowMap,
    smr = sm.render.bind(sm);
  sm.render = function (lights, scn, camera) {
    if (!sm.needsUpdate || scn !== scene || !lights.length) return smr(lights, scn, camera);
    VEG.shadowLOD(true);
    try {
      return smr(lights, scn, camera);
    } finally {
      VEG.shadowLOD(false);
      const L = lights.find(l => l.isDirectionalLight);
      if (L) SHADOWN.dir.subVectors(L.position, L.target.position).normalize();
      SHADOWN.n++;
    }
  };
}
// ---------- V17g: small things are not drawn far away – a cup at 60 m is less than a pixel but costs a draw call (from the Anger every
// tool in the workshop was drawn). Each mesh of the scene under 4 m across gets a view distance from its size (240 × its radius, 170 on
// phones and tablets, at least 20 m; scaled with the field of view); beyond it the mesh moves to a layer no camera draws. Only the layers change, so whatever
// shows or hides things (phases, variants, interiors, doors) keeps working; walking only (plan and model views draw everything); the
// smallest pieces (< 8 cm) cast no sun shadow. ?nocull switches it off. New meshes (zones built later) are found when the count of
// geometries changes. ----------
// garten-buendel-fern (16.12.2026): the plan and model views cull too, by the size on screen (render/fern.js FERN; ?nobuendelfern off).
export const CULL = {
  on: !/[?&]nocull\b/.test(location.search),
  list: [],
  n: 0,
  geo: -1,
  t: 0,
  scanT: 0,
  fullT: 0,
  last: new THREE.Vector3(1e9, 0, 0),
  fov: 0,
  k: 1, // scaled by the render tier (render/render.js applyTier)
  BIT: 29,
  scan() {
    const L = [],
      vf = new Set(VEG.far),
      s = new THREE.Vector3();
    scene.updateMatrixWorld();
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.frustumCulled === false || vf.has(o)) return;
      const known = CULLE.get(o);
      if (known) {
        L.push(known);
        return;
      }
      // a copy of a mesh that was out of view when it was cloned carries the cull layer along (clone copies the layers): back to layer 0
      if (o.layers.mask === 1 << this.BIT) o.layers.mask = 1;
      if (o.layers.mask !== 1 || !o.geometry) return;
      const g = o.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      const bs = g.boundingSphere;
      if (!bs || !(bs.radius > 0)) return;
      o.matrixWorld.decompose(_cv, _cq, s);
      let r = bs.radius * Math.max(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z));
      // garten-buendel-fern: a merged door or saw bucket (render/fern_buendel.js) counts as small as its largest piece
      if (o.userData.fernR > 0) r = Math.min(r, (o.userData.fernR * r) / bs.radius);
      if (!(r < 2)) return;
      if (r < 0.08) o.castShadow = false;
      // what can glow (lamps, lit windows, unlit colours) is seen four times as far
      const m = Array.isArray(o.material) ? o.material[0] : o.material,
        glow =
          !!m &&
          (m.isMeshBasicMaterial ||
            !!m.emissiveMap ||
            (!!m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.01)),
        e = { o, c: bs.center, r, d: Math.max(20, r * (COARSE ? 170 : 240)) * (glow ? 4 : 1), far: false, g: glow }; // garten-buendel-fern: g – render/fern.js sees what glows down to a quarter of its pixels
      CULLE.set(o, e); // not in userData: three copies userData through JSON (clone), and e points back at the mesh
      L.push(e);
    });
    this.list = L;
    this.geo = R.info.memory.geometries;
    this.last.set(1e9, 0, 0);
  },
  update(p) {
    const now = performance.now(),
      walk = this.on && window.GAME && GAME.P && GAME.P.mode === 'walk',
      // garten-buendel-fern: the orbit and plan views decide by the size on screen (render/fern.js; ?nobuendelfern: everything drawn)
      fern =
        !walk &&
        this.on &&
        !!(window.FERN && FERN.on) &&
        !!(window.GAME && GAME.P && (GAME.P.mode === 'orbit' || GAME.P.mode === 'top'));
    if (!walk && !fern) {
      if (window.FERN && FERN.aus) FERN.aus(); // garten-buendel-fern
      if (this.n) this.all();
      return;
    }
    if (now - this.scanT > 2000) {
      this.scanT = now;
      // new geometry (a zone built) at once; anyway every 6 s (clones share their geometry: a copy made while the original was out of
      // view would keep its layer until the next look)
      if (R.info.memory.geometries !== this.geo || now - this.fullT > 6000) {
        this.fullT = now;
        this.scan();
      }
    }
    // garten-buendel-fern: one decision by the size on screen; back on foot FERN hands over (walking decides below on its first frame)
    if (fern) return FERN.update(p, now);
    if (window.FERN && FERN.aus) FERN.aus();
    const cam = window.GAME && GAME.cam,
      fov = (cam && cam.fov) || 62;
    if (p.distanceToSquared(this.last) < 2.25 && fov === this.fov && now - this.t < 400) return;
    this.last.copy(p);
    this.fov = fov;
    this.t = now;
    const k = (62 / fov) * this.k,
      zu = window.FERN && FERN.gehend ? FERN.gehend(p) : null; // altlasten: what stands in a closed house one is far from
    let n = 0;
    for (const e of this.list) {
      const far = _cv.copy(e.c).applyMatrix4(e.o.matrixWorld).distanceTo(p) - e.r > e.d * k || (zu !== null && zu(e));
      if (far !== e.far) {
        e.far = far;
        e.o.layers.mask = e.o.userData.fort ? 0 : far ? 1 << this.BIT : 1; // (fort: its owner has taken it away – today's lean-to, werk/platz_stueck.js)
      }
      if (far) n++;
    }
    this.n = n;
  },
  all() {
    for (const e of this.list)
      if (e.far) {
        e.far = false;
        e.o.layers.mask = e.o.userData.fort ? 0 : 1;
      }
    this.n = 0;
    this.last.set(1e9, 0, 0);
  },
};
const _cv = new THREE.Vector3(),
  _cq = new THREE.Quaternion(),
  CULLE = new WeakMap();
window.CULL = CULL;
export function cellsOf(items, cell, key) {
  const m = new Map();
  for (const it of items) {
    const k = key ? key(it) : Math.floor(it.x / cell) + ':' + Math.floor(it.y / cell);
    let a = m.get(k);
    if (!a) m.set(k, (a = []));
    a.push(it);
  }
  return [...m.values()];
}
export function vegReady(im, maxD) {
  im.frustumCulled = true;
  im.computeBoundingSphere();
  if (maxD) {
    im.userData.maxD = maxD;
    VEG.far.push(im);
  }
  return im;
}
// ---------- instancing of glTF variants (trees, grass clumps, ferns ...) ----------
export function loadGLBRaw(id, cb) {
  const mm = MODELS[id];
  if (!mm) {
    cb(null);
    return;
  }
  GLL.load(
    BASE + 'models/' + mm.file,
    g => {
      // garten-tempo (V20u): as in loadModel – nothing drawn through a transmission pass
      g.scene.traverse(o => {
        if (o.material) for (const mt of [].concat(o.material)) if (mt.transmission > 0) mt.transmission = 0;
      });
      cb(g);
    },
    undefined,
    () => cb(null)
  );
}
export function variantParts(g, mm) {
  g.scene.updateMatrixWorld(true);
  const vars = [];
  const nodes = mm.nodes && mm.nodes.length > 1 && !mm.single ? mm.nodes : [null];
  for (const n of nodes) {
    const root = n ? g.scene.getObjectByName(n.name) : g.scene;
    if (!root) continue;
    const T = new THREE.Matrix4().makeTranslation(...(n ? n.origin.map(v => -v) : [0, 0, 0]));
    const parts = [];
    root.traverse(o => {
      if (o.isMesh) parts.push({ geo: o.geometry, mat: o.material, local: T.clone().multiply(o.matrixWorld) });
    });
    if (parts.length) vars.push({ parts, name: n ? n.name : '' });
  }
  return vars;
}
// leaf cards of a glTF tree (each card its own vertex island): keep a share of the cards and enlarge them – same crown density, fewer triangles
function thinIslands(geo, keep, grow) {
  const g = geo.index ? geo.clone() : null;
  if (!g) return geo;
  const idx = g.index.array,
    P = g.attributes.position,
    n = P.count;
  const par = new Int32Array(n);
  for (let i = 0; i < n; i++) par[i] = i;
  const find = a => {
    while (par[a] !== a) {
      par[a] = par[par[a]];
      a = par[a];
    }
    return a;
  };
  for (let t = 0; t < idx.length; t += 3) {
    const a = find(idx[t]),
      b = find(idx[t + 1]),
      c = find(idx[t + 2]);
    if (b !== a) par[b] = a;
    const c2 = find(c);
    if (c2 !== a) par[c2] = a;
  }
  const isl = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const r = find(idx[t]);
    let e = isl.get(r);
    if (!e) isl.set(r, (e = []));
    e.push(t);
  }
  if (isl.size < 50) return geo; // not a card mesh
  const out = [],
    v = new THREE.Vector3(),
    c = new THREE.Vector3(),
    done = new Uint8Array(n);
  for (const [r, tris] of isl) {
    const h = Math.sin(r * 12.9898) * 43758.5453;
    if (h - Math.floor(h) > keep) continue;
    const vs = new Set();
    for (const t of tris) for (let k = 0; k < 3; k++) vs.add(idx[t + k]);
    c.set(0, 0, 0);
    for (const i of vs) c.add(v.fromBufferAttribute(P, i));
    c.multiplyScalar(1 / vs.size);
    for (const i of vs) {
      if (done[i]) continue;
      done[i] = 1;
      v.fromBufferAttribute(P, i).sub(c).multiplyScalar(grow).add(c);
      P.setXYZ(i, v.x, v.y, v.z);
    }
    for (const t of tris) out.push(idx[t], idx[t + 1], idx[t + 2]);
  }
  g.setIndex(out);
  return g;
}
export function instanceVariants(id, items, o = {}) {
  loadGLBRaw(id, g => {
    if (!g) {
      if (o.fail) o.fail();
      return;
    }
    const vars = variantParts(g, MODELS[id]);
    if (!vars.length) return;
    if (o.thin)
      for (const vr of vars)
        for (const part of vr.parts) {
          const mt = Array.isArray(part.mat) ? part.mat[0] : part.mat,
            nm = (mt.map && mt.map.name) || mt.name || '';
          if (o.thin.match.test(nm)) part.geo = thinIslands(part.geo, o.thin.keep, o.thin.grow);
        }
    const by = vars.map(() => []);
    items.forEach(it => {
      const v = (it.v ?? -1) >= 0 ? it.v % vars.length : Math.floor(rnd() * vars.length);
      by[v].push(it);
    });
    const m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0),
      sc = new THREE.Vector3(),
      out = new THREE.Matrix4();
    vars.forEach((vr, vi) => {
      const all = by[vi];
      if (!all.length) return;
      for (const part of vr.parts) {
        const mats = Array.isArray(part.mat) ? part.mat : [part.mat];
        let depthMat = null;
        // V17g: o.lod { match, keep, grow, d }: the matching part's cards thinned again beyond d m of the camera (and in the sun's shadow
        // map); o.partD [match, d]: the matching part not drawn beyond d m (the boughs inside a crown far away)
        // altlasten: o.lod.fern { keep, grow, d }: thinned once more; o.holz { match, d: [m, …], k: [n, …] }: beyond d[i] m the matching wood with its
        // corners drawn together on a grid of 1/k[i] of its length (core/grob.js) – from the village ten old apple trunks were 60,000 triangles
        const nm = (mats[0].map && mats[0].map.name) || mats[0].name || '',
          lod = o.lod && o.lod.match.test(nm) ? o.lod : null,
          holz = !lod && o.holz && o.holz.match.test(mats[0].name || nm) ? o.holz : null,
          maxD = o.partD && o.partD[0].test(nm) ? o.partD[1] : o.maxD;
        if (!part.stufen) {
          part.stufen = [];
          if (lod)
            for (const s of [lod, lod.fern])
              if (s) part.stufen.push({ d: s.d, geo: thinIslands(part.geo, s.keep, s.grow) });
          if (holz) holz.d.forEach((d, i) => part.stufen.push({ d, geo: vergroebert(part.geo, holz.k[i]) }));
        }
        mats.forEach(mt => {
          if (mt.isMeshStandardMaterial) {
            patchSV(mt);
            if (mt.alphaTest > 0 || mt.transparent) {
              mt.side = THREE.DoubleSide;
              mt.transparent = false;
              mt.alphaTest = Math.max(mt.alphaTest, 0.45);
            }
            if (o.tint) mt.color.multiply(new THREE.Color(o.tint));
            if (o.env != null) mt.envMapIntensity = o.env;
          }
        });
        for (const list of o.cell ? cellsOf(all, o.cell) : [all]) {
          const im = new THREE.InstancedMesh(part.geo, part.mat, list.length);
          list.forEach((it, i) => {
            q.setFromAxisAngle(up, it.rot ?? rnd() * 6.283);
            const s = it.s ?? 1;
            if (Array.isArray(s)) sc.set(s[0], s[1], s[2]);
            else sc.set(s, s, s);
            m4.compose(V(it.x, it.y, it.z ?? 0), q, sc);
            out.multiplyMatrices(m4, part.local);
            im.setMatrixAt(i, out);
            if (it.inst) it.inst.push([im, i]); // garten-bestand: where it stands (garden/trees.js: a tree of today felled in a draft)
            if (it.c != null) im.setColorAt(i, new THREE.Color(it.c, it.c, it.c));
          });
          im.castShadow = o.cast ?? true;
          im.receiveShadow = true;
          im.userData.noMerge = true;
          vegReady(im, maxD);
          if (o.cast !== false && mats.some(mt => mt.alphaTest > 0 && mt.map)) {
            const mt = mats.find(mm2 => mm2.alphaTest > 0 && mm2.map);
            im.customDepthMaterial =
              depthMat ||
              (depthMat = new THREE.MeshDepthMaterial({
                depthPacking: THREE.RGBADepthPacking,
                map: mt.map,
                alphaTest: mt.alphaTest,
              }));
          }
          (o.parent || scene).add(im);
          if (o.list) o.list.push(im);
          if (part.stufen.length) {
            const ms = [im];
            for (const s of part.stufen) {
              const lo = new THREE.InstancedMesh(s.geo, part.mat, list.length);
              lo.instanceMatrix = im.instanceMatrix;
              if (im.instanceColor) lo.instanceColor = im.instanceColor;
              lo.castShadow = im.castShadow;
              lo.receiveShadow = true;
              lo.userData.noMerge = true;
              if (im.customDepthMaterial) lo.customDepthMaterial = im.customDepthMaterial;
              vegReady(lo);
              (o.parent || scene).add(lo);
              if (o.list) o.list.push(lo);
              ms.push(lo);
            }
            VEG.add({ ms, d: part.stufen.map(s => s.d), sh: lod ? 1 : null });
          }
        }
      }
    });
    markDirty(true);
    if (o.done) o.done();
  });
}
