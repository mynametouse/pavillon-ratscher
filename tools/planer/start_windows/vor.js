// The programs of the first picture, made before the page asks for them (probe). window.__VOR = { art: 'alle' | 'drei' | 'worker', L: [[vertex, fragment, bindings] …], zugleich }
(() => {
  const O = window.__VOR; if (!O || window.top !== window) return; const CS = 0x91b1, t0 = performance.now(), P = WebGL2RenderingContext.prototype;
  const V = (window.__vor = { los: t0, alle: 0, treffer: 0, gewartet: 0, selbst: 0, geblockt: 0, blockMs: 0, fremd: 0 });
  // one after the other, never more than a few at a time; sag(i, state): 1 asked for, 2 there
  const MACHE = `(gl, L, zugleich, sag, weg) => { const CS = 0x91b1, offen = new Map(); let i = 0; for (const e of ['EXT_color_buffer_float', 'WEBGL_clip_cull_distance', 'OES_texture_float_linear', 'EXT_color_buffer_half_float', 'WEBGL_debug_renderer_info', 'EXT_texture_filter_anisotropic', 'KHR_parallel_shader_compile']) gl.getExtension(e);
    const nach = () => { while (i < L.length && offen.size < zugleich) { const n = i++; if (weg.has(n)) continue; const [v, f, b] = L[n], p = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(k); gl.shaderSource(s, t); gl.compileShader(s); gl.attachShader(p, s); } for (const [j, w] of b) gl.bindAttribLocation(p, j, w); gl.linkProgram(p); offen.set(n, p); sag(n, 1, p); } gl.flush(); };
    const schau = () => { for (const [n, p] of offen) if (gl.getProgramParameter(p, CS)) { gl.getProgramParameter(p, gl.LINK_STATUS); offen.delete(n); sag(n, 2, p); } if (i < L.length && offen.size < zugleich) nach(); if (!offen.size && i >= L.length) clearInterval(takt); }; nach(); const takt = setInterval(schau, 8); }`;
  const W = new Map(O.L.map(([v, f], i) => [v + '\0' + f, { i, z: 0, p: null }])), X = [...W.values()], weg = new Set(), PEND = new Map(); let mein = null, wk = null;
  const sag = (i, z, p) => { const w = X[i]; w.z = z; w.p = p; if (z === 2 && X.every(x => x.z >= 2)) V.alle = performance.now(); };
  if (O.art === 'worker') { wk = new Worker(URL.createObjectURL(new Blob([`const weg = new Set(); onmessage = e => { if (e.data.weg !== undefined) return void weg.add(e.data.weg); const gl = new OffscreenCanvas(8, 8).getContext('webgl2', { antialias: false }); (${MACHE})(gl, e.data.L, e.data.zugleich, (i, z) => postMessage([i, z]), weg); };`], { type: 'text/javascript' }))); wk.onmessage = e => sag(...e.data); wk.postMessage({ L: O.L, zugleich: O.zugleich }); }
  else { mein = new OffscreenCanvas(8, 8).getContext('webgl2', { antialias: false }); (0, eval)(MACHE)(mein, O.L, O.art === 'alle' ? 999 : O.zugleich, sag, weg); }
  V.kopfMs = performance.now() - t0;
  const src = P.shaderSource, att = P.attachShader, lnk = P.linkProgram, par = P.getProgramParameter, T = new WeakMap(), A = new WeakMap();
  P.shaderSource = function (s, t) { T.set(s, t); return src.call(this, s, t); };
  P.attachShader = function (p, s) { A.set(p, [...(A.get(p) || []), T.get(s)]); return att.call(this, p, s); };
  const jetzt = (gl, p) => { PEND.delete(p); lnk.call(gl, p); };
  P.linkProgram = function (p) { const [a, b] = A.get(p) || [], w = W.get(a + '\0' + b) || W.get(b + '\0' + a); if (this === mein) return lnk.call(this, p); if (!w) { V.fremd++; return lnk.call(this, p); }
    if (w.z === 2) { V.treffer++; return lnk.call(this, p); } if (w.z === 1) { V.gewartet++; PEND.set(p, w); return; } V.selbst++; w.z = 3; weg.add(w.i); wk && wk.postMessage({ weg: w.i }); return lnk.call(this, p); };
  const sofort = (gl, p) => { const w = PEND.get(p); if (!w) return; if (w.z !== 2) { V.geblockt++; const t = performance.now(); if (mein && w.p) par.call(mein, w.p, mein.LINK_STATUS); V.blockMs += performance.now() - t; } jetzt(gl, p); };
  P.getProgramParameter = function (p, was) { const w = PEND.get(p); if (w) { if (was === CS) { if (w.z !== 2) return false; jetzt(this, p); } else sofort(this, p); } return par.call(this, p, was); };
  for (const n of ['useProgram', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation', 'getProgramInfoLog', 'getUniformBlockIndex', 'uniformBlockBinding', 'getActiveUniformBlockParameter', 'getActiveUniforms', 'validateProgram', 'deleteProgram']) { const alt = P[n]; if (alt) P[n] = function (p, ...r) { if (p && PEND.has(p)) sofort(this, p); return alt.call(this, p, ...r); }; }
})();
