// ===================== natur-haeuser 2: the yurt (HJURTE, pure) =====================
// A round tent one can live in, as it is built in Germany after the Mongolian ger: on a round deck stands a folding lattice of laths, tied to a
// door frame; roof poles run from its crossings up to the crown, a wooden wheel that lets the light in; felt over it, canvas over that, two
// woven bands round the wall take the thrust of the roof – without them the lattice would open outwards. Nothing is nailed: everything can go
// again in a day. Frame: the middle of the round is (0, 0), the door looks to +y; angles from +x counter-clockwise, metres.
import { HKIT } from './gb_haus_kit.js';
import { HDEKO } from './gb_haus_deko.js';
export const HJURTE = (() => {
  const { r2, rnd, TAU, RAD, frei, bretter, klemm } = HKIT;
  const typ = H => ({
    id: 'jurte',
    name: 'Jurte',
    gruppe: 'Häuser',
    kind: 'haus',
    ganz: true,
    rund: true,
    text: 'Rundes Zelthaus auf einem Holzdeck: Scherengitter, Dachstangen, Lichtkranz in der Mitte, Filz und Segeltuch darüber. In einem Tag aufgebaut und spurlos wieder weg.',
    def: H({
      w: 5,
      d: 5,
      h: 1.8,
      dach: 'kegel',
      neig: 30,
      ueb: 0.1,
      deck: 'plane',
      wand: 'filz',
      farbe: 'natur',
      tuer: 'einfach',
      fenster: 'keine',
      veranda: 0,
      fund: 'punkt',
      regen: false,
      innen: 'jurte',
      rd: 5,
      tuch: 'natur',
      band: 'rot',
    }),
    gr: [
      ['klein', 4, 4],
      ['mittel', 5, 5],
      ['groß', 6, 6],
    ],
    lim: { w: [3.4, 6.1], d: [3.4, 6.1], h: [1.6, 2.05] }, // (at most 30 m² of ground)
    fest: ['dach', 'first', 'neig', 'deck', 'wand', 'tuerpos', 'veranda', 'regen'],
    wahl: [
      {
        k: 'tuch',
        name: 'Segeltuch',
        def: 'natur',
        opt: [
          { id: 'natur', name: 'Naturweiß', text: '' },
          { id: 'sand', name: 'Sand', text: '' },
          { id: 'oliv', name: 'Oliv', text: 'fällt im Garten kaum auf' },
        ],
      },
      {
        k: 'band',
        name: 'Zierband',
        def: 'rot',
        opt: [
          { id: 'rot', name: 'Rostrot', text: '' },
          { id: 'blau', name: 'Blau', text: '' },
          { id: 'ohne', name: 'ohne', text: '' },
        ],
      },
    ],
    // round: as deep as it is wide – whichever of the two was changed last counts (rd: the diameter it had)
    passe(r, o) {
      const alt = Number.isFinite(o.rd) ? o.rd : 5,
        neu = Math.abs(r.w - alt) > 0.04 ? r.w : Math.abs(r.d - alt) > 0.04 ? r.d : r.w;
      r.w = r.d = r.rd = Math.round(neu * 10) / 10;
      r.deck = 'plane';
    },
  });
  function baue(K, T0, o) {
    const H = HKIT.von(K),
      Ra = o.w / 2, // the canvas' outer face
      Rg = Ra - 0.055, // the lattice
      Ri = Rg - 0.02,
      ZF = 0.34, // the floor over the ground
      zW = ZF + o.h, // the lattice's top
      rK = klemm(o.w * 0.125, 0.5, 0.8), // the crown
      neig = o.neig * RAD,
      zK = zW + (Rg - rK) * Math.tan(neig), // where the poles meet the crown
      dW = o.tuer === 'doppel' || o.tuer === 'doppelglas' ? 1.2 : 0.86,
      dbl = dW > 1,
      glasT = o.tuer === 'glas' || o.tuer === 'doppelglas',
      dH = r2(o.h - 0.1), // the lintel carries the poles over the door
      yT = Math.sqrt(Ra * Ra - (dW / 2 + 0.1) ** 2) + 0.005, // the door frame's outer face
      wT = Math.acos((dW / 2 + 0.09) / Ra) / RAD, // the angle at the frame's side
      T1 = [wT, 180 - wT], // the door's gap in the round
      pol = (w, r, z) => [Math.cos(w * RAD) * r, Math.sin(w * RAD) * r, z],
      eing = o.innen !== 'leer',
      tuch = 'tuch_' + o.tuch,
      zier = o.band === 'blau' ? 'zier_blau' : 'decke';
    // ---------------- 1: footings ----------------
    K.phase(1);
    const Rd = Ra + 0.16,
      zB1 = ZF - 0.028, // under the boards
      zB0 = zB1 - 0.14, // joists
      zL0 = zB0 - 0.1, // bearers
      ly = HKIT.stellen(-Rd + 0.45, Rd - 0.45, 1.25),
      sehne = y => Math.sqrt(Math.max(0, Rd * Rd - y * y));
    let nF = 0;
    K.teil('Fundament');
    for (const y of ly) {
      const L = sehne(y) - 0.28;
      for (const x of HKIT.stellen(-L, L, 1.55)) {
        nF++;
        if (o.fund === 'schraub') K.pipe('stahl', 'z', [x, y, zL0 / 2], zL0, 0.045, { cap: true });
        else if (o.fund === 'platten') K.box('platte', x - 0.2, x + 0.2, y - 0.2, y + 0.2, -0.04, zL0, 'x');
        else K.box('beton', x - 0.13, x + 0.13, y - 0.13, y + 0.13, -0.05, zL0, 'z');
      }
    }
    K.fl(
      'Fundament',
      o.fund === 'schraub'
        ? 'Schraubfundamente'
        : o.fund === 'platten'
          ? 'Gehwegplatten im Kiesbett'
          : 'Punktfundamente (Betonsteine)',
      nF,
      'Stück'
    );
    // ---------------- 2: the round deck ----------------
    K.phase(2);
    K.teil('Tragbalken');
    // (as far out as the round allows: the short joists at the edge lie on them, whatever its size)
    const lT = y => Math.max(sehne(y) - 0.1, Math.sqrt((Rd - 0.03) ** 2 - (Math.abs(y) + 0.05) ** 2));
    for (const y of ly) K.box('holz', -lT(y), lT(y), y - 0.05, y + 0.05, zL0, zB0, 'x');
    ly.forEach(y => K.holz('Boden', 'Tragbalken', [10, 10], 2 * lT(y), 1));
    K.teil('Bodenbalken');
    for (const x of HKIT.stellen(-Rd + 0.12, Rd - 0.12, 0.5)) {
      const l = sehne(x) - 0.05;
      if (l < 0.2) continue;
      K.box('holz', x - 0.03, x + 0.03, -l, l, zB0, zB1, 'y');
      K.holz('Boden', 'Bodenbalken', [6, 14], 2 * l, 1);
    }
    K.teil('Diele');
    // boards across, their ends cut to the round
    for (const [p, q, i] of bretter(-Rd, Rd, 0.142, 0.004, 21, 0.06)) {
      const a = Math.max(0.05, sehne(Math.min(Rd, Math.abs(p)))),
        b = Math.max(0.05, sehne(Math.min(Rd, Math.abs(q))));
      H.tafel(
        'boden',
        [[-a, p], [a, p], ...(p < 0 && q > 0 ? [[Rd, 0]] : []), [b, q], [-b, q], ...(p < 0 && q > 0 ? [[-Rd, 0]] : [])],
        { o: [0, 0, zB1], eu: [1, 0, 0], ev: [0, 1, 0] },
        0.028 - rnd(i, 2) * 0.0015,
        { uvd: true }
      );
    }
    K.fl('Boden', 'Dielen 27 mm', Math.PI * Rd * Rd);
    K.fl('Boden', 'Bodendämmung Holzfaser 8 cm', Math.PI * Ra * Ra);
    K.teil('Blende');
    const kreis = (r, z, n, a0 = 0, a1 = 360) =>
        Array.from({ length: a1 - a0 >= 360 ? n : n + 1 }, (_, i) => pol(a0 + ((a1 - a0) * i) / n, r, z)),
      auf = [0, 0, 1],
      wT0 = 90 - wT; // half the door's angle
    H.leiste('boden', kreis(Rd + 0.008, ZF - 0.105, 56), [0.02, 0.2], auf, { zu: true });
    K.fl('Boden', 'Blendbretter, gebogen', TAU * Rd, 'm');
    // (v25-drinnen: inside the boards are oiled – grey from the weather is only what lies outside the felt)
    H.tafel(
      'diele_oel',
      kreis(Rg + 0.02, 0, 48).map(p => [p[0], p[1]]),
      { o: [0, 0, ZF - 0.002], eu: [1, 0, 0], ev: [0, 1, 0] },
      0.0035,
      { uvd: true }
    );
    H.rundboden([0, 0], Rd, ZF, 13);
    // a step before the door
    K.teil('Trittstufe');
    K.box('boden', -0.62, 0.62, Rd - 0.02, Rd + 0.32, ZF / 2 - 0.035, ZF / 2, 'x');
    for (const s of [-0.5, 0.5]) K.box('holz', s - 0.035, s + 0.035, Rd, Rd + 0.3, 0, ZF / 2 - 0.035, 'z');
    K.walk(-0.62, 0.62, Rd - 0.02, Rd + 0.32, ZF / 2);
    K.holz('Boden', 'Trittstufe', [34, 3.5], 1.24, 1);
    // ---------------- 3: door frame, lattice ----------------
    K.phase(3);
    K.teil('Türrahmen');
    const ry0 = yT - 0.09,
      zo = ZF + dH;
    for (const s of [-1, 1])
      K.box(
        'rahmenholz',
        Math.min(s * (dW / 2), s * (dW / 2 + 0.085)),
        Math.max(s * (dW / 2), s * (dW / 2 + 0.085)),
        ry0,
        yT,
        ZF,
        zo,
        'z'
      );
    K.box('rahmenholz', -dW / 2 - 0.13, dW / 2 + 0.13, ry0 - 0.015, yT + 0.02, zo, zo + 0.1, 'x');
    K.box('rahmenholz', -dW / 2, dW / 2, ry0, yT, ZF, ZF + 0.03, 'x');
    K.holz('Wände', 'Türrahmen Lärche', [8.5, 9], dH + 0.1, 2);
    // openings in the wall: the door, the windows (angle of their middle, half width in degrees)
    const FEN = [],
      fb = 0.62,
      fz = [ZF + 0.62, ZF + Math.min(1.28, o.h - 0.3)],
      hb = fb / 2 / Ra / RAD,
      wo = { eins: [18], zwei: [18, 162], band: [-30, 18, 162, 210], tief: [18, 162, 270] }[o.fenster] || [];
    for (const w of wo) FEN.push({ w, a0: w - hb, a1: w + hb });
    const norm = w => ((((w - T1[1]) % 360) + 360) % 360) + T1[1], // an angle counted from the door's left side round to its right
      A0 = T1[1],
      A1 = T1[0] + 360;
    K.teil('Scherengitter');
    // two layers of laths that cross; each runs up slanting round the wall
    const n = Math.round(((A1 - A0) * RAD * Rg) / 0.24),
      dreh = (0.72 * o.h) / Rg / RAD, // how far a lath runs round on its way up
      teiler = 5;
    let nL = 0,
      lL = 0;
    for (const s of [1, -1])
      for (let i = -Math.ceil(dreh / ((A1 - A0) / n)); i <= n; i++) {
        const a = A0 + ((A1 - A0) * i) / n + (s < 0 ? dreh : 0);
        // the stretch of it that lies between the door posts
        let t0 = 0,
          t1 = 1;
        if (s > 0) {
          t0 = Math.max(0, (A0 - a) / dreh);
          t1 = Math.min(1, (A1 - a) / dreh);
        } else {
          t0 = Math.max(0, (a - A1) / dreh);
          t1 = Math.min(1, (a - A0) / dreh);
        }
        if (t1 - t0 < 0.08) continue;
        const r = Rg + s * 0.0065,
          Q = Array.from({ length: teiler + 1 }, (_, k) => {
            const t = t0 + ((t1 - t0) * k) / teiler;
            return pol(a + s * dreh * t, r, ZF + 0.012 + (o.h - 0.012) * t);
          });
        H.leiste('stange', Q, [0.026, 0.011], k => pol(a + s * dreh * (t0 + ((t1 - t0) * k) / teiler), 1, 0));
        nL++;
        lL += (t1 - t0) * Math.hypot(o.h, 0.72 * o.h);
      }
    K.fl('Wände', 'Scherengitter aus Eschenleisten 26 × 11 mm', r2(lL), 'm');
    // the woven bands round the lattice
    K.teil('Spannband');
    for (const z of [ZF + o.h * 0.5, zW - 0.05])
      H.leiste(zier, kreis(Rg + 0.02, z, 60, A0 - 1, A1 + 1), [0.005, 0.055], auf);
    K.fl('Wände', 'Gewebte Spannbänder', r2(2 * TAU * Rg), 'm');
    // ---------------- 4: crown, posts, poles ----------------
    K.phase(4);
    K.teil('Dachkranz');
    H.leiste('stange', kreis(rK, zK, 36), [0.055, 0.1], auf, { zu: true });
    H.leiste('stange', kreis(rK * 0.42, zK + 0.13, 24), [0.035, 0.05], auf, { zu: true });
    for (let k = 0; k < 8; k++) {
      // bent spokes from the ring up to the little ring in the middle
      const w = k * 45 + 22.5;
      H.leiste(
        'stange',
        Array.from({ length: 6 }, (_, i) =>
          pol(w, rK * (1 - i * 0.116), zK + 0.03 + 0.1 * Math.sin((i / 5) * Math.PI * 0.5))
        ),
        [0.03, 0.04],
        auf
      );
    }
    K.fl('Dach', 'Dachkranz aus gebogener Esche', 1, 'Stück');
    const stuetzen = o.w >= 4.6;
    if (stuetzen) {
      K.teil('Stütze');
      for (const s of [-1, 1]) {
        K.box('stange', s * rK - 0.035, s * rK + 0.035, -0.035, 0.035, ZF, zK - 0.05, 'z');
        // a forked head under the crown
        for (const t of [-1, 1])
          H.stab('stange', [s * rK, t * 0.02, zK - 0.33], [s * rK, t * 0.2, zK - 0.055], [0.04, 0.04]);
        K.box('stange', s * rK - 0.06, s * rK + 0.06, -0.06, 0.06, ZF, ZF + 0.03, null, { cast: false });
        K.col(s * rK - 0.04, s * rK + 0.04, -0.04, 0.04, ZF, zK);
      }
      K.holz('Tragwerk', 'Mittelstützen', [7, 7], zK - ZF, 2);
    }
    K.teil('Dachstange');
    const nS = Math.round((TAU * Rg) / 0.42),
      zR = r => zW + (Rg - r) * Math.tan(neig); // a pole's middle line over the ground
    for (let i = 0; i < nS; i++) {
      const w = (360 * (i + 0.5)) / nS + 90,
        r0 = Rg + 0.05,
        r1 = rK - 0.03;
      H.stange('stange', pol(w, r0, zR(r0) + 0.012), pol(w, r1, zR(r1) + 0.012), 0.0185, 7);
    }
    K.fl('Dach', 'Dachstangen Esche rund 37 mm', nS, 'Stück');
    // ---------------- 5: roof felt and canvas, the light dome ----------------
    K.phase(5);
    const Re = Ra + o.ueb, // the eaves
      zD = r => zR(r) + 0.05, // the canvas over the poles
      haut = (r, w, tief) => {
        // the cloth hangs a little between the poles, less near the crown
        const t = klemm((r - rK) / (Ra - rK), 0, 1);
        return (
          zD(r) -
          tief * Math.sin(Math.PI * t) * (0.5 - 0.5 * Math.cos(((w - 90) / 360) * nS * TAU)) +
          0.006 * Math.sin(w * RAD * 21 + r * 5) * t
        );
      },
      nu = nS * 3,
      prof = [
        rK + 0.02,
        rK + 0.3,
        rK + (Ra - rK) * 0.4,
        rK + (Ra - rK) * 0.62,
        rK + (Ra - rK) * 0.82,
        Ra - 0.04,
        Ra + 0.015,
      ],
      dachF = (tief, tiefer) => (u, v, i, j) => {
        const w = u * 360,
          r = prof[Math.min(prof.length - 1, j)];
        return pol(w, r, haut(r, w, tief) - tiefer);
      },
      // the eaves: the cloth falls over the wall in small waves (t 0 … 1 down)
      saum = (w, t) => {
        // over the door it is tied up, so that the leaf swings free
        const k = 1 - klemm((wT0 + 9 - Math.abs(((((w - 90) % 360) + 540) % 360) - 180)) / 9, 0, 1) * 0.86;
        return [
          Ra +
            0.015 +
            Math.sin(t * 1.5) * (Re - Ra - 0.02) * (0.8 + 0.2 * Math.sin(w * RAD * 31) * Math.sin(w * RAD * 7)),
          haut(Ra + 0.015, w, 0.02) - (t * 0.15 + 0.012 * t * Math.sin(w * RAD * 46)) * k,
        ];
      };
    K.teil('Dachplane');
    H.flaeche(tuch, dachF(0.02, 0), nu, prof.length - 1, { ring: true, um: true });
    H.flaeche(tuch, (u, v) => pol(u * 360, ...saum(u * 360, v)), nu, 3, { ring: true, um: true, dick: 0.003 });
    K.teil('Filzdecke');
    // what one sees from inside between the poles: a cotton lining under the felt
    H.flaeche('leinen', dachF(0.012, 0.028), nS * 2, prof.length - 1, { ring: true });
    const mD = Math.PI * (Ra + rK) * Math.hypot(Ra - rK, zD(rK) - zD(Ra));
    K.fl('Dach', 'Segeltuch Baumwolle-Polyester 380 g', r2(mD * 1.12 + TAU * Ra * 0.2));
    K.fl('Dach', 'Wollfilz 10 mm', r2(mD));
    if (o.band !== 'ohne') {
      K.teil('Zierband');
      H.leiste(
        zier,
        Array.from({ length: 90 }, (_, i) => {
          const [r, z] = saum(i * 4, 0.42);
          return pol(i * 4, r + 0.006, z);
        }),
        [0.003, 0.06],
        auf,
        { zu: true }
      );
    }
    K.teil('Dachgurt');
    // straps over the roof, from the crown down to the belt round the wall
    const nG = 8;
    for (let k = 0; k < nG; k++)
      for (const s of [-1, 1]) {
        const w0 = (360 * k) / nG + 90 + 22.5,
          Q = Array.from({ length: 9 }, (_, i) => {
            const t = i / 8,
              r = rK + 0.05 + (Ra - rK - 0.04) * t,
              w = w0 + s * 16 * t;
            return pol(w, r, haut(r, w, 0.004) + 0.012);
          });
        H.leiste('gurt', Q, [0.032, 0.003], i => {
          const q = Q[i],
            l = Math.hypot(q[0], q[1]) || 1;
          return [(q[0] / l) * Math.sin(neig), (q[1] / l) * Math.sin(neig), Math.cos(neig)];
        });
      }
    K.fl('Dach', 'Spanngurte und Seile', 1, 'Satz');
    K.teil('Lichtkuppel');
    const zk0 = zD(rK) + 0.02;
    H.dreh(
      'glas',
      [0, 0, zk0],
      [
        [rK + 0.05, 0],
        [rK + 0.03, 0.05],
        [rK * 0.86, 0.13],
        [rK * 0.6, 0.2],
        [rK * 0.3, 0.235],
        [0.01, 0.245],
      ],
      { seg: 32, glatt: true, x: { glass: true } }
    );
    H.leiste('stahl', kreis(rK + 0.05, zk0 + 0.004, 40), [0.03, 0.014], auf, { zu: true });
    K.fl('Türen und Fenster', 'Lichtkuppel Acrylglas zum Aufstellen', 1, 'Stück');
    // ---------------- 6: wall felt and canvas, windows, door ----------------
    K.phase(6);
    // the wall round from the door's left to its right, in pieces beside, under and over the windows
    const Lk = FEN.map(f => [norm(f.a0), norm(f.a1)]).sort((a, b) => a[0] - b[0]),
      seil = [ZF + o.h * 0.32, ZF + o.h * 0.74],
      // folds of the cloth, drawn in where the two ropes lie
      falte = (w, z) =>
        0.008 * Math.sin(w * RAD * Ra * 7.3 + z * 1.6 + 1.7 * Math.sin(w * RAD * 5)) +
        0.002 * Math.sin(w * RAD * Ra * 19 - z * 0.8) -
        seil.reduce((s, q) => s + 0.012 * Math.exp(-(((z - q) / 0.07) ** 2)), 0),
      stueck = (a, b, z0, z1, m, r, um) =>
        H.flaeche(
          m,
          (u, v) => {
            const w = a + (b - a) * u,
              z = z0 + (z1 - z0) * v;
            return pol(w, r + falte(w, z) * (um ? 0.4 : 1), z);
          },
          Math.max(1, Math.round(((b - a) * RAD * Ra) / (um ? 0.2 : 0.085))),
          Math.max(1, Math.round((z1 - z0) / (um ? 0.6 : 0.13))),
          { um: !!um }
        ),
      zw1 = haut(Ra, 0, 0) - 0.01;
    for (const [m, r, um, name] of [
      [tuch, Ra, false, 'Wandplane'],
      ['leinen', Rg + 0.03, true, 'Filzwand'],
    ]) {
      K.teil(name);
      for (const [a, b] of frei(A0, A1, Lk)) stueck(a, b, ZF - 0.05, zw1, m, r, um);
      for (const [a, b] of Lk) {
        stueck(a, b, ZF - 0.05, fz[0], m, r, um);
        stueck(a, b, fz[1], zw1, m, r, um);
      }
    }
    // beside the door the cloth is drawn round the frame's edge
    K.teil('Wandplane');
    for (const s of [-1, 1])
      K.box(
        tuch,
        Math.min(s * (dW / 2 + 0.07), s * (dW / 2 + 0.115)),
        Math.max(s * (dW / 2 + 0.07), s * (dW / 2 + 0.115)),
        yT - 0.1,
        yT - 0.012,
        ZF - 0.04,
        zw1,
        'z'
      );
    const mW = TAU * Ra * o.h;
    K.fl('Material', 'Segeltuch Baumwolle-Polyester 380 g', r2(mW * 1.08));
    K.fl('Material', 'Wollfilz 10 mm', r2(mW));
    K.fl('Material', 'Innentuch Baumwolle', r2(mW + mD));
    K.teil('Seil');
    // two ropes round the wall, tied to the door frame
    for (const z of seil)
      H.schlauch(
        'seil',
        kreis(Ra + 0.004, z, 72, A0 + 0.5, A1 - 0.5).map((p, i) => [p[0], p[1], p[2] + 0.009 * Math.sin(i * 0.7)]),
        0.0085,
        { seg: 5 }
      );
    for (const f of FEN) {
      K.teil('Fensterrahmen', f.w);
      const c = Math.cos(f.w * RAD),
        s = Math.sin(f.w * RAD),
        q = [-s, c, 0], // along the wall
        aus = [c, s, 0],
        L = (Ra + 0.004) * Math.cos(hb * RAD),
        P = (a, z, d) => [aus[0] * (L + d) + q[0] * a, aus[1] * (L + d) + q[1] * a, z],
        b = fb / 2;
      for (const [a, z, a2, z2, qq] of [
        [-b - 0.02, fz[0], b + 0.02, fz[0], [0.07, 0.05]],
        [-b - 0.02, fz[1], b + 0.02, fz[1], [0.07, 0.05]],
        [-b, fz[0], -b, fz[1], [0.05, 0.07]],
        [b, fz[0], b, fz[1], [0.05, 0.07]],
        [0, fz[0], 0, fz[1], [0.025, 0.035]],
        [-b, (fz[0] + fz[1]) / 2 + 0.06, b, (fz[0] + fz[1]) / 2 + 0.06, [0.03, 0.025]],
      ])
        H.stab('rahmenholz', P(a, z, 0), P(a2, z2, 0), qq, a === a2 ? { n: aus } : {});
      K.teil('Fensterscheibe', f.w);
      H.tafel(
        'glas',
        [
          [-b, 0],
          [b, 0],
          [b, fz[1] - fz[0]],
          [-b, fz[1] - fz[0]],
        ],
        { o: P(0, fz[0], -0.004), eu: q, ev: [0, 0, 1] },
        0.006,
        { x: { glass: true } }
      );
      K.fl(
        'Türen und Fenster',
        `Fenster ${Math.round(fb * 100)} × ${Math.round((fz[1] - fz[0]) * 100)} cm`,
        1,
        'Stück'
      );
    }
    const lw = dbl ? dW / 2 : dW,
      leaf = (x, dir, key) => ({
        key,
        x,
        y: yT - 0.03,
        dir,
        w: lw,
        z0: ZF + 0.034,
        z1: zo - 0.004,
        sign: dir,
        glass: glasT,
        out: true,
        teile: blatt(lw, dH - 0.038, dir, glasT, dbl && dir < 0),
      }),
      doors = dbl ? [leaf(-dW / 2, 1, 'a'), leaf(dW / 2, -1, 'b')] : [leaf(-dW / 2, 1, 'a')];
    K.fl(
      'Türen und Fenster',
      `${dbl ? 'Doppeltür' : 'Tür'}${glasT ? ' mit Glas' : ''} ${Math.round(dW * 100)} × ${Math.round(dH * 100)} cm`,
      1,
      'Stück'
    );
    // ---------------- 8: the stove in the middle, its pipe through the crown ----------------
    const eingebaut = [],
      fest = [],
      D = HDEKO.von(K, H);
    let O = null;
    if (eing) {
      K.phase(8);
      O = H.ofen(0, 0.02, ZF, zK + 0.5, [0, 1], { b: 0.42, t: 0.38, h: 0.62, rosette: false, ueber: 0.66 }); // (natur-waerme: 80 cm over a roof of cloth – ThürFeuVO § 9)
      K.fl('Ausstattung', 'Kleiner Holzofen 5 kW mit Ofenrohr und Durchführung im Kranz', 1, 'Satz');
      fest.push([-0.24, 0.24, -0.22, 0.24, 0, 0.9]);
      if (stuetzen) for (const s of [-1, 1]) fest.push([s * rK - 0.05, s * rK + 0.05, -0.05, 0.05, 0, 1.9]);
      eingebaut.push({
        art: 'ofen',
        x: 0,
        y: 0.72,
        z: 0.35,
        label: 'Ofen in der Mitte',
        d: null,
        i: -1,
        k: 0,
        fest: 'ofen',
        flue: [r2(O.flue[0]), r2(O.flue[1]), r2(O.flue[2] - ZF)],
        ofen: [0, 0.02],
      });
      wohnlich();
    }
    // a bench round the back wall with cushions on it, tea on the low table, rugs, lanterns under the crown, a sideboard and pegs by the door
    function wohnlich() {
      const gross = o.w >= 4.6,
        ba = gross ? [196, 344] : [212, 328],
        rb = Ri - (gross ? 0.64 : 0.56), // the bench's front edge
        ra = Ri - 0.02,
        hb = 0.36,
        teil = 6,
        W = i => ba[0] + ((ba[1] - ba[0]) * i) / teil;
      K.teil('Wandbank');
      const bogen = (r, z, n = 26) => kreis(r, z, n, ba[0], ba[1]);
      H.leiste('moebel', bogen(rb + 0.03, ZF + hb - 0.06), [0.03, 0.12], auf);
      H.leiste('moebel', bogen(rb + 0.05, ZF + 0.05), [0.02, 0.09], auf);
      for (const [p, q, i] of bretter(rb + 0.005, ra, 0.115, 0.004, 5))
        H.leiste('moebel', bogen((p + q) / 2, ZF + hb + 0.01 - rnd(i, 4) * 0.001, 24), [q - p, 0.02], auf);
      for (let i = 0; i <= teil; i++)
        for (const r of [rb + 0.05, ra - 0.08])
          K.box(
            'moebel',
            pol(W(i), r, 0)[0] - 0.024,
            pol(W(i), r, 0)[0] + 0.024,
            pol(W(i), r, 0)[1] - 0.024,
            pol(W(i), r, 0)[1] + 0.024,
            ZF,
            ZF + hb,
            'z'
          );
      for (let i = 0; i < teil; i++) {
        const m = (W(i) + W(i + 1)) / 2,
          h = ((W(i + 1) - W(i)) / 2) * RAD,
          r = (rb + ra) / 2;
        H.schraeg(...pol(m, r, 0).slice(0, 2), m + 90, Math.tan(h) * r, (ra - rb) / 2, ZF, ZF + hb + 0.1);
        const E = [
          pol(W(i), rb, 0),
          pol(W(i), ra, 0),
          pol(W(i + 1), rb, 0),
          pol(W(i + 1), ra, 0),
          pol(m, ra, 0),
          pol(m, rb, 0),
        ];
        fest.push(
          [
            Math.min(...E.map(p => p[0])),
            Math.max(...E.map(p => p[0])),
            Math.min(...E.map(p => p[1])),
            Math.max(...E.map(p => p[1])),
            0,
            hb + 0.1,
          ].map(r2)
        );
      }
      // upholstery in three pieces, its edges rounded
      const mz = ZF + hb + 0.13;
      for (let i = 0; i < 3; i++) {
        const a = W(i * 2) + 0.5,
          b = W(i * 2 + 2) - 0.5;
        D.mach('bunt', ['petrol', 'salbei', 'petrol'][i], Q =>
          H.flaeche(
            null,
            (u, v) => {
              const e = v < 0.12 ? v / 0.12 : v > 0.9 ? (1 - v) / 0.1 : 1,
                f = u < 0.04 ? u / 0.04 : u > 0.96 ? (1 - u) / 0.04 : 1,
                q = Math.sqrt(1 - (1 - e) ** 2) * Math.sqrt(1 - (1 - f) ** 2);
              return pol(
                b + (a - b) * u,
                rb + 0.012 + (ra - rb - 0.03) * v,
                ZF + hb + 0.02 + 0.11 * q + 0.003 * Math.sin(u * 40 + v * 9)
              );
            },
            26,
            9,
            { S: Q }
          )
        );
      }
      const L = ['karo', 'senf', 'kelim', 'creme', 'rost', 'blumen', 'taube', 'strick', 'wein', 'karo', 'senf'],
        nK = gross ? 11 : 7;
      for (let i = 0; i < nK; i++) {
        const w = ba[0] + 6 + ((ba[1] - ba[0] - 12) * i) / (nK - 1),
          p = pol(w, ra - 0.13, mz + 0.19);
        D.kissen(p, 0.4 + (i % 3) * 0.03, 0.38, 0.14, L[i % L.length], w + 90 + (i % 2 ? 5 : -6), 16);
      }
      const an = (w, r, z, f, dz = 0) => D.bei(pol(w, r, z), w + 90 + dz, f); // set at an angle of the round, its front to the middle
      an(ba[0] + 26, rb + 0.3, mz - 0.004, () => D.fell([0, 0, 0], 0.44, 0.27, 8));
      an(ba[1] - 14, rb + 0.24, mz, () => D.gefaltet([0, 0, 0], 0.42, 0.3, 'karo', 5));
      an(ba[1] - 42, rb + 0.22, mz, () => D.buchOffen([0, 0, 0], 12, 'tanne'));
      D.fertig('Polster');
      // hangings on the lattice behind it
      for (const [a, b, sw] of gross
        ? [
            [238, 302, 'kelim'],
            [200, 222, 'quilt'],
            [318, 340, 'quilt'],
          ]
        : [[248, 292, 'kelim']])
        D.mach('bunt', sw, Q =>
          H.flaeche(
            null,
            (u, v) => pol(b + (a - b) * u, Rg - 0.03 - 0.006 * Math.sin(u * 26), ZF + hb + 0.36 + (o.h - hb - 0.5) * v),
            18,
            3,
            { S: Q, um: true, dick: 0.006 }
          )
        );
      D.fertig('Wandbehang');
      // rugs, the low table with tea and floor cushions
      if (gross) {
        const ty = -(rb + 0.4) / 2 - 0.02;
        for (const [w, r, l, b, sw, dz] of [
          [205, Ri * 0.52, 1.5, 0.86, 'kelim', 4],
          [335, Ri * 0.52, 1.5, 0.86, 'flicken', -5],
          [270, rb - 0.36, 1.7, 0.7, 'kelim', 2],
        ])
          an(w, r, ZF + (w === 270 ? 0.01 : 0), () => D.teppich([0, 0, 0], l, b, sw, 0), dz);
        D.fertig('Teppich');
        K.teil('Teetisch');
        H.dreh(
          'eiche',
          [0, ty, ZF + 0.3],
          [
            [0.001, 0],
            [0.33, 0],
            [0.345, 0.012],
            [0.34, 0.034],
            [0.001, 0.036],
          ],
          { seg: 28 }
        );
        for (let i = 0; i < 3; i++)
          H.stange(
            'eiche',
            [Math.cos(i * 2.094 + 0.5) * 0.2, ty + Math.sin(i * 2.094 + 0.5) * 0.2, ZF + 0.31],
            [Math.cos(i * 2.094 + 0.5) * 0.27, ty + Math.sin(i * 2.094 + 0.5) * 0.27, ZF + 0.012],
            0.017,
            8
          );
        K.col(-0.3, 0.3, ty - 0.3, ty + 0.3, ZF, ZF + 0.35);
        fest.push([-0.34, 0.34, r2(ty - 0.34), r2(ty + 0.34), 0, 0.4]);
        D.bei([0, ty, ZF + 0.336], 0, () => {
          D.kanne([-0.02, 0.03, 0], 'emailblau', 30, 0.95);
          D.tasse([0.2, 0.08, 0], 'creme', 20);
          D.tasse([-0.2, -0.08, 0], 'creme', 200);
          D.tasse([0.09, -0.2, 0], 'rost', 280);
          D.schale([0.19, -0.1, 0], 'ton', 0.09);
          D.kerzenteller([-0.13, 0.19, 0], 2);
        });
        D.fertig('Geschirr');
        for (const [x, y, sw] of [
          [-0.62, ty + 0.12, 'rost'],
          [0.62, ty + 0.08, 'senf'],
        ]) {
          D.rund(
            'bunt',
            sw,
            [x, y, ZF + 0.012],
            [
              [0.2, 0],
              [0.24, 0.035],
              [0.24, 0.1],
              [0.19, 0.135],
              [0.001, 0.14],
            ],
            22
          );
          D.rund(
            'bunt',
            'creme',
            [x, y, ZF + 0.075],
            [
              [0.2415, 0],
              [0.2435, 0.006],
              [0.2415, 0.012],
            ],
            22
          );
        }
        D.fertig('Sitzkissen');
      }
      // by the door: a sideboard with the kitchen things on the right, pegs and boots on the left
      const wS = 38;
      an(wS, Ri - 0.24, ZF, () => {
        K.teil('Anrichte');
        const b = 0.5;
        for (const s of [-1, 1])
          D.holz('moebel', s < 0 ? -b : b - 0.03, s < 0 ? -b + 0.03 : b, -0.19, 0.17, 0, 0.8, 'z');
        D.holz('eiche', -b - 0.02, b + 0.02, -0.2, 0.2, 0.8, 0.832);
        for (const z of [0.06, 0.42]) D.holz('moebel', -b + 0.03, b - 0.03, -0.19, 0.16, z, z + 0.022);
        D.holz('moebel', -b + 0.03, b - 0.03, -0.2, -0.186, 0.06, 0.8);
        D.kessel([0.3, 0.0, 0.832], 'emailgruen', 150);
        D.topf([-0.33, -0.02, 0.832], 'emailblau', 0.095, 0.1, 20);
        D.glas([-0.09, 0.02, 0.832], 'zimt', 0.14);
        D.glas([0.02, -0.03, 0.832], 'heu', 0.16, 0.042, 'kork');
        D.glas([0.11, 0.05, 0.832], 'wein', 0.12, 0.04, 'blumen');
        [-0.34, -0.22, -0.1].forEach((x, i) =>
          D.rund(
            'glanz',
            ['creme', 'taube', 'creme'][i],
            [x, 0, 0.442],
            [
              [0.001, 0.003],
              [0.035, 0.003],
              [0.07, 0.045],
              [0.066, 0.045],
              [0.03, 0.012],
              [0.001, 0.01],
            ],
            14
          )
        );
        for (let i = 0; i < 5; i++) D.teller([0.22, 0, 0.442 + i * 0.012], i % 2 ? 'creme' : 'taube', 0.115);
        D.korb([-0.2, 0, 0.082], 0.15, 0.19, 'aepfel', false);
        D.korb([0.21, 0, 0.082], 0.16, 0.2, 'wolle', false);
        D.fertig('Küchenzeug');
      });
      const ps = pol(wS, Ri - 0.24, 0);
      H.schraeg(ps[0], ps[1], wS + 90, 0.52, 0.2, ZF, ZF + 0.85);
      fest.push([r2(ps[0] - 0.45), r2(Math.min(ps[0] + 0.45, Ri)), r2(ps[1] - 0.45), r2(ps[1] + 0.4), 0, 0.95]);
      an(gross ? 127 : 134, Rg - 0.035, ZF + 1.52, () => D.haken([0, 0, 0], ['jacke', 'hut', 'tasche'], 0, 0.2));
      an(gross ? 122 : 128, Ri - 0.24, ZF, () => D.stiefel([0, 0, 0], 'tanne', 8));
      D.fertig('Garderobe');
      const [kx, ky] = pol(gross ? 153 : 172, Ri - 0.26, 0);
      D.korb([kx, ky, ZF], 0.2, 0.26, 'holz');
      fest.push([r2(kx - 0.2), r2(kx + 0.2), r2(ky - 0.2), r2(ky + 0.2), 0, 0.4]);
      D.fertig('Holzkorb');
      // a pot plant hanging, herbs under the poles, light all round
      for (const [w, a, k] of [
        [62, 'lavendel', 1],
        [69, 'schafgarbe', 2],
        [112, 'salbei', 3],
        [119, 'hagebutte', 4],
      ]) {
        const r = Ri * 0.8;
        D.bund(pol(w, r, zR(r) - 0.02), a, 0.26, k);
      }
      D.fertig('Kräuter');
      D.lichterkette(
        Array.from({ length: 23 }, (_, i) =>
          pol(T1[1] + 6 + ((360 - (T1[1] - T1[0]) - 12) * i) / 22, Rg - 0.05, zW - 0.09)
        ),
        { je: 0.3, k: 0.26, durchhang: 0.09, kabel: 'kaffee' }
      );
      for (const [w, l] of gross
        ? [
            [225, 0.34],
            [315, 0.46],
          ]
        : [[270, 0.3]]) {
        const r = rK + 0.46;
        D.pendel(pol(w, r, zR(r) - 0.012), l, 'papier', 0.15, 'korb');
      }
      D.fertig('Lichter');
      eingebaut.push({
        art: 'licht',
        x: 0,
        y: r2(-Ri * 0.45),
        z: 1.75,
        label: 'Licht',
        d: null,
        i: -1,
        k: 7,
        fest: 'licht',
        farbe: 0xffc078,
        weite: 5,
        staerke: 0.72,
        selbst: true,
        schalter: [r2(dW / 2 + 0.16), r2(yT - 0.14), 1.12],
      });
      for (const [w, k] of [
        [ba[0] + 30, 1],
        [252, 2],
        [ba[1] - 30, 3],
      ]) {
        const p = pol(w, rb + 0.28, 0),
          z = pol(w, rb - 0.3, 0);
        eingebaut.push({
          art: 'sitzen',
          x: r2(p[0]),
          y: r2(p[1]),
          z: r2(hb + 0.13),
          label: 'Auf die Bank setzen',
          d: null,
          i: -1,
          k,
          fest: 'bank' + k,
          eye: r2(hb + 0.88),
          yaw: Math.round((((Math.atan2(-p[0], -p[1]) / RAD) % 360) + 360) % 360),
          zu: [r2(z[0]), r2(z[1])],
        });
      }
      {
        const w = ba[0] + 34,
          p = pol(w, rb + 0.3, 0),
          z = pol(w, rb - 0.3, 0);
        eingebaut.push({
          art: 'liegen',
          x: r2(p[0]),
          y: r2(p[1]),
          z: r2(hb + 0.14),
          label: 'Auf die Bank legen',
          d: null,
          i: -1,
          k: 5,
          fest: 'liege',
          eye: r2(hb + 0.4),
          yaw: 60,
          zu: [r2(z[0]), r2(z[1])],
        });
      }
      // outside: a lantern on each side of the door, a wreath on the lintel, small lights along the eaves
      for (const s of [-1, 1]) {
        const p = [s * (dW / 2 + 0.36), Math.sqrt(Math.max(0, Rd * Rd - (dW / 2 + 0.36) ** 2)) - 0.14, ZF];
        D.laterne(p, 'eisen', 1.15, s * 12);
      }
      D.topfpflanze(
        [-(dW / 2 + 0.72), Math.sqrt(Math.max(0, Rd * Rd - (dW / 2 + 0.72) ** 2)) - 0.17, ZF],
        0.4,
        'geranie',
        3,
        'terra'
      );
      D.fertig('Türschmuck', { aussen: true });
      K.fl('Ausstattung', 'Textilien, Geschirr, Lampen, Kleines', 1, 'Satz');
      K.fl('Ausstattung', 'Wandbank mit Polster, Anrichte, Teetisch', 1, 'Satz');
    }
    // ---------------- colliders ----------------
    H.ring([0, 0], Rg + 0.02, 0.1, 0, zW + 0.1, [[T1[0], T1[1]]], 0.5);
    for (const s of [-1, 1])
      K.col(
        Math.min(s * (dW / 2), s * (dW / 2 + 0.12)),
        Math.max(s * (dW / 2), s * (dW / 2 + 0.12)),
        yT - 0.1,
        yT,
        0,
        zW + 0.1
      );
    // ---------------- the loose things round the wall ----------------
    // back to the wall at the angle w, looking to the middle
    const ding = id => HKIT.DINGE.finde(id),
      rund = (id, w, x = {}) => {
        const m = (ding(id) || { mass: [0.5, 0.5, 0.5] }).mass,
          r = Math.sqrt(Math.max(0.1, (Ri - 0.03) ** 2 - (m[0] / 2) ** 2)) - m[2] / 2 - (x.vor || 0),
          e = {
            d: id,
            x: r2(Math.cos(w * RAD) * r),
            y: r2(Math.sin(w * RAD) * r),
            az: Math.round(((((x.az || 0) - w) % 360) + 720) % 360),
          };
        if (x.z != null) e.z = x.z;
        return e;
      },
      gross = o.w >= 4.6,
      satz = [
        ...(gross ? [rund('schaukelstuhl', 178, { vor: 0.06 })] : []),
        ...(o.w >= 4.2 ? [rund('hocker', gross ? 14 : 8, { vor: 0.12 })] : []),
      ],
      Ro = HKIT.raum(T0, o, {
        hw: r2(Ri),
        hd: r2(Ri),
        zf: ZF,
        zh: r2(o.h),
        tuer: { a0: -dW / 2, a1: dW / 2, lw },
        ofen: O ? { x: 0, y: 0.02, r: [-0.21, 0.21, -0.17, 0.21, 0, 0.9], auf: [0, 1] } : null,
        fest,
        eingebaut,
      }),
      innen = HKIT.einrichten(K, o, Ro, satz, ding),
      first = zk0 + 0.25,
      q = { nF, nS, nL },
      flach = L => L.map(p => [r2(p[0]), r2(p[1])]);
    return {
      typ: T0.id,
      o,
      parts: K.P,
      cols: K.C,
      walks: K.W,
      doors,
      foot: {
        hx: Ra,
        hy: Ra,
        ver: 0,
        roof: [-Rd, Rd, -Rd, Rd],
        door: [-dW / 2, dW / 2],
        bare: true,
        bareX: 0.1,
        drape: false,
        klasse: 0,
        straeucher: null,
        umriss: { wand: flach(kreis(Ra, 0, 40)), dach: flach(kreis(Rd, 0, 40)), innen: [flach(kreis(rK, 0, 20))] },
      },
      facts: {
        name: T0.name,
        kind: 'haus',
        grund: r2(Math.PI * Ra * Ra),
        innen: r2(Math.PI * Ri * Ri),
        raum: r2(Math.PI * Ra * Ra * (o.h + (zK - zW) * 0.4)),
        wand: r2(zW),
        wandMittel: r2(zW + 0.1),
        first: r2(first),
        dach: r2(mD),
        feuer: eing,
        funken: false,
        klein: false,
        flaeche: false,
        linie: false,
        gel: null,
        terrasse: false,
        aufenthalt: true,
        geschlossen: true,
        glas: false,
        anbau: null,
      },
      list: K.L,
      extra: { flue: O ? O.flue : null },
      innen,
      licht: D.licht,
      lichtRaum: { rund: [0, 0, Rg + 0.02, ZF - 0.005, zK + 0.06], kegel: [zR(Rg) + 0.05, zR(0) + 0.05] }, // (kegel: v25-drinnen, the roof at the wall and over the middle)
      // by day the canvas is one great lampshade
      tag: { tuch: { leinen: 0.3 }, grund: 0.15 },
      phasen: phasen(q, o, eing),
      bau: bauweise(q, o, eing, { Ra, Rd, dW, dbl, nFen: FEN.length, stuetzen, nG }),
      rat: () => [
        [
          'tipp',
          'jurte',
          `Jurte ${String(o.w).replace('.', ',')} m: ${(Math.PI * Ra * Ra).toFixed(1).replace('.', ',')} m² rund, ${nL} Leisten, ${nS} Dachstangen, die beiden Bänder halten alles zusammen.`,
          'Das Dach drückt die Wand nach außen – die umlaufenden Bänder nehmen das auf, deshalb kommt sie ohne Pfosten in der Wand aus. Der Filz muss trocknen können: das Deck braucht Luft von unten, die Plane reicht nur bis knapp über den Rand. An einem sonnigen Platz ohne überhängende Äste hält das Tuch zehn bis fünfzehn Jahre; bei Schnee das Dach abkehren.',
        ],
        [
          'hint',
          'jurte-recht',
          'Auch ein Zelthaus auf einem Holzdeck ist eine bauliche Anlage, wenn es länger stehen bleibt.',
          'Entscheidend ist, dass es dazu bestimmt ist, an einem Ort zu bleiben (Thüringer Bauordnung § 2 Abs. 1). Soll sie länger als ein paar Sommerwochen stehen, vorher beim Bauamt nachfragen.',
        ],
      ],
    };
  }
  // the door: broad boards in a frame, a diamond of laths on them, low and heavy as the old ones
  function blatt(w, h, dir, glas, ohneGriff) {
    const P = [],
      a = dir,
      box = (m, x0, x1, d0, d1, z0, z1, g) =>
        P.push({ t: 'box', m, a: [x0, x1, Math.min(d0 * a, d1 * a), Math.max(d0 * a, d1 * a), z0, z1], g: g || null }),
      stab = (m, p, q, b) =>
        P.push({ t: 'stab', m, von: [p[0], p[1] * a, p[2]], bis: [q[0], q[1] * a, q[2]], q: b, n: [0, a, 0] }),
      u = 0.07,
      zm0 = h * 0.42;
    for (const [x0, x1, z0, z1] of [
      [0.004, u, 0, h],
      [w - u, w - 0.004, 0, h],
      [u, w - u, 0, u + 0.03],
      [u, w - u, h - u, h],
      [u, w - u, zm0 - 0.03, zm0 + 0.03],
    ])
      box('tuerholz', x0, x1, -0.018, 0.022, z0, z1, x1 - x0 > 0.1 ? 'x' : 'z');
    // (tongues in the joints: a core in the middle, no daylight comes through)
    box('tuerholz', u, w - u, -0.002, 0.003, u + 0.03, zm0 - 0.03, 'z');
    if (!glas) box('tuerholz', u, w - u, -0.002, 0.003, zm0 + 0.03, h - u, 'z');
    for (const [p, q, i] of bretter(u, w - u, 0.13, 0.002, 9 + dir))
      box('tuerholz', p, q, -0.006, 0.008 - 0.001 * rnd(i, 3), u + 0.03, zm0 - 0.03, 'z');
    if (glas) {
      box('glas', u, w - u, -0.003, 0.003, zm0 + 0.03, h - u);
      box('trimw', w / 2 - 0.012, w / 2 + 0.012, -0.012, 0.012, zm0 + 0.03, h - u);
      box('trimw', u, w - u, -0.012, 0.012, h * 0.72 - 0.012, h * 0.72 + 0.012);
    } else
      for (const [p, q, i] of bretter(u, w - u, 0.13, 0.002, 4 + dir))
        box('tuerholz', p, q, -0.006, 0.008 - 0.001 * rnd(i, 3), zm0 + 0.03, h - u, 'z');
    // diamonds of thin laths on the boarded fields
    for (const [z0, z1] of glas
      ? [[u + 0.03, zm0 - 0.03]]
      : [
          [u + 0.03, zm0 - 0.03],
          [zm0 + 0.03, h - u],
        ]) {
      const E = [
        [u, 0.014, (z0 + z1) / 2],
        [w / 2, 0.014, z1],
        [w - u, 0.014, (z0 + z1) / 2],
        [w / 2, 0.014, z0],
      ];
      E.forEach((p, i) => stab('stange', p, E[(i + 1) % 4], [0.02, 0.01]));
    }
    for (const z of [0.2, h - 0.24]) {
      box('ofen', -0.01, 0.2, 0.022, 0.027, z, z + 0.032);
      P.push({ t: 'pipe', m: 'ofen', ax: 'z', c: [0, 0.026 * a, z + 0.016], len: 0.06, r: 0.01 });
    }
    if (!ohneGriff)
      for (const s of [1, -1]) {
        P.push({
          t: 'pipe',
          m: 'ofen',
          ax: 'y',
          c: [w - 0.035, (s > 0 ? 0.04 : -0.036) * a, 0.92],
          len: 0.04,
          r: 0.007,
        });
        P.push({ t: 'ball', m: 'ofen', c: [w - 0.035, (s > 0 ? 0.062 : -0.058) * a, 0.92], r: 0.022, sz: 1, det: 1 });
      }
    return P;
  }
  const phasen = (q, o, eing) => ({
    1: [
      'fundament',
      'Fundament',
      'Fundament',
      `Den Kreis mit Pflock und Schnur anreißen. ${q.nF} ${o.fund === 'schraub' ? 'Schraubfundamente' : 'Punktfundamente'} in Reihen setzen und auf eine Höhe bringen: ein Kreis verzeiht kein schiefes Deck, die Dachstangen passen sonst nicht in den Kranz.`,
    ],
    2: [
      'boden',
      'Rundes Deck',
      'Deck',
      'Tragbalken auf die Fundamente, quer darauf die Bodenbalken, dazwischen Dämmung auf einem Mäusegitter. Die Dielen überstehen lassen und zum Schluss mit der Stichsäge am Kreis entlang schneiden, dann das dünne Blendbrett herumbiegen.',
    ],
    3: [
      'gitter',
      'Türrahmen, Scherengitter',
      'Gitter',
      'Den Türrahmen aufstellen und abstützen. Das Gitter wird zusammengeschoben gebracht, im Kreis auseinandergezogen und links und rechts am Rahmen festgebunden. Zwei gewebte Bänder herum, handfest gespannt.',
    ],
    4: [
      'kranz',
      'Dachkranz und Stangen',
      'Kranz',
      `Einer hebt den Kranz in der Mitte, die anderen stecken vier Stangen über Kreuz: jetzt steht er allein. Dann die übrigen, bis alle ${q.nS} sitzen; unten hängt jede mit einer Schlaufe in einer Gitterkreuzung.`,
    ],
    5: [
      'dach',
      'Dachfilz und Segeltuch',
      'Dach',
      'Erst das Innentuch, dann der Filz in zwei Hälften, darüber die Dachplane aus einem Stück. Mit den Gurten nach unten abspannen. Die Kuppel über dem Kranz lässt sich zum Lüften aufstellen.',
    ],
    6: [
      'wand',
      'Wandfilz, Plane, Tür',
      'Wand',
      'Der Wandfilz steht auf dem Deck, die Plane hängt darüber und endet knapp unter dem Deckrand, damit der Regen abtropft. Zwei Seile herum, am Türrahmen verknotet. Zum Schluss die Tür einhängen.',
    ],
    8: [
      'innen',
      eing ? 'Ofen und Einrichtung' : 'Einrichtung',
      'Innen',
      'Der Ofen steht in der Mitte auf einer Steinplatte, sein Rohr geht gerade nach oben durch eine Blechscheibe im Kranz: so brennt nirgends Tuch. Vor dem ersten Feuer nimmt ihn der Schornsteinfeger ab. Betten und Truhen stehen an der runden Wand.',
    ],
  });
  // ---------------------------------------------------------------- how it is put up, step by step (gb_haus_werk.js) ----------------------------------------------------------------
  const BAND = 'Maßband',
    WW = 'Wasserwaage',
    AS = 'Akkuschrauber',
    de = (v, n = 1) => String(Math.round(v * 10 ** n) / 10 ** n).replace('.', ',');
  function bauweise(q, o, eing, x) {
    return {
      das: 'Die Jurte',
      R: [-x.Rd, x.Rd, -x.Rd, x.Rd],
      platz: {
        titel: 'Kreis anreißen, Teile bereitlegen',
        was: `Einen Pflock in die Mitte schlagen, eine Schnur von ${de(x.Rd, 2)} m daran binden und den Kreis mit Sand streuen. Stangen, Gitter und Tuchrollen liegen getrennt daneben, die Tuchrollen auf einer Plane.`,
        achten: 'Rundherum bleibt ein Meter frei: So viel Platz braucht man später zum Abspannen.',
        fehler: 'Eine Mulde wählen, weil sie geschützt liegt. Dort steht nach jedem Regen das Wasser.',
        werkzeug: [BAND, 'Schnur und Pflock', WW, 'Spaten'],
        material: ['Stangen, Gitter, Kranz', 'Filz und Segeltuch', 'Holz für das Deck'],
        min: 60,
      },
      schritte: [
        {
          id: 'fundament',
          ph: 1,
          titel: `${q.nF} ${o.fund === 'schraub' ? 'Schraubfundamente' : 'Auflager'} auf eine Höhe setzen`,
          was: `In geraden Reihen quer durch den Kreis setzen, höchstens 1,55 m auseinander. Mit der Schlauchwaage überträgt man die Höhe des ersten auf alle anderen.`,
          achten: 'Eine lange Latte quer über drei Auflager berührt alle drei.',
          fehler: 'Einzelne Steine später mit Holzkeilen ausgleichen. Die Keile faulen, und das Deck knarrt.',
          werkzeug: ['Schlauchwaage', 'Spaten', 'Gummihammer', WW],
          material: [`${q.nF} Auflager`, 'Splitt'],
          min: 240,
          art: 'legen',
          fest: 'klopfen',
          aus: [['Fundament', 'Auflager']],
        },
        {
          id: 'balken',
          ph: 2,
          titel: 'Trag- und Bodenbalken auflegen',
          was: 'Zuerst die Tragbalken in Reihen auf die Auflager, dazwischen je ein Streifen Dachpappe. Quer darauf alle 50 cm ein Bodenbalken. Zum Rand hin werden sie kürzer, jeder folgt dem Kreis.',
          achten: 'Von der Mitte aus gemessen endet jeder Balken gleich weit draußen.',
          fehler: 'Die Balken zu lang lassen. Sie stoßen dann an das runde Blendbrett.',
          werkzeug: ['Akku-Kreissäge', AS, BAND, WW],
          material: ['Balken 10 × 10 cm', 'Balken 6 × 14 cm', 'Dachpappstreifen'],
          min: 300,
          art: 'legen',
          aus: [
            ['Tragbalken', 'Tragbalken'],
            ['Bodenbalken', 'Bodenbalken'],
          ],
        },
        {
          id: 'dielen',
          ph: 2,
          titel: 'Dielen legen und rund schneiden',
          was: 'Dämmung auf ein feines Gitter zwischen die Balken legen. Die Dielen überstehen lassen, dann mit Schnur und Stift den Kreis darauf zeichnen und in einem Zug mit der Stichsäge abschneiden. Das dünne Blendbrett wässern, herumbiegen, anschrauben. Eine Stufe vor die Tür.',
          achten: 'Vom Mittelpunkt bis zur Kante ist es überall gleich weit.',
          fehler: 'Jede Diele einzeln vorher zuschneiden. Der Rand wird nie so ruhig wie in einem Zug.',
          werkzeug: ['Stichsäge', AS, 'Schnur und Stift', 'Schraubzwingen'],
          material: ['Dielen 27 mm', 'Holzfaser 8 cm', 'Blendbretter 20 mm', 'Mäusegitter'],
          min: 420,
          art: 'legen',
          aus: [
            ['Diele', 'Dielen', { je: 3 }],
            ['Blende', 'Blendbrett', { je: 'alles' }],
            ['Trittstufe', 'Trittstufe', { je: 'alles' }],
          ],
        },
        {
          id: 'gitter',
          ph: 3,
          titel: 'Türrahmen stellen, Gitter ausziehen',
          was: `Den Rahmen aufstellen und mit zwei Latten abstützen. Das Gitter kommt zusammengeschoben und wird im Kreis auseinandergezogen, bis es links und rechts am Rahmen anliegt. Dort wird es mit Lederriemen angebunden. Zwei Bänder herum, handfest gespannt.`,
          achten: 'Alle Rauten sind gleich groß, die Oberkante läuft auf einer Höhe.',
          fehler: 'Die Bänder erst nach dem Dach anlegen. Ohne sie drücken die Stangen das Gitter auseinander.',
          werkzeug: [WW, BAND, 'Seile'],
          material: [`${q.nL} Leisten, vernietet`, '2 gewebte Bänder', 'Lederriemen'],
          min: 90,
          fest: null,
          aus: [
            ['Türrahmen', 'Türrahmen', { je: 'alles' }],
            ['Scherengitter', 'Scherengitter', { je: 'alles' }],
            ['Spannband', 'Spannband'],
          ],
        },
        {
          id: 'kranz',
          ph: 4,
          titel: 'Den Kranz heben, Stangen stecken',
          was: `${x.stuetzen ? 'Der Kranz ruht auf zwei Stützen. ' : 'Eine Person hält den Kranz auf einer Leiter in der Mitte. '}Vier Stangen über Kreuz einstecken: Danach hält er sich selbst. Dann im Kreis herum die übrigen, bis alle ${q.nS} sitzen. Unten hängt jede mit einer Schlaufe in einer Kreuzung des Gitters.`,
          achten: 'Der Kranz liegt waagerecht, jede Stange sitzt satt in ihrem Loch.',
          fehler: 'Alle Stangen auf einer Seite zuerst. Der Kranz kippt und reißt die ersten wieder heraus.',
          sicher: 'Wer unter dem Kranz steht, trägt einen Helm.',
          werkzeug: ['Leiter', 'Gummihammer', WW],
          material: ['Dachkranz', `${q.nS} Dachstangen`],
          min: 120,
          leute: 4,
          fest: null,
          aus: [
            ['Stütze', 'Stützen', { je: 'alles' }],
            ['Dachkranz', 'Dachkranz', { je: 'alles' }],
            ['Dachstange', 'Dachstangen', { je: 4 }],
          ],
        },
        {
          id: 'dach',
          ph: 5,
          titel: 'Filz und Dachplane überziehen',
          was: 'Zuerst das helle Innentuch, darüber den Filz, zuletzt die Plane aus einem Stück. Zu viert von zwei Seiten über das Dach ziehen und so lange drehen, bis die Falten gleichmäßig liegen. Mit den Gurten nach unten spannen, die Kuppel aufsetzen.',
          achten: 'Die Plane steht rundherum gleich weit über die Wand.',
          fehler: 'Bei Wind anfangen. Die Plane wird zum Segel; ein ruhiger Morgen ist richtig.',
          sicher: 'Niemand steigt auf das Dach. Ziehen kann man alles mit Seilen vom Boden aus.',
          werkzeug: ['Seile', 'Leiter', 'Stange mit Tuch umwickelt'],
          material: ['Innentuch', 'Wollfilz 10 mm', 'Dachplane', `${2 * x.nG} Gurte`, 'Kuppel'],
          min: 150,
          leute: 4,
          fest: null,
          aus: [
            ['Filzdecke', 'Innentuch und Filz', { je: 'alles', kg: 38 }],
            ['Dachplane', 'Dachplane', { je: 'alles', kg: 16 }],
            ['Zierband', 'Zierband', { je: 'alles', kg: 2 }],
            ['Dachgurt', 'Dachgurte', { je: 'alles', kg: 5 }],
            ['Lichtkuppel', 'Lichtkuppel', { je: 'alles', kg: 9 }],
          ],
        },
        {
          id: 'wand',
          ph: 6,
          titel: 'Wandfilz und Plane anhängen',
          was: `Den Filz außen an das Gitter hängen, die Plane darüber. Sie endet eine Handbreit unter der Deckkante, damit Regen nicht unter den Filz läuft.${x.nFen ? ' Die Fenster sitzen in Holzrahmen, die mit dem Gitter verschraubt sind.' : ''} Zwei Seile herum, am Türrahmen verknoten.`,
          achten: 'Zwischen Wand und Dach ist rundherum kein Spalt zu sehen.',
          fehler: 'Die Plane auf dem Deck aufstehen lassen. Dort zieht sie Wasser und schimmelt zuerst.',
          werkzeug: ['Leiter', 'Seile', AS],
          material: ['Wandfilz', 'Wandplane', '2 Seile'],
          min: 120,
          fest: null,
          aus: [
            ['Filzwand', 'Wandfilz', { je: 'alles', kg: 30 }],
            ['Wandplane', 'Wandplane', { je: 'alles', kg: 13 }],
            ['Fensterrahmen', 'Fenster', { je: 'gruppe' }],
            ['Fensterscheibe', 'Scheibe', { je: 'gruppe', lager: 'glas' }],
            ['Seil', 'Seil'],
          ],
        },
        {
          id: 'tuer',
          ph: 6,
          titel: x.dbl ? 'Die Doppeltür einhängen' : 'Die Holztür einhängen',
          was: 'Die Tür hängt an zwei kräftigen Bändern und geht nach außen auf. Ihr Rahmen trägt nichts vom Dach, deshalb klemmt sie auch bei Schnee nicht.',
          achten: 'Sie bleibt halb offen stehen, ohne zuzufallen.',
          fehler:
            'Die Bänder nur ins Futter schrauben. Sie gehören in den Rahmen, sonst reißen sie im ersten Sturm aus.',
          werkzeug: [AS, WW, 'Hobel'],
          material: ['Türblatt', '2 Bänder'],
          min: 60,
          tuer: true,
          aus: [],
        },
        ...(eing
          ? [
              {
                id: 'ofen',
                ph: 8,
                titel: 'Den Ofen in die Mitte stellen',
                was: 'Eine Steinplatte in die Mitte legen, den Ofen daraufstellen. Sein Rohr führt gerade nach oben durch eine Blechscheibe im Kranz: So bleibt überall ein halber Meter Abstand zum Tuch.',
                achten: 'Beim Probefeuer zieht der Rauch sofort nach oben ab, nichts riecht nach Filz.',
                fehler: 'Das Rohr seitlich durch die Wand führen. Dort liegt es dicht am Stoff.',
                sicher:
                  'Vor dem ersten Feuer den Bezirksschornsteinfeger fragen und einen Kohlenmonoxid-Melder aufhängen.',
                werkzeug: ['Blechschere', AS, WW, 'Leiter'],
                material: ['Ofen 5 kW', 'Ofenrohr', 'Blechscheibe', 'Steinplatte'],
                min: 150,
                innen: true,
                aus: [
                  ['Ofenplatte', 'Steinplatte'],
                  ['Ofen', 'Ofen', { je: 'alles', kg: 55, lager: 'klein' }],
                  ['Ofenrohr', 'Ofenrohr mit Haube', { je: 'alles', kg: 9, lager: 'blech' }],
                ],
              },
              {
                id: 'bank',
                ph: 8,
                titel: 'Die runde Bank an der Wand bauen',
                was: 'Den Bogen auf Pappe zeichnen und als Schablone nehmen. Die Bank steht auf eigenen Füßen und hängt nirgends am Gitter, denn das arbeitet im Wind. Die Sitzbretter laufen im Bogen mit.',
                achten: 'Beim Sitzen gibt nichts nach, und hinter der Bank bleibt ein Finger Luft zum Tuch.',
                fehler: 'Die Bank an das Gitter schrauben. Bei Sturm bewegt es sich, dann reißt das Holz.',
                werkzeug: ['Stichsäge', AS, 'Pappe', WW],
                material: ['Bretter 20 mm', 'Kanthölzer 5 × 5 cm', 'Polster'],
                min: 360,
                innen: true,
                aus: [
                  ['Wandbank', 'Wandbank', { je: 9 }],
                  ['Teetisch', 'Teetisch', { je: 'alles', kg: 7 }],
                  ['Anrichte', 'Anrichte', { je: 'alles', kg: 24 }],
                ],
              },
              {
                id: 'wohnen',
                ph: 8,
                titel: 'Einrichten und Lichter aufhängen',
                was: 'Teppiche übereinander legen, sie halten im Winter die Füße warm. Polster und Kissen auf die Bank, Behänge an das Gitter, Lampen und Kräuter an die Dachstangen. Die Lampen laufen mit 12 Volt.',
                achten: 'Abends leuchtet das helle Dachtuch von innen, das genügt fast schon als Lampe.',
                fehler: 'Schweres an einzelne Stangen hängen. Mehr als zwei Kilo gehören an den Kranz.',
                werkzeug: ['Leiter', 'Haken und Schnur'],
                material: ['Teppiche, Polster, Kissen', 'LED-Lampen 12 Volt', 'Akku'],
                min: 180,
                innen: true,
                fest: null,
                aus: [
                  ['Teppich', 'Teppiche', { je: 'alles', kg: 9, lager: 'klein' }],
                  ['Polster', 'Polster und Kissen', { je: 'alles', kg: 14, lager: 'klein' }],
                  ['Wandbehang', 'Wandbehänge', { je: 'alles', kg: 4, lager: 'klein' }],
                  ['Geschirr', 'Teegeschirr', { je: 'alles', kg: 2, lager: 'klein' }],
                  ['Sitzkissen', 'Sitzkissen', { je: 'alles', kg: 4, lager: 'klein' }],
                  ['Küchenzeug', 'Küchensachen', { je: 'alles', kg: 8, lager: 'klein' }],
                  ['Garderobe', 'Garderobe', { je: 'alles', kg: 4, lager: 'klein' }],
                  ['Holzkorb', 'Holzkorb', { je: 'alles', kg: 8, lager: 'klein' }],
                  ['Kräuter', 'Kräuterbündel', { je: 'alles', kg: 1, lager: 'klein' }],
                  ['Lichter', 'Lampen und Lichterkette', { je: 'alles', kg: 3, lager: 'klein' }],
                  ['Türschmuck', 'Laternen und Blumen', { je: 'alles', kg: 6, lager: 'klein' }],
                ],
              },
            ]
          : []),
      ],
    };
  }
  return { typ, baue };
})();
