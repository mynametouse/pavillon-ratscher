// The scenes of the product film (produkt.js; docs/planer/produktfilm.md). The place is a museum's garden in Murnau; metres of the world, heights over the ground there.
(() => {
  const P = PF, HELD = [27, 3, 9.5, 0, -1.5, 1.2, 44];
  // heights over the ground → heights of the world
  const welt = q => [q[0], q[1], P.g(q[0], q[1]) + q[2], q[3], q[4], P.g(q[3], q[4]) + q[5], q[6], q[7] || 6];
  // a camera beside a place { x, y, yaw } where one stands well: d metres before it, w right of it, h over the ground, looking at a point zd, zw, zh of the same kind
  const am = (p, [d, w, h, zd, zw, zh, fov, scharf]) => welt([...P.vor(p, d, w), h, ...P.vor(p, zd, zw), zh, fov, scharf]);
  P.HELD = () => welt(HELD);
  P.schatten = () => { GAME.R.shadowMap.needsUpdate = true; GAME.scene.traverse(o => { if (o.isLight && o.shadow) o.shadow.needsUpdate = true; }); };
  const fahrt = (name, sek, f, o = {}) => P.szene(name, sek, async () => { const L = await f(P); return Object.assign({ kam: k => P.bahn(L, (o.gang || P.ruhig)(k)), proben: 6, blende: 0.018 }, o); });
  const platz = i => GGFERTIG.platz(i);
  const steht = async (id, min) => { await P.garten(id); GGFERTIG.abend(false); P.sommer(); P.uhr(min); };
  const linear = k => k, geh = k => 0.5 * k + 0.5 * P.ruhig(k);

  // ---- the opening: a garden in the low sun ----
  fahrt('a1', 4.8, async () => { await steht('naturgarten', 1236); const p = platz(0); return [am(p, [-0.35, -0.8, 1.0, 7, 0.2, 1.15, 46, 1.9]), am(p, [0.05, 0.1, 0.98, 7, -0.1, 1.2, 43, 3.2]), am(p, [0.5, 0.9, 0.95, 7, -0.4, 1.3, 40, 5.4])]; }, { proben: 10, blende: 0.02, gang: geh });
  fahrt('a2', 4.2, async () => { await steht('naturgarten', 1236); const p = platz(1); return [am(p, [0.2, 0, 1.5, 8, -0.4, 0.9, 55, 4]), am(p, [1.8, -0.1, 1.42, 8.5, -0.5, 0.85, 53, 4.5]), am(p, [3.4, -0.4, 1.32, 9, -0.6, 0.8, 51, 4.2])]; }, { proben: 8, blende: 0.018, gang: geh });
  // ---- from straight above, as the map shows it, down before the house ----
  P.szene('d', 9, async () => {
    P.sommer(); P.uhr(600); const h = 87.4, L = [[0, -0.6, h, 0, 0, 0, 45], [0.5, -6, h * 0.92, 0, 0.3, 0, 45], [16, -14, 48, 0, 0, 1, 45], [31, -6, 21, 0, -0.8, 1.2, 44.5], HELD].map(q => (q[2] > 40 ? [q[0], q[1], q[2], q[3], q[4], q[5], q[6], 60] : welt(q)));
    const H = GAME.scene.getObjectByName('heute:haus1');
    return { proben: 2, blende: 0.001, kam: k => P.bahn(L, P.ruhig(Math.max(0, (k - 0.1) / 0.9), 0.3)), je: (i, k) => { const u = P.sanft((k - 0.36) / 0.2); if (H) { H.scale.y = 0.02 + 0.98 * u; if (u > 0 && u < 1) P.schatten(); } } };
  });
  // ---- whole gardens, in the middle of them ----
  fahrt('b_rosen', 3, async () => { await steht('rosengarten', 1120); const p = platz(0); return [am(p, [-0.4, 0, 1.6, 9, 0, 1.0, 53, 4.5]), am(p, [2.6, 0.55, 1.56, 9, 0.3, 1.1, 53, 3.5])]; }, { gang: geh });
  // (round the little table: lemon tree, lavender, wine, the string of lights)
  const herum = (x, y, [g, r, z, zh, fov, scharf]) => welt([x + Math.sin((g * Math.PI) / 180) * r, y + Math.cos((g * Math.PI) / 180) * r, z, x, y, zh, fov, scharf || r]);
  fahrt('b_mittelmeer', 3, async () => { await steht('mediterran', 1130); return [herum(-2.2, -12.5, [250, 3.25, 1.45, 0.75, 54, 2.8]), herum(-2.2, -12.5, [240, 2.45, 1.22, 0.78, 52, 2.2])]; }, { proben: 8, blende: 0.02, gang: geh });
  fahrt('b_kinder', 3, async () => { await steht('familiengarten', 640); const s = GBAU.state.items.find(i => /schaukel/.test(i.typ + JSON.stringify(i.o || ''))); P.sag('Schaukel', s && [s.typ, s.x, s.y, s.az].join(' ')); const [x, y] = s ? [s.x, s.y] : [10, -9];
    return [welt([x + 5.2, y + 5.4, 1.55, x, y, 1.0, 50, 7.2]), welt([x + 3.6, y + 5.0, 1.45, x, y, 1.05, 47, 6])]; }, { gang: geh });
  fahrt('b_wasser', 3, async () => { await steht('wassergarten', 640); const p = platz(0); return [am(p, [-1.3, 0.15, 1.15, 3.2, 0.8, 0.25, 47, 3.6]), am(p, [-0.5, -0.35, 1.0, 3.2, 0.9, 0.25, 45, 3.0])]; }, { gang: geh });
  // ---- a whole garden runs over another one: both seen on the same way of the camera (…a before, …b after); film.py lays them over each other by how far everything lies from the house (…_m) ----
  const flug = (g0, g1, r, z, cx, cy, fov = 42) => k => { const a = ((g0 + (g1 - g0) * k) * Math.PI) / 180; return [cx + Math.sin(a) * r, cy + Math.cos(a) * r, z, cx, cy, 0.5, fov, Math.hypot(r, z)]; },
    zwei = (A, B) => { const a = welt(A), b = welt(B); return k => a.map((v, i) => v + (b[i] - v) * P.ruhig(k, 0.45)); };
  for (const [n, sek, vor, nach, min, weg, o] of [
    ['t0', 3.8, 'naturgarten', '', 385, () => zwei([25.6, 1.6, 6.4, 0, -1.5, 1.9, 45, 24], [27.4, 3.4, 10.6, 0, -1.5, 0.9, 44, 26]), { m: 'a' }],
    ['w0', 6.0, '', 'naturgarten', 600, () => zwei([...HELD, 25], [23.2, 5.6, 11.6, 0.6, -0.9, 0.4, 44, 24]), {}],
    ['w1', 1.64, 'naturgarten', 'rosengarten', 600, () => flug(327, 335, 25, 30, 1.5, 1.5), { blende: 0.3, proben: 6 }],
    ['w2', 1.64, 'rosengarten', 'mediterran', 600, () => flug(336, 344, 25, 30, 1.5, 1.5), { blende: 0.3, proben: 6 }],
    ['w3', 1.64, 'mediterran', 'familiengarten', 600, () => flug(68, 77, 27, 25, 3.2, -1.2), { blende: 0.3, proben: 6 }],
    ['w4', 1.64, 'familiengarten', 'wassergarten', 600, () => flug(60, 69, 25, 27, 5.5, -0.6), { blende: 0.3, proben: 6 }],
  ])
    for (const [s, id] of [['a', vor], ['b', nach]])
      P.szene(n + s, sek, async () => {
        if (id) await steht(id, min); else { if (P.liegt) P.sag('note the lawn is not empty any more', P.liegt); P.sommer(); P.uhr(min); }
        return Object.assign({ proben: 4, blende: 0.003, kam: weg() }, o, { fern: s === (o.m || 'b') });
      });
  // ---- through it on foot; who lives there ----
  P.szene('f1', 5.8, async () => { await steht('bauerngarten', 1050); const p = platz(0), L = [[-1.9, 0.72, 1.62, 7.0, 0.8, 1.1, 60, 5], [0.2, 0.95, 1.63, 8.8, 0.95, 1.22, 60, 5], [2.5, 1.2, 1.66, 10.8, 1.05, 1.42, 60, 5]].map(q => am(p, q));
    return { proben: 4, blende: 0.007, kam: k => { const q = P.bahn(L, k), s = k * 5.8 * 1.75; q[2] += 0.02 * Math.abs(Math.sin(s * Math.PI)) - 0.01; q[0] += 0.012 * Math.sin(s * Math.PI); return q; } }; });
  fahrt('f2', 3.2, async () => { await steht('naturgarten', 640); const p = platz(0); INSEKTEN.debug.zwinge('biene', 26); P.step(200, 0.05); return [am(p, [2.0, -0.35, 1.05, 5.0, 0.35, 0.72, 34, 3.2]), am(p, [2.45, -0.1, 0.98, 5.0, 0.35, 0.7, 33, 2.7])]; }, { proben: 7, blende: 0.018, gang: geh });
  fahrt('f3', 3.4, async () => { await steht('naturgarten', 1236); const p = platz(0); P.step(120, 0.05); return [am(p, [1.9, -1.0, 1.25, 5, -2.3, 0.75, 37, 2.6]), am(p, [2.3, -1.25, 1.2, 5, -2.25, 0.75, 34, 2.2])]; }, { proben: 9, blende: 0.017, gang: geh });
  // ---- changing it: a tree is taken along, a way is drawn, a fire ----
  const WIESE = k => { const a = welt([26.5, -2.4, 7.0, 11.8, 1.6, 0.8, 43, 16]), b = welt([25.6, -3.0, 6.6, 11.8, 1.6, 0.8, 42, 16]); return a.map((v, i) => v + (b[i] - v) * k); };
  // where a point of the garden stands in the picture (0 … 1 from the upper left corner), for the pointer that is laid over it
  P.schirm = (x, y, h = 0) => { const v = new THREE.Vector3(x, P.g(x, y) + h, -y).project(GAME.cam); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
  P.szene('g1', 3.4, async () => {
    await steht('rosengarten', 610); const id = 'apfel-rebella', vor = GPLAN.state.items.length; if (!P.baum) { GPLAN.add(id, 15.2, -1.2); P.baum = GPLAN.state.items.length - 1; P.step(20, 0.05); } P.sag('Baum', id, vor, GPLAN.state.items.length);
    const A = [15.2, -1.2], B = [10.4, 4.6], ort = k => { const u = P.sanft((k - 0.26) / 0.5); return [A[0] + (B[0] - A[0]) * u + 0.8 * Math.sin(u * Math.PI), A[1] + (B[1] - A[1]) * u]; }; let war = '';
    return { proben: 2, blende: 0.002, kam: k => WIESE(k * 0.45), je: (n, k) => { const q = ort(k), s = q.map(v => v.toFixed(2)).join(); if (s !== war) { GPLAN.moveTo(P.baum, ...q); P.schatten(); } war = s; }, punkt: k => P.schirm(...ort(k), 1.2) };
  });
  // (the way: from the steps in a bow to the tree just moved, which is still there when this scene is drawn by itself)
  P.szene('g2', 3.4, async () => {
    await steht('rosengarten', 610); if (!P.baum) { GPLAN.add('apfel-rebella', 15.2, -1.2); P.baum = GPLAN.state.items.length - 1; P.step(20, 0.05); } GPLAN.moveTo(P.baum, 10.4, 4.6); P.schatten(); const Q = [[18.1, -2.7], [16.9, -1.0], [16.3, 0.9], [15.1, 2.4], [13.4, 2.9], [12.1, 3.1], [11.3, 3.8]], L = 80; let id = 0, war = -1;
    const F = Array.from({ length: L + 1 }, (_, i) => P.bahn(Q, i / L));
    const zieh = n => { if (n === war) return; war = n; if (id) GBAU.remove(id); id = 0; if (n < 4) return; const T = F.slice(0, n + 1).filter((_, i) => i % 6 === 0 || i === n), xs = T.map(p => p[0]), ys = T.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), x = (a + b) / 2, y = (c + d) / 2;
      id = GBAU.add('weg-frei', x, y, { az: 90, genau: true, o: { belag: 'kies', rand: 'weich', b: 1.15, w: b - a + 1.2, d: d - c + 1.2, f: { p: T.map(p => [+(p[0] - x).toFixed(2), +(p[1] - y).toFixed(2)]) } } }); P.step(3, 0.02); };
    const bis = k => Math.round(L * P.sanft((k - 0.14) / 0.72)); return { proben: 2, blende: 0.002, kam: k => WIESE(0.45 + k * 0.55), je: (n, k) => zieh(bis(k)), punkt: k => P.schirm(...F[bis(k)], 0.05) };
  });
  // ---- building: a summer house from its first stone, then other houses in the same place ----
  const BAUPLATZ = [12.5, 1.5], BAU = u => { const a = welt([21.6, -3.9, 2.1, 12.5, 1.5, 1.25, 47, 9.6]), b = welt([20.4, -5.0, 2.0, 12.5, 1.5, 1.3, 46, 9.6]); return a.map((v, i) => v + (b[i] - v) * u); };
  P.szene('h1', 3.6, async () => {
    await steht('rosengarten', 600); const id = await P.ding('laube', ...BAUPLATZ, 235); GGSCHAU.starte(id, { art: 'zuschauen', schritt: 0 }); await P.warte(() => GGSCHAU.an && GGSCHAU.B && GGSCHAU.B.LEUTE, 40); const B = GGSCHAU.B; await P.warte(() => B.LEUTE.every(q => q.fig && q.fig.da()), 40); B.folge(false); let war = -1;
    return { proben: 2, blende: 0.002, dt: 0.001, kam: k => BAU(k * 0.5), je: (n, k) => { const f = Math.min(B.N - 0.01, k * 1.06 * B.N), i = Math.floor(f); if (i !== war) { B.zu(i); if (B.spiel) B.spiel(true); war = i; const D = B.D.dauer; for (let j = 0; j < 90 && B.i === i && B.tf < 0.9; j++) GAME.step(D / 60); }
      // (the wreath looks at who was there when it was hung up: on every machine the same one)
      const kr = GAME.scene.getObjectByName('gg-richtkranz'), q = BAU(0.25); if (kr) kr.rotation.y = Math.atan2(q[0] - kr.position.x, -q[1] - kr.position.z); } };
  });
  // (sauna and greenhouse stand on level ground, as one would lay it first)
  for (const [n, typ, az, w, d] of [['h2', 'sauna', 200, 5.2, 4.6], ['h3', 'gewaechshaus', 150, 5.6, 4.8], ['h4', 'baumhaus', 100]])
    P.szene(n, 1.8, async () => { await steht('rosengarten', 600); P.weg(P.dort); P.weg(P.eben); P.eben = w ? await P.ding('boden-eben', ...BAUPLATZ, az, { w, d }) : 0; P.dort = await P.ding(typ, ...BAUPLATZ, az); return { proben: 3, blende: 0.004, kam: k => BAU(0.5 + k * 0.17) }; });
  // (water out of the rain: the tank under the downpipe of the greenhouse, its tap, a can below it)
  fahrt('h5', 2.8, async () => {
    await steht('rosengarten', 700); P.weg(P.dort); P.weg(P.eben); P.eben = await P.ding('boden-eben', 12.6, 0.4, 100, { w: 9.4, d: 5 }); P.dort = await P.ding('gewaechshaus', 12.5, 1.7, 100); P.tank = await P.ding('vs-regentank', 12.9, -2.3, 200);
    WETTER.preset('regen'); WETTER.snap(); P.step(90, 0.04); return [herum(12.9, -2.3, [104, 3.0, 1.18, 0.72, 46, 2.5]), herum(12.9, -2.3, [122, 2.55, 1.05, 0.68, 44, 2.1])];
  }, { proben: 4, blende: 0.012, gang: geh });
  fahrt('h6', 2.6, async () => { await steht('rosengarten', 690); await P.ding('vs-modul', 12.5, 1.5, 205); return [welt([15.3, -2.6, 0.75, 12.5, 1.5, 0.95, 46, 4.4]), welt([14.2, -2.9, 0.9, 12.5, 1.5, 1.0, 44, 4.4])]; }, { proben: 6, blende: 0.014, gang: geh });
  // ---- after a picture somebody liked: the hammock ----
  fahrt('i1', 3, async () => {
    await steht('rosengarten', 985); if (window.GG && GG.arm) GG.arm('szene', 'haengematte'); Object.assign(GGSZENEN.S, { dreh: null, g: 1 }); GGSZENEN.lege(12.4, 2.2); GGSZENEN.setze(); await P.warte(() => GBAU.state.items.some(i => /haengematte/.test(i.typ + JSON.stringify(i.o || ''))), 20); P.step(20, 0.05);
    const h = GBAU.state.items.find(i => /haengematte/.test(i.typ + JSON.stringify(i.o || ''))) || { x: 12.4, y: 2.2 }; P.sag('Matte', h.typ, h.x, h.y, h.az); const um = (g, r, z, fov) => welt([h.x + Math.sin((g * Math.PI) / 180) * r, h.y + Math.cos((g * Math.PI) / 180) * r, z, h.x, h.y, 0.85, fov, r - 0.2]); return [um(294, 5.3, 1.5, 47), um(276, 4.8, 1.42, 46), um(258, 4.3, 1.35, 45)];
  }, { gang: geh });
  // ---- what grows to eat ----
  fahrt('k1', 3.2, async () => {
    await steht('selbstversorger', 1010); P.tag(8, 12); await P.licht(); if (window.GBSTAUDE) GBSTAUDE.fertig(); P.step(20, 0.05); const L = [welt([14.75, 3.35, 1.5, 12.9, 6.9, 1.02, 43, 2.6]), welt([14.2, 4.35, 1.32, 12.9, 6.9, 1.08, 39, 1.9])];
    P.stell(...L[1].slice(0, 7)); GGERNTE.zeichne(true); P.step(4, 0.05); return L;
  }, { proben: 8, blende: 0.02, gang: geh });
  // ---- the years, from the main camera: ja what stands there, jb what comes next (only while one goes over into the other) ----
  // [second of the scene, year (its fraction is the season), weather]
  P.JAHRE = [[0, 0, ''], [2.35, 0.35, ''], [3.9, 0.62, 'schnee'], [6.0, 0.88, 'sonnig'], [7.5, 1, ''], [7.95, 2, ''], [8.4, 3, ''], [8.8, 4, ''], [9.15, 5, ''], [9.45, 6, ''], [9.7, 8, ''], [9.95, 10, '']];
  P.UEBER = i => (i < 4 ? 1.0 : i < 5 ? 0.42 : 0.3); // (seconds one state takes to go over into the next)
  let jetzt = -1;
  P.jahr = async i => {
    i -= 1; if (i === jetzt) return; const w = i >= 2 ? (i === 2 ? 'schnee' : 'sonnig') : ''; if (w && (jetzt < 0 || (i === 2) !== (jetzt === 2))) { WETTER.preset(w); WETTER.snap(); }
    jetzt = i; GGJAHRE.zeit(P.JAHRE[i][1]); DN.update(true); P.step(i === 2 ? 120 : 24, 0.06); await P.licht(); if (window.GBSTAUDE) GBSTAUDE.fertig(); await P.laden(); P.sag('Jahr', P.JAHRE[i][1]);
  };
  const JAHRKAM = () => zwei([26.4, 3.4, 9.0, 0.2, -1.2, 1.2, 44, 25], [23.4, 5.8, 10.6, 0.8, -0.6, 0.7, 43, 23]), stand = n => { const t = n / 25; let i = 0; while (i + 1 < P.JAHRE.length && P.JAHRE[i + 1][0] <= t + 1e-6) i++; return [i, i && t < P.JAHRE[i][0] + P.UEBER(i) ? 1 : 0]; };
  for (const s of ['ja', 'jb'])
    P.szene(s, 12, async () => { await steht('naturgarten', 600); await P.licht(); GGJAHRE.zeige(true); P.step(8, 0.05); jetzt = -1; return { proben: 4, blende: 0.003, kam: JAHRKAM(), dt: 0.02, stand: n => { const [i, ueber] = stand(n); return s === 'ja' ? (ueber ? i : i + 1) : i + 1; } }; });
  // ---- the evening: the sun goes, the lights come ----
  P.szene('l1', 6.4, async () => {
    await P.garten('abendgarten'); P.sommer(); GGFERTIG.abend(true); GGABEND.sofort(); P.uhr(1248); const p = platz(1), L = [[0.4, -0.5, 1.4, 8, 0.1, 1.0, 54, 4.6], [1.5, 0.1, 1.32, 8, 0.0, 0.95, 50, 4.2]].map(q => am(p, q));
    return { proben: 4, blende: 0.012, kam: k => P.bahn(L, geh(k)), je: (n, k) => { P.uhr(1248 + 62 * P.sanft(k)); } };
  });
  fahrt('l2', 3.6, async () => { await P.garten('abendgarten'); P.sommer(); GGFERTIG.abend(true); GGABEND.sofort(); P.uhr(1276); const p = platz(0); return [am(p, [1.2, -0.2, 1.05, 6, 0.1, 0.5, 46, 5]), am(p, [2.6, -0.1, 0.9, 6, 0.1, 0.5, 44, 3.6])]; }, { proben: 7, blende: 0.018, gang: geh });
  P.szene('l3', 6.4, async () => {
    await P.garten('abendgarten'); P.sommer(); GGFERTIG.abend(true); GGABEND.sofort(); P.uhr(1318); const A = welt([24, -1, 7.5, 1, -4, 1.0, 46, 25]), B = welt([31, 0, 15, -6, -4, 10, 46, 40]); return { proben: 3, blende: 0.003, kam: k => { const u = P.ruhig(k, 0.4); return A.map((v, i) => v + (B[i] - v) * u); } };
  });
  // ---- the second cut (Falko, 2.1.2027, 1:16: „… aus diversen Perspektiven … um Lust und Interesse zu wecken und relevante Features zeigt“) ----
  // one day over the garden, from seven in the morning till half past eight: the shadows walk over the lawn, the camera hardly moves
  P.szene('s1', 5.4, async () => {
    await steht('naturgarten', 430); const von = 430, bis = 1232, K = zwei([24.4, 4.4, 10.4, 1.6, -0.4, 0.4, 45, 24], [23.2, 5.4, 10.9, 1.9, -0.2, 0.3, 44, 24]);
    return { proben: 3, blende: 0.003, kam: K, dt: 0.001, je: (n, k) => { P.uhr(von + (bis - von) * (0.5 * k + 0.5 * P.ruhig(k, 0.3))); P.schatten(); } };
  });
  // friends round the fire, half past nine: they have eaten, and somebody has brought a guitar (the picture of the landing page, startseite/dreh/stand.py, as a film)
  P.szene('m1', 5.2, async () => {
    await P.garten('naturgarten'); P.sommer();
    for (const [a, c] of [[[4.9, -8.9], [10.4, -8.6]], [[10.4, -8.6], [10.2, -1.2]], [[10.2, -1.2], [2.7, -0.75]]]) GGZEICHNEN.neu('lichterkette-frei', [a, c], { kette: 'birnen' }, { b: 0.2 });
    GPLAN.add('apfel-rebella', 8.6, -1.6, { quiet: true }); GPLAN.state.items[GPLAN.state.items.length - 1].jahr = GPLAN.year() + 5; GPLAN.view3d(); P.step(6, 0.05); GGFERTIG.abend(true); GGABEND.sofort(); P.uhr(1295); const F0 = GGGAESTE; F0.schalte(true); F0.S.immer = true; F0.lade('grill', 6, { k: 5, still: true }); await P.warte(() => F0.S.stand === 'laeuft', 90);
    const F = F0.S.F; F.wirt = null; GBGAESTE.durch(F, 1295); F.E.length = 0; for (const f of F0.S.figs) if (f) f.bz = undefined; P.step(3); await P.warte(() => GGGAFIG.S.da >= F.G.length, 200, 0.0001); GGABEND.alle(true); GGABEND.sofort(); P.step(6, 0.03);
    P.sag('Gäste', F.G.length, JSON.stringify(F.G.map(a => [+a.x.toFixed(1), +a.y.toFixed(1)]))); const A = welt([15.9, 0.9, 1.5, 10.9, -2.0, 0.95, 46, 5.4]), B = welt([14.9, 0.1, 1.36, 10.9, -2.0, 1.0, 44, 4.4]);
    return { proben: 5, blende: 0.014, kam: k => A.map((v, i) => v + (B[i] - v) * geh(k)) };
  });
  // an allotment (the planner's own example `schrebergarten`: an invented plot of 300 m²): today, and with a garden laid over it. qa before, qb after, on one way of the camera
  for (const [n, id] of [['qa', ''], ['qb', 'selbstversorger']])
    P.szene(n, 3.2, async () => {
      if (id) await steht(id, 620); else { P.sommer(); P.uhr(620); } const G = SITE.garden, M = G.reduce((s, q) => [s[0] + q[0] / G.length, s[1] + q[1] / G.length], [0, 0]), p = { x: SITE.start.pos[0], y: SITE.start.pos[1] }, a = Math.atan2(p.x - M[0], p.y - M[1]), R = Math.max(...G.map(q => Math.hypot(q[0] - M[0], q[1] - M[1])));
      P.sag('Parzelle', M.map(v => +v.toFixed(1)).join(), +R.toFixed(1), +((a * 180) / Math.PI).toFixed(0)); const c = P.g(...M), w = k => { const b = a + (0.42 - 0.2 * k), r = R * (1.52 - 0.14 * k); return [M[0] + Math.sin(b) * r, M[1] + Math.cos(b) * r, c + R * (0.86 - 0.08 * k), M[0], M[1], c + 0.2, 44, r * 1.1]; };
      return { proben: 3, blende: 0.004, kam: w, fern: n === 'qb' && [M[0] - Math.sin(a) * R * 0.5, M[1] - Math.cos(a) * R * 0.5, 24] };
    });
  // ==== trial pictures, to choose from (each picture another place) ====
  const EX = [[20, -4, 1.6, 4, -1.5, 1.7, 60, 9], [22, 2, 1.7, 4, -2, 1.8, 55, 10], [5.9, -1.6, 2.3, 22, 0.5, 0.9, 66, 8], [16, -9, 1.6, 5, 1, 1.6, 60, 8], [18, 5, 1.6, 4, -3, 1.6, 60, 8], [24, -1, 3.0, 3, -1.5, 1.5, 52, 12]];
  for (const [n, id] of [['y0', ''], ['y1', 'naturgarten']]) P.szene(n, 6 / 25, async () => { if (id) await steht(id, 1110); else { P.sommer(); P.uhr(1110); } return { proben: 4, blende: 0.006, kam: k => welt(EX[Math.round(k * 5)]) }; });
  for (const [n, id] of [['y2', 'abendgarten'], ['y3', 'naturgarten']]) P.szene(n, 10 / 25, async () => {
    await P.garten(id); P.sommer(); GGFERTIG.abend(true); GGABEND.sofort(); P.uhr(1295); const F0 = GGGAESTE; F0.schalte(true); F0.S.immer = true; F0.lade('grill', 6, { k: 5, still: true }); await P.warte(() => F0.S.stand === 'laeuft', 90);
    const F = F0.S.F; F.wirt = null; GBGAESTE.durch(F, 1295); F.E.length = 0; for (const f of F0.S.figs) if (f) f.bz = undefined; P.step(3); await P.warte(() => GGGAFIG.S.da >= F.G.length, 200, 0.0001); GGABEND.alle(true); GGABEND.sofort(); P.step(6, 0.03);
    const f = F.P0.feuer || { x: 10.9, y: -2 }; P.sag('Feuer', JSON.stringify(F.P0.feuer), 'Gäste', JSON.stringify(F.G.map(a => [+a.x.toFixed(1), +a.y.toFixed(1), a.tut || a.stand || '']))); return { proben: 4, blende: 0.01, kam: k => { const a = (Math.round(k * 9) * 36 * Math.PI) / 180; return welt([f.x + Math.sin(a) * 5.4, f.y + Math.cos(a) * 5.4, 1.5, f.x, f.y, 0.85, 50, 4.6]); } };
  });
  for (const [n, id] of [['q1', 'bauerngarten'], ['q2', 'naturgarten'], ['q3', 'familiengarten'], ['q4', 'rosengarten'], ['q5', 'haengemattengarten']])
    P.szene(n, 2 / 25, async () => { await steht(id, 620); const G = SITE.garden, M = G.reduce((s, q) => [s[0] + q[0] / G.length, s[1] + q[1] / G.length], [0, 0]), a = (-154 * Math.PI) / 180, R = 13.6, c = P.g(...M); return { proben: 3, blende: 0.004, kam: k => { const b = a + 0.3, r = R * (k < 0.5 ? 1.45 : 1.15); return [M[0] + Math.sin(b) * r, M[1] + Math.cos(b) * r, c + R * (k < 0.5 ? 0.82 : 0.42), M[0], M[1], c + 0.4, 46, r]; } }; });
})();
