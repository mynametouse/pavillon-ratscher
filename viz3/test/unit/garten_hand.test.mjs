// echt-bauen: the people who build (gg/gg_hand.js, gg_hand_rig.js, gg_hand_griffe.js, gg_werkzeug.js) – the hands lie on the tools and parts,
// the blow hits the place, standing feet stand, nothing jumps from one picture to the next. The real skeletons, no skin, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GGHAND } from '../../src/gg/gg_hand.js';
import { GGGRIFFE } from '../../src/gg/gg_hand_griffe.js';
import { GGWERKZEUG } from '../../src/gg/gg_werkzeug.js';
const FX = JSON.parse(readFileSync(new URL('./fixtures/figuren.json', import.meta.url), 'utf8'));
const szene = new THREE.Group();
GGHAND.umgebung({ scene: szene });
function skelett(id) {
  const o = [];
  for (const [name, p, t, q, s] of FX.figuren[id].n) {
    const b = /^Bip01/.test(name) ? new THREE.Bone() : new THREE.Object3D();
    b.name = name;
    b.position.fromArray(t);
    b.quaternion.fromArray(q).normalize();
    b.scale.setScalar(s);
    if (p >= 0) o[p].add(b);
    o.push(b);
  }
  return o[0];
}
const WER = ['falko', 'christoph', 'sarah', 'ronald'];
const FIG = Object.fromEntries(
  WER.map(id => {
    const f = GGHAND.neu(GGHAND.PERSON[id]);
    f.baue(skelett(id), { clips: FX.clips }, { s: FX.figuren[id].s, y0: FX.figuren[id].y0 });
    return [id, f];
  })
);
// the arts of the contract (docs/plans/auftraege/echt-bauen.md)
const VERTRAG =
  'holen tragen setzen halten schrauben haemmern saegen bohren messen wasserwaage graben schaufeln stampfen mischen giessen streichen abziehen legen klopfen schneiden schauen'.split(' ');
const OHNE_TEIL = VERTRAG.filter(a => !GGGRIFFE.ART[a].teil);
const hoehen = a => (/graben|schaufeln|stampfen|mischen|giessen|abziehen/.test(a) ? [0.03] : /saegen|schneiden/.test(a) ? [0.75, 0.9] : [0.1, 0.4, 0.85, 1.25, 1.7, 2.6]);
const neuDa = f => {
  f.g.visible = false;
  f.takt(0);
  f.g.visible = true;
};
const winkel = (a, b) => (2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 180) / Math.PI;

test('every art of the contract has its own movement', () => {
  for (const a of VERTRAG) assert.ok(GGGRIFFE.ART[a], a);
  // natur-trupp: on top of them what people do between two grips (gg/gg_hand_gesten.js) – in no plan, each a movement of its own as well
  const ZEICHEN = ['trinken', 'winken', 'halt', 'daumen', 'stirn', 'zwingen'],
    alle = [...VERTRAG, ...ZEICHEN];
  assert.equal(new Set(alle.map(a => GGGRIFFE.ART[a].bewege)).size, alle.length);
  assert.deepEqual(GGHAND.ARTEN.slice().sort(), alle.sort());
});

test('zwingen (V29): on his knees, a hand on the handle of either clamp all the time, the wrists as they can', () => {
  for (const id of WER)
    for (const weit of [0.1, 0.135]) {
      const f = FIG[id];
      neuDa(f);
      for (let t = 0; t <= 2.1; t += 0.05) {
        f.stelle(0, 0, 0, 90);
        f.griff('zwingen', { an: [0.52, 0, 0.376], n: [-1, 0], weit, dauer: 2.1, boden: 0 }, t);
        f.takt(0.05);
        if (t < 0.5) continue; // (kneeling down)
        assert.ok(f.mess.hand < 0.02, `${id} ${weit} ${t.toFixed(2)}: ${f.mess.hand.toFixed(3)} m`);
        assert.ok(f.mess.gelenk < 70, `${id} ${weit} ${t.toFixed(2)}: ${f.mess.gelenk.toFixed(0)}°`);
      }
    }
});

test('the skeleton worked out here is the one three.js draws', () => {
  const f = FIG.sarah,
    v = new THREE.Vector3();
  neuDa(f);
  f.stelle(3, -2, 0.4, 70);
  f.griff('haemmern', { an: [3.5, -1.9, 1.4], n: [-0.98, -0.18], boden: 0.4 }, 0.6);
  f.takt(0);
  f.g.updateMatrixWorld(true);
  for (const n of ['Head', 'LeftHand', 'RightHand', 'LeftFoot', 'RightToeBase']) {
    const j = f.rig.n[n];
    j.b.getWorldPosition(v);
    assert.ok(f.rig.inner.localToWorld(j.wp.clone()).distanceTo(v) < 0.002, n);
  }
});

test('hands on the handles (3 cm), the tool on the place at a blow (1 cm), standing feet stand still', () => {
  for (const id of WER)
    for (const a of OHNE_TEIL)
      for (const h of hoehen(a)) {
        const f = FIG[id],
          T = GGHAND.schlaege(a).takt;
        neuDa(f);
        let F0 = null;
        for (let i = 0; i < 48; i++) {
          f.stelle(0, 0, 0, 0);
          f.griff(a, { an: [0, 0.6, h], n: [0, -1], boden: 0 }, (T * i) / 48);
          f.takt(0);
          const wo = `${id} ${a} h ${h} t ${((T * i) / 48).toFixed(2)}`,
            grenze = a === 'messen' ? (h < 0.35 ? 0.09 : 0.032) : a === 'streichen' && h < 0.2 ? 0.05 : 0.03;
          assert.ok(f.mess.hand <= grenze, `${wo}: hand ${(f.mess.hand * 1000).toFixed(0)} mm off`);
          assert.ok(f.mess.spitze <= 0.01, `${wo}: tool ${(f.mess.spitze * 1000).toFixed(0)} mm off`);
          const P = [f.rig.n.LeftFoot.wp.clone(), f.rig.n.RightFoot.wp.clone()];
          if (!F0) F0 = P;
          assert.ok(P[0].distanceTo(F0[0]) < 0.02, wo + ': left foot moves');
          if (a !== 'graben') assert.ok(P[1].distanceTo(F0[1]) < 0.02, wo + ': right foot moves'); // (digging it pushes the spade)
        }
      }
});

test('nothing jumps: no joint turns more than 50° from one picture to the next (60 a second)', () => {
  for (const id of WER)
    for (const a of VERTRAG)
      for (const h of hoehen(a)) {
        const f = FIG[id],
          T = GGHAND.schlaege(a).takt || 3;
        neuDa(f);
        let V = null;
        for (let i = 0; i < T * 60; i++) {
          f.stelle(0, 0, 0, 0);
          f.griff(a, { an: [0, 0.6, h], n: [0, -1], boden: 0, dauer: T }, i / 60);
          f.takt(i ? 1 / 60 : 0);
          const q = f.rig.list.map(j => j.q.clone());
          if (V) q.forEach((x, j) => assert.ok(winkel(x, V[j]) < 50, `${id} ${a} h ${h} t ${(i / 60).toFixed(2)}: ${f.rig.list[j].name} ${winkel(x, V[j]).toFixed(0)}°`));
          V = q;
        }
      }
});

test('above two metres one works from a platform, the feet flat on it', () => {
  for (const id of WER) {
    const f = FIG[id];
    for (const x of WER) neuDa(FIG[x]);
    f.stelle(1, 1, 0.1, 0);
    f.griff('schrauben', { an: [1, 1.6, 2.7], n: [0, -1], boden: 0.1 }, 2);
    f.takt(0);
    const z = f.g.position.y;
    assert.ok(z > 0.9 && z < 1.8, id + ' ' + z);
    assert.ok(f.mess.hand < 0.03 && f.mess.spitze < 0.01);
    assert.ok(szene.children.some(o => o.name === 'arbeitsbock' && o.visible && Math.abs(o.position.y - z) < 1e-6));
    // walking off it goes again
    for (let i = 0; i < 60; i++) {
      f.geh([1 + i * 0.02, 1 - i * 0.02, 0.1], 1 / 30);
      f.takt(1 / 30);
    }
    assert.ok(Math.abs(f.g.position.y - 0.1) < 1e-6);
    assert.ok(!szene.children.some(o => o.name === 'arbeitsbock' && o.visible));
  }
});

test('carrying: both hands stay on the part while walking, alone and as two', () => {
  const teil = new THREE.Object3D();
  const faelle = [
    ['across in front', [0, 0.36, 1.05], { a: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], l: [0.95, 0.1, 0.1] }],
    ['a pane in front', [0, 0.36, 1.05], { a: [[1, 0, 0], [0, 0, 1], [0, 1, 0]], l: [0.9, 0.6, 0.02] }],
    ['a post', [0, 0.42, 1.2], { a: [[0, 0, 1], [1, 0, 0], [0, 1, 0]], l: [2.1, 0.1, 0.1] }],
  ];
  for (const id of WER)
    for (const [name, m, kasten] of faelle) {
      const f = FIG[id];
      neuDa(f);
      teil.userData.kasten = kasten;
      for (let i = 0; i < 90; i++) {
        const y = i * 0.03;
        teil.position.set(m[0], (m[2] * f.person.h) / 1.8, -(y + m[1]));
        teil.updateMatrixWorld(true);
        f.geh([0, y, 0, 0], 1 / 30);
        f.traegt(teil);
        f.takt(1 / 30);
        if (i > 20) assert.ok(f.mess.hand < 0.03, `${id} ${name} ${i}: ${(f.mess.hand * 1000).toFixed(0)} mm`);
      }
      f.traegt(null);
    }
});

test('a grip fits into the time there is, and says when it hits', () => {
  for (const a of VERTRAG) {
    const T = GGHAND.schlaege(a).takt;
    if (!T) continue;
    for (const d of [2.4, 4, 7]) {
      const S = GGHAND.schlaege(a, d);
      assert.ok(S.takt > 0 && S.takt <= d + 1e-6, a);
      for (const b of S.bei) assert.ok(b >= 0 && b <= S.takt + 1e-6, a);
      // the count that F.griff returns goes up at those moments
      const f = FIG.falko;
      for (const b of S.bei.slice(0, 2)) {
        const o = { an: [0, 0.6, 1], n: [0, -1], boden: 0, dauer: d },
          v = f.griff(a, o, b - 0.02).treffer,
          n = f.griff(a, o, b + 0.02).treffer;
        assert.equal(n, v + 1, `${a} ${d} s, blow at ${b.toFixed(2)}`);
      }
    }
  }
});

test('every tool is there true to size, its handles as vectors', () => {
  for (const n of GGWERKZEUG.namen()) {
    const w = GGWERKZEUG.hol(n),
      s = new THREE.Box3().setFromObject(w.g).getSize(new THREE.Vector3());
    assert.ok(Math.max(s.x, s.y, s.z) < 1.8 && Math.max(s.x, s.y, s.z) > 0.09, n + ' ' + s.toArray());
    for (const k of ['L', 'R']) if (w[k]) assert.ok(w[k].p.isVector3 && Math.abs(w[k].t.length() - 1) < 1e-6, n);
  }
});
