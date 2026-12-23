// ===================== natur-aussen: fire (GGD_FEUER, pure – gathered by gg_dinge_daten.js) =====================
// A burning log, an iron basket, a kettle on its tripod, a barbecue and an oven built of stones. The wood is split wood with bark on its back, the
// stones are broken ones; flames and shine are there only while it burns (gg_dinge.js draws them, gg_feuer.js lights them).
import { GGHILF as H } from './gg_dinge_hilf.js';
const D = 'draussen';
const TAU = Math.PI * 2;
// embers and small charred pieces round c
function glut(K, c, r, n, R) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996,
      q = r * Math.sqrt((i + 0.4) / n);
    K.fels(
      i % 3 ? 'glut' : 'kohle',
      [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q, c[2] + R.r(0, 0.018)],
      R.r(0.02, 0.036),
      3 + i * 7,
      {
        det: 0,
        s: [1.2, 1, 0.75],
        ...(i % 3 ? { gl: true } : {}),
      }
    );
  }
}
// logs leaning together over the embers, no two alike
function kegel(K, c, r, h, n, R, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = ((i + R.r(-0.18, 0.18)) / n) * TAU,
      u = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]],
      s = [c[0] - Math.cos(a) * r * 0.12 + R.r(-0.02, 0.02), c[1] - Math.sin(a) * r * 0.12, c[2] + h * R.r(0.86, 1.08)],
      m = H.mix(u, s, 0.5);
    H.scheit(K, m, H.minus(s, u), (o.dick ?? 0.05) * R.r(0.85, 1.15), Math.hypot(...H.minus(s, u)), R, {
      dreh: a + Math.PI / 2 + R.r(-0.6, 0.6),
      ...(o.holz ? { holz: o.holz } : {}),
    });
  }
}
export const GGD_FEUER = {
  stoff: {
    hellasche: { c: 0x9a948a, r: 1 },
    stein_a: { mat: 'stein_a', c: 0xa39b8f },
    stein_b: { mat: 'stein_b', c: 0x857f78 },
    lehmputz: { mat: 'lehm', c: 0xd2b993 },
    ziegel: { c: 0xa65c43, r: 0.92 },
    ziegelhell: { c: 0xbb7354, r: 0.92 },
    russ: { c: 0x1b1816, r: 1 },
    fuge: { c: 0x5f574c, r: 1 },
    angekohlt: { c: 0x3a2c22, r: 1 },
    ritze: { c: 0x120c08, r: 1 },
    ruehrholz: { c: 0xb98f5c, r: 0.8 },
  },
  dinge: [
    {
      id: 'lagerfeuer',
      kahl: true,
      name: 'Lagerfeuer',
      text: 'Feldsteine im Kreis, Scheite aufgestellt wie ein Zelt, darunter Glut. Fünf Meter Abstand zu Holz und Hecke.',
      kat: 'feuer',
      bau: 'lagerfeuer',
      gross: true,
      mass: [1.52, 0.55, 1.38],
      passt: [D],
      nutzen: [{ art: 'feuer', at: [0, 0, 0.22] }],
      such: 'Feuerstelle Feuer Lager Glut Abend Funken Stockbrot',
      preis: 25,
    },
    {
      id: 'schwedenfeuer',
      kahl: true,
      name: 'Schwedenfeuer',
      text: 'Ein eingesägter Baumstamm, der von innen brennt – Fackel und Kochstelle in einem.',
      kat: 'feuer',
      bau: 'schwedenfeuer',
      mass: [0.82, 0.55, 0.45],
      passt: [D],
      nutzen: [{ art: 'feuer', at: [-0.15, 0, 0.55], h: 0.6 }],
      such: 'Baumfackel Feuer Baumstamm Finnenkerze Abend Winter',
      preis: 18,
    },
    {
      id: 'feuerkorb',
      name: 'Feuerkorb',
      text: 'Geschmiedeter Korb auf drei Beinen, voll Buchenscheite; die Asche fällt in den Teller darunter.',
      kat: 'feuer',
      bau: 'feuerkorb',
      mass: [0.59, 0.72, 0.59],
      passt: [D],
      nutzen: [{ art: 'feuer', at: [0, 0, 0.5], h: 0.7 }],
      such: 'Feuer Korb Eisen Lagerfeuer Abend Funken',
      preis: 89,
    },
    {
      id: 'kesselfeuer',
      kahl: true,
      name: 'Kessel am Dreibein',
      text: 'Drei geschälte Stangen, eine Kette, der schwarze Kessel über dem Feuer – für Suppe, Punsch und Kartoffeln.',
      kat: 'feuer',
      bau: 'kesselfeuer',
      mass: [1.3, 1.82, 1.19],
      passt: [D],
      nutzen: [{ art: 'feuer', at: [0, 0, 0.16], h: 0.5 }],
      such: 'Gulaschkessel Feuerstelle Dreibein Suppe Kochen Lagerfeuer',
      preis: 145,
    },
    {
      id: 'steingrill',
      kahl: true,
      name: 'Grillplatz aus Naturstein',
      text: 'Aufgeschichtet aus Bruchsteinen: Rost über der Glut, daneben eine Platte zum Arbeiten, darunter das Holz.',
      kat: 'feuer',
      bau: 'steingrill',
      mass: [1.92, 1.2, 0.83],
      passt: [D],
      nutzen: [{ art: 'feuer', at: [0.52, 0.05, 0.66], h: 0.3 }],
      such: 'Grillkamin gemauert Steine Barbecue Rost Außenküche',
      preis: 640,
    },
    {
      id: 'pizzaofen',
      kahl: true,
      name: 'Lehmofen für Brot und Pizza',
      text: 'Eine Kuppel aus Lehm auf einem Sockel aus Feldsteinen. Zwei Stunden heizen, dann in neunzig Sekunden backen.',
      kat: 'feuer',
      bau: 'pizzaofen',
      mass: [1.37, 1.84, 1.2],
      passt: [D],
      nutzen: [{ art: 'feuer', at: [0, 0.2, 1.0], h: 0.3 }],
      such: 'Pizza Brotbackofen Steinofen Holzbackofen Kuppel Außenküche',
      preis: 980,
    },
  ],
  bau: {
    // a ring of field stones pushed together by hand, black inside; ash and embers in the hollow, split logs leaning over them, two burnt through and
    // fallen aside; what is still to burn lies ready, a stick for the bread
    lagerfeuer: (K, par, { zufall }) => {
      const R = zufall(33);
      // trodden earth, ash and what fell out of the fire
      H.fleck(K, 'erdreich', [0, 0, 0.002], 0.68, 0.014, R, { oval: 0.96, kruemel: 14 });
      H.fleck(K, 'hellasche', [0.02, 0.01, 0.01], 0.4, 0.034, R, { wild: 0.34 });
      for (let k = 0; k < 26; k++) {
        const q = R() * TAU,
          r = 0.3 + 0.34 * R();
        K.fels(k % 4 ? 'kohle' : 'hellasche', [Math.cos(q) * r, Math.sin(q) * r, 0.014], R.r(0.006, 0.014), k + 60, {
          det: 0,
          s: [1.4, 1, 0.6],
        });
      }
      let a = 0.2,
        i = 0;
      while (a < TAU - 0.14) {
        const w = R.r(0.15, 0.25),
          t = R.r(0.12, 0.19),
          h = R.r(0.1, 0.19),
          m = a + w / 1.0,
          c = [Math.cos(m) * 0.5, Math.sin(m) * 0.48];
        H.brocken(
          K,
          i % 3 === 1 ? 'stein_b' : 'stein_a',
          [c[0] - t / 2, c[0] + t / 2, c[1] - w / 2, c[1] + w / 2, -0.012, h],
          R,
          {
            f: 0.42,
            fase: 0.34,
            kipp: [['z', (-m * 180) / Math.PI + R.r(-12, 12), [c[0], c[1], 0]]],
          }
        );
        // soot on the side of the fire
        a += w * 2.02 + 0.015;
        i++;
      }
      glut(K, [0, 0, 0.045], 0.26, 34, R);
      for (let k = 0; k < 16; k++) {
        const q = R() * TAU,
          r = R.r(0.2, 0.36);
        K.fels('kohle', [Math.cos(q) * r, Math.sin(q) * r, 0.03], R.r(0.014, 0.03), k + 9, {
          det: 0,
          s: [1.3, 1, 0.7],
        });
      }
      kegel(K, [0, 0, 0.05], 0.27, 0.46, 7, R, { dick: 0.052, holz: 'spaltholzhell' });
      for (const [q, r, l] of [
        [0.7, 0.3, 0.3],
        [3.6, 0.27, 0.26],
      ])
        H.scheit(
          K,
          [Math.cos(q) * r, Math.sin(q) * r, 0.062],
          [Math.cos(q + 1.9), Math.sin(q + 1.9), 0.06],
          0.042,
          l,
          R,
          { rinde: 'angekohlt', holz: 'kohle' }
        );
      // the wood for later, a stick with its bark peeled at the tip
      for (const [x, y, z, d] of [
        [-0.6, -0.5, 0.045, 0.5],
        [-0.52, -0.58, 0.042, 0.62],
        [-0.565, -0.535, 0.05, 0.44], // (v25-sinn: on the two others)
      ])
        H.scheit(K, [x, y, z], [Math.cos(d), Math.sin(d), 0], 0.05, 0.34, R, { holz: 'spaltholzhell' });
      H.stamm(K, 'rinde', [0.56, -0.56, 0.012], [0.3, 0.02, 0.27], 0.0095, 0.0065, R, { seg: 6, n: 5, krumm: 0.02 });
      for (let k = 0; k < 9; k++) {
        const q = k * 0.7 + 0.2;
        H.halme(K, 'halmgruen', [Math.cos(q) * 0.66, Math.sin(q) * 0.63, 0], 0.05, 6, 0.06, 0.15, R);
      }
      K.lohe([0, 0, 0.07], 0.33, 0.86);
      K.hof([0, 0, 0.45], 2.0, { rot: true, k: 0.4, stumm: true });
      K.funken([0, 0, 0.34], 0.14, 20);
    },
    // the rusty bowl that was here before these things (gg_dinge_daten.js), with a living fire in it
    feuerschale: (K, par, { zufall }) => {
      const R = zufall(13);
      K.dreh(
        'rost',
        [0, 0, 0.24],
        [
          [0, 0],
          [0.13, 0.008],
          [0.26, 0.05],
          [0.345, 0.115],
          [0.38, 0.17],
          [0.372, 0.173],
          [0.338, 0.121],
          [0.255, 0.058],
          [0.128, 0.016],
          [0, 0.008],
        ],
        { seg: 28 }
      );
      for (const a of [90, 210, 330]) {
        const c = Math.cos(H.rad(a)),
          s = Math.sin(H.rad(a));
        K.stab('rost', [0.21 * c, 0.21 * s, 0.275], [0.3 * c, 0.3 * s, 0], 0.04, 0.006, { u: [c, s, 0.35] });
      }
      H.fleck(K, 'hellasche', [0, 0, 0.288], 0.2, 0.018, R, { n: 18, wild: 0.2 });
      glut(K, [0, 0, 0.304], 0.15, 18, R);
      kegel(K, [0, 0, 0.31], 0.18, 0.2, 6, R, { dick: 0.046 });
      H.scheit(K, [-0.05, 0.13, 0.34], [1, 0.3, 0.1], 0.042, 0.28, R);
      K.lohe([0, 0, 0.32], 0.21, 0.62);
      K.hof([0, 0, 0.6], 1.6, { rot: true, k: 0.4, stumm: true });
      K.funken([0, 0, 0.5], 0.1, 14);
    },
    // the log: six wedges between saw cuts, charred inside, glowing in the cuts; beside it one that waits, its cuts still bright
    schwedenfeuer: (K, par, { zufall }) => {
      const R = zufall(301);
      const klotz = (cx, cy, z0, r, h, brennt) => {
        const n = 6,
          tief = h * 0.66,
          f = R() * 6,
          rr = a => r * (1 + 0.035 * Math.sin(2 * a + f) + 0.025 * Math.sin(5 * a + f * 2)),
          P = (a, z, e = 0) => [cx + Math.cos(a) * (rr(a) - e), cy + Math.sin(a) * (rr(a) - e), z],
          rot = R(),
          zu = z0 + h - tief,
          netz = (as, za, zb) => {
            const v = [],
              uv = [],
              idx = [];
            as.forEach((a, i) => {
              v.push(...P(a, za, za === z0 ? -0.004 : 0), ...P(a, zb));
              uv.push(a * r, za, a * r, zb);
              if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
            });
            K.netz('rinde', v, idx, { uv });
          };
        // the trunk below the cuts, then six wedges with the saw's kerf between them
        netz(
          Array.from({ length: 25 }, (_, i) => (i / 24) * TAU),
          z0,
          zu
        );
        for (let k = 0; k < n; k++) {
          const d = 0.0055 / r,
            a0 = rot + (k / n) * TAU + d,
            a1 = rot + ((k + 1) / n) * TAU - d,
            oben = z0 + h + (brennt ? R.r(-0.022, 0.004) : 0),
            as = [0, 1, 2, 3, 4].map(i => a0 + ((a1 - a0) * i) / 4),
            mi = (a0 + a1) / 2,
            e = 0.0055 / Math.sin(Math.PI / n),
            M = z => [cx + Math.cos(mi) * e, cy + Math.sin(mi) * e, z],
            innen = brennt ? 'angekohlt' : 'spaltholzhell',
            fl = (p, q, c, t) => K.netz(innen, [...p, ...q, ...c, ...t], [0, 1, 2, 0, 2, 3], { flach: true });
          netz(as, zu, oben);
          fl(M(zu), P(a0, zu), P(a0, oben), M(oben));
          fl(P(a1, zu), M(zu), M(oben), P(a1, oben));
          const t = [...M(oben)],
            tu = [0.5, 0.5],
            ti = [];
          as.forEach((a, i) => {
            t.push(...P(a, oben));
            tu.push(0.5 + 0.48 * Math.cos(a), 0.5 + 0.48 * Math.sin(a));
            if (i) ti.push(0, i, i + 1);
          });
          K.netz(brennt ? 'angekohlt' : 'stirn', t, ti, { uv: tu });
        }
        return z0 + h;
      };
      H.brocken(K, 'stein_b', [-0.41, 0.09, -0.22, 0.23, 0, 0.055], R, { f: 0.35, fase: 0.25 });
      const z = klotz(-0.155, 0.005, 0.05, 0.148, 0.5, true);
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4,
          q = 0.018 + 0.011 * i;
        K.fels('glut', [-0.155 + Math.cos(a) * q, 0.005 + Math.sin(a) * q, z - 0.02], R.r(0.014, 0.022), i + 2, {
          det: 0,
          gl: true,
        });
      }
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI + 0.5;
        K.box('glut', -0.155 - 0.12, -0.155 + 0.12, 0.003, 0.007, z - 0.24, z - 0.06, {
          gl: true,
          kipp: [['z', (a * 180) / Math.PI, [-0.155, 0.005, 0]]],
        });
      }
      K.lohe([-0.155, 0.005, z - 0.05], 0.12, 0.52, { n: 3 });
      K.hof([-0.155, 0.005, z + 0.14], 1.5);
      K.lache(-0.15, 0, 2.3, { rot: true });
      klotz(0.27, -0.02, 0, 0.13, 0.37, false);
      // shavings and a few chips from the saw
      const B = [];
      for (let i = 0; i < 16; i++)
        B.push([
          0.3 + R.r(-0.2, 0.16),
          0.12 + R.r(-0.05, 0.1),
          0.004,
          R.r(0, 360),
          R.r(-4, 12),
          R.r(0.02, 0.05),
          R.r(-30, 30),
        ]);
      K.blatt('span', 'lanze', B);
    },
    // a basket of forged bars, bent outwards to spikes, three rings riveted round them, the ash pan between the legs
    feuerkorb: (K, par, { zufall }) => {
      const R = zufall(55),
        E = 'schmiede',
        zb = 0.22,
        n = 12;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          c = Math.cos(a),
          s = Math.sin(a),
          P = (r, z) => [c * r, s * r, z];
        K.stab(E, P(0.02, zb), P(0.17, zb), 0.014, 0.006, { u: [0, 0, 1] });
        for (const [p, q] of [
          [P(0.165, zb), P(0.21, zb + 0.13)],
          [P(0.21, zb + 0.13), P(0.225, zb + 0.32)],
          [P(0.225, zb + 0.32), P(0.27, zb + 0.44)],
        ])
          K.stab(E, p, q, 0.014, 0.006, { u: [c, s, 0] });
        K.rund(E, P(0.268, zb + 0.436), P(0.292, zb + 0.5 + R.r(-0.008, 0.01)), 0.0075, { w2: 0.0012, seg: 5 });
      }
      for (const [r, z] of [
        [0.215, zb + 0.13],
        [0.23, zb + 0.32],
      ])
        K.dreh(
          E,
          [0, 0, z],
          [
            [r - 0.003, -0.011],
            [r + 0.004, -0.011],
            [r + 0.004, 0.011],
            [r - 0.003, 0.011],
            [r - 0.003, -0.011],
          ],
          { seg: 28 }
        );
      // three legs with a scroll at the foot, the pan
      for (const g of [90, 210, 330]) {
        const c = Math.cos(H.rad(g)),
          s = Math.sin(H.rad(g)),
          P = (r, z) => [c * r, s * r, z];
        K.rohr(
          E,
          [
            P(0.16, zb + 0.004),
            P(0.225, zb - 0.02),
            P(0.25, 0.1),
            P(0.235, 0.02),
            P(0.262, 0.009),
            P(0.284, 0.026),
            P(0.27, 0.042),
          ],
          0.0088,
          { seg: 22, rad: 6 }
        );
      }
      K.dreh(
        'rost',
        [0, 0, 0.06],
        [
          [0, 0],
          [0.18, 0.004],
          [0.21, 0.03],
          [0.206, 0.033],
          [0.175, 0.009],
          [0, 0.005],
        ],
        { seg: 22 }
      );
      for (const g of [30, 150, 270])
        K.rund(
          E,
          [0.2 * Math.cos(H.rad(g)), 0.2 * Math.sin(H.rad(g)), 0.088],
          [0.16 * Math.cos(H.rad(g)), 0.16 * Math.sin(H.rad(g)), zb],
          0.004,
          { seg: 4 }
        );
      K.kugel('asche', [0.02, 0.01, 0.068], 0.13, { s: [1, 1, 0.12], seg: [12, 5] });
      glut(K, [0, 0, zb + 0.03], 0.13, 13, R);
      kegel(K, [0, 0, zb + 0.04], 0.15, 0.36, 6, R, { dick: 0.05 });
      H.scheit(K, [0.05, 0.11, zb + 0.16], [1, 0.25, 0.12], 0.045, 0.27, R);
      K.lohe([0, 0, zb + 0.12], 0.2, 0.72, { n: 3 });
      K.hof([0, 0, zb + 0.36], 2.0);
      K.lache(0, 0, 2.7, { rot: true });
    },
    // three peeled poles tied with rope, a chain with a hook, the kettle with soup steaming over a small fire in a ring of stones
    kesselfeuer: (K, par, { zufall }) => {
      const R = zufall(19),
        O = [0.015, -0.01, 1.62],
        fuss = [];
      for (const [g, r] of [
        [84, 0.7],
        [205, 0.73],
        [326, 0.72],
      ])
        fuss.push([Math.cos(H.rad(g)) * r, Math.sin(H.rad(g)) * r, 0.018]);
      fuss.forEach((f, i) => {
        const d = H.norm(H.minus(O, f)),
          o = H.plus(
            H.plus(O, d, 0.2 - i * 0.025),
            [
              [0.02, 0, 0],
              [-0.015, 0.02, 0],
              [0, -0.02, 0],
            ][i]
          );
        H.stamm(K, 'grau', f, o, 0.024, 0.017, R, { krumm: 0.018, seg: 7, n: 5, ende: 'hirn', enden: [1], ast: 0.1 });
      });
      for (let i = 0; i < 5; i++)
        K.ring('seil', [O[0], O[1], O[2] - 0.03 + i * 0.013], 0.037 + (i % 2) * 0.003, 0.0062, 'z', {
          seg: 12,
          rad: 4,
          kipp: [['x', (i % 2 ? 7 : -8) + i, O]],
        });
      K.rohr(
        'seil',
        [
          [O[0] + 0.035, O[1], O[2] - 0.02],
          [O[0] + 0.05, O[1] + 0.01, O[2] - 0.08],
          [O[0] + 0.045, O[1] + 0.012, O[2] - 0.16],
        ],
        0.005,
        { seg: 8, rad: 4 }
      );
      // the chain
      let z = O[2] - 0.05;
      const zk = 0.88;
      let i = 0;
      while (z > zk + 0.02) {
        K.ring('schmiede', [0, 0, z - 0.022], 0.018, 0.0036, i % 2 ? 'x' : 'y', { seg: 8, rad: 3, s: [0.7, 1.3] });
        z -= 0.039;
        i++;
      }
      K.rohr(
        'schmiede',
        [
          [0, 0, zk + 0.03],
          [0, 0, zk + 0.005],
          [0.018, 0, zk - 0.02],
          [0, 0, zk - 0.036],
          [-0.016, 0, zk - 0.022],
        ],
        0.0042,
        { seg: 14, rad: 5 }
      );
      // the kettle: enamel, sooty below, a wire bail, the lid a little askew; soup in it, a spoon stands out
      const zt = 0.6;
      K.ring('schmiede', [0, 0, zt], 0.212, 0.005, 'y', { bogen: 180, seg: 18, rad: 4, s: [1, 1.18] });
      K.dreh(
        'emailleschwarz',
        [0, 0, zt - 0.27],
        [
          [0, 0],
          [0.09, 0.004],
          [0.16, 0.04],
          [0.203, 0.11],
          [0.206, 0.17],
          [0.185, 0.235],
          [0.19, 0.262],
          [0.207, 0.272],
          [0.207, 0.28],
          [0.186, 0.272],
          [0.178, 0.236],
          [0.198, 0.17],
          [0.19, 0.2],
        ],
        { seg: 22 }
      );
      K.dreh(
        'russ',
        [0, 0, zt - 0.272],
        [
          [0, 0],
          [0.092, 0.003],
          [0.163, 0.038],
          [0.196, 0.09],
        ],
        { seg: 22 }
      );
      for (const s of [-1, 1]) K.ring('schmiede', [s * 0.212, 0, zt - 0.012], 0.017, 0.005, 'x', { seg: 10, rad: 4 });
      K.scheibe('suppe', [0, 0, zt - 0.055], 0.188, 'z', { seg: 20 });
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4,
          q = 0.03 + 0.14 * Math.sqrt(k / 9);
        K.kugel(['tomate', 'zitrone', 'bohne'][k % 3], [Math.cos(a) * q, Math.sin(a) * q, zt - 0.056], 0.013, {
          s: [1.3, 1, 0.5],
          seg: [6, 4],
        });
      }
      K.rund('ruehrholz', [0.05, 0.06, zt - 0.1], [0.19, 0.17, zt + 0.17], 0.009, { w2: 0.007, seg: 7 });
      // the fire place: field stones, sooty towards the fire, ash, a few logs
      const m = 11;
      for (let k = 0; k < m; k++) {
        const a = ((k + R.r(-0.2, 0.2)) / m) * TAU,
          q = R.r(0.38, 0.42),
          w = R.r(0.19, 0.25);
        H.brocken(
          K,
          'stein_a',
          [
            Math.cos(a) * q - w / 2,
            Math.cos(a) * q + w / 2,
            Math.sin(a) * q - 0.075,
            Math.sin(a) * q + 0.08,
            -0.004,
            R.r(0.11, 0.16),
          ],
          R,
          {
            f: 0.26,
            fase: 0.26,
            kipp: [['z', (a * 180) / Math.PI + 90 + R.r(-14, 14), [Math.cos(a) * q, Math.sin(a) * q, 0]]],
          }
        );
      }
      K.kugel('asche', [0, 0, 0.018], 0.32, { s: [1, 1, 0.055], seg: [16, 5] });
      glut(K, [0, 0, 0.045], 0.15, 13, R);
      kegel(K, [0, 0, 0.03], 0.23, 0.2, 5, R, { dick: 0.045 });
      K.lohe([0, 0, 0.06], 0.17, 0.36, { n: 3 });
      K.hof([0, 0, 0.2], 1.5);
      K.lache(0, 0, 2.6, { rot: true });
    },
    // dry-stacked quarry stones: two cheeks and a back round the fire, a worktop beside it over the wood store
    steingrill: (K, par, { zufall }) => {
      const R = zufall(88),
        S = ['stein_a', 'stein_a', 'stein_b'],
        yh = -0.38,
        yv = 0.36;
      // a pillar x0 … x1: courses of two or three stones along its depth
      const pfeiler = (x0, x1, zo) => {
        K.box('fuge', x0 + 0.03, x1 - 0.03, yh + 0.03, yv - 0.04, 0, zo - 0.05);
        let z = 0,
          k = 0;
        while (z < zo - 0.02) {
          let h = Math.min(zo - z, R.r(0.125, 0.18));
          if (zo - z - h < 0.07) h = zo - z;
          let y = yh;
          while (y < yv - 0.01) {
            let d = R.r(0.3, 0.46);
            if (yv - y - d < 0.17) d = yv - y;
            H.brocken(
              K,
              S[Math.floor(R() * S.length)],
              [x0 + R.r(-0.012, 0.012), x1 + R.r(-0.012, 0.012), y + 0.003, y + d - 0.004, z + 0.002, z + h - 0.003],
              R,
              { f: 0.13, eben: true }
            );
            y += d;
          }
          z += h;
          k++;
        }
      };
      pfeiler(-0.94, -0.7, 0.8);
      pfeiler(0.0, 0.24, 0.8);
      pfeiler(0.72, 0.95, 0.8);
      // the back of both bays, higher behind the fire
      H.mauer(K, S, -0.7, 0.0, yh, yh + 0.14, 0, 0.8, R, { h0: 0.17, h1: 0.24, w0: 0.26, w1: 0.44, einfach: true });
      H.mauer(K, S, 0.24, 0.72, yh, yh + 0.15, 0, 0.8, R, { h0: 0.17, h1: 0.24, w0: 0.24, w1: 0.34, einfach: true });
      K.box('fuge', -0.7, 0.72, yh + 0.03, yh + 0.1, 0, 0.8);
      H.mauer(K, S, 0.03, 0.93, yh, yh + 0.17, 0.8, 1.2, R, { h0: 0.12, h1: 0.16, w0: 0.22, w1: 0.36 });
      K.box('fuge', 0.07, 0.89, yh + 0.03, yh + 0.13, 0.8, 1.17);
      // the worktop: two slabs, one a little proud
      H.brocken(K, 'stein_b', [-0.97, -0.3, yh - 0.01, yv + 0.03, 0.8, 0.862], R, { f: 0.25, fase: 0.2, eben: true });
      H.brocken(K, 'stein_b', [-0.295, 0.2, yh - 0.005, yv + 0.022, 0.8, 0.858], R, { f: 0.25, fase: 0.2, eben: true });
      // the hearth slab, embers, the grate on two irons
      H.brocken(K, 'stein_b', [0.23, 0.73, yh + 0.14, yv - 0.02, 0.5, 0.57], R, { f: 0.3, eben: true });
      K.kugel('asche', [0.48, 0.05, 0.568], 0.2, { s: [1, 0.9, 0.09], seg: [14, 5] });
      glut(K, [0.48, 0.05, 0.595], 0.15, 14, R);
      for (const y of [-0.14, 0.24]) K.rund('schmiede', [0.2, y, 0.79], [0.76, y, 0.79], 0.007, { seg: 5 });
      for (let i = 0; i < 13; i++)
        K.rund('stahl', [0.26 + i * 0.0365, -0.2, 0.8], [0.26 + i * 0.0365, 0.33, 0.8], 0.0035, { seg: 4 });
      K.rohr(
        'stahl',
        [
          [0.38, 0.33, 0.8],
          [0.385, 0.42, 0.803],
          [0.48, 0.44, 0.805],
          [0.575, 0.42, 0.803],
          [0.58, 0.33, 0.8],
        ],
        0.0045,
        { seg: 16, rad: 5 }
      );
      // supper: three sausages; tongs on the worktop, a bowl
      for (let i = 0; i < 3; i++)
        K.rohr(
          'wurst',
          [
            [0.36 + i * 0.055, 0.0, 0.813],
            [0.366 + i * 0.055, 0.07, 0.817],
            [0.358 + i * 0.055, 0.14, 0.813],
          ],
          0.0125,
          { seg: 6, rad: 6 }
        );
      K.rohr(
        'stahl',
        [
          [-0.3, 0.16, 0.872],
          [-0.1, 0.2, 0.876],
          [0.02, 0.19, 0.874],
        ],
        0.0045,
        { seg: 10, rad: 4 }
      );
      K.rohr(
        'stahl',
        [
          [-0.3, 0.16, 0.872],
          [-0.11, 0.17, 0.876],
          [0.015, 0.165, 0.874],
        ],
        0.0045,
        { seg: 10, rad: 4 }
      );
      K.dreh(
        'porzellan',
        [-0.55, -0.02, 0.862],
        [
          [0, 0],
          [0.05, 0],
          [0.11, 0.05],
          [0.115, 0.055],
          [0.108, 0.055],
          [0.05, 0.008],
          [0, 0.008],
        ],
        { seg: 20 }
      );
      for (let i = 0; i < 5; i++)
        K.kugel('tomate', [-0.55 + Math.cos(i * 1.3) * 0.045, -0.02 + Math.sin(i * 1.3) * 0.045, 0.892], 0.027, {
          s: [1, 1, 0.88],
          seg: [8, 6],
        });
      // the wood below the worktop
      const L = [
        // (v25-sinn: each row lies in the one below)
        [0.066, [-0.62, -0.5, -0.38, -0.26, -0.14]],
        [0.155, [-0.56, -0.44, -0.32, -0.2]],
        [0.244, [-0.5, -0.38, -0.26]],
      ];
      for (const [z, xs] of L)
        for (const x of xs)
          H.scheit(K, [x + R.r(-0.02, 0.02), 0.09, z], [R.r(-0.06, 0.06), 1, 0], R.r(0.062, 0.078), R.r(0.4, 0.46), R);
      K.lohe([0.48, 0.05, 0.59], 0.17, 0.17, { n: 3 });
      K.hof([0.48, 0.08, 0.68], 1.1);
      K.lache(0.48, 0.9, 1.7, { rot: true });
    },
    // the plinth of field stones with an arch for the wood, a slab, the clay dome smoothed by hand, bricks round its mouth, a clay flue
    pizzaofen: (K, par, { zufall }) => {
      const R = zufall(64),
        S = ['stein_a'],
        hw = 0.62,
        zp = 0.82,
        bogen = (x, z) => Math.abs(x) > 0.27 || z > 0.34 + Math.sqrt(Math.max(0, 0.0729 - x * x)) + 0.02;
      // front with its arch, both sides; the back is one plain wall of stones
      H.mauer(K, S, -hw, hw, 0.34, 0.54, 0, zp, R, {
        h0: 0.12,
        h1: 0.17,
        w0: 0.19,
        w1: 0.31,
        frei: (x, z) => bogen(x, z),
      });
      for (const s of [-1, 1]) {
        let z = 0;
        while (z < zp - 0.02) {
          let h = Math.min(zp - z, R.r(0.16, 0.22));
          if (zp - z - h < 0.08) h = zp - z;
          let y = -0.54;
          while (y < 0.33) {
            let d = R.r(0.3, 0.46);
            if (0.34 - y - d < 0.18) d = 0.34 - y;
            const x0 = s > 0 ? hw - 0.16 : -hw + R.r(0, 0.014),
              x1 = s > 0 ? hw - R.r(0, 0.014) : -hw + 0.16;
            H.brocken(
              K,
              S[Math.floor(R() * S.length)],
              [x0, x1, y + 0.003, y + d - 0.004, z + 0.003, z + h - 0.004],
              R,
              { f: 0.14, eben: true }
            );
            y += d;
          }
          z += h;
        }
      }
      H.mauer(K, S, -hw + 0.16, hw - 0.16, -0.54, -0.4, 0, zp, R, {
        h0: 0.2,
        h1: 0.28,
        w0: 0.3,
        w1: 0.46,
        einfach: true,
      });
      for (const s of [-1, 1])
        K.box('fuge', s > 0 ? hw - 0.13 : -hw + 0.03, s > 0 ? hw - 0.03 : -hw + 0.13, -0.5, 0.5, 0, zp);
      // the arch over the wood: bricks on edge
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.055 + (i / 8) * 0.89),
          x = Math.cos(a) * 0.305,
          z = 0.34 + Math.sin(a) * 0.305;
        K.box(i % 3 ? 'ziegel' : 'ziegelhell', x - 0.034, x + 0.034, 0.4, 0.548, z - 0.045, z + 0.045, {
          r: 0.006,
          kipp: [['y', 90 - (a * 180) / Math.PI, [x, 0, z]]],
        });
      }
      H.brocken(K, 'stein_a', [-0.66, 0.66, -0.58, 0.63, zp, zp + 0.075], R, { f: 0.22, fase: 0.22, eben: true });
      const z0 = zp + 0.075;
      // the dome: not quite round, a mouth cut into its front
      const r0 = 0.53,
        hd = 0.52,
        cy = -0.04,
        kup = (a, t) => {
          const e = t * (Math.PI / 2),
            w = 1 + 0.018 * Math.sin(a * 3 + 1) + 0.014 * Math.sin(a * 5 + e * 4),
            r = Math.cos(e) ** 0.86 * r0 * w;
          return [Math.cos(a) * r, cy + Math.sin(a) * r, z0 + Math.sin(e) ** 0.94 * hd * (1 + 0.01 * Math.sin(a * 4))];
        };
      const offen = j => (j < 0.2 ? 0.46 : j < 0.3 ? 0.4 : 0); // half the angle of the mouth: open below, closed above the arch
      H.flaeche(K, 'lehmputz', 22, 9, (i, j) => kup(Math.PI / 2 + offen(j) + (TAU - 2 * offen(j)) * i, j), {
        uv: [3.2, 0.9],
      });
      // the porch of bricks before the mouth, dark inside, the fire behind
      const nb = 11;
      for (let i = 0; i < nb; i++) {
        const a = Math.PI * (i / (nb - 1)),
          x = Math.cos(a) * 0.255,
          z = z0 + 0.03 + Math.sin(a) * 0.24;
        K.box(
          i % 4 === 1 ? 'ziegelhell' : 'ziegel',
          x - 0.036,
          x + 0.036,
          0.29,
          0.52 + R.r(-0.006, 0.006),
          z - 0.04,
          z + 0.04,
          { r: 0.007, kipp: [['y', 90 - (a * 180) / Math.PI, [x, 0, z]]] }
        );
      }
      H.flaeche(
        K,
        'russ',
        10,
        1,
        (i, j) => {
          const a = Math.PI * i;
          return [Math.cos(a) * 0.235, 0.52 - j * 0.42, z0 + 0.01 + Math.sin(a) * 0.235];
        },
        { um: false }
      );
      K.platte(
        'ziegel',
        [
          [-0.25, 0.5],
          [0.25, 0.5],
          [0.25, -0.2],
          [-0.25, -0.2],
        ],
        z0,
        z0 + 0.012
      );
      K.netz(
        'russ',
        [-0.24, 0.06, z0, 0.24, 0.06, z0, 0.24, 0.06, z0 + 0.25, -0.24, 0.06, z0 + 0.25],
        [0, 2, 1, 0, 3, 2],
        { flach: true }
      );
      glut(K, [-0.06, 0.18, z0 + 0.03], 0.11, 10, R);
      H.scheit(K, [-0.07, 0.17, z0 + 0.06], [1, 0.3, 0.05], 0.038, 0.26, R);
      H.scheit(K, [-0.03, 0.2, z0 + 0.1], [0.4, 1, 0.08], 0.034, 0.24, R);
      // the flue of clay pipe over the mouth, with a rain cap
      K.dreh(
        'ton',
        [0, 0.2, z0 + 0.36],
        [
          [0.085, 0],
          [0.08, 0.06],
          [0.074, 0.08],
          [0.074, 0.42],
          [0.088, 0.425],
          [0.088, 0.47],
          [0.074, 0.47],
          [0.066, 0.42],
        ],
        { seg: 16 }
      );
      for (const a of [40, 160, 280])
        K.box(
          'ton',
          0.075 * Math.cos(H.rad(a)) - 0.012,
          0.075 * Math.cos(H.rad(a)) + 0.012,
          0.2 + 0.075 * Math.sin(H.rad(a)) - 0.012,
          0.2 + 0.075 * Math.sin(H.rad(a)) + 0.012,
          z0 + 0.82,
          z0 + 0.89
        );
      K.dreh(
        'ton',
        [0, 0.2, z0 + 0.885],
        [
          [0, 0],
          [0.114, 0],
          [0.112, 0.008],
          [0.05, 0.045],
          [0, 0.055],
        ],
        { seg: 14 }
      );
      // the peel leans on the right side, wood lies in the arch
      const pf = [0.7, 0.42, 0],
        pt = [0.66, 0.3, 1.42];
      K.rund('ruehrholz', pf, pt, 0.013, { seg: 7 });
      K.box('ruehrholz', pt[0] - 0.01, pt[0] + 0.006, pt[1] - 0.15, pt[1] + 0.13, 1.4, 1.72, {
        r: 0.007,
        weich: true,
        kipp: [['x', 5, pt]],
      });
      for (const [x, z] of [
        // (v25-sinn: each row lies in the one below)
        [-0.135, 0.066],
        [0.0, 0.066],
        [0.135, 0.066],
        [-0.068, 0.158],
        [0.068, 0.158],
        [0, 0.2],
      ])
        H.scheit(K, [x, 0.24, z], [R.r(-0.05, 0.05), 1, 0], R.r(0.065, 0.08), R.r(0.42, 0.5), R);
      K.lohe([-0.06, 0.16, z0 + 0.05], 0.12, 0.17, { n: 3, rauch: false });
      K.hof([0, 0.5, z0 + 0.12], 0.9);
      K.lache(0, 1.15, 1.5, { rot: true });
    },
  },
};
