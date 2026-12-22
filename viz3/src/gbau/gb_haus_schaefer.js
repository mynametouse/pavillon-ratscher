// ===================== natur-haeuser 1: the shepherd's wagon (HSCHAEFER, pure) =====================
// A room on wheels as it is built today after the old ones: two bearers on two axles, a floor of joists and boards, a light frame, bent ribs
// that carry a barrel roof of boards and tin – no ridge, no rafters. The door is in the gable (+y), the drawbar at the other end. Its
// weight stands on the four wheels and on four jacks under the corners, all on slabs: nothing is poured.
//   x across the wagon, y along it, z up; zf the floor (82 cm over the ground: three steps and the sill)
import { HKIT } from './gb_haus_kit.js';
import { GGDATEN } from '../gg/gg_dinge_daten.js';
export const HSCHAEFER = (() => {
  const { r2, r3, bretter, frei, stellen, rnd, zit, TAU } = HKIT;
  const CL = 0.022, // cladding
    F = 0.06, // frame
    IN = 0.014, // the boards inside
    T = CL + F + IN,
    RAD_R = 0.36, // the wheels
    ZB = 0.03; // the slabs' top
  const typ = H => ({
    id: 'schaeferwagen',
    name: 'Schäferwagen',
    gruppe: 'Häuser',
    kind: 'haus',
    ganz: true,
    text: 'Zimmer auf Rädern mit rundem Blechdach: Koje am Ende, kleiner Holzofen, Tisch am Fenster. Steht auf Platten, ohne Fundament, und lässt sich umsetzen.',
    def: H({
      w: 2.3,
      d: 4.8,
      h: 1.95,
      dach: 'bogen',
      neig: 0,
      ueb: 0.13,
      deck: 'blech',
      wand: 'deckel',
      farbe: 'gruen',
      tuer: 'einfach',
      fenster: 'eins',
      veranda: 0,
      fund: 'platten',
      regen: false,
      innen: 'wagen',
      raeder: 'holz',
      haut: 'blech',
      laeden: 'mit',
    }),
    gr: [
      ['klein', 2.1, 3.6],
      ['mittel', 2.3, 4.8],
      ['groß', 2.4, 6.2],
    ],
    lim: { w: [2, 2.5], d: [3.2, 7], h: [1.85, 2.1] },
    fest: ['dach', 'first', 'neig', 'deck', 'tuerpos', 'regen'],
    wahl: [
      {
        k: 'raeder',
        name: 'Räder',
        def: 'holz',
        opt: [
          { id: 'holz', name: 'Holzspeichen', text: 'Eiche mit Eisenreifen' },
          { id: 'eisen', name: 'Eisen', text: 'von einer alten Maschine' },
          { id: 'gummi', name: 'Gummi', text: 'zum Umziehen auf der Straße' },
        ],
      },
      {
        k: 'haut',
        name: 'Dachhaut',
        def: 'blech',
        opt: [
          { id: 'blech', name: 'Stehfalzblech', text: '' },
          { id: 'well', name: 'Wellblech', text: '' },
          { id: 'schindel', name: 'Schindeln', text: '' },
        ],
      },
      {
        k: 'laeden',
        name: 'Fensterläden',
        def: 'mit',
        opt: [
          { id: 'mit', name: 'mit', text: '' },
          { id: 'ohne', name: 'ohne', text: '' },
        ],
      },
    ],
    // a porch longer than 1.6 m would tip the wagon forward
    passe(r) {
      if (r.veranda > 1.6) r.veranda = 1.6;
      r.deck = r.haut === 'well' ? 'well' : r.haut === 'schindel' ? 'schindel' : 'blech';
    },
  });
  // ---------------------------------------------------------------- the wheels ----------------------------------------------------------------
  function rad(K, H, x, y, zA, art, i) {
    const R = RAD_R,
      kreis = (r, n) => Array.from({ length: n }, (_, k) => [x, y + Math.cos((TAU * k) / n) * r, zA + Math.sin((TAU * k) / n) * r]),
      hoch = n => k => [0, Math.cos((TAU * k) / n), Math.sin((TAU * k) / n)],
      s = x > 0 ? 1 : -1;
    K.teil('Rad', i);
    if (art === 'gummi') {
      // a small lorry tyre on a steel disc
      const S = [];
      for (let k = 0; k <= 10; k++) {
        const a = (Math.PI * k) / 10;
        S.push([R - 0.085 + Math.sin(a) * 0.085, -Math.cos(a) * 0.09]);
      }
      const M = (p, m) => {
        const T0 = H.sammler(),
          n = 28;
        for (let k = 0; k < n; k++) {
          const a = (TAU * k) / n,
            b = (TAU * (k + 1)) / n;
          for (let j = 0; j + 1 < p.length; j++) {
            const P = (q, w) => [x + q[1] * s, y + Math.cos(w) * q[0], zA + Math.sin(w) * q[0]],
              nr = w => [0, Math.cos(w), Math.sin(w)],
              q0 = p[j],
              q1 = p[j + 1],
              dr = q1[0] - q0[0],
              dz = q1[1] - q0[1],
              l = Math.hypot(dr, dz) || 1,
              N = w => {
                const v = nr(w);
                return [(-dr / l) * s, (v[1] * dz) / l, (v[2] * dz) / l];
              };
            const E = s > 0 ? [P(q0, a), P(q0, b), P(q1, b), P(q1, a)] : [P(q1, a), P(q1, b), P(q0, b), P(q0, a)];
            T0.eck4(...E, s > 0 ? [N(a), N(b), N(b), N(a)] : [N(a), N(b), N(b), N(a)], [a, 0], [b, 0], [b, 0.2], [a, 0.2]);
          }
        }
        return H.koerper(m, T0);
      };
      M(S, 'reifen');
      K.pipe('stahl', 'x', [x, y, zA], 0.13, R - 0.085, { cap: true, seg: 24 });
      K.pipe('ofen', 'x', [x + s * 0.05, y, zA], 0.09, 0.07, { cap: true, seg: 14 });
      return;
    }
    const n = 28;
    if (art === 'eisen') {
      // a flat iron rim, two rows of thin spokes
      H.leiste('ofen', kreis(R - 0.007, n), [0.09, 0.014], hoch(n), { zu: true });
      H.leiste('ofen', kreis(R - 0.03, n), [0.02, 0.03], hoch(n), { zu: true });
      K.pipe('ofen', 'x', [x, y, zA], 0.17, 0.05, { cap: true, seg: 14 });
      for (let k = 0; k < 14; k++) {
        const a = (TAU * (k + 0.5)) / 14,
          e = k % 2 ? 0.06 : -0.06;
        H.stange('ofen', [x + e, y + Math.cos(a) * 0.045, zA + Math.sin(a) * 0.045], [x + e * 0.15, y + Math.cos(a) * (R - 0.03), zA + Math.sin(a) * (R - 0.03)], 0.008, 6);
      }
      return;
    }
    // felloes of oak under an iron tyre, twelve spokes, a turned hub with iron rings
    H.leiste('ofen', kreis(R - 0.005, n), [0.066, 0.01], hoch(n), { zu: true });
    H.leiste('radholz', kreis(R - 0.04, n), [0.06, 0.06], hoch(n), { zu: true });
    for (let k = 0; k < 12; k++) {
      const a = (TAU * (k + 0.5)) / 12;
      H.stab(
        'radholz',
        [x + s * 0.012, y + Math.cos(a) * 0.06, zA + Math.sin(a) * 0.06],
        [x, y + Math.cos(a) * (R - 0.065), zA + Math.sin(a) * (R - 0.065)],
        [0.042, 0.03],
        { n: [0, -Math.sin(a), Math.cos(a)] }
      );
    }
    K.pipe('radholz', 'x', [x, y, zA], 0.2, 0.072, { cap: true, seg: 14 });
    for (const e of [-0.085, 0.085]) K.pipe('ofen', 'x', [x + e, y, zA], 0.022, 0.076, { cap: true, seg: 14 });
    K.pipe('ofen', 'x', [x + s * 0.12, y, zA], 0.05, 0.034, { cap: true, seg: 10 });
  }
  // ---------------------------------------------------------------- the wagon ----------------------------------------------------------------
  function baue(K, T0, o) {
    const H = HKIT.von(K),
      hw = o.w / 2,
      hd = o.d / 2,
      ver = o.veranda || 0,
      y0 = -hd,
      y1 = hd,
      y2 = hd + ver,
      zA = ZB + RAD_R, // axle
      zT0 = zA + 0.165, // the bearers' underside
      zT1 = zT0 + 0.16,
      zJ1 = zT1 + 0.08, // joists
      zf = r3(zJ1 + 0.027),
      zu = zf - 0.125, // the cladding's foot: it covers the joists
      zE = zf + o.h, // the wall plate's top
      // the arch: its underside through the walls' outer line, st higher in the middle
      st = 0.15 * o.w + 0.09,
      Ru = (hw * hw + st * st) / (2 * st),
      zc = zE + st - Ru,
      RIPPE = 0.09,
      SCH = 0.019,
      Rs = Ru + RIPPE, // the sheathing's underside
      Rb = Rs + SCH + 0.003, // the skin
      ov = o.ueb,
      wE = Math.asin((hw + ov) / (Ru + 0.05)), // the arch's end
      ogv = 0.3, // the roof's overhang in front (over the steps) and behind
      ogh = 0.14,
      ya = y0 - ogh,
      yb = y2 + ogv,
      hoehe = (r, x) => zc + Math.sqrt(Math.max(0, r * r - x * x)),
      bogen = (r, y, n = 24, w0 = -wE, w1 = wE) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const a = w0 + ((w1 - w0) * i) / n;
          return [Math.sin(a) * r, y, zc + Math.cos(a) * r];
        }),
      radial = (n = 24, w0 = -wE, w1 = wE) => i => {
        const a = w0 + ((w1 - w0) * i) / n;
        return [Math.sin(a), 0, Math.cos(a)];
      },
      fass = o.wand === 'deckel' ? 'fassV' : 'fassH',
      ofenDa = o.innen !== 'leer';
    // ---------------- 1: where it stands, the undercarriage ----------------
    K.phase(1);
    const yR = [y0 + Math.max(0.7, o.d * 0.2), y2 - Math.max(0.75, (o.d + ver) * 0.2)],
      xR = hw - 0.085,
      yS = [y0 + 0.16, y2 - 0.16],
      xS = hw - 0.24,
      fuesse = [...yR.flatMap(y => [-xR, xR].map(x => [x, y, 0.42])), ...yS.flatMap(y => [-xS, xS].map(x => [x, y, 0.3]))];
    K.teil('Standplatte');
    if (o.fund === 'beton') {
      K.box('beton', -hw - 0.1, hw + 0.1, y0 - 0.1, y2 + 0.1, -0.05, ZB, 'x');
      K.fl('Fundament', 'Betonplatte 15 cm', (o.w + 0.2) * (o.d + ver + 0.2));
    } else {
      for (const [x, y, q] of fuesse) {
        if (o.fund === 'schraub') K.pipe('stahl', 'z', [x, y, ZB / 2 - 0.01], ZB + 0.02, q * 0.22, { cap: true, seg: 14 });
        else K.box(o.fund === 'punkt' ? 'beton' : 'platte', x - q / 2, x + q / 2, y - q / 2, y + q / 2, -0.03, ZB, 'x');
      }
      K.fl('Fundament', o.fund === 'schraub' ? 'Schraubfundamente' : o.fund === 'punkt' ? 'Punktfundamente (Betonsteine)' : 'Gehwegplatten im Kiesbett', fuesse.length, 'Stück');
    }
    yR.forEach((y, j) => {
      K.teil('Achse', j);
      H.stange('stahl', [-xR - 0.03, y, zA], [xR + 0.03, y, zA], 0.024, 8);
      K.teil('Achsschemel', j);
      K.box('holz', -0.62, 0.62, y - 0.065, y + 0.065, zA + 0.024, zT0, 'x');
      for (const s of [-1, 1]) K.box('ofen', s * 0.42 - 0.025, s * 0.42 + 0.025, y - 0.072, y + 0.072, zA - 0.03, zT0 + 0.004, 'z', { cast: false });
      [-xR, xR].forEach((x, i) => rad(K, H, x, y, zA, o.raeder, j * 2 + i));
    });
    K.holz('Tragwerk', 'Achsschemel', [13, 14], 1.24, 2);
    K.fl('Tragwerk', o.raeder === 'eisen' ? 'Eisenräder Ø 72 cm, gebraucht' : o.raeder === 'gummi' ? 'Gummibereifte Räder mit Felge' : 'Speichenräder Ø 72 cm, Eiche mit Eisenreifen', 4, 'Stück');
    K.fl('Tragwerk', 'Achsen mit Drehschemel, Stahl', 2, 'Stück');
    // chocks before and behind one wheel of each side
    K.teil('Radkeil');
    for (const x of [-xR, xR])
      for (const s of [-1, 1])
        K.prism('holz', 'x', x - 0.05, x + 0.05, [
          [yR[1] + s * 0.36, ZB],
          [yR[1] + s * 0.2, ZB],
          [yR[1] + s * 0.29, ZB + 0.1],
          [yR[1] + s * 0.36, ZB + 0.1],
        ]);
    K.teil('Längsträger');
    for (const x of [-0.5, 0.5]) K.box('holz', x - 0.05, x + 0.05, y0 + 0.04, y2 - 0.04, zT0, zT1, 'y');
    K.holz('Tragwerk', 'Längsträger Lärche', [10, 16], o.d + ver - 0.08, 2);
    // jacks under the corners: a threaded bar in a tube, a foot plate
    K.teil('Stütze');
    for (const y of yS)
      for (const x of [-xS, xS]) {
        K.box('stahl', x - 0.07, x + 0.07, y - 0.07, y + 0.07, ZB, ZB + 0.008, null);
        K.pipe('stahl', 'z', [x, y, (ZB + zT1) / 2], zT1 - ZB, 0.016, { seg: 8 });
        K.pipe('ofen', 'z', [x, y, zT1 - 0.19], 0.38, 0.026, { seg: 10 });
      }
    K.fl('Tragwerk', 'Kurbelstützen', 4, 'Stück');
    // the drawbar at the back: two bars from the front axle to an eye, let down onto a block of wood
    K.teil('Deichsel');
    const yD = y0 - 0.98;
    for (const s of [-1, 1]) H.stab('holz', [s * 0.4, yR[0] - 0.05, zA + 0.09], [s * 0.035, yD + 0.05, 0.25], [0.07, 0.09]);
    H.stab('holz', [-0.27, y0 - 0.05, zA + 0.02], [0.27, y0 - 0.05, zA + 0.02], [0.06, 0.06]);
    K.box('ofen', -0.05, 0.05, yD - 0.06, yD + 0.2, 0.22, 0.29, 'y');
    H.schlauch('ofen', Array.from({ length: 12 }, (_, k) => [0, yD - 0.13 + Math.cos((TAU * k) / 12) * 0.06, 0.255 + Math.sin((TAU * k) / 12) * 0.06]), 0.014, { zu: true, seg: 6 });
    K.pipe('stamm', 'z', [0, yD + 0.1, 0.105], 0.21, 0.11, { seg: 12 });
    K.pipe('scheitend', 'z', [0, yD + 0.1, 0.2125], 0.008, 0.108, { cap: true, seg: 12 });
    K.holz('Tragwerk', 'Deichsel', [7, 9], 1.7, 2);
    // ---------------- 2: the floor ----------------
    K.phase(2);
    K.teil('Querbalken');
    const jy = stellen(y0 + 0.05, y2 - 0.05, 0.52);
    for (const y of jy) K.box('holz', -hw + 0.03, hw - 0.03, y - 0.03, y + 0.03, zT1, zJ1, 'x');
    K.holz('Boden', 'Querbalken', [6, 8], o.w - 0.06, jy.length);
    K.teil('Diele');
    // boards along the wagon, no two of one width
    for (const [p, q, i] of bretter(-hw + CL, hw - CL, 0.135, 0.003, 11))
      K.box('boden', p, q, y0 + CL, y1 - CL, zJ1, zf - rnd(i, 5) * 0.0015, 'y', { cast: false });
    K.fl('Boden', 'Dielen 27 mm', (o.w - 2 * CL) * (o.d - 2 * CL));
    K.fl('Boden', 'Bodendämmung Holzfaser 8 cm', (o.w - 0.1) * o.d);
    K.walk(-hw + T - 0.02, hw - T + 0.02, y0 + T - 0.02, y1 + 0.03, zf);
    // ---------------- openings ----------------
    const dbl = o.tuer === 'doppel' || o.tuer === 'doppelglas',
      glasT = o.tuer === 'glas' || o.tuer === 'doppelglas',
      dW = dbl ? 1.2 : 0.74,
      dH = r2(Math.min(1.9, o.h + st - 0.16)),
      door = { a0: -dW / 2, a1: dW / 2, s: zf, h: zf + dH },
      s0 = zf + 0.82,
      s1 = zf + Math.min(1.5, o.h - 0.38),
      WIN = [],
      win = (wall, a, b, lo = s0, hi = s1, x = {}) => WIN.push(Object.assign({ wall, a0: a - b / 2, a1: a + b / 2, s: lo, h: hi, w: b }, x)),
      yT = Math.min(0.55, hd * 0.24); // the table's window
    if (o.fenster === 'eins') {
      win('r', yT, 0.7);
      win('l', o.d > 4.2 ? 0.2 : 0, 0.7);
    } else if (o.fenster === 'zwei') {
      for (const w of ['l', 'r']) for (const a of [-hd + 0.85, w === 'l' && hd > 2 ? 0.25 : hd - 1.35]) win(w, a, 0.62);
      win('h', 0, 0.6, zf + 1.15, zf + 1.62);
    } else if (o.fenster === 'band') {
      const l = Math.min(2.2, o.d - 1.9);
      win('r', 0.1, l, zf + 0.95, zf + Math.min(1.5, o.h - 0.36), { n: 3 });
      win('l', 0.1, 0.7);
    } else if (o.fenster === 'tief') {
      win('h', 0, Math.min(1.5, o.w - 0.6), zf + 0.62, zf + o.h - 0.02, { n: 2, gross: true });
      win('r', yT, 0.7);
      win('l', 0.2, 0.7);
    }
    // a box of a wall: along it a0 … a1, from depth p to q (0 the outer face, growing inwards), z0 … z1
    const wb = (m, w, a0, a1, p, q, z0, z1, g, x) => {
      if (w === 'v') K.box(m, a0, a1, y1 - q, y1 - p, z0, z1, g, x);
      else if (w === 'h') K.box(m, a0, a1, y0 + p, y0 + q, z0, z1, g, x);
      else if (w === 'l') K.box(m, -hw + p, -hw + q, a0, a1, z0, z1, g, x);
      else K.box(m, hw - q, hw - p, a0, a1, z0, z1, g, x);
    };
    // ---------------- 3: the frame ----------------
    K.phase(3);
    let pfosten = 0,
      klad = 0;
    for (const w of ['l', 'r']) {
      const ops = WIN.filter(q => q.wall === w),
        i0 = y0 + CL,
        i1 = y1 - CL;
      K.teil('Schwelle', w);
      wb('holz', w, i0, i1, CL, CL + F, zf, zf + F, 'y');
      K.teil('Rähm', w);
      wb('holz', w, i0, i1, CL, CL + F, zE - F, zE, 'y');
      K.teil('Pfosten', w);
      const xs = new Set([r3(i0 + F / 2), r3(i1 - F / 2)]);
      for (const q of ops) {
        xs.add(r3(q.a0 - F / 2));
        xs.add(r3(q.a1 + F / 2));
      }
      for (const [a, b] of frei(i0 + F, i1 - F, ops.map(q => [q.a0 - F, q.a1 + F]))) if (b - a > 0.75) for (const y of stellen(a, b, 0.68).slice(1, -1)) xs.add(r3(y));
      for (const y of xs) wb('holz', w, y - F / 2, y + F / 2, CL, CL + F, zf + F, zE - F, 'z');
      pfosten += xs.size;
      K.teil('Riegel', w);
      for (const q of ops) {
        wb('holz', w, q.a0, q.a1, CL, CL + F, q.s - F, q.s, 'y');
        wb('holz', w, q.a0, q.a1, CL, CL + F, q.h, q.h + F, 'y');
      }
    }
    for (const w of ['v', 'h']) {
      K.teil('Pfosten', w);
      const ops = w === 'v' ? [door] : WIN.filter(q => q.wall === w),
        xs = [-hw + CL + F / 2, hw - CL - F / 2, ...ops.flatMap(q => [q.a0 - F / 2, q.a1 + F / 2])];
      if (w === 'h' && !ops.length) xs.push(0);
      for (const x of xs) wb('holz', w, x - F / 2, x + F / 2, CL, CL + F, zf, hoehe(Ru, Math.abs(x) + F / 2) - 0.002, 'z');
      pfosten += xs.length;
      K.teil('Riegel', w);
      for (const q of ops) {
        wb('holz', w, q.a0, q.a1, CL, CL + F, q.h, q.h + F, 'x');
        if (w === 'h') wb('holz', w, q.a0, q.a1, CL, CL + F, q.s - F, q.s, 'x');
      }
      for (const [a, b] of frei(-hw + CL + F, hw - CL - F, ops.map(q => [q.a0 - F, q.a1 + F]))) {
        if (w === 'h' && !ops.length) {
          wb('holz', w, a, -F / 2, CL, CL + F, zf + 0.95, zf + 0.95 + F, 'x');
          wb('holz', w, F / 2, b, CL, CL + F, zf + 0.95, zf + 0.95 + F, 'x');
        } else if (b - a > 0.2) wb('holz', w, a, b, CL, CL + F, zf + 0.95, zf + 0.95 + F, 'x');
      }
    }
    K.holz('Wände', 'Pfosten', [6, 6], o.h - 2 * F, pfosten);
    K.holz('Wände', 'Schwelle und Rähm', [6, 6], o.d - 2 * CL, 4);
    K.holz('Wände', 'Riegel', [6, 6], 0.75, 2 * WIN.length + 5);
    // the porch's two posts carry the front of the roof
    if (ver) {
      K.teil('Verandapfosten');
      for (const s of [-1, 1]) K.box('trim', s * (hw - 0.055) - 0.04, s * (hw - 0.055) + 0.04, y2 - 0.1, y2 - 0.02, zf, hoehe(Ru, hw - 0.055) + 0.01, 'z');
      K.holz('Veranda', 'Pfosten', [8, 8], o.h, 2);
      K.teil('Kopfband');
      for (const s of [-1, 1]) H.stab('trim', [s * (hw - 0.055), y2 - 0.09, zE - 0.42], [s * (hw - 0.055), y2 - 0.45, zE - 0.06], [0.05, 0.06]);
      K.teil('Fußpfette');
      for (const s of [-1, 1]) K.box('trim', s * (hw - 0.055) - 0.035, s * (hw - 0.055) + 0.035, y1, y2, zE - 0.07, zE, 'y');
      K.holz('Veranda', 'Fußpfette', [7, 7], ver, 2);
    }
    // ---------------- 4: the ribs ----------------
    K.phase(4);
    const rip = [...stellen(y0 + CL + 0.03, y1 - CL - 0.03, 0.62), ...(ver ? stellen(y1, y2 - 0.06, 0.62).slice(1) : [])];
    K.teil('Bogenspant');
    for (const y of rip) H.leiste('holz', bogen(Ru + RIPPE / 2, y, 18, -wE + 0.03, wE - 0.03), [0.05, RIPPE], radial(18, -wE + 0.03, wE - 0.03));
    const lB = 2 * wE * (Ru + RIPPE / 2);
    K.fl('Dach', 'Bogenspanten, aus Leisten verleimt 5 × 9 cm', rip.length, 'Stück');
    // ---------------- 5: sheathing, skin, arched boards ----------------
    K.phase(5);
    K.teil('Dachschalung');
    const nS = Math.round((2 * wE * Rs) / 0.105);
    for (let i = 0; i < nS; i++) {
      const a = -wE + (2 * wE * (i + 0.5)) / nS,
        r = Rs + SCH / 2,
        b = (2 * wE * r) / nS;
      H.stab('schal', [Math.sin(a) * r, ya, zc + Math.cos(a) * r], [Math.sin(a) * r, yb, zc + Math.cos(a) * r], [b + 0.001, SCH], { n: [Math.sin(a), 0, Math.cos(a)] });
    }
    K.fl('Dach', 'Dachschalung (Nut und Feder 19 mm)', lB * (yb - ya));
    K.fl('Dach', 'Dachdämmung Holzfaser 6 cm', lB * o.d);
    K.teil('Dachhaut');
    const mR = 'dach_' + (o.haut === 'well' ? 'well' : o.haut === 'schindel' ? 'schindel' : 'blech'),
      wS = wE + 0.035;
    H.flaeche(mR, (u, v) => { const a = -wS + 2 * wS * u; return [Math.sin(a) * Rb, yb + 0.02 + (ya - yb - 0.04) * v, zc + Math.cos(a) * Rb]; }, 30, 1, { dick: 0.004, uv: (s, t) => [t, s] });
    K.fl('Dach', o.haut === 'well' ? 'Wellblech, rund gebogen' : o.haut === 'schindel' ? 'Bitumenschindeln' : 'Stehfalzblech', (lB + 0.1) * (yb - ya + 0.04));
    if (o.haut === 'blech') {
      // standing seams over the arch
      K.teil('Stehfalz');
      const n = Math.max(3, Math.round((yb - ya) / 0.53));
      for (let i = 1; i < n; i++) H.leiste(mR, bogen(Rb + 0.013, ya + ((yb - ya) * i) / n, 24, -wS, wS), [0.007, 0.026], radial(24, -wS, wS));
    }
    K.teil('Bogenblende');
    for (const y of [ya - 0.008, yb + 0.008]) {
      H.leiste('trim', bogen(Rs - 0.035, y, 26, -wE, wE), [0.024, 0.13], radial(26, -wE, wE));
      H.leiste('trim', bogen(Rs - 0.108, y, 26, -wE, wE), [0.032, 0.022], radial(26, -wE, wE));
    }
    K.fl('Dach', 'Bogenblenden, aus Brettern gesägt', 2, 'Stück');
    K.teil('Traufbrett');
    for (const s of [-1, 1]) {
      const a = s * (wE + 0.004),
        r = Rs - 0.03,
        n = [Math.cos(a) * s, 0, -Math.sin(a) * s];
      H.stab('trim', [Math.sin(a) * r + n[0] * 0.012, ya, zc + Math.cos(a) * r + n[2] * 0.012], [Math.sin(a) * r + n[0] * 0.012, yb, zc + Math.cos(a) * r + n[2] * 0.012], [0.1, 0.022], { n });
    }
    K.holz('Dach', 'Traufbrett', [2.2, 10], yb - ya, 2);
    // ---------------- 6: cladding, lining, windows, door ----------------
    K.phase(6);
    const oben = x => hoehe(Rs - 0.004, x), // up to the sheathing
      deckel = o.wand === 'deckel',
      seite = oben(hw) - 0.004;
    for (const w of ['l', 'r', 'v', 'h']) {
      const lang = w === 'l' || w === 'r',
        A0 = lang ? y0 : -hw,
        A1 = lang ? y1 : hw,
        ops = (w === 'v' ? [Object.assign({}, door, { s: zu })] : WIN.filter(q => q.wall === w)).map(q => Object.assign({}, q)),
        // stretches of boards: beside, under and over the openings
        felder = [];
      const zs = new Set([A0, A1]);
      for (const q of ops) {
        zs.add(q.a0);
        zs.add(q.a1);
      }
      const Z = [...zs].sort((a, b) => a - b);
      for (let i = 0; i + 1 < Z.length; i++) {
        const m = (Z[i] + Z[i + 1]) / 2,
          q = ops.find(e => m > e.a0 && m < e.a1);
        if (!q) felder.push([Z[i], Z[i + 1], zu, null]);
        else {
          if (q.s > zu + 0.02) felder.push([Z[i], Z[i + 1], zu, q.s]);
          felder.push([Z[i], Z[i + 1], q.h, null]);
        }
      }
      const zo = (a, z1) => (z1 != null ? z1 : lang ? seite : oben(a)),
        // a board standing in the wall with its head cut to the arch
        brett = (m, a, b, p, q, z0, z1, x) => {
          if (lang || z1 != null) return wb(m, w, a, b, p, q, z0, zo(0, z1), 'z', x);
          const lo = w === 'v' ? y1 - q : y0 + p,
            hi = w === 'v' ? y1 - p : y0 + q;
          K.prism(m, 'y', lo, hi, [
            [a, z0],
            [b, z0],
            [b, zo(b, z1)],
            ...(a < -0.02 && b > 0.02 ? [[0, zo(0, z1)]] : []),
            [a, zo(a, z1)],
          ], x);
        };
      let k = w.charCodeAt(0);
      for (const [a, b, z0, z1] of felder) {
        k++;
        if (deckel) {
          K.teil('Schalung', w);
          const B = bretter(a, b, 0.155, 0.012, k);
          for (const [p, q, i] of B) brett(fass, p, q, 0.004 * rnd(i, k), CL, z0, z1);
          K.teil('Deckleiste', w);
          for (let i = 0; i + 1 < B.length; i++) {
            const c = (B[i][1] + B[i + 1][0]) / 2;
            brett(fass, c - 0.024 - rnd(i, k + 2) * 0.004, c + 0.024, -0.018, 0.004, z0, z1, { cast: false });
          }
        } else {
          // lying boards: each a little proud of the one above it
          K.teil('Schalung', w);
          const zt = lang || z1 != null ? zo(0, z1) : Math.max(oben(a), oben(b), a < 0 && b > 0 ? oben(0) : 0),
            q = o.wand === 'block' ? 0.115 : 0.14;
          for (const [p, r] of bretter(z0, zt, q, o.wand === 'block' ? 0.004 : 0.001, k, 0.03)) {
            // under the arch: as wide as the arch is at the board's upper edge
            const x = lang || z1 != null ? null : Math.sqrt(Math.max(0, (Rs - 0.004) ** 2 - (Math.min(r, zt) - zc) ** 2)),
              A = x == null ? a : Math.max(a, -x),
              E = x == null ? b : Math.min(b, x);
            if (E - A < 0.03) continue;
            if (o.wand === 'block') wb(fass, w, A, E, 0, CL, p, r, lang ? 'y' : 'x');
            else {
              const lauf = [
                  [0, p - 0.012],
                  [0.012, r],
                  [CL, r],
                  [CL, p - 0.012],
                ],
                L = lauf.map(([d, z]) => [w === 'v' ? y1 - d : w === 'h' ? y0 + d : w === 'l' ? -hw + d : hw - d, z]);
              K.prism(fass, lang ? 'y' : 'x', A, E, L, { g: 'h' });
            }
          }
        }
        klad += (b - a) * ((z1 != null ? z1 : lang ? seite : oben((a + b) / 2)) - z0);
      }
      // the boards inside
      K.teil('Innenschalung', w);
      const iA = lang ? y0 + T - IN : -hw + T - IN,
        iE = lang ? y1 - T + IN : hw - T + IN,
        iop = (w === 'v' ? [door] : WIN.filter(q => q.wall === w)).map(q => [q.a0 - 0.02, q.a1 + 0.02, q]),
        innenO = a => (lang ? hoehe(Rs - 0.002, hw - T) : hoehe(Rs - 0.002, a));
      for (const [a, b, i] of bretter(iA, iE, 0.118, 0, k + 40)) {
        const m = (a + b) / 2,
          op = iop.find(e => m > e[0] && m < e[1]),
          tief = IN - 0.0008 - 0.002 * rnd(i, k);
        const st1 = (lo, hi) => {
          if (hi - lo < 0.02) return;
          const u = CL + F,
            v = CL + F + tief;
          if (lang) wb('schal', w, a, b, u, v, lo, Math.min(hi, innenO(0)), 'z', { cast: false });
          else {
            const l0 = w === 'v' ? y1 - v : y0 + u,
              l1 = w === 'v' ? y1 - u : y0 + v;
            K.prism('schal', 'y', l0, l1, [
              [a, lo],
              [b, lo],
              [b, Math.min(hi, innenO(b))],
              [a, Math.min(hi, innenO(a))],
            ], { cast: false });
          }
        };
        if (!op) st1(zf, 99);
        else {
          if (op[2].s > zf + 0.05) st1(zf, op[2].s);
          st1(op[2].h, 99);
        }
      }
    }
    K.fl('Wände', o.wand === 'deckel' ? 'Boden-Deckel-Schalung (senkrecht)' : o.wand === 'stulp' ? 'Stülpschalung (waagerecht)' : 'Profilbretter (waagerecht)', klad * 1.1);
    K.fl('Wände', 'Innenschalung Fichte 14 mm', klad * 0.95);
    K.fl('Wände', 'Wanddämmung Holzfaser 6 cm', klad * 0.9);
    // corner boards
    K.teil('Eckbrett');
    for (const sx of [-1, 1])
      for (const y of [y0, y1]) {
        const sy = y > 0 ? 1 : -1,
          bx = (p, q) => [Math.min(p, q), Math.max(p, q)];
        K.box('trim', ...bx(sx * hw, sx * (hw + 0.02)), ...bx(y + sy * 0.02, y - sy * 0.07), zu - 0.01, seite - 0.01, 'z', { cast: false });
        K.box('trim', ...bx(sx * (hw - 0.07), sx * hw), ...bx(y, y + sy * 0.02), zu - 0.01, oben(hw - 0.02) - 0.012, 'z', { cast: false });
      }
    // windows: frame, cross, pane, casing, a sill that sheds water, shutters on strap hinges
    WIN.forEach((q, i) => {
      const w = q.wall,
        n = q.n || (q.w > 0.6 ? 2 : 1),
        c = { cast: false };
      K.teil('Fensterrahmen', i);
      const fr = (a, b, z0, z1, p = CL + 0.004, t = CL + 0.05) => wb('trimw', w, a, b, p, t, z0, z1, null, c);
      fr(q.a0, q.a1, q.s, q.s + 0.045);
      fr(q.a0, q.a1, q.h - 0.045, q.h);
      fr(q.a0, q.a0 + 0.045, q.s + 0.045, q.h - 0.045);
      fr(q.a1 - 0.045, q.a1, q.s + 0.045, q.h - 0.045);
      for (let k = 1; k < n; k++) {
        const a = q.a0 + ((q.a1 - q.a0) * k) / n;
        fr(a - 0.022, a + 0.022, q.s + 0.045, q.h - 0.045);
      }
      if (!q.gross) fr(q.a0 + 0.045, q.a1 - 0.045, q.s + (q.h - q.s) * 0.62 - 0.011, q.s + (q.h - q.s) * 0.62 + 0.011, CL + 0.014, CL + 0.036);
      K.teil('Fensterscheibe', i);
      wb('glas', w, q.a0 + 0.045, q.a1 - 0.045, CL + 0.022, CL + 0.03, q.s + 0.045, q.h - 0.045, null, { glass: true });
      K.teil('Futter', i);
      for (const [a, b, z0, z1] of [
        [q.a0 - 0.02, q.a0, q.s - 0.02, q.h + 0.02],
        [q.a1, q.a1 + 0.02, q.s - 0.02, q.h + 0.02],
        [q.a0, q.a1, q.h, q.h + 0.02],
        [q.a0 - 0.05, q.a1 + 0.05, q.s - 0.024, q.s],
      ])
        wb('schal', w, a, b, CL + 0.05, T + (z1 === q.s ? 0.06 : 0.012), z0, z1, null, c);
      K.teil('Fasche', i);
      for (const [a, b, z0, z1] of [
        [q.a0 - 0.065, q.a0 + 0.012, q.s - 0.012, q.h + 0.012],
        [q.a1 - 0.012, q.a1 + 0.065, q.s - 0.012, q.h + 0.012],
        [q.a0 - 0.085, q.a1 + 0.085, q.h - 0.012, q.h + 0.075],
      ])
        wb('trim', w, a, b, -0.034, 0.002, z0, z1, null, c);
      wb('trim', w, q.a0 - 0.1, q.a1 + 0.1, -0.06, 0.002, q.h + 0.075, q.h + 0.093, null, c);
      wb('trim', w, q.a0 - 0.09, q.a1 + 0.09, -0.065, CL, q.s - 0.045, q.s - 0.01, null, c);
      K.fl('Türen und Fenster', `Fenster ${Math.round(q.w * 100)} × ${Math.round((q.h - q.s) * 100)} cm${q.gross ? ' (fest verglast)' : ''}`, 1, 'Stück');
      if (o.laeden === 'mit' && !q.gross && !q.n) {
        // open shutters: four boards, two battens, a small sag each
        K.teil('Fensterladen', i);
        const lb = q.w / 2 - 0.005;
        for (const s of [-1, 1]) {
          const a = s < 0 ? q.a0 - 0.075 - lb : q.a1 + 0.075,
            dz = zit(i * 2 + s, 9) * 0.004,
            R = w === 'l' || w === 'r' ? [y0, y1] : [-hw, hw];
          if (a < R[0] + 0.04 || a + lb > R[1] - 0.04) continue;
          for (const [p, r, k] of bretter(a, a + lb, 0.09, 0.003, i * 7 + s)) wb('laden', w, p, r, -0.052, -0.034, q.s + 0.004 + dz + rnd(k, i) * 0.003, q.h - 0.006 + dz, 'z');
          for (const z of [q.s + 0.09, q.h - 0.13]) {
            wb('laden', w, a + 0.012, a + lb - 0.012, -0.066, -0.052, z + dz, z + dz + 0.055, null, c);
            const h = s < 0 ? [a + lb - 0.13, a + lb + 0.02] : [a - 0.02, a + 0.13];
            wb('ofen', w, h[0], h[1], -0.072, -0.066, z + dz + 0.018, z + dz + 0.036, null, c);
          }
        }
        K.fl('Türen und Fenster', 'Klappläden mit Langbändern', 1, 'Paar');
      }
    });
    // the door: lining, casing, threshold, leaves that open outwards
    K.teil('Türfutter');
    for (const [a, b, z0, z1] of [
      [door.a0 - 0.03, door.a0, zf, door.h + 0.03],
      [door.a1, door.a1 + 0.03, zf, door.h + 0.03],
      [door.a0, door.a1, door.h, door.h + 0.03],
    ])
      wb('trim', 'v', a, b, 0.002, T + 0.01, z0, z1, null, { cast: false });
    for (const [a, b, z0, z1] of [
      [door.a0 - 0.09, door.a0 - 0.004, zf - 0.02, door.h + 0.01],
      [door.a1 + 0.004, door.a1 + 0.09, zf - 0.02, door.h + 0.01],
      [door.a0 - 0.11, door.a1 + 0.11, door.h + 0.006, door.h + 0.095],
    ])
      wb('trim', 'v', a, b, -0.03, 0.004, z0, z1, null, { cast: false });
    K.teil('Türschwelle');
    wb('eiche', 'v', door.a0, door.a1, -0.03, T, zJ1 + 0.002, zf + 0.006, 'x', { cast: false });
    const lw = dbl ? dW / 2 : dW,
      leaf = (x, dir, key) => ({ key, x, y: y1 - 0.02, dir, w: lw, z0: zf + 0.006, z1: door.h, sign: dir, glass: glasT && !dbl ? true : glasT, out: true, teile: blatt(lw, dH - 0.006, dir, glasT, dbl && dir < 0) }),
      doors = dbl ? [leaf(-dW / 2, 1, 'a'), leaf(dW / 2, -1, 'b')] : [leaf(-dW / 2, 1, 'a')];
    K.fl('Türen und Fenster', `${dbl ? 'Doppeltür' : 'Tür'}${glasT ? ' mit Glas' : ''} ${Math.round(dW * 100)} × ${Math.round(dH * 100)} cm`, 1, 'Stück');
    // ---------------- 7: porch and steps ----------------
    K.phase(7);
    if (ver) {
      K.teil('Verandadiele');
      for (const [p, q, i] of bretter(y1 + 0.004, y2, 0.13, 0.006, 31)) K.box('boden', -hw, hw, p, q, zJ1, zf - 0.004 - rnd(i, 3) * 0.002, 'x');
      K.fl('Veranda', 'Terrassendielen', o.w * ver);
      K.walk(-hw, hw, y1, y2, zf);
      K.teil('Blende');
      for (const s of [-1, 1]) K.box('trim', s > 0 ? hw - 0.002 : -hw - 0.018, s > 0 ? hw + 0.018 : -hw + 0.002, y1, y2, zu, zJ1, 'y');
      K.box('trim', -hw, hw, y2 - 0.002, y2 + 0.018, zu, zJ1, 'x');
      K.teil('Geländer');
      const gl = (a, b) => {
        // along x at the front, along y at the sides; slim uprights, a hand rail one can lean on
        const quer = Math.abs(a[0] - b[0]) > 0.01,
          L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = Math.max(1, Math.round(L / 0.11));
        const bx = (m, p, q, d, z0, z1) => {
          const lo = Math.min(p, q),
            hi = Math.max(p, q);
          if (quer) K.box(m, lo, hi, a[1] - d, a[1] + d, z0, z1, null);
          else K.box(m, a[0] - d, a[0] + d, lo, hi, z0, z1, null);
        };
        const p0 = quer ? a[0] : a[1],
          p1 = quer ? b[0] : b[1];
        bx('trim', p0, p1, 0.035, zf + 0.88, zf + 0.915);
        bx('trim', p0, p1, 0.018, zf + 0.09, zf + 0.13);
        for (let i = 1; i < n; i++) {
          const p = p0 + ((p1 - p0) * i) / n;
          bx('trim', p - 0.014, p + 0.014, 0.012, zf + 0.13, zf + 0.88);
        }
        if (quer) K.col(Math.min(p0, p1), Math.max(p0, p1), a[1] - 0.04, a[1] + 0.04, zf, zf + 0.92);
        else K.col(a[0] - 0.04, a[0] + 0.04, Math.min(p0, p1), Math.max(p0, p1), zf, zf + 0.92);
      };
      for (const s of [-1, 1]) {
        gl([s * (hw - 0.055), y1], [s * (hw - 0.055), y2 - 0.1]);
        gl([s * 0.46, y2 - 0.06], [s * (hw - 0.095), y2 - 0.06]);
        K.box('trim', s * 0.46 - 0.035, s * 0.46 + 0.035, y2 - 0.095, y2 - 0.025, zf, zf + 0.95, 'z');
      }
      K.fl('Veranda', 'Geländer, Handlauf 90 cm hoch', 2 * ver + o.w - 0.9, 'm');
    }
    // three steps between two strings, a rail on the right for the hand
    K.teil('Treppe');
    const n = 4,
      st0 = zf / n,
      tief = 0.25,
      tb = Math.max(0.78, dW + 0.06) / 2;
    for (let i = 1; i < n; i++) {
      const y = y2 + (n - i) * tief - tief + 0.03,
        z = i * st0;
      K.box('boden', -tb, tb, y, y + tief + 0.02, z - 0.035, z - rnd(i, 8) * 0.002, 'x');
      K.walk(-tb, tb, y - 0.01, y + tief + 0.02, z);
    }
    for (const s of [-1, 1]) {
      H.stab('holz', [s * (tb + 0.02), y2 + 0.03, zf - 0.13], [s * (tb + 0.02), y2 + (n - 1) * tief + 0.06, 0.06], [0.04, 0.2]);
      K.box('platte', s * (tb + 0.02) - 0.1, s * (tb + 0.02) + 0.1, y2 + (n - 1) * tief - 0.12, y2 + (n - 1) * tief + 0.12, -0.03, 0.02, 'x');
    }
    const hl = tb + 0.045;
    K.teil('Handlauf');
    H.stab('holz', [hl, y2 + (n - 1) * tief - 0.03, 0.02], [hl, y2 + (n - 1) * tief - 0.03, st0 + 0.86], [0.045, 0.045]);
    H.schlauch('eiche', HKIT.kurve([[hl, y2 + (n - 1) * tief + 0.09, st0 + 0.84], [hl, y2 + (n - 1) * tief - 0.03, st0 + 0.885], [hl, y2 + 0.3, zf + 0.78], [hl, y2 + 0.02, zf + 0.9], [hl, y2 + (ver ? -0.06 : -0.005), zf + 0.915]], 0.09), 0.019, { seg: 8 });
    K.holz('Boden', 'Treppenwangen', [4, 20], 1.15, 2);
    K.holz('Boden', 'Trittstufen', [27, 3.5], 2 * tb, n - 1);
    // ---------------- 8: what is built in: stove, berth, a shelf along the wall ----------------
    const xi = hw - T,
      yi0 = y0 + T,
      yi1 = y1 - T,
      kt = o.d >= 4 ? 1.24 : 1.0, // the berth's depth
      kz = 0.62,
      eingebaut = [],
      fest = [];
    let O = null;
    if (ofenDa) {
      K.phase(8);
      const ox = -xi + 0.34,
        oy = yi1 - 0.46;
      K.teil('Hitzeschutz');
      K.box('zink', -xi + 0.035, -xi + 0.039, oy - 0.42, oy + 0.42, zf + 0.06, zf + 1.35, null, { cast: false });
      for (const dy of [-0.36, 0.36]) for (const z of [0.2, 1.2]) K.pipe('stahl', 'x', [-xi + 0.018, oy + dy, zf + z], 0.036, 0.01, { seg: 6 });
      O = H.ofen(ox, oy, zf, hoehe(Rb, ox), [1, 0], { b: 0.4, t: 0.34, h: 0.6, zi: hoehe(Rs, ox) - 0.012 });
      K.fl('Ausstattung', 'Kleiner Holzofen 4 kW mit Ofenrohr, Dachdurchführung und Hitzeschutz', 1, 'Satz');
      fest.push([ox - 0.2, ox + 0.2, oy - 0.22, oy + 0.22, 0, 0.9]);
      eingebaut.push({ art: 'ofen', x: r2(ox + 0.6), y: r2(oy), z: 0.35, label: 'Kleiner Ofen', d: null, i: -1, k: 0, fest: 'ofen', flue: [r2(O.flue[0]), r2(O.flue[1]), r2(O.flue[2] - zf)], ofen: [r2(ox), r2(oy)] });
      // the berth across the end: a box with two drawers and a wood hatch, a mattress, a rolled blanket, a board against the draught
      K.teil('Koje');
      const kv = yi0 + kt;
      K.box('moebel', -xi, xi, kv - 0.03, kv, zf, zf + kz - 0.06, 'x');
      K.box('moebel', -xi, xi, yi0, kv, zf + kz - 0.1, zf + kz - 0.075, 'x', { cast: false });
      K.box('moebel', -xi, xi, kv - 0.035, kv + 0.012, zf + kz - 0.09, zf + kz + 0.05, 'x');
      for (const s of [-1, 1]) {
        K.box('moebel', s * 0.52 - 0.42, s * 0.52 + 0.42, kv, kv + 0.016, zf + 0.09, zf + kz - 0.16, 'x');
        H.schlauch('ofen', HKIT.kurve([[s * 0.52 - 0.055, kv + 0.016, zf + 0.33], [s * 0.52 - 0.045, kv + 0.045, zf + 0.33], [s * 0.52 + 0.045, kv + 0.045, zf + 0.33], [s * 0.52 + 0.055, kv + 0.016, zf + 0.33]], 0.03), 0.006, { seg: 6 });
      }
      K.teil('Matratze');
      polster(H, 'leinen', -xi + 0.02, xi - 0.02, yi0 + 0.02, kv - 0.045, zf + kz - 0.075, zf + kz + 0.085, 0.045);
      polster(H, 'decke', -xi + 0.62, xi - 0.012, yi0 + 0.06, kv - 0.02, zf + kz + 0.07, zf + kz + 0.118, 0.022, 3);
      polster(H, 'leinen', -xi + 0.07, -xi + 0.5, yi0 + 0.14, kv - 0.2, zf + kz + 0.075, zf + kz + 0.2, 0.06, 5);
      K.fl('Ausstattung', 'Koje mit Matratze und zwei Schubladen', 1, 'Satz');
      K.col(-xi, xi, yi0, kv, zf, zf + kz + 0.05);
      fest.push([-xi, xi, -hd + T, kv, 0, kz + 0.1]);
      eingebaut.push(
        { art: 'liegen', x: 0, y: r2(yi0 + kt / 2), z: r2(kz + 0.1), label: 'In die Koje legen', d: null, i: -1, k: 1, fest: 'koje', eye: r2(kz + 0.36), yaw: 90, zu: [0, r2(kv + 0.4)] },
        { art: 'sitzen', x: 0.35, y: r2(kv - 0.18), z: r2(kz + 0.08), label: 'Auf die Koje setzen', d: null, i: -1, k: 2, fest: 'koje', eye: r2(kz + 0.84), yaw: 0, zu: [0.35, r2(kv + 0.35)] }
      );
      // a board under the roof along the right wall, on iron brackets
      K.teil('Wandbord');
      const zb = 1.62,
        yb0 = yi0 + kt + 0.1,
        yb1 = Math.min(yi1 - 0.25, yb0 + 1.9);
      K.box('moebel', xi - 0.19, xi, yb0, yb1, zf + zb, zf + zb + 0.024, 'y');
      for (const y of [yb0 + 0.2, yb1 - 0.2]) H.leiste('ofen', [[xi - 0.17, y, zf + zb - 0.004], [xi - 0.05, y, zf + zb - 0.02], [xi - 0.006, y, zf + zb - 0.06], [xi - 0.004, y, zf + zb - 0.17]], [0.02, 0.005], [0, 0, 1]);
    }
    // ---------------- colliders: the walls, the undercarriage ----------------
    const zo = zE + 0.2;
    for (const s of [-1, 1]) K.col(s > 0 ? hw - T : -hw, s > 0 ? hw : -hw + T, y0, y1, 0, zo);
    K.col(-hw, hw, y0, y0 + T, 0, zo);
    K.col(-hw, door.a0, y1 - T, y1, 0, zo);
    K.col(door.a1, hw, y1 - T, y1, 0, zo);
    K.col(-hw, hw, y0, y2 - 0.12, 0, zf - 0.3);
    if (ver) for (const s of [-1, 1]) K.col(s * (hw - 0.055) - 0.04, s * (hw - 0.055) + 0.04, y2 - 0.1, y2 - 0.02, zf, zo);
    K.col(-0.12, 0.12, yD, y0, 0, 0.4);
    // ---------------- the loose things ----------------
    const xT = xi - 0.34,
      R = HKIT.raum(T0, o, {
        kind: null,
        hw: r2(xi),
        hd: r2(hd - T),
        zf,
        zh: r2(o.h),
        tuer: { a0: door.a0, a1: door.a1, lw },
        fenster: WIN.map(q => ({ wand: q.wall, a0: q.a0, a1: q.a1, s: r2(q.s - zf), h: r2(q.h - zf) })),
        ver,
        veranda: ver ? [-hw + 0.1, hw - 0.1, y1 + 0.02, y2 - 0.12] : null,
        ofen: O ? { x: O.x, y: O.y, r: [O.r[0], O.r[1], O.r[2], O.r[3], 0, 0.9], auf: [1, 0] } : null,
        regal: ofenDa ? [{ r: [xi - 0.19, xi, yi0 + kt + 0.1, Math.min(yi1 - 0.25, yi0 + kt + 2)], z: 1.644, wand: 'r' }] : [],
        fest,
        eingebaut,
      }),
      platz = yi1 - (yi0 + kt), // between the berth and the front wall
      satz = [
        { d: platz > 2.1 ? 'tisch-holz' : 'beistelltisch', x: r2(platz > 2.1 ? xT : xi - 0.24), y: r2(platz > 2.1 ? Math.max(yi0 + kt + 0.72, yT) : yi0 + kt + 0.62), az: 0 },
        { d: 'hocker', x: r2(xi - 0.95), y: r2(Math.max(yi0 + kt + 0.55, yT - 0.2)), az: 180 },
        ...(platz > 2.6 ? [{ d: 'bauernstuhl', x: r2(xi - 0.36), y: r2(Math.max(yi0 + kt + 0.72, yT) + 0.86), az: 270 }] : []),
        { d: 'petroleumlampe', x: r2(xi - 0.2), y: r2((platz > 2.1 ? Math.max(yi0 + kt + 0.72, yT) : yi0 + kt + 0.62) - 0.16), az: 0, z: platz > 2.1 ? 0.74 : 0.55 },
        { d: 'becher', x: r2(xi - 0.42), y: r2((platz > 2.1 ? Math.max(yi0 + kt + 0.72, yT) : yi0 + kt + 0.62) + 0.1), az: 20, z: platz > 2.1 ? 0.74 : 0.55 },
        { d: 'buecher', x: r2(xi - 0.1), y: r2(yi0 + kt + 0.45), az: 0, z: 1.644 },
        { d: 'korb', x: r2(xi - 0.12), y: r2(yi0 + kt + 0.98), az: 0, z: 1.644 },
        { d: 'holzkiste', x: r2(-xi + 0.25), y: r2(yi1 - 1.22), az: 180 },
        { d: 'sturmlaterne', x: r2(xi - 0.1), y: r2(yi0 + kt + 1.38), az: 0, z: 1.644 },
        { d: 'teppich', x: -0.1, y: r2(yi0 + kt + 0.72), az: 0 },
        { d: 'wasserkessel', x: r2(-xi + 0.4), y: r2(yi1 - 0.5), az: 200, z: 0.66 },
        ...(ver >= 1.2 ? [{ d: 'laterne', x: r2(-hw + 0.24), y: r2(y1 + 0.25), az: 60 }, { d: 'topfpflanze', x: r2(hw - 0.42), y: r2(y1 + 0.42), az: 120 }] : []),
      ],
      ding = id => GGDATEN.byId.get(id) || null,
      innen = HKIT.einrichten(K, o, R, satz, ding);
    // ---------------- facts ----------------
    const first = hoehe(Rb, 0),
      kg = Math.round(((o.d + ver * 0.6) * o.w * 105 + o.d * 2 * 75 + 260) / 50) * 50;
    return {
      typ: T0.id,
      o,
      parts: K.P,
      cols: K.C,
      walks: K.W,
      doors,
      foot: { hx: hw, hy: hd, ver, roof: [-hw - ov, hw + ov, ya, yb], door: [door.a0, door.a1], bare: true, bareL: [[-hw - 0.05, hw + 0.05, y0 - 0.05, y2 + 0.05]], bareX: 0, drape: false, klasse: 0, straeucher: null },
      facts: {
        name: T0.name,
        kind: 'haus',
        grund: r2(o.w * (o.d + ver)),
        innen: r2((o.w - 2 * T) * (o.d - 2 * T)),
        raum: r2(o.w * o.d * (zE + st * 0.66)),
        wand: r2(zE),
        wandMittel: r2(zE + 0.15),
        first: r2(first),
        dach: r2(lB * (yb - ya)),
        feuer: ofenDa,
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
        kg,
      },
      list: K.L,
      extra: { flue: O ? O.flue : null, kg },
      innen,
      phasen: phasen(o, ver, ofenDa),
      rat: () => [
        [
          'hint',
          'wagen-recht',
          'Räder machen den Schäferwagen nicht genehmigungsfrei.',
          'Was dauerhaft an einem Platz genutzt wird, gilt als bauliche Anlage, auch wenn es rollen könnte (Thüringer Bauordnung § 2 Abs. 1). Vorher beim Bauamt nachfragen; ein Vorteil bleibt: Er lässt sich ohne Abriss wieder wegfahren.',
        ],
        [
          'tipp',
          'wagen-stand',
          `Der Wagen wiegt rund ${String(Math.round(kg / 100) / 10).replace('.', ',')} t: unter jedes Rad und jede Stütze eine Platte im Kiesbett.`,
          `Auf blankem Boden sinken die Räder im Winter ein und der Wagen steht schief, dann klemmt die Tür. Die vier Stützen erst anziehen, wenn der Wagen in der Waage steht, und jedes Frühjahr nachstellen. Zum Bewegen braucht er eine Zufahrt von 3 m Breite.`,
        ],
      ],
    };
  }
  // a cushion, a mattress, a blanket: a box with soft edges, its top a little uneven
  function polster(H, m, x0, x1, y0, y1, z0, z1, r, k = 1) {
    const nx = Math.max(6, Math.round((x1 - x0) / 0.12)),
      ny = Math.max(5, Math.round((y1 - y0) / 0.12)),
      rand = (t, a, b) => {
        // points crowd at the edges, where it rounds off
        const s = t * 2 - 1,
          q = Math.sign(s) * (1 - (1 - Math.abs(s)) ** 1.7);
        return a + ((b - a) * (q + 1)) / 2;
      };
    H.flaeche(
      m,
      (u, v) => {
        const x = rand(u, x0, x1),
          y = rand(v, y0, y1),
          e = Math.min(x - x0, x1 - x, y - y0, y1 - y),
          q = e >= r ? 1 : Math.sqrt(Math.max(0, 1 - (1 - e / r) ** 2)),
          b = (Math.sin(x * 9 + k * 1.7) * Math.cos(y * 7 + k) + Math.sin(x * 17 - y * 13 + k) * 0.5) * 0.006 * Math.min(1, e / 0.08);
        return [x, y, z0 + (z1 - z0) * q + b];
      },
      nx,
      ny
    );
  }
  // a leaf of the door from parts, in its own frame: x from the hinge, y across (outside is +y for dir 1), z up
  function blatt(w, h, dir, glas, ohneGriff) {
    const P = [],
      a = dir, // +1: outside is +y
      box = (m, x0, x1, d0, d1, z0, z1, g) => P.push({ t: 'box', m, a: [x0, x1, Math.min(d0 * a, d1 * a), Math.max(d0 * a, d1 * a), z0, z1], g: g || null }),
      gz = glas ? [0.42, h - 0.1] : [h - 0.62, h - 0.16],
      gx = [0.12, w - 0.12];
    // boards standing side by side, cut out for the pane; behind them two ledges and a brace
    for (const [p, q, i] of bretter(0.004, w - 0.004, 0.12, 0.003, 5 + (dir > 0 ? 0 : 3))) {
      const m = (p + q) / 2,
        t = 0.022 - rnd(i, 4) * 0.0015;
      if (m > gx[0] && m < gx[1]) {
        box('tuerholz', p, q, 0, t, 0.006, gz[0], 'z');
        box('tuerholz', p, q, 0, t, gz[1], h - 0.006, 'z');
      } else box('tuerholz', p, q, 0, t, 0.006, h - 0.006, 'z');
    }
    for (const z of [0.12, gz[0] - 0.13, h - 0.13]) if (z > 0.1) box('tuerholz', 0.02, w - 0.02, -0.024, 0, z, z + 0.1, 'x');
    if (!glas) {
      const dz = gz[0] - 0.13 - 0.22;
      P.push({ t: 'stab', m: 'tuerholz', von: [0.06, -0.012 * a, 0.24], bis: [w - 0.06, -0.012 * a, 0.2 + dz], q: [0.024, 0.09], n: [0, 0, 1] });
    }
    // the pane in its frame with a cross
    for (const [x0, x1, z0, z1] of [
      [gx[0] - 0.012, gx[1] + 0.012, gz[0] - 0.012, gz[0] + 0.03],
      [gx[0] - 0.012, gx[1] + 0.012, gz[1] - 0.03, gz[1] + 0.012],
      [gx[0] - 0.012, gx[0] + 0.03, gz[0] + 0.03, gz[1] - 0.03],
      [gx[1] - 0.03, gx[1] + 0.012, gz[0] + 0.03, gz[1] - 0.03],
      [(gx[0] + gx[1]) / 2 - 0.011, (gx[0] + gx[1]) / 2 + 0.011, gz[0] + 0.03, gz[1] - 0.03],
      [gx[0] + 0.03, gx[1] - 0.03, gz[0] + (gz[1] - gz[0]) * (glas ? 0.68 : 0.5) - 0.011, gz[0] + (gz[1] - gz[0]) * (glas ? 0.68 : 0.5) + 0.011],
    ])
      box('trimw', x0, x1, -0.012, 0.03, z0, z1);
    box('glas', gx[0] + 0.02, gx[1] - 0.02, 0.006, 0.011, gz[0] + 0.02, gz[1] - 0.02);
    // strap hinges, latch and handle
    for (const z of [0.155, h - 0.095]) {
      box('ofen', 0, w * 0.62, 0.022, 0.027, z, z + 0.034, 'x');
      P.push({ t: 'pipe', m: 'ofen', ax: 'z', c: [0.004, 0.02 * a, z + 0.017], len: 0.07, r: 0.011 });
    }
    if (!ohneGriff)
      for (const s of [1, -1]) {
        box('ofen', w - 0.095, w - 0.055, s > 0 ? 0.022 : -0.004, s > 0 ? 0.026 : 0, 0.93, 1.13);
        P.push({ t: 'pipe', m: 'ofen', ax: 'y', c: [w - 0.075, (s > 0 ? 0.045 : -0.025) * a, 1.06], len: 0.045, r: 0.008 });
        box('ofen', w - 0.19, w - 0.066, s > 0 ? 0.06 : -0.054, s > 0 ? 0.074 : -0.04, 1.052, 1.068);
      }
    return P;
  }
  const phasen = (o, ver, ofen) => ({
    1: [
      'fahrgestell',
      'Standplatz und Fahrgestell',
      'Fahrgestell',
      'Acht Platten in ein verdichtetes Kiesbett legen, alle auf eine Höhe. Darauf rollen die beiden Achsen mit den Schemeln; quer darüber liegen die zwei Längsträger aus Lärche, an jedem Schemel mit zwei Bügeln verschraubt. Keile vor die Räder, dann die vier Stützen an den Ecken anziehen.',
    ],
    2: [
      'boden',
      'Boden',
      'Boden',
      'Die Querbalken auf die Längsträger schrauben (Abstand höchstens 52 cm), Holzfaser dazwischen, darunter eine Platte gegen Mäuse. Die Dielen laufen in Fahrtrichtung.',
    ],
    3: [
      'geruest',
      'Wandgerüst',
      'Gerüst',
      `Vier leichte Wände aus Kanthölzern 6 × 6 cm liegend bauen und aufrichten. Vorn und hinten reichen die Pfosten bis unter den Bogen.${ver ? ' Zwei Pfosten auf der Veranda tragen das Vordach.' : ''}`,
    ],
    4: [
      'bogen',
      'Bogenspanten',
      'Bögen',
      'Jeder Bogen ist aus dünnen Leisten über einer Form verleimt. Sie stehen alle 60 cm auf den Rähmen und werden dort mit Winkeln gehalten; ein First ist nicht nötig, der Bogen trägt sich selbst.',
    ],
    5: [
      'dach',
      'Dachschalung und Blech',
      'Dach',
      o.haut === 'well'
        ? 'Schmale Bretter mit Nut und Feder von beiden Traufen zur Mitte nageln. Darauf Trennlage und das rund gebogene Wellblech, seitlich eine Welle überlappt.'
        : o.haut === 'schindel'
          ? 'Schmale Bretter mit Nut und Feder von beiden Traufen zur Mitte nageln. Darauf Vordeckbahn und Schindeln von unten nach oben.'
          : 'Schmale Bretter mit Nut und Feder von beiden Traufen zur Mitte nageln. Darauf eine Trennlage und die Blechbahnen quer über den Bogen, die Falze werden von Hand geschlossen. Vorn und hinten schließen gesägte Bogenblenden ab.',
    ],
    6: [
      'fassade',
      'Fassade, Fenster, Tür',
      'Fassade',
      'Außen die Schalung, die Köpfe nach dem Bogen angezeichnet und gesägt; innen dämmen und verbrettern. Fenster und Tür ins Lot setzen, Faschen und Läden zum Schluss. Die Tür geht nach außen auf.',
    ],
    7: [
      'antritt',
      ver ? 'Veranda und Treppe' : 'Treppe',
      ver ? 'Veranda' : 'Treppe',
      `${ver ? 'Dielen quer mit 6 mm Fuge, Geländer 90 cm hoch. ' : ''}Drei Stufen zwischen zwei Wangen, unten auf zwei Platten; die Treppe ist nur eingehängt und fährt beim Umziehen im Wagen mit.`,
    ],
    8: [
      'innen',
      ofen ? 'Ofen und Koje' : 'Einrichtung',
      'Innen',
      'Den Ofen auf eine Steinplatte stellen, dahinter ein Blech mit Luft zur Wand, das Rohr mit einer Durchführung durchs Dach; vor dem ersten Feuer nimmt ihn der Schornsteinfeger ab. Die Koje liegt quer am Ende, darunter Schubladen.',
    ],
  });
  return { typ, baue };
})();
