// ===================== natur-haeuser 4: the tea house (HTEE, pure) =====================
// A small house of dark timber standing on stones, open to the garden: a deck round three sides under a wide roof whose slopes swing a little
// upwards at the eaves, screens of paper that slide, louvred shutters before them, a round window in the wall of clay at the back. Mats of
// rush, a low table, cushions; in the evening the screens shine as a whole.
// Frame as in gb_bau.js: x along the front, y the depth, the open side at +y, z up; metres. o.w × o.d is the room, the deck comes on top.
import { HKIT } from './gb_haus_kit.js';
import { HDEKO } from './gb_haus_deko.js';
export const HTEE = (() => {
  const { r2, r3, rnd, zit, TAU, bretter, stellen, klemm, kurve } = HKIT;
  const EV = 0.98, // the deck in front
    ES = 0.62, // … and at the sides
    WT = 0.1; // the walls
  const typ = H => ({
    id: 'teehaus',
    name: 'Teehaus',
    gruppe: 'Häuser',
    kind: 'haus',
    ganz: true,
    text: 'Offenes kleines Haus aus dunklem Holz: Schiebewände aus Papier, Schiebeläden, rundes Fenster, umlaufender Holzsteg unter weitem Schindeldach.',
    def: H({
      w: 3.6,
      d: 2.9,
      h: 2.15,
      dach: 'walm',
      neig: 32,
      ueb: 0.5,
      deck: 'holz',
      wand: 'lehm',
      farbe: 'natur',
      tuer: 'schiebe',
      fenster: 'eins',
      veranda: 0,
      fund: 'punkt',
      regen: false,
      innen: 'tee',
      laeden: 'mit',
      wand2: 'papier',
    }),
    gr: [
      ['klein', 3, 2.5],
      ['mittel', 3.6, 2.9],
      ['groß', 4.6, 3.5],
    ],
    lim: { w: [2.8, 4.8], d: [2.4, 3.6], h: [2.05, 2.4] }, // (with its deck at most 30 m² of ground)
    fest: ['dach', 'first', 'neig', 'deck', 'wand', 'tuerpos', 'veranda', 'regen', 'fund', 'tuer', 'fenster'],
    wahl: [
      {
        k: 'wand2',
        name: 'Schiebewände',
        def: 'papier',
        opt: [
          { id: 'papier', name: 'Papier', text: 'leuchtet am Abend von innen' },
          { id: 'glas', name: 'Glas', text: 'Blick in den Garten bei jedem Wetter' },
        ],
      },
      {
        k: 'laeden',
        name: 'Schiebeläden',
        def: 'mit',
        opt: [
          { id: 'mit', name: 'mit', text: '' },
          { id: 'ohne', name: 'ohne', text: '' },
        ],
      },
    ],
    passe(r) {
      r.deck = 'holz';
      r.neig = 32;
    },
  });
  // a sliding screen from parts: put(m, x0, x1, y0, y1, z0, z1) sets its boxes in its own frame, w × h, its middle plane at y = 0
  function schirm(put, w, h, papier) {
    const f = 0.042,
      u = 0.34;
    put('dunkelholz', 0, f, -0.018, 0.018, 0, h);
    put('dunkelholz', w - f, w, -0.018, 0.018, 0, h);
    for (const [a, b] of [
      [0, 0.06],
      [u, u + 0.04],
      [h - 0.05, h],
    ])
      put('dunkelholz', f, w - f, -0.017, 0.017, a, b);
    put('moebel', f, w - f, -0.006, 0.006, 0.06, u);
    put(papier ? 'papierwand' : 'glas', f, w - f, -0.003, 0.003, u + 0.04, h - 0.05);
    const nx = papier ? 3 : 1,
      nz = papier ? 6 : 2;
    for (let i = 1; i <= nx; i++)
      put(
        'dunkelholz',
        f + ((w - 2 * f) * i) / (nx + 1) - 0.006,
        f + ((w - 2 * f) * i) / (nx + 1) + 0.006,
        -0.011,
        0.011,
        u + 0.04,
        h - 0.05
      );
    for (let i = 1; i <= nz; i++)
      put(
        'dunkelholz',
        f,
        w - f,
        -0.0105,
        0.0105,
        u + 0.04 + ((h - u - 0.09) * i) / (nz + 1) - 0.006,
        u + 0.04 + ((h - u - 0.09) * i) / (nz + 1) + 0.006
      );
  }
  function baue(K, T0, o) {
    const H = HKIT.von(K),
      D = HDEKO.von(K, H),
      hw = o.w / 2,
      hd = o.d / 2,
      ZF = 0.5, // the room's floor
      ZD = 0.455, // the deck
      zW = ZF + o.h, // the plates' top
      eing = o.innen !== 'leer',
      ax = hw + ES + o.ueb, // the eaves
      y0r = -hd - 0.62,
      y1r = hd + EV + o.ueb,
      yc = (y0r + y1r) / 2,
      b = (y1r - y0r) / 2,
      rl = Math.max(0.3, ax - b * 0.82), // half the ridge
      ze = zW - 0.13, // the eaves' height
      HR = b * Math.tan(o.neig * (Math.PI / 180)),
      prof = t => 0.66 * t + 0.34 * t * t, // the slope: flat at the eaves, steeper towards the ridge
      // a point of the roof: face v | h | l | r, u −1 … 1 along the eaves, t 0 … 1 up to the ridge
      dach = (f, u, t0, dz = 0) => {
        const t = Math.min(f === 'l' || f === 'r' ? 0.975 : 1, t0); // (the hips' last hand's breadth lies under the ridge)
        const z = ze + HR * prof(t) + 0.15 * Math.abs(u) ** 5 * (1 - t) ** 3 + dz;
        if (f === 'v' || f === 'h') return [u * (ax + (rl - ax) * t), yc + (f === 'v' ? 1 : -1) * b * (1 - t), z];
        return [(f === 'r' ? 1 : -1) * (ax + (rl - ax) * t), yc + u * b * (1 - t), z];
      },
      zBei = y => ze + HR * prof(klemm(1 - Math.abs(y - yc) / b, 0, 1)); // over a point of the depth, away from the corners
    // ---------------- 1: stones under every post ----------------
    K.phase(1);
    K.teil('Findling');
    // (an odd number of bays along the front: no post stands in the way out of the door)
    const felder = Math.ceil((2 * (hw + ES - 0.06)) / 1.75 - 1e-6) | 1,
      px = Array.from({ length: felder + 1 }, (_, i) => (hw + ES - 0.06) * ((2 * i) / felder - 1)),
      yv = hd + EV - 0.08,
      POST = [];
    // (the outer posts at the deck's edge, the inner ones at the room's corners and between the screens)
    for (const x of px) POST.push([x, yv, 'a']);
    for (const s of [-1, 1]) for (const y of [-hd + 0.05, (yv - hd) / 2]) POST.push([s * (hw + ES - 0.06), y, 'a']);
    for (const s of [-1, 1]) for (const y of [-hd + 0.05, hd - 0.05]) POST.push([s * (hw - 0.05), y, 'i']);
    POST.push([-hw * 0.12, -hd + 0.05, 'i']);
    POST.forEach(([x, y], i) =>
      K.ball(
        ['gel_stein1', 'gel_stein2', 'gel_stein3'][i % 3],
        [x + zit(i, 1) * 0.02, y + zit(i, 2) * 0.02, 0.066],
        0.17,
        0.8,
        2,
        { knorrig: i * 3 + 2, s: [1.1 + zit(i, 3) * 0.15, 1 + zit(i, 4) * 0.12], rot: i * 1.3 }
      )
    );
    K.fl('Fundament', 'Findlinge auf Schotterpaket', POST.length, 'Stück');
    // ---------------- 2: sill, joists, floor, deck ----------------
    K.phase(2);
    K.teil('Schwellbalken');
    const zS1 = ZD - 0.12,
      zS0 = zS1 - 0.14;
    for (const y of [-hd + 0.05, hd - 0.05]) K.box('dunkelholz', -hw - ES, hw + ES, y - 0.06, y + 0.06, zS0, zS1, 'x');
    K.box('dunkelholz', -hw - ES, hw + ES, yv - 0.05, yv + 0.05, zS0, zS1, 'x');
    for (const x of [-hw - ES + 0.06, -hw + 0.05, hw - 0.05, hw + ES - 0.06])
      K.box('dunkelholz', x - 0.05, x + 0.05, -hd - 0.04, yv - 0.05, zS0 - 0.005, zS1 - 0.005, 'y');
    K.holz('Boden', 'Schwellbalken Lärche', [12, 14], o.w + 2 * ES, 3);
    K.holz('Boden', 'Querbalken Lärche', [10, 14], o.d + EV, 4);
    K.teil('Lagerholz');
    const jx = stellen(-hw - ES + 0.16, hw + ES - 0.16, 0.5);
    for (const x of jx) K.box('holz', x - 0.03, x + 0.03, -hd, yv + 0.04, zS1, ZD - 0.028, 'y');
    K.holz('Boden', 'Lagerhölzer', [6, 9], o.d + EV, jx.length);
    K.teil('Diele');
    for (const [p, q, i] of bretter(-hd + 0.02, hd - 0.02, 0.16, 0.003, 3))
      K.box('boden', -hw + 0.02, hw - 0.02, p, q, ZD - 0.028, ZF - 0.014 - rnd(i, 1) * 0.001, 'x', { cast: false });
    K.fl('Boden', 'Dielen 27 mm', o.w * o.d);
    K.teil('Stegdiele');
    // the deck: narrow boards with a joint; along the front, and along both sides
    for (const [p, q, i] of bretter(hd - 0.02, yv + 0.05, 0.095, 0.007, 7, 0.05))
      K.box('boden', -hw - ES, hw + ES, p, q, ZD - 0.028, ZD - rnd(i, 2) * 0.0015, 'x');
    for (const s of [-1, 1])
      for (const [p, q, i] of bretter(hw - 0.02, hw + ES, 0.095, 0.007, 9 + s, 0.05))
        K.box(
          'boden',
          Math.min(s * p, s * q),
          Math.max(s * p, s * q),
          -hd - 0.04,
          hd - 0.024,
          ZD - 0.028,
          ZD - rnd(i, 3) * 0.0015,
          'y'
        );
    K.fl('Boden', 'Terrassendielen Lärche', r2((o.w + 2 * ES) * EV + 2 * ES * o.d));
    K.walk(-hw - ES, hw + ES, hd - 0.03, yv + 0.05, ZD);
    for (const s of [-1, 1]) K.walk(s < 0 ? -hw - ES : hw - 0.02, s < 0 ? -hw + 0.02 : hw + ES, -hd - 0.04, hd, ZD);
    K.walk(-hw + 0.04, hw - 0.04, -hd + 0.04, hd + 0.02, ZF);
    // the step: one broad stone, smaller ones leading to it
    K.teil('Trittstein');
    const flach = (cx, cy, rx, ry, z0, z1, k) =>
      H.tafel(
        k % 2 ? 'gel_stein1' : 'gel_stein3',
        Array.from({ length: 15 }, (_, i) => {
          const a = (i / 15) * TAU,
            p = v => Math.sign(v) * Math.abs(v) ** 0.7;
          return [
            cx + p(Math.cos(a)) * rx * (1 + zit(i, k) * 0.08),
            cy + p(Math.sin(a)) * ry * (1 + zit(i, k + 1) * 0.08),
          ];
        }),
        { o: [0, 0, z0], eu: [1, 0, 0], ev: [0, 1, 0] },
        z1 - z0,
        { mitte: [cx, cy] }
      );
    // (v25-sinn: three steps of 15 to 20 cm – from the stone to the walk it was 27)
    flach(0, yv + 0.34, 0.62, 0.24, -0.05, 0.31, 3);
    flach(0.12, yv + 0.86, 0.3, 0.24, -0.05, 0.15, 6);
    flach(-0.16, yv + 1.26, 0.27, 0.22, -0.05, 0.04, 9);
    K.walk(-0.6, 0.6, yv + 0.04, yv + 0.58, 0.31);
    K.walk(-0.15, 0.39, yv + 0.64, yv + 1.08, 0.15); // v25-sinn
    K.fl('Fundament', 'Trittsteine, groß und flach', 3, 'Stück');
    // ---------------- 3: posts and plates ----------------
    K.phase(3);
    K.teil('Stütze');
    for (const [x, y, art] of POST) {
      const h = art === 'a' ? 0.05 : 0.06;
      K.box(
        'dunkelholz',
        x - h,
        x + h,
        y - h,
        y + h,
        0.1,
        art === 'a' ? Math.min(zW - 0.02, zBei(y) - 0.16) : zW - 0.12,
        'z'
      );
    }
    K.holz('Tragwerk', 'Stützen Lärche', [12, 12], o.h + 0.4, POST.filter(p => p[2] === 'i').length);
    K.holz('Tragwerk', 'Stützen am Steg', [10, 10], o.h + 0.2, POST.filter(p => p[2] === 'a').length);
    K.teil('Rähm');
    for (const y of [-hd + 0.05, hd - 0.05])
      K.box('dunkelholz', -hw - 0.12, hw + 0.12, y - 0.06, y + 0.06, zW - 0.12, zW, 'x');
    for (const s of [-1, 1])
      K.box(
        'dunkelholz',
        s * (hw - 0.05) - 0.055,
        s * (hw - 0.05) + 0.055,
        -hd + 0.11,
        hd - 0.11,
        zW - 0.13,
        zW - 0.01,
        'y'
      );
    K.holz('Tragwerk', 'Rähm', [12, 12], o.w + 0.24, 2);
    K.holz('Tragwerk', 'Rähm quer', [11, 12], o.d, 2);
    K.teil('Traufbalken');
    // the beam along the deck's edge carries the wide eaves
    const zT = zBei(yv) - 0.16;
    K.box('dunkelholz', -hw - ES - 0.1, hw + ES + 0.1, yv - 0.05, yv + 0.05, zT, zT + 0.12, 'x');
    for (const s of [-1, 1]) {
      const xs = s * (hw + ES - 0.06);
      K.box('dunkelholz', xs - 0.05, xs + 0.05, -hd - 0.2, yv - 0.05, zT, zT + 0.12, 'y');
    }
    K.holz('Tragwerk', 'Traufbalken', [10, 12], o.w + 2 * ES + 0.2, 1);
    K.holz('Tragwerk', 'Traufbalken Seite', [10, 12], o.d + EV, 2);
    // ---------------- 4: rafters ----------------
    K.phase(4);
    K.teil('Sparren');
    let nSp = 0;
    const sp = (f, u) => {
      // from the eaves up to the ridge, following the swing of the slope
      const Q = [0.004, 0.22, 0.5, 0.78, 0.985].map(t => dach(f, u, t, -0.095));
      H.leiste('dunkelholz', Q, [0.06, 0.09], [0, 0, 1]);
      nSp++;
    };
    for (const f of ['v', 'h']) for (const x of stellen(-ax + 0.35, ax - 0.35, 0.48)) sp(f, x / ax);
    for (const f of ['l', 'r']) for (const y of stellen(-b + 0.35, b - 0.35, 0.48)) sp(f, y / b);
    K.fl('Dach', 'Sparren 6 × 9 cm, leicht geschwungen', nSp, 'Stück');
    K.teil('Gratsparren');
    for (const f of ['v', 'h'])
      for (const s of [-1, 1])
        H.leiste(
          'dunkelholz',
          [0, 0.2, 0.45, 0.72, 0.99].map(t => dach(f, s, t, -0.1)),
          [0.08, 0.13],
          [0, 0, 1]
        );
    K.fl('Dach', 'Gratsparren 8 × 14 cm', 4, 'Stück');
    K.teil('Firstbalken');
    K.box('dunkelholz', -rl - 0.03, rl + 0.03, yc - 0.045, yc + 0.045, ze + HR - 0.24, ze + HR - 0.06, 'x');
    K.holz('Dach', 'Firstbalken', [9, 18], 2 * rl, 1);
    // ---------------- 5: boards, shingles, ridge ----------------
    K.phase(5);
    K.teil('Dachschalung');
    let mD = 0;
    for (const f of ['v', 'h', 'l', 'r']) {
      const l = f === 'v' || f === 'h' ? ax + rl : b,
        um = f === 'v' || f === 'l'; // (which way ∂u × ∂t points)
      mD += l * Math.hypot(f === 'v' || f === 'h' ? b : ax - rl, HR);
      H.flaeche('schal', (u, v) => dach(f, u * 2 - 1, v, -0.028), 12, 6, { um, dick: 0.02, uv: (s, t) => [t, s] });
    }
    K.fl('Dach', 'Dachschalung 20 mm', r2(mD));
    K.teil('Holzschindel');
    const nR = Math.round(Math.hypot(b, HR) / 0.17);
    for (const f of ['v', 'h', 'l', 'r']) {
      const S = H.sammler(),
        um = f === 'v' || f === 'l';
      for (let k = 0; k < nR; k++)
        // course over course: each lies on the one below and stands a finger's breadth off at its foot
        H.flaeche(
          null,
          (u, v) =>
            dach(
              f,
              (u * 2 - 1) * 1.004,
              (k + v * 1.12) / nR - (k ? 0 : 0.012),
              0.004 + (1 - v) * 0.03 + 0.003 * Math.sin(u * 60 + k * 2.3)
            ),
          12,
          1,
          { um, dick: 0.013, S, uv: (s, t, i, j) => [s + k * 0.37, t + k * 0.21 + j * 0.0] }
        );
      H.koerper('holzschindel', S);
    }
    K.fl('Dach', 'Lärchenschindeln, dreilagig', r2(mD));
    K.teil('Gratbrett');
    for (const f of ['v', 'h'])
      for (const s of [-1, 1])
        H.leiste(
          'dunkelholz',
          Array.from({ length: 8 }, (_, i) => dach(f, s, -0.01 + (i / 7) * 1.0, 0.05)),
          [0.17, 0.028],
          [0, 0, 1]
        );
    H.schlauch(
      'rundholz',
      [
        [-rl - 0.24, yc, ze + HR + 0.135],
        [-rl * 0.5, yc, ze + HR + 0.105],
        [rl * 0.5, yc, ze + HR + 0.105],
        [rl + 0.24, yc, ze + HR + 0.135],
      ],
      0.085,
      { seg: 12 }
    );
    for (const s of [-1, 1])
      K.box(
        'dunkelholz',
        -rl - 0.12,
        rl + 0.12,
        yc + s * 0.1 - 0.05,
        yc + s * 0.1 + 0.05,
        ze + HR + 0.012,
        ze + HR + 0.04,
        'x'
      );
    K.fl('Dach', 'Grat- und Firstabdeckung', r2(4 * Math.hypot(b, HR, ax - rl) + 2 * rl), 'm');
    K.teil('Traufbrett');
    for (const f of ['v', 'h', 'l', 'r'])
      H.leiste(
        'dunkelholz',
        Array.from({ length: 15 }, (_, i) => dach(f, -1 + (2 * i) / 14, 0, -0.055)),
        [0.026, 0.1],
        [0, 0, 1]
      );
    K.holz('Dach', 'Traufbrett', [2.6, 10], 2 * ax, 4);
    // ---------------- 6: walls of clay, the round window, screens, shutters ----------------
    K.phase(6);
    const wz0 = ZF - 0.02,
      wz1 = zW - 0.125,
      rm = klemm(o.h * 0.27, 0.5, 0.62),
      MF = { x: klemm(hw * 0.42, 0.55, hw - rm - 0.2), z: ZF + 1.12, r: rm };
    K.teil('Lehmwand', 'h');
    H.lochwand('lehm', -hw + 0.03, hw - 0.03, wz0, wz1, MF, (x, z) => [x, -hd + 0.015, z], [0, -1, 0]);
    H.lochwand('lehminnen', -hw + 0.03, hw - 0.03, wz0, wz1, MF, (x, z) => [x, -hd + WT - 0.01, z], [0, 1, 0]);
    K.teil('Lehmwand', 'l');
    H.lochwand('lehm', -hd + 0.03, hd - 0.03, wz0, wz1, null, (y, z) => [-hw + 0.015, y, z], [-1, 0, 0]);
    H.lochwand('lehminnen', -hd + 0.03, hd - 0.03, wz0, wz1, null, (y, z) => [-hw + WT - 0.01, y, z], [1, 0, 0]);
    K.fl('Material', 'Lehmputz auf Schilfrohr, beidseitig', r2((o.w + o.d) * o.h - Math.PI * rm * rm));
    // a skirting of boards outside keeps the splash off the clay
    K.teil('Sockelbrett');
    for (const [p, q, i] of bretter(-hw + 0.02, hw - 0.02, 0.16, 0.003, 13))
      K.box('dunkelholz', p, q, -hd - 0.012 + rnd(i, 4) * 0.002, -hd + 0.014, ZF - 0.12, ZF + 0.44, 'z');
    for (const [p, q, i] of bretter(-hd + 0.02, hd - 0.02, 0.16, 0.003, 14))
      K.box('dunkelholz', -hw - 0.012 + rnd(i, 5) * 0.002, -hw + 0.014, p, q, ZF - 0.04, ZF + 0.44, 'z');
    K.box('dunkelholz', -hw, hw, -hd - 0.03, -hd + 0.016, ZF + 0.44, ZF + 0.465, 'x');
    K.box('dunkelholz', -hw - 0.03, -hw + 0.016, -hd, hd, ZF + 0.44, ZF + 0.465, 'y');
    K.fl('Wände', 'Sockelschalung', r2((o.w + o.d) * 0.55));
    K.teil('Mondfenster');
    {
      const kr = (r, y, n = 40) =>
          Array.from({ length: n }, (_, i) => [
            MF.x + Math.cos((i / n) * TAU) * r,
            y,
            MF.z + Math.sin((i / n) * TAU) * r,
          ]),
        nach = i => [Math.cos((i / 40) * TAU), 0, Math.sin((i / 40) * TAU)];
      H.leiste('dunkelholz', kr(MF.r - 0.012, -hd + 0.045), [0.13, 0.034], nach, { zu: true });
      for (const t of [-0.45, 0, 0.45]) {
        const l = Math.sqrt(1 - t * t) * (MF.r - 0.02);
        H.stab(
          'dunkelholz',
          [MF.x + t * MF.r, -hd + 0.045, MF.z - l],
          [MF.x + t * MF.r, -hd + 0.045, MF.z + l],
          [0.016, 0.02]
        );
        H.stab(
          'dunkelholz',
          [MF.x - l, -hd + 0.045, MF.z + t * MF.r],
          [MF.x + l, -hd + 0.045, MF.z + t * MF.r],
          [0.02, 0.016]
        );
      }
      H.tafel(
        'glas',
        kr(MF.r - 0.02, 0, 32).map(p => [p[0] - MF.x, p[2] - MF.z]),
        { o: [MF.x, -hd + 0.036, MF.z], eu: [-1, 0, 0], ev: [0, 0, 1] },
        0.006,
        { mitte: [0, 0], x: { glass: true } }
      );
    }
    K.fl('Türen und Fenster', `Rundfenster Ø ${Math.round(rm * 200)} cm mit Sprossen`, 1, 'Stück');
    // screens: two fixed at the right side, at the front two fixed outside and two that slide; over them a strip of paper lattice
    const hS = Math.min(1.86, o.h - 0.24),
      pw = (o.w - 0.22) / 4,
      papier = o.wand2 === 'papier';
    const setz = (g, wall, a0) => (m, x0, x1, y0, y1, z0, z1) => {
      K.teil(m === 'papierwand' || m === 'glas' ? 'Schirmfüllung' : 'Schirm', g);
      if (wall === 'v')
        K.box(
          m,
          a0 + x0,
          a0 + x1,
          hd - 0.075 + y0,
          hd - 0.075 + y1,
          ZF + 0.012 + z0,
          ZF + 0.012 + z1,
          null,
          m === 'glas' ? { glass: true } : { cast: m === 'dunkelholz' }
        );
      else
        K.box(
          m,
          hw - 0.05 + y0,
          hw - 0.05 + y1,
          a0 + x0,
          a0 + x1,
          ZF + 0.012 + z0,
          ZF + 0.012 + z1,
          null,
          m === 'glas' ? { glass: true } : { cast: m === 'dunkelholz' }
        );
    };
    schirm(setz('v1', 'v', -hw + 0.11), pw, hS, papier);
    schirm(setz('v2', 'v', hw - 0.11 - pw), pw, hS, papier);
    const nr = o.d > 3 ? 3 : 2,
      pr = (o.d - 0.22) / nr;
    for (let i = 0; i < nr; i++) schirm(setz('r' + i, 'r', -hd + 0.11 + i * pr), pr, hS, papier);
    K.teil('Schiene');
    for (const z of [ZF, ZF + hS + 0.012]) {
      K.box(
        'dunkelholz',
        -hw + 0.11,
        hw - 0.11,
        hd - 0.1,
        hd - 0.005,
        z - (z === ZF ? 0.012 : 0),
        z + (z === ZF ? 0.012 : 0.045),
        'x',
        { cast: false }
      );
      K.box(
        'dunkelholz',
        hw - 0.095,
        hw - 0.005,
        -hd + 0.11,
        hd - 0.11,
        z - (z === ZF ? 0.012 : 0),
        z + (z === ZF ? 0.012 : 0.045),
        'y',
        { cast: false }
      );
    }
    K.teil('Oberlicht');
    {
      const z0 = ZF + hS + 0.057,
        z1 = zW - 0.13;
      if (z1 - z0 > 0.06) {
        K.box(
          papier ? 'papierwand' : 'glas',
          -hw + 0.11,
          hw - 0.11,
          hd - 0.053,
          hd - 0.047,
          z0,
          z1,
          null,
          papier ? { cast: false } : { glass: true }
        );
        K.box(
          papier ? 'papierwand' : 'glas',
          hw - 0.053,
          hw - 0.047,
          -hd + 0.11,
          hd - 0.11,
          z0,
          z1,
          null,
          papier ? { cast: false } : { glass: true }
        );
        for (const x of stellen(-hw + 0.11, hw - 0.11, 0.24))
          K.box('dunkelholz', x - 0.007, x + 0.007, hd - 0.062, hd - 0.038, z0, z1, 'z', { cast: false });
        for (const y of stellen(-hd + 0.11, hd - 0.11, 0.24))
          K.box('dunkelholz', hw - 0.062, hw - 0.038, y - 0.007, y + 0.007, z0, z1, 'z', { cast: false });
      }
    }
    K.fl('Türen und Fenster', papier ? 'Schiebewände mit Reispapier' : 'Schiebewände mit Glas', 4 + nr, 'Stück');
    const leaf = (key, x, w, h, schiebt, y, art, offen, name) => {
      const P = [],
        put = (m, x0, x1, y0, y1, z0, z1) => P.push({ t: 'box', m, a: [x0, x1, y0, y1, z0, z1], g: null });
      if (art === 'schirm') {
        schirm(put, w, h, papier);
        for (const s of [-1, 1])
          put(
            'ofen',
            schiebt < 0 ? w - 0.034 : 0.01,
            schiebt < 0 ? w - 0.01 : 0.034,
            s > 0 ? 0.018 : -0.02,
            s > 0 ? 0.02 : -0.018,
            0.84,
            0.96
          );
      } else {
        // a shutter: a frame, slats set aslant so that air and a little light come through
        for (const x0 of [0, w - 0.05]) put('laden', x0, x0 + 0.05, -0.016, 0.016, 0, h);
        for (const z0 of [0, h / 2 - 0.03, h - 0.06]) put('laden', 0.05, w - 0.05, -0.016, 0.016, z0, z0 + 0.06);
        const n = Math.round((h - 0.2) / 0.075);
        for (let i = 0; i < n; i++) {
          const z = 0.07 + ((h - 0.14) * (i + 0.5)) / n;
          if (Math.abs(z - h / 2) < 0.05) continue;
          P.push({
            t: 'stab',
            m: 'laden',
            von: [0.05, 0, z],
            bis: [w - 0.05, 0, z],
            q: [0.01, 0.062],
            n: [0, 0.62, 0.78],
          });
        }
      }
      return {
        key,
        x,
        y,
        dir: 1,
        w,
        z0: ZF + 0.014,
        z1: ZF + 0.014 + h,
        sign: 1,
        glass: false,
        out: true,
        schiebt,
        offen,
        name,
        teile: P,
      };
    };
    const doors = [
      leaf('a', -pw, pw, hS - 0.004, -pw + 0.05, hd - 0.033, 'schirm', true, 'Schiebewand'),
      leaf('b', 0, pw, hS - 0.004, pw - 0.05, hd - 0.033, 'schirm', true, 'Schiebewand'),
    ];
    if (o.laeden === 'mit') {
      // shutters on a rail of their own before the screens, pushed aside by day
      doors.push(
        leaf('c', -hw + 0.03, pw + 0.02, hS, pw + 0.04, hd + 0.05, 'laden', false, 'Schiebeladen'),
        leaf('d', hw - 0.05 - pw, pw + 0.02, hS, -pw - 0.04, hd + 0.05, 'laden', false, 'Schiebeladen')
      );
      K.teil('Ladenschiene');
      K.box('dunkelholz', -hw, hw, hd + 0.03, hd + 0.07, ZF + hS + 0.018, ZF + hS + 0.075, 'x', { cast: false });
      for (const x of [-hw + 0.04, 0, hw - 0.04])
        K.box('dunkelholz', x - 0.02, x + 0.02, hd - 0.01, hd + 0.04, ZF + hS + 0.03, ZF + hS + 0.07, 'y', {
          cast: false,
        });
      K.fl('Türen und Fenster', 'Schiebeläden aus Lamellen', 2, 'Stück');
    }
    // the ceiling: thin boards on battens
    K.teil('Decke');
    for (const [p, q, i] of bretter(-hd + WT - 0.01, hd - WT + 0.01, 0.27, 0.004, 17))
      K.box('schal', -hw + 0.08, hw - 0.08, p, q, zW - 0.01 + rnd(i, 6) * 0.001, zW + 0.006, 'x', { cast: false });
    for (const x of stellen(-hw + 0.3, hw - 0.3, 0.46))
      K.box('dunkelholz', x - 0.015, x + 0.015, -hd + 0.11, hd - 0.11, zW - 0.036, zW - 0.01, 'y', { cast: false });
    K.fl('Wände', 'Deckenbretter Zeder', r2(o.w * o.d));
    // ---------------- 8: mats, the low table, the niche ----------------
    const eingebaut = [],
      fest = [],
      xi = hw - WT,
      yi = hd - WT;
    if (eing) {
      K.phase(8);
      // mats of rush in rows, their joints staggered
      const nz = Math.max(2, Math.round((2 * yi) / 0.9)),
        dz = (2 * yi) / nz,
        zM = ZF + 0.006;
      for (let j = 0; j < nz; j++) {
        const n = Math.max(1, Math.round((2 * xi) / 1.7)),
          l = (2 * xi) / n,
          v = j % 2 && n > 1 ? l / 2 : 0;
        for (let i = 0; i < n + (v ? 1 : 0); i++) {
          const a = Math.max(-xi, -xi - v + i * l),
            e = Math.min(xi, -xi - v + (i + 1) * l);
          if (e - a > 0.05)
            D.kasten(
              'bunt',
              'creme',
              a + 0.003,
              e - 0.003,
              -yi + j * dz + 0.003,
              -yi + (j + 1) * dz - 0.003,
              ZF - 0.014,
              zM,
              { oben: 'matte' }
            );
        }
      }
      D.fertig('Matte');
      K.fl('Ausstattung', 'Matten aus Binsen', r2(4 * xi * yi), 'm²');
      // the niche: a raised board, a crooked trunk at its corner, a scroll, one branch in a vase, a stone
      const nb = klemm(o.w * 0.28, 0.8, 1.15),
        nx = -xi + nb;
      K.teil('Nische');
      K.box('dunkelholz', -xi, nx, -yi, -yi + 0.44, ZF, ZF + 0.1, 'x');
      H.schlauch(
        'rundholz',
        kurve(
          [
            [nx + 0.03, -yi + 0.42, ZF - 0.01],
            [nx + 0.055, -yi + 0.43, ZF + 0.6],
            [nx + 0.01, -yi + 0.41, ZF + 1.2],
            [nx + 0.045, -yi + 0.42, zW - 0.02],
          ],
          0.12
        ),
        t => 0.052 - 0.012 * t + 0.004 * Math.sin(t * 21),
        { seg: 10 }
      );
      K.box('dunkelholz', -xi, nx, -yi + 0.37, -yi + 0.43, ZF + 1.78, ZF + 1.86, 'x');
      D.bei([-xi + nb * 0.46, -yi, ZF + 1.18], 0, () => {
        D.kasten('bunt', 'creme', -0.19, 0.19, 0.006, 0.012, -0.56, 0.52, { vorn: 'rolle' });
        for (const z of [-0.57, 0.53])
          D.draht(
            'bunt',
            'kaffee',
            [
              [-0.22, 0.012, z],
              [0.22, 0.012, z],
            ],
            0.012,
            7
          );
        D.draht(
          'bunt',
          'wein',
          [
            [-0.17, 0.012, 0.53],
            [0, 0.008, 0.62],
            [0.17, 0.012, 0.53],
          ],
          0.002,
          4
        );
      });
      D.bei([-xi + nb * 0.74, -yi + 0.2, ZF + 0.1], 0, () => {
        D.rund(
          'glanz',
          'schwarz',
          [0, 0, 0],
          [
            [0.001, 0.003],
            [0.045, 0.003],
            [0.062, 0.05],
            [0.05, 0.11],
            [0.018, 0.16],
            [0.02, 0.19],
            [0.014, 0.19],
          ],
          16
        );
        // one twig in blossom
        const Z = kurve(
          [
            [0, 0, 0.17],
            [0.03, 0.01, 0.34],
            [-0.04, 0.02, 0.5],
            [0.06, 0.05, 0.68],
          ],
          0.05
        );
        D.draht('bunt', 'kaffee', Z, t => 0.005 - t * 0.0032, 5);
        D.draht(
          'bunt',
          'kaffee',
          kurve(
            [
              [0.0, 0.015, 0.41],
              [-0.1, 0.03, 0.5],
              [-0.14, 0.05, 0.62],
            ],
            0.05
          ),
          0.0025,
          4
        );
        [
          [0.03, 0.02, 0.33],
          [-0.03, 0.025, 0.47],
          [0.03, 0.045, 0.6],
          [0.06, 0.055, 0.68],
          [-0.08, 0.035, 0.49],
          [-0.14, 0.055, 0.61],
          [0.0, 0.03, 0.54],
        ].forEach((p, i) => D.bluete(p, 0.02, i % 3 ? 'rosa' : 'schnee', [0.2 * zit(i, 1), 0.9, 0.4], i, 'gelb', 5));
      });
      K.ball('gel_stein2', [-xi + nb * 0.2, -yi + 0.2, ZF + 0.14], 0.07, 0.8, 2, { knorrig: 5, s: [1.4, 1], rot: 0.5 });
      D.fertig('Nischenschmuck');
      fest.push([-xi, r2(nx + 0.09), -yi, r2(-yi + 0.46), 0, 0.4]);
      K.fl('Ausstattung', 'Bildnische mit Baumstamm', 1, 'Stück');
      // shelves on the left wall, one above the other and a hand's breadth aside
      K.teil('Stufenregal');
      const sy = klemm(0.18, -yi + 0.95, yi - 0.55);
      for (const [y0, l, z] of [
        [sy - 0.45, 0.8, 0.78],
        [sy - 0.05, 0.62, 1.08],
        [sy - 0.4, 0.62, 1.36],
      ])
        K.box('dunkelholz', -xi - 0.01, -xi + 0.24, y0, y0 + l, ZF + z, ZF + z + 0.024, 'y');
      for (const [y, z0, z1] of [
        [sy - 0.02, 0.8, 1.08],
        [sy + 0.2, 1.1, 1.36],
      ])
        K.box('dunkelholz', -xi, -xi + 0.22, y - 0.01, y + 0.01, ZF + z0, ZF + z1, 'z');
      const reg = (y, z, f) => D.bei([-xi + 0.12, y, ZF + z + 0.024], -90, f);
      const napf = (c, sw, r = 0.058) =>
        D.rund(
          'glanz',
          sw,
          c,
          [
            [0.001, 0.003],
            [r * 0.45, 0.003],
            [r * 0.5, 0.012],
            [r * 0.92, r * 0.62],
            [r, r * 1.05],
            [r * 0.94, r * 1.05],
            [r * 0.84, r * 0.6],
            [0.001, 0.016],
          ],
          16
        );
      reg(sy - 0.32, 0.78, () => {
        napf([0, 0, 0], 'rost');
        napf([0, 0, 0.022], 'rost');
        napf([-0.15, 0.01, 0], 'petrol', 0.064);
      });
      reg(sy + 0.16, 0.78, () => D.buecher([0, 0.07, 0], 0.24, 12, 0.25));
      reg(sy + 0.12, 1.08, () => {
        D.rund(
          'glanz',
          'wein',
          [0, 0, 0],
          [
            [0.001, 0.002],
            [0.036, 0.002],
            [0.036, 0.075],
            [0.038, 0.077],
            [0.036, 0.1],
            [0.001, 0.104],
          ],
          16
        );
        D.rund(
          'glanz',
          'schwarz',
          [-0.1, 0, 0],
          [
            [0.001, 0.002],
            [0.03, 0.002],
            [0.03, 0.06],
            [0.032, 0.062],
            [0.03, 0.08],
            [0.001, 0.083],
          ],
          16
        );
      });
      reg(sy + 0.4, 1.08, () => D.topfpflanze([0, 0, 0], 0.2, 'farn', 4, 'petrol'));
      reg(sy - 0.22, 1.36, () => D.kanne([0, 0, 0], 'emailgruen', 90, 0.8));
      reg(sy + 0.06, 1.36, () => napf([0, 0, 0], 'creme', 0.07));
      D.fertig('Teegerät');
      K.fl('Ausstattung', 'Stufenregal', 1, 'Stück');
      // the table: low, tea on it, cushions round it
      const tx = klemm(0.18, -xi + 1.2, xi - 0.9),
        ty = 0.06,
        tl = Math.min(1.05, o.w * 0.29),
        tb = 0.62;
      K.teil('Teetisch');
      K.box('dunkelholz', tx - tl / 2, tx + tl / 2, ty - tb / 2, ty + tb / 2, ZF + 0.295, ZF + 0.33, 'x');
      for (const i of [-1, 1]) {
        for (const j of [-1, 1])
          K.box(
            'dunkelholz',
            tx + i * (tl / 2 - 0.06) - 0.025,
            tx + i * (tl / 2 - 0.06) + 0.025,
            ty + j * (tb / 2 - 0.06) - 0.025,
            ty + j * (tb / 2 - 0.06) + 0.025,
            ZF,
            ZF + 0.295,
            'z'
          );
        K.box(
          'dunkelholz',
          tx - tl / 2 + 0.085,
          tx + tl / 2 - 0.085,
          ty + i * (tb / 2 - 0.06) - 0.012,
          ty + i * (tb / 2 - 0.06) + 0.012,
          ZF + 0.225,
          ZF + 0.29,
          'x'
        );
      }
      K.col(tx - tl / 2, tx + tl / 2, ty - tb / 2, ty + tb / 2, ZF, ZF + 0.33);
      fest.push([r2(tx - tl / 2), r2(tx + tl / 2), r2(ty - tb / 2), r2(ty + tb / 2), 0, 0.5]);
      K.fl('Ausstattung', 'Niedriger Tisch', 1, 'Stück');
      D.bei([tx, ty, ZF + 0.33], 0, () => {
        // a warmer with a light under the pot of iron
        D.rund(
          'glanz',
          'schwarz',
          [-0.02, 0.03, 0],
          [
            [0.05, 0],
            [0.066, 0.004],
            [0.062, 0.055],
            [0.07, 0.06],
          ],
          16
        );
        D.kerze([-0.02, 0.03, 0.002], 0.018, 0.017, 'wachs', 0.3);
        D.kanne([-0.02, 0.03, 0.061], 'schwarz', 25, 0.86);
        napf([0.24, 0.16, 0], 'petrol');
        napf([-0.27, -0.13, 0], 'rost');
        napf([0.2, -0.17, 0], 'creme');
        D.teller([-0.28, 0.15, 0], 'schwarz', 0.085);
        for (let i = 0; i < 5; i++)
          D.kugel(
            'bunt',
            ['salbei', 'rosa', 'creme'][i % 3],
            [-0.28 + Math.cos(i * 1.257) * 0.036, 0.15 + Math.sin(i * 1.257) * 0.036, 0.024],
            0.019,
            0.7,
            8
          );
        D.draht(
          'bunt',
          'stroh',
          [
            [0.05, -0.2, 0.004],
            [0.26, -0.235, 0.004],
          ],
          0.003,
          4
        );
      });
      D.fertig('Teegeschirr');
      [
        [tx, ty + 0.62, 'wellen', 3],
        [tx, ty - 0.62, 'wein', -4],
        [tx - tl / 2 - 0.36, ty, 'salbei', 92],
        [tx + tl / 2 + 0.36, ty + 0.03, 'wellen', 87],
      ].forEach(([x, y, sw, w], i) => {
        if (Math.abs(x) > xi - 0.25 || Math.abs(y) > yi - 0.22) return;
        D.bei([x, y, ZF + 0.052], w, () => D.kissen([0, 0, 0], 0.54, 0.5, 0.1, sw, 0, 90));
        eingebaut.push({
          art: 'sitzen',
          x: r2(x),
          y: r2(y),
          z: 0.1,
          label: 'Auf das Kissen setzen',
          d: null,
          i: -1,
          k: i + 1,
          fest: 'kissen' + i,
          eye: 0.82,
          yaw: Math.round(((((Math.atan2(tx - x, ty - y) * 180) / Math.PI) % 360) + 360) % 360),
          zu: [r2(x), r2(y)],
        });
      });
      // to lie down and look at the ceiling: a folded mat with a pillow under the round window
      D.gefaltet([MF.x + 0.12, -yi + 0.3, ZF + 0.006], 0.5, 0.36, 'sterne', 0);
      D.buchOffen([tx + tl / 2 + 0.3, ty - 0.56, ZF + 0.008], -24, 'tanne');
      D.fertig('Sitzkissen');
      // light: a globe of paper over the table, a floor lamp of paper beside the niche
      // (v25-sinn: on a batten where one runs over the table, else on the boards)
      const zL = stellen(-hw + 0.3, hw - 0.3, 0.46).some(x => Math.abs(x - tx) < 0.05) ? zW - 0.036 : zW - 0.01;
      D.pendel([tx, ty, zL], 0.34 + zL - zW + 0.036, 'papier', 0.2, 'ball');
      D.bei([nx + 0.36, -yi + 0.17, ZF + 0.006], 8, () => {
        const a = 0.1,
          h = 0.46;
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            D.kasten('bunt', 'kaffee', i * a - 0.008, i * a + 0.008, j * a - 0.008, j * a + 0.008, 0, h);
        for (const z of [0.05, h - 0.02]) {
          D.kasten('bunt', 'kaffee', -a, a, -a - 0.006, -a + 0.006, z, z + 0.014);
          D.kasten('bunt', 'kaffee', -a, a, a - 0.006, a + 0.006, z, z + 0.014);
          D.kasten('bunt', 'kaffee', -a - 0.006, -a + 0.006, -a, a, z, z + 0.014);
          D.kasten('bunt', 'kaffee', a - 0.006, a + 0.006, -a, a, z, z + 0.014);
        }
        D.kasten('leucht', 'papier', -a + 0.008, a - 0.008, -a + 0.008, a - 0.008, 0.064, h - 0.022);
        D.lampe([0, 0.16, 0.3], 0.8, 3.4);
      });
      fest.push([r2(nx + 0.24), r2(nx + 0.48), r2(-yi + 0.05), r2(-yi + 0.29), 0, 0.46]);
      D.fertig('Lichter');
      eingebaut.push({
        art: 'licht',
        x: r2(tx),
        y: r2(ty),
        z: r2(o.h - 0.55),
        label: 'Licht',
        d: null,
        i: -1,
        k: 7,
        fest: 'licht',
        farbe: 0xffc98a,
        weite: 4.6,
        staerke: 0.66,
        selbst: true,
        schalter: [r2(-hw + 0.16), r2(yi - 0.02), 1.12],
      });
      // on the deck: a cushion and a tray, sandals on the stone, lanterns at the corners, a chain that leads the rain down, a bell
      const kx = hw * 0.62;
      D.bei([kx, hd + 0.52, ZD + 0.05], 8, () => D.kissen([0, 0, 0], 0.52, 0.48, 0.1, 'rost', 0, 90));
      D.bei([kx - 0.52, hd + 0.5, ZD], -12, () => {
        D.kasten('bunt', 'nuss', -0.17, 0.17, -0.12, 0.12, 0, 0.012);
        for (const s of [-1, 1])
          D.kasten(
            'bunt',
            'nuss',
            -0.17,
            0.17,
            Math.min(s * 0.12, s * 0.108),
            Math.max(s * 0.12, s * 0.108),
            0.012,
            0.03
          );
        D.kanne([-0.06, 0.01, 0.012], 'petrol', 120, 0.62);
        D.rund(
          'glanz',
          'creme',
          [0.09, -0.02, 0.012],
          [
            [0.001, 0.003],
            [0.026, 0.003],
            [0.05, 0.05],
            [0.046, 0.05],
            [0.022, 0.012],
            [0.001, 0.01],
          ],
          14
        );
      });
      eingebaut.push({
        art: 'sitzen',
        x: r2(kx),
        y: r2(hd + 0.5),
        z: r2(ZD - ZF + 0.1),
        label: 'Auf den Steg setzen',
        d: null,
        i: -1,
        k: 6,
        fest: 'steg',
        eye: 0.72,
        yaw: 0,
        zu: [r2(kx), r2(hd + 0.5)],
      });
      for (const s of [-1, 1])
        D.bei([0.3 + s * 0.055, yv + 0.36, 0.312], 176 + s * 4, () => {
          D.kasten('bunt', 'eiche', -0.04, 0.04, -0.12, 0.12, 0.03, 0.045);
          for (const y of [-0.06, 0.05]) D.kasten('bunt', 'eiche', -0.036, 0.036, y - 0.012, y + 0.012, 0, 0.03);
          for (const e of [-1, 1])
            D.draht(
              'bunt',
              'wein',
              kurve(
                [
                  [0, 0.07, 0.046],
                  [e * 0.022, 0.03, 0.075],
                  [e * 0.036, -0.03, 0.046],
                ],
                0.03
              ),
              0.005,
              5
            );
        });
      for (const s of [-1, 1]) {
        const x = s * (hw + ES + 0.06),
          y = yv + 0.06,
          z = dach('v', x / ax, (y1r - y) / b, -0.1)[2];
        D.draht(
          'bunt',
          'eisen',
          [
            [x, y, z + 0.02],
            [x, y, z - 0.16],
          ],
          0.0025,
          4
        );
        D.laterne([x, y, z - 0.55], 'schwarz', 1.05, 0);
      }
      {
        const x = -(ax - 0.03),
          y = y1r - 0.03,
          z = dach('v', -1, 0)[2] - 0.08,
          n = Math.floor((z - 0.3) / 0.115);
        for (let i = 0; i < n; i++)
          D.rund(
            'glanz',
            'kupfer',
            [x, y, z - 0.115 * (i + 1)],
            [
              [0.014, 0],
              [0.034, 0.055],
              [0.031, 0.055],
              [0.012, 0.004],
            ],
            9
          );
        D.draht(
          'bunt',
          'kupfer',
          [
            [x, y, z],
            [x, y, 0.16],
          ],
          0.0028,
          4
        );
        D.rund(
          'bunt',
          'stein',
          [x, y, -0.02],
          [
            [0.2, 0],
            [0.25, 0.1],
            [0.235, 0.17],
            [0.19, 0.17],
            [0.15, 0.1],
            [0.001, 0.09],
          ],
          18
        );
        for (let i = 0; i < 9; i++)
          D.kugel(
            'bunt',
            i % 2 ? 'asche' : 'schnee',
            [x + Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), y + Math.sin(i * 2.4) * 0.05 * Math.sqrt(i), 0.095],
            0.032,
            0.7,
            7
          );
      }
      D.bei([hw * 0.05, yv - 0.02, zT], 0, () => {
        D.draht(
          'bunt',
          'creme',
          [
            [0, 0, 0],
            [0, 0, -0.12],
          ],
          0.0015,
          4
        );
        D.rund(
          'glanz',
          'petrol',
          [0, 0, -0.19],
          [
            [0.036, 0],
            [0.034, 0.03],
            [0.018, 0.062],
            [0.001, 0.07],
          ],
          14
        );
        D.draht(
          'bunt',
          'creme',
          [
            [0, 0, -0.13],
            [0, 0, -0.27],
          ],
          0.0012,
          4
        );
        D.kasten('bunt', 'rosa', -0.02, 0.02, -0.001, 0.001, -0.36, -0.27);
      });
      D.topfpflanze([-hw - ES + 0.3, yv - 0.22, ZD], 0.46, 'gras', 5, 'petrol');
      D.topfpflanze([hw + ES - 0.26, -hd * 0.2, ZD], 0.36, 'farn', 7, 'ton');
      D.fertig('Stegschmuck', { aussen: true });
      K.fl('Ausstattung', 'Textilien, Geschirr, Lampen, Kleines', 1, 'Satz');
    }
    // ---------------- colliders ----------------
    const zo = zW + 0.2;
    K.col(-hw, hw, -hd, -hd + WT, 0, zo);
    K.col(-hw, -hw + WT, -hd, hd, 0, zo);
    K.col(hw - WT, hw, -hd, hd, 0, zo);
    K.col(-hw, -pw - 0.02, hd - 0.1, hd, ZF - 0.1, zo);
    K.col(pw + 0.02, hw, hd - 0.1, hd, ZF - 0.1, zo);
    for (const [x, y, art] of POST) if (art === 'a') K.col(x - 0.06, x + 0.06, y - 0.06, y + 0.06, 0, zo);
    K.col(-hw - ES + 0.05, hw + ES - 0.05, -hd - 0.02, yv - 0.06, 0, 0.1);
    const R = HKIT.raum(T0, o, {
        hw: r2(xi),
        hd: r2(yi),
        zf: ZF,
        zh: r2(o.h),
        tuer: { a0: -pw, a1: pw, lw: pw },
        fenster: [],
        ver: EV,
        veranda: [r2(-hw - ES + 0.05), r2(hw + ES - 0.05), r2(hd + 0.02), r2(yv - 0.05)],
        fest,
        eingebaut,
      }),
      innen = HKIT.einrichten(K, o, R, [], id => HKIT.DINGE.finde(id)),
      first = ze + HR + 0.22,
      q = { nP: POST.length, nSp, nR, pw };
    return {
      typ: T0.id,
      o,
      parts: K.P,
      cols: K.C,
      walks: K.W,
      doors,
      foot: {
        hx: hw + ES,
        hy: hd,
        ver: EV,
        roof: [-ax, ax, y0r, y1r],
        door: [-pw, pw],
        bare: true,
        bareL: [[-hw - ES - 0.02, hw + ES + 0.02, -hd - 0.06, yv + 0.06]],
        bareX: 0,
        drape: false,
        klasse: 0,
        straeucher: null,
      },
      facts: {
        name: T0.name,
        kind: 'haus',
        grund: r2((o.w + 2 * ES) * (o.d + EV)),
        innen: r2(4 * xi * yi),
        raum: r2(o.w * o.d * o.h),
        wand: r2(zW),
        wandMittel: r2(zW),
        first: r2(first),
        dach: r2(mD),
        feuer: false,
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
        tief: 0.13,
        vor: 1.65,
      },
      list: K.L,
      extra: {},
      innen,
      licht: D.licht,
      lichtRaum: { box: [-hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, ZF - 0.03, zW + 0.02] },
      // by day the front stands open to the garden
      tag: { mehr: [{ c: [0, hd, ZF + hS / 2], n: [0, -1, 0], a: (2 * pw - 0.1) * hS, t: 1 }] },
      phasen: phasen(q, o, eing),
      bau: bauweise(q, o, eing, { hw, hd, ax, y0r, y1r, papier }),
      rat: () => [
        [
          'tipp',
          'teehaus',
          'Die Schiebewände schauen am besten in den ruhigsten Teil des Gartens, das runde Fenster auf einen einzelnen Baum.',
          `Das Dach steht rundherum ${Math.round((o.ueb + ES) * 100)} cm und mehr über: So bleibt das Papier trocken, ohne dass man die Läden zuziehen muss. Reispapier hält zwei bis drei Jahre, dann wird es an einem Nachmittag neu geklebt. Heizen kann man das Haus nicht: Es ist ein Zimmer für April bis Oktober.`,
        ],
      ],
    };
  }
  const phasen = (q, o, eing) => ({
    1: [
      'fundament',
      'Findlinge setzen',
      'Findlinge',
      `${q.nP} flache Findlinge auf je einen Eimer verdichteten Schotter setzen, alle mit Schnur und Schlauchwaage auf eine Höhe bringen. Jede Stütze wird später unten genau nach ihrem Stein ausgeformt.`,
    ],
    2: [
      'boden',
      'Schwellen, Boden und Steg',
      'Boden',
      'Die Schwellbalken liegen auf den Steinen, darauf die Lagerhölzer. Innen dichte Dielen, außen der Steg aus schmalen Brettern mit offener Fuge, einen Fingerbreit tiefer, damit kein Regen hineinläuft.',
    ],
    3: [
      'staender',
      'Stützen und Balken',
      'Stützen',
      'Die Stützen mit Zapfen in Schwelle und Rähm stecken, jeden Zapfen mit einem Holznagel sichern. Außen trägt der Traufbalken das weite Dach über dem Steg.',
    ],
    4: [
      'sparren',
      'Geschwungene Sparren',
      'Sparren',
      `${q.nSp} Sparren nach einer Schablone aussägen: an der Traufe flach, zum First steiler. Vier Gratsparren laufen in die Ecken und heben sie ein wenig an.`,
    ],
    5: [
      'dach',
      'Schalung und Holzschindeln',
      'Schindeln',
      `Schmale Bretter machen den Schwung mit. Darauf ${q.nR} Reihen Lärchenschindeln, jede überdeckt die vorige zu zwei Dritteln. First und Grate bekommen Bretter als Kappe.`,
    ],
    6: [
      'wand',
      'Lehmwände, Schiebewände',
      'Wände',
      `Hinten und links Lehm auf Schilfrohr, mit dem runden Fenster. Vorn und rechts laufen die Schiebewände in gewachsten Nuten${o.laeden === 'mit' ? ', davor die Läden auf eigener Schiene' : ''}. Zuletzt wird das Papier mit Reiskleister aufgezogen.`,
    ],
    8: [
      'innen',
      eing ? 'Matten und Bildnische' : 'Einrichtung',
      'Innen',
      'Die Binsenmatten auf Maß bestellen und dicht aneinander legen; betreten wird das Haus ohne Schuhe. In die Nische kommt ein Bild und ein einziger Zweig, mehr nicht.',
    ],
  });
  function bauweise(q, o, eing, x) {
    const BAND = 'Maßband',
      WW = 'Wasserwaage',
      AS = 'Akkuschrauber';
    return {
      das: 'Das Teehaus',
      R: [-x.ax, x.ax, x.y0r, x.y1r],
      platz: {
        titel: 'Platz finden, Steine aussuchen',
        was: 'Zu verschiedenen Tageszeiten auf einem Stuhl dort sitzen, wo das Haus stehen soll. Dann die Ecken abstecken. Flache Findlinge aussuchen, mindestens 30 cm breit.',
        achten: 'Vom Sitzplatz aus sieht man etwas Schönes und keinen Weg.',
        fehler: 'Den Platz nach dem Plan bestimmen statt nach dem Blick.',
        werkzeug: [BAND, 'Pflöcke und Schnur', WW],
        material: [`${q.nP} Findlinge`, 'Bauholz, gehobelt'],
        min: 120,
      },
      schritte: [
        {
          id: 'steine',
          ph: 1,
          titel: `${q.nP} Findlinge auf eine Höhe setzen`,
          was: 'Je ein Loch, 40 cm tief, mit Schotter füllen und stampfen. Den Stein daraufsetzen und mit dem Gummihammer festklopfen. Mit der Schlauchwaage überträgt man die Höhe.',
          achten: 'Kein Stein bewegt sich, wenn man auf seine Kante tritt.',
          fehler: 'Steine mit einer Mulde oben verwenden. Darin steht Wasser, und die Stütze fault.',
          werkzeug: ['Spaten', 'Stampfer', 'Gummihammer', 'Schlauchwaage'],
          material: ['Findlinge', 'Schotter'],
          min: 480,
          art: 'legen',
          fest: 'klopfen',
          aus: [['Findling', 'Findling']],
        },
        {
          id: 'schwelle',
          ph: 2,
          titel: 'Schwellbalken auflegen',
          was: 'Die Unterseite jedes Balkens nach dem Stein anzeichnen und ausstemmen, bis er satt aufliegt. An den Kreuzungen halb und halb überblatten, damit alle auf einer Höhe liegen.',
          achten: 'Unter keinem Balken lässt sich ein Blatt Papier durchziehen.',
          fehler: 'Unebenheiten mit Keilen ausgleichen. Sie lockern sich mit jedem Winter.',
          werkzeug: ['Stechbeitel', 'Handsäge', WW, 'Zirkel'],
          material: ['Balken Lärche 12 × 14 cm'],
          min: 480,
          leute: 3,
          art: 'legen',
          aus: [['Schwellbalken', 'Schwellbalken']],
        },
        {
          id: 'boden',
          ph: 2,
          titel: 'Boden und Steg legen',
          was: 'Zuerst die Lagerhölzer, dann innen die Dielen dicht an dicht. Außen die schmalen Bretter mit 7 mm Fuge, verdeckt von unten geschraubt. Zum Schluss den großen Trittstein vor den Steg legen.',
          achten: 'Barfuß über den Steg gehen: keine Kante, kein Schraubenkopf.',
          fehler: 'Den Steg auf gleicher Höhe wie den Boden bauen. Dann drückt der Wind Regen hinein.',
          werkzeug: ['Akku-Kreissäge', AS, 'Abstandsklötze', WW],
          material: ['Dielen 27 mm', 'Lärchenbretter 9 cm', 'Trittsteine'],
          min: 600,
          art: 'legen',
          aus: [
            ['Lagerholz', 'Lagerholz', { je: 2 }],
            ['Diele', 'Dielen', { je: 4 }],
            ['Stegdiele', 'Stegbretter', { je: 6 }],
            ['Trittstein', 'Trittstein', { kg: 60 }],
          ],
        },
        {
          id: 'stuetzen',
          ph: 3,
          titel: 'Stützen in die Schwellen zapfen',
          was: 'Jede Stütze hat unten und oben einen Zapfen. Einstecken, mit dem Lot ausrichten, mit zwei Latten abstützen. Die Holznägel erst einschlagen, wenn alles steht.',
          achten: 'Beide Diagonalen im Raum sind gleich lang.',
          fehler: 'Die Holznägel zu früh setzen. Danach lässt sich nichts mehr ausrichten.',
          werkzeug: ['Lot', 'Holzhammer', WW, 'Latten'],
          material: ['Stützen 12 × 12 cm', 'Stützen 10 × 10 cm', 'Holznägel, zwei je Zapfen'],
          min: 420,
          leute: 3,
          aus: [['Stütze', 'Stütze']],
        },
        {
          id: 'balken',
          ph: 3,
          titel: 'Rähm und Traufbalken aufsetzen',
          was: 'Die Balken von oben auf die Zapfen setzen und mit dem Holzhammer eintreiben. Der Traufbalken liegt weiter außen und tiefer: Auf ihm ruht das weite Dach.',
          achten: 'Alle Balken schließen dicht an die Stützen, kein Licht scheint durch.',
          fehler: 'Einen Balken an einem Ende ganz einschlagen. Er verkantet; immer abwechselnd klopfen.',
          sicher: 'Zu dritt heben und vom Gerüst arbeiten.',
          werkzeug: ['Holzhammer', 'Gerüst', WW],
          material: ['Rähm 12 × 12 cm', 'Traufbalken 10 × 12 cm'],
          min: 300,
          leute: 3,
          aus: [
            ['Rähm', 'Rähm'],
            ['Traufbalken', 'Traufbalken'],
          ],
        },
        {
          id: 'sparren',
          ph: 4,
          titel: 'First, Grate und Sparren stellen',
          was: 'Den Firstbalken auf zwei Stützen in die Mitte heben. Die vier Gratsparren an ihn lehnen, dann ist das Dach ausgesteift. Die geschwungenen Sparren folgen paarweise von der Mitte zu den Ecken.',
          achten: 'Eine dünne Leiste über die Sparren gelegt berührt jeden und biegt sich gleichmäßig.',
          fehler: 'Die Schablone nur einmal prüfen. Nach dem dritten Sparren noch einmal vergleichen.',
          werkzeug: ['Stichsäge', 'Schablone', AS, 'Gerüst'],
          material: ['Sparren 6 × 9 cm', 'Gratsparren 8 × 14 cm', 'Firstbalken'],
          min: 840,
          leute: 4,
          aus: [
            ['Gratsparren', 'Gratsparren'],
            ['Firstbalken', 'Firstbalken', { je: 'alles' }],
            ['Sparren', 'Sparren', { je: 2 }],
          ],
        },
        {
          id: 'schalung',
          ph: 5,
          titel: 'Das geschwungene Dach verschalen',
          was: 'Bretter von 8 cm Breite quer über die Sparren nageln, von der Traufe zum First. Rundherum das Traufbrett anbringen.',
          achten: 'Die Rundung ist auch von der Seite gesehen glatt, ohne Knick.',
          fehler: 'Breite Bretter nehmen, weil es schneller geht. Sie liegen im Schwung hohl.',
          werkzeug: ['Hammer', 'Akku-Kreissäge', 'Dachleiter'],
          material: ['Bretter 20 × 80 mm', 'Traufbretter'],
          min: 540,
          art: 'legen',
          aus: [
            ['Dachschalung', 'Dachfläche', { kg: 85 }],
            ['Traufbrett', 'Traufbrett'],
          ],
        },
        {
          id: 'schindeln',
          ph: 5,
          titel: `${q.nR} Reihen Schindeln decken`,
          was: 'Unten doppelt beginnen. Jede Schindel bekommt zwei Nägel, knapp über der Kante der nächsten Reihe, so sieht man keinen. Zwischen den Schindeln bleiben 3 mm, denn sie quellen bei Regen.',
          achten: 'Nirgends liegt eine Fuge über einer Fuge der beiden Reihen darunter.',
          fehler: 'Verzinkte Nägel nehmen. Lärche wird davon schwarz; Edelstahl ist richtig.',
          sicher: 'Nasse Schindeln sind glatt: Dachleiter einhängen und sichern.',
          werkzeug: ['Schindelhammer', 'Dachleiter', 'Schnur'],
          material: ['Lärchenschindeln', 'Edelstahlnägel, zwei je Schindel', 'Gratbretter'],
          min: 1440,
          art: 'legen',
          aus: [
            ['Holzschindel', 'Schindelfläche', { kg: 160 }],
            ['Gratbrett', 'Grat und First', { je: 2 }],
          ],
        },
        {
          id: 'decke',
          ph: 6,
          titel: 'Decke einziehen',
          was: 'Schmale Leisten quer unter die Balken, darauf dünne Bretter mit der schönsten Maserung nach unten. Zuerst die Decke, dann die Wände: So tropft kein Lehm auf fertiges Holz.',
          achten: 'Vom Boden aus sieht man keine Schraube.',
          fehler: 'Die Bretter fest verschrauben. Lose aufgelegt können sie arbeiten.',
          werkzeug: ['Feinsäge', AS, 'Leiter'],
          material: ['Deckenbretter 12 mm', 'Leisten'],
          min: 300,
          innen: true,
          aus: [['Decke', 'Deckenbretter', { je: 6 }]],
        },
        {
          id: 'lehm',
          ph: 6,
          titel: 'Lehmwände und rundes Fenster',
          was: 'Schilfrohrmatten zwischen die Stützen spannen, Lehm in drei Lagen auftragen und mit dem Schwamm glätten. Der runde Fensterrahmen sitzt schon vorher fest, der Putz läuft bis an sein Holz. Unten schützt eine Schalung aus Brettern.',
          achten: 'Die letzte Lage ist überall gleich dunkel, dann trocknet sie ohne Flecken.',
          fehler: 'Alle Lagen an einem Tag. Jede braucht ein paar Tage, sonst reißt die obere.',
          werkzeug: ['Kelle', 'Schwammbrett', 'Tacker', 'Zirkel'],
          material: ['Schilfrohrmatten', 'Lehmputz', 'Rundfenster', 'Sockelbretter'],
          min: 960,
          warten: 168,
          fest: null,
          aus: [
            ['Lehmwand', 'Lehmwand', { je: 'gruppe', kg: 210, lager: 'schuett' }],
            ['Mondfenster', 'Rundfenster', { je: 'alles', kg: 24 }],
            ['Sockelbrett', 'Sockelbretter', { je: 8 }],
          ],
        },
        {
          id: 'schirme',
          ph: 6,
          titel: 'Feste Schiebewände einsetzen',
          was: `Unten und oben Nuten in die Schienen fräsen und mit Kerzenwachs einreiben. Den Schirm oben tief hineinheben, dann unten einsetzen: So lässt er sich jederzeit herausnehmen.${x.papier ? ' Das Papier mit Reiskleister von außen aufziehen und mit Wasser besprühen; beim Trocknen wird es straff.' : ''}`,
          achten: 'Mit einem Finger lässt sich jede Wand verschieben.',
          fehler: 'Die Nut oben zu flach fräsen. Dann bekommt man den Schirm nicht hinein.',
          werkzeug: ['Oberfräse', 'Hobel', 'Pinsel', 'Sprühflasche'],
          material: ['Schirme', x.papier ? 'Reispapier und Kleister' : 'Glas', 'Schienen'],
          min: 600,
          aus: [
            ['Schiene', 'Schienen', { je: 'alles', kg: 18 }],
            ['Schirm', 'Schirm', { je: 'gruppe', kg: 9 }],
            [
              'Schirmfüllung',
              x.papier ? 'Papier' : 'Glas',
              { je: 'gruppe', kg: x.papier ? 0.3 : 14, lager: x.papier ? 'klein' : 'glas' },
            ],
            ['Oberlicht', 'Oberlicht', { je: 'alles', kg: 7 }],
            ['Ladenschiene', 'Schiene für die Läden', { je: 'alles', kg: 6 }],
          ],
        },
        {
          id: 'tuer',
          ph: 6,
          titel: 'Bewegliche Wände und Läden einhängen',
          was: `Die beiden mittleren Wände laufen in der vorderen Nut und verschwinden hinter den äußeren.${o.laeden === 'mit' ? ' Die Läden aus schrägen Lamellen hängen davor und schließen das Haus im Winter und bei Sturm.' : ''}`,
          achten: 'Geschlossen ist die Fuge in der Mitte überall gleich schmal.',
          fehler: 'Bei feuchtem Wetter abhobeln. Im Sommer klappert dann alles.',
          werkzeug: ['Hobel', 'Kerzenwachs'],
          material: ['2 Schiebewände', ...(o.laeden === 'mit' ? ['2 Läden'] : [])],
          min: 180,
          tuer: true,
          aus: [],
        },
        ...(eing
          ? [
              {
                id: 'matten',
                ph: 8,
                titel: 'Matten, Nische und Regal',
                was: 'Die Matten dicht aneinander legen, jede Reihe um eine halbe Matte versetzt. In der Ecke die Bildnische mit einem krummen, geschälten Stamm. Das Regal steht in Stufen an der Lehmwand.',
                achten: 'Zwischen den Matten passt nicht einmal eine Münze.',
                fehler: 'Mit Schuhen darübergehen. Binsen brechen und lassen sich nicht reparieren.',
                werkzeug: ['Feinsäge', AS, WW],
                material: ['Binsenmatten', 'Bohle für die Nische', 'krummer Stamm', 'Regalbretter'],
                min: 300,
                innen: true,
                art: 'legen',
                aus: [
                  ['Matte', 'Matten', { je: 'alles', kg: 60, lager: 'platten' }],
                  ['Nische', 'Bildnische', { je: 'alles', kg: 38 }],
                  ['Stufenregal', 'Stufenregal', { je: 'alles', kg: 9 }],
                  ['Teetisch', 'Teetisch', { je: 'alles', kg: 12 }],
                ],
              },
              {
                id: 'wohnen',
                ph: 8,
                titel: 'Tee kochen',
                was: 'Kissen um den Tisch, ein Bild in die Nische, ein Zweig in die Vase. Die Papierkugel über dem Tisch hat eine LED-Lampe mit 12 Volt. An die Dachecke kommt die Regenkette: Sie führt das Wasser in eine Schale.',
                achten: 'Beim ersten Regen auf dem Steg sitzen und zuhören.',
                fehler: 'Den Raum füllen. Ein Teehaus lebt davon, dass wenig darin steht.',
                werkzeug: ['Leiter', 'Haken und Schnur'],
                material: ['Kissen', 'Teegeschirr', 'Lampen 12 Volt', 'Regenkette'],
                min: 120,
                innen: true,
                fest: null,
                aus: [
                  ['Nischenschmuck', 'Bild und Vase', { je: 'alles', kg: 3, lager: 'klein' }],
                  ['Teegerät', 'Teegerät', { je: 'alles', kg: 5, lager: 'klein' }],
                  ['Teegeschirr', 'Teegeschirr', { je: 'alles', kg: 3, lager: 'klein' }],
                  ['Sitzkissen', 'Sitzkissen', { je: 'alles', kg: 5, lager: 'klein' }],
                  ['Lichter', 'Papierlampen', { je: 'alles', kg: 2, lager: 'klein' }],
                  ['Stegschmuck', 'Laternen, Regenkette, Töpfe', { je: 'alles', kg: 24, lager: 'klein' }],
                ],
              },
            ]
          : []),
      ],
    };
  }
  return { typ, baue };
})();
