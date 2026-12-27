// ===================== natur-film 3 (V48): which pictures the film of one's own workshop has (GGRUNDWERKREIN, pure) =====================
// Falko, 26.12.2026, 11:06: „Wie aufwendig ist es später solche Vorstellungs Videos zu erstellen je fertigen Garten Order Werkstatt …“ A minute: the hall in the
// morning, the board's way through it – of every place only the seconds in which one sees what happens –, all of it from above, the evening. What is shown at a
// place follows from the way that was chosen: the steps are those of „Vom Block zum Brett“ (fert/fert_block.js, fert/fert_hand.js).
//   GGRUNDWERKREIN.wahl(ids, wege, o)   ids: the steps there are, wege: the chosen ways, o: { fraese: a router stands there }
//                                       → [{ id, von: from which part of the step on, t: seconds, tempo, name, saetze: [[id, after s]], fern: so many metres the eye stays away }]
//   GGRUNDWERKREIN.kamera(art, G)       art: 'hof' | 'oben' | 'ende'; G: { m: [x, y] the hall's middle, weit: its longer side (m), az: from which side } in the
//                                       garden's drawing → u → { p, b, fov } there
// Run: node --test viz3/test/unit/natur_film_werk.test.mjs
export const GGRUNDWERKREIN = (() => {
  const { sin, cos, PI, max } = Math,
    mix = (a, b, k) => a + (b - a) * k,
    sanft = k => k * k * (3 - 2 * k);
  // place after place in the order of the board's way; of each the first step there is: [step, from, seconds, pace, sentences, only if, how far away the eye stays (m)]
  const ORTE = [
    [
      'Leimen',
      ['leim-1', 0.04, 4.5, 1, [['w-leim', 0.5]], null, 2.15],
      ['leimgeraet:walze', 0.12, 5, 1, [['w-leim', 0.6]], null, 2.8],
    ],
    [
      'Pressen',
      ['pressen', 0.12, 5.2, 1.4, [['w-balken', 0.5]], w => w.leimen === 'zwingen'],
      ['pressen', 0.12, 4.6, 1.4, []],
      ['leimgeraet:pressen', 0.1, 4.4, 1.2, []],
    ],
    ['V-Nut', ['vnut:nuten', 0.37, 5, 1, [['w-nut', 0.8]], null, 1.7]],
    ['Der Block', ['heben', 0.05, 5.4, 1.3, [['w-heben', 0.8]], null, 3.1], ['hubtisch:kippen', 0.1, 4.6, 1.2, []]],
    [
      'Sägen',
      [
        'scheibe-1',
        0.12,
        6.2,
        1,
        [
          ['w-saege', 0.5],
          ['w-schiebt', 2.4],
        ],
        null,
        3,
      ],
    ],
    ['Fräsen', ['fraese', 0, 7, 10, [['w-fraese', 0.8]]]],
    // V50: the routing place one works by hand: the bridge over the board, the frame round the groove
    ['Planfräsen', ['handfraes:planen', 0.32, 5.4, 1.2, [], null, 1.9]],
    [
      'Planschleifen',
      ['trommel-o', 0.1, 5, 1.2, [['w-trommel', 0.7]], (w, da) => da.has('saeumen')],
      ['trommel-o', 0.1, 4.6, 1.2, [['w-reihe', 0.7]]],
    ],
    ['Saftrille', ['rille', 0.1, 4.6, 1.6, [], null, 1.6], ['handfraes:rille', 0.24, 5, 1.2, [], null, 1.8]],
    [
      'Feinschliff',
      ['feld:bahnen', 0.12, 5.6, 1.2, [['w-feld', 0.8]]],
      ['feingang:bahnen', 0.1, 4.8, 1.2, [['w-hand', 0.6]]],
      ['g120', 0.1, 4.6, 1.4, [['w-hand', 0.6]]],
    ],
    [
      'Ölen',
      ['oelen', 0.05, 5.8, 1.2, [['w-oel', 0.8]]],
      ['leisten:rolle', 0.1, 5.4, 1, [['w-oel', 0.8]]],
      ['oelregal:rolle', 0.1, 5.4, 1, [['w-oel', 0.8]]],
    ],
    ['Fertig', ['fertig', 0.1, 4.4, 1, [['w-maserung', 0.8]]], ['packen:zu', 0.1, 4.4, 1, []]],
  ];
  function wahl(ids, wege = {}, o = {}) {
    const da = new Set(ids);
    if (o.fraese) da.add('fraese');
    return ORTE.map(([name, ...L]) => {
      const q = L.find(([id, , , , , nur]) => da.has(id) && (!nur || nur(wege, da)));
      return q && { id: q[0], von: q[1], t: q[2], tempo: q[3], name, saetze: q[4], fern: q[6] || 0 };
    }).filter(Boolean);
  }
  // where the eye is and what it looks at while u goes from 0 to 1 (x, y of the drawing, z above the yard)
  function kamera(art, G) {
    const [x, y] = G.m,
      w = max(8, G.weit),
      um = (az, r, h, z, fov) => ({
        p: [x + sin((az * PI) / 180) * r, y + cos((az * PI) / 180) * r, h],
        b: [x, y, z],
        fov,
      });
    if (art === 'oben')
      return u => {
        const el = (54 * PI) / 180,
          r = w * 1.2;
        return um(G.az + mix(-15, 15, u), r * cos(el), 0.4 + r * sin(el), 0.2, 46);
      };
    if (art === 'ende')
      return u => um(G.az + mix(5, -5, u), w * mix(0.98, 1.4, sanft(u)), mix(2, 6, sanft(u)), 1.4, 48);
    return u => um(G.az + mix(-5, 5, u), w * mix(1.35, 1, sanft(u)), mix(3.4, 2.1, u), 1.5, 48);
  }
  return { wahl, kamera, ORTE };
})();
