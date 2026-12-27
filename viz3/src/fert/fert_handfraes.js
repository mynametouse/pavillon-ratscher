// ===================== V50: the routing place one works by hand (FHANDF, pure) =====================
// Falko, 26.12.2026, 20:55: „Anstatt jetzt für über 7.000 € diese Fräse zu kaufen … manuelle Fräsvorrichtungen, wo ich die Fräse selbst über den Frästisch in x, y und ggf. auch Z Richtung
// fahre … Dann müsste das Brett nicht den Frästisch verlassen, bis es zum Schleifen geht … oder hätte mehrere Fräsen mit jeweiligem Fräskopf, die man einfach schnell wechselt“ – and 21:03:
// „bitte achte genaustens auf Details und Umsetzbarkeit und jegliche Zwischenschritte und physische, prozessuale Sinnhaftigkeit von Aufbau und einzelnen Schritten“.
// One table. A fixed corner and two eccentrics hold the board by its sides, lower than any cutter comes. A bridge on two rails carries the big router over it: that one planes, and because the
// bridge is the measure, every board comes out equally thick. For the groove a frame lies on the board, a second router stands on it on a plate so broad that it never tips. The edges are broken with the small
// router they have. For the Swiss edge the board lies on a block, so that the bearing under the cutter finds room, and a third router goes round it. One turns the board once.
// Heights, ways, seconds: what one watches (gg/gg_fs_handfraes.js), what is reckoned with (fert/fert_wege.js) and what the instruction says (fert/fert_anleitung.js) come from here.
// Millimetres; the board's frame: x along it, y to him who stands there, seen from above x runs to his left; z from what it lies on. NOTHING of this has been tried yet: every
// second is counted grip by grip and ASSUMED, a quarter on top for sweeping, thinking, going wrong.
//   FHANDF.M                  the measures of the place        .was(wege) → { plan, rille, kante, schraeg } what of it is done here
//   FHANDF.platz(B)           where all of it lies on the table: { ecke, mitte: of the board, schiene, breit: the broad plate, park, weg: how far the rails reach }. Their three sizes share one
//                             table; for a larger board it would have to be larger
//   FHANDF.hoehen(B)          { roh, oben, fertig: how thick the board is, boden: so thick a sheet lies under it, hub: … or the bridge is raised, arm, sohle: where bridge and router run,
//                             wand: so far fences and clamps look up beside it }
//   FHANDF.gaenge(B, was)     the ways of the cutters in their order: [{ id, seite: 'A' | 'B', art, W: { r, h(r) }, P: [[x, y, z] …] (z: the cutter's deepest point), S: way so far, d, feed, teil }]
//   FHANDF.auf(g, k)          the place on such a way, 0 … 1 → [x, y, z, i]        .schlauch(B, was)  { erst, folge, wechsel } which router has the hose, when it is changed over
//   FHANDF.zeit(B, was)       { plan: { m, a, griffe: [[what, s] …] }, planU, rille, kante, schraeg } minutes of a board
//   FHANDF.ragt(B)            how far every cutter looks out under its router (mm)        .spaene(B)  { cm3, liter } a board makes
//   FHANDF.pruefe(B, was)     what would not work, in words: a cutter in the clamps, a place it never reaches, a plate that tips … ([]: it works)
//   FHANDF.TEILE .preis(o)    what one buys and makes for it: [{ id, was, eur, fuer: 'platz' | 'bruecke' | 'schraege' }]
import { FBRETT } from './fert_brett.js';
import { FBLOCK } from './fert_block.js';
export const FHANDF = (() => {
  const { max, min, ceil, hypot, tan, sqrt, PI, round } = Math;
  const M = {
    // ---- what holds the board: two fences behind and at his left, an eccentric in front and one at the right, each in a hole of its own for every size
    wand: 20, // so high they stand over the bed
    ecke: [250, -150], // the fixed corner: behind, at his left; the same for every size
    hoch: 35, // the upper face of every finished board lies so high over the bed: under thinner ones comes a sheet, and no router is set anew
    // ---- the bridge: two angles over the board, on their flanges slides the plate with the router
    luft: 3, // between the blank and the angles
    winkel: 3, // their flange
    platte: 6, // the plate under the big router
    halb: 115, // half as wide as the bridge is along the rails
    park: -530, // there it stands while one lays in: right of the board, clear of the broad plate, too
    schiene: 300, // how far before and behind the middle its rails run
    schlitten: 100, // half of the plate under the big router, across the bridge
    // ---- the cutters (measures of ones that are sold; reaches: what is under the edge – bearing and screw)
    plan: 50, // the planing cutter: 12 mm shank, and it must be meant to be led by hand („MAN“)
    schritt: 40, // from lane to lane: a fifth of the cutter overlaps
    lager: 6.35, // half of the bearing under the chamfering cutters
    unterFase: 7, // so far bearing and screw look out below the chamfer of the small router
    unterSchraeg: 8, // … below the edge of the large one (44 mm wide, 15,7 high)
    fase: 3, // so much of an edge is broken …
    rund: 6, // … or rounded, with another cutter
    // ---- the frame for the groove: 12 mm, lies on the board's rim, four strips round its sides
    rahmen: 12,
    leiste: 12, // so far they reach down
    steg: 60, // how broad the frame is
    huelse: 15, // half of the bush round the cutter: 30 mm
    breit: 330, // the plate under the second router
    acryl: 8,
    // ---- the block under the board for the Swiss edge
    block: 25,
    blockRand: 20, // so much smaller than the board all round
  };
  // metres a minute, by hand in the end grain of oak
  const V = { plan: 3, rille: 1.5, kante: 2.5, schraeg: 1.8 };
  const MEHR = 1.25; // … and a quarter on top of every grip
  const was = (w = {}) => ({
    plan: w['planen-o'] === 'bruecke' || w['planen-u'] === 'bruecke',
    rille: w.rille === 'platz',
    kante: w.kante === 'platz',
    schraeg: w.schweizer === 'platz',
    // before the bridge comes the edges have to be broken, wherever they are finished afterwards – only a groove round the block has done that already
    brechen: (w['planen-o'] === 'bruecke' || w['planen-u'] === 'bruecke') && w.kante !== 'vnut',
  });
  const ALLES = { plan: true, rille: true, kante: true, schraeg: true, brechen: true };
  function platz(B) {
    const x = max(M.ecke[0], B.l / 2),
      y = max(-M.ecke[1], B.b / 2),
      mitte = [x - B.l / 2, B.b / 2 - y],
      breit = max(M.breit, B.b + 30),
      park = min(M.park, mitte[0] - (B.l / 2 - B.ra) - breit / 2 - 8 - M.halb);
    return { ecke: [x, -y], mitte, schiene: max(M.schiene, y + 148), breit, park, weg: [park - 30, x] };
  }
  function hoehen(B) {
    const R = FBRETT.roh(B),
      boden = max(0, M.hoch - B.h),
      hub = max(0, B.h - M.hoch),
      // (over what the board lies on: where the angles of the bridge begin, where the big router's sole runs. The bridge is set once, for a blank three millimetres thicker than its board)
      arm = B.h + max(FBLOCK.SAEGE.mehr, R.h - B.h) + M.luft,
      sohle = arm + M.winkel + M.platte;
    return { roh: R.h, oben: R.dicke, fertig: B.h, boden, hub, arm, sohle, wand: M.wand - boden };
  }
  // ---------------------------------------------------------------- the ways ----------------------------------------------------------------
  // lanes across the board, away from him and back: the bridge moves on by a step after each of them. From his left to his right, so that it ends beside its place
  function bahnen(B) {
    const r = M.plan / 2,
      rand = r - 5, // the first lane reaches five millimetres over the edge
      X = B.l / 2 - rand,
      n = ceil((2 * X) / M.schritt - 1e-9) + 1,
      s = (2 * X) / (n - 1),
      // so far a lane has to go that nothing stays between two of them at the edge
      Y = B.b / 2 - sqrt(r * r - (s / 2) ** 2) + 3,
      raus = B.b / 2 + r + 3, // clear of the board: there it dips, there it comes up
      P = [];
    for (let i = 0; i < n; i++) {
      const x = X - i * s,
        weg = i % 2 ? -1 : 1; // (the first one away from him)
      P.push([x, i ? weg * Y : raus], [x, i === n - 1 ? -weg * raus : -weg * Y]);
    }
    return { P, n, s, Y };
  }
  // once round the board, from the middle of its front side: against the clock seen from above, the bearing on its side
  const rundum = (B, e) => FBRETT.umriss(B.l, B.b, B.ecke, e, 5).slice(0, -1);
  function gang(id, seite, art, W, P, feed, teil) {
    const S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { id, seite, art, W: Object.assign({ art }, W), P, S, d: S[S.length - 1], feed, teil };
  }
  // a cutter with a bearing below: what it takes begins at the bearing and rises with its angle
  const mitLager = (hoch, grad) => {
    const t = tan((grad * PI) / 180);
    return { r: M.lager + hoch / t + 0.6, h: r => (r < M.lager - 0.02 ? 1e9 : (r - M.lager) * t) };
  };
  // … and one that leaves a quarter of a circle
  const mitRund = R => ({
    r: M.lager + R + 0.6,
    h: r => (r < M.lager - 0.02 ? 1e9 : sqrt(max(0, R * R - max(0, R - max(0, r - M.lager)) ** 2))),
  });
  // round and round, every time at another height. neben: it dips beside the wood, comes in to the edge and goes a hand's breadth past the place where it began, so that nothing is seen
  // of that; without it (inside the frame) it dips where it is
  const NEBEN = 18,
    WEITER = 40;
  const runden = (U, Z, neben) => {
    const L = [],
      [x, y] = U[0];
    for (const z of Z) {
      if (neben) L.push([x, y + NEBEN, z]);
      for (const p of [...U, U[0]]) L.push([p[0], p[1], z]);
      if (neben) L.push([x - WEITER, y, z], [x - WEITER, y + NEBEN, z]);
    }
    return L;
  };
  // the Swiss edge: two thirds of its section in the first two rounds, the last one takes a breath only: that makes it clean
  const stufen = t => (t > 10 ? [round(t * 0.43), t - 2, t] : [round(t * 0.6), t]);
  function gaenge(B, w = ALLES) {
    const H = hoehen(B),
      L = [],
      schweizer = B.unten === 'schweizer';
    const plan = { r: M.plan / 2, h: () => 0 },
      um = rundum(B, M.lager),
      eben = bahnen(B).P,
      // (what the small router takes off it takes from the face it runs on)
      // (weg: so much goes off that face afterwards. A board that shall have sharp edges is broken no deeper than that, so the bridge takes it away again)
      kante = (id, seite, oben, teil, weg = 0) => {
        const wie = seite === 'A' ? B.kante : B.unten,
          rund = wie === 'rund',
          tief = rund ? M.rund : wie === 'scharf' && weg ? weg : M.fase;
        return gang(id, seite, 'fase', rund ? mitRund(tief) : mitLager(tief, 45), runden(um, [oben - tief], true), V.kante, teil); // prettier-ignore
      };
    // ---- the upper side
    if (w.plan) {
      if (w.brechen) L.push(kante('brechen', 'A', H.roh, 'kante', H.roh - H.oben));
      L.push(gang('planen', 'A', 'plan', plan, eben.map(p => [...p, H.oben]), V.plan, 'plan')); // prettier-ignore
    }
    // (planed elsewhere, both faces are level by now, and it has its thickness)
    const oben = w.plan ? H.oben : H.fertig;
    if (w.rille && B.rille) {
      const c = max(10, B.ecke + 6 - B.ra),
        // inside its frame with the clock
        [erst, ...rest] = FBRETT.umriss(B.l - 2 * B.ra, B.b - 2 * B.ra, c, 0, 6).slice(0, -1),
        U = [erst, ...rest.reverse()];
      const kehl = { r: B.rr, h: r => B.rr - sqrt(max(0, B.rr * B.rr - r * r)) };
      L.push(gang('rille', 'A', 'kehl', kehl, runden(U, [oben - B.rt * 0.6, oben - B.rt]), V.rille, 'rille'));
    }
    if (w.kante && B.kante !== 'scharf') L.push(kante('kante', 'A', oben, 'kante'));
    // ---- the lower one
    if (w.plan) {
      if (w.brechen) L.push(kante('brechenU', 'B', H.oben, 'kante', H.oben - H.fertig));
      L.push(gang('planenU', 'B', 'plan', plan, eben.map(p => [...p, H.fertig]), V.plan, 'planU')); // prettier-ignore
    }
    if (schweizer && w.schraeg)
      L.push(gang('schraeg', 'B', 'schraeg', mitLager(B.tief, B.winkel), runden(um, stufen(B.tief).map(t => H.fertig - t), true), V.schraeg, 'schraeg')); // prettier-ignore
    else if (!schweizer && w.kante) L.push(kante('kanteU', 'B', H.fertig, 'kante'));
    return L;
  }
  function auf(g, k) {
    const s = min(1, max(0, k)) * g.d;
    let a = 1,
      b = g.P.length - 1;
    while (a < b) {
      const m = (a + b) >> 1;
      if (g.S[m] < s) a = m + 1;
      else b = m;
    }
    const f = (s - g.S[a - 1]) / (g.S[a] - g.S[a - 1] || 1),
      p = g.P[a - 1],
      q = g.P[a];
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, f > 0 ? q[2] : p[2], a];
  }
  // which router has the hose: { erst: where it is when a board comes, folge: [[step, router] …], wechsel: { step: true } where it is changed over }
  function schlauch(B, w = ALLES) {
    const L = [
        w.plan && ['plan', 'gross'],
        w.rille && B.rille && ['rille', 'rille'],
        w.plan && ['planU', 'gross'],
        w.schraeg && B.unten === 'schweizer' && ['schraeg', 'schraeg'],
      ].filter(Boolean),
      n = L.length;
    return {
      erst: n ? L[0][1] : null,
      folge: L,
      wechsel: Object.fromEntries(L.map(([k, f], i) => [k, L[(i + n - 1) % n][1] !== f])),
    };
  }
  // ---------------------------------------------------------------- the seconds ----------------------------------------------------------------
  const MERK = new Map(); // (the reckoning asks for the same board again and again)
  function zeit(B, w = ALLES) {
    const key = [B.l, B.b, B.h, B.kante, B.unten, B.winkel, B.tief, B.rille, B.ra, B.rr, B.rt, B.ecke, w.plan, w.rille, w.kante, w.schraeg, w.brechen].join(); // prettier-ignore
    if (!MERK.has(key)) {
      if (MERK.size > 80) MERK.clear();
      MERK.set(key, zeit0(B, w));
    }
    return MERK.get(key);
  }
  function zeit0(B, w) {
    const G = Object.fromEntries(gaenge(B, w).map(g => [g.id, g])),
      sek = id => (G[id] ? (G[id].d / 1000 / G[id].feed) * 60 : 0),
      n = bahnen(B).n,
      fuer = L => {
        const L1 = L.filter(q => q && q[1] > 0),
          s = L1.reduce((x, q) => x + q[1], 0) * MEHR,
          a = L1.filter(q => q[2]).reduce((x, q) => x + q[1], 0) * MEHR;
        return { m: s / 60, a: a / 60, griffe: L1.map(q => [q[0], q[1]]) };
      },
      legen = [
        ['Rohling vom Wagen nehmen', 4],
        ['Ecke auskehren', 4],
        ['in die feste Ecke schieben', 3],
        ['zwei Exzenter zu', 3],
      ],
      runde = (name, id) => [
        [name + ': Kantenfräse nehmen, weglegen', 5],
        [name + ': einmal rundum', sek(id), 1],
      ],
      // (one hose for all of them: it is changed over whenever another router is next, and once more for the next board)
      S = schlauch(B, w),
      um = k => (S.wechsel[k] ? [['Schlauch umstecken', 4]] : []),
      erst = w.plan ? 'plan' : w.rille && B.rille ? 'rille' : w.kante ? 'kante' : 'schraeg',
      // (with the bridge setting up belongs to planing: fert/fert_wege.js, r)
      stellen = [['Exzenter und Unterlage für diese Größe, auf den Block verteilt', 6]],
      wenden = [['Exzenter auf, Brett wenden', 7], ['Ecke auskehren, anlegen, Exzenter zu', 10]]; // prettier-ignore
    // (breaking them belongs to the edges where those are made here, else to planing)
    const br = G.brechen ? runde('Kante brechen', 'brechen') : [],
      brU = G.brechenU ? runde('unten brechen', 'brechenU') : [];
    const T = {
      plan: !w.plan ? [] : [
        ...legen,
        ['Wackelprobe, bei jedem vierten ein Keil', 6],
        ...(w.kante ? [] : br),
        ...um('plan'),
        ['Brücke her, einschalten, eintauchen', 8, 1],
        ['Bahnen, oben', sek('planen'), 1],
        [`${n}-mal wenden am Ende der Bahn`, n, 1],
        ['hoch, aus, auslaufen, Brücke weg', 10],
      ], // prettier-ignore
      planU: !w.plan ? [] : [
        ...wenden,
        ...(w.kante ? [] : brU),
        ...um('planU'),
        ['Brücke her, einschalten, eintauchen', 8, 1],
        ['Bahnen, unten', sek('planenU'), 1],
        [`${n}-mal wenden am Ende der Bahn`, n, 1],
        ['hoch, aus, auslaufen, Brücke weg', 10],
        ['Dicke messen, jedes fünfte', 1],
      ], // prettier-ignore
      rille: !G.rille ? [] : [
        ...(erst === 'rille' ? [...stellen, ...legen] : []),
        ...um('rille'),
        ['Rahmen auflegen', 5],
        ['Fräse daraufstellen, einschalten, eintauchen', 8, 1],
        ['zwei Runden, die zweite auf Maß', sek('rille'), 1],
        ['hoch, aus, Fräse zurück', 9],
        ['Rahmen weg, Rille aussaugen', 8],
      ], // prettier-ignore
      kante: !w.kante
        ? []
        : [
            ...(erst === 'kante' ? [...stellen, ...legen] : []),
            ...br,
            ...(G.kante ? runde('Kante fertig', 'kante') : []),
            ...(!w.plan && G.kanteU ? wenden : []),
            ...brU,
            ...(G.kanteU ? runde('unten fertig', 'kanteU') : []),
          ],
      schraeg: !G.schraeg ? [] : [
        // (only this one is done here: then the block stays where it is for all of them, nothing is clamped)
        ...(erst === 'schraeg'
          ? [['Brett vom Wagen nehmen', 4], ['umgedreht auf den Klotz legen', 5]]
          : [w.plan ? ['Exzenter auf, Klotz darunter, Brett darauf', 8] : ['Exzenter auf, Brett wenden, Klotz darunter', 11]]),
        ...um('schraeg'),
        ['Fräse nehmen, ansetzen, einschalten', 6, 1],
        [`${stufen(B.tief).length} Runden, jede tiefer`, sek('schraeg'), 1],
        erst === 'schraeg' ? ['aus, Fräse zurück', 6] : ['aus, Fräse zurück, Klotz heraus', 9],
      ], // prettier-ignore
    };
    // (whatever was the last thing done here: then it goes on)
    T[['schraeg', 'planU', 'kante', 'rille'].find(k => T[k].length)]?.push(['abkehren, auf den Wagen', 6]);
    return Object.fromEntries(Object.entries(T).map(([k, L]) => [k, fuer(L)]));
  }
  // ---------------------------------------------------------------- does it work ----------------------------------------------------------------
  function ragt(B) {
    const H = hoehen(B);
    return {
      plan: H.sohle - H.oben, // on the upper side; on the lower one it goes a step deeper
      planU: H.sohle - H.fertig,
      rille: M.acryl + M.rahmen + B.rt,
      schraeg: B.tief + M.unterSchraeg,
    };
  }
  function spaene(B) {
    const H = hoehen(B),
      f = (B.l * B.b) / 100, // cm²
      u = (2 * (B.l + B.b)) / 10, // cm
      cm3 =
        (f * (H.roh - H.fertig)) / 10 +
        (B.rille ? (u - (8 * B.ra) / 10) * 0.45 : 0) +
        (B.unten === 'schweizer' ? (u * (B.tief / 10) ** 2) / tan((B.winkel * PI) / 180) / 2 : 0);
    return { cm3, liter: (cm3 * 7) / 1000 }; // (loose they take seven times the room, assumed)
  }
  function pruefe(B, w = ALLES) {
    const H = hoehen(B),
      F = [],
      G = gaenge(B, w),
      E = bahnen(B),
      Q = platz(B),
      nein = t => F.push(t);
    // ---- what stands round the board while a cutter goes by: fences and clamps
    if (H.fertig < H.wand + 6) nein('Das Brett ist zu dünn für die Anschläge');
    if (H.wand < 8) nein('Die Spanner fassen das Brett kaum noch');
    for (const g of G) {
      const tief = min(...g.P.map(p => p[2])),
        unter = g.art === 'fase' ? M.unterFase : g.art === 'schraeg' ? M.unterSchraeg : 0,
        // (on its block the board lies higher, the fences do not)
        frei = tief - unter + (g.id === 'schraeg' ? M.block : 0) - H.wand;
      if (g.art !== 'kehl' && frei < 1) nein(`${g.id}: ${frei.toFixed(1)} mm über den Spannern`);
      if (tief < 0) nein(`${g.id}: durch das Brett`);
    }
    // ---- the bearing needs wood to run on: below the chamfer, above the broken edge of the other side
    if (w.schraeg && B.unten === 'schweizer') {
      const holz = H.fertig - B.tief - M.fase;
      if (holz < 6) nein(`das Lager läuft auf ${holz.toFixed(1)} mm`);
    }
    // ---- the frame: its strips end above the clamps, its opening lies on the board, the broad plate reaches over it to both sides
    if (w.rille && B.rille) {
      if (H.oben - M.leiste - H.wand < 1) nein('Die Leisten des Rahmens stoßen an die Spanner');
      const i = B.ra - M.huelse;
      if (i < 4) nein('Der Rahmen findet keinen Halt auf dem Brett');
      if (Q.breit / 2 < B.b / 2 - i + 10) nein('Die breite Platte fällt in den Rahmen');
      // … and nothing touches the bridge where it waits
      if (Q.mitte[0] - (B.l / 2 - B.ra) - Q.breit / 2 - 5 < Q.park + M.halb)
        nein('Die breite Platte stößt an die Brücke');
    }
    // ---- the bridge: over the blank, and every place of the face under the cutter
    if (H.arm - H.roh < 2) nein('Die Brücke streift den Rohling');
    if (w.plan) {
      const r = M.plan / 2,
        x0 = Q.mitte[0] + E.P[0][0],
        x1 = Q.mitte[0] - E.P[0][0];
      if (x0 > Q.weg[1] || x1 < Q.weg[0]) nein('Die Schienen sind zu kurz');
      // (its plate slides between the bearings of the two rails)
      if (E.P[0][1] + Math.abs(Q.mitte[1]) + M.schlitten > Q.schiene - 20) nein('Der Schlitten stößt an die Schiene');
      for (let x = -B.l / 2; x <= B.l / 2; x += 6)
        for (let y = -B.b / 2; y <= B.b / 2; y += 6) {
          let da = false;
          for (let i = 0; i < E.P.length && !da; i += 2) {
            const [a, b] = [E.P[i], E.P[i + 1]],
              dy = max(0, min(a[1], b[1]) - y, y - max(a[1], b[1]));
            da = hypot(x - a[0], dy) <= r;
          }
          if (!da) {
            nein(`bei ${x}, ${y} bleibt es rau`);
            x = B.l;
            break;
          }
        }
    }
    const R = ragt(B);
    if (R.planU > 24 || R.rille > 32 || R.schraeg > 30) nein('Ein Fräser müsste zu weit herausschauen');
    return F;
  }
  // ---------------------------------------------------------------- what it takes ----------------------------------------------------------------
  // Prices of December 2026, of things one can buy (read 26.12.2026); wood and small parts are estimated
  const TEILE = [
    { id: 'tisch', fuer: 'platz', was: 'Fester Tisch, 1,60 × 0,70 m, aus Bauholz, darüber ein Galgen für Schlauch und Kabel', eur: [60, 110] }, // prettier-ignore
    { id: 'fass', fuer: 'platz', was: 'Zyklon mit Fass vor euren Sauger', eur: [40, 80] },
    {
      id: 'platten',
      fuer: 'platz',
      was: 'Rahmen und Klötze für drei Größen, zwei Unterlagen, Anschläge: Multiplex 12 und 18 mm',
      eur: [30, 60],
    },
    { id: 'spanner', fuer: 'platz', was: 'Zwei Exzenter, Stahlstifte, Schrauben, Haken', eur: [10, 25] },
    { id: 'zweite', fuer: 'platz', was: 'Kleine Oberfräse für die Rille, 8-mm-Schaft', eur: [60, 121] },
    { id: 'acryl', fuer: 'platz', was: 'Breite Platte aus Acryl, 33 × 33 cm, und Kopierhülse 30 mm', eur: [20, 40] },
    { id: 'kehl', fuer: 'platz', was: 'Hohlkehlfräser für die Rille', eur: [15, 40] },
    // (V52: a jig with two bars and a large router stand in the shop already: Falko, 27.12.2026; sold ready-made it would be 157 to 300 €, the router 185 to 350)
    { id: 'bruecke', fuer: 'bruecke', was: 'Zwei Schienen und eine neue Grundplatte, die Stangen eurer Fräsvorrichtung bleiben', eur: [15, 40] }, // prettier-ignore
    {
      id: 'grosse',
      fuer: 'bruecke',
      was: 'Eure große Oberfräse, dazu eine Spannzange für 12 mm, falls sie fehlt',
      eur: [0, 30],
    },
    { id: 'planer', fuer: 'bruecke', was: 'Planfräser 50 mm, für Handvorschub zugelassen', eur: [60, 180] },
    { id: 'dritte', fuer: 'schraege', was: 'Zweite kleine Oberfräse für die Schweizer Kante', eur: [60, 121] },
    { id: 'faser', fuer: 'schraege', was: 'Fasenfräser 45°, 44 mm, mit Kugellager', eur: [45, 70] },
  ];
  const summe = L => L.reduce((n, t) => [n[0] + t.eur[0], n[1] + t.eur[1]], [0, 0]);
  const preis = (o = {}) => summe(TEILE.filter(t => t.fuer === 'platz' || (t.fuer === 'bruecke' && o.bruecke !== 'nein') || (t.fuer === 'schraege' && o.schraege !== 'nein'))); // prettier-ignore
  return {
    M,
    V,
    MEHR,
    ALLES,
    was,
    hoehen,
    bahnen,
    gaenge,
    auf,
    schlauch,
    stufen,
    zeit,
    ragt,
    spaene,
    pruefe,
    platz,
    TEILE,
    preis,
  };
})();
if (typeof window !== 'undefined') window.FHANDF = FHANDF;
