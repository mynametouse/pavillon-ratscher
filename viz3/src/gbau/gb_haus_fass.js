// ===================== natur-haeuser 6: the barrel sauna (HFASS, pure) =====================
// A lying barrel of larch staves held by nothing but its steel bands: cradles cut to its round carry it, both ends are set into a groove in the
// staves, the front one a little way in – that makes a small porch. Inside a bench along each side, the stove by the door, a round window at the
// far end that looks at the brook. Beside it a bucket to pour cold water over one's head. In the evening a line of light under the benches.
// Frame as in gb_bau.js: the barrel lies along y, its door looks to +y; o.w its outer diameter, o.d the length of the hot room; metres.
import { HKIT } from './gb_haus_kit.js';
import { HDEKO } from './gb_haus_deko.js';
export const HFASS = (() => {
  const { r2, r3, rnd, zit, TAU, RAD, bretter, stellen, frei, kurve } = HKIT;
  const DS = 0.042, // the staves
    VP = 0.78, // the porch
    UK = 0.17; // the barrel's lowest point over the ground
  const typ = H => ({
    id: 'fass-sauna',
    name: 'Fass-Sauna',
    gruppe: 'Sauna',
    kind: 'haus',
    ganz: true,
    text: 'Liegendes Fass aus Lärchenholz, von Stahlreifen gehalten: zwei Bänke, Holzofen, rundes Fenster, kleine Veranda und daneben ein Eimer mit kaltem Wasser.',
    def: H({
      w: 2.2,
      d: 2.4,
      h: 1.9,
      dach: 'fass',
      neig: 0,
      ueb: 0.1,
      deck: 'schindel',
      wand: 'deckel',
      farbe: 'natur',
      tuer: 'glas',
      fenster: 'eins',
      veranda: 0,
      fund: 'platten',
      regen: false,
      innen: 'fass',
      haut: 'schindel',
      dusche: 'mit',
    }),
    gr: [
      ['klein', 2.1, 1.9],
      ['mittel', 2.2, 2.4],
      ['groß', 2.4, 3.2],
    ],
    lim: { w: [2.05, 2.5], d: [1.8, 3.8], h: [1.9, 1.9] },
    fest: ['dach', 'first', 'neig', 'deck', 'wand', 'tuerpos', 'veranda', 'regen', 'fund', 'tuer', 'fenster'],
    wahl: [
      {
        k: 'haut',
        name: 'Dachhaut',
        def: 'schindel',
        opt: [
          { id: 'schindel', name: 'Schindeln', text: '' },
          { id: 'blech', name: 'Blech', text: '' },
        ],
      },
      {
        k: 'dusche',
        name: 'Schwalleimer',
        def: 'mit',
        opt: [
          { id: 'mit', name: 'mit', text: 'kaltes Wasser am Seil' },
          { id: 'ohne', name: 'ohne', text: '' },
        ],
      },
    ],
    passe(r) {
      r.deck = r.haut === 'blech' ? 'blech' : 'schindel';
      r.h = 1.9;
    },
  });
  function baue(K, T0, o) {
    const H = HKIT.von(K),
      D = HDEKO.von(K, H),
      R = o.w / 2,
      Ri = R - DS,
      hd = o.d / 2,
      y0 = -hd - 0.09,
      y1 = hd + VP,
      zA = UK + R, // the axis
      zF = r3(UK + DS + 0.21), // the floor
      eing = o.innen !== 'leer',
      halb = (z, r = Ri) => Math.sqrt(Math.max(0, r * r - (z - zA) ** 2)), // half the breadth at a height
      unten = x => zA - Math.sqrt(Math.max(0, Ri * Ri - x * x)),
      oben = x => zA + Math.sqrt(Math.max(0, Ri * Ri - x * x)),
      kreis = (r, y, n = 40, a0 = 0, a1 = 360) =>
        Array.from({ length: a1 - a0 >= 360 ? n : n + 1 }, (_, i) => {
          const a = (a0 + ((a1 - a0) * i) / n) * RAD;
          return [Math.cos(a) * r, y, zA + Math.sin(a) * r];
        }),
      radial =
        (n = 40, a0 = 0, a1 = 360) =>
        i => {
          const a = (a0 + ((a1 - a0) * i) / n) * RAD;
          return [Math.cos(a), 0, Math.sin(a)];
        };
    // ---------------- 1: slabs, cradles ----------------
    K.phase(1);
    K.teil('Platte');
    const yW = o.d + VP > 3.4 ? [y0 + 0.3, (y0 + y1) / 2, y1 - 0.34] : [y0 + 0.3, y1 - 0.34],
      bw = Math.sin(50 * RAD) * R;
    for (const y of yW)
      for (const s of [-1, 1])
        K.box('platte', s * bw * 0.62 - 0.2, s * bw * 0.62 + 0.2, y - 0.2, y + 0.2, -0.05, 0.035, 'x');
    K.fl('Fundament', 'Gehwegplatten im Kiesbett', 2 * yW.length, 'Stück');
    K.teil('Auflager');
    for (const y of yW)
      H.flaeche(
        'holz',
        (u, v) => {
          const x = -bw + 2 * bw * u;
          return [x, y - 0.045, v < 0.5 ? 0.035 : zA - Math.sqrt(R * R - x * x) + 0.002];
        },
        14,
        1,
        { dick: 0.09 }
      );
    K.fl('Tragwerk', 'Auflager, nach dem Fass gesägt', yW.length, 'Stück');
    // ---------------- 2 and 4: the staves, first the lower ones ----------------
    const nD = Math.round((TAU * R) / 0.103),
      daube = i => {
        const a = (TAU * (i + 0.5)) / nD - Math.PI / 2,
          r = R - DS / 2 + zit(i, 2) * 0.0008,
          b = (TAU * R) / nD - 0.0012;
        H.stab(
          'rahmenholz',
          [Math.cos(a) * r, y0 - rnd(i, 3) * 0.004, zA + Math.sin(a) * r],
          [Math.cos(a) * r, y1 + rnd(i, 4) * 0.004, zA + Math.sin(a) * r],
          [b, DS],
          { n: [Math.cos(a), 0, Math.sin(a)] }
        );
      };
    // (counted from the lowest point: the first and the last quarter lie below the axis)
    K.phase(2);
    K.teil('Daube', 'unten');
    for (let i = 0; i < nD; i++) if (i < nD * 0.27 || i >= nD * 0.73) daube(i);
    K.fl('Wände', 'Dauben Lärche 42 mm mit Nut und Feder', r2(TAU * R * (y1 - y0)));
    // ---------------- 3: both ends, set into the groove ----------------
    K.phase(3);
    const dW = 0.64,
      dH = 1.6,
      rf = Math.min(0.27, R * 0.25),
      FZ = zA + 0.16,
      q = rf + 0.1;
    let mE = 0;
    for (const [w, y] of [
      ['h', -hd],
      ['v', hd],
    ]) {
      K.teil('Stirnwand', w);
      for (const [a, b, i] of bretter(-Ri + 0.004, Ri - 0.004, 0.118, 0.001, w === 'h' ? 3 : 4)) {
        const m = (a + b) / 2,
          t = 0.044 - rnd(i, 5) * 0.001,
          c0 = Math.max(unten(a), unten(b)),
          c1 = Math.min(oben(a), oben(b)),
          stueck = (z0, z1) => {
            if (z1 - z0 < 0.03) return;
            // the round of the barrel in steps of a finger's breadth
            const X = [0, 0.25, 0.5, 0.75, 1].map(f => a + (b - a) * f),
              P = [
                ...X.map(x => [x, Math.max(unten(x), z0)]),
                ...X.reverse().map(x => [x, Math.min(oben(x), z1)]),
              ].filter((p, k, L) => {
                const v = L[(k + L.length - 1) % L.length];
                return Math.hypot(p[0] - v[0], p[1] - v[1]) > 0.002;
              });
            K.prism('fassV', 'y', y - t / 2, y + t / 2, P);
            // (its inner side: the same board, dimmed as everything indoors)
            if (eing)
              K.prism(
                'saunaholz',
                'y',
                w === 'h' ? y + t / 2 : y - t / 2 - 0.002,
                w === 'h' ? y + t / 2 + 0.002 : y - t / 2,
                P,
                { cast: false }
              );
            mE += (b - a) * (z1 - z0);
          };
        const L =
          w === 'v'
            ? m > -dW / 2 - 0.045 && m < dW / 2 + 0.045
              ? [[zF - 0.01, zF + dH + 0.045]]
              : []
            : m > -q && m < q
              ? [[FZ - q, FZ + q]]
              : [];
        if (c1 - c0 < 0.05) continue;
        for (const [u, v] of frei(Math.min(unten(a), unten(b)), Math.max(oben(a), oben(b)), L)) stueck(u, v);
      }
    }
    K.fl('Wände', 'Stirnwände 44 mm', r2(mE));
    // ---------------- 4: the staves above, the bands ----------------
    K.phase(4);
    K.teil('Daube', 'oben');
    for (let i = 0; i < nD; i++) if (!(i < nD * 0.27 || i >= nD * 0.73)) daube(i);
    K.teil('Reifen');
    const yB = [y0 + 0.13, ...stellen(-hd + 0.3, hd - 0.24, 0.95), y1 - 0.11];
    for (const y of yB) {
      H.leiste('stahl', kreis(R + 0.0025, y, 44), [0.034, 0.003], radial(44), { zu: true });
      // the lock that draws it tight, on the right just below the middle
      const a = -12 * RAD,
        c = [Math.cos(a) * (R + 0.018), y, zA + Math.sin(a) * (R + 0.018)];
      H.stange(
        'ofen',
        [c[0] + Math.sin(a) * 0.07, y, c[2] - Math.cos(a) * 0.07],
        [c[0] - Math.sin(a) * 0.07, y, c[2] + Math.cos(a) * 0.07],
        0.008,
        6
      );
      for (const s of [-1, 1])
        H.stab(
          'stahl',
          [c[0] - s * Math.sin(a) * 0.045, y - 0.02, c[2] + s * Math.cos(a) * 0.045],
          [c[0] - s * Math.sin(a) * 0.045, y + 0.02, c[2] + s * Math.cos(a) * 0.045],
          [0.026, 0.026]
        );
    }
    K.fl('Tragwerk', 'Spannreifen Edelstahl mit Schloss', yB.length, 'Stück');
    // ---------------- 5: the skin over the upper half ----------------
    K.phase(5);
    K.teil('Dachhaut');
    const mR = o.haut === 'blech' ? 'dach_blech' : 'dach_schindel',
      wD = 64;
    if (o.haut === 'blech')
      for (let i = 0; i < 4; i++) {
        const a = y0 - 0.05 + ((y1 - y0 + 0.13) * i) / 4,
          b = y0 - 0.05 + ((y1 - y0 + 0.13) * (i + 1)) / 4 + 0.03;
        H.flaeche(
          mR,
          (u, v) => {
            const w = (90 - wD + 2 * wD * (1 - u)) * RAD,
              r = R + 0.012 + i * 0.0015;
            return [Math.cos(w) * r, b + (a - b) * v, zA + Math.sin(w) * r];
          },
          22,
          1,
          { dick: 0.004, uv: (s, t) => [t, s] }
        );
      }
    else {
      // rows from both sides up to the top, each a little proud of the next
      const n = 8;
      for (const s of [-1, 1])
        for (let k = 0; k < n; k++)
          H.flaeche(
            mR,
            (u, v) => {
              const w = (90 - s * (wD - ((k + v * 1.12) * wD) / n)) * RAD,
                r = R + 0.009 + (1 - v) * 0.009;
              return [
                Math.cos(w) * r,
                s > 0 ? y0 - 0.04 + (y1 - y0 + 0.1) * u : y1 + 0.06 - (y1 - y0 + 0.1) * u,
                zA + Math.sin(w) * r,
              ];
            },
            1,
            1,
            { dick: 0.006, uv: (a, b) => [a, b + k * 0.14] }
          );
      H.flaeche(
        mR,
        (u, v) => {
          const w = (84 + 12 * (1 - u)) * RAD;
          return [Math.cos(w) * (R + 0.021), y1 + 0.062 - (y1 - y0 + 0.104) * v, zA + Math.sin(w) * (R + 0.021)];
        },
        6,
        1,
        { dick: 0.006, uv: (a, b) => [b, a] }
      );
    }
    K.teil('Randleiste');
    for (const s of [-1, 1]) {
      const w = (90 - s * (wD + 0.6)) * RAD;
      H.stab(
        'trim',
        [Math.cos(w) * (R + 0.014), y0 - 0.045, zA + Math.sin(w) * (R + 0.014)],
        [Math.cos(w) * (R + 0.014), y1 + 0.065, zA + Math.sin(w) * (R + 0.014)],
        [0.04, 0.022],
        { n: [Math.cos(w), 0, Math.sin(w)] }
      );
    }
    for (const y of [y0 - 0.05, y1 + 0.07])
      H.leiste(
        'trim',
        kreis(R + 0.004, y, 30, 90 - wD - 1, 90 + wD + 1),
        [0.02, 0.05],
        radial(30, 90 - wD - 1, 90 + wD + 1)
      );
    K.fl('Dach', o.haut === 'blech' ? 'Blech, rund gebogen' : 'Bitumenschindeln', r2(2 * wD * RAD * R * (y1 - y0)));
    // ---------------- 6: door, round window ----------------
    K.phase(6);
    K.teil('Fensterrahmen');
    {
      const n = 32,
        kr = (r, y) =>
          Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r, y, FZ + Math.sin((i / n) * TAU) * r]),
        nach = i => [Math.cos((i / n) * TAU), 0, Math.sin((i / n) * TAU)];
      H.lochwand(
        'trim',
        -q - 0.02,
        q + 0.02,
        FZ - q - 0.02,
        FZ + q + 0.02,
        { x: 0, z: FZ, r: rf },
        (x, z) => [x, -hd - 0.03, z],
        [0, -1, 0]
      );
      H.lochwand(
        'saunaholz',
        -q - 0.02,
        q + 0.02,
        FZ - q - 0.02,
        FZ + q + 0.02,
        { x: 0, z: FZ, r: rf },
        (x, z) => [x, -hd + 0.03, z],
        [0, 1, 0]
      );
      H.leiste('trim', kr(rf + 0.012, -hd - 0.012), [0.075, 0.035], nach, { zu: true });
      K.teil('Fensterscheibe');
      H.tafel(
        'glas',
        kr(rf, 0).map(p => [p[0], p[2] - FZ]),
        { o: [0, -hd, FZ], eu: [1, 0, 0], ev: [0, 0, 1] },
        0.008,
        { mitte: [0, 0], x: { glass: true } }
      );
    }
    K.fl('Türen und Fenster', `Rundfenster Ø ${Math.round(rf * 200)} cm, Isolierglas`, 1, 'Stück');
    K.teil('Türrahmen');
    for (const [a, b, z0, z1] of [
      [-dW / 2 - 0.05, -dW / 2, zF, zF + dH + 0.05],
      [dW / 2, dW / 2 + 0.05, zF, zF + dH + 0.05],
      [-dW / 2, dW / 2, zF + dH, zF + dH + 0.05],
    ])
      K.box('trim', a, b, hd - 0.045, hd + 0.045, z0, z1, null, { cast: false });
    K.fl('Türen und Fenster', `Saunatür Glas ${Math.round(dW * 100)} × ${Math.round(dH * 100)} cm`, 1, 'Stück');
    const doors = [
      {
        key: 'a',
        x: -dW / 2,
        y: hd + 0.02,
        dir: 1,
        w: dW,
        z0: zF + 0.012,
        z1: zF + dH - 0.004,
        sign: 1,
        glass: true,
        out: true,
        kg: 24,
        teile: blatt(dW, dH - 0.016),
      },
    ];
    // ---------------- 7: floors, porch, step, the bucket ----------------
    K.phase(7);
    K.teil('Laufrost');
    const fb = halb(zF) - 0.02;
    for (const y of stellen(-hd + 0.12, hd + VP - 0.12, 0.6))
      K.prism('holz', 'y', y - 0.025, y + 0.025, [
        [-fb + 0.1, unten(-fb + 0.1) + 0.001],
        [-0.2, unten(0.2)],
        [0.2, unten(0.2)],
        [fb - 0.1, unten(fb - 0.1) + 0.001],
        [fb - 0.02, zF - 0.026],
        [-fb + 0.02, zF - 0.026],
      ]);
    for (const [p, r, i] of bretter(-fb, fb, 0.1, 0.012, 9))
      for (const [a, b] of [
        [-hd + 0.03, hd - 0.03],
        [hd + 0.03, y1 - 0.03],
      ])
        K.box(a < 0 ? 'saunaholz' : 'boden', p, r, a, b, zF - 0.026, zF - rnd(i, 6) * 0.001, 'y');
    K.walk(-fb, fb, -hd + 0.02, y1 - 0.02, zF);
    K.fl('Boden', 'Terrassendielen Lärche als Laufrost', r2(2 * fb * (y1 + hd)));
    K.teil('Verandabank');
    // two small seats left and right of the door
    const zB = zF + 0.42;
    for (const s of [-1, 1]) {
      for (const [p, r, i] of bretter(0.42, halb(zB) - 0.03, 0.085, 0.014, 12))
        K.box('boden', s > 0 ? p : -r, s > 0 ? r : -p, hd + 0.06, y1 - 0.05, zB - 0.026, zB - rnd(i, 7) * 0.001, 'y');
      for (const y of [hd + 0.12, y1 - 0.12])
        K.prism(
          'holz',
          'y',
          y - 0.02,
          y + 0.02,
          s > 0
            ? [
                [0.45, zF],
                [halb(zF + 0.06) - 0.02, zF + 0.06],
                [halb(zB - 0.03) - 0.02, zB - 0.03],
                [0.45, zB - 0.03],
              ]
            : [
                [-0.45, zB - 0.03],
                [-halb(zB - 0.03) + 0.02, zB - 0.03],
                [-halb(zF + 0.06) + 0.02, zF + 0.06],
                [-0.45, zF],
              ]
        );
      K.col(s > 0 ? 0.42 : -R, s > 0 ? R : -0.42, hd, y1, 0, zA + 0.6);
    }
    K.fl('Veranda', 'Sitzbretter', r2(1 * VP));
    K.teil('Trittstein');
    H.tafel(
      'gel_stein1',
      Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * TAU,
          p = v => Math.sign(v) * Math.abs(v) ** 0.62;
        return [
          p(Math.cos(a)) * 0.46 * (1 + zit(i, 1) * 0.07),
          y1 + 0.27 + p(Math.sin(a)) * 0.22 * (1 + zit(i, 2) * 0.07),
        ];
      }),
      { o: [0, 0, -0.05], eu: [1, 0, 0], ev: [0, 1, 0] },
      0.25,
      { mitte: [0, y1 + 0.27] }
    );
    K.walk(-0.44, 0.44, y1 - 0.03, y1 + 0.48, 0.2);
    K.fl('Fundament', 'Trittstein', 1, 'Stück');
    const sx = R + 0.72,
      sy = hd + 0.12;
    if (o.dusche === 'mit') {
      K.teil('Schwalldusche');
      H.schlauch(
        'rundholz',
        [
          [sx + 0.32, sy, -0.1],
          [sx + 0.33, sy, 1.2],
          [sx + 0.31, sy, 2.42],
        ],
        0.055,
        { seg: 10 }
      );
      H.schlauch(
        'rundholz',
        [
          [sx + 0.36, sy, 2.3],
          [sx, sy, 2.34],
          [sx - 0.12, sy, 2.33],
        ],
        0.042,
        { seg: 9 }
      );
      H.schlauch(
        'rundholz',
        [
          [sx + 0.32, sy, 1.86],
          [sx + 0.05, sy, 2.31],
        ],
        0.028,
        { seg: 8 }
      );
      for (const [p, r, i] of bretter(sx - 0.42, sx + 0.24, 0.085, 0.016, 15))
        K.box('boden', p, r, sy - 0.36, sy + 0.36, 0.045, 0.072 - rnd(i, 8) * 0.001, 'y');
      for (const y of [sy - 0.28, sy + 0.28]) K.box('holz', sx - 0.42, sx + 0.24, y - 0.03, y + 0.03, 0, 0.045, 'x');
      // a bucket of staves on two pins, it tips when the cord is pulled
      const zk = 1.94;
      for (let i = 0; i < 14; i++) {
        const a = ((i + 0.5) / 14) * TAU;
        H.stab(
          'rahmenholz',
          [sx - 0.08 + Math.cos(a) * 0.125, sy + Math.sin(a) * 0.125, zk],
          [sx - 0.08 + Math.cos(a) * 0.15, sy + Math.sin(a) * 0.15, zk + 0.27],
          [0.062, 0.016],
          { n: [Math.cos(a), Math.sin(a), 0] }
        );
      }
      H.scheibe('wasser', [sx - 0.08, sy, zk + 0.23], 0.136, { seg: 18 });
      H.scheibe('rahmenholz', [sx - 0.08, sy, zk + 0.012], 0.12, { seg: 18, unten: true });
      for (const [z, r] of [
        [zk + 0.05, 0.1375],
        [zk + 0.21, 0.1525],
      ])
        H.leiste(
          'stahl',
          Array.from({ length: 20 }, (_, i) => [
            sx - 0.08 + Math.cos((i / 20) * TAU) * r,
            sy + Math.sin((i / 20) * TAU) * r,
            z,
          ]),
          [0.003, 0.02],
          [0, 0, 1],
          { zu: true }
        );
      for (const s of [-1, 1])
        H.stab('ofen', [sx - 0.08, sy + s * 0.16, zk + 0.17], [sx - 0.08, sy + s * 0.16, 2.32], [0.014, 0.006], {
          n: [0, 1, 0],
        });
      H.schlauch(
        'seil',
        kurve(
          [
            [sx - 0.21, sy, zk + 0.03],
            [sx - 0.25, sy, zk - 0.3],
            [sx - 0.24, sy, zk - 0.86],
          ],
          0.12
        ),
        0.007,
        { seg: 5 }
      );
      H.dreh(
        'rundholz',
        [sx - 0.24, sy, zk - 0.94],
        [
          [0.001, 0],
          [0.017, 0.006],
          [0.02, 0.05],
          [0.012, 0.09],
          [0.001, 0.094],
        ],
        { seg: 9 }
      );
      K.col(sx + 0.26, sx + 0.38, sy - 0.07, sy + 0.07, 0, 2.4);
      K.walk(sx - 0.42, sx + 0.24, sy - 0.36, sy + 0.36, 0.072);
      K.fl('Ausstattung', 'Schwalleimer am Pfosten mit Rost', 1, 'Satz');
      K.L[K.L.length - 1].ph = 8;
    }
    // ---------------- 8: benches, stove, light ----------------
    const eingebaut = [],
      fest = [];
    let O = null;
    if (eing) O = wohnlich();
    function wohnlich() {
      K.phase(8);
      const zS = zF + 0.45, // the seats
        bi = 0.36, // their front edge
        be = halb(zS) - 0.012,
        yO = hd - 0.36, // the stove
        xO = 0.47,
        yb0 = -hd + 0.03,
        enden = { l: hd - 0.05, r: hd - 0.7 };
      // the staves from inside: dimmed as indoors
      K.teil('Innenseite');
      H.flaeche(
        'saunaholz',
        (u, v) => {
          const a = u * TAU;
          return [Math.cos(a) * (Ri - 0.002), hd - 0.022 - (2 * hd - 0.044) * v, zA + Math.sin(a) * (Ri - 0.002)];
        },
        44,
        1,
        { ring: true, um: true, uv: (s, t) => [t, s] }
      );
      for (const s of [-1, 1]) {
        const ye = s < 0 ? enden.l : enden.r,
          sp = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
        K.teil('Saunabank', s < 0 ? 'links' : 'rechts');
        for (const [p, r, i] of bretter(bi, be, 0.092, 0.016, 20 + s, 0.05))
          K.box('saunaholz', ...sp(p, r), yb0, ye, zS - 0.028, zS - rnd(i, 9) * 0.001, 'y');
        K.box('saunaholz', ...sp(bi, bi + 0.028), yb0, ye, zS - 0.1, zS - 0.028, 'y');
        for (const y of stellen(yb0 + 0.12, ye - 0.12, 0.8))
          K.prism(
            'saunaholz',
            'y',
            y - 0.018,
            y + 0.018,
            s > 0
              ? [
                  [bi + 0.03, zF],
                  [halb(zF + 0.05) - 0.015, zF + 0.05],
                  [be - 0.02, zS - 0.03],
                  [bi + 0.03, zS - 0.03],
                ]
              : [
                  [-bi - 0.03, zS - 0.03],
                  [-be + 0.02, zS - 0.03],
                  [-halb(zF + 0.05) + 0.015, zF + 0.05],
                  [-bi - 0.03, zF],
                ]
          );
        // lathes behind the back follow the round
        for (const w of [2, 13, 24]) {
          const a = w * RAD,
            r = Ri - 0.035;
          H.stab(
            'saunaholz',
            [s * Math.cos(a) * r, yb0, zA + Math.sin(a) * r],
            [s * Math.cos(a) * r, ye, zA + Math.sin(a) * r],
            [0.078, 0.022],
            { n: [s * Math.cos(a), 0, Math.sin(a)] }
          );
        }
        // a line of light under the front edge
        K.teil('Lichtleiste');
        K.box('leucht', ...sp(bi + 0.032, bi + 0.044), yb0 + 0.06, ye - 0.06, zS - 0.052, zS - 0.04, null, {
          cast: false,
        });
        for (const y of stellen(yb0 + 0.35, ye - 0.35, 0.7)) D.lampe([s * (bi - 0.02), y, zS - 0.13], 0.24, 2.4);
        K.col(...(s > 0 ? [bi, R] : [-R, -bi]), -hd, ye, 0, zA + 0.7);
        fest.push([r2(s > 0 ? bi : -Ri), r2(s > 0 ? Ri : -bi), r2(yb0), r2(ye), 0, 0.46]);
        eingebaut.push({
          art: 'sitzen',
          x: r2(s * 0.62),
          y: r2(s < 0 ? 0.25 : (yb0 + ye) / 2),
          z: 0.45,
          label: 'Auf die Bank setzen',
          d: null,
          i: -1,
          k: s < 0 ? 2 : 3,
          fest: s < 0 ? 'links' : 'rechts',
          eye: 1.2,
          yaw: s < 0 ? 90 : 270,
          zu: [0, r2(s < 0 ? 0.25 : (yb0 + ye) / 2)],
        });
      }
      eingebaut.push({
        art: 'liegen',
        x: -0.62,
        y: r2(-hd * 0.15),
        z: 0.47,
        label: 'Auf der Bank ausstrecken',
        d: null,
        i: -1,
        k: 4,
        fest: 'liege',
        eye: 0.72,
        yaw: 0,
        zu: [0, r2(-hd * 0.15)],
      });
      K.fl('Ausstattung', 'Saunabänke Espe', r2(2 * (be - bi) * o.d), 'm²');
      K.L[K.L.length - 1].kat = 'Sauna';
      // ---- the stove: a round body, a cage of stones on it, its pipe through the staves, a rail round it ----
      K.teil('Ofenplatte');
      K.box('platte', xO - 0.24, halb(zF) - 0.03, yO - 0.28, hd - 0.04, zF, zF + 0.02, 'x', { cast: false });
      K.teil('Hitzeschutz');
      H.flaeche(
        'zink',
        (u, v) => {
          const a = (-34 + 74 * u) * RAD,
            r = Ri - 0.05;
          return [Math.cos(a) * r, hd - 0.05 - 0.64 * v, zA + Math.sin(a) * r];
        },
        10,
        1,
        { um: false, dick: 0.002 }
      );
      K.box('zink', xO - 0.26, xO + 0.3, hd - 0.05, hd - 0.047, zF + 0.05, zF + 1.1, null, { cast: false });
      K.teil('Saunaofen');
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.5;
        K.box(
          'ofen',
          xO + Math.cos(a) * 0.12 - 0.012,
          xO + Math.cos(a) * 0.12 + 0.012,
          yO + Math.sin(a) * 0.12 - 0.012,
          yO + Math.sin(a) * 0.12 + 0.012,
          zF + 0.02,
          zF + 0.12,
          'z'
        );
      }
      H.dreh(
        'ofen',
        [xO, yO, zF + 0.1],
        [
          [0.001, 0],
          [0.155, 0],
          [0.165, 0.012],
          [0.165, 0.42],
          [0.18, 0.43],
          [0.18, 0.45],
          [0.001, 0.452],
        ],
        { seg: 24 }
      );
      D.bei([xO, yO, zF + 0.1], 180, () => {
        D.holz('ofen', -0.105, 0.105, 0.14, 0.178, 0.12, 0.36, 'z');
        D.holz('glut', -0.075, 0.075, 0.178, 0.181, 0.16, 0.32, 'z');
        D.holz('stahl', 0.082, 0.094, 0.178, 0.205, 0.2, 0.29, 'z');
        D.holz('ofen', -0.08, 0.08, 0.14, 0.172, 0.04, 0.09, 'x');
      });
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * TAU;
        H.stange(
          'ofen',
          [xO + Math.cos(a) * 0.172, yO + Math.sin(a) * 0.172, zF + 0.55],
          [xO + Math.cos(a) * 0.182, yO + Math.sin(a) * 0.182, zF + 0.76],
          0.0045,
          5
        );
      }
      for (const z of [0.62, 0.76])
        H.leiste(
          'ofen',
          Array.from({ length: 24 }, (_, i) => [
            xO + Math.cos((i / 24) * TAU) * 0.18,
            yO + Math.sin((i / 24) * TAU) * 0.18,
            zF + z,
          ]),
          [0.004, 0.02],
          [0, 0, 1],
          { zu: true }
        );
      for (let i = 0; i < 26; i++) {
        const e = Math.floor(i / 9),
          a = i * 2.4,
          r = i % 9 === 0 ? 0 : i % 9 < 4 ? 0.07 : 0.125;
        if (e === 2 && i % 9 > 5) continue;
        K.ball(
          i % 2 ? 'gel_stein2' : 'ofenstein',
          [xO + Math.cos(a) * r, yO + Math.sin(a) * r, zF + 0.595 + e * 0.07 + rnd(i, 1) * 0.012],
          0.042 + rnd(i, 2) * 0.012,
          0.8,
          1,
          { knorrig: i + 3, s: [1.1, 0.95], rot: i }
        );
      }
      K.teil('Ofenrohr');
      const xr = xO + 0.02,
        yr = yO + 0.09,
        zd = zA + Math.sqrt(R * R - xr * xr) + 0.02,
        zm = zd + 0.62;
      K.pipe('ofen', 'z', [xr, yr, (zF + 0.55 + zm) / 2], zm - zF - 0.55, 0.055, { seg: 14 });
      // the collar of sheet metal, bent to the round of the skin
      H.flaeche(
        'zink',
        (u, v) => {
          const a = u * TAU,
            rk = 0.17 - 0.108 * v,
            x = xr + Math.cos(a) * rk,
            z = zA + Math.sqrt(R * R - x * x) + 0.022;
          return [x, yr + Math.sin(a) * rk, z + (zd + 0.13 - z) * v ** 1.6];
        },
        20,
        4,
        { ring: true }
      );
      H.dreh(
        'ofen',
        [xr, yr, zm + 0.07],
        [
          [0.0, 0],
          [0.13, 0],
          [0.12, 0.012],
          [0.012, 0.075],
          [0.001, 0.08],
        ],
        { seg: 16 }
      );
      for (let k = 0; k < 3; k++)
        H.stab(
          'stahl',
          [xr + Math.cos(k * 2.1) * 0.055, yr + Math.sin(k * 2.1) * 0.055, zm - 0.03],
          [xr + Math.cos(k * 2.1) * 0.055, yr + Math.sin(k * 2.1) * 0.055, zm + 0.08],
          [0.012, 0.004],
          { n: [Math.cos(k * 2.1), Math.sin(k * 2.1), 0] }
        );
      K.teil('Ofengitter');
      for (const z of [0.3, 0.52, 0.74]) {
        K.box('saunaholz', xO - 0.27, xO - 0.246, yO - 0.3, hd - 0.06, zF + z, zF + z + 0.045, 'y');
        K.box('saunaholz', xO - 0.27, 0.86, yO - 0.324, yO - 0.3, zF + z, zF + z + 0.045, 'x');
      }
      for (const [x, y] of [
        [xO - 0.258, yO - 0.312],
        [xO - 0.258, hd - 0.09],
      ])
        K.box('saunaholz', x - 0.018, x + 0.018, y - 0.018, y + 0.018, zF, zF + 0.8, 'z');
      K.col(xO - 0.26, R, yO - 0.32, hd, 0, zA + 0.7);
      fest.push([r2(xO - 0.27), r2(Ri), r2(yO - 0.324), r2(hd - 0.05), 0, 0.9]);
      K.fl('Sauna', 'Saunaofen für Holz, 40 kg Steine, Rohr, Gitter', 1, 'Satz');
      const flue = [r2(xr), r2(yr), r2(zm + 0.03 - zF)];
      eingebaut.push(
        {
          art: 'ofen',
          x: 0.1,
          y: r2(yO - 0.3),
          z: 0.35,
          label: 'Saunaofen',
          d: null,
          i: -1,
          k: 0,
          fest: 'ofen',
          sauna: true,
          flue,
          ofen: [xO, r2(yO)],
        },
        {
          art: 'aufguss',
          x: r2(xO - 0.2),
          y: r2(yO - 0.2),
          z: 0.75,
          label: 'Aufguss',
          d: null,
          i: -1,
          k: 1,
          fest: 'aufguss',
          r: 1.8,
          ofen: [xO, r2(yO)],
        }
      );
      // ---- towels, head rests, twigs of birch, a clock for the heat, a lamp behind laths ----
      D.bei([-0.66, yb0 + 0.2, zS], 0, () => {
        D.kasten('bunt', 'birke', -0.17, 0.17, -0.13, 0.13, 0, 0.012);
        for (let i = 0; i < 5; i++)
          D.kasten(
            'bunt',
            'birke',
            -0.17,
            0.17,
            -0.13 + i * 0.055,
            -0.09 + i * 0.055,
            0.012 + (4 - i) * 0.022,
            0.03 + (4 - i) * 0.022
          );
      });
      D.gefaltet([-0.64, hd * 0.55, zS], 0.4, 0.32, 'streifen', 90);
      D.mach('bunt', 'creme', Q =>
        H.flaeche(
          null,
          (u, v) => [-0.93 + 0.55 * u, -hd * 0.42 + 0.5 * v, zS + 0.006 + 0.002 * Math.sin(u * 14 + v * 9)],
          6,
          5,
          { S: Q, dick: 0.005 }
        )
      );
      if (o.d > 2.1) D.gefaltet([0.66, -hd + 0.36, zS], 0.4, 0.3, 'karo', 88);
      D.rund(
        'bunt',
        'birke',
        [0.68, -hd + 0.95 > enden.r - 0.2 ? enden.r - 0.2 : -hd + 0.95, zS],
        [
          [0.001, 0.002],
          [0.1, 0.002],
          [0.115, 0.13],
          [0.108, 0.13],
          [0.095, 0.02],
          [0.001, 0.016],
        ],
        16
      );
      D.fertig('Saunatücher');
      D.uhr([-rf - 0.27, -hd + 0.024, zA + 0.42], 0.075);
      D.bund([-halb(zA + 0.62) * 0.72, hd - 0.12, zA + 0.72], 'minze', 0.3, 2);
      D.bei([rf + 0.3, -hd + 0.024, zA + 0.34], 0, () => {
        D.kasten('leucht', 'papier', -0.045, 0.045, 0.004, 0.05, -0.09, 0.09);
        for (let i = 0; i < 5; i++)
          D.kasten('bunt', 'birke', -0.07, 0.07, 0.06, 0.07, -0.11 + i * 0.05, -0.085 + i * 0.05);
        for (const s of [-1, 1])
          D.kasten(
            'bunt',
            'birke',
            Math.min(s * 0.07, s * 0.055),
            Math.max(s * 0.07, s * 0.055),
            0.0,
            0.06,
            -0.12,
            0.12
          );
        D.lampe([0, 0.12, 0], 0.75, 3.2);
      });
      D.fertig('Saunaschmuck');
      eingebaut.push({
        art: 'licht',
        x: 0.3,
        y: r2(-hd + 0.3),
        z: 1.35,
        label: 'Licht',
        d: null,
        i: -1,
        k: 7,
        fest: 'licht',
        farbe: 0xffb060,
        weite: 3.6,
        staerke: 0.5,
        selbst: true,
        schalter: [-0.44, r2(hd - 0.05), 1.12],
      });
      // ---- the porch: robe and lantern, slippers, a string of lights round its mouth; wood under the round of the barrel ----
      // (v25-sinn: robe and slippers beside the door – it opens outwards, into them)
      D.haken([0.7, hd + 0.024, zF + 1.42], ['mantel', 'schal'], 0, 0.19);
      D.bei([-0.62, hd + 0.024, zF + 1.28], 0, () => D.bild([0, 0, 0], 0.26, 0.2, 'tafel', 'kiefer'));
      D.laterne([-0.62, y1 - 0.2, zB], 'eisen', 0.95, 14);
      D.gefaltet([0.62, hd + 0.4, zB], 0.32, 0.24, 'streifen', 90, 2);
      for (const s of [-1, 1])
        D.bei([0.62 + s * 0.06, hd + 0.42, zF], s * 6, () => {
          D.kasten('bunt', 'grauwolle', -0.042, 0.042, -0.13, 0.13, 0, 0.014);
          D.mach('bunt', 'taube', Q =>
            H.flaeche(
              null,
              (u, v) => {
                const a = u * Math.PI;
                return [Math.cos(a) * 0.045, 0.0 + 0.12 * v, 0.014 + Math.sin(a) * (0.05 - 0.025 * v)];
              },
              8,
              3,
              { S: Q, dick: 0.006, um: true }
            )
          );
        });
      D.lichterkette(kreis(Ri - 0.035, y1 - 0.06, 22, -28, 208), {
        je: 0.24,
        k: 0.3,
        durchhang: 0.02,
        kabel: 'kaffee',
      });
      const xw = -halb(0.42, R) - 0.02;
      D.bei([xw, -0.05, 0], 90, () => {
        for (const y of [0.05, 0.27]) D.kasten('bunt', 'holzgrau', -0.72, 0.72, y - 0.03, y + 0.03, 0.02, 0.07);
        for (const s of [-1, 1]) D.kasten('bunt', 'holzgrau', s * 0.72 - 0.02, s * 0.72 + 0.02, 0.24, 0.3, 0.02, 0.62);
        D.stapel(-0.69, 0.69, 0.0, 0.31, 0.07, 0.58, 4);
      });
      K.col(xw - 0.34, xw, -0.78, 0.68, 0, 0.6);
      D.topfpflanze([-0.62, y1 + 0.26, 0], 0.44, 'farn', 9, 'ton');
      D.fertig('Verandaschmuck', { aussen: true });
      K.fl('Ausstattung', 'Tücher, Kübel, Lampen, Kleines', 1, 'Satz');
      return { x: xO, y: yO, flue: [xr, yr, zm + 0.03] };
    }
    // ---------------- colliders: the ends (the sides are the benches') ----------------
    const zo = zA + R;
    K.col(-R, R, y0, -hd + 0.03, 0, zo);
    K.col(-R, -dW / 2 - 0.01, hd - 0.03, hd + 0.03, 0, zo);
    K.col(dW / 2 + 0.01, R, hd - 0.03, hd + 0.03, 0, zo);
    if (!eing) for (const s of [-1, 1]) K.col(s > 0 ? R - 0.45 : -R, s > 0 ? R : -R + 0.45, -hd, hd, 0, zo);
    const Rm = HKIT.raum(T0, o, {
        hw: r2(halb(zF + 0.5) - 0.02),
        hd: r2(hd - 0.03),
        zf: zF,
        zh: 1.9,
        tuer: { a0: -dW / 2, a1: dW / 2, lw: dW },
        fenster: [],
        ofen: null,
        regal: eing ? [{ r: [-Ri, -0.36, -hd, hd], z: 0.45, wand: 'l' }] : [],
        fest,
        eingebaut,
      }),
      innen = HKIT.einrichten(
        K,
        o,
        Rm,
        eing ? [{ d: 'saunakuebel', x: -0.62, y: r2(hd - 0.3), az: 90, z: 0.45 }] : [],
        id => HKIT.DINGE.finde(id)
      ),
      first = zA + R + 0.03;
    return {
      typ: T0.id,
      o,
      parts: K.P,
      cols: K.C,
      walks: K.W,
      doors,
      foot: {
        hx: R,
        hy: hd,
        ver: VP,
        roof: [-R - 0.02, R + 0.02, y0 - 0.06, y1 + 0.08],
        door: [-dW / 2, dW / 2],
        bare: true,
        bareL: [[-bw - 0.1, bw + 0.1, y0, y1]],
        bareX: 0,
        drape: false,
        klasse: 0,
        straeucher: null,
      },
      facts: {
        name: T0.name,
        kind: 'haus',
        grund: r2(o.w * (o.d + VP)),
        innen: r2(2 * halb(zF + 0.5) * o.d),
        raum: r2(Math.PI * Ri * Ri * o.d),
        wand: r2(zA),
        wandMittel: r2(zA + 0.4),
        first: r2(first),
        dach: r2(2 * wD * RAD * R * (y1 - y0)),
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
        vor: 1.6,
      },
      list: K.L,
      extra: { flue: O ? O.flue : null },
      innen,
      licht: D.licht,
      lichtRaum: { tonne: [0, zA, Ri + 0.001, -hd + 0.018, hd - 0.018] },
      phasen: phasen({ nD, nB: yB.length, nW: yW.length }, o, eing),
      bau: bauweise({ nD, nB: yB.length, nW: yW.length }, o, eing, { R, y0, y1 }),
      rat: () => [
        [
          'tipp',
          'fass',
          `${nD} Dauben, ${yB.length} Reifen: Das Fass wird in zwei bis drei Jahren immer wieder nachgespannt.`,
          'Trocknet das Holz im Sommer, öffnen sich feine Fugen; nach einer Stunde Saunieren sind sie wieder zu. Die Schlösser der Reifen jedes Frühjahr eine Umdrehung anziehen. Am schönsten steht es quer zum Bach, mit dem runden Fenster zum Wasser.',
        ],
        [
          'hint',
          'fass-wasser',
          'Kein Wasser aus der Sauna in den Bach leiten, auch kein sauberes mit Duftöl.',
          'Der Schwalleimer füllt sich aus der Regentonne; was abläuft, versickert unter dem Rost. Am Ufer braucht ein Bau Abstand: Im Gewässerrandstreifen (meist 5 bis 10 m) vorher bei der Wasserbehörde nachfragen.',
        ],
      ],
    };
  }
  // the leaf: one pane in a slender frame of wood, a grip of round wood
  function blatt(w, h) {
    const P = [],
      box = (m, x0, x1, d0, d1, z0, z1, g) => P.push({ t: 'box', m, a: [x0, x1, d0, d1, z0, z1], g: g || null });
    for (const [x0, x1, z0, z1] of [
      [0.003, 0.055, 0, h],
      [w - 0.055, w - 0.003, 0, h],
      [0.055, w - 0.055, 0, 0.09],
      [0.055, w - 0.055, h - 0.06, h],
    ])
      box('tuerholz', x0, x1, -0.016, 0.02, z0, z1, x1 - x0 > 0.1 ? 'x' : 'z');
    box('glas', 0.05, w - 0.05, -0.002, 0.004, 0.085, h - 0.055);
    for (const z of [0.18, h - 0.2]) P.push({ t: 'pipe', m: 'ofen', ax: 'z', c: [0, 0.022, z], len: 0.09, r: 0.011 });
    for (const s of [1, -1]) {
      P.push({
        t: 'stab',
        m: 'rundholz',
        von: [w - 0.03, s > 0 ? 0.055 : -0.05, 0.72],
        bis: [w - 0.03, s > 0 ? 0.055 : -0.05, 1.06],
        q: [0.03, 0.03],
        rund: 9,
      });
      for (const z of [0.76, 1.02])
        P.push({ t: 'pipe', m: 'ofen', ax: 'y', c: [w - 0.03, s > 0 ? 0.034 : -0.03, z], len: 0.036, r: 0.006 });
    }
    return P;
  }
  const phasen = (q, o, eing) => ({
    1: [
      'fundament',
      'Platten und Auflager',
      'Auflager',
      `Unter jedes der ${q.nW} Auflager zwei Platten in ein Kiesbett legen, alle auf eine Höhe. Die Rundung der Auflager wird nach einer Schablone gesägt, Dachpappe dazwischen hält die Nässe ab.`,
    ],
    2: [
      'dauben',
      'Untere Dauben',
      'Dauben',
      `Die erste Daube genau in die Mitte legen, dann abwechselnd links und rechts weiter, Nut in Feder. So wächst eine Schale. ${q.nD} Dauben hat das ganze Fass.`,
    ],
    3: [
      'stirn',
      'Beide Stirnwände',
      'Stirnwände',
      'Die runden Wände werden liegend zusammengesetzt und stehend in die Nut der Dauben gestellt. Die vordere sitzt ein Stück zurück, davor bleibt eine kleine Veranda.',
    ],
    4: [
      'reifen',
      'Obere Dauben und Reifen',
      'Reifen',
      `Die Dauben über beide Stirnwände schließen. Dann die ${q.nB} Stahlreifen umlegen und reihum anziehen, bis kein Licht mehr durch die Fugen fällt. Kein Nagel hält das Fass, nur die Reifen.`,
    ],
    5: [
      'dach',
      'Dachhaut',
      'Dach',
      o.haut === 'blech'
        ? 'Rund gebogene Bleche von hinten nach vorn überlappend auflegen, an den Kanten mit Leisten festklemmen. Sie halten die Sonne und den Regen vom Holz ab.'
        : 'Schindeln von beiden Seiten nach oben kleben und nageln, oben eine Reihe quer darüber. Sie halten Sonne und Regen vom Holz ab.',
    ],
    6: [
      'oeffnung',
      'Glastür und Rundfenster',
      'Glas',
      'Die Tür aus Sicherheitsglas geht nach außen auf und hat kein Schloss, nur einen Magneten. Das runde Fenster sitzt in einem Holzring und schaut hinaus ins Grüne.',
    ],
    7: [
      'veranda',
      'Lauf- und Sitzbretter',
      'Veranda',
      `Der Laufrost liegt lose, damit er trocknen kann. Vorn zwei kleine Sitzbretter und ein Trittstein.${o.dusche === 'mit' ? ' Daneben der Eimer am Pfosten: Seil ziehen, und das kalte Wasser kommt.' : ''}`,
    ],
    8: [
      'innen',
      eing ? 'Bänke und Saunaofen' : 'Einrichtung',
      'Innen',
      'Bänke aus Espe, sie wird auch bei 90 Grad nicht heiß. Der Ofen steht auf einer Steinplatte hinter einem Gitter, sein Rohr geht mit einer doppelten Durchführung durch das Holz. Der Schornsteinfeger nimmt ihn ab.',
    ],
  });
  function bauweise(q, o, eing, x) {
    const BAND = 'Maßband',
      WW = 'Wasserwaage',
      AS = 'Akkuschrauber';
    return {
      das: 'Die Fass-Sauna',
      R: [-x.R, x.R, x.y0, x.y1],
      platz: {
        titel: 'Platz ebnen, Teile sortieren',
        was: 'Zwei Meter Abstand zu Hecken und Holz halten, denn das Rohr wird heiß. Die Dauben nach Farbe legen: die schönsten nach vorn und nach innen.',
        achten: 'Vom Fass zum kalten Wasser sind es höchstens zehn Schritte.',
        fehler: 'Unter tief hängende Äste stellen. Die Hitze aus dem Rohr trocknet sie aus.',
        werkzeug: [BAND, 'Spaten', WW],
        material: [`${q.nD} Dauben`, 'Stirnwände', `${q.nB} Reifen`],
        min: 90,
      },
      schritte: [
        {
          id: 'platten',
          ph: 1,
          titel: 'Platten in Kies legen',
          was: 'Je zwei Platten unter jedes Auflager, in 10 cm verdichteten Kies. Mit Schnur und Wasserwaage auf eine Höhe bringen, nach hinten 1 cm Gefälle, damit Wischwasser abläuft.',
          achten: 'Eine lange Latte liegt auf allen Platten satt auf.',
          fehler: 'Das Fass auf Holzpaletten stellen. Sie faulen, und das Fass verzieht sich.',
          werkzeug: ['Spaten', 'Handstampfer', 'Gummihammer', WW],
          material: ['Gehwegplatten 40 × 40', 'Kies'],
          min: 150,
          art: 'legen',
          fest: 'klopfen',
          aus: [['Platte', 'Platte']],
        },
        {
          id: 'auflager',
          ph: 1,
          titel: 'Die runden Auflager setzen',
          was: 'Nach einer Schablone aus Pappe aussägen, die Rundung mit dem Schleifklotz glätten. Aufrecht auf die Platten stellen und mit zwei Latten verbinden, bis das Fass sie festhält.',
          achten: 'Eine Daube liegt in allen Rundungen gleichzeitig auf.',
          fehler: 'Die Rundung enger sägen als das Fass. Dann trägt nur der Rand.',
          werkzeug: ['Stichsäge', 'Schablone', 'Schleifklotz', WW],
          material: ['Bohlen Lärche 9 cm'],
          min: 180,
          aus: [['Auflager', 'Auflager']],
        },
        {
          id: 'unten',
          ph: 2,
          titel: 'Die untere Hälfte legen',
          was: 'Die erste Daube in die Mitte legen und mit den Auflagern verschrauben. Dann abwechselnd links und rechts eine weiter, Feder in Nut, mit dem Schlagholz anklopfen.',
          achten: 'Alle vorderen Enden bilden eine gerade Kante.',
          fehler: 'Erst eine Seite ganz fertig machen. Die Schale kippt aus den Auflagern.',
          werkzeug: ['Gummihammer', 'Schlagholz', AS],
          material: ['Dauben 42 mm'],
          min: 120,
          art: 'legen',
          aus: [['Daube', 'Dauben', { bg: 'unten', je: 3 }]],
        },
        {
          id: 'stirn',
          ph: 3,
          titel: 'Beide Stirnwände einstellen',
          was: 'Zu zweit die runden Wände in die Nut der Dauben heben. Sie stehen von selbst, zur Sicherheit eine Latte schräg anschrauben.',
          achten: 'Rundherum sitzt die Wand gleich tief in der Nut.',
          fehler: 'Leim in die Nut geben. Das Holz muss arbeiten können.',
          sicher: 'Jede Wand wiegt um die 50 kg, immer zu zweit tragen.',
          werkzeug: ['Gummihammer', WW, 'Latten'],
          material: ['2 Stirnwände'],
          min: 90,
          aus: [['Stirnwand', 'Stirnwand', { je: 'gruppe', kg: 48, wo: { h: 'hinten', v: 'vorn' } }]],
        },
        {
          id: 'oben',
          ph: 4,
          titel: 'Das Fass schließen',
          was: 'Die übrigen Dauben von beiden Seiten nach oben setzen, zwei Helfer halten. Die letzte Daube wird auf Breite gehobelt und von vorn eingeschoben.',
          achten: 'Die letzte Daube geht nur mit Klopfen hinein.',
          fehler: 'Die letzte Daube zu schmal hobeln. Dann ziehen die Reifen das Fass schief.',
          werkzeug: ['Gummihammer', 'Hobel', 'Leiter'],
          material: ['Dauben 42 mm'],
          min: 180,
          leute: 3,
          art: 'legen',
          aus: [['Daube', 'Dauben', { bg: 'oben', je: 3 }]],
        },
        {
          id: 'reifen',
          ph: 4,
          titel: `${q.nB} Reifen umlegen und spannen`,
          was: 'Alle Reifen locker umlegen und die Schlösser einhängen. Dann reihum immer nur ein paar Umdrehungen anziehen, dazwischen mit dem Gummihammer rundherum klopfen.',
          achten: 'Beim Klopfen klingt das Holz hell und fest.',
          fehler: 'Einen Reifen ganz festziehen, bevor die anderen sitzen. Die Dauben verkanten.',
          werkzeug: ['Schraubenschlüssel', 'Gummihammer'],
          material: [`${q.nB} Stahlreifen mit Schloss`],
          min: 90,
          aus: [['Reifen', 'Reifen', { je: 6, kg: 4 }]],
        },
        {
          id: 'dach',
          ph: 5,
          titel: o.haut === 'blech' ? 'Blech über das Fass biegen' : 'Schindeln auf das Fass kleben',
          was:
            o.haut === 'blech'
              ? 'Die Tafeln von hinten nach vorn auflegen, jede überdeckt die vorige eine Handbreit. An den Kanten mit Leisten festklemmen, damit kein Loch ins Holz kommt.'
              : 'Von beiden Seiten nach oben arbeiten, jede Reihe um eine halbe Schindel versetzt. Bei kühlem Wetter mit dem Heißluftgerät anwärmen, dann kleben sie. Oben eine Reihe quer.',
          achten: 'An der unteren Kante tropft das Wasser frei ab und läuft nicht am Holz entlang.',
          fehler: 'Das Fass ganz ohne Dach lassen. Die obersten Dauben sind nach fünf Jahren morsch.',
          werkzeug: ['Leiter', 'Hammer', 'Messer'],
          material: [o.haut === 'blech' ? 'Blechtafeln' : 'Bitumenschindeln', 'Randleisten'],
          min: 240,
          art: 'legen',
          aus: [
            ['Dachhaut', 'Dachhaut', { je: 3, kg: 9 }],
            ['Randleiste', 'Randleisten', { je: 'alles', kg: 5 }],
          ],
        },
        {
          id: 'fenster',
          ph: 6,
          titel: 'Rundfenster einsetzen',
          was: 'Die Scheibe mit hitzefestem Dichtband in den Holzring legen und von innen festschrauben. Rundherum bleiben 5 mm Luft, denn Glas und Holz dehnen sich verschieden.',
          achten: 'Die Scheibe klappert nicht und klemmt nicht.',
          fehler: 'Gewöhnliches Fensterglas nehmen. Es springt beim ersten Aufguss.',
          werkzeug: [AS, 'Dichtband'],
          material: ['Isolierglas, rund', 'Holzring'],
          min: 60,
          aus: [
            ['Fensterrahmen', 'Fensterring', { je: 'alles', kg: 7 }],
            ['Fensterscheibe', 'Scheibe', { je: 'alles', kg: 5, lager: 'glas' }],
          ],
        },
        {
          id: 'tuer',
          ph: 6,
          titel: 'Die Glastür einhängen',
          was: 'Rahmen ins Lot setzen, dann die Tür an zwei Bänder hängen. Ein Magnet hält sie zu. Der Griff ist innen und außen aus Holz, Metall wird zu heiß.',
          achten: 'Ein leichter Druck von innen öffnet sie sofort.',
          fehler: 'Einen Riegel anbringen. Aus einer Sauna muss man immer sofort hinauskommen.',
          sicher: 'Nur Einscheiben-Sicherheitsglas verwenden, es zerfällt in stumpfe Krümel.',
          werkzeug: [AS, WW],
          material: ['Glastür 8 mm', 'Rahmen', 'Magnet'],
          min: 90,
          tuer: true,
          aus: [['Türrahmen', 'Türrahmen', { je: 'alles', kg: 6 }]],
        },
        {
          id: 'veranda',
          ph: 7,
          titel: 'Laufrost, Sitzbretter, Trittstein',
          was: `Leisten auf geschwungene Unterlagen schrauben, der Rost liegt nur lose im Fass. Vorn links und rechts ein kleines Sitzbrett.${o.dusche === 'mit' ? ' Den Pfosten für den Eimer 60 cm tief eingraben.' : ''}`,
          achten: 'Der Rost lässt sich mit zwei Händen herausheben.',
          fehler: 'Den Rost festschrauben. Darunter sammelt sich Schmutz, und das Holz fault.',
          werkzeug: ['Akku-Kreissäge', AS, 'Schablone'],
          material: ['Leisten Lärche 26 mm', 'Trittstein', ...(o.dusche === 'mit' ? ['Pfosten, Eimer, Seil'] : [])],
          min: 240,
          art: 'legen',
          aus: [
            ['Laufrost', 'Laufrost', { je: 6 }],
            ['Verandabank', 'Sitzbrett', { je: 7 }],
            ['Trittstein', 'Trittstein', { kg: 80 }],
            ['Schwalldusche', 'Schwalleimer', { je: 'alles', kg: 34 }],
          ],
        },
        ...(eing
          ? [
              {
                id: 'innen',
                ph: 8,
                titel: 'Bänke und Rückenleisten',
                was: 'Die Stützen folgen der Rundung, darauf die Leisten aus Espe mit Fuge. Alles von unten verschrauben: Eine heiße Schraube vergisst man nicht. Unter die Vorderkante kommt eine Lichtleiste.',
                achten: 'Mit der Hand über die Bank streichen: kein Splitter, kein Metall.',
                fehler: 'Fichte nehmen. Aus den Ästen tropft bei Hitze Harz.',
                werkzeug: ['Akku-Kreissäge', AS, 'Schleifpapier'],
                material: ['Leisten Espe', 'rund 60 Edelstahlschrauben 4 × 45', 'Lichtleiste 12 Volt'],
                min: 360,
                innen: true,
                aus: [
                  ['Innenseite', 'Innenseite glätten', { je: 'alles', kg: 1 }],
                  ['Saunabank', 'Bankteile', { je: 7 }],
                  ['Lichtleiste', 'Lichtleisten', { je: 'alles', kg: 1, lager: 'klein' }],
                ],
              },
              {
                id: 'ofen',
                ph: 8,
                titel: 'Den Saunaofen aufstellen',
                was: 'Steinplatte und Hitzeschutzblech zuerst, dann der Ofen. Das Rohr führt durch eine doppelwandige Durchführung im Dach. Die Steine waschen und locker schichten, große unten. Zuletzt das Gitter davor.',
                achten: 'Zwischen Ofen und Holz bleibt so viel Platz, wie das Typenschild verlangt.',
                fehler: 'Die Steine dicht packen. Die Hitze staut sich, und der Ofen glüht durch.',
                sicher:
                  'Der Bezirksschornsteinfeger muss Ofen und Rohr vor dem ersten Feuer abnehmen. Ein Kohlenmonoxid-Melder und ein Lüftungsschlitz gehören dazu.',
                werkzeug: ['Lochsäge', 'Blechschere', AS, WW],
                material: ['Saunaofen', '40 kg Saunasteine', 'Ofenrohr', 'Hitzeschutzblech'],
                min: 240,
                innen: true,
                aus: [
                  ['Ofenplatte', 'Steinplatte'],
                  ['Hitzeschutz', 'Hitzeschutzblech', { je: 'alles', kg: 6 }],
                  ['Saunaofen', 'Saunaofen', { je: 'alles', kg: 86, lager: 'klein' }],
                  ['Ofenrohr', 'Ofenrohr mit Haube', { je: 'alles', kg: 9, lager: 'blech' }],
                  ['Ofengitter', 'Ofengitter', { je: 'alles', kg: 5 }],
                ],
              },
              {
                id: 'wohnen',
                ph: 8,
                titel: 'Anheizen und einräumen',
                was: 'Dreimal ohne Aufguss heizen, dabei die Tür offen lassen: So verflüchtigt sich, was im Holz steckt. Danach Tücher, Kübel und Kelle hinein, Laterne und Bademantel auf die Veranda.',
                achten: 'Nach einer Stunde zeigt das Thermometer oben 80 Grad.',
                fehler: 'Öl unverdünnt auf die Steine gießen. Es kann sich entzünden.',
                werkzeug: ['Eimer', 'Lappen'],
                material: ['Kübel und Kelle', 'Tücher', 'trockenes Holz'],
                min: 180,
                innen: true,
                fest: null,
                aus: [
                  ['Saunatücher', 'Tücher und Kopfstützen', { je: 'alles', kg: 4, lager: 'klein' }],
                  ['Saunaschmuck', 'Thermometer, Lampe, Birkenzweige', { je: 'alles', kg: 2, lager: 'klein' }],
                  ['Verandaschmuck', 'Holzvorrat, Laterne, Bademantel', { je: 'alles', kg: 70, lager: 'holz' }],
                ],
              },
            ]
          : []),
      ],
    };
  }
  return { typ, baue };
})();
