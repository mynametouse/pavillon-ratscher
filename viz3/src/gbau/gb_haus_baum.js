// ===================== natur-haeuser 5: the tree house with its bridge (HBAUM, pure) =====================
// A cabin on posts beside an old oak whose trunk grows through its deck: a roof of shingles that sways a little, walls of boards with their
// natural edge, a round window, a bed at the back. One comes up a stair to a landing and goes over a bridge of planks and rope. The posts carry it
// all – the tree is only a neighbour and may move in the wind. A basket on a pulley, a swing under the deck, lights along the ropes.
// Frame as in gb_bau.js: x along the front, y the depth (the deck before the door at +y), z up; the cabin stands left of the middle, the landing right.
import { HKIT } from './gb_haus_kit.js';
import { HDEKO } from './gb_haus_deko.js';
export const HBAUM = (() => {
  const { r2, r3, rnd, zit, TAU, bretter, stellen, frei, klemm, kurve, add } = HKIT;
  const VV = 1.25, // the deck before the door
    BR = 1.9, // the bridge
    LA = 1.15, // the landing
    STUFE = { niedrig: 1.6, mittel: 2.2, hoch: 2.8 };
  const typ = H => ({
    id: 'baumhaus',
    name: 'Baumhaus mit Steg',
    gruppe: 'Häuser',
    kind: 'haus',
    ganz: true,
    text: 'Hütte auf Stützen am großen Baum: Treppe, Hängesteg aus Bohlen und Seil, Schindeldach, rundes Fenster, Bett unter Sternenlichtern, Korb am Flaschenzug.',
    def: H({
      w: 2.7,
      d: 2.5,
      h: 1.95,
      dach: 'schwung',
      neig: 38,
      ueb: 0.3,
      deck: 'holz',
      wand: 'stulp',
      farbe: 'natur',
      tuer: 'einfach',
      fenster: 'eins',
      veranda: 0,
      fund: 'punkt',
      regen: false,
      innen: 'baum',
      stelz: 'mittel',
      baum: 'eiche',
    }),
    gr: [
      ['klein', 2.4, 2.2],
      ['mittel', 2.7, 2.5],
      ['groß', 3.3, 3],
    ],
    lim: { w: [2.2, 3.6], d: [2, 3.4], h: [1.85, 2.1] },
    fest: ['dach', 'first', 'neig', 'deck', 'wand', 'tuerpos', 'veranda', 'regen', 'fund', 'tuer', 'fenster'],
    wahl: [
      {
        k: 'stelz',
        name: 'Höhe des Bodens',
        def: 'mittel',
        opt: [
          { id: 'niedrig', name: '1,6 m', text: 'für kleine Kinder' },
          { id: 'mittel', name: '2,2 m', text: 'man geht darunter durch' },
          { id: 'hoch', name: '2,8 m', text: 'mit Aussicht' },
        ],
      },
      {
        k: 'baum',
        name: 'Baum',
        def: 'eiche',
        opt: [
          { id: 'eiche', name: 'mit Eiche gezeigt', text: 'so sieht es an einem großen Baum aus' },
          { id: 'ohne', name: 'ohne', text: 'an einen Baum im Garten stellen' },
        ],
      },
    ],
    passe(r) {
      r.deck = 'holz';
      r.neig = 38;
    },
  });
  function baue(K, T0, o) {
    const H = HKIT.von(K),
      D = HDEKO.von(K, H),
      hw = o.w / 2,
      hd = o.d / 2,
      GW = o.w + 0.2 + BR + LA, // all of it, from the cabin's left to the landing's right
      cx = -GW / 2 + 0.1 + hw,
      ZP = STUFE[o.stelz] || 2.2, // the deck over the ground
      zD0 = ZP - 0.032, // under the boards
      zJ0 = zD0 - 0.12, // joists
      zB0 = zJ0 - 0.18, // beams
      zE = ZP + o.h, // the walls' top
      yv = hd + VV, // the deck's front edge
      ym = hd + VV / 2, // the bridge's middle line
      xL = cx + hw + 0.1 + BR, // the landing
      eing = o.innen !== 'leer',
      mitBaum = o.baum !== 'ohne',
      tx = cx - hw + 0.34, // the trunk
      ty = yv - 0.42,
      tr = z => 0.33 - 0.03 * klemm(z, 0, 6) + 0.16 * Math.exp(-z * 2.4),
      n = Math.ceil(ZP / 0.2), // the stair
      sh = ZP / n,
      sl = 0.245,
      xs = xL + LA / 2,
      yL0 = ym - LA / 2,
      ys = yL0 - (n - 1) * sl; // its foot
    // ---------------- 1: footings ----------------
    K.phase(1);
    K.teil('Fundament');
    const PO = [
      [cx - hw + 0.12, -hd + 0.12],
      [cx + hw - 0.12, -hd + 0.12],
      [cx - hw + 0.12, hd - 0.14],
      [cx + hw - 0.12, hd - 0.14],
      [cx + hw - 0.12, yv - 0.1],
      [cx - hw + 0.95, yv - 0.1],
      [xL + 0.1, yL0 + 0.1],
      [xL + LA - 0.1, yL0 + 0.1],
      [xL + 0.1, ym + LA / 2 - 0.1],
      [xL + LA - 0.1, ym + LA / 2 - 0.1],
    ];
    for (const [x, y] of PO) {
      K.box('beton', x - 0.14, x + 0.14, y - 0.14, y + 0.14, -0.06, 0.1, 'z');
      K.box('stahl', x - 0.05, x + 0.05, y - 0.05, y + 0.05, 0.1, 0.112, null);
    }
    K.box('platte', xs - LA / 2, xs + LA / 2, ys - 0.42, ys + 0.06, -0.03, 0.03, 'x');
    K.fl('Fundament', 'Punktfundamente, frostfrei, mit Stützenfuß', PO.length, 'Stück');
    // ---------------- 2: posts, beams, joists ----------------
    K.phase(2);
    K.teil('Rundholzpfosten');
    PO.forEach(([x, y], i) => {
      const z1 = zB0 + 0.01;
      H.schlauch(
        'rundholz',
        Array.from({ length: 6 }, (_, k) => [
          x + zit(i, 1) * 0.02 * Math.sin((k / 5) * Math.PI),
          y + zit(i, 2) * 0.02 * Math.sin((k / 5) * Math.PI),
          0.11 + ((z1 - 0.11) * k) / 5,
        ]),
        t => 0.088 - 0.01 * t,
        { seg: 10 }
      );
      K.col(x - 0.08, x + 0.08, y - 0.08, y + 0.08, 0, z1);
    });
    K.fl('Tragwerk', 'Rundholzpfosten Robinie Ø 17 cm', PO.length, 'Stück');
    K.teil('Unterzug');
    for (const [y, x0, x1] of [
      [-hd + 0.12, cx - hw - 0.1, cx + hw + 0.1],
      [hd - 0.14, cx - hw - 0.1, cx + hw + 0.1],
      [yv - 0.1, cx - hw + 0.7, cx + hw + 0.1],
    ])
      K.box('holz', x0, x1, y - 0.05, y + 0.05, zB0, zJ0, 'x');
    for (const y of [yL0 + 0.1, ym + LA / 2 - 0.1]) K.box('holz', xL, xL + LA, y - 0.05, y + 0.05, zB0, zJ0, 'x');
    K.holz('Tragwerk', 'Unterzüge Lärche', [10, 18], o.w + 0.2, 3);
    K.holz('Tragwerk', 'Unterzüge am Podest', [10, 18], LA, 2);
    K.teil('Strebe');
    // knee braces both ways: they keep it from swaying
    const st = (a, b) => H.stab('holz', a, b, [0.06, 0.09]);
    for (const [i, s] of [
      [0, 1],
      [1, -1],
      [2, 1],
      [3, -1],
      [4, -1],
    ])
      st([PO[i][0], PO[i][1], zB0 - 0.72], [PO[i][0] + s * 0.66, PO[i][1], zB0 + 0.03]);
    for (const [i, s] of [
      [0, 1],
      [1, 1],
      [2, -1],
      [3, -1],
    ])
      st([PO[i][0], PO[i][1], zB0 - 0.78], [PO[i][0], PO[i][1] + s * 0.72, zJ0 + 0.03]);
    for (const [i, s] of [
      [6, 1],
      [7, -1],
      [8, 1],
      [9, -1],
    ])
      st([PO[i][0], PO[i][1], zB0 - 0.5], [PO[i][0] + s * 0.4, PO[i][1], zB0 + 0.02]);
    K.holz('Tragwerk', 'Kopfbänder', [6, 9], 1, 13);
    K.teil('Deckenbalken');
    const jx = stellen(cx - hw - 0.04, cx + hw + 0.04, 0.5);
    for (const x of jx) {
      const zu = mitBaum && Math.abs(x - tx) < 0.46 ? ty - 0.46 : yv;
      K.box('holz', x - 0.03, x + 0.03, -hd - 0.05, zu, zJ0, zD0, 'y');
    }
    // round the trunk: a trimmer between two joists
    if (mitBaum) K.box('holz', cx - hw - 0.04, cx - hw + 1.0, ty - 0.52, ty - 0.46, zJ0, zD0, 'x');
    for (const x of stellen(xL + 0.05, xL + LA - 0.05, 0.5))
      K.box('holz', x - 0.03, x + 0.03, yL0, ym + LA / 2, zJ0, zD0, 'y');
    K.holz('Boden', 'Deckenbalken', [6, 12], o.d + VV + 0.05, jx.length);
    K.holz('Boden', 'Deckenbalken Podest', [6, 12], LA, 4);
    // ---------------- 3: the deck, the frame ----------------
    K.phase(3);
    K.teil('Dielenboden');
    const luecke = (p, q) => {
      if (!mitBaum || q < ty - 0.47 || p > ty + 0.47) return [];
      const d = Math.max(0, Math.max(p - ty, ty - q)),
        h = Math.sqrt(Math.max(0, 0.47 * 0.47 - d * d));
      return h > 0.02 ? [[tx - h, tx + h]] : [];
    };
    for (const [p, q, i] of bretter(-hd - 0.05, yv, 0.14, 0.005, 5))
      for (const [a, b] of frei(cx - hw - 0.1, cx + hw + 0.1, luecke(p, q)))
        if (b - a > 0.04) K.box('boden', a, b, p, q, zD0, ZP - rnd(i, 1) * 0.002, 'x');
    // (v25-drinnen: under the roof the boards have kept their colour)
    K.box('diele_hell', cx - hw + 0.045, cx + hw - 0.045, -hd + 0.045, hd - 0.045, ZP - 0.004, ZP + 0.0015, 'x', {
      cast: false,
    });
    for (const [p, q, i] of bretter(yL0, ym + LA / 2, 0.14, 0.005, 8))
      K.box('boden', xL, xL + LA, p, q, zD0, ZP - rnd(i, 2) * 0.002, 'x');
    K.fl('Boden', 'Dielen Lärche 32 mm', r2((o.w + 0.2) * (o.d + VV) + LA * LA));
    K.walk(cx - hw - 0.08, cx + hw + 0.1, -hd, yv, ZP);
    K.walk(xL, xL + LA, yL0 - 0.02, ym + LA / 2, ZP);
    if (mitBaum) K.col(tx - 0.3, tx + 0.3, ty - 0.3, ty + 0.3, 0, zE + 1.5);
    // openings: the door left of the middle of the front, a round window left, a window with bars right, a porthole over the bed
    const dW = 0.74,
      dH = Math.min(1.72, o.h - 0.16),
      dx = cx + hw * 0.28,
      door = { a0: dx - dW / 2, a1: dx + dW / 2, s: ZP, h: ZP + dH },
      RF = { x: 0.02 * o.d + 0.12, z: ZP + 1.12, r: 0.33, q: 0.44 },
      WR = { a0: -0.12, a1: 0.66, s: ZP + 0.84, h: ZP + 1.5 },
      BU = { x: cx + hw * 0.34, z: ZP + 1.28, r: 0.2, q: 0.27 },
      FV = { a0: cx - hw * 0.72, a1: cx - hw * 0.72 + 0.5, s: ZP + 0.92, h: ZP + 1.44 };
    if (FV.a1 > door.a0 - 0.18) FV.a1 = door.a0 - 0.18;
    K.teil('Wandgerüst');
    const F = 0.07,
      CLD = 0.03, // the boards with their lap
      kasten = (w, a0, a1, p, q, z0, z1, g, m = 'holz', x) => {
        if (w === 'v') K.box(m, a0, a1, hd - q, hd - p, z0, z1, g, x);
        else if (w === 'h') K.box(m, a0, a1, -hd + p, -hd + q, z0, z1, g, x);
        else if (w === 'l') K.box(m, cx - hw + p, cx - hw + q, a0, a1, z0, z1, g, x);
        else K.box(m, cx + hw - q, cx + hw - p, a0, a1, z0, z1, g, x);
      },
      OPS = {
        v: [door, FV],
        h: [{ a0: BU.x - BU.q, a1: BU.x + BU.q, s: BU.z - BU.q, h: BU.z + BU.q }],
        l: [{ a0: RF.x - RF.q, a1: RF.x + RF.q, s: RF.z - RF.q, h: RF.z + RF.q }],
        r: [WR],
      };
    let nPf = 0;
    const LU = 0.006; // a finger's play between the frame and what is set into it
    for (const w of ['v', 'h', 'l', 'r']) {
      const lang = w === 'l' || w === 'r',
        A0 = lang ? -hd : cx - hw,
        A1 = lang ? hd : cx + hw,
        xs2 = new Set([A0 + CLD + F / 2, A1 - CLD - F / 2]);
      for (const [a, b] of frei(A0 + CLD, A1 - CLD, w === 'v' ? [[door.a0 - LU, door.a1 + LU]] : []))
        kasten(w, a, b, CLD, CLD + F, ZP, ZP + F, lang ? 'y' : 'x');
      kasten(w, A0 + CLD, A1 - CLD, CLD, CLD + F, zE - F, zE, lang ? 'y' : 'x');
      for (const q of OPS[w]) {
        xs2.add(q.a0 - LU - F / 2);
        xs2.add(q.a1 + LU + F / 2);
        kasten(w, q.a0 - LU, q.a1 + LU, CLD, CLD + F, q.h + LU, q.h + LU + F, lang ? 'y' : 'x');
        if (q !== door) kasten(w, q.a0 - LU, q.a1 + LU, CLD, CLD + F, q.s - LU - F, q.s - LU, lang ? 'y' : 'x');
      }
      for (const x of xs2) {
        if (x < A0 || x > A1) continue;
        kasten(w, x - F / 2, x + F / 2, CLD, CLD + F, ZP + F, zE - F, 'z');
        nPf++;
      }
    }
    K.holz('Wände', 'Pfosten', [7, 7], o.h, nPf);
    K.holz('Wände', 'Schwelle und Rähm', [7, 7], Math.max(o.w, o.d), 8);
    // ---------------- 4: rafters under a ridge that sways ----------------
    K.phase(4);
    const ax = hw + o.ueb,
      by = hd + 0.36,
      yc = 0.06,
      ze = zE - 0.16,
      HR = (ax - 0.02) * Math.tan((o.neig * Math.PI) / 180),
      prof = t => 0.7 * t + 0.3 * t * t,
      dach = (s, v, t0, dz = 0, t = Math.min(1, t0)) => [
        cx + s * ax * (1 - t),
        yc + v * by,
        ze + HR * prof(t) + (0.05 + 0.11 * t) * v * v * Math.abs(v) - 0.03 * t * (1 - v * v) + dz,
      ],
      zR = v => dach(1, v, 1)[2],
      // the underside of the roof's boards over a place – there the gables' boards end
      zUnter = (x, y) => dach(1, (y - yc) / by, klemm(1 - Math.abs(x - cx) / ax, 0, 1), -0.05)[2],
      // … and how far from the middle a gable is still that high
      halbB = (z, y) => {
        let u = 0,
          o1 = hw + 0.02;
        if (zUnter(cx + o1, y) >= z) return o1;
        if (zUnter(cx, y) <= z) return 0;
        for (let i = 0; i < 18; i++) {
          const m = (u + o1) / 2;
          if (zUnter(cx + m, y) >= z) u = m;
          else o1 = m;
        }
        return u;
      };
    K.teil('Sparren');
    const vs = stellen(-0.9, 0.9, 0.42);
    for (const v of vs)
      for (const s of [-1, 1])
        H.leiste(
          'holz',
          [0.01, 0.25, 0.5, 0.75, 1].map(t => dach(s, v, t, -0.085)),
          [0.06, 0.09],
          [0, 0, 1]
        );
    K.holz('Dach', 'Sparren, geschwungen gesägt', [6, 12], r3(Math.hypot(ax, HR) + 0.05), 2 * vs.length);
    K.teil('Firstbohle');
    H.leiste(
      'holz',
      Array.from({ length: 9 }, (_, i) => add(dach(1, -1 + i / 4, 1), [0, 0, -0.12])),
      [0.04, 0.16],
      [0, 0, 1]
    );
    K.holz('Dach', 'Firstbohle', [4, 16], 2 * by, 1);
    // ---------------- 5: boards, shingles ----------------
    K.phase(5);
    K.teil('Dachschalung');
    for (const s of [-1, 1])
      H.flaeche('schal', (u, v) => dach(s, u * 2 - 1, v, -0.028), 8, 5, {
        um: s > 0 ? false : true,
        dick: 0.02,
        uv: (a, b) => [b, a],
      });
    const mD = 4 * by * Math.hypot(ax, HR);
    K.fl('Dach', 'Dachschalung 20 mm', r2(mD));
    K.teil('Holzschindel');
    const nR = Math.round(Math.hypot(ax, HR) / 0.155);
    for (const s of [-1, 1])
      H.schindeln('holzschindel', (u, t, dz) => dach(s, (u * 2 - 1) * 1.02, t, dz), nR, {
        um: s < 0,
        nu: 10,
        raus: 0.034,
      });
    K.fl('Dach', 'Lärchenschindeln, dreilagig', r2(mD));
    K.teil('Windbrett');
    for (const v of [-1, 1])
      for (const s of [-1, 1])
        H.leiste(
          'trim',
          [0, 0.25, 0.5, 0.75, 1].map(t => add(dach(s, v * 1.0, t, -0.05), [0, v * 0.02, 0])),
          [0.026, 0.14],
          [0, 0, 1]
        );
    for (const s of [-1, 1])
      H.leiste(
        'rahmenholz',
        Array.from({ length: 9 }, (_, i) => add(dach(s, -1.03 + (i / 8) * 2.06, 0.985, 0.045), [0, 0, 0])),
        [0.15, 0.024],
        [s * 0.6, 0, 0.8]
      );
    K.holz('Dach', 'Windbretter', [2.6, 14], r3(Math.hypot(ax, HR)), 4);
    // ---------------- 6: walls of boards with their natural edge, windows, door ----------------
    K.phase(6);
    // a board: its lower edge as the trunk grew, one long wave through the whole row
    const welle = (k, a) =>
      0.016 * Math.sin(a * 2.3 + k * 1.9) + 0.01 * Math.sin(a * 5.7 + k * 3.1) + 0.005 * Math.sin(a * 13 + k);
    let klad = 0;
    for (const w of ['v', 'h', 'l', 'r']) {
      const lang = w === 'l' || w === 'r',
        A0 = lang ? -hd - 0.02 : cx - hw - 0.02,
        A1 = lang ? hd + 0.02 : cx + hw + 0.02,
        yw = w === 'v' ? hd : -hd,
        zt = lang ? zE - 0.02 : zUnter(cx, yw),
        z0 = ZP - 0.19,
        nB = Math.round((zt - z0) / 0.185),
        dz = (zt - z0) / nB,
        P = {
          v: { o: [0, hd, 0], eu: [-1, 0, 0], n: [0, 1, 0], f: a => -a },
          h: { o: [0, -hd, 0], eu: [1, 0, 0], n: [0, -1, 0], f: a => a },
          l: { o: [cx - hw, 0, 0], eu: [0, -1, 0], n: [-1, 0, 0], f: a => -a },
          r: { o: [cx + hw, 0, 0], eu: [0, 1, 0], n: [1, 0, 0], f: a => a },
        }[w];
      K.teil('Schwartenbrett', w);
      for (let k = 0; k < nB; k++) {
        const lo = z0 + k * dz,
          hi = lo + dz + 0.03;
        // under the roof's slope a board is cut to it: longer at its foot than at its head
        const bu = lang ? 0 : halbB(lo, yw),
          bo = lang ? 0 : halbB(hi, yw),
          a0 = lang ? A0 : cx - bu,
          a1 = lang ? A1 : cx + bu;
        if (!lang && bu <= 0.03) continue;
        const zu = OPS[w].filter(q => q.s < hi - 0.03 && q.h > lo + 0.02).map(q => [q.a0 - 0.004, q.a1 + 0.004]);
        for (const [a, b] of frei(a0, a1, zu)) {
          if (b - a < 0.03) continue;
          // its foot stands off the wall, its head lies against it: the next one covers it by three fingers
          const s0 = Math.min(P.f(a), P.f(b)),
            s1 = Math.max(P.f(a), P.f(b));
          // how much shorter its head is, at the ends that meet the roof
          const l = P.f(a) < P.f(b) ? a : b,
            r = l === a ? b : a,
            kurz = e => (!lang && (e === a0 || e === a1) ? bu - bo : 0),
            k0 = kurz(l),
            k1 = kurz(r);
          H.flaeche(
            'fassH',
            (u, v) => {
              const q = klemm(s0 + (s1 - s0) * u + (v < 0.5 ? 0 : k0 * (1 - u) - k1 * u), s0, s1),
                z = v < 0.5 ? lo + (k ? welle(k, P.f(q)) : 0) : hi,
                e = 0.024 - 0.09 * (z - lo);
              return [P.o[0] + P.eu[0] * q + P.n[0] * e, P.o[1] + P.eu[1] * q + P.n[1] * e, z];
            },
            Math.max(1, Math.ceil((b - a) / 0.16)),
            1,
            { dick: 0.022, uv: (l, t) => [s0 + l + k * 0.7, lo + t + k * 0.13] }
          );
          klad += (b - a) * dz;
        }
      }
      // the boards inside
      K.teil('Innenschalung', w);
      const i0 = lang ? -hd + CLD + F : cx - hw + CLD + F,
        i1 = lang ? hd - CLD - F : cx + hw - CLD - F;
      for (const [a, b, i] of bretter(i0, i1, 0.13, 0, 30 + w.charCodeAt(0))) {
        const q = OPS[w].find(e => (a + b) / 2 > e.a0 && (a + b) / 2 < e.a1),
          yi = w === 'v' ? hd - CLD - F : -hd + CLD + F,
          // along the eaves they go up between the rafters
          xi0 = cx + hw - CLD - F,
          za = lang ? zUnter(xi0, a) - 0.004 : zUnter(a, yi),
          zb = lang ? zUnter(xi0, b) - 0.004 : zUnter(b, yi),
          top = Math.min(za, zb),
          t = 0.013;
        for (const [u, v] of q
          ? [
              [ZP, q.s - 0.01],
              [q.h + 0.01, top],
            ]
          : [[ZP, top]])
          if (v - u > 0.04) kasten(w, a, b, CLD + F, CLD + F + t, u, v, 'z', 'schal', { cast: false });
        // … cut to the slope of the roof
        if (!lang) {
          const T = [
            [a, top],
            [b, top],
            [b, zb],
            ...(a < cx - 0.004 && b > cx + 0.004 ? [[cx, zUnter(cx, yi)]] : []),
            [a, za],
          ].filter(
            (p, j, L) =>
              Math.hypot(p[0] - L[(j + L.length - 1) % L.length][0], p[1] - L[(j + L.length - 1) % L.length][1]) > 0.001
          );
          if (T.length > 2) K.prism('schal', 'y', w === 'v' ? yi - t : yi, w === 'v' ? yi : yi + t, T, { cast: false });
        }
      }
    }
    K.fl('Wände', 'Schwartenbretter mit Baumkante', r2(klad * 1.15));
    K.fl('Wände', 'Innenschalung Fichte 14 mm', r2(klad * 0.95));
    K.teil('Eckpfosten');
    for (const sx of [-1, 1])
      for (const y of [-hd, hd])
        H.schlauch(
          'rundholz',
          Array.from({ length: 5 }, (_, i) => [
            cx + sx * (hw + 0.005) + 0.008 * zit(i, sx + 3),
            y + (y > 0 ? 0.005 : -0.005),
            ZP - 0.18 + ((zE - 0.12 - ZP + 0.18) * i) / 4,
          ]),
          0.052,
          { seg: 9 }
        );
    K.fl('Wände', 'Eckpfosten aus Ästen', 4, 'Stück');
    // round windows: a square board with a round hole, a ring, a cross
    const rundF = (w, q, name) => {
      const P = w === 'l' ? (a, z, d = 0) => [cx - hw - d, a, z] : (a, z, d = 0) => [a, -hd - d, z],
        N = w === 'l' ? [-1, 0, 0] : [0, -1, 0],
        inn = w === 'l' ? (a, z) => [cx - hw + CLD + F + 0.02, a, z] : (a, z) => [a, -hd + CLD + F + 0.02, z];
      K.teil('Fensterrahmen', name);
      H.lochwand(
        'rahmenholz',
        q.x - q.q - 0.03,
        q.x + q.q + 0.03,
        q.z - q.q - 0.03,
        q.z + q.q + 0.03,
        q,
        (a, z) => P(a, z, 0.05),
        N
      );
      // its rim: the board stands proud of the slanting boards round it
      for (const [a0, a1, z0, z1] of [
        [q.x - q.q - 0.032, q.x + q.q + 0.032, q.z - q.q - 0.032, q.z - q.q - 0.014],
        [q.x - q.q - 0.032, q.x + q.q + 0.032, q.z + q.q + 0.014, q.z + q.q + 0.032],
        [q.x - q.q - 0.032, q.x - q.q - 0.014, q.z - q.q - 0.014, q.z + q.q + 0.014],
        [q.x + q.q + 0.014, q.x + q.q + 0.032, q.z - q.q - 0.014, q.z + q.q + 0.014],
      ])
        kasten(w, a0, a1, -0.052, 0.01, z0, z1, null, 'rahmenholz', { cast: false });
      H.lochwand(
        'rahmenholz',
        q.x - q.q - 0.03,
        q.x + q.q + 0.03,
        q.z - q.q - 0.03,
        q.z + q.q + 0.03,
        q,
        inn,
        N.map(v => -v)
      );
      const kr = Array.from({ length: 28 }, (_, i) =>
          P(q.x + Math.cos((i / 28) * TAU) * (q.r + 0.012), q.z + Math.sin((i / 28) * TAU) * (q.r + 0.012), 0.0)
        ),
        nach = i =>
          w === 'l'
            ? [0, Math.cos((i / 28) * TAU), Math.sin((i / 28) * TAU)]
            : [Math.cos((i / 28) * TAU), 0, Math.sin((i / 28) * TAU)];
      H.leiste('rahmenholz', kr, [0.12, 0.045], nach, { zu: true });
      // the tunnel between both boards
      H.leiste(
        'rahmenholz',
        kr.map(p => (w === 'l' ? [p[0] + 0.07, p[1], p[2]] : [p[0], p[1] + 0.07, p[2]])),
        [0.12, 0.012],
        nach,
        { zu: true }
      );
      H.stab('rahmenholz', P(q.x, q.z - q.r, -0.03), P(q.x, q.z + q.r, -0.03), [0.022, 0.022]);
      H.stab('rahmenholz', P(q.x - q.r, q.z, -0.03), P(q.x + q.r, q.z, -0.03), [0.022, 0.022]);
      K.teil('Fensterscheibe', name);
      H.tafel(
        'glas',
        Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * TAU) * q.r, Math.sin((i / 24) * TAU) * q.r]),
        { o: P(q.x, q.z, -0.034), eu: w === 'l' ? [0, -1, 0] : [1, 0, 0], ev: [0, 0, 1] },
        0.005,
        { mitte: [0, 0], x: { glass: true } }
      );
      K.fl('Türen und Fenster', `Rundfenster Ø ${Math.round(q.r * 200)} cm`, 1, 'Stück');
    };
    rundF('l', RF, 'rund');
    rundF('h', BU, 'bull');
    for (const [w, q] of [
      ['r', WR],
      ['v', FV],
    ]) {
      const c = { cast: false },
        fr = (a, b, z0, z1, p = -0.052, t = 0.05, m = 'rahmenholz') => kasten(w, a, b, p, t, z0, z1, null, m, c);
      K.teil('Fensterrahmen', w);
      fr(q.a0 - 0.05, q.a1 + 0.05, q.s - 0.05, q.s + 0.02);
      fr(q.a0 - 0.05, q.a1 + 0.05, q.h - 0.02, q.h + 0.05);
      fr(q.a0 - 0.05, q.a0 + 0.02, q.s + 0.02, q.h - 0.02);
      fr(q.a1 - 0.02, q.a1 + 0.05, q.s + 0.02, q.h - 0.02);
      fr((q.a0 + q.a1) / 2 - 0.011, (q.a0 + q.a1) / 2 + 0.011, q.s + 0.02, q.h - 0.02, 0.01, 0.04);
      fr(q.a0 + 0.02, q.a1 - 0.02, (q.s + q.h) / 2 - 0.011, (q.s + q.h) / 2 + 0.011, 0.01, 0.04);
      for (const [a, b, z0, z1] of [
        [q.a0 - 0.02, q.a0, q.s, q.h],
        [q.a1, q.a1 + 0.02, q.s, q.h],
        [q.a0 - 0.02, q.a1 + 0.02, q.h, q.h + 0.02],
        [q.a0 - 0.05, q.a1 + 0.05, q.s - 0.024, q.s],
      ])
        kasten(w, a, b, 0.05, CLD + F + 0.03, z0, z1, null, 'rahmenholz', c);
      K.teil('Fensterscheibe', w);
      kasten(w, q.a0 + 0.02, q.a1 - 0.02, 0.022, 0.027, q.s + 0.02, q.h - 0.02, null, 'glas', { glass: true });
      K.fl(
        'Türen und Fenster',
        `Fenster ${Math.round((q.a1 - q.a0) * 100)} × ${Math.round((q.h - q.s) * 100)} cm`,
        1,
        'Stück'
      );
    }
    K.teil('Türrahmen');
    for (const [a, b, z0, z1] of [
      [door.a0 - 0.08, door.a0, ZP, door.h + 0.08],
      [door.a1, door.a1 + 0.08, ZP, door.h + 0.08],
      [door.a0, door.a1, door.h, door.h + 0.08],
    ])
      kasten('v', a, b, -0.052, CLD + F + 0.02, z0, z1, null, 'rahmenholz', { cast: false });
    K.fl('Türen und Fenster', `Brettertür ${Math.round(dW * 100)} × ${Math.round(dH * 100)} cm mit Herz`, 1, 'Stück');
    const doors = [
      {
        key: 'a',
        x: door.a0,
        y: hd + 0.005,
        dir: 1,
        w: dW,
        z0: ZP + 0.008,
        z1: door.h - 0.004,
        sign: 1,
        glass: false,
        out: true,
        kg: 21,
        teile: blatt(dW, dH - 0.012),
      },
    ];
    // ---------------- 7: the bridge, the stair, railings of rope ----------------
    K.phase(7);
    const x0b = cx + hw + 0.1,
      sag = 0.09,
      zBr = x => ZP - sag * Math.sin(klemm((x - x0b) / BR, 0, 1) * Math.PI);
    K.teil('Hängesteg');
    for (const s of [-1, 1])
      H.schlauch(
        'seil',
        Array.from({ length: 13 }, (_, i) => {
          const x = x0b - 0.12 + ((BR + 0.24) * i) / 12;
          return [x, ym + s * 0.36, zBr(x) - 0.052];
        }),
        0.017,
        { seg: 7 }
      );
    const nB = Math.round(BR / 0.152);
    for (let i = 0; i < nB; i++) {
      const x = x0b + ((i + 0.5) * BR) / nB;
      H.stab(
        'boden',
        [x, ym - 0.45 - rnd(i, 1) * 0.02, zBr(x) - 0.018],
        [x, ym + 0.45 + rnd(i, 2) * 0.02, zBr(x) - 0.018 + zit(i, 3) * 0.003],
        [BR / nB - 0.016, 0.034]
      );
    }
    for (let i = 0; i < 6; i++) {
      const a = x0b + (BR * i) / 6,
        b = x0b + (BR * (i + 1)) / 6;
      K.walk(a - 0.03, b + 0.03, ym - 0.45, ym + 0.45, zBr((a + b) / 2));
    }
    K.fl('Veranda', 'Hängesteg: Bohlen 34 mm', r2(BR * 0.92));
    K.fl('Tragwerk', 'Tragseile 16 mm mit Spannschlössern', 2, 'Stück');
    K.teil('Treppe');
    for (const s of [-1, 1])
      H.stab('holz', [xs + s * 0.44, ys - 0.12, 0.06], [xs + s * 0.44, yL0 + 0.02, ZP - 0.1], [0.05, 0.22]);
    for (let i = 1; i < n; i++) {
      const y = ys + (i - 1) * sl;
      K.box('boden', xs - 0.42, xs + 0.42, y - 0.02, y + sl + 0.015, i * sh - 0.04, i * sh - rnd(i, 4) * 0.002, 'x');
      K.walk(xs - 0.44, xs + 0.44, y - 0.02, y + sl + 0.02, i * sh);
    }
    K.holz('Veranda', 'Treppenwangen', [5, 22], r3(Math.hypot((n - 1) * sl, ZP)), 2);
    K.holz('Veranda', 'Trittstufen', [27, 4], 0.84, n - 1);
    K.teil('Geländer');
    let gl = 0;
    // posts of branches, a hand rail a little crooked, between them a net of rope – no gap wider than a child's head
    const zaun = (P, zf, x = {}) => {
      for (let i = 0; i + 1 < P.length; i++) {
        const a = P[i],
          b = P[i + 1],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        gl += l;
        const nP = Math.max(1, Math.round(l / 1.05)),
          at = (t, z) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, zf(t, i) + z];
        for (let k = i ? 1 : 0; k <= nP; k++)
          if (!(x.ohneEnde && i + 2 === P.length && k === nP))
            H.stange('rundholz', at(k / nP, -0.16), at(k / nP, 1.03 + rnd(k + i * 5, 3) * 0.04), 0.034, 8);
        H.schlauch(
          'rundholz',
          Array.from({ length: l > 0.6 ? 7 : 3 }, (_, k, L = l > 0.6 ? 6 : 2) => {
            const q = at(-0.02 + (1.04 * k) / L, 0.98),
              e = l > 0.6 ? 0.01 : 0.004;
            return [q[0] + zit(k, i + 4) * e, q[1] + zit(k, i + 5) * e, q[2] + zit(k, i + 6) * e];
          }),
          0.031,
          { seg: 8 }
        );
        for (const z of [0.09, 0.93]) H.stange('seil', at(0, z), at(1, z), 0.008, 5);
        const m = Math.max(2, Math.round(l / 0.15)),
          dt = (0.84 / l) * 0.72;
        for (let k = -Math.ceil(dt * m); k < m; k++) {
          const t = k / m;
          for (const [u, v, z0, z1] of [
            [t, t + dt, 0.09, 0.93],
            [t, t + dt, 0.93, 0.09],
          ]) {
            const A = klemm(u, 0, 1),
              B = klemm(v, 0, 1);
            if (B - A < 0.02) continue;
            const q = (A - u) / dt,
              r = (B - u) / dt;
            H.stange('seil', at(A, z0 + (z1 - z0) * q), at(B, z0 + (z1 - z0) * r), 0.0042, 4);
          }
        }
        if (Math.abs(a[0] - b[0]) < 0.01)
          K.col(a[0] - 0.04, a[0] + 0.04, Math.min(a[1], b[1]), Math.max(a[1], b[1]), zf(0.5, i) - 0.1, zf(0.5, i) + 1);
        else if (Math.abs(a[1] - b[1]) < 0.01)
          K.col(Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1] - 0.04, a[1] + 0.04, zf(0.5, i) - 0.1, zf(0.5, i) + 1);
      }
    };
    const eben = () => ZP;
    zaun(
      [
        [cx - hw - 0.06, hd + 0.06],
        [cx - hw - 0.06, yv - 0.04],
        [cx + hw + 0.05, yv - 0.04],
        [cx + hw + 0.05, ym + 0.5],
      ],
      eben
    );
    zaun(
      [
        [cx + hw + 0.05, ym - 0.5],
        [cx + hw + 0.05, hd + 0.06],
      ],
      eben
    );
    zaun(
      [
        [xL + 0.05, ym + 0.5],
        [xL + 0.05, ym + LA / 2 - 0.04],
        [xL + LA - 0.04, ym + LA / 2 - 0.04],
        [xL + LA - 0.04, yL0 + 0.05],
      ],
      eben
    );
    // the bridge: a hand rope on each side with its net, and the stair's rail
    for (const s of [-1, 1]) {
      const y = ym + s * 0.48,
        at = (x, z) => [x, y, zBr(x) + z];
      for (const [z, r] of [
        [0.97, 0.016],
        [0.06, 0.009],
      ])
        H.schlauch(
          'seil',
          Array.from({ length: 11 }, (_, i) => at(x0b + (BR * i) / 10, z - 0.04 * Math.sin((i / 10) * Math.PI))),
          r,
          { seg: 6 }
        );
      const m = 13,
        dx2 = BR / m;
      for (let i = -4; i < m; i++)
        for (const [z0, z1] of [
          [0.06, 0.93],
          [0.93, 0.06],
        ]) {
          const u = klemm(i, 0, m),
            v = klemm(i + 4.4, 0, m);
          if (v - u < 0.2) continue;
          H.stange(
            'seil',
            at(x0b + u * dx2, z0 + ((z1 - z0) * (u - i)) / 4.4),
            at(x0b + v * dx2, z0 + ((z1 - z0) * (v - i)) / 4.4),
            0.0042,
            4
          );
        }
      K.col(x0b, x0b + BR, y - 0.03, y + 0.03, ZP - 0.2, ZP + 1);
    }
    for (const s of [-1, 1]) {
      const xg = xs + s * 0.47,
        a = [xg, ys + 0.05, sh],
        b = [xg, yL0 - 0.02, ZP];
      for (const t of [0, 0.5])
        H.stange(
          'rundholz',
          [xg, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - 0.25],
          [xg, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + 0.98],
          0.032,
          8
        );
      H.schlauch(
        'rundholz',
        Array.from({ length: 8 }, (_, i) => {
          const t = -0.05 + (1.08 * i) / 7;
          return [
            xg + zit(i, s + 9) * 0.008,
            a[1] + (b[1] - a[1]) * t,
            a[2] + (b[2] - a[2]) * t + 0.93 + zit(i, 8) * 0.01,
          ];
        }),
        0.029,
        { seg: 8 }
      );
      for (const z of [0.3, 0.52, 0.74]) H.stange('seil', [a[0], a[1], a[2] + z], [b[0], b[1], b[2] + z], 0.008, 5);
      gl += Math.hypot(b[1] - a[1], b[2] - a[2]);
      const m = 5;
      for (let i = 0; i < m; i++)
        K.col(
          xg - 0.03,
          xg + 0.03,
          a[1] + ((b[1] - a[1]) * i) / m,
          a[1] + ((b[1] - a[1]) * (i + 1)) / m,
          a[2] + ((b[2] - a[2]) * i) / m - 0.1,
          a[2] + ((b[2] - a[2]) * (i + 1)) / m + 0.95
        );
    }
    K.fl('Tragwerk', 'Geländer 1 m hoch: Rundholz und Seilnetz', r2(gl + 2 * BR), 'm');
    // the oak: its trunk through the deck, limbs over the roof, leaves
    if (mitBaum) {
      K.teil('Eiche');
      const zK = zE + 1.0,
        S0 = kurve(
          [
            [tx, ty, -0.12],
            [tx + 0.02, ty + 0.01, 1.2],
            [tx - 0.05, ty + 0.03, ZP + 0.6],
            [tx + 0.03, ty + 0.02, zK],
            [tx + 0.12, ty - 0.02, zK + 1.5],
          ],
          0.28
        );
      H.schlauch(
        'eichenrinde',
        S0,
        t => {
          const z = -0.12 + t * (zK + 1.6);
          return tr(Math.max(0, z)) * (1 + 0.04 * Math.sin(z * 3.1)) * (t > 0.7 ? 1 - (t - 0.7) * 1.9 : 1);
        },
        { seg: 14 }
      );
      // roots that run out into the ground
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + 0.3;
        H.schlauch(
          'eichenrinde',
          kurve(
            [
              [tx + Math.cos(a) * 0.22, ty + Math.sin(a) * 0.22, 0.42],
              [tx + Math.cos(a) * 0.42, ty + Math.sin(a) * 0.42, 0.13],
              [tx + Math.cos(a + 0.2) * 0.78, ty + Math.sin(a + 0.2) * 0.78, -0.04],
            ],
            0.16
          ),
          t => 0.13 - t * 0.085,
          { seg: 8 }
        );
      }
      const BUE = [],
        // v25-blick: in 3D the crown is the garden's own oak, grown out of this trunk (gb_krone.js); the limbs and clouds of leaves below are what the booklet
        // draws and weighs. Turned so that no bough and no leaf comes into the house, and none hangs lower than a head over the deck
        krone = was => ({ was, art: 'oakA', c: [tx, ty, zK - 2.33], sx: 0.15, sy: 0.115, dreh: 110 }),
        nurHeft = n0 => K.P.slice(n0).forEach(p => (p.krone = 0)),
        nAst = K.P.length;
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + 0.5,
          l = 1.5 + rnd(i, 1) * 1.1,
          z = zK - 0.35 + i * 0.24,
          e = [tx + Math.cos(a) * l, ty + Math.sin(a) * l - 0.25, z + 0.95 + rnd(i, 2) * 0.7],
          m = [tx + Math.cos(a) * l * 0.45, ty + Math.sin(a) * l * 0.45 - 0.05, z + 0.32 + rnd(i, 3) * 0.1];
        const A = kurve([[tx + 0.03, ty, z - 0.05], m, e], 0.24);
        H.schlauch('eichenrinde', A, t => 0.115 - t * 0.075, { seg: 8 });
        for (const s of [-1, 1]) {
          const f = [
            m[0] + Math.cos(a + s * 0.8) * 0.95,
            m[1] + Math.sin(a + s * 0.8) * 0.95,
            m[2] + 0.75 + rnd(i, s + 6) * 0.4,
          ];
          H.schlauch(
            'eichenrinde',
            kurve([m, [(m[0] + f[0]) / 2, (m[1] + f[1]) / 2, (m[2] + f[2]) / 2 + 0.1], f], 0.24),
            t => 0.05 - t * 0.03,
            { seg: 6 }
          );
          BUE.push(f);
        }
        BUE.push(e);
      }
      BUE.push([tx + 0.2, ty, zK + 2.7], [tx - 0.5, ty + 0.4, zK + 2.1], [tx + 0.7, ty - 0.5, zK + 2.2]);
      nurHeft(nAst);
      K.P[nAst].krone = krone('rinde');
      K.teil('Eichenlaub');
      const nLaub = K.P.length;
      BUE.forEach((p, i) => {
        const q = 0.4 + rnd(i, 11) * 0.22,
          h = 0.28 + rnd(i, 12) * 0.14;
        // the outer leaves in clouds round the ends of the twigs, two boxes askew to one another each
        K.huelle(
          'eichenlaub',
          p[0] - q,
          p[0] + q,
          p[1] - q * 0.72,
          p[1] + q * 0.72,
          p[2] - h,
          p[2] + h,
          34,
          i * 97 + 5
        );
        K.huelle(
          'eichenlaub',
          p[0] - q * 0.7,
          p[0] + q * 0.7,
          p[1] - q,
          p[1] + q,
          p[2] - h * 0.8,
          p[2] + h * 1.25,
          30,
          i * 89 + 41
        );
      });
      nurHeft(nLaub);
      K.P[nLaub].krone = krone('laub');
    }
    // ---------------- 8: what is in it ----------------
    const eingebaut = [],
      fest = [],
      Tw = CLD + F + 0.014,
      xi = hw - Tw,
      yi = hd - Tw;
    if (eing) wohnlich();
    function wohnlich() {
      K.phase(8);
      const bt = klemm(o.d * 0.34, 0.78, 0.95),
        bz = 0.42,
        ky = -yi + bt,
        L = cx - xi,
        Q = cx + xi;
      K.teil('Kojenbett');
      K.box('moebel', L, Q, ky - 0.03, ky, ZP, ZP + bz, 'x');
      K.box('moebel', L, Q, -yi, ky - 0.03, ZP + bz - 0.03, ZP + bz - 0.006, 'x', { cast: false });
      K.box('moebel', L, Q, ky - 0.034, ky + 0.012, ZP + bz - 0.03, ZP + bz + 0.075, 'x');
      for (const s of [-1, 1])
        K.box(
          'moebel',
          cx + s * xi * 0.5 - xi * 0.42,
          cx + s * xi * 0.5 + xi * 0.42,
          ky,
          ky + 0.015,
          ZP + 0.06,
          ZP + bz - 0.07,
          'x'
        );
      K.col(L, Q, -yi, ky, ZP, ZP + bz + 0.05);
      fest.push([-xi, xi, -yi, r2(ky), 0, bz + 0.1].map((v, i) => (i < 2 ? r2(v + cx) : r2(v))));
      K.fl('Ausstattung', 'Kojenbett mit zwei Schubladen', 1, 'Stück');
      const mz = ZP + bz + 0.09;
      D.mach('bunt', 'creme', S =>
        H.flaeche(
          null,
          (u, v) => {
            const e = Math.min(u, 1 - u) * 14,
              f = Math.min(v, 1 - v) * 7,
              q = Math.sqrt(1 - (1 - Math.min(1, e)) ** 2) * Math.sqrt(1 - (1 - Math.min(1, f)) ** 2);
            return [L + 0.015 + (Q - L - 0.03) * u, -yi + 0.015 + (bt - 0.06) * v, ZP + bz + 0.09 * q];
          },
          16,
          8,
          { S }
        )
      );
      D.ueberwurf('sterne', L + 0.55, Q - 0.015, -yi + 0.05, ky + 0.012, mz, 0.2, { k: 2 });
      D.kissen([L + 0.28, -yi + bt * 0.48, mz + 0.05], 0.44, 0.6, 0.15, 'streifen', 0, 90);
      D.kissen([L + 0.22, -yi + 0.13, mz + 0.18], 0.38, 0.36, 0.13, 'wellen', 6, 18);
      D.kissen([Q - 0.3, -yi + 0.13, mz + 0.19], 0.42, 0.38, 0.14, 'gelb', -5, 18);
      D.gefaltet([Q - 0.3, ky - 0.24, mz + 0.012], 0.4, 0.3, 'karo', 88);
      // a bear who lives here
      D.bei([L + 0.62, -yi + 0.17, mz + 0.012], 14, () => {
        D.kugel('bunt', 'zimt', [0, 0, 0.1], 0.092, 1.12, 12);
        D.kugel('bunt', 'zimt', [0, 0.012, 0.25], 0.07, 0.95, 12);
        D.kugel('bunt', 'ton', [0, 0.07, 0.236], 0.031, 0.85, 8);
        for (const s of [-1, 1]) {
          D.kugel('bunt', 'zimt', [s * 0.052, 0.0, 0.312], 0.025, 1, 8);
          D.kugel('bunt', 'zimt', [s * 0.1, 0.035, 0.13], 0.036, 1.3, 8);
          D.kugel('bunt', 'zimt', [s * 0.062, 0.1, 0.045], 0.042, 1, 8);
          D.kugel('glanz', 'schwarz', [s * 0.024, 0.071, 0.262], 0.0075, 1, 6);
        }
        D.kugel('glanz', 'schwarz', [0, 0.1, 0.243], 0.0095, 0.8, 6);
        D.band(
          'bunt',
          'rot',
          [
            [-0.06, 0.035, 0.186],
            [0, 0.066, 0.18],
            [0.06, 0.035, 0.186],
          ],
          [0.004, 0.022],
          [0, 0, 1]
        );
      });
      D.fertig('Bettzeug');
      // a chest to sit on under the round window, the map, books, a shelf of finds
      K.teil('Truhenbank');
      const cy0 = ky + 0.1,
        cy1 = Math.min(yi - 0.12, cy0 + 0.92);
      K.box('moebel', L, L + 0.4, cy0, cy1, ZP, ZP + 0.4, 'y');
      K.box('eiche', L - 0.0, L + 0.43, cy0 - 0.015, cy1 + 0.015, ZP + 0.4, ZP + 0.432, 'y');
      K.box('ofen', L + 0.4, L + 0.408, (cy0 + cy1) / 2 - 0.03, (cy0 + cy1) / 2 + 0.03, ZP + 0.3, ZP + 0.39, null, {
        cast: false,
      });
      K.col(L, L + 0.42, cy0, cy1, ZP, ZP + 0.43);
      fest.push([r2(L), r2(L + 0.43), r2(cy0), r2(cy1), 0, 0.45]);
      K.fl('Ausstattung', 'Truhenbank', 1, 'Stück');
      D.kissen([L + 0.21, (cy0 + cy1) / 2, ZP + 0.465], cy1 - cy0 - 0.03, 0.39, 0.07, 'salbei', 90, 90);
      D.kissen([L + 0.1, cy1 - 0.2, ZP + 0.66], 0.34, 0.32, 0.12, 'karo', -90, 16);
      D.buchOffen([L + 0.22, cy0 + 0.24, ZP + 0.505], 74, 'petrol');
      D.fertig('Polster');
      // the right wall: a small table let down, finds in jars, a shelf over the window
      K.teil('Klapptisch');
      const wy = klemm((WR.a0 + WR.a1) / 2, ky + 0.42, yi - 0.4);
      K.box('eiche', Q - 0.42, Q, wy - 0.34, wy + 0.34, ZP + 0.66, ZP + 0.684, 'y');
      for (const s of [-1, 1])
        H.stab('eiche', [Q - 0.02, wy + s * 0.24, ZP + 0.3], [Q - 0.33, wy + s * 0.24, ZP + 0.655], [0.03, 0.03]);
      K.col(Q - 0.42, Q, wy - 0.34, wy + 0.34, ZP, ZP + 0.7);
      fest.push([r2(Q - 0.42), r2(Q), r2(wy - 0.34), r2(wy + 0.34), 0.62, 0.9]);
      K.box('moebel', Q - 0.17, Q, ky + 0.06, yi - 0.1, ZP + 1.62, ZP + 1.642, 'y');
      K.fl('Ausstattung', 'Klapptisch und Wandbord', 1, 'Satz');
      D.bei([Q - 0.21, wy, ZP + 0.684], 90, () => {
        D.kasten('bunt', 'papier', -0.24, 0.08, -0.12, 0.12, 0, 0.0015, { oben: 'landkarte' });
        D.tasse([0.17, 0.09, 0], 'emailgruen', 30);
        D.tasse([-0.27, 0.12, 0], 'rost', 160);
        D.draht(
          'bunt',
          'gelb',
          [
            [-0.06, 0.02, 0.005],
            [0.07, 0.1, 0.005],
          ],
          0.0035,
          6
        );
        // a glass of glow-worms
        D.rund(
          'glanz',
          'taube',
          [0.24, -0.08, 0],
          [
            [0.001, 0.003],
            [0.036, 0.003],
            [0.04, 0.012],
            [0.04, 0.02],
          ],
          12
        );
        for (let i = 0; i < 7; i++)
          D.kugel(
            'leucht',
            'gelb',
            [0.24 + Math.cos(i * 2.4) * 0.024, -0.08 + Math.sin(i * 2.4) * 0.024, 0.03 + i * 0.012],
            0.0052,
            1,
            5
          );
        D.rund(
          'bunt',
          'kork',
          [0.24, -0.08, 0.125],
          [
            [0.036, 0],
            [0.037, 0.018],
            [0.001, 0.02],
          ],
          10
        );
        D.lampe([0.24, -0.08, 0.09], 0.28, 2.2);
      });
      const bl = yi - 0.16 - ky,
        bm = (ky + 0.06 + yi - 0.1) / 2;
      D.buecher([Q - 0.15, bm - bl * 0.22, ZP + 1.642], bl * 0.5, 15, 0.25, 90);
      ['heu', 'taube', 'rost'].forEach((s, i) =>
        D.bei([Q - 0.09, bm + bl * 0.1 + i * 0.1, ZP + 1.642], 90, () =>
          D.glas([0, 0, 0], s, 0.11 + (i % 2) * 0.03, 0.038, 'kork')
        )
      );
      if (bl > 1) D.topfpflanze([Q - 0.09, bm + bl * 0.42, ZP + 1.642], 0.2, 'efeu', 6, 'terra');
      D.fertig('Fundstücke');
      // pictures, the rules, hat and rope, pennants under the ridge
      const yF = yi;
      D.bei([(FV.a0 + FV.a1) / 2, yF, ZP + 0.6], 180, () => D.bild([0, 0, 0], 0.3, 0.24, 'tafel', 'kiefer'));
      D.haken([Math.min(Q - 0.2, door.a1 + 0.24), yF, ZP + 1.5], ['hut', 'tasche'], 180, 0.17);
      D.bei([cx - xi * 0.36, -yi, ZP + 1.32], 0, () => D.bild([0, 0, 0], 0.36, 0.36, 'landkarte', 'nuss'));
      D.wimpel([L + 0.012, ky + 0.12, zE + 0.02], [Q - 0.012, ky + 0.12, zE + 0.02], 10, undefined, 0.1); // (v25-sinn: from wall to wall)
      D.fertig('Wandschmuck');
      D.rundteppich([cx + 0.06, (ky + yi) / 2 - 0.02, ZP], Math.min(0.62, (yi - ky) / 2 - 0.06));
      D.fertig('Teppich');
      // light: a lantern under the ridge, stars over the bed, a string of lights round the deck and over the bridge
      D.pendel([cx, 0.16, zR(0.1) - 0.2], 0.3, 'papier', 0.13, 'korb');
      D.lichterkette(
        [
          [L + 0.02, -yi + 0.05, zE - 0.12],
          [cx - xi * 0.4, -yi + 0.05, zUnter(cx - xi * 0.4, -yi) - 0.17],
          [cx, -yi + 0.05, zUnter(cx, -yi) - 0.27],
          [cx + xi * 0.4, -yi + 0.05, zUnter(cx + xi * 0.4, -yi) - 0.17],
          [Q - 0.02, -yi + 0.05, zE - 0.12],
        ],
        { je: 0.2, k: 0.24, durchhang: 0.1 }
      );
      D.fertig('Lichter');
      eingebaut.push({
        art: 'licht',
        x: r2(cx),
        y: 0.16,
        z: r2(zR(0.1) - ZP - 0.62),
        label: 'Licht',
        d: null,
        i: -1,
        k: 7,
        fest: 'licht',
        farbe: 0xffc078,
        weite: 4,
        staerke: 0.6,
        selbst: true,
        schalter: [r2(door.a1 + 0.12), r2(yi - 0.02), 1.12],
      });
      eingebaut.push(
        {
          art: 'liegen',
          x: r2(cx),
          y: r2(-yi + bt / 2),
          z: r2(bz + 0.12),
          label: 'In die Koje legen',
          d: null,
          i: -1,
          k: 1,
          fest: 'koje',
          eye: r2(bz + 0.38),
          yaw: 90,
          zu: [r2(cx), r2(ky + 0.36)],
        },
        {
          art: 'sitzen',
          x: r2(cx + xi * 0.2),
          y: r2(ky - 0.12),
          z: r2(bz + 0.02),
          label: 'Auf die Bettkante setzen',
          d: null,
          i: -1,
          k: 3,
          fest: 'koje',
          eye: r2(bz + 0.74),
          yaw: 0,
          zu: [r2(cx + xi * 0.2), r2(ky + 0.36)],
        },
        {
          art: 'sitzen',
          x: r2(L + 0.22),
          y: r2((cy0 + cy1) / 2),
          z: 0.5,
          label: 'Ans runde Fenster setzen',
          d: null,
          i: -1,
          k: 2,
          fest: 'truhe',
          eye: 1.2,
          yaw: 90,
          zu: [r2(L + 0.62), r2((cy0 + cy1) / 2)],
        }
      );
      // outside: lanterns, the light string, a telescope, a basket on its pulley, a swing under the deck
      const s0 = [cx - hw - 0.06, yv - 0.04, ZP + 1.0],
        s1 = [cx + hw + 0.05, yv - 0.04, ZP + 1.0];
      D.lichterkette(
        [
          [cx - hw - 0.06, hd + 0.08, ZP + 1.0],
          s0,
          [cx, yv - 0.04, ZP + 0.99],
          s1,
          [cx + hw + 0.05, ym + 0.5, ZP + 1.0],
          [x0b + BR / 2, ym + 0.48, zBr(x0b + BR / 2) + 0.9],
          [xL + 0.05, ym + 0.5, ZP + 1.0],
          [xL + 0.05, ym + LA / 2 - 0.04, ZP + 1.0],
          [xL + LA - 0.04, ym + LA / 2 - 0.04, ZP + 1.0],
        ],
        { je: 0.26, k: 0.26, durchhang: 0.09 }
      );
      D.draht(
        'bunt',
        'eisen',
        kurve(
          [
            [door.a0 - 0.2, hd + 0.03, ZP + 1.66],
            [door.a0 - 0.2, hd + 0.1, ZP + 1.76],
            [door.a0 - 0.2, hd + 0.17, ZP + 1.72],
          ],
          0.05
        ),
        0.006,
        5
      );
      D.laterne([door.a0 - 0.2, hd + 0.17, ZP + 1.36], 'eisen', 1, 10);
      D.laterne([xs - 0.62, ys + 0.05, 0.02], 'eisen', 1.2, 20);
      const fx = cx + hw * 0.62,
        fy = yv - 0.3;
      D.bei([fx, fy, ZP], 24, () => {
        for (let i = 0; i < 3; i++)
          D.draht(
            'bunt',
            'nuss',
            [
              [Math.cos(i * 2.094) * 0.2, Math.sin(i * 2.094) * 0.2, 0],
              [0, 0, 0.86],
            ],
            0.012,
            6
          );
        D.bei(
          [0, 0, 0.9],
          0,
          () => {
            D.draht(
              'glanz',
              'messing',
              [
                [0, -0.2, 0],
                [0, 0.08, 0],
              ],
              0.021,
              12
            );
            D.draht(
              'glanz',
              'messing',
              [
                [0, 0.06, 0],
                [0, 0.36, 0],
              ],
              0.029,
              12
            );
            for (const y of [-0.2, 0.06, 0.345])
              D.draht(
                'glanz',
                'kupfer',
                [
                  [0, y, 0],
                  [0, y + 0.018, 0],
                ],
                y < 0 ? 0.027 : 0.034,
                12
              );
          },
          14
        );
      });
      K.col(fx - 0.1, fx + 0.1, fy - 0.1, fy + 0.1, ZP, ZP + 1.1);
      const px = cx + hw - 0.5,
        py = yv + 0.42;
      D.draht(
        'bunt',
        'rinde',
        [
          [px, yv - 0.05, ZP - 0.1],
          [px, yv - 0.05, ZP + 1.78],
        ],
        0.04,
        8
      );
      D.draht(
        'bunt',
        'rinde',
        [
          [px, yv - 0.08, ZP + 1.72],
          [px, py + 0.06, ZP + 1.72],
        ],
        0.032,
        8
      );
      D.draht(
        'bunt',
        'rinde',
        [
          [px, yv - 0.05, ZP + 1.34],
          [px, py - 0.12, ZP + 1.7],
        ],
        0.022,
        7
      );
      D.bei(
        [px, py, ZP + 1.61],
        90,
        () =>
          D.rund(
            'bunt',
            'nuss',
            [0, 0, -0.012],
            [
              [0.001, 0],
              [0.05, 0],
              [0.042, 0.012],
              [0.05, 0.024],
              [0.001, 0.024],
            ],
            14
          ),
        90
      );
      D.draht(
        'bunt',
        'sand',
        [
          [px, py + 0.045, ZP + 1.61],
          [px, py + 0.045, 0.98 + 0.2],
        ],
        0.006,
        5
      );
      D.draht(
        'bunt',
        'sand',
        [
          [px, py - 0.045, ZP + 1.61],
          [px, yv - 0.02, ZP + 0.72],
        ],
        0.006,
        5
      );
      D.korb([px, py + 0.045, 0.66], 0.17, 0.2, 'aepfel');
      D.draht(
        'bunt',
        'sand',
        [
          [px, py + 0.045, 1.05],
          [px, py + 0.045, 1.2],
        ],
        0.006,
        5
      );
      const sx = cx + 0.2,
        zS = zJ0;
      for (const s of [-1, 1])
        D.draht(
          'bunt',
          'sand',
          [
            [sx + s * 0.22, -hd + 0.12 + 0.0, zB0 + 0.02],
            [sx + s * 0.22, -hd + 0.12, 0.47],
          ],
          0.011,
          6
        );
      D.kasten('bunt', 'maserung', sx - 0.27, sx + 0.27, -hd + 0.01, -hd + 0.23, 0.44, 0.468);
      void zS;
      eingebaut.push({
        art: 'schaukeln',
        x: r2(sx),
        y: r2(-hd + 0.12),
        z: r2(0.48 - ZP),
        label: 'Schaukeln',
        d: null,
        i: -1,
        k: 9,
        fest: 'schaukeln',
        eye: r2(1.24 - ZP),
        yaw: 180,
        zu: [r2(sx), r2(-hd - 0.5)],
        pivot: r2(zB0 - ZP),
      });
      D.topfpflanze([xL + LA - 0.22, ym + LA / 2 - 0.24, ZP], 0.34, 'geranie', 5, 'terra');
      D.fertig('Lichter und Korb', { aussen: true });
      K.fl('Ausstattung', 'Textilien, Lampen, Fundstücke, Kleines', 1, 'Satz');
      K.fl('Ausstattung', 'Schaukel, Flaschenzug mit Korb, Fernrohr', 1, 'Satz');
    }
    // ---------------- colliders: the walls ----------------
    const zo = zE + 0.3;
    K.col(cx - hw, cx + hw, -hd, -hd + Tw, ZP - 0.1, zo);
    K.col(cx - hw, cx - hw + Tw, -hd, hd, ZP - 0.1, zo);
    K.col(cx + hw - Tw, cx + hw, -hd, hd, ZP - 0.1, zo);
    K.col(cx - hw, door.a0, hd - Tw, hd, ZP - 0.1, zo);
    K.col(door.a1, cx + hw, hd - Tw, hd, ZP - 0.1, zo);
    const R = HKIT.raum(T0, o, {
        hw: r2(xi),
        hd: r2(yi),
        zf: ZP,
        zh: r2(o.h),
        tuer: null,
        fenster: [],
        fest,
        eingebaut,
      }),
      innen = HKIT.einrichten(K, o, R, [], id => HKIT.DINGE.finde(id)),
      first = zR(1) + 0.06,
      q = { nP: PO.length, n, nB, nR, ZP, mitBaum, zF: r3(dach(1, 0, 1)[2] - 0.2) };
    return {
      typ: T0.id,
      o,
      parts: K.P,
      cols: K.C,
      walks: K.W,
      doors,
      foot: {
        hx: GW / 2,
        hy: hd,
        ver: VV,
        roof: [-GW / 2 - 0.2, GW / 2, Math.min(yc - by, ys - 0.4), Math.max(yc + by, yv)],
        door: [door.a0, door.a1],
        bare: true,
        bareL: [[xs - 0.7, xs + 0.7, ys - 0.5, ys + 0.8]],
        bareX: 0,
        drape: false,
        klasse: 0,
        straeucher: null,
      },
      facts: {
        name: T0.name,
        kind: 'haus',
        grund: r2(o.w * o.d + (o.w + 0.2) * VV + LA * LA),
        innen: r2(4 * xi * yi),
        raum: r2(o.w * o.d * (o.h + HR * 0.4)),
        wand: r2(zE),
        wandMittel: r2(zE + HR * 0.4),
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
        vor: 2.6,
        tief: 0.16, // (the oak's roots)
        oben: mitBaum ? r2(zE + 6.35) : r2(first + 0.4), // (v25-blick: the kit's oak)
        // up the stair, over the bridge, through the door
        weg: [
          [xs, ys - 1],
          [xs, ym],
          [x0b - 0.35, ym],
          [dx, ym],
          [dx, hd - 0.55],
        ],
      },
      list: K.L,
      extra: {},
      innen,
      licht: D.licht,
      lichtRaum: {
        box: [cx - hw + 0.05, cx + hw - 0.05, -hd + 0.05, hd - 0.05, ZP - 0.01, zR(0) - 0.02],
        first: [cx, zUnter(cx + hw, yc), zUnter(cx, yc)], // v25-drinnen: the ridge's place, the roof at the wall and under the ridge
      },
      phasen: phasen(q, o, eing),
      bau: bauweise(q, o, eing, { x0: -GW / 2, x1: GW / 2, y0: Math.min(-hd - 0.3, ys - 0.4), y1: yv }),
      rat: () => [
        [
          'tipp',
          'baumhaus',
          'Das Haus steht auf eigenen Stützen: Der Baum wird nicht angebohrt und darf sich im Wind bewegen.',
          `Rund um den Stamm bleiben 12 cm Luft, denn eine Eiche wächst jedes Jahr einen halben Zentimeter in die Breite. Den Baum vorher von einem Baumpfleger ansehen lassen. Die Fundamente von Hand graben und dicken Wurzeln ausweichen.`,
        ],
        [
          'hint',
          'baumhaus-fall',
          `Der Boden liegt ${String(ZP).replace('.', ',')} m hoch: rundherum Geländer mit 1 m Höhe, darunter weicher Boden.`,
          'Kein Spalt breiter als 11 cm, kein Netz mit Maschen, an denen Kinder hochklettern können, ohne dass jemand zuschaut. Unter Steg und Deck 30 cm Rindenmulch einfüllen. Für kleine Kinder die Höhe 1,6 m wählen und ein Törchen an die Treppe setzen.',
        ],
      ],
    };
  }
  // the leaf: four rough boards, two ledges, a heart sawn into it
  function blatt(w, h) {
    const P = [],
      box = (m, x0, x1, d0, d1, z0, z1, g) => P.push({ t: 'box', m, a: [x0, x1, d0, d1, z0, z1], g: g || null });
    for (const [p, q, i] of bretter(0.004, w - 0.004, 0.18, 0.004, 21))
      box('tuerholz', p, q, 0, 0.024 - rnd(i, 2) * 0.002, 0.004 + rnd(i, 3) * 0.012, h - rnd(i, 5) * 0.01, 'z');
    // (tongues in the joints: a core in the middle, no daylight comes through)
    box('tuerholz', 0.012, w - 0.012, 0.007, 0.014, 0.03, h - 0.03, 'z');
    for (const z of [0.2, h - 0.32]) box('tuerholz', 0.03, w - 0.03, -0.024, 0, z, z + 0.11, 'x');
    P.push({
      t: 'stab',
      m: 'tuerholz',
      von: [0.07, -0.012, 0.31],
      bis: [w - 0.07, -0.012, h - 0.32],
      q: [0.022, 0.09],
      n: [0, 0, 1],
    });
    // the heart: dark in the board, at night the light behind it
    const H0 = [
      [0, -0.075],
      [0.03, -0.045],
      [0.058, -0.012],
      [0.064, 0.02],
      [0.048, 0.044],
      [0.024, 0.046],
      [0, 0.026],
    ];
    const Q = [
      ...H0,
      ...H0.slice(1, -1)
        .reverse()
        .map(p => [-p[0], p[1]]),
    ];
    P.push({
      t: 'prism',
      m: 'leucht',
      ax: 'y',
      a0: -0.002,
      a1: 0.0255,
      poly: Q.map(p => [w / 2 + p[0], h - 0.52 + p[1]]),
    });
    for (const z of [0.24, h - 0.28]) {
      box('ofen', 0, w * 0.55, 0.024, 0.029, z, z + 0.032, 'x');
      P.push({ t: 'pipe', m: 'ofen', ax: 'z', c: [0.003, 0.024, z + 0.016], len: 0.065, r: 0.01 });
    }
    // the latch: a piece of branch on both sides
    for (const s of [1, -1])
      P.push({
        t: 'stab',
        m: 'rundholz',
        von: [w - 0.09, s > 0 ? 0.055 : -0.03, 0.82],
        bis: [w - 0.075, s > 0 ? 0.055 : -0.03, 1.04],
        q: [0.028, 0.028],
        rund: 7,
      });
    for (const z of [0.86, 1.0])
      P.push({ t: 'pipe', m: 'rundholz', ax: 'y', c: [w - 0.083, 0.034, z], len: 0.045, r: 0.009 });
    return P;
  }
  const phasen = (q, o, eing) => ({
    1: [
      'fundament',
      'Punktfundamente',
      'Fundamente',
      `${q.nP} Löcher von Hand graben, 80 cm tief, und dicken Wurzeln ausweichen. Den Beton bis knapp über den Boden ziehen und den Stützenfuß ausrichten, bevor er fest wird.`,
    ],
    2: [
      'traeger',
      'Pfosten und Träger',
      'Träger',
      'Die Pfosten aus Robinie faulen auch ohne Anstrich nicht. Darauf die Unterzüge, jeder mit zwei Schlossschrauben. Schräge Kopfbänder in beide Richtungen halten alles still, auch wenn jemand hüpft.',
    ],
    3: [
      'geruest',
      'Deck und Wandgerüst',
      'Deck',
      `Die Dielen quer mit 5 mm Fuge aufschrauben.${q.mitBaum ? ' Um den Stamm bleibt ein runder Ausschnitt mit 12 cm Luft.' : ''} Danach die vier leichten Wände liegend auf dem Deck bauen und aufrichten.`,
    ],
    4: [
      'sparren',
      'Geschwungener Dachstuhl',
      'Sparren',
      'Die Firstbohle ist an den Enden höher als in der Mitte. Die Sparren werden nach einer Schablone gesägt: unten flach, oben steil. So bekommt das Dach seinen Schwung.',
    ],
    5: [
      'dach',
      'Schalung und Schindeln',
      'Dach',
      `Schmale Bretter und ${q.nR} Reihen Lärchenschindeln auf jeder Seite, jede mit zwei Edelstahlnägeln. Zum Schluss Windbretter an die Giebel und zwei Bretter über den First.`,
    ],
    6: [
      'wand',
      'Bretter mit Baumkante',
      'Wände',
      'Bretter mit natürlicher Kante von unten nach oben, jedes überdeckt das vorige um drei Finger. Die Fenster sitzen in Brettern mit rundem Ausschnitt, die Tür hängt an zwei Langbändern.',
    ],
    7: [
      'steg',
      'Steg, Treppe, Geländer',
      'Steg',
      `Zwei Seile zwischen Deck und Podest spannen, darauf ${q.nB} Bohlen verschrauben. Die Treppe hat ${q.n} gleich hohe Schritte. Das Geländer aus Ästen und Seilnetz ist überall einen Meter hoch.`,
    ],
    8: [
      'innen',
      eing ? 'Koje, Truhe und Lichter' : 'Einrichtung',
      'Innen',
      'Hinten die Koje mit Schubladen, unter dem runden Fenster eine Truhe zum Sitzen. Lichterketten mit kleinem Akku, denn Kerzen haben hier oben nichts zu suchen. Unter dem Deck hängt die Schaukel.',
    ],
  });
  function bauweise(q, o, eing, x) {
    const BAND = 'Maßband',
      WW = 'Wasserwaage',
      AS = 'Akkuschrauber',
      zp = String(q.ZP).replace('.', ',');
    return {
      das: 'Das Baumhaus',
      R: [x.x0, x.x1, x.y0, x.y1],
      platz: {
        titel: 'Den Baum ansehen, Maß nehmen',
        was: 'Mit einem Baumpfleger prüfen, ob der Baum gesund ist und welche Äste bleiben. Die Lage der Pfosten mit Pflöcken abstecken, mindestens 80 cm vom Stamm.',
        achten: 'Kein Pflock steht auf einer dicken Wurzel.',
        fehler: 'Einen großen Ast absägen, weil er im Weg ist. Das Haus richtet sich nach dem Baum, nicht umgekehrt.',
        werkzeug: [BAND, 'Pflöcke und Schnur', 'Spaten'],
        material: ['Robinienpfosten', 'Lärchenbalken', 'Bretter mit Baumkante'],
        min: 120,
      },
      schritte: [
        {
          id: 'fundament',
          ph: 1,
          titel: `${q.nP} Fundamente gießen`,
          was: 'Die Löcher von Hand graben, 30 cm breit und 80 cm tief. Schalung aus einem Rohrstück aufsetzen, Beton einfüllen, den Stützenfuß hineindrücken und nach der Schnur ausrichten.',
          achten: 'Alle Stützenfüße stehen in einer Flucht, die Schnur berührt jeden.',
          fehler: 'Mit dem Bagger graben. Er zerreißt die Wurzeln, und der Baum stirbt Jahre später.',
          werkzeug: ['Spaten', 'Schnur', WW, 'Eimer'],
          material: ['Beton', 'Stützenfüße'],
          min: 600,
          warten: 72,
          art: 'legen',
          fest: 'klopfen',
          aus: [['Fundament', 'Fundament']],
        },
        {
          id: 'pfosten',
          ph: 2,
          titel: 'Robinienpfosten aufstellen',
          was: `Jeden Pfosten in seinen Fuß stellen, ausrichten und mit zwei Latten abstützen. Danach alle auf derselben Höhe absägen, so dass das Deck ${zp} m hoch liegt.`,
          achten: 'Mit der Schlauchwaage von Pfosten zu Pfosten: überall derselbe Strich.',
          fehler: 'Die Pfosten vorher auf Länge sägen. Kein Fundament gerät genau gleich hoch.',
          sicher: 'Zu zweit aufrichten, der Pfosten ist schwerer, als er aussieht.',
          werkzeug: ['Schlauchwaage', 'Handsäge', AS, 'Latten'],
          material: ['Rundholz Robinie Ø 17 cm'],
          min: 420,
          leute: 3,
          aus: [['Rundholzpfosten', 'Pfosten']],
        },
        {
          id: 'traeger',
          ph: 2,
          titel: 'Unterzüge, Kopfbänder, Balken',
          was: 'Die Unterzüge auf die Pfosten legen und durchbolzen. Dann die Kopfbänder einpassen, erst danach die Balken für den Boden, alle 50 cm einen.',
          achten: 'Kräftig an einem Pfosten rütteln: Es bewegt sich nichts.',
          fehler: 'Kopfbänder nur in eine Richtung einbauen. Das Haus schwankt dann quer dazu.',
          sicher: 'Vom Gerüst arbeiten, nicht von der Leiter: Man braucht beide Hände.',
          werkzeug: ['Bohrmaschine', 'Schraubenschlüssel', 'Gerüst', WW],
          material: ['Balken 10 × 18 cm', 'Balken 6 × 12 cm', 'Schlossschrauben M12'],
          min: 600,
          leute: 3,
          aus: [
            ['Unterzug', 'Unterzug'],
            ['Strebe', 'Kopfband', { je: 2 }],
            ['Deckenbalken', 'Bodenbalken'],
          ],
        },
        {
          id: 'deck',
          ph: 3,
          titel: 'Das Deck verlegen',
          was: `Die Dielen quer über die Balken schrauben, mit 5 mm Fuge für den Regen.${q.mitBaum ? ' Um den Stamm jede Diele einzeln anzeichnen und rund aussägen.' : ''}`,
          achten: q.mitBaum ? 'Zwischen Holz und Rinde passt überall eine Handbreit.' : 'Alle Fugen sind gleich breit.',
          fehler: 'Die Dielen dicht aneinander legen. Laub und Wasser bleiben stehen, das Holz fault.',
          sicher: 'Zuerst ein vorläufiges Geländer anschrauben, dann erst auf dem Deck arbeiten.',
          werkzeug: ['Stichsäge', AS, 'Abstandsklötze'],
          material: ['Dielen Lärche 32 mm'],
          min: 420,
          art: 'legen',
          aus: [['Dielenboden', 'Dielen', { je: 4 }]],
        },
        {
          id: 'waende',
          ph: 3,
          titel: 'Die vier Wände aufrichten',
          was: 'Auf dem Deck jede Wand liegend zusammenschrauben, Öffnungen gleich einbauen. Zu zweit aufrichten, an den Ecken verschrauben, unten durch die Dielen in die Balken.',
          achten: 'Beide Diagonalen im Grundriss sind gleich lang.',
          fehler: 'Die Wände unten am Boden bauen und hochheben. Oben gebaut wiegt keine zu viel.',
          werkzeug: ['Akku-Kreissäge', AS, 'Winkel', WW],
          material: ['Kantholz 7 × 7 cm'],
          min: 480,
          aus: [['Wandgerüst', 'Wandgerüst', { je: 5 }]],
        },
        {
          id: 'sparren',
          ph: 4,
          titel: 'First und Sparren mit Schwung',
          was: 'Eine Schablone aus einem Brett sägen und danach alle Sparren. Die Firstbohle auf zwei Hilfsstützen legen, dann die Sparren paarweise dagegen stellen.',
          achten: 'Vom Garten aus gesehen läuft der First in einem sanften Bogen.',
          fehler: 'Den Bogen zu stark machen. Mehr als eine Handbreit wirkt wie ein Fehler.',
          werkzeug: ['Stichsäge', 'Schablone', AS],
          material: ['Bohlen 6 × 20 cm', 'Firstbohle'],
          min: 480,
          geruest: { x: x.x0 + 0.1 + o.w / 2, y: 0, b: 0.4, z0: q.ZP, z1: q.zF },
          aus: [
            ['Firstbohle', 'Firstbohle', { je: 'alles' }],
            ['Sparren', 'Sparren', { je: 2 }],
          ],
        },
        {
          id: 'dach',
          ph: 5,
          weg: 'geruest',
          titel: 'Verschalen und mit Schindeln decken',
          was: `Schmale Bretter von unten nach oben, darauf ${q.nR} Reihen Schindeln je Seite. Jede Reihe überdeckt die vorige zu zwei Dritteln. Die Windbretter an den Giebeln folgen dem Schwung.`,
          achten: 'Von drinnen fällt nirgends Licht durch.',
          fehler: 'An der Traufe nur eine Lage. Dort läuft das meiste Wasser, deshalb unten doppelt beginnen.',
          sicher: 'Wer auf dem Dach arbeitet, ist mit einem Gurt am First gesichert.',
          werkzeug: ['Hammer', 'Akku-Kreissäge', 'Sicherungsgurt', 'Dachleiter'],
          material: ['Bretter 20 mm', 'Lärchenschindeln', 'Edelstahlnägel, zwei je Schindel'],
          min: 1080,
          art: 'legen',
          aus: [
            ['Dachschalung', 'Dachfläche', { kg: 70 }],
            ['Holzschindel', 'Schindelfläche', { kg: 120 }],
            ['Windbrett', 'Windbretter', { je: 2 }],
          ],
        },
        {
          id: 'schwarten',
          ph: 6,
          titel: 'Bretter mit Baumkante anschrauben',
          was: 'Unten beginnen. Jedes Brett liegt drei Finger breit über dem vorigen, die gewachsene Kante zeigt nach unten. In die Ecken kommen gerade Äste, sie decken die Enden ab.',
          achten: 'Keine zwei Kanten laufen gleich, trotzdem bleibt nirgends eine Lücke.',
          fehler: 'Die Rinde dranlassen. Darunter leben Käfer, und nach zwei Jahren fällt sie ab.',
          werkzeug: ['Akku-Kreissäge', AS, 'Schäleisen'],
          material: ['Bretter mit Baumkante', 'rund 80 Edelstahlschrauben 5 × 60', '4 gerade Äste'],
          min: 720,
          aus: [
            ['Schwartenbrett', 'Schwartenbretter', { je: 4 }],
            ['Eckpfosten', 'Eckpfosten'],
            ['Innenschalung', 'Innenbretter', { je: 7 }],
          ],
        },
        {
          id: 'fenster',
          ph: 6,
          titel: 'Runde und eckige Fenster einsetzen',
          was: 'Für jedes runde Fenster ein breites Brett mit der Stichsäge kreisrund aussägen, die Scheibe von hinten mit einem Ring befestigen. Am besten bruchfestes Glas nehmen.',
          achten: 'Regen läuft über den Rahmen ab und nicht dahinter.',
          fehler: 'Normales Fensterglas verwenden. Hier oben wird getobt.',
          werkzeug: ['Stichsäge', AS, 'Zirkel'],
          material: ['4 Scheiben, bruchfest', 'Rahmenbretter'],
          min: 360,
          aus: [
            ['Fensterrahmen', 'Fensterrahmen', { je: 'gruppe', kg: 9 }],
            ['Fensterscheibe', 'Scheibe', { je: 'gruppe', kg: 3, lager: 'glas' }],
          ],
        },
        {
          id: 'tuer',
          ph: 6,
          titel: 'Die Tür mit dem Herz einhängen',
          was: 'Vier rohe Bretter mit zwei Leisten und einer Strebe verbinden, das Herz mit der Laubsäge ausschneiden. Die Tür geht nach außen auf das Deck auf.',
          achten: 'Sie schließt von allein nicht: Der Wind soll sie nicht zuschlagen.',
          fehler: 'Ein Schloss einbauen, das sich von innen verriegeln lässt. Kinder sperren sich ein.',
          werkzeug: ['Laubsäge', AS, WW],
          material: ['Bretter 24 mm', '2 Langbänder'],
          min: 180,
          tuer: true,
          aus: [['Türrahmen', 'Türrahmen', { je: 'alles', kg: 9 }]],
        },
        {
          id: 'steg',
          ph: 7,
          titel: 'Hängesteg spannen',
          was: `Zwei Seile von Deck zu Podest führen, durch beide Unterzüge hindurch und mit Spannschlössern anziehen. Darauf ${q.nB} Bohlen mit Bügeln festschrauben.`,
          achten: 'In der Mitte hängt der Steg eine Handbreit durch, nicht mehr.',
          fehler: 'Die Seile nur um die Pfosten schlingen. Sie rutschen; jedes braucht eine eigene Öse.',
          sicher: 'Vor dem ersten Betreten mit drei Sandsäcken belasten.',
          werkzeug: ['Schraubenschlüssel', 'Bohrmaschine', 'Spannschloss'],
          material: ['Seile 16 mm', 'Spannschlösser', 'Bohlen 34 mm'],
          min: 420,
          leute: 3,
          aus: [['Hängesteg', 'Seil und Bohlen', { je: 3 }]],
        },
        {
          id: 'treppe',
          ph: 7,
          titel: `Treppe mit ${q.n} Schritten`,
          was: 'Zwei Wangen aus dicken Bohlen, die Tritte in Nuten eingelassen und verschraubt. Unten steht die Treppe auf einer Steinplatte.',
          achten: 'Alle Schritte sind gleich hoch, auch der letzte auf das Podest.',
          fehler:
            'Eine Leiter bauen, weil sie weniger Platz braucht. Mit einem Kissen unter dem Arm kommt man sie nicht hinauf.',
          werkzeug: ['Oberfräse', 'Akku-Kreissäge', AS, WW],
          material: ['Bohlen 5 × 22 cm', 'Trittbohlen 4 cm'],
          min: 360,
          aus: [['Treppe', 'Treppenteil', { je: 2 }]],
        },
        {
          id: 'gelaender',
          ph: 7,
          titel: 'Geländer und Seilnetz',
          was: 'Gerade Äste als Pfosten außen an die Balken schrauben, einen glatten Ast als Handlauf darauf. Das Netz aus Seil dazwischen knüpfen, die Maschen kleiner als 11 cm.',
          achten: 'Eine Kinderfaust passt hindurch, ein Kopf nicht.',
          fehler: 'Waagerechte Stangen einbauen. Kinder klettern daran hoch wie auf einer Leiter.',
          sicher: 'Mit dem ganzen Gewicht gegen jedes Feld lehnen, bevor Kinder hinaufdürfen.',
          werkzeug: [AS, 'Bohrmaschine', 'Messer'],
          material: ['Äste, geschält', 'Seil 8 mm und 16 mm'],
          min: 720,
          aus: [['Geländer', 'Geländer', { je: 34 }]],
        },
        ...(q.mitBaum
          ? [
              {
                id: 'baum',
                ph: 7,
                titel: 'Der Baum bleibt, wie er ist',
                was: 'Nichts am Baum festschrauben und keine Seile um den Stamm legen. Jedes Frühjahr den Ausschnitt im Deck ansehen und nachschneiden, wenn die Rinde näher kommt.',
                achten: 'Bei Wind bewegt sich der Stamm frei, nichts reibt.',
                fehler: 'Einen Haken in den Stamm drehen. Er wächst ein, und dort beginnt die Fäulnis.',
                werkzeug: ['Stichsäge', BAND],
                material: ['ein gesunder, großer Baum'],
                min: 30,
                fest: null,
                pruef: 'schauen',
                aus: [
                  ['Eiche', 'Eiche', { je: 'alles', kg: 0.1, lager: 'holz' }],
                  ['Eichenlaub', 'Krone', { je: 'alles', kg: 0.1, lager: 'klein' }],
                ],
              },
            ]
          : []),
        ...(eing
          ? [
              {
                id: 'koje',
                ph: 8,
                titel: 'Koje, Truhe und Klapptisch',
                was: 'Die Koje geht hinten von Wand zu Wand und steift das Haus zusätzlich aus. Darunter zwei Schubladen. Die Truhe unter dem runden Fenster hat einen Deckel mit Bremse.',
                achten: 'Der Deckel der Truhe bleibt offen stehen und fällt nicht auf Finger.',
                fehler: 'Fertige Möbel hinauftragen. Kaum etwas passt durch die Tür.',
                werkzeug: ['Akku-Kreissäge', AS, WW],
                material: ['Bretter 24 mm', 'Matratze', 'Beschläge'],
                min: 480,
                innen: true,
                aus: [
                  ['Kojenbett', 'Kojenteile', { je: 3 }],
                  ['Truhenbank', 'Truhenbank', { je: 'alles', kg: 21 }],
                  ['Klapptisch', 'Tisch und Bord', { je: 'alles', kg: 9 }],
                ],
              },
              {
                id: 'wohnen',
                ph: 8,
                titel: 'Einziehen, Lichter an',
                was: 'Bettzeug, Bücher, die Karte an die Wand. Lichterketten mit Akku über der Koje und am Geländer. Der Korb am Flaschenzug holt das Essen herauf, unter dem Deck hängt die Schaukel.',
                achten: 'Alle, die hier wohnen wollen, dürfen mitentscheiden.',
                fehler: 'Echte Kerzen aufstellen. Laternen mit LED sehen genauso schön aus.',
                werkzeug: ['Leiter', 'Haken und Schnur'],
                material: ['Matratze und Decken', 'Lichterketten mit Akku', 'Flaschenzug', 'Schaukelbrett'],
                min: 180,
                innen: true,
                fest: null,
                aus: [
                  ['Bettzeug', 'Bettzeug', { je: 'alles', kg: 7, lager: 'klein' }],
                  ['Polster', 'Polster', { je: 'alles', kg: 2, lager: 'klein' }],
                  ['Fundstücke', 'Bücher und Fundstücke', { je: 'alles', kg: 6, lager: 'klein' }],
                  ['Wandschmuck', 'Karte, Tafel, Wimpel', { je: 'alles', kg: 3, lager: 'klein' }],
                  ['Teppich', 'Teppich', { je: 'alles', kg: 3, lager: 'klein' }],
                  ['Lichter', 'Lichter innen', { je: 'alles', kg: 1, lager: 'klein' }],
                  ['Lichter und Korb', 'Lichter, Korb, Schaukel', { je: 'alles', kg: 12, lager: 'klein' }],
                ],
              },
            ]
          : []),
      ],
    };
  }
  return { typ, baue };
})();
