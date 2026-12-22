// natur-baeume (22.12.2026): a crown's light, worked out once (garden/baum_krone.js), and the painted leaf sprays (tools/garten/baum_blatt.mjs).
// Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BAUMKRONE } from '../../src/garden/baum_krone.js';
import { BAUMBLATT } from '../../../tools/garten/baum_blatt.mjs';

// a round crown of leaf cards: n crosses of two, as large as the kit makes them, in a ball of radius R at the height H
function kugel(n = 900, R = 10, H = 20) {
  let s = 7;
  const z = () => (s = (s * 16807) % 2147483647) / 2147483647,
    pos = [],
    uv = [],
    idx = [];
  for (let i = 0; i < n; i++) {
    const r = R * Math.cbrt(z()),
      a = z() * 6.283,
      c = z() * 2 - 1,
      q = Math.sqrt(1 - c * c),
      p = [r * q * Math.cos(a), H + r * c, r * q * Math.sin(a)],
      t = z() * 6.283;
    for (const d of [t, t + 1.5708]) {
      const x = Math.cos(d),
        y = Math.sin(d),
        b = pos.length / 3;
      for (const [u, v] of [
        [-1, 1],
        [-1, 0],
        [1, 0],
        [1, 1],
      ])
        (pos.push(p[0] + u * x, p[1] + v * 2 - 1, p[2] + u * y), uv.push((u + 1) / 2, v));
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

test('the light in a crown: dark in the middle, open at the edge, most open at the top; it comes from outside', () => {
  const F = BAUMKRONE.licht(kugel()),
    q = [0, 0, 0, 0],
    at = (x, y, z) => F.probe(x, y, z, q).slice(),
    mitte = at(0, 20, 0),
    oben = at(0, 29.5, 0),
    unten = at(0, 10.5, 0),
    seite = at(9.5, 20, 0);
  assert.ok(mitte[0] < 0.35 * oben[0], `${mitte[0]} ${oben[0]}`);
  assert.ok(oben[0] > unten[0] && seite[0] > mitte[0] * 1.8);
  assert.ok(oben[2] > 0 && Math.abs(oben[2]) > 3 * Math.hypot(oben[1], oben[3]), 'above: from above');
  assert.ok(seite[1] > 0 && seite[1] > 2 * Math.abs(seite[3]), 'at the side: from that side');
});

test('the leaves: normals of length 1 pointing out of the crown, tips lighter and yellower than the hollow, the same every time', () => {
  const g = kugel(),
    F = BAUMKRONE.licht(g);
  BAUMKRONE.laub(g, F);
  const P = g.attributes.position,
    N = g.attributes.normal,
    C = g.attributes.color;
  let aus = 0,
    n = 0;
  const innen = [0, 0, 0, 0],
    aussen = [0, 0, 0, 0];
  for (let i = 0; i < P.count; i++) {
    const d = [P.getX(i), P.getY(i) - 20, P.getZ(i)],
      r = Math.hypot(...d);
    assert.ok(Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1) < 1e-4);
    if (r > 6) ((aus += (d[0] * N.getX(i) + d[1] * N.getY(i) + d[2] * N.getZ(i)) / r), n++);
    const S = r < 4 ? innen : r > 8 && d[1] > 3 ? aussen : null;
    if (S) ((S[0] += C.getX(i)), (S[1] += C.getY(i)), (S[2] += C.getZ(i)), S[3]++);
    for (const v of [C.getX(i), C.getY(i), C.getZ(i)]) assert.ok(v > 0.1 && v < 2.2, 'factor ' + v);
  }
  assert.ok(aus / n > 0.75, 'outwards ' + aus / n);
  const m = S => S.slice(0, 3).map(v => v / S[3]),
    a = m(aussen),
    b = m(innen);
  assert.ok(a[1] > 1.6 * b[1], `lighter ${a} ${b}`);
  assert.ok(a[0] / a[2] > 1.3 * (b[0] / b[2]), `yellower ${a} ${b}`);
  const g2 = kugel();
  BAUMKRONE.laub(g2, BAUMKRONE.licht(g2));
  assert.deepEqual(Array.from(g2.attributes.color.array.slice(0, 300)), Array.from(C.array.slice(0, 300)));
});

test('the bark: the foot spreads into roots, moss is green, the trunk above stays as it is', () => {
  // a trunk of 9 rings and 8 sides, 40 high, as the kit builds it (branchMeta: first vertex, rings, sides, level)
  const pos = [];
  for (let i = 0; i <= 8; i++)
    for (let k = 0; k <= 8; k++) pos.push(Math.cos((k * Math.PI) / 4), i * 5, Math.sin((k * Math.PI) / 4));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  BAUMKRONE.rinde(g, [[0, 8, 8, 0]], BAUMKRONE.licht(kugel(400, 10, 60)), 90, { fuss: 0.6, moos: 1 });
  const P = g.attributes.position,
    C = g.attributes.color,
    r = i => Math.hypot(P.getX(i), P.getZ(i));
  let unten = 0;
  for (let k = 0; k < 8; k++) unten += r(k) / 8;
  assert.ok(unten > 1.35 && unten < 1.9, 'root flare ' + unten);
  for (let k = 0; k < 8; k++) assert.ok(Math.abs(r(5 * 9 + k) - 1) < 1e-6, 'above the foot nothing moves');
  let gruen = 0;
  for (let i = 0; i < 18; i++) if (C.getY(i) > C.getX(i) * 1.1 && C.getY(i) > C.getZ(i) * 1.2) gruen++;
  assert.ok(gruen >= 4, 'moss at the foot: ' + gruen);
});

test('a leaf spray: a card full of leaves with air round it, its foot in the middle of the lower edge; every recipe has its picture', () => {
  // a made-up twig: a stem with round leaves
  const w = 96,
    d = new Uint8ClampedArray(w * w * 4);
  for (let y = 0; y < w; y++)
    for (let x = 0; x < w; x++) {
      const v = 1 - y / w,
        blatt = v > 0.2 && Math.hypot(((x + 8) % 24) - 12, ((y + 5) % 20) - 10) < 8 && Math.abs(x - w / 2) < 34 * v + 6;
      if (blatt || Math.abs(x - w / 2) < 1.5) d.set(blatt ? [210, 160, 40, 255] : [80, 60, 40, 255], (y * w + x) * 4);
    }
  for (const n of Object.keys(BAUMBLATT.ARTEN)) {
    const S = BAUMBLATT.male(n, { w, h: w, d });
    assert.equal(S.d.length, 512 * 512 * 4);
    let voll = 0,
      fussLinks = 0,
      fuss = 0;
    for (let y = 0; y < 512; y += 2) for (let x = 0; x < 512; x += 2) if (S.d[(y * 512 + x) * 4 + 3] > 127) voll++;
    for (let x = 0; x < 512; x++) if (S.d[(511 * 512 + x) * 4 + 3] > 127) x > 200 && x < 312 ? fuss++ : fussLinks++;
    voll /= 256 * 256;
    assert.ok(voll > 0.15 && voll < 0.8, n + ' covered ' + voll);
    assert.ok(fuss > 0, n + ': the stem reaches the foot of the card');
  }
  const g = BAUMBLATT.gruen(220, 170, 40);
  assert.ok(g[1] > g[0] * 1.2 && g[1] > g[2] * 2, 'a yellow leaf turns green: ' + g);
  assert.deepEqual(BAUMBLATT.gruen(70, 62, 55), [70, 62, 55], 'wood stays wood');
});
