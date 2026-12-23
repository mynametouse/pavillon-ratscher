// natur-haus2 (23.12.2026): what the pictures of run 51229845399 showed in the wrong place, held to the modules themselves (fixtures/garten_bauten.mjs):
// a model with bones stands where it is put, not at the world's origin; a part that hangs on a planned thing is planned too; the vices sit on their
// benches, the drills lie in their baskets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// (the models themselves are not loaded here: every address says „not found“, what counts is where they are to stand)
globalThis.Request = class {
  constructor(url) {
    this.url = url;
  }
};
globalThis.fetch = async () => new Response('', { status: 404, statusText: 'not here' });
globalThis.ProgressEvent ??= class {};
globalThis.MODELMAN = JSON.parse(readFileSync(new URL('../../manifests.json', import.meta.url), 'utf8')).mm;
const { lade } = await import('./fixtures/garten_bauten.mjs');
const { scene, ohneKnochen } = await lade('core/head.js', 'core/assets.js');
const THREE = await import('three');

// a box of two bones: its upper half turned by the second one, quantized-like in a scale of the inverse matrices, as gltfpack leaves it
function modell() {
  const g = new THREE.BoxGeometry(0.2, 0.4, 0.2, 1, 2, 1),
    n = g.attributes.position.count,
    ix = [],
    wt = [];
  for (let i = 0; i < n; i++) {
    ix.push(g.attributes.position.getY(i) > 0.1 ? 1 : 0, 0, 0, 0);
    wt.push(1, 0, 0, 0);
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ix, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wt, 4));
  g.scale(10, 10, 10);
  const a = new THREE.Bone(),
    b = new THREE.Bone(),
    m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ name: 'eisen' })),
    root = new THREE.Group(),
    klein = new THREE.Matrix4().makeScale(0.1, 0.1, 0.1);
  a.add(b);
  b.position.set(0, 0.1, 0);
  root.add(a, m);
  root.updateMatrixWorld(true);
  m.bind(
    new THREE.Skeleton(
      [a, b],
      [a, b].map(k => k.matrixWorld.clone().invert().multiply(klein))
    ),
    new THREE.Matrix4()
  );
  b.rotation.z = Math.PI / 2; // the pose: the upper half lies over to −x
  return root;
}
const kasten = o => {
  o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o, true);
  return [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z].map(v => +v.toFixed(3));
};
test('a model with bones: the pose stays, the bones go, every copy stands where it is put', () => {
  const vor = kasten(modell()),
    r = ohneKnochen(modell());
  assert.deepEqual(kasten(r), vor, 'the same shape');
  assert.ok(vor[0] < -0.09 && vor[3] > 0.15, 'the pose is in it');
  let knochen = 0;
  r.traverse(o => (o.isBone || o.isSkinnedMesh) && knochen++);
  assert.equal(knochen, 0);
  const a = r.clone(true),
    b = r.clone(true);
  a.position.set(5, 1, -7);
  b.position.set(-3, 0, 2);
  b.rotation.y = Math.PI / 2;
  assert.deepEqual(
    kasten(a),
    [vor[0] + 5, vor[1] + 5, vor[2] + 1, vor[3] + 1, vor[4] - 7, vor[5] - 7].map(v => +v.toFixed(3))
  );
  assert.ok(Math.abs(kasten(b)[0] + 3 - vor[4]) < 0.11, 'the second one at its own place');
  // its faces look outwards still
  a.traverse(o => {
    if (!o.isMesh) return;
    const N = o.geometry.attributes.normal;
    for (let i = 0; i < N.count; i++)
      assert.ok(Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1) < 1e-3, 'unit normals');
  });
});
test('a model without bones stays as it is', () => {
  const r = new THREE.Group(),
    m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  r.add(m);
  ohneKnochen(r);
  assert.equal(r.children[0], m);
});

await lade('garden/workshop.js', 'garden/garage.js', 'garden/carport.js', 'garden/holzhaus.js');
test('what hangs on a planned thing is planned too', () => {
  // (render/zmerge.js takes the meshes apart by their own phase: a child without one stays in the air when its thing is not there yet)
  const L = [];
  scene.traverse(o => {
    if (!o.isMesh || o.userData.ph !== undefined) return;
    for (let q = o.parent; q; q = q.parent)
      if (q.isMesh && q.userData.ph !== undefined) {
        const v = o.getWorldPosition(new THREE.Vector3());
        L.push([v.x, -v.z, v.y].map(k => k.toFixed(2)).join('/'));
        break;
      }
  });
  assert.deepEqual(L, []);
});
test('the vices sit on their benches, the drills lie in their baskets', () => {
  const P = window.GLB_PLACED || [],
    V = P.filter(it => it.type === 'vice' && it.bld === 'werkstatt'),
    B = P.filter(it => it.type === 'drill' && it.bld === 'werkstatt' && Math.abs(it.z - 1.31) < 1e-6);
  // the base plate lies 8.6 cm over the lowest point of the model, its bar
  assert.deepEqual(V.map(it => +(it.z + 0.086).toFixed(3)).sort(), [0.86, 0.88]);
  assert.equal(B.length, 2);
  for (const it of B) {
    const [l, , d] = window.MODELMAN.drill.bbox,
      a = (it.rot * Math.PI) / 180,
      h = (Math.abs(Math.sin(a)) * l + Math.abs(Math.cos(a)) * d) / 2;
    assert.ok(
      it.y - h > -40.5 + 0.02 && it.y + h < -40.5 + 0.19,
      `between board and front: ${it.y.toFixed(3)} ± ${h.toFixed(3)}`
    );
  }
});
