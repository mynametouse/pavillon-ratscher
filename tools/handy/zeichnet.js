// What does this browser draw of the garden, and if nothing, from where on? (1.1.2027: on GitHub's Mac Safari showed an empty sky in place of the garden, Chrome beside it the garden.)
// Put into the page by tools/handy/server.py (PROBE=tools/handy/zeichnet.js); says what it finds to /__melde, with small pictures: <out>/melde.jsonl
(() => {
  const P = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype,
    Z = { malt: 0, bilder: 0, verloren: 0, F: [] },
    PR = [],
    sag = (was, d = {}) => fetch('/__melde', { method: 'POST', body: JSON.stringify({ probe: was, seite: location.pathname, t: Math.round(performance.now() / 1000), ...d }) }).catch(() => {}),
    warte = ms => new Promise(r => setTimeout(r, ms)),
    versuche = async (was, fn) => { try { await sag(was, await fn()); } catch (e) { await sag(was, { fehler: String((e && e.message) || e).slice(0, 300) }); } };
  addEventListener('error', e => Z.F.length < 20 && Z.F.push(String(e.message).slice(0, 200)));
  addEventListener('webglcontextlost', () => (Z.verloren++, sag('verloren')), true);
  const zaehl = () => (Z.bilder++, requestAnimationFrame(zaehl));
  requestAnimationFrame(zaehl);
  // every flat canvas is watched: which call waited for an answer or got none, and what had been asked for since the last good answer
  // (the calls that draw come back at once in Safari, its other process does the work; only the one that wants pixels back waits)
  const SP = { zuletzt: [], zahl: {}, gut: 0, lang: 0, gemeldet: 0 },
    wie = q => (q == null ? q : typeof q === 'number' ? Math.round(q * 10) / 10 : typeof q === 'string' ? q.slice(0, 40) : q.width !== undefined ? `${q.constructor.name} ${q.videoWidth || q.naturalWidth || q.width}x${q.videoHeight || q.naturalHeight || q.height}` : q.constructor ? q.constructor.name : '?'),
    beobachte = (wo, name, wartet) => {
      const d = Object.getOwnPropertyDescriptor(wo, name);
      if (d && typeof d.value === 'function')
        wo[name] = function (...a) {
          const t = performance.now(), merk = [name, this.canvas ? `${this.canvas.width}x${this.canvas.height}` : '', ...a.slice(0, 9).map(wie)].join(' ');
          SP.zahl[name] = (SP.zahl[name] || 0) + 1; if ((this.canvas && !this.texImage2D) || a.some(q => q instanceof HTMLCanvasElement)) { SP.zuletzt.push(merk); if (SP.zuletzt.length > 90) SP.zuletzt.shift(); }
          let schlecht = '';
          try { return d.value.apply(this, a); } catch (e) { schlecht = String(e).slice(0, 120); throw e; } finally {
            const ms = performance.now() - t;
            if ((schlecht || ms > 900) && SP.gemeldet++ < 5) sag('wartet', { was: merk, ms: Math.round(ms), schlecht, seit: SP.gut, davor: SP.zuletzt.slice(-9), ...(SP.gemeldet < 2 ? { zahl: { ...SP.zahl } } : {}) });
            else if (wartet && !schlecht) { SP.gut = Math.round(performance.now()); SP.zuletzt.length = 0; }
          }
        };
      else if (d && d.set && ['filter', 'globalCompositeOperation', 'shadowBlur', 'letterSpacing'].includes(name)) Object.defineProperty(wo, name, { ...d, set(v) { SP.zahl[name] = (SP.zahl[name] || 0) + 1; SP.zuletzt.push(name + ' = ' + v); d.set.call(this, v); } });
    };
  for (const K of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) if (K) for (const n of Object.getOwnPropertyNames(K.prototype)) if (!/^(constructor|canvas|getContextAttributes)$/.test(n)) beobachte(K.prototype, n, n === 'getImageData');
  for (const n of ['toDataURL', 'toBlob']) beobachte(HTMLCanvasElement.prototype, n, n === 'toDataURL');
  if (!P) return void sag('kein WebGL2');
  for (const n of ['texImage2D', 'texSubImage2D', 'readPixels', 'getSyncParameter', 'clientWaitSync', 'getProgramParameter', 'getShaderParameter', 'finish', 'getError', 'checkFramebufferStatus']) beobachte(P, n, false);
  const lp = P.linkProgram;
  P.linkProgram = function (p) { PR.push([this, p]); return lp.call(this, p); };
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = P[n]; P[n] = function () { Z.malt++; return f.apply(this, arguments); }; }
  // a canvas of its own: one triangle, its middle read back
  const eigenes = () => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('webgl2', { antialias: true }), s = (a, t) => { const h = g.createShader(a); g.shaderSource(h, t); g.compileShader(h); return h; }, p = g.createProgram();
    g.attachShader(p, s(g.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 q = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(q, 0., 1.); }')); g.attachShader(p, s(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 o; void main(){ o = vec4(1., .5, 0., 1.); }'));
    lp.call(g, p); g.useProgram(p); g.clearColor(0, 0, 1, 1); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); const a = new Uint8Array(4); g.readPixels(32, 32, 1, 1, g.RGBA, g.UNSIGNED_BYTE, a); return { mitte: [...a], fehler: g.getError() };
  };
  const klein = (c, w = 480) => { const k = document.createElement('canvas'); k.width = w; k.height = Math.round((c.height / c.width) * w); const g = k.getContext('2d'); g.drawImage(c, 0, 0, k.width, k.height); const d = g.getImageData(0, 0, k.width, k.height).data; let s = [0, 0, 0], q = 0; for (let i = 0; i < d.length; i += 4) { for (let e = 0; e < 3; e++) s[e] += d[i + e]; q += d[i] * d[i]; } const n = d.length / 4; return { mittel: s.map(v => Math.round(v / n)), streut: Math.round(Math.sqrt(Math.max(0, q / n - (s[0] / n) ** 2))), bild: k.toDataURL('image/jpeg', 0.55) }; };
  // a flat canvas: painted, read, handed to the graphics and read there – the garden's pictures are made that way
  const flach = () => {
    const aus = {};
    for (const [n, o] of [['normal', undefined], ['oft gelesen', { willReadFrequently: true }]])
      for (const g of [64, 1024]) {
        const c = document.createElement('canvas'); c.width = c.height = g;
        const k = c.getContext('2d', o), q = (aus[n + ' ' + g] = {}), t = performance.now();
        k.fillStyle = '#ff8000'; k.fillRect(0, 0, g, g);
        try { q.gelesen = [...k.getImageData(g >> 1, g >> 1, 1, 1).data]; } catch (e) { q.gelesen = String(e).slice(0, 80); }
        q.ms = Math.round(performance.now() - t);
        try {
          const w = document.createElement('canvas'); w.width = w.height = 16; const G = w.getContext('webgl2'), T = G.createTexture(), f = G.createFramebuffer(), a = new Uint8Array(4);
          G.bindTexture(G.TEXTURE_2D, T); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, G.RGBA, G.UNSIGNED_BYTE, c); G.bindFramebuffer(G.FRAMEBUFFER, f); G.framebufferTexture2D(G.FRAMEBUFFER, G.COLOR_ATTACHMENT0, G.TEXTURE_2D, T, 0); G.readPixels(g >> 1, g >> 1, 1, 1, G.RGBA, G.UNSIGNED_BYTE, a); q.hochgeladen = [...a]; q.fehler = G.getError();
          G.bindFramebuffer(G.FRAMEBUFFER, null); G.clearColor(0, 1, 0, 1); G.clear(G.COLOR_BUFFER_BIT); k.drawImage(w, 0, 0); q.zurueck = [...k.getImageData(4, 4, 1, 1).data];
          G.getExtension('WEBGL_lose_context')?.loseContext();
        } catch (e) { q.schade = String(e).slice(0, 80); }
      }
    return aus;
  };
  (async () => {
    await versuche('dreieck', eigenes);
    await versuche('flach', flach);
    // (a page without a garden: that was all)
    if (!/garten/.test(location.pathname)) return void sag('fertig');
    for (let i = 0; i < 200 && !(window.PAV_LOADED && window.GAME && GAME.R && GAME.scene); i++) await warte(500);
    await warte(12000);
    const R = GAME.R, g = R.getContext(), C = document.querySelector('#stage canvas'), dbg = g.getExtension('WEBGL_debug_renderer_info');
    await versuche('karte', () => ({ karte: dbg && g.getParameter(dbg.UNMASKED_RENDERER_WEBGL), version: g.getParameter(g.VERSION), proben: g.getParameter(g.SAMPLES), groesse: [C.width, C.height], anders: g.getContextAttributes(), umgekehrt: !!(R.state && R.state.buffers.depth.getReversed && R.state.buffers.depth.getReversed()), ext: g.getSupportedExtensions().join(' '), stufe: window.RENDER && RENDER.tier, probe: window.RENDER && RENDER.bench, vorbereitet: window.RENDER && RENDER.prepMs, portion: window.PORTION && PORTION.S, geraet: window.GERAET }));
    const stand = () => { const f = []; for (let i = 0; i < 6; i++) { const e = g.getError(); if (e) f.push(e); } return { f, malt: Z.malt, bilder: Z.bilder, verloren: Z.verloren, weg: g.isContextLost(), F: Z.F, calls: R.info.render.calls, dreiecke: R.info.render.triangles, programme: PR.length, schlecht: PR.filter(([h, p]) => h === g && g.isProgram(p) && !g.getProgramParameter(p, g.LINK_STATUS)).slice(0, 4).map(([, p]) => String(g.getProgramInfoLog(p)).slice(0, 400)) }; };
    const eins = async was => { const t = performance.now(); GAME.shot(); const q = klein(C); return { was, ms: Math.round(performance.now() - t), ...q, ...stand() }; };
    await versuche('flach, neben dem Garten', flach);
    await versuche('garten', () => eins('wie er ist'));
    // the whole scene in one plain material: is it the materials?
    const T = window.THREE, S = GAME.scene, K = GAME.cam, male = () => { R.setRenderTarget(null); R.render(S, K); };
    await versuche('schlicht', () => { const alt = S.overrideMaterial; S.overrideMaterial = new T.MeshNormalMaterial(); male(); const q = klein(C); S.overrideMaterial = alt; return { ...q, ...stand() }; });
    await versuche('ohne Schatten', () => { const a = R.shadowMap.enabled; R.shadowMap.enabled = false; male(); const q = klein(C); R.shadowMap.enabled = a; return q; });
    await versuche('ohne Nebel und Himmel', () => { const [f, b, e] = [S.fog, S.background, S.environment]; S.fog = null; S.background = new T.Color(1, 0, 1); male(); const q = klein(C); S.fog = f; S.background = b; S.environment = e; return q; });
    await versuche('in ein Ziel', () => { const t = new T.WebGLRenderTarget(160, 90); R.setRenderTarget(t); R.render(S, K); const a = new Uint8Array(4 * 160 * 90); R.readRenderTargetPixels(t, 0, 0, 160, 90, a); R.setRenderTarget(null); let s = [0, 0, 0]; for (let i = 0; i < a.length; i += 4) for (let e = 0; e < 3; e++) s[e] += a[i + e]; t.dispose(); return { mittel: s.map(v => Math.round((v * 4) / a.length)), ...stand() }; });
    for (let i = 0; i < 4; i++) { await warte(8000); await versuche('spaeter', () => eins('spaeter ' + i)); }
    await sag('fertig', stand());
  })();
})();
