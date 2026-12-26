// The scenes of the film „Genießen“ (kern.js): seen with one's own eyes.
(() => {
  const F = FILM, P = GAME.P, mix = (a, b, k) => a + (b - a) * k;
  // ---- on the way ----
  F.szene('e_weg', 14.4, 3, async () => {
    await F.garten('haengematte'); F.sommer();
    return F.flug({ p: [[-5.4, 3.2, 1.64], [-7.5, -0.6, 1.64], [-7.5, -4.4, 1.64], [-5.7, -8, 1.64], [-4.9, -11, 1.64], [-4.9, -13.2, 1.64]], b: [[-7.8, -3, 1.4], [-7, -8, 1.4], [-5.2, -12, 1.35], [-5.2, -15.5, 1.3], [-6, -18, 1.25], [-1.5, -15.5, 1.5], [-3, -18.5, 1.4], [-9, -16.6, 1.1]], fov: [60, 60], min: 975, gang: 'gleich', schritt: true });
  });
  F.szene('e_tuer', 3.8, 2, async () => {
    await F.garten('haengematte'); F.sommer(); F.uhr(1000); await F.genuss(); const w = F.typ('schaeferwagen'), d = DOORS[Object.keys(DOORS).find(k => k.startsWith('gbau:' + w))]; F.stell([d.pos[0], d.pos[1], (d.z || 0) + 1.0], 2.0, 0, GB3D.LIVE.get(w)); d.target = 0; await F.licht();
    return { lauf: true, davor: 6, je: n => { if (n === 16) d.target = 1; } };
  });
  F.szene('e_laterne', 3.8, 2, async () => {
    await F.garten('haengematte'); F.sommer(); F.uhr(1322); F.abend(false); await F.genuss(); const l = GBAU.state.items.filter(q => ((q.o && q.o.moebel) || []).some(m => m.d === 'laterne-haken')).map(q => [q.id, LAGE.zurueck(q.x, q.y)]).sort((a, b) => Math.hypot(a[1][0] + 4.1, a[1][1] + 15.5) - Math.hypot(b[1][0] + 4.1, b[1][1] + 15.5))[0][0];
    F.vor(l, 'Licht|Laterne', 1.35); const L = GGNUTZEN.lampen(l).map(q => q.key), alle = an => L.forEach(k => GGNUTZEN.schalte(k, an)); alle(false); F.step(20, 0.05); await F.licht(); return { lauf: true, davor: 20, dann: async () => alle(false), je: n => { if (n === 20) alle(true); } };
  });
  F.szene('e_bank', 6, 3, async () => { await F.garten('waldrandgarten'); F.sommer(); F.uhr(1090); await F.genuss(); F.vor(F.typ('stammbank'), 'Hinsetzen', 1.7); await F.licht(); return { lauf: true, davor: 6, je: n => n === 12 && F.taste('e') }; });
  // ---- from the bed to the plate ----
  const beet = async () => { GGERNTE.datum(228); GGERNTE.zeige(true); F.step(6, 0.05); await F.raf(2); const b = document.querySelector('#ggernte [data-akt="anlegen"]'); if (b) b.click(); await F.schlaf(1200); F.step(16, 0.05); GGERNTE.zeige(false); F.step(6, 0.05); };
  const pflueck = (name, s, sek, ab) => F.szene(name, sek, 1, async () => {
    await F.garten('haengematte', beet); GGERNTE.datum(228); WETTER.preset('sonnig'); WETTER.snap(); F.uhr(620); const o = GGERNTE.zustand().reif.find(q => q.s === s); GGERNTE.hin(o.key); await F.schlaf(400); F.step(14, 0.05); await F.licht();
    return { lauf: true, davor: 4, je: n => n === ab && GGERNTE.ernte(o.key) };
  });
  pflueck('e_tomate', 'tomate', 6.6, 14); pflueck('e_kraut', 'thymian', 3.8, 4);
  const KORB = [['tomate', 1.3], ['zwiebel', 0.25], ['moehre', 0.4], ['zucchini', 0.5], ['petersilie', 0.03], ['apfel', 0.9], ['erdbeere', 0.25], ['rosmarin', 0.035]];
  F.korb = () => { for (const [s, kg] of KORB) GGERNTE.E.korb.dazu(GGERNTE.Z.korb, s, kg, GGERNTE.tag()); GGERNTE.korbDa(); GGERNTE.fuelle(); GGERNTE.neu(true); F.step(2, 0.05); };
  const spielt = () => GGERNTEKUECHE.SP.L || GGERNTEKUECHE.U.warte;
  // the show in the kitchen (gg/gg_ernte_kueche.js): from its step i on, a part `von` of it gone
  const kochen = async () => { await F.garten('haengematte', beet); GGERNTE.datum(228); F.uhr(1080); if (!spielt()) { GGERNTE.Z.korb.length = 0; F.korb(); await F.fuss(); GGKOCHEN.vor('bungalow'); await F.warte(() => GGKOCHEN.zustand().zeigt, 60); await F.licht(); GGKOCHEN.koche(Math.max(0, GGKOCHEN.zustand().vorschlaege.indexOf('Gemüseeintopf'))); F.step(3, 0.05); } };
  const bis = (i, von) => { const S = GGERNTEKUECHE.SP; for (let k = 0; k < 2400 && S.L && !(S.i > i || (S.i === i && S.t > von * S.L[i].d)); k++) GAME.step(0.05); };
  const kueche = (name, sek, i, von) => F.szene(name, sek, 1, async () => { await kochen(); const n = GGERNTEKUECHE.SP.L.length; bis(i < 0 ? n + i : i, von); await F.licht(); return { lauf: true }; });
  kueche('e_waschen', 3.2, 1, 0.15); kueche('e_schneiden', 3.8, 3, 0.25); kueche('e_ruehren', 4.6, 9, 0.05);
  F.kochprobe = async i => { await kochen(); bis(i, 0.5); };
  // out to the table with the plate, along the way from the door
  const teller = async () => { await kochen(); for (let k = 0; k < 4000 && spielt(); k++) GAME.step(0.05); await F.warte(() => [...document.querySelectorAll('#doorbtn')].some(b => /nehmen/.test(b.textContent)), 30); F.taste('e'); F.step(16, 0.05); if (GGKORB.zustand().traegt !== 'teller') F.sag('note: no plate in the hand', JSON.stringify(GGKORB.zustand().teller)); };
  F.szene('e_teller', 6, 2, async () => {
    await teller(); const t = HEUTE.get('tisch').r0.c, a = LAGE.nach(6.2, 9.3), d = Math.hypot(a[0] - t[0], a[1] - t[1]), z = [t[0] + ((a[0] - t[0]) / d) * 1.3, t[1] + ((a[1] - t[1]) / d) * 1.3], N = 112; F.geh(...a, ...t, -20); await F.licht();
    return { lauf: true, davor: 6, je: n => { const k = F.ruhig(n / N); if (n <= N) F.geh(mix(a[0], z[0], k), mix(a[1], z[1], k), ...t, mix(-14, -34, k)); if (n === N + 8) F.taste('q'); } };
  });
  F.szene('e_essen', 6.4, 2, async () => { await teller(); const t = HEUTE.get('tisch').r0.c; F.geh(t[0] - 0.4, t[1] - 1.35, ...t, -30); F.step(8, 0.05); F.taste('q'); F.step(18, 0.05); F.taste('e'); F.step(4, 0.05); bis(1, 0.7); await F.licht(); return { lauf: true }; });
  // ---- at the pond ----
  F.szene('e_teich', 8, 3, async () => { await F.garten('bachgarten'); F.sommer(); return F.flug({ p: [[0.4, -15.9, 1.72], [1.4, -15.5, 1.5]], b: [[4.1, -12.9, 0.2], [4.6, -12.7, 0.3]], fov: [58, 54], min: 930, gang: 'gleich' }, { davor: 50 }); });
  F.szene('e_fuesse', 6.4, 3, async () => { await F.garten('bachgarten'); F.sommer(); return F.flug({ p: [[2.3, -10.3, 1.55], [2.8, -10.9, 1.0], [2.95, -11.1, 0.78]], b: [[4.0, -13.4, 0.0], [3.8, -13.0, -0.05], [3.7, -12.8, -0.1]], fov: [58, 58], min: 935, gang: 'sanft' }, { davor: 50, je: n => { if (n % 45 === 30) for (const q of [0, 0.3]) window.GGTEICH && GGTEICH.ring && GGTEICH.ring(...LAGE.nach(3.5 + q, -14.7), 1.2); } }); });
  // an insect followed softly by a camera that stands still beside it: [metres away, its height over it, fov]
  const folgt = (wer, ab, fov, weich = 0) => {
    let z = null, K = null; const alle = () => INSEKTEN.debug.tiere().filter(wer);
    return { sucht: () => { const L = alle(); if (!L.length) return false; const t = L.sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0], n = t.n && Math.abs(t.n[2]) < 0.75 ? t.n : [P.x - t.x, P.y - t.y, 0], l = Math.hypot(n[0], n[1]) || 1; z = [t.x, t.y, t.z]; K = [t.x + (n[0] / l) * ab[0], t.y + (n[1] / l) * ab[0], t.z + ab[1]]; return true; },
      je: () => { const L = INSEKTEN.debug.tiere(); let b = null; for (const t of L) { const d = Math.hypot(t.x - z[0], t.y - z[1], t.z - z[2]); if (wer(t, true) && (!b || d < b.d)) b = { d, t }; } if (b && b.d < 1.2) z = [mix(z[0], b.t.x, weich), mix(z[1], b.t.y, weich), mix(z[2], b.t.z, weich)]; }, kam: () => [...K, ...z, fov, 0.02] };
  };
  const insekt = (name, sek, garten, i, min, zwing, wer, ab, fov, weich = 0) => F.szene(name, sek, 2, async () => {
    await F.garten(garten); F.sommer(); F.uhr(min); const w = Array.isArray(i) ? LAGE.nach(i[0], i[1]) : null, p = w ? { x: w[0], y: w[1], yaw: LAGE.az(i[2]) } : GGFERTIG.platz(i); await F.fuss(p.x, p.y, p.yaw); F.geh(p.x, p.y, p.x + Math.sin((p.yaw * Math.PI) / 180), p.y + Math.cos((p.yaw * Math.PI) / 180), -8);
    INSEKTEN.debug.halte(0); INSEKTEN.debug.neu(); for (const [k, n] of zwing) INSEKTEN.debug.zwinge(k, n); F.step(60, 0.1); await F.licht(); const V = folgt(wer, ab, fov, weich);
    return { lauf: true, je: V.je, kam: V.kam, dann: async () => { if (!(await F.warte(V.sucht, 90, 0.1))) F.sag('note: nobody', name, JSON.stringify(INSEKTEN.stand().zahl)); INSEKTEN.debug.halte(sek + 9); } };
  });
  insekt('e_libelle', 5.4, 'bachgarten', [4.0, -16.0, 0], 925, [['mosaik', 3]], (t, da) => t.id === 'mosaik' && (da || t.st === 'steht'), [0.62, 0.2], 28, 0.35);
  // blossoms one sees freely from close by, the camera's back to the sun: [blossom, eye] of those whose kind fits; some of the insects are set down there at once
  const bluete = (wer, D, h) => {
    const sun = ((DN.state.sunAz || 200) * Math.PI) / 180, L = INSEKTEN.debug.bluehend().filter(o => wer.test(o.art) && o.z - F.g(o.x, o.y) > 0.12 && Math.hypot(o.x - P.x, o.y - P.y) < 9); let b = null;
    for (let i = 0; i < Math.min(L.length, 160); i++) { const o = L[Math.floor(i * Math.max(1, L.length / 160))]; for (const k of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const w = sun + k, e = [o.x + Math.sin(w) * D, o.y + Math.cos(w) * D, o.z + h], q = o.z - F.g(o.x, o.y) - Math.abs(k) * 0.12 + L.filter(p => Math.hypot(p.x - o.x, p.y - o.y) < 0.35).length * 0.006; if (b && q <= b.q) continue; if (F.verdeckt(e, [o.x, o.y, o.z + 0.015], 0.03)) continue; b = { q, o, e }; } }
    return b;
  };
  // the lavender hedges of the scent garden: the tips of the spikes of the one nearest to a place of the drawing are felt from above, there the insects go; one stands before it, looking towards azimuth az
  let aehren = null;
  const lavendel = async (x, y, az) => {
    await F.garten('duftgarten'); F.sommer(); F.uhr(915); const o = LAGE.nach(x, y), it = GBAU.state.items.filter(q => q.typ === 'hecke-frei' && q.o.hecke === 'lavendel').sort((a, b) => Math.hypot(a.x - o[0], a.y - o[1]) - Math.hypot(b.x - o[0], b.y - o[1]))[0]; await F.warte(() => GB3D.LIVE.get(it.id), 60);
    const L = GB3D.LIVE.get(it.id), B = new THREE.Box3().setFromObject(L.group), q = new THREE.Raycaster(), T = []; for (let i = 0; i < 700; i++) { const u = B.min.x + (B.max.x - B.min.x) * ((i * 0.6180339) % 1), z = B.min.z + (B.max.z - B.min.z) * ((i * 0.7548777) % 1); q.set(new THREE.Vector3(u, B.max.y + 0.5, z), new THREE.Vector3(0, -1, 0)); const h = q.intersectObject(L.group, true)[0]; if (h) T.push([h.point.x, -h.point.z, h.point.y]); }
    T.sort((a, b) => b[2] - F.g(b[0], b[1]) - (a[2] - F.g(a[0], a[1]))); if (!aehren) INSEKTEN.quelle((x, y, r) => (aehren || []).filter(p => Math.abs(p[0] - x) < r && Math.abs(p[1] - y) < r).map(p => ({ x: p[0], y: p[1], z: p[2], art: 'lavendel', n: [0, 0, 1], r: 0.005 }))); { const hoch = p => p[2] - F.g(p[0], p[1]), oben = T.length ? hoch(T[0]) : 0; aehren = T.filter(p => hoch(p) > 0.62 * oben); } F.sag('Lavendel', LAGE.zurueck(it.x, it.y).map(v => v.toFixed(1)).join(' '), T.length, aehren.length, T.length ? (T[0][2] - F.g(T[0][0], T[0][1])).toFixed(2) : '');
    const m = aehren[0] || [it.x, it.y], w = ((az + 180) * Math.PI) / 180; await F.fuss(m[0] + Math.sin(w) * 1.5, m[1] + Math.cos(w) * 1.5, az); INSEKTEN.debug.halte(0); INSEKTEN.debug.neu();
  };
  // (a bed for butterflies, „Falter“ of the plantings, on the first of August: coneflowers, phlox, yarrow; some of them sit there with open wings, the others flutter from one blossom to the next)
  F.szene('e_falter', 5, 2, async () => {
    await F.garten(null); F.tag(8, 1, 900); const id = GGZEICHNEN.neu('beet-frei', [[-7.6, -5.4], [-4.6, -4.6], [-2.2, -6.2], [-2.4, -8.8], [-5, -9.6], [-7.8, -8.2]].map(q => LAGE.nach(...q)), { pflanzung: 'falter' }); await F.warte(() => GB3D.LIVE.get(id), 90);
    const o = LAGE.nach(-6.6, -11.2), z = LAGE.nach(-4.9, -7); await F.fuss(o[0], o[1], (Math.atan2(z[0] - o[0], z[1] - o[1]) * 180) / Math.PI); INSEKTEN.debug.halte(0); const WER = ['pfauenauge', 'fuchs_kl', 'zitronenfalter', 'weissling']; for (const k of ['biene', 'hummel', 'schwebfliege', ...WER]) INSEKTEN.debug.zwinge(k, 0);
    for (let i = 0, war = -1, still = 0; i < 90 && still < 3; i++) { INSEKTEN.debug.neu(); F.step(6, 0.05); await F.raf(2); await F.schlaf(400); const nun = INSEKTEN.debug.bluehend().filter(q => /sonnenhut/.test(q.art)).length; still = nun > 0 && nun === war ? still + 1 : 0; war = nun; } await F.licht(); // (a bed comes kind by kind)
    // the umbels of the yarrow lie flat like a plate: on the highest of a dense group sits the peacock, two tortoiseshells near it; seen from above, the sun behind the camera
    const N = F.n25('e_falter'); let b = null;
    return { lauf: true, dann: async () => {
      const S = INSEKTEN.debug.bluehend().filter(q => q.art === 'schafgarbe'), ab = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), sun = ((DN.state.sunAz || 200) * Math.PI) / 180;
      const L = S.filter(p => !S.some(q => q !== p && ab(p, q) < 0.09 && q.z > p.z)).map(p => ({ p, n: S.filter(q => ab(p, q) < 0.24).length + p.z })).sort((a, b) => b.n - a.n);
      for (const { p } of L.slice(0, 40)) { for (const k of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const e = [p.x + Math.sin(sun + k) * 0.6, p.y + Math.cos(sun + k) * 0.6, p.z + 0.62]; if (!F.verdeckt(e, [p.x, p.y, p.z + 0.03], 0.03)) { b = { p, e }; break; } } if (b) break; }
      F.sag('yarrow', S.length, L.length, b ? JSON.stringify(LAGE.zurueck(b.p.x, b.p.y)) : 'none'); if (!b) return; for (const k of WER) INSEKTEN.debug.zwinge(k, k === 'fuchs_kl' ? 2 : k === 'pfauenauge' ? 1 : 0);
      const auf = p => Object.assign({}, p, { z: p.z + 0.016 }); INSEKTEN.debug.landet('pfauenauge', auf(b.p), true); for (const q of S.filter(q => ab(q, b.p) > 0.1 && ab(q, b.p) < 0.26 && !S.some(w => w !== q && ab(w, q) < 0.05 && w.z > q.z)).slice(0, 2)) INSEKTEN.debug.landet('fuchs_kl', auf(q), true); INSEKTEN.debug.halte(20); F.step(8, 0.05);
    }, kam: n => { if (!b) return null; const k = n / N; return [b.e[0], b.e[1], b.e[2] - 0.06 * k, b.p.x, b.p.y, b.p.z + 0.01, mix(25, 22, k), 0.02]; } };
  });
  F.szene('e_biene', 5, 2, async () => {
    await lavendel(1.2, -12.2, 10); INSEKTEN.debug.zwinge('biene', 5); INSEKTEN.debug.zwinge('hummel', 3); F.step(40, 0.1); await F.licht();
    const b = bluete(/lavendel/, 0.3, 0.1); F.sag('lavender', INSEKTEN.debug.bluehend().filter(o => o.art === 'lavendel').length, b ? b.q.toFixed(2) : 'none'); if (!b) return {};
    return { lauf: true, dann: async () => { INSEKTEN.debug.landet('hummel', b.o); for (const o of INSEKTEN.debug.bluehend().filter(o => o !== b.o && o.art === 'lavendel' && Math.hypot(o.x - b.o.x, o.y - b.o.y) < 0.5).slice(0, 3)) INSEKTEN.debug.landet('biene', o); F.step(10, 0.05); INSEKTEN.debug.halte(20); }, kam: n => { const k = n / F.n25('e_biene'); return [b.e[0], b.e[1], b.e[2] + 0.02 * k, b.o.x, b.o.y, b.o.z + 0.005, mix(27, 23, k), 0.02]; } };
  });
  // ---- the hammock ----
  F.szene('e_matte', 9.6, 3, async () => {
    await F.garten('haengematte'); F.sommer(); F.uhr(900); await F.genuss(); const L = GB3D.LIVE.get(F.typ('haengematte')), n = GBINNEN.nutzenR(L.B.innen.raum, L.B.innen.liste)[0], a = GB3D.toSite(L.r, n.x, n.y), s = GB3D.toSite(L.r, n.x, n.y + 1); F.geh(...s, ...a, -14); await F.licht();
    return { lauf: true, davor: 8, je: i => { if (i === 14) F.taste('e'); if (i === 100) GGVERWEILEN.stups(); if (i > 90 && i < 190) P.pitch += 0.42; if (i === 175) GGVERWEILEN.stups(); } };
  });
  // ---- four seasons ----
  F.szene('e_fruehling', 8, 3, async () => { await F.garten('haengematte'); return F.flug({ p: [[-1.4, -14.4, 1.66], [-3.3, -16.3, 1.6]], b: [[-7.4, -21.4, 2.3], [-8.0, -22.0, 2.9]], fov: [60, 57], min: 945, tag: [5, 2], gang: 'gleich' }, { davor: 60 }); });
  F.szene('e_sommer', 8, 3, async () => { await F.garten('haengematte'); return F.flug(F.platz(0, { min: 950, tag: [7, 18], weg: [-0.9, 0.9] }), { davor: 60 }); });
  F.szene('e_herbst', 9, 3, async () => { await F.garten('waldrandgarten'); return F.flug({ p: [[-0.4, -27.6, 1.62], [-0.9, -26.9, 1.6]], b: [[-4.2, -14, 1.35], [-4.7, -14, 1.3]], fov: [64, 62], min: 930, tag: [10, 24], wetter: 'regen', gang: 'gleich' }, { davor: 90 }); });
  F.szene('e_winter', 6, 3, async () => { await F.garten('haengematte'); return F.flug({ p: [[-2.6, -15.6, 1.7], [-3.4, -15.0, 1.62]], b: [[-8.3, -11, 1.5], [-8.3, -11, 1.45]], fov: [54, 50], min: 1005, tag: [1, 18], wetter: 'schnee', gang: 'gleich' }, { davor: 120 }); });
  F.szene('e_ofen', 6, 3, async () => {
    await F.garten('haengematte'); const w = F.typ('schaeferwagen'), Q = F.haus(w, [-0.62, -0.75, 2.3], [-0.55, -0.5, 2.15], [0.3, 1.05, 1.62], [0.1, 1.05, 1.42]); F.tag(1, 18, 1010, 'schnee'); F.tourAus();
    const a = GGNUTZEN.acts(w).map(k => KERN.acts().find(q => q.id === k)).filter(Boolean).find(q => { const p = q.pos(); if (!p) return false; Object.assign(P, { x: p[0], y: p[1] }); const l = q.label(); return l && /Ofen|Holz|Feuer/.test(l); }); if (a) a.run(); else F.sag('note: no stove act'); F.step(20, 0.05);
    return F.flug({ welt: true, p: Q.slice(0, 2), b: Q.slice(2), fov: [66, 60], min: 1010, tag: [1, 18], wetter: 'schnee', gang: 'gleich' }, { davor: 80 });
  });
  // ---- the evening ----
  F.szene('e_dreh', 8.4, 3, async () => { await F.garten('tafelgarten'); F.sommer(); F.abend(false); const N = F.n25('e_dreh'); return F.flug({ p: [[-10.4, -2.2, 1.78], [-9.8, -2.9, 1.72]], b: [[-1.5, -9.6, 0.9], [-1.2, -9.8, 0.9]], fov: [60, 58], min: 1165, gang: 'gleich' }, { je: n => { const k = n / N; F.uhr(mix(1165, 1335, k)); if (k > 0.55 && !F.offen.an) { F.offen.an = true; GGFERTIG.abend(true); } } }); });
  F.szene('e_tisch', 7, 3, async () => { await F.garten('waldrandgarten'); F.sommer(); F.abend(true); return F.flug({ p: [[-6.0, -10.6, 1.68], [-7.2, -11.5, 1.5]], b: [[-10.2, -13.8, 1.0], [-10.3, -14, 1.0]], fov: [58, 54], min: 1330, gang: 'gleich' }, { davor: 80 }); });
  F.szene('e_feuer', 6.4, 2, async () => { await F.garten('tafelgarten'); F.sommer(); F.uhr(1330); F.abend(true); await F.genuss(); F.vor(F.typ('feuerkorb'), 'Holz|Feuer|löschen|Glut', 1.75); for (const k of [...GGFEUER.Q.keys()]) GGFEUER.loesche(k); F.step(60, 0.05); await F.licht();
    const q = [...GGFEUER.Q.values()].find(q => q.id === F.typ('feuerkorb')); return { lauf: true, davor: 10, je: n => { if (n === 14) { if (q) { GGFEUER.einlegen(q.key || 'x'); GGFEUER.anzuenden(q.key); } else F.taste('e'); } } };
  });
  F.szene('e_gaeste', 9, 2, async () => {
    await F.garten(null); F.sommer(); F.tourAus(); GGGAESTE.lade('grill', 8, { k: 5, still: true }); await F.warte(() => GGGAFIG.S.da >= GGGAESTE.S.F.G.length, 240, 0.0001); const G = GGGAESTE.S.F; G.wirt = null; GBGAESTE.durch(G, 21 * 60 + 40); G.E.length = 0; for (const f of GGGAESTE.S.figs) if (f) f.bz = undefined; F.step(10, 0.05); await F.licht();
    const q = G.G.map(a => [a.x, a.y]).sort((a, b) => a[0] - b[0]), m = [q[q.length >> 1][0], G.G.map(a => a.y).sort((a, b) => a - b)[q.length >> 1]], N = F.n25('e_gaeste'); F.sag('Gäste', JSON.stringify(G.G.map(a => LAGE.zurueck(a.x, a.y).map(v => +v.toFixed(1)))));
    return { lauf: true, kam: n => { const w = ((266 + (9 * n) / N) * Math.PI) / 180, x = m[0] + Math.sin(w) * 5.4, y = m[1] + Math.cos(w) * 5.4; return [x, y, F.g(x, y) + 1.65, m[0], m[1], F.g(...m) + 0.95, 56]; } };
  });
  F.szene('e_gluehw', 7, 2, async () => {
    await F.garten('bachgarten'); F.tag(6, 24, 1385); INSEKTEN.debug.lage({ wind: 0.5, T: 16 }); const [t] = STREAM.loc(LAGE.C[0], LAGE.C[1]), o = STREAM.cOff(t), p = STREAM.wpt(t, o + 5.5), q = STREAM.wpt(t + 9, o); await F.fuss(p[0], p[1]); F.geh(...p, ...q, -7); INSEKTEN.debug.neu(); F.step(60, 0.1); await F.licht();
    const N = F.n25('e_gluehw'), yaw = P.yaw; return { lauf: true, kam: n => { const w = ((yaw + 9 * (n / N - 0.5)) * Math.PI) / 180, z = P.feet + 1.5; return [P.x, P.y, z, P.x + Math.sin(w) * 9, P.y + Math.cos(w) * 9, z - 0.75, 40]; } };
  });
  F.szene('e_sterne', 10.4, 3, async () => { await F.garten('sternengarten'); return F.flug({ p: [[-4.9, -2.4, 1.6], [-5.1, -2.6, 1.55]], b: [[-8.4, -5.6, 0.7], [-8.8, -6, 1.6], [-11, -9, 6], [-13, -12, 12.5]], fov: [60, 68], min: 1436, tag: [8, 12], wetter: 'klar', gang: 'sanft' }, { davor: 90 }); });
  F.szene('e_schluss', 9, 3, async () => { await F.garten('sternengarten'); return F.flug({ p: [[-3.4, -9.6, 1.66], [-4.4, -8.6, 1.6]], b: [[-9.2, -4.8, 0.95], [-9.4, -4.6, 0.95]], fov: [58, 54], min: 345, tag: [6, 14], wetter: 'still', gang: 'gleich' }, { davor: 80 }); });
  // ---- tea and the garden book, swing, boule, the open-air cinema, the sauna in the snow ----
  const bung = (...A) => { const b = BUILD.bungalow.descs[0].b, a = (b.az * Math.PI) / 180; return A.map(([x, y, z]) => [b.c[0] + x * Math.sin(a) - y * Math.cos(a), b.c[1] + x * Math.cos(a) + y * Math.sin(a), z]); };
  F.szene('e_tee', 7, 3, async () => { await F.garten('haengematte'); F.sommer(); const Q = bung([1.45, -0.5, 1.58], [0.0, -0.05, 1.22], [-1.35, 0.9, 0.74], [-1.35, 1.0, 0.56]); return F.flug({ welt: true, p: Q.slice(0, 2), b: Q.slice(2), fov: [62, 52], min: 1040, gang: 'sanft' }, { davor: 60 }); });
  // the garden book, in the hammock: two pages turned
  F.szene('e_buch', 7.4, 2, async () => {
    await F.garten('haengematte'); F.sommer(); F.uhr(912); await F.genuss(); const L = GB3D.LIVE.get(F.typ('haengematte')), n = GBINNEN.nutzenR(L.B.innen.raum, L.B.innen.liste)[0], a = GB3D.toSite(L.r, n.x, n.y), s = GB3D.toSite(L.r, n.x, n.y + 1); for (let v = 0; v < 5 && !PLAY.seat; v++) { F.geh(...s, ...a, -14); await F.licht(); F.step(20, 0.05); await F.druecke('Hinlegen'); F.step(20, 0.05); } if (!PLAY.seat) F.sag('note: does not lie in the hammock'); F.step(90, 0.05);
    await F.warte(() => GGBUCH.offen || GGBUCH.auf(), 40); await F.warte(() => GGBUCH.offen, 40); GGBUCH.gehe(4); await F.warte(() => GGBUCH.offen, 20); F.step(30, 0.05); await F.licht(); return { lauf: true, davor: 10, je: i => { if (i === 60 || i === 136) GGBUCH.blaettern(1); } };
  });
  // a thing of „Spiel und Spaß“ on the free lawn, used by the walker; a camera of our own beside it
  let spass = 0;
  const ding = typ => Object.defineProperty(async () => { const p = typ === 'freiluftkino' ? LAGE.nach(2.1, -10.1) : LAGE.nach(3, -13); spass = GBAU.add(typ, p[0], p[1], { az: LAGE.az(typ === 'freiluftkino' ? 20 : 180), o: {} }); GG.waehle(null); F.step(20, 0.05); await F.warte(() => GB3D.LIVE.get(spass) && GGSPASS.ding(spass), 90); F.step(4, 0.05); }, 'name', { value: typ });
  const steht = (x, y, tx, ty, h = 0) => { const L = GB3D.LIVE.get(spass), a = GB3D.toSite(L.r, x, y), b = GB3D.toSite(L.r, tx, ty); Object.assign(P, { x: a[0], y: a[1], feet: L.gz + h, vz: 0, air: false, pitch: -4 }); P.yaw = P.body = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI; };
  F.szene('e_schaukel', 5, 2, async () => {
    await F.garten('haengematte', ding('riesenschaukel')); F.sommer(); F.uhr(1272); await F.genuss(); await F.licht(); const S = () => GGSPASS.ding(spass).z.S;
    for (let v = 0; v < 5 && !PLAY.seat; v++) { await F.warte(() => GB3D.LIVE.get(spass) && GGSPASS.ding(spass), 60); steht(0, -1.1, 0, 3); F.step(8, 0.05); await F.druecke('chaukel'); F.step(20, 0.05); } if (!PLAY.seat) F.sag('note: does not sit on the swing');
    return { lauf: true, dann: async () => { await F.warte(() => GGSPASS.ding(spass), 20); S().phi = -0.62; S().w = 0; }, je: () => { if (!GGSPASS.ding(spass)) return; const s = S(); if (Math.abs(s.phi) < 0.05 && Math.abs(s.w) < 1.2) s.w *= 1.03; } };
  });
  const bahn = async () => {
    const p = LAGE.nach(-5, -10); spass = GBAU.add('boulebahn', p[0], p[1], { az: LAGE.az(180), o: {} }); const K = GB3D.LIVE; GG.waehle(null); F.step(20, 0.05); await F.warte(() => K.get(spass) && GGSPASS.ding(spass), 90);
    const S = K.get(spass), e = (x, y) => GB3D.toSite(S.r, x, y), h = Math.max(3, S.B.h ? 5 : 5); for (const x of [-2.4, 2.4]) GGZEICHNEN.neu('lichterkette-frei', [e(x, -h), e(-x * 0.2, 0), e(x, h)], {}, {}); F.step(20, 0.05);
  };
  F.szene('e_boule', 6.4, 2, async () => {
    await F.garten(null, bahn); F.sommer(); F.uhr(1312); F.abend(true); await F.genuss(); await F.licht(); await F.warte(() => GB3D.LIVE.get(spass) && GGSPASS.ding(spass), 90); const X = () => GGSPASS.ding(spass), kr = GB3D.LIVE.get(spass).B.spass.kreis; for (let v = 0; v < 4 && GGSPASS.S.nutzt !== 'boulebahn'; v++) { steht(kr[0], kr[1] - 0.6, 0, 5); F.step(8, 0.05); await F.druecke('Boule'); } if (GGSPASS.S.nutzt !== 'boulebahn') F.sag('note: does not play');
    const ev = art => window.dispatchEvent(new KeyboardEvent(art, { key: 'e', code: 'KeyE', bubbles: true })), wirf = async (sek, d) => { P.yaw = X().az - 90 + d; ev('keydown'); F.step(Math.round(sek / 0.05), 0.05); ev('keyup'); await F.warte(() => GGSPASS.LAUF.size === 0, 30, 0.1); F.step(6, 0.05); };
    await wirf(0.75, -1.5); await wirf(0.78, 0.6); await wirf(0.7, -2.2); await F.licht(); P.yaw = X().az - 90 + 1.1; GAME.setView3(true);
    const da = X().z.Q.filter(q => q.da), m = da.length ? [0, 1].map(i => da.reduce((s, q) => s + (i ? q.y : q.x), 0) / da.length) : [0, kr[1] + 4.4]; F.sag('boules', da.length, m.map(v => v.toFixed(2)).join(' ')); const Q = F.haus(spass, [-2.6, kr[1] - 1.9, 1.75], [m[0] - 0.8, m[1] - 1.7, 1.05], [0.2, kr[1] + 1.2, 0.85], [m[0], m[1] + 0.1, 0.05]), N = F.n25('e_boule');
    return { lauf: true, je: n => { if (n === 16) ev('keydown'); if (n === 36) ev('keyup'); }, kam: n => { const k = F.sanft(Math.max(0, (n / N - 0.24) / 0.6)); return [...Q[0].map((v, i) => mix(v, Q[1][i], k)), ...Q[2].map((v, i) => mix(v, Q[3][i], k)), 54]; } };
  });
  F.szene('e_kino', 7.6, 3, async () => {
    await F.garten('haengematte', ding('freiluftkino')); F.sommer(); F.abend(true); F.uhr(1428); await F.genuss(); const sp = GB3D.LIVE.get(spass).B.spass, [sx, sy] = sp.plaetze[2], sg = sp.segel, pj = sp.projektor; steht(sx, sy + 0.75, sg[0], sg[1]); F.step(8, 0.05); F.taste('e'); F.step(16, 0.05); F.taste('e'); F.step(4, 0.05);
    const X = GGSPASS.ding(spass); X.z.stelle = 31; GGSPFILM.stopp(X); GGSPFILM.start(X); F.step(24, 0.05); await F.licht(); const Q = F.haus(spass, [-1.5, pj[1] + 1.7, 1.85], [-1.1, pj[1] + 0.5, 1.62], [0, sg[1] + 1, 1.35], [0, sg[1] + 0.6, 1.4]), N = F.n25('e_kino');
    return { lauf: true, kam: n => { const k = n / N; return [...Q[0].map((v, i) => mix(v, Q[1][i], k)), ...Q[2].map((v, i) => mix(v, Q[3][i], k)), 58]; } };
  });
  F.szene('e_sauna', 7, 3, async () => {
    const sauna = async () => { const p = LAGE.nach(2.5, -14); spass = GBAU.add('fass-sauna', p[0], p[1], { az: LAGE.az(215), o: {} }); GG.waehle(null); F.step(20, 0.05); };
    await F.garten('haengematte', sauna); F.tag(1, 20, 1018, 'schnee'); const a = GGNUTZEN.acts(spass).map(k => KERN.acts().find(q => q.id === k)).filter(Boolean).find(q => { const p = q.pos(); if (!p) return false; Object.assign(P, { x: p[0], y: p[1], feet: F.g(p[0], p[1]) }); const l = q.label(); return l && /Ofen|Holz|Feuer/.test(l); }); if (a) a.run(); else F.sag('note: no stove in the sauna'); F.step(20, 0.05);
    const Q = F.haus(spass, [-2.2, 6.9, 1.7], [-1.3, 5.5, 1.6], [0.1, 0.2, 1.15], [0, 0.4, 1.15]); return F.flug({ welt: true, p: Q.slice(0, 2), b: Q.slice(2), fov: [50, 48], min: 1018, tag: [1, 20], wetter: 'schnee', gang: 'gleich' }, { davor: 100 });
  });
  // the lamps of the garden going on, one after the other
  F.szene('e_laternen', 6.4, 3, async () => {
    await F.garten('waldrandgarten'); F.sommer(); F.uhr(1346); F.abend(false); F.step(10, 0.05); const L = GBAU.state.items.flatMap(q => GGNUTZEN.lampen(q.id).map(l => [l.key, ...LAGE.zurueck(q.x, q.y)])).sort((a, b) => Math.hypot(a[1] + 3, a[2] + 3) - Math.hypot(b[1] + 3, b[2] + 3)); for (const [k] of L) GGNUTZEN.schalte(k, false); F.sag('lamps', L.length);
    return F.flug({ p: [[-3.6, -1.2, 1.9], [-4.2, -3.4, 1.72]], b: [[-4.8, -11.5, 1.0], [-4.9, -12, 1.0]], fov: [64, 62], min: 1346, gang: 'gleich' }, { davor: 40, dann: async () => { for (let i = 0; i < 2; i++) { for (const [k] of L) GGNUTZEN.schalte(k, false); F.step(14, 0.05); } }, je: n => { const i = Math.floor((n - 18) / 9); for (let k = 0; k <= Math.min(i, L.length - 1); k++) if (!L[k].an) { L[k].an = true; GGNUTZEN.schalte(L[k][0], true); } } });
  });
})();
