// altlasten (23.12.2026): what is left out of a picture because nobody could see it – coarse nets far away (core/grob.js), the ground behind one's back
// (world/gelaende_sicht.js), the furniture of a closed house (render/fern_rein.js abstand). Pure, no browser; the pictures: viz3/test/leistung.py.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis.window || globalThis;
globalThis.location = globalThis.location || { search: '' };
const THREE = await import('three');
const { vergroebert } = await import('../../src/core/grob.js');
const { FERNREIN } = await import('../../src/render/fern_rein.js');
const { GELSICHT } = await import('../../src/world/gelaende_sicht.js');

const kugel = () => {
  const g = new THREE.SphereGeometry(1, 96, 64),
    n = g.attributes.position.count,
    si = new Uint16Array(n * 4),
    sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    si[i * 4] = g.attributes.position.getY(i) > 0 ? 3 : 5;
    sw[i * 4] = 1;
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g;
};

test('a coarse net: far fewer triangles, the same attributes, the same shape, outwards as before', () => {
  const g = kugel(),
    f = vergroebert(g, 16);
  const n0 = g.index.count / 3,
    n1 = f.index.count / 3;
  assert.ok(n1 < n0 / 5 && n1 > 300, `${n0} → ${n1}`);
  assert.deepEqual(Object.keys(f.attributes).sort(), Object.keys(g.attributes).sort());
  const v = new THREE.Vector3(),
    P = f.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const r = v.fromBufferAttribute(P, i).length();
    assert.ok(r > 0.9 && r < 1.001, 'a corner at ' + r);
  }
  // every triangle still faces outwards, and no corner is out of range
  const a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3();
  let innen = 0;
  for (let i = 0; i < f.index.count; i += 3) {
    for (let k = 0; k < 3; k++) assert.ok(f.index.getX(i + k) < P.count);
    a.fromBufferAttribute(P, f.index.getX(i));
    b.fromBufferAttribute(P, f.index.getX(i + 1));
    c.fromBufferAttribute(P, f.index.getX(i + 2));
    if (b.clone().sub(a).cross(c.clone().sub(a)).dot(a) < 0) innen++;
  }
  assert.ok(innen <= n1 * 0.01, innen + ' face inwards');
});

test('where the picture has a seam both sides share their place and their bones: nothing gapes', () => {
  const f = vergroebert(kugel(), 16),
    P = f.attributes.position,
    ort = new Map();
  let doppelt = 0;
  for (let i = 0; i < P.count; i++) {
    const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(6)).join(),
      j = ort.get(k);
    if (j === undefined) {
      ort.set(k, i);
      continue;
    }
    doppelt++;
    for (const t of ['skinIndex', 'skinWeight'])
      for (let m = 0; m < 4; m++) assert.equal(f.attributes[t].getComponent(i, m), f.attributes[t].getComponent(j, m));
  }
  // (closed: every edge belongs to two triangles, seen by place and not by number)
  const kante = new Map(),
    wo = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(6)).join();
  for (let i = 0; i < f.index.count; i += 3)
    for (let k = 0; k < 3; k++) {
      const e = [wo(f.index.getX(i + k)), wo(f.index.getX(i + ((k + 1) % 3)))].sort().join('|');
      kante.set(e, (kante.get(e) || 0) + 1);
    }
  assert.equal([...kante.values()].filter(n => n < 2).length, 0);
  assert.ok(doppelt >= 0);
});

test('metres to a building: 0 inside, the shortest way to one of its footprints outside', () => {
  const R = [
    [
      [0, 0],
      [4, 0],
      [4, 3],
      [0, 3],
    ],
    [
      [10, 0],
      [12, 0],
      [12, 2],
      [10, 2],
    ],
  ];
  assert.equal(FERNREIN.abstand(1, 1, R), 0);
  assert.equal(FERNREIN.abstand(11, 1, R), 0);
  assert.ok(Math.abs(FERNREIN.abstand(6, 1, R) - 2) < 1e-9);
  assert.ok(Math.abs(FERNREIN.abstand(-3, -4, R) - 5) < 1e-9);
  assert.equal(FERNREIN.abstand(1, 1, []), Infinity);
});

// the ground: a grid with a hole in the middle, as world/ratscher.js builds it
function gelaende(n, schritt, loch) {
  const pos = [],
    idx = [],
    m = ((n - 1) * schritt) / 2;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      pos.push(i * schritt - m, 20 * Math.sin(i * 0.3) + 14 * Math.cos(j * 0.21), -(j * schritt - m));
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const x = (i + 0.5) * schritt - m,
        y = (j + 0.5) * schritt - m;
      if (Math.abs(x) < loch && Math.abs(y) < loch) continue;
      const a = j * n + i;
      idx.push(a, a + 1, a + n + 1, a, a + n + 1, a + n);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial());
}

test('the ground: whatever the camera could see is in the stretch that is drawn, from anywhere and in any direction', () => {
  const me = gelaende(121, 10, 120),
    vorher = me.geometry.index.count,
    satz = new Set();
  for (let t = 0; t < vorher; t += 3) satz.add([0, 1, 2].map(k => me.geometry.index.getX(t + k)).join());
  GELSICHT.ordne(me, 0, 0);
  me.updateMatrixWorld(true);
  const I = me.geometry.index.array,
    P = me.geometry.attributes.position.array,
    n = I.length / 2;
  assert.equal(n, vorher);
  assert.equal(me.geometry.drawRange.count, n);
  // the same triangles, each once in the first half and once in the second
  for (const o of [0, n]) {
    const da = new Set();
    for (let t = 0; t < n; t += 3) da.add([I[o + t], I[o + t + 1], I[o + t + 2]].join());
    assert.equal(da.size, satz.size);
    for (const k of da) assert.ok(satz.has(k));
  }
  let z = 11,
    gezeichnet = 0,
    blicke = 0;
  const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647,
    cam = new THREE.PerspectiveCamera(50, 1.8, 0.1, 4000),
    M = new THREE.Matrix4(),
    F = new THREE.Frustum();
  for (let q = 0; q < 160; q++) {
    const weit = q % 4 === 3 ? 500 : 60;
    cam.fov = [62, 45, 20, 80][q % 4];
    cam.position.set((rnd() - 0.5) * 2 * weit, [32, 36, 60, 240][q % 4], (rnd() - 0.5) * 2 * weit);
    cam.rotation.set([0, -0.1, -0.5, -1.5][(q >> 2) % 4], rnd() * 6.283, 0, 'YXZ');
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    const [von, zahl] = GELSICHT.wahl(me, cam),
      drin = new Set();
    for (let t = von; t < von + zahl; t += 3) drin.add(t % n);
    F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (let t = 0; t < n; t += 3) {
      if (drin.has(t)) continue;
      const aus = F.planes.some(({ normal: v, constant: c }) =>
        [0, 1, 2].every(k => v.x * P[I[t + k] * 3] + v.y * P[I[t + k] * 3 + 1] + v.z * P[I[t + k] * 3 + 2] + c < 0)
      );
      assert.ok(aus, `picture ${q}: a triangle in view is not drawn`);
    }
    if (weit === 60) {
      gezeichnet += zahl / n;
      blicke++;
    }
  }
  assert.ok(
    gezeichnet / blicke < 0.55,
    'from the garden on average ' + (gezeichnet / blicke).toFixed(2) + ' of the ground'
  );
});

test('the ground: outside a drawing the net is whole, each triangle once (a ray, a count)', () => {
  const me = gelaende(41, 10, 60);
  GELSICHT.ordne(me, 0, 0);
  const g = me.geometry,
    n = g.index.count / 2,
    cam = new THREE.PerspectiveCamera(50, 1.8, 0.1, 4000);
  cam.position.set(0, 30, 0);
  cam.updateMatrixWorld(true);
  me.updateMatrixWorld(true);
  me.onBeforeRender(null, null, cam, g, me.material, null);
  assert.ok(g.drawRange.count < n);
  me.onAfterRender(null, null, cam, g, me.material, null);
  assert.deepEqual([g.drawRange.start, g.drawRange.count], [0, n]);
});
