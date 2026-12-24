// ===================== natur-haus2 (23.12.2026): the wooden house from inside, as somebody lives in it =====================
// Falko, 23.12.2026: „Auch die Gebäude von innen, die bestehenden …, sollen wesentlich detaillierter sein und liebevoll ausgestattet und realistisch und
// detailreich und möglichst so, dass man sich einfach grundsätzlich wohlfühlen kann“. The atelier (garden/atelier.js) keeps its furniture, its styles and
// what one can do there; here comes what makes it a room one stays in: pads and cushions with seams, a plaid over the sofa and one over the rocking chair,
// a shelf with books, jackets on their hooks, boards at the windows with what one brings home, curtains, a rug with fringes, tea on the table, herbs
// under the rafters, a storm lantern, candles, a string of lights – and in the evening their light, falling out of the windows onto the grass.
// Things: garden/details_haus2_stube.js, _dinge.js (pure). Cloths in the style's colours are twins (STOFF) recoloured with it. No light of its own: the lantern
// is one more lamp of the one shared garden light (garden/garten_in.js), lit by itself when it gets dark and somebody is near.
import * as THREE from 'three';
import { markDirty, whenLoaded } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { tagPh } from '../core/geo.js';
import { KERN } from '../core/kern.js';
import { bulbMat, GLAMPS, GROOMS, KM, twin } from './garten_kit.js';
import { gB, lcol } from './site_base.js';
import { dunkel, fertig, LEINEN, lichtfeld, scheinfenster, scheinK } from './details_haus2.js';
import { lin, rausch, satz } from './details_haus2_netz.js';
import * as D from './details_haus2_dinge.js';
import * as T from './details_haus2_stube.js';
import * as O from './details_haus2_ton.js';
// ---------------- cloth in the style's colours ----------------
const zwilling = (m, name) => {
  const s = twin(m);
  s.vertexColors = true; // (the same program as the things' own linen and wool)
  s.name = name;
  return s;
};
export const STOFF = {
  fab: zwilling(MAT.linen, 'haus2:bezug'),
  fab2: zwilling(MAT.wool, 'haus2:bezug2'),
  acc: zwilling(MAT.linen, 'haus2:akzent'),
};
// after a style or an accent was chosen (garden/atelier.js apply)
export function stoffFarben(AM, akzent) {
  STOFF.fab.color.copy(AM.fab.color);
  STOFF.fab.roughness = AM.fab.roughness;
  STOFF.fab2.color.copy(AM.fab2.color);
  const c = STOFF.acc.color.set(akzent); // (divided by the brightness of the weave's own photo)
  c.setRGB(c.r / LEINEN[0], c.g / LEINEN[1], c.b / LEINEN[2]);
}
const weiss = [1, 1, 1],
  hell = () => weiss;
// a set in one of these cloths, kept out of the style layers' own merging (garten_kit.js mergeGroup)
const bezug = (g, S, m, name) => {
  const n = g.children.length;
  fertig(g, S, { name, schatten: false, mat: { s: m, y: m }, drin: 'holzhaus' });
  for (const o of g.children.slice(n)) o.userData.keep = true;
};
// ---- the sofa: two pads for the seat, two for the back with their buttons ----
export function sofaBezug(sofa, SB) {
  const l = (SB.y1 - SB.y0) / 2,
    A = satz(501),
    B = satz(502);
  for (const s of [-1, 1]) {
    A.an({ x: 0.84, y: SB.yc + (s * l) / 2, z: SB.zs }, () => T.polster(A, 0.53, l - 0.006, 0.2));
    B.an({ x: 0.35, y: (s * l) / 2 }, () =>
      T.polster(B, 0.7, l - 0.006, 0.19, {
        knoepfe: [
          [0.02, -l * 0.25],
          [0.02, l * 0.25],
        ],
      })
    );
  }
  bezug(sofa.seat, A, STOFF.fab, 'sofa:sitz');
  bezug(sofa.back, B, STOFF.fab, 'sofa:lehne');
}
const PLAID = T.karo(0x8a3b32, 0.17, [
  [0, 0.3, 0x2f4a3c],
  [0.42, 0.5, 0xe2cfa8, 0.8],
  [0.62, 0.9, 0x2f4a3c, 0.4],
]);
const CREME = T.karo(0xe6dcc4, 0.15, [
  [0, 0.12, 0x9a8a70, 0.5],
  [0.3, 0.38, 0xb0643e, 0.6],
  [0.6, 0.72, 0x9a8a70, 0.4],
]);
// ---- the guest bed's things (shown while the sofa is a bed): two pillows of linen, the plaid folded at its foot ----
export function bettzeug(bett, SB) {
  const S = satz(509),
    z = SB.zs + 0.214;
  S.an({ x: 0.52, y: SB.y1 - 0.25, z, dreh: 3 }, () =>
    T.kissen(S, 0.5, 0.4, 0.13, 0xf3eee2, { knick: 0.25, paspel: 0x9fb0b8 })
  );
  S.an({ x: 1.06, y: SB.y1 - 0.26, z, dreh: -5 }, () =>
    T.kissen(S, 0.5, 0.4, 0.13, 0xf3eee2, { knick: 0.25, paspel: 0x9fb0b8 })
  );
  S.an({ x: 0.8, y: SB.y0 + 0.24, z: z + 0.058, dreh: 92 }, () => T.faltdecke(S, 0.3, 0.62, 4, PLAID));
  fertig(bett, S, { name: 'sofa:bett', schatten: false, drin: 'holzhaus' });
}
// ---- a rubber plant, its pot in the style's colour (into the style's layer L) ----
export function zimmerpflanze(L, x, y, z, h, f) {
  const S = satz(516),
    n = L.children.length;
  S.an({ x, y, z, dreh: 40 }, () => T.gummibaum(S, h, h * 0.19, f));
  fertig(L, S, { name: 'atelier:pflanze', schatten: false, drin: 'holzhaus' });
  for (const o of L.children.slice(n)) o.userData.keep = true;
}
// ---- the enamelled shade round the pendant's bulb; its inside shines while the lamp is on (abend below) ----
const SCHIRM = bulbMat(0xf0ede4);
SCHIRM.name = 'haus2:schirm';
SCHIRM.userData.own = true;
export function emailschirm(L, LP) {
  const A = satz(517),
    B = satz(518),
    n = L.children.length;
  A.an({ x: LP.x, y: LP.y, z: LP.z }, () => T.schirm2(A));
  B.an({ x: LP.x, y: LP.y, z: LP.z }, () => T.schirm2(B, true));
  fertig(L, A, { name: 'atelier:schirm', schatten: false, drin: 'holzhaus' });
  fertig(L, B, { name: 'atelier:schirm:innen', schatten: false, mat: { l: SCHIRM } });
  for (const o of L.children.slice(n)) o.userData.keep = true;
}
// ---- the cushions on it, the plaid over its south end, a book somebody has just put down (hidden with the group `deco` while it is a bed) ----
export function sofaDeko(deco, SB) {
  const sitz = SB.zs + 0.208,
    P = satz(503),
    A = satz(504),
    F = satz(505),
    steht = (S, y, x, w, h, d, f, o = {}) => {
      const k = o.lehnt ?? 71,
        a = (k * Math.PI) / 180;
      S.an(
        {
          x,
          y,
          z: sitz - 0.014 + (h / 2) * Math.sin(a) - (d / 2) * Math.cos(a),
          dreh: -90 + (o.dreh || 0),
          kipp: k,
          neig: 0,
        },
        () => T.kissen(S, w, h, d, f, o)
      );
    };
  steht(P, SB.y1 - 0.29, 1.115, 0.46, 0.46, 0.16, (x, y) => PLAID(x + 0.03, y + 0.02), { k: 'y', n: 26, dreh: 7 });
  steht(A, SB.y1 - 0.58, 1.03, 0.4, 0.4, 0.15, hell, { dreh: -14, lehnt: 66 });
  steht(P, SB.y0 + 0.34, 1.11, 0.52, 0.33, 0.14, 0xe9e2cf, { dreh: -5, paspel: 0x8a9a8f, knick: 0.4 });
  steht(F, SB.yc - 0.12, 1.12, 0.38, 0.38, 0.14, hell, { k: 'y', dreh: 4 });
  // the plaid: from the top of the back down over the seat and its edge
  P.an({ y: SB.y0 + 0.36, dreh: 90 }, () =>
    T.ueberwurf(
      P,
      [
        [-1.4, SB.zs + 0.716, 0],
        [-1.3, SB.zs + 0.738, 0],
        [-1.2, SB.zs + 0.72, 0],
        [-1.105, SB.zs + 0.25, 0.12],
        [-1.06, SB.zs + 0.222, 0.05],
        [-0.62, SB.zs + 0.216, 0.08],
        [-0.562, SB.zs + 0.17, 0.3],
        [-0.548, SB.zs - 0.06, 1],
      ],
      0.6,
      PLAID,
      { schief: 0.07, fransen: 1 }
    )
  );
  P.an({ x: 0.79, y: SB.yc + 0.1, z: sitz + 0.013, dreh: -72 }, () => {
    T.offenesbuch(P);
    P.an({ x: 0.2, y: -0.03, dreh: 24 }, () => T.brille(P));
  });
  bezug(deco, A, STOFF.acc, 'sofa:kissen');
  bezug(deco, F, STOFF.fab2, 'sofa:kissen2');
  const n = deco.children.length;
  fertig(deco, P, { name: 'sofa:decke', schatten: false, drin: 'holzhaus' });
  for (const o of deco.children.slice(n)) o.userData.keep = true;
}
// ---- the rocking chair: a cushion tied to the seat, a woollen blanket over the back; they rock with it (body: x forward, y to the left) ----
export function stuhlDeko(body) {
  const A = satz(506),
    P = satz(507);
  A.an({ x: 0.0, y: 0, z: 0.424, dreh: 90 }, () => T.kissen(A, 0.42, 0.41, 0.075, hell, { k: 'y', knick: 0 }));
  P.an({ dreh: -90 }, () =>
    T.ueberwurf(
      P,
      [
        [-0.2, 0.62, 0.5],
        [-0.243, 0.8, 0.1],
        [-0.302, 1.04, 0],
        [-0.316, 1.108, 0],
        [-0.357, 1.128, 0],
        [-0.398, 1.105, 0],
        [-0.405, 0.78, 0.8],
      ],
      0.4,
      CREME,
      { seite: -1, schief: 0.03 }
    )
  );
  bezug(body, A, STOFF.fab2, 'stuhl:kissen');
  const n = body.children.length;
  fertig(body, P, { name: 'stuhl:decke', schatten: false, drin: 'holzhaus' });
  for (const o of body.children.slice(n)) o.userData.keep = true;
}
// ---- the rug: a woven cloth that does not lie quite flat, one corner turned up a little; its pattern once over the whole of it ----
export function teppich(g, m, x0, x1, y0, y1, z) {
  const nu = 18,
    nv = 30,
    w = x1 - x0,
    l = y1 - y0,
    pos = [],
    uv = [],
    ix = [],
    F = satz(508),
    ort = (u, v) => {
      const x = x0 + u * w + 0.006 * Math.sin(v * 9 + 1) * (u < 0.5 ? 1 : 0.6),
        y = y0 + v * l + 0.008 * Math.sin(u * 7),
        e = Math.max(0, 1 - Math.hypot((1 - u) * w, (1 - v) * l) / 0.17);
      return [
        x - e * e * 0.03,
        y - e * e * 0.03,
        z + 0.0065 + 0.0025 * (1 + Math.sin(u * 5 + v * 11)) * Math.sin(Math.PI * u) + 0.032 * e * e,
      ];
    };
  for (let i = 0; i <= nu; i++)
    for (let k = 0; k <= nv; k++) {
      const p = ort(i / nu, k / nv);
      pos.push(p[0], p[2], -p[1]);
      uv.push((i / nu) * 0.5, k / nv);
    }
  for (let i = 0; i < nu; i++)
    for (let k = 0; k < nv; k++) {
      const a = i * (nv + 1) + k,
        b = a + nv + 1;
      ix.push(a, b, b + 1, a, b + 1, a + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  const me = new THREE.Mesh(geo, m);
  me.receiveShadow = true;
  me.userData.noMerge = true;
  me.name = 'haus2:teppich';
  g.add(tagPh(me));
  // the bound edges, the fringes at both ends
  for (const u of [0, 1])
    F.rohr(
      Array.from({ length: 25 }, (_, i) => ort(u, i / 24).map((q, j) => q - (j === 2 ? 0.002 : 0))),
      0.0052,
      0xcbbd9c,
      { k: 'y', seg: 5 }
    );
  for (const v of [0, 1])
    for (let i = 0; i <= 44; i++) {
      const p = ort(i / 44, v),
        d = v ? 1 : -1;
      F.rohr(
        [
          [p[0], p[1], p[2] - 0.002],
          [p[0] + F.z(-0.006, 0.006), p[1] + d * 0.03, z + 0.004],
          [p[0] + F.z(-0.014, 0.014), p[1] + d * F.z(0.05, 0.066), z + 0.003],
        ],
        0.0024,
        0xd9ccac,
        { k: 'y', seg: 3, kappe: false, j: 0.14 }
      );
    }
  fertig(g, F, { name: 'teppich:fransen', schatten: false, fern: 0.4 });
}
// ===================== the room =====================
// C: what garden/atelier.js knows of itself (its local frame: x to the east, y to the north, z up)
export function atelierDinge(C) {
  const { g, r, FZ, zf, zTop, xi0, xi1, yi0, yi1, wt, AM, innen } = C,
    K = satz(511), // small things
    G = satz(512), // cloth and larger things
    ost = (S, y, z, fn) => S.an({ x: xi1, y, z, dreh: 90 }, fn), // things at a wall, their front into the room
    west = (S, y, z, fn) => S.an({ x: xi0, y, z, dreh: -90 }, fn),
    sued = (S, x, z, fn) => S.an({ x, y: yi0, z }, fn),
    eisen = 0x4a4540;
  // ---- over the sofa: a board with books, birds of clay, dried flowers, a plant ----
  {
    const z = FZ + 1.822,
      y0 = -0.6,
      y1 = 0.94,
      x0 = xi1 - 0.195;
    gB(g, x0, xi1, y0, y1, z - 0.024, z, AM.wood, { grain: 'y', cast: false });
    for (const y of [y0 + 0.16, (y0 + y1) / 2, y1 - 0.16]) {
      K.stab([xi1 - 0.004, y, z - 0.15], [xi1 - 0.004, y, z - 0.024], 0.022, 0.006, eisen, { k: 'b', oben: [1, 0, 0] });
      K.rohr(
        [
          [xi1 - 0.008, y, z - 0.142],
          [xi1 - 0.06, y, z - 0.098],
          [xi1 - 0.13, y, z - 0.032],
          [xi1 - 0.165, y, z - 0.027],
        ],
        0.0052,
        eisen,
        { k: 'b', seg: 6 }
      );
    }
    let y = y0 + 0.03;
    K.an({ x: x0 + 0.022, y, z, dreh: 90 }, () => (y += T.buecherreihe(K, 0.6)));
    K.an({ x: x0 + 0.075, y: y + 0.07, z, dreh: 118 }, () => T.tonvogel(K, 0x9dbfae, 1.1));
    K.an({ x: x0 + 0.1, y: y + 0.17, z, dreh: 200 }, () => T.tonvogel(K, 0xc0883a, 0.85));
    K.an({ x: x0 + 0.095, y: 0.42, z }, () =>
      T.strauss(K, 'trocken', { f: 0x5d7f94, band: 0xe9e2cf, h: 0.15, r: 0.05, l: 0.82, n: 20 })
    );
    K.an({ x: x0 + 0.02, y: 0.55, z, dreh: 90 }, () => T.buecherstapel(K, 3));
    K.an({ x: x0 + 0.095, y: 0.86, z }, () => T.topfpflanze(K, 'sukkulente', 0.052));
  }
  // ---- hooks at the east wall behind the rocking chair: the straw hat, the knitted cardigan, the umbrella ----
  ost(K, -1.19, FZ + 1.72, () => {
    const H = T.hakenleiste(K, 0.84, 3); // (its x runs to the north)
    K.an({ x: H[2][0], y: H[2][1], z: H[2][2] }, () => T.strohhut(K));
    G.an({ x: xi1, y: -1.19, z: FZ + 1.72, dreh: 90 }, () =>
      G.an({ x: H[1][0], y: H[1][1], z: H[1][2] }, () => T.jacke(G, 'strick'))
    );
    K.an({ x: H[0][0] - 0.03, y: H[0][1], z: H[0][2] }, () => T.schirm(K));
  });
  // ---- at the south wall, seen first from the door: the yellow oilskin and a scarf ----
  sued(K, -0.17, FZ + 1.74, () => {
    const H = T.hakenleiste(K, 0.6, 2);
    G.an({ x: -0.17, y: yi0, z: FZ + 1.74 }, () => {
      G.an({ x: H[0][0], y: H[0][1], z: H[0][2] }, () => T.jacke(G, 'regen'));
      G.an({ x: H[1][0], y: H[1][1], z: H[1][2] }, () => T.schal(G));
    });
  });
  // ---- by the door: the apron with the clay of the last days on it ----
  west(K, 1.6, FZ + 1.66, () => {
    const H = T.hakenleiste(K, 0.17, 1);
    G.an({ x: xi0, y: 1.6, z: FZ + 1.66, dreh: -90 }, () =>
      G.an({ x: H[0][0], y: H[0][1], z: H[0][2] }, () => T.schuerze(G, 0xc9bda3, 0.5))
    );
  });
  // ---- a board under the window band where the table ends: what one brings home, candles, plants ----
  {
    const z = zf + 0.95,
      x1 = xi0 + 0.15,
      xm = xi0 + 0.082;
    gB(g, xi0, x1, -1.34, -0.33, z - 0.022, z, AM.wood, { grain: 'y', cast: false });
    for (const y of [-1.16, -0.5])
      K.stab([xi0 + 0.004, y, z - 0.12], [xi0 + 0.12, y, z - 0.026], 0.016, 0.012, eisen, { k: 'b' });
    K.an({ x: xm, y: -1.25, z }, () => T.topfpflanze(K, 'kaktus', 0.05));
    K.an({ x: xm - 0.005, y: -1.11, z }, () => T.kerzenglas(K));
    K.an({ x: xm, y: -0.87, z, dreh: 88 }, () => T.fundstuecke(K));
    K.an({ x: xm + 0.01, y: -0.63, z, dreh: -34 }, () => T.tonvogel(K, 0xe9e2cf, 1.2));
    K.an({ x: xm, y: -0.5, z }, () => T.kerzenglas(K, 0.033, 0.084));
    K.an({ x: xm, y: -0.39, z }, () => T.topfpflanze(K, 'basilikum', 0.048));
  }
  // ---- the little south window: a board with the bunch of the season on it (below: STRAUSS), a bird, a stack of glazed bowls is on the shelf already ----
  {
    const z = zf + 1.05;
    gB(g, -1.23, -0.57, yi0, yi0 + 0.13, z - 0.02, z, AM.wood, { grain: 'x', cast: false });
    for (const x of [-1.08, -0.72])
      K.stab([x, yi0 + 0.004, z - 0.1], [x, yi0 + 0.1, z - 0.024], 0.016, 0.012, eisen, { k: 'b' });
    K.an({ x: -0.69, y: yi0 + 0.068, z, dreh: 150 }, () => T.tonvogel(K, 0x2d4f8c, 0.95));
    K.an({ x: -1.14, y: yi0 + 0.07, z }, () => T.kerze(K, 0.021, 0.1));
    K.an({ x: -1.14, y: yi0 + 0.07, z }, () =>
      K.drehe(
        [
          [0, 0.001],
          [0.036, 0],
          [0.043, 0.008],
          [0.041, 0.009],
          [0.03, 0.003],
          [0, 0.0035],
        ],
        0x9dbfae,
        { k: 'g', seg: 16 }
      )
    );
  }
  // ---- the work table: brushes with bristles, pencils, and tea, because one stays longer than one meant to ----
  // (one works at it from the room, looking out: the drawing's upper edge towards the window)
  {
    const F = [0xd8452f, 0xf3c43b, 0x2d4f8c, 0xf4f1ea, 0x3f6b3a, 0x6b3a2a, 0xe0a0a0],
      auf = (u, y, dreh, fn) => K.an({ x: wt.x0 + u, y, z: wt.z, dreh }, fn);
    auf(0.302, -0.075, 97, () => O.palette(K, F));
    F.forEach((c, i) =>
      auf(0.042 + (i % 3) * 0.006, -0.262 + i * 0.037, [8, -5, 12, -9, 3, -12, 6][i], () =>
        O.farbtube(K, c, [1, 0.35, 0.8, 0.15, 1, 0.6, 0.9][i])
      )
    );
    auf(0.1, 0.098, 74, () => O.lappen(K, 0.15, 0.14, F));
    auf(0.428, 0.27, 84, () => O.skizzenbuch(K));
    auf(0.1, 0.285, -4, () => O.gelenklampe(K));
    auf(0.44, 0.625, 0, () => O.malglas(K));
  }
  K.an({ x: wt.x0 + 0.12, y: 0.42, z: wt.z }, () => T.pinselglas(K, 9));
  K.an({ x: wt.x0 + 0.19, y: 0.545, z: wt.z }, () => T.pinselglas(K, 7, { krug: 0x9dbfae }));
  K.an({ x: wt.x0 + 0.47, y: 1.21, z: wt.z }, () => D.stiftdose(K));
  K.an({ x: wt.x0 + 0.27, y: 0.93, z: wt.z, dreh: 96 }, () => T.teetablett(K));
  // below it: a basket of wool, a crate with rolled drawings
  K.an({ x: wt.x0 + 0.29, y: 0.03, z: FZ + 0.24, dreh: 20 }, () => T.korb(K, 0.165, 0.2, { wolle: 1 }));
  K.an({ x: wt.x0 + 0.28, y: -0.08, z: FZ + 0.002 }, () => D.kiste(K, 0.42, 0.33, 0.17, 0xa98c64));
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      q = 0.05 + 0.012 * i;
    K.an(
      {
        x: wt.x0 + 0.28 + Math.cos(a) * q,
        y: -0.08 + Math.sin(a) * q * 0.7,
        z: FZ + 0.034 + 0.002 * i,
        dreh: 90 + K.z(-6, 6),
      },
      () =>
        K.rund(
          [-0.17, 0, 0],
          [0.17, 0, 0],
          K.z(0.016, 0.024),
          K.z(0.016, 0.024),
          [0xe9e2d0, 0xd9ccb0, 0xf1ebdc][i % 3],
          { seg: 12, kf: 0x8a8070 }
        )
    );
  }
  // ---- the battery stands in a chest of slats (it needs air), on it the storm lantern beside the plant ----
  {
    const z1 = FZ + 0.422,
      y1 = yi0 + 0.4;
    for (let i = 0; i < 4; i++) {
      const z = FZ + 0.012 + i * 0.104;
      gB(g, 0.026, 0.574, y1 + 0.004, y1 + 0.02, z, z + 0.09, AM.wood, { grain: 'x', cast: false });
      for (const x of [0.026, 0.558])
        gB(g, x, x + 0.016, yi0 + 0.01, y1 + 0.004, z, z + 0.09, AM.wood, { grain: 'y', cast: false });
    }
    gB(g, 0.012, 0.588, yi0, y1 + 0.032, z1, z1 + 0.02, AM.wood, { grain: 'x', cast: false });
    for (const x of [0.06, 0.54])
      for (let i = 0; i < 4; i++)
        K.rund(
          [x, y1 + 0.02, FZ + 0.057 + i * 0.104],
          [x, y1 + 0.0222, FZ + 0.057 + i * 0.104],
          0.0045,
          0.004,
          0x8a8f91,
          { k: 'b', seg: 7 }
        );
    K.an({ x: 0.142, y: y1 - 0.09, z: z1 + 0.02, dreh: 32 }, () => T.sturmlaterne(K));
  }
  // ---- the kiln's corner: the leather gloves on their hook ----
  ost(K, 1.6, FZ + 1.42, () => D.handschuhe(K, 0x9a6a3c));
  // ---- on the floor: slippers before the sofa, a mat at the door ----
  K.an({ x: 0.43, y: 0.33, z: FZ + 0.002, dreh: -78 }, () => T.pantoffeln(K));
  K.kasten(-1.16, -0.58, yi1 - 0.3, yi1 - 0.015, FZ, FZ + 0.013, (x, y) => {
    const q =
      0.13 +
      0.05 * Math.sin(x * 700) * Math.sin(y * 640) +
      (Math.abs(x + 0.87) > 0.265 || y > yi1 - 0.035 || y < yi1 - 0.28 ? -0.06 : 0);
    return [q * 1.5, q * 1.05, q * 0.62];
  });
  // ---- under the rafters: herbs and flowers drying (a rafter every 54 cm, its underside at the wall's top) ----
  for (const [x, y, art, l] of [
    [-1.0, -1.357, 'lavendel', 0.3],
    [-0.78, -1.357, 'rosen', 0.34],
    [0.3, 0.814, 'salbei', 0.34],
    [0.52, 0.814, 'hafer', 0.36],
    [0.75, 0.814, 'lavendel', 0.32],
    [0.98, 0.814, 'rosen', 0.33],
  ])
    K.an({ x, y, z: zTop(x) + 0.002, dreh: K.z(0, 90) }, () => T.kraeuterbund(K, art, l));
  // ---- curtains at the ends of the window band, their rod on three brackets ----
  const V = satz(519);
  {
    const z = zf + 2.13,
      x = xi0 + 0.055;
    V.rund([x, -1.62, z], [x, 1.66, z], 0.0075, 0.0075, 0x5a4636, { k: 'g', seg: 8 });
    for (const y of [-1.62, 1.66]) V.kugel([x, y, z], [0.014, 0.014, 0.014], 0x5a4636, { k: 'g', n: 9, m: 6 });
    for (const y of [-1.58, 0.0, 1.62])
      V.rohr(
        [
          [xi0, y, z - 0.03],
          [x - 0.012, y, z - 0.026],
          [x, y, z - 0.0095],
        ],
        0.0045,
        eisen,
        { k: 'b', seg: 6 }
      );
    // (the north one ends short of the apron on its hook by the door)
    for (const [y, s] of [
      [-1.41, 1],
      [1.3, -1],
    ])
      V.an({ x, y, z, dreh: -90 }, () =>
        T.vorhang(V, 0.36, s > 0 ? 1.08 : 1.02, 0xeee6d3, { band: 0.58, zu: s, streifen: 0xb98a5a })
      );
  }
  // ---- a string of lights along the window band's top and on under the roof ----
  {
    const P = [];
    for (let i = 0; i <= 4; i++) P.push([xi0 + 0.022, 1.66 - i * 0.82, zf + 2.2]);
    for (const x of [-0.7, 0.0, 0.7, 1.36]) P.push([x, yi0 + 0.022, zTop(x) - 0.05]);
    for (const p of D.lichterkette(K, P, 4, 0.07))
      K.kugel(p, [0.0105, 0.0105, 0.0165], 0xffffff, { k: 'l', n: 8, m: 6 });
  }
  toepferei(C, K, G);
  fertig(g, G, { name: 'atelier:gross', fern: 0.4, schatten: false, drin: 'holzhaus' });
  fertig(g, V, { name: 'atelier:vorhang', fern: 0.6, schatten: false }); // (altlasten: without drin – at the window one sees them from afar)
  fertig(g, K, { name: 'atelier:klein', fern: 0.13, schatten: false, drin: 'holzhaus' });
  // ---- the bunch at the south window follows the year: garden flowers, then what was dried, fir and rose hips in winter ----
  const STR = {};
  for (const [art, f, band] of [
    ['sommer', 0xd9d2bf, 0x4a6a8c],
    ['trocken', 0xb98f63, 0xe9e2cf],
    ['winter', 0x6f8f86, 0xe9e2cf],
  ]) {
    const S = satz(515),
      q = (STR[art] = new THREE.Group());
    S.an({ x: -0.92, y: yi0 + 0.075, z: zf + 1.05, dreh: 200 }, () =>
      T.strauss(S, art, { f, band, h: 0.13, r: 0.046, l: 0.92, n: art === 'winter' ? 17 : 24 })
    );
    fertig(q, S, { name: 'atelier:strauss:' + art, fern: 0.13, schatten: false });
    q.visible = art === 'sommer';
    g.add(q);
  }
  whenLoaded(() => {
    const J = window.LAUBJAHR;
    if (!J || !J.folge) return;
    J.folge(d => {
      const art = d > 325 || d < 62 ? 'winter' : d > 118 && d < 286 ? 'sommer' : 'trocken';
      let neu = false;
      for (const k in STR) {
        if (STR[k].visible !== (k === art)) neu = true;
        STR[k].visible = k === art;
      }
      return neu;
    });
  });
  lcol(r, wt.x0 + 0.06, wt.x0 + 0.5, -0.26, 0.1, FZ, FZ + 0.18, 'kiste');
  abend(C, innen);
}
const CANVAS = [0xd6ccb8, 0xc4b9a6].map(lin);
// the potter's corner: the wheel, its turning head, the kiln with its control box, clay in bags, slip and glazes
function toepferei({ FZ, xi0, xi1, yi0, WH, KI, SH, head }, K, G) {
  G.an({ x: WH.x, y: WH.y, z: FZ }, () => O.drehscheibe(G));
  K.an({ x: WH.x, y: WH.y, z: FZ }, () => {
    K.kugel([-0.19, -0.1, 0.341], [0.036, 0.028, 0.017], 0xd2a74c, {
      n: 12,
      m: 7,
      form: d => 0.94 + 0.12 * Math.sin(d[0] * 9 + d[1] * 7) * Math.cos(d[2] * 8),
    });
  });
  G.an({ x: WH.x - 0.05, y: WH.y + 0.42, z: FZ, dreh: 40 }, () => D.eimer(G, 0.115, 0.29, { voll: 0x8b8176 }));
  const H = satz(518);
  H.drehe(
    [
      [0, -0.0005],
      [0.147, -0.0005],
      [0.15, 0.0025],
      [0.15, 0.022],
      [0.1475, 0.0245],
      [0.1365, 0.0245],
      [0.1355, 0.0232],
      [0.1335, 0.0232],
      [0.1325, 0.0245],
      [0.1185, 0.0245],
      [0.1175, 0.0232],
      [0.1155, 0.0232],
      [0.1145, 0.0245],
      [0, 0.0245],
    ],
    0xc2c6c8,
    { k: 'b', seg: 44 }
  );
  // the film of slip round the clay
  H.drehe(
    [
      [0.124, 0.0247],
      [0.112, 0.0252],
      [0, 0.0252],
    ],
    0x9d9286,
    { k: 'g', seg: 30, form: w => 0.95 + 0.07 * Math.sin(w * 3 + 1) * Math.sin(w * 7) }
  );
  fertig(head, H, { name: 'atelier:scheibe', fern: 0.13, schatten: false, drin: 'holzhaus' });
  G.an({ x: KI.x, y: KI.y, z: FZ }, () => O.brennofen(G));
  K.an({ x: xi1, y: KI.y - 0.02, z: FZ + 1.1, dreh: 90 }, () => O.ofenregler(K));
  // clay: on the lowest board of the shelf and under the wedging table; slip in the blue bucket
  const ym = (SH.y0 + SH.y1) / 2,
    zb = SH.z[0] + 0.022;
  G.an({ x: -0.102, y: ym + 0.004, z: zb, dreh: 3 }, () => O.tonsack(G, 0.088, 0.1, 0.17));
  G.an({ x: 0.104, y: ym - 0.004, z: zb, dreh: -4 }, () =>
    O.tonsack(G, 0.088, 0.1, 0.16, { f: 0x9a5f42, band: 0x2f6f9f })
  );
  G.an({ x: 0.5, y: ym, z: zb, dreh: 200 }, () => D.eimer(G, 0.108, 0.25, { k: 'g', f: 0x3f6e9a, voll: 0x8b8176 }));
  G.an({ x: xi0 + 0.25, y: yi0 + 0.18, z: FZ, dreh: 2 }, () => O.tonsack(G, 0.16, 0.13, 0.17));
  G.an({ x: xi0 + 0.62, y: yi0 + 0.175, z: FZ, dreh: -5 }, () => O.tonsack(G, 0.15, 0.125, 0.15, { band: 0xe0b02e }));
  // the shelf: pots drying (the player's bowls beside them: garden/atelier.js MYBOWLS), fired once, glazed; two great ones on top
  {
    const auf = (S, brett, x, y, art, q, h, stufe, f, o = {}) =>
        S.an({ x, y: ym + y, z: SH.z[brett] + 0.022 + (o.z || 0), dreh: o.dreh ?? S.z(0, 360) }, () =>
          O.gefaess(S, art, q, h, stufe, f, o)
        ),
      [SALBEI, BLAU, HONIG, WEISS, BRAUN, MOOS] = [0x9dbfae, 0x2d4f8c, 0xc0883a, 0xf1ede5, 0x3b2418, 0x7a9a5a];
    auf(K, 1, -0.125, 0.01, 'schale', 0.062, 0.058, 'leder');
    auf(K, 1, -0.015, -0.035, 'becher', 0.036, 0.082, 'leder', 0, { dreh: 40 });
    auf(K, 1, 0.075, 0.045, 'becher', 0.036, 0.08, 'leder', 0, { dreh: 95 });
    auf(K, 1, 0.19, 0.0, 'vase', 0.066, 0.2, 'leder');
    auf(K, 2, -0.14, 0.02, 'vase', 0.074, 0.225, 'schrueh');
    auf(K, 2, -0.02, -0.02, 'schale', 0.07, 0.064, 'schrueh');
    auf(K, 2, 0.09, 0.05, 'becher', 0.036, 0.08, 'schrueh', 0, { dreh: 130 });
    auf(K, 2, 0.195, 0.0, 'krug', 0.062, 0.165, 'schrueh', 0, { dreh: 235 });
    auf(K, 2, 0.345, -0.03, 'schale', 0.052, 0.05, 'schrueh');
    auf(K, 2, 0.445, 0.04, 'flasche', 0.066, 0.205, 'schrueh');
    auf(K, 2, 0.535, -0.05, 'becher', 0.035, 0.08, 'schrueh', 0, { dreh: 70 });
    for (let i = 0; i < 3; i++)
      auf(K, 2, 0.633 + i * 0.001, 0.025, 'schale', 0.063, 0.052, 'schrueh', 0, { z: i * 0.017 });
    auf(K, 3, -0.135, 0.015, 'vase', 0.08, 0.245, 'glasur', SALBEI, { f2: 0x54785f });
    auf(K, 3, 0.0, -0.025, 'schale', 0.075, 0.068, 'glasur', BLAU);
    auf(K, 3, 0.155, 0.02, 'krug', 0.066, 0.185, 'glasur', HONIG, { dreh: 215, f2: 0x8a5524 });
    auf(K, 3, 0.35, 0.02, 'flasche', 0.074, 0.225, 'glasur', WEISS, { f2: 0x6f8fa6 });
    auf(K, 3, 0.45, -0.045, 'becher', 0.038, 0.085, 'glasur', BRAUN, { dreh: 110, f2: 0xb98a4a });
    auf(K, 3, 0.55, 0.02, 'schale', 0.061, 0.056, 'glasur', MOOS);
    auf(K, 3, 0.655, 0.0, 'vase', 0.064, 0.175, 'glasur', SALBEI);
    auf(G, 4, 0.05, 0.0, 'vase', 0.125, 0.345, 'glasur', BLAU, { f2: 0x1c3563 });
    auf(G, 4, 0.45, 0.01, 'krug', 0.09, 0.245, 'glasur', HONIG, { dreh: 200 });
  }
  // the wedging table: its canvas, the cutting wire, the tools, a sponge
  {
    const x = xi0,
      y = yi0,
      z = FZ + 0.808;
    K.kasten(
      x + 0.009,
      -0.449,
      y + 0.009,
      y + 0.351,
      z,
      z + 0.0012,
      (u, v) => (rausch(u * 9, v * 9) > 0.62 ? CANVAS[1] : CANVAS[0]),
      { k: 's' }
    );
    K.an({ x: x + 0.112, y: y + 0.292, z: z + 0.0012, dreh: 3 }, () => O.schneidedraht(K));
    K.an({ x: x + 0.675, y: y + 0.265, z: z + 0.0012 }, () => O.toepferwerkzeug(K));
    K.kugel([x + 0.1, y + 0.1, z + 0.019], [0.052, 0.038, 0.0185], 0xd2a74c, {
      n: 14,
      m: 8,
      form: d => 0.93 + 0.1 * Math.sin(d[0] * 11 + d[1] * 8) * Math.cos(d[2] * 9 + d[0] * 5),
    });
  }
  // the three glazes before the shelves (the bowls are dipped here: garden/atelier.js „glasieren“)
  [0x9dbfae, 0x2d4f8c, 0xf1ede5].forEach((c, i) =>
    G.an({ x: 0.22 + i * 0.2, y: 1.3, z: FZ }, () => O.glasureimer(G, c, { stab: i === 1 }))
  );
}
// ===================== the evening =====================
// The lantern, the candles and the string glow when it gets dark; somebody near: the one garden light goes to the lantern (its own lamp of the list, without a
// switch – the pendant with the switch by the door is brighter and wins). Seen from outside the panes shine and a warm field lies on the grass before them.
function abend({ b, g, FZ, zf, yi0, LP }, innen) {
  const KEY = 'huette-laterne';
  GROOMS.push(innen); // by day the eye opens in here
  GLAMPS.push({
    key: KEY,
    b,
    lx: 0.142,
    ly: yi0 + 0.36,
    z: FZ + 0.86,
    mat: null,
    glow: 0,
    dist: 4.6,
    inten: 3.4,
    color: 0xffb468,
    sw: null,
    label: '',
    room: innen,
    r: 0,
  });
  const BAND = [
      // [run, a0, a1, the pane's place across the wall, from height to height, which way is out]
      ['y', -1.44, -0.53, -1.466, zf + 1.01, zf + 1.99, -1],
      ['y', -0.47, 0.47, -1.466, zf + 1.01, zf + 1.99, -1],
      ['y', 0.53, 1.44, -1.466, zf + 1.01, zf + 1.99, -1],
    ],
    F = scheinfenster(g, BAND.concat([['x', -1.15, -0.65, -1.766, zf + 1.1, zf + 1.6, -1]])),
    L = lichtfeld(g, [LP.x, LP.y, LP.z], BAND);
  let laterne = false,
    selbst = false, // the pendant was lit by itself this evening (once: who switches it off sits by candle light)
    t = 1;
  KERN.tick(dt => {
    t += dt;
    if (t < 0.4) return;
    t = 0;
    const G = window.GARTEN;
    if (!G) return;
    const d = dunkel(),
      P = window.GAME && window.GAME.P,
      nah = !!P && P.mode === 'walk' && Math.hypot(P.x - b.c[0], P.y - b.c[1]) < 16;
    if (d < 0.05 && selbst) {
      selbst = false;
      G.set('holzhaus', false, true);
    } else if (d > 0.5 && !selbst) {
      selbst = true;
      G.set('holzhaus', true, true);
    }
    // (the one light goes to the lantern only while the pendant is off: from outside the nearer of two lit lamps would get it)
    const lampe = G.isOn('holzhaus');
    if ((d > 0.4 && nah && !lampe) !== laterne) {
      laterne = !laterne;
      G.set(KEY, laterne, true);
    }
    if (SCHIRM.emissiveIntensity > 0 !== lampe) {
      SCHIRM.emissiveIntensity = lampe ? 0.75 : 0;
      markDirty();
    }
    F(scheinK(d, 'holzhaus', G.cur() === KEY ? 0.12 : 0.4));
    L(d > 0.02 && lampe ? d : 0);
  }, 'garden/details_haus2_innen:abend');
}
// ===================== the caravan under the carport (garden/carport.js, its own frame CV.anchor: x to the rear bench, y to the door, floor zf) =====================
// What is there in every style: doors and knobs on the cupboards, the kitchen in use, books and the radio, a jacket by the door, postcards, the plaid on the
// bed, a string of lights; things on the table are a group of their own (away while the dinette is a bed: garden/stil_bauten.js pose)
export function wohnwagenDinge(CV) {
  const g = CV.anchor,
    zf = CV.zf,
    HW = 1.065,
    K = satz(521),
    G = satz(522),
    E = satz(523),
    KA = satz(524),
    top = zf + 0.92,
    schrank = 0x9a7a45,
    nord = (S, x, y, z, fn) => S.an({ x, y, z, dreh: 180 }, fn), // fronts that look south (−y)
    ost = (S, x, y, z, fn) => S.an({ x, y, z, dreh: -90 }, fn); // … that look to the rear (+x)
  // ---- fronts ----
  K.an({ y: -0.4998 }, () => T.schrankfront(K, -0.6, 0.66, zf + 0.06, zf + 0.7, 3));
  K.an({ y: -0.4998 }, () => T.schrankfront(K, -0.6, 0.66, zf + 0.72, zf + 0.86, 2, { hoch: zf + 0.79 }));
  nord(K, 0, 0.5998, 0, () => T.schrankfront(K, -0.1, 0.6, zf + 0.05, zf + 0.58, 2));
  for (const s of [-1, 1]) {
    K.an(s < 0 ? { x: -0.885, y: -0.4998 } : { x: -0.885, y: 0.4998, dreh: 180 }, () =>
      T.schrankfront(K, -0.2, 0.2, zf + 0.05, zf + 1.82, 1, { hoch: zf + 0.95 })
    );
    for (const [x0, x1] of [
      [1.42, 2.18],
      [-2.28, -1.19],
    ])
      K.an(s < 0 ? { y: -0.7198 } : { x: x0 + x1, y: 0.7198, dreh: 180 }, () =>
        T.schrankfront(K, x0, x1, 1.97, 2.28, 2, { klappe: 1 })
      );
  }
  // ---- the kitchen: a tap over the sink with its rim, two burners, the kettle on one, the espresso pot on the other, spoons, a board, a towel ----
  K.rohr(
    Array.from({ length: 22 }, (_, i) => [
      -0.3 + Math.cos((i / 22) * 6.2832) * 0.152,
      -0.78 + Math.sin((i / 22) * 6.2832) * 0.152,
      top + 0.0105,
    ]),
    0.0052,
    0xc3c8ca,
    { k: 'b', seg: 6, zu: true }
  );
  K.an({ x: -0.3, y: -0.965, z: top }, () => T.wasserhahn(K, 0.17));
  for (const [x, r] of [
    [0.235, 0.075],
    [0.45, 0.06],
  ])
    K.an({ x, y: -0.78, z: top + 0.0252 }, () => {
      K.drehe(
        [
          [r * 0.5, 0],
          [r * 0.48, 0.008],
          [0, 0.0095],
        ],
        0x5a5754,
        { k: 'b', seg: 16 }
      );
      for (let i = 0; i < 4; i++)
        K.an({ dreh: i * 90 + 45 }, () =>
          K.rohr(
            [
              [r * 1.25, 0, 0],
              [r * 1.25, 0, 0.017],
              [r * 0.25, 0, 0.018],
            ],
            0.0032,
            0x24211f,
            { k: 'b', seg: 5 }
          )
        );
    });
  K.an({ x: 0.235, y: -0.78, z: top + 0.0462, dreh: 150 }, () => T.teekessel(K));
  // (on its own: it makes room while one cooks there – natur-korb, gg/gg_kochen.js)
  KA.an({ x: 0.45, y: -0.78, z: top + 0.0462, dreh: 35 }, () => T.espressokanne(KA));
  for (let i = 0; i < 2; i++)
    K.rund([0.27 + i * 0.12, -0.4798, zf + 0.905], [0.27 + i * 0.12, -0.462, zf + 0.905], 0.013, 0.0115, 0x24211f, {
      k: 'g',
      seg: 12,
    });
  K.an({ x: 0.635, y: -0.96, z: top }, () => T.kochloeffel(K, 0x5d7f94));
  K.an({ x: -0.565, y: -0.99, z: top + 0.128, kipp: 101 }, () => D.stirnholz(K, 0.19, 0.25, 0.026, 'streifen'));
  K.an({ x: -0.06, y: -0.95, z: top }, () => T.topfpflanze(K, 'basilikum', 0.045));
  K.rund([-0.52, -0.4635, zf + 0.845], [-0.2, -0.4635, zf + 0.845], 0.005, 0.005, 0xc3c8ca, { k: 'b', seg: 7 });
  for (const x of [-0.51, -0.21])
    K.rund([x, -0.5, zf + 0.845], [x, -0.4635, zf + 0.845], 0.0045, 0.0045, 0xc3c8ca, { k: 'b', seg: 6 });
  K.an({ x: -0.36, y: -0.4635, z: zf + 0.845 }, () => T.geschirrtuch(K, 0.22, 0.36));
  // ---- on the cupboard by the door: books, the radio, two mugs on their saucer of wood ----
  nord(K, -0.41, 0.9, zf + 0.65, () => T.buecherreihe(K, 0.2, { hoch: 0.19, tief: 0.13 }));
  nord(K, -0.05, 0.93, zf + 0.65, () => D.radio(K, 0.35));
  K.an({ x: -0.13, y: 0.69, z: zf + 0.65, dreh: 60 }, () => D.becher(K, 0xc8562c, { rand: 0xe9e2cf }));
  K.an({ x: 0.0, y: 0.67, z: zf + 0.65, dreh: 200 }, () => D.becher(K, 0xe9e2cf, { rand: 0x5d7f94 }));
  // ---- hooks by the door: the work jacket, a bag of cloth ----
  nord(K, 1.1, HW, 2.12, () => {
    const H = T.hakenleiste(K, 0.4, 2, schrank);
    nord(G, 1.1, HW, 2.12, () => G.an({ x: H[0][0] + 0.05, y: H[0][1], z: H[0][2] }, () => T.jacke(G, 'arbeit')));
  });
  // ---- postcards on the wardrobe's side ----
  [
    [-0.9, 2.06, 0, 3],
    [-0.71, 2.08, 1, -4],
    [-0.87, 1.92, 2, -2],
    [-0.69, 1.94, 3, 5],
    [-0.79, 1.79, 1, 1],
  ].forEach(([y, z, i, a]) => ost(K, -0.6695, y, z, () => K.an({ neig: a }, () => T.postkarte(K, i))));
  // ---- the bed: the plaid across its foot, hanging over the edge into the aisle; a book, reading glasses ----
  G.an({ y: -0.2, dreh: -90 }, () =>
    T.ueberwurf(
      G,
      [
        [-2.3, zf + 0.655, 0.04],
        [-1.9, zf + 0.655, 0],
        [-1.2, zf + 0.655, 0],
        [-1.125, zf + 0.63, 0.25],
        [-1.108, zf + 0.36, 1],
      ],
      0.52,
      PLAID,
      { schief: 0.04 }
    )
  );
  // (it lies on its side: a book stands in its own frame)
  K.an({ x: -1.62, y: 0.3, z: zf + 0.656, dreh: 72 }, () =>
    K.an({ x: 0.1, y: 0.07, neig: -90 }, () => T.buch(K, 0.024, 0.2, 0.14, 0x3f5a46))
  );
  // ---- a string of lights between the lockers, at the bed and over the table ----
  for (const [x, z] of [
    [-2.12, 2.26],
    [2.1, 2.26],
  ])
    for (const p of D.lichterkette(
      K,
      [
        [x, -0.72, z],
        [x, 0, z + 0.02],
        [x, 0.72, z],
      ],
      5,
      0.07
    ))
      K.kugel(p, [0.0105, 0.0105, 0.0165], 0xffffff, { k: 'l', n: 8, m: 6 });
  fertig(g, G, { name: 'wohnwagen:gross', fern: 0.35, schatten: false });
  fertig(g, K, { name: 'wohnwagen:klein', fern: 0.12, schatten: false });
  fertig(g, KA, { name: 'wohnwagen:kanne', fern: 0.12, schatten: false });
  // ---- on the table: a doily under the lantern, cards, two glasses of tea ----
  CV.deko = new THREE.Group();
  E.an({ x: 1.65, y: 0, z: zf + 0.72 }, () => T.deckchen(E, 0.15));
  T.flamme(E, [1.65, 0, zf + 0.829], 0.03); // on the candle in the lantern (its model stands here); a flame shows only after dark
  E.an({ x: 1.72, y: 0.26, z: zf + 0.72, dreh: 100 }, () => T.karten(E));
  for (const [x, y] of [
    [1.55, 0.31],
    [1.86, -0.24],
  ])
    E.an({ x, y, z: zf + 0.72 }, () => {
      E.drehe(
        [
          [0, 0.002],
          [0.026, 0],
          [0.028, 0.004],
          [0.034, 0.085],
        ],
        0xffffff,
        { k: 'k', seg: 16 }
      );
      E.drehe(
        [
          [0, 0.004],
          [0.0265, 0.004],
          [0.031, 0.058],
          [0, 0.0585],
        ],
        0x9a4a1c,
        { k: 'g', seg: 14 }
      );
    });
  E.an({ x: 1.58, y: -0.27, z: zf + 0.72, dreh: 160 }, () => T.brille(E));
  fertig(CV.deko, E, { name: 'wohnwagen:tisch', fern: 0.12, schatten: false });
  CV.table.add(CV.deko);
  GROOMS.push((x, y, z) => CV.inside(x, y, z));
  // ---- in the evening its windows shine too: somebody is there ----
  // (the big panes at both ends too – carport.js wrapHole: the rear one upright, the front one bends back with the roof's round, in four strips)
  const bug = [0, 12.5, 25, 37.5].map(a => [
      -1.88 - 0.636 * Math.cos((a * Math.PI) / 180),
      1.96 + 0.636 * Math.sin((a * Math.PI) / 180),
    ]),
    F = scheinfenster(g, [
      ...(CV.windows || []).map(([s, x0, x1, z0, z1]) => ['x', x0, x1, s * 1.112, z0, z1, s]),
      ['y', -0.7, 0.7, 2.516, 1.57, 2.232, 1],
      ['y', -0.85, 0.85, bug[0][0], 1.29, 1.96, -1],
      ...bug.slice(1).map(([x, z], i) => ['y', -0.85, 0.85, bug[i][0], bug[i][1], z, -1, x]),
    ]);
  // the lantern on the table is lit when somebody is in there after dark and the ceiling light is off (the garden's one light goes to it)
  const KEY = 'wagen-laterne',
    B = CV.b;
  GLAMPS.push({
    key: KEY,
    b: B,
    lx: CV.cvx + 1.65,
    ly: CV.cvy,
    z: zf + 1.34, // (well above the table: from close by the doily under the lantern burnt out)
    mat: null,
    glow: 0,
    dist: 4.2,
    inten: 3.0,
    color: 0xffb060,
    sw: null,
    label: '',
    room: (x, y, z) => CV.inside(x, y, z),
    r: 0,
  });
  let t = 1,
    an = false;
  KERN.tick(dt => {
    t += dt;
    if (t < 0.5) return;
    t = 0;
    const G2 = window.GARTEN,
      P = window.GAME && window.GAME.P,
      d = dunkel();
    if (!G2) return;
    const soll = d > 0.4 && !G2.isOn('wohnwagen') && !!P && P.mode === 'walk' && CV.inside(P.x, P.y, P.feet + 1);
    if (soll !== an) {
      an = soll;
      G2.set(KEY, an, true);
    }
    F(scheinK(d, 'wohnwagen', 0.5));
  }, 'garden/details_haus2_innen:wagen');
}
// „Wie heute“, the eighties: curtains with a brown and orange band at every window, crocheted and corduroy cushions, a runner of rags (L the style's layer)
export function wohnwagenHeute(L, CV) {
  const zf = CV.zf,
    G = satz(531),
    P = satz(532),
    rod = 0x8f7a4a,
    paar = (x, y, z, dreh, a, l) => {
      // a pair at a window whose middle is x, y; a half its width, the rod over it
      G.an({ x, y, z, dreh }, () => {
        G.rund([-a - 0.09, 0, 0], [a + 0.09, 0, 0], 0.0055, 0.0055, rod, { k: 'b', seg: 7 });
        for (const s of [-1, 1]) {
          G.kugel([s * (a + 0.09), 0, 0], 0.0095, rod, { k: 'b', n: 8, m: 6 });
          G.rund([s * (a + 0.06), -0.03, 0], [s * (a + 0.06), 0, 0], 0.004, 0.004, rod, { k: 'b', seg: 6 });
          G.an({ x: s * (a - 0.045) }, () =>
            T.vorhang(G, 0.23, l, 0xd9bd92, { streifen: 0xb0562a, band: 0.62, zu: s })
          );
        }
      });
    };
  // (at the benches they end above the pads of the backs)
  for (const [s, x0, x1, z0, z1] of CV.windows || [])
    paar(
      (x0 + x1) / 2,
      s * 1.035,
      z1 + 0.065,
      s > 0 ? 180 : 0,
      (x1 - x0) / 2,
      z1 + 0.053 - (x0 > 1.3 ? zf + 0.915 : z0 - 0.035)
    );
  paar(2.432, 0, 2.262, 90, 0.72, 0.7);
  const steht = (x, y, w, d, f, o) =>
    P.an({ x, y, z: zf + 0.49 + (w / 2) * 0.955 - (d / 2) * 0.3, dreh: o.a, kipp: 73 }, () =>
      T.kissen(P, w, w, d, f, o)
    );
  const haekel = (x, y) => {
    // rounds of a granny square
    const q = Math.max(Math.abs(x), Math.abs(y)) / 0.17;
    const c = [0xd9a52e, 0xb0562a, 0x6b4a2a, 0xe9d9b0, 0xb0562a][Math.min(4, Math.floor(q * 5))];
    return [(c >> 16) & 255, (c >> 8) & 255, c & 255].map(v => Math.pow(v / 255, 2.2));
  };
  steht(2.262, 0.62, 0.36, 0.13, haekel, { k: 'y', n: 26, a: -84 });
  steht(2.262, -0.58, 0.36, 0.13, 0x6b4a2a, { a: -97 });
  steht(1.72, 0.862, 0.34, 0.12, haekel, { k: 'y', n: 26, a: 4, knick: 0.4 });
  steht(1.95, -0.862, 0.36, 0.13, 0xc9772e, { a: 185 });
  // (altlasten: as small as one of them, not as the ring of windows – from the village the curtains' 26,000 triangles were drawn)
  for (const [S, n, fern] of [
    [G, 'wagen:vorhang', 0.4],
    [P, 'wagen:kissen', 0.3],
  ]) {
    const m = L.children.length;
    fertig(L, S, { name: n, schatten: false, fern });
    for (const o of L.children.slice(m)) o.userData.keep = true;
  }
  const q = new THREE.Group();
  q.position.set(0.33, 0, 0);
  q.rotation.y = Math.PI / 2;
  L.add(q);
  teppich(q, KM.rag, -0.31, 0.31, -0.86, 0.86, zf);
  q.traverse(o => {
    if (o.isMesh) o.userData.keep = true;
  });
}
