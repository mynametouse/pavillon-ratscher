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
    u = text(FOTO.auch(THREE, m)).uniforms;
  assert.equal(m.customProgramCacheKey(), FOTO.kleide(stoff(), {}).customProgramCacheKey());
  assert.deepEqual([...u.uFoto.value], [1, 1, 1, 1]); // the photo as it is
  assert.equal(u.uFotoB.value, 1);
});

test('a material with a shader of its own, and one that lets something through, is left alone', () => {
  const eigen = stoff(),
    f = (eigen.onBeforeCompile = () => {});
  assert.equal(FOTO.auch(THREE, eigen).onBeforeCompile, f);
  for (const o of [
    { transparent: true },
    { alphaTest: 0.4 },
    { alphaMap: bild() },
    { side: THREE.DoubleSide },
    { vertexColors: false },
  ]) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
    assert.equal(
      FOTO.auch(THREE, m).onBeforeCompile,
      THREE.Material.prototype.onBeforeCompile,
      JSON.stringify(Object.keys(o))
    );
    assert.equal(m.normalMap, null);
  }
});

// what three makes a program of besides the text: which pictures there are, and the switches of the material
const passt = (a, b) => {
  for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap', 'metalnessMap', 'alphaMap', 'emissiveMap', 'bumpMap'])
    assert.equal(!!a[k], !!b[k], k);
  for (const k of ['side', 'transparent', 'alphaTest', 'vertexColors', 'flatShading', 'type'])
    assert.equal(a[k], b[k], k);
  assert.deepEqual(a.defines, b.defines);
  assert.equal(a.customProgramCacheKey(), b.customProgramCacheKey());
  assert.equal(text(a).fragmentShader, text(b).fragmentShader);
  assert.deepEqual(Object.keys(text(a).uniforms).sort(), Object.keys(text(b).uniforms).sort());
};

test('paint and zinc, which have no picture at all, wear the program of the walls: white pictures that count for nothing', () => {
  const putz = FOTO.kleide(stoff(), { mittel: [0.41, 0.367, 0.349] }),
    lack = FOTO.auch(THREE, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
  passt(lack, putz);
  assert.equal(text(lack).uniforms.uFoto.value[3], 0, 'the picture has no say');
  assert.deepEqual([lack.normalScale.x, lack.normalScale.y], [0, 0], 'no relief');
  assert.equal(lack.roughness, 0.5);
  assert.deepEqual([...lack.map.image.data], [255, 255, 255, 255]);
});

test('glass, the rooms behind it and the glass of a roof wear it too: what glows at night and how is a number', () => {
  const putz = FOTO.kleide(stoff(), {}),
    u = { value: 0.5 },
    [scheibe, zimmer, dach] = ['scheibe', 'zimmer', 'dach'].map(art =>
      FOTO.abend(THREE, new THREE.MeshStandardMaterial({ vertexColors: true }), u, art)
    );
  for (const m of [scheibe, zimmer, dach]) {
    passt(m, putz);
    assert.equal(text(m).uniforms.uAbend, u, 'the evening reaches it');
    assert.equal(text(m).uniforms.uFoto.value[3], 0);
  }
  assert.deepEqual(
    [scheibe, zimmer, dach, putz].map(m => text(m).uniforms.uFarbe.value),
    [0, 1, 2, 1]
  );
  assert.equal(text(putz).uniforms.uAbend.value, 0, 'a wall never glows');
});

test('a wall of leaves seen from afar wears it too: how little it shines and how much light comes through are numbers', () => {
  const putz = FOTO.kleide(stoff(), {}),
    laub = FOTO.kleide(FOTO.weiss(THREE, new THREE.MeshStandardMaterial({ vertexColors: true, map: bild() })), {
      mittel: [1, 1, 1],
      blatt: [0.2, 2.2],
    });
  passt(laub, putz);
  assert.deepEqual(
    [...text(laub).uniforms.uBlatt.value].map(v => +v.toFixed(3)),
    [0.2, 2.2]
  );
  assert.deepEqual([...text(putz).uniforms.uBlatt.value], [1, 1]);
});

test('a picture without relief or shine gets plain white ones: bricks reckoned in the page join, too', () => {
  const m = new THREE.MeshStandardMaterial({ map: bild(), normalMap: bild(), roughness: 0.88 });
  FOTO.weiss(THREE, m);
  assert.ok(m.roughnessMap && m.roughnessMap === m.aoMap);
  assert.deepEqual([...m.roughnessMap.image.data], [255, 255, 255, 255]);
  assert.equal(m.roughness, 0.88);
});
