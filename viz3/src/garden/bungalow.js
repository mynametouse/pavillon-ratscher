import * as THREE from 'three';
import { V } from '../core/head.js';
import { plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { beam, bldBegin, bldEnd, cyl, PH, PH_END, phase, tagPh } from '../core/geo.js';
import { placeGLB } from '../pavilion/interior.js';
import {
  planned,
  BLD,
  faceOf,
  FOOT,
  gB,
  hauswaende, // echt-bauen passung
  INSIDE,
  lbox,
  lcol,
  ldoor,
  ljamb,
  lwalk,
  lwin,
  MATS,
  rotDesc,
  siteGroup,
  slopeSlab,
  worldOf,
} from './site_base.js';
import { HUELLE } from './huelle.js'; // echt-bauen umbau
import { HAUS1 } from './details_haus1.js'; // natur-haus1
import { HD } from './details_haus1_dinge.js'; // natur-haus1
import { HS } from './details_haus1_stoff.js'; // natur-haus1
import { WOHNEN } from './details_haus1_bungalow.js'; // natur-haus1
import { FENSTERLICHT } from './details_haus1_licht.js'; // natur-haus1
import { BDACH } from './bungalow_dach.js'; // natur-innen
import {
  armchair,
  bareBulb,
  bulbMat,
  curtain,
  GACTS,
  garment,
  GLAMPS,
  GSEATS,
  keysEnd,
  KM,
  mergeGroup,
  mug,
  interiorNoShadow,
  paletteize,
  picture,
  plant,
  put,
  rng,
  soft,
  twin,
  wateringCan,
} from './garten_kit.js';
// feat/einrichtung: the bungalow's own materials (twins: the same shader programs) – the interior styles change their colours; the
// furniture that changes with the style is built by garden/stil_bauten.js into BUNG.anchor
export const BW = {
  wood: twin(MAT.oak),
  sofa: twin(MAT.rust),
  cush: twin(MAT.sage),
  throw: twin(MAT.woolLight),
  rug: twin(MAT.rug),
};
// natur-haus1: a coarse weave on the upholstery, whatever colour the style gives it
BW.sofa.map = KM.velvet.map = HS.gewebe();
export const BUNG = {};
// natur-haus1: what one sees from inside and outside (gutters)
const DBL = { zinc: plain({ color: 0x9aa1a4, metalness: 0.65, roughness: 0.42, side: THREE.DoubleSide }) },
  // aged pine: the larch photo with less red in it – rafters and purlins, the boards on them, the lean-to's posts greyer (out in the rain)
  HOLZ = { sparren: twin(MAT.larch), schalung: twin(MAT.larch), pfosten: twin(MAT.larch) };
HOLZ.sparren.color.setRGB(0.62, 0.7, 0.8);
HOLZ.schalung.color.setRGB(0.86, 0.95, 1.05);
HOLZ.pfosten.color.setRGB(0.6, 0.74, 0.96);
// ===== D: grüner Bungalow (5,0 × 5,0 m) wie der Wohnwagen zur Pforte ausgerichtet: Giebel mit Haustür nach Norden, First Nord–Süd, Hintertür im Südgiebel
// geradeaus gegenüber. Seit 23.10.2026 (Falko) mit Anbau im Osten: eine kleine angebaute Garage, zum Raum ausgebaut – 1 m hinter dem Eingang
// buchtet die linke (östliche) Wand 1,5 m aus, dort steht das Bett. Innen: rechts in der Ecke die Küche, dahinter das Sofa; links der Hintertür ein
// taubenblauer, fast weißer Kleiderschrank, links daneben das Bett; in der Mitte eine nackte Glühbirne. =====
// Where it stands (30.10.2026): the orthophoto of 07.04.2024 (TH DOP) and Falko's photos 7197, 7222–7225, 7237 put it beside the washhouse,
// ~6.7 m further south than before, turned 6° like the washhouse (site.js bld). Beyond the annex in the east an open lean-to with the
// things kept dry (old window sashes, boards, a tarpaulin bundle – photos 7222, 7223: Falko's „das ganze linke seitliche Überdach");
// the front gable's roof runs on as a deep porch over the door.
// local frame (az 0): +x = north (front gable), −x = south (back gable), +y = west, −y = east; walking in from the north: right = west, left = east
const b0 = BLD.bungalow,
  AX1 = b0.L / 2 - 1.0, // annex: north face 1 m behind the front wall
  AY0 = -b0.W / 2 - 1.5, // annex: east face 1.5 m out
  ANX = { hx: (AX1 + b0.L / 2) / 2, hy: 0.75, ox: (AX1 - b0.L / 2) / 2, oy: -b0.W / 2 - 0.75 },
  LT = { y0: AY0 - 0.2, w: 1.3, x0: -b0.L / 2 - 0.1, x1: AX1 - 0.1, z0: 1.98, z1: 1.74 }; // the open lean-to beyond the annex
bldBegin('bungalow', 'Bungalow', b0.c, {
  short: 'Bungalow',
  rects: [
    { c: b0.c, az: b0.az, hx: b0.L / 2 + 0.3, hy: b0.W / 2 + 0.3 },
    { c: worldOf(b0, ANX.ox, ANX.oy), az: b0.az, hx: ANX.hx + 0.15, hy: ANX.hy + 0.15 },
    {
      c: worldOf(b0, (LT.x0 + LT.x1) / 2, LT.y0 - LT.w / 2),
      az: b0.az,
      hx: (LT.x1 - LT.x0) / 2 + 0.1,
      hy: LT.w / 2 + 0.1,
    },
  ],
});
{
  const b = BLD.bungalow,
    g = siteGroup(b),
    R = rng(815);
  const hx = b.L / 2,
    hy = b.W / 2,
    z0 = 0.12,
    zw = 2.15,
    pitch = 0.42,
    zr = zw + hy * pitch,
    T = 0.1,
    L = 0.012,
    zf = 0.14,
    za = 2.0, // annex ceiling (it sits under the eave of the main roof)
    zaw = 2.02; // annex walls outside
  const r = rotDesc(b);
  const W = (lx, ly) => worldOf(b, lx, ly);
  const GL = (id, lx, ly, z, f, o = {}) => {
    const w = W(lx, ly);
    return placeGLB(id, Object.assign({ x: w[0], y: w[1], z, face: faceOf(b, f) }, o));
  };
  // ---- slabs ----
  gB(g, -hx - 0.05, hx + 0.05, -hy - 0.05, hy + 0.05, 0, z0, MAT.conc, { cast: false });
  gB(g, -hx - 0.05, AX1 + 0.05, AY0 - 0.05, -hy - 0.05, 0, z0, MAT.conc, { cast: false });
  // ---- openings: N front gable, S back gable (runs on into the annex), W long side, AE annex east, AN annex north ----
  const DF = { a0: -0.45, a1: 0.45, s: z0, h: 2.02 },
    DB = { a0: -0.4, a1: 0.4, s: z0, h: 2.02 };
  const OPS = {
    N: [DF, { a0: -1.95, a1: -1.15, s: 0.95, h: 1.8 }, { a0: 1.15, a1: 1.95, s: 1.12, h: 1.8 }], // window – door – kitchen window (higher sill)
    S: [DB, { a0: 0.62, a1: 1.32, s: 1.0, h: 1.8 }],
    W: [
      { a0: -1.35, a1: -0.55, s: 1.0, h: 1.8 }, // over the sofa
      { a0: 0.55, a1: 1.35, s: 1.12, h: 1.8 }, // over the kitchen counter
    ],
    AE: [
      { a0: -1.6, a1: -0.9, s: 1.05, h: 1.75 }, // by the bed
      { a0: 0.35, a1: 1.05, s: 0.95, h: 1.75 }, // behind the reading chair
    ],
    AN: [{ a0: -3.5, a1: -2.95, s: 1.15, h: 1.7 }],
  };
  // echt-bauen passung: the walls for what is built on (the back gable and the annex's south wall are one line)
  hauswaende('bungalow', b, [
    ['y', -hx, AY0, hy, -1, 'wand', OPS.S],
    ['y', hx, -hy, hy, 1, 'wand', OPS.N],
    ['x', hy, -hx, hx, 1, 'wand', OPS.W],
    ['x', AY0, -hx, AX1, -1, 'wand', OPS.AE],
    ['y', AX1, AY0, -hy, 1, 'wand', OPS.AN],
    ['x', -hy, AX1, hx, -1, 'wand'],
  ]);
  const wm = MATS.greenBoards;
  // garten-umbau2 (Falko, 15.12.2026, on the roof in the planned state: „Dach sieht aus wie die Holzhütte“): the roof wears the wooden
  // hut's green bitumen scallop shingles – today (photos 26.10.2026) and planned. Their rows lie level: on every slab u runs along the
  // eaves and v up the slope, in metres, counted from the slab's upper edge (so the rows of slabs side by side meet)
  const ROOF = MATS.shingle;
  const roofSlab = (...a) => {
    const me = slopeSlab(...a),
      p = me.geometry.attributes.position,
      uv = me.geometry.attributes.uv,
      len = Math.hypot(a[5], a[7]),
      up = a[7] >= 0 ? -1 : 1;
    for (let i = 0; i < p.count; i++) uv.setXY(i, a[1] + p.getX(i), up * p.getZ(i) + p.getY(i) - len / 2);
    return me;
  };
  // echt-bauen umbau: the walls as data (garden/huelle.js) – built as before, and again with other openings when a draft has them. The
  // rafters rest on the west wall, on the header over the old east wall and on the annex's east wall; the ridge on the two gables.
  const H = HUELLE.haus('bungalow', {
      b,
      g,
      r,
      stil: {
        innen: true,
        schalung: 'z',
        zarge: MATS.white,
        blatt: MATS.white,
        fenster: (G, h, W, o) => fensterKleid(G, W, o, laedenPlatz(W, o)),
      },
    }),
    mitId = (w, ops) => ops.map((o, i) => Object.assign({ id: w + i, art: o.s <= z0 ? 'tuer' : 'fenster' }, o)),
    wand = d => H.wand(Object.assign({ zb: z0, zf }, d)),
    flach = (a0, a1, z) => ({
      a0,
      a1,
      zw: [
        [a0, z],
        [a1, z],
      ],
    }),
    steht = (a0, a1, z1, name, z00 = 0) => ({ a0, a1, z0: z00, z1, name }),
    WW = wand({
      id: 'W',
      name: 'Westwand',
      run: 'x',
      k: 1,
      ...flach(-hx, hx, zw),
      aus: hy,
      inn: hy - T,
      tc: hy - T / 2,
      zs: 1.8,
      traegt: 'sparren',
      last: hy / 2 + 0.45,
      ops: mitId('W', OPS.W),
      innen: [
        steht(-2.38, -0.32, 1.0, 'das Sofa'),
        steht(-0.28, 0.48, 2.1, 'der Ofen'),
        steht(0.53, 2.4, 1.06, 'die Küche'),
        steht(1.4, 2.36, 1.85, 'das Küchenregal', 1.36),
      ],
      aussen: [steht(1.86, 2.36, 1.48, 'Spaten und Rechen')],
    }),
    WE = wand({
      id: 'E',
      name: 'Ostwand',
      run: 'x',
      k: -1,
      ...flach(AX1, hx, zw),
      aus: -hy,
      inn: -hy + T,
      tc: -hy + T / 2,
      zs: 1.8,
      traegt: 'sparren',
      last: hy / 2 + 0.45,
      innen: [steht(1.5, 2.36, 2.02, 'die Garderobe')],
    }),
    WN = wand({
      id: 'N',
      name: 'Vordergiebel',
      run: 'y',
      k: 1,
      ...flach(-hy, hy, zw),
      aus: hx,
      inn: hx - T,
      tc: hx - T / 2,
      zs: 1.8,
      traegt: 'first',
      first: 0,
      last: 0.6,
      ops: mitId('N', OPS.N),
      innen: [
        steht(0.62, 2.4, 1.06, 'die Küche'),
        steht(-0.86, -0.6, 1.2, 'der Lichtschalter', 1.05),
        steht(0.62, 1.13, 1.78, 'das Gewürzbord', 1.2),
      ],
      aussen: [
        steht(0.55, 1.32, 0.98, 'der Gartenstuhl'),
        steht(0.7, 0.86, 2.08, 'die Außenlampe', 1.82),
        steht(-2.24, -1.56, 0.36, 'die Zinkwanne'),
        steht(-1.1, -0.76, 1.46, 'der Besen'),
      ],
    }),
    WS = wand({
      id: 'S',
      name: 'Hintergiebel',
      run: 'y',
      k: -1,
      ...flach(-hy, hy, zw),
      aus: -hx,
      inn: -hx + T,
      tc: -hx + T / 2,
      zs: 1.8,
      traegt: 'first',
      first: 0,
      last: 0.6,
      ops: mitId('S', OPS.S),
      innen: [
        steht(-1.75, -0.49, 2.1, 'der Kleiderschrank'),
        steht(0.56, 1.3, 0.96, 'das Radioschränkchen'),
        steht(-2.24, -1.8, 1.0, 'der Nachttisch'),
      ],
    }),
    // the annex: its south wall in line with the back gable, its east and its north wall – lower
    WAS = wand({
      id: 'AS',
      name: 'Anbau Südwand',
      run: 'y',
      k: -1,
      ...flach(AY0, -hy, zaw),
      aus: -hx,
      inn: -hx + T,
      tc: -hx + T / 2,
      zs: 1.75,
      innen: [steht(AY0 + T, -2.28, 1.18, 'das Bett')],
      aussen: [steht(AY0 + 0.04, -hy - 0.07, 1.06, 'der Holzstapel')],
    }),
    WAE = wand({
      id: 'AE',
      name: 'Anbau Ostwand',
      run: 'x',
      k: -1,
      ...flach(-hx, AX1, zaw),
      aus: AY0,
      inn: AY0 + T,
      tc: AY0 + T / 2,
      zs: 1.75,
      traegt: 'sparren',
      last: 0.9,
      ops: mitId('AE', OPS.AE),
      innen: [
        steht(-hx + T, -0.38, 0.78, 'das Bett'),
        steht(0.24, 1.0, 0.9, 'der Sessel'),
        steht(1.05, 1.4, 1.75, 'die Stehlampe'),
      ],
      aussen: [
        steht(-1.92, -0.98, 1.36, 'die alten Fensterflügel'),
        steht(-0.42, 0.62, 1.12, 'die alten Fensterflügel'),
        steht(-2.44, -2.0, 1.72, 'die Bretter'),
      ],
    }),
    WAN = wand({
      id: 'AN',
      name: 'Anbau Nordwand',
      run: 'y',
      k: 1,
      ...flach(AY0, -hy, zaw),
      aus: AX1,
      inn: AX1 - T,
      tc: AX1 - T / 2,
      zs: 1.7,
      ops: mitId('AN', OPS.AN),
      innen: [steht(-3.34, -2.44, 1.05, 'das Bücherregal'), steht(AY0 + T, -3.5, 1.75, 'die Stehlampe')],
    });
  // west wall (full length)
  H.lw(WW, -hx, hx, hy - T + L, hy, z0, zw, wm, { grain: 'x' });
  H.lw(WW, -hx + T, hx - T, hy - T, hy - T + L, zf, zw, KM.wall, { cast: false });
  // east wall: only the stub north of the annex is left
  H.lw(WE, AX1, hx, -hy, -hy + T - L, z0, zw, wm, { grain: 'x' });
  H.lw(WE, AX1 - T, hx - T, -hy + T - L, -hy + T, zf, zw, KM.wall, { cast: false });
  // north (front) gable
  H.lw(WN, -hy + T - L, hy - T + L, hx - T + L, hx, z0, zw, wm, { grain: 'y' });
  H.lw(WN, -hy + T, hy - T, hx - T, hx - T + L, zf, zw, KM.wall, { cast: false });
  // south (back) gable, the annex part lower
  H.lw(WS, -hy, hy - T + L, -hx, -hx + T - L, z0, zw, wm, { grain: 'y' });
  H.lw(WAS, AY0, -hy, -hx, -hx + T - L, z0, zaw, wm, { grain: 'y' });
  H.lw(WS, -hy, hy - T, -hx + T - L, -hx + T, zf, zw, KM.wall, { cast: false });
  H.lw(WAS, AY0 + T, -hy, -hx + T - L, -hx + T, zf, za, KM.wall, { cast: false });
  // annex east and north walls
  H.lw(WAE, -hx, AX1, AY0, AY0 + T - L, z0, zaw, wm, { grain: 'x' });
  H.lw(WAE, -hx + T, AX1 - T, AY0 + T - L, AY0 + T, zf, za, KM.wall, { cast: false });
  H.lw(WAN, AY0, -hy, AX1 - T + L, AX1, z0, zaw, wm, { grain: 'y' });
  H.lw(WAN, AY0 + T, -hy + T, AX1 - T, AX1 - T + L, zf, za, KM.wall, { cast: false });
  // natur-haus1: along the foot a board over the joint between cladding and slab, a little proud: the water drips off before the slab
  for (const [W, a0, a1, g0] of [
    [WW, -hx - 0.02, hx + 0.02, 'x'],
    [WE, AX1, hx + 0.02, 'x'],
    [WN, -hy - 0.02, hy + 0.02, 'y'],
    [WS, -hy, hy + 0.02, 'y'],
    [WAS, AY0 - 0.02, -hy, 'y'],
    [WAE, -hx - 0.02, AX1 + 0.02, 'x'],
    [WAN, AY0 - 0.02, -hy, 'y'],
  ])
    H.lw(
      W,
      a0,
      a1,
      Math.min(W.aus, W.aus + W.k * 0.022),
      Math.max(W.aus, W.aus + W.k * 0.022),
      z0 - 0.015,
      z0 + 0.085,
      MAT.weather,
      {
        grain: g0,
        cast: false,
      }
    );
  // floors, ceilings, the header where the old east wall was opened
  gB(g, -hx + T, hx - T, -hy + T, hy - T, z0, zf, KM.floor, { grain: 'x', cast: false });
  gB(g, -hx + T, AX1 - T, AY0 + T, -hy + T, z0, zf, KM.floor, { grain: 'x', cast: false });
  // natur-innen (Falko, 23.12.2026: „innen Schrägen haben müsste“): no flat ceiling here – the room is open up to the roof (garden/bungalow_dach.js)
  gB(g, -hx + T, AX1 - T, AY0 + T, -hy, za - 0.02, za, KM.ceil, { grain: 'x', cast: false });
  gB(g, -hx + T, AX1 - T, -hy - 0.06, -hy + 0.06, za - 0.07, zw - 0.02, KM.wall, { cast: false });
  // white trim: corner boards, windows with shutters, door linings
  const corner = (x, y, sy, zt) =>
    gB(g, x - 0.02, x + 0.02, sy > 0 ? y - 0.12 : y - 0.02, sy > 0 ? y + 0.02 : y + 0.12, z0, zt, MATS.white, {
      cast: false,
    });
  corner(hx, hy, 1, zw);
  corner(hx, -hy, -1, zw);
  corner(-hx, hy, 1, zw);
  corner(AX1, AY0, -1, zaw);
  corner(-hx, AY0, -1, zaw);
  // what a window wears: frame and pane with a mullion, white louvred shutters open beside it (photos 7210, 7222–7224, 7236), a sill board
  // outside and one inside. The parts one by one, so that each belongs to its opening (echt-bauen umbau)
  function fensterKleid(G, W, o, laeden, teil = (was, fn) => fn()) {
    const { run, tc, aus: tOut, k } = W;
    teil('rahmen', () =>
      lwin(G, run, o.a0, o.a1, tc, o.s, o.h, {
        frame: MATS.white,
        fw: 0.05,
        depth: T + 0.02,
        mull: [(o.a0 + o.a1) / 2],
      })
    );
    if (laeden) teil('laeden', () => laedenOrt(o).forEach(q => laden(G, W, ...q)));
    teil('bank', () => {
      lbox(
        G,
        run,
        o.a0 - 0.04,
        o.a1 + 0.04,
        Math.min(tOut, tOut + 0.06 * k),
        Math.max(tOut, tOut + 0.06 * k),
        o.s - 0.04,
        o.s,
        MATS.white,
        { cast: false }
      );
      // inner sill board
      const ti = tOut - k * T;
      lbox(
        G,
        run,
        o.a0 - 0.03,
        o.a1 + 0.03,
        Math.min(ti, ti - k * 0.13),
        Math.max(ti, ti - k * 0.13),
        o.s - 0.025,
        o.s,
        MATS.white,
        {
          cast: false,
        }
      );
    });
  }
  // where the shutters of a window lie open: a rectangle on either side, or – beside the back door, whose leaf would hit it – one of the
  // window's whole width on the far side (natur-haus1); the last value: on which side of the leaf its hinges are
  const LUFT = 0.03,
    laedenOrt = o => {
      const w = (o.a1 - o.a0) / 2,
        z = [o.s - 0.02, o.h + 0.02];
      if (o.id === 'S1') return [[o.a1 + LUFT, o.a1 + LUFT + 2 * w, ...z, -1]];
      return [
        [o.a0 - w - LUFT, o.a0 - LUFT, ...z, 1],
        [o.a1 + LUFT, o.a1 + w + LUFT, ...z, -1],
      ];
    };
  // a louvred shutter lying open before the wall: two stiles, three rails, slats that throw the rain off, on two black strap hinges
  function laden(G, W, p0, p1, q0, q1, band) {
    const A = { cast: false },
      t = [0.008, 0.036],
      st = 0.045,
      qu = (a0, a1, z0, z1, u = t, m = MATS.white, o = A) => HUELLE.quer(G, W, a0, a1, u[0], u[1], z0, z1, m, o);
    qu(p0, p0 + st, q0, q1, t, MATS.white, {});
    qu(p1 - st, p1, q0, q1, t, MATS.white, {});
    const zm = q0 + (q1 - q0) * 0.52,
      R0 = [
        [q0, q0 + 0.055],
        [zm - 0.02, zm + 0.02],
        [q1 - 0.05, q1],
      ];
    for (const [z0, z1] of R0) qu(p0 + st, p1 - st, z0, z1);
    for (const [a, b] of [
      [R0[0][1], R0[1][0]],
      [R0[1][1], R0[2][0]],
    ]) {
      const n = Math.max(1, Math.round((b - a) / 0.043));
      for (let i = 0; i < n; i++) {
        const z = a + ((i + 0.5) * (b - a)) / n,
          me = qu(p0 + st - 0.004, p1 - st + 0.004, z - 0.0035, z + 0.0035, [0.004, 0.036]);
        if (me) me.rotation[W.run === 'x' ? 'x' : 'z'] = (W.run === 'x' ? -W.k : -W.k) * 0.7;
      }
    }
    const h0 = band > 0 ? p1 : p0;
    for (const z of [R0[0][0] + 0.03, R0[2][0] + 0.02])
      qu(
        Math.min(h0, h0 - band * 0.16),
        Math.max(h0, h0 - band * 0.16) + 0.0,
        z - 0.012,
        z + 0.012,
        [0.036, 0.04],
        MAT.blacksteel
      );
  }
  // a new window gets shutters where they have room beside it: within the wall, clear of the other openings
  function laedenPlatz(W, o) {
    if (o.h - o.s < 0.4) return false;
    return laedenOrt(o).every(
      ([a0, a1, q0, q1]) =>
        a0 > W.a0 + 0.13 &&
        a1 < W.a1 - 0.13 &&
        !o.nachbarn.some(n => a0 < n.a1 + 0.04 && a1 > n.a0 - 0.04 && q0 < n.h && q1 > n.s) &&
        !W.aussen.some(n => a0 < n.a1 && a1 > n.a0 && q0 < n.z1 && q1 > n.z0)
    );
  }
  // natur-haus1: what runs from the shutters' lower hinges down the paint
  const rost = (W, o) => {
    for (const [p0, p1, q0, , band] of laedenOrt(o)) {
      const a = band > 0 ? p1 - 0.03 : p0 + 0.03;
      HAUS1.spur(
        g,
        'rost' + (Math.round(p0 * 10 + 90) % 3),
        (W.k > 0 ? '+' : '-') + (W.run === 'x' ? 'y' : 'x'),
        ...(W.run === 'x' ? [a, W.aus] : [W.aus, a]),
        q0 - 0.075,
        0.03,
        0.15
      );
    }
  };
  for (const W of [WN, WS, WW, WAE, WAN])
    for (const o of W.ops) {
      const { run, aus: tOut, k } = W;
      if (o.s <= z0) {
        H.kleid(o.id, () =>
          ljamb(
            g,
            run,
            o.a0,
            o.a1,
            Math.min(tOut, tOut + 0.03 * k),
            Math.max(tOut, tOut + 0.03 * k),
            z0,
            o.h,
            MATS.white,
            0.06
          )
        );
        continue;
      }
      fensterKleid(g, W, o, true, (was, fn) =>
        was === 'laeden'
          ? H.haengt(
              W,
              laedenOrt(o),
              () => {
                fn();
                rost(W, o);
              },
              o.id
            )
          : H.kleid(o.id, fn)
      );
    }
  // natur-haus1: what sun and rain have done to the paint – earth splashed up its foot, algae where it stays damp (north), bleached streaks
  // where the sun stands on it (south, west), drips under the sills, dust and old putty on the panes
  for (const [W, a0, a1] of [
    [WW, -hx, hx],
    [WE, AX1, hx],
    [WN, -hy, hy],
    [WS, -hy, hy],
    [WAS, AY0, -hy],
    [WAE, -hx, AX1],
    [WAN, AY0, -hy],
  ])
    HAUS1.band(H, W, 'fuss', a0, a1, z0 + 0.085, z0 + (W === WN ? 0.36 : 0.52), 2.56);
  HAUS1.band(H, WN, 'algen', -hy + 0.12, -0.55, z0 + 0.1, 1.05, 1.21, 0.0036);
  HAUS1.band(H, WN, 'algen', 1.35, hy - 0.12, z0 + 0.1, 0.95, 1.03, 0.0036);
  HAUS1.band(H, WAN, 'algen', AY0 + 0.13, -hy, z0 + 0.1, 1.5, 1.37, 0.0036);
  HAUS1.band(H, WE, 'algen', AX1, hx - 0.12, z0 + 0.1, 1.5, 0.88, 0.0036);
  HAUS1.band(H, WS, 'bleich', -hy, hy - 0.13, 0.5, 2.12, 0.81, 0.0036);
  HAUS1.band(H, WW, 'bleich', -hx + 0.02, hx - 0.02, 0.42, 1.96, 0.83, 0.0036);
  for (const W of [WN, WS, WW, WAE, WAN])
    for (const o of W.ops)
      if (o.s > z0) {
        const an = (W.k > 0 ? '+' : '-') + (W.run === 'x' ? 'y' : 'x'),
          P = (a, t) => (W.run === 'x' ? [a, t] : [t, a]),
          m = (o.a0 + o.a1) / 2;
        H.kleid(o.id, () => {
          HAUS1.spur(g, 'tropf', an, ...P(m, W.aus), o.s - 0.15, o.a1 - o.a0 + 0.06, 0.22);
          for (const [p0, p1] of [
            [o.a0 + 0.05, m - 0.025],
            [m + 0.025, o.a1 - 0.05],
          ])
            HAUS1.spur(
              g,
              'scheibe',
              an,
              ...P((p0 + p1) / 2, W.tc + W.k * 0.004),
              (o.s + o.h) / 2,
              p1 - p0,
              o.h - o.s - 0.1,
              { ab: 0.0015, u0: m > p1 ? 0 : 1, u1: m > p1 ? 1 : 0 }
            );
        });
      }
  // ---- roof: prism along local x (ridge north–south), slabs to east and west; over the annex the east slab ends at the wall ----
  {
    const sh = new THREE.Shape();
    sh.moveTo(-hy, 0);
    sh.lineTo(0, zr - zw);
    sh.lineTo(hy, 0);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: b.L, bevelEnabled: false });
    geo.translate(0, 0, -b.L / 2);
    {
      // (garten-umbau2: the sloping sides lie under the shingle slabs – v in metres up the slope like theirs; natur-haus1: the gables' boards
      // run along like those of the walls below them and go on at the same joints – u the height, v along the wall)
      const uv = geo.attributes.uv,
        p = geo.attributes.position,
        seite = geo.groups[1].start,
        jeHoehe = Math.hypot(hy, zr - zw) / (zr - zw);
      for (let i = 0; i < p.count; i++)
        if (i >= seite) uv.setXY(i, p.getZ(i), p.getY(i) * jeHoehe);
        else uv.setXY(i, zw + p.getY(i), p.getX(i));
    }
    // natur-innen: the body has no underside any more – that was the dark lid under which the room had its flat ceiling
    {
      const p = geo.attributes.position,
        seite = geo.groups[1].start,
        bleibt = [];
      for (let i = 0; i < p.count; i += 3)
        if (i < seite || [0, 1, 2].some(k => p.getY(i + k) > 1e-6)) bleibt.push(i, i + 1, i + 2);
      for (const [k, q] of Object.entries(geo.attributes)) {
        const A = new Float32Array(bleibt.length * q.itemSize);
        bleibt.forEach((i, j) => {
          for (let c = 0; c < q.itemSize; c++) A[j * q.itemSize + c] = q.array[i * q.itemSize + c];
        });
        geo.setAttribute(k, new THREE.BufferAttribute(A, q.itemSize));
      }
      geo.groups[1].count = bleibt.length - seite;
    }
    const me = new THREE.Mesh(geo, [MATS.greenBoards, ROOF]);
    me.rotation.y = Math.PI / 2;
    me.position.copy(V(0, 0, zw));
    me.castShadow = true;
    me.receiveShadow = true;
    g.add(me);
    tagPh(me);
  }
  const xCut = AX1 + 0.2; // the east eave keeps its overhang only north of the annex
  // echt-bauen umbau: the slabs with their white boards from the overhangs u – as built, and again where a draft cuts one back. The
  // front (north) gable's roof runs on as a porch over the door (photos 7210, 7222, 7223)
  // natur-haus1 (Falko, 22.12.2026: „Dieser Querbalken von einem Giebelende zum anderen unterhalb, den gibt es nicht“): nothing runs across
  // under the front gable. What carries the porch runs out of the house: the ridge purlin and the plates of the two long walls go on
  // through the gable to its verge, two pairs of rafters lie on them, boards along the ridge on those, the shingles on the boards.
  const ovo = 0.45, // … of the short east eave
    ZR = y => zw + (hy - Math.abs(y)) * pitch, // the roof's plane: the shingle slabs lie on it, all timber hangs below it
    LOT = Math.hypot(1, pitch); // what is d thick square to the slope is d · LOT high
  // a flat board along the ridge under (or over) the roof's plane: from y0 to y1 on one side of it, its middle `tief` below the plane
  const lage = (G, x0, x1, y0, y1, dick, tief, m) =>
    slopeSlab(
      G,
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      ZR((y0 + y1) / 2) - tief,
      x1 - x0,
      Math.abs(y1 - y0),
      dick,
      (y0 + y1 < 0 ? 1 : -1) * Math.abs(y1 - y0) * pitch,
      m
    );
  // a timber down the slope at x: from y0 to y1, w wide, h high, its upper side `ob` below the plane
  const sparren = (G, x, y0, y1, w, h, ob, m) =>
    beam([x, y0, ZR(y0) - ob - (h / 2) * LOT], [x, y1, ZR(y1) - ob - (h / 2) * LOT], w, h, m, { parent: G });
  H.dach({ W: 0.45, S: 0.5, N: 1.25 }, (G, u) => {
    const ovx = u.S,
      OVF = u.N,
      ze = zw - u.W * pitch,
      zo = zw - ovo * pitch,
      TR = 0.03, // the shingles reach so far over the boards at the eaves: the water drips off clear of them
      X0 = -hx - ovx,
      X1 = hx + OVF;
    // west slope
    roofSlab(
      G,
      (OVF - ovx) / 2,
      (hy + u.W + TR) / 2,
      ze - TR * pitch + ((hy + u.W + TR) * pitch) / 2 + 0.035,
      b.L + ovx + OVF,
      hy + u.W + TR,
      0.06,
      -(hy + u.W + TR) * pitch,
      ROOF
    );
    gB(G, X0, X1, hy + u.W - 0.015, hy + u.W + 0.015, ze - 0.19, ze + 0.02, MATS.white, {
      grain: 'x',
      cast: false,
    });
    // east slope: north of the annex with overhang, over the annex down to the wall
    {
      const x0 = xCut,
        yo = hy + ovo + TR;
      roofSlab(
        G,
        (x0 + X1) / 2,
        -yo / 2,
        zw + ((hy - ovo - TR) * pitch) / 2 + 0.035,
        X1 - x0,
        yo,
        0.06,
        yo * pitch,
        ROOF
      );
      gB(G, x0, X1, -hy - ovo - 0.015, -hy - ovo + 0.015, zo - 0.19, zo + 0.02, MATS.white, {
        grain: 'x',
        cast: false,
      });
      beam([x0, -hy - ovo, zo - 0.09], [x0, -hy + 0.01, zw - 0.09], 0.03, 0.2, MATS.white, { parent: G, cast: false });
      const y0 = -hy;
      roofSlab(G, (X0 + x0) / 2, y0 / 2, zw + (hy * pitch) / 2 + 0.035, x0 - X0, hy, 0.06, hy * pitch, ROOF);
    }
    // the verges: a board under the shingles' edge, a narrow one before it that covers the edge, a strip of zinc over both; at the back the
    // east verge ends at the annex's roof
    for (const sy of [-1, 1])
      for (const sx of [-1, 1]) {
        const ov = sy > 0 ? u.W : ovo,
          yo = hy + (sy < 0 && sx < 0 ? 0.05 : ov),
          bx = sx > 0 ? X1 : X0,
          z = d => zw - (yo - hy) * pitch - d;
        beam([bx, sy * yo, z(0.09)], [bx, 0, ZR(0) - 0.09], 0.03, 0.2, MATS.white, { parent: G });
        beam(
          [bx + sx * 0.026, sy * (yo + 0.02), z(-0.022) - 0.02 * pitch],
          [bx + sx * 0.026, 0, ZR(0) + 0.022],
          0.022,
          0.08,
          MATS.white,
          {
            parent: G,
            cast: false,
          }
        );
        beam(
          [bx + sx * 0.005, sy * (yo + 0.035), z(-0.071) - 0.035 * pitch],
          [bx + sx * 0.005, 0, ZR(0) + 0.071],
          0.075,
          0.004,
          MAT.zinc,
          {
            parent: G,
            cast: false,
          }
        );
      }
    // boards under the shingles wherever one can look up at them: the porch, the back verge, the eaves
    const BR = 0.02,
      bt = (BR / 2) * LOT, // its middle under the plane
      us = BR * LOT, // … and its underside: here the rafters begin
      SW = 0.06,
      SH = 0.1;
    for (const sy of [-1, 1]) {
      const ya = sy * (hy + (sy > 0 ? u.W : ovo) - 0.016);
      lage(G, hx, X1 - 0.015, ya, 0, BR, bt, HOLZ.schalung);
      lage(G, X0 + 0.015, -hx, sy > 0 ? ya : -hy, 0, BR, bt, HOLZ.schalung);
      lage(G, sy > 0 ? -hx : xCut + 0.015, hx, ya, sy * (hy - 0.02), BR, bt, HOLZ.schalung);
      // the rafters: a pair behind each verge board, one in the middle of the porch, the tails of the others under the eaves
      const xs = [X1 - 0.047];
      if (OVF > 0.9) xs.push(hx + OVF * 0.48);
      for (const x of xs) sparren(G, x, ya - sy * 0.012, -sy * 0.02, SW, SH, us, HOLZ.sparren);
      if (ovx > 0.12) sparren(G, X0 + 0.047, sy > 0 ? ya - 0.012 : -hy + 0.02, -sy * 0.02, SW, SH, us, HOLZ.sparren);
      for (let x = hx - 0.12; x > (sy > 0 ? -hx : xCut + 0.05); x -= 0.62)
        sparren(G, x, ya - sy * 0.012, sy * (hy - 0.04), SW, SH, us, HOLZ.sparren);
      // a strip where the boards meet the gables
      if (OVF > 0.12) sparren(G, hx + 0.012, sy * (hy + 0.02), 0, 0.024, 0.05, us, MATS.white);
      if (ovx > 0.12) sparren(G, -hx - 0.012, sy * (hy + (sy > 0 ? 0.02 : -0.02)), 0, 0.024, 0.05, us, MATS.white);
      // the plate of the long wall runs on under the porch and carries the rafters there
      const zp = ZR(hy - 0.05) - us - SH * LOT + 0.008;
      if (OVF > 0.3)
        gB(
          G,
          hx - 0.02,
          X1 - 0.03,
          sy * hy - (sy > 0 ? 0.1 : 0),
          sy * hy + (sy > 0 ? 0 : 0.1),
          zp - 0.12,
          zp,
          HOLZ.sparren,
          { grain: 'x', bevel: 0.008 }
        );
    }
    // the ridge purlin: out of the gable to the verge
    const zf1 = ZR(0) - us - SH * LOT + 0.004;
    if (OVF > 0.3) gB(G, hx - 0.02, X1 - 0.03, -0.05, 0.05, zf1 - 0.16, zf1, HOLZ.sparren, { grain: 'x', bevel: 0.01 });
    // the ridge: caps of shingle laid over it one after the other from the weather side, each a little over the last
    {
      const n = Math.round((X1 - X0) / 0.15),
        k = (X1 - X0 + 0.03) / n;
      for (let i = 0; i < n; i++)
        for (const sy of [-1, 1]) {
          // (roofSlab: the caps' shingles run up the slope as those of the roof do – test/garten_umbau.py)
          const x0 = X0 - 0.015 + i * k,
            me = roofSlab(
              G,
              x0 + k / 2 + 0.012,
              (sy * 0.13) / 2,
              ZR(0.065) + 0.035 + 0.036 * LOT,
              k + 0.024,
              0.132,
              0.007,
              -sy * 0.132 * pitch,
              ROOF
            );
          me.rotation.order = 'YXZ';
          me.rotation.z = 0.02;
        }
    }
  });
  // natur-innen: the same roof from inside – purlin, rafters, boards, ties, the gables up to the ridge
  const DACH = BDACH.bauen({ g, r, hx, hy, T, L, zw, pitch, AX1 });
  // the open lean-to beyond the annex (east): the shingle roof on three posts, falling away from the annex; under it what is kept dry – old
  // window sashes leaning against the annex, boards, a blue tarpaulin bundle (photos 7222, 7223)
  {
    const yo = LT.y0 - LT.w,
      post = HOLZ.pfosten,
      RT = 0.06, // the rafters' height
      ZL = y => LT.z0 + ((y - LT.y0) * (LT.z0 - LT.z1)) / LT.w, // the roof's plane, on it the shingles
      zp = ZL(yo + 0.07) - RT * 0.98 + 0.012; // the plate on the posts: the rafters are notched over it
    roofSlab(
      g,
      (LT.x0 + LT.x1) / 2,
      (LT.y0 + yo) / 2 - 0.05,
      (LT.z0 + LT.z1) / 2 + 0.03,
      LT.x1 - LT.x0 + 0.2,
      LT.w + 0.1,
      0.05,
      LT.z0 - LT.z1,
      ROOF
    );
    gB(g, LT.x0 - 0.1, LT.x1 + 0.1, yo - 0.13, yo - 0.105, LT.z1 - 0.1, LT.z1 + 0.035, MAT.plank, {
      grain: 'x',
      cast: false,
    }); // the fascia board
    // natur-haus1: the roof rests on something at both ends – seven rafters from a rail screwed to the annex's wall over the plate on the
    // posts; boards under the shingles; every post on a flat stone, a brace at each corner post along the plate
    slopeSlab(
      g,
      (LT.x0 + LT.x1) / 2,
      (LT.y0 + yo) / 2 - 0.05,
      ZL((LT.y0 + yo) / 2 - 0.05) - 0.008,
      LT.x1 - LT.x0 + 0.19,
      LT.w + 0.09,
      0.016,
      LT.z0 - LT.z1,
      MAT.weather,
      { cast: false }
    );
    gB(
      g,
      LT.x0 + 0.12,
      LT.x1 - 0.02,
      AY0 - 0.05,
      AY0,
      ZL(AY0) - 0.016 - RT - 0.075,
      ZL(AY0) - 0.016 - RT + 0.01,
      post,
      { grain: 'x', cast: false }
    );
    for (let i = 0; i < 7; i++) {
      const x = LT.x0 + 0.04 + (i * (LT.x1 - LT.x0 - 0.08)) / 6,
        f = y => [x, y, ZL(y) - 0.016 - (RT / 2) * 1.02];
      beam(f(yo - 0.1), f(i === 0 ? LT.y0 + 0.02 : AY0 - 0.004), 0.045, RT, post, { parent: g, cast: false });
    }
    beam([LT.x0 + 0.02, yo + 0.07, zp - 0.05], [LT.x1 - 0.02, yo + 0.07, zp - 0.05], 0.08, 0.1, post, { parent: g }); // the plate on the posts
    const POST = [LT.x0 + 0.12, (LT.x0 + LT.x1) / 2, LT.x1 - 0.12];
    for (const x of POST) {
      gB(g, x - 0.05, x + 0.05, yo + 0.02, yo + 0.12, 0.05, zp - 0.1, post, { grain: 'z' });
      gB(g, x - 0.11, x + 0.1, yo - 0.03, yo + 0.17, -0.02, 0.05, MAT.conc, { cast: false, bevel: 0.012 });
      lcol(r, x - 0.07, x + 0.07, yo, yo + 0.14, 0, LT.z1, 'post');
    }
    for (const [x, q] of [
      [POST[0], 1],
      [POST[2], -1],
    ])
      beam([x + q * 0.04, yo + 0.07, zp - 0.46], [x + q * 0.38, yo + 0.07, zp - 0.12], 0.05, 0.06, post, {
        parent: g,
        cast: false,
      });
    // old window sashes leaning against what stands proud of the annex's wall, glass and all: x0 … x0 + w along the wall, h long, its foot
    // `fuss` out from the wall, its top `oben` (both to the sash's middle)
    const sash = (x0, w, h, fuss, oben) => {
      const f = z => AY0 - fuss + ((fuss - oben) * z) / h,
        S = (xa, za, xb, zb, sw, sh, m) =>
          beam([xa, f(za), za], [xb, f(zb), zb], sw, sh, m, { parent: g, cast: false });
      for (const x of [x0 + 0.0275, x0 + w - 0.0275]) S(x, 0.0, x, h, 0.055, 0.036, MATS.white);
      for (const z of [0.03, h - 0.03]) S(x0 + 0.05, z, x0 + w - 0.05, z, 0.036, 0.06, MATS.white);
      S(x0 + 0.05, h * 0.62, x0 + w - 0.05, h * 0.62, 0.026, 0.024, MATS.white);
      S(x0 + w / 2, 0.055, x0 + w / 2, h - 0.055, w - 0.1, 0.006, MAT.glass).renderOrder = 2;
    };
    sash(-1.9, 0.9, 1.35, 0.3, 0.06);
    sash(-1.75, 0.75, 1.2, 0.42, 0.128);
    sash(-0.4, 1.0, 1.1, 0.27, 0.062);
    // boards kept dry beside them, on edge against the wall where no window is
    for (let i = 0; i < 5; i++) {
      const x = -2.36 + (i % 3) * 0.115 + (i > 2 ? 0.05 : 0),
        n = i > 2 ? 0.03 : 0,
        h = [1.62, 1.48, 1.7, 1.36, 1.55][i];
      beam(
        [x, AY0 - 0.36 - n - (i % 2) * 0.03, 0.0],
        [x + 0.02 * (i - 2), AY0 - 0.018 - n, h],
        0.105,
        0.022,
        i % 2 ? MAT.plank : MAT.weather,
        { parent: g }
      );
    }
    gB(g, -1.1, -0.5, yo + 0.25, yo + 0.85, 0, 0.32, plain({ color: 0xcfd2cc, roughness: 0.8 }), { bevel: 0.08 }); // the bundled tarpaulin (7224: white-grey)
  }
  // annex roof: shingles, falling 7 cm to the east, white fascia, gutter and downpipe into a rain barrel at the north-east corner
  {
    const ys = -hy,
      ye = AY0 - 0.15,
      xs = -hx - 0.15,
      xe = AX1 + 0.12,
      zt0 = 2.17,
      zt1 = 2.1;
    roofSlab(g, (xs + xe) / 2, (ys + ye) / 2, (zt0 + zt1) / 2 - 0.04, xe - xs, ys - ye, 0.08, zt0 - zt1, ROOF); // the main roof's shingles go on over it (7224)
    gB(g, xs - 0.02, xe + 0.02, ye - 0.025, ye, zt1 - 0.15, zt1 + 0.01, MATS.white, { grain: 'x', cast: false });
    for (const x of [xs, xe])
      beam([x, ye, zt1 - 0.07], [x, ys, zt0 - 0.07], 0.024, 0.16, MATS.white, { parent: g, cast: false });
    gB(g, xs, xe, ys - 0.03, ys + 0.03, zt0 - 0.005, zt0 + 0.03, MAT.zinc, { cast: false }); // flashing under the main eave
    const gy = ye - 0.07;
    put(
      g,
      new THREE.CylinderGeometry(0.06, 0.06, xe - xs, 10, 1, true, 0, Math.PI),
      DBL.zinc,
      (xs + xe) / 2,
      gy,
      zt1 - 0.06,
      {
        rz: -Math.PI / 2 - 0.0047,
        cast: false,
      }
    );
    // (natur-haus1: the gutter's ends are closed, it falls 2 cm to the pipe; the pipe swings back to the wall and is held there. Today there is no
    // barrel – photos 26.10.2026: it runs down to a shoe over a stone. Planned: into the barrel as before)
    const px = xe - 0.08,
      py = AY0 - 0.055,
      rohr = (z0, z1) => cyl(px, py, z0, z1, 0.036, MAT.zinc, 10, undefined, { parent: g, col: false }),
      stueck = (p, q, w = 0.068) => {
        const me = beam(p, q, w, w, MAT.zinc, { parent: g, cast: false });
        me.geometry.dispose();
        me.geometry = new THREE.CylinderGeometry(
          w / 2,
          w / 2,
          Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) + 0.03,
          10
        );
        me.geometry.rotateX(Math.PI / 2);
        return me;
      };
    for (const x of [xs, xe])
      put(g, new THREE.CylinderGeometry(0.061, 0.061, 0.004, 10, 1, false, 0, Math.PI), MAT.zinc, x, gy, zt1 - 0.06, {
        rz: -Math.PI / 2,
        cast: false,
      });
    stueck([px, gy, zt1 - 0.1], [px, gy, zt1 - 0.16], 0.075);
    stueck([px, gy, zt1 - 0.16], [px, py, zt1 - 0.3]);
    for (const z of [0.55, 1.45]) {
      gB(g, px - 0.045, px + 0.045, py - 0.042, py + 0.042, z, z + 0.022, MAT.zinc, { cast: false });
      gB(g, px - 0.008, px + 0.008, py + 0.03, AY0, z + 0.003, z + 0.019, MAT.zinc, { cast: false });
    }
    {
      const P0 = PH,
        E0 = PH_END;
      phase(0, 1);
      rohr(0.16, zt1 - 0.29);
      stueck([px, py, 0.17], [px + 0.02, py - 0.13, 0.08]);
      gB(g, px - 0.14, px + 0.16, py - 0.42, py - 0.08, -0.02, 0.035, MAT.conc, { cast: false, bevel: 0.012 });
      phase(1);
      rohr(1.0, zt1 - 0.29);
      stueck([px, py, 1.01], [xe + 0.18, gy + 0.18, 0.92]);
      phase(P0, E0);
    }
  }
  // ---- outside: front terrace (north) with doormat, chair and bench; back step (south); window boxes with geraniums ----
  gB(g, hx + 0.05, hx + 1.6, -1.3, 1.3, 0, 0.08, MAT.conc, { cast: false });
  H.kleid('S0', () => gB(g, -hx - 0.6, -hx - 0.05, -0.5, 0.5, 0, 0.08, MAT.conc, { cast: false }));
  // one mesh per material for the geraniums of one window box; garden/dinge_jahr.js hides them in winter
  function kastenGeranien(g, baue) {
    const kg = new THREE.Group();
    baue(kg);
    for (const me of mergeGroup(kg, { cast: false })) {
      me.userData.geranie = 'kasten';
      tagPh(me);
    }
    g.add(kg);
  }
  // window boxes: planned – today there are none (photos 26.10.2026)
  planned(g, () => {
    for (const [a0, a1] of [
      [-1.95, -1.15],
      [1.15, 1.95],
    ])
      H.kleid(a0 < 0 ? 'N1' : 'N2', () => {
        const zb = a0 < 0 ? 0.95 - 0.06 : 1.12 - 0.06;
        gB(g, hx + 0.02, hx + 0.2, a0 + 0.02, a1 - 0.02, zb - 0.16, zb, MAT.larch, { cast: false });
        kastenGeranien(g, kg => {
          for (let i = 0; i < 4; i++) plant(kg, hx + 0.11, a0 + 0.13 + i * 0.18, zb - 0.02, 0.2, 'geranium', R);
        });
      });
    for (const o of WW.ops)
      H.kleid(o.id, () => {
        const zb = o.s - 0.06;
        gB(g, o.a0 + 0.02, o.a1 - 0.02, hy + 0.02, hy + 0.2, zb - 0.16, zb, MAT.larch, { cast: false });
        kastenGeranien(g, kg => {
          for (let i = 0; i < 4; i++) plant(kg, o.a0 + 0.13 + i * 0.18, hy + 0.11, zb - 0.02, 0.2, 'geranium', R);
        });
      });
  });
  // ===================== inside =====================
  const xi0 = -hx + T,
    xi1 = hx - T,
    yi1 = hy - T;
  // curtains that can be drawn ('Vorhänge zuziehen'): a pair along a wall, A = a0..a1 and B = b0..b1 with the window between a1 and b0; both
  // panels slide to the middle of the window (registered as small jobs further down, once the rooms are known)
  const drapes = [];
  // (echt-bauen umbau: id – the window they hang at; closed in a draft, they are gone with it)
  const drape = (id, key, run, A, B, meshes, at) => {
    for (const me of meshes) me.userData.noMerge = true;
    const d = { key, run, A, B, m: (A[1] + B[0]) / 2, meshes, at, zu: false };
    drapes.push(d);
    H.anhang(id, da => {
      d.zu = !da;
      for (const me of meshes) me.visible = da;
    });
  };
  // ---- kitchen in the north-west corner (right after the front door): L of base units, butcher-block top, sink under the window,
  // a small enamel cooker by the door, open shelves, tiles, café curtains ----
  const KX = 1.8, // front of the north run (it runs along the front wall, x KX..xi1)
    KY = 1.8, // front of the west run (along the west wall, y KY..yi1)
    kz = zf + 0.86,
    wt = 0.04;
  gB(g, KX + 0.05, xi1, 0.62, yi1, zf, zf + 0.1, MAT.black, { cast: false });
  gB(g, 0.57, xi1, KY + 0.05, yi1, zf, zf + 0.1, MAT.black, { cast: false });
  // (natur-haus1: the bowl of the sink hangs in it)
  gB(g, KX + 0.02, xi1, 1.17, yi1, zf + 0.1, kz - 0.14, KM.front);
  gB(g, KX + 0.02, 1.93, 1.17, yi1, kz - 0.14, kz, KM.front);
  gB(g, 1.93, xi1, 1.17, 1.36, kz - 0.14, kz, KM.front);
  gB(g, 1.93, xi1, 1.8, yi1, kz - 0.14, kz, KM.front);
  gB(g, 0.55, KX + 0.02, KY + 0.02, yi1, zf + 0.1, kz, KM.front);
  // doors and drawers: slightly proud panels with dark gaps, handles
  const panelX = (y0, y1, z1, z2, m = KM.front) => {
    gB(g, KX, KX + 0.02, y0 + 0.003, y1 - 0.003, z1 + 0.003, z2 - 0.003, m, { cast: false });
    gB(g, KX - 0.012, KX, (y0 + y1) / 2 - 0.06, (y0 + y1) / 2 + 0.06, z2 - 0.06, z2 - 0.045, MAT.steel, {
      cast: false,
    });
  };
  const panelY = (x0, x1, z1, z2, m = KM.front) => {
    gB(g, x0 + 0.003, x1 - 0.003, KY, KY + 0.02, z1 + 0.003, z2 - 0.003, m, { cast: false });
    gB(g, (x0 + x1) / 2 - 0.06, (x0 + x1) / 2 + 0.06, KY - 0.012, KY, z2 - 0.06, z2 - 0.045, MAT.steel, {
      cast: false,
    });
  };
  for (const [y0, y1] of [
    [1.17, 1.62],
    [1.62, 2.07],
  ]) {
    panelX(y0, y1, zf + 0.1, zf + 0.68);
    panelX(y0, y1, zf + 0.68, kz);
  }
  panelY(0.55, 1.12, zf + 0.1, kz, KM.enamel); // small fridge under the counter
  for (const [x0, x1] of [
    [1.12, 1.47],
    [1.47, KX + 0.02],
  ]) {
    panelY(x0, x1, zf + 0.1, zf + 0.68);
    panelY(x0, x1, zf + 0.68, kz);
  }
  // worktop (oak, butcher block) with the sink cut-out look
  for (const [x0, x1, y0, y1] of [
    [KX - 0.02, 1.95, 1.15, yi1],
    [2.25, xi1, 1.15, yi1],
    [1.95, 2.25, 1.15, 1.38],
    [1.95, 2.25, 1.78, yi1],
  ])
    gB(g, x0, x1, y0, y1, kz, kz + wt, BW.wood, { grain: 'y', cast: false });
  gB(g, 0.53, KX - 0.02, KY - 0.02, yi1, kz, kz + wt, BW.wood, { grain: 'x', cast: false });
  // enamel cooker (two hotplates, oven) between the door and the sink; whistling kettle on it
  gB(g, KX + 0.02, xi1 - 0.01, 0.64, 1.15, zf, kz + wt, KM.enamel);
  gB(g, KX, KX + 0.02, 0.68, 1.11, zf + 0.18, zf + 0.62, KM.enamel, { cast: false });
  gB(g, KX - 0.004, KX, 0.73, 1.06, zf + 0.26, zf + 0.52, MAT.black, { cast: false });
  for (const y of [0.74, 0.86, 0.98, 1.08])
    cyl(KX - 0.012, y, zf + 0.72, zf + 0.75, 0.016, MAT.black, 10, undefined, { parent: g, col: false });
  const plateM = new THREE.MeshStandardMaterial({
    color: 0x2b2826,
    emissive: 0xff3c12,
    emissiveIntensity: 0,
    roughness: 0.55,
  });
  cyl(2.08, 0.79, kz + wt, kz + wt + 0.015, 0.075, plateM, 18, undefined, { parent: g, col: false });
  cyl(2.22, 1.0, kz + wt, kz + wt + 0.015, 0.075, MAT.blacksteel, 18, undefined, { parent: g, col: false });
  const steamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  {
    const kz2 = kz + wt + 0.015;
    // whistling kettle: turned enamel body, lid with knob, spout with whistle cap, black handle
    const prof = [
      [0, 0],
      [0.085, 0],
      [0.1, 0.03],
      [0.098, 0.07],
      [0.075, 0.13],
      [0.045, 0.155],
      [0.045, 0.165],
      [0, 0.165],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    put(g, new THREE.LatheGeometry(prof, 18), KM.enamelRed, 2.08, 0.79, kz2);
    put(g, new THREE.SphereGeometry(0.014, 8, 6), MAT.black, 2.08, 0.79, kz2 + 0.175, { cast: false });
    put(g, new THREE.CylinderGeometry(0.011, 0.02, 0.12, 8), KM.enamelRed, 1.99, 0.79, kz2 + 0.09, { rz: 0.95 });
    put(g, new THREE.CylinderGeometry(0.014, 0.014, 0.025, 8), MAT.black, 1.94, 0.79, kz2 + 0.125, {
      rz: 0.95,
      cast: false,
    });
    put(g, new THREE.TorusGeometry(0.065, 0.009, 6, 12, Math.PI), MAT.black, 2.09, 0.79, kz2 + 0.15, { cast: false });
    for (let i = 0; i < 4; i++) {
      const s = put(
        g,
        new THREE.SphereGeometry(0.02 + i * 0.012, 8, 6),
        steamM,
        1.92 - i * 0.035,
        0.79,
        kz2 + 0.16 + i * 0.065,
        {
          cast: false,
        }
      );
      s.renderOrder = 3;
      s.receiveShadow = false;
    }
  }
  // put the kettle on: the hotplate glows, after a while the kettle whistles and steams; take it off again
  GACTS.push({
    key: 'kessel',
    b,
    lx: KX - 0.25,
    ly: 0.85,
    z: kz,
    r: 1.0,
    room: (x, y, z) => inLoc(x, y, 0, 0, hx, hy) && z < 2.6,
    label: st => (st.k === 1 ? null : st.k === 2 ? 'Kessel vom Herd nehmen' : 'Wasser aufsetzen'),
    run: st => {
      if (st.k === 2) {
        st.k = 0;
        st.think('Tee ist fertig.');
      } else {
        st.k = 1;
        st.t = 0;
        st.think('Der Kessel steht auf dem Herd …');
      }
      st.dirty();
    },
    tick: (dt, st) => {
      if (!st.k && plateM.emissiveIntensity === 0 && steamM.opacity === 0) return false;
      st.t = (st.t || 0) + dt;
      const heat = st.k ? Math.min(1, st.t / 4) : Math.max(0, plateM.emissiveIntensity / 1.1 - dt / 3);
      plateM.emissiveIntensity = heat * 1.1;
      if (st.k === 1 && st.t > 9) {
        st.k = 2;
        st.sound('whistle');
        st.think(
          'Das Wasser kocht – der Dampf pfeift durch die Flöte. Schwarzer Tee mag es sprudelnd, grüner lieber etwas abgekühlt.'
        );
      }
      steamM.opacity = st.k === 2 ? 0.13 + 0.06 * Math.sin(st.t * 5.3) : Math.max(0, steamM.opacity - dt * 0.3);
      return true;
    },
  });
  // tiles over the worktops (not where the windows are)
  const tz = kz + wt;
  H.lw(WN, 0.62, 1.15, xi1 - 0.008, xi1, tz, zf + 1.5, KM.tiles, { cast: false });
  H.lw(WN, 1.95, yi1, xi1 - 0.008, xi1, tz, zf + 1.5, KM.tiles, { cast: false });
  H.lw(WN, 1.15, 1.95, xi1 - 0.008, xi1, tz, 1.1, KM.tiles, { cast: false });
  H.lw(WW, 1.35, xi1, yi1 - 0.008, yi1, tz, zf + 1.5, KM.tiles, { cast: false });
  H.lw(WW, 0.53, 1.35, yi1 - 0.008, yi1, tz, 1.1, KM.tiles, { cast: false });
  // open shelves on the west wall next to the window: plates, mugs, jars
  for (const zs of [zf + 1.34, zf + 1.66]) gB(g, 1.42, 2.34, yi1 - 0.24, yi1, zs, zs + 0.025, BW.wood, { cast: false });
  for (const xb of [1.45, 2.31])
    gB(g, xb - 0.012, xb + 0.012, yi1 - 0.22, yi1, zf + 1.24, zf + 1.36, BW.wood, { cast: false });
  for (let i = 0; i < 6; i++)
    put(
      g,
      new THREE.CylinderGeometry(0.095, 0.095, 0.01, 20),
      i % 3 ? KM.porcelain : KM.enamelGreen,
      1.52 + i * 0.03,
      yi1 - 0.13,
      zf + 1.462,
      {
        rz: Math.PI / 2 - 0.12,
        cast: false,
      }
    );
  for (const xx of [1.5, 1.7])
    gB(g, xx, xx + 0.01, yi1 - 0.2, yi1 - 0.06, zf + 1.365, zf + 1.43, BW.wood, { cast: false });
  // on the counter: Klingenholz end-grain board, bread box, fruit bowl, a jar with wooden spoons; herbs on the window sill
  gB(g, 0.72, 1.12, 1.9, 2.2, tz, tz + 0.04, KM.endgrain, { cast: false, bevel: 0.004 });
  gB(g, 1.47, 1.77, 2.06, yi1 - 0.02, tz, tz + 0.16, BW.wood);
  put(g, new THREE.CylinderGeometry(0.1, 0.1, 0.3, 14, 1, false, 0, Math.PI), BW.wood, 1.62, 2.22, tz + 0.16, {
    rz: Math.PI / 2,
    s: [0.7, 1, 1.55],
  });
  {
    const w = W(2.1, 2.12);
    placeGLB('bowl', { x: w[0], y: w[1], z: tz, face: 0, w: 0.28, col: false });
  }
  cyl(1.32, 2.3, tz, tz + 0.14, 0.05, KM.terracottaDark, 12, undefined, { parent: g, col: false });
  for (let i = 0; i < 3; i++)
    beam([1.32, 2.3, tz + 0.1], [1.32 + (i - 1) * 0.03, 2.3 + (i - 1) * 0.02, tz + 0.33], 0.012, 0.02, BW.wood, {
      parent: g,
    });
  // café curtains (red gingham) on rods in both kitchen windows, close to the glass
  H.kleid('N2', () => curtain(g, 'y', 1.12, 1.98, xi1 - 0.015, 1.13, 1.5, KM.curtainRed, '-x', 6, 0.012));
  H.kleid('W1', () => curtain(g, 'x', 0.52, 1.38, yi1 - 0.015, 1.13, 1.5, KM.curtainRed, '-y', 6, 0.012));
  H.kleid('N2', () => gB(g, xi1 - 0.022, xi1 - 0.01, 1.1, 2.0, 1.505, 1.515, MAT.brass, { cast: false }));
  H.kleid('W1', () => gB(g, 0.5, 1.4, yi1 - 0.022, yi1 - 0.01, 1.505, 1.515, MAT.brass, { cast: false }));
  // ---- living side (west, further back): sofa with blanket and cushions, coffee table with tea, plant, a picture ----
  const sx0 = -2.38,
    sx1 = -0.32,
    sy0 = 1.5,
    sy1 = yi1,
    ss = zf + 0.43;
  // (feat/einrichtung: the sofa with its cushions and blanket and the coffee table with the tea are built per interior style –
  // garden/stil_bauten.js; „Wie heute“ is the furniture that stood here)
  Object.assign(BUNG, { sx0, sx1, sy0, sy1, ss, zf });
  // rugs: wool in front of the sofa, a rag runner from door to door, a small one by the bed
  gB(g, -2.05, -0.42, 0.55, 1.45, zf, zf + 0.01, BW.rug, { cast: false, grain: 'x' });
  gB(g, -2.2, 2.2, -0.36, 0.36, zf, zf + 0.008, KM.rag, { cast: false, grain: 'x' });
  gB(g, -1.9, -0.65, -2.24, -1.82, zf, zf + 0.008, KM.rag, { cast: false, grain: 'y' });
  {
    const w = W(2.02, -1.55);
    placeGLB('plant_a', { x: w[0], y: w[1], z: zf, face: 30, h: 0.9, col: false });
    lcol(r, 1.75, 2.35, -1.85, -1.25, zf, zf + 0.85, 'plant');
  }
  // a little cast-iron stove (Kanonenofen) between sofa and kitchen on a tile plate, the pipe up through the west roof;
  // light it: the fire glows behind the door and flickers on the walls (it shares the one lamp light)
  const fireM = new THREE.MeshBasicMaterial({ color: 0x1a0d06 });
  {
    const sx = 0.1,
      sy = 2.05,
      zr0 = zw + (hy - sy) * pitch; // roof surface above the stove
    gB(g, sx - 0.38, sx + 0.38, sy - 0.33, yi1, zf, zf + 0.02, MAT.slate, { cast: false });
    gB(g, sx - 0.36, sx + 0.36, yi1 - 0.012, yi1, zf + 0.02, zf + 1.3, KM.tiles, { cast: false });
    cyl(sx, sy, zf + 0.02, zf + 0.12, 0.2, MAT.blacksteel, 18, 0.22, { parent: g, col: false });
    cyl(sx, sy, zf + 0.12, zf + 0.72, 0.19, MAT.blacksteel, 20, undefined, { parent: g, col: false });
    cyl(sx, sy, zf + 0.72, zf + 0.8, 0.21, MAT.blacksteel, 20, 0.19, { parent: g, col: false });
    for (const z of [zf + 0.3, zf + 0.6])
      put(g, new THREE.TorusGeometry(0.195, 0.012, 6, 24), MAT.brass, sx, sy, z, { rx: Math.PI / 2, cast: false });
    // fire door towards the room (−y) with a mica window, handle
    gB(g, sx - 0.09, sx + 0.09, sy - 0.205, sy - 0.18, zf + 0.22, zf + 0.42, MAT.blacksteel, { cast: false });
    gB(g, sx - 0.065, sx + 0.065, sy - 0.209, sy - 0.2, zf + 0.25, zf + 0.39, fireM, { cast: false });
    gB(g, sx + 0.06, sx + 0.1, sy - 0.225, sy - 0.205, zf + 0.31, zf + 0.33, MAT.brass, { cast: false });
    cyl(sx, sy, zf + 0.8, zr0 + 0.62, 0.06, MAT.blacksteel, 14, undefined, { parent: g, col: false });
    put(g, new THREE.ConeGeometry(0.12, 0.08, 14), MAT.blacksteel, sx, sy, zr0 + 0.68);
    // (natur-haus1: the sheet lies on the slope, a cone closes the gap round the pipe)
    slopeSlab(g, sx, sy, zr0 + 0.074, 0.36, 0.36, 0.004, -0.36 * pitch, MAT.zinc, { cast: false });
    put(g, new THREE.CylinderGeometry(0.063, 0.115, 0.13, 14, 1, true), MAT.zinc, sx, sy, zr0 + 0.13, { cast: false });
    // a basket of firewood beside it
    GL('basket', sx + 0.28, sy - 0.43, zf, 30, { h: 0.22, col: false });
    for (let i = 0; i < 4; i++)
      put(
        g,
        new THREE.CylinderGeometry(0.035, 0.035, 0.3, 8),
        [MAT.logs, MAT.logEnd, MAT.logEnd],
        sx + 0.28,
        sy - 0.43 + (i - 1.5) * 0.06,
        zf + 0.2 + (i % 2) * 0.05,
        {
          rz: Math.PI / 2,
          cast: false,
        }
      );
    lcol(r, sx - 0.25, sx + 0.25, sy - 0.25, sy + 0.25, zf, zf + 0.85, 'stove');
    GACTS.push({
      key: 'ofen',
      b,
      lx: sx,
      ly: sy - 0.5,
      z: zf + 0.5,
      r: 1.1,
      room: (x, y, z) => inLoc(x, y, 0, 0, hx, hy) && z < 2.6,
      label: st => (st.k ? 'Feuer ausgehen lassen' : 'Feuer im Ofen anzünden'),
      run: st => {
        st.k = st.k ? 0 : 1;
        st.t = 0;
        st.think(
          st.k
            ? 'Unten zwei Scheite, obendrauf Anzündholz und ein Anzünder, von oben anzünden, Luftklappe auf – so brennt es sauber und raucht kaum. Das Holz knistert.'
            : 'Kein Holz mehr nachlegen – die Glut hält den Ofen noch eine Weile warm.'
        );
        st.lamp('ofen', !!st.k);
        st.dirty();
      },
      tick: (dt, st) => {
        st.t = (st.t || 0) + dt;
        const want = st.k ? 1 : 0;
        st.f = (st.f || 0) + Math.sign(want - (st.f || 0)) * Math.min(Math.abs(want - (st.f || 0)), dt / 3);
        if (st.f < 0.002 && !st.k) return false;
        const fl = st.f * (0.8 + 0.2 * Math.sin(st.t * 13.1) * Math.sin(st.t * 7.3 + 1.2));
        if (st.k && st.f > 0.5 && (st.next = (st.next ?? 1) - dt) <= 0) {
          st.next = 0.4 + Math.random() * 1.6;
          st.sound('crackle');
        }
        fireM.color.setRGB(0.1 + 0.9 * fl, 0.05 + 0.4 * fl, 0.02 + 0.05 * fl);
        st.flicker('ofen', fl);
        return true;
      },
    });
  }
  H.haengt(WW, [[-2.27, -1.75, 1.34, 1.76]], () => picture(g, 'x', -2.01, yi1, 1.55, 0.46, 0.36, 0, '-y')); // (natur-haus1: clear of the curtain)
  H.haengt(WS, [[-2.18, -1.82, 1.33, 1.77]], () => picture(g, 'y', -2.0, xi0, 1.55, 0.3, 0.38, 1, '+x', MAT.black));
  drape(
    'W0',
    'sofa',
    'x',
    [-1.62, -1.3],
    [-0.6, -0.28],
    [
      curtain(g, 'x', -1.62, -1.3, yi1 - 0.06, 0.98, 1.95, KM.curtainSage, '-y', 3, 0.03),
      curtain(g, 'x', -0.6, -0.28, yi1 - 0.06, 0.98, 1.95, KM.curtainSage, '-y', 3, 0.03),
    ],
    [-0.95, yi1 - 0.1, 1.45, 1.75]
  );
  // radio cabinet west of the back door: old valve radio, a succulent, a framed photo
  gB(g, xi0, xi0 + 0.38, 0.56, 1.3, zf, zf + 0.7, BW.wood);
  gB(g, xi0 + 0.38, xi0 + 0.39, 0.6, 0.92, zf + 0.06, zf + 0.64, BW.wood, { cast: false });
  gB(g, xi0 + 0.38, xi0 + 0.39, 0.94, 1.26, zf + 0.06, zf + 0.64, BW.wood, { cast: false });
  {
    const rz = zf + 0.7;
    gB(g, xi0 + 0.06, xi0 + 0.3, 0.62, 1.06, rz, rz + 0.25, BW.wood, { bevel: 0.012 });
    gB(g, xi0 + 0.3, xi0 + 0.305, 0.66, 0.92, rz + 0.08, rz + 0.22, KM.straw, { cast: false });
    const w = W(xi0 + 0.2, 1.18);
    placeGLB('succulent', { x: w[0], y: w[1], z: rz, face: 0, h: 0.22, col: false });
  }
  // ---- back wall: dove-blue wardrobe left of the back door (doors open: clothes inside), night table, the double bed in the annex ----
  const wx0 = xi0,
    wx1 = xi0 + 0.58,
    wy0 = -1.72,
    wy1 = -0.52,
    wz1 = zf + 1.96;
  gB(g, wx0, wx1 - 0.02, wy0, wy0 + 0.02, zf + 0.08, wz1 - 0.06, KM.wardrobe);
  gB(g, wx0, wx1 - 0.02, wy1 - 0.02, wy1, zf + 0.08, wz1 - 0.06, KM.wardrobe);
  gB(g, wx0, wx0 + 0.02, wy0, wy1, zf + 0.08, wz1 - 0.06, KM.wardrobe, { cast: false });
  gB(g, wx0, wx1 - 0.02, wy0, wy1, zf + 0.08, zf + 0.1, KM.wardrobe, { cast: false });
  gB(g, wx0, wx1 - 0.02, wy0, wy1, wz1 - 0.08, wz1 - 0.06, KM.wardrobe, { cast: false });
  gB(g, wx0, wx1 - 0.04, wy0 + 0.04, wy1 - 0.04, zf, zf + 0.08, KM.wardrobeTrim, { cast: false });
  gB(g, wx0, wx1 + 0.02, wy0 - 0.03, wy1 + 0.03, wz1 - 0.06, wz1, KM.wardrobeTrim);
  gB(g, wx0 + 0.02, wx1 - 0.03, wy0 + 0.02, wy1 - 0.02, zf + 1.66, zf + 1.68, KM.wardrobe, { cast: false });
  cyl(wx0 + 0.28, (wy0 + wy1) / 2, zf + 1.56, zf + 1.565, 0.012, MAT.steel, 6, undefined, { parent: g, col: false });
  gB(g, wx0 + 0.27, wx0 + 0.29, wy0 + 0.03, wy1 - 0.03, zf + 1.55, zf + 1.565, MAT.steel, { cast: false });
  for (let i = 0; i < 7; i++) {
    const y = wy0 + 0.13 + i * 0.155,
      h = 0.6 + R() * 0.35;
    garment(g, wx0 + 0.28, y, zf + 1.5, 0.4, h, 0.05, KM.cloth[i % KM.cloth.length]);
  }
  for (let i = 0; i < 3; i++)
    gB(
      g,
      wx0 + 0.06,
      wx0 + 0.46,
      wy0 + 0.1 + i * 0.35,
      wy0 + 0.4 + i * 0.35,
      zf + 1.68,
      zf + 1.68 + 0.08 + R() * 0.08,
      i === 1 ? MAT.woolLight : MAT.linen,
      {
        cast: false,
      }
    );
  {
    // two doors with a raised panel and a little knob, hinged at the outer edges, opening into the room
    const leaf = (w, h, knobX) => {
      const lg = new THREE.Group(),
        add = (bw, bh, bd, x, y, z, m) => {
          const me = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m);
          me.position.set(x, y, z);
          me.castShadow = true;
          me.receiveShadow = true;
          lg.add(me);
        };
      add(w - 0.006, h, 0.022, w / 2, h / 2, 0, KM.wardrobe);
      for (const zz of [0.013, -0.013]) {
        add(w - 0.16, 0.025, 0.006, w / 2, 0.1, zz, KM.wardrobeTrim);
        add(w - 0.16, 0.025, 0.006, w / 2, h - 0.1, zz, KM.wardrobeTrim);
        add(0.025, h - 0.175, 0.006, 0.08, h / 2, zz, KM.wardrobeTrim);
        add(0.025, h - 0.175, 0.006, w - 0.08, h / 2, zz, KM.wardrobeTrim);
      }
      const kn = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), MAT.brass);
      kn.position.set(knobX, h * 0.52, 0.025);
      lg.add(kn);
      const kn2 = kn.clone();
      kn2.position.z = -0.025;
      lg.add(kn2);
      return lg;
    };
    const dw = (wy1 - wy0) / 2,
      dh = wz1 - 0.06 - (zf + 0.1);
    const dE = ldoor('schrankO', b, leaf(dw, dh, dw - 0.05), {
      lx: wx1 - 0.01,
      ly: wy0 + 0.003,
      dir: [0, 1],
      w: dw - 0.003,
      sign: -1,
      z0: zf + 0.1,
      z1: wz1 - 0.06,
    });
    const dW = ldoor('schrankW', b, leaf(dw, dh, dw - 0.05), {
      lx: wx1 - 0.01,
      ly: wy1 - 0.003,
      dir: [0, -1],
      w: dw - 0.003,
      sign: 1,
      z0: zf + 0.1,
      z1: wz1 - 0.06,
    });
    for (const d of [dE, dW]) {
      d.label = 'Schranktür';
      d.r = 1.2;
    }
  }
  // night table with a reading lamp, a book and a glass of water
  gB(g, xi0, xi0 + 0.4, -2.24, -1.8, zf, zf + 0.52, BW.wood, { bevel: 0.006 });
  gB(g, xi0 + 0.4, xi0 + 0.405, -2.2, -1.84, zf + 0.36, zf + 0.48, BW.wood, { cast: false });
  cyl(xi0 + 0.41, -2.02, zf + 0.41, zf + 0.43, 0.012, MAT.brass, 8, undefined, { parent: g, col: false });
  const nightMat = bulbMat(0xf3ead6);
  cyl(xi0 + 0.15, -2.1, zf + 0.52, zf + 0.54, 0.06, MAT.brass, 12, undefined, { parent: g, col: false });
  cyl(xi0 + 0.15, -2.1, zf + 0.54, zf + 0.8, 0.008, MAT.brass, 6, undefined, { parent: g, col: false });
  put(g, new THREE.CylinderGeometry(0.075, 0.11, 0.16, 16, 1, true), nightMat, xi0 + 0.15, -2.1, zf + 0.82, {
    cast: false,
  });
  // the bed for two (160 × 200), head at the back wall, in the annex
  const bx0 = xi0,
    bx1 = xi0 + 2.0,
    by0 = AY0 + T + 0.01,
    by1 = by0 + 1.6,
    bm = zf + 0.46;
  gB(g, bx0, bx0 + 0.06, by0, by1, zf, zf + 1.0, BW.wood, { bevel: 0.008 });
  gB(g, bx0, bx0 + 0.07, by0 - 0.005, by1 + 0.005, zf + 0.96, zf + 1.02, BW.wood, { bevel: 0.01 });
  gB(g, bx1 - 0.06, bx1, by0, by1, zf, zf + 0.55, BW.wood, { bevel: 0.008 });
  for (const [y0, y1] of [
    [by0, by0 + 0.04],
    [by1 - 0.04, by1],
  ])
    gB(g, bx0 + 0.06, bx1 - 0.06, y0, y1, zf + 0.14, zf + 0.36, BW.wood, { bevel: 0.006 });
  soft(g, bx0 + 0.07, bx1 - 0.07, by0 + 0.04, by1 - 0.04, zf + 0.26, bm, 0.05, MAT.linen);
  // (natur-haus1: quilt, sheet and pillows: garden/details_haus1_bungalow.js)
  // ---- the annex's north end: reading chair by the window, floor lamp, low book shelf, side table with a mug, basket ----
  armchair(g, 0.24, 1.0, AY0 + 0.14, AY0 + 0.94, zf, KM.velvet, '-y');
  lcol(r, 0.24, 1.0, AY0 + 0.14, AY0 + 0.94, zf, zf + 0.95, 'chair');
  GL('side_table', -0.1, AY0 + 0.38, zf, 0, { h: 0.5 });
  mug(g, -0.1, AY0 + 0.38, zf + 0.5, KM.enamelGreen, 40);
  GL('basket', -0.1, -3.1, zf, 20, { h: 0.2, col: false });
  for (const [x, y, m] of [
    [-0.14, -3.13, MAT.rust],
    [-0.06, -3.06, MAT.sage],
    [-0.1, -3.16, KM.cream],
  ])
    put(g, new THREE.SphereGeometry(0.05, 10, 8), m, x, y, zf + 0.17, { cast: false });
  const lampMat = bulbMat(0xf3ead6);
  {
    const lx = AX1 - T - 0.2,
      ly = AY0 + T + 0.2;
    cyl(lx, ly, zf, zf + 0.025, 0.13, MAT.blacksteel, 16, undefined, { parent: g, col: false });
    cyl(lx, ly, zf + 0.025, zf + 1.42, 0.012, MAT.brass, 8, undefined, { parent: g, col: false });
    put(g, new THREE.CylinderGeometry(0.13, 0.18, 0.24, 18, 1, true), lampMat, lx, ly, zf + 1.48, { cast: false });
    lcol(r, lx - 0.15, lx + 0.15, ly - 0.15, ly + 0.15, zf, zf + 1.6, 'lamp');
  }
  {
    const sx0b = AX1 - T - 0.26,
      sx1b = AX1 - T,
      y1 = -2.42;
    gB(g, sx0b, sx1b, -3.32, y1 - 0.04, zf, zf + 0.025, BW.wood, { cast: false });
    for (const zs of [zf + 0.33, zf + 0.66])
      gB(g, sx0b, sx1b, -3.32, y1 - 0.04, zs, zs + 0.025, BW.wood, { cast: false });
    for (const yy of [-3.32, y1 - 0.06]) gB(g, sx0b, sx1b, yy, yy + 0.02, zf, zf + 0.685, BW.wood, { cast: false });
    lcol(r, sx0b, sx1b, -3.32, y1 - 0.04, zf, zf + 0.69, 'shelf');
  }
  H.haengt(WAS, [[-3.33, -2.87, 1.3, 1.66]], () => picture(g, 'y', -3.1, xi0, 1.48, 0.4, 0.3, 2, '+x'));
  drape(
    'AE0',
    'anbau',
    'x',
    [-1.78, -1.5],
    [-1.0, -0.72],
    [
      curtain(g, 'x', -1.78, -1.5, AY0 + T + 0.06, 1.0, 1.85, KM.curtainLinen, '+y', 3, 0.025),
      curtain(g, 'x', -1.0, -0.72, AY0 + T + 0.06, 1.0, 1.85, KM.curtainLinen, '+y', 3, 0.025),
    ],
    [-1.25, AY0 + T + 0.1, 1.4, 2.0]
  );
  // ---- table for two in the room (east of the walk from door to door) ----
  gB(g, 0.38, 1.12, -1.78, -1.14, zf + 0.72, zf + 0.75, BW.wood, { bevel: 0.006 });
  for (const [x, y] of [
    [0.43, -1.73],
    [1.07, -1.73],
    [0.43, -1.19],
    [1.07, -1.19],
  ])
    gB(g, x - 0.022, x + 0.022, y - 0.022, y + 0.022, zf, zf + 0.72, BW.wood, { grain: 'z', cast: false });
  // (natur-haus1: the chairs look at the table – until now both turned their backs on it)
  for (const [lx, f] of [
    [1.42, 0],
    [0.08, 180],
  ]) {
    GL('desk_chair', lx, -1.46, zf, f, { h: 0.9, col: false });
    lcol(r, lx - 0.21, lx + 0.21, -1.67, -1.25, zf, zf + 0.9, 'chair');
  }
  // ---- by the front door: shoe bench, coat rail with jackets and a straw hat, the light switch, a picture ----
  const ey = -hy + T;
  gB(g, 1.55, 2.32, ey, ey + 0.34, zf + 0.38, zf + 0.42, BW.wood, { bevel: 0.005 });
  for (const x of [1.58, 2.29]) gB(g, x - 0.02, x + 0.02, ey, ey + 0.34, zf, zf + 0.38, BW.wood, { cast: false });
  gB(g, 1.6, 2.28, ey, ey + 0.32, zf + 0.12, zf + 0.14, BW.wood, { cast: false });
  gB(g, 1.52, 2.34, ey, ey + 0.025, zf + 1.56, zf + 1.66, BW.wood, { cast: false });
  lcol(r, 1.52, 2.34, ey, ey + 0.36, zf, zf + 0.45, 'bench');
  // light switch (porcelain rotary switch) on the front wall, east of the door
  const SW = [xi1 - 0.02, -0.66, 1.12];
  put(g, new THREE.CylinderGeometry(0.035, 0.038, 0.03, 16), KM.porcelain, xi1 - 0.015, SW[1], SW[2], {
    rz: Math.PI / 2,
    cast: false,
  });
  gB(g, xi1 - 0.05, xi1 - 0.028, SW[1] - 0.007, SW[1] + 0.007, SW[2] - 0.026, SW[2] + 0.026, KM.bakelite, {
    cast: false,
  });
  // v25-drinnen: the paint round the switch, where one feels for it in the dark; over the stove what came out when it was fed
  HAUS1.spur(g, 'griff', '-x', xi1, SW[1] + 0.012, SW[2] - 0.014, 0.24, 0.17, { dreh: 0.3 });
  HAUS1.spur(g, 'russ', '-y', 0.1, yi1, 1.72, 0.74, 0.76);
  H.haengt(WAE, [[-0.5, -0.1, 1.33, 1.67]], () => picture(g, 'x', -0.3, AY0 + T, 1.5, 0.34, 0.27, 3, '+y', MAT.black));
  drape(
    'N1',
    'nordost',
    'y',
    [-2.2, -1.9],
    [-1.2, -0.9],
    [
      curtain(g, 'y', -2.2, -1.9, xi1 - 0.06, 0.93, 1.95, KM.curtainLinen, '-x', 3, 0.025),
      curtain(g, 'y', -1.2, -0.9, xi1 - 0.06, 0.93, 1.95, KM.curtainLinen, '-x', 3, 0.025),
    ],
    [xi1 - 0.1, -1.55, 1.45, 1.5]
  );
  drape(
    'S1',
    'hinten',
    'y',
    [0.4, 0.66],
    [1.28, 1.54],
    [
      curtain(g, 'y', 0.4, 0.66, xi0 + 0.06, 0.98, 1.95, KM.curtainSage, '+x', 3, 0.025),
      curtain(g, 'y', 1.28, 1.54, xi0 + 0.06, 0.98, 1.95, KM.curtainSage, '+x', 3, 0.025),
    ],
    [xi0 + 0.1, 0.97, 1.45, 1.6]
  );
  // ---- the bare bulb in the middle of the room ----
  const bulb = bareBulb(g, 0.1, 0, DACH.z, 1.9); // natur-innen: it hangs from the ridge purlin
  // ---- lamps and places for the interactive part (garden/garten_in.js) ----
  const porchMat = bulbMat(0xfff2d6); // the porch lantern (built further down)
  const inLoc = (x, y, ox, oy, ex, ey2) => {
    const a = (b.az * Math.PI) / 180,
      c = worldOf(b, ox, oy),
      dx = x - c[0],
      dy = y - c[1];
    return Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) < ex && Math.abs(-dx * Math.cos(a) + dy * Math.sin(a)) < ey2;
  };
  const inside = (x, y, z) =>
    z > -0.5 && z < 2.6 && (inLoc(x, y, 0, 0, hx, hy) || inLoc(x, y, ANX.ox, ANX.oy, ANX.hx, ANX.hy));
  // draw the curtains: k = 0 open … 1 closed; the inner edges meet in the middle of the window, the folds flatten as the cloth spreads
  for (const d of drapes) {
    const pose = k => {
      d.meshes.forEach((me, i) => {
        const [o, n] = i ? [d.B[1], d.B[0]] : [d.A[0], d.A[1]],
          inner = n + (d.m - n) * k,
          s = Math.abs(inner - o) / Math.abs(n - o),
          c = (o + inner) / 2;
        me.scale.x = s;
        me.scale.z = 1 / Math.sqrt(s);
        if (d.run === 'x') me.position.x = c;
        else me.position.z = -c;
      });
    };
    GACTS.push({
      key: 'vorhang:' + d.key,
      b,
      lx: d.at[0],
      ly: d.at[1],
      z: d.at[2],
      r: d.at[3],
      room: inside,
      label: st => (d.zu ? null : st.k ? 'Vorhänge aufziehen' : 'Vorhänge zuziehen'),
      run: st => {
        st.k = st.k ? 0 : 1;
        st.dirty();
      },
      tick: (dt, st) => {
        const want = st.k ? 1 : 0,
          f = st.f || 0;
        if (f === want) return false;
        st.f = f + Math.sign(want - f) * Math.min(Math.abs(want - f), dt / 0.8);
        pose(st.f);
        return true;
      },
    });
  }
  GLAMPS.push(
    {
      key: 'ofen',
      b,
      lx: 0.1,
      ly: 1.75,
      z: zf + 0.4,
      mat: null,
      glow: 0,
      dist: 3.2,
      inten: 2.2,
      color: 0xff8a3a,
      sw: null,
      label: 'Ofen',
      room: inside,
      r: 1.0,
    },
    {
      key: 'aussen',
      b,
      lx: hx + 0.18,
      ly: 0.78,
      z: 1.92,
      mat: porchMat,
      glow: 5, // brighter than the wall it lights (it had looked like a grey ball: render/farb_buendel.js drew lit bulbs without their glow)
      dist: 6,
      inten: 1.7, // natur-insekten: a third of before – door and wall were burnt out to white
      color: 0xffd9a8,
      sw: [xi1 - 0.02, -0.8, 1.12],
      swRoom: inside,
      prio: -0.3,
      label: 'Außenlicht',
      room: () => false,
      r: 1.3,
    },
    {
      key: 'bungalow',
      b,
      lx: 0.1,
      ly: 0,
      z: 1.86,
      mat: bulb,
      glow: 2.6,
      dist: 4.3,
      inten: 8.5,
      color: 0xffd6a0,
      sw: SW,
      label: 'Licht',
      room: inside,
      r: 1.3,
    },
    {
      key: 'leselampe',
      b,
      lx: AX1 - T - 0.2,
      ly: AY0 + T + 0.2,
      z: zf + 1.44,
      mat: lampMat,
      glow: 1.2,
      dist: 2.5,
      inten: 1.8,
      color: 0xffcf8f,
      sw: [AX1 - T - 0.2, AY0 + T + 0.2, zf + 1.1],
      label: 'Leselampe',
      room: inside,
      r: 1.1,
    },
    {
      key: 'nachttisch',
      b,
      lx: xi0 + 0.15,
      ly: -2.1,
      z: zf + 0.82,
      mat: nightMat,
      glow: 1.0,
      dist: 2.2,
      inten: 1.4,
      color: 0xffcf8f,
      sw: [xi0 + 0.15, -2.1, zf + 0.6],
      label: 'Nachttischlampe',
      room: inside,
      r: 1.6,
    }
  );
  GSEATS.push(
    {
      key: 'sofa',
      b,
      lx: -1.35,
      ly: 1.98,
      eye: ss + 0.78,
      yaw: 90,
      pitch: -4,
      kind: 'sit',
      label: 'Aufs Sofa setzen',
      at: [-1.35, 1.55],
      r: 1.3,
    },
    {
      key: 'sofa2',
      b,
      lx: -0.62,
      ly: 1.85,
      eye: ss + 0.25,
      yaw: 180,
      pitch: 4,
      kind: 'lie',
      label: 'Aufs Sofa legen',
      at: [-0.7, 1.55],
      r: 1.0,
    },
    {
      key: 'bett',
      b,
      lx: bx0 + 0.3,
      ly: by1 - 0.42,
      eye: bm + 0.32,
      yaw: 0,
      pitch: 2,
      kind: 'lie',
      label: 'Ins Bett legen',
      at: [-1.2, by1 - 0.1],
      r: 1.5,
    },
    {
      key: 'sessel',
      b,
      lx: 0.62,
      ly: AY0 + 0.5,
      eye: zf + 0.42 + 0.78,
      yaw: -90,
      pitch: -4,
      kind: 'sit',
      label: 'In den Sessel setzen',
      at: [0.62, AY0 + 1.0],
      r: 1.2,
    }
  );
  // ---- walking, colliders, doors ----
  lwalk(r, -hx, hx, -hy, hy, zf);
  lwalk(r, -hx, AX1, AY0, -hy, zf);
  lwalk(r, hx, hx + 1.6, -1.3, 1.3, 0.08, 'stone');
  H.boden('S0', () => lwalk(r, -hx - 0.6, -hx, -0.5, 0.5, 0.08, 'stone'));
  H.lwc(WN, -hy, hy, hx - T, hx + 0.02, 0, zw + 0.3, [DF]);
  H.lwc([WS, WAS], AY0, hy, -hx - 0.02, -hx + T, 0, zw + 0.3, [DB]);
  H.lwc(WW, -hx, hx, hy - T, hy + 0.02, 0, zw + 0.3);
  H.lwc(WE, AX1 - T, hx, -hy - 0.02, -hy + T, 0, zw + 0.3);
  H.lwc(WAE, -hx, AX1, AY0 - 0.02, AY0 + T, 0, zaw + 0.3);
  H.lwc(WAN, AY0, -hy + T, AX1 - T, AX1 + 0.02, 0, zaw + 0.3);
  // ceilings as surfaces (like an upper floor): the shoulder camera stays below them, the walker never reaches them
  // (natur-innen: under the slopes of the room itself: garden/bungalow_dach.js)
  lwalk(r, -hx + T, AX1 - T, AY0 + T, -hy, za);
  lcol(r, KX - 0.02, xi1, 0.62, yi1, zf, kz + wt, 'kitchen');
  lcol(r, 0.53, KX, KY - 0.02, yi1, zf, kz + wt, 'kitchen');
  lcol(r, sx0, sx1, sy0, sy1, zf, zf + 0.8, 'sofa');
  lcol(r, -1.62, -0.92, 0.86, 1.34, zf, zf + 0.45, 'table');
  lcol(r, xi0, xi0 + 0.4, 0.56, 1.3, zf, zf + 0.95, 'cabinet');
  lcol(r, wx0, wx1 - 0.02, wy0 - 0.03, wy1 + 0.03, zf, wz1, 'wardrobe');
  lcol(r, xi0, xi0 + 0.42, -2.24, -1.8, zf, zf + 0.6, 'nightstand');
  lcol(r, bx0, bx1, by0, by1, zf, bm + 0.1, 'bed');
  lcol(r, 0.38, 1.12, -1.78, -1.14, zf + 0.3, zf + 0.76, 'table');
  // both house doors open outwards: front door hinged at its east jamb, back door at its west jamb
  // (natur-haus1: framed, with panes one can look through; the back door of boards, with a flap for the cat)
  const nBlatt = HD.haustuer(0.9, 1.88, MATS.white),
    sBlatt = HD.brettertuer(0.8, 1.88, MATS.white);
  paletteize(nBlatt);
  paletteize(sBlatt);
  // v25-drinnen: shoes have pushed them open, hands have held them (the back door: its boards lie 4 mm behind the middle, either side of the cat's flap)
  HAUS1.tuerSpuren(nBlatt, 0.9, 0.022);
  HAUS1.tuerSpuren(sBlatt, 0.8, 0.0052);
  ldoor('bungalowN', b, nBlatt, {
    lx: hx - 0.03,
    ly: -0.45,
    dir: [0, 1],
    w: 0.9,
    sign: -1,
    z0: zf,
    z1: zf + 1.88,
  });
  ldoor('bungalowS', b, sBlatt, {
    lx: -hx + 0.03,
    ly: 0.4,
    dir: [0, -1],
    w: 0.8,
    sign: -1,
    z0: zf,
    z1: zf + 1.88,
  });
  H.tuer('N0', 'bungalowN');
  H.tuer('S0', 'bungalowS');
  // lived-in details outside (photo-scanned, real size): rubber boots by the front door, a painted bench on the north side, the rain barrel under
  // the annex's downpipe
  // porch lamp: an old wall lantern west of the front door, switched inside by the door ('Außenlicht')
  {
    const px = hx + 0.02,
      py = 0.78,
      pz = 2.0;
    gB(g, px, px + 0.04, py - 0.06, py + 0.06, pz - 0.12, pz + 0.06, MAT.blacksteel, { cast: false });
    gB(g, px + 0.04, px + 0.16, py - 0.015, py + 0.015, pz + 0.02, pz + 0.05, MAT.blacksteel, { cast: false });
    put(g, new THREE.CylinderGeometry(0.075, 0.055, 0.14, 8, 1, true), MAT.glass, px + 0.16, py, pz - 0.07, {
      cast: false,
    }).renderOrder = 2;
    put(g, new THREE.ConeGeometry(0.1, 0.08, 8), MAT.blacksteel, px + 0.16, py, pz + 0.04, { cast: false });
    put(g, new THREE.SphereGeometry(0.03, 10, 8), porchMat, px + 0.16, py, pz - 0.08, { cast: false });
    gB(g, px + 0.11, px + 0.21, py - 0.05, py + 0.05, pz - 0.15, pz - 0.14, MAT.blacksteel, { cast: false });
  }
  put(g, new THREE.CylinderGeometry(0.03, 0.032, 0.03, 14), KM.porcelain, xi1 - 0.015, -0.8, 1.12, {
    rz: Math.PI / 2,
    cast: false,
  });
  gB(g, xi1 - 0.045, xi1 - 0.028, -0.806, -0.794, 1.098, 1.142, KM.bakelite, { cast: false });
  GL('boots', hx + 0.2, 0.7, 0.08, 172, { col: false }); // (natur-haus1: beside the door, not in its way)
  {
    // the painted bench by the door and the rain barrel are planned: Falko's photos of 26.10.2026 (7222, 7224, 7225) show neither today
    const P0 = PH,
      E0 = PH_END;
    phase(1);
    GL('bench_out', hx + 0.42, 1.55, 0.08, 180);
    GL('rain_barrel', AX1 + 0.32, AY0 + 0.05, 0, 0);
    phase(P0, E0);
  }
  // firewood stacked against the annex's back wall, a board on top; a doormat at the back door
  {
    const x0 = -hx - 0.4,
      x1 = -hx - 0.04,
      y0 = AY0 + 0.12,
      y1 = -hy - 0.15,
      logGeo = (rr, len) => new THREE.CylinderGeometry(rr, rr * 1.03, len, 9);
    gB(g, x0, x1, y0 - 0.04, y1 + 0.04, 0, 0.06, MAT.weather, { cast: false });
    const n0 = g.children.length;
    for (let row = 0, z = 0.06; row < 9; row++) {
      let y = y0 + (row % 2) * 0.04;
      let top = 0;
      while (y < y1 - 0.06) {
        const rr = 0.045 + R() * 0.025;
        put(
          g,
          logGeo(rr, x1 - x0 - R() * 0.05),
          [MAT.logs, MAT.logEnd, MAT.logEnd],
          (x0 + x1) / 2 + (R() - 0.5) * 0.04,
          y + rr,
          z + rr,
          {
            rz: Math.PI / 2,
            ry: (R() - 0.5) * 0.06,
          }
        );
        y += 2 * rr + 0.004;
        top = Math.max(top, 2 * rr);
      }
      z += top * 0.88;
    }
    // (natur-haus1: on the highest logs, not among them; two stones hold it)
    let zo = 0;
    for (const me of g.children.slice(n0)) {
      me.geometry.computeBoundingSphere();
      zo = Math.max(zo, me.position.y + (me.geometry.parameters.radiusBottom || 0));
    }
    gB(g, x0 - 0.05, x1 + 0.02, y0 - 0.08, y1 + 0.08, zo, zo + 0.025, MAT.weather);
    for (const [y, m] of [
      [y0 + 0.2, 0.1],
      [y1 - 0.25, -0.05],
    ]) {
      const me = put(g, new THREE.IcosahedronGeometry(0.075, 1), MAT.stone, (x0 + x1) / 2 + m, y, zo + 0.065, {
        s: [1.2, 0.62, 0.9],
        ry: y * 3,
      });
      me.castShadow = true;
    }
    lcol(r, x0, x1, y0 - 0.04, y1 + 0.04, 0, 1.05, 'wood');
  }
  // ===================== natur-haus1: small things of daily life (garden/details_haus1_dinge.js) =====================
  {
    const { nah, stueck, hier, spur, merke } = HAUS1,
      zt = 0.08, // the terrace
      R1 = rng(2212),
      da = n => merke('bungalow', n[0], n[1]);
    // ---- in front, by the door ----
    H.kleid('N0', () => {
      nah(g, 0.3, G => hier(G, hx + 0.32, 0.02, zt, 91.5, q => HD.fussmatte(q)), { cast: false });
      nah(g, 0.12, G => hier(G, hx, 0, 2.17, 0, q => HD.hufeisen(q)), { cast: false });
    });
    nah(g, 0.25, G => {
      hier(G, hx + 0.93, 1.0, zt, 24, q => HD.stuhl(q));
      hier(G, hx + 0.34, 1.1, zt, 0, q => HD.tischchen(q));
      hier(G, hx + 0.4, -1.9, 0, 4, q => HD.zinkwanne(q));
      hier(G, hx + 1.34, -1.12, zt, 0, q => HD.heide(q, 0.12, 0.2, 41));
      hier(G, hx + 1.12, -1.19, zt, 0, q => HD.topf(q, 0.082, 0.135, 'geranium', 42));
      hier(G, hx + 1.42, -0.86, zt, 0, q => HD.topf(q, 0.066, 0.1, 'herb', 43));
      wateringCan(G, hx + 0.72, -1.56, 0, -65, HD.ZINK, 1);
    });
    const flamme = bulbMat(0xffd59a),
      tz1 = zt + 0.595;
    nah(
      g,
      0.1,
      G => {
        hier(G, hx + 0.27, 1.2, tz1, 20, q => HD.laterne(q, flamme));
        hier(G, hx + 0.42, 1.02, tz1, 118, q => HD.buch(q));
        hier(G, hx + 0.4, 1.0, tz1 + 0.022, 150, q => HD.brille(q));
        hier(G, hx + 0.24, 1.02, tz1, 0, q => HD.becher(q));
        hier(G, hx + 0.21, 0.98, zt, 78, q => HD.stiefelknecht(q));
        hier(G, hx + 0.16, -1.2, zt, 0, q => HD.napf(q, 0x4a6f93, 'wasser'));
        hier(G, hx + 0.34, -1.22, zt, 0, q => HD.napf(q, 0xb05a3c, 'futter'));
        // what feet, pots and wind leave on the slab
        spur(G, 'tritt', 'auf', hx + 0.92, 0.12, zt, 0.3, 0.62, { dreh: 1.72 });
        spur(G, 'tritt', 'auf', hx + 1.42, -0.32, zt, 0.3, 0.62, { dreh: 1.35 });
        spur(G, 'rand', 'auf', hx + 1.0, -0.98, zt, 0.26, 0.26);
        spur(G, 'laub', 'auf', hx + 0.26, -0.68, zt, 0.42, 0.42);
        spur(G, 'moos', 'auf', hx + 1.5, 0.75, zt, 0.95, 0.22, { dreh: 1.57 });
        spur(G, 'moos', 'auf', hx + 0.62, -1.24, zt, 0.7, 0.14);
        spur(G, 'erde', 'auf', hx + 0.4, -1.9, 0.006, 0.9, 1.1);
      },
      { cast: false }
    );
    // on the wall beside the door
    H.haengt(WN, [[0.53, 0.7, 1.42, 1.56]], () => {
      nah(g, 0.1, G => hier(G, hx, 0.615, 1.5, 0, q => HD.schild(q)), { cast: false });
      for (const y of [0.548, 0.682]) spur(g, 'rost' + (y > 0.6 ? 1 : 2), '+x', hx, y, 1.395, 0.018, 0.1);
    });
    H.haengt(WN, [[-0.645, -0.585, 1.38, 1.62]], () =>
      nah(g, 0.11, G => hier(G, hx, -0.615, 1.5, 0, q => HD.thermometer(q)), { cast: false })
    );
    lcol(r, hx + 0.7, hx + 1.2, 0.74, 1.28, zt, 0.98, 'chair');
    lcol(r, hx + 0.14, hx + 0.55, 0.88, 1.32, zt, tz1, 'table');
    lcol(r, hx + 0.18, hx + 0.62, -2.23, -1.57, 0, 0.3, 'tub');
    for (const n of [
      ['matte', 'Fußmatte'],
      ['hufeisen', 'Hufeisen über der Tür'],
      ['stuhl', 'Klappstuhl mit Kissen'],
      ['tischchen', 'Blechtischchen'],
      ['wanne', 'Zinkwanne mit Hauswurz'],
      ['heide', 'Topf mit Heide'],
      ['geranie', 'Topf mit Geranie'],
      ['thymian', 'Topf mit Thymian'],
      ['kanne', 'Gießkanne'],
      ['laterne', 'Sturmlaterne'],
      ['buch', 'halb gelesenes Buch mit Brille'],
      ['becher', 'Kaffeebecher'],
      ['knecht', 'Stiefelknecht'],
      ['napf', 'Näpfe für die Katze'],
      ['schild', 'Emailleschild „Bitte Füße abtreten“'],
      ['thermometer', 'Thermometer'],
    ])
      da(n);
    // the storm lantern on the little table: lit and put out by hand
    const vorn = (x, y, z) => z > -0.5 && z < 2.6 && inLoc(x, y, hx + 1.0, 0, 1.6, 2.6);
    GLAMPS.push({
      key: 'sturmlaterne',
      b,
      lx: hx + 0.27,
      ly: 1.2,
      z: tz1 + 0.16,
      mat: flamme,
      glow: 3.2,
      dist: 4.2,
      inten: 3.4,
      color: 0xffb765,
      sw: [hx + 0.27, 1.2, tz1 + 0.1],
      swRoom: vorn,
      prio: 0,
      label: 'Laterne',
      room: () => false,
      r: 1.25,
    });
    // small bulbs along the two front rafters, a panel the size of a hand on the eaves board feeds them (there is no mains here)
    const kette = bulbMat(0xfff0cf),
      kx = hx + 1.25 - 0.115,
      kz = y => ZR(y) - 0.142;
    H.kleid('N0', () => {
      const G = nah(
        g,
        0.1,
        q => {
          const B = [];
          for (const sy of [1, -1])
            B.push(
              HD.lichterkette(
                q,
                [2.86, 2.15, 1.44, 0.74, 0.1].map(y => [kx, sy * y, kz(y)]),
                kette
              )
            );
          for (const e of B) q.add(e);
          const pv = gB(q, hx + 0.9, hx + 1.02, hy + 0.466, hy + 0.472, 1.83, 1.92, HAUS1.F(0x1b2740, 0.2, 0.3), {
            cast: false,
          });
          pv.rotation.x = -0.1;
        },
        { cast: false, eigen: [kette] }
      );
      G.name = 'lichterkette';
    });
    GLAMPS.push({
      key: 'lichterkette',
      b,
      lx: hx + 1.0,
      ly: 0,
      z: 2.5,
      mat: kette,
      glow: 2.6,
      dist: 5.5,
      inten: 3.2,
      color: 0xffd9a0,
      sw: [hx + 0.1, 0.62, 1.2],
      swRoom: vorn,
      prio: -0.05,
      label: 'Lichterkette',
      room: () => false,
      r: 1.1,
    });
    da(['lichterkette', 'Lichterkette unter dem Vordach']);
    // the broom leans on the shutter; pushed, it falls and claps on the slab
    {
      const B = new THREE.Group(),
        lehnt = 0.176,
        liegt = -Math.PI / 2 + 0.03;
      B.position.copy(V(hx + 0.28, -0.93, zt));
      B.rotation.z = lehnt;
      g.add(B);
      stueck(B, 0.2, q => HD.besen(q));
      const klapp = A => {
        const q = A && A.ready && A.ready() && A.raw();
        if (!q) return;
        const c = q.ctx;
        for (const [d, f, v] of [
          [0, 310, 0.16],
          [0.012, 720, 0.07],
        ]) {
          const o = c.createOscillator(),
            gn = c.createGain(),
            t = c.currentTime + 0.01 + d;
          o.type = 'triangle';
          o.frequency.setValueAtTime(f, t);
          o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.08);
          gn.gain.setValueAtTime(0.0001, t);
          gn.gain.exponentialRampToValueAtTime(v, t + 0.004);
          gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
          o.connect(gn);
          gn.connect(q.sfx);
          o.start(t);
          o.stop(t + 0.14);
        }
      };
      GACTS.push({
        key: 'besen',
        b,
        lx: hx + 0.45,
        ly: -0.93,
        z: 0.9,
        r: 0.95,
        room: vorn,
        label: st => (st.w ? null : st.k ? 'Besen wieder anlehnen' : 'Besen anstoßen'),
        run: st => {
          st.k = st.k ? 0 : 1;
          st.w = 1;
          st.v = st.k ? -0.35 : 0;
          if (!st.k)
            st.think(
              'Den Besen auf den Stiel stellen oder aufhängen – auf den Borsten stehend biegen sie sich mit der Zeit krumm.'
            );
        },
        tick: (dt, st) => {
          if (!st.w) return false;
          const h = Math.min(dt, 0.07);
          if (st.k) {
            st.v -= (Math.sin(Math.max(0.05, lehnt - B.rotation.z)) * 11 + 0.8) * h;
            B.rotation.z += st.v * h;
            if (B.rotation.z <= liegt) {
              B.rotation.z = liegt;
              st.sound(klapp);
              st.v = Math.abs(st.v) > 1.2 ? -st.v * 0.24 : 0;
              if (!st.v) st.w = 0;
            }
          } else {
            B.rotation.z = Math.min(lehnt, B.rotation.z + h * 2.2);
            if (B.rotation.z >= lehnt) st.w = 0;
          }
          B.position.y = zt + 0.034 * Math.min(1, Math.max(0, -B.rotation.z / 1.5));
          if (!st.w) st.dirty();
          return true;
        },
      });
      da(['besen', 'Reisigbesen']);
    }
    // a wind chime under the ridge purlin: rings when touched, now and then by itself while somebody stands near
    {
      const Wi = new THREE.Group();
      Wi.position.copy(V(hx + 0.86, 0, ZR(0) - 0.0217 - 0.1085 + 0.004 - 0.16));
      g.add(Wi);
      const { rohre, schwengel } = HD.windspiel(Wi);
      for (const q of [rohre, schwengel]) {
        paletteize(q);
        for (const me of mergeGroup(q, { cast: false })) me.userData.fernR = 0.1;
      }
      const TON = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093];
      const kling = (n, laut) => A => {
        const q = A && A.ready && A.ready() && A.raw();
        if (!q) return;
        const c = q.ctx;
        let t = c.currentTime + 0.02;
        for (let i = 0; i < n; i++) {
          const f = TON[Math.floor(Math.random() * TON.length)];
          for (const [k, v, d] of [
            [1, 1, 2.6],
            [2.76, 0.32, 1.1],
            [5.4, 0.1, 0.4],
          ]) {
            const o = c.createOscillator(),
              gn = c.createGain();
            o.frequency.value = f * k * (1 + (Math.random() - 0.5) * 0.004);
            gn.gain.setValueAtTime(0.0001, t);
            gn.gain.exponentialRampToValueAtTime(0.03 * v * laut, t + 0.004);
            gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
            o.connect(gn);
            gn.connect(q.sfx);
            o.start(t);
            o.stop(t + d + 0.05);
          }
          t += 0.07 + Math.random() * 0.32;
        }
      };
      GACTS.push({
        key: 'windspiel',
        b,
        lx: hx + 0.86,
        ly: 0,
        z: 1.7,
        r: 0.9,
        room: vorn,
        label: () => 'Windspiel antippen',
        run: st => {
          st.a = 0.34;
          st.sound(kling(7, 1));
        },
        tick: (dt, st) => {
          st.t = (st.t || 0) + dt;
          st.nx = st.nx ?? 14;
          if (st.t > st.nx) {
            st.t = 0;
            st.nx = 24 + Math.random() * 50;
            if (st.near(7)) {
              st.a = Math.max(st.a || 0, 0.1);
              st.sound(kling(2 + Math.floor(Math.random() * 2), 0.4));
            }
          }
          if (!st.a) return false;
          st.p = (st.p || 0) + dt;
          st.a = st.a < 0.004 ? 0 : st.a * Math.exp(-dt * 0.55);
          rohre.rotation.set(
            Math.sin(st.p * 4.1) * st.a * 0.5,
            Math.sin(st.p * 1.3) * st.a,
            Math.cos(st.p * 3.7) * st.a * 0.4
          );
          schwengel.rotation.set(
            Math.sin(st.p * 3.3 + 1) * st.a,
            Math.sin(st.p * 0.9) * st.a * 2,
            Math.cos(st.p * 2.9) * st.a
          );
          return true;
        },
      });
      da(['windspiel', 'Windspiel']);
    }
    // ---- the west side: spade and rake lean under the eaves where no window is ----
    H.haengt(WW, [[1.86, 2.36, 0.1, 1.48]], () =>
      nah(g, 0.22, G => {
        const lehne = (x, d, w, fn) => {
          const q = new THREE.Group();
          q.position.copy(V(x, hy + d, 0));
          q.rotation.x = w;
          G.add(q);
          hier(q, 0, 0, 0, 90, fn);
        };
        lehne(1.98, 0.205, 0.185, HD.spaten);
        lehne(2.2, 0.27, 0.176, HD.rechen);
      })
    );
    da(['spaten', 'Spaten']);
    da(['rechen', 'Rechen']);
    // ---- behind the house: where the firewood is split ----
    H.kleid('S0', () =>
      nah(g, 0.3, G => hier(G, -hx - 0.32, 0, 0.08, 90, q => HD.fussmatte(q, 0.68, 0.38)), { cast: false })
    );
    nah(g, 0.3, G => {
      hier(G, -hx - 0.95, -1.62, 0, 0, q => HD.hackklotz(q));
      hier(G, -hx - 0.31, -2.24, 0, 84, q => {
        HD.korb(q);
        // kindling in it
        for (let i = 0; i < 17; i++) {
          const x = (R1() - 0.5) * 0.24,
            y = (R1() - 0.5) * 0.34;
          HAUS1.stab(
            q,
            [x * 0.8, y * 0.8, 0.02],
            [x * 1.15 + (R1() - 0.5) * 0.06, y * 1.1 + (R1() - 0.5) * 0.06, 0.24 + R1() * 0.1],
            0.008 + R1() * 0.004,
            HAUS1.F([0xc9a26a, 0xb98f58, 0xd2b283][i % 3], 0.95),
            4,
            0.008
          );
        }
      });
      for (const [x, y, w] of [
        [-hx - 0.2, -0.68, 172],
        [-hx - 0.21, -0.8, 184],
      ])
        hier(G, x, y, 0, w, q => HD.pantoffel(q, HAUS1.F(0x3f6b45, 0.6)));
      spur(G, 'erde', 'auf', -hx - 0.95, -1.62, 0.005, 1.5, 1.7);
      spur(G, 'laub', 'auf', -hx - 0.2, -1.25, 0.012, 0.5, 0.5);
    });
    lcol(r, -hx - 1.16, -hx - 0.74, -1.83, -1.41, 0, 0.42, 'block');
    lcol(r, -hx - 0.5, -hx - 0.12, -2.5, -1.98, 0, 0.24, 'basket');
    for (const n of [
      ['klotz', 'Hackklotz mit Axt und Spänen'],
      ['korb', 'Weidenkorb mit Anmachholz'],
      ['clogs', 'Gartenschuhe an der Hintertür'],
      ['klappe', 'Katzenklappe'],
    ])
      da(n);
    // ---- under the lean-to ----
    nah(g, 0.25, G => {
      hier(G, 1.0, AY0 - 0.32, 0, 40, q => HD.eimer(q));
      const yb = LT.y0 - LT.w + 0.55;
      for (const x of [-0.94, -0.66])
        HAUS1.draht(
          G,
          [
            [x, yb - 0.3, 0.02],
            [x, yb - 0.306, 0.24],
            [x, yb - 0.2, 0.327],
            [x, yb + 0.2, 0.327],
            [x, yb + 0.306, 0.24],
            [x, yb + 0.3, 0.02],
          ],
          0.006,
          HAUS1.F(0x6f7f8c, 0.9),
          26,
          5
        );
      for (let i = 0; i < 5; i++)
        gB(
          G,
          0.62 + (i % 2) * 0.255,
          0.86 + (i % 2) * 0.255,
          LT.y0 - LT.w + 0.2,
          LT.y0 - LT.w + 0.315,
          Math.floor(i / 2) * 0.072,
          Math.floor(i / 2) * 0.072 + 0.07,
          HAUS1.F([0x9a4f3a, 0x8c4634, 0xa65a42][i % 3], 0.95),
          { bevel: 0.005 }
        );
      for (const [x, y] of [
        [-2.0, LT.y0 - 0.55],
        [-0.75, LT.y0 - 0.5],
        [0.5, LT.y0 - 0.55],
      ])
        spur(G, 'erde', 'auf', x, y, 0.006, 1.35, 1.6, { dreh: x });
      spur(G, 'laub', 'auf', -1.4, AY0 - 0.5, 0.014, 0.6, 0.6);
      spur(G, 'laub', 'auf', 0.75, LT.y0 - 0.3, 0.014, 0.5, 0.5, { dreh: 2 });
    });
    da(['eimer', 'Zinkeimer']);
    da(['ziegel', 'ein paar alte Ziegel']);
    // ---- inside ----
    H.haengt(WN, [[-0.86, -0.6, 1.4, 1.56]], () =>
      nah(g, 0.09, G => hier(G, xi1, -0.73, 1.5, 180, q => HD.schluesselbrett(q)), { cast: false })
    );
    H.haengt(WAN, [[-2.84, -2.6, 1.2, 1.56]], () =>
      nah(
        g,
        0.12,
        G => {
          HAUS1.tafel(G, 'kalender', 0.21, 0.296, AX1 - T - 0.004, -2.72, 1.4, { ry: -Math.PI / 2 });
          HAUS1.zyl(G, AX1 - T - 0.004, -2.72, 1.546, 1.556, 0.004, HD.EISEN, 6);
        },
        { cast: false }
      )
    );
    nah(
      g,
      0.09,
      G => {
        const ztisch = zf + 0.754;
        hier(G, 0.553, -1.37, ztisch, 8, q => HD.zeitung(q));
        hier(G, 0.93, -1.63, ztisch, 0, q => HD.teller(q));
        hier(G, 0.98, -1.34, ztisch, 0, q => HD.becher(q, KM.enamelRed));
        hier(G, 0.92, 2.05, tz + 0.04, 10, q => HD.brot(q));
        hier(G, 1.24, 2.33, tz, 0, q => HD.flasche(q, 0x6b7a3a));
        hier(G, 1.4, 2.35, tz, 0, q => HD.flasche(q, 0xd8cfae, 0.13, 0.026));
      },
      { cast: false }
    );
    // a kitchen clock over the keys: it goes by the time of the game (looked at twice a second while somebody is in the house)
    const uhr = [xi1, -0.73, 1.87];
    H.haengt(WN, [[-0.84, -0.62, 1.76, 1.98]], () =>
      nah(
        g,
        0.12,
        G => {
          const [x, y, z] = uhr,
            rot = HAUS1.F(0x9c3a30, 0.4, 0.1);
          put(G, HAUS1.aufFeld(new THREE.CircleGeometry(0.098, 32), 'uhr'), HAUS1.bild(), x - 0.021, y, z, {
            ry: -Math.PI / 2,
            cast: false,
          });
          put(G, new THREE.TorusGeometry(0.102, 0.011, 7, 32), rot, x - 0.016, y, z, { ry: Math.PI / 2, cast: false });
          put(G, new THREE.CylinderGeometry(0.1, 0.1, 0.018, 28), rot, x - 0.01, y, z, {
            rz: Math.PI / 2,
            cast: false,
          });
        },
        { cast: false }
      )
    );
    {
      const Z = [0.056, 0.082].map((l, i) => {
        const geo = new THREE.BoxGeometry(i ? 0.0045 : 0.007, l, 0.0015);
        geo.translate(0, l / 2 - 0.012, 0);
        const me = put(g, geo, HAUS1.F(0x1c1a18, 0.5), uhr[0] - 0.0235 - i * 0.002, uhr[1], uhr[2], {
          ry: -Math.PI / 2,
          cast: false,
        });
        me.userData.noMerge = true;
        return me;
      });
      GACTS.push({
        key: 'uhr',
        b,
        lx: uhr[0] - 0.1,
        ly: uhr[1],
        z: 1.9,
        r: 0.1,
        label: () => null,
        run: () => {},
        tick: (dt, st) => {
          st.t = (st.t ?? 1) + dt;
          const C = window.CLOCK;
          if (st.t < 0.5 || !C || !st.near(6)) return false;
          st.t = 0;
          const m = Math.floor(C.t) % 720;
          if (m === st.m) return false;
          st.m = m;
          Z[0].rotation.set(0, -Math.PI / 2, (-m / 720) * Math.PI * 2);
          Z[1].rotation.set(0, -Math.PI / 2, (-(m % 60) / 60) * Math.PI * 2);
          return true;
        },
      });
    }
    for (const n of [
      ['schluessel', 'Schlüsselbrett'],
      ['kalender', 'Kalender'],
      ['zeitung', 'Zeitung und Kaffee auf dem Tisch'],
      ['brot', 'Brot mit Messer und Krümeln'],
      ['flaschen', 'Ölflasche und Salz'],
      ['uhr', 'Küchenuhr'],
    ])
      da(n);
  }
  // natur-haus1: the room lived in (garden/details_haus1_bungalow.js)
  WOHNEN.bungalow({
    g,
    b,
    inside,
    r,
    R,
    H,
    W: { WW, WE, WN, WS, WAS, WAE, WAN },
    zf,
    xi0,
    xi1,
    yi1,
    AX: AX1 - T,
    AY: AY0 + T,
    zw,
    za,
    dach: DACH, // natur-innen
    KX,
    KY,
    kz,
    tz,
  });
  // … and in the evening the light of its lamps falls out of the windows onto terrace and lawn, the lanterns outside have their pool of light
  // (garden/details_haus1_licht.js: one picture over the ground, no lights)
  FENSTERLICHT.boden(g, [-hx - 3.6, hx + 3.6, AY0 - 3.6, hy + 3.6], 0.14, [
    [-hx, hx, -hy, hy],
    [-hx, AX1, AY0, -hy],
  ]);
  for (const [Wd, id, lampen, vorhang] of [
    [WN, 'N1', [['bungalow', 1]], 'nordost'],
    [WN, 'N2', [['bungalow', 0.8]]],
    [WS, 'S1', [['bungalow', 1]], 'hinten'],
    [WW, 'W0', [['bungalow', 1]], 'sofa'],
    [WW, 'W1', [['bungalow', 0.8]]],
    [
      WAE,
      'AE0',
      [
        ['bungalow', 0.5],
        ['nachttisch', 0.6],
      ],
      'anbau',
    ],
    [
      WAE,
      'AE1',
      [
        ['bungalow', 0.5],
        ['leselampe', 0.75],
      ],
    ],
    [
      WAN,
      'AN0',
      [
        ['bungalow', 0.35],
        ['leselampe', 0.6],
      ],
    ],
  ])
    H.kleid(id, () =>
      FENSTERLICHT.fenster(
        g,
        Wd,
        Wd.ops.find(o => o.id === id),
        Wd === WAE || Wd === WAN ? lampen : [...lampen, ['kerzen', 0.35], ['ofen', 0.4]],
        vorhang
      )
    );
  H.kleid('N0', () =>
    FENSTERLICHT.fenster(g, WN, { a0: -0.34, a1: 0.34, s: 1.06, h: 1.9 }, [['bungalow', 0.75]], null, 2.6)
  );
  FENSTERLICHT.lache(g, hx + 0.95, 0.7, 0.096, 1.7, [['aussen', 1]]);
  FENSTERLICHT.lache(g, hx + 0.9, 0, 0.1, 2.4, [['lichterkette', 0.75]]);
  FENSTERLICHT.lache(g, hx + 0.45, 1.2, 0.104, 0.95, [['sturmlaterne', 0.9]]);
  FENSTERLICHT.wache(b);
  // feat/einrichtung: the style layer hangs here (it moves with the building in the plan view)
  BUNG.anchor = siteGroup(b);
  Object.assign(BUNG, {
    inside,
    xi0,
    xi1,
    yi0: -hy + T,
    yi1,
    zw,
    AX1,
    AY0,
    T,
    bulb: [0.1, 0, 1.9],
    decke: DACH.hoehe,
    R,
  });
  INSIDE.push({ b, hx, hy, ox: 0, oy: 0, z0: 0, z1: zr, name: 'Bungalow' });
  INSIDE.push({ b, hx: ANX.hx, hy: ANX.hy, ox: ANX.ox, oy: ANX.oy, z0: 0, z1: zaw + 0.6, name: 'Bungalow – Anbau' });
  FOOT.push({ b, hx: hx + 0.1, hy: hy + 0.1, ox: 0, oy: 0 });
  FOOT.push({ b, hx: ANX.hx + 0.1, hy: ANX.hy + 0.1, ox: ANX.ox, oy: ANX.oy });
  // natur-haus1: nothing grows through the slabs before the doors, nor where the wood is split
  FOOT.push({ b, hx: 0.8, hy: 1.32, ox: hx + 0.82, oy: 0 });
  FOOT.push({ b, hx: 0.32, hy: 0.52, ox: -hx - 0.32, oy: 0 });
  FOOT.push({ b, hx: 0.4, hy: 0.4, ox: -hx - 0.95, oy: -1.62 });
  keysEnd();
  interiorNoShadow(
    g,
    (x, y, z) =>
      z > 0.16 &&
      z < 2.08 &&
      ((Math.abs(x) < hx - T - 0.02 && Math.abs(y) < hy - T - 0.02) ||
        (x > -hx + T && x < AX1 - T && y > AY0 + T && y < -hy))
  );
  paletteize(g, [plateM]);
}

bldEnd(BLD.bungalow);
