// natur-spass: funny things one can really build and use (gbau/gb_spass_rein.js the physics, gbau/gb_spass.js the constructions) – the rope under a
// rider, the ride, the trebuchet, flight and swing against numbers worked out by hand; every thing holds with somebody in it, its plan keeps the
// laws of all plans, its lists have a price. Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { canonBone } from '../../src/core/rig.js';
import { GGSPHAND } from '../../src/gg/gg_spass_hand.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBAUFBAU } from '../../src/gbau/gb_aufbau.js';
import '../../src/gbau/gb_frei_statik.js';
import '../../src/gbau/gb_frei_werk.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { GBSPASS } from '../../src/gbau/gb_spass.js';
import { GBSPREIN as R } from '../../src/gbau/gb_spass_rein.js';
import { GBSPMURMEL as M } from '../../src/gbau/gb_spass_murmel.js';
import { GBSPFORM } from '../../src/gbau/gb_spass_form.js';
import { GBSPRAD as W } from '../../src/gbau/gb_spass_rad.js';

const nah = (a, b, tol, m = '') => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)), `${m} ${a} ≠ ${b}`);
const TYPEN = GBKAT.TYPEN.filter(T => T.spass),
  formen = T => [
    ...T.gr.map(([, w, d, h]) => ({ w, d, h })),
    { w: T.lim.w[0], d: T.lim.d[0], h: T.lim.h[0] },
    { w: T.lim.w[1], d: T.lim.d[1], h: T.lim.h[1] },
  ];

test('the rope: laid out for its rider it hangs as deep as wished, pulls P / (4 f), and its two halves keep its length everywhere', () => {
  const S = R.seil({ l: 20, za: 4, zb: 4, d: 12, m: 85, f: 0.05 });
  // level ends, the load in the middle: 1 m deep; the pull along each half P / (2 sin α), tan α = 1 / 10
  nah(4 - S.z(10), 1, 0.01, 'depth');
  nah(S.zug(10), (85 * 9.81) / (2 * Math.sin(Math.atan(0.1))), 0.01, 'pull');
  // an ellipse round the two ends: both halves together as long as the rope is under its pull there
  for (const x of [1, 3, 7, 12, 18]) {
    const z = S.z(x),
      L = Math.hypot(x, 4 - z) + Math.hypot(20 - x, 4 - z),
      EA = 0.4 * 144 * 100e3;
    nah(L, S.lang * (1 + S.zug(x) / EA), 1e-4, 'length at ' + x);
    assert.ok(z > S.z(10) - 1e-6, 'nowhere deeper than in the middle');
  }
  // empty it hangs in its own curve: the slack left without the stretch, 2 √(10² + 1²) − 20 − T l / EA, as a parabola f = √(3/8 l · slack)
  const schlupf = 2 * Math.sqrt(101) - 20 - (S.zug(10) * 20) / (0.4 * 144 * 100e3);
  nah(S.f0, Math.sqrt(0.375 * 20 * schlupf), 0.01, 'empty');
  assert.ok(S.f0 > 0.75 && S.f0 < 0.87);
  // a heavier rider: deeper, more pull
  assert.ok(S.lage(10, 120 * 9.81).z < S.z(10) && S.lage(10, 120 * 9.81).T > S.zug(10) * 1.3);
  // a tighter rope pulls harder – why nobody stretches it flat
  const straff = R.seil({ l: 20, za: 4, zb: 4, d: 12, m: 85, f: 0.025 });
  assert.ok(straff.zugMax > S.zugMax * 1.9 && straff.zugMax < S.zugMax * 2.1);
});

test('the ride: energy, speed, the brake, the seat – and it comes to rest where the way is lowest', () => {
  for (const w of [13, 20, 28, 34]) {
    const M = GBSPASS.seilMass({ w, h: 1.3 }),
      F = R.fahrt(M.S);
    let t = 0,
      phi = 0,
      seil = 0;
    while (t < 90 && !(F.ruhe > 1.1 && t > 4)) {
      R.fahre(F, 0.02, t < 0.7 ? 1.9 : 0);
      t += 0.02;
      phi = Math.max(phi, Math.abs(F.phi));
      seil = Math.max(seil, F.x);
      assert.ok(F.x > 0 && F.x < M.l, 'on the rope');
    }
    const tag = `${w} m: `;
    // no faster than the drop allows (with what the push gave)
    const drop = M.S.z(F.e.von) - M.S.tief.z;
    assert.ok(F.vmax < Math.sqrt(2 * 9.81 * drop + 2.2) + 0.05, tag + F.vmax);
    assert.ok(F.vmax > 2.2 && F.vmax < 7.5, tag + 'a ride for grown-ups and children: ' + F.vmax);
    assert.ok(t < 60, tag + 'over after ' + t);
    // the coil holds it off the mast, the feet too (the seat swings up to there)
    assert.ok(seil < M.l - 1, tag + 'braked at ' + seil + ' of ' + M.l);
    // (stopped from 3 to 4 m/s it swings up 40 to 55°: v = √(2 g l (1 − cos φ)))
    assert.ok(phi < 0.98, tag + 'the seat swings ' + phi);
    // the feet clear of the grass
    assert.ok(M.S.tief.z - GBSPASS.SB.haengt >= GBSPASS.SB.frei - 0.01, tag + 'clear of the ground');
    assert.ok(M.za > M.zb && M.h >= 1 && M.h < 2.6, tag + JSON.stringify([M.h, M.za, M.zb]));
  }
});

test('flying: without air the parabola of the textbook, with air a little shorter; a step does not matter', () => {
  const v = 20 / Math.SQRT2,
    A = R.flug({ p: [0, 0], v: [v, v], r: 0, luft: false });
  nah(A.weit, (20 * 20) / 9.81, 1e-3, 'v² / g');
  nah(A.hoch, (v * v) / (2 * 9.81), 1e-3, 'v² / 2 g');
  nah(A.t, (2 * v) / 9.81, 1e-3);
  nah(A.v, 20, 1e-3, 'as fast as it started');
  const B = R.flug({ p: [0, 0], v: [v, v], m: 1.6, r: 0.085 });
  assert.ok(B.weit < A.weit * 0.96 && B.weit > A.weit * 0.75, 'drag: ' + B.weit);
  nah(R.flug({ p: [0, 2], v: [15, 9], m: 2, h: 0.001 }).weit, R.flug({ p: [0, 2], v: [15, 9], m: 2 }).weit, 1e-3);
});

test('the trebuchet: it throws forward, farther with more stones, never more than the crate falls; then the arm comes to rest upright', () => {
  for (const d of [2.6, 3.1, 3.7]) {
    let vor = 0;
    for (const n of [1, 2, 3, 4]) {
      const W = GBSPASS.katapultWeit({ d }, n),
        S = R.schuss(Object.assign({}, W.M, { los: W.los })),
        tag = `${d} m, filling ${n}: `;
      assert.ok(W.weit > vor + 3, tag + W.weit);
      vor = W.weit;
      assert.ok(S.energie > 0.1 && S.energie < 0.75, tag + 'the share of the energy that flies away ' + S.energie);
      assert.ok(S.los.winkel > 0.4 && S.los.winkel < 0.95, tag + 'let go at ' + S.los.winkel);
      assert.ok(S.los.p[1] > W.M.achse + W.M.lang, tag + 'high over the axle');
      const E = S.bilder[S.bilder.length - 1];
      nah(E[1], Math.PI / 2, 0.12, tag + 'the arm at rest');
      nah(E[3], -Math.PI / 2, 0.12, tag + 'the crate hangs');
      // the reach is that of the flight of what was let go
      nah(R.flug({ p: S.los.p, v: S.los.v, m: W.M.mk, r: W.M.rk }).weit, W.weit, 1e-6);
      // no jumps between two pictures
      for (let i = 1; i < S.bilder.length; i++)
        assert.ok(Math.abs(S.bilder[i][1] - S.bilder[i - 1][1]) < 0.2, tag + 'picture ' + i);
    }
    assert.ok(vor < 70, 'the garden is not that large: ' + vor);
  }
  // energy is kept while the ball is in the sling (no friction): fall of the crate and the arm = what moves and what was lifted
  const o = Object.assign({}, R.BLIDE, { reib: 0, los: 0.2 }),
    g = 9.81;
  let q = R.ruhe(o),
    auf = true;
  const E = p => {
      const [a, b, c, da, db, dc] = p,
        K = R.kugel(o, p),
        vk = [
          -o.lang * Math.sin(a) * da - o.schlinge * Math.sin(b) * db,
          o.lang * Math.cos(a) * da + o.schlinge * Math.cos(b) * db,
        ],
        vg = [
          o.kurz * Math.sin(a) * da - o.haengt * Math.sin(c) * dc,
          -o.kurz * Math.cos(a) * da + o.haengt * Math.cos(c) * dc,
        ],
        zg = o.achse - o.kurz * Math.sin(a) + o.haengt * Math.sin(c),
        Ia = o.ma * (o.am * o.am + (o.lang + o.kurz) ** 2 / 12) + 0.02 * o.mg;
      return (
        0.5 * o.mk * (vk[0] ** 2 + vk[1] ** 2) +
        0.005 * db * db +
        0.5 * o.mg * (vg[0] ** 2 + vg[1] ** 2) +
        0.01 * o.mg * dc * dc +
        0.5 * Ia * da * da +
        o.mk * g * K[1] +
        o.mg * g * zg +
        o.ma * g * (o.achse + o.am * Math.sin(a))
      );
    },
    E0 = E(q);
  let arbeit = 0;
  for (let i = 0; i < 700; i++) {
    const s = R.schritt(o, q, 0.001, o.mk, auf);
    if (auf && s.N <= 0) {
      auf = false;
      continue;
    }
    // (the bolt of the crate gives a little friction in the model)
    arbeit += 0.5 * q[5] * q[5] * 0.001;
    q = s.q;
  }
  nah(E(q) + arbeit, E0, 0.02, 'energy');
});

test('the trebuchet is wound down: its arm passes the winch, and from under the roller the rope pulls it down all the way', () => {
  for (const o of formen(TYPEN.find(T => T.id === 'katapult'))) {
    const { M, winde: W, rolle: Q } = GBBAU.build('katapult', o).spass,
      a1 = R.gespannt(M);
    for (let i = 0; i <= 80; i++) {
      const a = Math.PI / 2 + ((a1 - Math.PI / 2) * i) / 80,
        u = [Math.cos(a), Math.sin(a)],
        // the drum as seen from the axle, the point of the arm (with its nail) next to it
        w = [W[1] - M.yA, W[2] - M.achse],
        t = Math.max(0, Math.min(M.lang + 0.1, w[0] * u[0] + w[1] * u[1])),
        frei = Math.hypot(w[0] - u[0] * t, w[1] - u[1] * t) - 0.062;
      assert.ok(frei > 0.02, `${o.d} m, ${Math.round(a * 57.3)}°: ${frei.toFixed(3)} m between arm and drum`);
      const h = [u[0] * M.lang * 0.97, u[1] * M.lang * 0.97],
        z = [Q[1] - M.yA - h[0], Q[2] - M.achse - h[1]];
      assert.ok(
        (h[0] * z[1] - h[1] * z[0]) / Math.hypot(...z) > 0.2,
        `${o.d} m, ${Math.round(a * 57.3)}°: the rope pulls it down`
      );
    }
  }
});

test('the swing: the period of the pendulum, slower when it goes high; rhythm lifts it, the wrong rhythm brakes, left alone it dies down', () => {
  const l = 3;
  nah(R.periode(l), 2 * Math.PI * Math.sqrt(l / 9.81), 1e-9);
  nah(R.periode(l, Math.PI / 3), 1.0732 * R.periode(l), 1e-3, 'at 60° 7,3 % slower');
  // measured from the simulation without friction
  const S = R.schaukel({ l, phi: 0.6, luft: 0, seil: 0 });
  let t0 = null,
    T = 0;
  for (let i = 0; i < 4000 && !T; i++) {
    const p = S.phi;
    R.schwinge(S, 0.005);
    if (p < 0 && S.phi >= 0) {
      if (t0 === null) t0 = S.t;
      else T = S.t - t0;
    }
  }
  nah(T, R.periode(l, 0.6), 0.01, 'period');
  nah(S.hoch, 0.6, 0.01, 'as high as before');
  const lauf = (druck, s = 30, phi = 0.5) => {
    const X = R.schaukel({ l, phi });
    for (let t = 0; t < s; t += 0.02) R.schwinge(X, 0.02, druck(X));
    return X.hoch;
  };
  const allein = lauf(() => 0),
    mit = lauf(X => Math.sign(X.w)),
    gegen = lauf(X => -Math.sign(X.w), 8);
  assert.ok(allein < 0.42 && allein > 0.15, 'alone ' + allein);
  assert.ok(mit > 0.85 && mit < 1.25, 'with rhythm ' + mit);
  assert.ok(gegen < 0.12, 'against it ' + gegen);
  // from a standstill a push is enough to begin
  assert.ok(lauf(X => (X.w >= 0 ? 1 : -1), 40, 0) > 0.8);
});

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const FELD = { hx: 1.1, hy: 4.9, bande: 4.875, hoch: 0.36 };
const spiel = (Q, s, ton) => {
  let t = 0;
  while (t < s && R.rolle(Q, 0.02, FELD, ton)) t += 0.02;
  return t;
};

test('boule: a ball lands, rolls out as far as the gravel lets it, the frame stops it, over the frame it lies in the grass', () => {
  // laid on the ground with 2 m/s it stops after v² / (2 μ g)
  const a = R.boule({ y: -4 });
  Object.assign(a, { vy: 2, ruht: false });
  spiel([a], 20);
  const weg = 4 / (2 * R.BOULE.roll * R.G);
  assert.ok(a.ruht && near(a.y + 4, weg, 0.05) && Math.abs(a.x) < 0.25, `${a.y + 4} / ${weg}, ${a.x}`);
  // the same speed thrown at 45°: a hop, then it rolls on
  const b = R.werfe(R.boule({ y: -4, z: 0.8 }), 5, Math.PI / 4),
    toene = [];
  spiel([b], 20, (art, k, v) => toene.push([art, +k.y.toFixed(2), +v.toFixed(1)]));
  assert.ok(b.ruht && toene[0][0] === 'plumps' && b.y > toene[0][1] + 0.4, JSON.stringify([b.y, toene]));
  // a high throw stays where it falls, a flat one runs on
  const lauf = w => {
    const k = R.werfe(R.boule({ y: -4, z: 0.8 }), 5.2, w);
    let auf = null;
    spiel([k], 20, (art, q) => (auf === null && art === 'plumps' ? (auf = q.y) : 0));
    return k.y - auf;
  };
  assert.ok(lauf(1.05) < lauf(0.6) && lauf(0.6) < lauf(0.25), [1.05, 0.6, 0.25].map(lauf).join(' '));
  // too hard along the ground: the board at the end sends it back; too high: it lies outside
  const c = R.boule({ y: 3 });
  Object.assign(c, { vy: 4, ruht: false });
  spiel([c], 20);
  assert.ok(c.y < FELD.bande - c.r + 1e-9 && c.y > 3, 'board ' + c.y);
  const d = R.werfe(R.boule({ y: -4, z: 0.8 }), 11.5, Math.PI / 4);
  spiel([d], 20);
  assert.ok(d.y > FELD.hy && near(d.z, R.BOULE.grasZ + d.r, 1e-6), 'grass ' + d.y);
});

test('boule: steel on steel – momentum stays, the one that was hit runs on, the small one flies off; who lies nearest leads', () => {
  const a = R.boule({ y: 0 }),
    b = R.boule({ y: 0.3 });
  Object.assign(a, { vy: 3, ruht: false });
  let klack = 0;
  let p0 = null;
  for (let i = 0; i < 200 && !klack; i++) {
    p0 = a.m * a.vy + b.m * b.vy;
    R.rolle([a, b], 0.003, FELD, art => (klack += art === 'klack' ? 1 : 0));
  }
  assert.equal(klack, 1);
  assert.ok(near(a.m * a.vy + b.m * b.vy, p0, 0.02) && b.vy > a.vy && b.vy < 3, `${a.vy} ${b.vy}`);
  // the wooden one is fifty times lighter: it runs away faster than what hit it
  const c = R.boule({ y: 0 }),
    s = R.boule({ y: 0.2, r: 0.015, z: 0.015, m: 0.014 });
  Object.assign(c, { vy: 2, ruht: false });
  for (let i = 0; i < 60 && s.ruht; i++) R.rolle([c, s], 0.003, FELD);
  assert.ok(s.vy > c.vy * 1.3 && c.vy > 1.6, `${c.vy} ${s.vy}`);
  // nothing overlaps when all lie still
  const Q = [R.boule({ y: 2, r: 0.015, z: 0.015, m: 0.014 })];
  for (let i = 0; i < 6; i++) {
    Q.push(R.werfe(R.boule({ x: 0, y: -4, z: 0.8 }), 6.1 + (i % 3) * 0.12, 0.6, (i - 2.5) * 0.01));
    spiel(Q, 30);
    Q[i + 1].liegt = true;
  }
  for (let i = 0; i < Q.length; i++)
    for (let j = i + 1; j < Q.length; j++)
      assert.ok(Math.hypot(Q[i].x - Q[j].x, Q[i].y - Q[j].y) > Q[i].r + Q[j].r - 0.004, `${i} ${j}`);
  const st = R.stand(Q);
  assert.ok(st && [0, 1].includes(st.vorn) && st.punkte >= 1 && st.punkte <= 3 && st.nah >= 0, JSON.stringify(st));
  assert.equal(R.stand([R.boule()]), null);
});

test('the walkway: down where one stands and up elsewhere, steps rock it, standing still it comes to rest, empty it hangs as built', () => {
  const S = R.steg({ l: 5.24, s: 0.556 });
  // the ropes keep their length: the V under a load in the middle is √(4/3) as deep as the empty curve
  assert.ok(near(-S.tief(2.62) / 0.556, Math.sqrt(4 / 3), 0.03), String(S.tief(2.62)));
  assert.ok(S.om[0] / 6.283 > 0.6 && S.om[0] / 6.283 < 2.5, 'first shape ' + S.om[0] / 6.283);
  // standing a quarter of the way: lower there, higher on the other side
  for (let i = 0; i < 400; i++) R.stegSchritt(S, 0.02, 1.31, 0);
  assert.ok(S.dz(1.31) < -0.02 && S.dz(4.2) > 0.005, `${S.dz(1.31)} ${S.dz(4.2)}`);
  assert.ok(near(S.dz(0), 0, 1e-9) && near(S.dz(5.24), 0, 1e-9), 'its ends stay');
  // walking across it rocks, never more than a hand's breadth or two
  let hub = 0;
  for (let i = 0; i < 260; i++) {
    R.stegSchritt(S, 0.02, 0.2 + i * 0.0185, 0.92);
    hub = Math.max(hub, S.unruhe);
  }
  assert.ok(hub > 0.02 && hub < 0.4, 'rocking ' + hub);
  // a landing from a jump gives it a push down
  const v = S.v[0];
  R.stegSchritt(S, 0.001, 2.6, 0, 3);
  assert.ok(S.v[0] < v - 0.3, `${v} ${S.v[0]}`);
  for (let i = 0; i < 700; i++) R.stegSchritt(S, 0.02, null);
  assert.ok(S.unruhe < 0.004 && Math.abs(S.dz(2)) < 0.004, `${S.unruhe}`);
});

test('the marble run: one ball finds its way by itself, never leaves the wood, and on the bars it keeps time – every bar one note of the tune', () => {
  for (const [w, n] of [
    [5.9, 27],
    [6.7, 36],
    [9.1, 63],
  ]) {
    const P = M.plan({ w }),
      L = M.lauf(P),
      tag = `${n} notes: `,
      toene = L.ev.filter(e => e[1] === 'ton');
    assert.equal(P.n, n);
    assert.deepEqual(
      toene.map(e => e[2]),
      P.noten.map((_, i) => i),
      tag + 'every bar once, in order'
    );
    // the beat: from the fourth bar on even to a hundredth, a brisk walk of the tune
    const takt = toene.slice(1).map((e, i) => e[0] - toene[i][0]);
    for (const t of takt.slice(4)) nah(t, takt[takt.length - 1], 0.02, tag + 'beat');
    assert.ok(takt[takt.length - 1] > 0.24 && takt[takt.length - 1] < 0.34, tag + takt[takt.length - 1]);
    // no jump: never faster than a fall from its own height allows
    for (let i = 1; i < L.x.length; i++) {
      const v = Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1], L.z[i] - L.z[i - 1]) / L.dt;
      assert.ok(v < Math.sqrt(2 * R.G * (P.H + 0.1)), `${tag}${v} m/s at ${i}`);
      assert.ok(L.z[i] > 0.05, tag + "above the pail's bottom");
    }
    // on the logs its middle hangs over the groove, in the bowl it stays inside the rim
    for (let i = 0; i * L.dt < L.schale[1]; i++) {
      if (i * L.dt < L.schale[0]) assert.ok(Math.abs(L.y[i]) < 0.02, tag + 'in the groove');
      else assert.ok(Math.hypot(L.x[i] - P.xF, L.y[i] - P.yT) < 0.21, tag + 'in the bowl');
    }
    assert.ok(L.dauer > 18 && L.dauer < 36 && L.schale[1] - L.schale[0] > 2, tag + L.dauer);
    // the energy: never more than it had at the gate
    assert.ok(Math.max(...L.z) <= L.z[0] + 1e-6, tag + 'nothing lifts it');
  }
  // the tune: up the scale of G, its highest note the g'' of the ninth bar, its lowest d'
  const H = M.noten[0].map(M.halb);
  assert.equal(M.noten[0].length, 36);
  assert.deepEqual([Math.min(...H), Math.max(...H)], [-7, 10]);
  nah(M.hz('A4'), 440, 1e-9);
  nah(M.stab('D4') / M.stab('D5'), Math.SQRT2, 1e-6, 'an octave: √2 in length');
});

test('the water wheel: it hesitates, then settles; it never gives more than the water falls; the tap closed it stops, its buckets empty', () => {
  for (const h of [2, 2.2, 2.5]) {
    const P = W.plan({ h }),
      S = W.neu(P.R),
      tag = `${h} m: `;
    let t = 0,
      los = null,
      weg = 0;
    while (t < 40) {
      W.schritt(S, 0.02, W.QN);
      weg += S.weg;
      t += 0.02;
      if (los === null && S.w > 0.01) los = t;
      for (const m of S.m) assert.ok(m >= 0 && m <= S.voll + 1e-9, tag + 'no bucket holds more than it can');
    }
    assert.ok(los > 1 && los < 6, tag + 'it starts after ' + los);
    // no water is lost: what ran in is in the buckets or ran out
    nah([...S.m].reduce((a, b) => a + b, 0) + weg, W.QN * t, 1e-6, tag + 'water');
    const th = S.th;
    for (let i = 0; i < 1500; i++) W.schritt(S, 0.02, W.QN);
    const w = (S.th - th) / 30;
    assert.ok((w * 60) / 6.283 > 7.5 && (w * 60) / 6.283 < 12.5, tag + (w * 60) / 6.283 + ' turns a minute');
    // what bearings, brake and cogs take is less than what the water brings (Q kg/s · g · the wheel's height)
    assert.ok((2.5 + 0.95 * w) * w < W.QN * R.G * 2 * P.R, tag + 'power');
    // a quarter note lasts as long as one hums it
    const schlag = (W.TEIL * W.TRIEB) / w;
    assert.ok(schlag > 0.34 && schlag < 0.55, tag + schlag);
    let aus = 0;
    for (let i = 0; i < 1500; i++) {
      W.schritt(S, 0.02, 0);
      if (S.w) aus = i * 0.02;
    }
    assert.ok(S.w === 0 && aus < 12, tag + 'stops after ' + aus);
  }
});

test('the water stands in its bucket: level, inside the wheel, as much of it as the bucket holds, never over its lip', () => {
  const S = W.neu();
  let n = 0;
  for (let t = 0; t < 14; t += 0.05) {
    W.schritt(S, 0.05, W.QN);
    for (let i = 0; i < W.N; i++) {
      const p = W.pegel(S, i);
      if (!p) continue;
      n++;
      const [y0, y1, z] = p,
        a = W.lage(S, i);
      assert.ok(y1 > y0 && y1 - y0 < 0.26, `${y0} … ${y1}`);
      for (const y of [y0, y1]) {
        const r = Math.hypot(y, z);
        assert.ok(
          r < S.R && r > S.R - W.KRANZ - 0.01,
          `t ${t.toFixed(2)} bucket ${i}: ${r.toFixed(3)} m from the axle`
        );
      }
      assert.ok(a < 2.7 || a > 6, 'nothing left below ' + a);
    }
  }
  assert.ok(n > 400, n + ' levels looked at');
});

test('the drum: a pin for every note, each lifts its hammer and lets it fall in the order of the tune; pinion and cogs mesh', () => {
  assert.equal(W.SCHRITTE, 56);
  assert.equal(
    W.FAELLT.reduce((s, f) => s + f.length, 0),
    W.LIED.filter(n => n !== '-').length
  );
  const gehoert = [],
    war = W.REIHE.map(() => 9);
  for (let a = 0; a < 6.2832; a += 0.004)
    W.REIHE.forEach((n, k) => {
      const h = W.hammer(a, k);
      assert.ok(h.hub >= 0 && h.hub <= 1);
      if (h.seit < war[k] - 1e-9 && h.seit < 0.02) gehoert.push(n);
      war[k] = h.seit;
    });
  assert.deepEqual(
    gehoert,
    W.LIED.filter(n => n !== '-')
  );
  // 32 cogs at 26 cm, eight staves at 6,5 cm: the same distance from tooth to tooth, and the shafts just as far apart
  const P = W.plan({ h: 2.2 });
  nah((2 * Math.PI * 0.26) / 32, (2 * Math.PI * 0.065) / 8, 1e-9);
  nah(P.zD - P.zA, 0.26 + 0.065, 1e-9);
  // the tubes: an octave higher is 1/√2 of the length
  nah(W.rohr(0) / W.rohr(6), Math.SQRT2, 1e-9);
});

test('seen from near: timber and trunks keep the place the kit gave them, every triangle is whole, their edges are broken', () => {
  const huelle = n => {
    const h = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (let i = 0; i < n.pos.length; i += 3)
      for (let k = 0; k < 3; k++) {
        h[2 * k] = Math.min(h[2 * k], n.pos[i + k]);
        h[2 * k + 1] = Math.max(h[2 * k + 1], n.pos[i + k]);
      }
    return h;
  };
  const kasten = GBSPFORM.holz({ t: 'box', fase: 1, a: [0, 2, -0.05, 0.05, 1, 1.16] }),
    h = huelle(kasten);
  // (three's frame: x, up, −y)
  [0, 2, 1, 1.16, -0.05, 0.05].forEach((v, i) => assert.ok(Math.abs(h[i] - v) < 1e-6, `box ${h}`));
  assert.equal(kasten.pos.length / 9, 28);
  for (const T of TYPEN)
    for (const o of formen(T).slice(0, 3)) {
      const B = GBBAU.build(T.id, o);
      let n = 0;
      for (const p of B.parts) {
        const q = p.t === 'form' ? GBSPASS.netz(p) : p.fase ? GBSPFORM.holz(p) : null;
        if (p.t !== 'form' && !p.fase) continue;
        const tag = `${T.id} ${o.w}: ${p.m} ${p.art || p.t}`;
        assert.ok(
          q && q.pos.length >= 27 && q.pos.length === q.nor.length && q.uv.length * 3 === q.pos.length * 2,
          tag
        );
        for (const a of [q.pos, q.nor, q.uv]) assert.ok(a.every(Number.isFinite), tag);
        for (let i = 0; i < q.nor.length; i += 3)
          assert.ok(Math.abs(Math.hypot(q.nor[i], q.nor[i + 1], q.nor[i + 2]) - 1) < 0.02, tag + ' normals');
        n += q.pos.length / 9;
      }
      assert.ok(n < 26000, `${T.id}: ${n} triangles`);
    }
});

test('no shape is inside out: its triangles look the way their normals do, and closed bodies turn their outside to one', () => {
  const GANZ = new Set(['kugel', 'kuerbis', 'kuerbisstiel', 'ballen', 'rundbox', 'schale', 'kuppel', 'kissen']),
    da = new Set();
  for (const T of TYPEN)
    for (const p of GBBAU.build(T.id, formen(T)[0]).parts) {
      const q = p.t === 'form' ? GBSPASS.netz(p) : p.fase ? GBSPFORM.holz(p) : null;
      if (!q) continue;
      const P = q.pos,
        N = q.nor,
        m = [0, 1, 2].map(k => P.reduce((s, v, i) => s + (i % 3 === k ? v : 0), 0) / (P.length / 3));
      let V = 0;
      for (let i = 0; i < P.length; i += 9) {
        const [a, b, c] = [0, 3, 6].map(j => [0, 1, 2].map(k => P[i + j + k] - m[k])),
          u = b.map((v, k) => v - a[k]),
          w = c.map((v, k) => v - a[k]),
          x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
          s = x.reduce((r, v, k) => r + v * (N[i + k] + N[i + 3 + k] + N[i + 6 + k]), 0);
        assert.ok(s >= -1e-9, `${T.id}: ${p.m} ${p.art || p.t}: a triangle looks against its normals`);
        V += (a[0] * x[0] + a[1] * x[1] + a[2] * x[2]) / 6;
      }
      if (p.t !== 'form' || GANZ.has(p.art)) {
        // (a sawn end alone is two flat faces looking away from each other)
        assert.ok(V > 0, `${T.id}: ${p.m} ${p.art || p.t} is inside out`);
        da.add(p.art || p.t);
      }
    }
  for (const a of GANZ) assert.ok(da.has(a), a + ' was looked at');
});

test('every thing: on its own shelf, it holds with somebody in it, one reaches every floor, the numbers fit its size', () => {
  assert.ok(TYPEN.length >= 2);
  for (const T of TYPEN) {
    assert.ok(T.gruppe === 'Verrücktes' && T.kind === 'klein' && T.text.length > 60, T.id);
    for (const o of formen(T)) {
      const B = GBBAU.build(T.id, o),
        P = B.pruefung(),
        tag = `${T.id} ${o.w} × ${o.d}: `;
      assert.equal(
        P.stufe,
        0,
        tag +
          JSON.stringify([
            ...P.gesamt.map(g => g.text),
            ...[...P.teile.values()].flatMap(e => (e.stufe ? e.L.map(m => m.text) : [])),
          ]).slice(0, 400)
      );
      assert.equal(B.spass.art, T.id);
      assert.ok(B.parts.every(p => p.ph >= 1 && p.ph <= 3) && B.list.every(e => e.ph >= 1), tag + 'phases');
      assert.ok(
        B.facts.klein && !B.facts.geschlossen && B.facts.first > 0.5 && B.facts.first < 6.5,
        tag + B.facts.first
      );
      // nothing sticks out of the place it says it takes by more than a hand
      for (const p of B.parts)
        if (p.t === 'box')
          assert.ok(
            p.a[0] > -o.w / 2 - 0.35 &&
              p.a[1] < o.w / 2 + 0.35 &&
              p.a[2] > -B.foot.hy - 1.6 &&
              p.a[3] < B.foot.hy + 1.6,
            tag + p.m + ' ' + p.a
          );
      const S = GBLISTE.summe(B);
      assert.ok(S.alles > 40 && S.alles < 4000 && S.eigen <= S.alles, tag + JSON.stringify(S));
      assert.ok(!/undefined|NaN/.test(GBLISTE.text([{ B }], { datum: 'x' })), tag);
      for (const e of B.list)
        if (e.kat === 'Spiel')
          assert.ok(
            GBSPASS.PREISE.some(q => e.bez.startsWith(q[0])),
            tag + 'a price for ' + e.bez
          );
    }
  }
});

test('every thing has a plan of its own that keeps the laws of all plans (gb_werk.js), its phases have names and texts', () => {
  for (const T of TYPEN)
    for (const o of formen(T)) {
      const B = GBBAU.build(T.id, o),
        W = GBWERK.planVon(B),
        tag = `${T.id} ${o.w} × ${o.d}: `;
      assert.deepEqual(GBWERK.pruefe(B, W), [], tag);
      assert.equal(
        W.teile.filter(t => !t.hilf).reduce((n, t) => n + t.p.length, 0),
        B.parts.length,
        tag + 'the sum is the thing'
      );
      const N = new Set(['Vorbereiten', 'Fertigstellen', ...GBAUFBAU.phasenVon(B).map(p => p.name)]);
      for (const s of W.schritte) assert.ok(N.has(s.phase), `${tag}${s.id} belongs to the phase ${s.phase}`);
      for (const s of W.schritte)
        for (const k of ['was', 'achten', 'fehler', 'sicher'])
          assert.ok(
            !s[k] || (/[.!?]$/.test(s[k]) && !/\b(du|dir|dich|dein\w*)\b/i.test(s[k]) && s[k].length <= 520),
            `${tag}${s.id} ${k}: ${s[k]}`
          );
      const PH = GBAUFBAU.phasenVon(B);
      assert.ok(PH.length >= 2 && PH.length <= 3, tag + PH.length + ' phases');
      for (const p of PH)
        assert.ok(
          p.name.length <= 26 &&
            p.kurz.length <= 24 &&
            p.text.length >= 60 &&
            p.text.length <= 430 &&
            /[.!]$/.test(p.text),
          `${tag}${p.name}: ${p.text.length} ${p.text}`
        );
    }
});

// a figure's skeleton as its file has it (standing, arms a little spread), without a browser
function figur() {
  const j = JSON.parse(
      readFileSync(new URL('../../extra/figuren/dist/chars/player_christoph.json', import.meta.url), 'utf8')
    ),
    O = j.nodes.map(n => {
      const o = new THREE.Bone();
      o.name = n.name || '';
      if (n.translation) o.position.fromArray(n.translation);
      if (n.rotation) o.quaternion.fromArray(n.rotation);
      if (n.scale) o.scale.fromArray(n.scale);
      return o;
    }),
    g = new THREE.Group(),
    innen = new THREE.Group(),
    B = {};
  j.nodes.forEach((n, i) => (n.children || []).forEach(c => O[i].add(O[c])));
  innen.rotation.y = Math.PI;
  g.add(innen);
  for (const r of j.scenes[0].nodes) innen.add(O[r]);
  for (const o of O) {
    const c = canonBone(o.name);
    if (c && !B[c]) B[c] = o;
  }
  g.updateMatrixWorld(true);
  return { g, B, sv: new Map() };
}
const HAELT = {
  l: true,
  r: true,
  L: null,
  R: null,
  dl: null,
  dr: null,
  zu: 1,
  vor: 0,
  ell: null,
  ball: null,
  beuge: 0,
};

test('the hands: fingers close round a rope, a bar and the handles of the winch, a ball lies in the palm, the back bends, the feet stay', () => {
  const v = new THREE.Vector3(),
    V3 = (x, y, z) => new THREE.Vector3(x, y, z),
    // how far the last bones of the fingers are from the line through z along r
    weg = (F, s, z, r) =>
      ['Index', 'Middle', 'Ring', 'Pinky'].map(n => {
        F.B[s + 'Hand' + n + '3'].getWorldPosition(v).sub(z);
        if (r) v.addScaledVector(r, -v.dot(r));
        return v.length();
      });
  for (const [name, x, y, z, dl, dr, o] of [
    ['the ropes of the swing', 0.27, 1.28, -0.06, V3(0, 1, 0), V3(0, 1, 0), { vor: 0.8, ell: [0.42, 1, 0.45] }],
    ['the bar of the zip line', 0.19, 1.92, -0.12, V3(1, 0, 0), V3(-1, 0, 0), { vor: 0.2 }],
    [
      'the winch',
      0.2,
      0.9,
      -0.5,
      V3(0, 0.8, -0.6),
      V3(0, 0.8, -0.6),
      { vor: 0.35, ell: [0.55, 0.8, 0.3], beuge: 0.38 },
    ],
  ]) {
    const F = figur(),
      fuss = F.B.LeftFoot.getWorldPosition(V3(0, 0, 0)),
      L = V3(-x, y, z),
      Rr = V3(x, y, z);
    GGSPHAND.halte(F, Object.assign({}, HAELT, { L, R: Rr, dl, dr }, o));
    F.g.updateMatrixWorld(true);
    for (const [s, ziel, r] of [
      ['Left', L, dl],
      ['Right', Rr, dr],
    ]) {
      const w = weg(F, s, ziel, r);
      assert.ok(Math.max(...w) < 0.04 && Math.min(...w) > 0.01, `${name}, ${s}: ${w.map(q => q.toFixed(3))}`);
      // the thumb lies on the other side of it
      F.B[s + 'HandThumb3'].getWorldPosition(v).sub(ziel);
      v.addScaledVector(r, -v.dot(r));
      assert.ok(v.length() < 0.05, `${name}, ${s}: thumb ${v.length().toFixed(3)}`);
    }
    assert.ok(F.B.LeftFoot.getWorldPosition(v).distanceTo(fuss) < 1e-6, name + ': the feet stay where they are');
    assert.ok(F.sv.size > 20, 'every bone that was turned is noted');
  }
  // a boule of 74 mm in the right hand, the arm swung back
  const F = figur();
  let m = null;
  GGSPHAND.halte(
    F,
    Object.assign({}, HAELT, {
      l: false,
      R: V3(0.25, 0.98, 0.42),
      zu: 0.42,
      ball: { r: 0.037, setze: c => (m = V3(c[0], c[2], -c[1])) },
    })
  );
  F.g.updateMatrixWorld(true);
  const w = weg(F, 'Right', m, null);
  assert.ok(Math.min(...w) > 0.034 && Math.max(...w) < 0.055, 'fingers round the ball ' + w.map(q => q.toFixed(3)));
});
