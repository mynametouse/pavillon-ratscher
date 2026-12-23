// feat/garten-aufbau: the construction of the planned buildings as a carpenter would build it – what the phases showed up and
// gbau/gb_bau.js now does (marked // garten-aufbau): the rafters over a porch rest on purlins, the sills stand on the floor, the
// gables' boards are in the list, the knee braces are true 7 × 7 cm timbers, the wood store's bearers are in the list. Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const HAUS = GBKAT.TYPEN.filter(T => T.kind === 'haus' && !T.ganz), // (natur-haeuser: the framed house only)
  OFFEN = GBKAT.TYPEN.filter(T => T.kind === 'offen');
// every roof, wall and porch a house can have, at its smallest and largest
const hausVar = T => {
  const V = [{}, { w: T.lim.w[1], d: T.lim.d[1] }, { w: T.lim.w[0], d: T.lim.d[0] }];
  for (const dach of ['sattel', 'pult', 'flach'])
    for (const first of ['giebel', 'traufe'])
      for (const wand of ['deckel', 'stulp', 'block'])
        for (const veranda of [0, 1.2, 2]) V.push({ dach, first, wand, veranda });
  return V;
};
const offenVar = T => [
  {},
  { w: T.lim.w[1], d: T.lim.d[1] },
  { w: T.lim.w[0], d: T.lim.d[0] },
  { dach: 'pult' },
  { dach: 'sattel' },
];
const each = (L, V, f) => {
  for (const T of L)
    for (const o of V(T)) {
      const B = GBBAU.build(T.id, o);
      f(B, T.id + ' ' + JSON.stringify(o) + ': ');
    }
};
// a box's extent along the axis ax ('x' | 'y') and across it, its top
const along = (p, ax) => (ax === 'y' ? [p.a[2], p.a[3]] : [p.a[0], p.a[1]]),
  across = (p, ax) => (ax === 'y' ? [p.a[0], p.a[1]] : [p.a[2], p.a[3]]);
const polyArea = P =>
  Math.abs(P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0)) / 2;
// the rafters: timber prisms 6 cm thick along the roof's axis, their underside from poly[0] to poly[1]
const rafters = B =>
  B.parts.filter(
    p => p.t === 'prism' && (p.m === 'holz' || p.m === 'trim') && near(p.a1 - p.a0, 0.06) && p.poly.length === 4
  );
// what carries a rafter: a timber box under it – along the roof's axis under the rafter, and somewhere across it the rafter's
// underside no more than 2 cm above the box's top or at most 4 cm into it (the notch a carpenter cuts over a plate)
function traeger(B, r) {
  const [[b0, z0], [b1, z1]] = r.poly,
    zu = b => z0 + ((z1 - z0) * (b - b0)) / (b1 - b0);
  return B.parts.filter(p => {
    if (p.t !== 'box' || (p.m !== 'holz' && p.m !== 'trim')) return false;
    const [l0, l1] = along(p, r.ax),
      [c0, c1] = across(p, r.ax);
    if (Math.min(l1, r.a1) - Math.max(l0, r.a0) < 0.01) return false;
    const lo = Math.max(c0, Math.min(b0, b1)),
      hi = Math.min(c1, Math.max(b0, b1));
    if (hi - lo < 0.01) return false;
    const g1 = zu(lo) - p.a[5],
      g2 = zu(hi) - p.a[5];
    return Math.min(g1, g2) <= 0.02 && Math.max(g1, g2) >= -0.04;
  });
}

test('the rafters over a porch rest on a purlin on each side – from the house wall to the porch plate, part of the frame', () => {
  let n = 0;
  each(HAUS, hausVar, (B, tag) => {
    const o = B.o,
      hw = o.w / 2,
      hd = o.d / 2,
      ver = o.veranda || 0,
      sattel = o.dach === 'sattel';
    // every rafter within the walls and the porch (not the gables' overhang) rests on something: a saddle roof's rafter on the wall or
    // the porch's purlin at its foot (at the ridge the pairs hold each other), a mono-pitch rafter on at least two walls
    for (const r of rafters(B)) {
      const inner =
        r.ax === 'y' ? r.a0 >= -hd - 1e-9 && r.a1 <= hd + ver + 1e-9 : r.a0 >= -hw - 1e-9 && r.a1 <= hw + 1e-9;
      if (!inner) continue;
      const t = traeger(B, r);
      assert.ok(t.length >= (sattel ? 1 : 2), tag + 'a rafter in the air at ' + r.ax + ' ' + r.a0.toFixed(3));
      n++;
    }
    const rows = B.list.filter(e => e.bez === 'Fußpfette');
    if (!(ver > 0 && sattel))
      return void assert.equal(rows.length, 0, tag + 'purlins only under a saddle roof over a porch');
    // the two purlins: 9 × 12 cm, from the house's frame to the porch's plate, on the porch's corner posts' line – inside the outline
    const pf = B.parts.filter(
      p =>
        p.t === 'box' &&
        p.m === 'holz' &&
        near(p.a[1] - p.a[0], 0.09) &&
        near(p.a[5] - p.a[4], 0.12) &&
        p.a[3] - p.a[2] > ver - 0.2
    );
    assert.equal(pf.length, 2, tag + 'two purlins');
    for (const p of pf) {
      assert.ok(
        p.a[0] >= -hw - 1e-9 && p.a[1] <= hw + 1e-9 && near(p.a[2], hd - 0.02) && near(p.a[3], hd + ver - 0.105),
        tag + 'purlin from wall to plate ' + p.a
      );
      assert.equal(p.ph, 3, tag + 'with the frame');
      const plate = B.parts.find(
        q => q.t === 'box' && q.m === 'holz' && near(q.a[2], hd + ver - 0.105) && q.a[1] - q.a[0] > o.w - 0.01
      );
      assert.ok(plate && near(plate.a[5], p.a[5]), tag + 'level with the porch plate');
    }
    assert.deepEqual(
      rows.map(e => [e.q.join('/'), e.n, e.ph, e.kat]),
      [['9/12', 2, 3, 'Veranda']],
      tag + 'the list row'
    );
    assert.ok(rows[0].len >= ver - 0.105 + 0.02 - 1e-9, tag + 'long enough');
  });
  assert.ok(n > 2000, n + ' rafters checked');
});

test('the sills stand on the floor: the boards run on under the walls, the list has the boards that are drawn', () => {
  each(HAUS, hausVar, (B, tag) => {
    const P = B.parts,
      zf = 0.12 + 0.1 + 0.027;
    // the sills: timber 7 cm high on the floor's level along the walls
    const sills = P.filter(
      p => p.t === 'box' && p.m === 'holz' && p.ph === 3 && near(p.a[4], zf) && near(p.a[5], zf + 0.07)
    );
    assert.ok(sills.length >= 4, tag + 'sills ' + sills.length);
    const floor = P.filter(
      p => p.t === 'box' && p.ph === 2 && (p.m === 'boden' || p.m === 'platte') && near(p.a[5], zf)
    );
    for (const s of sills) {
      const ax = s.a[1] - s.a[0] > s.a[3] - s.a[2] ? 'x' : 'y',
        [a0, a1] = along(s, ax),
        [c0, c1] = across(s, ax);
      // the boards under it, end to end along the sill
      const iv = floor
        .filter(f => across(f, ax)[0] <= c0 + 1e-9 && across(f, ax)[1] >= c1 - 1e-9)
        .map(f => along(f, ax))
        .sort((a, b) => a[0] - b[0]);
      let at = a0;
      for (const [p, q] of iv) if (p <= at + 1e-6) at = Math.max(at, q);
      assert.ok(at >= a1 - 1e-6, tag + 'a sill not on the floor from ' + at.toFixed(3) + ' to ' + a1.toFixed(3));
    }
    // the floor in the list is the floor that is drawn (under the sills too); the threshold and the porch are separate
    const drawn = floor.reduce((s, p) => s + (p.a[1] - p.a[0]) * (p.a[3] - p.a[2]), 0),
      listed = B.list.filter(e => e.kat === 'Boden' && !e.q && e.ph === 2).reduce((s, e) => s + e.m2, 0);
    assert.ok(near(drawn, listed, 1e-9), tag + 'floor drawn ' + drawn + ' listed ' + listed);
  });
});

test("the cladding in the list is the cladding drawn – walls, gables, the wedges under a mono-pitch roof, the block planks' ends", () => {
  each(HAUS, hausVar, (B, tag) => {
    const glasW = B.o.wand === 'glas';
    let drawn = 0;
    for (const p of B.parts) {
      if (p.m !== 'fassV' && p.m !== 'fassH') continue;
      if (p.t === 'prism') drawn += polyArea(p.poly);
      else {
        const d = [p.a[1] - p.a[0], p.a[3] - p.a[2], p.a[5] - p.a[4]].sort((a, b) => a - b);
        // the battens over the joints are listed with the boards (Boden-Deckel-Schalung)
        if (d[0] > 0.015) drawn += d[1] * d[2];
      }
    }
    const name = glasW ? 'Schalung der Brüstung' : GBKAT.nameOf(GBKAT.WAENDE, B.o.wand),
      listed = B.list.filter(e => e.kat === 'Wände' && e.bez === name).reduce((s, e) => s + e.m2, 0);
    assert.ok(
      near(listed, drawn * 1.08, 1e-6),
      tag + name + ' listed ' + listed.toFixed(3) + ', drawn ' + drawn.toFixed(3) + ' + 8 %'
    );
    assert.ok(
      B.list.filter(e => e.kat === 'Wände' && !e.q).every(e => e.ph === 6),
      tag + 'with the façade'
    );
    // the panes: what is drawn, a glass gable rounded up a little
    const glas = B.parts
        .filter(p => p.m === 'glas')
        .reduce((s, p) => {
          if (p.t === 'prism') return s + polyArea(p.poly);
          const d = [p.a[1] - p.a[0], p.a[3] - p.a[2], p.a[5] - p.a[4]].sort((a, b) => a - b);
          return s + d[1] * d[2];
        }, 0),
      gl = B.list.filter(e => e.kat === 'Glas').reduce((s, e) => s + e.m2, 0);
    assert.ok(
      gl >= glas - 1e-6 && gl <= glas * 1.03 + 1e-6,
      tag + 'glass listed ' + gl.toFixed(3) + ', drawn ' + glas.toFixed(3)
    );
  });
  // the gables of the hut (its ridge runs from the door to the back): two triangles as wide as the hut, half as high as the roof's rise
  const B = GBBAU.build('laube', {}),
    hw = B.o.w / 2,
    rows = B.list.filter(e => e.bez.startsWith('Boden-Deckel'));
  assert.equal(rows.length, 2);
  assert.ok(near(rows[1].m2, 2 * hw * hw * Math.tan((B.o.neig * Math.PI) / 180) * 1.08, 1e-9), JSON.stringify(rows));
});

test('knee braces: 7 × 7 cm at 45°, cut plumb at the post and level under the beam – listed at their long edge, as many as drawn', () => {
  let n = 0;
  each(OFFEN, offenVar, (B, tag) => {
    const row = B.list.find(e => e.bez === 'Kopfband');
    const braces = B.parts.filter(
      p => p.t === 'prism' && p.m === 'holz' && p.ax === 'y' && near(p.a1 - p.a0, 0.07) && p.poly.length === 4
    );
    if (B.o.latten) return void assert.ok(!row && !braces.length, tag + 'a slatted store has none');
    assert.ok(
      row && row.n === braces.length && braces.length >= 4,
      tag + 'count ' + (row && row.n) + ' / ' + braces.length
    );
    assert.deepEqual([row.q.join('/'), row.len, row.ph], ['7/7', 0.8, 3], tag + 'the row');
    const posts = B.parts.filter(p => p.t === 'box' && p.m === 'holz' && p.a[5] - p.a[4] > 1.5),
      beams = B.parts.filter(p => p.t === 'box' && p.m === 'holz' && p.a[1] - p.a[0] > B.o.w);
    for (const b of braces) {
      const [p0, p1, p2, p3] = b.poly,
        len = (u, v) => Math.hypot(v[0] - u[0], v[1] - u[1]);
      // a long edge at 45°, the other parallel to it 7 cm away
      assert.ok(
        near(len(p0, p1), 0.55 * Math.SQRT2) && near(Math.abs(p1[0] - p0[0]), p1[1] - p0[1]),
        tag + '45° ' + JSON.stringify(b.poly)
      );
      const dx = p1[0] - p0[0],
        dz = p1[1] - p0[1],
        dist = Math.abs((p3[0] - p0[0]) * dz - (p3[1] - p0[1]) * dx) / Math.hypot(dx, dz);
      assert.ok(near(dist, 0.07) && near((p2[0] - p3[0]) * dz - (p2[1] - p3[1]) * dx, 0), tag + '7 cm thick');
      assert.ok(
        row.len >= len(p0, p1) - 1e-9 && row.len - len(p0, p1) < 0.05,
        tag + 'the list length is the long edge, to 5 cm'
      );
      // plumb at a post's face, level at a beam's underside, both inside the post and beam row
      assert.ok(
        near(p0[0], p3[0]) &&
          posts.some(
            q =>
              (near(q.a[0], p0[0]) || near(q.a[1], p0[0])) &&
              q.a[2] <= b.a0 + 1e-9 &&
              q.a[3] >= b.a1 - 1e-9 &&
              q.a[5] >= p0[1] - 1e-9
          ),
        tag + 'at the post'
      );
      assert.ok(
        near(p1[1], p2[1]) && beams.some(q => near(q.a[4], p1[1]) && q.a[2] <= b.a0 + 1e-9 && q.a[3] >= b.a1 - 1e-9),
        tag + 'under the beam'
      );
      n++;
    }
  });
  assert.ok(n > 40, n + ' braces');
});

test("the wood store's bearers are timber in the list – as many as drawn, put down last before the wood", () => {
  for (const T of OFFEN.filter(T => GBBAU.build(T.id, {}).o.latten))
    for (const o of offenVar(T)) {
      const B = GBBAU.build(T.id, o),
        tag = T.id + ' ' + JSON.stringify(o) + ': ',
        bearers = B.parts.filter(p => p.t === 'box' && p.m === 'holz' && near(p.a[4], 0.02) && near(p.a[5], 0.1)),
        rows = B.list.filter(e => e.bez === 'Lagerholz');
      assert.ok(bearers.length >= 3, tag + bearers.length);
      assert.deepEqual(
        rows.map(e => [e.q.join('/'), e.n, e.ph]),
        [['8/8', bearers.length, 7]],
        tag + 'the row'
      );
      assert.ok(
        bearers.every(p => p.ph === 7 && rows[0].len >= p.a[1] - p.a[0] - 1e-9),
        tag + 'drawn in the same phase, as long'
      );
    }
});
