// V61 (boot/laden_ecken.js): boxes, spheres, normals and copies of nets without a detour – the same numbers as three's own way, bit for bit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.window ??= {};
const { LADEECKEN } = await import('../../src/boot/laden_ecken.js');

let s = 7;
const zuf = () => (s = (s * 16807) % 2147483647) / 2147483647,
  reihe = n => Float32Array.from({ length: n }, () => (zuf() - 0.5) * 40),
  gleich = (a, b, was) => {
    assert.equal(a.length, b.length, was);
    for (let i = 0; i < a.length; i++)
      if (!Object.is(a[i], b[i])) assert.fail(`${was}: ${i} is ${a[i]}, three says ${b[i]}`);
  },
  netz = (n, ix, art = Float32Array) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(art === Float32Array ? reihe(n * 3) : art.from(reihe(n * 3)), 3)
    );
    if (ix)
      g.setIndex(
        new THREE.BufferAttribute(
          Uint16Array.from({ length: ix * 3 }, () => Math.floor(zuf() * n)),
          1
        )
      );
    return g;
  },
  // three's own way on a net of its own with the same rows
  alt = (g, k) => {
    const q = new THREE.BufferGeometry();
    for (const [n, a] of Object.entries(g.attributes)) q.setAttribute(n, a.clone());
    if (g.index) q.setIndex(g.index.clone());
    LADEECKEN.alt[k].call(q);
    return q;
  };

test('the box and the sphere round a net', () => {
  for (const art of [Float32Array, Int16Array])
    for (const n of [1, 3, 200]) {
      const g = netz(n, 0, art),
        q = alt(g, 'kugel'),
        k = LADEECKEN.alt.kasten.call(new THREE.Box3(), g.attributes.position);
      g.computeBoundingSphere();
      g.computeBoundingBox();
      gleich(
        [...g.boundingSphere.center.toArray(), g.boundingSphere.radius],
        [...q.boundingSphere.center.toArray(), q.boundingSphere.radius],
        'sphere'
      );
      gleich(
        [...g.boundingBox.min.toArray(), ...g.boundingBox.max.toArray()],
        [...k.min.toArray(), ...k.max.toArray()],
        'box'
      );
    }
  const leer = new THREE.Box3().setFromBufferAttribute(new THREE.BufferAttribute(new Float32Array(0), 3));
  assert.ok(leer.isEmpty());
});

test('the normals, with corners shared, with triangles that have two corners in one, without an index, and once more over old ones', () => {
  for (const [n, ix] of [
    [30, 200],
    [4, 60],
    [600, 0],
    [1500, 3000],
  ]) {
    const g = netz(n, ix),
      q = alt(g, 'richtung');
    g.computeVertexNormals();
    gleich(g.attributes.normal.array, q.attributes.normal.array, `normals ${n} ${ix}`);
    const v = g.attributes.normal.version;
    const q2 = alt(g, 'richtung');
    g.computeVertexNormals();
    gleich(g.attributes.normal.array, q2.attributes.normal.array, 'once more');
    assert.ok(g.attributes.normal.version > v);
  }
});

test('what is packed goes three’s own way', () => {
  const g = netz(12, 0);
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(36), 3, true));
  const q = alt(g, 'richtung');
  g.computeVertexNormals();
  gleich(g.attributes.normal.array, q.attributes.normal.array, 'packed normals');
  const I = new THREE.InterleavedBuffer(reihe(60), 5),
    h = new THREE.BufferGeometry();
  h.setAttribute('position', new THREE.InterleavedBufferAttribute(I, 3, 1));
  h.computeBoundingSphere();
  const k = new THREE.BufferGeometry();
  k.setAttribute('position', h.attributes.position);
  LADEECKEN.alt.kugel.call(k);
  gleich([h.boundingSphere.radius], [k.boundingSphere.radius], 'interleaved');
});

test('a copy has the same rows, measures and kind, and rows of its own', () => {
  for (const g of [
    new THREE.SphereGeometry(2, 9, 7),
    new THREE.CylinderGeometry(0.2, 0.4, 3, 11),
    new THREE.TorusGeometry(1, 0.2, 5, 9),
    new THREE.BoxGeometry(1, 2, 3),
    new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(1, 2, 3)), 5, 0.1, 6),
    netz(20, 9),
  ]) {
    g.name = 'x';
    g.userData.a = 1;
    const c = g.clone(),
      d = LADEECKEN.alt.kopie.call(g);
    assert.equal(c.type, d.type);
    assert.deepEqual(c.parameters, d.parameters);
    assert.deepEqual([c.name, c.groups, c.drawRange], [d.name, d.groups, d.drawRange]);
    assert.deepEqual(Object.keys(c.attributes), Object.keys(d.attributes));
    for (const k in c.attributes) {
      gleich(c.attributes[k].array, d.attributes[k].array, k);
      assert.equal(c.attributes[k].array.constructor, d.attributes[k].array.constructor);
      assert.notEqual(c.attributes[k].array, g.attributes[k].array);
      assert.equal(c.attributes[k].itemSize, g.attributes[k].itemSize);
    }
    if (g.index) gleich(c.index.array, d.index.array, 'index');
    gleich(c.clone().attributes.position.array, g.attributes.position.array, 'a copy of the copy');
    assert.equal(c.clone().type, g.type);
  }
  const i = new THREE.InstancedBufferGeometry();
  i.instanceCount = 5;
  assert.ok(i.clone().isInstancedBufferGeometry);
  assert.equal(i.clone().instanceCount, 5);
  const m = new THREE.InstancedBufferAttribute(new Float32Array(6), 3, false, 2).clone();
  assert.ok(m.isInstancedBufferAttribute);
  assert.equal(m.meshPerAttribute, 2);
});

test('a row as plain numbers, however it is packed', async () => {
  // (three's way before: deinterleaveGeometry, a copy, then getComponent number by number – core/assets.js mergeByMaterial)
  const { deinterleaveAttribute } = await import('three/examples/jsm/utils/BufferGeometryUtils.js'),
    alt = a => {
      const q = a.isInterleavedBufferAttribute ? deinterleaveAttribute(a) : a.clone();
      const f = new Float32Array(q.count * q.itemSize);
      for (let i = 0; i < q.count; i++)
        for (let k = 0; k < q.itemSize; k++) f[i * q.itemSize + k] = q.getComponent(i, k);
      return f;
    };
  for (const [Art, von, bis] of [
    [Float32Array, -40, 40],
    [Int8Array, -127, 127],
    [Uint8Array, 0, 255],
    [Int16Array, -32767, 32767],
    [Uint16Array, 0, 65535],
    [Uint32Array, 0, 4294967295],
  ])
    for (const norm of [false, true])
      for (const k of [2, 3, 4]) {
        const reihe = n => Art.from({ length: n }, () => von + zuf() * (bis - von)),
          a = new THREE.BufferAttribute(reihe(50 * k), k, norm),
          b = new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(reihe(50 * (k + 3)), k + 3), k, 2, norm);
        gleich(LADEECKEN.zahlen(a), alt(a), `${Art.name} ${norm} ${k}`);
        gleich(LADEECKEN.zahlen(b), alt(b), `${Art.name} ${norm} ${k}, interleaved`);
      }
});

test('a net moved, turned and stretched', () => {
  const m = new THREE.Matrix4().compose(
      new THREE.Vector3(3.1, -7.7, 0.2),
      new THREE.Quaternion(0.1, 0.7, -0.3, 0.2).normalize(),
      new THREE.Vector3(1.2, 0.4, 3)
    ),
    n = new THREE.Matrix3().getNormalMatrix(m),
    q = m.clone();
  q.elements[3] = 0.01; // (a view, too: the fourth row counts)
  for (const [k, f, M] of [
    ['lage', 'applyMatrix4', m],
    ['lage', 'applyMatrix4', q],
    ['normal', 'applyNormalMatrix', n],
    ['zeigt', 'transformDirection', m],
  ]) {
    const a = new THREE.BufferAttribute(reihe(600), 3),
      b = a.clone();
    a.array.fill(0, 0, 3); // (a corner without a direction)
    b.array.fill(0, 0, 3);
    assert.equal(a[f](M), a);
    LADEECKEN.alt[k].call(b, M);
    gleich(a.array, b.array, f);
  }
  // four numbers a corner (a tangent) and packed ones go three's own way
  const t = new THREE.BufferAttribute(reihe(40), 4),
    u = t.clone();
  t.transformDirection(m);
  LADEECKEN.alt.zeigt.call(u, m);
  gleich(t.array, u.array, 'tangent');
});
