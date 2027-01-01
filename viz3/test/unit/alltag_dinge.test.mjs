// The everyday things of a house with a garden (gg/gg_alltag_dinge.js): each complete, as big as its data says, standing on the ground, within its triangles,
// the same every time; right side out; a sail and a dryer are solid only where their posts are; the carport is a roof over its gravel (pure, no browser)
// Run: node --test viz3/test/unit/alltag_dinge.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GGDATEN as D } from '../../src/gg/gg_dinge_daten.js';
import { GGHILF as H } from '../../src/gg/gg_dinge_hilf.js';
import '../../src/gg/gg_szenen_dinge.js';
import { GGALDINGE as A } from '../../src/gg/gg_alltag_dinge.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBINNEN } from '../../src/gbau/gb_innen.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';

const K = { THREE, RoundedBoxGeometry },
  VIEL = { 'al-fahrraeder': 4600 }; // two bicycles with their spokes
const ding = (d, o = {}) => ({ w: d.mass[0] + 0.2, d: d.mass[2] + 0.2, h: Math.max(0.2, d.mass[1]), moebel: [Object.assign({ d: d.id, x: 0, y: 0, az: 90 }, o)] });

test('the things: named, priced, with words to find them by, a hint where one is needed, no mistake in their data', () => {
  assert.ok(A.DINGE.length >= 30, 'things: ' + A.DINGE.length);
  assert.deepEqual(D.pruefe(), []);
  for (const d of A.DINGE) {
    assert.equal(D.byId.get(d.id), d, d.id + ' is in the list of the garden');
    assert.ok(d.id.startsWith('al-') && d.passt.includes('draussen'), d.id);
    assert.ok(d.text.length > 30 && d.text.length <= 112 && /\.$/.test(d.text), d.id + ': a sentence');
    assert.ok(d.such.split(' ').length >= 3, d.id + ': search words');
    // (v65-dinge: the parked car is nothing one buys for the garden, it would be the dearest row of the list; what belongs to the house is paid with the house)
    if (d.umsonst) assert.ok(d.preis === 0 && /^al-auto/.test(d.id), d.id);
    else assert.ok(d.haus ? d.preis === 0 : d.preis > 0, d.id + ': a price');
    if (d.kat === 'sitzen') assert.ok(d.nutzen.some(n => n.art === 'sitzen'), d.id + ': one can sit');
    // the free room the adviser asks for stands on the card, too
    if (d.platz) assert.match(d.text, new RegExp(`[Rr]ingsum .*${d.platz} m frei`), d.id);
  }
  // what one has to know before buying stands on the card
  for (const [id, was] of [['trampolin', /2 m frei/], ['planschbecken', /nie allein/], ['pool', /nie allein/], ['tor', /verankern/], ['kaninchenstall', /6 m²/], ['waermepumpe', /vorn 1 m/]])
    assert.match(D.byId.get('al-' + id).text, was, id);
});

function netz(id) {
  const box = new THREE.Box3(),
    v = new THREE.Vector3(),
    stoffe = new Set();
  let tris = 0;
  for (const p of D.teile(id)) {
    const st = D.STOFF[p.m];
    assert.ok(st, `${id}: stuff ${p.m}`);
    const g = D.geo(K, p);
    for (const k of ['position', 'normal', 'uv']) assert.ok(g.attributes[k].array.every(Number.isFinite), `${id}: ${k} of ${p.t} ${p.m}`);
    stoffe.add((p.teil || '') + (st.mat || (st.bild ? 'bild:' + st.bild : st.zwei ? 'pal2' : 'pal1')));
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) box.expandByPoint(v.fromBufferAttribute(a, i));
    tris += a.count / 3;
  }
  return { box, stoffe, tris };
}

test('each: as big as its data says, standing on the ground, few meshes, few triangles', () => {
  let summe = 0;
  for (const d of A.DINGE) {
    const { box, tris, stoffe } = netz(d.id),
      s = box.getSize(new THREE.Vector3());
    [s.x, s.y, s.z].forEach((w, i) =>
      assert.ok(Math.abs(w - d.mass[i]) <= Math.max(0.02, d.mass[i] * 0.03), `${d.id}: mass ${d.mass} but ${[s.x, s.y, s.z].map(q => q.toFixed(2))}`)
    );
    assert.ok(Math.abs(box.min.y) <= 0.03, `${d.id}: base at ${box.min.y.toFixed(3)}`);
    assert.ok(tris <= (VIEL[d.id] || 3400), `${d.id}: ${tris} triangles`);
    assert.ok(stoffe.size <= 7, `${d.id}: ${stoffe.size} meshes (${[...stoffe].join(' ')})`);
    summe += tris;
  }
  assert.ok(summe / A.DINGE.length <= 2300, 'mean triangles ' + Math.round(summe / A.DINGE.length));
});

test('nothing lies inside out: a cloth of one-sided stuff shows its right side, a body of plates looks outwards', () => {
  const P = new THREE.Vector3(),
    Q = new THREE.Vector3(),
    R = new THREE.Vector3(),
    N = new THREE.Vector3(),
    schlecht = [];
  for (const d of A.DINGE)
    for (const p of D.teile(d.id)) {
      // (v65-dinge: the car is a skin of open pieces, a pane or a rim has no inside: judged below)
      if (D.STOFF[p.m].zwei || !['tuch', 'netz'].includes(p.t) || /^al-auto/.test(d.id)) continue;
      const g = D.geo(K, p),
        q = (g.index ? g.toNonIndexed() : g).attributes.position,
        m = new THREE.Box3().setFromBufferAttribute(q).getCenter(new THREE.Vector3());
      let auf = 0,
        ab = 0,
        raum = 0;
      for (let i = 0; i < q.count; i += 3) {
        P.fromBufferAttribute(q, i).sub(m);
        Q.fromBufferAttribute(q, i + 1).sub(m);
        R.fromBufferAttribute(q, i + 2).sub(m);
        raum += P.dot(N.crossVectors(Q, R)) / 6;
        N.crossVectors(Q.sub(P), R.sub(P));
        if (N.y > 0) auf += N.y / 2;
        else ab -= N.y / 2;
      }
      if (p.t === 'tuch' ? ab > auf * 1.05 && auf + ab > 0.0004 && raum < 1e-9 : raum < -1e-9 && ab > auf * 0.1) schlecht.push(`${d.id}: ${p.t} of ${p.m}`);
    }
  assert.deepEqual(schlecht, []);
});

test('the car: every piece of its skin looks away from the car, every piece of a wheel to its own side, the arches are holes', () => {
  const A1 = new THREE.Vector3(),
    B1 = new THREE.Vector3(),
    C1 = new THREE.Vector3(),
    N = new THREE.Vector3(),
    falsch = [];
  let inBogen = 0;
  for (const p of D.teile('al-auto')) {
    if (!['tuch', 'netz'].includes(p.t)) continue;
    const g = D.geo(K, p),
      q = (g.index ? g.toNonIndexed() : g).attributes.position;
    for (let i = 0; i < q.count; i += 3) {
      A1.fromBufferAttribute(q, i);
      B1.fromBufferAttribute(q, i + 1);
      C1.fromBufferAttribute(q, i + 2);
      const m = A1.clone().add(B1).add(C1).divideScalar(3);
      N.crossVectors(B1.sub(A1), C1.sub(A1));
      const l = N.length();
      if (l < 0.0024) continue; // (slivers of a few square centimetres where the sill meets an arch)
      N.divideScalar(l);
      // (three: x across, y up, −z along; an arch's inside looks at its axle)
      const achse = [1.29, -1.33].find(a => Math.hypot(-m.z - a, m.y - 0.316) < 0.36);
      if (p.m === 'al_innenschwarz' && Math.abs(m.x) > 0.59 && Math.abs(m.x) < 0.806) {
        const a = -m.z > 0 ? 1.29 : -1.33;
        if (N.y * (0.316 - m.y) - N.z * (a + m.z) < -0.02) falsch.push('arch');
        continue;
      }
      if (p.m === 'gummi') {
        const dy = m.y - 0.316,
          dz = -m.z - achse;
        if (N.x * Math.sign(m.x) < -0.2 && N.y * dy - N.z * dz < -0.02) falsch.push('tyre');
        continue;
      }
      const aus = [m.x, (m.y - 0.75) * 0.9, m.z * 0.42];
      if (N.x * aus[0] + N.y * aus[1] + N.z * aus[2] < -0.12)
        falsch.push(`${p.m} at ${[m.x, -m.z, m.y].map(v => v.toFixed(2))}`);
      // nothing of the body's side lies over a wheel
      if (p.m === 'al_lack' && achse != null && Math.abs(m.x) > 0.7 && Math.hypot(-m.z - achse, m.y - 0.316) < 0.33)
        inBogen++;
    }
  }
  assert.deepEqual([...new Set(falsch)], []);
  assert.equal(inBogen, 0);
});

test('the same thing every time, and nothing of the adviser against one alone', () => {
  for (const d of A.DINGE) {
    const a = D.sammler(),
      b = D.sammler(),
      kit = Object.assign({}, H, { zufall: D.zufall });
    D.BAU[d.bau](a, d.par || {}, kit);
    D.BAU[d.bau](b, d.par || {}, kit);
    assert.deepEqual(a.P, b.P, d.id);
    const o = ding(d);
    assert.equal(GBBAU.build('ding', o).facts.name, d.name);
    assert.deepEqual(GBINNEN.pruefe('ding', o).filter(n => n.lvl === 'warn'), [], d.id);
  }
});

test('a sail, a rotary dryer: one walks and puts a table under them, only their posts are in the way', () => {
  for (const [id, n] of [['al-sonnensegel', 4], ['al-waeschespinne', 1]]) {
    const d = D.byId.get(id),
      B = GBBAU.build('ding', ding(d)),
      { box } = netz(id);
    assert.equal(B.cols.length, n, id + ': its posts');
    for (const f of d.fest) assert.ok(f[1] - f[0] <= 0.2 && f[3] - f[2] <= 0.2 && f[0] >= box.min.x - 0.12 && f[1] <= box.max.x + 0.12, id);
  }
});

test('the carport: a roof on posts high enough for a car, its gravel under it and before it, nothing the adviser objects to', () => {
  const V = GBKAT.VORLAGEN.find(v => v.id === 'carport'),
    I = V.items.map(([typ, x, y, daz, o], i) => {
      const q = GBKAT.opts(typ, o);
      return { id: i + 1, typ, x, y, az: 90 + daz, o: q, B: GBBAU.build(typ, q) };
    }),
    [dach, kies] = I;
  assert.ok(dach.o.w >= 3 && dach.o.d >= 5 && dach.o.h >= 2.2, JSON.stringify(dach.o));
  assert.equal(dach.o.innen, 'leer');
  assert.ok(kies.o.w >= dach.o.w && kies.o.d >= dach.o.d);
  assert.deepEqual(GBREGELN.check(I, { grenze: null, buildings: [], trees: [] }).filter(n => n.lvl === 'warn').map(n => n.text), []);
});

test('free room round a play device: fence, house, tree or bench nearer than two metres are named, the nearest one; a rug and an awning are no obstacle', () => {
  const setz = (id, typ, x, y, o, az = 0, q = GBKAT.opts(typ, o)) => ({ id, typ, x, y, az, o: q, B: GBBAU.build(typ, q) }),
    platz = (d, x, y, az) => setz(1, 'ding', x, y, ding(D.byId.get(d)), az),
    rat = (L, site = null, x = {}) => GBREGELN.check(L, site, x).filter(w => w.k === 'freiraum'),
    grenze = { boundary: [[0, 0], [20, 0], [20, 20], [0, 20]], buildings: [{ name: 'Haus', foot: [[6, 14], [14, 14], [14, 19], [6, 19]] }] };
  for (const d of ['al-trampolin', 'al-rutsche', 'al-spielturm', 'al-kletterkuppel', 'al-wippe']) assert.equal(D.byId.get(d).platz, 2, d);
  // in the middle of the lawn: nothing to say
  assert.deepEqual(rat([platz('al-trampolin', 10, 7)], grenze), []);
  // its outline reaches 1.8 m to either side
  const [zaun] = rat([platz('al-trampolin', 3.0, 7, 90)], grenze);
  assert.match(zaun.text, /^Trampolin mit Netz: nur 1,\d m Platz \(Grenze\), ringsum sollten 2 m frei sein\.$/);
  assert.equal(zaun.lvl, 'hint');
  assert.match(rat([platz('al-kletterkuppel', 10, 12)], grenze)[0].text, /nur 0,\d m Platz \(Haus\)/);
  // half in the house: no metres to it; across the border: that is said by its own warning
  assert.match(rat([platz('al-wippe', 10, 13.6)], grenze)[0].text, /^Wippe: kein Abstand \(Haus\), ringsum sollten 2 m frei sein\.$/);
  assert.deepEqual(rat([platz('al-wippe', 0.2, 10, 90)], grenze), []);
  assert.ok(GBREGELN.check([platz('al-wippe', 0.2, 10, 90)], grenze, {}).some(w => w.k === 'grenze-aussen'));
  // a tree of the garden, a bench; the nearest one is named, once
  const bank = setz(2, 'ding', 10, 9.4, ding(D.byId.get('al-gasgrill'))),
    baum = { name: 'Apfel', tree: true, x: 12.6, y: 7, r: 3 };
  assert.match(rat([platz('al-trampolin', 10, 7), bank], grenze)[0].text, /Gasgrill/);
  assert.match(rat([platz('al-trampolin', 10, 7)], grenze, { plants: [baum] })[0].text, /Apfel/);
  assert.equal(rat([platz('al-trampolin', 10, 7), bank], grenze, { plants: [baum] }).length, 1);
  assert.deepEqual(rat([platz('al-trampolin', 10, 7)], grenze, { plants: [{ ...baum, tree: false }] }), [], 'a perennial is no obstacle');
  // on a lawn, on gravel: what lies flat is no obstacle; other things never ask
  assert.deepEqual(rat([platz('al-trampolin', 10, 7), setz(2, 'kies', 10, 7, { w: 6, d: 6 })], grenze), []);
  assert.deepEqual(rat([platz('al-gasgrill', 0.6, 7)], grenze), []);
});

test('the heat pump: a wall behind it is right, a wall before it is named, so is the neighbour it would blow at; what propane and the night ask for is said once', () => {
  const o = ding(D.byId.get('al-waermepumpe')),
    steht = (x, y, az) => ({ id: 1, typ: 'ding', x, y, az, o: GBKAT.opts('ding', o), B: GBBAU.build('ding', GBKAT.opts('ding', o)) }),
    grenze = { boundary: [[0, 0], [20, 0], [20, 20], [0, 20]], buildings: [{ name: 'Haus', foot: [[6, 14], [14, 14], [14, 19], [6, 19]] }] },
    rat = (x, y, az, mehr = []) => GBREGELN.check([steht(x, y, az), ...mehr], grenze, {}),
    luft = L => L.filter(w => w.k === 'luft').map(w => w.text);
  // its back 0.3 m from the wall, looking away from the house (az 270: its front to the south, 90: to the north)
  assert.deepEqual(luft(rat(10, 13.4, 270)), []);
  assert.equal(rat(10, 13.4, 270).filter(w => w.k === 'waermepumpe' && w.lvl === 'tipp').length, 1);
  // turned round: it blows at the wall
  assert.deepEqual(luft(rat(10, 13.2, 90)), ['Wärmepumpe, Außengerät: Davor steht etwas (Haus), vorn sollte 1 m frei sein.']);
  assert.deepEqual(luft(rat(10, 12.4, 90)), [], 'more than a metre is enough');
  // half a metre from the border, looking over it
  assert.deepEqual(luft(rat(10, 0.6, 270)), ['Wärmepumpe, Außengerät: Sie bläst zum Nachbarn hinüber.']);
  assert.deepEqual(luft(rat(10, 0.6, 90)), []);
});
