// the workbench page of the winter garden (gbau/gb_wg.js): the finished building and every state of its plan at a plain house gable
//   bash tools/browser_lock.sh python3 tools/werkbank/bild.py wg fertig="WG.fertig()" --port 8970
import { WB } from './buehne.js';
import { GBKAT } from '../../viz3/src/gbau/gb_katalog.js';
import { GBBAU } from '../../viz3/src/gbau/gb_bau.js';
const { THREE, scene } = WB;
const FARBE = {
  holz: 0xc89f68, schal: 0xb98f5c, fassV: 0xa9814f, moebel: 0x9a7348, boden: 0xb58d60, trimw: 0xf1eee6, platte: 0xb9b6ae, beton: 0xa8a6a0,
  zink: 0x9aa3a8, stahl: 0x70757a, kies: 0x9b968a, erde: 0x5d4630, ton: 0xb5643f, stamm: 0x6b5038, blattgrau: 0x7d8f72, blattdunkel: 0x3c6236,
  zitrone: 0xf0c93a, orange: 0xe78a2a, tonne: 0x3f5a48, sack: 0x1a120c, dach_blech: 0x6f767b, dach_schindel: 0x4c4a48, dach_pappe: 0x2d2d2f, stoff: 0x6b7f8d, bl_gelb: 0xf2e04a, blatt: 0x567f3c,
};
const DURCH = { glas: [0xbfd6da, 0.22], wgsteg: [0xe9f1f2, 0.46], dach_glas: [0xbfd6da, 0.25] };
const mat = k => (DURCH[k] ? WB.mat({ color: DURCH[k][0], transparent: true, opacity: DURCH[k][1], side: 2, depthWrite: false, roughness: 0.3 }) : WB.mat({ color: FARBE[k] || 0xff00ff, side: k === 'zink' ? 2 : 0 }));
function geo(p) {
  if (p.t === 'box') {
    const a = p.a,
      g = new THREE.BoxGeometry(a[1] - a[0], a[5] - a[4], a[3] - a[2]);
    return g.translate((a[0] + a[1]) / 2, (a[4] + a[5]) / 2, -(a[2] + a[3]) / 2);
  }
  if (p.t === 'prism') {
    const s = new THREE.Shape(p.poly.map(q => new THREE.Vector2(q[0], q[1]))),
      g = new THREE.ExtrudeGeometry(s, { depth: p.a1 - p.a0, bevelEnabled: false });
    // poly [x, z] along y, or [y, z] along x
    const M = new THREE.Matrix4();
    if (p.ax === 'y') M.makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)).setPosition(0, 0, -p.a0);
    else M.makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(p.a0, 0, 0);
    g.applyMatrix4(M);
    return g;
  }
  if (p.t === 'pipe') {
    const g = new THREE.CylinderGeometry(p.r, p.r2 || p.r, p.len, 14, 1, !p.cap, 0, p.half ? Math.PI : Math.PI * 2);
    if (p.ax === 'x') g.rotateZ(Math.PI / 2);
    if (p.ax === 'y') {
      g.rotateX(Math.PI / 2);
      if (p.half) g.rotateZ(Math.PI);
    }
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
      ho = new THREE.Vector3().crossVectors(se, d);
    return new THREE.BoxGeometry(l, p.q[1], p.q[0]).applyMatrix4(new THREE.Matrix4().makeBasis(d, ho, se).setPosition(v0.add(v1).multiplyScalar(0.5)));
  }
  if (p.t === 'ball') return new THREE.IcosahedronGeometry(p.r, 1).scale(1, p.sz || 1, 1).translate(p.c[0], p.c[2], -p.c[1]);
  return null;
}
const G = new THREE.Group();
scene.add(G);
const zeig = parts => {
  for (const e of [...G.children]) {
    e.geometry.dispose();
    G.remove(e);
  }
  for (const p of parts) {
    const g = geo(p);
    if (!g) continue;
    if (p.t === 'prism') g.computeVertexNormals();
    const m = new THREE.Mesh(g, p.m === 'steg' ? mat('wgsteg') : mat(p.m));
    if (p.t === 'prism' && !DURCH[p.m]) m.material = WB.mat({ color: FARBE[p.m] || 0xff00ff, side: 2 });
    m.castShadow = !DURCH[p.m];
    m.receiveShadow = true;
    G.add(m);
  }
};
// a plain house: the gable wall with the back door and a window, the roof with its verge (in the frame of the winter garden)
const WIRT = { art: 'giebel', vor: 0.5, uk: [[-2.95, 3 - 0.42 * 2.95], [0, 3], [2.95, 3 - 0.42 * 2.95]], first: { x: 0, z: 3, tan: 0.42 }, wandOk: 2.15, oeff: [{ a: -0.4, b: 0.4, s: 0.12, h: 2.02, tuer: true }, { a: -1.32, b: -0.62, s: 1, h: 1.8, tuer: false }] };
const H = new THREE.Group();
scene.add(H);
function haus(yw) {
  for (const e of [...H.children]) H.remove(e);
  const add = (p, c, extra = {}) => {
    const m = new THREE.Mesh(geo(p), WB.mat(Object.assign({ color: c, side: 2 }, extra)));
    m.castShadow = m.receiveShadow = true;
    H.add(m);
  };
  add({ t: 'prism', ax: 'y', a0: yw - 5, a1: yw - 0.005, poly: [[-2.5, 0], [2.5, 0], [2.5, 2.15], [0, 3.2], [-2.5, 2.15]] }, 0xb9a27c);
  for (const s of [-1, 1]) {
    add({ t: 'prism', ax: 'y', a0: yw - 5.5, a1: yw + 0.5, poly: [[0, 3.2], [s * 2.95, 3.2 - 0.42 * 2.95], [s * 2.95, 3.25 - 0.42 * 2.95], [0, 3.25]] }, 0x8a4b36);
    add({ t: 'prism', ax: 'y', a0: yw + 0.48, a1: yw + 0.5, poly: [[0, 3.0], [s * 2.95, 3.0 - 0.42 * 2.95], [s * 2.95, 3.2 - 0.42 * 2.95], [0, 3.2]] }, 0x6d5233);
  }
  add({ t: 'box', a: [-0.4, 0.4, yw - 0.01, yw + 0.01, 0.12, 2.02] }, 0x5b4632);
  add({ t: 'box', a: [-1.32, -0.62, yw - 0.01, yw + 0.01, 1.0, 1.8] }, 0x9fc0cc);
}
let B, W;
function baue(o = {}) {
  B = GBBAU.build(o.typ || 'anbau-wintergarten', Object.assign({ an: 'bungalow', traufe: 1.96, form: 'giebel', wirt: WIRT, w: 3.6, d: 3.1 }, o));
  W = null;
  try {
    W = B.werk();
  } catch (e) {
    console.log('Werkplan: ' + e.message);
  }
  haus(-B.o.d / 2);
  WB.sonne(0, 0, 4.5);
  return B.parts.length;
}
// the pieces standing after step k (0 … n), helpers included; tuer leaves closed
function stand(k) {
  const da = new Map(),
    T = new Map(W.teile.map(t => [t.id, t]));
  for (const s of W.schritte.slice(0, k)) {
    for (const id of s.nimmt || []) da.delete(id);
    for (const id of s.setzt || []) da.set(id, T.get(id));
  }
  return [...da.values()].flatMap(t => t.p);
}
const BL = {
  suedwest: [[-6.2, 6.4, 3.2], [0, 0.2, 1.1], 34],
  vorn: [[0, 8.6, 1.7], [0, 0, 1.3], 32],
  seite: [[8, 1.6, 1.7], [0, 0, 1.3], 32],
  oben: [[-3.6, 5.2, 6.2], [0, 0, 1], 34],
  innen: [[-0.9, 1.15, 1.65], [0.6, -1.4, 1.2], 62],
  innen2: [[0.3, -1.3, 1.65], [-0.3, 1.5, 1.2], 66],
  wand: [[2.6, 1.0, 2.9], [0.6, -1.5, 2.6], 36],
  hoch: [[4.4, 5.2, 4.2], [0, 0, 1.2], 34],
  fuss: [[3.6, 3.4, 0.9], [1.2, 1.2, 0.3], 30],
  boden: [[0, 0.9, 2.2], [0.2, -1.5, 0], 60],
};
window.WG = {
  baue,
  stand,
  get B() { return B; },
  get W() { return W; },
  fertig(o, blicke = ['suedwest', 'vorn', 'seite', 'oben', 'innen', 'innen2']) {
    const n = baue(o),
      T = W ? W.teile.filter(t => !t.hilf).flatMap(t => t.p) : B.parts;
    zeig(T);
    WB.tafel(blicke.map(b => ({ von: BL[b][0], nach: BL[b][1], fov: BL[b][2], text: b })), blicke.length > 4 ? 3 : blicke.length > 1 ? 2 : 1);
    return n;
  },
  schritte(o, ks, b = 'hoch', sp = 4) {
    baue(o);
    WB.tafel(ks.map(k => ({ vor: () => zeig(stand(k)), von: BL[b][0], nach: BL[b][1], fov: BL[b][2], text: k ? `${k} ${W.schritte[k - 1].titel}` : '0' })), sp);
    return W.schritte.length;
  },
};
void GBKAT;
baue();
zeig(B.parts);
window.FERTIG = true;
