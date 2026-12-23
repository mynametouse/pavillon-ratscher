// natur-verweilen: the hammock as a pendulum, its cloth, the lying body, the way to the evening, the small sounds – as numbers
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGVREIN as V } from '../../src/gg/gg_verweilen_rein.js';
import { GGKOERPER as K } from '../../src/gg/gg_verweilen_koerper.js';
import { GGRAUCH as RAUCH } from '../../src/gg/gg_feuer_rauch.js';
import { GGVTON as T } from '../../src/gg/gg_verweilen_ton.js';

const P = V.pendel({ H: V.HAKEN.z, z: 0.8, k: 0.13 });

test('the hammock swings with a real period', () => {
  // a point mass on a 1 m rope: 2.006 s; the body in this hammock (0.34 m under the hooks): about 1.25 s
  assert.ok(Math.abs(V.pendel({ H: 1, z: 0, k: 0 }).T - 2.0061) < 0.001);
  assert.ok(P.T > 1.1 && P.T < 1.4, String(P.T));
  const s = { w: 0.06, v: 0 },
    z = [];
  let t = 0,
    a = s.w;
  for (let i = 0; i < 1500; i++) {
    V.schwing(s, 0.01, P);
    t += 0.01;
    if (a < 0 && s.w >= 0) z.push(t);
    a = s.w;
  }
  const T1 = (z.at(-1) - z[0]) / (z.length - 1);
  assert.ok(Math.abs(T1 - P.T) < 0.02, T1 + ' against ' + P.T);
});

test('it dies away slowly and comes to rest, never gains, whatever the frame time', () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 20, 0.12]) {
    const s = { w: 0, v: 0.8 };
    let w0 = V.weite(s, P),
      t = 0,
      halb = 0;
    const anfang = w0;
    // (the last hair’s breadth is held by the ropes’ friction: 0.03°)
    while (t < 240 && !(s.v === 0 && w0 < 0.0015)) {
      V.schwing(s, dt, P);
      t += dt;
      const w = V.weite(s, P);
      assert.ok(w <= w0 * 1.02 + 1e-6, `grows at ${t}: ${w0} → ${w}`);
      if (!halb && w < anfang / 2) halb = t;
      w0 = w;
    }
    assert.ok(halb > 4 && halb < 14, `half after ${halb} s`);
    assert.ok(t > 20 && t < 150, `at rest after ${t} s`);
    assert.ok(Math.abs(s.w) < 0.01);
  }
});

test('the cloth: empty as the thing is built, loaded a trough that curls up beside one', () => {
  const nah = (a, b, e = 1e-9) => a.every((v, i) => Math.abs(v - b[i]) < e);
  // empty: gg/gg_dinge_daten.js BAU.haengematte
  for (const [t, q] of [
    [-1, -1],
    [0, 0],
    [0.4, 0.7],
    [1, 0.2],
  ]) {
    const tief = 1 - t * t;
    assert.ok(
      nah(V.form(t, q, 0), [
        t,
        q * (0.47 - 0.03 * tief),
        0.99 - 0.3 * Math.pow(tief, 0.9) + 0.06 * q * q * Math.pow(tief, 0.6),
      ])
    );
  }
  const mitte = V.form(0, 0, 1),
    rand = V.form(0, 1, 1);
  assert.ok(rand[2] - mitte[2] > 0.22, 'the edges stand up');
  assert.ok(rand[1] < 0.37 && rand[1] > 0.3, 'drawn in to a body’s width');
  assert.ok(mitte[2] > 0.5, 'nobody touches the ground');
  // the same on both sides, no jump from one place to the next
  let alt = null;
  for (let i = 0; i <= 60; i++) {
    const q = -1 + i / 30,
      p = V.form(0.3, q, 1),
      m = V.form(0.3, -q, 1);
    assert.ok(Math.abs(p[1] + m[1]) < 1e-9 && Math.abs(p[2] - m[2]) < 1e-9);
    if (alt) assert.ok(Math.hypot(p[1] - alt[1], p[2] - alt[2]) < 0.05);
    alt = p;
  }
  // the ropes keep their length between empty and loaded
  const l = k => {
    const s = V.stange(k);
    return Math.hypot(V.HAKEN.x - s.x, V.HAKEN.z - s.z);
  };
  assert.ok(Math.abs(l(0) - l(1)) < 0.006, `${l(0)} ${l(1)}`);
});

test('between two trees: the ropes run on to the bark, a longer pendulum, a slower swing; else it keeps its stand', () => {
  const Z = V.zwischen([
    { x: -3.1, y: 0.1, r: 0.15 },
    { x: 2.6, y: -0.2, r: 0.2 },
    { x: 4.4, y: 0, r: 0.2 },
    { x: 0, y: 3, r: 0.3 },
  ]);
  assert.ok(Z);
  assert.deepEqual(Z[1].m, [2.6, -0.2], 'the nearer one');
  for (const [i, s] of [
    [0, -1],
    [1, 1],
  ]) {
    const e = Z[i];
    assert.ok(Math.abs(Math.hypot(e.p[0] - e.m[0], e.p[1] - e.m[1]) - e.r) < 1e-9, 'it ends at the bark');
    assert.ok(e.p[0] * s > V.HAKEN.x && e.p[2] > V.HAKEN.z + 0.15 && e.p[2] < 2.5, 'outwards and upwards');
  }
  const H = (Z[0].p[2] + Z[1].p[2]) / 2,
    T2 = V.pendel({ H, z: 0.8, k: 0.13 }).T;
  assert.ok(T2 > P.T + 0.25 && T2 < 2.4, String(T2));
  assert.equal(V.zwischen([{ x: -3, y: 0, r: 0.2 }]), null, 'one tree is not enough');
  assert.equal(
    V.zwischen([
      { x: -3, y: 0, r: 0.2 },
      { x: 3, y: 1.6, r: 0.2 },
    ]),
    null,
    'too far off the line'
  );
  assert.equal(
    V.zwischen([
      { x: -3, y: 0, r: 0.2 },
      { x: 1.6, y: 0, r: 0.2 },
    ]),
    null,
    'no room for the hook'
  );
  assert.equal(
    V.zwischen([
      { x: -3, y: 0, r: 0.2 },
      { x: 5.2, y: 0, r: 0.2 },
    ]),
    null,
    'too far away'
  );
});

test('one’s own body: closed nets lying in the cloth, seen from the eye', () => {
  const L = K.liegend();
  for (const k of ['hemd', 'hose', 'haut']) {
    const n = L[k];
    assert.equal(n.pos.length, n.nor.length);
    assert.equal((n.pos.length / 3) * 2, n.uv.length);
    for (const v of n.pos) assert.ok(Number.isFinite(v));
    for (const i of n.idx) assert.ok(i < n.pos.length / 3);
    for (let i = 0; i < n.nor.length; i += 3) {
      const l = Math.hypot(n.nor[i], n.nor[i + 1], n.nor[i + 2]);
      assert.ok(Math.abs(l - 1) < 0.02);
    }
  }
  const tris = (L.hemd.idx.length + L.hose.idx.length + L.haut.idx.length) / 3;
  assert.ok(tris < 60000, String(tris));
  // nothing far below the cloth: the body lies in it (skin, where it is thickest, may press 3 cm into it)
  for (const k of ['hose', 'haut'])
    for (let i = 0; i < L[k].pos.length; i += 3) {
      const [x, y, z] = [L[k].pos[i], L[k].pos[i + 1], L[k].pos[i + 2]],
        t = x / V.stange(1).x;
      if (Math.abs(t) > 0.98) continue;
      let q = 0;
      for (let j = 0; j <= 20; j++) if (Math.abs(V.form(t, j / 20, 1)[1]) <= Math.abs(y)) q = j / 20;
      assert.ok(
        z > V.form(t, q, 1)[2] - 0.06,
        `${k} ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)} under the cloth ${V.form(t, q, 1)[2].toFixed(2)}`
      );
    }
  // the shirt hangs over the trousers and nowhere cuts through them: all that is under it lies at least four millimetres inside its cloth
  let unter = 0;
  for (let i = 0; i < L.hose.pos.length; i += 3) {
    const p = [L.hose.pos[i], L.hose.pos[i + 1], L.hose.pos[i + 2]],
      t = (2 / Math.PI) * Math.asin(Math.min(1, Math.abs(p[1]) / K.HEMD.breit(p[0])));
    if (p[0] > K.HEMD.saum(p[1] < 0 ? -t : t) + 0.004 || p[2] < K.HEMD.mitte(p[0]) - 0.02) continue;
    unter++;
    assert.ok(
      K.HEMD.innen(p) < 0.965,
      `trousers through the shirt at ${p.map(v => v.toFixed(3))}: ${K.HEMD.innen(p).toFixed(3)}`
    );
  }
  assert.ok(unter > 200, 'the trousers go up under the shirt: ' + unter);
  // two arms: as much sleeve and skin on the left as on the right, and all of it gone while the hands hold a book
  const seiten = [0, 0];
  for (let i = L.ohneArm.haut; i < L.haut.idx.length; i++) seiten[L.haut.pos[L.haut.idx[i] * 3 + 1] > 0 ? 0 : 1]++;
  assert.ok(seiten[0] > 9000 && seiten[1] > 9000, 'both arms: ' + seiten);
  // the hands lie on the shirt: their lowest points within a centimetre of its cloth or a little pressed into it
  for (const s of [-1, 1]) {
    let tief = 9;
    for (let i = L.ohneArm.haut; i < L.haut.idx.length; i++) {
      const k = L.haut.idx[i] * 3,
        p = [L.haut.pos[k], L.haut.pos[k + 1], L.haut.pos[k + 2]];
      if (Math.abs(p[1]) > 0.1 || (s > 0 ? p[0] > -0.11 : p[0] < -0.07 || p[0] > 0.07)) continue;
      tief = Math.min(tief, p[2] - K.HEMD.flaeche(p[0], (2 / Math.PI) * Math.asin(p[1] / K.HEMD.breit(p[0])))[2]);
    }
    assert.ok(
      tief < 0.012 && tief > -0.012,
      `the hand ${s > 0 ? 'left' : 'right'} rests on the belly: ${tief.toFixed(4)}`
    );
  }
  // both feet are in the picture when one looks just over them, the eye above the chest
  const fern = [];
  for (let i = 0; i < L.haut.pos.length; i += 3) if (L.haut.pos[i] > 0.8) fern.push(L.haut.pos[i + 2]);
  assert.ok(Math.max(...fern) > L.auge[2], 'the toes stand against the garden');
});

test('where one looks: into the crown over one’s head, else just over one’s feet', () => {
  const auge = { x: 0, y: 0, z: 1 };
  assert.deepEqual(V.blick(auge, 90, []), { pitch: 13, krone: false });
  assert.equal(V.blick(auge, 90, [{ x: 1, y: 0.5, h: 7, w: 5 }]).krone, true);
  assert.ok(V.blick(auge, 90, [{ x: 1, y: 0.5, h: 7, w: 5 }]).pitch > 40);
  // a small one, one behind, one far away: no crown
  assert.equal(V.blick(auge, 90, [{ x: 1, y: 0, h: 1.5, w: 2 }]).krone, false);
  assert.equal(V.blick(auge, 90, [{ x: -6, y: 0, h: 9, w: 4 }]).krone, false);
  assert.equal(V.blick(auge, 90, [{ x: 30, y: 0, h: 20, w: 9 }]).krone, false);
  const v = V.blick(auge, 90, [{ x: 6, y: 0, h: 9, w: 5 }]);
  assert.ok(v.krone && v.pitch >= 14 && v.pitch <= 42);
});

test('till the evening: 30 to 60 seconds, never backwards, slowest at dusk; the lights one after the other', () => {
  // a June day: the sun highest at 13:20, 63° – a sine is near enough
  const el = t => {
    const h = ((t / 60) % 24) - 13.33;
    return 20 + 43 * Math.cos((h / 12) * Math.PI) - 4;
  };
  const t0 = 15 * 60,
    t1 = V.ziel(t0, el, -9, true);
  assert.ok(Math.abs(el(t1) + 9) < 0.05, String(el(t1)));
  assert.ok(t1 > 20 * 60 && t1 < 24 * 60);
  const F = V.fahrt(t0, t1, el);
  assert.ok(F.dauer >= 30 && F.dauer <= 60);
  assert.ok(Math.abs(F.bei(0) - t0) < 0.01 && Math.abs(F.bei(F.dauer) - t1) < 0.01);
  let a = t0;
  for (let s = 0; s <= F.dauer; s += 0.05) {
    const t = F.bei(s);
    assert.ok(t >= a - 1e-6);
    a = t;
  }
  // a minute of the afternoon passes quicker than one of the dusk
  const tempo = s => F.bei(s + 0.5) - F.bei(s - 0.5);
  assert.ok(tempo(F.dauer * 0.25) > 1.8 * tempo(F.dauer * 0.8), `${tempo(F.dauer * 0.25)} ${tempo(F.dauer * 0.8)}`);
  const L = [
      { key: 'lampe', art: 'lampe', d: 1 },
      { key: 'kerze fern', art: 'kerze', d: 6 },
      { key: 'kerze nah', art: 'kerze', d: 1 },
      { key: 'feuer', art: 'feuer', d: 2 },
    ],
    R = V.lichter(L, F, el);
  assert.deepEqual(
    R.map(r => r.key),
    ['feuer', 'kerze nah', 'kerze fern', 'lampe']
  );
  for (let i = 1; i < R.length; i++) assert.ok(R[i].s > R[i - 1].s);
  assert.ok(el(F.bei(R[0].s)) < 3.5 && el(F.bei(R.at(-1).s)) > -1.3, 'all by hand before the garden’s own lights');
  assert.ok(R.at(-1).s - R[0].s > 3, 'not all at once');
  // in the night: till the morning
  const m1 = V.ziel(23 * 60, el, 2.5, false);
  assert.ok(m1 > 24 * 60 && el(m1) > 2.4 && el(m1) < 2.6);
});

test('the eye: softly nearer, one breath, the way in ends where one lies', () => {
  let z = 1;
  for (let i = 0; i < 200; i++) z = V.naeher(z, 2.4, 1 / 60);
  assert.ok(Math.abs(z - 2.4) < 1e-3);
  assert.ok(Math.abs(V.winkel(70, 1) - 70) < 1e-9 && V.winkel(70, 2) < 40);
  let mn = 9,
    mx = -9;
  for (let t = 0; t < 5.4; t += 0.05) {
    mn = Math.min(mn, V.atmen(t));
    mx = Math.max(mx, V.atmen(t));
  }
  assert.ok(mn < -0.99 && mx > 0.99 && Math.abs(V.atmen(0) - V.atmen(5.4)) < 1e-9);
  const von = { p: [0, 2, 1.7], yaw: 350, pitch: -10 },
    nach = { p: [0, 0, 1], yaw: 80, pitch: 13 },
    a = V.hinein(von, [0, 0.6, 1.2], nach, 0),
    e = V.hinein(von, [0, 0.6, 1.2], nach, 1);
  assert.ok(Math.hypot(...a.p.map((v, i) => v - von.p[i])) < 1e-9 && a.yaw === 350);
  assert.ok(Math.hypot(...e.p.map((v, i) => v - nach.p[i])) < 1e-9 && Math.abs(e.pitch - 13) < 1e-6);
  // round the short way
  assert.ok(Math.abs((((e.yaw % 360) + 360) % 360) - 80) < 1e-6 && e.yaw > 350);
});

test('the small sounds: finite, no clicks at their ends, not too loud, no two the same', () => {
  for (const a of T.ARTEN) {
    const x = T.rechne(a, 0);
    let p = 0;
    for (const v of x) {
      assert.ok(Number.isFinite(v));
      p = Math.max(p, Math.abs(v));
    }
    assert.ok(p > 0.2 && p <= 0.51, a + ' ' + p);
    assert.ok(Math.abs(x[0]) < 1e-3 && Math.abs(x.at(-1)) < 1e-3, a);
    if (T.VIELE[a] > 1) assert.notDeepEqual(Array.from(T.rechne(a, 1).slice(500, 540)), Array.from(x.slice(500, 540)));
  }
  assert.equal(T.rechne('gibtsnicht'), null);
});

test('smoke and steam: many pale wisps, red only just over the flames, every one of them ends', () => {
  const zufall = (
      a => () =>
        (a = (a * 16807) % 2147483647) / 2147483647
    )(7),
    aus = [];
  for (const art of [0, 1, 2]) {
    let L = [],
      viel = 0,
      stau = 0;
    for (let i = 0; i < 60 * 18; i++) {
      stau += RAUCH.rate(art, 5) / 60;
      while (stau >= 1 && i < 60 * 9) {
        stau--;
        L.push(RAUCH.neu(art, 2, 3, 0.4, zufall));
      }
      L = L.filter(p => RAUCH.schritt(p, 1 / 60, i / 60));
      viel = Math.max(viel, L.length);
      for (const p of L) {
        const [r, g, b, o, w] = RAUCH.sicht(p, 0.09, aus);
        for (const v of [r, g, b, o, w, p.x, p.y, p.z]) assert.ok(Number.isFinite(v));
        assert.ok(o >= 0 && o < 0.32 && w > 0.05 && w < 1.7, `${o} ${w}`);
        // by night: above one's head (and always over a flue) it is grey, not orange
        if (art || p.z > 0.4 + 0.9) assert.ok(r < b * 1.6 && r < 0.12, `${r} ${b}`);
        assert.ok(Math.hypot(p.x - 2, p.y - 3) < 3.2, 'it stays a plume');
      }
    }
    assert.equal(L.length, 0, 'the last wisp is gone');
    assert.ok(viel > (art === 2 ? 12 : 40) && viel < 110, `${art}: ${viel} in the air at once`);
  }
  // its picture: clear all round every one of the four clouds, dense in the middle
  const n = 64,
    A = RAUCH.bild(n);
  for (let i = 0; i < n; i++) for (const k of [0, 31, 32, 63]) assert.ok(A[k * n + i] < 9 && A[i * n + k] < 9);
  for (const [x, y] of [
    [16, 16],
    [48, 16],
    [16, 48],
    [48, 48],
  ])
    assert.ok(A[y * n + x] > 90);
});
