// ===================== natur-haus2 (22.12.2026): what a loved garden has lying about – at the wooden house, the carport, the old tin garage, the workshop (DHAUS2) =====================
// Falko, 22.12.2026: „dass du dich bitte um Details kümmerst, ja, also wirklich schöne kleine Details, sowohl in den Gebäuden als auch um die Gebäude
// herum“. The things are built by arithmetic (details_haus2_netz.js, details_haus2_dinge.js: pure) and placed here, each where somebody would have left
// it: firewood under a tarpaulin behind the carport, the axe in its block beside it, the cat on the sunny bench at the hut's south wall. Each
// building's own module calls its function inside its block (core/geo.js bldBegin … bldEnd), so its things move and turn with it.
// Cost: all things of a building are a few merged meshes (colours in the vertices, three materials of ONE shader program; the stains one picture of
// 512 points with the program see-through pictures have already). userData.fernR tells core/assets.js CULL (on foot) and render/fern.js (from above) how big the
// largest piece in a mesh is: the small things are drawn from about 25 m, the big ones from about 90 m. Nothing runs per frame.
import * as THREE from 'three';
import { LADEVORRAT } from '../boot/laden_vorrat.js'; // natur-start
import { ANISO, markDirty, plain, whenLoaded } from '../core/assets.js';
import { scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { BUILD, tagPh } from '../core/geo.js';
import { MAT } from '../core/mats.js';
import { bulbMat, GACTS, GLAMPS, GSEATS, KM, twin } from './garten_kit.js';
import { lcol, siteGroup, worldOf } from './site_base.js';
import { rausch, satz } from './details_haus2_netz.js';
import * as D from './details_haus2_dinge.js';
import * as W from './details_haus2_werkzeug.js';
import * as T from './details_haus2_stube.js';
import * as A from './details_haus2_garage.js';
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
// linen and wool with the photo of their weave (the garden buildings' own cloths) and the things' colours over it: one program more, for both, made with
// all others while loading. The photo has a brightness of its own: the colours are divided by it
const stoff = (name, m, hell) => {
  const s = twin(m);
  s.vertexColors = true;
  s.color.setRGB(1 / hell[0], 1 / hell[1], 1 / hell[2]);
  s.name = name;
  return s;
};
// (measured: the mean of the two pictures, linear)
export const LEINEN = [0.515, 0.43, 0.315];
DM.s = stoff('haus2:leinen', MAT.linen, LEINEN);
DM.y = stoff('haus2:wolle', MAT.wool, [0.757, 0.658, 0.565]);
DM.k = KM.glassJar;
// flames are there only in the evening, bulbs hang there by day too and glow then (one look at the sun every half second)
DM.w = bulbMat(0xffd9a0);
DM.w.emissive.set(0xffa23c);
DM.w.name = 'haus2:flamme';
DM.w.visible = false;
DM.l = bulbMat(0xf3e2bf);
DM.l.emissive.set(0xffc474);
DM.l.name = 'haus2:birne';
// nail holes in an old tin roof: by day the sky shines through them
DM.n = bulbMat(0x4a5058);
DM.n.emissive.set(0xe6efff);
DM.n.name = 'haus2:nagelloch';
DM.w.userData.own = DM.l.userData.own = DM.n.userData.own = true;
// how dark it is outside: 0 by day … 1 when the sun is four degrees down; 0 too while all lights are switched off (v26: time/abend.js, for all lights the same)
export const dunkel = () => {
  const A = window.ABEND;
  return !A || A.hand === false ? 0 : A.dunkel;
};
{
  let t = 0,
    zuletzt = -1;
  KERN.tick(dt => {
    t += dt;
    if (t < 0.5) return;
    t = 0;
    const d = dunkel();
    if (Math.abs(d - zuletzt) < 0.02) return;
    zuletzt = d;
    DM.w.visible = d > 0.05;
    DM.w.emissiveIntensity = 1.2 + 2.6 * d;
    DM.l.emissiveIntensity = 3.2 * d;
    DM.n.emissiveIntensity = 7 * (1 - d) ** 2;
    markDirty();
  }, 'garden/details_haus2:glut');
}
// panes that shine outwards in the evening, seen only from outside: L = [[run, a0, a1, place across the wall, z0, z1, which way is out], …] in the
// building's frame → fn(k): how strongly (0: not drawn; k = scheinK: hardly, while the garden's one light really is in the room)
export function scheinfenster(g, L) {
  const m = plain({
      color: 0x000000,
      emissive: 0xffb25e,
      emissiveIntensity: 1,
      roughness: 1,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
    pos = [],
    nor = [];
  m.name = 'haus2:schein';
  m.visible = false;
  // (t1: where the upper edge lies, when the pane leans)
  for (const [run, a0, a1, t0, z0, z1, aus, t1 = t0] of L) {
    const P = (a, z) => {
        const t = z === z1 ? t1 : t0;
        return run === 'y' ? [t, z, -a] : [a, z, -t];
      },
      n = run === 'y' ? [aus, 0, 0] : [0, 0, -aus],
      Q = [P(a0, z0), P(a1, z0), P(a1, z1), P(a0, z1)],
      u = [0, 1, 2].map(i => Q[1][i] - Q[0][i]),
      v = [0, 1, 2].map(i => Q[2][i] - Q[0][i]),
      um = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0;
    for (const i of um ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
      pos.push(...Q[i]);
      nor.push(...n);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const me = new THREE.Mesh(geo, m);
  me.renderOrder = 3; // after the glass
  me.userData.noMerge = true;
  me.name = 'haus2:schein';
  g.add(tagPh(me));
  m.emissiveIntensity = 1.15;
  return staerke(m, 'opacity', 0.42);
}
// how strongly the panes shine: the lamp key's light on or off (aus: what still glows without it); from near one looks into the lit room
export const scheinK = (d, key, aus) => {
  const G = window.GARTEN;
  if (d <= 0.02 || !G) return 0;
  return d * (G.isOn(key) ? (G.cur() === key ? 0.22 : 1) : aus);
};
const staerke = (m, was, voll) => k => {
  const da = k > 0.01;
  if (m.visible === da && Math.abs(m[was] - k * voll) < 0.01) return;
  m.visible = da;
  m[was] = k * voll;
  markDirty();
};
// the light that falls through windows onto the ground: from the lamp [x, y, z] over each pane's sill to where it meets the grass, and on, fainter;
// the posts between the panes leave their dark stripes. L as above → fn(k)
let WURF = null;
export function lichtfeld(g, [lx, ly, lz], L) {
  if (!WURF) {
    // (grained like the grass it falls on: lit blades and the dark between them – smooth, it lay there like a yellow cloth)
    const N = 128,
      D0 = new Uint8Array(N * N * 4),
      gl = (a, b, x) => {
        const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1),
          v = j / (N - 1),
          q = (j * N + i) * 4;
        D0[q] = D0[q + 1] = D0[q + 2] = 255;
        const korn = 0.42 + 0.5 * rausch(u * 31, v * 37) + 0.75 * Math.pow(rausch(u * 83 + 7, v * 101), 2);
        D0[q + 3] = Math.min(
          255,
          Math.round(235 * gl(0, 0.12, u) * gl(0, 0.12, 1 - u) * gl(0, 0.16, v) * Math.pow(1 - v, 1.5) * korn)
        );
      }
    WURF = new THREE.DataTexture(D0, N, N, THREE.RGBAFormat);
    WURF.magFilter = WURF.minFilter = THREE.LinearFilter;
    WURF.needsUpdate = true;
  }
  // (the lamp's own warm white: the green of the grass is underneath already – mixed in here once more the light lay outside much yellower than inside)
  const m = plain({
      map: WURF,
      color: 0x000000,
      emissive: 0x8c7b52,
      emissiveIntensity: 0,
      roughness: 1,
      transparent: true,
      blending: THREE.AdditiveBlending, // light comes on top of the grass, it does not paint it over
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    pos = [],
    uv = [],
    ix = [],
    nor = [];
  m.name = 'haus2:lichtfeld';
  m.visible = false;
  for (const [run, a0, a1, t, z0] of L) {
    const s0 = lz / (lz - z0),
      n0 = pos.length / 3;
    for (const [i, a] of [a0, a1].entries())
      for (let k = 0; k <= 6; k++) {
        const s = s0 * (1 + 1.3 * (k / 6)),
          x = run === 'y' ? lx + (t - lx) * s : lx + (a - lx) * s,
          y = run === 'y' ? ly + (a - ly) * s : ly + (t - ly) * s;
        pos.push(x, 0.035, -y);
        nor.push(0, 1, 0);
        uv.push(i, k / 6);
      }
    for (let k = 0; k < 6; k++) {
      const p = n0 + k,
        q = p + 7;
      ix.push(p, q, q + 1, p, q + 1, p + 1, p, q + 1, q, p, p + 1, q + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix);
  const me = new THREE.Mesh(geo, m);
  me.renderOrder = 1;
  me.userData.noMerge = true;
  me.name = 'haus2:lichtfeld';
  g.add(tagPh(me));
  return staerke(m, 'emissiveIntensity', 0.42);
}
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
  if (!gemalt && LADEVORRAT.da('haus2 flecken')) {
    PUNKTE.set(LADEVORRAT.hole('haus2 flecken'));
    gemalt = Infinity;
  }
  const k = FELDER[gemalt];
  if (!k) {
    if (gemalt < Infinity) LADEVORRAT.hole('haus2 flecken', () => PUNKTE); // (natur-start: put away for the next visit)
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
// fertig(g, S, { fern, schatten, drin }): the set's meshes into the group g
const stat = { netze: 0, dreiecke: 0 };
export function fertig(g, S, o = {}) {
  const N = S.netze(true);
  for (const k in N) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(N[k].p, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N[k].n, 3));
    geo.setIndex(new THREE.BufferAttribute(N[k].i, 1));
    if (N[k].u) geo.setAttribute('uv', new THREE.BufferAttribute(N[k].u, 2));
    if (N[k].c && !'wlk'.includes(k)) geo.setAttribute('color', new THREE.BufferAttribute(N[k].c, 3));
    geo.computeBoundingSphere();
    const me = new THREE.Mesh(geo, (o.mat && o.mat[k]) || DM[k]);
    me.name = 'haus2:' + (o.name || '') + ':' + k;
    me.castShadow = !'fwlk'.includes(k) && (o.schatten ?? true);
    me.receiveShadow = true;
    me.userData.noMerge = true;
    me.userData.haus2 = o.name || '';
    if (o.fern) me.userData.fernR = o.fern;
    if (o.drin) me.userData.drin = o.drin; // altlasten: the building it stands in (render/fern.js: from far outside it is not drawn)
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
  // ---- the caravan's two wheels: their steel rims (carport.js wheel: a tyre with a flat disc) ----
  for (const s of [1, -1])
    G.an({ x: -0.25, y: -0.35 + s * 1.0905, z: 0.32, kipp: s * -90 }, () => D.felge(G, 0.172, s));
  // ---- on the posts: the extension lead, the garden hose; the gas bottle behind the drawbar's box ----
  K.an({ x: -2.69, y: 1.78, z: 1.66, dreh: -90 }, () => D.wickel(K, 0.13, 0.0075, 0xc8601f, { stecker: 1 }));
  K.an({ x: 2.75, y: -1.86, z: 1.46, dreh: 180 }, () => D.wickel(K, 0.19, 0.012, 0x3f6a45, { n: 6 }));
  G.kasten(-2.73, -2.35, -1.27, -0.9, -0.01, 0.035, 0x9d998f, { w: 0.004 });
  G.an({ x: -2.54, y: -1.08, z: 0.035 }, () => D.gasflasche(G));
  lcol(r, -2.7, -2.38, -1.24, -0.92, 0, 0.6, 'gas');
  // ---- the bicycle leans with its top tube against the front post on the west side, by the drawbar (altlasten: it stood at the east post – right in the
  // way of whoever drives in through the gate or out: between it and the hedge a tractor had half a metre less) ----
  G.an({ x: -2.962, y: 1.68, dreh: 90, kipp: 10 }, () => D.fahrrad(G));
  lcol(r, -3.12, -2.82, 0.78, 2.56, 0, 1.0, 'fahrrad');
  // ---- under the sheet: a pair of swallows built at a rafter in front of the door ----
  K.an({ x: 0.7275, y: 1.24, z: 3.225, dreh: -90 }, () => D.schwalbennest(K));
  // ---- where no mower gets: round the stack, along the drawbar, at the posts ----
  D.saum(
    K,
    [
      [-2.75, -2.42],
      [-0.1, -2.42],
    ],
    { dicht: 8, tief: 0.2, hoch: 0.5, seed: 3, wand: 0.15 }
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
    { dicht: 11, tief: 0.36, hoch: 0.72, seed: 2, nessel: 0.8, wand: 0 }
  );
  D.saum(
    K,
    [
      [-1.42, 0.85],
      [-1.42, -1.85],
    ],
    { dicht: 8, tief: 0.2, hoch: 0.34, seed: 6, nessel: 0.3, wand: -0.08 }
  );
  D.saum(
    K,
    [
      [-0.45, -1.72],
      [-1.45, -1.72],
    ].reverse(),
    { dicht: 9, tief: 0.38, hoch: 0.5, seed: 9, nessel: 0.55, wand: -0.08 }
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
// ======================= the old tin garage on the slab (construction phase 0) =======================
// site coordinates as in garden/garage.js (the slab −0.15 … 4.15, its floor at Z0; the walls 0.02 … 3.98, their inner faces 0.1 … 3.9; the door to the north);
// WB the workbench at the south wall, col the module's own collider
// one thing on a shelf of the garage (garden/garage.js things): kind k from a along the run (axis 'y': along y, else along x), the board's depth t0 … t1, its
// top at z, a1 the board's end → the width it takes (0: nothing of the kind fits any more); null: not one of these. Gathered in one set, made below
const REGALE = satz(461);
export function regalding(k, axis, a, t0, t1, z, a1) {
  const S = REGALE,
    frei = a1 - a,
    tm = (t0 + t1) / 2,
    d = Math.min(0.34, t1 - t0 - 0.03),
    an = fn => {
      let w = 0;
      S.an(axis === 'y' ? { x: tm, y: a, z, dreh: 90 } : { x: a, y: tm, z }, () => (w = fn()));
      return w;
    },
    ab = (w, fn) => (frei < w ? 0 : an(fn));
  switch (k) {
    case 'carton': {
      const w = S.z(0.22, 0.36);
      return ab(w, () => W.REGAL.karton(S, w, S.z(0.14, 0.27), d));
    }
    case 'crate':
      return ab(0.35, () =>
        W.REGAL.kasten(S, 0.34, S.z(0.15, 0.2), d, [0x3f5f86, 0x6d7276, 0x3a3f45, 0x4a6a4a][Math.floor(S.r() * 4)])
      );
    case 'tins':
      return ab(0.2, () => W.REGAL.dosen(S, frei > 0.56 ? 3 : frei > 0.38 ? 2 : 1));
    case 'oil':
      return ab(0.32, () => W.REGAL.kanister(S, 3));
    case 'pots':
      return ab(0.24, () => W.REGAL.toepfe(S, S.z(0.08, 0.11), 3 + Math.floor(S.r() * 4)));
    case 'spray':
      return ab(0.29, () => W.REGAL.spray(S, 4));
    case 'jars':
      return ab(0.35, () => W.REGAL.glaeser(S, 4, D.glas));
    case 'trimmer':
      return ab(0.66, () => W.REGAL.heckenschere(S));
    case 'gloves':
      return ab(0.24, () => W.REGAL.handschuhe(S));
    case 'bucket':
      return ab(0.31, () => {
        S.an({ x: 0.15 }, () => D.eimer(S, 0.14, 0.26, S.r() < 0.5 ? {} : { f: 0x3a3f45, k: 'g' }));
        return 0.3;
      });
    case 'cable':
      // an extension lead laid down in loops
      return ab(0.31, () => {
        for (let i = 0; i < 7; i++)
          S.rohr(
            Array.from({ length: 20 }, (_, j) => {
              const w = (j / 20) * 6.2832;
              return [
                0.15 + Math.cos(w) * (0.118 - 0.006 * (i % 3)) + 0.004 * Math.sin(i * 3),
                Math.sin(w) * (0.112 - 0.006 * (i % 2)) + 0.004 * Math.cos(i * 5),
                0.008 + i * 0.0125 + 0.003 * Math.sin(w * 2 + i),
              ];
            }),
            0.0072,
            0xc8601f,
            { k: 'g', seg: 5, zu: true, j: 0.08 }
          );
        S.rund([0.02, -0.03, 0.105], [0.0, 0.02, 0.1], 0.017, 0.015, 0x24211f, { k: 'g', seg: 8 });
        return 0.3;
      });
    default:
      return null;
  }
}
// b: where its things to use are (garden/garage.js: the garage's corner and the heading of its x axis – kept up when a draft moves it)
export function garageDinge({ Z0, HW, WB, col, b }) {
  const g = new THREE.Group(),
    gp = new THREE.Group(); // what belongs to the slab – it stays when a draft moves the garage or takes it down
  // V48: what is painted on its sheets – it goes with them when one looks in (garden/garage.js offen): rust and run-off hung in the air before the oiling table
  const gb = new THREE.Group();
  g.add(gb);
  gp.userData.platte = true;
  scene.add(g);
  scene.add(gp);
  const G = satz(431),
    K = satz(432),
    F = satz(433),
    FB = satz(449),
    SK = satz(438),
    SF = satz(439),
    // (v43-vor: … nor in one that is cleared out)
    da = () => (window.PHASE | 0) === 0 && !(window.GARAGE && (window.GARAGE.off || window.GARAGE.frei)),
    zb = WB.z;
  // ---- over the workbench: a board on two brackets, screwed under it by their lids: jars with screws, nails, plugs; on it the radio and odds and ends ----
  K.kasten(WB.x0 + 0.06, WB.x1 - 0.06, 0.1, 0.275, zb + 0.97, zb + 0.99, 0xa98c64, { w: 0.002 });
  for (const x of [WB.x0 + 0.22, WB.x1 - 0.22]) {
    K.stab([x, 0.106, zb + 0.86], [x, 0.106, zb + 0.97], 0.02, 0.008, 0x6d7276, { k: 'b' });
    K.stab([x, 0.11, zb + 0.87], [x, 0.255, zb + 0.968], 0.018, 0.006, 0x6d7276, { k: 'b' });
  }
  for (let i = 0; i < 9; i++)
    if (i !== 1 && i !== 7)
      K.an({ x: WB.x0 + 0.2 + i * 0.162, y: 0.2 + (i % 2) * 0.012, z: zb + 0.97 }, () => D.glas(K, i, { haengt: 1 }));
  K.an({ x: WB.x0 + 0.42, y: 0.185, z: zb + 0.99, dreh: 6 }, () => D.radio(K, 0.75));
  K.an({ x: WB.x0 + 0.86, y: 0.17, z: zb + 0.99 }, () => D.glas(K, 4));
  K.an({ x: WB.x0 + 0.95, y: 0.19, z: zb + 0.99 }, () => D.glas(K, 2));
  for (let i = 0; i < 3; i++)
    K.an({ x: WB.x0 + 1.24, y: 0.185, z: zb + 0.99 + i * 0.022 }, () =>
      K.drehe(
        [
          [0.045, 0],
          [0.056, 0.075],
          [0.061, 0.075],
          [0.061, 0.09],
          [0.053, 0.09],
          [0.047, 0.01],
          [0, 0.01],
        ],
        0xb06038,
        { seg: 14 }
      )
    );
  GACTS.push({
    key: 'radio',
    b,
    lx: WB.x0 + 0.42,
    ly: 0.3,
    z: zb + 1.0,
    r: 1.35,
    label: () => (da() ? 'Radio anmachen' : null),
    run: s => {
      s.n = (s.n || 0) + 1;
      s.think(
        [
          'Es rauscht. Dann, ganz hinten, ein Akkordeon.',
          'Der Wetterbericht. „… in den Tälern Frühnebel, später freundlich.“',
          'Nur Rauschen – die Antenne muss zum Tor zeigen.',
        ][(s.n - 1) % 3]
      );
      s.sound(rauschen);
    },
  });
  // ---- the pegboard: saws, hammers, spanners, screwdrivers, a square, chisels, each with its outline ----
  const wand2 = (x, z, fn) => K.an({ x, y: 0.1155, z }, fn);
  for (const [u, x, z, f] of [
    ['saege', WB.x0 + 0.24, zb + 0.78, 'fuchsschwanz'],
    ['hammer', WB.x0 + 0.88, zb + 0.78, 'hammer'],
    ['kluepfel', WB.x0 + 1.05, zb + 0.77, 'kluepfel'],
    ['zange', WB.x0 + 1.2, zb + 0.78, 'zange'],
    ['zange', WB.x0 + 1.32, zb + 0.78, null],
    ['winkel', WB.x0 + 1.02, zb + 0.4, 'winkel'],
  ])
    wand2(x, z, () => {
      W.umrisslinie(K, W.UMRISS[u]);
      if (f) W[f](K);
    });
  for (let i = 0; i < 7; i++) wand2(WB.x0 + 0.12 + i * 0.054, zb + 0.53, () => W.schluessel(K, 0.25 - i * 0.019));
  for (let i = 0; i < 5; i++)
    wand2(WB.x0 + 0.6 + i * 0.043, zb + 0.4, () =>
      W.schraubendreher(K, 0.21 - 0.012 * i, [0xb5402c, 0xd2a62a, 0x2f4f86, 0xb5402c, 0x3a3f45][i])
    );
  wand2(WB.x0 + 1.46, zb + 0.4, () => W.eisenleiste(K, 4, 1));
  // ---- the bench itself: a vice at its corner, the marks of forty years, an oil can, a bottle, a folding rule; under it boxes, the tool box, a bucket ----
  K.an({ y: WB.y1, z: zb + 0.0004 }, () => W.kerben(K, WB.x0, WB.x1, -0.6, 0, 26));
  G.an({ x: WB.x1 - 0.22, y: WB.y1 - 0.045, z: zb }, () => W.schraubstock(G));
  K.an({ x: WB.x0 + 0.13, y: 0.22, z: zb, dreh: 120 }, () => W.oelkanne(K));
  K.an({ x: WB.x0 + 0.27, y: 0.2, z: zb }, () => W.flasche(K, 0x3a4a2a, 0.22));
  K.an({ x: WB.x0 + 0.18, y: 0.5, z: zb, dreh: 14 }, () => W.zollstock(K));
  K.an({ x: WB.x0 + 1.22, y: 0.42, z: zb, dreh: 18 }, () => W.REGAL.handschuhe(K));
  G.an({ x: WB.x0 + 0.1, y: 0.42, z: Z0 + 0.2 }, () => W.REGAL.kasten(G, 0.42, 0.2, 0.36, 0x6d7276));
  G.an({ x: WB.x0 + 0.86, y: 0.42, z: Z0 + 0.2, dreh: -4 }, () => W.werkzeugkasten(G, 0x39604a));
  K.an({ x: WB.x1 - 0.28, y: 0.4, z: Z0 + 0.2, dreh: 40 }, () => D.eimer(K, 0.14, 0.25));
  // ---- two tool boxes on the east shelf (garden/garage.js keeps their places free) ----
  for (const [y, z, f] of [
    [1.23, 0.542, 0xa8322a],
    [1.85, 0.962, 0x34568a],
  ])
    G.an({ x: 3.655, y, z: Z0 + z, dreh: 90 }, () => W.werkzeugkasten(G, f));
  // ---- leaning at the south wall west of the bench: spade, fork, rake, hoe, broom ----
  ['spaten', 'gabel', 'harke', 'hacke'].forEach((art, i) =>
    K.an({ x: 0.7 + i * 0.112, y: 0.355, z: Z0, dreh: [3, -2, 1, -4][i] }, () =>
      W.gartengeraet(K, art, 0.235, 1.4 + 0.03 * (i % 3))
    )
  );
  // ---- the south-east corner: potting soil, two old tyres standing at the east wall ----
  for (const [x, y, z, a, f, st] of [
    [3.21, 0.36, 0, 88, 0x5a4030, 0],
    [3.22, 0.37, 0.122, 93, 0x3f6a45, 0xe6dcc2],
    [3.2, 0.35, 0.236, 86, 0x5a4030, 0],
  ])
    G.an({ x, y, z: Z0 + z, dreh: a }, () => W.sack(G, 0.47, 0.44, 0.135, f, st ? { streif: st } : {}));
  for (const [x, y] of [
    [3.51, 0.43],
    [3.705, 0.45],
  ])
    G.an({ x, y, z: Z0 + 0.306, neig: 90, dreh: 0 }, () => W.reifen(G, 0.3, 0.178));
  // ---- along the west wall: the green wheelbarrow, boards on two brackets over it ----
  G.an({ x: 0.47, y: 3.02, z: Z0, dreh: 2 }, () => D.schubkarre(G, { wanne: [0x3f6a45, 0x55805a], rohr: 0x2f3234 }));
  for (const y of [2.35, 3.45]) {
    K.stab([0.104, y, Z0 + 1.42], [0.104, y, Z0 + 1.66], 0.03, 0.006, 0x6d7276, { k: 'b', oben: [1, 0, 0] });
    K.stab([0.104, y, Z0 + 1.652], [0.36, y, Z0 + 1.652], 0.03, 0.006, 0x6d7276, { k: 'b' });
    K.stab([0.106, y, Z0 + 1.46], [0.32, y, Z0 + 1.645], 0.022, 0.005, 0x6d7276, { k: 'b' });
  }
  {
    let z = Z0 + 1.6555;
    for (const [y0, y1, x0, w, t, f] of [
      [2.12, 3.78, 0.115, 0.14, 0.024, 0xb99a70],
      [2.2, 3.7, 0.262, 0.09, 0.024, 0x9a8a70],
      [2.05, 3.62, 0.12, 0.19, 0.022, 0xc9ab7c],
      [2.3, 3.74, 0.14, 0.12, 0.028, 0x8a7a62],
    ]) {
      G.kasten(x0, x0 + w, y0, y1, z, z + t, f, { w: 0.002, j: 0.1, fest: false });
      if (x0 !== 0.115) z += t + 0.0005;
    }
    K.rund([0.29, 2.18, z + 0.02], [0.27, 3.6, z + 0.021], 0.019, 0.019, 0x9aa0a3, { k: 'b', seg: 10 });
  }
  // ---- at the east wall north of the shelf: the bow saw, the garden hose ----
  K.an({ x: 3.899, y: 3.2, z: Z0 + 1.72, dreh: 90 }, () => W.buegelsaege(K, 0.6));
  K.an({ x: 3.899, y: 3.28, z: Z0 + 1.24, dreh: 90 }, () => D.wickel(K, 0.17, 0.0115, 0x3f6a45, { n: 7 }));
  // ---- on the bench ----
  K.an({ x: WB.x0 + 1.05, y: 0.24, z: zb, dreh: 30 }, () => D.stiftdose(K));
  K.an({ x: WB.x0 + 0.72, y: 0.56, z: zb, dreh: -40 }, () => D.becher(K, 0xe9e3d2, { rand: 0x8a3b32 }));
  boden(F, 'tasse', WB.x0 + 0.86, 0.5, zb + 0.002, 0.052, 0.052, 40);
  boden(F, 'oel', WB.x0 + 1.18, 0.62, zb + 0.002, 0.09, 0.07, 100);
  // ---- on the wall right of it: last year's calendar, the ear defenders on their nail; onions in the air at the truss ----
  wand(FB, 'kalender', '+y', 3.2, 0.112, Z0 + 1.28, 0.25, 0.34);
  K.an({ x: 2.985, y: 0.1, z: Z0 + 1.72 }, () => D.gehoerschutz(K, 0xc8472e));
  K.an({ x: 0.98, y: 2.0, z: HW + 0.0 }, () => D.zwiebelzopf(K));
  K.an({ x: 1.16, y: 2.0, z: HW + 0.0, dreh: 70 }, () => D.zwiebelzopf(K));
  // ---- outside: a wooden ladder on hooks at the south wall, a row of old tiles by the west wall, a brick that holds the door ----
  const AU = satz(434); // (a set of its own, altlasten: it stays in sight when the inside of the closed garage is left out)
  AU.an({ x: 3.55, y: 0.012, z: Z0 + 1.42, dreh: 180 }, () => D.holzleiter(AU, 3.05, 10));
  AU.an({ x: 0.008, y: 0.55, z: Z0, dreh: 90 }, () => D.dachziegel(AU, 17));
  col(-0.2, 0.02, 0.5, 1.05, 0, Z0 + 0.38);
  AU.an({ x: 3.72, y: 4.102, z: Z0, dreh: 4 }, () => D.ziegel(AU));
  SK.an({ x: 4.32, y: 0.55, dreh: 20 }, () => D.eimer(SK, 0.14, 0.25));
  K.an({ x: 1.13, y: 0.36, z: Z0, dreh: 0 }, () => D.besen(K, 9.5, 1.4));
  // ---- the strip round the slab no mower reaches ----
  D.saum(
    SK,
    [
      [-0.17, 3.7],
      [-0.17, -0.2],
    ],
    { dicht: 9, tief: 0.3, hoch: 0.6, seed: 12, nessel: 0.6, wand: 0.185 }
  );
  D.saum(
    SK,
    [
      [-0.2, -0.17],
      [4.2, -0.17],
    ],
    { dicht: 8, tief: 0.26, hoch: 0.42, seed: 17, nessel: 0.35, wand: 0.185 }
  );
  D.saum(
    SK,
    [
      [4.17, -0.2],
      [4.17, 3.8],
    ],
    { dicht: 9, tief: 0.32, hoch: 0.66, seed: 23, nessel: 0.7, wand: 0.185, frei: (x, y) => y > 0.3 && y < 0.8 }
  );
  // ---- traces outside: rust creeps up from the lower edge and runs from the screws, green at the foot of the shaded sides, run-off from the eaves ----
  const lang = (s, c, a0, a1, rost, gruen) => {
    const n = 4,
      w = (a1 - a0) / n;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + 0.5) * w;
      if (rost) wand(FB, 'rostkante', s, a, c, Z0, w * 1.02, 0.3 + 0.14 * ((i * 7) % 3), { spiegel: i % 2 });
      if (gruen)
        wand(FB, 'algen', s, a, c, Z0, w * 1.04, 0.62 + 0.2 * ((i * 5) % 3), { spiegel: (i + 1) % 2, ab: 0.003 });
      wand(FB, 'grau', s, a, c, HW - 0.95, w * 1.04, 0.95, { spiegel: i % 2, ab: 0.004 });
      wand(FB, 'rostnase', s, a - w * 0.3, c, HW - 0.42 - 0.02 * i, 0.09, 0.3 + 0.07 * (i % 3), { ab: 0.005 });
      if (i % 2) wand(FB, 'rostnase', s, a + w * 0.28, c, HW - 1.22, 0.08, 0.26, { ab: 0.005 });
    }
  };
  lang('-x', 0.013, 0.05, 3.95, true, true);
  lang('+x', 3.987, 0.05, 3.95, true, true);
  lang('-y', 0.013, 0.05, 3.95, true, false);
  for (const x of [0.4, 3.6]) wand(FB, 'algen', '+y', x, 3.983, Z0, 0.62, 0.7);
  for (const [x, y] of [
    [-0.135, 2.4],
    [2.6, -0.135],
  ])
    boden(SF, 'laub', x, y, Z0 + 0.003, 0.32, 0.13, x < 0 ? 90 : 0);
  // ---- traces inside: oil where the mower stands and under the bench's machine, tracks from the door, leaves the wind brought, webs in the corners ----
  boden(F, 'oel', 2.08, 2.62, Z0 + 0.003, 0.34, 0.3, 20);
  boden(F, 'oel', 1.35, 3.05, Z0 + 0.003, 0.17, 0.15, 200);
  for (const x of [1.72, 2.28])
    for (let i = 0; i < 3; i++) boden(F, 'reifen', x + 0.02 * i, 4.0 - i * 0.62, Z0 + 0.0025, 0.03, 0.31, 1 + i);
  boden(F, 'laub', 3.35, 3.6, Z0 + 0.003, 0.3, 0.24, 30);
  boden(F, 'laub', 0.62, 3.72, Z0 + 0.003, 0.32, 0.17, 170);
  boden(F, 'erde', 2.0, 3.95, Z0 + 0.002, 1.0, 0.34, 0);
  boden(F, 'saegemehl', 2.62, 0.95, Z0 + 0.003, 0.3, 0.22, 10);
  for (const y of [1.0, 2.95]) wand(FB, 'grau', '+x', y, 0.103, HW - 0.9, 1.9, 0.9);
  for (const [p, a, c] of [
    [
      [0.12, 0.12, HW + 0.05],
      [0.42, 0.02, 0.05],
      [0.02, 0.05, -0.42],
    ],
    [
      [3.88, 0.12, HW + 0.05],
      [-0.4, 0.02, 0.05],
      [-0.02, 0.05, -0.36],
    ],
    [
      [2.0, 2.0, HW + 0.34],
      [-0.3, 0, -0.04],
      [0, 0, -0.29],
    ],
    [
      [0.12, 3.86, HW + 0.04],
      [0.34, -0.02, 0.04],
      [0.02, -0.03, -0.34],
    ],
  ])
    netz(FB, p, a, c);
  wohnlich({ g, gb, G, K, b, da, Z0, HW, WB, col });
  fertig(g, REGALE, { name: 'garage:regale', fern: 0.24, drin: 'garage' });
  fertig(g, G, { name: 'garage:gross', fern: 0.35, drin: 'garage' });
  fertig(g, AU, { name: 'garage:aussen', fern: 0.5 });
  fertig(g, K, { name: 'garage:klein', fern: 0.11, schatten: true, drin: 'garage' });
  fertig(g, F, { name: 'garage:spuren', fern: 0.3 });
  fertig(gb, FB, { name: 'garage:spuren', fern: 0.3 });
  fertig(gp, SK, { name: 'garage:platte', fern: 0.11, schatten: true });
  fertig(gp, SF, { name: 'garage:platte', fern: 0.3 });
  return gb;
}
// 23.12.2026 – Falko: everybody begins with today's garden, so this garage is a room like the others: hooks by the door, tools on the free walls, things of
// the winter overhead, apples in their crates, a lantern, a place to sit in the open door. Nothing stands where the mower goes in and out (x 1.6 … 2.4)
function wohnlich({ g, gb, G, K, b, da, Z0, HW, WB, col }) {
  const west = (y, z, fn, S = K) => S.an({ x: 0.101, y, z: Z0 + z, dreh: -90 }, fn),
    nord = (x, z, fn, S = K) => S.an({ x, y: 3.899, z: Z0 + z, dreh: 180 }, fn);
  // ---- the west wall over the wheelbarrow, under the boards ----
  west(2.62, 1.3, () => A.erdsieb(G), G);
  west(3.06, 1.33, () => {
    K.rohr(
      [
        [0, -0.004, 0.012],
        [0, 0.05, 0.006],
        [0, 0.128, 0.004],
        [0, 0.148, 0.008],
        [0, 0.156, 0.022],
      ],
      0.0042,
      0x4a4540,
      { k: 'b', seg: 7 }
    );
  });
  G.an({ x: 0.101, y: 3.06, z: Z0 + 1.33, dreh: -90 }, () =>
    G.an({ x: -0.01, y: 0.128, z: 0.0085 + 0.0075 - 0.3835, dreh: 180 }, () => A.giesskanne(G))
  );
  west(3.5, 1.29, () => A.astschere(K));
  west(3.74, 1.2, () => D.wickel(K, 0.095, 0.0065, 0xb59a68, { n: 8 }));
  // ---- by the door: the thermometer and the keys left, the work jacket and gloves right ----
  nord(0.3, 1.64, () => A.thermometer(K));
  nord(0.3, 1.28, () => A.schluesselbrett(K));
  nord(3.6, 1.7, () => {
    const H = T.hakenleiste(K, 0.5, 2, 0x8a7a62);
    G.an({ x: 3.6, y: 3.899, z: Z0 + 1.7, dreh: 180 }, () =>
      G.an({ x: H[1][0], y: H[1][1], z: H[1][2] }, () => T.jacke(G, 'arbeit'))
    );
    K.an({ x: H[0][0], y: H[0][1] - 0.02, z: H[0][2] }, () => D.handschuhe(K, 0xa98a5a));
  });
  // ---- overhead: bean poles and the old skis lie on the south wall and on the truss, herbs dry beside the onions ----
  const auf = (x, fn) => G.an({ x, y: 0.062, z: HW, kipp: 1.19 }, fn);
  auf(0.85, () => A.stangen(G, 2.32));
  auf(3.12, () => A.skier(G));
  K.an({ x: 0.74, y: 2.0, z: HW }, () => T.kraeuterbund(K, 'salbei'));
  K.an({ x: 1.33, y: 2.0, z: HW, dreh: 40 }, () => T.kraeuterbund(K, 'lavendel', 0.3));
  // ---- the dead corner before the sacks: potatoes below, apples on top ----
  G.an({ x: 3.155, y: 1.0, z: Z0, dreh: 2 }, () => A.obststiege(G, 'kartoffel'));
  G.an({ x: 3.15, y: 1.003, z: Z0 + 0.192, dreh: -3 }, () => A.obststiege(G, 'apfel'));
  col(2.9, 3.42, 0.8, 1.18, Z0, Z0 + 0.4);
  // ---- at the bench: a rubber mat to stand on, the mower's spark plug on a rag of newspaper ----
  K.an({ z: Z0 }, () => A.gummimatte(K, 1.45, 2.62, 0.8, 1.32));
  K.an({ x: WB.x0 + 0.52, y: 0.42, z: WB.z, dreh: -8 }, () => A.zeitung(K));
  K.an({ x: WB.x0 + 0.47, y: 0.39, z: WB.z + 0.0092, dreh: 12 }, () => A.reparatur(K));
  // ---- a place in the door: the stool, a crate for a table, coffee, the paper ----
  G.an({ x: 1.27, y: 3.3, z: Z0 }, () => A.hocker(G));
  col(1.13, 1.41, 3.16, 3.44, Z0, Z0 + 0.44);
  G.an({ x: 0.99, y: 3.62, z: Z0 + 0.27, dreh: 6, kipp: 180 }, () => D.kiste(G, 0.36, 0.27, 0.27, 0xa88f6a));
  col(0.82, 1.17, 3.49, 3.76, Z0, Z0 + 0.27);
  K.an({ x: 0.98, y: 3.62, z: Z0 + 0.2705, dreh: 14 }, () => A.zeitung(K));
  K.an({ x: 1.05, y: 3.57, z: Z0 + 0.2797, dreh: 200 }, () => D.becher(K, 0x3f6a86, { rand: 0xe9e4d6 }));
  K.an({ x: 1.22, y: 3.7, z: Z0 }, () => W.thermos(K, 0x8a3b32));
  const offen = () => Math.max(0, ...((window.GARAGE && window.GARAGE.GAR.alt.leaves) || []).map(L => L.k));
  GSEATS.push({
    key: 'garage-hocker',
    b,
    lx: 1.27,
    ly: 3.3,
    eye: Z0 + 0.45 + 0.72,
    yaw: -78,
    pitch: -3,
    kind: 'sit',
    label: () => (da() && offen() > 0.5 ? 'In die offene Tür setzen' : null),
    at: [1.35, 3.0],
    r: 1.0,
  });
  // ---- the lantern on its hook at the truss: lit by itself when somebody comes in the evening (the garden's one light goes to it) ----
  K.rohr(
    [
      [3.24, 2.0, HW + 0.012],
      [3.24, 1.974, HW + 0.03],
      [3.24, 1.97, HW - 0.004],
      [3.24, 1.985, HW - 0.032],
      [3.24, 2.0, HW - 0.042],
      [3.24, 2.012, HW - 0.032],
    ],
    0.0032,
    0x4a4540,
    { k: 'b', seg: 6 }
  );
  K.an({ x: 3.24, y: 2.0, z: HW - 0.042 - 0.331, dreh: 90 }, () => T.sturmlaterne(K, 0x7a3228, { haengt: 1 }));
  const KEY = 'garage-laterne',
    innen = (x, y) => da() && !!window.GARAGE && window.GARAGE.inside(x, y),
    zl = HW - 0.27;
  GLAMPS.push({
    key: KEY,
    b,
    lx: 3.24,
    ly: 2.0,
    z: zl,
    mat: null,
    glow: 0,
    dist: 5.2,
    inten: 3.6,
    color: 0xffb468,
    sw: [3.24, 2.0, Z0 + 1.4],
    label: 'Laterne',
    room: innen,
    swRoom: (x, y) => dunkel() > 0.2 && innen(x, y),
    r: 1.3,
  });
  // what falls out through the open door onto the meadow
  const L = lichtfeld(g, [3.24, 2.0, zl], [['x', 0.78, 3.22, 4.0, Z0 + 0.02, HW, 1]]);
  let an = false,
    t = 1;
  KERN.tick(dt => {
    t += dt;
    if (t < 0.4) return;
    t = 0;
    const Q = window.GARTEN,
      P = window.GAME && window.GAME.P;
    if (!Q) return;
    // (that light casts no shadows: through the shut leaves it would shine onto the lawn – so only for who is inside, or looks in from the north)
    const d = da() ? dunkel() : 0,
      [px, py] = P && window.GARAGE ? window.GARAGE.GAR.alt.toL(P.x, P.y) : [0, -99],
      nah =
        !!P && P.mode === 'walk' && (innen(P.x, P.y) || (offen() > 0.4 && py > 3.5 && py < 16 && Math.abs(px - 2) < 9));
    if ((d > 0.4 && nah) !== an) {
      an = !an;
      Q.set(KEY, an, true);
    }
    L(Q.isOn(KEY) ? d * offen() : 0);
  }, 'garden/details_haus2:garage');
  // ---- the sky through the nail holes: along the purlins where the screws let go, a few in the walls ----
  const N = satz(437),
    zu = x => HW + 0.08 + (0.4 * ((x < 2 ? x : 4 - x) + 0.12)) / 2.12 - 0.016;
  for (let i = 0; i < 26; i++) {
    const x = [0.55, 1.05, 1.55, 2.45, 2.95, 3.45][i % 6] + N.z(0.024, 0.034) * (i % 2 ? 1 : -1),
      y = 0.3 + N.r() * 3.4,
      r = N.z(0.0016, 0.0036);
    N.rund([x, y, zu(x) - 0.0015], [x, y, zu(x) - 0.0005], r, r, 0xffffff, { k: 'l', seg: 7 });
  }
  for (let i = 0; i < 9; i++) {
    const y = 0.35 + N.r() * 3.2,
      z = Z0 + 0.5 + N.r() * 1.5,
      r = N.z(0.0014, 0.003),
      s = i % 3 === 0;
    N.rund(s ? [3.8995, y, z] : [0.1005, y, z], s ? [3.8985, y, z] : [0.1015, y, z], r, r, 0xffffff, {
      k: 'l',
      seg: 7,
    });
  }
  fertig(gb, N, { name: 'garage:loecher', fern: 0.06, schatten: false, mat: { l: DM.n } });
}
// ======================= the workshop of today: the open lean-to (construction phase 0) =======================
// the workshop's coordinates as built (garden/workshop.js): the lean-to x LX0 … LX1, its annex to EX1, the back wall's inner face at LYB, the front posts at LYF.
// The benches keep the places free where the workshop's game lays its tools and pieces (werk/werk.js `today`)
export function werkstattDinge({ LX0, LX1, EX1, LYB, LYF }) {
  const g = new THREE.Group();
  scene.add(g);
  const G = satz(441),
    K = satz(442),
    F = satz(443),
    da = () => (window.PHASE | 0) === 0,
    zp = 0.82, // the plywood bench
    za = 0.86, // the annex' bench and the white one
    bo = 0.013; // the pavers
  // ---- the tool board over the plywood bench: each tool on its nails, its outline painted round it. One outline is empty – the mallet lies on the bench ----
  const wand1 = (x, z, fn) => K.an({ x, y: LYB + 0.0205, z }, fn);
  for (const [u, x, z, f] of [
    ['saege', -5.28, 1.72, 'fuchsschwanz'],
    ['winkel', -4.68, 1.74, 'winkel'],
    ['hammer', -4.35, 1.72, 'hammer'],
    ['kluepfel', -4.185, 1.7, null],
    ['zange', -4.05, 1.72, 'zange'],
  ])
    wand1(x, z, () => {
      W.umrisslinie(K, W.UMRISS[u]);
      if (f) W[f](K);
    });
  wand1(-3.92, 1.74, () => W.wasserwaage(K, 0.62));
  wand1(-5.2, 1.155, () => W.eisenleiste(K, 6, 3));
  for (let i = 0; i < 4; i++) wand1(-4.95 + i * 0.05, 1.26, () => W.schluessel(K, 0.2 - i * 0.018));
  for (let i = 0; i < 3; i++)
    wand1(-4.62 + i * 0.045, 1.2, () => W.schraubendreher(K, 0.19 - i * 0.02, [0xb5402c, 0xd2a62a, 0x2f4f86][i]));
  // ---- the clamps: over a batten at the end wall, at the board over the white bench, two on the post in front ----
  G.an({ x: LX0 + 0.001, y: -39.6, z: 1.72, dreh: -90 }, () => W.zwingenleiste(G, 0.85, 5, { l: 0.46 }));
  G.an({ x: -2.25, y: LYB + 0.0205, z: 1.392 }, () =>
    W.zwingenleiste(G, 1.32, 6, { l: 0.35, f: [0x9d2a20, 0x9d2a20, 0x2f3a44] })
  );
  for (const [y, l, q] of [
    [-0.045, 0.52, 0.3],
    [0.012, 0.44, 0.2],
  ])
    G.an({ x: (LX0 + LX1) / 2 - 0.0505, y: LYF + y, z: 1.6, dreh: 90 }, () => W.zwinge(G, l, q));
  // ---- the bench as work leaves it: cuts, kerfs at the edge, drops of glue; the bench hook with a piece of walnut, the fine saw, plane, mallet, chisel, gauge ----
  K.an({ y: LYB + 0.66, z: zp + 0.0004 }, () => W.kerben(K, -4.93, -3.78, -0.6, 0, 30));
  K.an({ y: LYB + 0.63, z: za + 0.0004 }, () => W.kerben(K, -2.98, -1.52, -0.57, 0, 22));
  K.an({ x: -3.925, y: LYB + 0.66, z: zp }, () => W.bankhaken(K));
  K.an({ x: -4.33, y: -39.93, z: zp, dreh: 9 }, () => W.feinsaege(K));
  K.an({ x: -5.31, y: -40.27, z: zp, dreh: -64 }, () => W.hobel(K));
  K.an({ x: -5.27, y: -40.2, z: zp }, () => D.hobelspaene(K, 15, 0.17));
  K.an({ x: -5.36, y: -39.93, z: zp, dreh: 34 }, () => W.kluepfel(K, { liegt: 1 }));
  K.an({ x: -5.08, y: -39.92, z: zp + 0.0147, dreh: 12, neig: 90 }, () => W.stecheisen(K, 0.018, 0xd2a62a));
  K.an({ x: -5.05, y: -40.4, z: zp, dreh: 22 }, () => W.streichmass(K));
  // ---- under it the offcuts, sorted by their wood; the lamp clamped to the shelf over the white bench, oil on the cabinet ----
  G.an({ x: -5.07, y: LYB + 0.345, z: 0.22 }, () => W.restefach(G, 0.84, 0.42, 0.38));
  K.an({ x: -2.63, y: LYB + 0.288, z: 1.53 }, () => W.klemmlampe(K));
  K.an({ x: -1.37, y: LYB + 0.43, z: 1.08 }, () => W.flasche(K));
  K.an({ x: -0.99, y: LYB + 0.47, z: 1.08, dreh: 200 }, () => W.oelkanne(K));
  // the black cabinet of drawers: grips and label frames
  for (let i = 0; i < 6; i++) {
    const z = za + 0.045 + i * 0.12;
    K.rohr(
      [
        [0.76, LYB + 0.505, z],
        [0.765, LYB + 0.525, z],
        [0.835, LYB + 0.525, z],
        [0.84, LYB + 0.505, z],
      ],
      0.004,
      0x9aa0a3,
      { k: 'b', seg: 6 }
    );
    K.kasten(0.765, 0.835, LYB + 0.501, LYB + 0.5035, z + 0.02, z + 0.046, 0x8f9598, { k: 'b', fest: false });
    K.kasten(0.77, 0.83, LYB + 0.5035, LYB + 0.5042, z + 0.024, z + 0.042, 0xe6dcc2, { fest: false });
  }
  // ---- on the table outside: strips for the next boards, supper on one of the last ones, coffee; the cable drum before it ----
  G.an({ x: -6.42, y: -39.17, z: 0.87, dreh: 3 }, () => W.kanteln(G, 0.6));
  K.an({ x: -6.28, y: -38.85, z: 0.87, dreh: 172 }, () => D.brotzeit(K));
  K.an({ x: -6.0, y: -39.08, z: 0.87, dreh: 250 }, () => W.thermos(K));
  K.an({ x: -6.62, y: -38.33, dreh: 24 }, () => W.kabeltrommel(K));
  // ---- the west end of the plywood bench: a board glued up yesterday, drying in its clamps ----
  K.an({ x: LX0 + 0.34, y: -39.27, z: zp, dreh: 3 }, () => D.leimling(K));
  boden(F, 'skizze', LX0 + 0.5, -39.72, zp + 0.002, 0.12, 0.09, 100);
  // ---- the annex' bench: a nesting box in the making, coffee, pencils, jars; the calendar and the ear defenders on the wall ----
  K.an({ x: 0.04, y: -40.16, z: za, dreh: -3 }, () => D.nistkasten(K));
  K.an({ x: -0.44, y: -39.99, z: za, dreh: 200 }, () => D.becher(K, 0x3f6a86, { rand: 0xe9e4d6 }));
  boden(F, 'tasse', -0.3, -39.94, za + 0.002, 0.052, 0.052, 10);
  K.an({ x: -0.33, y: -40.36, z: za }, () => D.stiftdose(K));
  for (let i = 0; i < 4; i++) K.an({ x: -0.72 + i * 0.082, y: -40.42, z: za }, () => D.glas(K, i + 1));
  wand(F, 'kalender', '+y', 0.36, LYB + 0.008, 1.14, 0.23, 0.31);
  // the gear on its board: ear defenders, glasses, masks, gloves, each on its own hook (documented: docs/features/werkstatt.md)
  K.an({ x: -3.52, y: LYB + 0.02, z: 1.64 }, () => D.gehoerschutz(K));
  K.an({ x: -3.29, y: LYB + 0.02, z: 1.63 }, () => D.schutzbrille(K));
  K.an({ x: -3.53, y: LYB + 0.02, z: 1.39 }, () => D.masken(K));
  K.an({ x: -3.28, y: LYB + 0.02, z: 1.38 }, () => D.handschuhe(K));
  // used sanding discs on their nails over the annex' bench, by grit
  [
    [-0.63, 1.44, 0x8a4a3a],
    [-0.45, 1.46, 0x3f7a5a],
    [-0.27, 1.43, 0x3b5f86],
    [-0.54, 1.25, 0x3f7a5a],
    [-0.36, 1.27, 0x8a4a3a],
  ].forEach(([x, z, f], i) => K.an({ x, y: LYB + 0.001, z }, () => D.schleifscheiben(K, f, 2 + (i % 3))));
  // the clock's face: grey-green, 10:24
  K.kasten(0.0, 0.2, LYB + 0.04, LYB + 0.0415, 1.562, 1.638, 0x9fae97, { k: 'g', j: 0 });
  K.an({ x: 0.1, y: LYB + 0.0416, z: 1.6 }, () => D.ziffern(K, '10:24', 0.044));
  // supper from the last evening's work on the annex' bench; finished boards at the end of the shelf over the white bench
  K.an({ x: -1.77, y: LYB + 0.16, z: 1.53, dreh: 4 }, () => D.stirnholz(K, 0.34, 0.24, 0.036, 'schach'));
  K.an({ x: -1.75, y: LYB + 0.155, z: 1.566, dreh: -3 }, () => D.stirnholz(K, 0.3, 0.22, 0.034, 'ziegel'));
  K.an({ x: -2.64, y: LYB + 0.1, z: za, dreh: 50 }, () => D.stiftdose(K));
  // ---- on the floor: shavings under the benches, a heap swept together and the broom that did it, the box of offcuts ----
  K.an({ x: -2.35, y: -39.72, z: bo }, () => D.hobelspaene(K, 46, 0.62));
  K.an({ x: LX0 + 0.55, y: -39.0, z: bo }, () => D.hobelspaene(K, 34, 0.5));
  K.an({ x: -2.3, y: -40.1, z: 0.2 }, () => D.hobelspaene(K, 12, 0.24));
  K.an({ x: 0.04, y: -38.2, z: bo }, () => D.haufen(K, 0.22, 0.1));
  K.an({ x: -0.262, y: LYF, z: bo, dreh: -90 }, () => D.besen(K, 13.8));
  G.an({ x: -3.38, y: LYB + 0.21, z: bo, dreh: 2 }, () => D.restekiste(G));
  K.an({ x: (LX0 + LX1) / 2 + 0.05, y: LYF, z: 1.74, dreh: -90 }, () =>
    D.wickel(K, 0.13, 0.0075, 0xc8601f, { stecker: 1 })
  );
  // (v25-werkstatt: a draft may have moved the bench it stands on)
  const nistOrt = () => {
    const q = window.WORKS && window.WORKS.ort ? window.WORKS.ort(0.04, -39.7, 'bank-anbau') : { x: 0.04, y: -39.7 };
    return BUILD.werkstatt ? BUILD.werkstatt.tf(q.x, q.y) : [q.x, q.y];
  };
  GACTS.push({
    key: 'nistkasten',
    b: { c: [0, 0], az: 90, tf: 1 },
    get lx() {
      return nistOrt()[0];
    },
    get ly() {
      return nistOrt()[1];
    },
    z: 1.0,
    r: 1.1,
    label: () => (da() && !window.WORKS?.stk?.get('bank-anbau')?.weg ? 'Nistkasten ansehen' : null),
    run: s =>
      s.think(
        'Einflugloch 32 Millimeter – für Kohlmeisen. Bis Ende Februar muss er hängen, zwei bis drei Meter hoch, nach Südosten, ohne Anflugstange: die hilft nur der Katze.'
      ),
  });
  // ---- the yard: the barrow with leaves, the offcuts on a pallet under their sagging sheet ----
  G.an({ x: -7.25, y: -36.95, dreh: 6 }, () => D.schubkarre(G, { voll: 'laub' }));
  G.an({ x: -9.4, y: -40.2 }, () => D.palette(G, 1.4, 1.3));
  G.an({ x: -9.3, y: -40.1, z: 0.122 }, () => D.reststapel(G, 1.2, 1.1, 5));
  D.sonnensegel(G, [
    [-9.5, -40.35, 0.76],
    [-7.9, -40.35, 1.06],
    [-7.9, -38.75, 1.06],
    [-9.5, -38.75, 0.76],
  ]);
  // ---- where no mower gets: nettles as high as the bench behind the back wall towards Ronald, round the pallet, the sacks ----
  D.saum(
    K,
    [
      [LX0 - 0.2, LYB - 0.09],
      [EX1 + 0.1, LYB - 0.09],
    ],
    { dicht: 13, tief: 0.55, hoch: 0.85, seed: 31, nessel: 0.85, wand: 0.045 }
  );
  D.saum(
    K,
    [
      [-9.62, -38.7],
      [-9.62, -40.4],
    ],
    { dicht: 9, tief: 0.3, hoch: 0.5, seed: 37 }
  );
  D.saum(
    K,
    [
      [EX1 + 0.12, LYB + 0.1],
      [EX1 + 0.12, -39.2],
    ],
    { dicht: 8, tief: 0.2, hoch: 0.5, seed: 41 }
  );
  // ---- traces: splashes and green on the plywood, water stains from the eaves, sawdust on everything, leaves in the corners, webs ----
  for (let i = 0; i < 7; i++) {
    const a = LX0 + 0.5 + i * 1.0;
    wand(F, 'spritz', '-y', a, LYB - 0.032, 0.05, 1.05, 0.34 + 0.12 * (i % 2), { spiegel: i % 2 });
    wand(F, 'algen', '-y', a, LYB - 0.0325, 0.05, 1.05, 0.6 + 0.22 * ((i * 3) % 4) * 0.5, {
      spiegel: (i + 1) % 2,
      ab: 0.003,
    });
    if (i % 2 === 0) wand(F, 'grau', '-y', a, LYB - 0.0325, 0.95, 1.05, 0.9, { ab: 0.004 });
  }
  for (const y of [-40.0, -39.2]) {
    wand(F, 'algen', '-x', y, LX0 - 0.032, 0.05, 0.9, 0.7, { spiegel: y < -39.5 });
    wand(F, 'grau', '-x', y, LX0 - 0.032, 0.9, 0.9, 0.95, { ab: 0.004 });
  }
  for (const x of [LX0 + 0.06, (LX0 + LX1) / 2, LX1 - 0.06, EX1 - 0.05])
    wand(F, 'spritz', '+y', x, LYF + 0.0515, 0.02, 0.1, 0.34);
  boden(F, 'saegemehl', -4.1, -39.3, bo + 0.001, 0.62, 0.42, 10);
  boden(F, 'saegemehl', 0.05, -38.25, bo + 0.001, 0.42, 0.34, 80);
  boden(F, 'saegemehl', -4.95, -39.1, bo + 0.0012, 0.34, 0.5, 200);
  boden(F, 'saegemehl', LX0 + 0.36, -39.62, zp + 0.0015, 0.22, 0.16, 60);
  boden(F, 'saegemehl', 0.42, -40.05, za + 0.0015, 0.16, 0.14, 120);
  // … and the fine dust that settles where nobody wipes: on the shelf, on both cabinets
  boden(F, 'saegemehl', -2.3, LYB + 0.15, 1.5312, 0.34, 0.12, 3);
  boden(F, 'saegemehl', 0.8, LYB + 0.27, za + 0.7012, 0.2, 0.2, 90);
  boden(F, 'saegemehl', -1.175, LYB + 0.32, 1.0812, 0.26, 0.24, 180);
  boden(F, 'laub', EX1 - 0.4, LYF + 0.02, bo + 0.001, 0.36, 0.18, 10);
  boden(F, 'laub', LX0 + 0.25, LYF - 0.1, bo + 0.001, 0.3, 0.3, 100);
  boden(F, 'oel', -3.25, -38.5, bo + 0.001, 0.2, 0.18, 40);
  boden(F, 'erde', (LX0 + EX1) / 2, LYF + 0.35, 0.004, 3.6, 0.5, 0);
  for (const [p, a, c] of [
    [
      [LX0 + 0.12, LYB + 0.06, 1.86],
      [0.4, 0, 0],
      [0, 0.02, -0.38],
    ],
    [
      [-3.04, LYB + 0.06, 1.86],
      [0.3, 0, 0],
      [0, 0.02, -0.3],
    ],
    [
      [LX1 - 0.12, LYF - 0.02, 2.2],
      [-0.34, 0, 0],
      [0, 0, -0.32],
    ],
    [
      [EX1 - 0.1, LYB + 0.06, 1.72],
      [-0.3, 0, 0],
      [0, 0.02, -0.28],
    ],
  ])
    netz(F, p, a, c);
  fertig(g, G, { name: 'werkstatt:gross', fern: 0.42 });
  fertig(g, K, { name: 'werkstatt:klein', fern: 0.11 });
  fertig(g, F, { name: 'werkstatt:spuren', fern: 0.3 });
}
// what holds the clear foil over the sander's tarpaulin (garden/workshop.js: the cover's own set): three plain tiles and a brick, its top at z
export function abdeckung(S, x0, x1, y0, y1, z) {
  const a = x0 - 0.22,
    b = x1 + 0.22,
    c = y0 - 0.04,
    d = y1 + 0.08;
  S.tuch(
    20,
    12,
    (u, v) => {
      const r = Math.max(Math.abs(2 * u - 1), Math.abs(2 * v - 1));
      return [
        a + (b - a) * u,
        c + (d - c) * v,
        z + 0.004 + 0.006 * r * r * (1 + Math.sin(u * 19 + v * 13)) - (r > 0.97 ? 0.004 : 0),
      ];
    },
    0xffffff,
    { k: 'k', beide: false }
  );
  for (const [x, y, q] of [
    [x0 + 0.1, y0 + 0.2, 17],
    [(x0 + x1) / 2 + 0.07, y1 - 0.17, -12],
    [x1 - 0.04, y0 + 0.24, 6],
  ])
    S.an({ x, y, z: z + 0.007, dreh: q }, () =>
      W.biber(S, [0x9a4f38, 0x86452f, 0xa8604a][Math.round(Math.abs(q)) % 3])
    );
  S.an({ x: x0 + 0.37, y: y0 + 0.02, z: z + 0.007, dreh: 5 }, () => D.ziegel(S));
}
// the radio between two stations: a breath of noise and four notes of an accordion far away (made here)
function rauschen(A) {
  const q = A && A.ready && A.ready() && A.raw();
  if (!q) return;
  const c = q.ctx,
    t = c.currentTime + 0.03,
    L = c.createBuffer(1, c.sampleRate, c.sampleRate),
    d = L.getChannelData(0),
    n = c.createBufferSource(),
    f = c.createBiquadFilter(),
    a = c.createGain();
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  n.buffer = L;
  n.loop = true;
  f.type = 'bandpass';
  f.frequency.setValueAtTime(900, t);
  f.frequency.linearRampToValueAtTime(2400, t + 1.2);
  f.frequency.linearRampToValueAtTime(1500, t + 4.5);
  f.Q.value = 0.8;
  a.gain.setValueAtTime(0.0001, t);
  a.gain.linearRampToValueAtTime(0.06, t + 0.15);
  a.gain.linearRampToValueAtTime(0.018, t + 1.4);
  a.gain.linearRampToValueAtTime(0.0001, t + 5);
  n.connect(f);
  f.connect(a);
  a.connect(q.sfx);
  n.start(t);
  n.stop(t + 5.1);
  [392, 440, 494, 587, 494, 440, 392].forEach((h, i) => {
    const s = t + 1.3 + i * 0.44;
    for (const v of [1, 1.004]) {
      const o = c.createOscillator(),
        k = c.createGain(),
        l = c.createBiquadFilter();
      o.type = 'square';
      o.frequency.value = h * v;
      l.type = 'bandpass';
      l.frequency.value = 1100;
      l.Q.value = 0.9;
      k.gain.setValueAtTime(0.0001, s);
      k.gain.linearRampToValueAtTime(0.022, s + 0.06);
      k.gain.linearRampToValueAtTime(0.0001, s + 0.46);
      o.connect(l);
      l.connect(k);
      k.connect(q.sfx);
      o.start(s);
      o.stop(s + 0.5);
    }
  });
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
