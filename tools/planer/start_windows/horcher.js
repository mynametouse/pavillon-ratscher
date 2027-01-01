// what the page asks the graphics driver for and when: every program with its text, when it was asked for and when it was there; when the garden was there
(() => {
  window.__P = []; window.__v = {}; try { localStorage.setItem('gp-willkommen', '1'); } catch (e) {}
  { const M = (n, f) => { let L; Object.defineProperty(window, n, { configurable: true, get: () => L, set: v => { if (v && !f.da) { f.da = true; f(performance.now()); } L = v; } }); }; M('PAV_LOADED', t => (window.__da = t)); M('PAV_T1', t => (__v.programm = t)); }
  const P = WebGL2RenderingContext.prototype, src = P.shaderSource, att = P.attachShader, bin = P.bindAttribLocation, lnk = P.linkProgram, par = P.getProgramParameter, T = new Map(), A = new Map();
  const neu = P.createShader, ART = new Map(); P.createShader = function (k) { const s = neu.call(this, k); ART.set(s, k); return s; };
  const von = p => A.get(p) || (A.set(p, { v: '', f: '', b: [] }), A.get(p));
  P.shaderSource = function (s, t) { T.set(s, t); return src.call(this, s, t); };
  P.attachShader = function (p, s) { const q = von(p); if (ART.get(s) === this.VERTEX_SHADER) q.v = T.get(s); else q.f = T.get(s); return att.call(this, p, s); };
  P.bindAttribLocation = function (p, i, n) { von(p).b.push([i, n]); return bin.call(this, p, i, n); };
  const offen = new Set();
  const TAUSCH = new Map(), ecke = (v, f, b) => v + '\0' + f + '\0' + JSON.stringify(b), VOR = new Map();
  for (const n of ['useProgram', 'getProgramParameter', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation', 'getProgramInfoLog', 'deleteProgram', 'validateProgram', 'getUniformBlockIndex', 'uniformBlockBinding', 'getActiveUniformBlockParameter', 'getActiveUniformBlockName', 'getActiveUniforms', 'getUniformIndices', 'getUniform', 'isProgram', 'detachShader']) { const f = P[n]; if (f) P[n] = function (p, ...a) { return f.call(this, TAUSCH.get(p) || p, ...a); }; }
  P.linkProgram = function (p) { const q = von(p), fertig = !window.__vorab && VOR.get(ecke(q.v, q.f, q.b)); if (fertig) { VOR.delete(ecke(q.v, q.f, q.b)); TAUSCH.set(p, fertig); const x = { t: performance.now(), e: 0, v: q.v, f: q.f, b: q.b, vorab: false, genommen: true, p: fertig, gl: this }; __P.push(x); offen.add(x); return; }
    const x = { t: performance.now(), e: 0, v: q.v, f: q.f, b: q.b, vorab: !!window.__vorab }; __P.push(x); lnk.call(this, p); if (!x.vorab) { x.p = p; x.gl = this; offen.add(x); } };
  // (asked every few milliseconds by a worker's clock: the page's own timers wait while it works)
  const schau = () => { for (const x of offen) if (par.call(x.gl, x.p, 0x91b1)) { x.e = performance.now(); offen.delete(x); delete x.p; delete x.gl; } };
  setInterval(schau, 15);
  // the programs of a list, all at once as soon as the page has its picture's context
  const gc = HTMLCanvasElement.prototype.getContext; let vor = false;
  HTMLCanvasElement.prototype.getContext = function (art, o) {
    const gl = gc.call(this, art, o);
    if (gl && art === 'webgl2' && !vor && window.__VORRAT) { vor = true; window.__vorab = true; const t0 = performance.now(); gl.getExtension('KHR_parallel_shader_compile'); window.__W = [];
      for (const [v, f, b] of window.__VORRAT) { const p = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(k); gl.shaderSource(s, t); gl.compileShader(s); gl.attachShader(p, s); } for (const [i, n] of b) gl.bindAttribLocation(p, i, n); gl.linkProgram(p); VOR.set(ecke(v, f, b), p); __W.push({ p, e: 0 }); }
      gl.flush(); window.__vorab = false; __v.vorratMs = performance.now() - t0; const nach = setInterval(() => { for (const w of __W) if (!w.e && par.call(gl, w.p, 0x91b1)) w.e = performance.now(); if (__W.every(w => w.e)) clearInterval(nach); }, 15); }
    return gl;
  };
})();
