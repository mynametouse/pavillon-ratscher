// natur-laden: the quick ways of the start give the very same numbers as three's own, and the kept quality tier holds only where it should
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { RoundedBoxGeometry as DREI } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoundedBoxGeometry } from '../../src/boot/laden_rundbox.js';
import { LADENETZE } from '../../src/boot/laden_netze.js';
import { LADEMALEN } from '../../src/boot/laden_malen.js';

const gleich = (a, b, was) => {
  assert.equal(a.length, b.length, was + ': length');
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i]) && a[i] !== b[i]) assert.fail(`${was}[${i}]: ${a[i]} ≠ ${b[i]}`);
};
test('a rounded box: the same corners, directions, picture coordinates and groups as three’s', () => {
  for (const [w, h, d, s, r] of [[1, 1, 1, 2, 0.1], [0.62, 0.04, 2.31, 1, 0.006], [0.5, 0.45, 0.52, 3, 0.05], [0.02, 0.3, 0.02, 1, 0.5], [2, 0.1, 0.1, 1, 0.05], [1, 2, 3, 0, 0.1]]) {
    const a = new DREI(w, h, d, s, r), b = new RoundedBoxGeometry(w, h, d, s, r);
    for (const k of ['position', 'normal', 'uv']) gleich(b.attributes[k].array, a.attributes[k].array, k + ' of ' + [w, h, d, s, r]);
    assert.equal(!!a.index, !!b.index);
    if (a.index) gleich(b.index.array, a.index.array, 'index');
    assert.deepEqual(b.groups, a.groups); assert.equal(b.type, a.type); assert.deepEqual(b.parameters, a.parameters);
  }
  const x = new RoundedBoxGeometry(1, 2, 3, 1, 0.1), y = new RoundedBoxGeometry(1, 2, 3, 1, 0.1);
  assert.notEqual(x.attributes.normal.array, y.attributes.normal.array); // (each its own numbers: one may be bent later)
});
test('parts joined to one net: the same as unfolding, moving and copying each', () => {
  const zufall = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const T = [], soll = { p: [], n: [], u: [] };
  const G = [new THREE.BoxGeometry(0.3, 1.2, 0.7), new THREE.CylinderGeometry(0.1, 0.2, 1, 9), new RoundedBoxGeometry(0.4, 0.1, 1, 1, 0.01), new THREE.SphereGeometry(0.3, 8, 6).toNonIndexed()];
  // one with packed numbers: three's own way
  const q = new THREE.BoxGeometry(1, 1, 1); q.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(q.attributes.normal.array.map(v => v * 127)), 3, true)); G.push(q);
  for (let k = 0; k < 40; k++) {
    const g = G[k % G.length], m = k % 7 ? new THREE.Matrix4().compose(new THREE.Vector3(zufall() * 9, zufall(), -zufall() * 30), new THREE.Quaternion().setFromEuler(new THREE.Euler(zufall() * 6, zufall() * 6, zufall())), new THREE.Vector3(1 + zufall(), zufall() + 0.1, 1)) : null;
    const e = g.index ? g.toNonIndexed() : g.clone(); if (m) e.applyMatrix4(m);
    const gr = g.groups.length ? g.groups[k % g.groups.length] : { start: 0, count: e.attributes.position.count };
    if (g === q) continue; // (three writes a moved normal back into the packed numbers, the net wants plain ones: only met by models, which are never joined)
    T.push({ g, m, von: gr.start, n: gr.count });
    for (const [a, b, s] of [['p', 'position', 3], ['n', 'normal', 3], ['u', 'uv', 2]]) soll[a].push(...e.attributes[b].array.subarray(gr.start * s, (gr.start + gr.count) * s));
  }
  const ist = LADENETZE.fuege(T);
  for (const k of ['p', 'n', 'u']) gleich(ist[k], new Float32Array(soll[k]), k);
});
test('the kept quality tier holds for this machine and for a while', async () => {
  globalThis.window = globalThis.window || globalThis; globalThis.location = globalThis.location || { search: '' };
  const { LADESTUFE } = await import('../../src/boot/laden_stufe.js');
  const h = { gl: 'ANGLE (Intel, UHD 620)', dpr: 1.5, px: 1280 * 631 }, t = 1.8e12, tag = 86400e3, e = { tier: 'mittel', ms: 31, at: t - tag, ...h };
  assert.ok(LADESTUFE.gilt(e, h, t));
  assert.ok(!LADESTUFE.gilt(e, h, t + 3 * tag), 'a lower tier is tested again after three days');
  assert.ok(LADESTUFE.gilt({ ...e, tier: 'hoch' }, h, t + 12 * tag)); assert.ok(!LADESTUFE.gilt({ ...e, tier: 'hoch' }, h, t + 14 * tag));
  assert.ok(!LADESTUFE.gilt(e, { ...h, gl: 'ANGLE (NVIDIA)' }, t)); assert.ok(!LADESTUFE.gilt(e, { ...h, dpr: 1 }, t)); assert.ok(!LADESTUFE.gilt(e, { ...h, px: 3440 * 1440 }, t));
  assert.ok(LADESTUFE.gilt(e, { ...h, px: h.px * 1.2 }, t)); assert.ok(!LADESTUFE.gilt({ ...e, at: t + tag }, h, t), 'from the future'); assert.ok(!LADESTUFE.gilt({ ...e, tier: 'riesig' }, h, t)); assert.ok(!LADESTUFE.gilt(null, h, t)); assert.ok(!LADESTUFE.gilt({ ...e, ms: null }, h, t));
});
test('grains painted into the pixels: colour, opacity and the share of a corner between pixels', () => {
  const p = 16, L = [[0xff0000, 2, 3, 2, 1], [0x0000ff, 8.5, 8, 1, 1], [0x00ff00, 15.5, 15.5, 3, 3]];
  let k = 0; const D = LADEMALEN.koerner(new Uint8ClampedArray(p * p * 4), p, 0x204060, 0.5, 3, () => L[k++]), at = (x, y) => [...D.slice((y * p + x) * 4, (y * p + x) * 4 + 4)];
  assert.deepEqual(at(0, 0), [0x20, 0x40, 0x60, 255]); assert.deepEqual(at(2, 3), [144, 32, 48, 255]); assert.deepEqual(at(3, 3), at(2, 3)); assert.deepEqual(at(4, 3), at(0, 0)); assert.deepEqual(at(2, 4), at(0, 0));
  assert.deepEqual(at(8, 8), [24, 48, 136, 255]); assert.deepEqual(at(9, 8), at(8, 8)); // (half of each pixel, half as opaque)
  assert.deepEqual(at(15, 15), [28, 88, 84, 255]); // (a quarter of the last one; nothing beyond the edge)
});
test('a copied net: class, corners, groups, parameters as with three’s own clone()', async () => {
  const bogen = new THREE.CatmullRomCurve3([[0, 0, 0], [1, 0.2, 0], [1.4, 1, 0.3]].map(p => new THREE.Vector3(...p))), form = new THREE.Shape([[0, 0], [1, 0], [0.6, 0.8]].map(p => new THREE.Vector2(...p)));
  const eigen = new THREE.BufferGeometry(); eigen.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  const L = [new THREE.BoxGeometry(0.3, 1, 2), new THREE.CylinderGeometry(0.1, 0.2, 1, 7), new THREE.ConeGeometry(0.3, 1, 5), new THREE.SphereGeometry(0.4, 9, 5), new THREE.TubeGeometry(bogen, 6, 0.05, 5), new THREE.PlaneGeometry(2, 1, 2, 2),
    new THREE.LatheGeometry([[0, 0], [0.3, 0.1], [0.2, 0.6]].map(p => new THREE.Vector2(...p)), 6), new THREE.ExtrudeGeometry(form, { depth: 0.2, bevelEnabled: false }), new THREE.IcosahedronGeometry(1, 1), new THREE.TorusGeometry(1, 0.2, 5, 9), eigen, new THREE.InstancedBufferGeometry()];
  L[1].computeBoundingSphere(); L[0].userData.x = 1; L[0].name = 'kiste'; L[3].setDrawRange(0, 12);
  const alt = L.map(g => g.clone()); await import('../../src/boot/laden_klon.js');
  L.push(new RoundedBoxGeometry(0.4, 0.1, 1, 1, 0.01)); alt.push(L.at(-1)); // (its own standard shape differs in the parameters it names)
  L.forEach((g, i) => {
    const a = alt[i], b = g.clone(), w = g.type + ': ';
    assert.notEqual(b, g); assert.equal(b.constructor, g.constructor, w + 'class'); assert.equal(b.type, a.type); assert.equal(b.name, a.name); assert.deepEqual(b.groups, a.groups); assert.deepEqual(b.parameters, a.parameters); assert.deepEqual(b.userData, a.userData);
    assert.deepEqual(b.drawRange, a.drawRange); assert.deepEqual(b.boundingSphere, a.boundingSphere); assert.deepEqual(Object.keys(b.attributes), Object.keys(a.attributes));
    for (const k in a.attributes) { gleich(b.attributes[k].array, a.attributes[k].array, w + k); assert.notEqual(b.attributes[k].array, g.attributes[k].array, w + 'its own numbers'); }
    assert.equal(!!b.index, !!a.index); if (a.index) gleich(b.index.array, a.index.array, w + 'index'); assert.equal(b instanceof THREE.BufferGeometry, true); assert.notEqual(b.uuid, g.uuid); assert.notEqual(b.id, g.id);
  });
  const c = new THREE.CylinderGeometry(1, 1, 1, 6).clone(); c.translate(0, 1, 0); assert.ok(c.attributes.position.getY(0) > 1); c.dispose();
});
