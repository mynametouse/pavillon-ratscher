// natur-aussen: the things for outside (gg/gg_dinge_licht.js, _feuer.js, _sitz.js …) – each complete, as big as its data says, standing on the ground,
// within its triangles, the same every time; what the helpers of gg_dinge_hilf.js promise (pure, no browser)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GGDATEN as D } from '../../src/gg/gg_dinge_daten.js';
import { GGHILF as H } from '../../src/gg/gg_dinge_hilf.js';
import { GBINNEN } from '../../src/gbau/gb_innen.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';

const K = { THREE, RoundedBoxGeometry },
  NEU = D.DINGE.filter(d => d.neu),
  LICHT = new Set(['lohe', 'schein']); // drawn only while it burns

test('at least twenty new things for outside, each named, priced, with words to find it by', () => {
  assert.ok(NEU.length >= 20, 'new things: ' + NEU.length);
  assert.deepEqual(D.pruefe(), []);
  for (const d of NEU) {
    assert.ok(d.passt.includes('draussen'), d.id + ': belongs outside');
    assert.ok(d.text && d.text.length > 30, d.id + ': a sentence');
    assert.ok(d.such && d.such.split(' ').length >= 3, d.id + ': search words');
    assert.ok(d.preis > 0, d.id + ': a price');
    assert.ok(!/[a-z]+ing\b|garden|chair/i.test(d.name), d.id + ': German');
  }
});

test("each new thing: its parts are sound, its size is the data's, it stands on z = 0, at most 4 000 triangles and six meshes by day", () => {
  const v = new THREE.Vector3();
  let summe = 0;
  for (const d of NEU) {
    const box = new THREE.Box3(),
      netze = new Set();
    let tris = 0;
    for (const p of D.teile(d.id)) {
      const st = D.STOFF[p.m];
      assert.ok(st, `${d.id}: stuff ${p.m}`);
      const g = D.geo(K, p);
      if (d.lehnt) g.rotateX((d.lehnt * Math.PI) / 180);
      const P = g.attributes.position;
      assert.ok(
        P.array.every(Number.isFinite) &&
          g.attributes.normal.array.every(Number.isFinite) &&
          g.attributes.uv.array.every(Number.isFinite),
        `${d.id}: ${p.t} of ${p.m}`
      );
      tris += P.count / 3;
      if (!LICHT.has(p.m))
        netze.add(
          st.glow ? (p.an ? 'an:' : 'gl:') + p.m : st.mat || (st.bild ? 'bild:' + st.bild : st.zwei ? 'pal2' : 'pal1')
        );
      if (!p.an) for (let i = 0; i < P.count; i++) box.expandByPoint(v.fromBufferAttribute(P, i));
    }
    const s = box.getSize(new THREE.Vector3());
    [s.x, s.y, s.z].forEach((w, i) =>
      assert.ok(
        Math.abs(w - d.mass[i]) <= Math.max(0.02, d.mass[i] * 0.03),
        `${d.id}: mass ${d.mass} but ${[s.x, s.y, s.z].map(q => q.toFixed(2))}`
      )
    );
    if (!d.decke) assert.ok(Math.abs(box.min.y) <= 0.03, `${d.id}: base at ${box.min.y.toFixed(3)}`);
    // (gross: a laid table, an arch full of roses – one of them stands in a garden, not ten)
    assert.ok(tris <= (d.gross ? 8200 : 4400), `${d.id}: ${tris} triangles`);
    assert.ok(netze.size <= (d.gross ? 7 : 6), `${d.id}: ${netze.size} meshes by day (${[...netze].join(' ')})`);
    summe += tris;
  }
  assert.ok(summe / NEU.length <= 3300, 'mean triangles ' + Math.round(summe / NEU.length));
});

test("what one does with them: seats at a seat's height with a way in, lamps that come on at dusk have a light, fires a place to burn", () => {
  for (const d of NEU) {
    const N = d.nutzen || [];
    if (d.kat === 'sitzen')
      assert.ok(
        N.some(n => n.art === 'sitzen' || n.art === 'liegen'),
        d.id + ': one can sit'
      );
    if (d.kat === 'feuer')
      assert.ok(
        N.some(n => n.art === 'feuer'),
        d.id + ': it burns'
      );
    if (d.daemmer)
      assert.ok(
        N.some(n => n.art === 'licht'),
        d.id + ': a light'
      );
    // a thing that burns or shines says so in its parts
    const an = D.teile(d.id).filter(p => p.an);
    if (N.some(n => n.art === 'licht' || n.art === 'feuer'))
      assert.ok(an.some(p => p.t === 'hof') || an.some(p => p.t === 'lohe'), d.id + ': flame or halo');
    else assert.equal(an.length, 0, d.id);
    // alone in the garden: a collider, no note of the adviser
    if (!d.wand && !d.decke) {
      const o = {
          w: d.mass[0] + 0.2,
          d: d.mass[2] + 0.2,
          h: Math.max(0.2, d.mass[1]),
          moebel: [{ d: d.id, x: 0, y: 0, az: 90 }],
        },
        B = GBBAU.build('ding', o);
      assert.equal(B.facts.name, d.name);
      assert.deepEqual(
        GBINNEN.pruefe('ding', o).filter(n => n.lvl === 'warn'),
        [],
        d.id
      );
    }
  }
});

test('the helpers: the same thing every time, a sagging line hangs under its ends, a stone stays in its box, a log has its length', () => {
  for (const id of ['fackeln', 'strohsofa', 'steingrill']) {
    const d = D.byId.get(id),
      a = D.sammler(),
      b = D.sammler(),
      kit = Object.assign({}, H, { zufall: D.zufall });
    D.BAU[d.bau](a, {}, kit);
    D.BAU[d.bau](b, {}, kit);
    assert.deepEqual(a.P, b.P, id);
  }
  const s = H.seil([0, 0, 2], [4, 0, 2.2], 0.4, 0.45);
  assert.deepEqual(s(0), [0, 0, 2]);
  assert.ok(Math.abs(s(1)[2] - 2.2) < 1e-9);
  let min = 9,
    wo = 0;
  for (let i = 0; i <= 100; i++) if (s(i / 100)[2] < min) [min, wo] = [s(i / 100)[2], i / 100];
  assert.ok(min < 1.72 && min > 1.6 && wo > 0.3 && wo < 0.55, `lowest ${min} at ${wo}`);
  const S = D.sammler(),
    R = D.zufall(7);
  for (let i = 0; i < 30; i++) H.brocken(S, 'stein_a', [0, 0.3, 0, 0.2, 0, 0.15], R, { f: 0.3 });
  for (const p of S.P)
    for (let i = 0; i < p.v.length; i += 3)
      assert.ok(
        p.v[i] > -1e-6 &&
          p.v[i] < 0.3 + 1e-6 &&
          p.v[i + 1] > -1e-6 &&
          p.v[i + 1] < 0.2 + 1e-6 &&
          p.v[i + 2] > -1e-6 &&
          p.v[i + 2] < 0.15 + 1e-6
      );
});

test('cards of leaves and flowers: each wears its own cell of the sheet, light falls on them as on a round bush, from behind too', () => {
  const P = D.sammler();
  P.karte(
    'laubkarte',
    H.LAUB.efeu,
    [
      [0.3, 0, 0.2, 90, 40, 0.2, 10, 30],
      [-0.3, 0.1, 0.3, 270, 70, 0.1],
    ],
    { mitte: [0, 0, 0] }
  );
  P.karte('laubkarte', H.LAUB.rosmarin, [[0, 0, 0.1, 0, 90, 0.4]], { fuss: true });
  P.karte('laubkarte', H.LAUB.efeu, [[0.3, 0, 0.2, 90, 40, 0.05]], { mitte: [0, 0, 0] });
  const [a, b, c] = P.P.map(p => D.geo(K, p));
  assert.equal(a.attributes.position.count, 2 * 24, 'a card: two quads, each with its back');
  assert.equal(c.attributes.position.count, 12, 'smaller than a palm: one quad with its back');
  const [sp, zl] = H.LAUB.efeu,
    uv = a.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    assert.ok(uv.getX(i) > sp / 4 && uv.getX(i) < (sp + 1) / 4, 'u ' + uv.getX(i));
    assert.ok(uv.getY(i) > 1 - (zl + 1) / 4 && uv.getY(i) < 1 - zl / 4, 'v ' + uv.getY(i));
  }
  const p = a.attributes.position,
    n = a.attributes.normal,
    v = new THREE.Vector3(),
    w = new THREE.Vector3(),
    e = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const tiefe = { vorn: [], hinten: [] };
  for (let i = 0; i < p.count; i += 3) {
    for (let k = 0; k < 3; k++) {
      e[k].fromBufferAttribute(p, i + k);
      v.fromBufferAttribute(n, i + k);
      assert.ok(Math.abs(v.length() - 1) < 1e-4 && v.dot(e[k]) > 0, 'lit from outside, whichever side one sees');
    }
    // six corners look away from the middle, the next six back to it, a millimetre behind
    w.copy(e[1]).sub(e[0]).cross(v.copy(e[2]).sub(e[0])).normalize();
    const vorn = i % 12 < 6;
    assert.ok(vorn ? w.dot(e[0]) > 0 : w.dot(e[0]) < 0, 'front and back');
    tiefe[vorn ? 'vorn' : 'hinten'].push(Math.abs(w.dot(e[0])));
  }
  tiefe.vorn.forEach((t, i) =>
    assert.ok(t - tiefe.hinten[i] > 0.0005 && t - tiefe.hinten[i] < 0.0015, 'the back behind the front')
  );
  // a spray with a foot stands on it: from the point upwards
  b.computeBoundingBox();
  assert.ok(Math.abs(b.boundingBox.min.y - 0.1) < 1e-6 && Math.abs(b.boundingBox.max.y - 0.5) < 1e-6);
});
