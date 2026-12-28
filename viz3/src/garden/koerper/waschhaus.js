// ===================== the washhouse as a building block (koerper/bau.js; its place in this garden: garden/washhouse.js) =====================
import * as THREE from 'three';
import { MAT } from '../../core/mats.js';
import { ANISO, plain } from '../../core/assets.js';
import { beam, boardLeaf, cyl } from '../../core/geo.js';
import {
  FOOT,
  gB,
  hauswaende, // echt-bauen passung
  INSIDE,
  lcol,
  ldoor,
  ljamb,
  lwalk,
  lwin,
  MATS,
  rotDesc,
  siteGroup,
  slopeSlab,
} from '../site_base.js';
import { HUELLE } from '../huelle.js';
import { bulbMat, GLAMPS, paletteize } from '../garten_kit.js'; // natur-haus1
import { WERKEL } from '../details_haus1_garten.js'; // natur-haus1
import { FENSTERLICHT } from '../details_haus1_licht.js'; // natur-haus1
import { KOERPER } from './bau.js';
// ===== Waschhaus (2,0 × 2,4 m) nördlich vom Gewächshaus vor der großen Erle: Holz, Pultdach mit Dachpappe, Tür zur Gartenseite (West), Toilette, Waschbecken, Regentonne =====
// The front towards the garden is painted (photos 26.10.2026, Falko 30.10.): three boards side by side – sage green with a blue coral shape and
// yellow spots, the door blue with a yellow leaf, yellow with a sage shape and a big blue circle – in the manner of paper cut-outs.
function muralTexture() {
  const W = 768,
    H = 464,
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d'),
    SAGE = '#a3bba5',
    BLUE = '#4b74c6',
    YEL = '#e8c94b';
  const blob = (x, y, rx, ry, a = 0) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
    c.fill();
  };
  const panels = [
    [0, 266, SAGE],
    [266, 506, BLUE],
    [506, 768, YEL],
  ];
  for (const [x0, x1, col] of panels) {
    c.fillStyle = col;
    c.fillRect(x0, 0, x1 - x0, H);
  }
  // left: a blue coral on sage, yellow spots
  c.fillStyle = BLUE;
  c.fillRect(118, 50, 44, 380);
  for (const [x, y, rx, ry] of [
    [80, 112, 58, 28],
    [196, 150, 60, 30],
    [70, 242, 52, 26],
    [204, 292, 52, 28],
    [112, 386, 74, 36],
  ])
    blob(x, y, rx, ry);
  c.fillStyle = YEL;
  for (const [x, y, rx, ry] of [
    [52, 62, 34, 40],
    [222, 58, 20, 26],
    [38, 332, 20, 30],
  ])
    blob(x, y, rx, ry);
  // middle (the door): a yellow oak leaf on blue
  c.fillStyle = YEL;
  blob(386, 208, 74, 108);
  for (const [x, y, rx, ry] of [
    [328, 92, 40, 30],
    [442, 86, 44, 32],
    [306, 190, 34, 28],
    [462, 200, 34, 30],
    [334, 300, 40, 30],
    [440, 310, 40, 28],
  ])
    blob(x, y, rx, ry);
  c.fillRect(368, 320, 36, 112);
  c.fillStyle = SAGE;
  blob(468, 404, 22, 30);
  // right: a sage coral on yellow, a small and a big blue circle
  c.fillStyle = SAGE;
  c.fillRect(612, 54, 40, 210);
  for (const [x, y, rx, ry] of [
    [592, 72, 62, 30],
    [676, 112, 56, 30],
    [588, 172, 52, 32],
    [698, 214, 46, 30],
  ])
    blob(x, y, rx, ry);
  c.fillStyle = BLUE;
  blob(676, 152, 18, 18);
  blob(668, 344, 86, 86);
  // weathered boards: the joints every 12 cm, a little grain
  for (let y = 38; y < H; y += 38) {
    c.fillStyle = 'rgba(40,40,30,0.28)';
    c.fillRect(0, y, W, 2);
    c.fillStyle = 'rgba(255,255,240,0.10)';
    c.fillRect(0, y + 2, W, 1);
  }
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,240' : '30,30,20'},${0.04 + Math.random() * 0.05})`;
    c.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 14, 1);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = ANISO;
  const m = plain({ map: tex, roughness: 0.85 });
  m.userData.own = true; // its own picture: not baked into the colour palette (garden/garten_kit.js)
  return m;
}
// a painted board as a plane: u0..u1 of the mural, w wide, from z0 to z1; faces -z of its parent (the outside); v0..v1: the part of the
// mural's height it shows (a piece beside a new opening – echt-bauen umbau)
function muralPlane(parent, mat, u0, u1, w, z0, z1, pos, rotY, v0 = 0, v1 = 1) {
  const geo = new THREE.PlaneGeometry(w, z1 - z0),
    uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
    if (v0 || v1 !== 1) uv.setY(i, v0 + uv.getY(i) * (v1 - v0));
  }
  const me = new THREE.Mesh(geo, mat);
  me.position.copy(pos);
  me.rotation.y = rotY;
  me.receiveShadow = true;
  parent.add(me);
  return me;
}
function haus(b, key) {
  const g = siteGroup(b),
    lampe = key === 'washhouse' ? 'waschlaterne' : key + '-laterne';
  const hx = b.L / 2,
    hy = b.W / 2,
    z0 = 0.1,
    zh = 2.25,
    zl = 2.0,
    T = 0.06,
    dA = -0.38,
    dB = 0.37;
  const r = rotDesc(b);
  const zTop = y => zh + ((zl - zh) * (y + hy)) / (2 * hy);
  gB(g, -hx, hx, -hy, hy, 0, z0, MAT.conc, { cast: false });
  const wm = MAT.larch;
  // echt-bauen umbau: the four walls as data (garden/huelle.js) – built as before, and again with other openings when a draft has them.
  // The rafters run from south to north: these two walls carry the roof; west and east only brace. Inside one sees the boards.
  const H = HUELLE.haus(key, { b, g, r, stil: { fw: 0.04, wechsel: true } }),
    wand = d => H.wand(Object.assign({ zb: z0, zf: z0 + 0.01, zs: z0 + 1.78 }, d)),
    WS = wand({
      id: 'S',
      name: 'Südwand',
      run: 'x',
      k: -1,
      a0: -hx,
      a1: hx,
      aus: -hy,
      inn: -hy + T,
      zw: [
        [-hx, zh],
        [hx, zh],
      ],
      traegt: 'sparren',
      last: hy + 0.25,
      innen: [{ a0: -0.47, a1: 0.12, z0: z0, z1: z0 + 1.6, name: 'das Waschbecken mit dem Spiegel' }],
      aussen: [{ a0: -0.94, a1: 0.72, z0: 0, z1: 0.78, name: 'der Holzstapel' }],
    }),
    WN = wand({
      id: 'N',
      name: 'Nordwand',
      run: 'x',
      k: 1,
      a0: -hx,
      a1: hx,
      aus: hy,
      inn: hy - T,
      zw: [
        [-hx, zl],
        [hx, zl],
      ],
      traegt: 'sparren',
      last: hy + 0.25,
      ops: [{ id: 'N0', art: 'fenster', a0: -0.25, a1: 0.25, s: z0 + 1.4, h: z0 + 1.78 }],
      innen: [{ a0: -0.1, a1: 0.8, z0: z0 + 1.25, z1: z0 + 1.28, name: 'das Wandbrett' }],
      aussen: [{ a0: 0.2, a1: 0.8, z0: 0, z1: 0.9, name: 'die Regentonne' }],
    }),
    seite = d =>
      wand(
        Object.assign(
          {
            run: 'y',
            a0: -hy,
            a1: hy,
            zw: [
              [-hy, zh],
              [hy, zl],
            ],
          },
          d
        )
      ),
    WW = seite({
      id: 'W',
      name: 'Westwand',
      k: -1,
      aus: -hx,
      inn: -hx + T,
      ops: [{ id: 'W0', art: 'tuer', a0: dA, a1: dB, s: z0, h: z0 + 1.92 }],
    }),
    WO = seite({
      id: 'O',
      name: 'Ostwand',
      k: 1,
      aus: hx,
      inn: hx - T,
      innen: [
        { a0: -0.25, a1: 0.25, z0: z0, z1: z0 + 0.85, name: 'das WC' },
        { a0: 0.35, a1: 0.72, z0: z0, z1: z0 + 0.4, name: 'der Wasserkanister' },
      ],
    });
  // echt-bauen passung: the walls for what is built on
  hauswaende(
    key,
    b,
    [WS, WN, WW, WO].map(W => [W.run, W.aus, W.a0, W.a1, W.k, 'wand', W.ops])
  );
  H.lw(WS, -hx, hx, -hy, -hy + T, z0, zh, wm, { grain: 'z' });
  H.lw(WN, -hx, hx, hy - T, hy, z0, zl, wm, { grain: 'z' });
  for (const W of [WW, WO]) {
    const t0 = W === WO ? hx - T : -hx,
      t1 = W === WO ? hx : -hx + T;
    H.lw(W, -hy + T, hy - T, t0, t1, z0, zl, wm, { grain: 'z' });
    H.trap(W, -hy + T, hy - T, t0, t1, zl, zTop(-hy + T), zl, wm);
  }
  H.kleid('N0', () =>
    lwin(g, 'x', -0.25, 0.25, hy - T / 2, z0 + 1.4, z0 + 1.78, { frame: MATS.white, fw: 0.04, depth: T + 0.02 })
  );
  H.kleid('W0', () => ljamb(g, 'y', dA, dB, -hx - 0.005, -hx + T, z0, z0 + 1.92, MAT.frame, 0.04));
  H.tuer('W0', key);
  gB(g, -hx + T, hx - T, -hy + T, hy - T, z0, z0 + 0.01, MAT.slate, { cast: false });
  // echt-bauen umbau: the roof from its overhangs south and north – as built, and again where a draft cuts one back
  H.dach({ S: 0.25, N: 0.25 }, (G, u) => {
    const ya = -hy - u.S,
      ye = hy + u.N,
      ym = (u.N - u.S) / 2,
      zm = (zh + zl) / 2 + ((zl - zh) * ym) / (2 * hy);
    for (let i = 0; i < 5; i++) {
      const x = -hx + 0.05 + (i * (b.L - 0.1)) / 4;
      beam([x, ya, zTop(ya) + 0.05], [x, ye, zTop(ye) + 0.05], 0.05, 0.1, MAT.kvh, { parent: G });
    }
    slopeSlab(G, 0, ym, zm + 0.12, b.L + 0.2, b.W + (u.S + u.N), 0.024, -(zTop(ya) - zTop(ye)), MAT.plank);
    slopeSlab(G, 0, ym, zm + 0.145, b.L + 0.24, b.W + (u.S + u.N) + 0.04, 0.012, -(zTop(ya) - zTop(ye)), MATS.felt);
  });
  cyl(hx - 0.35, 0.2, zl + 0.1, zh + 0.75, 0.04, MAT.steel, 12, undefined, { parent: g });
  H.kleid('W0', () => gB(g, -hx - 0.7, -hx, -0.5, 0.5, 0, 0.08, MAT.conc, { cast: false })); // the step goes with its door
  // interior: WC at the east wall facing the door, washbasin with tap and mirror on the south wall, shelf on the north wall, water canister
  gB(g, -0.45, 0.1, -hy + T, -hy + T + 0.4, z0, z0 + 0.8, MAT.larchIn, { grain: 'z' });
  gB(g, -0.47, 0.12, -hy + T, -hy + T + 0.42, z0 + 0.8, z0 + 0.83, MAT.oak, { cast: false });
  gB(g, -0.1, 0.8, hy - T - 0.25, hy - T, z0 + 1.25, z0 + 1.28, MAT.oak, { cast: false });
  // natur-haus1: what stands and hangs in it and round it (garden/details_haus1_garten.js); the lantern over the basin is lit by hand
  const flamme = bulbMat(0xffd59a);
  WERKEL.waschhaus({ g, H, W: { WS, WN, WW, WO }, hx, hy, T, z0, zTop, flamme });
  H.kleid('N0', () => FENSTERLICHT.fenster(g, WN, WN.ops[0], [[lampe, 0.6]], null, 2.4));
  GLAMPS.push({
    key: lampe,
    b,
    lx: -0.46,
    ly: -0.8,
    z: 1.98,
    mat: flamme,
    glow: 3.2,
    dist: 3.4,
    inten: 3,
    color: 0xffb765,
    sw: [-0.46, -0.8, 1.7],
    label: 'Laterne',
    room: (x, y, z) => {
      const a = (b.az * Math.PI) / 180,
        dx = x - b.c[0],
        dy = y - b.c[1];
      return (
        z < 2.4 &&
        Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) < hx &&
        Math.abs(-dx * Math.cos(a) + dy * Math.sin(a)) < hy
      );
    },
    r: 1.3,
  });
  lwalk(r, -hx, hx, -hy, hy, z0 + 0.01, 'stone');
  H.boden('W0', () => lwalk(r, -hx - 0.7, -hx, -0.5, 0.5, 0.08, 'stone'));
  H.lwc(WS, -hx, hx, -hy - 0.02, -hy + T, 0, zh);
  H.lwc(WN, -hx, hx, hy - T, hy + 0.02, 0, zl);
  H.lwc(WW, -hy, hy, -hx - 0.02, -hx + T, 0, zl, [{ a0: dA, a1: dB, s: -0.1, h: z0 + 1.92 }]);
  H.lwc(WO, -hy, hy, hx - T, hx + 0.02, 0, zh);
  lcol(r, 0.48, 0.94, -0.25, 0.25, z0, z0 + 0.85, 'wc');
  lcol(r, -0.47, 0.12, -hy + T, -hy + T + 0.42, z0, z0 + 0.95, 'sink');
  lcol(r, 0.55, 0.9, 0.45, 0.76, z0, z0 + 0.5, 'canister');
  lcol(r, 0.2, 0.8, hy + 0.1, hy + 0.7, 0, 0.9, 'barrel');
  lcol(r, -0.92, 0.68, -hy - 0.4, -hy, 0, 0.78, 'wood');
  // the painted front: the boards left and right of the door on the west wall (local x = -hx; u runs north to south, as seen from the
  // garden), the middle board on the door leaf (its outside is the leaf's -z face)
  const MURAL = muralTexture(),
    PZ0 = 0.25,
    PZ1 = 1.7,
    uA = (hy - dB) / b.W,
    uB = (hy - dA) / b.W;
  for (const [ya, yb] of [
    [dB, hy],
    [-hy, dA],
  ])
    H.flaeche(WW, ya, yb, PZ0, PZ1, (G, p0, p1, q0, q1) =>
      muralPlane(
        G,
        MURAL,
        (hy - p1) / b.W,
        (hy - p0) / b.W,
        p1 - p0,
        q0,
        q1,
        new THREE.Vector3(-hx - 0.004, (q0 + q1) / 2, -(p0 + p1) / 2),
        -Math.PI / 2,
        (q0 - PZ0) / (PZ1 - PZ0),
        (q1 - PZ0) / (PZ1 - PZ0)
      )
    );
  const leaf = boardLeaf(0.73, 1.9, { mat: MAT.larchIn, boards: false });
  muralPlane(
    leaf,
    MURAL,
    uA,
    uB,
    0.71,
    0,
    PZ1 - PZ0,
    new THREE.Vector3(0.365, (PZ0 + PZ1) / 2 - z0 - 0.01, -0.032),
    Math.PI
  );
  ldoor(key, b, leaf, {
    lx: -hx + 0.03,
    ly: dA + 0.01,
    dir: [0, 1],
    w: 0.73,
    sign: 1,
    z0: z0 + 0.01,
    z1: z0 + 1.91,
  });
  INSIDE.push({ b, hx, hy, ox: 0, oy: 0, z0: 0, z1: zh + 0.3, name: 'Waschhaus' });
  FOOT.push({ b, hx: hx + 0.1, hy: hy + 0.1, ox: 0, oy: 0 });
  // natur-haus1: nor through its step, the barrel's stones and the stack of wood
  FOOT.push({ b, hx: 0.36, hy: 0.52, ox: -hx - 0.36, oy: 0 });
  FOOT.push({ b, hx: 0.3, hy: 0.28, ox: 0.5, oy: hy + 0.4 });
  FOOT.push({ b, hx: 0.84, hy: 0.2, ox: -0.12, oy: -hy - 0.2 });
  paletteize(g, []); // natur-haus1
}
export const WASCHHAUS = KOERPER.nenne({ key: 'washhouse', name: 'Waschhaus', L: 2, W: 2.4, pad: 0.15, haus });
