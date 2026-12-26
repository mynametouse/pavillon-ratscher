// The scenes of the film „Garten planen“ (kern.js).
(() => {
  const F = FILM;
  F.szene('g_flug', 9.6, 3, async () => { await F.garten(null); F.sommer(); return F.flug({ p: [[-30, 30, 15], [-21, 21, 11.5], [-14, 13.5, 8.6]], b: [[-1, 0, 1], [0, -3, 1], [0.6, -6, 1]], fov: [52, 52], min: 520 }); });
  // ---- three of the finished gardens, a few slow steps in each ----
  F.szene('g_duft', 5.6, 3, async () => { await F.garten('duftgarten'); F.sommer(); return F.flug(F.platz(0, { min: 1010 })); });
  F.szene('g_biene', 5.6, 3, async () => { await F.garten('bienenwiese'); F.sommer(); return F.flug(F.platz(0, { min: 960 })); });
  F.szene('g_tafel', 6.6, 3, async () => { await F.garten('tafelgarten'); F.sommer(); F.abend(true); return F.flug({ p: [[1.9, -11.6, 1.72], [2.9, -11.9, 1.58]], b: [[6.4, -12.1, 0.95], [6.6, -12.1, 0.95]], fov: [58, 54], min: 1320, gang: 'gleich' }, { davor: 70 }); });
  // ---- a ready-made corner from near, in the evening ----
  const feuerplatz = async () => { GG.arm('szene', 'feuerplatz'); Object.assign(GGSZENEN.S, { dreh: null, g: 1 }); const p = LAGE.nach(-5, -11); GGSZENEN.lege(p[0], p[1]); GGSZENEN.setze(); F.step(20, 0.05); GGSZENEN.abend(true); if (window.GGABEND) GGABEND.sofort(); };
  F.szene('g_ecke', 6.2, 3, async () => { await F.garten(null, feuerplatz); F.sommer(); return F.flug({ p: [[-9.6, -6.2, 1.7], [-8.6, -7.4, 1.5]], b: [[-5, -11, 0.5], [-5, -11, 0.45]], fov: [54, 50], min: 1312, gang: 'gleich' }, { davor: 80 }); });
  // ---- the tea house: built by people, then its room ----
  let tee = 0;
  const teehaus = async () => { const p = LAGE.nach(-8, -13); tee = GBAU.add('teehaus', p[0], p[1], { az: LAGE.az(215), genau: true, o: {} }); };
  // name: [step of the building film, from … to of it, seconds, where one stands and looks in the house's frame, fov]
  const BAU = { g_bau1: [1, 0.15, 0.75, 4.2, [5.4, 7.2, 1.9], [0, 0.2, 0.5], 50], g_bau2: [4, 0.2, 0.8, 4.2, [-4.4, 6.6, 1.7], [0, 0, 1.1], 52], g_bau3: [6, 0.2, 0.85, 4.2, [4.8, 6, 2.3], [0, 0, 1.6], 52],
    g_bau4: [9, 0.2, 0.85, 4.2, [-5.2, 7.4, 4.2], [0, 0, 2.2], 50], g_bau5: [13, 0.2, 0.85, 4.6, [1.8, 5.4, 1.65], [0, 0.9, 1.4], 56] };
  for (const [name, [i, von, bis, sek, a, b, fov]] of Object.entries(BAU))
    F.szene(name, sek, 2, async () => {
      await F.garten(null, teehaus); F.sommer(); F.uhr(660);
      if (!GGSCHAU.an) { F.tourAus(); GGSCHAU.starte(tee, { art: 'zuschauen', schritt: 0 }); await F.warte(() => GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da()), 90); }
      await F.licht(); const B = GGSCHAU.B; B.zu(i); if (B.spiel) B.spiel(true); B.folge(false);
      for (let k = 0; k < 500 && B.i === i && B.tf < von; k++) GAME.step(0.05);
      const [p, q] = F.haus(tee, a, b), N = F.n25(name);
      return { lauf: true, dt: Math.min(0.12, ((bis - von) * B.D.dauer) / N), kam: n => { const k = n / N - 0.5; return [p[0] + 0.6 * k, p[1] + 0.4 * k, p[2], ...q, fov]; } };
    });
  F.szene('g_tee', 8, 3, async () => { await F.garten(null, teehaus); if (GGSCHAU.an) { GGSCHAU.ende(); F.step(30, 0.05); } F.sommer(); const P = F.haus(tee, [0.75, 1.45, 1.95], [0.35, 0.75, 1.85], [-0.6, -1.4, 1.2], [-0.75, -1.4, 1.05]); return F.flug({ welt: true, p: P.slice(0, 2), b: P.slice(2), fov: [80, 76], min: 1015, gang: 'gleich' }, { davor: 60 }); });
  // ---- the forest garden ----
  const wald = (name, sek, q) => F.szene(name, sek, 3, async () => { await F.garten('waldgarten'); if (!q.tag) F.sommer(); return F.flug(Object.assign({ gang: 'gleich' }, q), { davor: 60 }); });
  wald('g_wald', 10.5, { p: [[-3.6, 6.4, 1.68], [-3.3, 1.5, 1.66], [-1.4, -3.4, 1.64], [0, -7.2, 1.62]], b: [[-2.6, -1.5, 1.5], [-0.8, -6, 1.45], [0.3, -10.5, 1.35], [-1.4, -15, 1.3]], fov: [60, 58], min: 1030 });
  wald('g_apfel', 5, { p: [[-3.9, -31.2, 1.7], [-4.5, -32, 1.35]], b: [[-6.5, -34.1, 1.5], [-6.7, -34.4, 0.8]], fov: [56, 52], min: 930, tag: [9, 28] });
  wald('g_lauch', 5, { p: [[-1.6, -17.2, 0.95], [-2.0, -17.6, 0.75]], b: [[-3.9, -19.1, 0.2], [-3.9, -19.2, 0.2]], fov: [50, 44], min: 700, tag: [5, 8] });
  wald('g_hasel', 5, { p: [[-3.85, 15.7, 1.66], [-4.35, 16.3, 1.55]], b: [[-7.1, 20.3, 1.7], [-7.3, 20.5, 1.5]], fov: [58, 54], min: 900, tag: [6, 8] });
  // ---- ten years: one picture for each of these dates [years from now, month], laid over each other in the cut ----
  const JAHRE = [[0, 6], [0, 10], [1, 1], [1, 6], [2, 5], [3, 7], [3, 10], [4, 1], [5, 5], [6, 7], [7, 10], [8, 5], [9, 6], [10, 6]];
  F.szene('g_jahre', JAHRE.length / 25, 1, async () => {
    await F.garten('waldgarten'); F.sommer(); F.tourAus(); GGJAHRE.zeige(true); F.step(6, 0.05);
    const d = new Date((DN.e0 + Math.floor(CLOCK.t / 1440)) * 864e5), d0 = (d.getUTCMonth() + d.getUTCDate() / 31) / 12, p = F.W([-17, 6, 6.2]), b = F.W([-3, -9, 0.8]);
    return { lauf: true, dt: 0.05, schritte: 12, je: n => { const [j, m] = JAHRE[n]; GGJAHRE.zeit(n ? Math.max(0, Math.min(10, j + ((((m - 0.5) / 12 - d0) % 1) + 1) % 1)) : 0); DN.update(true); }, kam: () => [...p, ...b, 56] };
  });
  // ---- the wild corner: an animal walks through the picture, the camera low beside it follows softly ----
  const tier = (name, sek, id, m, d, min, lage, D, eh, fov) => F.szene(name, sek, 2, async () => {
    await F.garten('waldgarten'); F.tag(m, d, min); const c = LAGE.nach(-8.4, -29.6), t = LAGE.nach(-10.4, -31.6); await F.fuss(...c, 0); F.geh(...c, ...t, -14); await F.licht();
    GTIERCHEN.leer(); GTIERCHEN.probe = Object.assign({ regen: 0, nass: 0, wolken: 0.2 }, lage); GTIERCHEN.max = 3; F.step(6, 0.05); GTIERCHEN.wahlT = 1e9;
    // it is called to the heap of leaves or the stones of the wild corner, to a spot from which one of sixteen views is free
    const bei = GBAU.state.items.filter(q => /laub|stein|totholz|stamm/.test(q.typ + JSON.stringify((q.o && q.o.moebel) || '')) && LAGE.zurueck(q.x, q.y)[1] < -24); let a = null, b = null; F.sag(id, 'near', bei.map(q => q.typ + ' ' + LAGE.zurueck(q.x, q.y).map(v => v.toFixed(1))).join(' ; '));
    // … on the path beside them, where no grass hides it: the path is felt from above
    const o = bei[0] || { x: t[0], y: t[1] }, q0 = new THREE.Raycaster(), W = [];
    for (const it of GBAU.state.items.filter(q => q.typ === 'weg-frei')) {
      const L = GB3D.LIVE.get(it.id); if (!L) continue; const B = new THREE.Box3().setFromObject(L.group);
      for (let i = 0; i < 1600; i++) { const x = B.min.x + (B.max.x - B.min.x) * ((i * 0.6180339) % 1), z = B.min.z + (B.max.z - B.min.z) * ((i * 0.7548777) % 1); if (Math.hypot(x - o.x, -z - o.y) > 11) continue; q0.set(new THREE.Vector3(x, B.max.y + 1, z), new THREE.Vector3(0, -1, 0)); const h = q0.intersectObject(L.group, true)[0]; if (h) W.push([x, -z]); }
    }
    const weg = W.map(p => [p, W.filter(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.45).length]).filter(q => q[1] > 2).map(([p, n]) => [p, Math.hypot(p[0] - o.x, p[1] - o.y) - 0.1 * n]).sort((p, q) => p[1] - q[1]).map(q => q[0]); F.sag('path', W.length, weg.length);
    for (let v = 0; v < 60 && !b; v++) {
      const [x, y] = weg[v] || [o.x + Math.sin(v * 2.4) * (0.9 + 0.03 * v), o.y + Math.cos(v * 2.4) * (0.9 + 0.03 * v)]; if (!GTIERCHEN.frei(x, y) || (!weg[v] && GTORT.gras(x, y, GTIERCHEN.lage().doy) > 0.25 + 0.01 * v)) continue;
      GTIERCHEN.leer(); GTIERCHEN.wahlT = 1e9; if (!GTIERCHEN.rufe(id, x, y)) continue; F.step(20, 0.05); const i = GTIERCHEN.list().findIndex(q => q.id === id); a = GTIERCHEN.live[Math.max(0, i)]; if (!a) continue;
      const sun = DN.state.sunAz || 200; for (let k = 0; k < 16; k++) { const g = k * 22.5, w = (g * Math.PI) / 180, x = a.x + Math.sin(w) * D, y = a.y + Math.cos(w) * D, q = -Math.abs(Math.abs(((g - a.az + 540) % 360) - 180) - 60) / 50 - Math.abs(Math.abs(((g - sun + 540) % 360) - 180) - 40) / 90; if (b && q <= b.q) continue; const e = [x, y, F.g(x, y) + eh]; if (F.verdeckt(e, [a.x, a.y, a.z + 0.05]) || F.verdeckt(e, [a.x + Math.sin((a.az * Math.PI) / 180) * 0.4, a.y + Math.cos((a.az * Math.PI) / 180) * 0.4, a.z + 0.06])) continue; b = { q, w }; }
    }
    if (!a) { F.sag('note: nobody', id); return {}; } if (!b) { F.sag('note: no free view', id); b = { w: 0 }; }
    const K = [a.x + Math.sin(b.w) * D, a.y + Math.cos(b.w) * D, a.z + eh]; let z = [a.x, a.y, a.z + 0.07]; F.sag(id, 'at', LAGE.zurueck(a.x, a.y).map(v => v.toFixed(1)).join(' '));
    return { lauf: true, je: () => { z = z.map((v, j) => v + ([a.x, a.y, a.z + 0.07][j] - v) * 0.07); GTIERCHEN.wahlT = 1e9; }, kam: () => { GTIERCHEN.zeige(); return [...K, ...z, fov, 0.03]; } };
  });
  tier('g_igel', 5.6, 'igel', 6, 10, 1176, { el: -3, temp: 15 }, 1.25, 0.3, 30);
  tier('g_kroete', 4.8, 'kroete', 5, 15, 1150, { el: -3, temp: 13, nass: 0.7 }, 0.5, 0.17, 32);
  // ---- sun, water, warmth ----
  let sol = 0, bru = 0, tank = 0;
  const strom = async () => {
    const P = VSORTE.suche({ zahl: 4 }), c = P.find(p => p.art === 'dach' && /Carport/.test(p.titel)) || P.find(p => p.art === 'dach'); sol = GBAU.add('vs-modul', c.x, c.y, { az: c.az, o: { anz: '4' } });
    const p = LAGE.nach(-6.5, -9), q = LAGE.nach(2.6, 10.7); bru = GBAU.add('vs-brunnen', p[0], p[1], { az: LAGE.az(200), o: { produkt: 'pumpe-hand' } }); tank = GBAU.add('vs-regentank', q[0], q[1], { az: LAGE.az(270), o: {} }); F.step(16, 0.05);
  };
  const ding = id => GBAU.state.items.find(q => q.id === id);
  F.szene('g_sonne', 6.4, 3, async () => {
    await F.garten(null, strom); F.sommer(); const q = ding(sol), z = F.g(q.x, q.y) + (q.o.hoch || 2.6), P = w => { const a = (LAGE.az(w) * Math.PI) / 180; return [q.x + Math.sin(a) * 8.6, q.y + Math.cos(a) * 8.6, z + 3]; }, N = F.n25('g_sonne');
    return F.flug({ welt: true, p: [P(150), P(158)], b: [[q.x, q.y, z - 0.3], [q.x, q.y, z - 0.3]], fov: [46, 43], min: 560, gang: 'gleich' }, { je: n => F.uhr(560 + (440 * n) / N) });
  });
  // (… and for the film about the workshop: close over the modules, low)
  F.szene('w_sonne', 6, 3, async () => {
    await F.garten(null, strom); F.sommer(); const q = ding(sol), z = F.g(q.x, q.y) + (q.o.hoch || 2.6), P = (w, r, h) => { const a = (LAGE.az(w) * Math.PI) / 180; return [q.x + Math.sin(a) * r, q.y + Math.cos(a) * r, z + h]; };
    return F.flug({ welt: true, p: [P(186, 5.4, 1.5), P(170, 4.9, 1.9)], b: [[q.x, q.y, z - 0.1], [q.x, q.y, z]], fov: [44, 42], min: 640, gang: 'gleich' });
  });
  F.szene('g_brunnen', 4.4, 3, async () => { await F.garten(null, strom); F.sommer(); const q = ding(bru); return F.flug(Object.assign(F.heran([q.x, q.y, 0.75], LAGE.az(225), 3.4, 2.7, 1.5, 0.7, [46, 44]), { min: 935, gang: 'gleich' })); });
  F.szene('g_tank', 3.6, 3, async () => { await F.garten(null, strom); F.sommer(); const q = ding(tank); return F.flug(Object.assign(F.heran([q.x, q.y, 0.9], LAGE.az(230), 4.6, 3.8, 1.6, 0.8, [50, 48]), { min: 930, gang: 'gleich' })); });
  // a small log house in winter, the fire burning in its stove
  let hut = 0;
  const huette = async () => { const p = LAGE.nach(-7, -12); hut = GBAU.add('blockhaus', p[0], p[1], { az: LAGE.az(200), genau: true, o: { einr: 'winterabend' } }); F.step(16, 0.05); };
  F.szene('g_ofen', 6, 3, async () => {
    await F.garten(null, huette); F.sommer(); const R = GB3D.LIVE.get(hut).B.innen.raum, P = F.haus(hut, [R.hw * 0.55, R.hd * 0.75, R.zf + 1.6], [R.hw * 0.4, R.hd * 0.5, R.zf + 1.5], [-R.hw * 0.5, -R.hd * 0.9, R.zf + 0.85], [-R.hw * 0.55, -R.hd * 0.9, R.zf + 0.75]);
    return F.flug({ welt: true, p: P.slice(0, 2), b: P.slice(2), fov: [76, 70], min: 1290, gang: 'gleich' }, { davor: 80 });
  });
  // ---- the evening walk, and the garden from above at the end ----
  F.szene('g_abend', 9, 3, async () => { await F.garten('waldrandgarten'); F.sommer(); F.abend(true); return F.flug({ p: [[-4.2, -3.5, 1.64], [-4.8, -7.8, 1.62], [-3.6, -11.2, 1.6], [-2.4, -12.4, 1.55]], b: [[-4.4, -9.5, 1.3], [-3.6, -13, 1.2], [0.2, -13.4, 0.95], [0.8, -13.4, 0.85]], fov: [60, 56], min: 1318, gang: 'gleich' }, { davor: 90 }); });
  F.szene('g_ende', 9.6, 3, async () => { await F.garten('tafelgarten'); F.sommer(); F.abend(false); return F.flug({ p: [[-10.6, 0.8, 2.3], [-14, 5.2, 5], [-19, 11.5, 11]], b: [[-3, -9, 1.2], [-1.5, -9.5, 0.9], [0, -9, 0.3]], fov: [56, 52], min: 1178, gang: 'sanft' }); });
})();
