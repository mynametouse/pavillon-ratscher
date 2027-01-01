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
    if (!nur) for (const [d, x, y, az, w, t, h] of P.STEHT || []) I.push(await P.ding('ding', x, y, az, { w, d: t, h, moebel: [{ d, x: 0, y: 0, az: 90 }] }));
    if (window.GBSTAUDE) GBSTAUDE.fertig(); P.step(8, 0.05); return I;
  };
  P.STEHT = [['tafel', -1.6, -4.6, 90, 2.4, 1.75, 1.1]];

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
    for (let i = 0; i < 100; i++) { const x = (i * 2048) / 100, l = i % 10 === 0 ? 64 : i % 5 === 0 ? 30 : 17; g.fillRect(x - 1, 0, 2.4, l); if (i % 10) g.fillRect(x - 1, 64 - l * 0.5, 2, l * 0.5); else if (i) g.fillText(i, x + 24, 38); }
    g.fillStyle = '#c21d12'; g.fillRect(0, 0, 5, 64); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  const BAND = stoff(0xffffff, { map: skala, side: THREE.DoubleSide, roughness: 0.5 });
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
    g.liegt = (x, y, az) => { g.position.set(x, z(x, y, 0.045), -y); g.rotation.set(0, -az * D2R, 0); q.rotation.set(0, 0, PI / 2); g.visible = true; };
    return g;
  };
  // the sheet: the planner's own sheet for staking out (GGABSTECK), A3 upright
  const papier = new THREE.PlaneGeometry(0.297, 0.42, 14, 18), BLATT = stoff(0xffffff, { roughness: 0.95, side: THREE.FrontSide }), HINTEN = stoff(0xf3f1ea, { roughness: 0.95, side: THREE.BackSide });
  { const p = papier.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.1485, y = p.getY(i) / 0.21; p.setZ(i, -0.014 * (1 - x * x) + 0.006 * sin(y * 2.2 + x) - 0.012 * max(0, y) ** 2); } papier.computeVertexNormals(); }
  const blatt = () => {
    const g = gruppe(); ding(papier, BLATT, g); ding(papier, HINTEN, g);
    // m: its middle, az: the way the reader looks, neig: how steep it is held (degrees)
    g.halt = (m, az, neig) => { const f = [sin(az * D2R), cos(az * D2R)], s = sin(neig * D2R), c = cos(neig * D2R); g.position.set(m[0], m[2], -m[1]); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(cos(az * D2R), 0, sin(az * D2R)), new V3(f[0] * c, s, -f[1] * c), new V3(-f[0] * s, c, f[1] * s))); g.visible = true; };
    return g;
  };
  P.planblatt = async () => {
    if (BLATT.map) return;
    const I = await P.anlage(ENG, true), D = GGPAPIER.lies(), E = { Z: GGPAPIERREIN.sorten(D) }, S = GGABSTECK.plan(D, E), K = { m: 130, x0: -7.3, y0: -7.5, x1: 5.3, y1: 9.3 }, svg = GGABSTECK.zeichnung(D, S, K); for (const i of I) P.weg(i); P.step(10, 0.05);
    P.sag('Plan', S.n, 'Pflöcke', JSON.stringify(S.teile.flatMap(t => t.Z.flatMap(q => q.L.map(e => [e.id, e.x, e.y, e.a, e.b])))).slice(0, 900)); P.svg = svg;
    const bild = new Image(); await new Promise((ok, no) => { bild.onload = ok; bild.onerror = no; bild.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg font-family="IBM Plex Sans, system-ui, sans-serif" ').replace(/style="width:([\d.]+)mm;height:([\d.]+)mm"/, (_, w, h) => `width="${w * 16}" height="${h * 16}"`)); });
    const c = document.createElement('canvas'); c.width = 1485; c.height = 2100; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1485, 2100); g.fillStyle = '#23241f'; g.font = '600 74px "IBM Plex Sans", system-ui, sans-serif'; g.fillText('Abstecken', 90, 150); g.font = '400 42px "IBM Plex Sans", system-ui, sans-serif'; g.fillStyle = '#5f635a'; g.fillText('Wo jeder Pflock hinkommt', 90, 212);
    const w = 1305, h = (w * bild.height) / bild.width; g.drawImage(bild, 90, 262, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; BLATT.map = t; BLATT.needsUpdate = true; P.blattbild = c.toDataURL('image/png');
  };

  // ---------------- the people: two of the planner's helpers, nobody in particular ----------------
  const LEUTE = {};
  const mensch = async w => { if (!LEUTE[w]) { LEUTE[w] = GGSCHAU.wer(w); await P.warte(() => LEUTE[w].da() || LEUTE[w].fehler, 90); GGSCHAU.wer(w); LEUTE[w].spur = false; } LEUTE[w].g.visible = true; return LEUTE[w]; };
  // the left hand round the peg while the mallet knocks: the grip of slabs and boards lays it flat beside (gg_hand_griffe.js klopfen)
  const umfasst = F => {
    const K = F._.K, D = K && K.D; if (!D || D.pflock || !D.hub) return; D.pflock = true; const so = D.bewege, p = new V3(), f = new V3(-0.35, -0.1, 1).normalize(), t = new V3(0, 1, 0);
    D.bewege = function (K, t_, H, Q) { so.call(this, K, t_, H, Q); if (!K.o.pflock) return; const L = H.L; L.w = 1; L.P.copy(p.set(K.A.x, K.A.y - 0.115, K.A.z)); L.t.copy(t); L._f.copy(f); L.f = L._f; L.fl = null; L.h = 'greif'; L.r = 0.019; L.kneif = false; L.qw = null; };
  };
  // knocking a peg in: one grip from t = 0; the place goes down with its head
  const schlaegt = (F, x, y, hoch, n, t) => { const g = z(x, y), o = { an: [x, y, g + 0.27], n, seite: 'oben', boden: g, pflock: true }; F.griff('klopfen', o, t); const K = F._.K; if (K && K.o.pflock) K.o.an[2] = g + hoch; F.takt(DT); umfasst(F); };
  // a sheet in both hands before the chest, the eyes on it or over it
  const liest = (F, Z, x, y, az, { vor = 0.34, h = 1.12, neig = 42, an = null, dreh = 0 } = {}) => {
    const a = az * D2R, f = [sin(a), cos(a)], r = [cos(a), -sin(a)], g = z(x, y), s = sin(neig * D2R), c = cos(neig * D2R), M = [x + f[0] * vor, y + f[1] * vor, g + h], u = [f[0] * c, f[1] * c, s], nrm = [-f[0] * s, -f[1] * s, c];
    Z.halt(M, az, neig); const ort = k => [M[0] + r[0] * 0.146 * k - u[0] * 0.1, M[1] + r[1] * 0.146 * k - u[1] * 0.1, M[2] - u[2] * 0.1];
    F.frei({ L: { p: ort(-1), art: 'brett', f: [r[0], r[1], 0], n: nrm, r: 0.001 }, R: { p: ort(1), art: 'brett', f: [-r[0], -r[1], 0], n: nrm, r: 0.001 }, an: an || M }); return M;
  };

  // ---------------- the scenes ----------------
  // f: async () → { zeige(t) the whole scene at the second t, kam(t), … }; `vor` seconds are played unseen before the first picture, so that everybody stands as he stands
  let OFFEN = null;
  const szene = (name, sek, f, o = {}) => P.szene(name, sek, async () => {
    for (const k of G.children) k.visible = false; for (const w in LEUTE) LEUTE[w].g.visible = false; P.sommer(); P.uhr(o.uhr || 600); P.linie(false);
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

  // 1: the plan in the hand, the pegs at her feet: what are they for?
  szene('p1', 2.8, async () => {
    const F = await mensch('helferin'), Z = blatt(), x = -0.6, y = -8.4, az = 24, H = Array.from({ length: 11 }, pflock), R = [rolle(), rolle()];
    const haufen = t => { H.forEach((p, i) => p.liegt(0.36 + 0.055 * (i % 5) + 0.02 * sin(i * 5), -7.42 + 0.02 * sin(i * 3.3), 0.035 + 0.036 * (i % 5 === 4 ? 1 : i > 4 ? 1 : 0), 158 + 7 * sin(i * 2.1))); R[0].liegt(0.98, -7.72, 40); R[1].liegt(1.02, -7.47, 95); };
    return { zeige: t => { haufen(); const ab = von(t, 1.0, 1.55); F.stelle(x, y, z(x, y), az); liest(F, Z, x, y, az, { h: 1.13 - 0.05 * ab, neig: 44 - 8 * ab, an: ab > 0.02 ? [mix(x + 0.14, 0.5, ab), mix(y + 0.3, -7.6, ab), z(x, y, mix(1.1, 0.05, ab))] : null }); F.takt(DT); }, kam: t => welt(fahrt([1.75, -4.95, 1.05, -0.15, -8.2, 0.78, 38, 3.9], [1.5, -5.25, 1.02, -0.12, -8.2, 0.78, 37, 3.6], P.ruhig(t / 2.8, 0.3))) };
  }, { blende: 0.02, proben: 6 });

  // 2: over her shoulder: on the sheet everything fits; she lowers it: the lawn, empty
  szene('p2', 4.6, async () => {
    await P.planblatt(); const F = await mensch('helferin'), Z = blatt(), x = -0.9, y = -8.9, K = (a, b, k) => { const q = fahrt(a, b, k); q[7] = 1 / mix(1 / a[7], 1 / b[7], k); return q; };
    return { zeige: t => { const ab = von(t, 2.1, 3.1); F.stelle(x, y, z(x, y), 0); liest(F, Z, x, y, 0, { vor: 0.36 + 0.02 * ab, h: 1.2 - 0.34 * ab, neig: 50 - 34 * ab, an: ab > 0.05 ? [-1.2, 1, z(x, y, mix(1.1, 0.9, ab))] : null }); F.takt(DT); },
      kam: t => { const k = von(t, 1.9, 3.3); const q = K([-0.62, -9.24, 1.74, -0.86, -8.5, 1.2, 46, 0.82], [-0.5, -9.5, 1.66, -1.15, 0, 0.75, 46, 9], k); q[2] += 0.006 * sin(t * 1.3); return welt(q); } };
  }, { blende: 0.014, proben: 9 });

  // 3: two tapes, two corners of the house; where they meet
  szene('p3', 4.0, async () => {
    const F = await mensch('helferin'), R = [rolle(), rolle()], M = [massband(), massband()], X = [-1.52, 2.55], E = [-1.6, Y0 + 0.56]; let L = [0, 0];
    return { vor: 1.0, zeige: t => {
      const k = P.ruhig((t + 0.9) / 3.75, 0.14), x = mix(X[0], E[0], k), y = mix(X[1] + 0.9, E[1], k), g = z(x, y), zu = von(t, 2.55, 3.15), az = 180; t < 2.9 ? F.geh([x, y, g, az], DT) : F.stelle(x, y, g, az);
      // (right hand: the corner in the west; the hands come together where the tapes meet)
      const hand = s => [mix(x - 0.275 * s, E[0] - 0.05 * s, zu), mix(y - 0.3, Y0 + 0.02, zu), mix(g + 0.98, g + 0.86, zu)], r = hand(1), l = hand(-1);
      F.frei({ R: { p: r, art: 'greif', r: 0.0135 }, L: { p: l, art: 'greif', r: 0.0135 }, an: zu > 0.05 ? [E[0], Y0, g + 0.5] : [x + 0.4 * sin(t), y - 6, g + 1.2] }); F.takt(DT);
      [[r, A, 0], [l, B, 1]].forEach(([p, H, i]) => { const d = atan2(H[0] - p[0], H[1] - p[1]) / D2R; R[i].hand(p, d); const a = d * D2R; L[i] = M[i].leg([H[0], H[1], z(H[0], H[1], 0.22)], [p[0] + sin(a) * 0.075, p[1] + cos(a) * 0.075, p[2] + 0.145], { durch: 0.34 + 0.02 * sin(t * 4) }); });
    }, marken: t => { const g = z(-1.6, 0); return { a: [...P.schirm3(-4.1, 3.1, g + 0.5), L[0]], b: [...P.schirm3(1.5, 3.1, g + 0.5), L[1]] }; },
      kam: t => welt(fahrt([0.7, -8.2, 1.35, -1.35, 1.5, 1.05, 41, 9.5], [0.2, -7.3, 1.55, -1.45, 0, 0.8, 41, 5.2], P.ruhig(t / 4, 0.25))) };
  }, { blende: 0.006, proben: 5 });

  // 4: there a peg goes in: three blows
  const TRIFFT = [0.45, 1.05, 1.65]; // (the blows of the grip `klopfen`, seconds after it began)
  P.SCHLAG = { p4: TRIFFT.map(t => t + 0.45), p7: [2.1, 2.7] };
  szene('p4', 2.9, async () => {
    const F = await mensch('helferin'), Q = pflock(), R = [rolle(), rolle()], M = [massband(), massband()], n = [-0.985, -0.17], p = [ENG, Y0];
    return { vor: 1.2, zeige: t => {
      const s = t - 0.45, hoch = 0.33 - TRIFFT.reduce((v, b) => v + 0.03 * sanft((s - b) / 0.05), 0); Q.setz(...p, hoch); F.stelle(p[0] + n[0] * 0.54, p[1] + n[1] * 0.54, z(...p), atan2(-n[0], -n[1]) / D2R); schlaegt(F, ...p, hoch, n, s < 0 ? 0.0001 : min(s, 2.3));
      [A, B].forEach((H, i) => { const l = weit(H, p), u = [(p[0] - H[0]) / l, (p[1] - H[1]) / l], e = [p[0] + u[0] * 0.3, p[1] + u[1] * 0.3]; M[i].leg([H[0], H[1], z(H[0], H[1], 0.1)], [e[0], e[1], z(...e, 0.05 + 0.006 * i)], { durch: 0.3, flach: true, tief: 0.05 + 0.006 * i }); R[i].liegt(e[0] + u[0] * 0.07, e[1] + u[1] * 0.07, atan2(u[0], u[1]) / D2R); });
    }, kam: t => welt(fahrt([0.95, -4.55, 0.95, -1.72, -2.45, 0.42, 37, 3.3], [0.7, -4.35, 0.9, -1.72, -2.45, 0.42, 36, 3.0], P.ruhig(t / 2.9, 0.3))), marken: () => { const g = z(...p), o = k => { const H = k ? B : A, l = weit(H, p); return [...P.schirm3(p[0] + ((H[0] - p[0]) / l) * 1.1, p[1] + ((H[1] - p[1]) / l) * 1.1, g + 0.05), l]; }; return { a: o(0), b: o(1) }; } };
  }, { blende: 0.02, proben: 7 });

  // 5: the string from peg to peg; from above the garden lies there as large as it will be
  const HOCH = [1.6, -15.2, 6.0, -1.3, -1.8, 0.2, 40, 14.5];
  szene('p5', 4.6, async () => {
    const F = await mensch('helferin'), x = RECHTS - 0.36, a = 2.1, b = Y0 + 0.42, S = 3.3;
    return { vor: 1.0, zeige: t => {
      const k = P.ruhig((t + 0.9) / (S + 0.9), 0.12), y = mix(a + 1.2, b, k), g = z(x, y), zu = von(t, S - 0.25, S + 0.45); t < S ? F.geh([x, y, g, 180], DT) : F.stelle(x, y, g, 180);
      const h = [mix(x + 0.26, RECHTS - 0.03, zu), mix(y - 0.3, Y0 + 0.06, zu), g + mix(0.84, KNOTEN + 0.03, zu)]; F.frei({ L: { p: h, art: 'greif', r: 0.006 }, R: zu > 0.1 ? { p: [RECHTS - 0.07, Y0 + 0.03, g + KNOTEN - 0.02 + 0.3 * (1 - zu)], art: 'greif', r: 0.006 } : null, an: zu > 0.1 ? [RECHTS, Y0, g + 0.2] : [x + 0.2, y - 4, g + 0.6] }); F.takt(DT); stecke(ENG, { offen: h });
    }, kam: t => { const k = P.ruhig(t / 4.6, 0.34), q = fahrt([0.5, -7.4, 1.5, -1.25, 0.4, 0.75, 42, 7.5], HOCH, k); q[2] = mix(1.5, HOCH[2], k * k * (1.6 - 0.6 * k)); return welt(q); } };
  }, { blende: 0.004, proben: 4 });

  // 6: both come along the way: one of them walks in the bed
  const ZWEI = [-1.27, -1.95], paar = (F, y, t, an, v = 1) => F.forEach((q, i) => { const x = ZWEI[i], h = y - 0.08 * i, g = z(x, h); v ? q.geh([x, h, g, 180], DT) : q.stelle(x, h, g, 180); if (!v || an[i]) q.ruhe(an[i]); q.takt(DT); });
  szene('p6', 3.2, async () => {
    const F = [await mensch('helferin'), await mensch('helfer')], S = 2.3;
    return { vor: 1.0, zeige: t => { stecke(ENG); const y = mix(3.6, 0.1, P.ruhig((t + 1) / (S + 1), 0.16)), g = z(-1.6, 0); paar(F, y, t, t > S - 0.5 ? [[-1.75, y - 0.9, g + 0.1], [-1.62, y - 0.8, g + 0.15]] : [null, null], t < S ? 1 : 0); }, kam: t => welt(fahrt([-1.25, -5.9, 1.0, -1.55, 0.6, 0.78, 37, 6.4], [-1.3, -5.3, 0.95, -1.57, 0.4, 0.72, 36, 5.6], P.ruhig(t / 3.2, 0.3))), marken: () => { const g = z(-1.3, -2.2); return { a: P.schirm3(ENG, -2.0, g + 0.02), b: P.schirm3(RECHTS, -2.0, g + 0.02) }; } };
  }, { blende: 0.008, proben: 5 });

  // 7: the peg out, two feet further, in again: the string comes along
  szene('p7', 3.4, async () => {
    const F = await mensch('helferin'), f = feld(), x = -2.02, y = Y0 - 0.56, S = 1.65;
    return { vor: 1.0, zeige: t => {
      const auf = von(t, 0.25, 0.65) * (1 - von(t, 1.15, 1.45)), q = von(t, 0.5, 1.3), px = mix(ENG, WEIT, q), s = t - S, hoch = t < 0.7 ? STEHT + 0.3 * auf : 0.3 + 0.24 * auf - 0.03 * (sanft((s - 0.45) / 0.05) + sanft((s - 1.05) / 0.05)), g = z(px, Y0);
      stecke(ENG, { nah: [px, Y0, g + hoch - 0.07], fern: [mix(ENG, WEIT, von(t, 0.9, 2.2)), Y1] }); f.P[0].setz(px, Y0, hoch, 0.05 * auf, 0);
      if (t < S) { F.stelle(x, y, z(x, y), 4); F.frei({ R: { p: [px + 0.012, Y0 - 0.005, g + hoch - 0.05], art: 'greif', r: 0.019 }, L: { p: [px - 0.012, Y0 - 0.005, g + hoch - 0.15], art: 'greif', r: 0.019 }, an: [px, Y0, g + hoch] }); F.takt(DT); }
      else { const l = weit([x, y], [WEIT, Y0]), n = [(x - WEIT) / l, (y - Y0) / l]; F.stelle(WEIT + n[0] * 0.54, Y0 + n[1] * 0.54, z(x, y), atan2(-n[0], -n[1]) / D2R); schlaegt(F, WEIT, Y0, hoch, n, min(s, 1.5)); }
    }, kam: t => welt(fahrt([0.75, -5.6, 1.2, -1.85, -2.35, 0.34, 37, 4.0], [0.5, -5.5, 1.3, -1.8, -2.1, 0.3, 38, 4.0], P.ruhig(t / 3.4, 0.3))) };
  }, { blende: 0.014, proben: 6 });

  // 8: the garden grows into its lines; both walk down the way, side by side (a: as it was staked out, b: as it is built; laid over each other by how far everything lies from the house)
  for (const s of ['a', 'b'])
    szene('p8' + s, 5.4, async () => {
      const F = [await mensch('helferin'), await mensch('helfer')]; if (s === 'b' && !P.liegt8) P.liegt8 = await P.anlage(WEIT);
      return { vor: 1.0, zeige: t => { if (s === 'a') stecke(WEIT); paar(F, mix(4.0, -2.1, P.ruhig((t + 1) / 6.6, 0.08)), t, [null, null]); }, kam: t => welt(fahrt(HOCH, [0.5, -12.6, 4.1, -1.5, -1.3, 0.45, 40, 11.5], P.ruhig(t / 5.4, 0.3))) };
    }, { blende: 0.004, proben: 4, fern: s === 'b' });
})();
