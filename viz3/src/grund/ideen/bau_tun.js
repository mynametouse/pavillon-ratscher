// ===================== planer: what one does with a thing out of a picture (BAUTUN, pure) =====================
// Falko, 1.1.2027 (F23). bau_orte.js has found where on a thing one could sit, what of it shines and burns. Here the kind of thing says what of that is meant: a planter is as high as a bench.
//   BAUTUN.nutzen(orte, was, [x, y, z]) → { nutzen, licht, daemmer }      was: a concept (id_worte.js), '' if nobody knows      [x, y, z]: so many times as broad, as deep and as high as it was made
//     nutzen: what gg/gg_dinge_daten.js calls so, and with it all the rest goes by itself: „Hinsetzen“, the lamp at dusk, the fire (gg/gg_nutzen.js), the guests, „Genießen“
//     licht: its flames and halos, as parts of a built thing (gg/gg_dinge.js lichter)      daemmer: it comes on by itself when it gets dark
//   BAUTUN.gang(orte, was, [x, y, z]) → { fest, boeden, tueren } or null      one walks into it: what stops one there, what one stands on, and its doors as gbau/gb_3d.js hangs them:
//     [{ key: its leaf's bodies, x, y: its hinge, dreh: the way the leaf lies, w, z0, z1, sign: +1 it turns counter-clockwise seen from above, schiebt: it slides so far }]
export const BAUTUN = (() => {
  const { max, min, round, floor, hypot, PI } = Math,
    grenze = (v, a, b) => max(a, min(b, v)),
    r3 = v => round(v * 1000) / 1000;
  // A planter is as high as a bench. What kind of thing it is (a concept of id_worte.js) says whether one sits on it; of what is no seat and no planter only what has a back counts
  const SITZT = new Set(['bank', 'baumbank', 'stammbank', 'holzsessel', 'bistro', 'esstisch', 'picknicktisch', 'lounge', 'paletten', 'strandkorb', 'schaukel', 'haengesessel', 'liege', 'haengematte', 'kissen', 'kino']), // prettier-ignore
    LIEGT = new Set(['liege', 'haengematte']),
    OFFEN = new Set(['pergola', 'pavillon', 'gartenhaus', 'orangerie', 'gewaechshaus', 'altglas', 'sauna', 'teehaus', 'wagen', 'jurte', 'baumhaus', 'rosenbogen', 'feuerstelle', 'schirm', 'segel', 'ding', '']), // prettier-ignore
    BRENNT = new Set(['feuerstelle', 'feuerschale', 'kamin', 'grill', 'pizzaofen', 'aussenkueche', 'fackel', 'kerze']);
  // nutzen(that, was, [x, y, z]: so many times as broad, as deep and as high as it was made) → { nutzen: as gg_dinge_daten.js has it, licht: its flames and halos (gg_dinge.js lichter), daemmer: it
  // comes on by itself at dusk }
  function nutzen(t, was = '', [kx, ky, kz] = [1, 1, 1]) {
    const N = [],
      LI = [],
      p3 = ([x, y, z]) => [r3(x * kx), r3(y * ky), r3(z * kz)];
    if (!t) return { nutzen: N, licht: LI, daemmer: false };
    const sitzt = SITZT.has(was),
      gut = s => {
        // (a bench in a wagon is as high as a bench over the wagon's floor)
        const h = (s.at[2] - (s.fuss || 0)) * kz,
          [a, b] = [s.breit * min(kx, ky), s.tief * min(kx, ky)];
        if (h < 0.2 || h > 0.95) return false;
        if (t.gefragt) return true;
        if (sitzt) return a >= (was === 'schaukel' ? 0.28 : 0.34) && b >= (was === 'schaukel' ? 0.16 : 0.24) && (s.lehne > 0.3 || s.weich || min(a, b) < 0.56); // prettier-ignore
        // (in an arbour a board as long and as high as a bench is one, with a back or without)
        return OFFEN.has(was) && (s.lehne > 0.35 * s.breit || (a > 0.95 && b < 0.62)) && a >= 0.38 && a < 3.4 && b >= 0.3 && b < 0.85 && h > 0.34 && h < 0.6; // prettier-ignore
      };
    let S = t.sitze.filter(gut);
    // (beside a chair with a back what is lower and has none is for the feet)
    const lehnt = S.filter(s => s.lehne > 0.3);
    if (!t.gefragt && lehnt.length) S = S.filter(s => s.lehne > 0.3 || !lehnt.some(q => q.at[2] - s.at[2] > 0.05 && hypot(q.at[0] - s.at[0], q.at[1] - s.at[1]) < 1.3)); // prettier-ignore
    if (!S.length && !t.gefragt && (was === 'haengesessel' || was === 'haengematte') && t.mitte) S = [{ at: t.mitte, yaw: 0, breit: 0.6, tief: 0.6, lehne: 1 }]; // prettier-ignore
    for (const s of S) {
      const a = p3(s.at),
        w = (s.yaw * PI) / 180,
        // (along a hammock, along a lounger)
        liegt = s.liegt || (!t.gefragt && LIEGT.has(was));
      if (liegt) {
        const quer = !s.liegt && s.lehne < 0.3 && s.breit > s.tief;
        N.push({ art: 'liegen', at: [a[0], a[1]], eye: r3(a[2] + 0.3), yaw: quer ? (s.yaw + 90) % 360 : s.yaw }); // prettier-ignore
        continue;
      }
      const b = s.breit * hypot(Math.cos(w) * kx, Math.sin(w) * ky),
        n = grenze(floor((b - 0.04) / 0.55), 1, 5);
      for (let i = 0; i < n && N.length < 12; i++) {
        const q = ((i + 0.5) / n - 0.5) * b;
        N.push({ art: 'sitzen', at: [r3(a[0] + Math.cos(w) * q), r3(a[1] - Math.sin(w) * q)], eye: r3(a[2] + 0.76), yaw: s.yaw }); // prettier-ignore
      }
    }
    let [F, L] = [t.feuer || [], t.lichter || []];
    // embers are no lamp; a bowl in which nothing burns in the picture is one to burn something in
    if (!t.gefragt && BRENNT.has(was)) {
      if (!F.length && L.length) ((F = [L[0]].map(q => ({ at: q.at, r: grenze(q.r, 0.05, 0.4), h: grenze(3 * q.r, 0.12, 0.7) }))), (L = [])); // prettier-ignore
      if (!F.length && (was === 'feuerschale' || was === 'feuerstelle') && t.mitte) F = [{ at: t.mitte, r: grenze(0.2 * min(t.mass[0], t.mass[2]), 0.1, 0.35), h: 0.5 }]; // prettier-ignore
    }
    // a flame as small as a candle's is a light
    const kerze = F.filter(q => q.r < 0.08 && q.h < 0.2),
      feuer = F.filter(q => !kerze.includes(q)),
      k = min(kx, ky, kz);
    for (const q of feuer) {
      const c = p3(q.at),
        [r, h] = [q.r * k, q.h * kz];
      LI.push({ t: 'lohe', c, r, h }, { t: 'hof', c: [c[0], c[1], r3(c[2] + 0.1)], s: r3(grenze(4 * r, 0.3, 1.6)), rot: true }, { t: 'funken', c, r, n: 4 }); // prettier-ignore
    }
    if (feuer.length) N.push({ art: 'feuer', at: p3(feuer[0].at) });
    for (const q of kerze) {
      const c = p3(q.at);
      LI.push({ t: 'lohe', c, r: grenze(q.r * k * 0.35, 0.006, 0.02), h: grenze(q.h * kz, 0.03, 0.12) }, { t: 'hof', c: [c[0], c[1], r3(c[2] + 0.03)], s: 0.42, k: 0.8 }); // prettier-ignore
    }
    for (const q of L) LI.push({ t: 'hof', c: p3(q.at), s: r3(grenze(0.4 + 2.5 * q.r * k, 0.4, 1.3)), farbe: parseInt(q.farbe, 16) }); // prettier-ignore
    const erst = L[0] || kerze[0];
    if (erst) N.push({ art: 'licht', at: p3(erst.at), farbe: L.length ? parseInt(L[0].farbe, 16) : 0xffa850, weite: 5, staerke: 1.2 }); // prettier-ignore
    if (t.wasser && t.wasser.liter * kx * ky * kz >= 100 && /^(brunnen|fass|pool|teich|miniteich|)$/.test(was)) N.push({ art: 'wasser', at: p3(t.wasser.at), liter: round(t.wasser.liter * kx * ky * kz) }); // prettier-ignore
    return { nutzen: N, licht: LI, daemmer: !!L.length };
  }
  // (a panel of a fence hangs between two posts as a gate does; on a low table nobody climbs)
  const FLACH = new Set(['bruecke', 'holzdeck', 'stufen', 'weg', 'trittsteine', 'naturstein', 'klinker', 'teich', 'bachlauf', 'miniteich', 'ding', '']); // prettier-ignore
  function gang(t, was = '', [kx, ky, kz] = [1, 1, 1]) {
    const g = t && t.gang;
    if (!g || (g.tor && was !== 'gartentor') || (g.flach && !FLACH.has(was))) return null;
    const recht = f => [f[0] * kx, f[1] * kx, f[2] * ky, f[3] * ky, f[4] * kz].map(r3),
      tueren = g.tueren.map(q => {
        const a = [q.a[0] * kx, q.a[1] * ky],
          l = hypot(...a);
        return { key: q.teil, x: r3(q.at[0] * kx), y: r3(q.at[1] * ky), dreh: r3((Math.atan2(a[1], a[0]) * 180) / PI), w: r3(q.b * l), z0: r3(q.at[2] * kz), z1: r3((q.at[2] + q.h) * kz), sign: a[0] * q.nach[1] - a[1] * q.nach[0] > 0 ? 1 : -1, ...(q.schiebt ? { schiebt: r3(q.schiebt * l) } : {}) }; // prettier-ignore
      });
    // (made so small that nobody fits through its door, or under its roof: a model on the lawn)
    if (g.hoch * kz < 1.72 || tueren.some(q => q.w < 0.46 || (!g.tor && q.z1 - q.z0 < 1.5))) return null;
    return { fest: g.fest.map(recht), boeden: g.boeden.map(recht), tueren: g.tor || was === 'gartentor' ? tueren.map(q => ({ ...q, name: 'Tor' })) : tueren }; // prettier-ignore
  }
  return { nutzen, gang };
})();
