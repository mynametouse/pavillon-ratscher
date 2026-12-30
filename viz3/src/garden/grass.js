// ---------------- 3D lawn: instanced grass clumps + a few meadow flowers near the pavilion ----------------
import * as THREE from 'three';
import { BASE, HQ0, OFFLINE, QS, rnd, rr, scene, V } from '../core/head.js';
import { ANISO, cellsOf, GLL, instanceVariants, markDirty, MODELS, patchSV, vegReady } from '../core/assets.js';
import { bldRects, inRect, rectCorners } from '../core/geo.js';
import { LAGE } from '../core/gartenrahmen.js';
import { STREAM } from './stream_geo.js';
import { GEO_REAL, gmask, S0, toPxF } from './env.js';
import { HEUTEFIX } from './heute_frueh.js';
import { inLocal, worldOf } from './site_base.js';
// feat/bewuchs: the vegetation template (viz3/src/bewuchs/) draws the lawn and its flowers – the clumps and the three meadow flowers are not
// built (their random slots still are, so the garden's random sequence stays); the mowing grid, the tint and GRASS.* stay the interface
// (GRASS.footRects and GRASS.onFoot tell the template where buildings and worn patches are); ?nobewuchs: the old lawn
const BW = GEO_REAL && !QS.has('nobewuchs');
export function inPoly(x, y, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
// feat/garage: GRASS.cut/grow/cutSave/cutLoad/cutArea – mowing (below, after the foot-print hiding they share their instance data with)
export const GRASS = { meshes: [] };
// lage: the pavilion's square lies turned in the world (?lage=echt; core/gartenrahmen.js)
const amPavillon = (x, y) => {
  const [u, v] = LAGE.zurueck(x, y);
  return u > -1.0 && u < 6.8 && v > -1.0 && v < 5.0;
};
// grass, flowers and small plants inside the footprint of a building are hidden; when a building is moved in the plan view they are hidden where it
// stands now and shown again where it stood (there, extra grass grown with its own random numbers fills the lawn, so the garden's random look stays)
const FOOTHIDE = { list: [] };
function footHideReg(im, kind = 'plant') {
  if (!im || !im.isInstancedMesh) return;
  const a = im.instanceMatrix.array,
    n = im.userData.n0 ?? im.count,
    pos = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    pos[i * 2] = a[i * 16 + 12];
    pos[i * 2 + 1] = -a[i * 16 + 14];
  }
  const e = { im, orig: a.slice(), pos, hid: new Uint8Array(n), kind };
  FOOTHIDE.list.push(e);
  mowReg(e, FOOTHIDE.list.length - 1);
  footHideOne(e, footRects());
}
// feat/garage: worn patches where nothing grows, switched by their owner (GRASS.bare(id, rect | null), rect { c, az, hx, hy } as above)
const BARE = new Map();
// natur-wege: a rect may carry P, an outline [[x, y] …] in site metres (free forms, gbau/gb_form.js): then only what lies inside it counts
// (PP: several such outlines)
const imFleck = (r, x, y, m = 0) =>
  r.PP ? r.PP.some(P => inPoly(x, y, P)) : r.P ? inPoly(x, y, r.P) : inRect(r, x, y, m);
// natur-boden: does the garage of the later phases stand (BUILD.garage)? In the garden of today it does not, unless a draft put it there – its
// place in the meadow was a bare rectangle nobody could explain
const garageDa = () => (window.PHASE | 0) > 0 || !!(window.GARAGE && window.GARAGE.stand === 'neu');
// natur-boden: what lies in the middle – today the slab with the old garage (4 × 4 m), later the pavilion in its bed of gravel
const platz = () => LAGE.kasten((window.PHASE | 0) > 0 ? [-1.0, 6.8, -1.0, 5.0] : [0, 4, 0, 4]);
const amPavillonrand = LAGE.kasten([-2.2, 8.2, -2.2, 6.2]);
function footRects() {
  const R = [];
  for (const r of BARE.values()) {
    const c = rectCorners(r),
      xs = c.map(q => q[0]),
      ys = c.map(q => q[1]);
    R.push({
      r,
      x0: Math.min(...xs) - 0.2,
      x1: Math.max(...xs) + 0.2,
      y0: Math.min(...ys) - 0.2,
      y1: Math.max(...ys) + 0.2,
    });
  }
  for (const [k, B] of Object.entries(window.BUILD || {}))
    for (const r of B.weg || (k === 'garage' && !garageDa()) ? [] : bldRects(B)) {
      // garten-bestand: a building taken away in the draft (gbau/gb_bestand.js) leaves its grass
      const c = rectCorners(r),
        xs = c.map(q => q[0]),
        ys = c.map(q => q[1]);
      R.push({
        r,
        pad: k === 'carport' ? -0.55 : -0.1, // natur-boden: the outline has a hand's breadth of air round the wall – the grass grows up to it
        x0: Math.min(...xs) - 0.2,
        x1: Math.max(...xs) + 0.2,
        y0: Math.min(...ys) - 0.2,
        y1: Math.max(...ys) + 0.2,
      });
    }
  return R;
}
function footHideOne(e, R) {
  const a = e.im.instanceMatrix.array,
    o = e.orig,
    n = e.pos.length / 2; // all instances (VEG thins the lawn with distance: im.count is what is drawn)
  let ch = false;
  for (let i = 0; i < n; i++) {
    const x = e.pos[i * 2],
      y = e.pos[i * 2 + 1];
    let h = e.kind === 'plant' && !((window.PHASE | 0) > 0) && inRect(amPavillonrand, x, y) ? 1 : 0; // natur-boden: the tufts and ferns along the pavilion's edge stood in a row in the open lawn
    if (GRASS.zertreten && GRASS.zertreten(x, y)) h = 1; // natur-pfade: nothing tall stands on a trodden path (gg/gg_pfade.js)
    if (!h)
      for (const q of R)
        if (x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1 && imFleck(q.r, x, y, 0.12)) {
          h = 1;
          break;
        }
    if (h === e.hid[i]) continue;
    e.hid[i] = h;
    ch = true;
    const b = i * 16;
    for (let k = 0; k < 16; k++) a[b + k] = o[b + k];
    if (h) for (const k of [0, 1, 2, 4, 5, 6, 8, 9, 10]) a[b + k] = 0;
    else if (e.f && e.f[i] !== 1) for (const k of [4, 5, 6]) a[b + k] = o[b + k] * e.f[i]; // mown (feat/garage)
  }
  if (ch) e.im.instanceMatrix.needsUpdate = true;
  return ch;
}
// ---------------- feat/garage: mowing ----------------
// GRASS.cut(x, y, r, t, shade) shortens the clumps, flowers and plants within r of (x, y) (t: game minutes, CLOCK.t) and paints the mown
// look onto the lawn (a faint tint over the ground, lighter or darker by shade ±1 – the stripes a mower leaves); both grow back over
// MOW.grow minutes (GRASS.grow(t) applies it – the caller calls it now and then). The grid of the tint (MOW.c m cells) is what is saved:
// GRASS.cutSave(t) / cutLoad(s, t); cutArea(t) the area that is short now (m²). cut() returns the newly mown area (m², not cut for 12 h).
// (?lage=echt: the box round the garden's real border, whole metres; a lawn saved in the other box is not loaded, cutLoad)
const MOWBOX = () => {
  const xs = STREAM.GARTEN.map(q => q[0]),
    ys = STREAM.GARTEN.map(q => q[1]),
    x0 = Math.floor(Math.min(...xs)) - 1,
    y0 = Math.floor(Math.min(...ys)) - 1;
  return { x0, y0, nx: (Math.ceil(Math.max(...xs)) + 1 - x0) * 4, ny: (Math.ceil(Math.max(...ys)) + 1 - y0) * 4 };
};
const MOW = {
  c: 0.25,
  ...(LAGE.an ? MOWBOX() : { x0: -14, y0: -47, nx: 128, ny: 352 }),
  grow: 5 * 1440,
  keep: { lawn: 0.3, flower: 0.12, plant: 0.3 },
};
MOW.grid = new Float32Array(MOW.nx * MOW.ny).fill(NaN); // cut time per cell
MOW.sh = new Int8Array(MOW.nx * MOW.ny); // the stripe: +1 lighter, -1 darker
MOW.rob = new Uint8Array(MOW.nx * MOW.ny); // v25-roboter: cut by the robot mower: 1 … 180 the heading of its lanes (degrees + 1), 255 no lanes, 0 not its own
MOW.streif = 0.75; // m: three of its lanes side by side in one direction
MOW.hash = new Map(); // 1 m cells → packed (entry << 17 | instance)
const mowKey = (cx, cy) => (cx + 2048) * 4096 + (cy + 2048);
function mowReg(e, ei) {
  const n = e.pos.length / 2;
  e.f = new Float32Array(n).fill(1);
  e.tc = new Float64Array(n).fill(NaN);
  e.sh = new Int8Array(n);
  e.ncut = 0;
  if (e.im.instanceColor) e.c0 = e.im.instanceColor.array.slice();
  for (let i = 0; i < n; i++) {
    const k = mowKey(Math.floor(e.pos[i * 2]), Math.floor(e.pos[i * 2 + 1]));
    let l = MOW.hash.get(k);
    if (!l) MOW.hash.set(k, (l = []));
    l.push((ei << 17) | i);
  }
  if (MOW.t != null) mowApplyGrid(e, MOW.t);
}
const mowF = (e, t, tc) => {
  const k = MOW.keep[e.kind] ?? 0.3;
  return Math.min(1, k + ((1 - k) * Math.max(0, t - tc)) / MOW.grow);
};
function mowSet(e, i, f) {
  e.f[i] = f;
  const b = i * 16;
  if (!e.hid[i]) {
    const a = e.im.instanceMatrix.array,
      o = e.orig;
    a[b + 4] = o[b + 4] * f;
    a[b + 5] = o[b + 5] * f;
    a[b + 6] = o[b + 6] * f;
  }
  if (e.c0) {
    const c = e.im.instanceColor.array,
      k = 1 + e.sh[i] * 0.12 * (1 - f) * 1.4,
      j = i * 3;
    c[j] = Math.min(1, e.c0[j] * k);
    c[j + 1] = Math.min(1, e.c0[j + 1] * k);
    c[j + 2] = Math.min(1, e.c0[j + 2] * k * (e.sh[i] > 0 ? 0.94 : 1));
  }
}
const mowDirty = new Set();
function mowFlush() {
  for (const e of mowDirty) {
    e.im.instanceMatrix.needsUpdate = true;
    if (e.c0) e.im.instanceColor.needsUpdate = true;
  }
  if (mowDirty.size) markDirty();
  mowDirty.clear();
}
const gridIdx = (x, y) => {
  const cx = Math.floor((x - MOW.x0) / MOW.c),
    cy = Math.floor((y - MOW.y0) / MOW.c);
  return cx < 0 || cy < 0 || cx >= MOW.nx || cy >= MOW.ny ? -1 : cy * MOW.nx + cx;
};
// the mown look: one canvas the size of the grid (a pixel per cell), on a quad just above the lawn; its alpha fades as the grass grows
const TINT = {
  mesh: null,
  img: null,
  q: null,
  tex: null,
  // light stripe (the blades bent away from the eye), dark stripe; the quad's opacity sets how strong
  col: { 1: [176, 212, 104], '-1': [66, 100, 38], 0: [150, 190, 90] },
};
function tintMake() {
  if (TINT.mesh) return;
  const c = document.createElement('canvas');
  c.width = MOW.nx;
  c.height = MOW.ny;
  TINT.q = c.getContext('2d');
  TINT.img = TINT.q.createImageData(MOW.nx, MOW.ny);
  TINT.tex = new THREE.CanvasTexture(c);
  TINT.tex.colorSpace = THREE.SRGBColorSpace;
  TINT.tex.anisotropy = ANISO;
  const m0 = new THREE.MeshStandardMaterial({
    map: TINT.tex,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const W = MOW.nx * MOW.c,
    H = MOW.ny * MOW.c,
    me = new THREE.Mesh(new THREE.PlaneGeometry(W, H), patchSV(m0));
  me.rotation.x = -Math.PI / 2;
  me.position.copy(V(MOW.x0 + W / 2, MOW.y0 + H / 2, 0.012));
  me.receiveShadow = true;
  me.castShadow = false;
  me.renderOrder = 1;
  me.userData.noMerge = true;
  me.visible = false;
  scene.add(me);
  TINT.mesh = me;
}
// cells [i0..i1] × [j0..j1] (grid indices) into the canvas: colour by stripe, alpha by how fresh the cut is
function tintPaint(t, i0 = 0, i1 = MOW.nx - 1, j0 = 0, j1 = MOW.ny - 1) {
  tintMake();
  const d = TINT.img.data;
  let any = false;
  for (let cy = j0; cy <= j1; cy++)
    for (let cx = i0; cx <= i1; cx++) {
      const g = cy * MOW.nx + cx,
        p = ((MOW.ny - 1 - cy) * MOW.nx + cx) * 4,
        tc = MOW.grid[g];
      const a = tc >= 0 ? Math.max(0, 1 - Math.max(0, t - tc) / MOW.grow) : 0;
      const col = MOW.rob[g] ? robFarbe(MOW.rob[g], cx, cy) : TINT.col[MOW.sh[g]] || TINT.col[0];
      d[p] = col[0];
      d[p + 1] = col[1];
      d[p + 2] = col[2];
      d[p + 3] = Math.round(255 * Math.min(1, a * 1.25));
      if (a > 0) any = true;
    }
  TINT.q.putImageData(TINT.img, 0, 0, i0, MOW.ny - 1 - j1, i1 - i0 + 1, j1 - j0 + 1);
  TINT.tex.needsUpdate = true;
  if (any) TINT.mesh.visible = true;
  markDirty();
}
// v25-roboter: the lanes of the robot mower: how much of a cell lies in a light stripe
const ROBF = [0, 0, 0];
function robFarbe(w, cx, cy) {
  let h = 0;
  if (w < 255) {
    const a = ((w - 1) * Math.PI) / 180,
      s = Math.sin(a),
      c = Math.cos(a);
    for (let q = 0; q < 9; q++) {
      const x = MOW.x0 + (cx + 0.17 + 0.33 * (q % 3)) * MOW.c,
        y = MOW.y0 + (cy + 0.17 + 0.33 * ((q / 3) | 0)) * MOW.c;
      h += Math.floor((x * c - y * s) / MOW.streif) & 1 ? -1 : 1;
    }
    h /= 9;
  }
  for (let i = 0; i < 3; i++) ROBF[i] = TINT.col[0][i] + (TINT.col[h > 0 ? 1 : -1][i] - TINT.col[0][i]) * Math.abs(h);
  return ROBF;
}
// v25-roboter: whole lots of cells at once (pflege/rob_leben.js): L [{ z: cells of the grid, von?, bis?: only these of them, t: cut at (minutes), w: 1 … 180 | 255 }]
function robot(L, t) {
  let i0 = 1e9,
    i1 = -1,
    j0 = 1e9,
    j1 = -1;
  for (const l of L)
    for (let q = l.von || 0; q < (l.bis ?? l.z.length); q++) {
      const g = l.z[q],
        i = g % MOW.nx,
        j = (g / MOW.nx) | 0;
      if (gravelMask(MOW.x0 + (i + 0.5) * MOW.c, MOW.y0 + (j + 0.5) * MOW.c) > 0.3) continue;
      MOW.grid[g] = l.t;
      MOW.sh[g] = 0;
      MOW.rob[g] = l.w; // (t: -1e9 gives a cell back to the tall grass)
      if (i < i0) i0 = i;
      if (i > i1) i1 = i;
      if (j < j0) j0 = j;
      if (j > j1) j1 = j;
    }
  if (i1 < 0) return;
  tintPaint(t, i0, i1, j0, j1);
  for (const e of FOOTHIDE.list) mowApplyGrid(e, t);
  mowFlush();
}
function cut(x, y, r, t, shade = 0) {
  if (!(Number.isFinite(x) && Number.isFinite(y) && r > 0 && Number.isFinite(t))) return 0;
  // the grid (and the tint): cells whose middle is under the deck, on the lawn (not gravel, not in the stream's ditch)
  let fresh = 0;
  const c = MOW.c,
    sh = shade > 0 ? 1 : shade < 0 ? -1 : 0,
    r2 = (r + c * 0.3) ** 2,
    i0 = Math.max(0, Math.floor((x - r - MOW.x0) / c)),
    i1 = Math.min(MOW.nx - 1, Math.floor((x + r - MOW.x0) / c)),
    j0 = Math.max(0, Math.floor((y - r - MOW.y0) / c)),
    j1 = Math.min(MOW.ny - 1, Math.floor((y + r - MOW.y0) / c));
  if (i0 > i1 || j0 > j1) return 0;
  for (let gx = i0; gx <= i1; gx++)
    for (let gy = j0; gy <= j1; gy++) {
      const mx = MOW.x0 + (gx + 0.5) * c,
        my = MOW.y0 + (gy + 0.5) * c;
      if ((mx - x) ** 2 + (my - y) ** 2 > r2) continue;
      if (gravelMask(mx, my) > 0.3 || STREAM.zAt(mx, my) < -0.04) continue;
      const j = gy * MOW.nx + gx,
        old = MOW.grid[j];
      if (!(old > t - 720)) fresh++;
      MOW.grid[j] = t;
      MOW.sh[j] = sh;
      MOW.rob[j] = 0; // v25-roboter
    }
  tintPaint(t, i0, i1, j0, j1);
  // the instances
  const L = FOOTHIDE.list;
  for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++)
    for (let cy = Math.floor(y - r); cy <= Math.floor(y + r); cy++) {
      const l = MOW.hash.get(mowKey(cx, cy));
      if (!l) continue;
      for (const id of l) {
        const e = L[id >> 17],
          i = id & 0x1ffff,
          dx = e.pos[i * 2] - x,
          dy = e.pos[i * 2 + 1] - y;
        if (dx * dx + dy * dy > r * r) continue;
        if (!(e.tc[i] >= 0)) e.ncut++;
        e.tc[i] = t;
        e.sh[i] = sh;
        mowSet(e, i, mowF(e, t, t));
        mowDirty.add(e);
      }
    }
  mowFlush();
  return fresh * c * c;
}
// growing back: every cut instance from its cut time, the tint fades (call it when the clock has moved on)
function grow(t) {
  if (!Number.isFinite(t)) return;
  for (const e of FOOTHIDE.list) {
    if (!e.ncut) continue;
    for (let i = 0; i < e.tc.length; i++) {
      const tc = e.tc[i];
      if (!(tc >= 0)) continue;
      const f = mowF(e, t, tc);
      if (f >= 1) {
        e.tc[i] = NaN;
        e.ncut--;
        e.sh[i] = 0;
        mowSet(e, i, 1);
        mowDirty.add(e);
      } else if (Math.abs(f - e.f[i]) > 0.015) {
        mowSet(e, i, f);
        mowDirty.add(e);
      }
    }
  }
  let any = false;
  for (let j = 0; j < MOW.grid.length; j++) {
    if (!(MOW.grid[j] >= 0)) continue;
    if (MOW.grid[j] < t - MOW.grow) {
      MOW.grid[j] = NaN;
      MOW.sh[j] = MOW.rob[j] = 0;
    }
    any = true;
  }
  if (any || (TINT.mesh && TINT.mesh.visible)) tintPaint(t);
  if (TINT.mesh && !any) TINT.mesh.visible = false;
  mowFlush();
}
// the saved state: per cell the hours since it was cut + 1 (0 = long grown; +128 for the darker stripe), run-length coded, base64
function cutSave(t) {
  const n = MOW.grid.length,
    v = new Uint8Array(n);
  for (let j = 0; j < n; j++) {
    const tc = MOW.grid[j];
    if (tc >= 0 && t - tc < MOW.grow)
      v[j] = Math.min(126, Math.floor(Math.max(0, t - tc) / 60)) + 1 + (MOW.sh[j] < 0 ? 128 : 0);
  }
  const out = [];
  for (let j = 0; j < n;) {
    let k = 1;
    while (j + k < n && v[j + k] === v[j] && k < 255) k++;
    out.push(v[j], k);
    j += k;
  }
  let s = '';
  for (let i = 0; i < out.length; i++) s += String.fromCharCode(out[i]);
  return { c: MOW.c, x0: MOW.x0, y0: MOW.y0, nx: MOW.nx, ny: MOW.ny, d: btoa(s) };
}
function mowApplyGrid(e, t) {
  for (let i = 0; i < e.tc.length; i++) {
    const j = gridIdx(e.pos[i * 2], e.pos[i * 2 + 1]),
      tc = j >= 0 ? MOW.grid[j] : NaN;
    if (!(tc >= 0) || t - tc >= MOW.grow) continue;
    if (!(e.tc[i] >= 0)) e.ncut++;
    e.tc[i] = tc;
    e.sh[i] = MOW.sh[j];
    mowSet(e, i, mowF(e, t, tc));
    mowDirty.add(e);
  }
}
// load a saved state (anything unexpected is ignored: false)
function cutLoad(s, t) {
  if (!s || s.c !== MOW.c || s.x0 !== MOW.x0 || s.y0 !== MOW.y0 || s.nx !== MOW.nx || s.ny !== MOW.ny) return false;
  if (typeof s.d !== 'string' || !Number.isFinite(t)) return false;
  let raw;
  try {
    raw = atob(s.d);
  } catch (e) {
    return false;
  }
  const n = MOW.grid.length,
    g = new Float32Array(n).fill(NaN),
    sh = new Int8Array(n);
  let j = 0;
  for (let i = 0; i + 1 < raw.length && j < n; i += 2) {
    const v = raw.charCodeAt(i),
      k = raw.charCodeAt(i + 1),
      h = v & 127;
    for (let q = 0; q < k && j < n; q++, j++)
      if (h > 0) {
        g[j] = t - (h - 1) * 60;
        sh[j] = v & 128 ? -1 : 1;
      }
  }
  MOW.grid = g;
  MOW.sh = sh;
  MOW.rob.fill(0); // v25-roboter: (its lanes are laid anew, pflege/rob_leben.js)
  MOW.t = t;
  for (const e of FOOTHIDE.list) mowApplyGrid(e, t);
  mowFlush();
  tintPaint(t);
  return true;
}
// area that is short now (m²: cells cut within the growing time)
function cutArea(t) {
  let n = 0;
  for (let j = 0; j < MOW.grid.length; j++) if (MOW.grid[j] >= 0 && t - MOW.grid[j] < MOW.grow) n++;
  return n * MOW.c * MOW.c;
}
// test hook: how many lawn clumps are short in a circle (and how many there are)
function cutCount(x, y, r) {
  let n = 0,
    all = 0;
  if (BW) {
    // feat/bewuchs: the lawn's cells (0.25 m) instead of its clumps – short while within the clumps' 90 % of their height
    const c = MOW.c,
      t = window.CLOCK ? CLOCK.t : 0,
      lim = (MOW.grow * (0.9 - MOW.keep.lawn)) / (1 - MOW.keep.lawn);
    for (let gx = Math.floor((x - r - MOW.x0) / c); gx <= Math.floor((x + r - MOW.x0) / c); gx++)
      for (let gy = Math.floor((y - r - MOW.y0) / c); gy <= Math.floor((y + r - MOW.y0) / c); gy++) {
        if (gx < 0 || gy < 0 || gx >= MOW.nx || gy >= MOW.ny) continue;
        const mx = MOW.x0 + (gx + 0.5) * c,
          my = MOW.y0 + (gy + 0.5) * c;
        if ((mx - x) ** 2 + (my - y) ** 2 > r * r) continue;
        if (gravelMask(mx, my) > 0.3 || STREAM.zAt(mx, my) < -0.04 || !inPoly(mx, my, STREAM.GARTEN)) continue;
        all++;
        const tc = MOW.grid[gy * MOW.nx + gx];
        if (tc >= 0 && t - tc < lim) n++;
      }
    return { n, all };
  }
  for (const e of FOOTHIDE.list) {
    if (e.kind !== 'lawn') continue;
    for (let i = 0; i < e.f.length; i++) {
      const dx = e.pos[i * 2] - x,
        dy = e.pos[i * 2 + 1] - y;
      if (dx * dx + dy * dy > r * r || e.hid[i]) continue;
      all++;
      if (e.f[i] < 0.9) n++;
    }
  }
  return { n, all };
}
function bare(id, r) {
  const had = BARE.has(id);
  if (r) BARE.set(id, r);
  else BARE.delete(id);
  if (r || had) halt ? (offen = true) : footHideApply();
}
// v25-fluss: several of them in one go – what is asked for inside fn is worked out once, after it
let halt = 0,
  offen = false;
function bareBuendel(fn) {
  halt++;
  try {
    fn();
  } finally {
    if (!--halt && offen) {
      offen = false;
      footHideApply();
    }
  }
}
Object.assign(GRASS, {
  cut,
  robot, // v25-roboter
  rasenAt: (x, y) => !(gravelMask(x, y) > 0.3 || STREAM.zAt(x, y) < -0.04),
  grow,
  cutSave,
  cutLoad,
  cutArea,
  cutCount,
  bare,
  bareBuendel,
  MOW,
  TINT,
  footRects,
  bw: BW,
  garageDa,
  platz,
  kahl: () => [...BARE].map(([id, r]) => ({ ...r, id })),
}); // feat/bewuchs: footRects, bw; natur-boden: garageDa …
GRASS.imFleck = imFleck; // natur-wege
window.GRASS = GRASS;
export function footHideApply() {
  const R = footRects();
  let ch = false;
  for (const e of FOOTHIDE.list) if (footHideOne(e, R)) ch = true;
  if (ch) markDirty(true);
  if (GRASS.onFoot) GRASS.onFoot(); // feat/bewuchs: the template's site texture follows
}
window.footHideApply = footHideApply;
export function mulberry(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// gravel lookups from a 1024² copy of the path mask (one small read-back instead of 9.4 MP plus one per plant)
const GMASK = (() => {
  const n = 1024,
    c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(gmask, 0, 0, n, n);
  const px = g.getImageData(0, 0, n, n).data,
    d = new Uint8Array(n * n); // (V63: only the red one is ever asked for: one megabyte instead of four)
  for (let i = 0; i < d.length; i++) d[i] = px[i * 4];
  c.width = c.height = 1;
  return { n, d, toPx: toPxF(n) };
})();
export function gravelMask(x, y) {
  const [px, py] = GMASK.toPx(x, y);
  if (px < 0 || py < 0 || px >= GMASK.n || py >= GMASK.n) return 0;
  return GMASK.d[Math.floor(py) * GMASK.n + Math.floor(px)] / 255;
}
function buildGrass() {
  const gravelAt = gravelMask;
  const slots = (n, rmax, accept) => {
    const out = [];
    let tries = 0;
    while (out.length < n && tries < n * 6) {
      tries++;
      const a = rnd() * 6.283,
        r = Math.sqrt(rnd()) * rmax;
      const x = LAGE.C[0] + Math.cos(a) * r,
        y = LAGE.C[1] + Math.sin(a) * r;
      if (accept(x, y, r)) out.push([x, y, r]);
    }
    return out;
  };
  // (natur-start: the buildings' footprints turned once, not for each of some forty thousand places – the sums of garden/site_base.js inLocal)
  const FUSS = (window.SITE_FOOT || []).map(f => {
    const a = (f.b.az * Math.PI) / 180;
    return { c: Math.sin(a), s: Math.cos(a), w: worldOf(f.b, f.ox || 0, f.oy || 0), hx: f.hx, hy: f.hy };
  });
  const okLawn = (x, y) => {
    if (amPavillon(x, y)) return false;
    if (STREAM.inDitch(x, y, 0.2) || STREAM.onBridge(x, y)) return false;
    for (const f of FUSS) {
      const dx = x - f.w[0],
        dy = y - f.w[1];
      if (Math.abs(dx * f.c + dy * f.s) < f.hx && Math.abs(-dx * f.s + dy * f.c) < f.hy) return false;
    }
    if (gravelAt(x, y) > 0.08) return false;
    if (!inPoly(x, y, STREAM.GARTEN) && Math.hypot(x - LAGE.C[0], y - LAGE.C[1]) > 9) return false;
    const [u, v] = LAGE.zurueck(x, y); // the trees' list is in the drawing's coordinates
    // (natur-start: the exact distance only where it can matter)
    for (const t of S0.trees)
      if (Math.abs(t[0] - u) < 0.36 && Math.abs(t[1] - v) < 0.36 && Math.hypot(t[0] - u, t[1] - v) < 0.35) return false;
    return true;
  };
  const N = OFFLINE ? 22000 : HQ0 ? 22000 : 6000;
  const pts = slots(N, 26, (x, y, r) => okLawn(x, y) && rnd() < 1.25 - r / 22);
  // the rest of the garden (north end, workshop, wooden house): a thinner second ring, own random numbers so the rest of the garden keeps its look
  // (natur-start: not where the blades of today are drawn, bewuchs/ – nobody asks for these clumps then)
  if (!BW) {
    const R2 = mulberry(4711),
      N2 = OFFLINE ? 18000 : HQ0 ? 18000 : 5000;
    let tries = 0,
      n2 = 0;
    while (n2 < N2 && tries < N2 * 10) {
      tries++;
      const [x, y] = LAGE.nach(-12.5 + R2() * 29.5, -45 + R2() * 83),
        r = Math.hypot(x - LAGE.C[0], y - LAGE.C[1]);
      if (r < 21 || (r < 27.5 && R2() < (27.5 - r) / 6.5)) continue;
      if (!okLawn(x, y)) continue;
      pts.push([x, y, r]);
      n2++;
    }
  }
  GLL.load(BASE + 'grass/grass.glb.json', g => {
    let src = null;
    g.scene.traverse(o => {
      if (o.isMesh && !src) src = o;
    });
    if (!src) return;
    const geo = src.geometry.clone();
    const nn = geo.attributes.normal;
    for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
    const map = src.material.map;
    if (map) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = ANISO;
    }
    const mat0 = new THREE.MeshStandardMaterial({
      map,
      color: 0xd6e2b0,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.85,
      envMapIntensity: 0.7,
    });
    mat0.userData.leak = true;
    const mat = patchSV(mat0);
    if (GRASS.wxSway) GRASS.wxSway(mat); // feat/wetter: the lawn bends in the wind (wetter/wx_wind.js), before anything draws it
    if (BW) {
      // feat/bewuchs: one empty mesh, out of view – zukunft/zk_welt.js takes the clump's geometry and material from it (compiled at load)
      const im = new THREE.InstancedMesh(geo, mat, 1);
      im.setColorAt(0, new THREE.Color(1, 1, 1));
      im.count = 0;
      im.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -1e4, 0), 0.1);
      im.userData.noMerge = true;
      im.userData.bw = true;
      scene.add(im);
      GRASS.meshes.push(im);
      return;
    }
    const m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0);
    for (const cl of cellsOf(
      pts.map(([x, y]) => ({ x, y })),
      16
    )) {
      const im = new THREE.InstancedMesh(geo, mat, cl.length);
      cl.forEach(({ x, y }, i) => {
        q.setFromAxisAngle(up, rnd() * 6.283);
        const s = rr(0.1, 0.17),
          sh = s * rr(0.3, 0.6);
        m4.compose(V(x, y, -0.005), q, new THREE.Vector3(s, sh, s));
        im.setMatrixAt(i, m4);
        im.setColorAt(i, new THREE.Color().setHSL(rr(0.2, 0.25), rr(0.35, 0.55), rr(0.42, 0.56)));
      });
      im.receiveShadow = true;
      im.castShadow = false;
      im.userData.noMerge = true;
      im.userData.n0 = im.count;
      im.userData.thin = [22, 40]; // V17g: half the clumps of a cell beyond 22 m, a quarter beyond 40 m (core/assets.js VEG)
      vegReady(im, 70);
      scene.add(im);
      GRASS.meshes.push(im);
      footHideReg(im, 'lawn');
    }
    // lawn under the buildings' original footprints (shown once a building has been moved away), own random numbers
    {
      const R = mulberry(9157),
        fill = [],
        N0 = (N / (Math.PI * 26 * 26)) * 0.9;
      for (const B of Object.values(window.BUILD || {}))
        for (const q of B.rects) {
          const r0 = { c: q.c0, az: q.az0, hx: q.hx, hy: q.hy },
            cs = rectCorners(r0),
            xs = cs.map(c => c[0]),
            ys = cs.map(c => c[1]);
          const d = Math.hypot(q.c0[0] - LAGE.C[0], q.c0[1] - LAGE.C[1]),
            k = N0 * THREE.MathUtils.clamp(1.25 - d / 22, 0, 1);
          if (d > 26 || k <= 0) continue;
          const n = Math.round(k * 4 * q.hx * q.hy);
          for (let i = 0; i < n * 2 && fill.length < 4000; i++) {
            const x = Math.min(...xs) + R() * (Math.max(...xs) - Math.min(...xs)),
              y = Math.min(...ys) + R() * (Math.max(...ys) - Math.min(...ys));
            if (
              !inRect(r0, x, y, 0.12) ||
              amPavillon(x, y) ||
              STREAM.inDitch(x, y, 0.2) ||
              STREAM.onBridge(x, y) ||
              gravelAt(x, y) > 0.08 ||
              !inPoly(x, y, STREAM.GARTEN)
            )
              continue;
            if (R() < 0.5) fill.push([x, y]);
          }
        }
      if (fill.length) {
        const im = new THREE.InstancedMesh(geo, mat, fill.length);
        fill.forEach(([x, y], i) => {
          q.setFromAxisAngle(up, R() * 6.283);
          const s = 0.1 + R() * 0.07,
            sh = s * (0.3 + R() * 0.3);
          m4.compose(V(x, y, -0.005), q, new THREE.Vector3(s, sh, s));
          im.setMatrixAt(i, m4);
          im.setColorAt(i, new THREE.Color().setHSL(0.2 + R() * 0.05, 0.35 + R() * 0.2, 0.42 + R() * 0.14));
        });
        im.receiveShadow = true;
        im.castShadow = false;
        im.userData.noMerge = true;
        vegReady(im, 70);
        scene.add(im);
        GRASS.meshes.push(im);
        footHideReg(im, 'lawn');
        GRASS.fill = fill.length;
      }
    }
    markDirty();
  });
  for (const [file, n] of [
    ['flower_white.glb', HQ0 ? 160 : 80],
    ['flower_yellow.glb', HQ0 ? 100 : 50],
    ['flower_blue.glb', HQ0 ? 60 : 28],
  ]) {
    const fp = slots(n, 30, (x, y, r) => r > 5.5 && okLawn(x, y));
    if (BW) continue; // feat/bewuchs: the template's flowers
    GLL.load(BASE + 'grass/' + file + '.json', g => {
      const parts = [];
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => {
        if (o.isMesh) parts.push(o);
      });
      for (const p of parts) {
        const geo = p.geometry.clone().applyMatrix4(p.matrixWorld);
        const mat0 = new THREE.MeshStandardMaterial({
          map: p.material.map || null,
          color: p.material.color || 0xffffff,
          alphaTest: 0.5,
          side: THREE.DoubleSide,
          roughness: 0.8,
        });
        mat0.userData.leak = true;
        const mat = patchSV(mat0);
        if (GRASS.wxSway) GRASS.wxSway(mat); // feat/wetter: the flowers bend in the wind too
        if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
        const m4 = new THREE.Matrix4(),
          q = new THREE.Quaternion(),
          up = new THREE.Vector3(0, 1, 0);
        for (const cl of [fp.map(([x, y]) => ({ x, y }))]) {
          const im = new THREE.InstancedMesh(geo, mat, cl.length);
          cl.forEach(({ x, y }, i) => {
            q.setFromAxisAngle(up, rnd() * 6.283);
            const s = rr(0.05, 0.08);
            m4.compose(V(x, y, 0), q, new THREE.Vector3(s, s, s));
            im.setMatrixAt(i, m4);
          });
          im.receiveShadow = true;
          im.userData.noMerge = true;
          vegReady(im, 36);
          scene.add(im);
          GRASS.meshes.push(im);
          footHideReg(im, 'flower');
        }
      }
      markDirty();
    });
  }
}
// winter-ueberall (E4.1): the dandelions by the pavilion wear the season (LAUBREIN.loewenzahn, blooming 1 April to 31
// October) and are hidden the rest of the year. grass.js loads before the laub modules (modules.txt), so it takes
// LAUBREIN and LAUBJAHR when its meshes are born (the model loads after all modules): register the day follower and
// apply the current day. ?nolaubjahr leaves everything as built (LAUBJAHR calls no follower then).
const GRASJAHR = (() => {
  const S = { doy: null, loewenzahn: { n: 0, sichtbar: null } };
  let NETZE = [],
    LOEW = null;
  function setze(d) {
    S.doy = d;
    const raus = d == null ? null : LOEW(d);
    if (raus != null) for (const im of NETZE) im.visible = raus;
    S.loewenzahn = { n: NETZE.length, sichtbar: raus };
  }
  return {
    setze,
    netze: L => {
      NETZE = NETZE.concat(L);
      import('./laub_jahr_rein.js').then(M => {
        const J = window.LAUBJAHR;
        if (!J || J.aus) return;
        LOEW = M.LAUBREIN.loewenzahn;
        J.folge(GRASJAHR.setze);
        if (S.doy == null) S.doy = J.tag();
        setze(S.doy);
      });
    },
    jetzt: () => JSON.parse(JSON.stringify(S)),
  };
})();
window.GRASJAHR = GRASJAHR;
// close-up detail: tall grass tufts along the plinth, path edges and tree trunks, ferns in the shade, dandelions in the lawn
function buildDetailPlants() {
  const tufts = [],
    ferns = [],
    dand = [];
  const inFoot = (x, y, pad = 0.15) =>
    (window.SITE_FOOT || []).some(f => inLocal(f.b, x, y, f.hx + pad, f.hy + pad, f.ox, f.oy));
  for (let i = 0; i < (HQ0 || OFFLINE ? 260 : 80); i++) {
    const side = Math.floor(rnd() * 4),
      o = rr(0.0, 0.35);
    let x, y; // (kept: changing this count would reshuffle the random garden)
    if (side < 2) {
      x = rr(-1.3, 7.3);
      y = side === 0 ? -1.25 - o : 5.15 + o;
    } else {
      y = rr(-1.3, 5.2);
      x = side === 2 ? -1.25 - o : 7.25 + o;
    }
    if (side === 3 && y > 2.0 && y < 4.2) continue;
    [x, y] = LAGE.nach(x, y);
    tufts.push({ x, y, s: rr(1.6, 2.6), c: rr(0.8, 1.05) });
  }
  // garten-richtig (V20v): the tufts round a trunk stand where the tree was put right (garden/heute_frueh.js)
  for (const tr of HEUTEFIX.orte()) {
    if (Math.hypot(tr[0] - 2, tr[1] - 2) > 30) continue;
    const [tx, ty] = LAGE.nach(tr[0], tr[1]);
    for (let k = 0; k < 6; k++) {
      const a = rnd() * 6.283,
        d = rr(0.25, 0.8),
        x = tx + Math.cos(a) * d,
        y = ty + Math.sin(a) * d;
      if (!inFoot(x, y) && !STREAM.onBridge(x, y))
        tufts.push({ x, y, z: STREAM.zAt(x, y), s: rr(1.8, 3.0), c: rr(0.75, 1.0) });
    }
    if (tr[1] > 4)
      for (let k = 0; k < 3; k++) {
        const a = rnd() * 6.283,
          d = rr(0.5, 1.6),
          x = tx + Math.cos(a) * d,
          y = ty + Math.sin(a) * d;
        if (!inFoot(x, y, 0.3) && !STREAM.onBridge(x, y)) ferns.push({ x, y, z: STREAM.zAt(x, y), s: rr(0.8, 1.3) });
      }
  }
  {
    const ST = STREAM,
      n = HQ0 || OFFLINE ? 420 : 170; // the stream banks: tall grass and ferns following the slope, none on the bridge or the stairs
    for (let i = 0; i < n; i++) {
      const t = ST.TB + rr(-38, 38),
        side = rnd() < 0.5 ? -1 : 1,
        a = side * rr(0.5, ST.WT + 0.25);
      if (Math.abs(t - ST.TB) < ST.BR.w + 0.45 || ST.quer(t, 0.4)) continue;
      if (side > 0 && ST.STAIRS.some(q => Math.abs(t - q.t) < ST.SW + 0.4)) continue;
      const [x, y] = ST.wpt(t, ST.cOff(t) + a),
        z = ST.zAt(x, y);
      if (rnd() < 0.8) tufts.push({ x, y, z: z - 0.01, s: rr(1.8, 3.2), c: rr(0.68, 0.95) });
      else ferns.push({ x, y, z, s: rr(0.9, 1.45) });
    }
  }
  for (let i = 0; i < 14; i++) {
    const [x, y] = LAGE.nach(rr(-0.8, 4.8), rr(5.1, 5.8));
    ferns.push({ x, y, s: rr(0.8, 1.2) });
  }
  for (let i = 0; i < (HQ0 || OFFLINE ? 160 : 70); i++) {
    const a = rnd() * 6.283,
      r = rr(6, 26),
      x = LAGE.C[0] + Math.cos(a) * r,
      y = LAGE.C[1] + Math.sin(a) * r;
    if (!inPoly(x, y, STREAM.GARTEN) || gravelAtPt0(x, y) || inFoot(x, y) || STREAM.inDitch(x, y, 0.2)) continue;
    dand.push({ x, y, s: rr(0.9, 1.3) });
  }
  // nothing grows through the slab terrace at the brook, its bench or its steps (garden/garten_heute.js, STREAM.TERR); filtered after
  // drawing, so the random sequence stays the same
  {
    const T = STREAM.TERR,
      off = p => {
        const [t, o] = STREAM.loc(p.x, p.y);
        return !(t > T.t - T.ht - 0.85 && t < T.t + T.ht + 0.25 && o > T.o - T.ho - 0.9 && o < T.o + T.ho + 0.25);
      };
    for (const L of [tufts, ferns, dand]) {
      const keep = L.filter(off);
      L.length = 0;
      L.push(...keep);
    }
  }
  const reg = (kind = 'plant', nach = null) => {
    const L = [];
    return { list: L, done: () => (L.forEach(im => footHideReg(im, kind)), nach && nach(L)) };
  };
  // (v59: cell by cell – each kind was one mesh over the whole garden, drawn whole wherever one looked, 230,000 triangles at the gate. The cells in view are one call again: render/instanzen.js)
  const cell = 14;
  if (MODELS.grass1 && tufts.length)
    instanceVariants(
      'grass1',
      tufts.filter((_, i) => i % 2 === 0),
      Object.assign({ cast: false, env: 0.6, tint: 0xe9f0d8, maxD: 38, cell }, reg())
    );
  if (MODELS.grass2 && tufts.length)
    instanceVariants(
      'grass2',
      tufts.filter((_, i) => i % 2 === 1),
      Object.assign({ cast: false, env: 0.6, maxD: 38, cell }, reg())
    );
  // V17g: the ferns cast no sun shadow (under the trees and on the banks it was a third of the shadow map's triangles there; the ambient
  // occlusion still darkens the ground under them)
  if (MODELS.fern && ferns.length)
    instanceVariants('fern', ferns, Object.assign({ cast: false, env: 0.6, maxD: 45, cell }, reg()));
  if (MODELS.dandelion && dand.length)
    instanceVariants(
      'dandelion',
      dand,
      Object.assign(
        { cast: false, env: 0.6, maxD: 30, cell },
        reg('flower', L => GRASJAHR.netze(L))
      )
    );
}
function gravelAtPt0(x, y) {
  return gravelMask(x, y) > 100 / 255;
}
buildGrass();
buildDetailPlants();
