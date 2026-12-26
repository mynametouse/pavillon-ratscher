// The pictures of the three longer films – planning the garden, the workshop, enjoying it –, drawn by the planner itself (docs/features/natur-filme.md).
// Falko, 26.12.2026, 3:39: „Ein ausführlicher Intro Film je Bereich gerne auch mit diversen Details wäre super!“
// These files are put into the open page: by viz3/test/film_lang.py (GitHub's machines, no graphics card: every second or third picture, the ones between
// are worked out from the movement, tools/film/zwischen.py) or in a real browser with a graphics card (every picture, tools/film/szenen/film.js).
//   FILM.szene('g_duft', 5.6, 3, async F => …)    a scene: its name, its seconds, every which picture is drawn without a graphics card, and what makes it:
//     it gets the garden ready and returns { je(n, first): before picture n, kam(n): a camera of its own [x, y, z, a, b, c, fov, near], lauf: true – it has to
//     be stepped from its beginning (people, animals, water, hands), dt: seconds a picture, davor: steps before the first one }
//   await FILM.oeffne('g_duft'); await FILM.bild(30)    → the picture of the 30th twenty-fifth of a second as a JPEG
// Places are metres of the garden drawing: x to the right, y up, the garage at 0–4 / 0–4 (F.W → the world).
window.FILM = (() => {
  const S = {}, F = { S, k: 0, q: null, stand: null, offen: null, n: -1, T0: performance.now() };
  F.szene = (name, sek, takt, f) => (S[name] = { name, sek, takt, f });
  F.n25 = name => Math.round(S[name].sek * 25);
  F.sag = (...a) => console.log('FILM', ...a, Math.round((performance.now() - F.T0) / 1000) + ' s');
  // ---- time ----
  F.step = (n = 1, dt = 0.04) => { for (let i = 0; i < n; i++) GAME.step(dt); };
  F.schlaf = ms => new Promise(r => setTimeout(r, ms));
  F.raf = async (n = 1) => { for (let i = 0; i < n; i++) await Promise.race([new Promise(r => requestAnimationFrame(() => r())), F.schlaf(120)]); };
  F.warte = async (was, sek = 240, dt = 0.05) => {
    const t0 = performance.now();
    while (performance.now() - t0 < sek * 1000) { if (was()) return true; F.step(3, dt); await F.raf(); await F.schlaf(60); }
    F.sag('note', String(was).slice(0, 90), 'not in', sek, 's'); return false;
  };
  // the light of the hour is worked out over some pictures: until it is there
  F.licht = async () => { for (let i = 0; i < 90; i++) { F.step(1, 0.05); if (!window.DN || !DN.active || DN.ready()) break; await F.schlaf(200); } if (window.DN && DN.active) DN.update(true); F.step(1, 0.05); };
  // pictures of plants and things come over the net: drawn once so that they are asked for, then until nothing new comes any more
  F.laden = async () => { for (let i = 0, war = -1, n = 0; i < 40 && n < 2; i++) { GAME.shot(); await F.schlaf(450); const da = performance.getEntriesByType('resource').length; n = da === war ? n + 1 : 0; war = da; F.step(2, 1e-4); } }; // (hardly any time passes meanwhile)
  F.uhr = min => { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + min; if (F.q) F.q.min = min; DN.update(true); };
  F.taste = (k, code) => { for (const art of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(art, { key: k, code: code || 'Key' + k.toUpperCase(), bubbles: true })); };
  // ---- places ----
  F.g = (x, y) => KERN.ground(x, y) || 0;
  F.W = a => { const [X, Y] = LAGE.nach(a[0], a[1]); return [X, Y, F.g(X, Y) + a[2]]; };
  // begins and ends softly; an even pace between
  F.sanft = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  F.ruhig = k => { k = Math.max(0, Math.min(1, k)); const r = 0.18, v = 1 / (1 - r); return k < r ? (v * k * k) / (2 * r) : k > 1 - r ? 1 - (v * (1 - k) * (1 - k)) / (2 * r) : v * (k - r / 2); };
  F.bahn = (P, k) => {
    const n = P.length - 1, f = Math.min(n - 1e-6, Math.max(0, k * n)), i = Math.floor(f), t = f - i, g = j => P[Math.max(0, Math.min(n, j))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    return b.map((v, q) => 0.5 * (2 * v + (c[q] - a[q]) * t + (2 * a[q] - 5 * v + 4 * c[q] - d[q]) * t * t + (3 * v - a[q] - 3 * c[q] + d[q]) * t * t * t));
  };
  // points of a building's own frame (its front is +y, z over its floor) → the world
  F.haus = (id, ...A) => { const L = GB3D.LIVE.get(id); return A.map(a => { const p = GB3D.toSite(L.r, a[0], a[1]); return [p[0], p[1], L.gz + a[2]]; }); };
  // before a thing at t [x, y, height over its ground], world: from `von` metres away to `bis`, seen from the compass direction az, the eyes h over the ground, sliding `quer` metres
  F.heran = (t, az, von, bis, h, quer = 0, fov = [50, 48]) => {
    const a = (az * Math.PI) / 180, z = F.g(t[0], t[1]) + t[2], P = (d, s) => { const x = t[0] + Math.sin(a) * d + Math.cos(a) * s, y = t[1] + Math.cos(a) * d - Math.sin(a) * s; return [x, y, F.g(x, y) + h]; };
    return { welt: true, p: [P(von, -quer / 2), P(bis, quer / 2)], b: [[t[0], t[1], z], [t[0], t[1], z]], fov };
  };
  // ---- the camera of the guided tour (gg/gg_rundgang.js) flies ours: { p, b: the way and what is looked at, fov: [from, to], min: minute of the day, tag, wetter, gang } ----
  F.stelle = q => {
    if (!GGRUNDGANG.an) GGRUNDGANG.start();
    const T = GGRUNDGANG.S, P = q.welt ? q.p : q.p.map(F.W), B = q.welt ? q.b : q.b.map(F.W), fv = q.fov || [50, 50];
    F.q = Object.assign({ art: 'oben', name: '', t: 1e6, min: 900, kam: () => {
      const k = q.gang === 'gleich' ? F.k : F[q.gang || 'ruhig'](F.k), p = F.bahn(P, k); if (q.schritt) p[2] += 0.016 * Math.sin((F.k * F.N * 1.85 * 2 * Math.PI) / 25); // (somebody walks)
      return { p, b: F.bahn(B, k), fov: fv[0] + (fv[1] - fv[0]) * k }; } }, q);
    T.schluss = T.pause = false; T.film = [F.q]; T.i = -1; GGRUNDGANG.weiter(1); T.halt = false;
  };
  F.flug = async (q, o = {}) => { F.stelle(q); F.k = F.erst / Math.max(1, F.N - 1); F.step(o.davor || 30, 0.05); await F.licht(); await F.raf(2); F.step(6, 0.05); return Object.assign({ flug: true }, o); };
  F.tourAus = () => { if (GGRUNDGANG.an) { GGRUNDGANG.ende(false); F.step(4, 0.05); } F.q = null; };
  // where a finished garden wants to be seen from: some slow steps forward, turned by `dreh` degrees
  F.platz = (i = 0, q = {}) => {
    const p = GGFERTIG.platz(i), a = ((p.yaw + (q.dreh || 0)) * Math.PI) / 180, h = 9 * Math.tan(((q.tief ?? -6) * Math.PI) / 180), s = Math.sin(a), c = Math.cos(a), z = (d, w) => [p.x + s * d + c * w, p.y + c * d - s * w],
      w = q.weg || [-1, 0.7], r = q.quer || 0, A = z(w[0], -r / 2), B = z(w[1], r / 2), Z = [...z(9, 0), F.g(...A) + 1.62 + h];
    return Object.assign({ welt: true, p: [[...A, F.g(...A) + 1.62], [...B, F.g(...B) + 1.62]], b: [Z, Z], fov: [58, 56], gang: 'gleich' }, q);
  };
  // ---- which garden, which time of the year ----
  F.sommer = () => { GGSONNE.jahreszeit('sommer'); WETTER.preset('sonnig'); WETTER.snap(); F.step(4, 0.05); };
  F.tag = (m, d, min, wetter = 'sonnig') => { DN.e0 = GGSONNE.nachher(m, d) - Math.floor(CLOCK.t / 1440); if (WETTER.S.preset !== wetter) { WETTER.preset(wetter); WETTER.snap(); } F.uhr(min); };
  // today's garden (null) or one of the finished ones; je(F): what is changed in it once it stands (each its own garden: it begins from the empty one)
  F.garten = async (id, je = null) => {
    const k = (id || 'heute') + (je ? ':' + je.name : ''); if (F.stand === k) return;
    F.tourAus(); if (window.GGGENUSS && GGGENUSS.an) { GGGENUSS.ende(); await F.warte(() => !GGANSICHT.fliegt, 20); } if (window.GGSCHAU && GGSCHAU.an) { GGSCHAU.ende(); F.step(20, 0.05); }
    if (window.GGWB && GGWB.S.an) { GGWB.zu(); F.step(30, 0.05); await F.raf(3); F.step(20, 0.05); await F.licht(); }
    if (GBAU.state.entw.cur !== 'A') { GBAU.draft('A'); F.step(6, 0.05); }
    if (GPLAN.state.age) GPLAN.setAge(0);
    for (const it of GBAU.state.items.slice()) GBAU.remove(it.id);
    if (id) {
      GG.bibliothek.zeige('ideen'); await F.warte(() => GPLAN.ready, 90);
      let f = null; GGFERTIG.zeige(id).then(r => (f = r || {}), e => (f = { err: String(e) })); await F.warte(() => f && !GGFERTIG.stand.laeuft, 240); if (f && f.err) F.sag('Garten', id, f.err);
      F.step(16, 0.05); await F.raf(3); F.step(10, 0.05);
    }
    F.stand = k; if (je) { await je(F); F.step(8, 0.05); }
    // (the bunches of blossoms whole to the graphics card, not only a part of them)
    GAME.scene.traverse(o => { if (o.name === 'gplan: Blüten') { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.needsUpdate = true; } });
    F.sag('Garten', k);
  };
  F.abend = an => { GGFERTIG.abend(an); if (an && window.GGABEND) GGABEND.sofort(); };
  // ---- on foot ----
  // stands d metres before a point p of the world [x, y, z], the eyes on it (dreh: looking so many degrees past it), on the side to which the front of the thing L looks if one can stand there
  F.stell = (p, d, dreh = 0, L = null) => {
    const P = GAME.P, steht = GGANSICHT.steht(), f = L ? ((((((L.it.az - 90) % 360) + 360) % 360) * Math.PI) / 180) : 0; let b = null;
    for (let k = 0; k < 24 && !b; k++) { const a = f + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 12, x = p[0] + Math.sin(a) * d, y = p[1] + Math.cos(a) * d; if (steht(x, y)) b = [x, y]; }
    if (!b) return null;
    Object.assign(P, { x: b[0], y: b[1], feet: F.g(b[0], b[1]), vz: 0, air: false }); P.yaw = P.body = (Math.atan2(p[0] - b[0], p[1] - b[1]) * 180) / Math.PI + dreh; P.pitch = ((-Math.atan2(1.6 - (p[2] - P.feet), d) * 180) / Math.PI) * 0.85; return b;
  };
  // … before the use of thing id whose words fit re („Hinsetzen“, „Laterne“ …)
  F.vor = (id, re, d = 1.5, dreh = 0) => {
    const P = GAME.P, R = new RegExp(re), L = GB3D.LIVE.get(id), m0 = [P.x, P.y, P.feet]; P.x = L.it.x; P.y = L.it.y; const eigen = GGGENTUN.nah().filter(e => e.X.L === L); [P.x, P.y, P.feet] = m0;
    const a = GGNUTZEN.acts(id).map(k => KERN.acts().find(q => q.id === k)).filter(Boolean).concat(eigen).find(q => { const p = q.pos(); if (!p) return false; const m = [P.x, P.y, P.feet]; P.x = p[0]; P.y = p[1]; P.feet = F.g(p[0], p[1]); const l = q.label(); [P.x, P.y, P.feet] = m; return l && R.test(l); });
    return a ? F.stell(a.pos(), d, dreh, L) : null;
  };
  F.geh = (x, y, tx, ty, pitch = -12) => { const P = GAME.P; Object.assign(P, { x, y, feet: F.g(x, y), pitch }); P.yaw = P.body = (Math.atan2(tx - x, ty - y) * 180) / Math.PI; };
  // „Genießen“ is on: the hands are empty, nothing of the workplace is about (gg/gg_geniessen.js)
  F.fuss = async (x = GAME.P.x, y = GAME.P.y, yaw = 0) => { F.tourAus(); if (GAME.P.mode !== 'walk') { GG.ansicht('fuss', { x, y, yaw, fokus: null, sofort: true }); await F.warte(() => GAME.P.mode === 'walk' && !GGANSICHT.fliegt, 30); } GAME.setView3(false); };
  F.genuss = async () => { await F.fuss(...LAGE.nach(-4, -6)); if (!GGGENUSS.an) { GGGENUSS.start(); F.step(4, 0.05); await F.warte(() => GGGENUSS.an && !GGANSICHT.fliegt, 30); F.step(6, 0.05); } GAME.setView3(false); };
  // looks from where he stands straight at the nearest thing to do whose words are like re („Genießen“ asks for that before E does anything)
  F.blickt = re => {
    const P = GAME.P, R = new RegExp(re); let b = null;
    for (const a of KERN.acts()) { let p, l; try { p = a.pos(); l = p && a.label(); } catch (e) { continue; } if (!p || !l || !R.test(l)) continue; const d = Math.hypot(p[0] - P.x, p[1] - P.y); if (d < 3 && (!b || d < b.d)) b = { d, p, l }; }
    if (!b) return null; P.yaw = P.body = (Math.atan2(b.p[0] - P.x, b.p[1] - P.y) * 180) / Math.PI; P.pitch = (Math.atan2(b.p[2] - P.feet - 1.62, Math.max(0.2, b.d)) * 180) / Math.PI; return b;
  };
  // E, as one presses it: what one stands before is only known once it has been drawn
  F.druecke = async re => { if (re && !F.blickt(re)) F.sag('note: nothing to do like', re); F.step(2, 0.05); GAME.shot(); F.step(4, 0.05); F.taste('e'); F.step(6, 0.05); await F.raf(2); };
  F.typ = t => { const i = GBAU.state.items.find(q => q.typ === t || ((q.o && q.o.moebel) || []).some(m => m.d === t)); return i ? i.id : 0; };
  // does something planned stand between two points of the world [x, y, z]? (houses, things, beds and plants near by)
  F.verdeckt = (a, b, vor = 0.12) => {
    const A = new THREE.Vector3(a[0], a[2], -a[1]), D = new THREE.Vector3(b[0], b[2], -b[1]).sub(A), l = D.length(), q = new THREE.Raycaster(A, D.normalize(), 0.02, l - vor); q.camera = GAME.cam;
    const L = [...GB3D.LIVE.values()].filter(e => e.group && e.group.visible && Math.hypot(e.it.x - b[0], e.it.y - b[1]) < 9).map(e => e.group); if (window.GP3D && GP3D.group && GP3D.group.visible) L.push(GP3D.group); return q.intersectObjects(L, true).length > 0;
  };
  // ---- one picture ----
  // the camera set by hand at (x, y, z) looking at (a, b, c), metres of the world: grass, flowers and insects are listed anew for it
  const frei = (x, y, z, a, b, c, fov, nah = 0.1) => {
    const k = GAME.cam, v = k.near; k.near = nah; k.fov = fov; k.updateProjectionMatrix(); k.position.set(x, z, -y); k.up.set(0, 1, 0); k.lookAt(a, c, -b); k.updateMatrixWorld(true);
    if (window.VEG) VEG.update(k.position); if (window.BWHALM) BWHALM.update(true, 0.016); if (window.INSEKTEN && INSEKTEN.debug) INSEKTEN.debug.zeichne();
    GAME.RENDER.composer.render(); k.near = v; k.updateProjectionMatrix();
  };
  F.leinwand = () => document.querySelector('#stage canvas');
  F.oeffne = async (name, erst = 0) => { const s = S[name]; Object.assign(F, { name, N: F.n25(name), erst, n: -1, offen: null }); F.offen = (await s.f(F)) || {}; await F.laden(); if (F.offen.dann) await F.offen.dann(); if (F.offen.davor && !F.offen.flug) F.step(F.offen.davor, 0.05); return F.N; };
  F.zeichne = n => {
    const L = F.offen, von = F.n;
    if (L.flug) { F.k = n / Math.max(1, F.N - 1); if (L.je) L.je(n, von < 0); F.step(von < 0 ? 1 : Math.max(1, Math.min(3, n - von)), 0.04); }
    else for (let i = von + 1; i <= n; i++) { if (L.je) L.je(i, i === 0); F.step(L.schritte || 1, L.dt || 0.04); }
    F.n = n; if (L.vor) L.vor(n); const K = L.kam && L.kam(n); if (K) frei(...K); else GAME.shot();
  };
  F.bild = (n, q = 0.93) => { F.zeichne(n); return F.leinwand().toDataURL('image/jpeg', q); };
  return F;
})();
