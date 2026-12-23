// ===================== natur-innen: the bungalow's roof from inside (BDACH) =====================
// Falko, 23.12.2026: „der Bungalow ist fälschlicherweise von innen mit einer flachen Decke versehen, obwohl es ein dreieckiges Dach ist und innen Schrägen
// haben müsste“. The room is open up to the ridge now, with the same timber one sees under the porch outside (garden/bungalow.js, natur-haus1): the ridge
// purlin runs through from gable to gable, the rafters stand where their tails show under the eaves, boards lie on them along the ridge. What the span of
// 5 m needs and the eye wants: three pairs of ties (Zangen) at 2,44 m with a short post each that carries the purlin, bolted; one walks upright below them.
// The gables are plastered up to the boards, a plate carries the rafters along the walls. The annex keeps its flat ceiling: its roof is flat.
// Rafters and ties wear the wood of the chosen style (garden/stil_bauten.js), the boards the colour of its ceiling, as the flat one did.
//   BDACH.HOLZ                 the timber's material
//   BDACH.bauen(K) → { hoehe(y), z: the purlin's underside }      K: what garden/bungalow.js knows of its roof
import * as THREE from 'three';
import { dimIndoor, plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { beam, tagPh } from '../core/geo.js';
import { gB, lwalk, slopeSlab } from './site_base.js';
import { KM, put, twin } from './garten_kit.js';
import { HAUS1 } from './details_haus1.js';
import { HI } from './details_haus1_innen.js';
export const BDACH = (() => {
  // (what light reaches it from below comes back from floor and walls, not from the brown earth outside: garden/garten_kit.js KM.ceil)
  const HOLZ = dimIndoor(twin(MAT.larch, { color: 0xe4c49a }), 0.9, 0.85);
  const { nah, merke, stab } = HAUS1;
  const { sin, PI } = Math;
  // a flat piece standing across x: outline P [[y, z] …] (counter-clockwise seen from +x), d thick from x on; the wood's grain along y
  function scheibe(g, x, d, P, m) {
    const n = P.length,
      pos = [],
      uv = [],
      nor = [],
      ecke = (q, xx, N) => {
        pos.push(xx, q[1], -q[0]);
        nor.push(...N);
        uv.push(q[1], q[0]);
      };
    for (const [xx, s] of [
      [x + d, 1],
      [x, -1],
    ])
      for (let i = 1; i + 1 < n; i++) {
        const T = s > 0 ? [P[0], P[i], P[i + 1]] : [P[0], P[i + 1], P[i]];
        for (const q of T) ecke(q, xx, [s, 0, 0]);
      }
    for (let i = 0; i < n; i++) {
      const a = P[i],
        b = P[(i + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        // outwards: to the right of the way round
        N = [0, -(b[0] - a[0]) / l, -(b[1] - a[1]) / l];
      for (const [q, xx] of [
        [a, x],
        [b, x],
        [b, x + d],
        [a, x],
        [b, x + d],
        [a, x + d],
      ])
        ecke(q, xx, N);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const me = new THREE.Mesh(geo, m);
    me.castShadow = false;
    me.receiveShadow = true;
    g.add(me);
    return tagPh(me);
  }
  function bauen({ g, r, hx, hy, T, L, zw, pitch, AX1 }) {
    const o = { cast: false },
      LOT = Math.hypot(1, pitch),
      ZR = y => zw + (hy - Math.abs(y)) * pitch, // the roof's plane, as in garden/bungalow.js
      BR = 0.02, // boards, rafters: the sizes of the porch
      SW = 0.06,
      SH = 0.1,
      us = BR * LOT,
      xi0 = -hx + T,
      xi1 = hx - T,
      yi = hy - T;
    // ---- boards along the ridge ----
    for (const s of [-1, 1])
      slopeSlab(
        g,
        0,
        (s * (hy - 0.02)) / 2,
        ZR((hy - 0.02) / 2) - (BR / 2) * LOT,
        2 * hx - 0.04,
        hy - 0.02,
        BR,
        -s * (hy - 0.02) * pitch,
        KM.ceil,
        o
      );
    // ---- rafters: in line with their tails outside; one along each gable ----
    const X = [xi1 - 0.03];
    for (let x = hx - 0.12 - 0.62; x > xi0 + 0.3; x -= 0.62) X.push(x);
    X.push(xi0 + 0.03);
    const zs = y => ZR(y) - us - (SH / 2) * LOT;
    for (const x of X)
      for (const s of [-1, 1])
        beam([x, s * (hy - 0.05), zs(hy - 0.05)], [x, s * 0.005, zs(0.005)], SW, SH, HOLZ, {
          parent: g,
          cast: false,
          bevel: 0.006,
          v0: x * 1.7,
        });
    // ---- the ridge purlin, the plate along the walls ----
    const zf = ZR(0) - us - SH * LOT + 0.004,
      zu = zf - 0.16;
    gB(g, -hx + 0.02, hx - 0.02, -0.05, 0.05, zu, zf, HOLZ, { grain: 'x', bevel: 0.01, cast: false });
    const zp = ZR(yi) - us - SH * LOT + 0.006;
    gB(g, xi0, xi1, yi - 0.026, yi + 0.006, zp - 0.1, zp, HOLZ, { grain: 'x', bevel: 0.006, cast: false });
    gB(g, AX1 - T, xi1, -yi - 0.006, -yi + 0.026, zp - 0.1, zp, HOLZ, { grain: 'x', bevel: 0.006, cast: false });
    // ---- three pairs of ties with a post under the purlin ----
    const z0 = 2.44,
      z1 = 2.56,
      Y = z => hy - (z + us - zw) / pitch - 0.012; // … up to the boards
    const Z = [X[2], X[4], X[6]].filter(x => x !== undefined);
    const D = 0.034;
    for (const x of Z) {
      const P = [
        [-Y(z0), z0],
        [Y(z0), z0],
        [Y(z1), z1],
        [-Y(z1), z1],
      ];
      scheibe(g, x + SW / 2, D, P, HOLZ);
      scheibe(g, x - SW / 2 - D, D, P, HOLZ);
      gB(g, x - SW / 2, x + SW / 2, -0.045, 0.045, z0 - 0.03, zu + 0.002, HOLZ, {
        grain: 'z',
        bevel: 0.005,
        cast: false,
      });
    }
    // bolts with their washers
    const EISEN = plain({ color: 0x4a4744, roughness: 0.55, metalness: 0.5 });
    nah(
      g,
      0.12,
      G => {
        for (const x of Z)
          for (const s of [-1, 1]) {
            const xa = x + s * (SW / 2 + D);
            for (const [y, z] of [
              [Y(z1) - 0.03, z0 + 0.052],
              [-Y(z1) + 0.03, z0 + 0.052],
              [0, z0 + 0.034],
              [0, z0 + 0.088],
            ]) {
              put(G, new THREE.CylinderGeometry(0.017, 0.017, 0.003, 12), EISEN, xa + s * 0.0015, y, z, {
                rz: PI / 2,
                cast: false,
              });
              put(G, new THREE.CylinderGeometry(0.0095, 0.0095, 0.009, 6), EISEN, xa + s * 0.0075, y, z, {
                rz: PI / 2,
                cast: false,
              });
            }
          }
      },
      { cast: false }
    );
    // ---- the gables, plastered up to the boards ----
    const G5 = s => [
      [-hy + 0.02, zw - 0.002],
      [yi, zw - 0.002],
      [yi, ZR(yi)],
      [0, ZR(0)],
      [-hy + 0.02, ZR(hy - 0.02)],
    ];
    scheibe(g, xi1, L, G5(1), KM.wall);
    scheibe(g, xi0 - L, L, G5(-1), KM.wall);
    // ---- the stove's pipe: a sheet under the boards and a collar ----
    {
      const x = 0.1,
        y = 2.05,
        w = 0.33;
      slopeSlab(g, x + 0.09, y, ZR(y) - us - 0.003, w, 0.36, 0.003, -0.36 * pitch, MAT.zinc, o);
      put(g, new THREE.CylinderGeometry(0.064, 0.1, 0.05, 18, 1, true), MAT.zinc, x, y, ZR(y) - us - 0.03, {
        rx: PI,
        cast: false,
      });
    }
    ablage(g, Z, z1);
    trocken(g, Z[1] - SW / 2 - D, z0);
    behang(g, xi0, 0, 2.9, 1.02, 0.62);
    // ---- the shoulder camera stays below the slopes and the ties (surfaces nobody reaches) ----
    for (const [a, b] of [
      [0, 0.5],
      [0.5, 1.05],
      [1.05, 1.6],
      [1.6, 2.05],
      [2.05, yi],
    ])
      for (const s of [-1, 1])
        lwalk(r, xi0, xi1, s > 0 ? a : -(b === yi ? hy : b), s > 0 ? b : -a, ZR(b) - us - SH * LOT);
    merke('bungalow', 'dachstuhl', 'Offenes Dach: Firstpfette, Sparren, Bretter, drei Zangen mit Firststiel');
    return { hoehe: y => ZR(y) - us, z: zu, Z, z1 };
  }
  // what one lays on the ties because there is no attic: two loose boards, on them a suitcase, a rolled mat and a basket; the fishing rods
  function ablage(g, Z, z) {
    const LEDER = plain({ color: 0x7c5636, roughness: 0.62 }),
      RIEMEN = plain({ color: 0x4c3524, roughness: 0.7 }),
      BAMBUS = plain({ color: 0xb89a5c, roughness: 0.55 }),
      KORK = plain({ color: 0xa97f55, roughness: 0.95 }),
      MATTE = plain({ color: 0xc7ab6c, roughness: 0.95 }),
      WOLLE = plain({ color: 0x6d7f74, roughness: 1 });
    const [a, b] = [Z[1], Z[0]], // between the middle tie and the one towards the front door
      xm = (a + b) / 2,
      Lb = b - a + 0.26;
    for (const y of [0.42, 0.62])
      gB(g, xm - Lb / 2, xm + Lb / 2, y - 0.09, y + 0.09, z, z + 0.022, HOLZ, {
        grain: 'x',
        bevel: 0.004,
        cast: false,
      });
    const zt = z + 0.022;
    nah(
      g,
      0.5,
      G => {
        // the old suitcase: rounded edges, a darker seam round the middle, two straps, corners, a handle
        const kx = xm + 0.18,
          ky = 0.52;
        gB(G, kx - 0.27, kx + 0.27, ky - 0.17, ky + 0.17, zt, zt + 0.16, LEDER, { bevel: 0.028, cast: false });
        gB(G, kx - 0.272, kx + 0.272, ky - 0.172, ky + 0.172, zt + 0.093, zt + 0.1, RIEMEN, { cast: false });
        for (const dx of [-0.14, 0.14])
          gB(G, kx + dx - 0.014, kx + dx + 0.014, ky - 0.174, ky + 0.174, zt - 0.001, zt + 0.1625, RIEMEN, {
            bevel: 0.003,
            cast: false,
          });
        for (const sx of [-1, 1])
          for (const sz of [0, 1])
            gB(
              G,
              kx + sx * 0.25 - 0.024,
              kx + sx * 0.25 + 0.024,
              ky - 0.1735,
              ky - 0.13,
              zt + sz * 0.118,
              zt + sz * 0.118 + 0.042,
              RIEMEN,
              { bevel: 0.012, cast: false }
            );
        put(G, new THREE.TorusGeometry(0.045, 0.0075, 6, 14, PI), RIEMEN, kx, ky - 0.176, zt + 0.078, {
          rx: -PI / 2 + 0.35,
          cast: false,
        });
        // the straw mat, rolled up and tied
        const mx = xm - 0.33,
          my = 0.5;
        put(G, new THREE.CylinderGeometry(0.066, 0.066, 0.5, 20, 1), MATTE, mx, my, zt + 0.066, {
          rx: PI / 2,
          cast: false,
        });
        for (const s of [-1, 1]) {
          for (let k = 0; k < 3; k++)
            put(
              G,
              new THREE.TorusGeometry(0.014 + k * 0.018, 0.0035, 4, 18),
              KM.straw,
              mx,
              my + s * 0.2505,
              zt + 0.066,
              { cast: false }
            );
          put(G, new THREE.TorusGeometry(0.0675, 0.004, 5, 20), KM.twine, mx, my + s * 0.15, zt + 0.066, {
            cast: false,
          });
        }
        // a wool blanket, folded, on the suitcase
        for (let k = 0; k < 3; k++)
          gB(
            G,
            kx - 0.19 + k * 0.006,
            kx + 0.17 - k * 0.004,
            ky - 0.13 + k * 0.004,
            ky + 0.13,
            zt + 0.162 + k * 0.021,
            zt + 0.183 + k * 0.021,
            WOLLE,
            { bevel: 0.009, cast: false }
          );
      },
      { cast: false }
    );
    // two rods of split bamboo with their cork grips on the other side, their tips over the last tie
    nah(
      g,
      0.6,
      G => {
        for (const [y, k] of [
          [-0.44, 1],
          [-0.52, 0.93],
        ]) {
          const x0 = b + 0.16,
            x1 = Z[2] !== undefined ? Z[2] - 0.12 : a - 0.3,
            n = 7;
          for (let i = 0; i < n; i++) {
            const u = i / n,
              w = (i + 1) / n,
              px = x0 + (x1 - x0) * u * k,
              qx = x0 + (x1 - x0) * w * k,
              r0 = 0.0085 - 0.0055 * u;
            const m = put(
              G,
              new THREE.CylinderGeometry(r0 - 0.0008, r0, Math.abs(qx - px), 7),
              BAMBUS,
              (px + qx) / 2,
              y + 0.02 * sin(u * 2),
              z + r0,
              { rz: PI / 2, cast: false }
            );
            m.userData.stange = true;
            put(
              G,
              new THREE.CylinderGeometry(r0 + 0.0014, r0 + 0.0014, 0.008, 7),
              RIEMEN,
              qx,
              y + 0.02 * sin(w * 2),
              z + r0,
              {
                rz: PI / 2,
                cast: false,
              }
            );
          }
          put(G, new THREE.CylinderGeometry(0.0135, 0.0135, 0.22, 10), KORK, x0 + 0.1, y, z + 0.0135, {
            rz: PI / 2,
            cast: false,
          });
        }
      },
      { cast: false }
    );
    merke('bungalow', 'ablage', 'Koffer, Decke, Strohmatte und Angelruten auf den Zangen');
  }
  // flowers from the summer, tied in bunches and hung head down from the tie over the dining table (x: the tie's side, z: its lower edge)
  function trocken(g, x, z) {
    nah(
      g,
      0.14,
      G => {
        for (const [y, l, n, seed, arten] of [
          [-1.62, 0.045, 13, 5, ['korn', 'margerite', 'korn', 'ringel']],
          [-1.4, 0.075, 15, 12, ['cosmea', 'margerite', 'cosmea', 'mohn']],
          [-1.17, 0.05, 13, 31, ['ringel', 'margerite', 'mohn', 'ringel']],
        ]) {
          const q = new THREE.Group();
          // head down
          q.position.set(x - 0.055, z - l - 0.075, -y);
          q.rotation.set(PI, seed, 0.04);
          HI.strauss(q, 0.24, 0.016, 0.062, n, seed, arten);
          G.add(q);
          // the string round the stems and up over a nail in the tie
          put(G, new THREE.TorusGeometry(0.0125, 0.0028, 5, 12), KM.twine, x - 0.055, y, z - l - 0.045, {
            rx: PI / 2,
            cast: false,
          });
          stab(G, [x - 0.055, y, z - l - 0.045], [x - 0.012, y, z + 0.03], 0.0015, KM.twine, 4, 0.0015, {
            cast: false,
          });
          stab(G, [x - 0.014, y, z + 0.028], [x + 0.004, y, z + 0.028], 0.0022, MAT.blacksteel, 5, 0.0022, {
            cast: false,
          });
        }
      },
      { cast: false }
    );
    merke('bungalow', 'trockenblumen', 'Sommerblumen, kopfüber zum Trocknen am Balken über dem Tisch');
  }
  // a woven hanging on the plaster of the back gable, what one sees first on coming in: the cloth of the runner on the floor (the style paints both), on a
  // turned rod from two nails, its fringe below. Its middle at y, the rod at z, w wide, h long
  function behang(g, x, y, z, w, h) {
    const n = 14,
      m = 6,
      pos = [],
      uv = [],
      ix = [];
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          v = j / m,
          // it hangs in soft folds, the lower corners a little forward
          d = 0.019 + 0.005 * sin(u * 9 + 0.7) * v + 0.009 * v * v * Math.abs(2 * u - 1) ** 3;
        pos.push(x + d, z - 0.012 - v * h, -(y - w / 2 + u * w));
        uv.push(v * h, u * w);
        if (i < n && j < m) {
          const a = j * (n + 1) + i;
          ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
        }
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    // (the side that faces the room)
    const a = new THREE.Vector3(...pos.slice(0, 3)),
      b = new THREE.Vector3(...pos.slice(3 * (n + 1), 3 * (n + 1) + 3)).sub(a),
      c = new THREE.Vector3(...pos.slice(3, 6)).sub(a);
    if (b.cross(c).x < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    geo.setIndex(ix);
    geo.computeVertexNormals();
    const me = new THREE.Mesh(geo, KM.rag);
    me.castShadow = false;
    me.receiveShadow = true;
    g.add(me);
    tagPh(me);
    nah(
      g,
      0.4,
      G => {
        HI.anWand(G, 'y', x, 1, y - w / 2, y + w / 2, z - h, z, 0.05, 2);
        put(G, new THREE.CylinderGeometry(0.011, 0.011, w + 0.12, 12), MAT.oak, x + 0.022, y, z, {
          rx: PI / 2,
          cast: false,
        });
        for (const s of [-1, 1]) {
          put(G, new THREE.SphereGeometry(0.019, 12, 9), MAT.oak, x + 0.022, y + s * (w / 2 + 0.066), z, {
            cast: false,
          });
          stab(
            G,
            [x, y + s * w * 0.36, z + 0.014],
            [x + 0.036, y + s * w * 0.36, z + 0.02],
            0.0026,
            MAT.blacksteel,
            6,
            0.0026,
            {
              cast: false,
            }
          );
        }
        // the warp's ends, knotted in little bundles
        for (let i = 0; i < 24; i++) {
          const q = y - w / 2 + ((i + 0.5) * w) / 24,
            v = 0.034 + 0.009 * sin(i * 2.7);
          stab(
            G,
            [x + 0.022, q, z - 0.012 - h],
            [x + 0.021, q + 0.006 * sin(i * 1.9), z - 0.012 - h - v],
            0.0032,
            KM.twine,
            4,
            0.0052,
            {
              cast: false,
            }
          );
        }
      },
      { cast: false }
    );
    merke('bungalow', 'behang', 'Gewebter Wandbehang im hinteren Giebel');
  }
  return { HOLZ, bauen, scheibe };
})();
