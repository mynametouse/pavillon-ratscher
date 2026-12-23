// natur-baeume (22.12.2026): a crown's light, worked out once (garden/baum_krone.js), and the painted leaf sprays (tools/garten/baum_blatt.mjs).
// Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { BAUMKRONE } from '../../src/garden/baum_krone.js';
import { BAUMAPFEL } from '../../src/garden/baum_apfel.js';
import { BAUMARTEN } from '../../src/garden/baum_arten.js';
import { BAUMJUNG } from '../../src/garden/baum_jung.js';
import { BAUMLICHT } from '../../src/garden/baum_licht.js';
import { LAUBREIN } from '../../src/garden/laub_jahr_rein.js';
import { BAUMBLATT } from '../../../tools/garten/baum_blatt.mjs';
import { OBSTKARTEN } from '../../../tools/garten/obst_karten.mjs';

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
    for (const v of [C.getX(i), C.getY(i), C.getZ(i)]) assert.ok(v > 0.1 && v < 2.6, 'factor ' + v);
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

test('the bark: the foot swings out into roots, moss is green there, the trunk above stays as it is; knot holes are dark', () => {
  // a trunk of 9 rings and 8 sides, 40 high, as the kit builds it (branchMeta: first vertex, rings, sides, level)
  const pos = [],
    nor = [],
    uv = [],
    idx = [];
  for (let i = 0; i <= 8; i++)
    for (let k = 0; k <= 8; k++) {
      const c = Math.cos((k * Math.PI) / 4),
        s = Math.sin((k * Math.PI) / 4);
      (pos.push(c, i * 5, s), nor.push(c, 0, s), uv.push(k / 8, i % 2));
      if (i < 8 && k < 8) {
        const a = i * 9 + k;
        idx.push(a, a + 9, a + 1, a + 1, a + 9, a + 10);
      }
    }
  const g = new THREE.BufferGeometry(),
    META = [[0, 8, 8, 0]],
    H = 90;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const n0 = g.attributes.position.count;
  BAUMKRONE.wurzel(g, META, H, 0.6, 5);
  BAUMKRONE.rinde(g, BAUMKRONE.licht(kugel(400, 10, 60)), H, { moos: 1 });
  const n1 = g.attributes.position.count;
  BAUMKRONE.knoten(g, META, H, 2);
  const P = g.attributes.position,
    N = g.attributes.normal,
    C = g.attributes.color,
    r = i => Math.hypot(P.getX(i), P.getZ(i));
  for (let i = 0; i < n0; i++) assert.ok(Math.abs(r(i) - 1) < 1e-6, 'the trunk itself does not move');
  let weit = 0,
    eng = 9;
  for (let i = n0; i < n1; i++) {
    assert.ok(r(i) > 1 && r(i) < 3.2, 'the skirt lies round the trunk ' + r(i));
    assert.ok(Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1) < 1e-4);
    assert.ok(N.getX(i) * P.getX(i) + N.getZ(i) * P.getZ(i) > 0, 'its normals point outwards');
    if (Math.abs(P.getY(i)) < 0.01) ((weit = Math.max(weit, r(i))), (eng = Math.min(eng, r(i))));
  }
  assert.ok(weit > 1.7 && eng < 1.45, `roots stand out from the trunk on the ground: ${eng} … ${weit}`);
  let gruen = 0;
  for (let i = n0; i < n1; i++) if (C.getY(i) > C.getX(i) * 1.1 && C.getY(i) > C.getZ(i) * 1.2) gruen++;
  assert.ok(gruen >= 12, 'moss at the foot: ' + gruen);
  let dunkel = 0;
  for (let i = n1; i < P.count; i++) {
    if (C.getX(i) < 0.1) dunkel++;
    assert.ok(P.getY(i) > 0.04 * H && P.getY(i) < 0.32 * H && r(i) > 0.9 && r(i) < 1.3, 'a knot sits on the trunk');
  }
  assert.ok(dunkel >= 20, 'two dark hollows');
  assert.equal(g.index.count % 3, 0);
  assert.ok(Math.max(...g.index.array) < P.count);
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
    // (a bare twig is thin: what counts is that it is there)
    assert.ok(voll > (n === 'reisig' ? 0.05 : 0.15) && voll < 0.8, n + ' covered ' + voll);
    assert.ok(fuss > 0, n + ': the stem reaches the foot of the card');
  }
  const g = BAUMBLATT.gruen(220, 170, 40);
  assert.ok(g[1] > g[0] * 1.2 && g[1] > g[2] * 2, 'a yellow leaf turns green: ' + g);
  assert.deepEqual(BAUMBLATT.gruen(70, 62, 55), [70, 62, 55], 'wood stays wood');
});

test('the old apple tree’s crown: sprays on the model’s own boughs, inside the crown, none on the bare trunk', () => {
  const L = BAUMAPFEL.orte();
  assert.ok(L.length > 400 && L.length < 600, 'sprays ' + L.length);
  for (const [x, y, z, dx, dy, dz, g] of L) {
    assert.ok(Math.abs(x) < 2.3 && y > 1.1 && y < 3.5 && z > -1.2 && z < 3.1, `in the crown ${x} ${y} ${z}`);
    assert.ok(Math.abs(Math.hypot(dx, dy, dz) - 1) < 0.03 && g > 0.5 && g <= 1.01);
  }
  const K = BAUMAPFEL.krone({ gross: 0.44 }),
    P = K.attributes.position;
  assert.equal(K.index.count / 6, 2 * L.length, 'two crossed cards a spray');
  assert.equal(P.count, 8 * L.length);
  // a card's foot sits at its place on the bough
  L.forEach(([x, y, z], i) => {
    const q = i * 8,
      f = [1, 2].map(k => [P.getX(q + k), P.getY(q + k), P.getZ(q + k)]),
      m = [0, 1, 2].map(k => (f[0][k] + f[1][k]) / 2);
    assert.ok(Math.hypot(m[0] - x, m[1] - y, m[2] - z) < 0.08, 'foot of spray ' + i);
  });
  assert.deepEqual(
    Array.from(BAUMAPFEL.krone({ gross: 0.44 }).attributes.position.array.slice(0, 60)),
    Array.from(P.array.slice(0, 60)),
    'the same every time'
  );
});

test('the model’s boughs: what hangs together stays, crumbs in the air go', () => {
  // two boughs of forty small pieces each that touch end to end, and three crumbs a hand's width off
  const pos = [],
    idx = [],
    stueck = (x, y, z) => {
      const b = pos.length / 3;
      pos.push(x, y, z, x + 0.06, y, z, x + 0.03, y + 0.02, z, x + 0.03, y, z + 0.02);
      idx.push(b, b + 1, b + 2, b, b + 1, b + 3);
    };
  for (let i = 0; i < 40; i++) (stueck(i * 0.06, 1, 0), stueck(i * 0.06, 2, 0.3));
  for (let i = 0; i < 3; i++) stueck(1 + i * 0.4, 1.5, 0.15);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  assert.equal(BAUMAPFEL.ohneLose(g), 6);
  assert.equal(g.index.count / 3, 160);
  assert.equal(BAUMAPFEL.ohneLose(g), 0, 'done once, nothing is left to take');
});

test('the kinds: every one has a size, a leaf picture that is there, days of its own if it loses its leaves', () => {
  const da = f => fs.existsSync(new URL('../../extra/natur-baeume/dist/tree/' + f + '.webp', import.meta.url)),
    keys = BAUMARTEN.LISTE.map(k => k.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const k of [
    'oakA',
    'oakB',
    'ash',
    'aspen',
    'pine',
    'apple',
    'alder',
    'birke',
    'kirsche',
    'weide',
    'bushA',
    'bushB',
    'bushC',
    'bushD',
  ])
    assert.ok(keys.includes(k), k);
  for (const K of BAUMARTEN.LISTE) {
    const o = {
      branch: {
        angle: {},
        children: {},
        start: {},
        gnarliness: {},
        length: {},
        radius: {},
        sections: {},
        segments: {},
        taper: {},
      },
      leaves: {},
      bark: {},
    };
    K.mod(o);
    assert.ok(K.hoch > 1 && K.hoch < 20, K.key);
    assert.ok(o.leaves.type === 'pine' || da(o.leaves.type), K.key + ' ' + o.leaves.type);
    assert.ok(K.key === 'pine' || LAUBREIN.ARTEN[K.key], K.key + ' has its days');
    assert.equal(K.viertel != null, /hecke/.test(o.leaves.type), K.key);
  }
  // … and what the planner plants wears pictures that are there, too
  for (const [k, mod] of Object.entries(BAUMARTEN.PLANER)) {
    const o = { leaves: {}, bark: {}, branch: {} };
    mod(o);
    assert.ok(/^gp-/.test(k) && da(o.leaves.type), k);
  }
  // a quarter of a picture: the card stays inside it
  for (let i = 0; i < 4; i++) {
    const g = new THREE.PlaneGeometry(1, 1);
    BAUMARTEN.viertel(g, i);
    const U = g.attributes.uv;
    for (let k = 0; k < 4; k++) {
      assert.ok(U.getX(k) > (i % 2) / 2 && U.getX(k) < (i % 2) / 2 + 0.5);
      assert.ok(U.getY(k) > (i < 2 ? 0.5 : 0) && U.getY(k) < (i < 2 ? 1 : 0.5));
    }
  }
});

test('blossom and fruit: cherry before apple, blossom while the leaves are coming, no fruit in blossom time; the pictures are there', () => {
  const { bild, BILDER, zustand } = LAUBREIN,
    tage = (art, was) => Array.from({ length: 365 }, (_, i) => i + 1).filter(d => (bild(d, art) || {}).was === was);
  assert.ok(tage('kirsche', 'bluete')[0] < tage('apple', 'bluete')[0]);
  assert.ok(tage('kirsche', 'frucht').at(-1) < tage('apple', 'frucht')[0], 'cherries in summer, apples after');
  for (const art of ['kirsche', 'apple'])
    for (const d of tage(art, 'bluete')) {
      assert.equal(zustand(d, art).phase, 'austrieb', art + ' ' + d);
      assert.ok(bild(d, art).voll > 0.8);
    }
  for (const [art, B] of Object.entries(BILDER))
    for (const b of B) {
      assert.ok(b.von < b.bis && zustand(b.von, art).sichtbar, art);
      assert.ok(
        fs.existsSync(new URL('../../extra/natur-baeume/dist/tree/' + b.bild + '.webp', import.meta.url)),
        b.bild
      );
    }
  assert.equal(bild(15, 'apple'), null);
  assert.equal(bild(172, 'oakA'), null);
});

test('the leaves on the ground: they fall while the crown thins, turn dull in December and are gone before the grass grows', () => {
  const { fallTag, streu, zustand } = LAUBREIN;
  for (const art of ['oakA', 'ash', 'birke', 'kirsche', 'bushC']) {
    assert.ok(fallTag(art, 0) < fallTag(art, 0.5) && fallTag(art, 0.5) < fallTag(art, 1));
    assert.ok(
      zustand(fallTag(art, 0.2) + 1, art).phase === 'herbst',
      art + ': the first leaves fall from a crown in its colours'
    );
  }
  assert.deepEqual(streu(172), { frisch: 0, alt: 0 });
  assert.ok(streu(310).frisch === 1 && streu(310).alt === 0);
  assert.ok(streu(340).frisch < 1 && streu(340).alt > 0);
  assert.ok(streu(15).frisch < 1e-9 || streu(15).alt > 0.9);
  assert.equal(streu(100).alt, 0);
  for (let d = 271; d < 365; d++) assert.ok(Math.abs(streu(d + 1).alt - streu(d).alt) < 0.06, 'no jump ' + d);
});

test('the leaf material: every line of it finds its place in three’s shader; the still picture’s darkness finds the leaves', () => {
  const { vertexShader, fragmentShader } = THREE.ShaderLib.physical,
    sh = { uniforms: {}, vertexShader, fragmentShader },
    m = BAUMLICHT.blatt(new THREE.MeshStandardMaterial(), { px: 512 });
  m.onBeforeCompile(sh);
  const F = sh.fragmentShader,
    ort = t => {
      const i = F.indexOf(t);
      assert.ok(i >= 0, t);
      return i;
    };
  assert.ok(sh.vertexShader.includes('attribute vec4 karte;') && sh.vertexShader.includes('transformed += karte.xyz'));
  // its own light after three's, before the main part; the leaf's normal, the light through it, the mark at the very end
  assert.ok(ort('#include <lights_physical_pars_fragment>') < ort('#define RE_Direct lbLampe'));
  assert.ok(
    ort('#define RE_IndirectSpecular lbHimmel') < ort('float lbHash(') && ort('float lbHash(') < ort('void main() {')
  );
  assert.ok(ort('lbKorn.x + lbKorn.y') < ort('normal = normalize( vNormal )'));
  assert.ok(ort('#include <lights_fragment_end>') < ort('directionalLights[ 0 ].color'));
  assert.ok(ort('#include <opaque_fragment>') < ort('gl_FragColor.a = lbMarke'));
  for (const u of ['lbPx', 'lbWeit', 'lbFlach', 'lbKorn', 'lbMarke']) assert.ok(sh.uniforms[u], u);
  assert.equal(BAUMLICHT.MARKE.value, 1, 'solid but for that pass');
  // n8ao lays its darkness over the picture where garden/baum_ao.js puts its line (a new version of it that does not is noticed here)
  const lies = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'),
    ao = lies('../../node_modules/n8ao/dist/N8AO.js'),
    zeile = /ORT = '([^']+)'/.exec(lies('../../src/garden/baum_ao.js'))[1];
  assert.ok(ao.includes(zeile) && ao.includes('vec4 sceneTexel = texture2D(sceneDiffuse, vUv);'), zeile);
  // … and the mark does not leave that pass (the canvas would take it for how solid a leaf is)
  assert.match(lies('../../src/garden/baum_ao.js'), /sceneTexel\.a = 1\.0;/);
});

test('a picture’s mean colour as the leaf material shows it: grey stays grey, a green is less of a poster’s, the tint comes out again', () => {
  const nah = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
  assert.ok(nah(BAUMLICHT.satt([0.4, 0.4, 0.4]), [0.4, 0.4, 0.4]));
  const g = BAUMLICHT.satt([0.1, 0.17, 0.02]);
  assert.ok(g[1] < 0.17 && g[2] > 0.02 && g[1] > g[0] && g[0] > g[2], g.join(' '));
  const t = [0.6, 0.8, 0.4],
    u = BAUMLICHT.satt([0.1, 0.17, 0.02], t).map((v, i) => v * t[i]),
    v = [0.06, 0.136, 0.008],
    l = 0.3 * v[0] + 0.6 * v[1] + 0.1 * v[2];
  assert.ok(Math.abs(0.3 * u[0] + 0.6 * u[1] + 0.1 * u[2] - l) < 1e-9 && u[2] > v[2], 'as bright as before');
});

test('the young trees of today: hundreds of small leaves on fine twigs, inside their old place, the same every time; bare in winter', () => {
  for (const [art, h] of [
    ['red', 1.9],
    ['berry', 1.5],
    ['apple', 2],
    ['yellow', 1.7],
  ]) {
    const B = BAUMJUNG.baum(art, h),
      p = B.laub.attributes.position;
    assert.ok(B.blaetter > 450 && B.blaetter < 1200, art + ' ' + B.blaetter);
    assert.equal(
      B.laub.index.count,
      B.blaetter * 12,
      'four triangles a leaf: a share of the net is a share of the leaves'
    );
    assert.ok((B.holz.index.count + B.laub.index.count) / 3 < 9000, art);
    let aussen = 0,
      hoch = 0;
    for (let i = 0; i < p.count; i++) {
      aussen = Math.max(aussen, Math.hypot(p.getX(i), p.getZ(i)));
      hoch = Math.max(hoch, p.getY(i));
      assert.ok(p.getY(i) > 0.1, 'no leaf in the earth');
    }
    // (the earth round it is 0.6 m wide: the thing takes no more room in the garden than before)
    assert.ok(aussen < 0.62 && hoch > h * 0.95 && hoch < h * 1.12, `${art} ${aussen} ${hoch}`);
    // leaves are small, and none lies where the last one lies
    const l = Math.hypot(p.getX(3) - p.getX(0), p.getY(3) - p.getY(0), p.getZ(3) - p.getZ(0));
    assert.ok(l > 0.025 && l < 0.1, art + ' ' + l);
    assert.deepEqual(BAUMJUNG.baum(art, h).laub.attributes.position.array.slice(0, 60), p.array.slice(0, 60));
    assert.equal(!!B.beeren, art === 'berry');
  }
  assert.deepEqual(
    [15, 100, 180, 300, 340].map(d => BAUMJUNG.anteil(d)),
    [0, 0, 1, 1, 0]
  );
  assert.ok(BAUMJUNG.anteil(120) > 0.2 && BAUMJUNG.anteil(120) < 1 && BAUMJUNG.anteil(315) < 1);
});

test('dug earth: a rim that holds the water, crumbs beyond it in the grass, a hole one sees into, a heap beside it', () => {
  const mass = g => {
    const p = g.attributes.position,
      c = g.attributes.color,
      m = { innen: 1, rand: 0, weit: 0, dunkel: 1, hell: 0 };
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i));
      m.weit = Math.max(m.weit, r);
      if (r < 0.1) ((m.innen = Math.min(m.innen, p.getY(i))), (m.dunkel = Math.min(m.dunkel, c.getX(i))));
      if (r > 0.25 && r < 0.45) ((m.rand = Math.max(m.rand, p.getY(i))), (m.hell = Math.max(m.hell, c.getX(i))));
    }
    return m;
  };
  const E = mass(BAUMJUNG.erde(0.45)),
    L = mass(BAUMJUNG.erde(0.42, { loch: true, saat: 7 }));
  assert.ok(E.innen > 0.005 && E.rand > E.innen + 0.03 && E.weit > 0.5 && E.weit < 0.85, JSON.stringify(E));
  assert.ok(L.rand > L.innen + 0.06 && L.dunkel < 0.35 && L.hell > 0.8, JSON.stringify(L));
  const H = BAUMJUNG.haufen(0.22);
  H.computeBoundingBox();
  assert.ok(H.boundingBox.max.y > 0.11 && H.boundingBox.max.y < 0.3);
});

// the shelf showed the same dark tree for Rebella, Rewena, Remo and the plums: every variety has its own fruit now (tools/garten/obst_karten.mjs)
test('the cards of the fruit trees: each variety is drawn as itself, no two cards are the same picture', () => {
  const X = new URL('../../extra/', import.meta.url),
    obst = JSON.parse(fs.readFileSync(new URL('pflanzen/dist/gartenplaner/pflanzen.json', X), 'utf8')).arten.filter(
      p => p.darstellung && p.darstellung.typ === 'obstbaum'
    ),
    bilder = new Map();
  assert.ok(obst.length >= 26);
  for (const p of obst) {
    assert.ok(OBSTKARTEN.SORTEN[p.id], p.id + ': no line in SORTEN of tools/garten/obst_karten.mjs');
    const b = fs.readFileSync(new URL('garten-bilder/dist/gbau/bilder/pflanze-' + p.id + '.jpg', X)).toString('base64');
    assert.ok(!bilder.has(b), p.id + ' shows the picture of ' + bilder.get(b));
    bilder.set(b, p.id);
  }
});

// v27-arten: „Johannisbeere“, „Aronia“ and „Felsenbirne“ were the same dark bush on the shelf – what one eats from is drawn like the fruit trees now, a forest
// tree has the picture of the one that stands already (tools/garten/bilder.py WIE_HEUTE)
test('the cards of bushes, climbers and forest trees: each kind is drawn as itself or has the picture of the same tree of today', () => {
  const X = new URL('../../extra/', import.meta.url),
    B = new URL('garten-bilder/dist/gbau/bilder/', X),
    arten = JSON.parse(fs.readFileSync(new URL('pflanzen/dist/gartenplaner/pflanzen.json', X), 'utf8')).arten,
    holz = arten.filter(p => ['baum', 'kleinbaum', 'strauch', 'kletter'].includes(p.schicht)),
    py = fs.readFileSync(new URL('../../../tools/garten/bilder.py', import.meta.url), 'utf8'),
    wie = Object.fromEntries(
      [
        ...py.slice(py.indexOf('WIE_HEUTE = {'), py.indexOf('def gemalt')).matchAll(/'([a-z0-9-]+)': '([a-z0-9-]+)'/g),
      ].map(m => [m[1], m[2]])
    ),
    seen = new Map();
  assert.ok(holz.length >= 70);
  for (const p of holz) {
    assert.ok(
      OBSTKARTEN.SORTEN[p.id] || wie[p.id],
      p.id + ': neither a line in SORTEN (tools/garten/obst_karten.mjs) nor in WIE_HEUTE (tools/garten/bilder.py)'
    );
    const b = fs.readFileSync(new URL('pflanze-' + p.id + '.jpg', B)).toString('base64');
    assert.ok(!seen.has(b), p.id + ' shows the picture of ' + seen.get(b));
    seen.set(b, p.id);
    if (wie[p.id])
      assert.equal(
        b,
        fs.readFileSync(new URL('heutebaum-' + wie[p.id] + '.jpg', B)).toString('base64'),
        p.id + ': python3 tools/garten/bilder.py --index copies it'
      );
  }
});
