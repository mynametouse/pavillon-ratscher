// feat/garten-ansicht: Plan · Vogelblick · Zu Fuß – the flight between two cameras, where each view goes, the side with the freest view,
// the standing spot, the ground under a ray, the small plan (gg/gg_ansicht_rein.js) – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGAR as G } from '../../src/gg/gg_ansicht_rein.js';

const RAD = Math.PI / 180;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
// the three cameras of the game as poses (game/camera.js): the plan straight down with north at the top, the Vogelblick round its target,
// on foot behind the figure
const plan = (tx, ty, th, gz = 0) => {
  const h = th / (2 * Math.tan((30 * Math.PI) / 360));
  return { p: [tx, ty, gz + h], h: 0, n: -90, fov: 30, nah: Math.max(0.5, h * 0.04), d: h };
};
const vogel = (tgt, r, az, el) => {
  const c = [
    tgt[0] + Math.sin(az * RAD) * Math.cos(el * RAD) * r,
    tgt[1] + Math.cos(az * RAD) * Math.cos(el * RAD) * r,
    tgt[2] + Math.sin(el * RAD) * r,
  ];
  return { p: c, h: G.norm(az + 180), n: -el, fov: 45, nah: Math.max(0.1, r * 0.02), d: r };
};
const fuss = (x, y, yaw, pitch = -3, feet = 0) => {
  const f = G.richtung(yaw, pitch),
    pv = [x, y, feet + 1.48];
  return {
    p: [pv[0] - f[0] * 3.3, pv[1] - f[1] * 3.3, pv[2] - f[2] * 3.3],
    h: yaw,
    n: pitch,
    fov: 60,
    nah: 0.1,
    d: null,
  };
};
const GARTEN = G.rahmen([
  [-12, -46],
  [15, -44],
  [16.4, 16],
  [5, 28],
  [-7, 37],
  [-9, 20],
  [-11, -10],
]);

test('a camera without roll: where it looks and its up are at right angles, heading and pitch come back – also straight down', () => {
  for (const h of [0, 37, 90, 181, 270, 359])
    for (const n of [-90, -60, -3, 0, 25, 90]) {
      const f = G.richtung(h, n),
        u = G.oben(h, n);
      assert.ok(near(len(f), 1) && near(len(u), 1) && near(dot(f, u), 0), `unit and square ${h} ${n}`);
      assert.ok(near(cross(f, u)[2], 0, 1e-9), `no roll ${h} ${n}`);
      const b = G.blick(f, u);
      assert.ok(near(b.n, n, 1e-6), `pitch ${h} ${n} → ${b.n}`);
      // looking straight up the top of the picture points backwards: the heading is still the one given
      assert.ok(near(Math.abs(G.wrap(b.h - h)), 0, 1e-6), `heading ${h} ${n} → ${b.h}`);
    }
  // the plan of the game: straight down, north at the top
  assert.deepEqual(G.blick([0, 0, -1], [0, 1, 0]), { h: 0, n: -90 });
  assert.equal(G.wrap(350 - 10), -20);
  assert.equal(G.wrap(10 - 350), 20);
});

test('the flight ends exactly at the target and begins exactly at the camera of now', () => {
  const A = plan(1.5, -3, 100),
    B = fuss(4, -20, 215);
  const a = G.flug(A, B, 0),
    b = G.flug(A, B, 1);
  assert.deepEqual(a.p, A.p);
  assert.deepEqual([a.h, a.n, a.fov, a.nah], [A.h, A.n, A.fov, A.nah]);
  assert.deepEqual(b.p, B.p);
  assert.deepEqual([b.h, b.n, b.fov, b.nah], [B.h, B.n, B.fov, B.nah]);
  // and without a jump next to both ends, for every pair of views
  const V = vogel([2, -3, 1], 46, 225, 28),
    pairs = [
      [A, B],
      [B, A],
      [A, V],
      [V, A],
      [V, B],
      [B, V],
      [B, fuss(-5, 10, 30)],
    ];
  for (const [P, Q] of pairs) {
    const p0 = G.flug(P, Q, 1e-7),
      p1 = G.flug(P, Q, 1 - 1e-7);
    assert.ok(
      len(sub(p0.p, P.p)) < 1e-3 && Math.abs(G.wrap(p0.h - P.h)) < 1e-3 && near(p0.n, P.n, 1e-3),
      'starts where it is'
    );
    assert.ok(
      len(sub(p1.p, Q.p)) < 1e-3 &&
        Math.abs(G.wrap(p1.h - Q.h)) < 1e-3 &&
        near(p1.n, Q.n, 1e-3) &&
        near(p1.fov, Q.fov, 1e-3),
      'lands where it shall'
    );
  }
});

test('the flight is monotone: eased time never goes back, from the plan down to the walker the camera only sinks and comes closer', () => {
  let last = 0;
  for (let i = 0; i <= 200; i++) {
    const e = G.ease(i / 200);
    assert.ok(e >= last - 1e-12 && e >= 0 && e <= 1);
    last = e;
  }
  assert.equal(G.ease(0), 0);
  assert.equal(G.ease(1), 1);
  assert.equal(G.ease(-3), 0);
  assert.equal(G.ease(7), 1);
  const A = plan(1.5, -3, 100),
    B = fuss(4, -20, 215),
    // where the walker will look: the point of its line of sight nearest to the plan's middle
    fB = G.richtung(B.h, B.n),
    dB = Math.max(2, Math.min(40, dot(sub([1.5, -3, 0], B.p), fB))),
    LB = [B.p[0] + fB[0] * dB, B.p[1] + fB[1] * dB];
  let z = Infinity,
    gap = Infinity,
    lb = Infinity,
    n = -91;
  for (let i = 0; i <= 60; i++) {
    const q = G.flug(A, B, G.ease(i / 60));
    assert.ok(q.p.every(Number.isFinite) && Number.isFinite(q.fov) && q.nah > 0);
    assert.ok(q.p[2] <= z + 1e-9, 'sinks ' + i);
    assert.ok(q.n >= n - 1e-9, 'tilts up ' + i);
    const g = len(sub(q.p, B.p));
    assert.ok(g <= gap + 1e-9, 'nearer to the target ' + i);
    // the point looked at moves straight to the one the walker will look at
    if (q.d) {
      const L = [q.p[0] + q.f[0] * q.d, q.p[1] + q.f[1] * q.d],
        l = Math.hypot(L[0] - LB[0], L[1] - LB[1]);
      assert.ok(l <= lb + 1e-9, 'the look point comes nearer ' + i);
      lb = l;
    }
    z = q.p[2];
    gap = g;
    n = q.n;
    assert.ok(near(dot(q.f, q.u), 0, 1e-9) && near(cross(q.f, q.u)[2], 0, 1e-9), 'the horizon stays level');
  }
  // and up again: only rising
  z = -Infinity;
  for (let i = 0; i <= 60; i++) {
    const q = G.flug(B, A, G.ease(i / 60));
    assert.ok(q.p[2] >= z - 1e-9, 'rises ' + i);
    z = q.p[2];
  }
});

test('what one looked at stays: plan → Vogelblick round the same point keeps it in the middle; lifting off, the walker stays in the middle', () => {
  const A = plan(3, -8, 60),
    B = vogel([3, -8, 0], 36, 225, 32);
  for (let i = 0; i <= 20; i++) {
    const q = G.flug(A, B, i / 20),
      to = sub([3, -8, 0], q.p),
      off = len(cross(to, q.f));
    assert.ok(off < 1e-6, 'the point stays on the line of sight ' + i + ' ' + off);
  }
  // on foot → plan over the walker: the walker (its chest) is never far from the middle of the picture
  const W = fuss(6, 12, 140),
    Pl = plan(6, 12, 56);
  let worst = 0;
  for (let i = 1; i < 40; i++) {
    const q = G.flug(W, Pl, i / 40),
      to = sub([6, 12, 1.2], q.p),
      ang = Math.acos(Math.min(1, dot(to, q.f) / len(to))) / RAD;
    worst = Math.max(worst, ang);
  }
  assert.ok(worst < 9, 'walker within 9° of the middle, worst ' + worst.toFixed(1));
});

test('lifting off, the camera rises over the walker like a lift and turns north only high up; landing is the same way back', () => {
  const W = fuss(6, 12, 140),
    Pl = plan(6, 12, 56);
  let far = 0;
  for (let i = 0; i <= 40; i++) {
    const q = G.flug(W, Pl, i / 40);
    far = Math.max(far, Math.hypot(q.p[0] - 6, q.p[1] - 12));
  }
  assert.ok(far < 4.5, 'never more than 4.5 m beside the walker (it starts 3.3 m behind): ' + far.toFixed(2));
  const half = G.flug(W, Pl, 0.5);
  assert.ok(
    Math.abs(G.wrap(half.h - 140)) < 45 && half.n < -70,
    'half way up it looks down steeply and has turned little: ' + half.h.toFixed(0) + '° / ' + half.n.toFixed(0) + '°'
  );
  const down = G.flug(Pl, W, 0.5);
  assert.ok(
    Math.abs(G.wrap(down.h - 140)) < 45,
    "landing, the plan turns to the walker's view first: " + down.h.toFixed(0) + '°'
  );
  // the way down is the way up, backwards
  for (const s of [0.2, 0.5, 0.8]) {
    const a = G.flug(W, Pl, s),
      b = G.flug(Pl, W, 1 - s);
    assert.ok(
      len(sub(a.p, b.p)) < 1e-6 && Math.abs(G.wrap(a.h - b.h)) < 1e-6 && near(a.n, b.n, 1e-6),
      'same path at ' + s
    );
  }
});

test('on the way the camera stays above the ground; from one place on foot to another it hops over what stands between', () => {
  const hill = (x, y) => 30 * Math.exp(-((x - 20) ** 2 + y ** 2) / 200),
    A = fuss(0, 0, 90),
    B = fuss(40, 0, 90);
  for (let i = 8; i <= 32; i++) {
    const q = G.flug(A, B, i / 40, hill);
    assert.ok(
      q.p[2] >= hill(q.p[0], q.p[1]) + 0.25,
      'above the hill at ' + i + ': ' + q.p[2].toFixed(1) + ' / ' + hill(q.p[0], q.p[1]).toFixed(1)
    );
  }
  const mid = G.flug(A, B, 0.5);
  assert.ok(
    mid.p[2] > A.p[2] + 8 && mid.n < A.n - 10,
    'a hop of ' + (mid.p[2] - A.p[2]).toFixed(1) + ' m, looking down'
  );
  assert.ok(Math.abs(G.flug(A, fuss(1.5, 0, 90), 0.5).p[2] - A.p[2]) < 0.05, 'two steps: no hop');
});

test('a flight takes about 0.6 s – less for a small change, none for no change', () => {
  const A = plan(1.5, -3, 100),
    B = fuss(4, -20, 215),
    W2 = fuss(4.5, -20, 219);
  assert.equal(G.dauer(B, B), 0);
  assert.ok(G.dauer(A, B) > 0.6 && G.dauer(A, B) <= 0.68, String(G.dauer(A, B)));
  assert.ok(G.dauer(B, W2) >= 0.42 && G.dauer(B, W2) < 0.5, String(G.dauer(B, W2)));
});

test('the plan: over the walker, round what the Vogelblick looked at, the whole garden from the whole garden', () => {
  const c0 = { garten: GARTEN, W: 1280, H: 760, rand: { l: 0, r: 400, t: 60, b: 70 }, orbmax: 420, topmax: 9000 };
  const g = G.planGanz(GARTEN, 1280, 760, c0.rand),
    mpp = g.th / 760;
  assert.ok(
    GARTEN.h + 4 <= (760 - 130) * mpp + 1e-9 && GARTEN.w + 4 <= (1280 - 400) * mpp + 1e-9,
    'the whole garden with two metres round it fits beside the panels'
  );
  // as the frame frames it (gg_rahmen.js planRahmen): 4 % more than needed, never more than 168 m
  assert.ok(
    near(mpp, ((GARTEN.h + 4) / 630) * 1.04, 1e-12) &&
      near(G.planGanz(GARTEN, 1280, 300, { t: 100, b: 100 }).th, 168, 1e-9)
  );
  // its middle sits in the middle of the free part of the picture
  assert.ok(
    near(g.tx + ((1280 - 400) / 2 - 640) * mpp, GARTEN.cx, 1e-9) &&
      near(g.ty - ((60 + 760 - 70) / 2 - 380) * mpp, GARTEN.cy, 1e-9)
  );
  const P = {
    x: 6,
    y: 12,
    feet: 0,
    yaw: 140,
    pitch: -3,
    tx: 0,
    ty: 0,
    th: 100,
    tgt: [2, -3, 1],
    r: 68,
    az: 250,
    el: 38,
  };
  const w = G.zielPlan({ ...c0, von: 'walk', P, planAlt: { tx: 1, ty: 2, th: 100 } });
  assert.deepEqual([w.mode, w.tx, w.ty], ['top', 6, 12]);
  assert.ok(w.th >= 30 && w.th <= 64, 'over the walker, near enough to see what is around: ' + w.th);
  assert.equal(G.zielPlan({ ...c0, von: 'walk', P, planAlt: { tx: 1, ty: 2, th: 22 } }).th, 30);
  // a garden small enough to be seen whole from there (an allotment on a phone) is shown whole, with the walker in it; not when he is somewhere else
  const laube = { ...c0, garten: { ...GARTEN, w: 18, h: 21, cx: 5, cy: 9 }, W: 375, H: 629, rand: { l: 0, r: 0, t: 116, b: 70 }, von: 'walk', P, daheim: true }, // prettier-ignore
    l = G.zielPlan(laube);
  assert.ok(l.ganz && l.th < 56 && l.ty > 9, JSON.stringify(l));
  assert.deepEqual([G.zielPlan({ ...laube, daheim: false }).tx, G.zielPlan({ ...laube, garten: GARTEN }).tx], [6, 6]);
  // the Vogelblick came from the plan and was not moved: the plan is exactly as it was left – unless a thing is looked at
  const Pz = { ...P, tgt: [-3, -20, 1], r: 24 },
    back = G.zielPlan({ ...c0, von: 'orbit', P: Pz, planAlt: { tx: -3.2, ty: -19.5, th: 41 }, planZurueck: true });
  assert.deepEqual([back.tx, back.ty, back.th, back.zurueck], [-3.2, -19.5, 41, true]);
  assert.deepEqual(
    [
      G.zielPlan({ ...c0, von: 'orbit', P: Pz, planAlt: { tx: -3.2, ty: -19.5, th: 41 }, planZurueck: false }).tx,
      G.zielPlan({
        ...c0,
        von: 'orbit',
        P: Pz,
        planAlt: { tx: -3.2, ty: -19.5, th: 41 },
        planZurueck: true,
        fokus: { x: 1, y: 1 },
      }).tx,
    ],
    [-3, -3]
  );
  assert.equal(G.zielPlan({ ...c0, von: 'orbit', P }).ganz, true);
  const cl = G.zielPlan({ ...c0, von: 'orbit', P: { ...P, tgt: [8, -29, 1], r: 12 } });
  assert.deepEqual([cl.tx, cl.ty, cl.th], [8, -29, 20]);
  assert.equal(G.zielPlan({ ...c0, von: 'top', P }).ganz, true);
  // asked for outright: the whole garden from wherever
  assert.equal(G.zielPlan({ ...c0, von: 'walk', P, ganz: true }).ganz, true);
  assert.equal(
    G.zielVogel({
      ...c0,
      von: 'walk',
      P,
      ganz: true,
      fokus: { x: 1, y: 1, z: 0, gr: 3, h: 3, front: 0 },
      boden: () => 0,
    }).r,
    68
  );
  // a place asked for: there, close enough to work (44 m at most)
  const at = G.zielPlan({ ...c0, von: 'top', P, ort: { x: 3, y: 4 } });
  assert.deepEqual([at.tx, at.ty, at.th], [3, 4, 44]);
  assert.equal(G.zielPlan({ ...c0, von: 'top', P, ort: { x: 3, y: 4 }, planAlt: { tx: 0, ty: 0, th: 25 } }).th, 25);
});

test("the Vogelblick: the whole garden at first, round the plan's centre, over the walker, a chosen thing from the chosen side", () => {
  const c0 = { garten: GARTEN, W: 1280, H: 760, rand: {}, orbmax: 420, topmax: 9000, boden: () => 0.5 };
  const P = {
    x: 6,
    y: 12,
    feet: 0.2,
    yaw: 140,
    pitch: -3,
    tx: 4,
    ty: -20,
    th: 30,
    tgt: [2, -3, 1],
    r: 30,
    az: 100,
    el: 20,
  };
  const whole = G.zielVogel({ ...c0, von: 'top', P: { ...P, th: G.planGanz(GARTEN, 1280, 760, {}).th } });
  assert.ok(
    whole.ganz &&
      near(whole.tgt[0], GARTEN.cx) &&
      near(whole.tgt[1], GARTEN.cy) &&
      whole.r === 68 &&
      whole.tgt[2] === 1.5
  );
  // from west-south-west, 38° high – as the frame shows the whole garden
  assert.deepEqual([whole.az, whole.el], [250, 38]);
  assert.equal(G.zielVogel({ ...c0, orbmax: 70, von: 'orbit', P }).r, 68);
  assert.equal(G.zielVogel({ ...c0, orbmax: 50, von: 'orbit', P }).r, 50);
  // a place asked for, with or without a distance
  const pl = G.zielVogel({ ...c0, von: 'top', P, ort: { x: 7, y: -9 } }),
    pr = G.zielVogel({ ...c0, von: 'top', P, ort: { x: 7, y: -9, r: 12 } });
  assert.deepEqual([pl.tgt, pl.r, pl.el, pr.r], [[7, -9, 1.5], 22, 26, 12]);
  // … seen from a side asked for
  const ps = G.zielVogel({
    ...c0,
    von: 'orbit',
    P,
    eigen: { az: 80, el: 44 },
    ort: { x: 7, y: -9, r: 12, az: 130, el: 35 },
  });
  assert.deepEqual([ps.az, ps.el, ps.r], [130, 35, 12]);
  const zo = G.zielVogel({ ...c0, von: 'top', P });
  assert.deepEqual([zo.tgt[0], zo.tgt[1], zo.r], [4, -20, 18]);
  // what the user turned the view to is kept
  assert.deepEqual(
    [
      G.zielVogel({ ...c0, von: 'top', P, eigen: { az: 80, el: 44 } }).az,
      G.zielVogel({ ...c0, von: 'top', P, eigen: { az: 80, el: 44 } }).el,
    ],
    [80, 44]
  );
  const up = G.zielVogel({ ...c0, von: 'walk', P });
  assert.deepEqual([up.tgt[0], up.tgt[1], up.az], [6, 12, 320]);
  assert.ok(near(up.tgt[2], 1.4));
  const F = { x: 8, y: -29, z: 0.5, gr: 3.4, h: 3.2, front: 180, klein: false };
  let asked = null;
  const t = G.zielVogel({ ...c0, von: 'top', P, fokus: F }, (d, r) => ((asked = { d, r }), { az: 250, el: 28 }));
  assert.deepEqual([t.tgt[0], t.tgt[1], t.az, t.el], [8, -29, 250, 28]);
  assert.ok(near(t.r, 9) && near(asked.r, 9) && asked.d.el0 === 16 && near(t.tgt[2], 0.5 + 1.2));
  assert.equal(G.zielVogel({ ...c0, von: 'top', P, fokus: { ...F, gr: 6 } }).r, 6 * 2.6);
  // panels over half the picture: from farther (at most 1.7 times)
  assert.ok(
    near(G.zielVogel({ ...c0, von: 'top', P, fokus: F, weit: 1.5 }).r, 13.5) &&
      near(G.zielVogel({ ...c0, von: 'top', P, fokus: F, weit: 3 }).r, 15.3)
  );
  // a thing that says how it wants to be seen (a tree, a building of today)
  const tree = G.zielVogel({ ...c0, von: 'top', P, fokus: { ...F, front: null, r: 16, el0: 24 } }, d => ({
    az: 225,
    el: d.el0,
  }));
  assert.deepEqual([tree.r, tree.el], [16, 24]);
  assert.equal(G.zielVogel({ ...c0, von: 'top', P, fokus: F }).az, 208);
  const small = G.zielVogel({ ...c0, von: 'top', P, fokus: { ...F, gr: 1.6, h: 0.9, klein: true } }, d => ({
    az: d.front + 28,
    el: d.el0,
  }));
  assert.deepEqual([small.r, small.el, small.az], [5.5, 22, 208]);
  const fest = G.zielVogel({
    ...c0,
    von: 'top',
    P,
    fokus: { x: 3, y: 2, fest: { tgt: [3.4, 2.4, 3.2], r: 24, az: 225, el: 14 } },
  });
  assert.deepEqual([fest.tgt, fest.r, fest.az, fest.el], [[3.4, 2.4, 3.2], 24, 225, 14]);
});

test('on foot: „hier stehen“ looks the way the camera looked; before the door; six to nine metres before a thing; back where one stood', () => {
  const c0 = { garten: GARTEN, orbmax: 420 };
  const P = {
    x: 6,
    y: 12,
    feet: 0,
    yaw: 140,
    pitch: -3,
    tx: 4,
    ty: -20,
    th: 30,
    tgt: [2, -3, 1],
    r: 30,
    az: 100,
    el: 20,
  };
  // from the Vogelblick: the camera's heading
  const a = G.zielFuss({ ...c0, von: 'orbit', P, ort: { x: -3, y: 5 }, kam: { h: 280 } });
  assert.deepEqual([a.mode, a.x, a.y, a.yaw], ['walk', -3, 5, 280]);
  // from the plan: towards what is chosen, else towards the plan's middle, else north
  const F = { x: 8, y: -29, z: 0, gr: 3.4, h: 3.2, front: 180 };
  assert.ok(near(G.zielFuss({ ...c0, von: 'top', P, ort: { x: 8, y: -19 }, fokus: F }).yaw, 180));
  assert.ok(near(G.zielFuss({ ...c0, von: 'top', P, ort: { x: -6, y: -20 } }).yaw, 90));
  assert.equal(G.zielFuss({ ...c0, von: 'top', P, ort: { x: 4, y: -21 } }).yaw, 0);
  assert.equal(G.zielFuss({ ...c0, von: 'walk', P, ort: { x: 1, y: 1 } }).yaw, 140);
  assert.equal(G.zielFuss({ ...c0, von: 'top', P, ort: { x: 1, y: 1, yaw: 33 } }).yaw, 33);
  // a taken spot: the nearest free one
  const moved = G.zielFuss({ ...c0, von: 'orbit', P, ort: { x: 0, y: 0 }, kam: { h: 10 } }, (x, y) => ({
    x: x + 2,
    y,
  }));
  assert.deepEqual([moved.x, moved.y], [2, 0]);
  // a chosen building: before its door, facing it
  const d = G.zielFuss({ ...c0, von: 'top', P, fokus: { ...F, vor: { x: 8, y: -33.5 } } });
  assert.deepEqual([d.x, d.y, d.yaw, d.pitch], [8, -33.5, 0, -2]);
  // another thing: six to nine metres before its front, looking at it
  for (const gr of [0.8, 3, 6, 12]) {
    const q = G.zielFuss({ ...c0, von: 'top', P, fokus: { ...F, gr, front: 90 } }),
      dist = Math.hypot(q.x - F.x, q.y - F.y);
    assert.ok(dist >= 6 - 1e-9 && dist <= 9 + 1e-9, gr + ' → ' + dist);
    assert.ok(q.x > F.x && near(q.y, F.y) && near(q.yaw, 270), 'in front of it, looking at it');
  }
  // a thing without a front, from the Vogelblick: on the camera's side
  const nf = G.zielFuss({ ...c0, von: 'orbit', P, fokus: { ...F, front: null } });
  assert.ok(near(G.yawTo(F.x, F.y, nf.x, nf.y), 100) && near(nf.yaw, 280));
  // nothing chosen, the view not moved: back where the walker stood; never been in the garden: the garden's usual place
  assert.deepEqual(G.zielFuss({ ...c0, von: 'top', P, unberuehrt: true, daheim: true }), {
    mode: 'walk',
    x: 6,
    y: 12,
    yaw: 140,
    pitch: -3,
    bleibt: true,
  });
  assert.deepEqual(
    G.zielFuss({
      ...c0,
      von: 'top',
      P,
      unberuehrt: true,
      daheim: false,
      start: { x: 3.6, y: 15.2, yaw: 182, pitch: 3 },
    }),
    { mode: 'walk', x: 3.6, y: 15.2, yaw: 182, pitch: 3 }
  );
  // the view moved: before what it shows now – from the plan south of it looking north, from the Vogelblick on the camera's side
  const pl = G.zielFuss({ ...c0, von: 'top', P });
  assert.ok(near(pl.x, 4) && pl.y < -20 - 6 + 1e-9 && pl.y > -20 - 9 - 1e-9 && near(pl.yaw, 0));
  const vo = G.zielFuss({ ...c0, von: 'orbit', P });
  assert.ok(near(G.yawTo(2, -3, vo.x, vo.y), 100) && near(vo.yaw, 280) && Math.hypot(vo.x - 2, vo.y + 3) >= 6);
  assert.equal(G.zielFuss({ ...c0, von: 'walk', P }).bleibt, true);
});

test('sight lines: through a crown, through a building', () => {
  const K = { x: 0, y: 0, z: 5, rh: 3, rv: 2 };
  assert.ok(G.durchKrone([-10, 0, 5], [10, 0, 5], K));
  assert.ok(!G.durchKrone([-10, 0, 7.5], [10, 0, 7.5], K), 'over it');
  assert.ok(G.durchKrone([-10, 0, 6.9], [10, 0, 6.9], K), 'just through its top');
  assert.ok(!G.durchKrone([-10, 3.5, 5], [10, 3.5, 5], K), 'beside it');
  assert.ok(!G.durchKrone([-10, 0, 5], [-5, 0, 5], K), 'ends before it');
  assert.ok(G.durchKrone([0, 0, 5], [9, 9, 9], K), 'from inside');
  const B = {
    poly: [
      [-2, -2],
      [2, -2],
      [2, 2],
      [-2, 2],
    ],
    z0: 0,
    z1: 3,
  };
  assert.ok(G.durchKoerper([-10, 0, 1], [10, 0, 1], B));
  assert.ok(!G.durchKoerper([-10, 0, 4], [10, 0, 4], B), 'over the roof');
  assert.ok(!G.durchKoerper([-10, 5, 1], [10, 5, 1], B), 'beside it');
  assert.ok(G.durchKoerper([-10, 0, 8], [0, 0, 1], B), 'down into it');
  assert.ok(!G.durchKoerper([-10, 0, 8], [-4, 0, 3.5], B), 'ends above and before it');
  assert.ok(G.durchKoerper([0, 0, 1], [0, 0, 2], B), 'inside');
});

test('the side with the freest view: the front a little from the side when it is free, round a tree, round a house, higher over a ring', () => {
  const D = { x: 0, y: 0, z: 0, gr: 3.4, h: 3.2, front: 180, el0: 16 },
    r = 9;
  const free = G.besteRichtung(D, r, { kronen: [], koerper: [] });
  assert.deepEqual([free.az, free.el, free.frei], [208, 16, 1]);
  assert.equal(free.liste.length, 15);
  // where the camera of that side would stand
  const camOf = (az, el) => [
    Math.sin(az * RAD) * Math.cos(el * RAD) * r,
    Math.cos(az * RAD) * Math.cos(el * RAD) * r,
    1.2 + Math.sin(el * RAD) * r,
  ];
  // a crown exactly there (the finding of 3.12.: „Von außen ansehen landet oft in einer Baumkrone“)
  const c0 = camOf(208, 16),
    tree = { kronen: [{ x: c0[0], y: c0[1], z: c0[2], rh: 3, rv: 3 }], koerper: [] },
    b1 = G.besteRichtung(D, r, tree);
  assert.ok(b1.frei === 1 && !(b1.az === 208 && b1.el === 16), 'another side: ' + JSON.stringify([b1.az, b1.el]));
  assert.equal(b1.liste[0].frei, 0, 'the camera inside the crown sees nothing');
  assert.deepEqual([b1.az, b1.el], [152, 16], 'the front from the other side');
  // a long wall before the whole front: from the side or the back
  const wall = {
      kronen: [],
      koerper: [
        {
          poly: [
            [-9, -5],
            [9, -5],
            [9, -4],
            [-9, -4],
          ],
          z0: 0,
          z1: 5,
        },
      ],
    },
    b2 = G.besteRichtung(D, r, wall);
  assert.ok(b2.frei > 0.99 && ![208, 152].includes(b2.az), 'not through the wall: ' + JSON.stringify(b2));
  // walls all round, 4.5 m high and 6 m away: only from higher up
  const ring = { kronen: [], koerper: [] };
  for (let i = 0; i < 12; i++) {
    const a0 = (i * 30 - 16) * RAD,
      a1 = (i * 30 + 16) * RAD;
    ring.koerper.push({
      poly: [
        [Math.sin(a0) * 6, Math.cos(a0) * 6],
        [Math.sin(a1) * 6, Math.cos(a1) * 6],
        [Math.sin(a1) * 6.4, Math.cos(a1) * 6.4],
        [Math.sin(a0) * 6.4, Math.cos(a0) * 6.4],
      ],
      z0: 0,
      z1: 4.5,
    });
  }
  const b3 = G.besteRichtung(D, r, ring);
  assert.ok(b3.el > 16, 'higher: ' + JSON.stringify([b3.az, b3.el, b3.frei]));
  assert.ok(
    b3.frei > free.liste.length * 0 + G.besteRichtung(D, r, ring).liste[0].frei,
    'and sees more than the usual view'
  );
  // a thing without a front: round the usual side (225)
  assert.equal(G.besteRichtung({ ...D, front: null }, r, null).az, 225);
  // every candidate is one of the fifteen: front ± 28°, ± 70°, the back; 16°, 28°, 35°
  assert.deepEqual(
    [...new Set(free.liste.map(e => e.az))].sort((a, b) => a - b),
    [0, 110, 152, 208, 250]
  );
  assert.deepEqual([...new Set(free.liste.map(e => e.el))], [16, 28, 35]);
  assert.deepEqual([...new Set(G.besteRichtung({ ...D, el0: 30 }, r, null).liste.map(e => e.el))], [30, 35]);
});

test('the standing spot: never inside a building or the water – the nearest free spot, towards the side asked for', () => {
  const haus = [
      [-2, -2],
      [2, -2],
      [2, 2],
      [-2, 2],
    ],
    L = {
      haeuser: [haus],
      rand: 0.45,
      nass: (x, y) => Math.abs(y - 10) < 1.5,
      fest: (x, y) => Math.hypot(x - 20, y) < 1,
    },
    frei = (x, y) => G.stehFrei(x, y, L);
  assert.ok(
    frei(5, 5) && !frei(0, 0) && !frei(2.3, 0) && frei(2.5, 0) && !frei(0, 10) && !frei(20, 0.5) && frei(20, 1.2)
  );
  assert.deepEqual(G.freierPlatz(5, 5, frei), { x: 5, y: 5, d: 0, ok: true });
  const a = G.freierPlatz(1.5, 0, frei);
  assert.ok(
    a.ok && frei(a.x, a.y) && a.d > 0.9 && a.d < 1.7,
    'out of the house by the short way: ' + JSON.stringify(a)
  );
  assert.ok(a.x > 2.4, 'through the nearer wall');
  // the middle of the house: towards the side asked for
  for (const zu of [
    [0, 30],
    [30, 0],
    [0, -30],
    [-30, 0],
  ]) {
    const q = G.freierPlatz(0, 0, frei, { zu });
    assert.ok(q.ok && frei(q.x, q.y) && q.d < 3.3, JSON.stringify(q));
    assert.ok(q.x * zu[0] + q.y * zu[1] > 0.9 * Math.hypot(q.x, q.y) * 30, 'towards ' + zu + ': ' + JSON.stringify(q));
  }
  const w = G.freierPlatz(8, 10, frei);
  assert.ok(w.ok && Math.abs(w.y - 10) >= 1.5 && w.d < 2, 'out of the water: ' + JSON.stringify(w));
  assert.equal(G.freierPlatz(0, 0, () => false, { weit: 3 }).ok, false);
  assert.ok(
    near(G.polyAbstand(3, 0, haus), 1) &&
      near(G.polyAbstand(3, 3, haus), Math.SQRT2) &&
      near(G.polyAbstand(0, 0, haus), 2)
  );
  assert.ok(G.inPoly(0, 0, haus) && !G.inPoly(2.1, 0, haus));
});

test('a good place to stand: not in leaves, something to see, looking about where one wanted to', () => {
  const flach = () => 0,
    busch = { x: 0, y: 0, z: 0.85, rh: 0.9, rv: 0.8 }, // 5 cm … 1.65 m
    baum = { x: 0, y: 0, z: 5, rh: 3, rv: 3 }, // its crown begins at 2 m
    staude = { x: 0, y: 0, z: 0.2, rh: 0.3, rv: 0.2 };
  // in a shrub and right before it: no; two steps away, under a high crown, beside a low plant: yes
  assert.ok(G.imLaub(0, 0, 0, busch) && G.imLaub(1.1, 0, 0, busch) && !G.imLaub(1.5, 0, 0, busch));
  assert.ok(!G.imLaub(0.5, 0, 0, baum) && !G.imLaub(2.5, 0, 0, baum));
  assert.ok(G.imLaub(0.2, 0, 0, staude) && !G.imLaub(0.5, 0, 0, staude));
  assert.ok(!G.imLaub(0, 0, 4, busch), 'on a wall above it');
  // how far one sees: up to the leaves, up to the wall, over what is lower than the eye, under what is higher
  const H = {
      kronen: [
        { x: 0, y: 5, z: 1.5, rh: 1, rv: 1 },
        { ...baum, x: 6 },
        { ...staude, x: -4 },
      ],
      koerper: [
        {
          poly: [
            [-1, -9],
            [1, -9],
            [1, -7],
            [-1, -7],
          ],
          z0: -1,
          z1: 3,
        },
      ],
    },
    auge = [0, 0, 1.5];
  assert.ok(near(G.sicht(auge, 0, H), 4) && near(G.sicht(auge, 180, H), 7));
  assert.equal(G.sicht(auge, 90, H), 12);
  assert.equal(G.sicht(auge, 270, H), 12);
  assert.equal(G.sicht([0, 5, 1.5], 90, H), 0, 'in the leaves');
  // the place is free and one sees something: exactly there
  const o = K => ({ boden: flach, H: { kronen: K, koerper: [] }, frei: (x, y) => !K.some(k => G.imLaub(x, y, 0, k)) });
  assert.deepEqual(G.guterPlatz(0, 0, 200, o([])), { x: 0, y: 0, yaw: 200, neu: false });
  // inside a new shrub: out of it, not far, looking on in the same direction
  const a = G.guterPlatz(0, 0, 200, o([busch]));
  assert.ok(
    a.neu && Math.hypot(a.x, a.y) > 1.2 && Math.hypot(a.x, a.y) < 3 && Math.abs(G.wrap(a.yaw - 200)) < 40,
    JSON.stringify(a)
  );
  // free, but a hedge right before the eyes: he turns or steps aside until there is something to see
  const hecke = Array.from({ length: 9 }, (_, i) => ({ x: -4 + i, y: 1.6, z: 1, rh: 0.8, rv: 1 })),
    b = G.guterPlatz(0, 0, 0, o(hecke));
  let s = 0;
  for (let k = -4; k <= 4; k++) s += G.sicht([b.x, b.y, 1.65], b.yaw + k * 7.5, { kronen: hecke, koerper: [] }) / 9;
  assert.ok(b.neu && s > 6, JSON.stringify(b) + ' sees ' + s);
  // … but who walked there himself may look at the hedge
  assert.equal(G.guterPlatz(0, 0, 0, { ...o(hecke), genug: 0 }).neu, false);
  // nowhere to stand: where he is
  assert.equal(G.guterPlatz(0, 0, 0, { ...o([]), frei: () => false }).neu, false);
});

test('a wall as high as the eyes is one to look past, planned hedges too', () => {
  // (planer) the border hedge 1.8 m high two steps north of him: he does not stay before it
  const hecke = {
      poly: [
        [-20, 1.6],
        [20, 1.6],
        [20, 2.4],
        [-20, 2.4],
      ],
      z0: 0,
      z1: 1.8,
    },
    o = { boden: () => 0, H: { kronen: [], koerper: [hecke] }, frei: (x, y) => y < 1.1 },
    a = G.guterPlatz(0, 0, 0, o);
  assert.ok(a.neu && Math.abs(G.wrap(a.yaw)) > 60, JSON.stringify(a));
  // a low one he looks over
  assert.equal(G.guterPlatz(0, 0, 0, { ...o, H: { kronen: [], koerper: [{ ...hecke, z1: 1 }] } }).neu, false);
});

test('the Vogelblick of a place: past the neighbour’s house, else as asked', () => {
  const Z = { mode: 'orbit', tgt: [0, 0, 1.2], r: 20, az: 180, el: 30 },
    leer = { kronen: [], koerper: [] },
    haus = {
      poly: [
        [-12, -16],
        [12, -16],
        [12, -6],
        [-12, -6],
      ],
      z0: -1,
      z1: 11,
    };
  assert.deepEqual(G.freieSeite(Z, leer), { az: 180, el: 30 });
  assert.deepEqual(
    G.freieSeite(Z, { kronen: [], koerper: [{ ...haus, z1: 2.5 }] }),
    { az: 180, el: 30 },
    'over a low one'
  );
  const a = G.freieSeite(Z, { kronen: [], koerper: [haus] }),
    c = [Math.sin((a.az * Math.PI) / 180) * Math.cos((a.el * Math.PI) / 180) * 20, Math.cos((a.az * Math.PI) / 180) * Math.cos((a.el * Math.PI) / 180) * 20, 1.2 + Math.sin((a.el * Math.PI) / 180) * 20]; // prettier-ignore
  assert.ok(Math.abs(G.wrap(a.az - 180)) >= 25 && Math.abs(G.wrap(a.az - 180)) <= 140, JSON.stringify(a));
  assert.equal(G.durchKoerper(c, Z.tgt, haus), false, 'the place itself is seen');
  // closed in by houses: from as high as it goes
  const ring = [0, 90, 180, 270].map(w => ({
    ...haus,
    poly: haus.poly.map(([x, y]) => (w === 0 ? [x, -y] : w === 90 ? [-y, x] : w === 180 ? [x, y] : [y, x])),
  }));
  assert.equal(G.freieSeite(Z, { kronen: [], koerper: ring }).el, 64);
  // what is to be seen there is known: a table behind a garage. The grass round it is seen over the roof, the table is not
  const garage = { kronen: [], koerper: [{ poly: [[-2, -4], [2, -4], [2, -2], [-2, -2]], z0: -1, z1: 2.4 }] }, // prettier-ignore
    tisch = [[0, 0, 0.9], [0.8, 0.5, 0.9], [-0.8, 0.5, 0.9]], // prettier-ignore
    auge = q => [Math.sin((q.az * Math.PI) / 180) * Math.cos((q.el * Math.PI) / 180) * 20, Math.cos((q.az * Math.PI) / 180) * Math.cos((q.el * Math.PI) / 180) * 20, 1.2 + Math.sin((q.el * Math.PI) / 180) * 20], // prettier-ignore
    t = G.freieSeite(Z, garage, { punkte: tisch });
  assert.deepEqual(G.freieSeite(Z, garage), { az: 180, el: 30 });
  assert.ok(
    tisch.every(p => !G.durchKoerper(auge(t), p, garage.koerper[0])),
    JSON.stringify(t)
  );
  // … under a tree: from lower down, below its crown
  assert.deepEqual(G.freieSeite({ ...Z, el: 26 }, { kronen: [{ x: 0, y: 0, z: 4.5, rh: 5, rv: 3 }], koerper: [] }, { punkte: [tisch[0]] }), { az: 180, el: 17 }); // prettier-ignore
  // zielVogel asks for it from a walk and from a corner of the plan, not for the whole garden
  const g = G.rahmen([
      [-20, -20],
      [20, -20],
      [20, 20],
      [-20, 20],
    ]),
    ctx = von => ({
      von,
      P: { x: 0, y: 0, feet: 0, yaw: 0, tx: 3, ty: 4, th: 12 },
      garten: g,
      W: 1280,
      H: 631,
      rand: { l: 0, r: 0, t: 0, b: 0 },
      boden: () => 0,
    }),
    seite = () => ({ az: 77, el: 44 });
  assert.deepEqual(
    ['walk', 'top', 'orbit'].map(v => G.zielVogel(ctx(v), null, seite).az === 77),
    [true, true, false]
  );
  assert.equal(G.zielVogel(ctx('walk'), null).az, 180);
  // … and for a place only when that is asked for, with what is to be seen there
  let was = 0;
  const ort = frei =>
    G.zielVogel({ ...ctx('top'), ort: { x: 1, y: 2, r: 17, frei } }, null, (_, w) => ((was = w), seite())).az;
  assert.deepEqual([ort(undefined), ort(true), ort([[1, 2]]), was], [250, 77, 77, [[1, 2]]]);
});

test('on foot after a garden was laid down: the place is asked for, the way back stays exact', () => {
  const c0 = {
      P: { x: 6, y: 12, yaw: 140, pitch: -3, tx: 0, ty: 0, th: 40, tgt: [2, -3, 0], r: 25, az: 100 },
      garten: { achse: 0 },
      fokus: null,
      unberuehrt: true,
      von: 'orbit',
    },
    platz = (x, y) => ({ x, y }),
    fragen = [],
    gut = (x, y, yaw, selbst) => (fragen.push([x, y, yaw, selbst]), { x: x + 2, y, yaw: 90, neu: true }),
    passt = (x, y, yaw) => ({ x, y, yaw, neu: false });
  const a = G.zielFuss({ ...c0, daheim: true, start: { x: 6.1, y: 12, yaw: 4 } }, platz, gut);
  assert.deepEqual(a, { mode: 'walk', x: 8, y: 12, yaw: 90, pitch: -3 });
  assert.deepEqual(fragen.pop(), [6, 12, 140, false], 'still where he came in');
  G.zielFuss({ ...c0, daheim: true, start: { x: -9, y: 12, yaw: 4 } }, platz, gut);
  assert.equal(fragen.pop()[3], true, 'he walked there himself');
  assert.equal(G.zielFuss({ ...c0, daheim: true, start: { x: 6, y: 12, yaw: 4 } }, platz, passt).bleibt, true);
  assert.equal(G.zielFuss({ ...c0, daheim: false, start: { x: 1, y: 2, yaw: 4, pitch: 0 } }, platz, gut).x, 3);
  // the view from above moved: before what it shows, where there is room and a view
  assert.equal(G.zielFuss({ ...c0, unberuehrt: false }, platz, gut).yaw, 90);
  assert.ok(near(G.zielFuss({ ...c0, unberuehrt: false }, platz, passt).yaw, 280));
});

test('the ground under a ray: flat ground, a slope, the sky', () => {
  const flat = () => 0,
    d = G.richtung(90, -30),
    hit = G.strahlBoden([0, 0, 10], d, flat);
  assert.ok(near(hit[2], 0, 1e-5) && near(hit[0], 10 / Math.tan(30 * RAD), 1e-4) && near(hit[1], 0, 1e-9));
  const slope = (x, y) => 0.2 * x,
    h2 = G.strahlBoden([0, 0, 10], d, slope);
  assert.ok(near(h2[2], slope(h2[0], h2[1]), 1e-5) && h2[0] > 12 && h2[0] < 13.5, JSON.stringify(h2));
  assert.equal(G.strahlBoden([0, 0, 10], G.richtung(0, 5), flat), null);
  assert.equal(G.strahlBoden([0, 0, -1], d, flat), null);
  // a flat ray into a ditch (28 … 32 m ahead, 1.5 m deep) ends at its far bank, not behind it
  const ditch = (x, y) => (Math.abs(x - 30) < 2 ? -1.5 : 0),
    h3 = G.strahlBoden([0, 0, 2], G.richtung(90, -4), ditch);
  assert.ok(h3 && near(h3[0], 32, 1e-4) && h3[2] < 0 && h3[2] > -1.5, JSON.stringify(h3));
  // and one that reaches the ground before the ditch ends there
  const h4 = G.strahlBoden([0, 0, 2], G.richtung(90, -6), ditch);
  assert.ok(h4 && near(h4[0], 2 / Math.tan(6 * RAD), 1e-4) && near(h4[2], 0, 1e-5), JSON.stringify(h4));
});

test('the wheel in the Vogelblick: the ground point under the pointer stays under the pointer; limits hold', () => {
  const tgt = [2, -3, 1],
    r = 40,
    off = [Math.sin(225 * RAD) * Math.cos(30 * RAD), Math.cos(225 * RAD) * Math.cos(30 * RAD), Math.sin(30 * RAD)],
    cam = tgt.map((v, i) => v + off[i] * r),
    Gp = [10, 6, 0],
    z = G.zoomZu(tgt, r, Gp, 0.5, 4, 420),
    cam2 = z.tgt.map((v, i) => v + off[i] * z.r);
  assert.equal(z.r, 20);
  // the new camera lies on the line from the old one to the point: the point keeps its place in the picture
  assert.ok(len(cross(sub(cam2, Gp), sub(cam, Gp))) < 1e-9 && near(len(sub(cam2, Gp)), len(sub(cam, Gp)) / 2, 1e-9));
  assert.equal(G.zoomZu(tgt, r, Gp, 0.01, 4, 420).r, 4);
  assert.equal(G.zoomZu(tgt, r, Gp, 100, 4, 70).r, 70);
  assert.deepEqual(G.zoomZu(tgt, r, null, 0.5, 4, 420), { tgt: [2, -3, 1], r: 20 });
});

test('the small plan: the garden upright in 150 × 262 px, a click finds its place, the walker with the cone of view', () => {
  const M = G.miniMass(GARTEN, 150, 262);
  for (const p of [
    [GARTEN.x0, GARTEN.y0],
    [GARTEN.x1, GARTEN.y1],
    [3, 4],
  ]) {
    const q = M.zu(p[0], p[1]),
      b = M.von(q[0], q[1]);
    assert.ok(near(b[0], p[0], 1e-9) && near(b[1], p[1], 1e-9));
    assert.ok(
      q[0] >= 8 - 1e-9 && q[0] <= 142 + 1e-9 && q[1] >= 8 - 1e-9 && q[1] <= 254 + 1e-9,
      'inside the picture ' + q
    );
  }
  // north is up, east is right
  assert.ok(M.zu(0, 10)[1] < M.zu(0, 0)[1] && M.zu(5, 0)[0] > M.zu(0, 0)[0]);
  const svg = G.miniBild(M, {
    grenze: [
      [-12, -46],
      [15, -44],
      [16, 16],
      [-7, 37],
    ],
    bach: [
      [-20, 40],
      [20, 30],
    ],
    wege: [
      [
        [2, 20],
        [3, 10],
        [7, 3],
      ],
    ],
    haeuser: [
      [
        [0, 0],
        [4, 0],
        [4, 4],
        [0, 4],
      ],
      [
        [6, -10],
        [9, -10],
        [9, -6],
        [6, -6],
      ],
    ],
    dinge: [
      {
        poly: [
          [-6, -26],
          [-2, -26],
          [-2, -22],
          [-6, -22],
        ],
        art: 'bau',
        an: true,
      },
      {
        poly: [
          [-9, -12],
          [-5, -12],
          [-5, -8],
          [-9, -8],
        ],
        art: 'teich',
      },
      {
        poly: [
          [2, -30],
          [10, -30],
          [10, -24],
          [2, -24],
        ],
        art: 'flaeche',
      },
    ],
    pflanzen: [
      { x: -5, y: 9, r: 2 },
      { x: -6, y: 3, r: 0.1 },
    ],
  });
  const count = c => (svg.match(new RegExp('class="' + c + '[" ]', 'g')) || []).length;
  assert.deepEqual(
    ['garten', 'bach', 'weg', 'haus', 'bau', 'teich', 'flaeche', 'pflanze'].map(c => count('gg-ansicht-m-' + c)),
    [1, 1, 1, 2, 1, 1, 1, 2]
  );
  assert.ok(svg.includes('class="gg-ansicht-m-bau an"'), 'the chosen thing is marked');
  assert.ok(
    svg.indexOf('gg-ansicht-m-flaeche') < svg.indexOf('gg-ansicht-m-haus') &&
      svg.indexOf('gg-ansicht-m-haus') < svg.indexOf('gg-ansicht-m-bau'),
    'what lies under what stands'
  );
  assert.ok(!/NaN|undefined/.test(svg));
  const ich = G.miniIch(M, 3, 4, 0),
    c = M.zu(3, 4),
    pts = ich.kegel.split(' ').map(s => s.split(',').map(Number));
  assert.ok(near(ich.cx, c[0]) && near(ich.cy, c[1]) && pts.length === 3);
  assert.ok(
    pts[1][1] < c[1] - 38 && pts[2][1] < c[1] - 38 && pts[1][0] < c[0] && pts[2][0] > c[0],
    'looking north: the cone points up'
  );
  const east = G.miniIch(M, 3, 4, 90)
    .kegel.split(' ')
    .map(s => s.split(',').map(Number));
  assert.ok(east[1][0] > c[0] + 38 && east[2][0] > c[0] + 38, 'looking east: to the right');
});

test('two fingers on a trackpad are told from a wheel, and which way they go stays as they began', () => {
  const lauf = L => L.reduce((v, [dx, dy, t, mehr]) => G.pad({ deltaX: dx, deltaY: dy, deltaMode: 0, timeStamp: t, ...mehr }, v), null); // prettier-ignore
  // a wheel: whole large steps, with pauses; with Shift the browser turns them sideways
  assert.equal(lauf([[0, 100, 0], [0, 100, 300], [0, -100, 700]]).pad, false); // prettier-ignore
  assert.equal(lauf([[100, 0, 0, { shiftKey: true }]]).pad, false);
  assert.equal(lauf([[0, 3, 0, { deltaMode: 1 }]]).pad, false);
  // fingers: small steps; once they are under way a large one is theirs too
  assert.equal(lauf([[0, 2, 0], [1, 9, 16], [0, 120, 32]]).pad, true); // prettier-ignore
  assert.equal(lauf([[0, 2, 0], [0, 100, 900]]).pad, false, 'long after the fingers: a wheel again'); // prettier-ignore
  const s = lauf([[6, 1, 0], [9, 2, 16], [2, 20, 32]]); // prettier-ignore
  assert.deepEqual([s.pad, s.achse], [true, 'x'], 'began sideways: it goes on turning');
  assert.equal(lauf([[1, 6, 0], [2, 9, 16]]).achse, 'y'); // prettier-ignore
});

test('on a phone one goes up to what has just been put down, as near as it takes to see it', () => {
  const H = { hoch: 629, fov: 45 },
    groesse = (gr, r) => (gr * 629) / (2 * r * Math.tan(22.5 * RAD));
  // a bench of 1.8 m in a garden seen from 75 m: a few points; from where one goes to it is as large as two fingertips
  const r = G.nahGenug({ gr: 1.8, weit: 75, ...H });
  assert.ok(groesse(1.8, 75) < 20 && near(groesse(1.8, r), 80, 1e-6), r);
  // a lantern: no nearer than to see what stands around it; a whole corner: with what is beside it
  assert.equal(G.nahGenug({ gr: 0.3, weit: 75, ...H }), 11);
  assert.equal(G.nahGenug({ gr: 9, weit: 400, ...H }), 34);
  // near already, or large enough: the view stays where it is
  assert.equal(G.nahGenug({ gr: 1.8, weit: r * 1.1, ...H }), null);
  assert.equal(G.nahGenug({ gr: 6, weit: 75, ...H }), null);
  // (something chosen is gone up to only when no finger could move it from here)
  assert.ok(groesse(1.8, 36) > 30 && groesse(1.8, 36) < 44);
  assert.equal(G.nahGenug({ gr: 1.8, weit: 36, ...H, ab: 30 }), null);
  assert.ok(G.nahGenug({ gr: 1.8, weit: 36, ...H }) < 20);
});
