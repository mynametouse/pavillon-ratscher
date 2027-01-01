// planer/tempo: a photo that comes later is one neutral pixel until then (grund/tempo/fein.js) – for the texture and for every copy of it
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.window = { SITE: { tempo: true } };
const { FEIN } = await import('../../src/grund/tempo/fein.js');

const foto = { width: 1024, height: 1024 };
const weg = t => {
  let n = 0;
  t.addEventListener('dispose', () => n++);
  return () => n;
};

test('until the photo comes a relief is flat and a shine even – never black, never a mirror', () => {
  const pixel = art => [...FEIN.leer(art).image.data];
  assert.deepEqual(pixel('n'), [128, 128, 255, 255]);
  assert.equal(pixel('o')[0], 255); // no corner is darkened
  assert.equal(pixel('o')[2], 0); // nothing is metal
  assert.ok(pixel('o')[1] > 200); // and nothing mirrors
  assert.ok(FEIN.leer('n').version > 0, 'it is uploaded like any picture');
});

test('the kind follows from the name of the file; a colour is none: nothing stands in for it', () => {
  assert.equal(FEIN.art('tex/lawn_nrm.jpg'), 'n');
  assert.equal(FEIN.art('tree/birch_normal_1k.jpg'), 'n');
  assert.equal(FEIN.art('tex/lawn_orm.webp'), 'o');
  assert.equal(FEIN.art('tree/oak_ao_1k.jpg'), 'o');
  assert.equal(FEIN.art('tree/oak_roughness_1k.jpg'), 'o');
  assert.equal(FEIN.art('tex/lawn_col.jpg'), '');
  assert.equal(FEIN.art('tree/oak_color_1k.jpg'), '');
});

test('the photo reaches the copies made meanwhile, and the pixel gives its place on the card back', () => {
  const t = FEIN.leer('n'),
    k = t.clone(),
    kk = k.clone();
  k.repeat.set(0.5, 0.25);
  const W = [t, k, kk].map(weg),
    V = [t, k, kk].map(q => q.version);
  assert.deepEqual(FEIN.da(t, foto), [t, k, kk], 'who wears it now');
  for (const [i, q] of [t, k, kk].entries()) {
    assert.equal(q.image, foto);
    assert.ok(q.version > V[i], 'marked for upload');
    assert.equal(W[i](), 1, 'its one-pixel storage is given back first');
  }
  assert.deepEqual(k.repeat.toArray(), [0.5, 0.25]);
});

test('a copy made after the photo is an ordinary one; other textures are none of its business', () => {
  const t = FEIN.leer('o');
  FEIN.da(t, foto);
  const k = t.clone(),
    n = weg(k);
  assert.equal(k.image, foto);
  assert.equal(FEIN.wartet(t), false);
  assert.deepEqual(FEIN.da(t, foto), []); // twice: nothing happens
  assert.equal(n(), 0);
  const fremd = new THREE.Texture(foto).clone();
  assert.equal(fremd.image, foto);
  assert.equal(FEIN.wartet(fremd), false);
});

// 31.12.2026: photos nobody needs are not fetched; whoever is about to be drawn asks (three reads this property just before it binds a picture)
test('a colour says that it is wanted when the card is to draw with it, in any copy, and shows its mean colour until the photo is there', () => {
  const gefragt = [],
    punkte = [];
  FEIN.gefragt = t => !!gefragt.push(t);
  FEIN.tupfer = (t, ton) => punkte.push(ton);
  const t = FEIN.farbe(new THREE.Texture(), 0x9a7853),
    k = t.clone();
  assert.deepEqual([gefragt.length, ...punkte], [0, 0x9a7853, 0x9a7853]);
  assert.equal(FEIN.ton(k), 0x9a7853);
  assert.equal(k.isRenderTargetTexture, true); // (nothing to send up: three takes what lies on the card, without a complaint)
  assert.equal(k.isRenderTargetTexture, true);
  assert.deepEqual(gefragt, [k], 'it says so once');
  t.source.data = foto;
  assert.equal(k.isRenderTargetTexture, false);
  assert.ok('value' in Object.getOwnPropertyDescriptor(k, 'isRenderTargetTexture'), 'from now on an ordinary picture');
});
test('a relief asks, too, but not before its time; its pixel goes up like any picture', () => {
  let zeit = false,
    n = 0;
  FEIN.gefragt = () => (n++, zeit);
  const t = FEIN.leer('n');
  assert.equal(t.isRenderTargetTexture, false);
  zeit = true;
  assert.equal(t.isRenderTargetTexture, false);
  assert.equal(t.isRenderTargetTexture, false);
  assert.equal(n, 2);
});
