// ===================== natur-ideen 5: whole gardens to feel at home in, by day and in the evening (GBIDNATUR3, pure) =====================
// Falko, 23.12.2026: „ich finde noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht, also auch Beleuchtung … auf den Wiesen, vielleicht das
// flackernde Lagerfeuer … Blumensträuße … stimmungsvolle Kerzen, stimmungsvolle Lichter, alles was sozusagen gemütlich macht … in der Hängematte liegen, die Seele
// baumeln lassen, vielleicht im Buch blättern“. The recipes for what carries the ten gardens of GBIDAT.GAERTEN (gb_ideen_daten.js), all in free forms:
//   feuerrund   a fire with a ring of seats, a low wall in its back        tafelrund   a table under strings of lights
//   haengeplatz the hammock in half shade, a chair to read in              duftrund    a bench in the middle of three beds of herbs
//   waldrand    trees, shrubs, a seam of flowers, a bench under them       bachufer    a mown way along the brook, seats at the water
//   bogenweg    arches of roses over the main path, borders at their feet  bienenhuegel  a low mound in the meadow
//   spielwiese  a lawn in one soft form, swing and sand at its edge        sternplatz  a deck under the widest sky
//   lichterweg  lanterns along the ways                                    ecken       small things where one sits: a vase, a blanket, candles
// Loose things (chairs, lanterns, the hammock) come from the library „Einrichtung“ (gg/gg_dinge_daten.js); each is named with what may stand in for it, and what
// the library does not have yet is simply not there.
import { GBFORM } from './gb_form.js';
export const GBIDNATUR3 = X => {
  const { N, F, clamp, r1, n360, de, weit, richt, kompass, ort, inP, feld, satz, himmel, platz, ziel } = X,
    {
      setz,
      suche,
      suchePfl,
      pflanz,
      rundum,
      leg,
      passt,
      legForm,
      passtForm,
      umwelt,
      beetGrund,
      wolke,
      istBaum,
      endBreite,
    } = X,
    { uferbeet, bankAn } = X.Z2,
    rnd = F.rnd,
    STUECK = {};
  const r2 = p => p.map(v => Math.round(v * 100) / 100);
  // ---------------- loose things ----------------
  const da = id => (X.DINGE ? X.DINGE.byId.get(id) : null) || null,
    nimm = ids => [].concat(ids).find(id => da(id)) || null;
  // a thing at (x, y), its front to `blick` (a compass direction or a point). q: { auf: [[ids, x, y, turn, z] …] what stands on it, spiel: how far it may give
  // way, imBeet, aufWeg, luft, st, fest } → its entry or null
  function ding(W, ids, x, y, blick, q = {}) {
    const id = nimm(ids);
    if (!id) return null;
    const d = da(id),
      m = d.mass,
      sitz = (d.nutzen || []).find(n => n.eye && (n.art === 'sitzen' || n.art === 'liegen')),
      moebel = [{ d: id, x: 0, y: 0, az: 90 }];
    for (const [a, ax = 0, ay = 0, aw = 0, z] of q.auf || []) {
      const i2 = nimm(a);
      if (!i2) continue;
      moebel.push({
        d: i2,
        x: ax,
        y: ay,
        az: n360(90 + aw),
        z:
          Math.round((z === 'sitz' ? (sitz ? sitz.eye - 0.76 : m[1] * 0.5) : Number.isFinite(z) ? z : m[1]) * 100) /
          100,
      });
    }
    const o = {
        w: Math.max(0.3, r1(m[0] + 0.05)),
        d: Math.max(0.3, r1(m[2] + 0.05)),
        h: Math.max(0.2, r1(m[1])),
        moebel,
      },
      hx = o.w / 2,
      hy = o.d / 2,
      E = umwelt(W),
      wx = typeof blick === 'number' ? blick : null,
      spiel = q.spiel ?? 0.5,
      V = [[0, 0]];
    for (let s = 0.25; s <= spiel + 1e-6; s += 0.25)
      for (let i = 0; i < 8; i++) V.push([Math.cos((i * Math.PI) / 4) * s, Math.sin((i * Math.PI) / 4) * s]);
    for (const [vx, vy] of V) {
      const px = r1(x + vx),
        py = r1(y + vy),
        az = n360(
          (wx === null ? kompass([px, py], blick) : wx) + 90 + (q.schief ?? 4) * (2 * rnd(W.items.length, W.seed) - 1)
        ),
        P = [
          [-hx, -hy],
          [hx, -hy],
          [hx, hy],
          [-hx, hy],
        ].map(c => ort({ x: px, y: py, az }, c[0], c[1]));
      // (nothing in the ten metres beside the brook: a flood would carry it off)
      // … and nothing small of today under it: asked along its whole outline and its middle, a row of lights is longer than a young tree is wide
      // (v25-stimmig: q.amBaum – a round bench has its trunk in the middle)
      const T = q.amBaum ? P.slice() : [...P, [px, py]];
      if (hx > 0.5 && !q.amBaum)
        T.push(
          ...N.gleich([...P, P[0]], 0.35),
          ...N.gleich([ort({ x: px, y: py, az }, -hx, 0), ort({ x: px, y: py, az }, hx, 0)], 0.35)
        );
      if (
        !T.every(
          c =>
            E.innen(c[0], c[1]) > 0.35 &&
            E.bach(c[0], c[1]) > 10.15 &&
            (q.amHaus || E.klar(c[0], c[1]) > (q.klar ?? 0.05))
        )
      )
        continue;
      if (W.stand.some(s => weit([s.cx, s.cy], [px, py]) < s.rad + hx + hy + 0.3 && N.nahe(P, s.poly, q.luft ?? 0.06)))
        continue;
      if ([...W.L.site.buildings, ...(W.L.site.reserve || [])].some(b => N.nahe(P, b.foot, 0.05))) continue;
      if ((W.L.site.klein || []).some(k => N.nahe(P, k.P, 0.05))) continue;
      // (v27-insel, q.hecke, a garden of islands: not in a shrub of today)
      if (
        (q.hecke || W.organ.inseln) &&
        (W.L.site.busch || []).some(b => inP([b[0], b[1]], P) || X.edgeDist(b[0], b[1], P) < 0.55 * b[2])
      )
        continue;
      // not on a trail of today (the adviser: the way through the garden stays free), nor on a plant
      if ((W.L.site.paths || []).some(L => N.randD(L.pts || L, px, py, true) < Math.hypot(hx, hy) + 0.05)) continue;
      if (W.baeume.some(t => inP([t.x, t.y], P) || X.edgeDist(t.x, t.y, P) < 0.15)) continue;
      if (
        W.stand.some(s => s.vor && N.nahe(P, s.vor, 0)) ||
        (!q.aufWeg &&
          (W.wege || []).some(k => P.some(c => N.wegRand(k, c[0], c[1]) < 0.06) || N.wegRand(k, px, py) < 0.12)) ||
        W.flaechen.some(
          a =>
            !a.weg &&
            (a.fest ? !(q.imBeet && a.art === 'beet') : false) &&
            weit([a.cx, a.cy], [px, py]) < a.rad + 1.5 &&
            N.nahe(P, a.poly, 0.05)
        ) ||
        (!q.imBeet && W.baeume.some(t => weit([t.x, t.y], [px, py]) < (t.tree ? 0.5 : 0.35) + Math.min(hx, hy)))
      )
        continue;
      const e = leg(W, 'ding', o, px, py, az, q.st || W.jetzt || 'ecken', { frei: true });
      e.d = id;
      return e;
    }
    return null;
  }
  // ---------------- a round place somewhere ----------------
  const kreis = (x, y, r, n = 24) =>
    Array.from({ length: n }, (_, i) => [
      x + Math.cos((i * 2 * Math.PI) / n) * r,
      y + Math.sin((i * 2 * Math.PI) / n) * r,
    ]);
  // the best middle of a round thing of radius r: wert(x, y); q as passtForm() takes it, and { box, nimm, raum }
  function mitteFuer(W, r, wert, q = {}) {
    const s = r1(r * 1.6);
    return suche(
      W,
      'rasen',
      { w: Math.max(2, s), d: Math.max(2, s) },
      {
        flaeche: true,
        az: [0],
        schritt: q.schritt || 1,
        nimm: q.nimm || 3,
        max: q.max || 2600,
        rand: q.rand ?? 1,
        box: q.box,
        wo: q.wo,
        wert,
        dazu: c => passtForm(W, q.typ || 'platten', kreis(c.x, c.y, r), Object.assign({ rand: 1, luft: 0.5 }, q)),
      }
    );
  }
  function rundplatz(W, c, w, d, az, wahl, st, q = {}) {
    for (const f of [1, 0.92, 0.84]) {
      const P = F.rund(w * f, d * f, W.seed + 4, { wellig: W.organ.klar ? 0.01 : 0.05 }).map(p =>
          r2(ort({ x: c[0], y: c[1], az }, p[0], p[1]))
        ),
        U = N.umriss('platz', P);
      if (!passtForm(W, 'platten', U, Object.assign({ fuge: 0.05, rand: 0.9, luft: 0.2 }, q))) continue;
      return legForm(W, 'platz', P, wahl, st, { typ: 'platten', hof: true });
    }
    return null;
  }
  // a point on a ring round m, the angle as a compass direction
  const ring = (m, a, r) => {
    const u = richt(a);
    return [m[0] + u[0] * r, m[1] + u[1] * r];
  };
  const raumVon = (W, x, y) => W.RM.R[W.RM.raum[W.L.idx(x, y)]] || null;
  const merk = (W, id, e, last = 40) => {
    const r = raumVon(W, e.cx, e.cy);
    if (r) r.last += last;
    platz(W, id, e, r);
    W.ankerE = W.ankerE || e;
    return r;
  };
  const wohin = W => (W.L.haus ? [W.L.haus.ax, W.L.haus.ay] : W.L.tor);
  // (v25-stimmig) 0 … 1: how much of the neighbours' yard lies in the compass direction a from m
  const hinter = (W, m, a) => {
    const u = richt(a);
    let v = 0;
    for (const P of W.L.site.neigh || [])
      for (let t = 6; t < 46 && v < 1 - t / 60; t += 2.5)
        if (inP([m[0] + u[0] * t, m[1] + u[1] * t], P)) v = 1 - t / 60;
    return v;
  };
  const hausWeit = (W, x, y) => (W.L.haus ? weit([x, y], [W.L.haus.x, W.L.haus.y]) : 0);
  // a low wall in a bow: from angle a0 to a1 (compass) round m
  function bogenmauer(W, m, a0, a1, r, o, st) {
    if (!N.hat('mauer-frei')) return null;
    const n = 7,
      P = Array.from({ length: n + 1 }, (_, i) =>
        r2(ring(m, a0 + ((a1 - a0) * i) / n, r + 0.08 * Math.sin(i * 2.1 + W.seed)))
      ),
      b = o.b || 0.45,
      U = N.umriss('mauer', P, b);
    if (!passtForm(W, 'stauden', U, { rand: 0.8, luft: 0.25, fuge: 0.05, gangOk: true })) return null;
    return legForm(W, 'mauer', P, Object.assign({ b }, o), st, { typ: 'mauer', fest: true });
  }

  // ================================================ the pieces ================================================
  // ---------------- the fire: a ring of seats, a wall one sits on in its back ----------------
  // (v25-stimmig) O.feuer: what one sits on and what burns – every garden with a fire has its own, and one place has one kind of seat with one that goes with it:
  // 'sessel' three broad chairs and a log bench · 'stamm' all of it from the trunk, the kettle over the flames · 'korb' a basket of fire, deck chairs round it
  const FEUER = {
    sessel: {
      r: [3.3, 3, 2.7],
      feuer: ['lagerfeuer'],
      sitze: [
        [172, ['lehnsessel', 'gartenstuhl']],
        [208, ['lehnsessel', 'schaukelstuhl']],
        [244, ['lehnsessel', 'gartenstuhl']],
        [112, ['stammbank', 'bank'], { auf: [[['kissen-decke'], -0.45, 0, 0, 'sitz']] }],
        [300, ['stammbank', 'bank']],
      ],
      wer: 'Sessel und Stammbänke',
    },
    stamm: {
      r: [3.3, 3, 2.7],
      feuer: ['kesselfeuer', 'lagerfeuer'],
      sitze: [
        [180, ['stammbank', 'bank'], { auf: [[['kissen-decke'], -0.45, 0, 0, 'sitz']] }],
        [110, ['stammbank', 'bank']],
        [250, ['stammbank', 'bank']],
        [305, ['sitzkloetze', 'hocker']],
      ],
      wer: 'Stammbänke und Sitzklötze',
    },
    korb: {
      r: [2.7, 2.5],
      wand: 0.72, // (room for the deck chairs before it)
      feuer: ['feuerkorb', 'feuerschale', 'lagerfeuer'],
      sitze: [
        // (v25-sinn: a deck chair is 1.3 m long and of cloth – its foot end stood 90 cm beside the flames)
        [150, ['liegestuhl', 'gartenstuhl'], { weiter: 0.45, spiel: 0.2 }],
        [210, ['liegestuhl', 'gartenstuhl'], { weiter: 0.45, spiel: 0.2 }],
        [90, ['stammbank', 'bank'], { auf: [[['kissen-decke'], -0.45, 0, 0, 'sitz']] }],
        [270, ['stammbank', 'bank']],
      ],
      wer: 'Liegestühle und Stammbänke',
    },
  };
  STUECK.feuerrund = W => {
    const O = W.organ,
      ART = FEUER[O.feuer] || FEUER.sessel,
      o = { w: 2.4, d: 2.4 };
    for (const r of ART.r) {
      const p = suche(W, 'feuerstelle', o, {
        az: [0],
        nimm: 3,
        max: 2600,
        wert: (x, y) =>
          0.7 * feld(W, 'ruhe', x, y) +
          0.35 * feld(W, 'ab', x, y) +
          0.08 * Math.min(10, feld(W, 'dBau', x, y)) +
          0.08 * Math.min(9, feld(W, 'krD', x, y)) +
          0.06 * Math.min(8, feld(W, 'dG', x, y)),
        dazu: c => passtForm(W, 'platten', kreis(c.x, c.y, r), { rand: 1.2, luft: 0.6 }),
      });
      if (!p) continue;
      const m = [p.x, p.y],
        st = 'feuerrund',
        // the flames of the library, or the fire place of the catalogue
        feuer = nimm(ART.feuer) ? ding(W, ART.feuer, p.x, p.y, 0, { st, spiel: 0, klar: 0 }) : null,
        e = feuer || leg(W, 'feuerstelle', o, p.x, p.y, 0, st);
      e.funken = true;
      e.typ = 'feuerstelle';
      const hof = rundplatz(
          W,
          m,
          2 * r,
          2 * r - 0.3,
          0,
          { belag: O.platz || 'kies', rand: O.platzRand || 'stein' },
          st,
          {
            ueber: [e],
          }
        ),
        her = kompass(m, wohin(W)), // one comes from the house
        rs = r - 0.95;
      // the wall behind the seats, away from where one comes in
      const mauer = bogenmauer(
        W,
        m,
        her + 118,
        her + 242,
        r + (ART.wand || 0.42),
        { mauer: 'sitz', stein: 'sand', wuchs: 'etwas', h: 0.45 },
        st
      );
      const S = [];
      for (const [a, ids, q] of ART.sitze) {
        const z = ring(m, her + a, rs + ((q && q.weiter) || 0)),
          s = ding(W, ids, z[0], z[1], m, Object.assign({ st, spiel: 0.4 }, q));
        if (s) S.push(s);
      }
      if (S.length < 2) for (const a of [110, 250]) bankAn(W, ring(m, her + a, rs), n360(her + a + 270), st, 0.8);
      // the basket with wood, a lantern where one comes in
      const k = ring(m, her + 335, r - 0.45);
      ding(W, ['korb', 'holzkiste'], k[0], k[1], m, { st, spiel: 0.5 });
      const l = ring(m, her + 28, r + 0.15);
      ding(W, ['laternen-gruppe', 'laterne'], l[0], l[1], wohin(W), { st, spiel: 0.6 });
      const R0 = merk(W, 'feuerrund', hof || e, 60);
      W.feuerE = { e, hof, m, r, her, mauer };
      (W.fenster = W.fenster || {}).feuerrund = n360(her); // (v25-stimmig: the seats look to the house over the flames)
      ziel(W, hof ? m : ring(m, her, r), 2, 2.4);
      // (at the end: the garden's own tree house or cherry tree may stand nearer than what is there today)
      satz(W, 8, () => {
        const q = X.naechst(W, p.x, p.y);
        return `Das Feuer liegt frei ${R0 ? R0.name : 'im Garten'}, ${de(q.bau, 0)} m vom nächsten Bau und ${de(q.krone, 0)} m von der nächsten Krone; ringsum ${mauer ? ART.wer + ', im Rücken eine niedrige Sitzmauer' : ART.wer}.`;
      });
      return true;
    }
    return false;
  };
  // ---------------- a table in the evening sun ----------------
  // (v25-stimmig) O.tisch: every garden sits at a table of its own – before, nine of the ten had the same round one with four odd chairs:
  //   'rund'  a round table, four chairs of one kind (O.stuhl)       'klapp'  a folding table for two       'picknick'  one with benches for the whole family
  //   'stamm' a slice of one's own trunk between two log benches     'gross'  the long table, strings of lights on both sides, the oven at its end
  // O.kette: false – nothing hangs over it, the lights stay low (a garden for the stars)
  const STRAUSS = [['strauss-wiese', 'strauss-dahlien', 'vase'], 0.08, 0.04],
    GLAS = ['glaeser-licht', 'kerze'],
    TISCHE = {
      gross: {
        mass: [
          [6.6, 5.2],
          [5.8, 4.8],
        ],
        tisch: ['tafel'],
      },
      rund: {
        mass: [
          [5, 4.6],
          [4.4, 4.1],
          [3.8, 3.6],
        ],
        tisch: ['tisch-rund', 'tisch-holz'],
        auf: [STRAUSS, [GLAS, -0.2, -0.12], [['becher'], 0.22, -0.18], [['krug'], -0.05, 0.26]],
      },
      klapp: {
        mass: [
          [3.8, 3.5],
          [3.3, 3.1],
        ],
        tisch: ['gartengarnitur', 'tisch-rund'],
        auf: [
          [['strauss-wiese', 'vase'], 0, 0.08, 0, 0.731],
          [GLAS, 0.02, -0.16, 0, 0.731],
        ],
      },
      picknick: {
        mass: [
          [5.8, 5],
          [5.2, 4.6],
        ],
        tisch: ['picknicktisch', 'tafel'],
        auf: [
          [['strauss-wiese', 'vase'], 0.1, 0, 0, 0.74],
          [GLAS, 0.75, 0.04, 0, 0.74],
          [['krug'], -0.42, 0.1, 0, 0.74],
          [['becher'], -0.75, -0.12, 0, 0.74],
          [['brotbrett', 'schneidebrett'], -1.1, 0.06, 8, 0.74],
        ],
      },
      stamm: {
        mass: [
          [4.4, 4],
          [3.8, 3.6],
        ],
        tisch: ['baumscheibe', 'tisch-niedrig'],
        auf: [
          [GLAS, -0.06, 0.02],
          [['becher'], 0.18, -0.1],
        ],
      },
    };
  STUECK.tafelrund = W => {
    const L = W.L,
      O = W.organ,
      art = O.tafel === 'gross' ? 'gross' : TISCHE[O.tisch] ? O.tisch : 'rund',
      gross = art === 'gross' && !!nimm(['tafel']),
      TI = TISCHE[gross ? 'gross' : art === 'gross' ? 'rund' : art],
      st = 'tafelrund';
    const bei = O.tischBei && W.plaetze[O.tischBei]; // (beside another piece: a table by the pond)
    const huegel = W.flaechen.filter(e => e.art === 'huegel');
    // (O.tischGegen: across the open middle from another seat, in its view – two places that see each other, in the evening the lights of one from the other)
    const gegen = O.tischGegen && W.sicht && W.sicht[O.tischGegen],
      frei = (a, b) => !W.L.site.buildings.some(q => N.gleich([a, b], 0.7).some(z => inP(z, q.foot)));
    for (const [w, d] of TI.mass) {
      const p = mitteFuer(
        W,
        Math.max(w, d) / 2 + 0.1,
        (x, y) => {
          const h = hausWeit(W, x, y);
          if (bei) {
            // (a mound between the table and the water would hide it; nearer to the house rather than behind it)
            if (
              huegel.some(H =>
                N.gleich(
                  [
                    [x, y],
                    [bei.x, bei.y],
                  ],
                  0.6
                ).some(q => inP(q, H.poly))
              )
            )
              return -Infinity;
            return (
              -0.5 * Math.abs(weit([x, y], [bei.x, bei.y]) - 6.2) +
              0.2 * feld(W, 'ab', x, y) +
              0.3 * feld(W, 'ruhe', x, y) -
              0.06 * h
            );
          }
          if (gegen) {
            const d = weit(gegen.m, [x, y]),
              ab = Math.abs(((kompass(gegen.m, [x, y]) - gegen.a + 540) % 360) - 180);
            if (ab < 42 && d > 7.5 && d < 19 && frei(gegen.m, [x, y]))
              return (
                3 - 0.28 * Math.abs(d - 11.5) - 0.03 * ab + 0.2 * feld(W, 'ab', x, y) + 0.2 * feld(W, 'ruhe', x, y)
              );
          }
          return (
            0.45 * feld(W, 'ab', x, y) +
            0.08 * feld(W, 's6', x, y) -
            0.17 * Math.abs(h - (O.tischWeit ?? (gross ? 13 : 9))) +
            0.3 * feld(W, 'ruhe', x, y) +
            0.06 * Math.min(6, feld(W, 'krD', x, y))
          );
        },
        { rand: 1.3 }
      );
      if (!p) continue;
      const m = [p.x, p.y],
        hof = rundplatz(W, m, w, d, 0, { belag: O.tischBoden || O.sitz || 'platten', rand: O.sitzRand || 'weich' }, st);
      if (!hof) continue;
      const quer = L.haus ? n360(kompass(m, [L.haus.x, L.haus.y])) : 0; // the long side to the house
      const tisch = ding(W, TI.tisch, m[0], m[1], quer, {
          st,
          spiel: gross ? 0.5 : 0.3,
          schief: gross ? 6 : 4,
          auf: TI.auf || [],
        }),
        c = tisch ? [tisch.cx, tisch.cy] : m;
      if (TI === TISCHE.rund) {
        // four chairs, the first one – where the button „An den Tisch setzen“ leads – looks into the garden, not at the neighbours' yard
        const stuhl = O.stuhl ? [O.stuhl, 'bauernstuhl', 'holzstuhl'] : ['bauernstuhl', 'holzstuhl'];
        for (const a of [40, 128, 221, 310]
          .map(a => ({ a, v: hinter(W, c, quer + a + 180) }))
          .sort((x, y) => x.v - y.v || x.a - y.a)
          .map(q => q.a)) {
          const z = ring(c, quer + a, 0.98);
          ding(W, stuhl, z[0], z[1], c, { st, spiel: 0.5, luft: 0.03, schief: 9 });
        }
      } else if (TI === TISCHE.stamm)
        for (const a of [0, 180]) {
          const z = ring(c, quer + a, 1.05);
          ding(W, ['stammbank', 'bank'], z[0], z[1], c, {
            st,
            spiel: 0.4,
            luft: 0.05,
            auf: a ? [] : [[['kissen-decke'], -0.45, 0, 0, 'sitz']],
          });
        }
      // the lights: behind the table, for the long one on both sides
      if (O.kette !== false)
        for (const s of gross ? [1, -1] : [1]) {
          const z = ring(m, quer + 180 * (s > 0 ? 1 : 0), d / 2 - 0.05);
          ding(W, ['lichterkette-pfosten'], z[0], z[1], m, { st, spiel: 0.7, schief: 3 });
        }
      const l = ring(m, quer + 70, w / 2 - 0.4);
      ding(W, ['laternen-gruppe', 'laterne'], l[0], l[1], wohin(W), { st, spiel: 0.6 });
      if (gross) {
        // the oven or the barbecue at the far end, clear of everything made of wood
        const g = ring(m, quer + 270, w / 2 + 2.6);
        ding(W, ['pizzaofen', 'steingrill', 'grill'], g[0], g[1], m, { st, spiel: 1.5, luft: 1.2 });
      }
      merk(W, 'tafelrund', hof, 45);
      W.sitzE = W.sitzE || { e: hof, hof };
      ziel(W, m, 2, 2);
      satz(
        W,
        6,
        `Der Tisch steht ${bei ? 'am Wasser' : L.haus ? de(hausWeit(W, m[0], m[1]), 0) + ' m vom Bungalow' : 'im Garten'} und hat im Juni ${de(L.at(L.ab, m[0], m[1]), 0)} Stunden Abendsonne${O.kette !== false && nimm(['lichterkette-pfosten']) ? '; wenn es dunkel wird, gehen darüber die Lichter an' : ''}.`
      );
      return true;
    }
    return false;
  };
  // ---------------- the hammock ----------------
  STUECK.haengeplatz = W => {
    const L = W.L,
      st = 'haengeplatz',
      S = L.site,
      kronen = (S.trees || []).filter(t => inP([t[0], t[1]], S.boundary) && t[2] > 2.4 && L.at(L.dB, t[0], t[1]) > 10);
    // half shade: just inside or beside a crown, quiet, off the lane
    const p = mitteFuer(
      W,
      2.1,
      (x, y) => {
        const k = feld(W, 'krD', x, y);
        return (
          -0.55 * Math.abs(k + 0.6) +
          0.9 * feld(W, 'ruhe', x, y) +
          0.05 * Math.min(8, feld(W, 'dG', x, y)) -
          0.02 * hausWeit(W, x, y)
        );
      },
      { typ: 'stauden', rand: 1.4, luft: 0.6, nimm: 2, wo: (x, y) => feld(W, 'dB', x, y) > 10.5 }
    );
    if (!p) return false;
    const m = [p.x, p.y],
      baum = kronen.sort((a, b) => weit(a, m) - weit(b, m))[0],
      zum = baum ? kompass(m, baum) : 0,
      q0 = ring(m, zum + 180, 0.35),
      h = ding(W, ['haengematte'], q0[0], q0[1], zum + 90 + 20 * (rnd(4, W.seed) - 0.5), { st, spiel: 1, luft: 0.2 });
    if (!h) return false;
    const c = [h.cx, h.cy];
    // within reach: a stool with the book and a light, a jug
    const t = ort(h.it, 0.4, 1.02);
    ding(W, ['blumenhocker', 'hocker'], t[0], t[1], c, {
      st,
      spiel: 0.5,
      auf: [
        [['buecher'], 0, 0.02, 12],
        [['glaeser-licht', 'kerze'], 0.1, -0.12],
      ],
    });
    // a second place to read in: the hanging chair or an armchair, turned to the garden
    for (const a of [150, 200, 110, 250]) {
      const z = ring(c, zum + a, 3.1),
        s = ding(W, ['haengesessel', 'lehnsessel', 'schaukelstuhl'], z[0], z[1], zum + 180, {
          st,
          spiel: 1,
          luft: 0.4,
        });
      if (!s) continue;
      const b = ort(s.it, 0.85, 0.15);
      ding(W, ['beistelltisch', 'hocker'], b[0], b[1], zum + 180, {
        st,
        spiel: 0.4,
        auf: [
          [['teeservice', 'becher'], 0, 0],
          [['strauss-wiese', 'vase'], -0.18, 0.12],
        ],
      });
      break;
    }
    const l = ring(c, zum + 60, 2.3);
    ding(W, ['laterne-haken', 'laterne'], l[0], l[1], c, { st, spiel: 0.8 });
    // low plants round the feet of the tree side, tall grass behind
    const e = { cx: c[0], cy: c[1], rad: 2, poly: kreis(c[0], c[1], 2) };
    merk(W, 'haengeplatz', h, 30);
    ziel(W, ring(c, zum + 180, 1.9), 2, 2.6);
    W.haengeE = e;
    satz(
      W,
      8,
      `Die Hängematte hängt im Halbschatten ${baum ? { cherry: 'des alten Kirschbaums', apple: 'des alten Apfelbaums' }[baum[4]] || 'der Bäume' : 'der Bäume'}, ${de(hausWeit(W, c[0], c[1]), 0)} m vom Bungalow, daneben ein Sessel, ein Buch, ein Licht – mittags kühl, abends scheint die Sonne unter der Krone hindurch.`
    );
    return true;
  };
  // ---------------- a bench in the middle of herbs ----------------
  STUECK.duftrund = W => {
    const L = W.L,
      O = W.organ,
      st = 'duftrund';
    // near the kitchen if there is room for it, even a smaller one; else wherever it is sunny
    for (const [R, nah] of [
      [4.3, 1],
      [3.9, 1],
      [3.5, 1],
      [4.3, 0],
      [3.9, 0],
      [3.5, 0],
    ]) {
      const p = mitteFuer(
        W,
        R + 0.75,
        (x, y) =>
          0.35 * feld(W, 's6', x, y) -
          0.09 * Math.abs(hausWeit(W, x, y) - 12) +
          0.05 * Math.min(6, feld(W, 'krD', x, y)) +
          0.2 * feld(W, 'ruhe', x, y),
        { typ: 'stauden', rand: 0.9, luft: 0.6, klar: 0.2, wo: nah ? (x, y) => hausWeit(W, x, y) < 26 : undefined }
      );
      if (!p) continue;
      const m = [p.x, p.y],
        her = kompass(m, wohin(W)),
        ri = 1.95,
        hof = rundplatz(W, m, 2 * ri, 2 * ri - 0.1, 0, { belag: O.platz || 'kies', rand: 'stein' }, st);
      if (!hof) continue;
      // three beds like petals between three openings
      const beete = [],
        n = 3,
        off = 15; // half an opening in degrees at the outer edge
      for (let i = 0; i < n; i++) {
        const a0 = her + off + (i * 360) / n,
          a1 = her - off + ((i + 1) * 360) / n,
          P = [],
          J = 6;
        for (let j = 0; j <= J; j++) {
          const t = j / J,
            a = a0 + (a1 - a0) * t;
          P.push(ring(m, a, R - (j === 0 || j === J ? 0.35 : 0) + 0.16 * Math.sin(3 * Math.PI * t + W.seed + i)));
        }
        for (let j = J; j >= 0; j--) {
          const t = j / J,
            g = 1.5,
            a = a0 + g * 4 + (a1 - a0 - g * 8) * t;
          P.push(ring(m, a, ri + 0.16 + (j === 0 || j === J ? 0.1 : 0)));
        }
        const Q = P.map(r2),
          U = N.umriss('beet', Q);
        if (F.kreuzt(U) || !passtForm(W, 'stauden', U, { fuge: 0.03, luft: 0.2, rand: 0.7, gangOk: true })) continue;
        beete.push(
          legForm(
            W,
            'beet',
            Q,
            { pflanzung: (O.beet || [])[i === 1 ? 1 : 0] || 'kraeuter', rand: O.beetRand || 'stein' },
            st
          )
        );
      }
      if (beete.length < 2) {
        for (const q of [...beete, hof]) nimmWeg(W, q);
        continue;
      }
      // lavender in a bow behind two of them
      let lav = 0;
      if (N.kann('hecke', { hecke: 'lavendel' }))
        for (const i of [0, 2]) {
          const a0 = her + off + 9 + (i * 360) / n,
            a1 = her - off - 9 + ((i + 1) * 360) / n,
            P = Array.from({ length: 8 }, (_, j) =>
              r2(ring(m, a0 + ((a1 - a0) * j) / 7, R + 0.52 + 0.07 * Math.sin(j * 1.7 + W.seed)))
            ),
            U = N.umriss('hecke', P, 0.55);
          if (!passtForm(W, 'stauden', U, { fuge: 0.03, luft: 0.2, rand: 0.6, gangOk: true })) continue;
          legForm(W, 'hecke', P, { b: 0.55, h: 0.5, hecke: 'lavendel' }, st, { typ: 'hecke', fest: true });
          lav++;
        }
      const bank = ding(W, ['steinbank', 'bank'], ...ring(m, her + 180, 1.05), her, {
        st,
        spiel: 0.4,
        auf: [[['kissen-decke'], -0.4, 0, 0, 'sitz']],
      });
      ding(W, ['wasserschale', 'vogeltraenke', 'tontopf'], ...ring(m, her + 60, 1.15), m, { st, spiel: 0.4 });
      ding(W, ['glaeser-licht', 'sturmlaterne', 'laterne'], ...ring(m, her + 235, 1.35), m, { st, spiel: 0.4 });
      const kr = rundum(
        W,
        W.pal && W.pal.kraeuter,
        Math.round(6 + W.dichte * 6),
        [kreis(m[0], m[1], R + (lav ? 1 : 0.4))],
        0.45,
        st
      );
      const R0 = merk(W, 'duftrund', hof, Math.PI * R * R);
      ziel(W, m, 2, 1.4); // (through the opening on the side one comes from, up to the bench)
      satz(
        W,
        9,
        `Mitten im Duft: ${bank ? 'eine Bank' : 'ein runder Platz'} ${R0 ? R0.name : 'im Garten'}, ringsum drei Beete mit Kräutern und ${(O.beet || [])[1] === 'rosen' ? 'Rosen' : 'Stauden'}${lav ? ', dahinter Lavendel in zwei Bögen' : ''} – ${de(L.at(L.s6, m[0], m[1]), 0)} Stunden Sonne im Juni${hausWeit(W, m[0], m[1]) < 30 ? `, ${de(hausWeit(W, m[0], m[1]), 0)} m bis zur Küche im Bungalow` : ''}` +
          (kr.length ? `; dazwischen ${[...new Set(kr.map(t => t.p.name))].slice(0, 4).join(', ')}.` : '.')
      );
      return true;
    }
    return false;
  };
  function nimmWeg(W, e) {
    const i = W.flaechen.indexOf(e);
    if (i >= 0) W.flaechen.splice(i, 1);
    const j = W.stand.indexOf(e);
    if (j >= 0) W.stand.splice(j, 1);
    for (const it of e.its || [e.it]) {
      const k = W.items.indexOf(it);
      if (k >= 0) W.items.splice(k, 1);
    }
    W.E = null;
  }
  // ---------------- the edge of a wood ----------------
  // along the quiet side of the border: trees apart from each other, shrubs before them, a seam of flowers that wanders in and out, a bench in the shade
  STUECK.waldrand = W => {
    if (!W.db) return false;
    const L = W.L,
      st = 'waldrand',
      pal = W.pal || {},
      ids = (pal.gehoelz || []).filter(id => W.db.byId.has(id)),
      baum = ids.filter(id => istBaum(W.db.byId.get(id))),
      strauch = ids.filter(id => !istBaum(W.db.byId.get(id))),
      ym = (L.box[2] + L.box[3]) / 2,
      seite = W.R() < 0.5 ? -1 : 1, // west or east side of the long garden
      out = [],
      n = clamp(Math.round(4 + W.dichte * 4), 4, 7);
    const naheSeite = (x, y) => {
      // metres to the border on that side
      const d = feld(W, 'dG', x, y),
        dr = feld(W, 'dG', x + seite * 1.5, y);
      return dr < d ? d : 20 + d;
    };
    for (let i = 0; i < n * 2 && out.length < n; i++) {
      const id = baum[i % baum.length],
        R0 = endBreite(W.db.byId.get(id)) / 2,
        c = suchePfl(W, id, {
          max: 900,
          wert: (x, y) => {
            if (y > ym + 6 || naheSeite(x, y) > 9) return -Infinity;
            let v = -0.5 * Math.abs(naheSeite(x, y) - (3.4 + 1.6 * rnd(i, W.seed))) + 0.3 * feld(W, 'ruhe', x, y);
            for (const t of out) {
              const d = weit([t.x, t.y], [x, y]);
              v -= d < 0.72 * (t.r + R0) ? 4 : 0.06 * Math.min(30, d);
            }
            return v;
          },
        });
      if (c) out.push(pflanz(W, id, c.x, c.y, st));
    }
    if (out.length < 2) return false;
    const baeume = out.slice(),
      str = [],
      aus = seite > 0 ? 270 : 90,
      // how open it lies before a bench at z that looks to `aus`: ground in its view that no house and no crown takes
      E = umwelt(W),
      offen = z => {
        let v = 0;
        for (const a of [-34, -17, 0, 17, 34])
          for (const d of [2.5, 4, 5.5, 7, 9]) {
            const p = ring(z, aus + a, d);
            if (
              E.innen(p[0], p[1]) > 0.4 &&
              E.klar(p[0], p[1]) > 0.5 &&
              !baeume.some(t => weit([t.x, t.y], p) < t.r * 0.9)
            )
              v++;
            else if (d < 5) v -= 1.5;
          }
        return v;
      };
    // the bench at the edge, under a crown, looking out over the garden – set before the shrubs, they keep out of its view
    let T = baeume[0],
      bank = null;
    for (const c of baeume
      .map(t => ({ t, z: ring([t.x, t.y], aus, Math.max(1.6, t.r * 0.75)) }))
      .map(c => Object.assign(c, { v: offen(c.z) }))
      .sort((a, b) => b.v - a.v)) {
      bank = ding(W, ['stammbank', 'baumbank', 'bank'], c.z[0], c.z[1], aus, {
        st,
        spiel: 1.5,
        luft: 0.3,
        auf: [[['kissen-decke'], 0.4, 0, 0, 'sitz']],
      });
      if (!bank) continue;
      T = c.t;
      break;
    }
    const imBlick = (x, y, r) => {
      if (!bank) return false;
      const d = weit([bank.cx, bank.cy], [x, y]),
        w = Math.abs(((kompass([bank.cx, bank.cy], [x, y]) - aus + 540) % 360) - 180);
      return d < r + 1.3 || (d < 9 && w < 38 + (60 * r) / Math.max(1, d));
    };
    for (let i = 0; i < strauch.length * 2 && str.length < n + 2; i++) {
      const id = strauch[i % strauch.length],
        t = baeume[i % baeume.length],
        rs = endBreite(W.db.byId.get(id)) / 2,
        c = suchePfl(W, id, {
          box: [t.x - 6.5, t.x + 6.5, t.y - 6.5, t.y + 6.5],
          schritt: 0.5,
          max: 260,
          wert: (x, y) => {
            if (imBlick(x, y, rs)) return -Infinity;
            let v = -0.8 * Math.abs(weit([x, y], [t.x, t.y]) - (t.r * 0.72 + 0.9)) - 0.12 * seite * (x - t.x);
            for (const u of str) if (weit([u.x, u.y], [x, y]) < 0.8 * (u.r + 1)) v -= 3;
            return v;
          },
        });
      if (c) str.push(pflanz(W, id, c.x, c.y, st));
    }
    const e = { cx: T.x, cy: T.y, rad: T.r, poly: kreis(T.x, T.y, T.r) };
    merk(W, 'waldrand', e, 90);
    if (bank) {
      ding(W, ['laternen-gruppe', 'laterne'], ...ort(bank.it, 1.35, 0.2), aus, { st, spiel: 0.6 });
      // (v25-stimmig: a string of lights behind it – at night two lit places look at each other across the meadow; without it the trees were a dark wall)
      if (W.organ.waldlicht)
        ding(W, ['lichterkette-pfosten'], ...ort(bank.it, 0, -1.1), aus, { st, spiel: 0.6, schief: 2 });
      ziel(W, ort(bank.it, 0, 1.1), 2, 1.6);
    } else ziel(W, ring([T.x, T.y], aus, Math.max(1.6, T.r * 0.75)), 2, 2);
    W.waldE = { baeume, str, seite, aus };
    if (bank) (W.sicht = W.sicht || {}).waldrand = { m: [bank.cx, bank.cy], a: aus }; // (v25-stimmig)
    satz(
      W,
      8,
      `Am ${himmel(aus + 180)}rand steht der Garten im Schutz eines kleinen Waldrands: ${[...new Set(baeume.map(t => t.p.name))].slice(0, 4).join(', ')}, davor ${[...new Set(str.map(t => t.p.name))].slice(0, 4).join(', ') || 'Sträucher'}${bank ? ' – die Bank darunter schaut nach ' + himmel(aus) + ' in den offenen Garten' : ''}.`
    );
    return true;
  };
  // the seam before it: long beds that wander in and out (when the ways are drawn)
  STUECK.saum = W => {
    const S = W.waldE;
    if (!S) return false;
    const B = S.baeume.slice().sort((a, b) => a.y - b.y),
      u = richt(S.aus),
      L = [];
    for (const t of B) L.push([t.x + u[0] * (t.r * 0.95 + 0.7), t.y + u[1] * (t.r * 0.95 + 0.7)]);
    if (L.length < 2) return false;
    const a = L[0],
      z = L[L.length - 1],
      G = N.weich(N.gleich([[a[0], a[1] - 2.2], ...L, [z[0], z[1] + 2.2]], 0.5), () => 9, 0, 0, 26),
      lang = F.laenge(G),
      klar = beetGrund(W, null, 0.8),
      v = S.aus === 270 ? 1 : -1;
    let n = 0;
    for (let s = 0.4; s < lang - 3 && n < 4; s += 6.4) {
      const P = N.amWeg(umwelt(W), { L: G, b: 0 }, s, Math.min(lang - 0.3, s + 5.4), v, 1.7, {
        klar,
        fuge: 0,
        profil: wolke(3, W.seed + n),
      });
      if (!P) continue;
      const U = N.umriss('beet', P);
      if (
        F.inhalt(U) < 2.5 ||
        !passtForm(W, 'stauden', U, { fuge: 0.05, luft: 0.25, rand: 0.7, gangOk: true, pfadOk: true })
      )
        continue;
      legForm(W, 'beet', P, { pflanzung: X.pflanzungFuer(W, F.mitte(U), n), rand: 'weich' }, 'waldrand');
      n++;
    }
    return n > 0;
  };
  // ---------------- along the brook ----------------
  // the way comes down to the water and follows it a while, mown through the tall grass; seats where the view opens
  STUECK.bachufer = W => {
    const L = W.L,
      st = 'bachufer',
      line = (L.site.bach && L.site.bach.line) || [];
    if (line.length < 2) return false;
    // places just outside the ten metres, in the sun, apart from each other: from there one looks over the tall grass onto the water
    const gut = [];
    for (let i = 0; i < 2; i++) {
      let p = null;
      for (const [r, rand, luft] of i
        ? [
            [1.9, 1.2, 0.5],
            [1.6, 0.8, 0.35],
          ]
        : [
            [1.5, 1.2, 0.5],
            [1.1, 0.7, 0.3],
          ]) {
        p =
          p ||
          mitteFuer(
            W,
            r,
            (x, y) => {
              let v =
                0.1 * feld(W, 's6', x, y) -
                0.7 * Math.abs(feld(W, 'dB', x, y) - 12.2) +
                0.05 * Math.min(6, feld(W, 'dG', x, y));
              for (const g of gut) if (weit(g, [x, y]) < 9) v -= 5;
              // v25-stimmig: past the bushes of the bank, not into them
              if (L.site.busch && L.site.busch.length) {
                const l = N.lot(line, [x, y]).p;
                for (const b of L.site.busch)
                  if (N.randD([[x, y], l], b[0], b[1], true) < 0.8 * b[2]) v -= weit(b, l) < 3 ? 0.7 : 1.5;
              }
              return v;
            },
            // (farther off, houses stand between: nobody sees the water from there)
            { rand, luft, bach: 10.4, nimm: 1, schritt: 0.5, max: 3000, wo: (x, y) => feld(W, 'dB', x, y) < 15 }
          );
      }
      if (!p) continue;
      const m = [p.x, p.y],
        l = N.lot(line, m),
        zu = kompass(m, l.p);
      const s = i
        ? ding(W, ['sonnenliege', 'liegestuhl', 'gartenstuhl'], ...ring(m, zu + 90, 0.6), zu + 8, { st, spiel: 0.6 })
        : ding(W, ['stammbank', 'bank'], m[0], m[1], zu, {
            st,
            spiel: 0.8,
            auf: [[['kissen-decke'], -0.42, 0, 0, 'sitz']],
          });
      if (!s) continue;
      gut.push(m);
      if (i)
        ding(W, ['sonnenliege', 'liegestuhl', 'gartenstuhl'], ...ring(m, zu + 270, 0.6), zu - 8, { st, spiel: 0.6 });
      ding(W, ['laternen-gruppe', 'laterne'], ...ring(m, zu + (i ? 95 : 85), i ? 1.6 : 1.4), zu, { st, spiel: 0.6 });
      ziel(W, ring(m, zu + 180, 0.9), 1, 1.8);
    }
    // … and what belongs to the bank itself (natur-bach), as soon as the catalogue has it
    const dran = amUfer(W, W.organ.ufer || [], st);
    if (!gut.length && !dran.length) return false;
    if (gut.length) platz(W, 'bachufer', { cx: gut[0][0], cy: gut[0][1] }, null);
    satz(
      W,
      9,
      `Am Bach bleibt ein breiter Streifen hohes Gras; ${gut.length > 1 ? 'eine Bank und zwei Liegen schauen' : gut.length ? 'eine Bank schaut' : 'man schaut'} darüber hinweg aufs Wasser, und ein gemähter Weg führt bis ans Ufer zum Sitzplatz von heute.` +
        (dran.length ? ` Am Wasser selbst: ${dran.join(', ')}.` : '')
    );
    return true;
  };
  // things of the brook's bank (the shelf „Am Bach“, types that say T.ufer): each beside the last one along the garden's side of the water, clear of trunks, of
  // the crossing at the gate and of the seat of today; the app sets them to the exact edge (gb_bachufer.js ort). liste: [[type, name in the text, options]] →
  // the names of what found its place
  function amUfer(W, liste, st) {
    const S = W.L.site,
      A = N.gleich((S.bach && S.bach.line) || [], 0.5),
      da = liste.filter(([t]) => X.typ(t) && !W.ohne.has(t)),
      out = [];
    if (!da.length || A.length < 8) return out;
    const m = [(W.L.box[0] + W.L.box[1]) / 2, (W.L.box[2] + W.L.box[3]) / 2],
      belegt = []; // [from, to] along the brook
    const stelle = i => {
      const a = A[i - 1],
        b = A[i + 1],
        l = weit(a, b) || 1,
        v = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        n = [v[1], -v[0]],
        s = (m[0] - A[i][0]) * n[0] + (m[1] - A[i][1]) * n[1] > 0 ? 1 : -1;
      return { c: A[i], v, n: [n[0] * s, n[1] * s] };
    };
    for (const [typ, name, o = {}] of da) {
      const T = X.typ(typ),
        w = o.w || T.def.w,
        d = o.d || T.def.d,
        quer = !!T.ufer.quer,
        a0 = quer ? T.ufer.versatz || 0 : (T.ufer.vorn || 0.42) + d / 2,
        // the ground it takes on the garden's side
        von = quer ? 0.6 : T.ufer.vorn || 0.42,
        bis = quer ? a0 + d / 2 : a0 + d / 2;
      let best = null;
      for (let i = 2; i < A.length - 2; i++) {
        const q = stelle(i),
          s = i * 0.5;
        if (belegt.some(([x, y]) => s + w / 2 > x - 0.5 && s - w / 2 < y + 0.5)) continue;
        const punkt = (laengs, tief) => [
            q.c[0] + q.v[0] * laengs + q.n[0] * tief,
            q.c[1] + q.v[1] * laengs + q.n[1] * tief,
          ],
          P = [
            [-w / 2, von],
            [w / 2, von],
            [w / 2, bis],
            [-w / 2, bis],
          ].map(e => punkt(e[0], e[1]));
        if (P.some(p => F.abstand(S.boundary, p[0], p[1]) < 0.3)) continue;
        if ((S.trees || []).some(t => inP([t[0], t[1]], P) || X.edgeDist(t[0], t[1], P) < 0.45)) continue;
        // v25-stimmig: nor in the elder and hazel that grow along the brook today
        if ((S.busch || []).some(b => inP([b[0], b[1]], P) || X.edgeDist(b[0], b[1], P) < 0.5 * b[2])) continue;
        if (S.bridge && N.nahe(P, S.bridge, 0.9)) continue;
        if ((S.orte || []).some(e => X.edgeDist(e.x, e.y, P) < e.r || inP([e.x, e.y], P))) continue;
        if (W.wege.some(k => k.L.some(p => inP(p, P)))) continue;
        const mitte = punkt(0, bis + 0.4),
          // in the sun, near the gate but not beside it; the next one beside the last
          v0 =
            0.12 * feld(W, 's6', mitte[0], mitte[1]) -
            0.3 * Math.abs(weit(mitte, W.L.tor) - 7) -
            (belegt.length
              ? 0.35 * Math.min(...belegt.map(([x, y]) => Math.min(Math.abs(s - x), Math.abs(s - y))))
              : 0);
        if (!best || v0 > best.v) best = { v: v0, q, s, p: punkt(0, a0), hin: punkt(0, bis + 0.7) };
      }
      if (!best) continue;
      const e = leg(W, typ, o, best.p[0], best.p[1], n360(kompass([0, 0], [-best.q.n[0], -best.q.n[1]]) + 90), st);
      belegt.push([best.s - w / 2, best.s + w / 2]);
      out.push(name);
      if (/bank/.test(typ)) {
        ziel(W, best.hin, 1, 1.6);
        W.ziele[W.ziele.length - 1].art = 'pfad';
        W.plaetze.ufer = { x: e.cx, y: e.cy, r: 0, name: 'am Bach' };
      }
    }
    return out;
  }
  // ---------------- a small house to withdraw to (natur-haeuser), as soon as the catalogue has it: a shepherd's wagon by the hammock, a tree house by the lawn ----
  // organ.haus: { typ: [types, the first the catalogue has], name, o, bei: the piece it belongs to, abstand: metres to it, satz: what it is good for }
  STUECK.rueckzug = W => {
    const H = W.organ.haus,
      typ = H && H.typ.find(t => X.typ(t) && !W.ohne.has(t));
    if (!typ) return false;
    const a = W.plaetze[H.bei],
      T = X.typ(typ),
      tief = (T.def.d || 3) / 2;
    const e = setz(
      W,
      typ,
      Object.assign({}, H.o),
      {
        az: [0, 45, 90, 135, 180, 225, 270, 315],
        nimm: 2,
        max: 2400,
        wert: (x, y, az) => {
          // its door towards the place it belongs to, its back to the border, quiet and not in the middle of the garden
          const f = richt(az - 90),
            z = a ? [a.x, a.y] : wohin(W),
            d = weit([x, y], z) || 1,
            u = (f[0] * (z[0] - x) + f[1] * (z[1] - y)) / d;
          return (
            1.4 * u -
            0.22 * Math.abs(d - (H.abstand || 8)) +
            0.8 * feld(W, 'ruhe', x, y) -
            0.12 * Math.abs(feld(W, 'dG', x, y) - (3.2 + tief)) +
            0.05 * Math.min(6, feld(W, 'dBau', x, y))
          );
        },
      },
      'rueckzug'
    );
    if (!e) return false;
    platz(W, 'rueckzug', e, raumVon(W, e.cx, e.cy));
    ziel(W, e.tuer || [e.cx, e.cy], 2);
    satz(W, 8, `${H.name || T.name} ${X.raumName(W, e.cx, e.cy)}, ${H.satz}.`);
    return true;
  };
  // ---------------- arches of roses in a row ----------------
  STUECK.bogenweg = W => {
    if (!W.wege || !W.wege.length || W.ohne.has('rosenbogen')) return false;
    const H = W.wege[0],
      G = F.laenge(H.L),
      out = [],
      max = 3;
    // where the way runs calmly and has room on both sides, five to seven metres apart
    const E = umwelt(W),
      cand = [];
    for (let s = 7; s < G - 7; s += 0.5) {
      const q = N.bei(H.L, s),
        a = N.bei(H.L, s - 2).v,
        b = N.bei(H.L, s + 2).v,
        dreh = Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]));
      if (feld(W, 'dB', q.p[0], q.p[1]) < 11) continue;
      cand.push({ s, w: Math.min(3, E.klar(q.p[0], q.p[1])) - 1.4 * dreh + 0.05 * feld(W, 's6', q.p[0], q.p[1]) });
    }
    cand.sort((a, b) => b.w - a.w);
    const erste = cand[0];
    if (!erste) return false;
    for (const c of cand.filter(q => Math.abs(q.s - erste.s) < 15)) {
      if (out.length >= max) break;
      if (out.some(o => Math.abs(o - c.s) < 5.4)) continue;
      const q = N.bei(H.L, c.s),
        a = N.bei(H.L, c.s - 0.8).p,
        b = N.bei(H.L, c.s + 0.8).p,
        az = n360(kompass(a, b) + 90),
        o = { w: r1(Math.min(2.2, H.b + 0.5)) };
      if (
        !passt(W, 'rosenbogen', o, r1(q.p[0]), r1(q.p[1]), az, { aufTyp: ['platten', 'mulchweg', 'kies'], frei: true })
      )
        continue;
      leg(W, 'rosenbogen', o, r1(q.p[0]), r1(q.p[1]), az, 'bogenweg');
      out.push(c.s);
    }
    if (!out.length) return false;
    out.sort((a, b) => a - b);
    // borders on both sides from the first arch to beyond the last
    let m2 = 0;
    const von = out[0] - 2.4,
      bis = out[out.length - 1] + 2.4;
    for (let s = von; s < bis - 1.5; s += 5.2)
      for (const v of [1, -1]) {
        const bogen = W.stand.filter(e => e.typ === 'rosenbogen'),
          rest = W.stand.filter(e => e.typ !== 'rosenbogen'),
          alle = W.stand;
        W.stand = rest;
        W.E = null;
        const P = N.amWeg(umwelt(W), H, s, Math.min(bis, s + 4.9), v, 1.7, {
          klar: beetGrund(W, H, 0.8),
          fuge: 0.12,
          minT: 0.5,
          profil: wolke(3, W.seed + v + s),
        });
        W.stand = alle;
        W.E = null;
        if (!P) continue;
        const U = N.umriss('beet', P);
        if (
          F.inhalt(U) < 2 ||
          !passtForm(W, 'stauden', U, { gangOk: true, fuge: 0.04, luft: 0, ueber: bogen, rand: 0.7, pfadOk: true })
        )
          continue;
        legForm(
          W,
          'beet',
          P,
          { pflanzung: X.pflanzungFuer(W, F.mitte(U)), rand: W.organ.beetRand || 'weich' },
          'bogenweg'
        );
        m2 += F.inhalt(U);
      }
    W.stuecke.push('bogenweg');
    satz(
      W,
      9,
      `${out.length === 1 ? 'Ein Rosenbogen steht' : (out.length === 2 ? 'Zwei' : 'Drei') + ' Rosenbögen stehen'} über dem Hauptweg, zu beiden Seiten ${W.organ.beet[0] === 'rosen' ? 'Rosen, Lavendel und Rittersporn' : 'Stauden'} (${de(m2, 0)} m²) – man geht hindurch wie durch eine Laube.`
    );
    return true;
  };
  // ---------------- a low mound in the meadow ----------------
  STUECK.bienenhuegel = W => {
    const L = W.L,
      st = 'bienenhuegel';
    for (const [w, d] of [
      [9, 7],
      [8, 6],
      [6.6, 5],
      [5, 3.8],
    ]) {
      const p = mitteFuer(
        W,
        Math.max(w, d) / 2 + 0.2,
        (x, y) =>
          0.3 * feld(W, 's6', x, y) +
          0.5 * feld(W, 'ruhe', x, y) +
          0.08 * Math.min(6, feld(W, 'krD', x, y)) +
          0.05 * Math.min(8, feld(W, 'dG', x, y)),
        { typ: 'stauden', rand: 1.4, luft: 1 }
      );
      if (!p) continue;
      const az = 30 * Math.floor(rnd(5, W.seed) * 6),
        T = { x: p.x, y: p.y, az },
        P = N.niere(w, d, W.seed, { bucht: 0.16 }).map(q => r2(ort(T, q[0], q[1]))),
        e = legForm(W, 'huegel', P, { hoch: 0.4, decke: 'wiese' }, st, {
          typ: 'wiese',
          fest: true,
        }),
        m = [e.cx, e.cy];
      if (!e.its.length) return false;
      // a bench at its foot, the insects' house in the sun behind one's back
      const her = kompass(m, wohin(W)),
        zb = ort(T, 0, d / 2 + 0.75),
        zuH = kompass(zb, m),
        bank = ding(W, ['stammbank', 'bank'], zb[0], zb[1], zuH, { st, spiel: 0.8 });
      const i = ort(T, w / 2 + 0.9, d * 0.15);
      ding(W, ['insektenhaus'], i[0], i[1], 180 - (L.site.achse || 0), { st, spiel: 1.2, luft: 0.4 });
      ding(W, ['vogeltraenke', 'wasserschale'], ...ort(T, -w / 2 - 0.8, d * 0.2), m, { st, spiel: 1 });
      if (bank) ding(W, ['laterne-haken', 'laterne'], ...ort(bank.it, 1.3, -0.1), her, { st, spiel: 0.6 });
      merk(W, 'bienenhuegel', e, 70);
      ziel(W, bank ? ort(bank.it, 0, -0.9) : zb, 2, 1.8);
      satz(
        W,
        8,
        `Ein sanfter Hügel (${de(w)} × ${de(d)} m, ${Math.round((e.it.o.h ?? 0.4) * 100)} cm hoch) hebt die Blumenwiese der Bank entgegen: ${de(L.at(L.s6, m[0], m[1]), 0)} Stunden Sonne im Juni, der trockene Südhang gehört den Wildbienen.`
      );
      return true;
    }
    return false;
  };
  // ---------------- a lawn to play on ----------------
  STUECK.spielwiese = W => {
    const st = 'spielwiese';
    for (const [w, d] of [
      [11, 7.4],
      [9.5, 6.6],
      [8, 5.6],
    ]) {
      const p = suche(
        W,
        'rasen',
        { w: r1(w * 0.82), d: r1(d * 0.8) },
        {
          flaeche: true,
          az: [0, 90, 45, 135],
          schritt: 1,
          nimm: 3,
          max: 2600,
          rand: 1.4,
          wert: (x, y) =>
            0.12 * feld(W, 's6', x, y) +
            0.07 * Math.min(6, feld(W, 'krD', x, y)) +
            0.06 * Math.min(7, feld(W, 'dG', x, y)) -
            0.05 * Math.abs(hausWeit(W, x, y) - 13),
          dazu: c =>
            passtForm(
              W,
              'rasen',
              N.umriss(
                'rasen',
                N.niere(w, d, W.seed, { bucht: 0.14 }).map(q => ort(c, q[0], q[1]))
              ),
              { rand: 1.4, luft: 0.8 }
            ),
        }
      );
      if (!p) continue;
      const P = N.niere(w, d, W.seed, { bucht: 0.14, wellig: 0.05 }).map(q => r2(ort(p, q[0], q[1]))),
        e = legForm(W, 'rasen', P, {}, st),
        m = [e.cx, e.cy];
      merk(W, 'spielwiese', e, w * d);
      W.plaetze.spielrasen = W.plaetze.spielwiese;
      // the swing with room before and behind it, the sand in the half shade, both seen from the house
      const G = [];
      for (const [typ, o, a] of [
        ['schaukel', {}, 1],
        ['sandkasten', { w: 2.2, d: 2 }, -1],
      ]) {
        const z = ort(p, a * (w / 2 + 1.4), a > 0 ? 0.6 : -0.4),
          s = setz(
            W,
            typ,
            o,
            {
              box: [z[0] - 3.5, z[0] + 3.5, z[1] - 3.5, z[1] + 3.5],
              schritt: 0.5,
              az: [n360(p.az), n360(p.az + 90)],
              nimm: 1,
              max: 900,
              wert: (x, y) => -weit([x, y], z) + 0.1 * feld(W, 'ruhe', x, y),
              dazu: c =>
                typ !== 'schaukel' ||
                passtForm(W, 'rasen', kreis(c.x, c.y, 2.1, 12), { rand: 0.6, luft: 0.2, aus: [e] }),
            },
            st
          );
        if (s) G.push(s);
      }
      ziel(W, ort(p, 0, d / 2 + 0.2), 2, 5.5);
      const kinder = G.map(s => ({ schaukel: 'Schaukel', sandkasten: 'Sandkasten' })[s.typ]);
      satz(
        W,
        9,
        `Eine Spielwiese (${de(F.inhalt(e.poly), 0)} m²) ohne eine gerade Kante, ${de(hausWeit(W, m[0], m[1]), 0)} m vom Bungalow und von dort gut zu sehen${kinder.length ? ', am Rand ' + kinder.join(' und ') : ''}.`
      );
      return true;
    }
    return false;
  };
  // ---------------- a deck under the widest sky ----------------
  STUECK.sternplatz = W => {
    const L = W.L,
      O = W.organ,
      st = 'sternplatz';
    for (const r of [2.5, 2.2, 1.9]) {
      const p = mitteFuer(
        W,
        r + 0.1,
        (x, y) =>
          0.5 * Math.min(12, feld(W, 'krD', x, y)) +
          0.4 * Math.min(10, feld(W, 'dBau', x, y)) +
          0.3 * feld(W, 'ruhe', x, y) +
          0.05 * Math.min(8, feld(W, 'dG', x, y)),
        { rand: 1.5, luft: 0.8, nimm: 2 }
      );
      if (!p) continue;
      const m = [p.x, p.y],
        hof = rundplatz(
          W,
          m,
          2 * r + 0.3,
          2 * r - 0.2,
          60 * Math.floor(rnd(2, W.seed) * 3),
          { belag: O.sitz || 'holz', rand: 'weich' },
          st
        );
      if (!hof) continue;
      // two to lie on side by side, the feet to the south where the planets go
      const sued = 180 - (L.site.achse || 0);
      for (const [q, w] of [
        [-0.62, 5],
        [0.62, -5],
      ]) {
        const z = [m[0] + richt(sued + 90)[0] * q, m[1] + richt(sued + 90)[1] * q];
        ding(W, ['sonnenliege', 'liegestuhl'], z[0], z[1], sued + w, {
          st,
          spiel: 0.4,
          luft: 0.02,
          auf: q < 0 ? [[['kissen-decke'], 0, -0.5, 0, 'sitz']] : [],
        });
      }
      const z = ring(m, sued + 90, r - 0.5);
      ding(W, ['holzkiste', 'hocker'], z[0], z[1], m, {
        st,
        spiel: 0.5,
        auf: [[['glaeser-licht', 'sturmlaterne'], 0, 0]],
      });
      merk(W, 'sternplatz', hof, 40);
      ziel(W, m, 2, 1.8);
      // low grasses round it, nothing that hides the sky
      const a0 = X.Z2.winkelX(0) + rnd(3, W.seed) * 6;
      for (const s of [0, Math.PI])
        uferbeet(W, hof, a0 + s - 0.95, a0 + s + 0.95, {
          tief: 1.5,
          pflanzung: (O.beet || ['praerie'])[0],
          rand: O.beetRand || 'weich',
          st,
          profil: wolke(2, W.seed),
        });
      satz(W, 9, () => {
        const q = X.naechst(W, m[0], m[1]);
        return `Hier ist der Himmel am weitesten: ${de(q.krone, 0)} m bis zur nächsten Krone, ${de(q.bau, 0)} m bis zum nächsten Bau. Zwei Liegen auf einem runden Holzdeck, ringsum nur kniehohe Gräser; die Lichter am Weg bleiben unten.`;
      });
      return true;
    }
    return false;
  };

  // ================================================ when the ways are drawn ================================================
  // ---------------- lights along the ways ----------------
  // on alternating sides, seven to nine metres apart, where the way bends rather than where a ruler says; every place has one at its entrance
  STUECK.lichterweg = W => {
    const O = W.organ.licht || W.organ.abend || {},
      ids = O.weg || ['laterne-haken', 'laterne'],
      st = 'lichterweg',
      je = O.abstand || 7.5;
    if (!nimm(ids) || !W.wege) return false;
    const out = [];
    const nahe = p => out.every(q => weit(q, p) > je * 0.62);
    // (v25-stimmig: the main way first, then the ways to where one sits – nobody walks by lantern light to the compost or the shed)
    const DUNKEL = new Set(['kompostplatz', 'geraete', 'tuer', 'bach', 'runde', 'beeren', 'kinderbeete']);
    for (const k of W.wege) {
      if (DUNKEL.has(k.st)) continue;
      const G = F.laenge(k.L);
      let v = rnd(k.L.length, W.seed) < 0.5 ? 1 : -1;
      for (
        let s = k.art === 'haupt' ? 3.2 : Math.min(3, G * 0.6);
        s < G - 1.2;
        s += je * (0.86 + 0.28 * rnd(s | 0, W.seed + 5))
      ) {
        let e = null;
        for (const [ds, vz] of [
          [0, v],
          [0.9, v],
          [0, -v],
          [-0.9, v],
          [1.6, -v],
        ]) {
          const q = N.bei(k.L, clamp(s + ds, 0.5, G - 0.5)),
            p = [q.p[0] - q.v[1] * vz * (k.b / 2 + 0.42), q.p[1] + q.v[0] * vz * (k.b / 2 + 0.42)];
          // (beside the ways, not on the round places they lead to)
          if (!nahe(p) || W.flaechen.some(a => a.hof && inP(p, a.poly))) continue;
          // (v26-stimmig: nor in the hazel and elder of today)
          if ((W.L.site.busch || []).some(b => weit(b, p) < 0.55 * b[2])) continue;
          // (v27-insel: nor where the main way passes the compost or the shed)
          if (W.items.some(it => /^(kompost|schuppen)$/.test(it.typ) && weit([it.x, it.y], p) < 4.3)) continue;
          e = ding(W, ids, p[0], p[1], q.p, { st, spiel: 0.25, imBeet: true, klar: 0.1 });
          if (e) break;
        }
        if (!e) continue;
        out.push([e.cx, e.cy]);
        v = -v;
        if (out.length >= (O.max || 14)) break;
      }
      if (out.length >= (O.max || 14)) break;
    }
    if (!out.length) return false;
    W.stuecke.push(st);
    W.lichter = (W.lichter || 0) + out.length;
    satz(W, 5, `Am Abend führen ${de(out.length, 0)} Lichter vom Tor an den Platz.`);
    return true;
  };
  // (v25-stimmig) a light at the far shore of the pond, seen from the bench: it stands in the water a second time (ids: what stands first, what second)
  function uferlicht(
    W,
    st,
    ids = [
      ['laternen-gruppe', 'laterne'],
      ['laterne', 'sturmlaterne'],
    ]
  ) {
    let alle = 0;
    for (const t of W.flaechen.filter(a => a.typ === 'teich')) {
      const b = W.stand.find(s => s.typ === 'gartenbank' && s.st === 'teichplatz');
      if (!b) continue;
      const hin = kompass([b.cx, b.cy], [t.cx, t.cy]);
      let n = 0;
      for (const da of [-34, 30, 0, -58, 56]) {
        if (n >= ids.length) break;
        const a = hin + da,
          r = X.Z2.strahl(t.poly, [t.cx, t.cy], Math.PI / 2 - (a * Math.PI) / 180);
        if (ding(W, ids[n], ...ring([t.cx, t.cy], a, r + 0.55), [b.cx, b.cy], { st, spiel: 0.6 })) n++;
      }
      alle += n;
    }
    return alle;
  }
  // ---------------- v26-stimmig: a style in the evening ----------------
  // The lead, 23.12.2026: „warm, wenig, dort, wo man geht und sitzt … eine Art je Stil“. The ten gardens glow, the styles lay in the dark. It comes last of all,
  // when everything stands (gbau/gb_ideen.js): nothing gives way to a light, the garden is the same as without. organ.abend: { weg: [its kind], abstand, max }
  // (organ.licht is the ten gardens' own: there the beds keep places free for the lanterns)
  STUECK.abendlicht = W => {
    const O = W.organ.abend,
      st = 'lichterweg';
    if (!O || W.stuecke.includes(st)) return false;
    const E0 = W.items.length,
      art = O.weg.filter(id => id !== 'wegleuchten'); // (beside a seat one stands alone)
    STUECK.lichterweg(W);
    let n = uferlicht(W, st, [art]);
    // in the middle of a farmer's garden, where the four paths meet
    const herz = W.items.find(it => it.st === 'wegekreuz' && it.typ === 'beet-frei');
    if (herz) ding(W, art, herz.x, herz.y, 0, { st, spiel: 0.5, imBeet: true, amHaus: true }); // (the bed took its place already: no asking for clear ground)
    // beside the seats: at the front corner of a bench, a table, an arbour one looks out of
    for (const s of W.stand.filter(q => /^(gartenbank|sitzplatz|pergola|laube|holzdeck)/.test(q.typ))) {
      if (n >= 3) break;
      const { hx = 0.9, hy = 0.5, ver = 0 } = (s.B && s.B.foot) || {};
      for (const [x, y] of [
        [hx + 0.35, hy + ver],
        [-hx - 0.35, hy + ver],
        [hx + 0.35, 0],
        [-hx - 0.35, 0],
      ])
        if (ding(W, art, ...ort(s.it, x, y), n360(s.it.az - 90), { st, spiel: 0.5, imBeet: true })) {
          n++;
          break;
        }
    }
    if (W.items.length > E0 && !W.stuecke.includes(st)) W.stuecke.push(st);
    return W.items.length > E0;
  };
  // ---------------- small things where one sits ----------------
  STUECK.ecken = W => {
    const O = W.organ.licht || {},
      st = 'ecken',
      E0 = W.items.length;
    // a bench of the catalogue gets a lantern beside it
    for (const s of W.stand.filter(q => q.typ === 'gartenbank').slice(0, 3))
      ding(W, ['laternen-gruppe', 'laterne'], ...ort(s.it, 1.45, 0.05), n360(s.it.az - 90), { st, spiel: 0.5 });
    uferlicht(W, st);
    // light balls or grasses of light in the meadow
    for (const f of (W.flaechen || []).filter(a => a.art === 'wiese').slice(0, O.kugeln || 0)) {
      const a = 360 * rnd(f.cx * 3, W.seed),
        z = ring([f.cx, f.cy], a, f.rad * 0.35);
      ding(W, O.wiese || ['leuchtkugeln', 'leuchtgraeser'], z[0], z[1], a, { st, spiel: 1 });
    }
    // at the door of the bungalow: something in bloom
    const h = W.L.haus;
    if (h && O.tuer !== false) {
      const u = [h.ax - h.x, h.ay - h.y],
        l = Math.hypot(u[0], u[1]) || 1,
        q = [-u[1] / l, u[0] / l];
      for (const s of [1, -1]) {
        const z = [h.x + (u[0] / l) * 0.75 + q[0] * s * 1.15, h.y + (u[1] / l) * 0.75 + q[1] * s * 1.15];
        ding(
          W,
          s > 0 ? ['sonnenblumen-eimer', 'geranien', 'topfpflanze'] : ['laterne', 'sturmlaterne'],
          z[0],
          z[1],
          kompass([h.x, h.y], [h.ax, h.ay]),
          {
            st,
            spiel: 0.5,
            amHaus: true,
          }
        );
      }
    }
    if (W.items.length === E0) return false;
    W.stuecke.push(st);
    return true;
  };
  void GBFORM;
  return { STUECK, ding, mitteFuer, rundplatz, ring, kreis, nimmWeg, nimm };
};
