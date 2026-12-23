import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { V } from '../core/head.js';
import { plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { beam, bldBegin, bldEnd, boardLeaf, cyl, PH, PH_END, phase } from '../core/geo.js';
import { placeGLB } from '../pavilion/interior.js';
import {
  planned,
  todayLook,
  BLD,
  faceOf,
  FOOT,
  gB,
  hauswaende, // echt-bauen passung
  INSIDE,
  lcol,
  ldoor,
  ljamb,
  ltrap,
  lw,
  lwalk,
  lwc,
  lwin,
  MATS,
  rotDesc,
  siteGroup,
  slopeSlabX,
  worldOf,
} from './site_base.js';
// today (phase 0) the hut is lemon yellow with white window frames (Falko's photos of 26.10.2026); ochre with dark frames as planned
todayLook(MATS.ochre, 0xe4c02a, 0xc8903c);
const FRAME = todayLook(plain({ color: 0x6a3f2b, roughness: 0.7 }), 0xeeede6, 0x6a3f2b);
import {
  keysBegin,
  keysSkip,
  KM,
  interiorNoShadow,
  PAL,
  paletteize,
  plant,
  pot,
  put,
  rng,
  twin,
} from './garten_kit.js';
import { fertig, huetteDinge } from './details_haus2.js'; // natur-haus2
import { rausch, satz } from './details_haus2_netz.js'; // natur-haus2
import { ziegel } from './details_haus2_dinge.js'; // natur-haus2
// the atelier's floor: its own copy of the bungalow's (the same shader program), so the interior styles can change it (garden/atelier.js)
export const ATF = twin(KM.floor);
keysBegin();
bldBegin('holzhaus', 'Holzhaus', BLD.holzhaus.c, { short: 'Holzhaus', pad: 0.25 });
// ===== C: Holzhaus (3,0 × 3,6 m, an der Ostgrenze ausgerichtet; Pfosten auf Betonsteinen, Fensterband West, Pultdach mit grünen
// Biberschwanz-Schindeln, alte Busluke, Fassade ocker). Seit 23.10.2026 (Falko): Tür nach Norden, das Dach fällt nach Westen ab; innen ein Atelier
// (Töpfern, Malen, Schaukelstuhl, Klappsofa als Gästebett) – eingerichtet in garden/atelier.js (feat/einrichtung); hier Hülle, Boden und außen =====
// Where it stands (30.10.2026): Falko's photos of 26.10.2026 see the yellow hut south-west of the greenhouse, 7–9 m from the confirmed
// standpoints 7256–7259 west of it – not at the east fence (site.js bld, docs/plans/garten_fotos_abgleich.md). On the photos it is smaller
// (about 2.8 × 2.3 m) than here; the shell keeps its size, the atelier inside is laid out for it.
// local frame (az 106): +x ≈ east, +y ≈ north
{
  const b = BLD.holzhaus,
    g = siteGroup(b),
    R = rng(1966),
    PH0 = PH,
    PE0 = PH_END;
  const hx = b.L / 2,
    hy = b.W / 2,
    zf = 0.35,
    zL = zf + 2.2,
    zH = zL + 0.32,
    T = 0.08,
    L = 0.014;
  const r = rotDesc(b);
  const zTop = x => zL + ((zH - zL) * (x + hx)) / (2 * hx); // low in the west (window band), high at the boundary in the east
  const GL = (id, lx, ly, z, f, o = {}) => {
    const w = worldOf(b, lx, ly);
    return placeGLB(id, Object.assign({ x: w[0], y: w[1], z, face: faceOf(b, f) }, o));
  };
  // natur-haus2 (22.12.2026): three bearers on nine blocks carry the floor (before: short posts under its edges, nothing under the middle)
  for (const x of [-hx + 0.15, 0, hx - 0.15]) {
    for (const y of [-hy + 0.15, 0, hy - 0.15]) gB(g, x - 0.12, x + 0.12, y - 0.12, y + 0.12, 0, 0.2, MAT.conc);
    gB(g, x - 0.05, x + 0.05, -hy + 0.02, hy - 0.02, 0.2, zf - 0.05, MAT.kvh, { grain: 'y' });
  }
  gB(g, -hx, hx, -hy, hy, zf - 0.05, zf, MAT.plank, { grain: 'x', cast: false });
  const DN = { a0: -1.3, a1: -0.45, s: zf, h: zf + 2.0 }; // door in the north wall, west of the greenhouse
  const OPS = {
    W: [{ a0: -1.5, a1: 1.5, s: zf + 0.95, h: zf + 2.05 }],
    N: [DN],
    S: [{ a0: -1.2, a1: -0.6, s: zf + 1.05, h: zf + 1.65 }],
  };
  // echt-bauen passung: the walls for what is built on
  hauswaende('holzhaus', b, [
    ['y', -hx, -hy, hy, -1, 'wand', OPS.W],
    ['y', hx, -hy, hy, 1, 'wand'],
    ['x', hy, -hx, hx, 1, 'wand', OPS.N],
    ['x', -hy, -hx, hx, -1, 'wand', OPS.S],
  ]);
  // outer walls (ochre boards) and inner pale lining, all with the same openings
  lw(g, 'y', -hy, hy, -hx, -hx + T - L, zf, zL, OPS.W, MATS.ochre, { grain: 'z' });
  lw(g, 'y', -hy + T, hy - T, -hx + T - L, -hx + T, zf, zL, OPS.W, MATS.pale, { grain: 'z', cast: false });
  lw(g, 'y', -hy, hy, hx - T + L, hx, zf, zH, [], MATS.ochre, { grain: 'z' });
  lw(g, 'y', -hy + T, hy - T, hx - T, hx - T + L, zf, zH, [], MATS.pale, { grain: 'z', cast: false });
  for (const sy of [-1, 1]) {
    const t0 = sy > 0 ? hy - T + L : -hy,
      t1 = sy > 0 ? hy : -hy + T - L,
      i0 = sy > 0 ? hy - T : -hy + T - L,
      i1 = sy > 0 ? hy - T + L : -hy + T;
    const ops = sy > 0 ? OPS.N : OPS.S;
    lw(g, 'x', -hx + T - L, hx - T + L, t0, t1, zf, zL, ops, MATS.ochre, { grain: 'z' });
    ltrap(g, 'x', -hx + T - L, hx - T + L, t0, t1, zL, zL, zTop(hx - T), MATS.ochre);
    lw(g, 'x', -hx + T, hx - T, i0, i1, zf, zL, ops, MATS.pale, { grain: 'z', cast: false });
    ltrap(g, 'x', -hx + T, hx - T, i0, i1, zL, zL, zTop(hx - T), MATS.pale);
  }
  gB(g, -hx + T, hx - T, -hy + T, hy - T, zf, zf + 0.02, ATF, { grain: 'x', cast: false }); // the atelier's own floor (styles)
  // Fensterband West: alter Holzrahmen dunkelbraun, 3 Felder; kleines Fenster Süd; Türzarge Nord, Tritt davor
  lwin(g, 'y', -1.5, 1.5, -hx + T / 2, zf + 0.95, zf + 2.05, {
    frame: FRAME,
    fw: 0.06,
    depth: T + 0.02,
    mull: [-0.5, 0.5],
  });
  lwin(g, 'x', -1.2, -0.6, -hy + T / 2, zf + 1.05, zf + 1.65, { frame: FRAME, fw: 0.05, depth: T + 0.02 });
  ljamb(g, 'x', DN.a0, DN.a1, hy - T, hy + 0.005, zf, zf + 2.0, FRAME);
  // natur-haus2: sills outside, sloping out over the boards; corner boards over the ends of the cladding
  beam([-hx - 0.032, -1.55, zf + 0.935], [-hx - 0.032, 1.55, zf + 0.935], 0.09, 0.024, FRAME, { parent: g }).rotateZ(
    -0.12
  );
  beam([-1.25, -hy - 0.028, zf + 1.036], [-0.55, -hy - 0.028, zf + 1.036], 0.08, 0.022, FRAME, { parent: g }).rotateZ(
    0.12
  );
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const X = sx * hx,
        Y = sy * hy,
        lo = (p, q) => [Math.min(p, q), Math.max(p, q)];
      gB(g, ...lo(X, X + sx * 0.018), ...lo(Y - sy * 0.09, Y + sy * 0.018), zf - 0.02, sx > 0 ? zH : zL, MATS.ochre, {
        grain: 'z',
      });
      gB(g, ...lo(X - sx * 0.09, X), ...lo(Y, Y + sy * 0.018), zf - 0.02, zTop(sx > 0 ? X - 0.09 : X), MATS.ochre, {
        grain: 'z',
      });
    }
  gB(g, DN.a0 - 0.1, DN.a1 + 0.1, hy, hy + 0.5, 0.17, zf - 0.03, MAT.plank, { grain: 'x' });
  gB(g, DN.a0 - 0.1, DN.a1 + 0.1, hy, hy + 0.5, 0, 0.17, MAT.conc); // Tritt
  // roof: rafters along x (low at -x / garden side, high at +x / boundary), OSB, shingles, old bus roof hatch; gutter on the low west eave
  const ov = 0.42,
    nR = 8;
  for (let i = 0; i < nR; i++) {
    const y = -hy - 0.1 + (i * (b.W + 0.2)) / (nR - 1);
    beam([-hx - ov, y, zTop(-hx - ov) + 0.06], [hx + ov, y, zTop(hx + ov) + 0.06], 0.05, 0.12, MAT.kvh, { parent: g });
    // natur-haus2: boards between the rafters close the eaves (before one saw through under the roof)
    if (i < nR - 1) {
      const y0 = Math.max(-hy, y + 0.025),
        y1 = Math.min(hy, y + (b.W + 0.2) / (nR - 1) - 0.025);
      gB(g, -hx, -hx + 0.02, y0, y1, zL, zL + 0.118, MATS.ochre, { grain: 'y' });
      gB(g, hx - 0.02, hx, y0, y1, zH, zH + 0.118, MATS.ochre, { grain: 'y' });
    }
  }
  for (const sy of [-1, 1]) {
    // … and one along each gable, up to the roof's boards; the verge boards cover the edge of the sheathing
    beam([-hx, sy * (hy - 0.01), zL + 0.058], [hx, sy * (hy - 0.01), zH + 0.058], 0.02, 0.118, MATS.ochre, {
      parent: g,
    });
    beam(
      [-hx - ov - 0.01, sy * (hy + 0.161), zTop(-hx - ov - 0.01) + 0.072],
      [hx + ov + 0.02, sy * (hy + 0.161), zTop(hx + ov + 0.02) + 0.072],
      0.022,
      0.15,
      MAT.kvh,
      { parent: g }
    );
  }
  gB(g, hx + ov, hx + ov + 0.022, -hy - 0.15, hy + 0.15, zTop(hx + ov) + 0.0, zTop(hx + ov) + 0.145, MAT.kvh, {
    grain: 'y',
  });
  const rw = b.L + 2 * ov,
    dz = zTop(hx + ov) - zTop(-hx - ov);
  slopeSlabX(g, 0, 0, (zH + zL) / 2 + 0.13, rw, b.W + 0.3, 0.022, dz, MAT.osb);
  {
    // garten-umbau2: the shingles' rows lie level – u along the eaves, v up the slope (towards +x), in metres (slopeSlabX lays the
    // picture for boards: its rows ran up the slope)
    const me = slopeSlabX(g, 0, 0, (zH + zL) / 2 + 0.155, rw + 0.07, b.W + 0.4, 0.02, dz, MATS.shingle),
      p = me.geometry.attributes.position,
      uv = me.geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i), p.getX(i) + p.getY(i));
  }
  {
    const hx0 = 0.3,
      hy0 = 0.35,
      zt = zTop(hx0) + 0.33;
    gB(g, hx0 - 0.33, hx0 + 0.33, hy0 - 0.28, hy0 + 0.28, zt - 0.12, zt, MATS.gold);
    gB(g, hx0 - 0.3, hx0 + 0.3, hy0 - 0.25, hy0 + 0.25, zt - 0.11, zt + 0.01, MAT.glass, { cast: false });
    gB(g, hx0 - 0.31, hx0 + 0.31, hy0 - 0.02, hy0 + 0.02, zt - 0.005, zt + 0.015, MAT.steel, { cast: false });
    gB(g, hx0 - 0.02, hx0 + 0.02, hy0 - 0.26, hy0 + 0.26, zt - 0.005, zt + 0.015, MAT.steel, { cast: false });
  }
  // natur-haus2: the gutter falls 1 cm a metre to its outlet at the south end; from there a swan neck back to the wall and the pipe down at the corner,
  // held by clamps (before: level, without an outlet, the pipe hanging free 40 cm before the wall). Today the water runs out over a stone, from phase 1
  // on into the rain barrel (planned: the photos of 26.10.2026 show none at the hut)
  {
    const S = satz(425),
      T0 = satz(426),
      T1 = satz(427),
      gx = -hx - ov - 0.052,
      gz = y => zTop(-hx - ov) + 0.05 - 0.011 * (hy + 0.14 - y),
      zink = (x, y, z) => {
        const q = 0.26 + 0.13 * rausch(y * 5 + x * 9, z * 11);
        return [q, q * 1.03, q * 1.05];
      },
      y0 = -hy - 0.16,
      y1 = hy + 0.16;
    S.tuch(
      24,
      8,
      (u, v) => {
        const y = y1 + (y0 - y1) * u,
          a = Math.PI * (1 + v);
        return [gx + Math.cos(a) * 0.058, y, gz(y) + Math.sin(a) * 0.058];
      },
      zink,
      { k: 'b', j: 0 }
    );
    for (const e of [-1, 1])
      S.rohr(
        [
          [gx + e * 0.058, y1, gz(y1)],
          [gx + e * 0.058, y0, gz(y0)],
        ],
        0.0055,
        zink,
        { k: 'b', seg: 6 }
      );
    for (const y of [y0, y1])
      S.tuch(
        6,
        2,
        (u, v) => [gx + Math.cos(Math.PI * (1 + u)) * 0.058 * v, y, gz(y) + Math.sin(Math.PI * (1 + u)) * 0.058 * v],
        zink,
        { k: 'b' }
      );
    // brackets at every other rafter
    for (let i = 0; i < nR; i += 1) {
      const y = -hy - 0.1 + (i * (b.W + 0.2)) / (nR - 1) + 0.04,
        P = [[-hx - ov + 0.12, y, zTop(-hx - ov + 0.12) + 0.123]];
      for (let q = 0; q <= 8; q++) {
        const a = Math.PI * (2 - q / 8);
        P.push([gx + Math.cos(a) * 0.063, y, gz(y) + Math.sin(a) * 0.063]);
      }
      if (i % 2 === 0) S.rohr(P, 0.005, 0x6f7578, { k: 'b', seg: 4 });
    }
    // outlet, swan neck, pipe
    const yp = -hy + 0.055,
      xw = -hx - 0.062,
      zo = gz(yp) - 0.05;
    S.rohr(
      [
        [gx, yp, zo + 0.02],
        [gx, yp, zo - 0.05],
        [gx + 0.05, yp, zo - 0.11],
        [xw - 0.05, yp, zo - 0.33],
        [xw, yp, zo - 0.4],
        [xw, yp, 1.16],
      ],
      0.036,
      zink,
      { k: 'b', seg: 10 }
    );
    for (const [P, z] of [
      [S, 1.95],
      [S, 1.3],
      [T0, 0.5],
    ]) {
      P.rohr(
        Array.from({ length: 12 }, (_, i) => [
          xw + Math.cos((i / 12) * 6.283) * 0.039,
          yp + Math.sin((i / 12) * 6.283) * 0.039,
          z,
        ]),
        0.006,
        0x757b7e,
        { k: 'b', seg: 4, zu: true }
      );
      P.stab([xw + 0.035, yp, z], [-hx + 0.005, yp, z], 0.012, 0.012, 0x757b7e, { k: 'b' });
    }
    T0.rohr(
      [
        [xw, yp, 1.18],
        [xw, yp, 0.24],
        [xw - 0.03, yp, 0.17],
        [xw - 0.13, yp - 0.01, 0.125],
      ],
      0.036,
      zink,
      { k: 'b', seg: 10 }
    );
    T0.an({ x: xw - 0.27, y: yp - 0.01, dreh: 8 }, () => {
      T0.kasten(
        -0.2,
        0.17,
        -0.14,
        0.14,
        -0.02,
        0.05,
        (x, y, z) => {
          const q = 0.2 + 0.16 * rausch(x * 21 + 3, y * 21) - (Math.abs(y) < 0.05 && z > 0.04 ? 0.06 : 0);
          return [q, q * 0.99, q * 0.86];
        },
        { w: 0.012 }
      );
    });
    T1.rohr(
      [
        [xw, yp, 1.18],
        [xw, yp, 1.14],
        [xw - 0.04, yp, 1.06],
        [xw - 0.17, yp, 0.99],
      ],
      0.036,
      zink,
      { k: 'b', seg: 10 }
    );
    fertig(g, S, { name: 'huette:rinne', fern: 0.35 });
    phase(0, 1);
    fertig(g, T0, { name: 'huette:rohr0', fern: 0.3 });
    phase(1);
    fertig(g, T1, { name: 'huette:rohr1', fern: 0.3 });
    GL('rain_barrel', xw - 0.29, yp + 0.03, 0, 0);
    phase(PH0, PE0);
  }
  // ---- the hut of today (construction phase 0, Falko's photos 7240–7243, 7255–7259 of 26.10.2026): the lower part of the south wall
  // clad with bare boards, a stepladder at the north wall beside the door, an OSB board leaning against the west wall, offcuts and an old
  // corrugated sheet on the roof, the PV module lying nearly flat on a low frame in the grass west of the hut ----
  phase(0, 1);
  {
    const osb = MAT.osb,
      alu = MAT.alu;
    // bare boards on the south wall below the window, 1 m high – natur-haus2: board by board on battens, sawn at different times and lengths,
    // greyer where the rain gets, with their screws
    {
      const S = satz(428),
        ton = [0xc9ab7c, 0xb99a70, 0xd2b88c, 0xa99478, 0xbfa27a];
      for (const x of [-1.38, -0.46, 0.46, 1.38])
        S.kasten(x - 0.025, x + 0.025, -hy - 0.026, -hy + 0.002, 0.07, 1.1, 0x8f7d62);
      for (let i = 0; i < 9; i++) {
        const z0 = 0.075 + i * 0.1155,
          st = [0.46, -0.46, null, 0.46, null, -0.46, 0.46, null, -0.46][i],
          teile =
            st === null
              ? [[-hx + S.z(0, 0.03), hx - S.z(0, 0.05)]]
              : [
                  [-hx + S.z(0, 0.03), st - 0.002],
                  [st + 0.003, hx - S.z(0, 0.05)],
                ];
        for (const [x0, x1] of teile) {
          const f = ton[Math.floor(S.r() * 5)],
            k = S.z(-0.0035, 0.0035),
            q = S.z(0, 30),
            A = [(f >> 16) & 255, (f >> 8) & 255, f & 255].map(v => Math.pow(v / 255, 2.2));
          S.tuch(
            Math.max(2, Math.round((x1 - x0) * 7)),
            2,
            (u, v) => [
              x0 + (x1 - x0) * u,
              -hy - 0.047 + 0.0025 * Math.sin(u * 5 + q),
              z0 + v * 0.109 + k * (u - 0.5) * 2 + 0.001 * Math.sin(u * 17 + q),
            ],
            (x, y, z) => {
              const m = 0.78 + 0.34 * rausch(x * 2.1 + q, z * 55),
                grau = Math.min(1, 0.22 + 0.55 * rausch(x * 1.7 + q, z * 9) + (z < 0.3 ? 0.35 : 0)),
                l = (A[0] + A[1] + A[2]) / 3;
              return A.map((c, j) => (c + (l * [0.84, 0.82, 0.76][j] - c) * grau) * m);
            },
            { dicke: 0.02, j: 0.05 }
          );
          S.kasten(x0, x1, -hy - 0.046, -hy - 0.027, z0 + 0.002, z0 + 0.106, f, { j: 0.1 });
          for (const x of [-1.38, -0.46, 0.46, 1.38])
            if (x > x0 - 0.03 && x < x1 + 0.03)
              for (const dz of [0.03, 0.08])
                S.rund(
                  [Math.min(x1 - 0.02, Math.max(x0 + 0.02, x)), -hy - 0.0465, z0 + dz],
                  [Math.min(x1 - 0.02, Math.max(x0 + 0.02, x)), -hy - 0.0505, z0 + dz],
                  0.0045,
                  0.004,
                  0x6a5a4c,
                  { k: 'b', seg: 6 }
                );
        }
      }
      fertig(g, S, { name: 'huette:schalung', fern: 0.45, schatten: false });
    }
    // the stepladder in front of the north wall, east of the door (two frames, five treads, splayed)
    {
      const x0 = 0.35,
        y0 = hy + 0.32,
        hL = 1.45,
        spread = 0.38;
      for (const sx of [-0.22, 0.22]) {
        beam([x0 + sx, y0 - spread, 0], [x0 + sx, y0 - 0.03, hL], 0.04, 0.02, alu, { parent: g });
        beam([x0 + sx, y0 + spread, 0], [x0 + sx, y0 + 0.03, hL], 0.04, 0.02, alu, { parent: g });
      }
      for (let k = 1; k <= 5; k++) {
        const z = (k / 6) * hL,
          y = y0 - spread * (1 - z / hL);
        gB(g, x0 - 0.22, x0 + 0.22, y - 0.05, y + 0.05, z - 0.015, z + 0.015, alu, { cast: false });
      }
      gB(g, x0 - 0.24, x0 + 0.24, y0 - 0.12, y0 + 0.12, hL, hL + 0.03, alu);
    }
    // the OSB board against the west wall at its north end, foot 25 cm out
    // (natur-haus2: its upper edge touches the window's frame, its foot stands on the ground – it hung 3 cm before the one and 2 cm in the other)
    put(g, new THREE.BoxGeometry(0.018, 2.3, 0.62), osb, -hx - 0.1595, hy - 0.55, 1.151, { rz: -0.1225 });
    // offcuts and an old corrugated sheet on the roof (they are weighted down there)
    for (const [y, x0, x1, w] of [
      [hy - 0.35, -hx - 0.2, hx - 0.3, 0.14],
      [hy - 0.62, -hx + 0.1, hx - 0.6, 0.12],
      [0.2, -hx - 0.1, 0.4, 0.16],
    ])
      beam([x0, y, zTop(x0) + 0.181], [x1, y, zTop(x1) + 0.181], w, 0.03, MAT.weather, { parent: g });
    // (natur-haus2: all of it lies on the shingles, before it hovered 2–3 cm over them; three bricks hold the sheet)
    slopeSlabX(g, 0.35, -0.75, zTop(0.35) + 0.173, 1.4, 1.0, 0.012, ((zH - zL) * 1.4) / (2 * hx), MAT.galv);
    {
      const S = satz(429);
      for (const [x, y, a] of [
        [-0.15, -1.1, 20],
        [0.42, -0.62, -35],
        [0.92, -1.02, 70],
      ])
        S.an({ x, y, z: zTop(x) + 0.18, neig: (-Math.atan((zH - zL) / (2 * hx)) * 180) / Math.PI }, () =>
          S.an({ dreh: a }, () => ziegel(S))
        );
      fertig(g, S, { name: 'huette:ziegel', fern: 0.14 });
    }
    // the PV module: on a low frame, tilted 8° (east edge lower), west of the hut's south half (photos 7257–7259); ≥ 2.5 m off the
    // tractor's drive to the log yard (test v16d:bridge, garten)
    {
      const px = -hx - 1.2,
        py = -0.6,
        Lp = 1.7,
        Wp = 1.0,
        ang = 0.14;
      put(
        g,
        new THREE.BoxGeometry(Lp, 0.035, Wp),
        [MAT.alu, MAT.alu, KM.pvCells, MAT.alu, MAT.alu, MAT.alu],
        px,
        py,
        0.2,
        {
          rx: ang,
          ry: Math.PI / 2,
          order: 'YXZ',
        }
      );
      for (const sy of [-1, 1])
        for (const sx of [-1, 1])
          gB(
            g,
            px + sx * 0.42 - 0.025,
            px + sx * 0.42 + 0.025,
            py + sy * 0.7 - 0.025,
            py + sy * 0.7 + 0.025,
            0,
            0.2 - sx * 0.06,
            alu,
            {
              cast: false,
            }
          );
      lcol(r, px - Wp / 2, px + Wp / 2, py - Lp / 2, py + Lp / 2, 0, 0.32, 'pv');
    }
  }
  phase(1); // from construction phase 1 the PV module stands on its stand south of the hut (below)
  // PV module on a ground stand south of the hut (it charges the battery inside): tilted 30° to the south on aluminium legs, cable to the
  // hut's south wall. Not west of the hut any more: on its stand it stood in the tractor's drive past the pavilion to the log yard
  // (test v16d:bridge), now ≥ 3 m clear of that line
  {
    const px = -0.4,
      py = -hy - 2.3,
      ang = 0.52,
      Lp = 1.7,
      Wp = 1.0,
      z0 = 0.32,
      dy = (Lp / 2) * Math.cos(ang),
      dz = (Lp / 2) * Math.sin(ang);
    const panel = put(
      g,
      new THREE.BoxGeometry(Wp, 0.035, Lp),
      [MAT.alu, MAT.alu, KM.pvCells, MAT.alu, MAT.alu, MAT.alu],
      px,
      py,
      z0 + dz + 0.02,
      {
        rx: ang,
      }
    );
    // junction box and two cross rails on the back
    for (const [w, h, d, x, z] of [
      [0.16, 0.03, 0.1, 0, -0.45],
      [Wp - 0.1, 0.03, 0.04, 0, -0.3],
      [Wp - 0.1, 0.03, 0.04, 0, 0.35],
    ]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), w < 0.2 ? MAT.black : MAT.alu);
      m.position.set(x, -0.03, z);
      m.castShadow = true;
      // natur-szenen: they come and go with their panel – merged without its phase (render/zmerge.js) they hung in the air today
      Object.assign(m.userData, panel.userData);
      panel.add(m);
    }
    for (const sx of [-1, 1]) {
      const x = px + sx * (Wp / 2 - 0.08);
      beam([x, py - dy + 0.05, 0], [x, py - dy + 0.05, z0 + 0.03], 0.04, 0.04, MAT.alu, { parent: g });
      beam([x, py + dy - 0.05, 0], [x, py + dy - 0.05, z0 + 2 * dz - 0.02], 0.04, 0.04, MAT.alu, { parent: g });
      beam([x, py - dy + 0.05, 0.05], [x, py + dy - 0.05, z0 + 2 * dz - 0.12], 0.03, 0.03, MAT.alu, { parent: g });
      gB(g, x - 0.08, x + 0.08, py - dy - 0.03, py - dy + 0.13, 0, 0.04, MAT.conc, { cast: false });
      gB(g, x - 0.08, x + 0.08, py + dy - 0.13, py + dy + 0.03, 0, 0.04, MAT.conc, { cast: false });
    }
    beam([px + 0.4, py + dy - 0.05, 0.5], [px + 0.5, py + dy - 0.05, 0.03], 0.012, 0.012, MAT.black, { parent: g });
    beam([px + 0.5, py + dy - 0.05, 0.02], [0.3, -hy - 0.02, 0.02], 0.014, 0.014, MAT.black, { parent: g });
    beam([0.3, -hy - 0.02, 0.02], [0.3, -hy - 0.02, zf], 0.014, 0.014, MAT.black, { parent: g });
    lcol(r, px - Wp / 2, px + Wp / 2, py - dy, py + dy, 0, z0 + 2 * dz, 'pv');
  }
  phase(PH0, PE0);
  // ===================== inside: the atelier (feat/einrichtung, garden/atelier.js) – until 23.10.2026 Sarah's potting hut here =====================
  // the hut's seven models inside are gone (bench crate, lantern, books, basket, chair, side table, crate): their key numbers stay taken
  keysSkip(['crate', 'lantern_t', 'books', 'basket', 'desk_chair', 'side_table', 'crate']);
  // ---- collision, floors ----
  lwalk(r, -hx + T, hx - T, -hy + T, hy - T, zf + 0.02);
  lwalk(r, DN.a0, DN.a1, hy - T - 0.01, hy + 0.01, zf + 0.02);
  lwalk(r, DN.a0 - 0.1, DN.a1 + 0.1, hy + 0.01, hy + 0.5, zf - 0.03, 'wood');
  lwc(r, 'y', -hy, hy, -hx - 0.01, -hx + T, 0, zL);
  lwc(r, 'y', -hy, hy, hx - T, hx + 0.01, 0, zH);
  lwc(r, 'x', -hx, hx, hy - T, hy + 0.01, zf, zH, [{ a0: DN.a0, a1: DN.a1, s: zf - 0.1, h: zf + 2.0 }]);
  lwc(r, 'x', -hx, hx, -hy - 0.01, -hy + T, 0, zH);
  lcol(r, -hx, hx, -hy, hy, 0, 0.24, 'base');
  lwalk(r, -hx + T, hx - T, -hy + T, hy - T, zL); // the roof as a surface: keeps the shoulder camera inside
  // door: hinged at the west jamb, opens outwards (north)
  // a wreath of dried herbs and rose hips on the outside of the door (the leaf's −Z face looks north)
  // (natur-haus2: the boards' joints are in the paint's picture – the black strips over them flickered –, two strap hinges as a shed has)
  const leafH = boardLeaf(0.85, 1.98, { mat: MATS.ochre, boards: false });
  for (const z of [0.28, 1.66]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.036, 0.005), MAT.blacksteel);
    band.position.set(0.29, z, -0.0325);
    leafH.add(band);
    const rolle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.07, 8), MAT.blacksteel);
    rolle.position.set(0.004, z, -0.038);
    leafH.add(rolle);
  }
  {
    const wr = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 6, 20), KM.herbDry);
    wr.position.set(0.42, 1.5, -0.05);
    leafH.add(wr);
    const hips = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      hips.push(
        new THREE.SphereGeometry(0.018, 6, 5).translate(0.42 + Math.cos(a) * 0.12, 1.5 + Math.sin(a) * 0.12, -0.075)
      );
    }
    leafH.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(hips), KM.red));
  }
  ldoor('holzhaus', b, leafH, {
    lx: DN.a0,
    ly: hy - 0.03,
    dir: [1, 0],
    w: 0.85,
    sign: 1,
    z0: zf + 0.01,
    z1: zf + 1.99,
  });
  // a long flower box under the window band (west), on two brackets – planned, not there today (photos 26.10.2026)
  planned(g, () => {
    const bx = -hx - 0.02,
      bz = zf + 0.78;
    gB(g, bx - 0.2, bx, -1.25, 1.25, bz, bz + 0.16, MAT.larch);
    for (const y of [-0.9, 0.9])
      gB(g, bx - 0.16, bx, y - 0.02, y + 0.02, bz - 0.14, bz, MAT.blacksteel, { cast: false });
    for (let i = 0; i < 8; i++)
      plant(g, bx - 0.1, -1.1 + i * 0.315, bz + 0.14, 0.2, i % 3 === 1 ? 'herb' : 'geranium', R);
  });
  // outside the south wall: the hose reel on the wall, a wheelbarrow with soil parked below the small window; the geraniums by the step and
  // the boot scraper – all planned (from phase 1): the photos of 26.10.2026 show bare boards there and a stepladder by the door
  phase(1);
  GL('hose_reel', 0.62, -hy - 0.13, 0.75, 90, { h: 0.5, col: false });
  {
    const wg = new THREE.Group();
    wg.position.copy(V(-0.55, -hy - 0.75, 0));
    wg.rotation.y = 0.35;
    g.add(wg);
    // tray (four tilted sides and a bottom), wheel at the front (+x), handles and legs at the back
    gB(wg, -0.3, 0.3, -0.25, 0.25, 0.36, 0.38, KM.enamelGreen);
    for (const sgn of [-1, 1]) {
      put(wg, new THREE.BoxGeometry(0.66, 0.24, 0.015), KM.enamelGreen, 0, sgn * 0.3, 0.49, { rx: sgn * 0.3 });
      put(wg, new THREE.BoxGeometry(0.015, 0.24, 0.6), KM.enamelGreen, sgn * 0.34, 0, 0.49, { rz: -sgn * 0.35 });
    }
    put(wg, new THREE.SphereGeometry(0.26, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), MAT.soil, 0, 0, 0.42, {
      s: [1.1, 0.45, 0.85],
    });
    put(wg, new THREE.TorusGeometry(0.15, 0.045, 8, 18), MAT.black, 0.52, 0, 0.2, { rx: 0, cast: true });
    put(wg, new THREE.CylinderGeometry(0.04, 0.04, 0.12, 10), MAT.steel, 0.52, 0, 0.2, { rx: Math.PI / 2 });
    for (const sgn of [-1, 1]) {
      beam([0.52, sgn * 0.06, 0.2], [-0.75, sgn * 0.27, 0.55], 0.03, 0.04, MAT.oak, { parent: wg });
      beam([-0.25, sgn * 0.2, 0.36], [-0.3, sgn * 0.22, 0.0], 0.025, 0.025, MAT.steel, { parent: wg });
    }
    lcol(r, -1.1, 0.05, -hy - 1.1, -hy - 0.4, 0, 0.6, 'barrow');
  }
  // geraniums in pots beside the step, a boot scraper
  for (const [x, y, sz] of [
    [DN.a0 - 0.32, hy + 0.22, 0.13],
    [DN.a1 + 0.28, hy + 0.2, 0.11],
  ]) {
    const zs = pot(g, x, y, 0, sz, sz * 1.3);
    plant(g, x, y, zs, sz * 2.2, 'geranium', R);
  }
  gB(g, DN.a1 + 0.12, DN.a1 + 0.14, hy + 0.55, hy + 0.85, 0, 0.12, MAT.blacksteel, { cast: false });
  phase(PH0, PE0);
  INSIDE.push({ b, hx, hy, ox: 0, oy: 0, z0: zf - 0.1, z1: zH + 0.4, name: 'Atelier' }); // feat/einrichtung: the hut is an atelier
  FOOT.push({ b, hx: hx + 0.1, hy: hy + 0.1, ox: 0, oy: 0 });
  interiorNoShadow(
    g,
    (x, y, z) => z > zf + 0.03 && z < zL - 0.05 && Math.abs(x) < hx - T - 0.02 && Math.abs(y) < hy - T - 0.02
  );
  // natur-haus2: the hut's zinc gutter and its bare boards are nets of their own now – their two swatches stay taken in the palette, so those of the
  // buildings built after this one keep their places (test/unit/garten_huelle.test.mjs: vertex for vertex)
  for (const m of [MATS.gold, MAT.steel, MAT.zinc, { color: new THREE.Color(0xd8bf8e), roughness: 0.85, metalness: 0 }])
    PAL.uv(m);
  paletteize(g, []);
  huetteDinge(b, r, { zf, zTop }); // natur-haus2: bench and cat, paint, nesting box, nettles, traces (garden/details_haus2.js)
}

bldEnd(BLD.holzhaus);
