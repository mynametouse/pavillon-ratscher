// The scenes of the film „Die Werkstatt“ (kern.js): the gable hall at the southern edge, the board film „Vom Block zum Brett“ in it.
(() => {
  const F = FILM, mix = (a, b, k) => a + (b - a) * k;
  // the board of the film: medium, juice groove, floating edge, smoked
  const BRETT = { l: 398, b: 250, h: 30, holz: 'raeucher', muster: 'block', rille: true, rr: 6, ra: 22, rt: 5, kante: 'fase', unten: 'schweizer', winkel: 45, tief: 14, ecke: 3, gravur: '', saat: 7, mehr: 3 };
  // one of the five workshops, furnished as today or as the plan's next stage; nothing of it is kept
  let steht = '';
  F.werkstatt = async (id = 'giebel', wie = 'heute') => {
    if (window.GGFBLOCK && GGFBLOCK.S.an) { GGFBLOCK.zu(); F.film = ''; F.step(12, 0.05); await F.raf(2); }
    if (steht === id + wie && window.GGWB && GGWB.S.an && GGWB.S.E) return;
    F.stand = ''; await F.garten(null); F.tag(6, 10, 985); GGWB.oeffne(); F.step(4, 0.05); let ok = null; GGWB.zeige(id, wie).then(() => (ok = 1), e => (ok = String(e)));
    await F.warte(() => ok && GGWB.S.E && !GGWB.S.baut, 300); if (ok !== 1) F.sag('note workshop', id, wie, ok); F.step(10, 0.05); await F.raf(3); steht = id + wie; F.stand = 'werkstatt'; F.film = '';
  };
  // a way of the camera over the garden drawing: points of its own way and what is looked at
  const weg = (name, p, b, fov = [54, 52]) => n => { const k = F.ruhig(n / Math.max(1, F.n25(name) - 1)), a = F.bahn(p, k), c = F.bahn(b, k); return [...F.W(a), ...F.W(c), mix(fov[0], fov[1], k)]; };
  // round the middle of the hall: from azimuth (of the drawing) w0 to w1, r metres away, h metres high
  const rund = (name, m, w0, w1, r, h, z = 1.5, fov = 46) => n => { const k = n / Math.max(1, F.n25(name) - 1), w = (mix(w0, w1, k) * Math.PI) / 180, R = Array.isArray(r) ? mix(r[0], r[1], k) : r; return [...F.W([m[0] + Math.sin(w) * R, m[1] + Math.cos(w) * R, h]), ...F.W([m[0], m[1], z]), fov]; };
  F.szene('w_morgen', 10, 3, async () => { await F.werkstatt(); F.uhr(560); await F.licht(); return { lauf: true, kam: weg('w_morgen', [[1.6, -14, 2.3], [-0.6, -20, 1.9], [-2.4, -25.4, 1.65]], [[-2.4, -30, 1.7], [-3, -32, 1.5], [-3.4, -34, 1.25]]) }; });
  // ---- the board, handle for handle as today: name, seconds, step of the board film, from which part of it, pace ----
  F.brett = (name, sek, id, von, tempo = 1, o = {}) => F.szene(name, sek, 2, async () => {
    const k = JSON.stringify([o.stufe || 'heute', o.wege || 0]);
    if (!GGFBLOCK.S.an || F.film !== k) { await F.werkstatt('giebel', o.wie || 'heute'); GGWB.schritt('arbeiten'); F.step(6, 0.05); Object.assign(GGWB.S, { film: true, art: 'film', lief: false, wart: 0 }); GGWB.schritt('arbeiten'); GGFERTIGUNG.block(Object.assign({ stufe: o.stufe || GGWB.S.E.st, B: Object.assign({}, BRETT, o.B) }, o.wege ? { wege: Object.assign({}, FWEGE.ANFANG, typeof o.wege === 'string' ? FABLAUF.stufeVon(o.wege).wege : o.wege) } : {})); await F.warte(() => GGFBLOCK.S.an && !GGFBLOCK.S.bau, 240); F.film = k; F.step(4, 0.05); }
    F.uhr(o.min || 985);
    const L = GGFBLOCK.S.A.schritte, s = L.find(q => q.id === id); if (!s) { F.sag('note: no step', id, L.map(q => q.id).join(' ')); return {}; }
    const t0 = s.t0 + von * s.d, vl = o.vorlauf || 0.8; GGFBLOCK.tempo(tempo); GGFBLOCK.springe(Math.max(0, t0 - vl * tempo)); GGFBLOCK.lauf(true); F.step(Math.round(vl * 25), 0.04); await F.licht(); await F.raf(2);
    return { lauf: true, dann: async () => { GGFBLOCK.springe(t0); GGFBLOCK.lauf(true); }, je: n => { GGFBLOCK.S.t = t0 + n * 0.04 * tempo; } };
  });
  const HEUTE = [['w_leim', 6.6, 'leim-1', 0.1], ['w_pressen', 6.6, 'pressen', 0.12, 1.4], ['w_loesen', 5.4, 'loesen', 0.08, 1], ['w_heben', 7, 'heben', 0.05, 1.3], ['w_spannen', 4.6, 'spannen', 0.05, 1.1], ['w_saege', 7.4, 'scheibe-1', 0.12, 1], ['w_scheiben', 4.6, 'scheibe-3', 0.1, 1.5],
    ['w_stapel', 4.4, 'stapel', 0.1, 1.2], ['w_trommel', 5.8, 'trommel-o', 0.1, 1.2], ['w_saeumen', 5, 'saeumen', 0.1, 1.7], ['w_fase', 5, 'fase', 0.1, 1.4], ['w_rille', 6.2, 'rille', 0.1, 1.6], ['w_schweizer', 6, 'schweizer', 0.1, 1.2], ['w_schleifen', 5, 'g120', 0.1, 1.4], ['w_wasser', 3.8, 'wasser', 0.1, 1.1], ['w_trocken', 2.8, 'trocken', 0.15, 1], ['w_fein', 4.6, 'k240', 0.1, 1.3],
    ['w_rauch', 5.4, 'heraus', 0.05, 1.05], ['w_oel', 7, 'oelen', 0.05, 1.2], ['w_fertig', 5.4, 'fertig', 0.1, 1]];
  for (const q of HEUTE) F.brett(...q);
  // ---- the new ideas, with the machines of today: the block is planed, sanded all round, its corners rounded; a groove for every cut; the saw, the drum in one go; six boards as one face ----
  const I = { wege: 'ideen', vorlauf: 3.4 }; // (he comes to his place first)
  for (const q of [['w_hobeln', 3.6, 'hobeln', 0.1, 0.95, I], ['w_schliff', 3.6, 'blockrund:schleifen', 0.42, 1, I], ['w_ecken', 5.6, 'blockrund:ecken', 0.3, 0.9, I], ['w_vnut', 6, 'vnut:nuten', 0.37, 1, I], ['w_vnutende', 3.6, 'vnut:weiter', 0.05, 1, I], ['w_vkante', 4.8, 'vnut:probe', 0.3, 0.9, I],
    ['w_band', 5, 'scheibe-2', 0.1, 1.3, I], ['w_serie', 4.4, 'trommel-o', 0.2, 1.3, I], ['w_feld', 7, 'feld:bahnen', 0.12, 1.2, I]]) F.brett(...q);
  // ---- where: five workshops, the garage moves with it, the hall is built, everything rolls in ----
  const HALLEN = [['w_umzug', 'umzug', 13.6], ['w_scheune', 'scheune', 17.4], ['w_ell', 'ell', 18], ['w_lang', 'lang', 18.6], ['w_giebel', 'giebel', 17.4]];
  HALLEN.forEach(([name, id, r], i) => F.szene(name, 3.6, 3, async () => { await F.werkstatt(id); F.uhr(1040); await F.licht(); return { lauf: true, kam: rund(name, [-4, -33], 20 + i * 3, 36 + i * 3, [r, r - 1.2], 3 + r * 0.22, 1.0, 50) }; }));
  // the building films of the gable hall: stage and film of it, [step, from, to: shares of it] …, each shown for the same time; the camera goes round it as if there were no cuts
  const bau = (name, sek, film, etappen, az, el, r, ziel = [-5.6, -34.2, 1.6], nach = null) => F.szene(name, sek, 2, async () => {
    const [st, j] = film, k = film.join(); let ok = null;
    if (!GGWBAU.an || F.bau !== k) {
      if (GGWBAU.an) { GGWBAU.ende(); F.step(20, 0.05); await F.raf(3); F.step(100, 0.05); }
      await F.werkstatt(); Object.assign(GGWB.S, { film: false }); GGWB.schritt('bauen'); F.uhr(700); GGWB.bauFilm(st, true).then(r => (ok = [r]), e => (ok = [String(e)])); await F.warte(() => ok && GGWBAU.an && GGSCHAU.B, 240);
      while (GGWBAU.an && GGWBAU.S.k < j) { const w = GGWBAU.S.k, B = GGSCHAU.B; B.zu(B.N - 1); B.tf = B.D.dauer; B.springe(); B.spiel(true); if (!(await F.warte(() => GGWBAU.S.k > w, 60, 0.1))) break; F.step(12, 0.05); await F.raf(3); }
      F.bau = k; F.sag('building film', GGWBAU.S.filme[GGWBAU.S.k].id, GGSCHAU.B.N);
    }
    F.uhr(700); GGSCHAU.B.folge(false); F.step(30, 0.05); await F.licht(); const N = F.n25(name), je = N / etappen.length, A = LAGE.nach(ziel[0], ziel[1]), Z = nach ? LAGE.nach(nach[0], nach[1]) : A; let war = -1;
    return { lauf: true, je: n => {
      const q = Math.min(etappen.length - 1, Math.floor(n / je)), [i, von, bis] = etappen[q], u = (n - q * je) / je, k = n / N, B = GGSCHAU.B, s = F.sanft(k); if (q !== war) { B.zu(i); B.springe(); B.spiel(true); F.step(4, 0.04); war = q; }
      B.tf = B.D.dauer * Math.max(0.01, Math.min(0.985, von + (bis - von) * u)); B.springe(); Object.assign(GAME.P, { mode: 'orbit', tgt: [mix(A[0], Z[0], s), mix(A[1], Z[1], s), ziel[2]], az: LAGE.az(mix(az[0], az[1], k)), el, r: mix(r[0], r[1], k) });
    } };
  });
  F.filme = async () => { await F.werkstatt(); let ok = null; GGWB.schritt('bauen'); GGWB.bauFilm(0, true).then(r => (ok = [r]), e => (ok = [String(e)])); await F.warte(() => ok && GGWBAU.an && GGSCHAU.B, 240); return GGWBAU.S.filme.map((f, i) => i + ' ' + f.id + ' ' + (f.name || '')); };
  bau('w_ab', 4, [3, 1], [[1, 0.2, 0.8], [4, 0.2, 0.8]], [205, 218], 15, [12.5, 11.8], [2, 2, 1.4]);
  bau('w_rueber', 3.6, [3, 2], [[0, 0.15, 0.85]], [285, 292], 20, [25, 23], [2, -10, 1], [1.6, -19]);
  bau('w_auf', 4, [3, 3], [[1, 0.2, 0.9], [3, 0.2, 0.9]], [22, 34], 15, [13, 12.2], [1.4, -34, 1.4]);
  bau('w_pfosten', 3.2, [4, 0], [[6, 0.1, 0.92]], [20, 28], 15, [16.5, 15.8]); bau('w_balken', 3.2, [4, 0], [[12, 0.1, 0.92]], [30, 38], 16, [16.5, 15.8]);
  bau('w_sparren', 3.2, [4, 0], [[14, 0.1, 0.92]], [40, 48], 17, [16.5, 15.8]); bau('w_dach', 3.4, [4, 0], [[18, 0.1, 0.92]], [50, 58], 19, [16.5, 15.8]);
  bau('w_rollt', 3.6, [5, 0], [[0, 0.2, 0.9]], [8, 16], 11, [13, 11.5], [-3.6, -31.5, 1.2]); bau('w_rein', 4.4, [6, 0], [[0, 0.25, 0.8]], [18, 26], 13, [13, 12], [-3.6, -31, 1.2]);
  // the router, right at the juice groove, and modules on the southern slope of the roof: both in the hall as it is with the router
  F.szene('w_fraese', 6.4, 2, async () => {
    await F.werkstatt('giebel', 'halb'); F.uhr(985); Object.assign(GGWB.S, { film: true, art: 'film' }); const f = GBAU.state.items.find(q => q.typ === 'fert-fraese'); if (!GGFRAESE.zeig(f.id, { B: Object.assign({}, BRETT, { holz: 'eiche' }), film: true })) F.sag('note: no router');
    F.step(20, 0.05); await F.raf(3); const q = GGFRAESE.S.prog.schritte.find(q => q.id === 'rille'); GGFRAESE.springe(q.t + 4); GGFRAESE.lauf(true); GGFRAESE.kamera(F.frkam || 'auto'); F.step(30, 0.04); await F.licht();
    return { lauf: true, dann: async () => { GGFRAESE.springe(q.t + 4); GGFRAESE.lauf(true); GGFRAESE.tempo(10); F.step(6, 0.04); }, ende: () => GGFRAESE.zu() };
  });
  F.szene('w_sonne', 6, 3, async () => {
    if (window.GGFRAESE && GGFRAESE.S.an) { GGFRAESE.zu(); F.step(10, 0.05); await F.raf(3); }
    await F.werkstatt('giebel', 'halb'); Object.assign(GGWB.S, { film: false }); F.uhr(800); if (!GBAU.state.items.some(q => q.typ === 'vs-modul')) { const c = VSORTE.suche({ zahl: 9 }).find(p => p.art === 'dach' && /Süden/.test(p.titel)); if (c) GBAU.add('vs-modul', c.x, c.y, { az: c.az, o: { anz: '8' } }); else F.sag('note: no roof'); } F.step(16, 0.05); await F.licht();
    return { lauf: true, kam: weg('w_sonne', F.sokam ? F.sokam[0] : [[4.6, -37.6, 6.6], [2.6, -39.4, 6.2]], F.sokam ? F.sokam[1] : [[-5.4, -36.2, 2.9], [-5.8, -36, 2.8]], [52, 48]) };
  });
  F.szene('w_ende', 9.6, 3, async () => { await F.werkstatt(); F.uhr(1200); await F.licht(); return { lauf: true, kam: weg('w_ende', [[-1.6, -24.6, 1.7], [1.4, -20.5, 3.2], [5.4, -15, 7]], [[-3.2, -33, 1.4], [-3.4, -32.6, 1.3], [-4, -31.6, 0.8]]) }; });
})();
