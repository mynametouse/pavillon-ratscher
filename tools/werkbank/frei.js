// the workbench page of the kit „frei bauen“ (gbau/gb_frei.js): the examples and any list of parts, coloured by the check
//   node tools/werkbank/skizze_bild.mjs frei podest="FREI.zeig('podest')"      or with Chrome through bild.py (README.md beside this file)
import { WB } from './buehne.js';
import { GBBAU } from '../../viz3/src/gbau/gb_bau.js';
import { GBFREI } from '../../viz3/src/gbau/gb_frei.js';
import { GBFREISTATIK } from '../../viz3/src/gbau/gb_frei_statik.js';
import { GBFREIHILF } from '../../viz3/src/gbau/gb_frei_hilf.js';
import { GBFREIBSP } from '../../viz3/src/gbau/gb_frei_beispiele.js';
const { THREE, scene } = WB;
const FARBE = {
  holz: 0xd8b47c, schal: 0xb98f5c, fassH: 0xc7a06a, moebel: 0xb98452, boden: 0xb58d60, platte: 0xa9a499, beton: 0x9d9b95, scheit: 0x9a6f45,
  zink: 0x9aa3a8, stahl: 0x9aa0a4, kies: 0x9b968a, erde: 0x5d4630, stab: 0xb79a6a, dach_pappe: 0x3a3b3d, dach_blech: 0x6b7175, wasser: 0x3f6f78,
};
const DURCH = { glas: [0xbfd6da, 0.3], dach_glas: [0xdfeaec, 0.45] };
const STUFE = [null, 0xe59a2c, 0xc9362c];
const mat = (k, st) =>
  st && !DURCH[k]
    ? WB.mat({ color: STUFE[st] })
    : DURCH[k]
      ? WB.mat({ color: DURCH[k][0], transparent: true, opacity: DURCH[k][1], side: 2, depthWrite: false, roughness: 0.3 })
      : WB.mat({ color: FARBE[k] || 0xff00ff });
function geo(p) {
  if (p.t === 'box') {
    const a = p.a;
    return new THREE.BoxGeometry(a[1] - a[0], a[5] - a[4], a[3] - a[2]).translate((a[0] + a[1]) / 2, (a[4] + a[5]) / 2, -(a[2] + a[3]) / 2);
  }
  if (p.t === 'prism') {
    const s = new THREE.Shape(),
      m = p.ax === 'y' ? -1 : 1;
    p.poly.forEach(([b, z], i) => (i ? s.lineTo(m * b, z) : s.moveTo(m * b, z)));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: p.a1 - p.a0, bevelEnabled: false });
    return p.ax === 'x' ? g.rotateY(Math.PI / 2).translate(p.a0, 0, 0) : g.rotateY(Math.PI).translate(0, 0, -p.a0);
  }
  if (p.t === 'pipe') {
    const g = new THREE.CylinderGeometry(p.r, p.r2 || p.r, p.len, 12, 1, !p.cap);
    if (p.ax === 'x') g.rotateZ(-Math.PI / 2);
    if (p.ax === 'y') g.rotateZ(-Math.PI / 2).rotateY(Math.PI / 2);
    return g.translate(p.c[0], p.c[2], -p.c[1]);
  }
  if (p.t === 'stab') {
    const v0 = WB.V(...p.von),
      v1 = WB.V(...p.bis),
      d = v1.clone().sub(v0),
      l = d.length();
    d.normalize();
    const up = p.n ? WB.V(...p.n) : Math.abs(d.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0),
      se = new THREE.Vector3().crossVectors(d, up).normalize(),
      ho = new THREE.Vector3().crossVectors(se, d),
      g = p.rund ? new THREE.CylinderGeometry(p.q[0] / 2, p.q[0] / 2, l, p.rund).rotateZ(-Math.PI / 2) : new THREE.BoxGeometry(l, p.q[1], p.q[0]);
    return g.applyMatrix4(new THREE.Matrix4().makeBasis(d, ho, se).setPosition(v0.add(v1).multiplyScalar(0.5)));
  }
  if (p.t === 'ball') {
    const s = p.s || [1, 1];
    return new THREE.IcosahedronGeometry(p.r, 2).scale(s[0], p.sz || 1, s[1]).rotateY(p.rot || 0).translate(p.c[0], p.c[2], -p.c[1]);
  }
  return null;
}
const G = new THREE.Group();
scene.add(G);
let L = [],
  P = null;
function male(farbig) {
  for (const e of [...G.children]) {
    e.geometry.dispose();
    G.remove(e);
  }
  const B = GBBAU.build('frei', { teile: L });
  P = GBFREISTATIK.pruefe(B.o.teile);
  for (const p of B.parts) {
    const g = geo(p);
    if (!g) continue;
    const m = new THREE.Mesh(g, mat(p.m, farbig && p.f ? P.teile.get(p.f).stufe : 0));
    m.castShadow = !DURCH[p.m];
    m.receiveShadow = true;
    G.add(m);
  }
  return B;
}
const blicke = (B, n) => {
  const r = Math.max(B.o.w, B.o.d) * 0.62 + 1.6,
    h = B.o.h;
  return [
    { von: [-r * 1.5, r * 1.9, h * 0.9 + 1.4], nach: [0, 0, h * 0.42], fov: 34, text: 'schräg' },
    { von: [r * 1.7, r * 1.3, h * 0.35 + 0.8], nach: [0, 0, h * 0.45], fov: 34, text: 'rechts' },
    { von: [0.01, r * 2.6, h * 0.5], nach: [0, 0, h * 0.48], fov: 32, text: 'vorn' },
    { von: [r * 0.7, -r * 1.2, h * 1.6 + 3], nach: [0, 0, h * 0.5], fov: 38, text: 'hinten oben' },
  ].slice(0, n);
};
window.FREI = {
  GBFREI, GBFREISTATIK, GBFREIHILF, GBFREIBSP,
  zeig(was, n = 4, farbig = true, bl) {
    L = typeof was === 'string' ? GBFREIBSP.baue(was) : GBFREI.zentriere(GBFREI.norm(was)).L;
    const B = male(farbig);
    WB.sonne(0, 0, Math.max(B.o.w, B.o.d) * 0.7 + 1.5);
    const Z = bl || blicke(B, n);
    WB.tafel(Z, Z.length > 1 ? 2 : 1);
    return { teile: L.length, stufe: P.stufe, bau: B.parts.length, begehbar: B.walks.length, waende: B.cols.length, ms: P.ms };
  },
};
window.FERTIG = true;
