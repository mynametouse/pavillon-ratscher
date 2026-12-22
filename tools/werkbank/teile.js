// Workbench: the parts of gbau/gb_bau.js with the page's own photo textures – the geometry of gbau/gb_3d.js geoOf, copied (the module itself
// needs the app), plants as tufts. TEILE.gruppe(parts, o) → THREE.Group, TEILE.mat(key, o) → material, TEILE.geo(part) → geometry
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GBGEL } from '../../viz3/src/gbau/gb_gelaende.js';
import { GBKAT } from '../../viz3/src/gbau/gb_katalog.js';
function siteUV(geo, cx, cy, cz, grain, dims) {
  const p = geo.attributes.position,
    n = geo.attributes.normal,
    uv = geo.attributes.uv;
  const longH = dims ? (dims[0] >= dims[1] ? 'x' : 'y') : 'y';
  for (let i = 0; i < p.count; i++) {
    const x = cx + p.getX(i),
      z = cz + p.getY(i),
      y = cy - p.getZ(i);
    const nx = Math.abs(n.getX(i)),
      nz = Math.abs(n.getY(i)),
      ny = Math.abs(n.getZ(i));
    let u, v;
    if (nz >= nx && nz >= ny) {
      const g = grain === 'x' || grain === 'y' ? grain : longH;
      if (g === 'x') {
        u = y;
        v = x;
      } else {
        u = x;
        v = y;
      }
    } else if (nx >= ny) {
      if (grain === 'y') {
        u = z;
        v = y;
      } else {
        u = y;
        v = z;
      }
    } else {
      if (grain === 'x') {
        u = z;
        v = x;
      } else {
        u = x;
        v = z;
      }
    }
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o));
const TL = new THREE.TextureLoader(),
  TEXT = {},
  WART = [];
function tex(name, ch, ext, tile, srgb, rot = 0) {
  const k = name + ch + tile + rot;
  if (TEXT[k]) return TEXT[k];
  let fertig;
  WART.push(new Promise(r => (fertig = r)));
  const t = TL.load(`tex/${name}_${ch}.${ext}`, fertig, undefined, fertig);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / tile, 1 / tile);
  t.rotation = rot;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return (TEXT[k] = t);
}
// a photo material as core/assets.js pbrMat makes it: [file, colour ext, normal ext, tile m, turn]
const FOTO = {
  flagstone: ['jpg', 'jpg', 1.5, 0],
  lawn: ['jpg', 'jpg', 1.4, 0],
  larch: ['webp', 'webp', 1.89, Math.PI / 2],
  deck: ['jpg', 'webp', 1.5, 0],
  concrete: ['jpg', 'jpg', 2, 0],
  bark: ['jpg', 'jpg', 0.5, 0],
};
function foto(name, o = {}) {
  const [c, n, t, r] = FOTO[name],
    m = std({ color: o.color ?? 0xffffff, roughness: o.rough ?? 1 });
  if (o.rgb) m.color.setRGB(...o.rgb);
  m.map = tex(name, 'col', c, o.tile || t, true, r);
  m.normalMap = tex(name, 'nrm', n, o.tile || t, false, r);
  m.normalScale.set(o.nrm ?? 1, o.nrm ?? 1);
  return m;
}
const KORN = new Map();
function kornBild(art, hex, gross) {
  const key = art + ':' + hex + ':' + gross;
  if (KORN.has(key)) return KORN.get(key);
  const N = 256,
    c = document.createElement('canvas');
  c.width = c.height = N;
  const q = c.getContext('2d'),
    B = new THREE.Color(hex),
    sr = B.clone().convertLinearToSRGB();
  let seed = 7919 + art.length * 131 + (hex % 9973);
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // a tone of the colour: f its brightness, w a touch warmer (+) or cooler (−)
  const ton = (f, w = 0) =>
    `rgb(${Math.round(Math.min(255, sr.r * 255 * f * (1 + w)))},${Math.round(Math.min(255, sr.g * 255 * f))},${Math.round(Math.min(255, sr.b * 255 * f * (1 - w)))})`;
  // drawn again across the edges, so that the picture repeats without a seam
  const rund = (x, y, r, draw) => {
    for (const dx of x < r ? [0, N] : x > N - r ? [0, -N] : [0])
      for (const dy of y < r ? [0, N] : y > N - r ? [0, -N] : [0]) draw(x + dx, y + dy);
  };
  if (art === 'kies') {
    // pebbles: rounded, each its own grey, a light side and the dark gaps between them
    q.fillStyle = ton(0.6);
    q.fillRect(0, 0, N, N);
    const n = Math.round(1150 / (gross * gross));
    for (let i = 0; i < n; i++) {
      const x = rnd() * N,
        y = rnd() * N,
        a = (2.6 + rnd() * 3.6) * gross,
        b = a * (0.6 + rnd() * 0.35),
        w = rnd() * Math.PI,
        f = 0.9 + rnd() * 0.24,
        wa = (rnd() - 0.5) * 0.1;
      rund(x, y, a + 2, (X, Y) => {
        q.fillStyle = ton(f * 0.78, wa);
        q.beginPath();
        q.ellipse(X + 0.7, Y + 0.9, a, b, w, 0, 6.2832);
        q.fill();
        q.fillStyle = ton(f, wa);
        q.beginPath();
        q.ellipse(X, Y, a * 0.9, b * 0.88, w, 0, 6.2832);
        q.fill();
        q.fillStyle = ton(f * 1.08, wa);
        q.beginPath();
        q.ellipse(X - a * 0.2, Y - b * 0.25, a * 0.45, b * 0.4, w, 0, 6.2832);
        q.fill();
      });
    }
  } else if (art === 'mulch') {
    // bark chips: short splinters lying every way, dark between them
    q.fillStyle = ton(0.55);
    q.fillRect(0, 0, N, N);
    for (let i = 0; i < 1500; i++) {
      const x = rnd() * N,
        y = rnd() * N,
        l = 5 + rnd() * 11,
        b = 1.6 + rnd() * 2.6,
        w = rnd() * Math.PI,
        f = 0.7 + rnd() * 0.75,
        wa = rnd() * 0.14;
      rund(x, y, l, (X, Y) => {
        q.save();
        q.translate(X, Y);
        q.rotate(w);
        q.fillStyle = ton(f * 0.7, wa);
        q.fillRect(-l / 2 + 0.6, -b / 2 + 0.8, l, b);
        q.fillStyle = ton(f, wa);
        q.fillRect(-l / 2, -b / 2, l, b);
        q.restore();
      });
    }
  } else {
    // soil: crumbs and a few clods; sand: fine grains
    const sand = art === 'sand';
    q.fillStyle = ton(sand ? 0.97 : 0.86);
    q.fillRect(0, 0, N, N);
    for (let i = 0; i < (sand ? 5200 : 3400); i++) {
      const x = rnd() * N,
        y = rnd() * N,
        r = sand ? 0.5 + rnd() * 0.8 : 0.7 + rnd() * 2.1,
        f = sand ? 0.9 + rnd() * 0.2 : 0.68 + rnd() * 0.62,
        wa = sand ? (rnd() - 0.5) * 0.06 : rnd() * 0.08;
      rund(x, y, r + 1, (X, Y) => {
        q.fillStyle = ton(f, wa);
        q.beginPath();
        q.arc(X, Y, r, 0, 6.2832);
        q.fill();
      });
    }
    if (!sand)
      for (let i = 0; i < 70; i++) {
        const x = rnd() * N,
          y = rnd() * N,
          r = 3 + rnd() * 4,
          f = 0.8 + rnd() * 0.4;
        rund(x, y, r + 2, (X, Y) => {
          q.fillStyle = ton(f * 0.7);
          q.beginPath();
          q.arc(X + 0.8, Y + 1, r, 0, 6.2832);
          q.fill();
          q.fillStyle = ton(f);
          q.beginPath();
          q.arc(X, Y, r * 0.9, 0, 6.2832);
          q.fill();
        });
      }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.name = 'korn ' + key;
  KORN.set(key, t);
  return t;
}
const korn = (art, hex, gross = 1) => {
  const m = std({ color: 0xffffff, map: kornBild(art, hex, gross), roughness: 1 });
  m.name = 'korn:' + art;
  return m;
};

function draht(schritt) {
  const n = 128,
    c = document.createElement('canvas');
  c.width = c.height = n;
  const q = c.getContext('2d');
  q.fillStyle = '#000';
  q.fillRect(0, 0, n, n);
  q.fillStyle = '#fff';
  q.fillRect(0, 60, n, 7);
  q.fillRect(60, 0, 7, n);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / schritt, 1 / schritt);
  return std({ color: 0x8d9296, metalness: 0.6, roughness: 0.45, alphaMap: t, transparent: true, side: THREE.DoubleSide, depthWrite: false });
}
// a tuft of leaves and flowers in place of the plant pictures
function busch(p) {
  const L = [],
    h = 0.34 * (p.h || 1),
    r = i => {
      const v = Math.sin((p.k || 0) * 12.9 + i * 78.2) * 43758.5;
      return v - Math.floor(v);
    };
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4 + r(i),
      l = h * (0.6 + 0.6 * r(i + 20)),
      g = new THREE.ConeGeometry(0.012, l, 3).translate(0, l / 2, 0);
    g.rotateZ(0.25 + 0.7 * r(i + 40));
    g.rotateY(a);
    g.translate(p.c[0], p.c[2], -p.c[1]);
    L.push(g);
  }
  return mergeGeometries(L);
}
const longest = (w, d, h) => (h >= w && h >= d ? 'z' : w >= d ? 'x' : 'y');
function geoOf(p) {
  let g;
  if (p.t === 'box') {
    const [x0, x1, y0, y1, z0, z1] = p.a,
      w = x1 - x0,
      d = y1 - y0,
      h = z1 - z0,
      cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2,
      cz = (z0 + z1) / 2;
    g = new THREE.BoxGeometry(w, h, d);
    siteUV(g, cx, cy, cz, p.g || longest(w, d, h), [w, d]);
    g.translate(cx, cz, -cy);
  } else if (p.t === 'prism') {
    const sh = new THREE.Shape(),
      mir = p.ax === 'y' ? -1 : 1;
    p.poly.forEach(([b, z], i) => (i ? sh.lineTo(mir * b, z) : sh.moveTo(mir * b, z)));
    sh.closePath();
    g = new THREE.ExtrudeGeometry(sh, { depth: p.a1 - p.a0, bevelEnabled: false, steps: 1 });
    // roofing: rows across the slope – the texture's v runs up the slope, u along the eaves
    if (p.m.startsWith('dach_')) {
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
    }
    if (p.ax === 'x') {
      g.rotateY(Math.PI / 2);
      g.translate(p.a0, 0, 0);
    } else {
      g.rotateY(Math.PI);
      g.translate(0, 0, -p.a0);
    }
  } else if (p.t === 'pipe') {
    const seg = p.seg || (p.r > 0.15 ? 20 : p.r > 0.04 ? 12 : 8);
    if (p.scheibe) {
      // (garten-realismus, V21b) a flat disc facing up – a level surface without a rim (the discs of a pond's water)
      g = new THREE.CircleGeometry(p.r, seg);
      g.rotateX(-Math.PI / 2);
    } else {
      // garten-echt: a flat round bed with its picture in metres (the fire place's gravel) runs out in a shallow shoulder – its
      // upright rim showed the picture smeared into stripes
      const schulter = p.uvm && p.ax === 'z' && p.len <= 0.08 && p.r2 == null ? 2 * p.len : 0;
      g = new THREE.CylinderGeometry(
        p.r,
        p.r2 ?? p.r + schulter,
        p.len,
        seg,
        1,
        !p.cap,
        p.rot || 0,
        p.half ? Math.PI : Math.PI * 2
      );
      if (p.ax === 'x') g.rotateZ(-Math.PI / 2);
      else if (p.ax === 'y') {
        g.rotateZ(-Math.PI / 2);
        g.rotateY(Math.PI / 2);
      }
    }
    g.translate(p.c[0], p.c[2], -p.c[1]);
    // (garten-realismus, V21b) a level surface with its picture in metres – the discs of a pond's water share one picture
    if (p.uvm) {
      const q = g.attributes.position,
        uv = g.attributes.uv;
      for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / p.uvm, -q.getZ(i) / p.uvm);
    }
  } else if (p.t === 'plane') {
    // lying flat, cut into cells; the texture in metres like every site surface
    const [x0, x1, y0, y1] = p.a,
      w = x1 - x0,
      d = y1 - y0;
    g = new THREE.PlaneGeometry(w, d, Math.max(1, Math.ceil(w / p.cell)), Math.max(1, Math.ceil(d / p.cell)));
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, p.z, -(y0 + y1) / 2);
    const q = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i), -q.getZ(i));
  } else if (p.t === 'huelle') {
    const [x0, x1, y0, y1, z0, z1] = p.a;
    g = new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0).translate((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2);
  } else if (p.t === 'pflanze') {
    g = busch(p);
  } else if (p.t === 'stein') {
    const n = GBGEL.netz(p);
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(n.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n.nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(n.uv, 2));
  } else {
    g = new THREE.IcosahedronGeometry(p.r, p.det ?? 1);
    if (p.knorrig != null) {
      // (garten-realismus, V21b) a field stone: the ball pushed in and out a little – always the same for a seed –, drawn out
      // sideways, flattened; its normals those of the rounded shape (smooth: no facets)
      const q = g.attributes.position,
        nm = g.attributes.normal,
        s = p.knorrig * 1.37,
        sx = (p.s && p.s[0]) || 1,
        sy = (p.s && p.s[1]) || 1,
        sv = p.sz || 1;
      for (let i = 0; i < q.count; i++) {
        const x = q.getX(i) / p.r,
          y = q.getY(i) / p.r,
          z = q.getZ(i) / p.r,
          f =
            1 +
            0.15 * Math.sin(x * 2.3 + s) * Math.cos(y * 1.9 + s * 1.7) +
            0.1 * Math.sin(z * 3.1 + s * 0.6) +
            0.05 * Math.sin((x + y) * 4.7 + s * 2.3),
          l = Math.hypot(x / sx, y / sv, z / sy) || 1;
        q.setXYZ(i, x * p.r * f * sx, y * p.r * f * sv, z * p.r * f * sy);
        nm.setXYZ(i, x / sx / l, y / sv / l, z / sy / l);
      }
      if (p.rot) g.rotateY(p.rot);
    } else if (p.sz && p.sz !== 1) g.scale(1, p.sz, 1);
    g.translate(p.c[0], p.c[2], -p.c[1]);
  }
  const n = g.index ? g.toNonIndexed() : g;
  if (n !== g) g.dispose();
  for (const k of Object.keys(n.attributes))
    if (k !== 'position' && k !== 'normal' && k !== 'uv') n.deleteAttribute(k);
  return n;
}

const MC = {};
const FIX = {
  gel_stein1: () => foto('flagstone', { rgb: [1.42, 1.42, 1.4], nrm: 1.1 }),
  gel_stein2: () => foto('flagstone', { rgb: [1.05, 1.1, 1.16], nrm: 1.1 }),
  gel_stein3: () => foto('flagstone', { rgb: [1.42, 1.22, 1.08], nrm: 1.1 }),
  gel_fuge: () => korn('kies', 0x5d564a, 2.4),
  gel_draen: () => korn('kies', 0x98928a, 2.6),
  gel_kies: () => korn('kies', 0x9d9484),
  gel_erde: () => korn('erde', 0x5a4636),
  gel_mulch: () => korn('mulch', 0x4f3a2a),
  gel_rasen: () => foto('lawn', { color: 0xffffff }),
  gel_palisade: () => foto('larch', { color: 0xd8c39a, tile: 1.2 }),
  gel_rohr: () => std({ color: 0xd9b43a, roughness: 0.6 }),
  gel_draht: () => draht(0.1),
  gel_pflock: () => foto('larch', { color: 0xe3cfa6, nrm: 0.5 }),
  gel_tief: () => korn('erde', 0x3b2c20),
  gel_mutter: () => korn('erde', 0x3f2f22),
  gel_schnur: () => std({ color: 0xe8632a, roughness: 0.6 }),
  gel_folie: () => std({ color: 0x23262a, roughness: 0.5 }),
  gel_vlies: () => std({ color: 0xd9dcd8, roughness: 1 }),
  holz: () => foto('larch', { color: 0xf1e2c4, nrm: 0.5 }),
  boden: () => foto('deck', { color: 0xd9c9ad, nrm: 0.8 }),
  moebel: () => foto('larch', { nrm: 0.8 }),
  platte: () => foto('flagstone', { color: 0xffffff }),
  beton: () => foto('concrete'),
  kies: () => korn('kies', 0xb3ab9a),
  fl_kies: () => korn('kies', 0x928b7c),
  fl_erde: () => korn('erde', 0x5a4838),
  erde: () => korn('erde', 0x5a4838),
  mulch: () => korn('mulch', 0x4f3a2a),
  w_ufer: () => korn('kies', 0x847e70, 1.9),
  w_wasser: () => std({ color: 0x24332a, roughness: 0.06 }),
  w_bach: () => std({ color: 0x2b3a31, roughness: 0.1 }),
  w_damm: () => std({ color: 0x5a4838, roughness: 1, side: THREE.DoubleSide }),
  w_stein1: () => std({ color: 0x7f796d }),
  w_stein2: () => std({ color: 0x5d5b53 }),
  w_stein3: () => std({ color: 0x9a927f }),
  w_halm: () => std({ color: 0x93a35c }),
  w_kolben: () => std({ color: 0x4a3324 }),
  w_blatt: () => std({ color: 0x3f7a3a }),
  w_weiss: () => std({ color: 0xf4f2e6 }),
  w_rosa: () => std({ color: 0xe58fb0 }),
  kiesel1: () => std({ color: 0x6f6a60 }),
  kiesel2: () => std({ color: 0xcfc9bb }),
  stahl: () => std({ color: 0xaab0b4, metalness: 0.7, roughness: 0.45 }),
  stamm: () => foto('bark', { color: 0xd9cbb8 }),
  scheit: () => foto('bark', { color: 0xd9cbb8 }),
  scheitend: () => std({ color: 0xc8a77c }),
  tomate: () => std({ color: 0xc2352a }),
  pflanze: () => std({ color: 0x5f8a3e, side: THREE.DoubleSide }),
};
function mat(k, o = {}) {
  if (MC[k]) return MC[k];
  const F = GBKAT.FARBEN.find(f => f.id === o.farbe) || GBKAT.FARBEN[0];
  if (k === 'fassV' || k === 'fassH') return foto('larch', { color: F.hex });
  if (k === 'trim') return std({ color: F.trim });
  return (MC[k] = (FIX[k] || (() => std({ color: 0xb08a5e })))());
}
const geo = geoOf;
function gruppe(parts, o) {
  const by = new Map(),
    G = new THREE.Group();
  let tris = 0;
  for (const p of parts) {
    const g = geoOf(p);
    if (!by.has(p.m)) by.set(p.m, []);
    by.get(p.m).push(g);
  }
  for (const [m, L] of by) {
    const g = mergeGeometries(L, false),
      me = new THREE.Mesh(g, mat(m, o));
    me.castShadow = m !== 'gel_draht' && m !== 'glas';
    me.receiveShadow = true;
    if (m === 'gel_draht') me.renderOrder = 1;
    tris += g.attributes.position.count / 3;
    G.add(me);
  }
  G.userData.tris = tris;
  return G;
}
// place a thing's group as the app does (gbau/gb_3d.js pose)
function platz(G, x, y, az) {
  G.position.set(x, 0, -y);
  G.rotation.y = (-(az - 90) * Math.PI) / 180;
  return G;
}
export const TEILE = { gruppe, platz, mat, geo, foto, korn, std, warten: () => Promise.all(WART) };
