// The scenes of the short film „Wozu Pflöcke?“ (docs/planer/produktfilm.md), put into the open example garden `eben` after produkt.js by viz3/test/film_produkt.py.
// Falko, 1.1.2027, after his own test of the whole planner: whoever has never staked out a garden does not know what the pegs are for. So one sees it done, by somebody in the garden itself:
// the plan in the hand, two tapes from two corners of the house, a peg, the string, the garden in its true size on the lawn, the way too narrow for two, a peg moved, and the garden grows into
// its lines. House, lawn, people, hammer, beds, way and place are the planner's own; only tapes, pegs, string and the sheet are made here.
// Metres of the world: x east, y north, h over the ground. Every scene shows its second t as a whole (`zeige(t)`), picture by picture, so each machine draws its own part of it.
(() => {
  const P = PF, DT = 0.04, D2R = Math.PI / 180, { min, max, hypot, sin, cos, PI, atan2, round } = Math, V3 = THREE.Vector3;
  const z = (x, y, h = 0) => P.g(x, y) + h, mix = (a, b, k) => a + (b - a) * k, sanft = P.sanft, von = (t, a, b) => sanft((t - a) / (b - a));
  const welt = q => [q[0], q[1], z(q[0], q[1], q[2]), q[3], q[4], z(q[3], q[4], q[5]), q[6], q[7] || 6], fahrt = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

  // ---------------- the plan: two beds, the way between them from the terrace to a place to sit ----------------
  const A = [-6.25, 7.9], B = [4.25, 7.9]; // the corners of the house one measures from
  const Y0 = -2.6, Y1 = 3.9, ENG = -1.6, WEIT = -2.2, RECHTS = -1.0; // the beds from Y0 to Y1; the edge of the left one as on the plan, and after its pegs were moved; the edge of the right one
  const LINKS = x => [[x, Y0], [x, Y1], [-5.2, Y1], [-5.2, Y0]], RECHT = [[RECHTS, Y1], [RECHTS, Y0], [2.6, Y0], [2.6, Y1]], PLATZ = [[-4, -6.6], [0.8, -6.6], [0.8, Y0], [-4, Y0]];
  const weit = (p, q) => hypot(p[0] - q[0], p[1] - q[1]);
  P.PFLOCK = { A, B, ENG, WEIT, a: weit(A, [ENG, Y0]), b: weit(B, [ENG, Y0]) };
  const eck = L => { const X = L.map(p => p[0]), Y = L.map(p => p[1]), x = (min(...X) + max(...X)) / 2, y = (min(...Y) + max(...Y)) / 2, r = v => round(v * 1000) / 1000; return { x, y, o: { w: r(max(...X) - min(...X)), d: r(max(...Y) - min(...Y)), f: { p: L.map(p => [r(p[0] - x), r(p[1] - y), 1]), zu: true } } }; };
  // what is planned, as the planner's own things; x: where the left bed ends
  P.anlage = async (x, nur = false) => {
    const I = [], neu = async (typ, q, o) => I.push(await P.ding(typ, q.x, q.y, 90, { ...q.o, ...o }));
    await neu('beet-frei', eck(LINKS(x)), { pflanzung: 'stauden', rand: 'stahl' }); await neu('beet-frei', eck(RECHT), { pflanzung: 'stauden', rand: 'stahl' });
    await neu('platz-frei', eck(PLATZ), { belag: 'platten', rand: 'stein' });
    I.push(await P.ding('weg-frei', (x + RECHTS) / 2, (Y0 + 4.02) / 2, 90, { belag: 'kies', rand: 'weich', w: RECHTS - x + 0.6, d: 4.02 - Y0 + 0.6, f: { p: [[0, (4.02 - Y0) / 2], [0, -(4.02 - Y0) / 2]], b: round((RECHTS - x) * 100) / 100 } }));
    if (!nur) for (const [d, x, y, az, w, t, h] of P.STEHT) I.push(await P.ding('ding', x, y, az, { w, d: t, h, moebel: [{ d, x: 0, y: 0, az: 90 }] }));
    // (built stone by stone, plant by plant: until the last one is there)
    if (!nur) { let da = false; if (window.GBSTAUDE) GBSTAUDE.fertig().then(() => (da = true)); await P.warte(() => da && !GB3D.steigt(), 150); P.step(30, 0.05); await P.laden(); }
    P.step(8, 0.05); return I;
  };
  P.STEHT = [['tafel', -1.6, -4.8, 90, 2.4, 1.75, 1.1], ['olive', 0.35, -3.05, 0, 0.9, 0.9, 1.7], ['olive', -3.55, -3.05, 60, 0.9, 0.9, 1.7]];

  // ---------------- what is made here ----------------
  const alt = GAME.scene.getObjectByName('film-pflock'); if (alt) alt.removeFromParent();
  const G = new THREE.Group(); G.name = 'film-pflock'; GAME.scene.add(G);
  const stoff = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0, ...o });
  const HOLZ = stoff(0xc79a63), KAPPE = stoff(0xe0452c, { roughness: 0.55 }), SCHNUR = stoff(0xff5a2a, { roughness: 0.6, emissive: 0x5a1400 }), GELB = stoff(0xf1c21b, { roughness: 0.45 }), DUNKEL = stoff(0x26282a, { roughness: 0.6 });
  const ding = (geo, mat, zu = G) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.userData.noMerge = true; m.frustumCulled = false; zu.add(m); return m; };
  const gruppe = () => { const g = new THREE.Group(); G.add(g); return g; };
  // a peg of 42 cm, 38 mm square, its head painted; where it stands is where its head is, `hoch` over the ground
  const LANG = 0.42, DICK = 0.038, STEHT = 0.24, KNOTEN = 0.17;
  const geoS = new THREE.BoxGeometry(DICK, LANG - 0.1, DICK).translate(0, -(LANG - 0.1) / 2, 0), geoK = new THREE.BoxGeometry(DICK + 0.002, 0.045, DICK + 0.002).translate(0, -0.0215, 0), geoZ = new THREE.ConeGeometry(DICK * 0.707, 0.1, 4).rotateY(PI / 4).rotateX(PI).translate(0, -LANG + 0.05, 0);
  const pflock = () => {
    const g = gruppe(); ding(geoS, HOLZ, g); ding(geoZ, HOLZ, g); ding(geoK, KAPPE, g);
    g.setz = (x, y, hoch = STEHT, kx = 0, ky = 0) => { g.position.set(x, z(x, y, hoch), -y); g.rotation.set(-ky, 0.35, -kx); g.visible = true; return g; };
    g.liegt = (x, y, h, az) => { g.position.set(x, z(x, y, h), -y); g.quaternion.setFromUnitVectors(new V3(0, -1, 0), new V3(sin(az * D2R), 0, -cos(az * D2R))); g.visible = true; return g; };
    return g;
  };
  // the string: as thick as it is, but never thinner than the eye of the camera can see
  const geoL = new THREE.CylinderGeometry(1, 1, 1, 7, 1, true).rotateX(PI / 2); let AUGE = [0, -15, 6];
  const _a = new V3(), _b = new V3(), _d = new V3(), _z = new V3(0, 0, 1);
  const stange = (m, a, b, r) => { _a.set(a[0], a[2], -a[1]); _b.set(b[0], b[2], -b[1]); _d.subVectors(_b, _a); const l = _d.length(); m.visible = l > 1e-4; if (!m.visible) return; m.position.addVectors(_a, _b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(_z, _d.multiplyScalar(1 / l)); m.scale.set(r, r, l); };
  const duenn = (p, r, je) => max(r, je * hypot(p[0] - AUGE[0], p[1] - AUGE[1], p[2] - AUGE[2]));
  const schnur = () => {
    const M = [];
    return {
      // L: points [x, y, height of the world]; durch: how much each stretch hangs through
      leg(L, zu = false, durch = 0.012) {
        let n = 0; const Q = zu ? [...L, L[0]] : L;
        for (let i = 0; i + 1 < Q.length; i++) {
          const [a, b] = [Q[i], Q[i + 1]], s = max(1, Math.ceil(weit(a, b) / 0.8)), p = k => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k) - durch * 4 * k * (1 - k)];
          for (let j = 0; j < s; j++) { const u = p(j / s), v = p((j + 1) / s); stange(M[n] || (M[n] = ding(geoL, SCHNUR)), u, v, duenn(u, 0.0028, 0.00105)); n++; }
        }
        for (; n < M.length; n++) M[n].visible = false;
      },
      weg() { for (const m of M) m.visible = false; },
    };
  };
  // the tape: a ribbon with its centimetres, zero at the house; facing the camera where it is far away, flat on the grass where one looks down at it
  const skala = (() => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f4c512'; g.fillRect(0, 0, 2048, 64); g.fillStyle = '#16140e'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 100; i++) { const x = (i * 2048) / 100, l = i % 10 === 0 ? 64 : i % 5 === 0 ? 30 : 17; g.fillRect(x - 1, 0, 2.4, l); if (i && i % 10 === 0) g.fillText(i, x + 24, 38); }
    g.fillStyle = '#c21d12'; g.fillRect(0, 0, 5, 64); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  const BAND = stoff(0xffffff, { map: skala, emissiveMap: skala, emissive: 0xffffff, emissiveIntensity: 0.3, side: THREE.DoubleSide, roughness: 0.5 });
  const massband = () => {
    const N = 72, geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * 6), uv = new Float32Array((N + 1) * 4), nor = new Float32Array((N + 1) * 6).map((_, i) => (i % 3 === 1 ? 1 : 0)), ix = [];
    for (let i = 0; i < N; i++) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(ix); const m = ding(geo, BAND);
    // a: its zero, b: where it ends (height of the world); durch: how much it hangs through; flach: it lies, else it is seen from everywhere; tief: how low it may come
    m.leg = (a, b, { durch = 0.12, flach = false, tief = 0.035, breit = 0.0115 } = {}) => {
      const L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = weit(a, b) || 1, qx = -(b[1] - a[1]) / l, qy = (b[0] - a[0]) / l; let s = 0, war = null;
      for (let i = 0; i <= N; i++) {
        const k = i / N, x = mix(a[0], b[0], k), y = mix(a[1], b[1], k), h = max(mix(a[2], b[2], k) - durch * 4 * k * (1 - k), z(x, y, tief)); if (war) s += hypot(x - war[0], y - war[1], h - war[2]); war = [x, y, h];
        const br = duenn(war, breit, flach ? 0.0009 : 0.00095); let q = [qx * br, qy * br, 0];
        if (!flach) { _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); _a.set(AUGE[0] - x, AUGE[1] - y, AUGE[2] - h); _b.crossVectors(_d, _a).normalize().multiplyScalar(br); q = [_b.x, _b.y, _b.z]; }
        for (const [j, v] of [[0, -1], [1, 1]]) { const n = (2 * i + j) * 3; pos[n] = x + q[0] * v; pos[n + 1] = h + q[2] * v; pos[n + 2] = -(y + q[1] * v); uv[(2 * i + j) * 2] = s; uv[(2 * i + j) * 2 + 1] = j; }
      }
      geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = true; m.visible = true; return L;
    };
    return m;
  };
  // its reel: a disc with a handle below; where it is, is where the handle is held
  const rolle = () => {
    const g = gruppe(), q = gruppe(); g.add(q); ding(new THREE.CylinderGeometry(0.078, 0.078, 0.03, 30).rotateZ(PI / 2).translate(0, 0.145, 0), GELB, q); ding(new THREE.CylinderGeometry(0.034, 0.034, 0.037, 20).rotateZ(PI / 2).translate(0, 0.145, 0), DUNKEL, q); ding(new THREE.CylinderGeometry(0.0125, 0.0125, 0.15, 12).translate(0, -0.005, 0), DUNKEL, q);
    // upright in a hand at p, the disc along az
    g.hand = (p, az) => { g.position.set(p[0], p[2], -p[1]); g.rotation.set(0, -az * D2R, 0); q.rotation.set(0, 0, 0); g.visible = true; };
    // lying in the grass, the middle of the disc at (x, y)
    g.liegt = (x, y, az) => { const a = az * D2R, hx = x + 0.145 * cos(a), hy = y - 0.145 * sin(a); g.position.set(hx, z(x, y, 0.045), -hy); g.rotation.set(0, -a, 0); q.rotation.set(0, 0, PI / 2); g.visible = true; };
    return g;
  };
  // the sheet: the planner's own sheet for staking out (GGABSTECK), A3 upright
  const papier = new THREE.PlaneGeometry(0.297, 0.42, 14, 18), BLATT = stoff(0xffffff, { roughness: 0.95, side: THREE.FrontSide }), HINTEN = stoff(0xf6f4ee, { roughness: 0.95, side: THREE.BackSide, emissive: 0xf6f4ee, emissiveIntensity: 0.34 }); // (the light shines through it)
  { const p = papier.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.1485, y = p.getY(i) / 0.21; p.setZ(i, 0.017 * (1 - x * x) + 0.004 * sin(y * 2.2 + x) * (1 - x * x) - 0.012 * max(0, y) ** 2); } papier.computeVertexNormals(); }
  const blatt = () => {
    const g = gruppe(); ding(papier, BLATT, g); ding(papier, HINTEN, g);
    // m: its middle, az: the way the reader looks, neig: how steep it is held (degrees)
    g.halt = (m, az, neig) => { const f = [sin(az * D2R), cos(az * D2R)], s = sin(neig * D2R), c = cos(neig * D2R); g.position.set(m[0], m[2], -m[1]); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(cos(az * D2R), 0, sin(az * D2R)), new V3(f[0] * c, s, -f[1] * c), new V3(-f[0] * s, c, f[1] * s))); g.visible = true; };
    return g;
  };
  P.planblatt = async () => {
    if (BLATT.map) return;
    const I = await P.anlage(ENG, true), D = GGPAPIER.lies(), E = { Z: GGPAPIERREIN.sorten(D) }, S = GGABSTECK.plan(D, E), K = { m: 130, x0: -7.3, y0: -7.5, x1: 5.3, y1: 9.3 }, svg = GGABSTECK.zeichnung(D, S, K, { beispiel: false }); for (const i of I) P.weg(i); P.step(10, 0.05);
    P.sag('Plan', S.n, 'Pflöcke', P.PFLOCK.a.toFixed(2), P.PFLOCK.b.toFixed(2));
    const bild = new Image(); await new Promise((ok, no) => { bild.onload = ok; bild.onerror = no; bild.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg font-family="IBM Plex Sans, system-ui, sans-serif" ').replace(/style="width:([\d.]+)mm;height:([\d.]+)mm"/, (_, w, h) => `width="${w * 16}" height="${h * 16}"`)); });
    // (stronger than on paper: one sees it for two seconds, from a step away)
    const c = document.createElement('canvas'); c.width = 1485; c.height = 2100; const g = c.getContext('2d'), F = 'px "IBM Plex Sans", system-ui, sans-serif', w = 1305, q = w / (K.x1 - K.x0), X = x => 90 + (x - K.x0) * q, Y = y => 262 + (K.y1 - y) * q, weg = L => { g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.closePath(); }, wort = (t, x, y, gr, farbe, dreh = 0, fett = 600) => { g.save(); g.translate(X(x), Y(y)); g.rotate(dreh); g.font = fett + ' ' + gr + F; g.fillStyle = farbe; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); };
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1485, 2100); g.fillStyle = '#23241f'; g.font = '600 84' + F; g.fillText('Abstecken', 90, 150); g.font = '400 46' + F; g.fillStyle = '#5f635a'; g.fillText('Wo jeder Pflock hinkommt', 90, 216);
    const FL = [[LINKS(ENG), '#b5d695'], [RECHT, '#b5d695'], [PLATZ, '#e0cdb0'], [[[ENG, Y0], [RECHTS, Y0], [RECHTS, 4.02], [ENG, 4.02]], '#f0dfae']]; for (const [L, f] of FL) { weg(L); g.fillStyle = f; g.fill(); }
    g.globalCompositeOperation = 'multiply'; g.drawImage(bild, 90, 262, w, (w * bild.height) / bild.width); g.globalCompositeOperation = 'source-over'; weg([A, B, [B[0], K.y1], [A[0], K.y1]]); g.fillStyle = '#55594f'; g.fill(); wort('Haus', -1, 8.62, 74, '#fff');
    g.lineJoin = 'round'; for (const [L] of FL.slice(0, 3)) { weg(L); g.lineWidth = 8; g.strokeStyle = '#23241f'; g.stroke(); } wort('Beet', -3.4, -0.9, 84, '#33521b'); wort('Beet', 0.8, -0.9, 84, '#33521b'); wort('Terrasse', -1.6, -4.6, 84, '#5b452a');
    const Z = [ENG, Y0]; for (const [H, b, v] of [[A, 'A', P.PFLOCK.a], [B, 'B', P.PFLOCK.b]]) { g.beginPath(); g.moveTo(X(H[0]), Y(H[1])); g.lineTo(X(Z[0]), Y(Z[1])); g.lineWidth = 9; g.strokeStyle = '#d99a00'; g.stroke(); const mx = mix(H[0], Z[0], 0.45), my = mix(H[1], Z[1], 0.45), d = Math.atan2(Y(Z[1]) - Y(H[1]), X(Z[0]) - X(H[0])); g.save(); g.translate(X(mx), Y(my)); g.rotate(d > PI / 2 ? d - PI : d); g.font = '700 54' + F; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 18; g.strokeStyle = '#fff'; const t = v.toFixed(2).replace('.', ',') + ' m'; g.strokeText(t, 0, 0); g.fillStyle = '#8a5f00'; g.fillText(t, 0, 0); g.restore(); g.beginPath(); g.arc(X(H[0]), Y(H[1]), 34, 0, 7); g.fillStyle = '#23241f'; g.fill(); wort(b, ...H, 48, '#fff', 0, 700); }
    for (const p of [...LINKS(ENG), ...RECHT, ...PLATZ]) { g.beginPath(); g.arc(X(p[0]), Y(p[1]), 15, 0, 7); g.fillStyle = '#d8402a'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; BLATT.map = t; BLATT.needsUpdate = true; P.blattbild = c.toDataURL('image/jpeg', 0.8);
  };

  // ---------------- the people: two of the planner's helpers, nobody in particular ----------------
  const LEUTE = {};
  const mensch = async w => { if (!LEUTE[w]) { LEUTE[w] = GGSCHAU.wer(w); await P.warte(() => LEUTE[w].da() || LEUTE[w].fehler, 90); GGSCHAU.wer(w); LEUTE[w].spur = false; LEUTE[w].g.visible = true; LEUTE[w].g.traverse(o => { if (o.isMesh) o.castShadow = true; }); pflockgriff(LEUTE[w]); } LEUTE[w].g.visible = true; return LEUTE[w]; };
  // the mallet: of light wood, so that one sees it before a dark jacket (the planner's own is of black rubber); to the eye's camera only, as all tools (gg_werkzeug.js)
  const AUGEN = new THREE.Layers(); AUGEN.test = l => l === GAME.cam.layers; const KLOTZ = stoff(0xd9ad72);
  GGWERKZEUG.BAU.gummihammer = g => { const teil = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.layers = AUGEN; m.castShadow = m.receiveShadow = true; m.userData.noMerge = true; g.add(m); }; teil(new THREE.CylinderGeometry(0.046, 0.046, 0.135, 24).rotateX(PI / 2).translate(0, 0, -0.0675), KLOTZ); teil(new THREE.CylinderGeometry(0.0145, 0.0125, 0.34, 12).translate(0, -0.17, -0.0675), HOLZ); return { R: { p: [0, -0.27, -0.0675], t: [0, 1, 0], r: 0.0145, h: 'greif' } }; };
  // the grip for slabs and boards (gg_hand_griffe.js klopfen) for a peg: further away and more upright, a wider swing, the left hand on the knee
  const pflockgriff = F => {
    const g = z(0, -3); F.stelle(0, -3.5, g, 0); F.griff('klopfen', { an: [0, -3, g + 0.3], n: [0, -1], seite: 'oben', boden: g }, 0); F.takt(DT); const D = F._.K && F._.K.D; if (!D || D.pflock) return; D.pflock = true; const so = D.bewege, st = D.stand;
    D.hub = [[0, 0.75, 1], [0.0001, 0.75, 0], [0.2, 0.9, 1], [0.45, 0, 2], [0.56, 0.12, 0], [0.8, 0.9, 1], [1.05, 0, 2], [1.16, 0.12, 0], [1.4, 0.9, 1], [1.65, 0, 2], [1.8, 0.15, 0], [2.4, 0.3]];
    D.stand = function (K, Q) { st.call(this, K, Q); if (K.o.pflock) K.ab = 0.6; };
    D.bewege = function (K, t, H, Q) { so.call(this, K, t, H, Q); if (!K.o.pflock) return; H.pp *= 0.45; H.tp *= 0.55; const L = H.L, s = K.sk; L.w = 1; L.P.set(0.19 * s, 0.54 * s, 0.25 * s); L._f.set(-0.22, -0.3, 1).normalize(); L._fl.set(0, -1, 0.12).normalize(); L.f = L._f; L.fl = L._fl; L.h = 'flach'; L.r = -0.003; L.kneif = false; L.qw = null; };
  };
  // knocking a peg in: one grip from t = 0; the place goes down with its head
  const schlaegt = (F, x, y, hoch, n, t) => { const g = z(x, y), o = { an: [x, y, g + 0.27], n, seite: 'oben', boden: g, pflock: true }; F.griff('klopfen', o, t); const K = F._.K; if (K && K.o.pflock) K.o.an[2] = g + hoch; F.takt(DT); };
  // a sheet in both hands before the chest, the eyes on it or over it
  const liest = (F, Z, x, y, az, { vor = 0.34, h = 1.12, neig = 42, an = null, dreh = 0 } = {}) => {
    const a0 = az * D2R, a = (az + dreh) * D2R, f = [sin(a), cos(a)], r = [cos(a), -sin(a)], g = z(x, y), s = sin(neig * D2R), c = cos(neig * D2R), M = [x + sin(a0) * vor, y + cos(a0) * vor, g + h], u = [f[0] * c, f[1] * c, s], nrm = [-f[0] * s, -f[1] * s, c];
    Z.halt(M, az + dreh, neig); const ort = k => [0, 1, 2].map(i => M[i] + (r[i] || 0) * 0.1465 * k - u[i] * 0.11 - nrm[i] * 0.004);
    F.frei({ L: { p: ort(-1), art: 'brett', f: [r[0], r[1], 0], n: nrm, r: 0.001 }, R: { p: ort(1), art: 'brett', f: [-r[0], -r[1], 0], n: nrm, r: 0.001 }, an: an || M }); return M;
  };

  // ---------------- the scenes ----------------
  // f: async () → { zeige(t) the whole scene at the second t, kam(t), … }; `vor` seconds are played unseen before the first picture, so that everybody stands as he stands
  let OFFEN = null;
  const szene = (name, sek, f, o = {}) => P.szene(name, sek, async () => {
    for (const k of G.children) k.visible = false; for (const w in LEUTE) LEUTE[w].g.visible = false; P.sommer(); P.uhr(o.uhr || 600); P.linie(false);
    // (the box of the sun's shadow map follows what one looks at: as fine as it gets, over this garden; a peg's shadow is four centimetres wide)
    const W = GAME.P; W.tgt[0] = -1.5; W.tgt[1] = -3; W.r = 9; P.step(2, DT);
    const S = (OFFEN = await f()), kam = k => S.kam(k * sek); AUGE = kam(0).slice(0, 3); for (let t = -(S.vor ?? 1); t < -DT / 2; t += DT) { S.zeige(t, true); P.step(1, DT); }
    return Object.assign({ proben: 5, blende: 0.012 }, o, S.o || {}, { kam, je: (i, k) => { AUGE = kam(k).slice(0, 3); S.zeige(i * DT); P.schatten(); }, marken: S.marken ? k => S.marken(k * sek) : null });
  });
  P.schirm3 = (x, y, h) => { const v = new V3(x, h, -y).project(GAME.cam); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
  P.schatten = P.schatten || (() => { GAME.R.shadowMap.needsUpdate = true; GAME.scene.traverse(o => { if (o.isLight && o.shadow) o.shadow.needsUpdate = true; }); });
  // all pegs and strings as they stand; x: the edge of the left bed; ohne: the stretch of the right bed that is still open
  const ring = L => L.map(p => [p[0], p[1], z(p[0], p[1], KNOTEN)]);
  let FELD = null;
  const feld = () => FELD || (FELD = { P: Array.from({ length: 12 }, pflock), S: [schnur(), schnur(), schnur()] });
  const stecke = (x, { offen = null, nah = null, fern = null } = {}) => {
    const F = feld(), L = LINKS(x); if (nah) L[0] = nah; if (fern) L[1] = fern; const alle = [...L, ...RECHT, ...PLATZ];
    alle.forEach((p, i) => { if (!(nah && i === 0)) F.P[i].setz(p[0], p[1], STEHT + 0.018 * sin(i * 2.4), 0.03 * sin(i * 3.1), 0.03 * cos(i * 1.7)); });
    const R = ring(L); if (nah) R[0][2] = nah[2]; F.S[0].leg(R, true); F.S[2].leg(ring(PLATZ), true);
    if (offen) { const Q = ring(RECHT); F.S[1].leg([offen, Q[0], Q[3], Q[2], Q[1]]); } else F.S[1].leg(ring(RECHT), true);
  };

  // where things are in the picture, for what is laid over it afterwards (tools/film/produkt/pflock.py): the corners of a field as one stands before it
  const feldecken = L => { const X = L.map(p => p[0]), Y = L.map(p => p[1]), a = min(...X), b = max(...X), c = min(...Y), d = max(...Y); return [[a, d], [b, d], [b, c], [a, c]].map(([x, y]) => P.schirm3(x, y, z(x, y, 0.03))); };
  const auf = (x, y, h = 0.03) => P.schirm3(x, y, z(x, y, h));

  // 1: the plan in the hand, the pegs at her feet: what are they for?
  szene('p1', 3.0, async () => {
    const F = await mensch('helferin'), Z = blatt(), x = -0.6, y = -8.4, az = 24, H = Array.from({ length: 11 }, pflock), R = [rolle(), rolle()];
    const haufen = () => { H.forEach((p, i) => p.liegt(0.22 + 0.055 * (i % 5) + 0.02 * sin(i * 5), -7.45 + 0.02 * sin(i * 3.3), 0.035 + 0.036 * (i > 4 ? 1 : 0), 158 + 7 * sin(i * 2.1))); R[0].liegt(0.56, -7.86, 40); R[1].liegt(0.78, -7.62, 95); };
    return { zeige: t => { haufen(); const ab = von(t, 0.9, 1.45); F.stelle(x, y, z(x, y), az); liest(F, Z, x, y, az, { h: 1.13 - 0.05 * ab, neig: 44 - 8 * ab, an: ab > 0.02 ? [mix(x + 0.14, 0.42, ab), mix(y + 0.3, -7.5, ab), z(x, y, mix(1.1, 0.05, ab))] : null }); F.takt(DT); }, kam: t => welt(fahrt([1.6, -5.05, 1.02, -0.12, -8.15, 0.7, 36.5, 3.8], [1.32, -5.35, 1.0, -0.1, -8.15, 0.7, 35, 3.4], P.ruhig(t / 3, 0.3))) };
  }, { blende: 0.018, proben: 7 });

  // 2: over her shoulder: on the sheet everything fits; she lowers it: the lawn, empty
  szene('p2', 4.6, async () => {
    await P.planblatt(); const F = await mensch('helferin'), Z = blatt(), x = -0.9, y = -8.9, // (the head turns evenly: what goes from a to b is its place and the two angles of its look, not the point it looks at)
      wohin = q => { const d = [q[3] - q[0], q[4] - q[1], q[5] - q[2]]; return [atan2(d[0], d[1]), Math.asin(d[2] / hypot(...d))]; }, K = (a, b, k) => { const q = fahrt(a, b, k), [u, v] = [wohin(a), wohin(b)], w = mix(u[0], v[0], k), h = mix(u[1], v[1], k), l = (q[7] = 1 / mix(1 / a[7], 1 / b[7], k)); q[3] = q[0] + sin(w) * cos(h) * l; q[4] = q[1] + cos(w) * cos(h) * l; q[5] = q[2] + sin(h) * l; return q; };
    return { zeige: t => { const ab = von(t, 2.1, 3.0); F.stelle(x, y, z(x, y), 0); liest(F, Z, x, y, 0, { vor: 0.38 + 0.02 * ab, h: 1.2 - 0.34 * ab, neig: 48 - 34 * ab, dreh: -15 * (1 - ab), an: ab > 0.05 ? [-1.2, 1, z(x, y, mix(1.1, 0.9, ab))] : null }); F.takt(DT); },
      kam: t => { const k = von(t, 1.95, 3.2), h = 0.03 * P.ruhig(t / 2.2, 0.3); const q = K([-0.59, -9.0 + h, 1.84 - h, -0.875, -8.5, 1.175, 36, 0.87], [-0.45, -9.55, 1.68, -1.15, 0, 0.75, 46, 9], k); return welt(q); } };
  }, { blende: 0.01, proben: 10 });

  // 3: two tapes, two corners of the house; where they meet
  szene('p3', 4.0, async () => {
    const F = await mensch('helferin'), R = [rolle(), rolle()], M = [massband(), massband()], X = [-1.52, 2.55], E = [ENG, Y0 + 0.56], L = [0, 0], O = [[0, 0, 0], [0, 0, 0]];
    return { vor: 1.0, zeige: t => {
      const k = P.ruhig((t + 0.9) / 3.75, 0.14), x = mix(X[0], E[0], k), y = mix(X[1] + 0.9, E[1], k), g = z(x, y), zu = von(t, 2.5, 3.1), az = 180; t < 2.86 ? F.geh([x, y, g, az], DT) : F.stelle(x, y, g, az);
      // (right hand: the corner in the west; the hands come together where the tapes meet)
      const hand = s => [mix(x - 0.275 * s, E[0] - 0.05 * s, zu), mix(y - 0.3, Y0 + 0.02, zu), mix(g + 0.98, g + 0.86, zu)], r = hand(1), l = hand(-1);
      F.frei({ R: { p: r, art: 'greif', r: 0.0135 }, L: { p: l, art: 'greif', r: 0.0135 }, an: zu > 0.05 ? [E[0], Y0, g + 0.5] : [x + 0.4 * sin(t), y - 6, g + 1.2] }); F.takt(DT);
      [[r, A], [l, B]].forEach(([p, H], i) => { const d = atan2(H[0] - p[0], H[1] - p[1]) / D2R; R[i].hand(p, d); const a = d * D2R; L[i] = M[i].leg([H[0], H[1], z(H[0], H[1], 0.22)], [p[0] + sin(a) * 0.075, p[1] + cos(a) * 0.075, p[2] + 0.145], { durch: 0.34 + 0.02 * sin(t * 4) }); L[i] = mix(L[i], weit(H, [ENG, Y0]), zu); O[i] = [mix(H[0], p[0], 0.52), mix(H[1], p[1], 0.52), mix(z(...H, 0.22), p[2], 0.52) - 0.05]; });
    }, marken: () => ({ a: [...P.schirm3(...O[0]), L[0]], b: [...P.schirm3(...O[1]), L[1]], A: auf(...A, 0.22), B: auf(...B, 0.22) }),
      kam: t => welt(fahrt([-1.35, -9.3, 3.3, -1.15, 1.9, 0.75, 42, 11], [-1.85, -7.7, 3.35, -1.4, 0.3, 0.6, 42, 6.3], P.ruhig(t / 4, 0.25))) };
  }, { blende: 0.006, proben: 5 });

  // 4: there a peg goes in: three blows
  const TRIFFT = [0.45, 1.05, 1.65], RUHT = 0.3; // (the blows of the grip `klopfen`, seconds after it began; until then the mallet is held up)
  P.SCHLAG = { p4: TRIFFT.map(t => t + RUHT), p7b: TRIFFT.slice(0, 2) };
  const sinkt = (s, von_, je, n = 3) => von_ - TRIFFT.slice(0, n).reduce((v, b) => v + je * sanft((s - b) / 0.05), 0);
  szene('p4', 2.8, async () => {
    const F = await mensch('helferin'), Q = pflock(), R = [rolle(), rolle()], M = [massband(), massband()], n = [-0.985, -0.17], p = [ENG, Y0];
    return { vor: 1.2, zeige: t => {
      const s = t - RUHT, hoch = sinkt(s, 0.345, 0.033); Q.setz(...p, hoch); F.stelle(p[0] + n[0] * 0.6, p[1] + n[1] * 0.6, z(...p), atan2(-n[0], -n[1]) / D2R); schlaegt(F, ...p, hoch, n, s < 0 ? 0.0001 : min(s, 2.3));
      [A, B].forEach((H, i) => { const l = weit(H, p), u = [(p[0] - H[0]) / l, (p[1] - H[1]) / l], e = [p[0] + u[0] * 0.34, p[1] + u[1] * 0.34]; M[i].leg([H[0], H[1], z(H[0], H[1], 0.12)], [e[0], e[1], z(...e, 0.07 + 0.008 * i)], { durch: 0.3, tief: 0.07 + 0.008 * i, breit: 0.0125 }); R[i].liegt(e[0] - u[0] * 0.02, e[1] - u[1] * 0.02, atan2(u[0], u[1]) / D2R); });
    }, kam: t => welt(fahrt([0.62, -4.3, 0.98, -1.74, -2.5, 0.42, 35, 2.9], [0.4, -4.12, 0.92, -1.74, -2.5, 0.42, 34, 2.65], P.ruhig(t / 2.8, 0.3))), marken: () => { const o = (H, d) => { const l = weit(H, p); return [...auf(p[0] + ((H[0] - p[0]) / l) * d, p[1] + ((H[1] - p[1]) / l) * d, 0.09), l]; }; return { a: o(A, 1.6), b: o(B, 1.05) }; } };
  }, { blende: 0.016, proben: 7 });

  // 5: the string from peg to peg; from above the garden lies there as large as it will be
  const HOCH = [0.9, -13.9, 5.7, -1.35, -1.35, 0.2, 42, 13.5];
  szene('p5', 4.6, async () => {
    const F = await mensch('helferin'), x = RECHTS - 0.36, a = 2.4, b = Y0 + 0.42, S = 2.7;
    return { vor: 1.0, zeige: t => {
      // (she walks, ties it to the last peg, gets up again with empty hands)
      const k = P.ruhig((t + 0.9) / (S + 0.9), 0.12), y = mix(a, b, k), g = z(x, y), zu = von(t, S - 0.25, S + 0.35), auf_ = von(t, S + 0.6, S + 1.5), los = t > S + 1.55, hin = (p, q, k) => p.map((v, i) => mix(v, q[i], k)); t < S ? F.geh([x, y, g, 180], DT) : F.stelle(x, y, g, 180);
      const l = hin([mix(x + 0.26, RECHTS - 0.03, zu), mix(y - 0.3, Y0 + 0.06, zu), g + mix(0.84, KNOTEN + 0.03, zu)], [x + 0.25, y - 0.1, g + 0.84], auf_), q = hin([RECHTS - 0.07, Y0 + 0.03, g + KNOTEN - 0.02 + 0.3 * (1 - zu)], [x - 0.25, y - 0.1, g + 0.84], auf_), h = auf_ > 0 ? null : l;
      F.frei(los ? { L: null, R: null, an: [-1.2, -6, g + 0.6] } : { L: { p: l, art: 'greif', r: 0.006 }, R: zu > 0.1 ? { p: q, art: 'greif', r: 0.006 } : null, an: auf_ > 0.35 ? [-1.2, -6, g + 0.6] : zu > 0.1 ? [RECHTS, Y0, g + 0.2] : [x + 0.2, y - 4, g + 0.6] }); F.takt(DT); stecke(ENG, { offen: h });
    }, marken: () => ({ links: feldecken(LINKS(ENG)), rechts: feldecken(RECHT), platz: feldecken(PLATZ) }), kam: t => { const k = P.ruhig(min(1, t / 4.0), 0.34), q = fahrt([0.5, -7.4, 1.5, -1.25, 0.4, 0.75, 42, 7.5], HOCH, k); q[2] = mix(1.5, HOCH[2], k * k * (1.6 - 0.6 * k)); return welt(q); } };
  }, { blende: 0.004, proben: 4 });

  // 6: both come along the way: one of them walks in the bed
  const ZWEI = [-1.27, -1.95], paar = (F, y, t, an, v = 1, X = ZWEI) => F.forEach((q, i) => { const x = X[i], h = y - 0.08 * i, g = z(x, h); v ? q.geh([x, h, g, 180], DT) : q.stelle(x, h, g, 180); if (!v || an[i]) q.ruhe(an[i]); q.takt(DT); });
  szene('p6', 3.2, async () => {
    const F = [await mensch('helferin'), await mensch('helfer')], S = 2.1;
    return { vor: 1.0, zeige: t => { stecke(ENG); const y = mix(3.6, 0.15, P.ruhig((t + 1) / (S + 1), 0.16)), g = z(-1.6, 0); paar(F, y, t, t > S - 0.5 ? [[-1.75, y - 0.9, g + 0.1], [-1.62, y - 0.8, g + 0.15]] : [null, null], t < S ? 1 : 0); }, kam: t => welt(fahrt([-1.28, -5.7, 1.08, -1.52, 0.6, 0.66, 37, 6.2], [-1.32, -5.0, 1.06, -1.54, 0.4, 0.6, 37, 5.2], P.ruhig(t / 3.2, 0.3))), marken: () => ({ a: auf(ENG, Y0 + 0.75), b: auf(RECHTS, Y0 + 0.75), m: RECHTS - ENG }) };
  }, { blende: 0.008, proben: 5 });

  // 7: the peg out, two feet further, in again: the string comes along. Seen from the way itself
  szene('p7', 2.4, async () => {
    const F = await mensch('helferin'), f = feld(), x = -1.95, y = Y0 - 0.6; let px = ENG;
    return { vor: 1.0, zeige: t => {
      const hebt = von(t, 0.25, 0.6) * (1 - von(t, 1.2, 1.5)), g = z(x, Y0); px = mix(ENG, WEIT, von(t, 0.5, 1.3)); const hoch = (t < 0.6 ? STEHT : 0.3) + (t < 0.6 ? 0.3 : 0.24) * hebt;
      stecke(ENG, { nah: [px, Y0, g + hoch - 0.07] }); f.P[0].setz(px, Y0, hoch, 0.06 * hebt * sin(t * 5), 0); F.stelle(x, y, z(x, y), 4);
      F.frei({ R: { p: [px + 0.012, Y0 - 0.005, g + hoch - 0.05], art: 'greif', r: 0.019 }, L: { p: [px - 0.012, Y0 - 0.005, g + hoch - 0.14], art: 'greif', r: 0.019 }, an: [px, Y0, g + hoch] }); F.takt(DT);
    }, marken: () => ({ a: auf(px, Y0 + 0.45), b: auf(RECHTS, Y0 + 0.45), m: RECHTS - px }), kam: t => welt(fahrt([-1.25, -0.2, 1.36, -1.7, -2.62, 0.36, 43, 2.8], [-1.4, -0.35, 1.3, -1.82, -2.62, 0.36, 42, 2.6], P.ruhig(t / 2.4, 0.3))) };
  }, { blende: 0.012, proben: 6 });
  // … and knocked in where it stands now
  szene('p7b', 1.8, async () => {
    const F = await mensch('helferin'), f = feld(), n = [0.06, -0.998];
    return { vor: 1.0, zeige: t => { const hoch = sinkt(t, 0.3, 0.03, 2), g = z(WEIT, Y0); stecke(WEIT, { nah: [WEIT, Y0, g + hoch - 0.07] }); f.P[0].setz(WEIT, Y0, hoch); F.stelle(WEIT + n[0] * 0.6, Y0 + n[1] * 0.6, g, atan2(-n[0], -n[1]) / D2R); schlaegt(F, WEIT, Y0, hoch, n, t < 0 ? 0.0001 : min(t, 1.38)); }, kam: t => welt(fahrt([-0.7, -0.92, 1.0, -2.16, -2.75, 0.45, 39, 2.3], [-0.82, -1.06, 0.95, -2.17, -2.75, 0.45, 38.5, 2.15], P.ruhig(t / 1.8, 0.3))) };
  }, { blende: 0.014, proben: 7 });

  // 8: the garden grows into its lines; both walk down the way, side by side (a: as it was staked out, b: as it is built; laid over each other by how far everything lies from the house)
  for (const [s, uhr] of [['a', 600], ['b', 600], ['c', 1095]])
    szene('p8' + s, 5.6, async () => {
      const F = [await mensch('helferin'), await mensch('helfer')]; if (s !== 'a' && !P.steht8) P.steht8 = await P.anlage(WEIT);
      return { vor: 1.0, zeige: t => { if (s === 'a') stecke(WEIT); paar(F, mix(4.0, -2.2, P.ruhig((t + 1) / 6.8, 0.08)), t, [null, null], 1, [-1.29, -1.91]); }, marken: () => ({ a: auf(WEIT, Y0 - 0.3), b: auf(RECHTS, Y0 - 0.3), m: RECHTS - WEIT }), kam: t => welt(fahrt(HOCH, [0.1, -11.7, 3.6, -1.55, -1.2, 0.5, 40, 10.2], P.ruhig(t / 5.6, 0.3))) };
    }, { blende: 0.004, proben: 4, fern: s !== 'a' && [-1.6, 5.2, 60], uhr });
})();
