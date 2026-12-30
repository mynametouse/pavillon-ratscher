// ===================== V60: on a phone the numbers of a net are let go of once the graphics card has them (NETZLEICHT) =====================
// Falko, 30.12.2026: „… z. B. für iPhone 12 mini“. Safari closes a page that takes too much memory, and every net lies in it twice: with the graphics card, and as long rows of numbers
// in the page's own memory, where hardly anybody asks for them again. So six seconds after a net has gone up its rows are let go of: colours, normals, places in the picture always;
// the corners themselves only of what no ray ever meets (a tap asks the others what it has hit). Nobody has to know: whoever does ask for a row that is gone – a net that is changed,
// one that is taken down and put up again, a new net made of old ones – gets it at once, read back from the graphics card, and from then on it stays. What is sent up a second time
// changes, and stays from the start. A laptop keeps everything as it was.
//   NETZLEICHT.S  { an, n, mb } let go, geholt, geholtMb: read back, bleibt: rows that stay      .feg(alle)  let go now (tests)      ?netzleicht=1|0
import * as THREE from 'three';
import { GERAET } from '../boot/geraet.js';
import { R, scene } from './head.js';
export const NETZLEICHT = (() => {
  const q = (location.search.match(/[?&]netzleicht=(\d)/) || [])[1],
    gl = R.getContext(),
    S = { an: q ? q === '1' : GERAET.finger, n: 0, mb: 0, geholt: 0, geholtMb: 0, waisen: 0, bleibt: 0, wo: {} },
    WARTET = new Map(), // the row (an attribute) → { b: its buffer, t: since when }
    FEST = new WeakSet(), // rows that stay
    GEHALTEN = new Map(); // buffer → what is known of the row it holds the only copy of
  const nichts = { S, feg() {} };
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
    loese(a, l);
    wert(a, v);
    return v;
  }
  function loese(a, l) {
    FEST.add(a);
    fort.unregister(l);
    GEHALTEN.delete(l.b);
    if (l.waise) weg.call(gl, l.b);
  }
  function lass(a, e) {
    const v = a.array,
      l = { b: e.b, T: v.constructor, n: v.length, waise: false };
    GEHALTEN.set(l.b, l);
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
        if (strahl.has(a)) (FEST.add(a), S.bleibt++);
        else lass(a, e);
      }
    }
    if (!WARTET.size) feger = clearInterval(feger) || 0;
  }
  // the picture was lost (a phone takes it from a page that lies in the background): with it the only copies. The page loads anew
  R.domElement.addEventListener('webglcontextrestored', () => S.n > S.geholt && location.reload());
  return { S, feg, stumm };
})();
window.NETZLEICHT = NETZLEICHT; // tests
