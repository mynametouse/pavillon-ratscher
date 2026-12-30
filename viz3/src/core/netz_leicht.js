// ===================== V60: on a phone nets and drawn pictures are let go of once the graphics card has them (NETZLEICHT) =====================
// Falko, 30.12.2026: „… z. B. für iPhone 12 mini“. Safari closes a page that takes too much memory, and every net lies in it twice: with the graphics card, and as long rows of numbers
// in the page's own memory, where hardly anybody asks for them again. So six seconds after a net has gone up its rows are let go of: colours, normals, places in the picture always;
// the corners themselves only of what no ray ever meets (a tap asks the others what it has hit). Nobody has to know: whoever does ask for a row that is gone – a net that is changed,
// one that is taken down and put up again, a new net made of old ones – gets it at once, read back from the graphics card, and from then on it stays. What is sent up a second time
// changes, and stays from the start. A laptop keeps everything as it was.
// V63: the corners of the large nets go as well (sixty megabytes on a phone). A ray that comes near one reads them back for the moment, and twenty seconds later they are gone again.
// What goes up goes up narrower (core/netz_schmal.js: directions, colours, places in a picture take a third of the room), and three does not notice: it is told „numbers of four bytes“, the
// graphics card hears what they really are. And what lies in the page and nobody has seen yet – the large pavilion, the inside of a house, what is behind one's back – sleeps on half the
// room until somebody asks for it. Whoever still holds the old row in hand gets that very one: nothing written on it is ever lost.
// The same with the pictures the page draws itself (a sign, the grain of a board, a photograph made smaller: 138 canvases, 124 MB, and Safari keeps most of them twice). Once such a picture
// is up, the page holds it by a thread only: whoever goes on drawing on it has it in hand, and it stays; what nobody holds the browser takes away. Asked for after that, it is read back.
// And the text of the programs (V63): 260 shaders of forty to a hundred and thirty thousand characters, ten megabytes, kept by the page and by the graphics for as long as the program lives,
// although a program that is linked never looks at it again. It goes when three has linked it (it calls deleteShader then).
//   NETZLEICHT.S  { an, n, mb } let go, geholt, geholtMb: read back, bleibt: rows that stay; eng: { n, mb, statt } rows on the graphics card in the narrower form, schlaf: { n, mb, wach }
//                 asleep in the page, woken; bilder: { n, mb } on a thread, geholt: drawn anew from the graphics card; texte: { n, mb }
//   .weg(attribute)  the bytes a row takes on the graphics card when the page no longer has it, 0: it is here (asking does not fetch it)      .schlaeft(attribute)  … the bytes of a sleeping one
//   .fort(source)  true: this picture is only on the graphics card any more (asking does not fetch it)
//   .feg(alle)  let go now (tests)      ?netzleicht=1|0
import * as THREE from 'three';
import { GERAET } from '../boot/geraet.js';
import { NETZSCHMAL as SCHMAL } from './netz_schmal.js';
import { R, scene } from './head.js';
export const NETZLEICHT = (() => {
  const q = (location.search.match(/[?&]netzleicht=(\d)/) || [])[1],
    gl = R.getContext(),
    S = { an: q ? q === '1' : GERAET.finger, n: 0, mb: 0, geholt: 0, geholtMb: 0, waisen: 0, bleibt: 0, wo: {} },
    WARTET = new Map(), // the row (an attribute) → { b: its buffer, t: since when }
    FEST = new WeakSet(), // rows that stay
    LEICHT = GERAET.leicht || q === '1',
    ENGER = LEICHT && !/[?&]eng=0/.test(location.search), // (?eng=0: rows go up as wide as they are)
    GROSS = LEICHT ? 24000 : Infinity, // (V63) from so many bytes on the corners go, too
    GEHALTEN = new Map(), // buffer → what is known of the row it holds the only copy of
    WEG = new WeakMap(); // the row → the same
  const nichts = { S, feg() {}, weg: () => 0, schlaeft: () => 0, fort: () => false };
  if (!S.an || !(gl instanceof WebGL2RenderingContext)) return ((S.an = false), nichts);
  // three sends a row (gl.bufferData) and says so at once (onUploadCallback): the buffer is the one bound at that moment
  let eben = null,
    feger = 0;
  const daten = gl.bufferData,
    weg = gl.deleteBuffer,
    ENG = new WeakMap(), // buffer → { f, k }: what it holds is narrower than three believes
    ROLLE = new WeakMap(); // row → what it tells of a corner
  let arr = null; // the buffer rows are read from at the moment
  S.eng = { n: 0, mb: 0, statt: 0 };
  gl.bufferData = function (ziel, d, art) {
    eben = { ziel, d, art };
    // (it goes up a moment later, in hoch(): only the row itself says what it tells. three alone sends rows, and it always says so)
    if ((eben.offen = LEICHT && ziel === gl.ARRAY_BUFFER && d instanceof Float32Array)) return;
    return daten.apply(gl, arguments);
  };
  if (LEICHT) {
    const { bindBuffer, bufferSubData, vertexAttribPointer } = gl,
      setze = THREE.BufferGeometry.prototype.setAttribute;
    THREE.BufferGeometry.prototype.setAttribute = function (name, a) {
      if (a && a.isBufferAttribute) ROLLE.set(a, name);
      return setze.call(this, name, a);
    };
    gl.bindBuffer = function (ziel, b) {
      if (ziel === gl.ARRAY_BUFFER) arr = b;
      return bindBuffer.call(gl, ziel, b);
    };
    gl.bufferSubData = function (ziel, ab, d) {
      const e = ziel === gl.ARRAY_BUFFER && arr && ENG.get(arr);
      if (e && d instanceof Float32Array) return bufferSubData.call(gl, ziel, 0, SCHMAL.packe(d, e.k, e.f));
      return bufferSubData.apply(gl, arguments);
    };
    gl.vertexAttribPointer = function (i, n, art, norm, schritt, ab) {
      const e = arr && ENG.get(arr);
      return e
        ? vertexAttribPointer.call(gl, i, n, e.f.gl, e.f.norm, e.f.schritt, 0)
        : vertexAttribPointer.call(gl, i, n, art, norm, schritt, ab);
    };
  }
  function sende(a, e) {
    e.offen = false;
    const f =
      ENGER &&
      a.usage === THREE.StaticDrawUsage &&
      e.d.byteLength >= 1500 &&
      SCHMAL.form(ROLLE.get(a), e.d, a.itemSize);
    if (!f) return daten.call(gl, e.ziel, e.d, e.art);
    const p = SCHMAL.packe(e.d, a.itemSize, (e.f = f));
    daten.call(gl, e.ziel, p, e.art);
    ENG.set(arr, { f, k: a.itemSize });
    S.eng.n++;
    S.eng.mb += p.byteLength / 1e6;
    S.eng.statt += e.d.byteLength / 1e6;
  }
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
    if (e && e.offen) sende(this, e);
    if (FEST.has(this)) return;
    if (!e || WARTET.has(this) || this.array !== e.d || this.usage !== THREE.StaticDrawUsage || e.d.byteLength < 1500)
      return (WARTET.delete(this), FEST.add(this), S.bleibt++);
    const index = e.ziel === gl.ELEMENT_ARRAY_BUFFER;
    WARTET.set(this, {
      b: gl.getParameter(index ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING),
      t: performance.now(),
      f: e.f,
    });
    if (!feger) feger = setInterval(feg, 3000);
  }
  for (const P of [THREE.BufferAttribute.prototype, THREE.InterleavedBuffer.prototype]) {
    P.onUploadCallback = hoch;
    // (who wants to be told when his row goes up changes it: it stays)
    P.onUpload = function (f) {
      this.onUploadCallback = function () {
        if (eben && eben.offen) sende(this, eben);
        eben = null;
        FEST.add(this);
        f.call(this);
      };
      return this;
    };
  }
  const wert = (a, v) =>
    Object.defineProperty(a, 'array', { value: v, writable: true, configurable: true, enumerable: true });
  function zurueck(a, l) {
    let v = l.w.deref(); // (V63: somebody has kept it, and may have written on it)
    if (!v) {
      v = l.f ? new l.f.T((l.n / l.k) * l.f.k) : new l.T(l.n);
      if (gl.isContextLost()) return new l.T(l.n); // (the page loads anew, below)
      const vorher = gl.getParameter(gl.COPY_READ_BUFFER_BINDING);
      gl.bindBuffer(gl.COPY_READ_BUFFER, l.b);
      gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, v);
      gl.bindBuffer(gl.COPY_READ_BUFFER, vorher);
      S.geholt++;
      S.geholtMb += v.byteLength / 1e6;
      if (l.f) v = SCHMAL.auf(v, l.k, l.f, l.n);
    }
    const noch = strahlt && !l.waise;
    loese(a, l);
    wert(a, v);
    if (noch) {
      FEST.delete(a);
      WARTET.set(a, { b: l.b, t: performance.now() + 14000, f: l.f });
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
      l = { b: e.b, T: v.constructor, n: v.length, waise: false, f: e.f, k: a.itemSize, w: new WeakRef(v) };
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
  // ---------------- what nobody has seen yet ----------------
  const SCHLAF = new WeakMap(), // row → { p: its narrow form, w: a thread to the row itself, t: since when, frei: nobody holds that one any more }
    WACH = new WeakMap(), // … how often it was woken
    Z = (S.schlaf = { n: 0, mb: 0, wach: 0 });
  let MUEDE = [];
  function weck(a, s) {
    const v = s.w.deref() || SCHMAL.wach(s.p);
    SCHLAF.delete(a);
    wert(a, v);
    if (!strahlt) WACH.set(a, (WACH.get(a) || 0) + 1);
    Z.wach++;
    Z.n--;
    Z.mb -= s.p.p.byteLength / 1e6;
    return v;
  }
  function bette(a) {
    if (SCHLAF.has(a) || FEST.has(a) || WARTET.has(a) || WEG.has(a)) return; // (meanwhile it has gone up)
    const v = a.array,
      p = SCHMAL.schlaf(v, a.itemSize);
    if (!p) return WACH.set(a, 9);
    const s = { p, w: new WeakRef(v), t: performance.now(), frei: false };
    SCHLAF.set(a, s);
    Z.n++;
    Z.mb += p.p.byteLength / 1e6;
    Object.defineProperty(a, 'array', {
      configurable: true,
      enumerable: true,
      get: () => weck(a, s),
      set(x) {
        SCHLAF.delete(a);
        wert(a, x);
      },
    });
  }
  // once the garden stands, and every half a minute: who lies there, and has not been on the graphics card?
  function rundgang() {
    const t = performance.now(),
      L = new Set();
    scene.traverse(o => {
      const g = o.geometry;
      for (const k in (g && g.attributes) || {}) {
        const a = g.attributes[k];
        if (!a.isBufferAttribute || a.usage !== THREE.StaticDrawUsage) continue;
        const s = SCHLAF.get(a);
        if (s) {
          if (s.frei || t - s.t < 25000) continue;
          // (two copies are worse than one: whoever has held on to the row for so long keeps it)
          if (!s.w.deref()) s.frei = true;
          else if (t - s.t > 100000) (weck(a, s), WACH.set(a, 9));
        } else if (!FEST.has(a) && !WARTET.has(a) && !WEG.has(a) && (WACH.get(a) || 0) < 3)
          if (a.array instanceof Float32Array && a.array.byteLength >= 4000) L.add(a);
      }
    });
    MUEDE = [...L];
    legt();
  }
  function legt() {
    const t = performance.now();
    while (MUEDE.length && performance.now() - t < 5) bette(MUEDE.pop());
    if (MUEDE.length) setTimeout(legt, 90);
  }
  if (LEICHT) {
    const w = setInterval(() => {
      if (!window.PAV_LOADED) return;
      clearInterval(w);
      setTimeout(rundgang, 9000);
      setInterval(rundgang, 30000);
    }, 1000);
  }
  // ---------------- the text of the programs ----------------
  const T = (S.texte = { n: 0, mb: 0 }),
    HAT = new WeakMap(), // shader → its program
    KURZ = new WeakMap(), // shader → what is still asked for: which pictures it names (core/detail.js counts them)
    { attachShader: haengt, deleteShader: loescht, getShaderSource: quelle } = gl;
  gl.getShaderSource = s => KURZ.get(s) ?? quelle.call(gl, s);
  gl.attachShader = function (p, s) {
    if (s) HAT.set(s, p); // (null once the graphics are gone)
    return haengt.call(gl, p, s);
  };
  gl.deleteShader = function (s) {
    const p = s && HAT.get(s);
    if (p && gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const t = quelle.call(gl, s) || '';
      T.n++;
      T.mb += t.length / 1e6;
      KURZ.set(s, (t.match(/uniform[^;{]*\bsampler\w+[^;]*;/g) || []).join('\n'));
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
      return l ? (l.f ? (l.n / l.k) * l.f.schritt : l.n * l.T.BYTES_PER_ELEMENT) : 0;
    },
    schlaeft(a) {
      const s = SCHLAF.get(a);
      return s ? s.p.p.byteLength : 0;
    },
    rundgang,
    fort: s => s[Q] instanceof Faden && !s[Q].w.deref(),
    feg(alle) {
      feg(alle);
      fegBild(alle);
    },
  };
})();
window.NETZLEICHT = NETZLEICHT; // tests
