// The building parts of gbau/gb_bau.js as geometries and plain materials for the workbench (in the app: gbau/gb_3d.js geoOf and mat).
import { GBGEL } from '../../viz3/src/gbau/gb_gelaende.js';
import * as THREE from 'three';
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
function tex(n, f) {
  if (typeof document === 'undefined') return null; // the sketch without a browser: plain colours
  const c = document.createElement('canvas');
  c.width = c.height = n;
  f(c.getContext('2d'), n);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const holzT = tex(256, (q, n) => {
  q.fillStyle = '#fff';
  q.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) {
    q.strokeStyle = `rgba(70,45,20,${0.03 + rnd() * 0.09})`;
    q.lineWidth = 0.6 + rnd() * 1.6;
    const x = rnd() * n;
    q.beginPath();
    q.moveTo(x, 0);
    q.bezierCurveTo(x + rnd() * 8 - 4, n / 3, x + rnd() * 8 - 4, (2 * n) / 3, x, n);
    q.stroke();
  }
});
const schT = tex(256, (q, n) => {
  q.fillStyle = '#4b4e50';
  q.fillRect(0, 0, n, n);
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 9; i++) {
      const g = 62 + rnd() * 26;
      q.fillStyle = `rgb(${g},${g + 2},${g + 4})`;
      q.fillRect(i * 32 - (j % 2) * 16 + 1, j * 16 + 1, 30, 14);
    }
});
const std = (c, o = {}) => {
  const q = Object.assign({ color: c, roughness: 0.86 }, o);
  if (!q.map) delete q.map;
  return new THREE.MeshStandardMaterial(q);
};
const M = {
  holz: std(0xd8b47c, { map: holzT }),
  boden: std(0xb98a55, { map: holzT }),
  schal: std(0xd9c092, { map: holzT }),
  fassV: std(0xc9a26a, { map: holzT }),
  fassH: std(0xc9a26a, { map: holzT }),
  trim: std(0xf2eee4),
  beton: std(0x9d9b95),
  platte: std(0xa9a499),
  dach_schindel: std(0xffffff, { map: schT }),
  dach_pappe: std(0x3d3f41),
  dach_blech: std(0x6b7175, { metalness: 0.4 }),
  zink: std(0x9aa1a4, { metalness: 0.6, roughness: 0.4 }),
  stahl: std(0xb4b8ba, { metalness: 0.6, roughness: 0.45 }),
  glas: std(0xbfdcdf, { transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.1 }),
  dach_glas: std(0xbfdcdf, { transparent: true, opacity: 0.32, roughness: 0.08 }),
  moebel: std(0xb98452, { map: holzT }),
  ofen: std(0x33363a, { roughness: 0.6 }),
  erde: std(0x4f3d2f),
  fl_erde: std(0x54412f),
  tonne: std(0x2f4a3a),
  gruen: std(0x4e8a37),
  kies: std(0xb0a89a),
  sand: std(0xd9c79a),
  ton: std(0xb5653f),
  trimw: std(0xf1eee6),
  wgsteg: std(0xe9f1f2, { transparent: true, opacity: 0.5, roughness: 0.3, side: 2 }),
  sack: std(0x1a120c),
  stoff: std(0x6b7f8d),
  bl_gelb: std(0xf2e04a),
  reifen: std(0x26282a),
  hauswand: std(0x8f6a44, { map: holzT }),
  kiste: std(0x5b4a35, { map: holzT }),
};
Object.assign(M, {
  gel_stein1: std(0xb7a689),
  gel_stein2: std(0xa08f78),
  gel_stein3: std(0x948a7c),
  gel_fuge: std(0x5b5348),
  gel_erde: std(0x5a4030),
  gel_mutter: std(0x3f2d21),
  gel_draen: std(0x9b968c),
  gel_kies: std(0xa9a192),
  gel_rasen: std(0x6d8a45),
  gel_vlies: std(0xdad9d2),
  gel_folie: std(0x24272a),
  w_ufer: std(0x8d877a),
  w_damm: std(0x5a4838),
  w_wasser: std(0x1d3a36),
  w_bach: std(0x2c5450),
});
export const mat = k => M[k] || (M[k] = std(/^bl_|tomate/.test(k) ? 0xc9543f : /blatt|halm|hecke/.test(k) ? 0x5b8f3d : /wasser/.test(k) ? 0x31555c : 0xb08a5e));
export function geoOf(p) {
  let g;
  if (p.t === 'box') {
    const [a, b, c, d, e, f] = p.a,
      w = b - a,
      dd = d - c,
      h = f - e;
    g = new THREE.BoxGeometry(w, h, dd);
    const uv = g.attributes.uv,
      n = g.attributes.normal,
      q = g.attributes.position,
      lang = Math.max(w, h, dd);
    // the grain along the longest side
    for (let i = 0; i < uv.count; i++) {
      const v = [q.getX(i), q.getY(i), q.getZ(i)],
        l = lang === w ? 0 : lang === h ? 1 : 2,
        o = [0, 1, 2].filter(k => k !== l && Math.abs(n.getComponent(i, k)) < 0.5)[0] ?? (l + 1) % 3;
      uv.setXY(i, v[o] * 1.2 + 0.37, v[l] * 0.5);
    }
    g.translate((a + b) / 2, (e + f) / 2, -(c + d) / 2);
  } else if (p.t === 'prism') {
    const sh = new THREE.Shape(),
      m = p.ax === 'y' ? -1 : 1;
    p.poly.forEach(([b, z], i) => (i ? sh.lineTo(m * b, z) : sh.moveTo(m * b, z)));
    sh.closePath();
    g = new THREE.ExtrudeGeometry(sh, { depth: p.a1 - p.a0, bevelEnabled: false, steps: 1 });
    if (p.ax === 'x') {
      g.rotateY(Math.PI / 2);
      g.translate(p.a0, 0, 0);
    } else {
      g.rotateY(Math.PI);
      g.translate(0, 0, -p.a0);
    }
  } else if (p.t === 'pipe') {
    g = p.scheibe ? new THREE.CircleGeometry(p.r, 16).rotateX(-Math.PI / 2) : new THREE.CylinderGeometry(p.r, p.r2 ?? p.r, p.len, 14);
    if (!p.scheibe) {
      if (p.ax === 'x') g.rotateZ(-Math.PI / 2);
      else if (p.ax === 'y') {
        g.rotateZ(-Math.PI / 2);
        g.rotateY(Math.PI / 2);
      }
    }
    g.translate(p.c[0], p.c[2], -p.c[1]);
  } else if (p.t === 'stab') {
    const V = q => new THREE.Vector3(q[0], q[2], -q[1]),
      a = V(p.von),
      b = V(p.bis),
      d = b.clone().sub(a),
      l = d.length();
    d.normalize();
    const up = p.n ? V(p.n) : Math.abs(d.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0),
      se = new THREE.Vector3().crossVectors(d, up).normalize(),
      ho = new THREE.Vector3().crossVectors(se, d);
    g = new THREE.BoxGeometry(l, p.q[1], p.q[0]).applyMatrix4(new THREE.Matrix4().makeBasis(d, ho, se).setPosition(a.add(b).multiplyScalar(0.5)));
  } else if (p.t === 'stein') {
    // echt-bauen gelaende: stones, mounds, boulders
    const N = GBGEL.netz(p);
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(N.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N.nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(N.uv, 2));
  } else if (p.t === 'plane') {
    const [a, b, c, d] = p.a;
    g = new THREE.PlaneGeometry(b - a, d - c).rotateX(-Math.PI / 2);
    g.translate((a + b) / 2, p.z + 0.02, -(c + d) / 2);
  } else if (p.t === 'pflanze') {
    const h = 0.16 + 0.22 * (p.h || 1);
    g = new THREE.IcosahedronGeometry(h * 0.62, 1);
    g.translate(p.c[0], p.c[2] + h * 0.5, -p.c[1]);
  } else if (p.t === 'huelle') {
    const a = p.a;
    g = new THREE.BoxGeometry(a[1] - a[0], a[5] - a[4], a[3] - a[2]).translate((a[0] + a[1]) / 2, (a[4] + a[5]) / 2, -(a[2] + a[3]) / 2);
  } else {
    g = new THREE.IcosahedronGeometry(p.r, p.det ?? 1);
    if (p.knorrig != null) {
      const q = g.attributes.position,
        s = p.knorrig * 1.37;
      for (let i = 0; i < q.count; i++) {
        const x = q.getX(i) / p.r,
          y = q.getY(i) / p.r,
          z = q.getZ(i) / p.r,
          f = 1 + 0.15 * Math.sin(x * 2.3 + s) * Math.cos(y * 1.9 + s * 1.7) + 0.1 * Math.sin(z * 3.1 + s * 0.6);
        q.setXYZ(i, x * p.r * f, y * p.r * f, z * p.r * f);
      }
      g.computeVertexNormals();
    }
    if (p.sz && p.sz !== 1) g.scale(1, p.sz, 1);
    g.translate(p.c[0], p.c[2], -p.c[1]);
  }
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
  return n;
}
