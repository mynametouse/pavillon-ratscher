// the simple view's light (boot/einfach.js) in three's own programs: where the light begins and ends is found in the text three makes, so a new three that words it differently is noticed here
import test from 'node:test';
import assert from 'node:assert/strict';
import { ShaderChunk, ShaderLib } from 'three';
import { EINFACH } from '../../src/boot/einfach.js';

const ganz = t => t.replace(/^[ \t]*#include +<([\w./]+)>/gm, (m, n) => ganz(ShaderChunk[n]));
const LAMPEN =
  'uniform HemisphereLight hemisphereLights[ 1 ];\nuniform DirectionalLight directionalLights[ 2 ];\nuniform sampler2D directionalShadowMap[ 1 ];\n';
const F = LAMPEN + ganz(ShaderLib.physical.fragmentShader);

test('the physical light is replaced by the short one, all that comes before and after stays', () => {
  const k = EINFACH.text(F),
    a = F.indexOf('PhysicalMaterial material;'),
    e = F.indexOf('vec3 outgoingLight');
  assert.ok(a > 0 && e > a);
  assert.equal(k.slice(0, a), F.slice(0, a));
  assert.ok(k.endsWith(F.slice(F.indexOf(';', e) + 1)));
  assert.ok(!k.includes('PhysicalMaterial material;') && k.includes('vec3 outgoingLight = diffuseColor.rgb'));
});
test('the numbers of the lamps are read from the program itself, three has written them in the place of the names', () => {
  const k = EINFACH.text(F).slice(F.indexOf('PhysicalMaterial material;'));
  assert.ok(/#if 1 > 0\s+o3L \+= getHemisphereLightIrradiance/.test(k));
  assert.ok(/#if 2 > 0\s+float o3S/.test(k));
  assert.ok(/#if defined\( USE_SHADOWMAP \) && 1 > 0/.test(k));
  assert.ok(/#if 0 > 0\s+IncidentLight o3P/.test(k)); // (no lamp, no loop over lamps)
});
test('lacquer and cloth no longer count after the short light: what they would add is no longer reckoned', () => {
  const k = EINFACH.text(F),
    nach = k.slice(k.indexOf('vec3 outgoingLight'));
  assert.ok(nach.indexOf('#undef USE_CLEARCOAT') < nach.indexOf('#ifdef USE_CLEARCOAT'));
  assert.ok(nach.indexOf('#undef USE_SHEEN') < nach.indexOf('#ifdef USE_SHEEN'));
});
test('what is written after the light finds the place and the direction of the look under three’s names (the water of a pond)', () => {
  const k = EINFACH.text(F).slice(F.indexOf('PhysicalMaterial material;'));
  for (const n of ['geometryPosition', 'geometryNormal', 'geometryViewDir'])
    assert.ok(new RegExp(`vec3 ${n} = `).test(k), n);
  assert.ok(F.indexOf('ReflectedLight reflectedLight') < F.indexOf('PhysicalMaterial material;')); // (this one stands before the light and stays)
});
test('a program without that light stays as it is', () => {
  for (const n of ['basic', 'depth', 'background', 'sprite']) {
    const t = ganz(ShaderLib[n].fragmentShader);
    assert.equal(EINFACH.text(t), t, n);
  }
});
