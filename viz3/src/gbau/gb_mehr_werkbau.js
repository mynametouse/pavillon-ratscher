// ===================== v25-werkstatt (23.12.2026): the workshop as a building of its own size (WERKBAU2, pure – gathered by gb_mehr.js) =====================
// Falko, 23.12.2026: „auch die Werkstatt selbst soll bitte weiter flexibel ausgebaut werden können … Und letztendlich die gesamte Werkstatt samt Umbau und Bau
// selbst.“ One type, from the open lean-to of today to a closed hall: posts, beams and roof are those of every open building (gb_bau.js offen: snow, storm,
// budget, the step-by-step plan and the booklet know them); here come the four sides – open, boards, plywood, a band of windows, a sliding gate –, sheets
// that let the light in and the floor a machine stands on. The parts are named and belong to phase 6 (sides) and 7 (floor), so watching it being built works.
//   o.zu        the sides at one tap: 'heute' (as it stands today: back and one end closed), 'dach', 'drei' (front open), 'rund' (gate in front), 'einzeln'
//   o.sv sr sh sl   each side with 'einzeln': 'offen' | 'bretter' | 'platten' | 'fenster' | 'tor' (front and back only) | 'durch' (ends only: a wall with a way through to the room beside it)
//   o.fugen     'luftig' | 'dicht': v51 (Falko, 27.12.2026: „… ist die angedockte garage … an vielen stellen luftoffen wodurch die warme luft des werkstattofens verfliegen würde“): the walls go on
//               up between the rafters, a base sheet closes them at the ground, brushes close the gate; the way through has a frame that reaches to the wall beside it
//   o.licht     clear sheets in the roof: 'keine' | 'eins' | 'halb' (every third field) | 'ganz'            o.boden   'kies' | 'platten' | 'beton'
// Frame as everywhere: x along the front (−w/2 … w/2), y the depth, the front at +d/2.
export const WERKBAU2 = (() => {
  const SEITEN = { sv: 'v', sr: 'r', sh: 'h', sl: 'l' };
  const PRE = {
    heute: { sv: 'offen', sr: 'offen', sh: 'platten', sl: 'platten' },
    dach: { sv: 'offen', sr: 'offen', sh: 'offen', sl: 'offen' },
    drei: { sv: 'offen', sr: 'bretter', sh: 'bretter', sl: 'bretter' },
    rund: { sv: 'tor', sr: 'fenster', sh: 'bretter', sl: 'bretter' },
  };
  const W = (k, name, def, opt, wenn) =>
    Object.assign(
      { k, name, def, opt: opt.map(([id, n, text]) => ({ id, name: n, text: text || '' })) },
      wenn && { wenn }
    );
  const ART = [
      ['offen', 'offen'],
      ['bretter', 'Bretter'],
      ['platten', 'Platten'],
      ['fenster', 'Fensterband'],
    ],
    TOR = [['tor', 'Schiebetor']],
    DURCH = [['durch', 'Durchgang', 'Bretter, in der Mitte offen zum Raum daneben']],
    einzeln = o => o.zu === 'einzeln';
  const WAHL = [
    W('zu', 'Wände', 'heute', [
      ['heute', 'wie heute', 'hinten und ein Ende zu'],
      ['dach', 'nur Dach', 'rundum offen'],
      ['drei', 'vorn offen', 'drei Seiten aus Brettern'],
      ['rund', 'rundum', 'Schiebetor vorn, Fenster an der Seite'],
      ['einzeln', 'einzeln', 'jede Seite für sich'],
    ]),
    W('sv', 'Vorn', 'offen', [...ART, ...TOR], einzeln),
    W('sh', 'Hinten', 'platten', [...ART, ...TOR], einzeln),
    W('sl', 'Links', 'platten', [...ART, ...DURCH], einzeln),
    W('sr', 'Rechts', 'offen', [...ART, ...DURCH], einzeln),
    W(
      'fugen',
      'Fugen',
      'luftig',
      [
        ['luftig', 'luftig', 'unten und an der Traufe bleibt Luft'],
        ['dicht', 'dicht', 'für einen Ofen: Sockel, Traufe und Tor geschlossen'],
      ],
      o => geschlossen(o) > 2
    ),
    W('licht', 'Lichtplatten', 'keine', [
      ['keine', 'keine'],
      ['eins', 'ein Feld', 'über der Mitte'],
      ['halb', 'jedes dritte Feld'],
      ['ganz', 'ganzes Dach', 'hell, im Sommer warm'],
    ]),
    W('boden', 'Boden', 'platten', [
      ['kies', 'Kies', 'trocken, aber nichts rollt'],
      ['platten', 'Gehwegplatten', 'wie heute'],
      ['beton', 'Betonplatte', 'eben, für schwere Maschinen'],
    ]),
  ];
  const typen = H => [
    {
      id: 'werkschuppen',
      name: 'Werkstatt',
      gruppe: 'Offene Bauten',
      kind: 'offen',
      dachwahl: true, // Pult or Sattel (gb_katalog.js opts)
      eigen: true, // brings its floor itself (gb_bau.js offen)
      text: 'Vom offenen Unterstand bis zur geschlossenen Halle: Länge, Tiefe, Höhe, Dach und jede Seite nach Bedarf. Pfosten auf Punktfundamenten.',
      such: 'werkstatt schuppen halle unterstand remise scheune werkeln holz maschinen tor',
      def: H({
        w: 5,
        d: 2.5,
        h: 2,
        dach: 'pult',
        first: 'traufe',
        neig: 8,
        ueb: 0.2,
        deck: 'well',
        wand: 'deckel',
        farbe: 'natur',
        fenster: 'keine',
        innen: 'leer',
        regen: false,
        ...Object.fromEntries(WAHL.map(e => [e.k, e.def])),
      }),
      gr: [
        ['wie heute', 5, 2.5],
        ['mittel', 6.5, 3.5],
        ['Halle', 9, 5],
      ],
      lim: { w: [2.5, 12], d: [2, 5.5], h: [1.9, 3] },
      fest: ['tuer', 'tuerpos', 'fenster', 'veranda', 'fund', 'innen'],
      wahl: WAHL,
      passe(r) {
        if (PRE[r.zu]) Object.assign(r, PRE[r.zu]);
        // what no hand reaches and no truck brings: a low shed wants a gate that still opens
        if (r.h < 2.05 && r.dach !== 'pult') r.h = 2.05;
      },
    },
  ];
  const geschlossen = o => Object.keys(SEITEN).filter(k => o[k] !== 'offen').length;

  // v51: the way through at an end of the hall: its width and height, how far its frame reaches out (the old garage stands 15 cm beside the hall: fert/fert_werkstatt.js)
  const DURCHGANG = { b: 2.5, h: 2.05, vor: 0.17 };
  const durchgang = o => Math.min(DURCHGANG.b, o.d - 0.9);
  // v51: where the air goes through, in square metres: { side: m², alle }. zu: is there a room behind the way through (the garage beside it) that is closed itself?
  function luft(o, hoch, sparren = 0.12, zu = true) {
    const L = { alle: 0 };
    for (const [key, k] of Object.entries(SEITEN)) {
      const l = k === 'v' || k === 'h' ? o.w : o.d,
        h = hoch(k),
        b = durchgang(o),
        art = o[key],
        dicht = o.fugen === 'dicht';
      let m2 = 0;
      if (art === 'offen') m2 = l * h;
      else {
        if (!dicht) m2 = l * 0.04 + l * sparren + (art === 'tor' ? 0.35 : 0);
        if (art === 'durch' && !zu) m2 += b * DURCHGANG.h;
      }
      L[key] = Math.round(m2 * 100) / 100;
      L.alle = Math.round((L.alle + m2) * 100) / 100;
    }
    return L;
  }
  // what comes to the posts, the beams and the roof of gb_bau.js offen (K its kit, B what it handed back: RF the roof's faces, R how it lies)
  function dazu(K, T0, o, B) {
    const hw = o.w / 2,
      hd = o.d / 2,
      ps = 0.12,
      U = B.RF.under,
      laengs = B.R.ax === 'x', // the roof is drawn out along x: its height follows y
      px = [];
    {
      const n = Math.max(1, Math.ceil((o.w - ps) / 3.2 - 1e-6));
      for (let i = 0; i <= n; i++) px.push(-hw + ps / 2 + ((o.w - ps) * i) / n);
    }
    // the underside of the rafters over side k at a along it
    const oben = (k, a) =>
      k === 'v' || k === 'h' ? U(laengs ? (k === 'v' ? hd : -hd) : a) : U(laengs ? a : k === 'r' ? hw : -hw);
    const balken = B.zE - 0.14; // the underside of the beams on the posts where the roof is not a slope
    const fass = o.wand === 'deckel' ? 'fassV' : 'fassH',
      faser = o.wand === 'deckel' ? 'z' : null,
      dicht = o.fugen === 'dicht',
      // (v51: up to the boards of the roof, not only to the underside of the rafters)
      auf = dicht ? B.RF.sparren - 0.002 : 0,
      unten = dicht ? 0.02 : 0.04;
    let fuge = 0; // metres of what closes the joints
    const m2 = { bretter: 0, platten: 0, glas: 0 };
    let stiele = 0,
      stielL = 0,
      riegel = 0;
    // a box of side k: a0..a1 along it, p..q across from its outer face inwards (below 0: before it)
    const kasten = (m, k, a0, a1, p, q, z0, z1, g, x) => {
      const t = k === 'v' ? hd : k === 'h' ? -hd : k === 'r' ? hw : -hw,
        s = k === 'v' || k === 'r' ? -1 : 1,
        lo = Math.min(t + s * p, t + s * q),
        hi = Math.max(t + s * p, t + s * q);
      if (k === 'v' || k === 'h') K.box(m, a0, a1, lo, hi, z0, z1, g || 'x', x);
      else K.box(m, lo, hi, a0, a1, z0, z1, g || 'y', x);
    };
    // a sheet of side k whose upper edge follows the roof
    const blatt = (m, k, a0, a1, p, q, z0, x, mehr = 0) => {
      const knick = !laengs === (k === 'v' || k === 'h') && B.R.kind === 'sattel' && a0 < -0.01 && a1 > 0.01,
        A = knick ? [a0, 0, a1] : [a0, a1],
        z = A.map(a => oben(k, a) + mehr);
      if (A.length === 2 && Math.abs(z[0] - z[1]) < 1e-4) return void kasten(m, k, a0, a1, p, q, z0, z[0], x && x.g, x);
      const t = k === 'v' ? hd : k === 'h' ? -hd : k === 'r' ? hw : -hw,
        s = k === 'v' || k === 'r' ? -1 : 1;
      for (let i = 0; i + 1 < A.length; i++)
        K.prism(
          m,
          k === 'v' || k === 'h' ? 'y' : 'x',
          Math.min(t + s * p, t + s * q),
          Math.max(t + s * p, t + s * q),
          [
            [A[i], z0],
            [A[i + 1], z0],
            [A[i + 1], z[i + 1]],
            [A[i], z[i]],
          ],
          x
        );
    };
    const inhalt = (k, a0, a1, z0) => {
      const n = 8;
      let s = 0;
      for (let i = 0; i < n; i++) s += oben(k, a0 + ((a1 - a0) * (i + 0.5)) / n) - z0;
      return (s / n) * (a1 - a0);
    };
    const doors = [];
    K.phase(6);
    for (const [key, k] of Object.entries(SEITEN)) {
      const art = o[key];
      if (art === 'offen') continue;
      const lang = k === 'v' || k === 'h',
        a0 = lang ? -hw : -hd,
        a1 = lang ? hw : hd,
        // the posts of this side, and between them studs no further apart than a board spans
        P = lang ? px : [-hd + ps / 2, hd - ps / 2];
      let tor = null;
      if (art === 'tor') {
        // the gate fills a field between two posts (a short front: half of it) and slides before its neighbour
        const i = P.length > 2 ? Math.floor((P.length - 1) / 2) : 0,
          von = P.length > 2 ? P[i] + ps / 2 : (P[0] + P[1]) / 2,
          bis = P[i + 1] - ps / 2;
        tor = { a0: von, a1: bis, h: Math.min(2.4, oben(k, 0) - 0.2) };
      }
      if (art === 'durch') {
        const b = durchgang(o);
        tor = { a0: -b / 2, a1: b / 2, h: Math.min(DURCHGANG.h, oben(k, 0) - 0.25), durch: true };
      }
      const imTor = (p, q) => !!tor && q > tor.a0 + 0.01 && p < tor.a1 - 0.01;
      // sill, studs, a rail at breast height
      for (let i = 0; i + 1 < P.length; i++) {
        const p = P[i] + ps / 2,
          q = P[i + 1] - ps / 2,
          n = Math.max(1, Math.ceil((q - p) / 1.25 - 1e-6)),
          X = Array.from({ length: n + 1 }, (_, j) => p + ((q - p) * j) / n);
        if (!(tor && P.length > 2 && imTor(p, q))) {
          K.teil('Schwelle', k);
          for (const [a, e] of tor && tor.durch
            ? [
                [p, tor.a0 - 0.08],
                [tor.a1 + 0.08, q],
              ]
            : [[p, tor && P.length === 2 ? tor.a0 : q]]) {
            kasten('holz', k, a, e, 0, 0.06, 0.06, 0.12);
            riegel += e - a;
          }
        }
        for (let j = 0; j < n; j++) {
          const u = X[j],
            v = X[j + 1];
          if (imTor(u + 0.05, v - 0.05)) continue;
          if (art !== 'fenster') {
            K.teil('Riegel', k);
            kasten('holz', k, u + (j ? 0.03 : 0), v - (j < n - 1 ? 0.03 : 0), 0, 0.06, 1.0, 1.06);
            riegel += v - u;
          }
        }
        for (const x of X.slice(1, -1)) {
          if (imTor(x - 0.03, x + 0.03)) continue;
          // under the beam on the posts, or – at the end of a mono-pitch roof – under the rail that follows its slope
          const schraeg = !lang && B.R.kind === 'pult',
            z1 = schraeg
              ? oben(k, x) - 0.06 - 0.03 * Math.tan((o.neig * Math.PI) / 180)
              : lang && laengs
                ? oben(k, x) - 0.14
                : balken;
          K.teil('Stiel', k);
          kasten('holz', k, x - 0.03, x + 0.03, 0, 0.06, 0.12, z1, 'z');
          stiele++;
          stielL = Math.max(stielL, z1 - 0.12);
        }
      }
      if (tor && tor.durch) {
        // v51: a post on each side of the way through, a beam over it, and the frame that reaches to the wall of the room beside
        const z1 = oben(k, tor.a1) - (B.R.kind === 'pult' ? 0.08 : 0.14);
        K.teil('Stiel', k);
        for (const [a, e] of [
          [tor.a0 - 0.08, tor.a0],
          [tor.a1, tor.a1 + 0.08],
        ]) {
          kasten('holz', k, a, e, 0, 0.08, 0.02, z1, 'z');
          stiele++;
        }
        K.teil('Riegel', k);
        kasten('holz', k, tor.a0, tor.a1, 0, 0.08, tor.h, tor.h + 0.12);
        riegel += tor.a1 - tor.a0;
        K.teil('Anschlussbrett', k);
        const v = -DURCHGANG.vor;
        kasten('holz', k, tor.a0 - 0.03, tor.a0, v, 0, 0, tor.h + 0.03, 'z');
        kasten('holz', k, tor.a1, tor.a1 + 0.03, v, 0, 0, tor.h + 0.03, 'z');
        kasten('holz', k, tor.a0, tor.a1, v, 0, tor.h, tor.h + 0.03);
        kasten('holz', k, tor.a0, tor.a1, v, 0, -0.01, 0.016);
        // a strip of rubber all round where it meets the other wall, a sheet over it against the rain
        K.teil('Dichtleiste', k);
        kasten('ofen', k, tor.a0 - 0.045, tor.a0 - 0.03, v, v + 0.03, 0, tor.h + 0.045, 'z');
        kasten('ofen', k, tor.a1 + 0.03, tor.a1 + 0.045, v, v + 0.03, 0, tor.h + 0.045, 'z');
        kasten('zink', k, tor.a0 - 0.1, tor.a1 + 0.1, v - 0.02, -0.02, tor.h + 0.03, tor.h + 0.036);
        fuge += tor.a1 - tor.a0 + 2 * tor.h;
      }
      if (!lang && B.R.kind === 'pult') {
        // the rail along the slope, from beam to beam
        const y0 = -hd + ps / 2 + 0.04,
          y1 = hd - ps / 2 - 0.04,
          s = k === 'r' ? 1 : -1;
        K.teil('Ortgangriegel', k);
        K.prism('holz', 'x', Math.min(s * hw, s * (hw - 0.06)), Math.max(s * hw, s * (hw - 0.06)), [
          [y0, U(y0) - 0.06],
          [y1, U(y1) - 0.06],
          [y1, U(y1)],
          [y0, U(y0)],
        ]);
        riegel += y1 - y0;
      }
      // what closes it: before the frame, over the corners in front and behind
      const e0 = lang ? a0 - 0.02 : a0,
        e1 = lang ? a1 + 0.02 : a1,
        haut = (p, q, z0, z1) => {
          if (q - p < 0.02) return;
          const brett = art !== 'platten',
            m = brett ? fass : 'werk_osb',
            d = brett ? 0.02 : 0.015;
          K.teil(brett ? 'Schalung' : 'Wandplatte', k);
          if (z1 === undefined) {
            blatt(m, k, p, q, -d, 0, z0, { g: brett ? faser || (lang ? 'x' : 'y') : null }, auf);
            m2[brett ? 'bretter' : 'platten'] += inhalt(k, p, q, z0);
          } else {
            kasten(m, k, p, q, -d, 0, z0, z1, brett ? faser || (lang ? 'x' : 'y') : null);
            m2[brett ? 'bretter' : 'platten'] += (q - p) * (z1 - z0);
          }
        };
      if (art === 'fenster') {
        const tief = Math.min(oben(k, a0), oben(k, a1)),
          zu = 1.02,
          zo = Math.min(1.85, tief - 0.22),
          f0 = a0 + 0.32,
          f1 = a1 - 0.32,
          n = Math.max(1, Math.round((f1 - f0) / 0.9));
        haut(e0, e1, unten, zu);
        haut(e0, f0, zu, zo);
        haut(f1, e1, zu, zo);
        haut(e0, e1, zo);
        K.teil('Fensterrahmen', k);
        for (const [p, q, z0, z1] of [
          [f0, f1, zu, zu + 0.05],
          [f0, f1, zo - 0.05, zo],
        ])
          kasten('trim', k, p, q, -0.03, 0.03, z0, z1, null, { cast: false });
        for (let i = 0; i <= n; i++) {
          const a = f0 + ((f1 - f0) * i) / n;
          kasten('trim', k, Math.max(f0, a - 0.025), Math.min(f1, a + 0.025), -0.03, 0.03, zu + 0.05, zo - 0.05, 'z', {
            cast: false,
          });
        }
        K.teil('Fensterscheibe', k);
        kasten('glas', k, f0, f1, -0.004, 0.004, zu + 0.05, zo - 0.05, null, { glass: true, cast: false });
        m2.glas += (f1 - f0) * (zo - zu);
        K.fl(
          'Türen und Fenster',
          `Fenster ${Math.round(((f1 - f0) / n) * 100)} × ${Math.round((zo - zu) * 100)} cm (fest verglast)`,
          n,
          'Stück'
        );
      } else if (tor) {
        haut(e0, tor.a0, unten);
        haut(tor.a1, e1, unten);
        haut(tor.a0, tor.a1, tor.h);
      } else haut(e0, e1, unten);
      if (dicht) {
        // v51: the base sheet before the foot of the boards, into the ground
        K.teil('Sockelblech', k);
        for (const [p, q] of tor
          ? [
              [e0, tor.a0],
              [tor.a1, e1],
            ]
          : [[e0, e1]]) {
          if (q - p < 0.05) continue;
          kasten('zink', k, p, q, -0.026, -0.021, -0.05, 0.09);
          fuge += q - p;
        }
        fuge += a1 - a0; // (the strip under the roof)
      }
      if (tor && !tor.durch) {
        const w = tor.a1 - tor.a0 + 0.1,
          s = k === 'v' ? 1 : -1,
          y = s * (hd + 0.065),
          weg = -(w + 0.02),
          h = tor.h - 0.02,
          T = [],
          put = (m, x0, x1, y0, y1, z0, z1, g) => T.push({ t: 'box', m, a: [x0, x1, y0, y1, z0, z1], g: g || null });
        // the rail the leaf hangs from, over the field and its neighbour
        K.teil('Laufschiene', k);
        const s0 = Math.max(a0, tor.a0 + weg);
        kasten('stahl', k, s0, Math.min(a1, tor.a1 + 0.1), -0.085, -0.045, tor.h + 0.03, tor.h + 0.08);
        for (const x of [s0 + 0.1, tor.a0, tor.a1 - 0.05])
          kasten('stahl', k, x - 0.02, x + 0.02, -0.045, -0.02, tor.h + 0.03, tor.h + 0.08);
        put(fass, 0, w, -0.012, 0.012, 0, h, 'z');
        for (const z of [0.1, h / 2 - 0.05, h - 0.2]) put('holz', 0.02, w - 0.02, -0.036, -0.012, z, z + 0.1, 'x');
        T.push({
          t: 'stab',
          m: 'holz',
          von: [0.08, -0.024, 0.2],
          bis: [w - 0.08, -0.024, h / 2 - 0.05],
          q: [0.09, 0.024], // (flat on the leaf's inner side)
          n: [0, 1, 0],
        });
        T.push({
          t: 'stab',
          m: 'holz',
          von: [0.08, -0.024, h / 2 + 0.05],
          bis: [w - 0.08, -0.024, h - 0.2],
          q: [0.09, 0.024], // (flat on the leaf's inner side)
          n: [0, 1, 0],
        });
        for (const x of [0.25, w - 0.25]) put('stahl', x - 0.02, x + 0.02, -0.006, 0.02, h - 0.12, h + 0.06);
        put('ofen', w - 0.13, w - 0.1, 0.012, 0.045, 0.95, 1.2);
        if (dicht) {
          // v51: brushes: at the leaf's foot down to the ground, on the wall beside and over the opening against the closed leaf
          put('ofen', 0.01, w - 0.01, -0.02, -0.004, -0.026, 0.02);
          K.teil('Dichtleiste', k);
          for (const [p, q] of [
            [tor.a0 - 0.045, tor.a0 - 0.01],
            [tor.a1 + 0.01, tor.a1 + 0.045],
          ])
            kasten('ofen', k, p, q, -0.027, -0.021, 0.03, tor.h, 'z');
          kasten('ofen', k, tor.a0, tor.a1, -0.027, -0.021, tor.h - 0.035, tor.h);
          fuge += w + 2 * h;
        }
        doors.push({
          key: 'tor-' + k,
          x: tor.a0 - 0.05,
          y,
          dir: 1,
          w,
          z0: 0.03,
          z1: 0.03 + h,
          sign: 1,
          glass: false,
          out: true,
          schiebt: weg,
          offen: true,
          name: 'Schiebetor',
          teile: T,
        });
        K.fl(
          'Türen und Fenster',
          `Schiebetor ${Math.round(w * 100)} × ${Math.round(h * 100)} cm mit Laufschiene`,
          1,
          'Stück'
        );
      }
      // who walks: the side is a wall, the gate a way through
      const wand = (p, q) => {
        if (q - p < 0.05) return;
        const z = Math.max(oben(k, p), oben(k, q), oben(k, (p + q) / 2));
        if (lang) K.col(p, q, k === 'v' ? hd - 0.06 : -hd - 0.02, k === 'v' ? hd + 0.02 : -hd + 0.06, 0, z);
        else K.col(k === 'r' ? hw - 0.06 : -hw - 0.02, k === 'r' ? hw + 0.02 : -hw + 0.06, p, q, 0, z);
      };
      if (tor) {
        wand(e0, tor.a0);
        wand(tor.a1, e1);
      } else wand(e0, e1);
    }
    K.phase(6);
    if (stiele) K.holz('Wände', 'Stiel', [6, 6], stielL, stiele);
    if (riegel) K.holz('Wände', 'Riegel', [6, 6], Math.min(4, riegel), Math.max(1, Math.ceil(riegel / 4)));
    if (m2.bretter)
      K.fl(
        'Wände',
        { deckel: 'Boden-Deckel-Schalung (senkrecht)', stulp: 'Stülpschalung (waagerecht)', block: 'Blockbohlen' }[
          o.wand
        ] || 'Schalung',
        m2.bretter * 1.08
      );
    if (m2.platten) K.fl('Wände', 'Holzplatten 15 mm, wetterfest verleimt', m2.platten * 1.05);
    if (m2.glas) K.fl('Glas', 'Fensterglas', m2.glas);
    if (fuge) K.fl('Wände', 'Fugendichtband, Bürsten und Sockelblech', fuge, 'm');

    // ---- clear sheets instead of the covering and the boards under it ----
    if (o.licht !== 'keine') {
      const F = [],
        [r0, r1] = [B.R.a0, B.R.a1],
        n = Math.max(3, Math.round((r1 - r0) / 0.68)),
        feld = i => [r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n];
      if (o.licht === 'ganz') F.push([r0, r1]);
      else if (o.licht === 'eins') F.push(feld(Math.floor(n / 2)));
      else for (let i = 1; i < n - 1; i += 3) F.push(feld(i)); // (the outermost rafters hang on the boards)
      let hell = 0;
      for (const p of K.P.slice()) {
        const deck = p.bt === 'Deckung';
        if (p.t !== 'prism' || !(deck || p.bt === 'Dachschalung') || p.ax !== B.R.ax) continue;
        const i = K.P.indexOf(p),
          teile = [],
          q = p.poly,
          // battens of 5 cm across the rafters, every 60 cm up the slope, where the boards are missing
          lang = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]),
          nL = Math.max(2, Math.ceil(lang / 0.6)),
          auf = (t, j) => [
            q[0][0] + (q[1][0] - q[0][0]) * t,
            (j ? q[3][1] : q[0][1]) + ((j ? q[2][1] : q[1][1]) - (j ? q[3][1] : q[0][1])) * t,
          ];
        let a = p.a0;
        for (const [f0, f1] of F) {
          const u = Math.max(p.a0, f0 <= r0 ? p.a0 : f0),
            v = Math.min(p.a1, f1 >= r1 ? p.a1 : f1);
          if (u > a + 1e-4) teile.push(Object.assign({}, p, { a0: a, a1: u }));
          if (deck) {
            teile.push(
              Object.assign({}, p, { a0: u, a1: v, m: 'wgsteg', glass: true, cast: false, bt: 'Lichtplatte' })
            );
            hell += (v - u) * lang;
          } else
            for (let j = 0; j <= nL; j++) {
              const t0 = Math.max(0, Math.min(1 - 0.05 / lang, j / nL - 0.025 / lang)),
                t1 = t0 + 0.05 / lang;
              teile.push(
                Object.assign({}, p, {
                  a0: u,
                  a1: v,
                  m: 'schal', // (with the boards: they open together)
                  bt: 'Dachlatte',
                  poly: [auf(t0, 0), auf(t1, 0), auf(t1, 1), auf(t0, 1)],
                })
              );
            }
          a = v;
        }
        if (p.a1 > a + 1e-4) teile.push(Object.assign({}, p, { a0: a, a1: p.a1 }));
        K.P.splice(i, 1, ...teile);
      }
      if (hell) {
        // the boards and the covering that are not bought (a saddle roof has a row for each of its faces)
        const Z = K.L.filter(
            e =>
              e.kat === 'Dach' &&
              e.m2 &&
              !e.einheit?.startsWith('Stück') &&
              e.einheit !== 'm' &&
              !e.bez.startsWith('First')
          ),
          je = hell / (B.R.kind === 'sattel' ? 2 : 1);
        for (const e of Z) e.m2 = Math.max(0.01, e.m2 - je);
        K.phase(5);
        K.fl('Dach', 'Lichtplatten (Polycarbonat, gewellt)', hell);
      }
    }

    // ---- the floor ----
    K.phase(7);
    const flaeche = (o.w - 0.04) * (o.d - 0.04);
    if (o.boden === 'beton') {
      K.teil('Bodenplatte');
      K.box('werk_estrich', -hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, -0.12, 0.014, 'x', { cast: false });
      K.fl('Boden', 'Betonplatte 12 cm auf Schotter', flaeche);
    } else {
      K.teil('Kiesboden');
      K.box('kies', -hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, -0.05, o.boden === 'kies' ? 0.012 : -0.025, 'x', {
        cast: false,
      });
      K.fl('Boden', 'Kies 8/16, 5 cm', flaeche);
      if (o.boden === 'platten') {
        K.teil('Gehwegplatte');
        K.box('platte', -hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, -0.025, 0.014, 'x', { cast: false });
        K.fl('Boden', 'Gehwegplatten 50 × 50 cm', flaeche);
      }
    }
    K.walk(-hw, hw, -hd, hd, 0.014);

    const zu = geschlossen(o);
    B.doors = doors;
    B.zf = 0.014;
    B.fakten = {
      geschlossen: zu === 4,
      innen: Math.round((o.w - 0.12) * (o.d - 0.12) * 100) / 100,
      raum:
        zu >= 3 ? Math.round(o.w * o.d * ((U(-hd) + U(hd)) / 2 + (B.R.kind === 'sattel' ? 0.25 : 0)) * 100) / 100 : 0,
      seiten: Object.fromEntries(Object.keys(SEITEN).map(k => [k, o[k]])),
      luft: luft(o, k => (oben(k, -1) + oben(k, 0) + oben(k, 1)) / 3, B.RF.sparren), // v51
    };
    const seite = {
      offen: 'offen',
      bretter: 'aus Brettern',
      platten: 'aus Holzplatten',
      fenster: 'mit Fensterband',
      tor: 'mit Schiebetor',
      durch: 'mit Durchgang',
    };
    B.phasen = {
      6: [
        'fassade',
        zu ? 'Wände' : 'Seiten',
        'Wände',
        'Schwelle, Stiele und Riegel zwischen die Pfosten stellen, dann außen schließen: ' +
          [
            ['vorn', o.sv],
            ['hinten', o.sh],
            ['links', o.sl],
            ['rechts', o.sr],
          ]
            .filter(([, a]) => a !== 'offen')
            .map(([n, a]) => n + ' ' + seite[a])
            .join(', ') +
          (dicht
            ? '. Oben zwischen den Sparren bis unter das Dach verbrettern, unten ein Blech in den Kies: So bleibt die Wärme drin.'
            : '. Unten 4 cm Luft lassen, damit das Holz trocken bleibt.'),
      ],
      7: [
        'boden',
        { kies: 'Kiesboden', platten: 'Plattenboden', beton: 'Betonboden' }[o.boden],
        'Boden',
        {
          kies: 'Den Boden 15 cm tief ausheben, Vlies auslegen und Kies 8/16 etwa 5 cm hoch einbauen und abrütteln.',
          platten:
            'Kies und Splitt abziehen, die Gehwegplatten knirsch verlegen und mit dem Gummihammer auf eine Höhe klopfen. Zum Tor hin 1 % Gefälle.',
          beton:
            'Schotter verdichten, Folie und Matte auslegen, 12 cm Beton einbauen und abziehen. Eine Woche feucht halten, dann erst schwere Maschinen darauf.',
        }[o.boden] + (o.regen ? ' Danach die Rinne an die Traufe hängen und in die Tonne leiten.' : ''),
      ],
    };
    if (!zu) delete B.phasen[6];
  }
  return { typen, dazu: { werkschuppen: dazu }, PRE, SEITEN, geschlossen, DURCHGANG, durchgang, luft };
})();
