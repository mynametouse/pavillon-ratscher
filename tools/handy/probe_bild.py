"""Which pictures does Safari on an iPhone draw black, and why? (2.1.2027: in Apple's simulator the lawn of the own garden, its ways and walls were black; the hedges, the trees, the neighbours' lawns were not.)
    python tools/handy/probe_bild.py <port> <folder with planer/> <out> [which of them: 0,1,2]        then open http://localhost:<port>/planer/garten.html (simulator.sh)
The same example garden once for each line of S: the compressed pictures in another format (?tex2fmt=, core/assets.js) or handed over in another way; each time one picture of the garden
(<out>/<name>.jpg) and a line in <out>/probe.jsonl. Through: <out>/fertig.
What came of it: the compressed ones were not it. Now and then a layer of the ground's array stays black (core/detail.js, HOCH.schichten: lawn, gravel, asphalt), in one load of five. So from 7 on
the same again and again, on the slope with its walls: as it is · the ImageBitmap looked at before it goes up · its bytes instead of it · with the patch for the simulator (server.py).
In nine of twelve loads the first layers were wiped, the later ones not: a fresh picture of which only a piece goes up is cleared by the driver first, and that happens after the first pieces have
come. The plants' sheets (gbau/gb_staude.js) are filled like that, too. So from 11 on with ten kinds of plants in front of one's feet, and every piece compared with what lies on the card: as it is ·
the whole picture filled once before its first piece ('leer') · one point sent ahead and waited for ('fertig', gl.finish). Neither was a cure: 'fertig' lost the ground in five of six, 'leer' some
leaves in one of five. What is lost are always the first pieces. So the program looks after them now and sends again what is missing (core/bild_da.js); 'wieder' in the answer says how many.
From 14 on without a format of ours: a wall was black from a few metres on, and right before one's nose. Of a picture packed as ETC2 only the largest level arrives in the simulator; all the lines
above had said tex2fmt=astc and could not see it. A trial picture at the start did not see it either: it was whole. So on Apple's devices everything goes up as ASTC now (core/assets.js)."""
import functools, http.server, json, os, sys, time
port, folder, out = int(sys.argv[1]), sys.argv[2], sys.argv[3]; os.makedirs(out, exist_ok=True); t0 = time.time()
S = [('rgba', 'tex2fmt=rgba', ''), ('astc-wie-bisher', 'tex2fmt=astc', 'bisher'), ('astc-bleibt', 'tex2fmt=astc', 'bleibt'), ('astc-knapp', 'tex2fmt=astc', 'knapp'), ('etc2-wie-bisher', 'tex2fmt=etc2', 'bisher'), ('bilder', 'tex2=0', ''), ('astc-ohne', 'tex2fmt=astc', '')]
S = [(*q, '') for q in S] + [('feld-pur', 'tex2fmt=astc', '', 'pur'), ('feld-bild', 'tex2fmt=astc', '', 'bild'), ('feld-bytes', 'tex2fmt=astc', '', 'bytes'), ('feld-flicken', 'tex2fmt=astc', 'bisher', 'pur')] + [
    ('blatt-' + w, 'tex2fmt=astc', '', w) for w in ('stueck', 'leer', 'fertig')]
S += [('mauer-' + w, 'mauer=' + w, '', 'mauer' + w) for w in ('0', '70', 'v')]  # 14, 15: a dry-stone wall put up at once, and a minute after the picture of its stone has been let go of (TEX2.leicht); 16: the first whole garden of the shelf, as a tester lays it
S = [(f'{S[int(k)][0]}-{i}', *S[int(k)][1:]) for i, k in enumerate(sys.argv[4].split(','))] if len(sys.argv) > 4 else S
JS = """<script>(() => {
  const S = %s, k = +(sessionStorage.probe || 0), [name, q, wie, feld] = S[k] || S[0], ADR = k => 'garten.html?beispiel=' + (S[k][3] ? 'hang' : 'eben') + '&gg&novoegel&' + S[k][1], t0 = performance.now(), E = { name, k, F: [], gl: {}, n: 0 };
  addEventListener('error', e => E.F.length < 12 && E.F.push(String(e.message).slice(0, 200)));
  addEventListener('webglcontextlost', () => E.F.push('context lost'), true);
  if (!location.search.includes(q)) { location.replace(ADR(k)); return; }
  const P = WebGL2RenderingContext.prototype, c = P.compressedTexSubImage2D, B = [];
  P.compressedTexSubImage2D = function (t, l, x, y, w, h, f, d) {
    E.n++; E.gl[f] = (E.gl[f] || 0) + 1;
    if (!wie || !ArrayBuffer.isView(d)) return c.apply(this, arguments);
    const U = this.PIXEL_UNPACK_BUFFER, b0 = this.getParameter(this.PIXEL_UNPACK_BUFFER_BINDING), b = this.createBuffer(); this.bindBuffer(U, b);
    if (wie === 'knapp') this.bufferData(U, d, this.STATIC_DRAW); else { this.bufferData(U, d.byteLength * 5 + 65536, this.STREAM_DRAW); this.bufferSubData(U, 0, d); }
    c.call(this, t, l, x, y, w, h, f, d.byteLength, 0); this.bindBuffer(U, b0); if (wie === 'bisher') this.deleteBuffer(b); else B.push(b);
    const e = this.getError(); if (e) { E.fehler = (E.fehler || 0) + 1; if (E.F.length < 12) E.F.push('GL ' + e + ' at ' + E.n + ' ' + [w, h, f, d.byteLength]); }
  };
  // the layers of the ground's array: is the picture there before it goes up?
  const s3 = P.texSubImage3D; E.feld = [];
  P.texSubImage3D = function (...a) {
    const b = a[10];
    if ((feld === 'bild' || feld === 'bytes') && b instanceof ImageBitmap) {
      const t = performance.now(), v = document.createElement('canvas'); v.width = b.width; v.height = b.height;
      const g = v.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, b.width, b.height).data; let m = 0, n = 0;
      for (let i = 0; i < d.length; i += 388) (m += d[i] + d[i + 1] + d[i + 2]), (n += 3);
      E.feld.push([a[4], Math.round(m / n), Math.round(performance.now() - t)]); if (feld === 'bytes') a[10] = new Uint8Array(d.buffer);
    } else if (feld) E.feld.push([a[4], b && b.constructor.name]);
    return s3.apply(this, a);
  };
  // pieces that go up into a picture that has been made empty, and the cures for it
  const s2 = P.texSubImage2D, st2 = P.texStorage2D, GR = new Map(), STUECKE = [], pflanzt = ['stueck', 'leer', 'fertig'].includes(feld), mittel = d => { let m = 0, n = 0; for (let i = 0; i < d.length; i += 4) (m += d[i] + d[i + 1] + d[i + 2] + d[i + 3]), (n += 4); return m / n; };
  P.texStorage2D = function (t, l, f, w, h) { st2.apply(this, arguments); if (pflanzt && t === this.TEXTURE_2D) GR.set(this.getParameter(this.TEXTURE_BINDING_2D), [w, h]); };
  P.texSubImage2D = function (...a) {
    if (pflanzt && ArrayBuffer.isView(a[8]) && a[1] === 0) { const t = this.getParameter(this.TEXTURE_BINDING_2D), g = GR.get(t); if (g && (a[4] < g[0] || a[5] < g[1]) && a[4] * a[5] > 4) STUECKE.push([t, a[2], a[3], a[4], a[5], mittel(a[8]), g]); }
    return s2.apply(this, a);
  };
  if (pflanzt) { const u = setInterval(() => { if (!window.GAME || !GAME.R) return; clearInterval(u); const R = GAME.R, i0 = R.initTexture.bind(R), da = new WeakSet();
    R.initTexture = t => { i0(t); if (feld === 'stueck' || da.has(t) || !t.source || t.source.dataReady !== false) return; da.add(t);
      const gl = R.getContext(), z = t.isDataArrayTexture ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, { width: w, height: h, depth: d } = t.image, t0 = performance.now(); R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(z, R.properties.get(t).__webglTexture);
      for (const k of [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL]) gl.pixelStorei(k, false); const [b, c, e] = feld === 'leer' ? [w, h, d] : [1, 1, 1], px = new Uint8Array(b * c * (t.isDataArrayTexture ? e : 1) * 4);
      if (t.isDataArrayTexture) s3.call(gl, z, 0, 0, 0, 0, b, c, e, gl.RGBA, gl.UNSIGNED_BYTE, px); else s2.call(gl, z, 0, 0, 0, b, c, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (feld === 'fertig') gl.finish(); (E.kur = E.kur || []).push([t.name || 'boden', w, h, Math.round(performance.now() - t0)]); }; }, 5); }
  const pflanze = async () => {
    const warte = ms => new Promise(f => setTimeout(f, ms)), L = GPLAN.data.db.plants || [...GPLAN.data.db.byId.values()], da = ['lavendel', 'sonnenhut', 'salbei', 'rittersporn', 'katzenminze', 'frauenmantel', 'fetthenne', 'storchschnabel', 'pfingstrose', 'reitgras', 'phlox', 'aster'].map(n => L.find(p => (p.id + ' ' + p.name).toLowerCase().includes(n))).filter(Boolean), [mx, my] = SITE.mitte;
    da.forEach((p, i) => GPLAN.add(p.id, mx - 3 + (i %% 4) * 0.9, my + 2 + Math.floor(i / 4) * 0.8)); GPLAN.setShow(true); await warte(1500); GG.ansicht('fuss', { x: mx - 1.6, y: my, yaw: 0 }); await warte(14000); GAME.setView3(false); await warte(4000); E.gepflanzt = da.map(p => p.id);
  };
  const stuecke = () => { const gl = GAME.R.getContext(), fb = gl.createFramebuffer(), aus = []; gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    for (const [t, x, y, w, h, m, g] of STUECKE) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); const px = new Uint8Array(w * h * 4); gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); aus.push([g.join('x'), w, h, Math.round(m), Math.round(mittel(px))]); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); GAME.R.resetState(); E.stuecke = aus.length; E.wieder = { boden: HOCH.S.wieder, blatt: GBSTAUDE.S && GBSTAUDE.S.wieder, frage: window.BILDDA && BILDDA.S }; E.weg = aus.filter(q => q[3] > 3 && q[4] < q[3] * 0.9 - 2); };
  // walls: what the material of a dry-stone wall and of a fence wear, and what of it lies on the card, level by level, every five seconds
  const mauern = async s => {
    const warte = ms => new Promise(f => setTimeout(f, ms)), [mx, my] = SITE.mitte, R = GAME.R, gl = R.getContext(); await warte((+s || 0) * 1000);
    if (s === 'v') {
      const bis = async f => { for (let i = 0; i < 300 && !f(); i++) await warte(1000); };
      GG.bibliothek.zeige('ideen'); await bis(() => window.ENTEIN && ENTEIN.stand.fertig && !ENTEIN.stand.laeuft); await warte(1500); document.querySelectorAll('#ggbib .gg-card')[0].click();
      await bis(() => !GGIDEEN.laeuft && !ENTEIN.stand.wird && ENTEIN.stand.gezeigt && GBAU.state.items.length > 8 && !(window.GB3D && GB3D.steigt())); await warte(4000);
      (document.querySelector('#ggbib [data-bib=hinein]') || document.querySelector('#ggbib [data-fertig=hin]')).click(); await warte(14000);
    } else for (const [t, x, y, o] of [['mauer-frei', mx, my + 4, {}], ['steinhaufen', mx + 2, my + 2, {}], ['zaun-frei', mx - 3, my + 3, {}]]) try { GBAU.add(t, x, y, o); } catch (e) { E.F.push(t + ' ' + e); }
    if (s !== 'v') { GBAU.select(null); GG.ansicht('fuss', { x: mx, y: my, yaw: 0 }); }
    E.mauer = [];
    const pr = gl.createProgram(), ziel = gl.createTexture(), fb = gl.createFramebuffer(), q = new Uint8Array(64);
    for (const [a, x] of [[gl.VERTEX_SHADER, 'void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }'], [gl.FRAGMENT_SHADER, 'precision highp float; uniform sampler2D s; uniform float l; out vec4 o; void main(){ o = vec4(textureLod(s, gl_FragCoord.xy / 4., l).rgb, 1.); }']]) { const h = gl.createShader(a); gl.shaderSource(h, '#version 300 es\\n' + x); gl.compileShader(h); gl.attachShader(pr, h); }
    gl.linkProgram(pr);
    const lies = (W, n) => { const aus = []; R.resetState(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ziel); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 4, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ziel, 0);
      gl.useProgram(pr); gl.viewport(0, 0, 4, 4); gl.bindVertexArray(null); for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(k); gl.colorMask(true, true, true, true); gl.bindTexture(gl.TEXTURE_2D, W);
      for (let l = 0; l < n; l++) { gl.uniform1f(gl.getUniformLocation(pr, 'l'), l); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, q); const m = [0, 0, 0]; for (let i = 0; i < 64; i++) i %% 4 < 3 && (m[i %% 4] += q[i] / 16); aus.push(m.map(Math.round).join(',')); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); R.resetState(); return aus; };
    for (let i = 0; i < 6; i++) { await warte(5000); GAME.step(0.05); const M = new Map(); GAME.scene.traverse(o => { for (const m of [].concat(o.material || [])) if (/^linie:(stein|holz)/.test(m.name)) M.set(m, o); });
      E.mauer.push([...M].map(([m, o]) => [m.name, o.visible, '#' + m.color.getHexString(), ...['map', 'normalMap', 'roughnessMap'].map(k => { const t = m[k], W = t && R.properties.get(t).__webglTexture; return !t ? k + ' -' : [k, t.version, t.isCompressedTexture ? 'gepackt ' + t.format : t.image && t.image.constructor.name, t.image && t.image.width, t.mipmaps.length, W ? lies(W, Math.max(1, t.mipmaps.length)) : 'not up']; })])); }
    // which part of it is black? the same net alone in an empty scene, one thing at a time (the mean of the pixels it covers, and how many), and what its rows say when they are asked for
    const L = new Map(), rt = new THREE.WebGLRenderTarget(48, 48), px = new Uint8Array(48 * 48 * 4); E.teile = {};
    GAME.scene.traverse(o => { for (const m of [].concat(o.material || [])) if (/^linie:/.test(m.name) && o.geometry && !L.has(m.name)) L.set(m.name, [o, m]); });
    for (const [n, [o, m]] of [...L].slice(0, 6)) { const g = o.geometry, aus = (E.teile[n] = { ding: [o.name, o.userData && o.userData.bt, g.attributes.position.count] });
      const weg = {}; for (const k in g.attributes) weg[k] = NETZLEICHT.weg(g.attributes[k]);
      const P = g.attributes.position, mi = Math.floor(P.count / 2), z = new THREE.Vector3().fromBufferAttribute(P, mi), cam = new THREE.PerspectiveCamera(50, 1, 0.02, 50);
      const male = (w, mat) => { const sc = new THREE.Scene(), me = new THREE.Mesh(g, mat); me.frustumCulled = false; sc.background = new THREE.Color(1, 0, 1); sc.add(me, new THREE.HemisphereLight(0xffffff, 0x888888, 2)); const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(1, 2, 1.5); sc.add(d);
        let m3 = [0, 0, 0], c = 0; for (const [x, y, q] of [[1.2, 0.5, 1.2], [-1.2, 0.5, -1.2], [1.2, 0.8, -1.2]]) { cam.position.copy(z).add(new THREE.Vector3(x, y, q)); cam.lookAt(z); const b = R.getRenderTarget(), tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(rt); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, 48, 48, px); R.setRenderTarget(b); R.toneMapping = tm;
          for (let i = 0; i < px.length; i += 4) if (!(px[i] > 245 && px[i + 1] < 9 && px[i + 2] > 245)) { m3[0] += px[i]; m3[1] += px[i + 1]; m3[2] += px[i + 2]; c++; } }
        aus[w] = [m3.map(q => Math.round(q / (c || 1))).join(','), c]; };
      try { male('ecken', new THREE.MeshBasicMaterial({ vertexColors: true })); if (m.map) male('bild', new THREE.MeshBasicMaterial({ map: m.map })); male('richtung', new THREE.MeshNormalMaterial()); male('grau', new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 1 }));
        if (m.normalMap) { male('grau und relief', new THREE.MeshStandardMaterial({ color: 0x999999, normalMap: m.normalMap, roughness: 1 })); male('grau und rauheit', new THREE.MeshStandardMaterial({ color: 0x999999, roughnessMap: m.roughnessMap, roughness: 1 })); }
        male('ganz', m); } catch (e) { aus.fehler = String(e).slice(0, 200); }
      aus.reihen = {}; for (const k in g.attributes) { const r = g.attributes[k], v = r.array || (r.data && r.data.array), je = r.itemSize, q = [0, 0, 0, 0].slice(0, je); for (let i = 0; i < v.length; i++) q[i %% je] += Math.abs(v[i]); aus.reihen[k] = [weg[k], q.map(y => +((y * je) / v.length).toFixed(3)).join(',')]; } }
    E.netz = { ...NETZLEICHT.S, wo: 0, schlaf: 0, bilder: 0, texte: 0 };
    E.leicht = { ...TEX2.leicht, n: TEX2.n, fails: TEX2.fails, why: TEX2.why, on: TEX2.on, gpu: TEX2.gpu, da: BILDDA.S };
  };
  // what really lies on the card: the smallest level of every layer, and of every picture something in the scene wears
  const mess = () => {
    const R = GAME.R, gl = R.getContext(), W = t => R.properties.get(t).__webglTexture, q = new Uint8Array(64), aus = { schicht: [], schwarz: [], alle: 0 }, fb = gl.createFramebuffer(), D = DETAIL.tex, H = new Map();
    R.resetState(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    for (let i = 0; i < D.image.depth; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, W(D), Math.log2(D.image.width), i); q.fill(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q); aus.schicht.push(DETAIL.names[i] + ' ' + [...q.slice(0, 4)]); }
    const ziel = gl.createTexture(), pr = gl.createProgram(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ziel); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 4, 4); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ziel, 0);
    for (const [a, x] of [[gl.VERTEX_SHADER, 'void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }'], [gl.FRAGMENT_SHADER, 'precision highp float; uniform sampler2D t; out vec4 c; void main(){ c = textureLod(t, fract(gl_FragCoord.xy / 4.), 99.); }']]) { const h = gl.createShader(a); gl.shaderSource(h, '#version 300 es' + String.fromCharCode(10) + x); gl.compileShader(h); gl.attachShader(pr, h); }
    gl.linkProgram(pr); gl.useProgram(pr); gl.viewport(0, 0, 4, 4); gl.bindVertexArray(gl.createVertexArray()); for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(k); gl.colorMask(true, true, true, true);
    GAME.scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap', 'alphaMap']) if (m[k] && !m[k].isDataArrayTexture && !m[k].isCubeTexture && W(m[k])) H.set(m[k], [k, m.name || o.name || o.parent && o.parent.name]); });
    for (const [t, [k, n]] of H) { gl.bindTexture(gl.TEXTURE_2D, W(t)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, q); aus.alle++; let m = 0; for (let i = 0; i < 64; i += 4) m += q[i] + q[i + 1] + q[i + 2];
      if (m < 48) aus.schwarz.push([k, n, t.name, t.isCompressedTexture ? 'gepackt ' + t.format : String(t.image && (t.image.src || t.image.constructor.name)).split('/').pop().slice(-40), t.image && t.image.width, m, q[3]].join(' ')); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); R.resetState(); return aus;
  };
  const sag = (weg, d) => fetch(weg, { method: 'POST', body: d }).catch(() => {});
  const weiter = async w => { E.wie = w; E.s = Math.round((performance.now() - t0) / 1000); try { E.tex = { fmt: TEX2.fmt, gpu: TEX2.gpu, fails: TEX2.fails, why: TEX2.why }; } catch (e) {} await sag('/log', JSON.stringify(E));
    if (k + 1 < S.length) { sessionStorage.probe = k + 1; location.replace(ADR(k + 1)); } else sag('/fertig', ''); };
  let da = 0, aus = false; const uhr = setInterval(async () => {
    if (aus) return; const t = performance.now() - t0;
    if (!da && window.PAV_LOADED && window.GG && GG.on && !document.body.dataset.ankommen) da = t;
    if (da && !aus && (feld ? window.DETAIL && DETAIL.ready && t - da > 15000 : t - da > 30000)) { aus = true; try { if (pflanzt) { await pflanze(); stuecke(); } if (/^mauer/.test(feld)) await mauern(feld.slice(5)); GAME.shot(); await sag('/bild?' + name, document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.85)); if (feld) E.mass = mess(); await weiter('through'); } catch (e) { E.F.push(String(e).slice(0, 200)); weiter('error'); } }
    else if (t > 260000 && !aus) { aus = true; weiter('too long'); }
  }, 1000);
})();</script>""" % json.dumps(S)
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'; extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.wasm': 'application/wasm', '.js': 'text/javascript', '.avif': 'image/avif', '.webp': 'image/webp', '.json': 'application/json'}
    def log_message(self, *a): pass
    def do_GET(self):
        p = self.path.split('?')[0]
        if p != '/planer/garten.html': return super().do_GET()
        h = open(os.path.join(folder, 'planer', 'garten.html'), encoding='utf-8').read(); i = h.index('<script'); b = (h[:i] + JS + h[i:]).encode()
        self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.send_header('Cache-Control', 'no-store'); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('Content-Length') or 0))
        if self.path == '/fertig': open(os.path.join(out, 'fertig'), 'w').close()
        elif self.path.startswith('/bild?'):
            import base64; open(os.path.join(out, 'probe-' + self.path.split('?')[1] + '.jpg'), 'wb').write(base64.b64decode(b.split(b',')[1]))
        else: z = json.dumps({'t': round(time.time() - t0), **json.loads(b)}); print(z, flush=True); open(os.path.join(out, 'probe.jsonl'), 'a').write(z + '\n')
        self.send_response(200); self.send_header('Content-Length', '0'); self.end_headers()
http.server.ThreadingHTTPServer(('0.0.0.0', port), functools.partial(H, directory=folder)).serve_forever()
