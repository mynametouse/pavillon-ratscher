// The workbench page of the building plans: builds a plan (docs/planer/ideen.md, „Die Bauanleitung“) as the planner does and shows it from any side. Bundled and driven by zeige.py.
import * as THREE from 'three';
import { BAUPLAN } from '../../../../src/grund/ideen/bau_plan.js';
import { BAUFORM } from '../../../../src/grund/ideen/bau_form.js';
import { BAUBILD } from '../../../../src/grund/ideen/bau_bild.js';
import { BAUSTOFF } from '../../../../src/grund/ideen/bau_stoff.js';
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 0.92;
document.body.append(R.domElement);
const S = new THREE.Scene();
// a sky to be lit by
{
  const E = new THREE.Scene(),
    g = new THREE.SphereGeometry(50, 32, 16),
    c = [];
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 50;
    const k =
      y > 0
        ? new THREE.Color(0.95, 1.0, 1.08).lerp(new THREE.Color(0.32, 0.55, 1.0), Math.min(1, y * 1.3))
        : new THREE.Color(0.2, 0.23, 0.12);
    c.push(k.r, k.g, k.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  E.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const P = new THREE.PMREMGenerator(R);
  S.environment = P.fromScene(E, 0.02).texture;
  S.environmentIntensity = 0.85;
}
const sonne = new THREE.DirectionalLight(0xfff2dd, 2.9);
S.add(sonne, sonne.target);
sonne.castShadow = true;
sonne.shadow.mapSize.set(2048, 2048);
sonne.shadow.bias = -0.0004;
sonne.shadow.normalBias = 0.01;
const boden = new THREE.Mesh(
  new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x6f8a4a, roughness: 1 })
);
boden.receiveShadow = true;
S.add(boden);
S.background = new THREE.Color(0xcfdde6);
let G = null;
window.baue = async (text, o = {}) => {
  const t0 = performance.now(),
    { plan, hinweise, fehler } = BAUPLAN.lies(text);
  if (!plan) return { fehler };
  const E = BAUFORM.baue(plan, o),
    t1 = performance.now(),
    B = {};
  for (const [k, m] of Object.entries({ ...plan.mats, '·k': BAUBILD.LAUB })) {
    if (!E.L.some(t => t.mat === k)) continue;
    const b = BAUBILD.male(m);
    if (b) B[k] = b;
  }
  const t2 = performance.now();
  if (G) S.remove(G);
  G = await BAUSTOFF.netze({ L: E.L, B, plan });
  G.traverse(n => {
    if (n.isMesh) {
      n.castShadow = !n.material.transparent;
      n.receiveShadow = true;
    }
  });
  S.add(G);
  const g = Math.max(E.box[3] - E.box[0], E.box[4], E.box[5] - E.box[2]);
  Object.assign(sonne.shadow.camera, { left: -g, right: g, top: g, bottom: -g, near: 0.1, far: g * 8 });
  sonne.shadow.camera.updateProjectionMatrix();
  window.G = G;
  window.groesse = g;
  window.box = E.box;
  return {
    hinweise,
    dreiecke: E.dreiecke,
    stuecke: E.stuecke,
    geraten: E.geraten,
    box: E.box.map(v => +v.toFixed(3)),
    ms: [t1 - t0, t2 - t1, performance.now() - t2].map(Math.round),
    netze: E.L.map(t => [t.mat, t.idx.length / 3]),
  };
};
// k: { b, h, von: [x,y,z], yaw, pitch, roll, f (px) } or { turn, tilt, dist, fov, hoch }
window.bild = k => {
  R.setSize(k.b, k.h, false);
  const g = window.groesse,
    c = new THREE.PerspectiveCamera(30, k.b / k.h, 0.05, 200);
  const sw = ((k.sonne ?? -38) * Math.PI) / 180;
  let turn;
  if (k.von) {
    c.fov = (2 * Math.atan(k.h / 2 / k.f) * 180) / Math.PI;
    c.position.set(...k.von);
    c.rotation.order = 'YXZ';
    c.rotation.set(-(k.pitch || 0), k.yaw, k.roll || 0);
    turn = k.yaw;
    if (k.cx !== undefined) c.setViewOffset(k.b, k.h, k.b / 2 - k.cx, k.h / 2 - k.cy, k.b, k.h);
  } else {
    turn = (k.turn * Math.PI) / 180;
    const t = (k.tilt * Math.PI) / 180,
      d = (k.dist || 3.1) * g;
    c.fov = k.fov || 26;
    const m = new THREE.Vector3((box[0] + box[3]) / 2, box[4] * 0.48, (box[2] + box[5]) / 2);
    c.position.set(
      m.x + d * Math.sin(turn) * Math.cos(t),
      m.y + d * Math.sin(t),
      m.z + d * Math.cos(turn) * Math.cos(t)
    );
    c.lookAt(m);
  }
  c.updateProjectionMatrix();
  sonne.position.set(Math.sin(turn + sw) * g * 3, g * 3.4, Math.cos(turn + sw) * g * 3);
  R.render(S, c);
  return R.domElement.toDataURL('image/jpeg', 0.93);
};
window.fertig = true;
