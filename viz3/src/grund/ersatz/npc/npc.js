// planer: no neighbours, goats or tractors – what the rest asks of them, and the soft shadow under whoever walks (npc/npc.js of the other garden, the same material)
import * as THREE from 'three';
import { cam, scene } from '../core/head.js';
import { sun, sunDir } from '../garden/env.js';
import { KERN } from '../core/kern.js';
export const NPCS = {};
export const GOATS = [];
export const TRACTOR = null;
export const MOWER = null;
export const GOATLURE = {};
export const PAD = { x0: 1e6, x1: 1e6, y0: 1e6, y1: 1e6, rack: [1e6, 1e6] };
export const NPCUI = { cur: () => null, start() {}, btn: null };
const FR = new THREE.Frustum(),
  M = new THREE.Matrix4(),
  V3 = new THREE.Vector3();
export function inView(x, y, z = 1) {
  return FR.containsPoint(V3.set(x, z, -y));
}
const U = { s: { value: 1 } };
const STOFF = new THREE.ShaderMaterial({
  uniforms: U,
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
  vertexShader:
    'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader:
    'uniform float s; varying vec2 vUv; void main() { vec2 q = (vUv - 0.5) * 2.0; float r = length(q); float a = r >= 1.0 ? 0.0 : 0.62 * s * (1.0 - r * r) * (1.0 - 0.3 * r) * (0.75 + 0.25 * smoothstep(1.0, -1.0, q.y)); gl_FragColor = vec4(0.0, 0.0, 0.0, a); }',
});
// a first entry nobody casts: the others take their material from it
const leer = { g: new THREE.Group(), mode: 'sit' };
const flach = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), STOFF);
flach.visible = false;
flach.userData.noMerge = true;
scene.add(flach);
leer.g.visible = false;
export const BLOBS = [{ fig: leer, w: 0.55, l: 0.5, h: 0.9, m: flach }];
const wo = new THREE.Vector3();
KERN.tick(() => {
  M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  FR.setFromProjectionMatrix(M);
  const el = Math.asin(Math.min(1, Math.max(0.03, sunDir.y))),
    cot = Math.min(3.2, Math.cos(el) / Math.sin(el)),
    hl = Math.hypot(sunDir.x, sunDir.z) || 1,
    ux = -sunDir.x / hl,
    uz = -sunDir.z / hl;
  U.s.value = Math.min(1, Math.max(0.2, sun.intensity / 3.6));
  for (const b of BLOBS) {
    const g = b.fig.g;
    if (!g.visible || b.fig.mode === 'sit') {
      b.m.visible = false;
      continue;
    }
    g.getWorldPosition(wo);
    b.m.visible = cam.position.distanceToSquared(wo) < 2300;
    if (!b.m.visible) continue;
    const L = b.fig.fsOn ? 0 : b.h * cot;
    b.m.position.set(wo.x + ux * L * 0.45, wo.y + 0.03, wo.z + uz * L * 0.45);
    b.m.rotation.set(-Math.PI / 2, 0, Math.atan2(-ux, -uz), 'XYZ');
    b.m.scale.set(b.w, b.l + L * 0.9, 1);
  }
}, 'planer:schatten');
