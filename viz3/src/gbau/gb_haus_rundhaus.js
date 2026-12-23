// ===================== natur-haeuser 3: the round house of clay and round timber (HRUNDHAUS, pure) =====================
// Falko, 22.12.2026: „… schön organisch, natürlich gestaltet … Rundungen“. A house without a corner: a ring of field stones, twelve peeled trunks in the round, a
// thick wall of clay between them with logs walled in across it (their ends are the pattern of the wall), round windows deep in it, a cone of round
// poles that lean on a wooden ring in the middle – daylight falls through it –, boards, and on top twelve centimetres of soil with herbs and grass.
// Inside a bench of clay runs along the wall to the clay stove, shelves bend with the round.
// Frame: the middle of the round is (0, 0), the door looks to +y; angles from +x counter-clockwise, metres.
import { HKIT } from './gb_haus_kit.js';
import { HDEKO } from './gb_haus_deko.js';
export const HRUNDHAUS = (() => {
  const { r2, r3, rnd, zit, TAU, RAD, bretter, klemm, add, sub, mal, ein, kreuz, pkt } = HKIT;
  const typ = H => ({
    id: 'rundhaus',
    name: 'Rundhaus mit Gründach',
    gruppe: 'Häuser',
    kind: 'haus',
    ganz: true,
    rund: true,
    text: 'Rundes Haus aus Lehm und Rundholz: runde Fenster tief in der Wand, eine warme Bank am Lehmofen, Licht von oben, Kräuter und Gras auf dem Dach.',
    def: H({
      w: 5.2,
      d: 5.2,
      h: 2.15,
      dach: 'kegel',
      neig: 22,
      ueb: 0.6,
      deck: 'gruen',
      wand: 'lehm',
      farbe: 'natur',
      tuer: 'einfach',
      fenster: 'eins',
      veranda: 0,
      fund: 'punkt',
      regen: false,
      innen: 'rund',
      rd: 5.2,
      mauer: 'scheit',
      krone: 'kraeuter',
    }),
    gr: [
      ['klein', 4.4, 4.4],
      ['mittel', 5.2, 5.2],
      ['groß', 6, 6],
    ],
    // (at most 6.1 m across: 30 m² of ground, as a garden house may have without a procedure – gb_regeln.js has the sources)
    lim: { w: [4.4, 6.1], d: [4.4, 6.1], h: [2, 2.4] },
    fest: ['dach', 'first', 'neig', 'deck', 'wand', 'tuerpos', 'veranda', 'regen', 'fund', 'tuer', 'fenster'],
    wahl: [
      {
        k: 'mauer',
        name: 'Wand',
        def: 'scheit',
        opt: [
          { id: 'scheit', name: 'Lehm mit Holzscheiten', text: 'die Hirnholz-Enden bleiben sichtbar' },
          { id: 'glatt', name: 'Lehm glatt verputzt', text: '' },
        ],
      },
      {
        k: 'krone',
        name: 'Dach',
        def: 'kraeuter',
        opt: [
          { id: 'kraeuter', name: 'Kräuter und Blüten', text: '' },
          { id: 'gras', name: 'Gras', text: '' },
        ],
      },
    ],
    passe(r, o) {
      const alt = Number.isFinite(o.rd) ? o.rd : 5.2,
        neu = Math.abs(r.w - alt) > 0.04 ? r.w : Math.abs(r.d - alt) > 0.04 ? r.d : r.w;
      r.w = r.d = r.rd = Math.round(neu * 10) / 10;
      r.deck = 'gruen';
      r.ueb = 0.6;
    },
  });
  const pol = (w, r, z) => [Math.cos(w * RAD) * r, Math.sin(w * RAD) * r, z],
    kreis = (r, z, n, a0 = 0, a1 = 360) =>
      Array.from({ length: a1 - a0 >= 360 ? n : n + 1 }, (_, i) => pol(a0 + ((a1 - a0) * i) / n, r, z)),
    AUF = [0, 0, 1];
  function baue(K, T0, o) {
    const H = HKIT.von(K),
      D = HDEKO.von(K, H),
      R = o.w / 2,
      DICK = 0.32, // the wall
      Ri = R - DICK,
      ZS = 0.36, // the stones' top
      ZF = 0.3, // the floor
      zW = ZF + o.h, // where the ring of logs lies
      rp = Ri + 0.02, // the posts' circle
      tan = Math.tan(o.neig * RAD),
      cosN = Math.cos(o.neig * RAD),
      sinN = Math.sin(o.neig * RAD),
      ro = klemm(o.w * 0.09, 0.42, 0.62), // the ring in the middle
      zSp = r => zW + 0.25 + (rp - r) * tan, // the rafters' middle line
      zU = r => zSp(r) + 0.075 / cosN, // the boards' underside
      Ra = R + o.ueb, // the eaves
      dW = 0.98,
      dB = 1.5, // the door's straight part, over it half a round
      zD = ZF + dB,
      dH = dB + dW / 2,
      eing = o.innen !== 'leer',
      gross = o.w >= 5.2,
      eng = gross && o.w < 5.5; // room for all of it, but closer together
    // ---------------- openings: { w: its middle (degrees), b: half its breadth, zc: the middle of its round, zb: its foot (null: a whole round) } ----------------
    const TUER = { w: 90, b: dW / 2 + 0.05, zc: zD, zb: ZS - 0.02, tuer: true },
      FEN = [
        { w: 270, b: gross ? 0.56 : 0.46, zc: ZF + 1.2, zb: ZF + 0.72, name: 'Bogenfenster' },
        { w: 180, b: 0.36, zc: ZF + 1.28, zb: null, name: 'Rundfenster' },
        { w: 22, b: 0.36, zc: ZF + 1.38, zb: null, name: 'Rundfenster' },
      ],
      OPS = [TUER, ...FEN],
      halb = q => (q.b + 0.26) / R / RAD; // half its field in the wall, in degrees
    // how far from its middle the opening's edge lies in the direction (c, s)
    const rand = (q, c, s) => {
      if (q.zb == null || s >= 0) return q.b;
      let e = q.b / Math.max(1e-6, Math.abs(c));
      if (q.zb != null) e = Math.min(e, (q.zc - q.zb) / Math.max(1e-6, -s));
      return e;
    };
    // ---------------- the skin of the wall ----------------
    const aussen = (w, z) => {
        const a = w * RAD,
          t = klemm((z - ZS) / (zW - ZS), 0, 1);
        return (
          R +
          0.05 * (1 - t) ** 2 -
          0.012 +
          0.011 * Math.sin(5 * a + 1.3 + z) +
          0.007 * Math.sin(11 * a - z * 2.3) +
          0.004 * Math.sin(23 * a + z * 5)
        );
      },
      innen = (w, z) => {
        const a = w * RAD;
        return Ri + 0.006 * Math.sin(7 * a + z * 1.7) + 0.004 * Math.sin(17 * a - z * 3);
      };
    function haut(S, w, z, f, sg) {
      const r = f(w, z),
        e = 0.02,
        dw = (f(w + 0.4, z) - f(w - 0.4, z)) / (0.8 * RAD * r),
        dz = (f(w, z + e) - f(w, z - e)) / (2 * e),
        c = Math.cos(w * RAD),
        s = Math.sin(w * RAD);
      return [pol(w, r, z), mal(ein([c + s * dw, s - c * dw, -dz]), sg), [w * RAD * R, z]];
    }
    // a triangle whose sides are told apart by its normals
    const tri = (S, a, b, c) => {
      const n = add(a[1], add(b[1], c[1]));
      if (pkt(kreuz(sub(b[0], a[0]), sub(c[0], a[0])), n) >= 0)
        S.tri(a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]);
      else S.tri(a[0], c[0], b[0], a[1], c[1], b[1], a[2], c[2], b[2]);
    };
    const vier = (S, a, b, c, d) => {
      tri(S, a, b, c);
      tri(S, a, c, d);
    };
    // one skin of the wall from z0 to z1(w), its openings cut out exactly
    function wand(mat, f, sg, z0, z1, weit) {
      const S = H.sammler(),
        F = OPS.map(q => ({ q, a: q.w - halb(q), b: q.w + halb(q) })).sort((p, q) => p.a - q.a);
      // between the openings: a plain net
      F.forEach((p, i) => {
        const a = p.b,
          b = i + 1 < F.length ? F[i + 1].a : F[0].a + 360,
          n = Math.max(1, Math.round(((b - a) * RAD * R) / 0.24)),
          m = 8;
        for (let k = 0; k < n; k++)
          for (let j = 0; j < m; j++) {
            const P = (u, v) => haut(S, a + ((b - a) * (k + u)) / n, z0 + ((z1 - z0) * (j + v)) / m, f, sg);
            vier(S, P(0, 0), P(1, 0), P(1, 1), P(0, 1));
          }
      });
      // round an opening: rays from its middle, from its edge out to the edge of its field
      for (const { q } of F) {
        const SB = halb(q) * RAD * R,
          W = [];
        for (let i = 0; i < 44; i++) W.push((i / 44) * TAU);
        for (const [x, z] of [
          [SB, z1],
          [-SB, z1],
          [-SB, z0],
          [SB, z0],
        ])
          W.push((Math.atan2(z - q.zc, x) + TAU) % TAU);
        if (q.zb != null) for (const x of [-q.b, q.b]) W.push((Math.atan2(q.zb - q.zc, x) + TAU) % TAU);
        W.sort((a, b) => a - b);
        const L = W.filter((v, i) => !i || v - W[i - 1] > 1e-4),
          strahl = t => {
            const c = Math.cos(t),
              s = Math.sin(t),
              a = rand(q, c, s) + (weit || 0) * (q.tuer && s < 0 ? 0.6 : 1),
              e = Math.min(
                Math.abs(c) > 1e-6 ? SB / Math.abs(c) : 1e9,
                s > 1e-6 ? (z1 - q.zc) / s : s < -1e-6 ? (q.zc - z0) / -s : 1e9
              ),
              i = Math.min(a, e);
            return v => {
              const l = i + (e - i) * v;
              return haut(S, q.w + (l * c) / R / RAD, q.zc + l * s, f, sg);
            };
          };
        L.forEach((t, i) => {
          const A = strahl(t),
            B = strahl(i + 1 < L.length ? L[i + 1] : L[0] + TAU);
          for (let j = 0; j < 3; j++) vier(S, A(j / 3), A((j + 1) / 3), B((j + 1) / 3), B(j / 3));
        });
      }
      return H.koerper(mat, S, { duenn: true });
    }
    // the deep reveal of an opening: from its edge outside to its wider edge inside
    const WEIT = 0.07;
    function laibung(q) {
      const S = H.sammler(),
        n = 44,
        P = (t, innenSeite) => {
          const c = Math.cos(t),
            s = Math.sin(t),
            l = rand(q, c, s) + (innenSeite ? WEIT * (q.tuer && s < 0 ? 0.6 : 1) : 0),
            w = q.w + (l * c) / R / RAD,
            z = Math.max(q.zc + l * s, q.tuer ? ZS - 0.02 : 0),
            r = innenSeite ? innen(w, z) : aussen(w, z),
            e = [-Math.sin(q.w * RAD), Math.cos(q.w * RAD), 0];
          return [pol(w, r, z), ein([-e[0] * c, -e[1] * c, -s]), [t * 0.6, innenSeite ? DICK : 0]];
        };
      const L = Array.from({ length: n }, (_, i) => (i / n) * TAU);
      if (q.zb != null) for (const x of [-q.b, q.b]) L.push((Math.atan2(q.zb - q.zc, x) + TAU) % TAU);
      L.sort((a, b) => a - b);
      L.forEach((t, i) => {
        const u = i + 1 < L.length ? L[i + 1] : L[0] + TAU;
        if (q.tuer && Math.sin((t + u) / 2) < -0.75) return;
        vier(S, P(t), P(u), P(u, true), P(t, true));
      });
      H.koerper('lehm', S, { duenn: true });
    }
    // ---------------- 1: the ring of stones ----------------
    K.phase(1);
    K.teil('Fundament');
    H.dreh(
      'gel_erde',
      [0, 0, -0.06],
      [
        [R + 0.1, 0],
        [R + 0.1, 0.075],
        [Ri - 0.1, 0.075],
        [Ri - 0.1, 0],
      ],
      { seg: 40 }
    );
    K.fl('Fundament', 'Schottergraben, frostfrei 80 cm tief', r2(TAU * (R - DICK / 2)), 'm');
    K.teil('Feldstein');
    let nSt = 0;
    const stein = (w0, w1, r0, r1, z0, z1, k, mat) => {
      // a field stone: a box in the round with every edge worn off, no two alike
      const p = (v, e) => Math.sign(v) * Math.abs(v) ** e;
      H.flaeche(
        mat,
        (u, v) => {
          const a = u * TAU,
            b = (v - 0.5) * Math.PI * 0.998,
            cb = p(Math.cos(b), 0.42),
            x = p(Math.cos(a), 0.45) * cb,
            y = p(Math.sin(a), 0.45) * cb,
            z = p(Math.sin(b), 0.5),
            q = 1 + 0.035 * Math.sin(a * 3 + k) + 0.03 * Math.sin(b * 4 + k * 2.1);
          return pol(
            (w0 + w1) / 2 + (x * q * (w1 - w0)) / 2,
            (r0 + r1) / 2 + (y * q * (r1 - r0)) / 2,
            (z0 + z1) / 2 + (z * (z1 - z0)) / 2
          );
        },
        10,
        5,
        {
          ring: true,
          um: true,
          uv: (s, t, i, j, q) => [Math.atan2(q[1], q[0]) * R + k * 0.37, q[2] + Math.hypot(q[0], q[1])],
        }
      );
      nSt++;
    };
    for (const [z0, z1, l, k0] of [
      [-0.07, 0.17, 0.44, 0],
      [0.155, ZS, 0.36, 40],
    ]) {
      const n = Math.round((TAU * R) / l),
        e = k0 ? 180 / n : 0;
      let w = e;
      for (let i = 0; i < n; i++) {
        const b = (360 / n) * (1 + zit(i, k0 + 1) * 0.2),
          w1 = i === n - 1 ? 360 + e : w + b,
          m = (w + w1) / 2;
        // (the upper row stops at the door: there lies the threshold stone)
        if (!(k0 && Math.abs((((m % 360) + 360) % 360) - 90) < (dW / 2 + 0.12) / R / RAD))
          stein(
            w + 0.12,
            w1 - 0.12,
            Ri - 0.03 + rnd(i, k0) * 0.03,
            R + 0.075 + zit(i, k0 + 2) * 0.03,
            z0,
            z1 - rnd(i, k0 + 3) * 0.02,
            i * 3 + k0,
            ['gel_stein1', 'gel_stein3', 'gel_stein2'][Math.floor(rnd(i, k0 + 5) * 3)]
          );
        w = w1;
      }
    }
    K.fl('Fundament', 'Feldsteine für den Sockel', r2(TAU * R * 0.42), 'm²');
    // ---------------- 2: the floor ----------------
    K.phase(2);
    K.teil('Schüttung');
    H.scheibe('gel_kies', [0, 0, ZF - 0.13], Ri - 0.01, { seg: 40 });
    K.teil('Lagerholz');
    const sehne = (y, r) => Math.sqrt(Math.max(0, r * r - y * y));
    for (const x of HKIT.stellen(-Ri + 0.3, Ri - 0.3, 0.56)) {
      const l = sehne(x, Ri - 0.02) - 0.03;
      K.box('holz', x - 0.03, x + 0.03, -l, l, ZF - 0.13, ZF - 0.03, 'y');
      K.holz('Boden', 'Lagerhölzer', [6, 10], 2 * l, 1);
    }
    K.teil('Diele');
    for (const [p, q, i] of bretter(-Ri, Ri, 0.165, 0.003, 9, 0.2)) {
      const a = Math.max(0.05, sehne(Math.min(Ri, Math.abs(p)), Ri + 0.02)),
        b = Math.max(0.05, sehne(Math.min(Ri, Math.abs(q)), Ri + 0.02));
      H.tafel(
        'boden',
        [
          [-a, p],
          [a, p],
          ...(p < 0 && q > 0 ? [[Ri + 0.02, 0]] : []),
          [b, q],
          [-b, q],
          ...(p < 0 && q > 0 ? [[-Ri - 0.02, 0]] : []),
        ],
        { o: [0, 0, ZF - 0.03], eu: [1, 0, 0], ev: [0, 1, 0] },
        0.03 - rnd(i, 2) * 0.0015,
        { uvd: true }
      );
    }
    K.fl('Boden', 'Dielen 27 mm', r2(Math.PI * Ri * Ri));
    K.fl('Boden', 'Blähton als trockene Schüttung', r2(Math.PI * Ri * Ri));
    // (v25-drinnen: oiled boards inside, not the terrace's grey ones)
    H.tafel(
      'diele_oel',
      Array.from({ length: 48 }, (_, i) => [
        (Ri + 0.02) * Math.cos((i / 24) * Math.PI),
        (Ri + 0.02) * Math.sin((i / 24) * Math.PI),
      ]),
      { o: [0, 0, ZF - 0.002], eu: [1, 0, 0], ev: [0, 1, 0] },
      0.0035,
      { uvd: true }
    );
    H.rundboden([0, 0], Ri + 0.02, ZF, 13);
    // the threshold stone and a step of one broad stone before the door
    K.teil('Schwellenstein');
    const yT = sehne(dW / 2 + 0.05, R),
      platte = (y0, y1, b, z0, z1, k) =>
        H.tafel(
          'gel_stein1',
          Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * TAU,
              p = v => Math.sign(v) * Math.abs(v) ** 0.55;
            return [
              p(Math.cos(a)) * b * (1 + zit(i, k) * 0.05),
              (y0 + y1) / 2 + (p(Math.sin(a)) * (y1 - y0) * (1 + zit(i, k + 1) * 0.05)) / 2,
            ];
          }),
          { o: [0, 0, z0], eu: [1, 0, 0], ev: [0, 1, 0] },
          z1 - z0,
          { mitte: [0, (y0 + y1) / 2] }
        );
    platte(yT - DICK - 0.12, yT + 0.14, dW / 2 + 0.14, 0.1, ZF + 0.012, 3);
    platte(yT + 0.1, yT + 0.62, 0.66, -0.06, 0.155, 8);
    K.walk(-dW / 2 - 0.12, dW / 2 + 0.12, yT - DICK - 0.1, yT + 0.12, ZF + 0.012);
    K.walk(-0.62, 0.62, yT + 0.1, yT + 0.6, 0.155);
    K.fl('Fundament', 'Trittstein und Schwelle, Sandstein', 2, 'Stück');
    // ---------------- 3: the trunks in the round and the ring on them ----------------
    K.phase(3);
    K.teil('Rundholzstütze');
    const nP = Math.max(9, Math.round((TAU * rp) / 1.32)),
      PF = [];
    for (let i = 0; i < nP; i++) {
      let w = (360 * (i + 0.5)) / nP + 90;
      // none stands in an opening: it moves to its nearer side
      for (const q of OPS) {
        const e = (((w - q.w + 540) % 360) - 180) * RAD * rp,
          f = q.b + WEIT + 0.12;
        if (Math.abs(e) < f) w = q.w + (e < 0 ? -f : f) / rp / RAD;
      }
      if (PF.some(v => Math.abs(((v - w + 540) % 360) - 180) < 9)) continue;
      PF.push(((w % 360) + 360) % 360);
    }
    PF.sort((a, b) => a - b);
    PF.forEach((w, i) => {
      // a trunk: a little crooked, thicker at its foot
      const z1 = zW + 0.02,
        n = 7;
      H.schlauch(
        'rundholz',
        Array.from({ length: n + 1 }, (_, k) => {
          const t = k / n;
          return add(pol(w, rp + zit(i, 3) * 0.012 * Math.sin(t * Math.PI), ZS - 0.03 + (z1 - ZS + 0.03) * t), [
            zit(i, 5) * 0.014 * Math.sin(t * 5),
            zit(i, 6) * 0.014 * Math.sin(t * 4),
            0,
          ]);
        }),
        t => 0.098 - t * 0.018 + 0.003 * Math.sin(t * 17 + i),
        { seg: 11 }
      );
    });
    K.fl('Tragwerk', 'Rundholzstützen, geschält, Ø 18 cm', PF.length, 'Stück');
    K.teil('Ringbalken');
    PF.forEach((w, i) => {
      const a = pol(w, rp, zW + 0.09),
        v = PF[(i + 1) % PF.length],
        b = pol(v, rp, zW + 0.09),
        e = ein(sub(b, a));
      H.stange('rundholz', sub(a, mal(e, 0.05)), add(b, mal(e, 0.05)), 0.085, 11);
    });
    K.fl('Tragwerk', 'Ringbalken aus Rundholz Ø 17 cm', r2(TAU * rp), 'm');
    // ---------------- 4: the ring in the middle, the poles ----------------
    K.phase(4);
    K.teil('Lichtring');
    const zR = zSp(ro);
    H.leiste('rundholz', kreis(ro, zR - 0.02, 32), [0.11, 0.2], AUF, { zu: true });
    K.fl('Tragwerk', 'Lichtring, verleimt', 1, 'Stück');
    K.teil('Rundholzsparren');
    const nS = Math.max(14, Math.round((TAU * R) / 0.86));
    for (let i = 0; i < nS; i++) {
      const w = (360 * (i + 0.5)) / nS + 90,
        r0 = Ra - 0.05,
        r1 = ro + 0.03,
        n = 6;
      H.schlauch(
        'rundholz',
        Array.from({ length: n + 1 }, (_, k) => {
          const t = k / n,
            r = r0 + (r1 - r0) * t;
          return add(pol(w, r, zSp(r)), [0, 0, -0.012 * Math.sin(t * Math.PI) + 0.004 * zit(i, k)]);
        }),
        t => 0.078 - t * 0.02,
        { seg: 9 }
      );
    }
    K.fl('Dach', 'Rundholzsparren Ø 14 cm, geschält', nS, 'Stück');
    // ---------------- 5: boards, the skin, soil and what grows on it, the light dome ----------------
    K.phase(5);
    K.teil('Dachschalung');
    const nR = Math.round((Ra - ro) / cosN / 0.2);
    for (let i = 0; i < nS; i++)
      for (let j = 0; j < nR; j++) {
        // boards from pole to pole, each ring a little shorter
        const r = ro + 0.04 + ((Ra - ro - 0.05) * (j + 0.5)) / nR,
          w0 = (360 * (i + 0.5)) / nS + 90,
          w1 = w0 + 360 / nS,
          m = (w0 + w1) / 2,
          z = zU(r) + 0.012;
        H.stab('schal', pol(w0 - 0.2, r, z), pol(w1 + 0.2, r, z), [(Ra - ro) / cosN / nR + 0.0004, 0.022], {
          n: [Math.cos(m * RAD) * sinN, Math.sin(m * RAD) * sinN, cosN],
        });
      }
    const mD = (Math.PI * (Ra * Ra - ro * ro)) / cosN;
    K.fl('Dach', 'Dachschalung 22 mm, konisch gesägt', r2(mD));
    K.teil('Dachbahn');
    H.dreh(
      'dach_pappe',
      [0, 0, 0],
      [
        [Ra - 0.01, zU(Ra) + 0.026],
        [ro + 0.09, zU(ro + 0.09) + 0.026],
      ],
      { seg: 48 }
    );
    K.fl('Dach', 'Wurzelfeste Dachbahn', r2(mD * 1.08));
    K.teil('Traufring');
    // two bent boards hold the soil at the eaves; it drips off behind them
    H.leiste('rahmenholz', kreis(Ra + 0.012, zU(Ra) + 0.085, 60), [0.024, 0.2], AUF, { zu: true });
    H.leiste('rahmenholz', kreis(Ra + 0.02, zU(Ra) + 0.195, 60), [0.05, 0.022], AUF, { zu: true });
    K.fl('Dach', 'Traufring, Lärche gebogen', r2(TAU * Ra), 'm');
    K.teil('Kiesrand');
    H.dreh(
      'gel_kies',
      [0, 0, 0],
      [
        [Ra, zU(Ra) + 0.14],
        [Ra - 0.22, zU(Ra - 0.22) + 0.15],
      ],
      { seg: 60, uk: 1 }
    );
    K.teil('Gründach');
    const rG = Ra - 0.2,
      rg = ro + 0.24,
      hoch = (r, w) =>
        zU(r) +
        0.15 +
        0.022 * Math.sin(w * RAD * 5 + r * 2.4) +
        0.016 * Math.sin(w * RAD * 11 - r * 4.1) +
        0.012 * Math.sin(r * 9 + w * RAD * 3);
    H.flaeche(
      'gel_rasen',
      (u, v) => {
        const r = rG + (rg - rG) * v;
        return pol(u * 360, r, hoch(r, u * 360) - (v < 0.02 ? 0.02 : 0));
      },
      64,
      12,
      { ring: true, uv: (s, t, i, j, p) => [p[0], p[1]] }
    );
    K.fl('Dach', 'Gründach: Vlies, 12 cm Substrat, Saat und Kräuter', r2((Math.PI * (rG * rG - rg * rg)) / cosN));
    // herbs and grasses on it, each kind in patches
    const ARTEN =
        o.krone === 'gras'
          ? ['blauschwingel', 'reitgras', 'blauschwingel', 'frauenmantel']
          : [
              'fetthenne',
              'blauschwingel',
              'lavendel',
              'katzenminze',
              'aster',
              'frauenmantel',
              'bodendeckerrose',
              'fetthenne',
            ],
      nPf = Math.round(mD * (o.krone === 'gras' ? 3.4 : 4.2));
    for (let i = 0; i < nPf; i++) {
      const r = Math.sqrt(rg * rg + (rG * rG - rg * rg) * ((i + 0.5) / nPf)),
        w = i * 137.508 + zit(i, 4) * 9,
        a = ARTEN[Math.floor((Math.sin(w * RAD * 2 + r * 1.7) * 0.5 + 0.5) * ARTEN.length * 0.999)],
        p = pol(w, r, hoch(r, w) - 0.02);
      K.pflanze(
        a,
        p.map(r3),
        (a === 'reitgras' ? 0.42 : a === 'lavendel' || a === 'aster' || a === 'katzenminze' ? 0.55 : 0.62) +
          rnd(i, 7) * 0.2,
        i * 7 + 3
      );
    }
    K.teil('Lichtkuppel');
    const zK = zU(ro) + 0.2;
    H.leiste('rahmenholz', kreis(ro + 0.05, zK - 0.07, 32), [0.04, 0.26], AUF, { zu: true });
    H.dreh(
      'zink',
      [0, 0, 0],
      [
        [ro + 0.25, zU(ro + 0.25) + 0.1],
        [ro + 0.09, zK - 0.07],
        [ro + 0.085, zK + 0.045],
        [ro + 0.03, zK + 0.05],
      ],
      { seg: 32 }
    );
    H.dreh(
      'glas',
      [0, 0, zK + 0.03],
      [
        [ro + 0.09, 0],
        [ro + 0.07, 0.05],
        [ro * 0.88, 0.13],
        [ro * 0.6, 0.2],
        [ro * 0.3, 0.235],
        [0.01, 0.245],
      ],
      { seg: 32, glatt: true, x: { glass: true } }
    );
    K.fl('Türen und Fenster', 'Lichtkuppel Acrylglas zum Aufstellen', 1, 'Stück');
    // ---------------- 6: the wall of clay, windows, door ----------------
    K.phase(6);
    K.teil('Lehmwand');
    const zo1 = zSp(R) + 0.07,
      zi1 = zSp(Ri) + 0.07;
    wand('lehm', aussen, 1, ZS - 0.03, zo1, 0);
    wand('lehminnen', innen, -1, ZF - 0.02, zi1, WEIT);
    K.teil('Laibung');
    for (const q of OPS) laibung(q);
    const mW = TAU * R * (o.h + 0.2) - OPS.reduce((s, q) => s + (q.tuer ? 1.9 : 0.55), 0);
    K.fl(
      'Material',
      o.mauer === 'scheit' ? 'Lehm mit Stroh, 32 cm, mit Holzscheiten' : 'Lehm mit Stroh, 32 cm, verputzt',
      r2(mW)
    );
    if (o.mauer === 'scheit') {
      // the ends of the logs walled in: thick ones and thin ones, clay between all of them
      K.teil('Hirnholz');
      const L = [],
        zu = (w, z, r) =>
          OPS.some(q => {
            const x = (((w - q.w + 540) % 360) - 180) * RAD * R,
              dz = z - q.zc,
              l = Math.hypot(x, dz) || 1e-6;
            return l < rand(q, x / l, dz / l) + r + 0.1;
          });
      let i = 0;
      for (const [r0, r1, n] of [
        [0.064, 0.092, 560],
        [0.044, 0.062, 900],
        [0.029, 0.04, 430],
      ])
        for (let k = 0; k < Math.round((n * R) / 2.8); k++) {
          i++;
          const w = rnd(i, 21) * 360,
            z = ZS + 0.07 + rnd(i, 22) * (o.h * 0.56) + 0.12 * Math.sin(w * RAD * 3 + 0.8),
            r = r0 + (r1 - r0) * rnd(i, 23);
          if (z < ZS + r + 0.02 || zu(w, z, r)) continue;
          if (
            L.some(q => {
              const x = (((w - q[0] + 540) % 360) - 180) * RAD * R;
              return x * x + (z - q[1]) ** 2 < (r + q[2] + 0.014) ** 2;
            })
          )
            continue;
          L.push([w, z, r]);
        }
      // all of them in one go: for every field of the picture one heap of triangles (a call for each log's each side took longer than the rest of the house)
      const HAUFEN = { borke: H.sammler(), rinde: H.sammler(), ringe: H.sammler() },
        FL = { tanne: H.sammler(), petrol: H.sammler(), honig: H.sammler() },
        flaschen = Object.keys(FL);
      L.forEach(([w, z, r], k) => {
        const co = Math.cos(w * RAD),
          si = Math.sin(w * RAD),
          a = aussen(w, z) - 0.03,
          fl = r < 0.04 && k % 9 === 0, // here and there the bottom of a bottle lets some light in
          m = r > 0.06 ? 9 : r > 0.042 ? 7 : 6,
          v = 0.045 + rnd(k, 31) * 0.012 - (fl ? 0.012 : 0),
          // a point of the log: q across (to the right seen from outside, up), d out of the wall
          P = (q, d) => [co * (a + d) + si * -q[0], si * (a + d) + co * q[0], z + q[1]],
          R0 = Array.from({ length: m }, (_, e) => {
            const q = r * (1 + zit(e, k) * 0.07);
            return [Math.cos((e / m) * TAU) * q, Math.sin((e / m) * TAU) * q];
          }),
          n0 = [co, si, 0],
          rand0 = fl ? FL[flaschen[k % 3]] : HAUFEN[k % 3 ? 'borke' : 'rinde'],
          ende = fl ? rand0 : HAUFEN.ringe;
        R0.forEach((p, e) => {
          const q = R0[(e + 1) % m],
            nn = ein([si * -(p[0] + q[0]), co * (p[0] + q[0]), p[1] + q[1]]);
          rand0.eck4(P(p, 0), P(q, 0), P(q, v), P(p, v), nn, [-1, -1], [1, -1], [1, 1], [-1, 1]);
          ende.tri(
            P([0, 0], v),
            P(p, v),
            P(q, v),
            n0,
            n0,
            n0,
            [0, 0],
            [p[0] / r / 1.08, p[1] / r / 1.08],
            [q[0] / r / 1.08, q[1] / r / 1.08]
          );
        });
      });
      const hin = Q => S0 => {
        S0.P = Q.P;
        S0.N = Q.N;
        S0.U = Q.U;
      };
      for (const [k, Q] of Object.entries(HAUFEN)) D.mach('bunt', k, hin(Q));
      for (const [k, Q] of Object.entries(FL)) D.mach('glanz', k, hin(Q));
      D.fertig('Hirnholz', { aussen: true });
      K.fl('Wände', 'Holzscheite 30 cm, trocken, zum Einmauern', L.length, 'Stück');
    }
    // windows: a round frame deep in the wall, bars, a pane that turns; a board to sit or put things on
    for (const q of FEN) {
      const e = [-Math.sin(q.w * RAD), Math.cos(q.w * RAD), 0],
        n = [Math.cos(q.w * RAD), Math.sin(q.w * RAD), 0],
        rf = R * Math.cos((q.b / R) * 0.7) - 0.13,
        P = (x, z, d = 0) => add(add(mal(n, rf + d), mal(e, x)), [0, 0, z]),
        g = q.w;
      const U =
        q.zb == null
          ? Array.from({ length: 30 }, (_, i) => [
              Math.cos((i / 30) * TAU) * (q.b - 0.02),
              q.zc + Math.sin((i / 30) * TAU) * (q.b - 0.02),
            ])
          : [
              [-q.b + 0.02, q.zb + 0.03],
              ...Array.from({ length: 17 }, (_, i) => [
                -Math.cos((i / 16) * Math.PI) * (q.b - 0.02),
                q.zc + Math.sin((i / 16) * Math.PI) * (q.b - 0.02),
              ]),
              [q.b - 0.02, q.zb + 0.03],
            ];
      K.teil('Fensterrahmen', g);
      H.leiste(
        'rahmenholz',
        U.map(u => P(u[0], u[1])),
        [0.07, 0.055],
        i => {
          const u = U[i];
          return q.zb != null && u[1] < q.zc - 0.01
            ? mal(e, Math.sign(u[0]) || 1)
            : ein(add(mal(e, u[0]), [0, 0, u[1] - q.zc]));
        },
        { zu: true }
      );
      H.stab('rahmenholz', P(0, (q.zb ?? q.zc - q.b) + 0.03), P(0, q.zc + q.b - 0.03), [0.03, 0.04], { n });
      H.stab('rahmenholz', P(-q.b + 0.03, q.zc), P(q.b - 0.03, q.zc), [0.04, 0.03]);
      K.teil('Fensterscheibe', g);
      H.tafel(
        'glas',
        U.map(u => [u[0], u[1] - q.zc]),
        { o: P(0, q.zc, -0.004), eu: e, ev: AUF },
        0.006,
        { mitte: [0, 0], x: { glass: true } }
      );
      K.fl(
        'Türen und Fenster',
        q.zb == null
          ? `Rundfenster Ø ${Math.round(q.b * 200)} cm`
          : `Bogenfenster ${Math.round(q.b * 200)} × ${Math.round((q.zc + q.b - q.zb) * 100)} cm`,
        1,
        'Stück'
      );
      // the sill inside follows the wall's depth; outside a slip of slate sheds the water
      const zs = q.zb ?? q.zc - q.b;
      K.teil('Fensterbrett', g);
      if (q.zb != null)
        H.tafel(
          'eiche',
          [
            [-q.b - 0.1, 0],
            [q.b + 0.1, 0],
            [q.b + 0.03, 0.3],
            [-q.b - 0.03, 0.3],
          ],
          { o: P(0, zs + 0.002, -0.33), eu: mal(e, -1), ev: n },
          0.03
        );
      H.tafel(
        'gel_stein2',
        [
          [-q.b * (q.zb == null ? 0.5 : 1) - 0.02, 0],
          [q.b * (q.zb == null ? 0.5 : 1) + 0.02, 0],
          [q.b * (q.zb == null ? 0.4 : 1) + 0.04, 0.2],
          [-q.b * (q.zb == null ? 0.4 : 1) - 0.04, 0.2],
        ],
        { o: P(0, zs + (q.zb == null ? 0.045 : 0.012), 0.02), eu: mal(e, -1), ev: ein([n[0], n[1], -0.16]) },
        0.014
      );
    }
    // the door under a round arch
    K.teil('Türrahmen');
    const yR = yT - 0.1,
      bogenT = (b, n = 18) => [
        [-b, ZF],
        ...Array.from({ length: n + 1 }, (_, i) => [
          -Math.cos((i / n) * Math.PI) * b,
          zD + Math.sin((i / n) * Math.PI) * b,
        ]),
        [b, ZF],
      ];
    {
      const U = bogenT(dW / 2 + 0.045);
      H.leiste(
        'rahmenholz',
        U.map(u => [u[0], yR, u[1]]),
        [0.12, 0.09],
        i => (U[i][1] <= zD + 1e-6 ? [Math.sign(U[i][0]), 0, 0] : ein([U[i][0], 0, U[i][1] - zD]))
      );
    }
    K.fl(
      'Türen und Fenster',
      `Bogentür Eiche ${Math.round(dW * 100)} × ${Math.round(dH * 100)} cm mit Rahmen`,
      1,
      'Stück'
    );
    const doors = [
      {
        key: 'a',
        x: -dW / 2 + 0.002,
        y: yR + 0.06,
        dir: 1,
        w: dW - 0.004,
        z0: ZF + 0.02,
        z1: ZF + dH - 0.004,
        sign: 1,
        glass: false,
        out: true,
        kg: 62,
        teile: blatt(dW - 0.004, dB - 0.02, dH - 0.024),
      },
    ];
    // ---------------- 8: what is in it ----------------
    const eingebaut = [],
      fest = [];
    let O = null;
    if (eing) O = wohnlich();
    // ---------------- colliders ----------------
    H.ring([0, 0], (R + Ri) / 2, DICK, 0, zW + 0.4, [[90 - dW / 2 / R / RAD, 90 + dW / 2 / R / RAD]], 0.5);
    // ---------------- inside ----------------
    function wohnlich() {
      K.phase(8);
      const an = (w, r, z, f, dz = 0) => D.bei(pol(w, r, z), w + 90 + dz, f),
        ra = Ri - 0.03,
        bt = gross ? 0.68 : 0.58, // the bench's depth
        rb = ra - bt,
        hb = 0.4,
        B = gross ? [eng ? 150 : 146, 292] : [150, 288],
        wO = gross ? 316 : 318, // the stove
        rO = Ri - 0.5;
      // the bench of clay: a rounded body, warm from the stove's pipe that runs in it, boards on top
      K.teil('Lehmbank');
      {
        const S = H.sammler(),
          n = 40,
          q = [
            [rb + 0.05, ZF],
            [rb + 0.06, ZF + 0.1],
            [rb + 0.02, ZF + 0.26],
            [rb, ZF + 0.34],
            [rb + 0.03, ZF + hb - 0.01],
            [rb + 0.08, ZF + hb],
          ],
          N = q.map((p, i) => {
            const a = q[Math.max(0, i - 1)],
              b = q[Math.min(q.length - 1, i + 1)];
            return ein([-(b[1] - a[1]), 0, b[0] - a[0]]);
          });
        for (let i = 0; i < n; i++)
          for (let j = 0; j + 1 < q.length; j++) {
            const P = (u, k) => {
              const w = B[0] + ((B[1] - B[0]) * u) / n,
                c = Math.cos(w * RAD),
                s = Math.sin(w * RAD),
                wl = 0.012 * Math.sin(w * RAD * 9) * (k > 0 && k < 5 ? 1 : 0);
              return [pol(w, q[k][0] + wl, q[k][1]), [N[k][0] * c, N[k][0] * s, N[k][2]], [w * RAD * R, q[k][1]]];
            };
            vier(S, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1));
          }
        H.koerper('lehminnen', S, { duenn: true });
        // its two ends, rounded off
        for (const w of B)
          H.dreh(
            'lehminnen',
            pol(w, rb + bt / 2 + 0.03, ZF),
            [
              [bt / 2 - 0.05, 0],
              [bt / 2 - 0.03, 0.2],
              [bt / 2 - 0.05, hb - 0.03],
              [bt / 2 - 0.11, hb],
              [0.01, hb + 0.002],
            ],
            { seg: 22, glatt: true }
          );
        for (const [p, q2, i] of bretter(rb + 0.05, ra - 0.02, 0.15, 0.004, 5))
          H.leiste(
            'eiche',
            kreis((p + q2) / 2, ZF + hb + 0.012 - rnd(i, 4) * 0.001, 30, B[0], B[1]),
            [q2 - p, 0.024],
            AUF
          );
      }
      const teil = 6,
        W = i => B[0] + ((B[1] - B[0]) * i) / teil;
      for (let i = 0; i < teil; i++) {
        const m = (W(i) + W(i + 1)) / 2,
          h = ((W(i + 1) - W(i)) / 2) * RAD,
          r = rb + bt / 2,
          p = pol(m, r, 0);
        H.schraeg(p[0], p[1], m + 90, Math.tan(h) * r, bt / 2, ZF, ZF + hb + 0.1);
        // (the furnishing's rules know upright boxes only: three short ones follow the bend closer than one)
        for (let k = 0; k < 3; k++) {
          const a = W(i + k / 3),
            b = W(i + (k + 1) / 3),
            E = [
              pol(a, rb, 0),
              pol(a, ra, 0),
              pol(b, rb, 0),
              pol(b, ra, 0),
              pol((a + b) / 2, ra, 0),
              pol((a + b) / 2, rb, 0),
            ];
          fest.push(
            [
              Math.min(...E.map(v => v[0])),
              Math.max(...E.map(v => v[0])),
              Math.min(...E.map(v => v[1])),
              Math.max(...E.map(v => v[1])),
              0,
              hb + 0.1,
            ].map(r2)
          );
        }
      }
      // a mattress over the left half to lie on, cushions along the wall
      const mz = ZF + hb + 0.026,
        [m0, m1] = [B[0] + 5, B[0] + (gross ? 74 : 68)];
      D.mach('bunt', 'taube', Q =>
        H.flaeche(
          null,
          (u, v) => {
            const e = v < 0.1 ? v / 0.1 : v > 0.92 ? (1 - v) / 0.08 : 1,
              f = u < 0.04 ? u / 0.04 : u > 0.96 ? (1 - u) / 0.04 : 1,
              q = Math.sqrt(1 - (1 - e) ** 2) * Math.sqrt(1 - (1 - f) ** 2);
            return pol(
              m1 + (m0 - m1) * u,
              rb + 0.05 + (bt - 0.09) * v,
              mz + 0.1 * q + 0.003 * Math.sin(u * 30 + v * 8)
            );
          },
          24,
          9,
          { S: Q }
        )
      );
      const zm = mz + 0.1;
      an(m0 + 13, rb + bt * 0.56, zm + 0.075, () => D.kissen([0, 0, 0], 0.62, 0.4, 0.15, 'creme', 0, 84));
      an(m0 + 13, rb + bt * 0.66, zm + 0.19, () => D.kissen([0, 0, 0], 0.42, 0.34, 0.12, 'blumen', 8, 48));
      an(m1 - 20, rb + bt * 0.44, zm, () =>
        D.ueberwurf('quilt', -0.62, 0.62, -0.3, bt * 0.44 + 0.015, 0, 0.24, { k: 3, bogen: rb })
      );
      const KI = ['senf', 'karo', 'rost', 'creme', 'kelim', 'salbei', 'wein', 'strick'];
      const nK = gross ? 8 : 6;
      for (let i = 0; i < nK; i++) {
        const w = m0 + 26 + ((B[1] - 6 - m0 - 26) * i) / (nK - 1),
          tief = w < m1 ? 0.1 : 0;
        if (Math.abs(w - 270) < 13 && i % 2) continue;
        an(w, ra - 0.13, mz + tief + 0.185, () =>
          D.kissen([0, 0, 0], 0.4 + (i % 3) * 0.03, 0.37, 0.14, KI[i % KI.length], i % 2 ? 6 : -5, 17)
        );
      }
      an(B[1] - 26, rb + bt * 0.42, mz, () => D.fell([0, 0, 0], 0.4, 0.26, 6));
      an(B[1] - 48, rb + bt * 0.4, mz, () => D.buchOffen([0, 0, 0], 14, 'tanne'));
      an(B[1] - 60, rb + bt * 0.36, mz, () => D.tasse([0, 0, 0], 'emailblau', 40));
      D.fertig('Polster');
      // ---- the stove of clay: a round body, an iron door with the glow behind it, a niche for the kettle, its flue straight up ----
      const [ox, oy] = pol(wO, rO, 0),
        rS = 0.36;
      K.teil('Ofenplatte');
      H.tafel(
        'platte',
        kreis(0.62, 0, 22).map(p => [p[0], p[1]]),
        { o: [ox - Math.cos(wO * RAD) * 0.14, oy - Math.sin(wO * RAD) * 0.14, ZF], eu: [1, 0, 0], ev: [0, 1, 0] },
        0.022,
        { mitte: [0, 0] }
      );
      K.teil('Lehmofen');
      H.dreh(
        'lehminnen',
        [ox, oy, ZF + 0.02],
        [
          [rS + 0.03, 0],
          [rS + 0.02, 0.12],
          [rS, 0.5],
          [rS - 0.02, 0.78],
          [rS + 0.045, 0.82],
          [rS + 0.05, 0.86],
          [rS - 0.03, 0.9],
          [rS - 0.12, 1.2],
          [rS - 0.19, 1.42],
          [rS - 0.225, 1.62],
          [0.125, 1.8],
        ],
        { seg: 28, glatt: true }
      );
      const zo = zU(rO) + 0.02,
        n0 = [-Math.cos(wO * RAD), -Math.sin(wO * RAD)];
      H.dreh(
        'lehminnen',
        [ox, oy, ZF + 1.8],
        [
          [0.128, 0],
          [0.12, 0.3],
          [0.118, zo - ZF - 1.8],
        ],
        { seg: 18, glatt: true }
      );
      // (the door looks to the middle of the room)
      K.teil('Ofen');
      D.bei([ox, oy, ZF + 0.02], wO + 90, () => {
        const y = rS - 0.005;
        D.holz('ofen', -0.17, 0.17, y - 0.03, y + 0.035, 0.24, 0.6, 'z');
        D.holz('glut', -0.115, 0.115, y + 0.035, y + 0.039, 0.3, 0.54, 'z');
        D.holz('stahl', 0.135, 0.15, y + 0.035, y + 0.07, 0.38, 0.5, 'z');
        D.holz('ofen', -0.12, 0.12, y - 0.03, y + 0.028, 0.09, 0.17, 'x');
        for (const x of [-0.06, 0, 0.06]) D.holz('ofen', x - 0.004, x + 0.004, y + 0.036, y + 0.045, 0.29, 0.55, 'z');
      });
      K.teil('Ofenrohr');
      const zm2 = Math.max(zU(rO) + 0.95, zK + 0.8); // (natur-waerme: 40 cm over the highest point, the dome – 1. BImSchV § 19)
      H.dreh(
        'lehm',
        [ox, oy, zo - 0.03],
        [
          [0.2, 0],
          [0.19, 0.5],
          [0.21, 0.56],
          [0.21, 0.62],
          [0.17, 0.64],
          [0.084, 0.655], // v25-sinn: closed up to the pipe, which stood free in it
        ],
        { seg: 18, glatt: true }
      );
      K.pipe('ofen', 'z', [ox, oy, (zo + 0.5 + zm2) / 2], zm2 - zo - 0.5, 0.085, { seg: 16 });
      H.dreh(
        'ofen',
        [ox, oy, zm2 + 0.09],
        [
          [0.0, 0],
          [0.17, 0],
          [0.16, 0.012],
          [0.02, 0.09],
          [0.001, 0.1],
        ],
        { seg: 16 }
      );
      for (let k = 0; k < 3; k++)
        H.stab(
          'stahl',
          [ox + Math.cos(k * 2.1) * 0.085, oy + Math.sin(k * 2.1) * 0.085, zm2 - 0.05],
          [ox + Math.cos(k * 2.1) * 0.085, oy + Math.sin(k * 2.1) * 0.085, zm2 + 0.1],
          [0.014, 0.005],
          { n: [Math.cos(k * 2.1), Math.sin(k * 2.1), 0] }
        );
      K.fl('Ausstattung', 'Lehmofen mit Eisentür, Ofenrohr, Durchführung', 1, 'Satz');
      K.fl('Ausstattung', 'Lehmbank mit Sitzbrettern', r2((B[1] - B[0]) * RAD * (rb + bt / 2)), 'm');
      K.col(ox - rS, ox + rS, oy - rS, oy + rS, ZF, ZF + 1.8);
      fest.push([ox - rS - 0.02, ox + rS + 0.02, oy - rS - 0.02, oy + rS + 0.02, 0, 1.8].map(r2));
      eingebaut.push({
        art: 'ofen',
        x: r2(ox + n0[0] * 0.95),
        y: r2(oy + n0[1] * 0.95),
        z: 0.35,
        label: 'Lehmofen',
        d: null,
        i: -1,
        k: 0,
        fest: 'ofen',
        flue: [r2(ox), r2(oy), r2(zm2 + 0.05 - ZF)],
        ofen: [r2(ox), r2(oy)],
      });
      D.kessel(
        [
          ox + (n0[0] * 0.62 + n0[1] * 0.78) * (rS + 0.15),
          oy + (n0[1] * 0.62 - n0[0] * 0.78) * (rS + 0.15),
          ZF + 0.022,
        ],
        'emailgruen',
        60
      );
      D.fertig('Kessel');
      an(wO + 21, Ri - 0.31, ZF, () => {
        const l = 0.24;
        D.stapel(-l, l, -0.22, 0.12, 0.01, 0.62, 8);
      });
      {
        const p = pol(wO + 21, Ri - 0.34, 0);
        fest.push([r2(p[0] - 0.24), r2(p[0] + 0.24), r2(p[1] - 0.24), r2(p[1] + 0.24), 0, 0.62]);
        H.schraeg(p[0], p[1], wO + 21 + 90, 0.25, 0.18, ZF, ZF + 0.62);
      }
      D.fertig('Brennholz');
      // ---- shelves that bend with the wall, a counter under the round window ----
      const S0 = gross ? -2 : 0,
        S1 = gross ? 54 : 52,
        ab = (r, z, d, w0, w1, m = 'eiche', h = 0.034) => {
          for (const [p, q] of d > 0.24
            ? [
                [r - d / 2, r - 0.002],
                [r + 0.002, r + d / 2],
              ]
            : [[r - d / 2, r + d / 2]])
            H.leiste(m, kreis((p + q) / 2, z, 16, w0, w1), [q - p, h], AUF);
        };
      K.teil('Rundregal');
      ab(Ri - 0.26, ZF + 0.86, 0.5, S0, S1, 'eiche', 0.045);
      ab(Ri - 0.24, ZF + 0.42, 0.42, S0 + 1, S1 - 1);
      ab(Ri - 0.24, ZF + 0.08, 0.42, S0 + 1, S1 - 1);
      for (const w of [S0 + 0.8, (S0 + S1) / 2 - 9, (S0 + S1) / 2 + 9, S1 - 0.8]) {
        const a = pol(w, Ri - 0.45, 0),
          b = pol(w, Ri - 0.06, 0);
        H.stab('eiche', [a[0], a[1], ZF + 0.44], [b[0], b[1], ZF + 0.44], [0.03, 0.8]);
      }
      // two short boards beside the window
      for (const [w0, w1, z] of [
        [S0 - 1, 9, 1.42],
        [S0 - 1, 9, 1.72],
        [35, S1 + 1, 1.42],
        [35, S1 + 1, 1.72],
      ])
        ab(Ri - 0.12, ZF + z, 0.2, w0, w1, 'eiche', 0.026);
      for (let i = 0; i < 4; i++) {
        const w0 = S0 + ((S1 - S0) * i) / 4,
          w1 = S0 + ((S1 - S0) * (i + 1)) / 4,
          m = (w0 + w1) / 2,
          p = pol(m, Ri - 0.26, 0),
          E = [pol(w0, Ri - 0.5, 0), pol(w1, Ri - 0.5, 0), pol(w0, Ri, 0), pol(w1, Ri, 0)];
        H.schraeg(p[0], p[1], m + 90, Math.tan(((w1 - w0) / 2) * RAD) * Ri, 0.25, ZF, ZF + 0.92);
        fest.push(
          [
            Math.min(...E.map(v => v[0])),
            Math.max(...E.map(v => v[0])),
            Math.min(...E.map(v => v[1])),
            Math.max(...E.map(v => v[1])),
            0,
            0.92,
          ].map(r2)
        );
      }
      const zT = ZF + 0.883;
      an(S1 - 7, Ri - 0.25, zT, () => {
        D.topf([0, 0, 0], 'emailblau', 0.11, 0.12, 20);
      });
      an(S1 - 15, Ri - 0.3, zT, () => D.brotzeit([0, 0, 0], 4));
      an(22, Ri - 0.18, zT, () =>
        D.strauss([0, 0, 0], 0.36, ['rosa', 'schnee', 'wein', 'flieder', 'gelb'], 2, 'creme')
      );
      an(13, Ri - 0.26, zT, () => D.schale([0, 0, 0], 'emailgruen', 0.14));
      an(S0 + 5, Ri - 0.24, zT, () => D.kanne([0, 0, 0], 'rost', 200));
      [0, 1, 2].forEach(i =>
        an(29 + i * 2.7, Ri - 0.4 + (i % 2) * 0.05, zT, () =>
          D.tasse([0, 0, 0], ['creme', 'emailblau', 'creme'][i], 30 + i * 80)
        )
      );
      an(S0 + 4, Ri - 0.02, ZF + 1.433, () => D.buecher([0, 0.2, 0], 0.32, 6, 0.26));
      ['heu', 'wein', 'zimt'].forEach((s, i) =>
        an(S0 + 1.6 + i * 2.9, Ri - 0.12, ZF + 1.733, () =>
          D.glas([0, 0, 0], s, 0.14 + (i % 2) * 0.03, 0.045, i % 2 ? 'kork' : 'karo')
        )
      );
      ['salbei', 'senf', 'heu', 'beere'].forEach((s, i) =>
        an(37 + i * 2.8, Ri - 0.12, ZF + 1.433, () =>
          D.glas([0, 0, 0], s, 0.12 + (i % 3) * 0.025, 0.043, i % 2 ? 'blumen' : 'kork')
        )
      );
      an(47, Ri - 0.12, ZF + 1.433, () => D.topfpflanze([0, 0, 0], 0.24, 'efeu', 3, 'terra'));
      an(40, Ri - 0.12, ZF + 1.733, () => D.korb([0, 0, 0], 0.095, 0.12, 'wolle', false));
      an(46, Ri - 0.12, ZF + 1.733, () => D.flasche([0, 0, 0], 'tanne'));
      for (let i = 0; i < 6; i++)
        an(8, Ri - 0.24, ZF + 0.437 + i * 0.013, () => D.teller([0, 0, 0], i % 2 ? 'creme' : 'taube', 0.125));
      [17, 22].forEach((w, i) =>
        an(w, Ri - 0.24, ZF + 0.437, () =>
          D.rund(
            'glanz',
            ['ton', 'creme'][i],
            [0, 0, 0],
            [
              [0.001, 0.003],
              [0.05, 0.003],
              [0.11, 0.075],
              [0.105, 0.075],
              [0.045, 0.014],
              [0.001, 0.012],
            ],
            16
          )
        )
      );
      an(34, Ri - 0.24, ZF + 0.437, () => D.topf([0, 0, 0], 'rost', 0.12, 0.13, 40));
      an(45, Ri - 0.24, ZF + 0.437, () => D.buecher([0, 0.08, 0], 0.34, 9, 0.3));
      an(10, Ri - 0.24, ZF + 0.097, () => D.korb([0, 0, 0], 0.17, 0.2, 'aepfel', false));
      an(28, Ri - 0.24, ZF + 0.097, () => D.korb([0, 0, 0], 0.18, 0.21, 'wolle', false));
      an(45, Ri - 0.24, ZF + 0.097, () => {
        D.flasche([-0.12, 0, 0]);
        D.flasche([-0.03, 0.03, 0], 'wein');
        D.flasche([0.06, -0.02, 0], 'tanne');
        D.flasche([0.14, 0.02, 0], 'honig');
      });
      D.fertig('Küchenzeug');
      // ---- in the windows: candles, a plant; on the wall a clock and pictures; coats by the door ----
      const zB = ZF + 0.755;
      an(270 - 9, R - 0.4, zB, () => D.kerzenteller([0, 0, 0], 3));
      an(270 + 8, R - 0.4, zB, () => D.topfpflanze([0, 0, 0], 0.34, 'geranie', 4, 'creme'));
      an(270, R - 0.36, zB, () => D.laterne([0, 0, 0], 'eisen', 0.9, 20));
      // (in the middle between two trunks, not behind one)
      const feld = w => {
        const L = PF.map((a, i) => {
          const b = PF[(i + 1) % PF.length],
            d = (((b - a) % 360) + 360) % 360;
          return (((a + d / 2) % 360) + 360) % 360;
        });
        return L.reduce((m, a) => (Math.abs(a - w) < Math.abs(m - w) ? a : m));
      };
      an(gross ? feld(210) - 6 : 204, Ri - 0.012, ZF + 1.5, () => D.uhr([0, 0, 0], 0.14));
      if (gross)
        an(eng ? 245 : feld(240), Ri - 0.012, ZF + 1.48, () => {
          D.bild([eng ? 0 : -0.16, 0, 0], 0.34, 0.28, 'bild1');
          if (!eng) D.bild([0.17, 0, 0.03], 0.22, 0.3, 'bild3', 'kiefer');
        });
      an(gross ? feld(210) + 6.5 : 232, Ri - 0.012, ZF + 1.52, () =>
        D.kranz([0, 0, 0], 0.15, 0, 6, ['blattgrau', 'salbei', 'heu'], 'wein')
      );
      D.fertig('Wandschmuck');
      an(gross ? 119 : 124, Ri - 0.012, ZF + 1.56, () => D.haken([0, 0, 0], ['jacke', 'hut', 'schal'], 0, 0.2));
      an(gross ? 116 : 121, Ri - 0.25, ZF, () => D.stiefel([0, 0, 0], 'tanne', -8));
      an(66, Ri - 0.02, ZF, () => D.gitarre([0, 0.09, 0.012], 0, 7));
      D.fertig('Garderobe');
      // ---- the round table, the round rug ----
      const tr = eng ? 0.42 : gross ? 0.46 : 0.38,
        tx = 0.12,
        ty = eng ? -0.36 : gross ? -0.3 : -0.12;
      D.rundteppich([tx - 0.08, ty + 0.06, ZF], gross ? 1.18 : 0.92);
      D.fertig('Teppich');
      K.teil('Rundtisch');
      H.dreh(
        'eiche',
        [tx, ty, ZF + 0.69],
        [
          [0.001, 0],
          [tr - 0.02, 0],
          [tr, 0.014],
          [tr - 0.004, 0.036],
          [0.001, 0.04],
        ],
        { seg: 32 }
      );
      H.schlauch(
        'rundholz',
        [
          [tx, ty, ZF + 0.1],
          [tx + 0.01, ty, ZF + 0.4],
          [tx, ty, ZF + 0.69],
        ],
        0.055,
        { seg: 10 }
      );
      for (let i = 0; i < 3; i++)
        H.schlauch(
          'rundholz',
          HKIT.kurve(
            [
              [tx + Math.cos(i * 2.094 + 0.4) * 0.03, ty + Math.sin(i * 2.094 + 0.4) * 0.03, ZF + 0.2],
              [tx + Math.cos(i * 2.094 + 0.4) * 0.17, ty + Math.sin(i * 2.094 + 0.4) * 0.17, ZF + 0.15],
              [tx + Math.cos(i * 2.094 + 0.4) * 0.29, ty + Math.sin(i * 2.094 + 0.4) * 0.29, ZF + 0.03],
            ],
            0.08
          ),
          0.026,
          { seg: 8 }
        );
      K.col(tx - tr * 0.8, tx + tr * 0.8, ty - tr * 0.8, ty + tr * 0.8, ZF, ZF + 0.74);
      fest.push([r2(tx - tr), r2(tx + tr), r2(ty - tr), r2(ty + tr), 0.66, 0.95]);
      D.bei([tx, ty, ZF + 0.73], 0, () => {
        D.kerzenteller([0.02, 0.03, 0], 1);
        D.tasse([0.24, -0.12, 0], 'rost', 300);
        D.tasse([-0.22, 0.16, 0], 'creme', 120);
        D.buchOffen([-0.14, -0.2, 0], 26, 'pflaume');
        D.kanne([0.17, 0.2, 0], 'creme', 200, 0.8);
      });
      D.fertig('Geschirr');
      // ---- a chair of willow hanging from two poles, near the door's light ----
      if (gross) {
        const rh = Ri - (eng ? 0.88 : 1.0),
          [hx, hy] = pol(132, rh, 0);
        D.haengesessel([hx, hy, ZF + 0.42], zSp(rh) - 0.03, 132 + 90);
        D.fertig('Hängesessel');
        K.fl('Ausstattung', 'Hängesessel aus Weide', 1, 'Stück');
        fest.push([r2(hx - 0.44), r2(hx + 0.44), r2(hy - 0.44), r2(hy + 0.44), 0.4, 1.7]);
        eingebaut.push({
          art: 'sitzen',
          x: r2(hx),
          y: r2(hy),
          z: 0.55,
          label: 'In den Hängesessel setzen',
          d: null,
          i: -1,
          k: 8,
          fest: 'sessel',
          eye: 1.18,
          yaw: Math.round((((Math.atan2(-hx, -hy) / RAD) % 360) + 360) % 360),
          zu: [r2(hx * 0.45), r2(hy * 0.45)],
        });
      }
      // ---- herbs, light ----
      for (const [w, a, k] of [
        [338, 'lavendel', 1],
        [344, 'schafgarbe', 2],
        [350, 'hagebutte', 3],
        [61, 'salbei', 4],
        [67, 'minze', 5],
      ])
        D.bund(pol(w, Ri - 0.55, zSp(Ri - 0.55) - 0.09), a, 0.28, k);
      D.fertig('Kräuter');
      D.pendel([tx, ty, zR - 0.13], gross ? 0.72 : 0.6, 'papier', 0.21, 'korb');
      D.draht(
        'bunt',
        'nuss',
        [
          // (v25-sinn: right above the lamp, from rim to rim)
          [-Math.sqrt(ro * ro - ty * ty), ty, zR - 0.115],
          [Math.sqrt(ro * ro - ty * ty), ty, zR - 0.115],
        ],
        0.014,
        7
      );
      D.lichterkette(
        Array.from({ length: 27 }, (_, i) => pol(104 + (332 * i) / 26, Ri - 0.13, zW - 0.05)),
        { je: 0.32, k: 0.24, durchhang: 0.1, kabel: 'kaffee' }
      );
      D.fertig('Lichter');
      eingebaut.push({
        art: 'licht',
        x: r2(tx),
        y: r2(ty),
        z: 1.85,
        label: 'Licht',
        d: null,
        i: -1,
        k: 7,
        fest: 'licht',
        farbe: 0xffc078,
        weite: 5.4,
        staerke: 0.75,
        selbst: true,
        schalter: [r2(dW / 2 + 0.22), r2(yT - DICK - 0.1), 1.12],
      });
      for (const [w, k] of [
        [B[1] - 34, 1],
        [270, 2],
        [B[0] + 58, 3],
      ]) {
        const p = pol(w, rb + 0.3, 0),
          z = pol(w, rb - 0.38, 0);
        eingebaut.push({
          art: 'sitzen',
          x: r2(p[0]),
          y: r2(p[1]),
          z: r2(hb + 0.05),
          label: 'Auf die Lehmbank setzen',
          d: null,
          i: -1,
          k,
          fest: 'bank' + k,
          eye: r2(hb + 0.8),
          yaw: Math.round((((Math.atan2(-p[0], -p[1]) / RAD) % 360) + 360) % 360),
          zu: [r2(z[0]), r2(z[1])],
        });
      }
      {
        const p = pol(m0 + 34, rb + bt / 2, 0),
          z = pol(m0 + 40, rb - 0.38, 0);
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
          eye: r2(hb + 0.42),
          yaw: 75,
          zu: [r2(z[0]), r2(z[1])],
        });
      }
      // ---- outside: a bench of half a trunk, a lantern, a wreath, flowers ----
      const wB = 122,
        [bx, by] = pol(wB, R + 0.42, 0);
      K.teil('Baumbank');
      D.bei([bx, by, 0], wB - 90, () => {
        const S = H.sammler();
        void S;
        H.dreh(
          'rundholz',
          D.welt([-0.42, 0, 0]),
          [
            [0.12, 0],
            [0.13, 0.3],
            [0.001, 0.301],
          ],
          { seg: 14 }
        );
        H.dreh(
          'rundholz',
          D.welt([0.42, 0, 0]),
          [
            [0.13, 0],
            [0.12, 0.3],
            [0.001, 0.301],
          ],
          { seg: 14 }
        );
        D.holz('eiche', -0.68, 0.68, -0.17, 0.17, 0.3, 0.38);
      });
      H.schraeg(bx, by, wB - 90, 0.68, 0.18, 0, 0.4);
      D.bei([bx, by, 0.38], wB - 90, () => {
        D.kissen([0.36, -0.06, 0.05], 0.36, 0.34, 0.1, 'karo', 0, 84);
        D.tasse([-0.42, 0.02, 0], 'emailblau', 30);
      });
      D.bei(pol(68, R + 0.2, 0), 68 - 90, () => D.topfpflanze([0.12, 0.12, 0], 0.5, 'geranie', 6, 'terra'));
      D.bei(pol(62, R + 0.26, 0), 62 - 90, () => D.topfpflanze([0.1, 0.14, 0], 0.42, 'gras', 2, 'ton'));
      const [lx, ly] = pol(69, R + 0.2, 0);
      D.draht(
        'bunt',
        'eisen',
        [
          [lx, ly, zU(R + 0.2) + 0.01], // (v25-sinn: up to the boards – it hung on nothing)
          [lx, ly, ZF + 1.86],
        ],
        0.003,
        4
      );
      D.laterne([lx, ly, ZF + 1.48], 'eisen', 1.1, 20);
      D.bei([dW / 2 + 0.72, sehne(dW / 2 + 0.72, Ra - 0.12), 0], 0, () => {});
      D.fertig('Vor der Tür', { aussen: true });
      K.fl('Ausstattung', 'Textilien, Geschirr, Lampen, Kleines', 1, 'Satz');
      K.fl('Ausstattung', 'Rundregal und Rundtisch aus Eiche', 1, 'Satz');
      return {
        x: ox,
        y: oy,
        rS,
        flue: [ox, oy, zm2 + 0.05],
        auf: Math.abs(n0[0]) > Math.abs(n0[1]) ? [Math.sign(n0[0]), 0] : [0, Math.sign(n0[1])],
      };
    }
    // ---------------- the loose things, facts ----------------
    const ding = id => HKIT.DINGE.finde(id),
      satz = [
        { d: 'hocker', x: 0.86, y: gross ? -0.14 : 0.1, az: 185 },
        ...(gross ? [{ d: 'hocker', x: 0.3, y: eng ? 0.42 : 0.52, az: 260 }] : []),
        ...(o.w >= 6.2 ? [{ d: 'schaukelstuhl', x: r2(-1.0), y: 0.5, az: 180 }] : []),
      ],
      Rm = HKIT.raum(T0, o, {
        hw: r2(Ri),
        hd: r2(Ri),
        zf: ZF,
        zh: r2(o.h),
        rund: r2(Ri),
        tuer: { a0: -dW / 2, a1: dW / 2, lw: dW },
        fenster: [],
        ofen: O ? { x: O.x, y: O.y, r: [O.x - O.rS, O.x + O.rS, O.y - O.rS, O.y + O.rS, 0, 0.9], auf: O.auf } : null,
        fest,
        eingebaut,
      }),
      innenL = HKIT.einrichten(K, o, Rm, satz, ding),
      first = zK + 0.28,
      flach = L => L.map(p => [r2(p[0]), r2(p[1])]),
      q = { nSt, nP: PF.length, nS, tonnen: Math.round(mW * DICK * 1.5) };
    return {
      typ: T0.id,
      o,
      parts: K.P,
      cols: K.C,
      walks: K.W,
      doors,
      foot: {
        hx: R,
        hy: R,
        ver: 0,
        roof: [-Ra, Ra, -Ra, Ra],
        door: [-dW / 2, dW / 2],
        bare: true,
        bareX: 0.12,
        drape: false,
        klasse: 0,
        straeucher: null,
        umriss: { wand: flach(kreis(R, 0, 40)), dach: flach(kreis(Ra, 0, 40)), innen: [flach(kreis(ro, 0, 20))] },
      },
      facts: {
        name: T0.name,
        kind: 'haus',
        grund: r2(Math.PI * R * R),
        innen: r2(Math.PI * Ri * Ri),
        raum: r2(Math.PI * R * R * (o.h + 0.75)),
        wand: r2(zW + 0.2),
        wandMittel: r2(zW + 0.3),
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
        tief: 0.16,
        vor: 1.3,
      },
      list: K.L,
      extra: { flue: O ? O.flue : null },
      innen: innenL,
      licht: D.licht,
      lichtRaum: { rund: [0, 0, Ri + 0.03, ZF - 0.005, zU(ro) + 0.03], kegel: [zU(Ri), zU(0)] }, // (kegel: v25-drinnen, the roof at the wall and over the middle)
      phasen: phasen(q, o, eing),
      bau: bauweise(q, o, eing, { R, Ra, dW, dH, gross, ro, zR: r3(zR - 0.12) }),
      rat: () => [
        [
          'tipp',
          'rundhaus',
          `Das Gründach wiegt nass rund ${Math.round((mD * 190) / 100) / 10 < 10 ? String(Math.round((mD * 190) / 100) / 10).replace('.', ',') : Math.round((mD * 190) / 1000)} t, dazu kommt im Winter der Schnee.`,
          `Das Rundholz trägt das nur mit den richtigen Durchmessern und Verbindungen: Tragwerk vorher von einem Statiker rechnen lassen. ${PF.length} Stützen und der Lichtring tragen zusammen; das weite Dach hält dem Lehm den Schlagregen fern. Bei 22° Neigung braucht die Erde Halt: Latten quer zum Gefälle, am Lichtring aufgehängt.`,
        ],
        [
          'hint',
          'rundhaus-lehm',
          'Lehm mag keinen Dauerregen: Sockel mindestens 30 cm hoch, Dachüberstand mindestens 60 cm.',
          'Am schönsten steht das Haus halb geschützt, mit der Tür nach Süden oder Osten. Die Wand trocknet in einem Sommer; erst danach verputzen und einheizen. Risse vom Trocknen werden mit feuchtem Lehm geschlossen.',
        ],
      ],
    };
  }
  // the leaf: broad oak boards under half a round, two long hinges, a small round pane
  function blatt(w, hg, h) {
    const P = [],
      box = (m, x0, x1, d0, d1, z0, z1, g) => P.push({ t: 'box', m, a: [x0, x1, d0, d1, z0, z1], g: g || null }),
      ob = x => hg + Math.sqrt(Math.max(0, (w / 2) ** 2 - (x - w / 2) ** 2));
    for (const [p, q, i] of bretter(0, w, 0.19, 0.003, 7)) {
      const t = 0.036 - rnd(i, 4) * 0.002,
        n = 5,
        K = Array.from({ length: n + 1 }, (_, k) => {
          const x = p + ((q - p) * k) / n;
          return [x, Math.min(h, ob(x))];
        });
      P.push({ t: 'prism', m: 'tuerholz', ax: 'y', a0: 0, a1: t, poly: [[p, 0], [q, 0], ...K.reverse()] });
    }
    // (tongues in the joints: a core in the middle, no daylight comes through)
    P.push({
      t: 'prism',
      m: 'tuerholz',
      ax: 'y',
      a0: 0.01,
      a1: 0.018,
      poly: [
        [0.01, 0.01],
        [w - 0.01, 0.01],
        ...Array.from({ length: 13 }, (_, k) => [
          w / 2 + Math.cos((k / 12) * Math.PI) * (w / 2 - 0.01),
          Math.min(h - 0.01, hg + Math.sin((k / 12) * Math.PI) * (w / 2 - 0.01)),
        ]),
      ],
    });
    for (const z of [0.16, 0.82, hg - 0.08]) box('tuerholz', 0.03, w - 0.03, -0.028, 0, z, z + 0.12, 'x');
    P.push({
      t: 'stab',
      m: 'tuerholz',
      von: [0.08, -0.014, 0.3],
      bis: [w - 0.08, -0.014, 0.8],
      q: [0.028, 0.1],
      n: [0, 0, 1],
    });
    for (const z of [0.2, hg - 0.04]) {
      box('ofen', 0, w * 0.7, 0.036, 0.043, z, z + 0.045, 'x');
      P.push({ t: 'pipe', m: 'ofen', ax: 'z', c: [0.004, 0.036, z + 0.022], len: 0.09, r: 0.013 });
      P.push({
        t: 'pipe',
        m: 'ofen',
        ax: 'y',
        c: [w * 0.7, 0.04, z + 0.022],
        len: 0.008,
        r: 0.036,
        cap: true,
        seg: 14,
      });
    }
    // the pane: a porthole in a ring of iron
    P.push({ t: 'pipe', m: 'ofen', ax: 'y', c: [w / 2, 0.018, hg + 0.12], len: 0.06, r: 0.135, cap: true, seg: 24 });
    P.push({ t: 'pipe', m: 'leucht', ax: 'y', c: [w / 2, 0.018, hg + 0.12], len: 0.066, r: 0.112, cap: true, seg: 24 });
    for (const s of [1, -1]) {
      box('ofen', w - 0.13, w - 0.085, s > 0 ? 0.034 : -0.005, s > 0 ? 0.04 : 0, 0.93, 1.16);
      P.push({ t: 'pipe', m: 'ofen', ax: 'y', c: [w - 0.108, s > 0 ? 0.062 : -0.03, 1.09], len: 0.05, r: 0.009 });
      P.push({ t: 'ball', m: 'ofen', c: [w - 0.108, s > 0 ? 0.092 : -0.06, 1.09], r: 0.027, sz: 1, det: 1 });
    }
    return P;
  }
  const phasen = (q, o, eing) => ({
    1: [
      'fundament',
      'Ring aus Feldsteinen',
      'Sockel',
      `Den Kreis anreißen, einen Graben ausheben und mit verdichtetem Schotter füllen. Darauf zwei Lagen Feldsteine, ${q.nSt} Stück, versetzt gelegt. Der Sockel hält den Lehm vom nassen Boden fern.`,
    ],
    2: [
      'boden',
      'Boden',
      'Boden',
      'In den Ring kommt eine trockene Schüttung, darin liegen die Lagerhölzer. Die Dielen laufen quer zur Tür und werden am Rand rund geschnitten. Vor die Tür zwei große flache Steine.',
    ],
    3: [
      'staender',
      'Stämme und Ringbalken',
      'Stämme',
      `${q.nP} geschälte Stämme im Kreis aufstellen, unten auf Steinplatten mit Dorn. Jeder wird mit zwei Latten abgestützt. Oben verbindet sie der Ring aus Rundholz, an jedem Stamm eingelassen und verschraubt.`,
    ],
    4: [
      'sparren',
      'Lichtring und Sparren',
      'Sparren',
      `Der Lichtring sitzt auf einem Gerüst in der Mitte. ${q.nS} Stangen lehnen sich rundherum dagegen; sind alle verschraubt, trägt sich der Kegel selbst und das Gerüst kommt weg.`,
    ],
    5: [
      'dach',
      'Schalung und Gründach',
      'Gründach',
      'Schmale Bretter von Sparren zu Sparren, darüber die wurzelfeste Bahn aus einem Stück. Der Traufring hält Kies und Erde. Zwölf Zentimeter mageres Substrat, darauf Gras und Kräuter. Die Kuppel dichtet den Lichtring ab.',
    ],
    6: [
      'wand',
      'Lehmwand, Fenster, Tür',
      'Lehm',
      `Lehm, Sand und Stroh mit den Füßen mischen und handhoch auflegen, jeden Tag eine Lage.${o.mauer === 'scheit' ? ' Trockene Scheite quer hineinlegen, ihre Enden bleiben sichtbar.' : ''} Fenster und Tür sitzen in runden Holzrahmen, die gleich mit eingebaut werden.`,
    ],
    8: [
      'innen',
      eing ? 'Lehmbank und Ofen' : 'Einrichtung',
      'Innen',
      'Bank und Ofen werden aus Lehmsteinen gemauert und mit Lehm geglättet. Das Rohr des Ofens läuft erst durch die Bank, dann nach oben: So bleibt sie bis zum Morgen warm. Vor dem ersten Feuer nimmt ihn der Schornsteinfeger ab.',
    ],
  });
  // ---------------------------------------------------------------- how it is built, step by step (gb_haus_werk.js) ----------------------------------------------------------------
  function bauweise(q, o, eing, x) {
    const de = (v, n = 1) => String(Math.round(v * 10 ** n) / 10 ** n).replace('.', ','),
      BAND = 'Maßband',
      WW = 'Wasserwaage',
      AS = 'Akkuschrauber';
    return {
      das: 'Das Rundhaus',
      R: [-x.Ra, x.Ra, -x.Ra, x.Ra],
      annahmen: ['Lehm und Bruchsteine kommen möglichst vom eigenen Grund oder aus der nächsten Grube.'],
      platz: {
        titel: 'Kreis anreißen, Lehm probieren',
        was: `Pflock in die Mitte, Schnur von ${de(x.R, 2)} m, den Kreis mit Sand streuen. Eine Handvoll Lehm feucht zur Kugel rollen und trocknen lassen: Bleibt sie fest, taugt er für die Wand.`,
        achten: 'Die Lehmkugel fällt aus Kniehöhe und zerbricht nicht.',
        fehler: 'Oberboden mit Wurzeln nehmen. Er schwindet, reißt und beginnt zu schimmeln.',
        werkzeug: [BAND, 'Schnur und Pflock', 'Spaten', 'Eimer'],
        material: ['Lehm, Sand, Stroh', 'Feldsteine', 'geschälte Stämme'],
        min: 120,
      },
      schritte: [
        {
          id: 'graben',
          ph: 1,
          titel: 'Graben ausheben, Schotter verdichten',
          was: 'Rundherum 45 cm breit und 80 cm tief graben. Schotter in vier Lagen einfüllen und jede mit dem Stampfer verdichten. So steht das Haus frostfrei und Wasser läuft unter der Wand weg.',
          achten: 'Der Stampfer springt zurück und hinterlässt keinen Abdruck mehr.',
          fehler: 'Alles auf einmal einfüllen. Unten bleibt der Schotter locker, die Wand bekommt später Risse.',
          werkzeug: ['Bagger oder Spaten', 'Stampfer', 'Schnur und Pflock'],
          material: ['Schotter 0/32'],
          min: 480,
          art: 'legen',
          fest: 'klopfen',
          aus: [['Fundament', 'Schotterring', { je: 'alles', kg: 9000, lager: 'schuett' }]],
        },
        {
          id: 'steine',
          ph: 1,
          titel: 'Zwei Lagen Feldsteine setzen',
          was: `Die großen Steine nach unten, die flache Seite nach oben. Jeder Stein liegt auf mindestens zwei anderen, Lücken mit kleinen Steinen und Kalkmörtel füllen. ${q.nSt} Steine sind es ungefähr.`,
          achten: 'Kein Stein wackelt, wenn man sich daraufstellt.',
          fehler: 'Fuge über Fuge setzen. An dieser Stelle reißt später die Wand.',
          sicher: 'Schwere Steine rollen statt heben, Handschuhe und feste Schuhe tragen.',
          werkzeug: ['Hammer', 'Kelle', WW, 'Sackkarre'],
          material: ['Feldsteine', 'Kalkmörtel'],
          min: 600,
          art: 'legen',
          fest: 'klopfen',
          aus: [
            ['Feldstein', 'Feldsteine', { je: 4 }],
            ['Schwellenstein', 'Tritt- und Schwellenstein'],
          ].slice(0, 1),
        },
        {
          id: 'boden',
          ph: 2,
          titel: 'Trocken schütten, Dielen legen',
          was: 'Blähton gegen aufsteigende Feuchte einfüllen und glattziehen. Die Lagerhölzer darin ausrichten, dann die Dielen quer darüber und am Rand mit der Stichsäge rund schneiden. Zuletzt Schwelle und Trittstein vor der Tür setzen.',
          achten: 'Die Wasserwaage zeigt in jeder Richtung dasselbe, nichts federt.',
          fehler: 'Die Dielen ohne Luft bis an den Stein schieben. Rundherum bleibt ein Finger breit frei.',
          werkzeug: ['Stichsäge', AS, WW, 'Abziehlatte'],
          material: ['Blähton', 'Lagerhölzer', 'Dielen 30 mm', '2 große Sandsteinplatten'],
          min: 480,
          art: 'legen',
          aus: [
            ['Schüttung', 'Schüttung', { je: 'alles', kg: 400, lager: 'schuett' }],
            ['Lagerholz', 'Lagerholz', { je: 2 }],
            ['Diele', 'Dielen', { je: 3 }],
            ['Schwellenstein', 'Steinplatte', { kg: 95 }],
          ],
        },
        {
          id: 'staemme',
          ph: 3,
          titel: `${q.nP} Stämme im Kreis aufrichten`,
          was: 'Jeder Stamm bekommt unten eine flache Steinplatte mit einem Dorn, der in ein Bohrloch greift. Aufrichten, mit dem Lot ausrichten, mit zwei Latten schräg abstützen. Krumme Stämme mit dem Bauch nach außen stellen.',
          achten: 'Von der Mitte aus gemessen steht jeder gleich weit entfernt.',
          fehler: 'Frisch gefälltes, dickes Holz nehmen. Geschält und ein Jahr getrocknet reißt es viel weniger.',
          sicher: 'Ein Stamm wiegt rund 50 kg: zu dritt aufrichten, einer hält das Seil.',
          werkzeug: ['Lot', 'Bohrer', AS, 'Seil'],
          material: [`${q.nP} Stämme Ø 18 cm`, 'Dorne', 'Latten zum Abstützen'],
          min: 420,
          leute: 3,
          aus: [['Rundholzstütze', 'Stamm']],
        },
        {
          id: 'ring',
          ph: 3,
          titel: 'Den Ringbalken auflegen',
          was: 'Rundhölzer von Stamm zu Stamm legen. Die Enden werden schräg ausgeklinkt, übereinander gelegt und durchbohrt; eine lange Schraube hält beide am Stamm. Am Ende ist der Ring geschlossen.',
          achten: 'Der Ring liegt rundherum auf einer Höhe, höchstens 1 cm Unterschied.',
          fehler: 'Den Ring offen lassen, weil das letzte Stück nicht passt. Er hält den Schub des ganzen Daches.',
          sicher: 'Vom Gerüst arbeiten, nicht von der angelehnten Leiter.',
          werkzeug: ['Stechbeitel', 'Handsäge', 'Bohrmaschine', 'Gerüst'],
          material: ['Rundholz Ø 17 cm', 'Schrauben M16'],
          min: 480,
          leute: 3,
          aus: [['Ringbalken', 'Ringbalken']],
        },
        {
          id: 'lichtring',
          ph: 4,
          titel: 'Lichtring auf das Gerüst stellen',
          was: 'In der Mitte ein kleines Gerüst bauen und den Ring genau über den Mittelpunkt legen. Er ist aus dünnen Brettern in Lagen verleimt, jede Fuge versetzt.',
          achten: 'Das Lot aus seiner Mitte trifft den Nagel im Mittelpunkt des Bodens.',
          fehler: 'Das Gerüst zu knapp bauen. Es trägt beim Sparrenlegen eine halbe Tonne.',
          werkzeug: ['Gerüst', 'Lot', WW],
          material: ['Lichtring', 'Gerüst'],
          min: 180,
          leute: 4,
          geruest: { x: 0, y: 0, b: Math.min(0.5, x.ro), z0: 0.3, z1: x.zR },
          aus: [['Lichtring', 'Lichtring', { je: 'alles', kg: 46 }]],
        },
        {
          id: 'sparren',
          ph: 4,
          titel: `${q.nS} Stangen an den Ring lehnen`,
          was: 'Immer zwei gegenüber gleichzeitig: So bleibt der Ring in der Mitte. Unten sitzt jede in einer Kerbe auf dem Ringbalken, oben wird sie mit dem Lichtring verschraubt. Sind alle fest, das Gerüst langsam absenken.',
          achten: 'Der Lichtring sackt beim Absenken höchstens einen Fingerbreit.',
          fehler: 'Eine Seite zuerst fertig machen. Der Ring wandert und die letzten Stangen passen nicht mehr.',
          sicher: 'Unter dem Kegel steht niemand, solange das Gerüst abgesenkt wird.',
          werkzeug: ['Stechbeitel', AS, 'Leiter', 'Gerüst'],
          material: [`${q.nS} Stangen Ø 14 cm`, `${q.nS * 2} Holzbauschrauben 8 × 200`],
          min: 600,
          leute: 4,
          aus: [['Rundholzsparren', 'Sparren', { je: 2 }]],
        },
        {
          id: 'schalung',
          ph: 5,
          weg: 'geruest',
          titel: 'Das Dach rundherum verbrettern',
          was: 'Von unten nach oben Brett für Brett von Sparren zu Sparren schrauben. Jedes Feld wird nach oben schmaler, deshalb jedes Brett einzeln anzeichnen und schräg absägen.',
          achten: 'Von drinnen läuft jede Reihe als Kreis um den Lichtring.',
          fehler: 'Durchgehende lange Bretter verwenden. Sie stehen an jedem Sparren ab.',
          werkzeug: ['Akku-Kreissäge', AS, 'Schmiege', 'Dachleiter'],
          material: ['Bretter 22 mm'],
          min: 960,
          art: 'legen',
          aus: [['Dachschalung', 'Schalbretter', { je: 24 }]],
        },
        {
          id: 'bahn',
          ph: 5,
          titel: 'Dachbahn, Traufring und Kuppel',
          was: 'Ein Schutzvlies und die wurzelfeste Bahn in einem Stück über den Kegel ziehen. Am Rand den gebogenen Traufring anschrauben, er hält später Kies und Erde. Um den Lichtring einen Kragen aus Holz und Blech bauen, die Bahn hochziehen, die Kuppel aufsetzen.',
          achten: 'Vor dem Weiterbauen eine Stunde lang mit dem Schlauch beregnen: innen bleibt alles trocken.',
          fehler: 'Die Bahn mit Schrauben im Feld befestigen. Jedes Loch ist später ein Leck unter der Erde.',
          sicher: 'Bei Wind und Nässe nicht auf die Bahn steigen.',
          werkzeug: ['Schere', 'Andrückrolle', AS, 'Schlauch'],
          material: ['Schutzvlies', 'Dachbahn', 'gebogene Bretter', 'Kuppel'],
          min: 420,
          leute: 3,
          fest: null,
          aus: [
            ['Dachbahn', 'Dachbahn', { je: 'alles', kg: 62, lager: 'platten' }],
            ['Traufring', 'Traufring', { je: 'alles', kg: 34 }],
            ['Lichtkuppel', 'Lichtkuppel', { je: 'alles', kg: 21 }],
          ],
        },
        {
          id: 'gruen',
          ph: 5,
          titel: 'Erde aufs Dach, säen und pflanzen',
          was: 'Zuerst ein Vlies, darauf Latten quer zum Gefälle, mit Gurten oben am Lichtring gehalten: Bei 22° Neigung würde die Erde sonst rutschen. Dann außen einen Streifen Kies, innen zwölf Zentimeter mageres Substrat, eimerweise und gleichmäßig verteilt. Fetthenne, Thymian, Gräser und Schafgarbe kommen mit Trockenheit zurecht. Sechs Wochen feucht halten, danach reicht der Regen.',
          achten: 'Die Schicht ist überall gleich dick, ein Stab zeigt es.',
          fehler: 'Die Latten durch die Dachbahn schrauben. Jede Schraube ist ein Leck, deshalb hängen sie am Ring.',
          sicher: 'Die Erde rundherum gleichmäßig auftragen, nie nur auf einer Seite.',
          werkzeug: ['Eimer und Seil', 'Rechen', 'Gießkanne'],
          material: ['Vlies, Latten, Gurte', 'Kies', 'Dachsubstrat (keine Gartenerde)', 'Saat und Flachballen'],
          min: 720,
          leute: 4,
          art: 'legen',
          fest: null,
          aus: [
            ['Kiesrand', 'Kies', { je: 'alles', kg: 900, lager: 'schuett' }],
            [
              'Gründach',
              'Substrat und Pflanzen',
              { je: 'alles', kg: Math.round(x.Ra * x.Ra * Math.PI * 1.15) * 100, lager: 'schuett' },
            ],
          ],
        },
        {
          id: 'lehm',
          ph: 6,
          titel: 'Die Wand aus Lehm aufbauen',
          was: `Lehm, Sand und Stroh auf einer Plane mit den Füßen kneten, bis ein Klumpen in der Hand hält. Jeden Tag 30 cm hoch auftragen und trocknen lassen.${o.mauer === 'scheit' ? ' Trockene Scheite quer hineinlegen, zwei Finger Lehm zwischen allen.' : ''} Fenster- und Türrahmen gleich mit einbauen.`,
          achten: 'Der Daumen drückt sich kaum noch ein, bevor die nächste Lage kommt.',
          fehler: 'Zu hoch auf einmal bauen. Der feuchte Lehm sackt und bekommt einen Bauch.',
          werkzeug: ['Plane', 'Mistgabel', 'Kelle', 'Sprühflasche'],
          material: [
            `rund ${q.tonnen} t Lehm`,
            'Sand',
            'Strohballen',
            ...(o.mauer === 'scheit' ? ['Scheite 30 cm'] : []),
          ],
          min: 2400,
          warten: 336,
          leute: 4,
          art: 'legen',
          fest: null,
          aus: [
            ['Lehmwand', 'Lehmwand', { je: 'alles', kg: q.tonnen * 1000, lager: 'schuett' }],
            ['Laibung', 'Laibungen', { je: 'alles', kg: 90, lager: 'schuett' }],
            ['Hirnholz', 'Holzscheite', { je: 'alles', kg: 480, lager: 'holz' }],
          ],
        },
        {
          id: 'fenster',
          ph: 6,
          titel: 'Runde Fenster einsetzen',
          was: 'Der runde Rahmen sitzt eine Handbreit hinter der Außenfläche, so schützt die Wand das Holz. Die Fuge mit Hanf stopfen und mit Lehm verstreichen. Außen eine schräge Schieferplatte, innen ein Brett aus Eiche.',
          achten: 'Wasser aus der Sprühflasche läuft über den Schiefer nach außen ab.',
          fehler: 'Das Fenster bündig mit der Außenwand setzen. Dann läuft der Regen in die Fuge.',
          werkzeug: ['Kelle', WW, 'Stemmeisen'],
          material: ['3 Fenster', 'Stopfhanf', 'Schiefer', 'Eichenbretter'],
          min: 300,
          aus: [
            ['Fensterrahmen', 'Fensterrahmen', { je: 'gruppe' }],
            ['Fensterscheibe', 'Scheibe', { je: 'gruppe', lager: 'glas' }],
            ['Fensterbrett', 'Fensterbretter', { je: 'gruppe', kg: 14 }],
          ],
        },
        {
          id: 'tuer',
          ph: 6,
          titel: 'Rahmen und Bogentür einhängen',
          was: 'Der Rahmen steht auf dem Schwellenstein und ist mit Ankern im Lehm verwachsen. Das Türblatt aus breiten Eichenbohlen hängt an zwei langen Bändern und geht nach außen auf.',
          achten: 'Rundherum im Bogen bleibt derselbe Spalt von 3 mm.',
          fehler: 'Das Blatt nach Zeichnung bauen. Erst den fertigen Rahmen mit Pappe abformen, dann sägen.',
          werkzeug: ['Pappe', 'Stichsäge', AS, WW],
          material: ['Eichenbohlen 36 mm', '2 Langbänder', 'Rahmen'],
          min: 300,
          tuer: true,
          aus: [['Türrahmen', 'Türrahmen', { je: 'alles', kg: 28 }]],
        },
        ...(eing
          ? [
              {
                id: 'ofen',
                ph: 8,
                titel: 'Lehmofen und warme Bank mauern',
                was: 'Zuerst die Steinplatte, darauf der Ofen aus Schamotte, außen mit Lehm rund verputzt. Sein Rohr läuft durch die Bank und dann senkrecht durch das Dach. Auf die Bank kommen geölte Eichenbretter.',
                achten: 'Nach einer Stunde Feuer ist die Bank handwarm, der Ofen zieht ohne zu qualmen.',
                fehler: 'Sofort stark einheizen. Erst zwei Wochen trocknen, dann jeden Tag ein kleines Feuer.',
                sicher:
                  'Der Bezirksschornsteinfeger muss den Ofen vor dem ersten Feuer abnehmen; ein Kohlenmonoxid-Melder gehört in den Raum.',
                werkzeug: ['Kelle', 'Schwammbrett', WW],
                material: ['Lehmsteine', 'Schamotte', 'Ofentür', 'Ofenrohr', 'Eichenbretter'],
                min: 1440,
                warten: 336,
                innen: true,
                art: 'legen',
                fest: null,
                aus: [
                  ['Ofenplatte', 'Steinplatte'],
                  ['Lehmofen', 'Lehmofen', { je: 'alles', kg: 620, lager: 'schuett' }],
                  ['Ofen', 'Ofentür', { je: 'alles', kg: 24, lager: 'klein' }],
                  ['Lehmbank', 'Lehmbank', { je: 'alles', kg: 1100, lager: 'schuett' }],
                  ['Ofenrohr', 'Ofenrohr mit Haube', { je: 'alles', kg: 16, lager: 'blech' }],
                ],
              },
              {
                id: 'regal',
                ph: 8,
                titel: 'Regal und Tisch rund sägen',
                was: 'Die Rundung der Wand auf Pappe übertragen und die Bretter mit der Stichsäge danach schneiden. Die Bohlen für den Tisch vorher verleimen, dann den Kreis mit Nagel und Schnur anreißen.',
                achten: 'Zwischen Brett und Wand passt nirgends ein Finger.',
                fehler: 'Die Rundung ausrechnen statt abnehmen. Kein Lehmhaus ist genau rund.',
                werkzeug: ['Stichsäge', 'Pappe', 'Schleifer', 'Schraubzwingen'],
                material: ['Eichenbohlen 34 mm', 'Öl'],
                min: 480,
                innen: true,
                aus: [
                  ['Rundregal', 'Regalbretter', { je: 4 }],
                  ['Rundtisch', 'Rundtisch', { je: 'alles', kg: 26 }],
                  ['Baumbank', 'Baumbank', { je: 'alles', kg: 62 }],
                ],
              },
              {
                id: 'wohnen',
                ph: 8,
                titel: 'Einziehen',
                was: 'Teppich, Polster und Kissen, Geschirr in die Regale, Kräuter an die Sparren. Die Lampe hängt an einem Holz quer im Lichtring; am Tag kommt von dort die Sonne.',
                achten: 'Am ersten Abend nur Kerzen anzünden und schauen, wo noch ein Licht fehlt.',
                fehler: 'Alles auf einmal kaufen. Ein Haus wird mit den Jahren schöner.',
                werkzeug: ['Leiter', 'Haken und Schnur'],
                material: ['Teppich, Polster, Kissen', 'LED-Lampen 12 Volt'],
                min: 240,
                innen: true,
                fest: null,
                aus: [
                  ['Teppich', 'Teppich', { je: 'alles', kg: 7, lager: 'klein' }],
                  ['Polster', 'Polster und Kissen', { je: 'alles', kg: 14, lager: 'klein' }],
                  ['Küchenzeug', 'Küchensachen', { je: 'alles', kg: 18, lager: 'klein' }],
                  ['Geschirr', 'Geschirr', { je: 'alles', kg: 3, lager: 'klein' }],
                  ['Wandschmuck', 'Bilder, Uhr, Laterne', { je: 'alles', kg: 5, lager: 'klein' }],
                  ['Garderobe', 'Garderobe', { je: 'alles', kg: 6, lager: 'klein' }],
                  ['Kessel', 'Wasserkessel', { je: 'alles', kg: 1.5, lager: 'klein' }],
                  ['Brennholz', 'Brennholz', { je: 'alles', kg: 45, lager: 'holz' }],
                  ['Kräuter', 'Kräuterbündel', { je: 'alles', kg: 1, lager: 'klein' }],
                  ['Lichter', 'Lampen', { je: 'alles', kg: 3, lager: 'klein' }],
                  ['Hängesessel', 'Hängesessel', { je: 'alles', kg: 9, lager: 'klein' }],
                  ['Vor der Tür', 'Töpfe und Laterne', { je: 'alles', kg: 16, lager: 'klein' }],
                ],
              },
            ]
          : []),
      ],
    };
  }
  return { typ, baue };
})();
