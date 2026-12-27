// planer/tempo: everything that wears a photo shares one shader program (grund/tempo/foto.js) – the numbers of a wall or a roof are uniforms, not text
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FOTO } from '../../src/grund/tempo/foto.js';

const bild = () => new THREE.Texture();
const stoff = () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: bild(), normalMap: bild() });
  m.roughnessMap = m.aoMap = bild();
  return m;
};
// what three would compile: the text of its own shader after the material's changes, and the values handed to it
const text = m => {
  const sh = { ...THREE.ShaderLib.standard, uniforms: {} };
  m.onBeforeCompile(sh);
  return sh;
};

test('walls and roofs with different numbers have one key and one text', () => {
  const putz = FOTO.kleide(stoff(), { mittel: [0.41, 0.367, 0.349], kraft: 0.45 }),
    ziegel = FOTO.kleide(stoff(), { bunt: 0.75 }),
    a = text(putz),
    b = text(ziegel);
  assert.equal(putz.customProgramCacheKey(), ziegel.customProgramCacheKey());
  assert.equal(a.fragmentShader, b.fragmentShader);
  assert.notDeepEqual(a.uniforms.uFoto.value, b.uniforms.uFoto.value);
  assert.notEqual(a.fragmentShader, THREE.ShaderLib.standard.fragmentShader, 'the photo is divided by its mean');
});

test('a mean of its own, how strong and how colourful reach the shader; without a mean it is read from the picture', () => {
  const u = text(FOTO.kleide(stoff(), { mittel: [0.4, 0.3, 0.2], kraft: 0.45, bunt: 0 })).uniforms;
  assert.deepEqual(
    [...u.uFoto.value].map(v => +v.toFixed(3)),
    [0.4, 0.3, 0.2, 0.45]
  );
  assert.equal(u.uFotoB.value, 0);
  assert.equal(text(FOTO.kleide(stoff(), {})).uniforms.uFoto.value[0], 0);
});

test('a plain material with a photo, its relief and its shine joins them and looks as before', () => {
  const m = stoff(),
    u = text(FOTO.auch(m)).uniforms;
  assert.equal(m.customProgramCacheKey(), FOTO.kleide(stoff(), {}).customProgramCacheKey());
  assert.deepEqual([...u.uFoto.value], [1, 1, 1, 1]); // the photo as it is
  assert.equal(u.uFotoB.value, 1);
});

test('a material with a shader of its own, or without one of the pictures, is left alone', () => {
  const eigen = stoff(),
    ohne = stoff();
  const f = (eigen.onBeforeCompile = () => {});
  ohne.normalMap = null;
  assert.equal(FOTO.auch(eigen).onBeforeCompile, f);
  assert.equal(FOTO.auch(ohne).onBeforeCompile, THREE.Material.prototype.onBeforeCompile);
});

test('a picture without relief or shine gets plain white ones: bricks reckoned in the page join, too', () => {
  const m = new THREE.MeshStandardMaterial({ map: bild(), normalMap: bild(), roughness: 0.88 });
  FOTO.weiss(THREE, m);
  assert.ok(m.roughnessMap && m.roughnessMap === m.aoMap);
  assert.deepEqual([...m.roughnessMap.image.data], [255, 255, 255, 255]);
  assert.equal(m.roughness, 0.88);
});

test('panes, rooms and the glass of a roof share one program, too: what glows at night and how is a number', () => {
  const m = () => new THREE.MeshStandardMaterial({ vertexColors: true }),
    u = { value: 0.5 },
    [scheibe, zimmer, dach] = ['scheibe', 'zimmer', 'dach'].map(art => FOTO.abend(m(), u, art)),
    T = [scheibe, zimmer, dach].map(text);
  assert.equal(new Set([scheibe, zimmer, dach].map(q => q.customProgramCacheKey())).size, 1);
  assert.equal(new Set(T.map(t => t.fragmentShader)).size, 1);
  assert.deepEqual(scheibe.defines, dach.defines);
  assert.deepEqual(
    T.map(t => t.uniforms.uFarbe.value),
    [0, 1, 2]
  );
  assert.ok(
    T.every(t => t.uniforms.uAbend === u),
    'the evening reaches all of them'
  );
});
