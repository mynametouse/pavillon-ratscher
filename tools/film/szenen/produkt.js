// The scenes of the product film „Dein Garten, bevor du gräbst“ (docs/planer/produktfilm.md): put into the open garden of the general planner by viz3/test/film_produkt.py.
// Falko, 31.12.2026, 20:30: „… warum zeigst du nicht die Adresseingabe und Suche des Gartengrundstücks … und anschließende 3D-Generierung und dann automatische Gestaltung aus Vorlagen
// ganzer Gärten und also die anderen tollen Features?“ Everything is the planner itself; only the camera is ours.
//   PF.szene(name, seconds, async P => ({ je(n, first), kam(n) → [x, y, z, a, b, c, fov], … }))      metres of the world: x east, y north, z up
//   await PF.oeffne(name, first); await PF.bild(n)   → JPEG of the n-th picture (25 a second)
window.PF = (() => {
  const S = {}, P = { S, N: 0, T0: performance.now(), offen: null, n: -1 };
  P.szene = (name, sek, f) => (S[name] = { name, sek, f });
  P.zahl = name => Math.round(S[name].sek * 25);
  P.sag = (...a) => console.log('FILM', ...a, Math.round((performance.now() - P.T0) / 1000) + ' s');
  P.step = (n = 1, dt = 0.04) => { for (let i = 0; i < n; i++) GAME.step(dt); };
  P.schlaf = ms => new Promise(r => setTimeout(r, ms));
  P.raf = async (n = 1) => { for (let i = 0; i < n; i++) await Promise.race([new Promise(r => requestAnimationFrame(() => r())), P.schlaf(150)]); };
  P.warte = async (was, sek = 240, dt = 0.05) => {
    const t0 = performance.now();
    while (performance.now() - t0 < sek * 1000) { let ja = false; try { ja = was(); } catch (e) {} if (ja) return true; P.step(2, dt); await P.raf(); await P.schlaf(60); }
    P.sag('note', String(was).slice(0, 90), 'not in', sek, 's'); return false;
  };
  // the light of the hour is worked out over some pictures
  P.licht = async () => { for (let i = 0; i < 90; i++) { P.step(1, 0.05); if (i > 4 && (!window.DN || !DN.active || DN.ready())) break; await P.schlaf(i > 4 ? 150 : 20); } if (window.DN && DN.active) DN.update(true); P.step(20, 0.05); P.linie(false); };
  // the white dashes of the border belong to planning
  P.linie = an => { const l = GAME.scene.getObjectByName('grenzlinie'); if (l) l.visible = an; };
  P.laden = async () => { for (let i = 0, war = -1, n = 0; i < 30 && n < 2; i++) { GAME.shot(); await P.schlaf(400); const da = performance.getEntriesByType('resource').length; n = da === war ? n + 1 : 0; war = da; P.step(2, 1e-4); } };
  P.uhr = min => { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + min; DN.update(true); };
  P.g = (x, y) => KERN.ground(x, y) || 0;
  P.sanft = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  // even pace, soft at both ends
  P.ruhig = (k, r = 0.18) => { k = Math.max(0, Math.min(1, k)); const v = 1 / (1 - r); return k < r ? (v * k * k) / (2 * r) : k > 1 - r ? 1 - (v * (1 - k) * (1 - k)) / (2 * r) : v * (k - r / 2); };
  P.bahn = (L, k) => {
    const n = L.length - 1, f = Math.min(n - 1e-6, Math.max(0, k * n)), i = Math.floor(f), t = f - i, g = j => L[Math.max(0, Math.min(n, j))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    return b.map((v, q) => 0.5 * (2 * v + (c[q] - a[q]) * t + (2 * a[q] - 5 * v + 4 * c[q] - d[q]) * t * t + (3 * v - a[q] - 3 * c[q] + d[q]) * t * t * t));
  };
  // a point d metres before and w metres right of a place { x, y, yaw }
  P.vor = (p, d, w = 0) => { const a = (p.yaw * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a); return [p.x + s * d + c * w, p.y + c * d - s * w]; };
  // the camera by hand at (x, y, z) looking at (a, b, c), metres of the world
  P.stell = (x, y, z, a, b, c, fov = 50, nah = 0.08) => {
    const k = GAME.cam; k.near = nah; k.fov = fov; k.aspect = P.leinwand().width / P.leinwand().height; k.updateProjectionMatrix(); k.position.set(x, z, -y); k.up.set(0, 1, 0); k.lookAt(a, c, -b); k.updateMatrixWorld(true);
    if (window.VEG) VEG.update(k.position); if (window.BWHALM) BWHALM.update(true, 0.016); if (window.INSEKTEN && INSEKTEN.debug) INSEKTEN.debug.zeichne();
  };
  P.frei = (...q) => { const n = GAME.cam.near; P.stell(...q); GAME.RENDER.composer.render(); GAME.cam.near = n; GAME.cam.updateProjectionMatrix(); };
  P.leinwand = () => document.querySelector('#stage canvas');
  // (the picture has to be fetched in the same breath: the canvas keeps nothing)
  P.jpg = (q = 0.93) => P.leinwand().toDataURL('image/jpeg', q);
  P.foto = (...q) => { P.frei(...q); return P.jpg(0.92); };
  P.schuss = () => { GAME.shot(); return P.jpg(0.92); };
  // ---- a camera with a real lens ----
  // several pictures from all over the opening of a lens, all looking at the point that is sharp, put together in light (not in the picture's own curve): near and far things melt as in a film.
  // q: [x, y, z, a, b, c, fov]; scharf: metres to what is sharp; blende: metres of the opening (0.02 = a large one); n pictures; zug(i): the camera of the i-th (…of a moving one: motion blur)
  const HELL = new Float32Array(256).map((_, i) => (i / 255) ** 2.2), ZURUECK = new Uint8ClampedArray(4096).map((_, i) => Math.round(255 * (i / 4095) ** (1 / 2.2)));
  let K2 = null, SUM = null;
  P.linse = (q, scharf, blende, n = 8, zug = null, guete = 0.93) => {
    const L = P.leinwand(), B = L.width, H = L.height; if (!K2 || K2.canvas.width !== B || K2.canvas.height !== H) { const c = document.createElement('canvas'); c.width = B; c.height = H; K2 = c.getContext('2d', { willReadFrequently: true }); SUM = new Float32Array(B * H * 3); } SUM.fill(0);
    for (let i = 0; i < n; i++) {
      const z = zug ? zug((i + 0.5) / n - 0.5) : q, r = blende * Math.sqrt((i + 0.5) / n), w = i * 2.39996 + 0.6, d = [z[3] - z[0], z[4] - z[1], z[5] - z[2]], l = Math.hypot(...d), f = d.map(v => v / l), re = [f[1], -f[0], 0], m = Math.hypot(re[0], re[1]) || 1; re[0] /= m; re[1] /= m;
      const ho = [re[1] * f[2], -re[0] * f[2], re[0] * f[1] - re[1] * f[0]], u = Math.cos(w) * r, v = Math.sin(w) * r, o = [0, 1, 2].map(k => re[k] * u + ho[k] * v), F = [0, 1, 2].map(k => z[k] + f[k] * scharf), A = [0, 1, 2].map(k => z[k] + o[k]);
      P.frei(...A, ...F, z[6]); K2.drawImage(L, 0, 0); const D = K2.getImageData(0, 0, B, H).data; for (let j = 0, k = 0; k < SUM.length; j += 4, k += 3) { SUM[k] += HELL[D[j]]; SUM[k + 1] += HELL[D[j + 1]]; SUM[k + 2] += HELL[D[j + 2]]; }
    }
    const I = K2.createImageData(B, H), D = I.data, g = 4095 / n; for (let j = 0, k = 0; k < SUM.length; j += 4, k += 3) { D[j] = ZURUECK[(SUM[k] * g) | 0]; D[j + 1] = ZURUECK[(SUM[k + 1] * g) | 0]; D[j + 2] = ZURUECK[(SUM[k + 2] * g) | 0]; D[j + 3] = 255; }
    K2.putImageData(I, 0, 0); return K2.canvas.toDataURL('image/jpeg', guete);
  };
  // a whole garden by its name, as a click on its card lays it
  P.garten = async id => {
    if (P.liegt === id) return; const t = performance.now();
    if (id) { await ENTEIN.zeige(id); await P.warte(() => !GGIDEEN.laeuft && !ENTEIN.stand.wird && ENTEIN.stand.gezeigt === id && !(window.GB3D && GB3D.steigt()), 240); if (window.GBSTAUDE) GBSTAUDE.fertig(); P.step(12, 0.05); await P.raf(3); P.step(6, 0.05); }
    P.liegt = id; P.sag('Garten', id, GBAU.state.items.length, 'Dinge in', Math.round((performance.now() - t) / 1000), 's');
  };
  // the day of the year (month, day), the time stays
  P.tag = (m, d) => { DN.e0 = GGSONNE.nachher(m, d) - Math.floor(CLOCK.t / 1440); DN.update(true); };
  // something put up by itself, at once: its place, the way it looks, its options
  P.ding = async (typ, x, y, az, o = {}) => { const id = GBAU.add(typ, x, y, { az, genau: true, o }); await P.warte(() => GB3D.LIVE.get(id), 12); P.step(12, 0.05); await P.raf(2); P.step(6, 0.05); return id; };
  P.weg = id => { if (id) GBAU.remove(id); P.step(2, 0.05); };
  P.sommer = () => { try { GGSONNE.jahreszeit('sommer'); } catch (e) {} WETTER.preset('sonnig'); WETTER.snap(); P.step(4, 0.05); };
  P.oeffne = async (name, erst = 0) => {
    const s = S[name]; Object.assign(P, { name, N: P.zahl(name), n: -1, offen: null }); P.offen = (await s.f(P)) || {}; await P.licht(); await P.laden(); P.linie(false);
    for (let i = 0; i < erst; i++) P.takt(i); // (a later part of the scene: what happens until then happens unseen)
    P.sag('offen', name, erst); return P.N;
  };
  P.takt = i => { const L = P.offen; if (L.je) L.je(i, i / Math.max(1, P.N - 1)); P.step(L.schritte || 1, L.dt || 0.04); P.n = i; };
  // the n-th picture: offen = { kam(k) → [x, y, z, a, b, c, fov, metres to what is sharp], proben: pictures of the lens, blende: its opening in metres, je(i, k): before the i-th, dt }
  P.bild = (n, q = 0.94) => {
    const L = P.offen, k = n / Math.max(1, P.N - 1); while (P.n < n) P.takt(P.n + 1); if (L.vor) L.vor(n, k); if (L.stand) { const j = L.stand(n); if (j) return P.jahr(j).then(() => P.bild_(L, k, q)); }
    return P.bild_(L, k, q);
  };
  P.mal = 1; // (how many times as many pictures of the lens as the scene asks for: 1.5 for the last version)
  P.bild_ = (L, k, q) => {
    if ((L.proben || 1) < 2) { P.frei(...L.kam(k).slice(0, 7)); return P.jpg(q); }
    const K = L.kam(k); return P.linse(K, K[7] || 6, L.blende || 0.004, Math.round(L.proben * P.mal), s => L.kam(Math.max(0, Math.min(1, k + (s * 0.55) / P.N))), q);
  };
  // how far each point of the picture lies from (x, y), in metres: white is `weit` metres. The pictures of before and after are laid over each other with it: a garden unrolls over the lawn
  P.ferne = (q, x, y, weit) => {
    const M = (P.M_ = P.M_ || new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { m: { value: new THREE.Vector2() }, w: { value: 60 } },
      vertexShader: 'varying vec3 p; void main(){ vec4 q = vec4(position, 1.); #ifdef USE_INSTANCING\n q = instanceMatrix * q;\n #endif\n q = modelMatrix * q; p = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }'.replace(/#/g, '\n#'),
      fragmentShader: 'varying vec3 p; uniform vec2 m; uniform float w; void main(){ float d = clamp(distance(p.xz, m) / w, 0., 1.); gl_FragColor = vec4(d, d, d, 1.); }' }));
    M.uniforms.m.value.set(x, -y); M.uniforms.w.value = weit; const R = GAME.R, sc = GAME.scene, bg = sc.background, ov = sc.overrideMaterial, aus = [], n = GAME.cam.near;
    sc.traverse(o => { if (o.visible && (o.isPoints || o.isSprite || (o.isMesh && o.material && !Array.isArray(o.material) && (o.material.isShaderMaterial || o.material.side === THREE.BackSide) && !o.isInstancedMesh))) { o.visible = false; aus.push(o); } });
    P.stell(...q); sc.background = new THREE.Color(1, 1, 1); sc.overrideMaterial = M; const tm = R.toneMapping, cs = R.outputColorSpace; R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.setRenderTarget(null); R.render(sc, GAME.cam); const d = P.leinwand().toDataURL('image/png');
    sc.overrideMaterial = ov; sc.background = bg; R.toneMapping = tm; R.outputColorSpace = cs; for (const o of aus) o.visible = true; GAME.cam.near = n; GAME.cam.updateProjectionMatrix(); return d;
  };
  return P;
})();
