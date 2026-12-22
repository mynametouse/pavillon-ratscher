// ===================== natur-haus2 (22.12.2026): what a loved garden has lying about – at the wooden house, the carport, the old tin garage, the workshop (DHAUS2) =====================
// Falko, 22.12.2026: „dass du dich bitte um Details kümmerst, ja, also wirklich schöne kleine Details, sowohl in den Gebäuden als auch um die Gebäude
// herum“. The things are built by arithmetic (details_haus2_netz.js, details_haus2_dinge.js: pure) and placed here, each where somebody would have left
// it: firewood under a tarpaulin behind the carport, the axe in its block beside it, the cat on the sunny bench at the hut's south wall. Each
// building's own module calls its function inside its block (core/geo.js bldBegin … bldEnd), so its things move and turn with it.
// Cost: all things of a building are a few merged meshes (colours in the vertices, three materials of ONE shader program; the stains one picture of
// 512 points with the program see-through pictures have already). userData.fernR tells core/assets.js CULL (on foot) and render/fern.js (from above) how big the
// largest piece in a mesh is: the small things are drawn from about 25 m, the big ones from about 90 m. Nothing runs per frame.
import * as THREE from 'three';
import { ANISO, markDirty, plain, whenLoaded } from '../core/assets.js';
import { KERN } from '../core/kern.js';
import { BUILD, tagPh } from '../core/geo.js';
import { GACTS, GSEATS } from './garten_kit.js';
import { lcol, siteGroup, worldOf } from './site_base.js';
import { rausch, satz } from './details_haus2_netz.js';
import * as D from './details_haus2_dinge.js';
import { FELDER, FLECKEN_N, malFeld, ZELLE as Z } from './details_haus2_flecken.js';
// ---------------- materials ----------------
const mat = (name, o) => {
  const m = plain(Object.assign({ vertexColors: true }, o));
  m.name = name;
  m.userData.own = true; // never folded into the palette of garten_kit.js (it has no colours of its own)
  return m;
};
export const DM = {
  m: mat('haus2:matt', { roughness: 0.92 }),
  g: mat('haus2:glatt', { roughness: 0.46 }),
  b: mat('haus2:blech', { roughness: 0.5, metalness: 0.55 }),
};
// the stains: the picture is painted after the load, a field at a time (until then they are clear)
const PUNKTE = new Uint8Array(FLECKEN_N * FLECKEN_N * 4),
  BILD = new THREE.DataTexture(PUNKTE, FLECKEN_N, FLECKEN_N, THREE.RGBAFormat);
BILD.colorSpace = THREE.SRGBColorSpace;
BILD.magFilter = THREE.LinearFilter;
BILD.minFilter = THREE.LinearMipmapLinearFilter;
BILD.generateMipmaps = true;
BILD.anisotropy = ANISO;
BILD.userData = { px: { w: FLECKEN_N, h: FLECKEN_N, d: PUNKTE } };
DM.f = plain({
  map: BILD,
  transparent: true,
  depthWrite: false,
  roughness: 0.95,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});
DM.f.name = 'haus2:flecken';
DM.f.userData.own = true;
let gemalt = 0;
function male() {
  const k = FELDER[gemalt];
  if (!k) {
    BILD.needsUpdate = true;
    markDirty();
    return;
  }
  malFeld(PUNKTE, k);
  gemalt++;
  setTimeout(male, 25);
}
whenLoaded(() => setTimeout(male, 400));
// ---------------- a building's sets ----------------
// fertig(g, S, { fern, schatten }): the set's meshes into the group g
const stat = { netze: 0, dreiecke: 0 };
export function fertig(g, S, o = {}) {
  const N = S.netze();
  for (const k in N) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(N[k].p, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N[k].n, 3));
    if (k === 'f') geo.setAttribute('uv', new THREE.BufferAttribute(N[k].u, 2));
    else geo.setAttribute('color', new THREE.BufferAttribute(N[k].c, 3));
    geo.computeBoundingSphere();
    const me = new THREE.Mesh(geo, DM[k]);
    me.name = 'haus2:' + (o.name || '') + ':' + k;
    me.castShadow = k !== 'f' && (o.schatten ?? true);
    me.receiveShadow = true;
    me.userData.noMerge = true;
    me.userData.haus2 = o.name || '';
    if (o.fern) me.userData.fernR = o.fern;
    if (k === 'f') me.renderOrder = 1;
    g.add(tagPh(me));
    stat.netze++;
    stat.dreiecke += N[k].t;
  }
}
// stains on walls and floors. boden: a patch on the ground (cx, cy, z, half sizes, turned by a degrees); wand: on a wall facing `s`
// ('+x', '-x', '+y', '-y'), its middle at a along the wall, c the wall's face, z0 its lower edge, w × h
const boden = (S, k, x, y, z, a, b, dreh = 0, o) =>
  S.an({ x, y, z, dreh }, () => S.fleck([0, 0, 0], [a, 0, 0], [0, b, 0], Z[k], o));
const wand = (S, k, s, a, c, z0, w, h, o) => {
  const q = s[0] === '+' ? 1 : -1,
    v = [0, 0, h / 2];
  if (s[1] === 'x') S.fleck([c, a, z0 + h / 2], [0, (q * w) / 2, 0], v, Z[k], o);
  else S.fleck([a, c, z0 + h / 2], [(-q * w) / 2, 0, 0], v, Z[k], o);
};
// a cobweb in a corner: from the corner p along a and along b (both sides of it are seen)
const netz = (S, p, a, b) => {
  const m = [0, 1, 2].map(i => p[i] + (a[i] + b[i]) / 2),
    h = v => v.map(q => q / 2);
  S.fleck(m, h(a), h(b), Z.netz, { ab: 0 });
  S.fleck(m, h(b), h(a), Z.netz, { ab: 0 });
};
// where nothing of the lawn shall grow because something stands there: in the building's frame; the rectangles follow the building
// (garden/grass.js GRASS.bare), looked at when it was moved
const KAHL = []; // { id, key, b, c: [lx, ly], hx, hy, ph }
const kahl = (id, key, b, lx, ly, hx, hy, ph = null) => KAHL.push({ id, key, b, c: [lx, ly], hx, hy, ph });
let kahlZuletzt = '';
function kahlSetzen() {
  if (!window.GRASS || !window.GRASS.bare) return;
  let k = String(window.PHASE | 0);
  for (const q of KAHL) {
    const B = BUILD[q.key];
    k += '|' + (B ? [B.dx, B.dy, B.da, B.root.visible ? 1 : 0].join() : '');
  }
  if (k === kahlZuletzt) return;
  kahlZuletzt = k;
  for (const q of KAHL) {
    const B = BUILD[q.key],
      da = !!B && B.root.visible && (!q.ph || ((window.PHASE | 0) >= q.ph[0] && (window.PHASE | 0) < q.ph[1])),
      p = q.b ? worldOf(q.b, q.c[0], q.c[1]) : B ? B.tf(q.c[0], q.c[1]) : q.c;
    window.GRASS.bare(
      'haus2:' + q.id,
      da ? { c: p, az: q.b ? q.b.az : 90 - (B ? B.da : 0), hx: q.hx, hy: q.hy } : null
    );
  }
}
whenLoaded(() => setTimeout(kahlSetzen, 300));
{
  let t = 0;
  KERN.tick(dt => {
    t += dt;
    if (t < 1) return;
    t = 0;
    kahlSetzen();
  }, 'garden/details_haus2:kahl');
}
// ======================= the carport with the caravan =======================
// b: its descriptor, r: its colliders' frame. Local frame: x along (≈ east), y to the front (≈ north, the caravan's door side); posts at x ±2.75, y ±1.8
export function carportDinge(b, r) {
  const g = siteGroup(b),
    G = satz(411),
    K = satz(412),
    F = satz(413);
  // ---- behind the back posts: the firewood for the stove and the fire place, under a tarpaulin (the eaves drip on it) ----
  G.an({ x: -2.55, y: -2.25 }, () => {
    const h = D.brennholz(G, 2.34, 0.96, 0.33);
    D.plane(G, 2.34, 0.33, h);
  });
  lcol(r, -2.6, -0.15, -2.3, -1.9, 0, 1.05, 'holz');
  // the block in front of it, the axe in it; what is split already lies beside it, two logs still wait
  G.an({ x: -1.3, y: -3.35, dreh: 40 }, () => D.hackklotz(G));
  G.an({ x: -1.33, y: -3.33, z: 0.44, dreh: 205 }, () => D.axt(G));
  lcol(r, -1.56, -1.04, -3.61, -3.09, 0, 0.46, 'klotz');
  for (const [x, y, a, z] of [
    [-0.82, -3.1, 20, 0.055],
    [-0.72, -3.42, 100, 0.05],
    [-0.88, -3.32, 60, 0.14],
    [-1.72, -3.0, -30, 0.05],
    [-1.85, -3.55, 75, 0.05],
  ])
    G.an({ x, y, z, dreh: a }, () => D.scheit(G, 0.33, 0.072));
  for (const [x, y, a, q] of [
    [-2.18, -3.2, 12, 0.1],
    [-2.06, -3.72, 58, 0.085],
  ])
    G.an({ x, y, z: q, dreh: a }, () => D.scheit(G, 0.36, q, { art: 0.05 }));
  K.an({ x: -1.3, y: -3.35 }, () => D.spaene(K, 90, 0.95));
  kahl('klotz', 'carport', b, -1.4, -3.15, 1.0, 0.85);
  // ---- before the caravan: the green chair of the photos, a crate for a table, somebody's coffee ----
  G.an({ x: 1.98, y: 1.42, dreh: -24 }, () => D.plastikstuhl(G));
  lcol(r, 1.72, 2.24, 1.12, 1.72, 0, 0.44, 'stuhl');
  GSEATS.push({
    key: 'gruener-stuhl',
    b,
    lx: 1.98,
    ly: 1.42,
    eye: 0.42 + 0.72,
    yaw: -66,
    pitch: -5,
    kind: 'sit',
    label: 'Auf den grünen Stuhl setzen',
    at: [2.05, 2.0],
    r: 1.2,
  });
  K.an({ x: 2.42, y: 1.32, z: 0.31, dreh: 9, kipp: 180 }, () => D.kiste(K, 0.4, 0.31, 0.31, 0xa88f6a));
  K.an({ x: 2.36, y: 1.36, z: 0.311, dreh: 70 }, () => D.becher(K, 0x3f6a86, { rand: 0xe9e4d6 }));
  lcol(r, 2.2, 2.64, 1.14, 1.5, 0, 0.32, 'kiste');
  // ---- by the door: wellingtons beside the step, the broom against the wall ----
  K.an({ x: 1.42, y: 0.93, dreh: -8 }, () => D.stiefel(K, -1));
  K.an({ x: 1.56, y: 0.96, dreh: 17 }, () => D.stiefel(K, 1));
  K.an({ x: -0.36, y: 1.1, dreh: 4 }, () => D.besen(K, 13.5));
  // ---- on the posts: the extension lead, the garden hose; the gas bottle behind the drawbar's box ----
  K.an({ x: -2.69, y: 1.78, z: 1.66, dreh: -90 }, () => D.wickel(K, 0.13, 0.0075, 0xc8601f, { stecker: 1 }));
  K.an({ x: 2.75, y: -1.86, z: 1.46, dreh: 180 }, () => D.wickel(K, 0.19, 0.012, 0x3f6a45, { n: 6 }));
  G.kasten(-2.73, -2.35, -1.27, -0.9, -0.01, 0.035, 0x9d998f, { w: 0.004 });
  G.an({ x: -2.54, y: -1.08, z: 0.035 }, () => D.gasflasche(G));
  lcol(r, -2.7, -2.38, -1.24, -0.92, 0, 0.6, 'gas');
  // ---- the bicycle leans with its top tube against the front post on the east side ----
  G.an({ x: 2.962, y: 1.68, dreh: -90, kipp: 10 }, () => D.fahrrad(G));
  lcol(r, 2.82, 3.12, 0.78, 2.56, 0, 1.0, 'fahrrad');
  // ---- under the sheet: a pair of swallows built at a rafter in front of the door ----
  K.an({ x: 0.7275, y: 1.24, z: 3.225, dreh: -90 }, () => D.schwalbennest(K));
  // ---- where no mower gets: round the stack, along the drawbar, at the posts ----
  D.saum(
    K,
    [
      [-2.75, -2.42],
      [-0.1, -2.42],
    ],
    { dicht: 8, tief: 0.2, hoch: 0.5, seed: 3 }
  );
  D.saum(
    K,
    [
      [0.1, -2.02],
      [2.95, -2.02],
    ],
    { dicht: 7, tief: 0.24, hoch: 0.42, seed: 5, nessel: 0.35 }
  );
  D.saum(
    K,
    [
      [-3.1, 1.2],
      [-3.1, -2.4],
    ],
    { dicht: 8, tief: 0.24, hoch: 0.55, seed: 8, frei: (x, y) => y > -0.62 && y < -0.08 }
  );
  // ---- traces ----
  // no rain and little sun under the roof: dry soil, the tracks of the wheels that were pushed in, drops under the nest
  boden(F, 'erde', -1.45, -0.1, 0.008, 1.75, 2.0, 8);
  boden(F, 'erde', 1.35, 0.15, 0.009, 1.75, 1.95, 94);
  for (const y of [0.65, -1.35])
    for (let i = 0; i < 3; i++) boden(F, 'reifen', 0.55 + i * 0.96, y + 0.02 * i, 0.011, 0.085, 0.48, 90 + i);
  boden(F, 'kleckse', 0.86, 1.24, 0.013, 0.16, 0.16, 30);
  boden(F, 'laub', 2.35, -1.55, 0.012, 0.42, 0.36, 15);
  boden(F, 'laub', -2.3, 0.95, 0.012, 0.4, 0.34, 130);
  // the eaves drip: a washed-out line along the back
  for (let i = 0; i < 4; i++) boden(F, 'erde', -2.35 + i * 1.57, -2.27, 0.007, 0.9, 0.15, i * 180, { spiegel: i % 2 });
  // the caravan has stood here for years: green along its lower edge, run-off under the windows and the stripes
  for (const [a, w] of [
    [-1.45, 1.35],
    [-0.15, 1.2],
    [2.1, 1.4],
  ])
    wand(F, 'algen', '+y', a, 0.7515, 0.43, w, 0.42);
  for (let i = 0; i < 4; i++)
    wand(F, 'algen', '-y', -1.45 + i * 1.25, -1.4515, 0.43, 1.3, 0.34 + 0.09 * (i % 2), { spiegel: i % 2 });
  for (const [a, w, h] of [
    [-1.45, 1.1, 0.5],
    [0.1, 0.7, 0.42],
    [2.22, 0.95, 0.5],
  ])
    wand(F, 'grau', '+y', a, 0.7585, 1.27 - h, w, h);
  for (const [a, w, h] of [
    [1.6, 1.1, 0.45],
    [0.37, 1.05, 0.6],
    [-1.45, 1.1, 0.5],
  ])
    wand(F, 'grau', '-y', a, -1.4585, (a > 1 ? 1.17 : a > 0 ? 1.47 : 1.27) - h, w, h);
  wand(F, 'grau', '+x', -0.35, 2.853, 1.02, 1.6, 0.56);
  // rust under the bolts of the posts' feet and at the plates' ends, cobwebs in the corners under the roof
  for (const [x, y] of [
    [-2.75, 1.8],
    [2.75, 1.8],
    [-2.75, -1.8],
    [2.75, -1.8],
    [0, -1.8],
  ]) {
    wand(F, 'algen', '+y', x, y + 0.0615, 0.1, 0.12, 0.55);
    wand(F, 'spritz', '-y', x, y - 0.0615, 0.1, 0.12, 0.3);
    wand(F, 'rostnase', x > 0 ? '+x' : '-x', y, x + (x > 0 ? 0.0615 : -0.0615), y > 0 ? 2.52 : 2.26, 0.1, 0.34);
  }
  for (const [x, y, s] of [
    [-2.69, 1.74, 1],
    [2.69, 1.74, -1],
    [2.69, -1.74, -1],
  ])
    netz(F, [x, y, y > 0 ? 3.05 : 2.8], [s * 0.36, 0, 0], [0, 0, -0.36]);
  fertig(g, G, { name: 'carport:gross', fern: 0.42 });
  fertig(g, K, { name: 'carport:klein', fern: 0.115 });
  fertig(g, F, { name: 'carport:spuren', fern: 0.3 });
}
// ======================= the wooden house =======================
// local frame: x −1.5 (≈ west, the window band) … 1.5 (≈ east, the fence), y −1.8 (≈ south) … 1.8 (≈ north, the door); zTop(x) the wall's top
export function huetteDinge(b, r, { zf, zTop }) {
  const g = siteGroup(b),
    G = satz(421),
    K = satz(422),
    F = satz(423);
  // ---- the sunny side: a plank on two logs at the south wall, and who sleeps there ----
  G.an({ x: 0.42, y: -2.03, dreh: 1.2 }, () => D.klotzbank(G, 1.62));
  lcol(r, -0.4, 1.24, -2.2, -1.86, 0, 0.42, 'bank');
  GSEATS.push({
    key: 'klotzbank',
    b,
    lx: -0.08,
    ly: -2.03,
    eye: 0.41 + 0.72,
    yaw: 180 - 90,
    pitch: -5,
    kind: 'sit',
    label: 'Auf die Bank in die Sonne setzen',
    at: [-0.1, -2.62],
    r: 1.15,
  });
  K.an({ x: 0.86, y: -2.02, z: 0.405, dreh: 200 }, () => D.katze(K));
  GACTS.push({
    key: 'katze',
    b,
    lx: 0.86,
    ly: -2.1,
    z: 0.5,
    r: 1.3,
    label: () => 'Katze streicheln',
    run: s => {
      s.n = (s.n || 0) + 1;
      s.think(
        [
          'Sie schnurrt, ohne die Augen aufzumachen.',
          'Ein Ohr zuckt. Die Pfote streckt sich, die Krallen kommen kurz heraus – und wieder weg.',
          'Warm wie ein Ofen. Das Brett hat den ganzen Vormittag Sonne gehabt.',
        ][(s.n - 1) % 3]
      );
      s.sound(schnurren);
    },
  });
  kahl('bank', 'holzhaus', b, 0.42, -2.35, 0.95, 0.4);
  // ---- at the ladder: the yellow paint, the brush across the tin, a board under it ----
  K.kasten(0.86, 1.32, 2.0, 2.34, 0, 0.022, 0xb79f78, { w: 0.004 });
  K.an({ x: 1.0, y: 2.18, z: 0.022, dreh: 40 }, () => D.farbdose(K));
  K.an({ x: 1.52, y: 2.12, dreh: 12 }, () => D.eimer(K, 0.135, 0.24, { voll: 0x6d7a74 }));
  lcol(r, 0.88, 1.66, 1.98, 2.36, 0, 0.26, 'eimer');
  boden(F, 'farbspritzer', 1.17, 2.17, 0.0245, 0.13, 0.13, 20);
  // ---- on the walls: a nesting box to the morning sun, a horseshoe over the door ----
  K.an({ x: 0.86, y: -1.8, z: 1.92, dreh: 180 }, () => D.nistkasten(K, { fertig: 1, dach: 0x55604a }));
  K.an({ x: -0.875, y: 1.8, z: zf + 2.13, dreh: 0 }, () => D.hufeisen(K));
  // ---- under the eaves on the fence side: a wasps' nest hangs from the boards between two rafters ----
  K.an({ x: 1.7, y: 0.55, z: zTop(1.7) + 0.117 }, () => D.wespennest(K));
  // ---- the strip no mower reaches: along the fence side, under the window band, round the blocks ----
  D.saum(
    K,
    [
      [1.5, -1.9],
      [1.5, 1.9],
    ],
    { dicht: 11, tief: 0.36, hoch: 0.72, seed: 2, nessel: 0.8 }
  );
  D.saum(
    K,
    [
      [-1.42, 0.85],
      [-1.42, -1.85],
    ],
    { dicht: 8, tief: 0.16, hoch: 0.34, seed: 6, nessel: 0.3 }
  );
  D.saum(
    K,
    [
      [-0.45, -1.72],
      [-1.45, -1.72],
    ].reverse(),
    { dicht: 9, tief: 0.34, hoch: 0.5, seed: 9, nessel: 0.55 }
  );
  // ---- traces: dry soil under the floor, soil thrown up at the feet, green on the north side, run-off below the sills ----
  boden(F, 'erde', 0, -0.9, 0.006, 1.7, 1.15, 0);
  boden(F, 'erde', 0, 0.95, 0.007, 1.7, 1.15, 180);
  boden(F, 'laub', -0.2, 0.5, 0.012, 0.4, 0.4, 40);
  boden(F, 'laub', 1.62, 1.1, 0.012, 0.36, 0.36, 100);
  for (const [a, w] of [
    [0.55, 1.6],
    [-0.02, 0.8],
  ])
    wand(F, 'algen', '+y', a, 1.8015, zf, w, 0.5);
  for (let i = 0; i < 3; i++)
    wand(F, 'algen', '+x', -1.2 + i * 1.2, 1.5015, zf, 1.25, 0.42 + 0.12 * (i % 2), { spiegel: i % 2 });
  for (const [a, w] of [
    [-1.0, 1.05],
    [0, 1.05],
    [1.05, 0.9],
  ])
    wand(F, 'grau', '-x', a, -1.5015, zf + 0.22, w, 0.68);
  wand(F, 'grau', '-y', -0.9, -1.8015, 1.12, 0.62, 0.27);
  for (const y of [-1.62, 0.05]) wand(F, 'spritz', '-x', y, -1.5025, zf, 1.5, 0.3);
  // cobwebs between the walls and the rafters
  for (const y of [1.385, 0.299, -1.33]) netz(F, [-1.5, y, zTop(-1.5) + 0.06], [-0.3, 0, -0.03], [0, 0, -0.28]);
  netz(F, [1.5, 0.785, zTop(1.5) + 0.1], [0.3, 0, 0.02], [0, 0, -0.3]);
  fertig(g, G, { name: 'huette:gross', fern: 0.4 });
  fertig(g, K, { name: 'huette:klein', fern: 0.115 });
  fertig(g, F, { name: 'huette:spuren', fern: 0.3 });
}
// a cat purring: a low rattle in the breath's rhythm, two breaths (made here, no recording)
function schnurren(A) {
  const q = A && A.ready && A.ready() && A.raw();
  if (!q) return;
  const c = q.ctx,
    t = c.currentTime + 0.03,
    n = c.createBufferSource(),
    f = c.createBiquadFilter(),
    a = c.createGain(),
    tr = c.createOscillator(),
    tg = c.createGain(),
    L = c.createBuffer(1, c.sampleRate, c.sampleRate),
    d = L.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  n.buffer = L;
  n.loop = true;
  f.type = 'lowpass';
  f.frequency.value = 210;
  tr.type = 'sawtooth';
  tr.frequency.value = 26;
  tg.gain.value = 0.09;
  a.gain.setValueAtTime(0.0001, t);
  [0, 1.15, 2.3, 3.4].forEach((z, i) => {
    a.gain.linearRampToValueAtTime(i % 2 ? 0.075 : 0.11, t + z + 0.25);
    a.gain.linearRampToValueAtTime(0.03, t + z + 1.05);
  });
  a.gain.linearRampToValueAtTime(0.0001, t + 4.8);
  tr.connect(tg);
  tg.connect(a.gain);
  n.connect(f);
  f.connect(a);
  a.connect(q.sfx);
  n.start(t);
  tr.start(t);
  n.stop(t + 5);
  tr.stop(t + 5);
}
export const DHAUS2 = { stat, KAHL, mat: DM, rausch, gemalt: () => gemalt >= FELDER.length, bild: BILD };
window.DHAUS2 = DHAUS2;
