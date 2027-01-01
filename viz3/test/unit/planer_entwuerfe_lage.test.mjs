// what the ready-made gardens are told about a property (src/grund/entwuerfe/entw_lage.js → grund_ideen.js): which door leads into the garden, what is paved today, where the
// ground is not level – on five invented properties that could not be more different
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ENTWHANG,
  ENTWLAGE,
  ENTWMUSTER,
  ENTWPRUEF,
  GBFORM,
  GBIDEEN,
  GBREGELN,
  GRUND,
  grundstueck,
  hol,
  ideenOrt,
} from './planer_entwuerfe_hilfe.mjs';
const { GBKAT } = await hol('gbau/gb_katalog.js');
const NAMEN = Object.keys(ENTWMUSTER.ORTE);

test('five properties: row of houses, slope, farmyard, L with a pond, allotment', () => {
  assert.deepEqual(NAMEN.sort(), ['hof', 'klein', 'reihe', 'steil', 'teich']);
  for (const n of NAMEN) assert.deepEqual(GRUND.lies(ENTWMUSTER.ORTE[n].paket()).hinweise, [], n);
});
test('the first door is the one from the main house into the garden, not that of a shed or a garage', () => {
  for (const n of NAMEN) {
    const p = grundstueck(n),
      [t] = ideenOrt(p).doors;
    assert.equal(p.bestand.find(d => d.id === t.key).funktion, n === 'klein' ? 'laube' : 'wohnhaus', `${n}: ${t.key}`);
    if (n === 'reihe') assert.equal(t.y, 1.5, 'the row house: at its back, where the garden is, not at the street');
    assert.ok(Number.isFinite(t.az), n + ': where it looks');
  }
});
test('what is paved today: the terrace of the allotment, the yard of the farm, ways with their width', () => {
  const S = Object.fromEntries(NAMEN.map(n => [n, ideenOrt(grundstueck(n))]));
  assert.deepEqual(S.klein.belag.map(b => b.art), ['terrasse']); // prettier-ignore
  assert.deepEqual(S.hof.belag.map(b => b.art), ['hof']); // prettier-ignore
  assert.deepEqual(S.reihe.belag, []);
  assert.ok(
    S.hof.wege.some(w => w.b === 3),
    'the drive is three metres wide'
  );
  for (const n of NAMEN) assert.equal(S[n].wege.length, S[n].paths.length, n);
});
test('on a yard or a way of today nothing new is planted or built: the raster of the generator knows it', () => {
  const site = ideenOrt(grundstueck('hof')),
    L = GBIDEEN.lies(site),
    WEG = 4;
  let da = 0;
  for (let k = 0; k < L.n; k++) {
    const q = [L.cx(k), L.cy(k)];
    if (!L.inn[k] || !site.belag.some(b => GBREGELN.inP(q, b.P)) || site.buildings.some(b => GBREGELN.inP(q, b.foot)))
      continue;
    da++;
    assert.ok(L.blk[k] & WEG, 'the yard at ' + q);
  }
  assert.ok(da > 100, 'cells of the yard: ' + da);
});
test('the slope comes along as heights, a level property needs none', () => {
  const s = ideenOrt(grundstueck('steil'));
  assert.ok(s.boden && s.boden.z.length === s.boden.nx * s.boden.ny && s.boden.z.length < 20000);
  assert.equal(ideenOrt(grundstueck('reihe')).boden, null);
});
test('all of it may be sent to the worker', () => {
  for (const n of NAMEN) {
    const s = ideenOrt(grundstueck(n));
    assert.deepEqual(structuredClone(s), s, n);
  }
});
test('a brook is near where a brook runs; a pond is none', () => {
  const p = grundstueck('teich'),
    b = { id: 'w9', typ: 'wasser', art: 'bach', linie: [[-30, 10], [30, 10]], breite: 2 }; // prettier-ignore
  assert.ok(ENTWLAGE.bach(p)(-6, -8) > 1000, 'the pond');
  assert.equal(ENTWLAGE.bach({ ...p, umgebung: { ...p.umgebung, wasser: [b] } })(0, 5), 4);
  assert.equal(ENTWLAGE.bach({ ...p, bestand: [...p.bestand, b] })(0, 10.5), 0);
  const fluss = { id: 'w8', typ: 'wasser', art: 'fluss', umriss: [[-30, 30], [30, 30], [30, 40], [-30, 40]] }; // prettier-ignore
  assert.equal(ENTWLAGE.bach({ ...p, bestand: [fluss] })(0, 22), 8);
});
// (a wall that holds it stands right at the paving, a bank of grass begins a foot away from it: the same plot, as steep as it is and a third of that)
for (const [flach, rand, mehr] of [
  [1, 'mauer', 0.04],
  [3, 'boeschung', 0.35],
])
  test(`level ground under a place on a slope, held by ${rand}: square where the place is square, whichever way it is drawn`, () => {
    const steil = ideenOrt(grundstueck('steil')),
      site = { ...steil, boden: { ...steil.boden, z: Array.from(steil.boden.z, v => v / flach) } },
      a = 0.35,
      // 5 by 3.4 metres, askew, where the garden is widest
      weit = p =>
        Math.min(GBFORM.abstand(site.boundary, ...p), ...site.buildings.map(b => -GBFORM.abstand(b.foot, ...p))),
      K = GBFORM.kasten(site.boundary);
    let m = [0, 0];
    for (let x = K[0]; x < K[1]; x++) for (let y = K[2]; y < K[3]; y++) if (weit([x, y]) > weit(m)) m = [x, y];
    assert.ok(weit(m) > 4.2);
    const P = [[-2.5, -1.7], [2.5, -1.7], [2.5, 1.7], [-2.5, 1.7]].map(([x, y]) => [m[0] + x * Math.cos(a) - y * Math.sin(a), m[1] + x * Math.sin(a) + y * Math.cos(a)]); // prettier-ignore
    for (const Q of [P, [...P].reverse()]) {
      const e = GBFORM.legen(Q.map(p => [...p, 1]), { zu: true, az: 90 }), // prettier-ignore
        E = ENTWHANG.ebenen([{ typ: 'platz-frei', x: e.x, y: e.y, az: e.az, o: e.o, st: 'sitz' }], site, GBIDEEN.bau);
      assert.equal(E.length, 1);
      assert.equal(E[0].o.rand, rand);
      const U = GBFORM.welt(E[0], GBFORM.umriss(E[0].o.f));
      for (const p of P)
        assert.ok(GBFORM.abstand(U, ...p) > 0.6 * mehr, 'the corner lies on level ground: ' + GBFORM.abstand(U, ...p));
      assert.ok(
        Math.abs(GBFORM.inhalt(U) - (5 + 2 * mehr) * (3.4 + 2 * mehr)) < 0.6,
        `${GBFORM.inhalt(U).toFixed(1)} m² of level ground instead of ${((5 + 2 * mehr) * (3.4 + 2 * mehr)).toFixed(1)}`
      );
    }
  });
test('a terrace on a slope ends on the height of the door it lies before; a door on another side says nothing', () => {
  const site0 = ideenOrt(grundstueck('steil')),
    hoehe = ENTWLAGE.hoehe(site0),
    // a terrace of 4 by 3 metres on free ground, and a door right at its edge or twelve metres off
    frei = p => Math.min(GBFORM.abstand(site0.boundary, ...p), ...site0.buildings.map(b => -GBFORM.abstand(b.foot, ...p))), // prettier-ignore
    K = GBFORM.kasten(site0.boundary);
  let m = [0, 0];
  for (let x = K[0]; x < K[1]; x++) for (let y = K[2]; y < K[3]; y++) if (frei([x, y]) > frei(m)) m = [x, y];
  const e = GBFORM.legen([[-2, -1.5], [2, -1.5], [2, 1.5], [-2, 1.5]].map(p => [m[0] + p[0], m[1] + p[1], 1]), { zu: true, az: 90 }), // prettier-ignore
    I = [{ typ: 'platz-frei', x: e.x, y: e.y, az: e.az, o: e.o, st: 'terrasse' }],
    mit = doors => ENTWHANG.ebenen(I, { ...site0, doors }, GBIDEEN.bau),
    hoch = E => ENTWHANG.mit(E, hoehe)(...m);
  // before it, a little up the slope: its steps end on the terrace
  const vor = [m[0] + 1.2, m[1] + 2.2],
    E1 = mit([{ key: 'haus1', x: vor[0], y: vor[1] + 1, ax: vor[0], ay: vor[1] }]);
  assert.ok(Math.abs(hoch(E1) - hoehe(...vor)) < 0.12, `${hoch(E1)} at the door ${hoehe(...vor)}`);
  // on the other side of the house: as much is cut as filled
  const weg = K[0] + 1 > m[0] - 12 ? [m[0] + 12, m[1] + 8] : [m[0] - 12, m[1] - 8],
    E2 = mit([{ key: 'haus1', x: weg[0], y: weg[1], ax: weg[0], ay: weg[1] }]);
  assert.equal(E2[0].o.stufe, 'aus');
  assert.ok(Math.abs(hoch(E2) - hoehe(...m)) < 0.2, `${hoch(E2)} on ground of ${hoehe(...m)}`);
});
test('two places that meet on a slope lie on one height', () => {
  const site = ideenOrt(grundstueck('steil')),
    hoehe = ENTWLAGE.hoehe(site),
    frei = p => Math.min(GBFORM.abstand(site.boundary, ...p), ...site.buildings.map(b => -GBFORM.abstand(b.foot, ...p))), // prettier-ignore
    K = GBFORM.kasten(site.boundary);
  let m = [0, 0];
  for (let x = K[0]; x < K[1]; x++) for (let y = K[2]; y < K[3]; y++) if (frei([x, y]) > frei(m)) m = [x, y];
  // a terrace and a pond below it, wall to wall
  const teil = (typ, st, y0, y1) => {
      const e = GBFORM.legen([[-1.6, y0], [1.6, y0], [1.6, y1], [-1.6, y1]].map(p => [m[0] + p[0], m[1] + p[1], 1]), { zu: true, az: 90 }); // prettier-ignore
      return { typ, x: e.x, y: e.y, az: e.az, o: e.o, st };
    },
    I = [teil('platz-frei', 'sitz', 0, 3.4), teil('teich-frei', 'wasser', -2.4, -0.05)],
    h = ENTWHANG.mit(ENTWHANG.ebenen(I, site, GBIDEEN.bau), hoehe),
    a = h(m[0], m[1] + 1.7),
    b = h(m[0], m[1] - 1.2);
  assert.ok(Math.abs(hoehe(m[0], m[1] + 1.7) - hoehe(m[0], m[1] - 1.2)) > 0.3, 'the ground falls between them');
  assert.ok(Math.abs(a - b) < 0.05, `${a.toFixed(2)} and ${b.toFixed(2)}`);
});
test('what stands on one foot needs no ground of its own: a lantern on its hook is pushed into the slope as it is, a bench gets its level place', () => {
  const site = { ...ideenOrt(grundstueck('steil')), buildings: [], doors: [] },
    K = GBFORM.kasten(site.boundary),
    m = [(K[0] + K[1]) / 2, (K[2] + K[3]) / 2],
    lampe = { typ: 'ding', x: m[0], y: m[1], az: 0, o: { w: 0.4, d: 0.3, h: 1.4, moebel: [{ d: 'laterne-haken', x: 0, y: 0, az: 90 }] }, st: 'ent-licht' }, // prettier-ignore
    bank = { typ: 'gartenbank', x: m[0] + 4, y: m[1], az: 0, o: {}, st: 'sitz' };
  assert.deepEqual(ENTWHANG.ebenen([lampe], site, GBIDEEN.bau), []);
  assert.equal(ENTWHANG.ebenen([lampe, bank], site, GBIDEEN.bau).length, 1);
  // beside the bench, in the same corner, it stands on the bench's place
  const daneben = { ...lampe, x: bank.x + 1.1, st: 'sitz' },
    [E, ...mehr] = ENTWHANG.ebenen([bank, daneben], site, GBIDEEN.bau);
  assert.equal(mehr.length, 0);
  assert.ok(GBFORM.abstand(GBFORM.welt(E, GBFORM.umriss(E.o.f)), daneben.x, daneben.y) > 0, 'the lantern on it, too');
});
test('… also in the garden one stands in: the shelf keeps the height of a level place to the centimetre, that of a hut to five', () => {
  for (const h of [0.97, 0.54, -0.33]) assert.equal(GBKAT.opts('boden-eben', { h, stufe: 'unten' }).h, h);
  assert.equal(GBKAT.opts('laube', { h: 2.43 }).h, 2.45);
});
test('a level place reaches under every corner of what stands on it, also where a way passes right beside it', () => {
  const site = { ...ideenOrt(grundstueck('steil')), buildings: [], doors: [] },
    K = GBFORM.kasten(site.boundary);
  let m = [0, 0];
  for (let x = K[0]; x < K[1]; x++)
    for (let y = K[2]; y < K[3]; y++)
      if (GBFORM.abstand(site.boundary, x, y) > GBFORM.abstand(site.boundary, ...m)) m = [x, y];
  // a round place, a square one and one with a pointed corner; the ways pass them at every angle, a little on them, touching, a hand's breadth off, and one ends beside them
  const FORM = {
    rund: Array.from({ length: 60 }, (_, i) => [2 * Math.cos((i * Math.PI) / 30), 2 * Math.sin((i * Math.PI) / 30)]),
    eckig: [[-1.6, -1.3, 1], [1.6, -1.3, 1], [1.6, 1.3, 1], [-1.6, 1.3, 1]], // prettier-ignore
    spitz: [[-1.8, -1.2, 1], [2.2, -1.2, 1], [-0.6, 1.6, 1]], // prettier-ignore
  };
  let n = 0,
    knapp = [Infinity, ''];
  for (const [form, F0] of Object.entries(FORM)) {
    const e = GBFORM.legen(F0.map(p => [m[0] + p[0], m[1] + p[1], p[2]]), { zu: true, az: 90 }), // prettier-ignore
      platz = { typ: 'platz-frei', x: e.x, y: e.y, az: e.az, o: e.o, st: 'sitz' },
      P = GBREGELN.grundriss(platz, GBIDEEN.bau(platz.typ, platz.o));
    for (let w = 0; w < 360; w += 15)
      for (const ab of [-0.15, 0, 0.12])
        for (const bis of [6, 0.4]) {
          const u = [Math.cos((w * Math.PI) / 180), Math.sin((w * Math.PI) / 180)],
            weit = Math.max(...P.map(p => (p[0] - m[0]) * u[0] + (p[1] - m[1]) * u[1])) + 0.5 + ab,
            L = [[-6, 0], [0, 0.01], [bis, 0]].map(([s, t]) => [m[0] + u[0] * (weit + t) - u[1] * s, m[1] + u[1] * (weit + t) + u[0] * s]), // prettier-ignore
            g = GBFORM.legen(L, { az: 90 }),
            weg = { typ: 'weg-frei', x: g.x, y: g.y, az: g.az, o: { ...g.o, f: { ...g.o.f, b: 1 } }, st: 'weg' };
          for (const q of ENTWHANG.ebenen([platz, weg], site, GBIDEEN.bau)) {
            const U = GBFORM.welt(q, GBFORM.umriss(q.o.f));
            n++;
            for (const p of P) {
              const d = GBFORM.abstand(U, p[0], p[1]);
              if (d < knapp[0]) knapp = [d, `${form}, a way at ${w}°, ${ab} m off, to ${bis}`];
            }
          }
        }
  }
  assert.ok(n > 300, `${n} level places`);
  assert.ok(knapp[0] > 0.004, `${knapp[1]}: ${(knapp[0] * 100).toFixed(1)} cm of level ground beside it`);
});
test('a level area beside the border ends before it, with room for its wall', () => {
  const site = ideenOrt(grundstueck('steil')),
    bd = site.boundary;
  let n = 0;
  bd.forEach((a, i) => {
    const b = bd[(i + 1) % bd.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 9) return;
    // two and a half metres square, half a metre from the middle of this side
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      z = GBFORM.drin(bd, (a[0] + b[0]) / 2 - u[1] * 0.3, (a[1] + b[1]) / 2 + u[0] * 0.3) ? 1 : -1,
      p = (s, t) => [(a[0] + b[0]) / 2 + u[0] * s - u[1] * t * z, (a[1] + b[1]) / 2 + u[1] * s + u[0] * t * z, 1],
      e = GBFORM.legen([p(-1.25, 0.5), p(1.25, 0.5), p(1.25, 3), p(-1.25, 3)], { zu: true, az: 90 });
    for (const q of ENTWHANG.ebenen(
      [{ typ: 'platz-frei', x: e.x, y: e.y, az: e.az, o: e.o, st: 'sitz' }],
      site,
      GBIDEEN.bau
    )) {
      const U = GBFORM.welt(q, GBFORM.umriss(q.o.f));
      n++;
      for (const v of U) assert.ok(GBFORM.abstand(bd, v[0], v[1]) > 0.25, `side ${i}: ${GBFORM.abstand(bd, v[0], v[1]).toFixed(2)} m`); // prettier-ignore
    }
  });
  assert.ok(n >= 2, `${n} sides`);
});
test('the check knows the whole of a way that turns a corner, and the old bench of the scenes as a seat', () => {
  const site = { ...ideenOrt(grundstueck('reihe')), boundary: [[-20, -20], [20, -20], [20, 20], [-20, 20]], buildings: [], doors: [], belag: [], wege: [{ L: [[-5, -5], [5, -5], [5, 5]], b: 4 }] }, // prettier-ignore
    e = GBFORM.legen([[1, -7, 1], [6.8, -7, 1], [6.8, -6.5, 1], [1, -6.5, 1]], { zu: true, az: 90 }), // prettier-ignore
    F = ENTWPRUEF.pruefe(
      { items: [{ typ: 'beet-frei', x: e.x, y: e.y, az: e.az, o: e.o, st: 'beet' }], pflanzen: [] },
      site,
      { bau: GBIDEEN.bau }
    ).fehler;
  assert.equal(F.filter(f => f.art === 'belag').length, 1, 'a bed along the outer edge of the bend');
  assert.ok(ENTWPRUEF.sitz({ typ: 'ding', o: { moebel: [{ d: 'sz-gartenbank' }] } }, GBIDEEN.dinge));
});
test('a way that ends at the foot of the steps before a door leads there', () => {
  // (on a slope the door stands two metres up, and its steps run along the wall)
  const site = { ...ideenOrt(grundstueck('reihe')), boundary: [[-20, -20], [20, -20], [20, 20], [-20, 20]], buildings: [], belag: [], wege: [], gate: [-19.5, 0] }, // prettier-ignore
    g = GBFORM.legen([[-19.5, 0], [-6, 0.1], [0, 0]], { az: 90 }), // prettier-ignore
    weg = { typ: 'weg-frei', x: g.x, y: g.y, az: g.az, o: { ...g.o, f: { ...g.o.f, b: 1.2 }, belag: 'kies' }, st: 'weg' },
    ende = doors => ENTWPRUEF.pruefe({ items: [weg], pflanzen: [] }, { ...site, doors }, { bau: GBIDEEN.bau }).fehler.filter(f => f.art === 'ende').length; // prettier-ignore
  assert.equal(ende([{ key: 'haus1', art: 'tuer', x: 3.4, y: 0.9, ax: 0.2, ay: 0.1 }]), 0);
  assert.equal(ende([{ key: 'haus1', art: 'tuer', x: 3.4, y: 0.9, ax: 3.4, ay: -1.6 }]), 1);
});
