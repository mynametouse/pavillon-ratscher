// ===================== V60: on a phone nets and drawn pictures are let go of once the graphics card has them (NETZLEICHT) =====================
// Falko, 30.12.2026: „… z. B. für iPhone 12 mini“. Safari closes a page that takes too much memory, and every net lies in it twice: with the graphics card, and as long rows of numbers
// in the page's own memory, where hardly anybody asks for them again. So six seconds after a net has gone up its rows are let go of: colours, normals, places in the picture always;
// the corners themselves only of what no ray ever meets (a tap asks the others what it has hit). Nobody has to know: whoever does ask for a row that is gone – a net that is changed,
// one that is taken down and put up again, a new net made of old ones – gets it at once, read back from the graphics card, and from then on it stays. What is sent up a second time
// changes, and stays from the start. A laptop keeps everything as it was.
// V63: the corners of the large nets go as well (sixty megabytes on a phone). A ray that comes near one reads them back for the moment, and twenty seconds later they are gone again.
// The same with the pictures the page draws itself (a sign, the grain of a board, a photograph made smaller: 138 canvases, 124 MB, and Safari keeps most of them twice). Once such a picture
// is up, the page holds it by a thread only: whoever goes on drawing on it has it in hand, and it stays; what nobody holds the browser takes away. Asked for after that, it is read back.
// And the text of the programs (V63): 260 shaders of forty to a hundred and thirty thousand characters, ten megabytes, kept by the page and by the graphics for as long as the program lives,
// although a program that is linked never looks at it again. It goes when three has linked it (it calls deleteShader then).
//   NETZLEICHT.S  { an, n, mb } let go, geholt, geholtMb: read back, bleibt: rows that stay; bilder: { n, mb } on a thread, geholt: drawn anew from the graphics card; texte: { n, mb }
//   .weg(attribute)  the bytes of a row that is let go, 0: it is here (asking does not fetch it)
//   .feg(alle)  let go now (tests)      ?netzleicht=1|0
import * as THREE from 'three';
import { GERAET } from '../boot/geraet.js';
import { R, scene } from './head.js';
export const NETZLEICHT = (() => {
  const q = (location.search.match(/[?&]netzleicht=(\d)/) || [])[1],
    gl = R.getContext(),
    S = { an: q ? q === '1' : GERAET.finger, n: 0, mb: 0, geholt: 0, geholtMb: 0, waisen: 0, bleibt: 0, wo: {} },
    WARTET = new Map(), // the row (an attribute) → { b: its buffer, t: since when }
    FEST = new WeakSet(), // rows that stay
    GROSS = GERAET.leicht || q === '1' ? 24000 : Infinity, // (V63) from so many bytes on the corners go, too
    GEHALTEN = new Map(), // buffer → what is known of the row it holds the only copy of
    WEG = new WeakMap(); // the row → the same
  const nichts = { S, feg() {}, weg: () => 0 };
  if (!S.an || !(gl instanceof WebGL2RenderingContext)) return ((S.an = false), nichts);
  // three sends a row (gl.bufferData) and says so at once (onUploadCallback): the buffer is the one bound at that moment
  let eben = null,
    feger = 0;
  const daten = gl.bufferData,
    weg = gl.deleteBuffer;
  gl.bufferData = function (ziel, d) {
    eben = { ziel, d };
    return daten.apply(gl, arguments);
  };
  // a ray only looks: what is read back for it may go again
  let strahlt = 0;
  for (const P of [THREE.Mesh.prototype, THREE.InstancedMesh.prototype]) {
    const f = P.raycast;
    P.raycast = function (r, L) {
      strahlt++;
      try {
        f.call(this, r, L);
      } finally {
        strahlt--;
      }
    };
  }
  // a buffer that holds the only copy outlives the net it was made for, until the row itself is gone
  gl.deleteBuffer = function (b) {
    const l = GEHALTEN.get(b);
    if (!l) return weg.call(gl, b);
    l.waise = true;
    S.waisen++;
  };
  const fort = new FinalizationRegistry(l => {
    if (GEHALTEN.delete(l.b)) weg.call(gl, l.b);
  });
  function hoch() {
    const e = eben;
    eben = null;
    if (FEST.has(this)) return;
    if (!e || WARTET.has(this) || this.array !== e.d || this.usage !== THREE.StaticDrawUsage || e.d.byteLength < 1500)
      return (WARTET.delete(this), FEST.add(this), S.bleibt++);
    const index = e.ziel === gl.ELEMENT_ARRAY_BUFFER;
    WARTET.set(this, {
      b: gl.getParameter(index ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING),
      t: performance.now(),
    });
    if (!feger) feger = setInterval(feg, 3000);
  }
  THREE.BufferAttribute.prototype.onUploadCallback = THREE.InterleavedBuffer.prototype.onUploadCallback = hoch;
  const wert = (a, v) =>
    Object.defineProperty(a, 'array', { value: v, writable: true, configurable: true, enumerable: true });
  function zurueck(a, l) {
    const v = new l.T(l.n);
    if (gl.isContextLost()) return v; // (the page loads anew, below)
    const vorher = gl.getParameter(gl.COPY_READ_BUFFER_BINDING);
    gl.bindBuffer(gl.COPY_READ_BUFFER, l.b);
    gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, v);
    gl.bindBuffer(gl.COPY_READ_BUFFER, vorher);
    S.geholt++;
    S.geholtMb += v.byteLength / 1e6;
    const noch = strahlt && !l.waise;
    loese(a, l);
    wert(a, v);
    if (noch) {
      FEST.delete(a);
      WARTET.set(a, { b: l.b, t: performance.now() + 14000 });
      if (!feger) feger = setInterval(feg, 3000);
    }
    return v;
  }
  function loese(a, l) {
    FEST.add(a);
    WEG.delete(a);
    fort.unregister(l);
    GEHALTEN.delete(l.b);
    if (l.waise) weg.call(gl, l.b);
  }
  function lass(a, e) {
    const v = a.array,
      l = { b: e.b, T: v.constructor, n: v.length, waise: false };
    GEHALTEN.set(l.b, l);
    WEG.set(a, l);
    fort.register(a, l, l);
    S.n++;
    S.mb += v.byteLength / 1e6;
    Object.defineProperty(a, 'array', {
      configurable: true,
      enumerable: true,
      get: () => zurueck(a, l),
      set(x) {
        loese(a, l);
        wert(a, x);
      },
    });
  }
  // the corners and their order stay where a ray may ask: everything in the scene whose raycast is not an empty one
  const roh = a => (a && a.isInterleavedBufferAttribute ? a.data : a),
    STUMM = new WeakMap(),
    stumm = f => {
      if (!STUMM.has(f)) STUMM.set(f, LEER.test(String(f).replace(/\s+/g, '')));
      return STUMM.get(f);
    },
    LEER = /^(function\w*|raycast)?(\(\w*\)|\w+)(=>)?(\{\}|null|0|undefined|void0)$/; // () => {}, () => null, raycast() {}, function () {}
  function feg(alle) {
    const t = performance.now(),
      L = [];
    for (const [a, e] of WARTET) if (alle === true || t - e.t > 6000) L.push([a, e]);
    if (L.length) {
      const strahl = new Set();
      scene.traverse(o => {
        const g = o.geometry;
        if (!g || !g.attributes || stumm(o.raycast)) return;
        strahl.add(roh(g.attributes.position)).add(g.index);
        if (o.isInstancedMesh) strahl.add(o.instanceMatrix);
      });
      for (const [a, e] of L) {
        WARTET.delete(a);
        if (strahl.has(a) && a.array.byteLength < GROSS) (FEST.add(a), S.bleibt++);
        else lass(a, e);
      }
    }
    if (!WARTET.size) feger = clearInterval(feger) || 0;
  }
  // ---------------- the text of the programs ----------------
  const T = (S.texte = { n: 0, mb: 0 }),
    HAT = new WeakMap(), // shader → its program
    haengt = gl.attachShader,
    loescht = gl.deleteShader;
  gl.attachShader = function (p, s) {
    HAT.set(s, p);
    return haengt.call(gl, p, s);
  };
  gl.deleteShader = function (s) {
    const p = s && HAT.get(s);
    if (p && gl.getProgramParameter(p, gl.LINK_STATUS)) {
      T.n++;
      T.mb += (gl.getShaderSource(s) || '').length / 1e6;
      gl.shaderSource(s, '');
      gl.detachShader(p, s);
      HAT.delete(s);
    }
    return loescht.call(gl, s);
  };
  // ---------------- pictures drawn by the page ----------------
  const Q = Symbol('bild'),
    HOCH = new WeakMap(), // canvas → { t: the texture it was sent to, flip }
    HALTER = new Map(), // texture that may be the only copy → { n: threads that hang on it, waise: three has given it up }
    B = (S.bilder = { n: 0, mb: 0, geholt: 0, wer: [] }),
    leinwand = c => typeof HTMLCanvasElement === 'function' && c instanceof HTMLCanvasElement;
  let OFFEN = []; // sources with a canvas, not yet on a thread: { s: weak, t: since when it is up }
  for (const k of ['texImage2D', 'texSubImage2D']) {
    const f = gl[k];
    gl[k] = function (ziel) {
      const c = arguments[arguments.length - 1];
      if (ziel === gl.TEXTURE_2D && leinwand(c))
        HOCH.set(c, { t: gl.getParameter(gl.TEXTURE_BINDING_2D), flip: gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL) });
      return f.apply(gl, arguments);
    };
  }
  const wegBild = gl.deleteTexture;
  gl.deleteTexture = function (t) {
    const h = HALTER.get(t);
    if (!h) return wegBild.call(gl, t);
    h.waise = true;
  };
  const reisst = t => {
    const h = HALTER.get(t);
    if (!h || --h.n) return;
    HALTER.delete(t);
    if (h.waise) wegBild.call(gl, t);
  };
  const fortBild = new FinalizationRegistry(f => reisst(f.t));
  class Faden {
    constructor(c, e) {
      Object.assign(this, { w: new WeakRef(c), t: e.t, flip: e.flip, b: c.width, h: c.height });
    }
    // the canvas itself, or one like it
    canvas() {
      const c = this.w.deref();
      if (c) return c;
      const { b, h } = this,
        n = document.createElement('canvas'),
        fb = gl.createFramebuffer(),
        vorher = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),
        px = new Uint8ClampedArray(b * h * 4);
      n.width = b;
      n.height = h;
      B.geholt++;
      if (B.wer.length < 12) B.wer.push(String(new Error().stack).split('\n').slice(3, 7).join(' < ').slice(0, 400));
      if (gl.isContextLost()) return n;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.t, 0);
      gl.readPixels(0, 0, b, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.buffer));
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, vorher);
      gl.deleteFramebuffer(fb);
      if (this.flip)
        for (let y = 0, z = b * 4; y < h >> 1; y++) {
          const o = px.slice(y * z, y * z + z);
          px.copyWithin(y * z, (h - 1 - y) * z, (h - y) * z);
          px.set(o, (h - 1 - y) * z);
        }
      n.getContext('2d').putImageData(new ImageData(px, b, h), 0, 0);
      return n;
    }
  }
  // in hand again: somebody asks for it, or has drawn on it – until it is up once more
  function fest(s) {
    const f = s[Q];
    if (!(f instanceof Faden)) return f;
    const c = f.canvas();
    s[Q] = c;
    fortBild.unregister(f);
    reisst(f.t);
    OFFEN.push({ s: new WeakRef(s), t: 0 });
    los();
    return c;
  }
  const SP = THREE.Source.prototype,
    neu = Object.getOwnPropertyDescriptor(SP, 'needsUpdate').set;
  Object.defineProperty(SP, 'data', {
    configurable: true,
    get() {
      return fest(this);
    },
    set(v) {
      this[Q] = v;
      if (leinwand(v)) {
        OFFEN.push({ s: new WeakRef(this), t: 0 });
        los();
      }
    },
  });
  Object.defineProperty(SP, 'needsUpdate', {
    configurable: true,
    set(v) {
      if (v === true) fest(this);
      neu.call(this, v);
    },
  });
  let uhr = 0;
  function los() {
    uhr ||= setInterval(fegBild, 3000);
  }
  function fegBild(alle) {
    const t = performance.now(),
      L = OFFEN;
    OFFEN = [];
    for (const o of L) {
      const s = o.s.deref(),
        c = s && s[Q];
      if (!leinwand(c)) continue;
      const e = HOCH.get(c),
        oben = e && R.properties.get(s).__version === s.version && c.width > 1;
      if (!oben) o.t = 0;
      else if (!o.t) o.t = t;
      if (!oben || (alle !== true && t - o.t < 6000)) {
        OFFEN.push(o);
        continue;
      }
      const f = new Faden(c, e);
      s[Q] = f;
      HALTER.set(e.t, HALTER.get(e.t) || { n: 0, waise: false }).get(e.t).n++;
      fortBild.register(s, f, f);
      B.n++;
      B.mb += (c.width * c.height * 4) / 1e6;
    }
    if (!OFFEN.length) uhr = clearInterval(uhr) || 0;
  }
  // the picture was lost (a phone takes it from a page that lies in the background): with it the only copies. The page loads anew
  R.domElement.addEventListener('webglcontextrestored', () => S.n > S.geholt && location.reload());
  return {
    S,
    stumm,
    weg(a) {
      const l = WEG.get(a);
      return l ? l.n * l.T.BYTES_PER_ELEMENT : 0;
    },
    feg(alle) {
      feg(alle);
      fegBild(alle);
    },
  };
})();
window.NETZLEICHT = NETZLEICHT; // tests
