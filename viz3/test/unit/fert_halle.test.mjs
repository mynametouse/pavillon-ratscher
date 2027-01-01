// V42: the workshop as a place (FHALLE) – every step has one, nothing stands in anything else, the trolley gets everywhere, for the five stages and for any mix of ways
import test from 'node:test';
import assert from 'node:assert/strict';
import { FBLOCK } from '../../src/fert/fert_block.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FHANDW } from '../../src/fert/fert_hand.js';
import { FPLATZ } from '../../src/fert/fert_platz.js';
import { FSTATION } from '../../src/fert/fert_station.js';
import { FWAGEN } from '../../src/fert/fert_wagen.js';
import { FWEGE } from '../../src/fert/fert_wege.js';
import { FHALLE as H } from '../../src/fert/fert_halle.js';
for (const n of ['leim', 'saege', 'tisch', 'oel', 'laser', 'packen', 'arm', 'idee', 'teilen'])
  await import(`../../src/fert/fert_st_${n}.js`);
const B = FBRETT.ok({ l: 398, b: 250, h: 30, holz: 'raeucher', gravur: 'Ratscher', rille: true, unten: 'schweizer' });
const FALKO = Object.assign({}, FWEGE.mitCnc, { platten: 'wagen', leimen: 'zwingen', saegen: 'mass', wenden: 'arm', schleifen: 'arm', waessern: 'nebel', fein: 'arm', raeuchern: 'schrank', oelen: 'arm', gravur: 'arm', kontrolle: 'kamera', verpacken: 'arm' }); // prettier-ignore
function film(wege) {
  const we = Object.assign({}, FWEGE.STUFEN[0].wege, wege),
    A = FBLOCK.ablauf(B, { rauch: true, presse: we.leimen === 'zwingen' ? 'zwingen' : 'rahmen', fraese: we['planen-o'] === 'cnc', hobeln: we.format === 'hobel', hand: FHANDW.schritte(B, we, () => 1), wege: we, min: () => 1 }); // prettier-ignore
  return { A, F: H.folge(A, we) };
}
const ueber = (a, b) =>
  Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.011 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 0.011;
// the arm's cell and the router are one group, the gluing table is the mill's too; what the garden has set stands as it stands
const gruppe = id => ({ arm: 'fraese', leim: 'saege' })[id] || id;
const STEHT = ['saege', 'leim', 'trommel', 'kreis']; // (as they stand there today)
let fahrten = 0,
  gestreift = 0;
function pruefe(p, F, name, mehr = []) {
  const fest = [...STEHT, ...mehr];
  const L = p.L;
  for (const [i, a] of L.entries())
    for (const b of L.slice(i + 1)) {
      if (gruppe(a.id) === gruppe(b.id) || (fest.includes(a.id) && fest.includes(b.id))) continue;
      for (const m of a.moebel) for (const q of b.moebel) assert.ok(!ueber(m, q), `${name}: ${a.id} in ${b.id}`);
      for (const [u, v] of [[a, b], [b, a]]) // prettier-ignore
        for (const f of u.frei)
          for (const q of v.moebel) if (!(fest.includes(u.id) && fest.includes(v.id))) assert.ok(!ueber(f, q), `${name}: ${v.id} where one stands at ${u.id}`); // prettier-ignore
    }
  let m = 0;
  for (let i = 1; i < F.length; i++) {
    if (F[i].ort === F[i - 1].ort) continue;
    const w = H.weg(p, F[i - 1].ort, F[i].ort);
    assert.ok(w && w.frei, `${name}: no way from ${F[i - 1].ort} to ${F[i].ort}`);
    assert.ok(w.P.length >= 2 && w.m >= 0 && w.m < 60, `${name}: ${F[i - 1].ort} to ${F[i].ort} ${w.m}`);
    m += w.m;
    fahrten++;
    if (!w.mann) gestreift++;
  }
  return m;
}
// ---- the trips as the film makes them ----
const STUFEN = [...FWEGE.STUFEN.map(s => [s.id, s.wege]), ['falko', FALKO]];
const amTisch = p => p.ort.leim.x === H.TISCH[0] && p.ort.leim.y === H.TISCH[1];
// [from, to, which cart]: the wood goes from place to place (glued right before the rails the block needs none), and the empty carts go to their corner and come from there
function gaenge(p, F) {
  const L = [];
  for (let i = 1; i < F.length; i++) {
    const [a, b] = [F[i - 1].ort, F[i].ort];
    if (a === b || (a === 'leim' && amTisch(p))) continue;
    L.push(a === 'leim' ? ['leim', 'vortisch', 'block'] : [a, b, a === 'platten' ? 'platten' : 'bretter']);
  }
  L.push(['leim', 'park:platten', 'platten'], ['park:platten', 'platten', 'platten'], ['park:bretter', 'saege', 'bretter'], [F.at(-1).ort, 'park:bretter', 'bretter']); // prettier-ignore
  if (!amTisch(p)) L.push(['park:block', 'leim', 'block'], ['vortisch', 'park:block', 'block']);
  return L;
}
const kasten = (was, [x, y, az], g = 0) => {
  const M = FWAGEN.MASS[was],
    [u, v] = az % 180 ? [M.l / 2, M.w / 2] : [M.w / 2, M.l / 2];
  return [x - u - g, x + u + g, y - v - g, y + v + g];
};
// every point of the cart, and of him who walks behind it, all along the trip: in none of R [x0, x1, y0, y1, h]; over what lies on the ground he steps
function frei(p, [a, b, was], w, R, name) {
  const M = FWAGEN.MASS[was],
    wo = q => (q.startsWith('park:') ? p.park[q.slice(5)] : p.ort[q].wagen),
    o = ([x, y, az]) => ({ x, y, az }),
    T = FWAGEN.bahn({ was, P: w.P, von: o(wo(a)), nach: o(wo(b)) }),
    Q = [];
  for (let u = -1; u <= 1.001; u += 0.25)
    for (let v = -1; v <= 1.001; v += 0.125) Q.push([(u * M.w) / 2, (v * M.l) / 2, 0]);
  for (let u = -0.3; u <= 0.301; u += 0.15) for (let v = -0.3; v <= 0.301; v += 0.15) Q.push([u, v - M.mann, 1]);
  for (let i = 0; i < T.n; i += 3) {
    const s = Math.sin((T.th[i] * Math.PI) / 180),
      c = Math.cos((T.th[i] * Math.PI) / 180),
      [X, Y] = T.C[i];
    for (const [u, v, mann] of Q) {
      const x = X + u * c + v * s,
        y = Y - u * s + v * c;
      const q = R.find(
        q => !(mann && q[4] < 0.15) && x > q[0] + 0.03 && x < q[1] - 0.03 && y > q[2] + 0.03 && y < q[3] - 0.03
      );
      if (q)
        assert.fail(
          `${name}: ${a} → ${b}, ${mann ? 'who pushes' : 'the cart'} at ${x.toFixed(2)}, ${y.toFixed(2)} in ${q}`
        );
    }
  }
}
test('every place says all that the others ask for', () => {
  for (const [id, O] of Object.entries(H.ORT)) {
    assert.ok(O.n && O.w > 0 && O.d > 0, id);
    assert.ok(['muss', 'soll', 'egal'].includes(O.dach), id);
    assert.ok(O.strom >= 0 && O.wagen.length === 3 && Object.keys(O.szenen).length, id);
    for (const [k, s] of Object.entries(O.szenen)) {
      assert.ok(s.h > 0.3 && s.h < 2.3, `${id} ${k}`);
      for (const q of ['kasten', 'leute']) assert.ok(s[q].length === 4 && s[q].every(v => Math.abs(v) < 3.1), `${id} ${k} ${q}`); // prettier-ignore
      // the trolley stands beside the furniture, not in it, and not where somebody walks up and down
      const [x, y, az] = s.wagen,
        [u, v] = az % 180 === 90 ? [0.5, 0.3] : [0.3, 0.5];
      for (const r of s.moebel) assert.ok(!ueber(r, [x - u, x + u, y - v, y + v]) || O.aussen, `${id} ${k}: trolley in the furniture`); // prettier-ignore
    }
  }
  assert.deepEqual(H.ORT.arm.saeule, [0, -0.42]);
  // the column of the cell is where the router's own arm stands
  const [fx, fy] = H.ORT.arm.fraese;
  assert.ok(
    Math.abs(FPLATZ.ZELLE.arm[0] + fx) < 1e-9 && Math.abs(FPLATZ.ZELLE.arm[1] + fy - H.ORT.arm.saeule[1]) < 1e-9
  );
});
test('every scene and every step of the film has its place, one after the other', () => {
  for (const D of FSTATION.L) assert.ok(H.ORT[H.ortVon({ szene: D.id })], D.id);
  for (const q of [...FWEGE.STUFEN.map(s => s.wege), FALKO]) {
    const { A, F } = film(q);
    for (const s of A.schritte) assert.ok(H.ORT[H.ortVon(s)], `${s.kap} ${s.id}`);
    let i = 0;
    for (const f of F) {
      assert.equal(f.von, i, f.ort);
      if (f.ort === 'fraese') assert.equal(f.bis, i - 1);
      i = f.bis + 1;
    }
    assert.equal(i, A.schritte.length);
    assert.equal(F.some(f => f.ort === 'fraese'), A.fraese); // prettier-ignore
  }
  assert.deepEqual(film(FWEGE.STUFEN[0].wege).F.map(f => f.ort), ['platten', 'leim', 'saege', 'trommel', 'kreis', 'bank', 'kreis', 'bank', 'rauch', 'bank', 'gravur', 'ende', 'ende']); // prettier-ignore
});
test('the five stages, laid by hand: nothing in anything, a way everywhere, a roof one can pay', () => {
  const M2 = { heute: 40, schnell: 48, halb: 60, zelle: 76, linie: 58 },
    fraese = [];
  for (const q of FWEGE.STUFEN) {
    const { F } = film(q.wege),
      p = H.plan(F, { stufe: q.id }),
      m = pruefe(p, F, q.id);
    assert.ok(p.hand, q.id + ' as it was laid');
    assert.ok(p.gang >= 1.1, `${q.id}: the way is ${p.gang} m wide`);
    assert.ok(p.m2 <= M2[q.id] && p.d <= 5.6, `${q.id}: ${p.w} × ${p.d}`);
    assert.ok(p.dach.muss + p.dach.soll > p.m2 - 0.02 && p.dach.muss <= p.m2, q.id);
    assert.ok(m < 90, `${q.id}: ${m} m of way`);
    if (p.ort.fraese) fraese.push([p.ort.fraese.x, p.ort.fraese.y]);
    // the smoke outside, oil away from the dust
    const r = p.ort.rauch.r;
    assert.ok(r[1] < p.rahmen[0] + 0.01, q.id + ': the smoke under the roof');
    if (p.ort.oel && p.ort.bank) assert.ok(Math.hypot(p.ort.oel.x - p.ort.bank.x, p.ort.oel.y - p.ort.bank.y) > 2.5, q.id); // prettier-ignore
  }
  // once it is there the router stays where it is
  assert.equal(fraese.length, 3);
  for (const f of fraese) assert.deepEqual(f, fraese[0]);
});
test("Falko's own mix and sixty others", () => {
  let z = 77;
  const w = n => ((z = (z * 48271) % 2147483647), z % n),
    T = [];
  fahrten = gestreift = 0;
  for (let i = 0; i <= 60; i++) {
    const wege = i ? Object.fromEntries(FWEGE.SCHRITTE.map(s => [s.id, s.wege[w(s.wege.length)].k])) : FALKO, // prettier-ignore
      { F } = film(wege),
      t0 = performance.now(),
      p = H.plan(F, {});
    T.push(performance.now() - t0);
    const name = i + ' ' + p.L.map(e => e.id).join(' ');
    pruefe(p, F, name);
    assert.ok(p.gang >= 1.09, `${name}: the way is ${p.gang} m wide`);
    assert.ok(p.m2 > 8 && p.m2 < 125 && p.d < 6.6, `${name}: ${p.w} × ${p.d}`);
  }
  // laid by nobody's hand somebody may graze an edge here and there, no more
  assert.ok(gestreift < fahrten * 0.03, `${gestreift} of ${fahrten} trips`);
  T.sort((a, b) => a - b);
  assert.ok(T[30] < 900, `${T[30]} ms`); // (once, when the film starts: 200 ms. GitHub's machines work on four long tests at a time and need twice as long)
});
test('the empty carts have a corner of their own: in nobody’s way, before no camera', () => {
  for (const [name, wege] of STUFEN) {
    const { F } = film(wege),
      p = H.plan(F, { stufe: name }),
      K = Object.entries(p.park);
    assert.deepEqual(K.map(q => q[0]).sort(), ['block', 'bretter', 'platten'], name);
    for (const [i, [was, W]] of K.entries()) {
      const k = kasten(was, W, 0.03),
        h = FWAGEN.MASS[was].h;
      for (const [b, V] of K.slice(i + 1)) assert.ok(!ueber(k, kasten(b, V)), `${name}: ${was} in ${b}`);
      assert.ok(!ueber(k, kasten('block', p.ort.vortisch.wagen)), `${name}: ${was} before the rails`);
      for (const e of p.L) {
        if (e.aussen) continue;
        for (const q of [...e.moebel, ...e.frei]) assert.ok(!ueber(k, q), `${name}: ${was} at ${e.id}`);
        assert.ok(!ueber(k, kasten('bretter', e.wagen)), `${name}: ${was} where the trolley stands at ${e.id}`);
        // (what the camera looks at is seen past it)
        const s = Math.sin((e.az * Math.PI) / 180),
          c = Math.cos((e.az * Math.PI) / 180),
          welt = (x, y) => [e.x + (x * c + y * s), e.y + (y * c - x * s)];
        for (const id of e.szenen)
          for (const b of H.ORT[e.id].szenen[id].blick) {
            const [u, v] = [welt(b[0], b[1]), welt(b[3], b[4])];
            for (let t = 0; t < 1; t += 0.01) {
              const [x, y, z] = [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, b[2] + (b[5] - b[2]) * t];
              assert.ok(
                z > h || x < k[0] || x > k[1] || y < k[2] || y > k[3],
                `${name}: ${was} before a camera of ${id}`
              );
            }
          }
      }
    }
  }
});
test('nobody bumps into anything: neither the cart nor he who pushes it, past furniture and the carts at rest', () => {
  for (const [name, wege] of STUFEN) {
    const { F } = film(wege),
      p = H.plan(F, { stufe: name }),
      R = p.L.flatMap(e => e.moebel);
    for (const g of gaenge(p, F)) {
      const da = Object.keys(p.park).filter(k => k !== g[2]),
        steht = da.map(k => ({ x: p.park[k][0], y: p.park[k][1], az: p.park[k][2], w: FWAGEN.MASS[k].w, d: FWAGEN.MASS[k].l })), // prettier-ignore
        w = H.weg(p, g[0], g[1], { was: g[2], steht });
      assert.ok(w && w.frei && w.mann && w.stoesst === 0, `${name}: ${g.join(' ')} ${w && w.stoesst}`);
      frei(p, g, w, [...R, ...da.map(k => [...kasten(k, p.park[k]), 1])], name);
    }
  }
});
test('a cart that stands in the way is gone round, from and to its corner, too', () => {
  const { F } = film(FWEGE.STUFEN[4].wege),
    p = H.plan(F, { stufe: 'linie' }),
    ohne = H.weg(p, 'platten', 'leim'),
    m = [(ohne.P[0][0] + ohne.P.at(-1)[0]) / 2, (ohne.P[0][1] + ohne.P.at(-1)[1]) / 2],
    steht = [{ x: m[0], y: m[1], az: 90, w: 0.5, d: 1.03 }],
    w = H.weg(p, 'platten', 'leim', { was: 'platten', steht });
  assert.ok(w.frei && w.m > ohne.m, `${ohne.m} → ${w.m}`);
  frei(p, ['platten', 'leim', 'platten'], w, [[m[0] - 0.515, m[0] + 0.515, m[1] - 0.25, m[1] + 0.25, 1]], 'round it');
  assert.equal(H.weg(p, 'platten', 'leim').m, ohne.m); // (it stands there for this one trip only)
  const q = H.weg(p, 'park:bretter', 'saege');
  assert.deepEqual([q.P[0], q.P.at(-1)], [p.park.bretter.slice(0, 2), p.ort.saege.wagen.slice(0, 2)]);
  assert.equal(H.weg(p, 'park:nichts', 'saege'), null);
  assert.equal(H.weg(p, 'saege', 'nirgends'), null);
});
test('what stands in the garden stays there, the rest finds room round it', () => {
  const { F } = film(FWEGE.STUFEN[2].wege),
    fest = {
      fraese: { x: -7.4, y: 2.1, az: 35 },
      ende: { x: -2.2, y: 4.4, az: 180 },
      trommel: { x: 3.4, y: 3, az: 90 },
    },
    p = H.plan(F, { stufe: 'halb', fest });
  for (const id of ['fraese', 'ende']) for (const k of ['x', 'y', 'az']) assert.equal(p.ort[id][k], fest[id][k]);
  pruefe(p, F, 'fest', ['fraese', 'ende']);
  // (one that this film does not use is in the way like a tree)
  const u = H.plan(F, { stufe: 'halb', fest: { format: { x: -7, y: 3.4, az: 180 } } });
  assert.ok(!u.ort.format && u.sperr.length === H.ORT.format.szenen.formatsaege.moebel.length);
  for (const e of u.L) for (const m of e.moebel) assert.ok(!ueber(m, [-7.3, -5.95, 2.9, 3.85]), e.id);
  // shifted by two metres the way changes
  const q = H.plan(F, { stufe: 'halb', fest: Object.assign({}, fest, { ende: { x: -4.2, y: 4.4, az: 180 } }) });
  assert.notEqual(H.weg(p, 'gravur', 'ende').m, H.weg(q, 'gravur', 'ende').m);
});
test('the other side of the mill, an order of one’s own', () => {
  const { F } = film(FALKO);
  pruefe(H.plan(F, { seite: -1 }), F, 'behind the mill');
  const p = H.plan(F, { hand: { A: ['platten', 'kamera'], B: ['fraese', 'wasser'], wie: 2 } });
  assert.ok(p.hand && p.ort.kamera.y < 1 && p.ort.wasser.y > 2);
  pruefe(p, F, 'an order of one’s own');
});
test('trees and houses are not built over', () => {
  const { F } = film(FWEGE.STUFEN[2].wege),
    sperr = [{ x: -6, y: 3.6, az: 20, w: 1.6, d: 1.2 }, { x: -9.5, y: -0.4, az: 0, w: 1, d: 1 }], // prettier-ignore
    p = H.plan(F, { stufe: 'halb', sperr });
  pruefe(p, F, 'sperr');
  for (const e of p.L)
    for (const m of e.moebel)
      for (const s of sperr) {
        const r = Math.min(s.w, s.d) / 2;
        assert.ok(!ueber(m, [s.x - r * 0.7, s.x + r * 0.7, s.y - r * 0.7, s.y + r * 0.7]), e.id);
      }
});
test('the ways round what stands there; a shot that sees past the others', () => {
  const { F } = film(FWEGE.STUFEN[4].wege),
    p = H.plan(F, { stufe: 'linie' }),
    w = H.weg(p, 'saege', 'fraese'),
    d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  assert.ok(d(w.P[0], p.ort.saege.wagen) < 0.01 && d(w.P.at(-1), p.ort.fraese.wagen) < 0.01);
  assert.ok(w.m >= d(w.P[0], w.P.at(-1)) - 1e-6);
  const k = p.ort.kamera;
  assert.ok(H.sicht(p, 'saege', [k.x, k.y - 2, 1.2], [k.x, k.y + 2, 0.5]).includes('kamera'));
  assert.deepEqual(H.sicht(p, 'saege', [0, 3, 1.7], [0, 0.5, 1]), []);
  assert.equal(H.weg(p, 'saege', 'trommel'), null);
});
test('at the joiner: no floor, no roof, a way to the car', () => {
  const { F } = film({ 'planen-o': 'lohn', 'planen-u': 'lohn' }),
    p = H.plan(F, {}),
    ohne = H.plan(film({}).F, {});
  assert.ok(p.ort.tischler && p.ort.tischler.aussen && !p.ort.tischler.moebel.length);
  assert.ok(p.m2 <= ohne.m2 + 0.01);
  assert.ok(H.weg(p, 'saege', 'tischler').frei);
});
