// ===================== natur-haus1: greenhouse and washhouse of today with everything that belongs in them (WERKEL) =====================
// Falko, 22./23.12.2026: „wirklich schöne kleine Details, sowohl in den Gebäuden als auch um die Gebäude herum“, „prüfe auch, was physisch Sinn macht“.
// The greenhouse: beds of boards with earth in them, tomatoes led up strings with their trusses, cucumbers with lobed leaves, salad and marigolds
// under them, the potting shelf with stacked clay pots, seed bags, twine and labels; green film and drops on the panes, weeds in the joints.
// The washhouse: a real toilet, a basin one can wash in, a mirror, towels, a shelf in use, a lantern; outside the rain barrel under
// the gutter of the low eave, a stack of wood, ivy, a mat. Called by garden/greenhouse.js and garden/washhouse.js with their measures.
import * as THREE from 'three';
import { V } from '../core/head.js';
import { MAT } from '../core/mats.js';
import { beam } from '../core/geo.js';
import { gB, MATS } from './site_base.js';
import { KM, leaf, pot, put, rng, soft, twin, wateringCan } from './garten_kit.js';
import { HAUS1 } from './details_haus1.js';
import { HD } from './details_haus1_dinge.js';
import { HS } from './details_haus1_stoff.js';
import { HI } from './details_haus1_innen.js';
import { FENSTERLICHT } from './details_haus1_licht.js';
export const WERKEL = (() => {
  const { F, nah, hier, lathe, draht, zyl, kugel, stab, spur, merke } = HAUS1,
    N = { cast: false },
    D = (c, r = 0.85, m = 0) => F(c, r, m, true);
  // ---------------- leaves with lobes ----------------
  // a lobed leaf lying in its own plane, its stalk's end at 0, 0, its tip at 0, 1 (cucumber, ivy); slightly folded along the middle
  const lappen = (P, falz = 0.12) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    for (const [x, y] of P) s.lineTo(x, y);
    for (const [x, y] of [...P].reverse()) s.lineTo(-x, y);
    s.closePath();
    const g = new THREE.ShapeGeometry(s, 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * falz * (1 + p.getY(i)));
    g.computeVertexNormals();
    return g;
  };
  // a cucumber's leaf: five shallow lobes round its stalk's end, bulging between the veins, the toothed rim hanging in waves
  const GURKE = (() => {
      const A = [0, 0.2, 0.52, 0.85, 1.1, 1.36, 1.7, 1.98, 2.2, 2.55, 2.86, Math.PI],
        B = [1, 0.84, 0.63, 0.72, 0.8, 0.65, 0.57, 0.64, 0.68, 0.5, 0.33, 0.12],
        n = 44,
        p = [0, 0, 0],
        uv = [0.5, 0.75 / 1.8],
        ix = [];
      for (const q of [0.52, 1])
        for (let i = 0; i < n; i++) {
          const w = ((i + 0.5) / n) * 2 * Math.PI - Math.PI,
            a = Math.abs(w),
            k = Math.max(
              1,
              A.findIndex(v => v >= a)
            ),
            t = (a - A[k - 1]) / (A[k] - A[k - 1]),
            r = (B[k - 1] + (B[k] - B[k - 1]) * t) * (q === 1 ? 1 + (i % 2 ? 0.025 : -0.025) : q),
            ader = Math.min(...[0, 1.1, 2.15].map(v => Math.abs(a - v))),
            x = Math.sin(w) * r,
            y = Math.cos(w) * r;
          p.push(x, y, q === 1 ? -0.13 * r + 0.045 * Math.sin(w * 9 + 1) : 0.055 * Math.min(1, ader / 0.4) + 0.02);
          uv.push(0.5 + x / 1.8, (y + 0.75) / 1.8);
        }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          [a, b, c, d] = [1 + i, 1 + j, 1 + n + i, 1 + n + j];
        ix.push(0, b, a, a, b, d, a, d, c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      return HI.aufDruck(g, 'gblatt');
    })(),
    EFEU = lappen([
      [0.24, -0.08],
      [0.56, 0.12],
      [0.3, 0.38],
      [0.26, 0.6],
      [0, 1],
    ]),
    // a small star for calyx and blossoms: five points
    STERN = (() => {
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2,
          r = i % 2 ? 0.32 : 1;
        s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
      }
      s.closePath();
      const g = new THREE.ShapeGeometry(s, 1),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.hypot(p.getX(i), p.getY(i)) * 0.22);
      g.computeVertexNormals();
      return g;
    })();
  // the printed leaf, seen from both sides
  let gurkeM = null;
  const gruen = () => {
    if (!gurkeM) {
      gurkeM = twin(HI.druck());
      gurkeM.name = 'haus1-blatt';
      gurkeM.side = THREE.DoubleSide;
      gurkeM.userData.own = true;
    }
    return gurkeM;
  };
  const blatt = (g, geo, x, y, z, s, yaw, tilt, m, roll = 0) =>
    put(g, geo, m, x, y, z, { s: [s, s, s], ry: yaw, rx: -tilt, rz: roll, order: 'YXZ', cast: false });
  // ---------------- tomatoes and cucumbers ----------------
  // a tomato plant led up a string: its stem winds round the string from (x, y, z0) to z1, feathered leaves that hang at their ends, trusses with
  // fruit from ripe (below, KM.tomato – the game picks those) to green, yellow blossom at the head
  function tomate(g, x, y, z0, z1, seed, vorn = 1) {
    const R = rng(seed * 71 + 5),
      st = F(0x5f8040, 0.85),
      b1 = D(0x4d7a35),
      b2 = D(0x5f8f42),
      P = [];
    const mitte = z => {
      const t = z * 7 + seed;
      return [x + Math.cos(t) * 0.012, y + Math.sin(t) * 0.012];
    };
    stab(g, [x, y, z0], [x, y, z1 + 0.2], 0.0012, KM.twine, 3, 0.0012, N);
    for (let i = 0; i <= 16; i++) {
      const z = z0 + ((z1 - z0) * i) / 16;
      P.push([...mitte(z), z]);
    }
    draht(g, P, 0.0052, st, 26, 5);
    // leaves
    let a = R() * 6.28;
    for (let z = z0 + 0.12, k = 0; z < z1; z += 0.085 + R() * 0.02, k++) {
      a += 2.35 + R() * 0.3;
      const alt = 1 - (z - z0) / (z1 - z0), // (older and larger below)
        l = (0.13 + 0.1 * Math.sqrt(alt)) * (z > z1 - 0.12 ? 0.55 : 1),
        c = Math.cos(a),
        // (the glass is near: leaves towards it stay short)
        s = Math.sin(a) * (Math.sin(a) * vorn < 0 ? 0.62 : 1),
        [px, py] = mitte(z),
        Q = t => [px + c * l * t, py + s * l * t, z + l * (0.42 * t - 0.95 * t * t)],
        m = k % 3 ? b1 : b2;
      draht(g, [Q(0), Q(0.35), Q(0.7), Q(1)], 0.0018, st, 5, 3);
      for (let i = 0; i < 7; i++) {
        const t = i === 6 ? 1 : 0.34 + Math.floor(i / 2) * 0.24,
          q = Q(t),
          sg = i % 2 ? 1 : -1,
          gr = l * (i === 6 ? 0.42 : 0.3 + 0.08 * (2 - Math.floor(i / 2))) * (0.9 + R() * 0.25);
        // (leaf(): points up and out along its yaw; the leaflets hang a little)
        leaf(g, ...q, gr, a + Math.PI / 2 + (i === 6 ? 0 : sg * 1.05), 1.45 + t * 0.5 + R() * 0.2, m);
      }
    }
    // trusses
    for (let k = 0; k < 3; k++) {
      const z = z0 + 0.28 + k * 0.3 + R() * 0.04;
      if (z > z1 - 0.14) break;
      const w = (vorn > 0 ? Math.PI / 2 : -Math.PI / 2) + (R() - 0.5) * 1.5,
        [px, py] = mitte(z),
        c = Math.cos(w),
        s = Math.sin(w),
        Q = t => [px + c * 0.12 * t, py + s * 0.12 * t, z + 0.02 * t - 0.11 * t * t];
      draht(g, [Q(0), Q(0.4), Q(0.75), Q(1.1)], 0.0022, st, 7, 3);
      const n = 5 - (k > 1 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const t = 0.45 + i * 0.16,
          q = Q(t),
          sg = i % 2 ? 1 : -1,
          reif = k === 0 ? i < 4 : k === 1 && i < 1,
          halb = !reif && k < 2,
          r = (reif ? 0.027 : halb ? 0.023 : 0.016) * (0.9 + R() * 0.25),
          p = [q[0] - s * sg * 0.026, q[1] + c * sg * 0.026, q[2] - r - 0.006];
        stab(g, q, [p[0], p[1], p[2] + r], 0.0013, st, 3, 0.0013, N);
        kugel(
          g,
          ...p,
          r,
          reif ? KM.tomato : halb ? (i % 2 ? F(0xd9893a, 0.4) : F(0xb9b04a, 0.4)) : F(0x86a84c, 0.45),
          [1, 1, 0.88],
          10
        );
        blatt(g, STERN, p[0], p[1], p[2] + r * 0.86, r * 0.8, R() * 6, Math.PI / 2, b1);
      }
    }
    // blossom at the head
    for (let i = 0; i < 4; i++) {
      const w = R() * 6.28,
        [px, py] = mitte(z1 - 0.05);
      blatt(
        g,
        STERN,
        px + Math.cos(w) * 0.03,
        py + Math.sin(w) * 0.03,
        z1 - 0.09 + i * 0.022,
        0.0115,
        w + Math.PI / 2,
        0.9 + R() * 0.6,
        D(0xe9c832, 0.8)
      );
    }
    // the stem's foot: earth drawn up round it, straw
    kugel(g, x, y, z0 - 0.004, 0.05, HD.ERDE, [1.3, 1.1, 0.42], 9);
  }
  // a cucumber plant on its string: broad lobed leaves, fruit hanging, yellow funnels, tendrils
  function gurke(g, x, y, z0, z1, seed, vorn = -1) {
    const R = rng(seed * 37 + 9),
      st = F(0x6f9048, 0.85),
      P = [];
    const mitte = z => [x + Math.cos(z * 6 + seed) * 0.014, y + Math.sin(z * 6 + seed) * 0.01];
    stab(g, [x, y, z0], [x, y, z1 + 0.08], 0.0012, KM.twine, 3, 0.0012, N);
    for (let i = 0; i <= 12; i++) {
      const z = z0 + ((z1 - z0) * i) / 12;
      P.push([...mitte(z), z]);
    }
    draht(g, P, 0.0042, st, 20, 4);
    let a = R() * 6;
    for (let z = z0 + 0.1, k = 0; z < z1; z += 0.095, k++) {
      a += 2.6 + R() * 0.4;
      const c = Math.cos(a),
        s = Math.sin(a) * (Math.sin(a) * vorn < 0 ? 0.5 : 1),
        [px, py] = mitte(z),
        l = 0.075 + R() * 0.04,
        e = [px + c * l, py + s * l, z + 0.045];
      stab(g, [px, py, z], e, 0.0016, st, 3, 0.0014, N);
      blatt(
        g,
        GURKE,
        ...e,
        0.105 * (z > z1 - 0.15 ? 0.6 : 1) * (0.85 + R() * 0.3),
        a + Math.PI / 2,
        1.75 + R() * 0.35,
        gruen(),
        (R() - 0.5) * 0.4
      );
      if (k % 3 === 1) {
        const h = [px - c * 0.02, py + vorn * 0.045, z - 0.01],
          m = F(k % 2 ? 0x3f6f2c : 0x4d7f35, 0.55),
          lg = 0.12 + R() * 0.05;
        draht(g, [[px, py, z], [h[0], (py + h[1]) / 2, z + 0.004], h], 0.0014, st, 4, 3);
        const G = new THREE.CapsuleGeometry(0.0165, lg, 4, 9),
          p = G.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const v = p.getY(i) / (lg / 2 + 0.0165);
          p.setX(i, p.getX(i) * (1 - 0.18 * v * v) + 0.008 * (1 - v * v));
        }
        G.computeVertexNormals();
        put(g, G, m, h[0], h[1], h[2] - lg / 2 - 0.012, { ry: R() * 6, cast: false });
        blatt(g, STERN, h[0], h[1], h[2] - lg - 0.03, 0.009, 0, -Math.PI / 2, D(0xd9a531, 0.8));
      } else if (k % 3 === 2) {
        blatt(g, STERN, px + c * 0.02, py + vorn * 0.025, z + 0.01, 0.021, a, 1.0, D(0xf0c832, 0.75));
        const T = [];
        for (let i = 0; i < 12; i++)
          T.push([
            px - c * (0.02 + i * 0.004) + Math.cos(i * 1.3) * 0.006,
            py - s * (0.02 + i * 0.004),
            z + 0.02 + Math.sin(i * 1.3) * 0.006,
          ]);
        draht(g, T, 0.0007, st, 18, 3);
      }
    }
    kugel(g, x, y, z0 - 0.004, 0.045, HD.ERDE, [1.2, 1.1, 0.42], 9);
  }
  // a lettuce: leaves in a rosette, waved at the rim; rot: red-edged
  function salat(g, r, seed, rot = false) {
    const R = rng(seed * 19 + 2);
    for (const [n, q, w, k] of [
      [8, 1, 1.12, 0],
      [7, 0.8, 0.82, 1],
      [6, 0.56, 0.5, 2],
      [4, 0.34, 0.24, 3],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + k * 0.4 + R() * 0.2,
          c = Math.cos(a),
          s = Math.sin(a),
          l = r * (0.55 + 0.5 * q),
          f = R() * 6;
        HS.netz(
          g,
          HS.flaeche(5, 4, (u, v) => {
            const b = (u - 0.5) * l * 1.05 * Math.sin(Math.min(1, 0.25 + v * 0.72) * Math.PI * 0.92 + 0.12),
              x = l * v * Math.sin(w) + 0.004,
              z =
                l * v * Math.cos(w) * (1 - 0.25 * v) +
                r * 0.08 +
                0.1 * r * v * Math.sin(u * 14 + f) * v +
                Math.abs(u - 0.5) * l * 0.35 * v;
            return [c * x - s * b, s * x + c * b, z];
          }),
          D(rot && k < 2 ? [0x7a3f3a, 0x8a5a3a][i % 2] : [0x7fa348, 0x94b65a, 0xaeca72, 0xc3d98c][k], 0.75)
        );
      }
  }
  // a marigold bush: feathery leaves, orange heads
  function tagetes(g, r, seed) {
    const R = rng(seed * 23 + 1);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        q = Math.sqrt(i / 16) * r;
      leaf(
        g,
        Math.cos(a) * q * 0.4,
        Math.sin(a) * q * 0.4,
        0,
        r * (0.75 + R() * 0.4),
        a + Math.PI / 2,
        0.5 + R() * 0.7,
        D(i % 3 ? 0x4f7a38 : 0x66913f)
      );
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 2.2 + R(),
        q = r * (0.25 + 0.5 * R()),
        p = [Math.cos(a) * q, Math.sin(a) * q, r * (0.95 + R() * 0.4)];
      stab(g, [p[0] * 0.3, p[1] * 0.3, 0], p, 0.0014, F(0x5f8040, 0.85), 3, 0.0014, N);
      kugel(g, p[0], p[1], p[2] + 0.004, 0.0155, F(i % 2 ? 0xe07a22 : 0xd05a1e, 0.9), [1, 1, 0.62], 8);
      kugel(g, p[0], p[1], p[2] + 0.011, 0.0085, F(0xefa83a, 0.9), [1, 1, 0.6], 6);
    }
  }
  // blades of grass out of a joint, a dandelion now and then
  function unkraut(g, x, y, z, n, h, R, loewe = false) {
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28,
        l = h * (0.5 + R() * 0.7),
        w = l * (0.25 + R() * 0.5),
        px = x + (R() - 0.5) * 0.03,
        py = y + (R() - 0.5) * 0.014;
      put(
        g,
        HS.flaeche(1, 3, (u, v) => {
          const b = (u - 0.5) * 0.0042 * (1 - v * 0.9);
          return [
            px + Math.cos(a) * w * v * v - Math.sin(a) * b,
            py + Math.sin(a) * w * v * v + Math.cos(a) * b,
            z + l * v * (1 - 0.2 * v),
          ];
        }),
        D([0x5f8a3a, 0x78a04a, 0x8f9a52][i % 3]),
        0,
        0,
        0,
        N
      );
    }
    if (loewe) {
      for (let i = 0; i < 7; i++) leaf(g, x, y, z, h * 0.95, (i / 7) * 6.28, 1.15 + R() * 0.25, D(0x5f8a35));
      stab(g, [x, y, z], [x + 0.008, y, z + h * 1.1], 0.0014, F(0x9ab06a, 0.8), 4, 0.0014, N);
      kugel(g, x + 0.008, y, z + h * 1.12, 0.0125, F(0xecc22c, 0.9), [1, 1, 0.55], 8);
    }
  }
  // ---------------- the greenhouse ----------------
  // K: { g, b, hx, hy, ze, zr } in its frame: +x the door gable, y the long sides; the path between the beds is 54 cm wide
  function gewaechshaus({ g, hx, hy, ze, zr, kette }) {
    const zb = 0.42, // the beds' upper edge
      zs = 0.4, // the earth in them
      x0 = -hx + 0.12,
      x1 = hx - 0.12,
      da = (k, n) => merke('greenhouse', k, n);
    // beds: two boards high, posts in the corners, earth in them
    for (const s of [-1, 1]) {
      const yi = s * 0.27,
        ya = s * (hy - 0.08),
        y0 = Math.min(yi, ya),
        y1 = Math.max(yi, ya);
      for (let i = 0; i < 2; i++) {
        const z0 = 0.12 + i * 0.151,
          z1 = z0 + 0.147;
        for (const y of [y0, y1 - 0.024])
          gB(g, x0, x1, y, y + 0.024, z0, z1, MAT.plank, { grain: 'x', cast: false, bevel: 0.003 });
        for (const x of [x0, x1 - 0.024])
          gB(g, x, x + 0.024, y0 + 0.024, y1 - 0.024, z0, z1, MAT.plank, { grain: 'y', cast: false });
      }
      for (const x of [x0 + 0.024, x1 - 0.064])
        for (const y of [y0 + 0.024, y1 - 0.064])
          gB(g, x, x + 0.04, y, y + 0.04, 0.12, zb + 0.012, MAT.plank, { grain: 'z', cast: false });
      const R = rng(60 + s),
        e = put(
          g,
          HS.flaeche(
            26,
            8,
            (u, v) => {
              const x = x0 + 0.02 + (x1 - x0 - 0.04) * u,
                y = y0 + 0.02 + (y1 - y0 - 0.04) * v;
              return [
                x,
                y,
                zs -
                  0.012 +
                  0.016 * Math.sin(v * Math.PI) +
                  0.011 * (HAUS1.rausch(u * 22, v * 7, 61 + s) - 0.4) +
                  0.008 * (HAUS1.rausch(u * 60, v * 18, 62) - 0.5),
              ];
            },
            null,
            true
          ),
          MAT.soil,
          0,
          0,
          0,
          N
        ),
        uv = e.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.7, uv.getY(i) * 0.34);
      nah(
        g,
        0.1,
        G => {
          // clods, a stone, straw as mulch
          for (let i = 0; i < 26; i++)
            kugel(
              G,
              x0 + 0.05 + R() * (x1 - x0 - 0.1),
              y0 + 0.04 + R() * (y1 - y0 - 0.08),
              zs + 0.002,
              0.007 + R() * 0.011,
              i % 5 ? HD.ERDE : F(0x6b5a48, 1),
              [1.2, 1, 0.7],
              5
            );
          for (let i = 0; i < 70; i++) {
            const x = x0 + 0.04 + R() * (x1 - x0 - 0.08),
              y = y0 + 0.04 + R() * (y1 - y0 - 0.08),
              a = R() * 3.14,
              l = 0.02 + R() * 0.045;
            stab(
              G,
              [x - Math.cos(a) * l, y - Math.sin(a) * l, zs + 0.004 + R() * 0.006],
              [x + Math.cos(a) * l, y + Math.sin(a) * l, zs + 0.004 + R() * 0.01],
              0.0013,
              F([0xc9ac68, 0xb89a58, 0xd8c08a][i % 3], 0.95),
              3,
              0.0013,
              N
            );
          }
          HI.bodenKante(G, 'x', x0, x1, y0 + 0.02, y0 + 0.09, zs, 1);
          HI.bodenKante(G, 'x', x0, x1, y1 - 0.02, y1 - 0.09, zs, 1);
          HI.bodenKante(G, 'x', x0, x1, s * 0.27, s * 0.13, 0.14, 0);
        },
        { cast: false }
      );
    }
    // the path: flags of different length laid dry, earth and weeds in the joints
    {
      const R = rng(717);
      let x = x0;
      const Lg = [0.38, 0.3, 0.42, 0.33, 0.35];
      nah(
        g,
        0.16,
        G => {
          for (let i = 0; i < Lg.length && x < hx - 0.06; i++) {
            const b = Math.min(hx - 0.03, x + Lg[i]) - 0.012;
            if (i % 2) {
              const m = 0.03 * (R() - 0.5);
              gB(G, x, b, -0.262, m - 0.007, 0.118, 0.14 + (R() - 0.5) * 0.004, MAT.stone, {
                cast: false,
                bevel: 0.005,
              });
              gB(G, x, b, m + 0.007, 0.262, 0.118, 0.14 + (R() - 0.5) * 0.004, MAT.stone, {
                cast: false,
                bevel: 0.005,
              });
              unkraut(G, x + 0.1, m, 0.132, 6, 0.05, R);
            } else
              gB(G, x, b, -0.262, 0.262, 0.118, 0.14 + (R() - 0.5) * 0.004, MAT.stone, { cast: false, bevel: 0.005 });
            unkraut(G, b + 0.006, -0.16 + R() * 0.32, 0.132, 7, 0.06, R, i === 2);
            spur(G, 'moos', 'auf', b + 0.006, (R() - 0.5) * 0.2, 0.141, 0.3, 0.05, { dreh: 1.57 });
            x = b + 0.012;
          }
          gB(G, x0, hx - 0.03, -0.268, 0.268, 0.112, 0.131, HD.ERDE, N);
          unkraut(G, 0.3, -0.262, 0.134, 9, 0.07, R);
          unkraut(G, -0.45, 0.262, 0.134, 8, 0.065, R);
          spur(G, 'erde', 'auf', -0.55, 0.02, 0.1415, 0.5, 0.46);
          spur(G, 'tritt', 'auf', 0.62, 0.0, 0.1418, 0.3, 0.5, { dreh: 1.5 });
        },
        { cast: false }
      );
    }
    // wires under the roof the strings hang from, one over each bed
    const zd = y => ze + ((hy - Math.abs(y)) / hy) * (zr - ze);
    for (const [y, z] of [
      [-0.45, zd(0.45) - 0.05],
      [0.45, zd(0.45) - 0.05],
    ])
      nah(g, 0.1, G => stab(G, [-hx, y, z], [hx, y, z], 0.0018, HD.STAHL, 4, 0.0018, N), { cast: false });
    nah(
      g,
      0.2,
      G => {
        for (let i = 0; i < 4; i++)
          tomate(G, -hx + 0.35 + (i * (2 * hx - 0.7)) / 3, -0.45, zs, 1.36 - (i % 2) * 0.07, i + 1, 1);
        for (let i = 0; i < 3; i++) gurke(G, -hx + 0.45 + i * 0.5, 0.45, zs, 1.42 - i * 0.05, i + 3, -1);
        // under them: salad, marigolds against the greenfly, basil
        [
          [-0.72, 0.36, 0.075, false],
          [-0.3, 0.35, 0.082, true],
          [0.2, 0.36, 0.078, false],
          [0.66, 0.38, 0.07, true],
        ].forEach(([x, y, r, rot], i) => hier(G, x, y, zs, i * 50, q => salat(q, r, i + 1, rot)));
        [
          [-0.43, -0.34, 0.055],
          [0.44, -0.34, 0.06],
        ].forEach(([x, y, r], i) => hier(G, x, y, zs, 0, q => tagetes(q, r, i + 2)));
        for (const [x, i] of [
          [0.0, 3],
          [0.78, 4],
        ])
          hier(G, x, -0.34, zs, 0, q => HI.kraut(q, 0.062, 'basilikum', i));
        // each plant has its wooden label
        [
          [-0.56, -0.315, 0],
          [0.12, -0.315, 2],
          [-0.42, 0.315, 1],
          [0.32, 0.315, 3],
        ].forEach(([x, y, i]) => hier(G, x, y, zs, y < 0 ? 78 : -76, q => HD.zettel(q, i, 0.11)));
      },
      { cast: false }
    );
    // ---- the potting shelf across the back ----
    nah(
      g,
      0.1,
      G => {
        const z = 0.745,
          xs = -hx + 0.17;
        // clay pots nested and stacked: one row lying, one pile standing
        hier(G, -hx + 0.1, -0.44, z, 78, q => HD.topfstapel(q, 6, 0.046));
        for (let i = 0; i < 4; i++)
          pot(
            G,
            xs + 0.01,
            -0.2 - (i % 2) * 0.001,
            z + i * 0.021,
            0.055,
            0.092,
            i % 2 ? KM.terracotta : KM.terracottaDark
          );
        for (let i = 0; i < 3; i++)
          pot(G, xs - 0.05, -0.08, z + i * 0.016, 0.038, 0.066, i % 2 ? KM.terracottaDark : KM.terracotta);
        // two seedlings potted on, one of them watered (a dark ring on the board)
        hier(G, xs - 0.02, 0.05, z, 0, q => HI.topf(q, 0.045, 0.075, 'basilikum', 21));
        hier(G, xs + 0.03, 0.17, z, 0, q => HI.topf(q, 0.042, 0.07, 'petersilie', 22));
        spur(G, 'rand', 'auf', xs + 0.05, 0.07, z, 0.12, 0.12);
        // seed bags leaning against the glass, a beaker with labels and a pencil
        for (const [y, k, a] of [
          [0.29, 'tuete1', 0.06],
          [0.365, 'tuete2', -0.05],
        ]) {
          const m = HAUS1.tafel(G, k, 0.075, 0.104, -hx + 0.052, y, z + 0.051, { ry: Math.PI / 2, rz: a });
          m.rotation.order = 'YXZ';
          m.rotation.x = -0.24;
          const r = gB(G, -0.0012, 0.0004, -0.0375, 0.0375, -0.052, 0.052, F(0xe6dcc2, 0.9), N);
          r.position.copy(V(-hx + 0.0505, y, z + 0.0505));
          r.rotation.z = 0.24;
        }
        hier(G, xs, 0.46, z, 0, q => {
          pot(q, 0, 0, 0, 0.036, 0.062, KM.terracotta);
          for (let i = 0; i < 6; i++) {
            const k = gB(q, -0.001, 0.001, -0.0075, 0.0075, -0.055, 0.055, HD.STIEL, N);
            k.position.copy(V(Math.cos(i * 1.1) * 0.016, Math.sin(i * 1.1) * 0.016, 0.092));
            k.rotation.set(Math.sin(i) * 0.16, i * 0.7, Math.cos(i * 2) * 0.16);
          }
          stab(q, [0.01, 0, 0.05], [0.03, 0.012, 0.15], 0.0036, F(0x35608a, 0.5), 6, 0.0036, N);
        });
        // twine, the trowel, the sprayer, crumbs of earth
        hier(G, xs + 0.045, -0.34, z, 0, q => {
          kugel(q, 0, 0, 0.034, 0.035, KM.twine, [1, 1, 0.96], 13);
          for (const [a, b] of [
            [0.3, 0.2],
            [1.3, -0.4],
            [2.2, 0.5],
            [0.8, 1.2],
          ])
            put(q, new THREE.TorusGeometry(0.0352, 0.0015, 3, 18), F(0xb0935c, 1), 0, 0, 0.034, {
              rx: a,
              ry: b,
              cast: false,
            });
          draht(
            q,
            [
              [0.03, 0.012, 0.018],
              [0.05, 0.02, 0.003],
              [0.062, 0.07, 0.002],
              [0.084, 0.06, 0.002],
              [0.093, 0.08, -0.03],
              [0.094, 0.082, -0.12],
            ],
            0.0012,
            KM.twine,
            20,
            3
          );
        });
        hier(G, xs + 0.035, 0.3, z + 0.012, 95, q => {
          const k = new THREE.Group();
          k.rotation.z = -Math.PI / 2 + 0.05;
          q.add(k);
          HD.kelle(k);
        });
        hier(G, xs - 0.02, 0.585, z, 150, q => HD.spruehflasche(q));
        const R = rng(18);
        for (let i = 0; i < 26; i++)
          kugel(
            G,
            xs + (R() - 0.5) * 0.2,
            -0.05 + (R() - 0.5) * 0.5,
            z + 0.002,
            0.0025 + R() * 0.004,
            HD.ERDE,
            [1.2, 1, 0.7],
            4
          );
        spur(G, 'erde', 'auf', xs, 0.0, z, 0.24, 0.5);
        // a sack of earth on the floor, half used, under the lower board
        hier(G, -hx + 0.232, 0.03, 0.141, 30, q => {
          q.scale.setScalar(0.7);
          HD.erdsack(q);
        });
        HI.rund(G, -hx + 0.232, 0.03, 0.12, 0.142, 0.06, 0);
      },
      { cast: false }
    );
    // yellow boards against the whitefly, a thermometer, a snail on the pane, a bucket by the door
    nah(
      g,
      0.09,
      G => {
        for (const [x, y] of [
          [-0.42, -0.45],
          [0.5, 0.45],
        ])
          hier(G, x, y, zd(0.45) - 0.052, 20 + x * 40, q => HD.gelbtafel(q));
        hier(G, 0.18, hy - 0.004, 1.12, -90, q => HD.thermometer(q));
        const w = new THREE.Group();
        w.position.copy(V(-0.5, -hy + 0.006, 0.78));
        w.rotation.order = 'YXZ';
        w.rotation.x = Math.PI / 2;
        w.rotation.z = 0.9;
        G.add(w);
        HD.schnecke(w, 1.5);
      },
      { cast: false }
    );
    // the panes: green film where they stand in the frame, streaks of water, dust; both sides are seen through, so it lies inside
    {
      const S = (k, an, x, y, z, w, h, o = {}) => spur(g, k, an, x, y, z, w, h, Object.assign({ ab: 0.0055 }, o));
      for (const s of [-1, 1]) {
        const an = s > 0 ? '-y' : '+y';
        for (let i = 0; i < 3; i++) {
          const x = -hx + (i + 0.5) * ((2 * hx) / 3);
          S('algen', an, x, s * hy, 0.62, (2 * hx) / 3 - 0.05, 0.46, { u0: i % 2, u1: 1 - (i % 2) });
          S('bleich', an, x, s * hy, 1.02, (2 * hx) / 3 - 0.04, 0.8, { u0: (i + 1) % 2, u1: i % 2, ab: 0.0062 });
          S('scheibe', an, x, s * hy, (0.42 + ze) / 2, (2 * hx) / 3 - 0.045, ze - 0.45, { ab: 0.0068 });
        }
      }
      S('algen', '+x', -hx, -0.33, 0.62, 0.62, 0.46);
      S('algen', '+x', -hx, 0.33, 0.62, 0.62, 0.46, { u0: 1, u1: 0 });
      S('bleich', '+x', -hx, 0, 1.1, 1.3, 0.66, { ab: 0.0062 });
      for (const s of [-1, 1])
        S('netz', '+x', -hx, s * (hy - 0.15), ze - 0.12, 0.2, 0.2, { u0: s > 0 ? 1 : 0, u1: s > 0 ? 0 : 1, ab: 0.02 });
    }
    // a string of small bulbs along the ridge and down a rafter of the back gable; lit in the evening the whole house glows on the lawn like a lantern
    if (kette) {
      const zk = zr - 0.055,
        zt = y => ze + ((hy - Math.abs(y)) / hy) * (zr - ze) - 0.052;
      nah(
        g,
        0.1,
        G => {
          G.add(
            HD.lichterkette(
              G,
              [
                [hx - 0.06, 0, zk],
                [0.35, 0, zk],
                [-0.3, 0, zk],
                [-hx + 0.1, 0, zk],
                [-hx + 0.05, 0.2, zt(0.2)],
                [-hx + 0.05, 0.5, zt(0.5)],
              ],
              kette,
              0.13
            )
          );
        },
        { cast: false, eigen: [kette] }
      );
      const e = 0.014,
        n = Math.hypot(hy, zr - ze),
        [dy, dz] = [(e * (zr - ze)) / n, (e * hy) / n],
        X = hx - 0.03,
        Y = hy - 0.03,
        z0 = 0.15;
      FENSTERLICHT.scheiben(
        g,
        [
          [
            [X, hy + e, z0],
            [-X, hy + e, z0],
            [-X, hy + e, ze - 0.03],
            [X, hy + e, ze - 0.03],
          ],
          [
            [-X, -hy - e, z0],
            [X, -hy - e, z0],
            [X, -hy - e, ze - 0.03],
            [-X, -hy - e, ze - 0.03],
          ],
          [
            [-hx - e, Y, z0],
            [-hx - e, -Y, z0],
            [-hx - e, -Y, ze],
            [-hx - e, Y, ze],
          ],
          [
            [-hx - e, Y, ze],
            [-hx - e, -Y, ze],
            [-hx - e, -0.01, zr - 0.04],
            [-hx - e, 0.01, zr - 0.04],
          ],
          [
            [hx + e, -Y, z0],
            [hx + e, Y, z0],
            [hx + e, Y, ze],
            [hx + e, -Y, ze],
          ],
          [
            [hx + e, -Y, ze],
            [hx + e, Y, ze],
            [hx + e, 0.01, zr - 0.04],
            [hx + e, -0.01, zr - 0.04],
          ],
          [
            [X, hy + dy, ze + dz],
            [-X, hy + dy, ze + dz],
            [-X, dy, zr + dz],
            [X, dy, zr + dz],
          ],
          [
            [-X, -hy - dy, ze + dz],
            [X, -hy - dy, ze + dz],
            [X, -dy, zr + dz],
            [-X, -dy, zr + dz],
          ],
        ],
        [['gewaechshaus', 1]],
        0.55
      );
      FENSTERLICHT.lache(g, 0, 0, 0.09, 2.7, [['gewaechshaus', 0.75]]);
      da('kette', 'Lichterkette am First, abends leuchtet das ganze Haus');
    }
    // outside at the foot: a hem of moss, grass where the mower does not reach
    nah(
      g,
      0.16,
      G => {
        const R = rng(88);
        for (const s of [-1, 1])
          for (let i = 0; i < 12; i++)
            unkraut(
              G,
              -hx + 0.08 + i * 0.165 + R() * 0.06,
              s * (hy + (i === 4 && s > 0 ? 0.17 : 0.06)),
              0,
              5,
              0.13,
              R,
              i === 4 && s > 0
            );
        for (const s of [-1, 1]) spur(G, 'moos', s > 0 ? '+y' : '-y', -0.2 * s, s * hy, 0.07, 1.3, 0.09, { ab: 0.002 });
      },
      { cast: false }
    );
    for (const [k, n] of [
      ['beete', 'Beete aus Bohlen mit Erde und Stroh'],
      ['tomaten', 'Tomaten an Schnüren mit Rispen und Blüten'],
      ['gurken', 'Gurken mit gelappten Blättern'],
      ['salat', 'Salat, Tagetes und Basilikum darunter'],
      ['toepfe', 'gestapelte Tontöpfe'],
      ['saat', 'Saattütchen, Holzetiketten, Schnur, Kelle'],
      ['tafeln', 'Gelbtafeln, Thermometer'],
      ['schnecke', 'Schnecke an der Scheibe'],
      ['glas', 'Algen, Wasserstreifen und Staub auf den Scheiben'],
      ['ritzen', 'Unkraut in den Ritzen der Platten'],
    ])
      da(k, n);
  }
  // ---------------- the washhouse ----------------
  // a toilet of white porcelain, its back to the wall at x = 0, its front towards −x; a wooden seat, the lid up against the cistern
  function klosett(g) {
    const m = F(0xf4f3ee, 0.16),
      h = F(0x9a6c3f, 0.5);
    HS.netz(
      g,
      HS.ringe(
        [
          { c: [-0.36, 0, 0.39], a: 0.205, b: 0.178 },
          { c: [-0.36, 0, 0.375], a: 0.212, b: 0.184 },
          { c: [-0.355, 0, 0.34], a: 0.2, b: 0.172 },
          { c: [-0.335, 0, 0.27], a: 0.165, b: 0.14 },
          { c: [-0.315, 0, 0.2], a: 0.132, b: 0.106 },
          { c: [-0.3, 0, 0.12], a: 0.124, b: 0.094 },
          { c: [-0.295, 0, 0.05], a: 0.135, b: 0.102 },
          { c: [-0.295, 0, 0.0], a: 0.146, b: 0.112 },
        ],
        null,
        26
      ),
      m
    );
    // the bowl's inside and the water in it
    HS.netz(
      g,
      HS.flaeche(26, 5, (u, v) => {
        const t = u * Math.PI * 2,
          r = [1, 0.86, 0.7, 0.5, 0.36, 0.0001][Math.round(v * 5)],
          z = [0.39, 0.372, 0.31, 0.24, 0.2, 0.196][Math.round(v * 5)];
        return [-0.36 + Math.cos(t) * 0.205 * r, Math.sin(t) * 0.178 * r, z];
      }),
      D(0xf1f0ea, 0.16)
    );
    put(g, new THREE.CylinderGeometry(1, 1, 0.001, 22), F(0x9fb9bf, 0.05, 0.1), -0.36, 0, 0.226, {
      s: [0.094, 1, 0.082],
      cast: false,
    });
    // seat and lid
    const sitz = new THREE.TorusGeometry(0.156, 0.031, 8, 30);
    put(g, sitz, h, -0.365, 0, 0.405, { rx: Math.PI / 2, s: [1.18, 1, 0.42], cast: false });
    const dg = new THREE.CylinderGeometry(0.187, 0.187, 0.016, 30);
    const de = put(g, dg, h, -0.187, 0, 0.615, { rz: Math.PI / 2 - 0.06, s: [1.12, 1, 1], cast: false });
    de.castShadow = false;
    for (const s of [-1, 1]) {
      zyl(g, -0.185, s * 0.075, 0.39, 0.426, 0.012, HD.STAHL, 10);
      kugel(g, -0.3, s * 0.108, 0.03, 0.009, HD.STAHL, [1, 1, 0.7], 7);
    }
    // cistern with its lid and a lever, the pipe down
    soft(g, -0.155, -0.012, -0.19, 0.19, 0.42, 0.76, 0.025, m, N);
    soft(g, -0.163, -0.006, -0.2, 0.2, 0.755, 0.785, 0.012, m, N);
    zyl(g, -0.1, -0.12, 0.785, 0.792, 0.021, HD.STAHL, 14);
    stab(g, [-0.158, 0.13, 0.7], [-0.172, 0.13, 0.7], 0.009, HD.STAHL, 9, 0.009, N);
    stab(g, [-0.172, 0.135, 0.7], [-0.172, 0.07, 0.692], 0.0048, HD.STAHL, 7, 0.0065, N);
    draht(
      g,
      [
        [-0.03, 0.205, 0.5],
        [-0.03, 0.24, 0.46],
        [-0.02, 0.245, 0.3],
        [0, 0.245, 0.28],
      ],
      0.0065,
      HD.STAHL,
      12,
      6
    );
  }
  // a washbasin of white porcelain set on a board, its foot at 0, 0, 0; the tap behind it (+y)
  function waschbecken(g) {
    const m = F(0xf4f3ee, 0.16);
    put(
      g,
      lathe(
        [
          [0.02, 0.0],
          [0.07, 0.0],
          [0.12, 0.03],
          [0.165, 0.09],
          [0.178, 0.118],
          [0.172, 0.122],
          [0.156, 0.092],
          [0.112, 0.042],
          [0.06, 0.018],
          [0, 0.014],
        ],
        32
      ),
      m,
      0,
      0,
      0,
      { s: [1.08, 1, 0.9], cast: false }
    );
    zyl(g, 0, 0, 0.0145, 0.0175, 0.02, HD.STAHL, 14);
    zyl(g, 0, 0, 0.0175, 0.018, 0.012, F(0x2a2a2a, 0.6), 10);
    // a tap of old brass
    const b = MAT.brass;
    zyl(g, 0, -0.185, 0, 0.02, 0.024, b, 14, 0.02);
    draht(
      g,
      [
        [0, -0.185, 0.015],
        [0, -0.185, 0.17],
        [0, -0.165, 0.215],
        [0, -0.11, 0.222],
        [0, -0.075, 0.19],
        [0, -0.07, 0.165],
      ],
      0.0095,
      b,
      26,
      9
    );
    for (const s of [-1, 1]) {
      zyl(g, s * 0.065, -0.185, 0, 0.034, 0.012, b, 10);
      for (const a of [0.4, 1.97])
        stab(
          g,
          [s * 0.065 - Math.cos(a) * 0.021, -0.185 - Math.sin(a) * 0.021, 0.042],
          [s * 0.065 + Math.cos(a) * 0.021, -0.185 + Math.sin(a) * 0.021, 0.042],
          0.0045,
          b,
          6,
          0.0045,
          N
        );
      kugel(g, s * 0.065, -0.185, 0.046, 0.007, KM.porcelain, [1, 1, 0.5], 7);
    }
  }
  // a rain barrel of oak staves with hoops, its foot at 0, 0, 0; open, water in it; a tap below towards +x
  function regentonne(g) {
    const r = 0.27,
      h = 0.82,
      n = 18;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + 0.006,
        a1 = ((i + 1) / n) * Math.PI * 2 - 0.006,
        bauch = v => r * (0.9 + 0.13 * Math.sin((0.08 + v * 0.84) * Math.PI));
      const f = HS.flaeche(
        2,
        8,
        (u, v) => {
          const a = a0 + (a1 - a0) * u,
            q = bauch(v);
          return [Math.cos(a) * q, Math.sin(a) * q, v * h];
        },
        null,
        true
      );
      const uv = f.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 0.09 + i * 0.13, uv.getY(j) * h);
      put(g, f, MAT.plank, 0, 0, 0, {});
    }
    // inside: dark wood, the water 9 cm under the rim, a few leaves on it
    put(g, new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.2, 26, 1, true), D(0x3d2f22, 0.9), 0, 0, h - 0.1, N);
    put(g, new THREE.RingGeometry(r * 0.88, r * 0.925, 28), F(0x6b5238, 0.95), 0, 0, h, {
      rx: -Math.PI / 2,
      cast: false,
    });
    zyl(g, 0, 0, h - 0.092, h - 0.09, r * 0.9, F(0x2f4038, 0.06, 0.2), 28);
    for (const [x, y, a, c] of [
      [0.09, 0.05, 1, 0x8a8f3a],
      [-0.12, 0.08, 2.4, 0xa56b2e],
      [0.02, -0.13, 4, 0x6f8a3a],
    ])
      leaf(g, x, y, h - 0.088, 0.05, a, Math.PI / 2 - 0.02, D(c));
    for (const z of [0.07, 0.25, 0.57, 0.75]) {
      const v = z / h;
      put(
        g,
        new THREE.TorusGeometry(r * (0.9 + 0.13 * Math.sin((0.08 + v * 0.84) * Math.PI)) + 0.001, 0.0045, 4, 34),
        HD.ROST,
        0,
        0,
        z,
        { rx: Math.PI / 2, s: [1, 1, 3.4], cast: false }
      );
    }
    // the tap, a drop's dark spot below it
    stab(g, [r * 0.93, 0, 0.12], [r * 0.93 + 0.055, 0, 0.12], 0.0105, MAT.brass, 9, 0.0095, N);
    stab(g, [r * 0.93 + 0.05, 0, 0.122], [r * 0.93 + 0.058, 0, 0.092], 0.0085, MAT.brass, 8, 0.0075, N);
    stab(g, [r * 0.93 + 0.034, 0, 0.125], [r * 0.93 + 0.034, 0, 0.15], 0.0045, MAT.brass, 6, 0.0045, N);
    stab(g, [r * 0.93 + 0.034, -0.022, 0.152], [r * 0.93 + 0.034, 0.022, 0.152], 0.0048, MAT.brass, 6, 0.0048, N);
  }
  // ivy on a wall: it climbs from the ground between a0 and a1 up to z1, thinner towards the top; leaves lie on the wall like tiles
  // at(a, t, z): a along the wall, t out from it; yaw: which way the wall looks (three's rotation of a plane that faces it)
  function efeu(g, at, yaw, a0, a1, z1, n, seed) {
    const R = rng(seed * 101 + 7),
      m = [D(0x2f5230, 0.6), D(0x3d6638, 0.6), D(0x55803f, 0.65), D(0x274626, 0.6)],
      st = F(0x5a4a34, 0.95),
      T = [];
    // the stems: a few that wander upwards and fork
    const ranke = (a, z, w, l) => {
      const P = [[a, z]];
      for (let i = 0; i < l; i++) {
        w += (R() - 0.5) * 0.7;
        w = Math.max(-0.9, Math.min(0.9, w));
        a += Math.sin(w) * 0.09;
        z += Math.cos(w) * 0.09;
        if (a < a0 || a > a1 || z > z1) break;
        P.push([a, z]);
        if (i > 2 && R() < 0.16 && T.length < 15) ranke(a, z, w + (R() < 0.5 ? -0.8 : 0.8), l - i - 1);
      }
      if (P.length > 2) {
        T.push(P);
        draht(
          g,
          P.map(([p, q]) => at(p, 0.006, q)),
          0.0034,
          st,
          P.length * 2,
          3
        );
      }
    };
    for (let i = 0; i < 6; i++)
      ranke(
        a0 + 0.06 + ((a1 - a0 - 0.12) * (i + R() * 0.6)) / 6,
        0,
        (R() - 0.5) * 0.4,
        9 + Math.floor((z1 / 0.09) * (0.45 + 0.55 * R()))
      );
    const len = T.reduce((q, P) => q + P.length, 0);
    for (const P of T)
      for (let i = 0; i < P.length; i++)
        for (let k = 0; k < Math.max(1, Math.round(n / len)); k++) {
          const [a, z] = P[i],
            p = a + (R() - 0.5) * 0.13,
            q = z + (R() - 0.5) * 0.12 + 0.02,
            s = 0.045 + R() * 0.035 - 0.012 * (z / z1);
          if (q < 0.03 || p < a0 - 0.03 || p > a1 + 0.03) continue;
          const me = put(g, EFEU, m[Math.floor(R() * 4)], ...at(p, 0.012 + R() * 0.026, q), {
            s: [s, s, s],
            cast: false,
          });
          me.rotation.order = 'YXZ';
          // flat on the wall, the tip hanging down and to a side, the upper edge a little off
          me.rotation.set(-0.16 - R() * 0.32, yaw + (R() - 0.5) * 0.5, Math.PI + (R() - 0.5) * 1.7);
        }
  }
  // a stack of split logs between two posts along a wall: from x0 to x1 (their cut ends look out), y0 … y1 deep, h high
  function holzstapel(g, x0, x1, y0, y1, h, seed) {
    const R = rng(seed);
    for (const y of [y0 + 0.05, y1 - 0.09])
      gB(g, x0 - 0.03, x1 + 0.03, y, y + 0.045, 0.0, 0.045, MAT.weather, { cast: false, grain: 'x' });
    for (const x of [x0 - 0.045, x1 + 0.005])
      gB(g, x, x + 0.04, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, 0, h + 0.08, MAT.weather, { grain: 'z' });
    const m = [MAT.logs, MAT.logEnd, MAT.logEnd];
    let z = 0.045;
    for (let row = 0; z < h; row++) {
      let x = x0 + (row % 2) * 0.03,
        top = 0;
      while (x < x1 - 0.055) {
        const r = 0.036 + R() * 0.024,
          l = y1 - y0 - R() * 0.04;
        if (x + 2 * r > x1) break;
        const halb = R() < 0.45,
          geo = halb
            ? new THREE.CylinderGeometry(r * 1.15, r * 1.15, l, 8, 1, false, 0, Math.PI)
            : new THREE.CylinderGeometry(r, r * 1.03, l, 9);
        put(g, geo, m, x + r, (y0 + y1) / 2 + (R() - 0.5) * 0.03, z + (halb ? r * 0.45 : r), {
          rx: Math.PI / 2,
          rz: 0,
          ry: (R() - 0.5) * 0.05,
        });
        if (halb)
          // (the split face, closed)
          gB(
            g,
            x + r - 0.001,
            x + r + 0.001,
            (y0 + y1) / 2 - l / 2,
            (y0 + y1) / 2 + l / 2,
            z,
            z + 0.002,
            MAT.logEnd,
            N
          );
        x += 2 * r + 0.003;
        top = Math.max(top, 2 * r);
      }
      z += top * 0.86;
    }
    return z;
  }
  // K: { g, H, W: { WS, WN, WW, WO }, hx, hy, T, z0, zh, zl, zTop }
  function waschhaus({ g, H, W, hx, hy, T, z0, zTop, flamme }) {
    const da = (k, n) => merke('washhouse', k, n),
      zf = z0 + 0.01,
      xi = hx - T,
      yi = hy - T;
    // ---- inside ----
    nah(
      g,
      0.2,
      G => {
        hier(G, xi, 0, zf, 0, q => klosett(q));
        hier(G, -0.175, -yi + 0.225, z0 + 0.83, 0, q => waschbecken(q));
        // on the board beside the basin: soap, the beaker with two brushes, a nail brush
        hier(G, 0.055, -yi + 0.3, z0 + 0.83, 20, q => HD.seifenschale(q));
        hier(G, 0.06, -yi + 0.12, z0 + 0.83, 0, q => HD.zahnbecher(q));
        // the cupboard's door: a frame, a knob, hinges
        for (const [a, b, c, d] of [
          [-0.42, 0.07, 0.06, 0.12],
          [-0.42, 0.07, 0.68, 0.74],
          [-0.42, -0.36, 0.12, 0.68],
          [0.01, 0.07, 0.12, 0.68],
        ])
          gB(G, a, b, -yi + 0.4, -yi + 0.412, z0 + c, z0 + d, MAT.larchIn, { cast: false, bevel: 0.003 });
        kugel(G, 0.035, -yi + 0.426, z0 + 0.45, 0.013, KM.porcelain, [1, 1, 1], 10);
        // paper on its holder, spare rolls in a basket on the floor
        hier(G, xi, 0.43, z0 + 0.62, 180, q => HD.rolle(q));
        hier(G, xi - 0.17, -0.47, zf, 0, q => {
          HD.korb(q, 0.115, 0.13, 1.0);
          for (const [x, y, z] of [
            [-0.045, 0.02, 0.055],
            [0.045, 0.025, 0.055],
            [0.0, -0.05, 0.055],
            [0.005, 0.005, 0.15],
          ]) {
            zyl(q, x, y, z, z + 0.095, 0.048, F(0xf1eee4, 0.95), 16);
            zyl(q, x, y, z + 0.0951, z + 0.0955, 0.019, F(0x8a7a66, 0.95), 12);
          }
        });
        // a mat before the basin
        HS.decke(
          G,
          [
            [-0.18, -yi + 0.46, zf + 0.004],
            [-0.175, -yi + 0.7, zf + 0.006],
            [-0.18, -yi + 0.95, zf + 0.004],
          ],
          0.56,
          [1, 0],
          'frottee',
          { amp: 0.002, dick: 0.006, falten: 1.4, nu: 6, nv: 6, saum: F(0xe6dfca, 0.95), wind: 0.008 }
        );
        // the blue water canister: handle, screw cap, ribs, a tap; it stands where one can put a jug under it
        hier(G, 0.72, 0.6, zf, 180, q => {
          const m = F(0x2a5aa8, 0.45);
          gB(q, -0.16, 0.16, -0.135, 0.135, 0, 0.09, MAT.plank, { cast: false, bevel: 0.004 });
          soft(q, -0.15, 0.15, -0.12, 0.12, 0.09, 0.43, 0.035, m, N);
          for (const z of [0.17, 0.25, 0.33]) soft(q, -0.153, 0.153, -0.123, 0.123, z, z + 0.018, 0.008, m, N);
          draht(
            q,
            [
              [-0.09, 0, 0.42],
              [-0.075, 0, 0.475],
              [0.03, 0, 0.475],
              [0.045, 0, 0.42],
            ],
            0.0125,
            m,
            14,
            7
          );
          zyl(q, 0.1, 0, 0.425, 0.455, 0.028, F(0xe9e6da, 0.5), 16);
          stab(q, [0.148, 0, 0.14], [0.205, 0, 0.138], 0.0105, F(0xe9e6da, 0.5), 9, 0.0095, N);
          stab(q, [0.2, 0, 0.14], [0.206, 0, 0.11], 0.0085, F(0xe9e6da, 0.5), 8, 0.0075, N);
        });
        // bucket and scrubber in the corner
        hier(G, -xi + 0.2, yi - 0.2, zf, 30, q => HD.eimer(q, F(0x7f9a8c, 0.5, 0.2), 0.135, 0.25));
        const s = new THREE.Group();
        s.position.copy(V(-xi + 0.42, yi - 0.24, zf));
        s.rotation.x = -0.165;
        G.add(s);
        hier(s, 0, 0, 0, 90, q => HD.besen(q));
        // shadows of what stands there
        HI.imRaum([[-xi, xi, -yi, yi]], zf, 2, () => {
          HI.amBoden(G, xi - 0.55, xi - 0.12, -0.12, 0.12, zf, 0.12, 0);
          HI.amBoden(G, -0.45, 0.1, -yi, -yi + 0.4, zf, 0.13, 0);
          HI.amBoden(G, 0.56, 0.88, 0.46, 0.74, zf, 0.1, 0);
          HI.rund(G, -xi + 0.2, yi - 0.2, 0.13, zf, 0.08, 1);
          for (const [run, c, d, a0, a1] of [
            ['x', -yi, 1, -xi, xi],
            ['x', yi, -1, -xi, xi],
            ['y', xi, -1, -yi, yi],
            ['y', -xi, 1, -yi, -0.4],
            ['y', -xi, 1, 0.4, yi],
          ])
            HI.bodenKante(G, run, a0, a1, c, c + d * 0.3, zf, 1);
        });
        HI.bodenKante(G, 'x', -0.47, 0.12, -yi, -yi + 0.16, z0 + 0.83, 1);
        spur(G, 'tritt', 'auf', -0.55, 0.05, zf, 0.3, 0.5, { dreh: 1.6 });
      },
      { cast: false }
    );
    // the mirror in its wooden frame, a towel on a hook beside it
    H.haengt(W.WS, [[-0.46, 0.1, z0 + 1.12, z0 + 1.66]], () => {
      const c = -yi,
        o = { cast: false, bevel: 0.003 };
      for (const [a, b, p, q] of [
        [-0.42, 0.07, 1.14, 1.18],
        [-0.42, 0.07, 1.59, 1.63],
        [-0.42, -0.38, 1.18, 1.59],
        [0.03, 0.07, 1.18, 1.59],
      ])
        gB(g, a, b, c, c + 0.022, z0 + p, z0 + q, MAT.larchIn, o);
      nah(
        g,
        0.12,
        G => {
          // (a real reflection would show the meadow through the wall: the environment is the open sky)
          HI.blatt(G, 'spiegel', 0.41, 0.41, -0.175, c + 0.012, z0 + 1.385, { ry: Math.PI });
          HI.anWand(G, 'x', c, 1, -0.42, 0.07, z0 + 1.12, z0 + 1.61, 0.05, 1, 0.02);
        },
        { cast: false }
      );
    });
    H.haengt(W.WS, [[0.2, 0.52, z0 + 0.7, z0 + 1.45]], () =>
      nah(
        g,
        0.14,
        G =>
          hier(G, 0.36, -yi, z0 + 1.38, 90, q => {
            HI.haken(q);
            HS.hakentuch(q, 0.36, 0.6, 'frottee', 3);
          }),
        { cast: false }
      )
    );
    // the shelf on the north wall: towels, a jar, a candle, washing powder, a bunch in a glass
    nah(
      g,
      0.12,
      G => {
        const z = z0 + 1.28,
          y = yi - 0.125;
        for (const x of [0.0, 0.7]) {
          gB(G, x - 0.012, x + 0.012, yi - 0.2, yi, z - 0.05, z - 0.03, MAT.oak, { cast: false, bevel: 0.003 });
          const k = gB(G, x - 0.01, x + 0.01, -0.115, 0.115, -0.009, 0.009, MAT.oak, { cast: false });
          k.position.copy(V(x, yi - 0.09, z - 0.115));
          k.rotation.x = 0.75;
        }
        [
          ['tuch2', 0.0],
          ['frottee', 0.052],
          ['tuch1', 0.104],
        ].forEach(([k, h], i) =>
          hier(G, 0.62, y, z + h + 0.026, i * 3 - 2, q =>
            HS.kissen(q, 0.29, 0.2, 0.056, k, { seed: 20 + i, k2: k, n: 7 })
          )
        );
        hier(G, 0.36, y + 0.02, z, 0, q => HI.glas(q, 0.04, 0.12, F(0xf4f1ea, 0.95), 6, F(0x9a6c3f, 0.7)));
        hier(G, 0.24, y - 0.03, z, 0, q => HD.kerze(q, 0.08));
        hier(G, 0.08, y, z, 0, q => {
          put(q, new THREE.CylinderGeometry(0.03, 0.026, 0.09, 14, 1, true), KM.glassJar, 0, 0, 0.045, N);
          zyl(q, 0, 0, 0, 0.004, 0.026, KM.glassJar, 12);
          hier(q, 0, 0, 0.085, 0, w => HI.strauss(w, 0.12, 0.022, 0.06, 11, 23, ['margerite', 'margerite', 'korn']));
        });
        HI.wandKante(G, 'x', yi, -1, -0.1, 0.8, z - 0.03, z - 0.18, 1);
      },
      { cast: false }
    );
    // a storm lantern from a hook in the rafter over the door side: its flame is lit by hand (garden/washhouse.js)
    if (flamme)
      nah(
        g,
        0.1,
        G => {
          const zr = zTop(-0.8) + 0.002;
          draht(
            G,
            [
              [-0.475, -0.8, zr],
              [-0.475, -0.8, zr - 0.03],
              [-0.46, -0.8, zr - 0.046],
              [-0.452, -0.8, zr - 0.034],
            ],
            0.0028,
            HD.EISEN,
            10,
            5
          );
          hier(G, -0.462, -0.806, zr - 0.044 - 0.302, 0, q => HD.laterne(q, flamme));
        },
        { cast: false }
      );
    // ---- outside ----
    // earth splashed up the boards, green where the sun does not come, moss on the roof's edge
    for (const [w, a0, a1] of [
      [W.WS, -hx, hx],
      [W.WN, -hx, hx],
      [W.WW, -hy, -0.4],
      [W.WW, 0.4, hy],
      [W.WO, -hy, hy],
    ])
      HAUS1.band(H, w, 'fuss', a0, a1, z0 + 0.002, z0 + 0.42, 2.56, 0.0052);
    HAUS1.band(H, W.WN, 'algen', -hx + 0.05, hx - 0.05, z0 + 0.05, 1.25, 0.95, 0.0058);
    HAUS1.band(H, W.WO, 'algen', -0.2, hy - 0.05, z0 + 0.05, 1.05, 1.15, 0.0058);
    // the gutter along the low eave in the north, its pipe into the barrel
    {
      const ye = hy + 0.25 + 0.05,
        ze = zTop(hy + 0.25) + 0.075,
        xt = 0.5,
        yt = hy + 0.36;
      nah(
        g,
        0.3,
        G => {
          put(
            G,
            new THREE.CylinderGeometry(0.05, 0.05, 2 * hx + 0.22, 10, 1, true, 0, Math.PI),
            D(0x9aa1a4, 0.45, 0.6),
            0,
            ye,
            ze,
            { rz: -Math.PI / 2 - 0.008, cast: false }
          );
          for (const s of [-1, 1])
            put(
              G,
              new THREE.CylinderGeometry(0.051, 0.051, 0.004, 10, 1, false, 0, Math.PI),
              HD.ZINK,
              s * (hx + 0.11),
              ye,
              ze - s * 0.008,
              { rz: -Math.PI / 2, cast: false }
            );
          for (const x of [-0.85, -0.05, 0.8])
            draht(
              G,
              [
                [x, hy + 0.21, ze + 0.03],
                [x, ye - 0.052, ze + 0.004],
                [x, ye - 0.036, ze - 0.038],
                [x, ye, ze - 0.054],
                [x, ye + 0.036, ze - 0.038],
                [x, ye + 0.053, ze + 0.004],
              ],
              0.0032,
              HD.EISEN,
              12,
              4
            );
          stab(G, [xt, ye, ze - 0.04], [xt, ye, ze - 0.14], 0.033, HD.ZINK, 12, 0.031, N);
          stab(G, [xt, ye, ze - 0.13], [xt, yt, ze - 0.3], 0.031, HD.ZINK, 12, 0.031, N);
          stab(G, [xt, yt, ze - 0.29], [xt, yt, 0.86], 0.031, HD.ZINK, 12, 0.031, N);
          for (const [y, z] of [
            [ye, ze - 0.135],
            [yt, ze - 0.295],
          ])
            kugel(G, xt, y, z, 0.0325, HD.ZINK, [1, 1, 1], 10);
        },
        { cast: true }
      );
      nah(g, 0.4, G => {
        // two flat stones, the barrel on them, the can under its tap
        for (const [x, y, a] of [
          [xt - 0.12, yt + 0.05, 4],
          [xt + 0.13, yt + 0.03, -6],
        ])
          hier(G, x, y, 0, a, q =>
            gB(q, -0.13, 0.13, -0.24, 0.24, -0.02, 0.06, MAT.stone, { cast: false, bevel: 0.012 })
          );
        hier(G, xt, yt + 0.05, 0.06, 180, q => regentonne(q));
        wateringCan(G, xt - 0.47, yt + 0.06, 0, 200, HD.ZINK, 0.92);
        spur(G, 'erde', 'auf', xt - 0.15, yt + 0.1, 0.006, 1.2, 0.9);
        const R = rng(4);
        for (let i = 0; i < 9; i++)
          unkraut(G, xt + Math.cos(i * 0.8) * 0.34, yt + 0.05 + Math.sin(i * 0.8) * 0.36, 0, 5, 0.16, R, i === 2);
      });
    }
    // firewood under the high eave in the south, a sheet of tin over it held by a stone
    nah(g, 0.4, G => {
      const h = holzstapel(G, -0.86, 0.62, -hy - 0.36, -hy - 0.03, 0.62, 515);
      const t = gB(G, -0.94, 0.7, -hy - 0.42, -hy - 0.01, h + 0.012, h + 0.018, HD.ROST, { cast: true });
      t.rotation.x = 0.02;
      for (const [x, y, r] of [
        [-0.5, -hy - 0.2, 0.06],
        [0.3, -hy - 0.24, 0.052],
      ])
        put(G, new THREE.IcosahedronGeometry(r, 1), F(0x8f8a80, 0.95), x, y, h + 0.018 + r * 0.6, {
          s: [1.3, 0.66, 1],
          ry: x * 4,
        });
      spur(G, 'laub', 'auf', 0.8, -hy - 0.2, 0.012, 0.4, 0.4);
      const R = rng(9);
      for (let i = 0; i < 8; i++) unkraut(G, -0.9 + i * 0.22, -hy - 0.42, 0, 4, 0.14, R);
    });
    // ivy up the corner by the old alder
    H.haengt(W.WO, [[0.35, hy, 0, 1.75]], () =>
      nah(g, 0.2, G => efeu(G, (a, t, z) => [hx + t, a, z], Math.PI / 2, 0.36, hy - 0.02, 1.7, 230, 3), { cast: false })
    );
    H.haengt(W.WN, [[0.86, hx, 0, 1.4]], () =>
      nah(g, 0.2, G => efeu(G, (a, t, z) => [a, hy + t, z], Math.PI, 0.74, hx - 0.01, 1.3, 90, 8), { cast: false })
    );
    // before the door: a mat, a pair of clogs, a pot with houseleek; moss at the step
    H.kleid('W0', () =>
      nah(
        g,
        0.25,
        G => {
          hier(G, -hx - 0.36, 0.0, 0.08, 91, q => HD.fussmatte(q, 0.62, 0.36));
          HS.paar(G, -hx - 0.12, 0.66, 0.0, 188, D(0x2f5a44, 0.5), F(0x24402f, 0.6), {
            l: 0.262,
            schaft: 0.07,
            spitze: 0.056,
            ab: 0.06,
            aus: 5,
            innen: 0x1c2a22,
          });
          spur(G, 'moos', 'auf', -hx - 0.66, 0.1, 0.08, 0.7, 0.14, { dreh: 1.57 });
          spur(G, 'erde', 'auf', -hx - 0.95, 0.0, 0.006, 0.9, 1.1);
        },
        { cast: false }
      )
    );
    nah(g, 0.2, G => {
      hier(G, -hx - 0.28, -0.72, 0, 0, q => {
        HD.untersetzer(q, 0.1);
        const z = pot(q, 0, 0, 0.006, 0.105, 0.17, KM.terracotta);
        zyl(q, 0, 0, z - 0.012, z + 0.001, 0.092, HD.ERDE, 16);
        const R = rng(3);
        for (const [x, y, r, c] of [
          [0, 0, 0.042, 0x6d8f55],
          [0.055, 0.02, 0.03, 0x7f9a5c],
          [-0.05, 0.03, 0.032, 0x8a8f52],
          [0.0, -0.058, 0.03, 0x5c7f58],
          [-0.03, -0.04, 0.02, 0x7f9a5c],
        ])
          HD.hauswurz(q, x, y, z + 0.004, r, c, R);
      });
      const R = rng(6);
      for (let i = 0; i < 7; i++) unkraut(G, -hx - 0.05, 0.62 + i * 0.09, 0, 4, 0.13, R);
      for (let i = 0; i < 5; i++) unkraut(G, -hx - 0.05, -1.14 + i * 0.12, 0, 4, 0.12, R, i === 1);
    });
    for (const [k, n] of [
      ['klosett', 'WC aus Porzellan mit Holzbrille und Spülkasten'],
      ['becken', 'Waschbecken mit Messinghahn, Seife, Zahnputzbecher'],
      ['spiegel', 'Spiegel im Holzrahmen'],
      ['handtuch', 'Handtuch am Haken'],
      ['brett', 'Wandbrett mit Handtüchern, Kerze und Blumenglas'],
      ['kanister', 'Wasserkanister mit Hahn auf dem Hocker'],
      ['laterne', 'Sturmlaterne am Sparren'],
      ['tonne', 'Regentonne unter der Rinne, Gießkanne am Hahn'],
      ['stapel', 'Holzstapel unter dem Dachüberstand'],
      ['efeu', 'Efeu an der Ecke bei der Erle'],
      ['matte', 'Fußmatte und Gartenclogs vor der Tür'],
    ])
      da(k, n);
  }
  return {
    gewaechshaus,
    waschhaus,
    tomate,
    gurke,
    salat,
    tagetes,
    unkraut,
    klosett,
    waschbecken,
    regentonne,
    efeu,
    holzstapel,
    STERN,
    EFEU,
    GURKE,
    _: { beam, MATS },
  };
})();
window.WERKEL = WERKEL;
