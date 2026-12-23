// natur-insekten: dragonflies, flies, midges, moths, glow-worms, grasshoppers (tiere/insekten_rein.js) and the crickets (tiere/insekten_sang_rein.js).
// Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { INSREIN } from '../../src/tiere/insekten_rein.js';
import { INSSANGREIN } from '../../src/tiere/insekten_sang_rein.js';

const { ARTEN, aktiv, neu, schritt, schwarm, schwarmSchritt, strasse, strasseSchritt, strasseOrt } = INSREIN,
  { SAENGER, singt, plaetze, stille, welle, laut } = INSSANGREIN;
const L = (doy, o = {}) => ({ doy, el: 50, T: 20, regen: 0, wind: 1, wolken: 0, min: 720, ...o });
function zufall(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// a brook along x = 0, stalks on its bank, a heap that smells, a lamp on a wall
function welt(seed, o = {}) {
  const R = zufall(seed),
    halme = Array.from({ length: 12 }, (_, i) => ({
      x: 0.6 + R() * 0.5,
      y: i * 0.7 - 4,
      z: 0.5 + R() * 0.3,
      n: [0, 0, 1],
      w: -0.6,
    })),
    dung = Array.from({ length: 5 }, () => ({ x: 3 + R(), y: 2 + R(), z: 0.5, n: [0, 0, 1], r: 0.12, g: 1 })),
    lampe = { key: 'l', x: 2, y: -2, z: 1.9, hell: 2 },
    frei = L0 => {
      const f = L0.filter(p => !p.frei);
      return f[Math.floor(R() * f.length)] || null;
    };
  return Object.assign(
    {
      R,
      halme,
      lampe0: lampe,
      boden: () => 0,
      beob: [3, -4, 1.6],
      blick: [0, 1, 0],
      v: 0,
      wind: [0.2, 0.1],
      sonne: [0.3, -0.6, 0.74],
      weg: [-0.7, 0.7, 0],
      stoert: () => false,
      wasser: () => ({ x: (R() - 0.5) * 0.8, y: (R() - 0.5) * 12, z: -0.6 }),
      halm: () => frei(halme),
      dung: () => frei(dung),
      wahl: () => frei(halme),
      lampe: () => lampe,
      rast: () => ({ x: 2, y: -1.4, z: 1.6, n: [0, -1, 0] }),
    },
    o
  );
}

test('the evening ones at their hours, the water ones in the sun; nobody of them in the rain or the cold', () => {
  const nacht = { el: -14, T: 15, min: 1380 };
  assert.ok(aktiv('leucht', L(176, nacht)) > 0.9, 'glow-worms round midsummer night');
  assert.equal(aktiv('leucht', L(176, { el: 5, T: 18 })), 0, 'not before dark');
  assert.equal(aktiv('leucht', L(240, nacht)), 0, 'not in August');
  assert.equal(aktiv('leucht', L(176, { ...nacht, T: 9 })), 0, 'not in a cold night');
  assert.ok(aktiv('motte', L(200, nacht)) > 0.9 && aktiv('motte', L(200)) === 0);
  assert.ok(aktiv('stechmuecke', L(200, { el: -5, T: 19 })) > 0.9 && aktiv('stechmuecke', L(200)) === 0);
  assert.ok(aktiv('zuckmuecke', L(150, { el: 1, T: 16, wind: 0.6 })) > 0.9);
  assert.equal(aktiv('zuckmuecke', L(150, { el: 1, T: 16, wind: 4 })), 0, 'no dance in the wind');
  for (const id of ['mosaik', 'pracht', 'azur']) {
    const d = id === 'mosaik' ? 220 : 170;
    assert.ok(aktiv(id, L(d, { T: 22 })) > 0.9, id);
    assert.equal(aktiv(id, L(d, { T: 22, regen: 1 })), 0, id + ' in the rain');
    assert.equal(aktiv(id, L(d, { T: 11 })), 0, id + ' in the cold');
  }
});

test('each flies its way: finite, above the ground, no faster than it can', () => {
  for (const id of [
    'mosaik',
    'pracht',
    'azur',
    'fliege',
    'motte',
    'leucht',
    'heuschrecke',
    'stechmuecke',
    'marienkaefer',
  ])
    for (const seed of [2, 7]) {
      const W = welt(seed),
        a = neu(id, 1.5, 0.5, 1, W.R),
        A = ARTEN[id];
      let vm = 0;
      for (let i = 0; i < 60 * 50 && !a.weg; i++) {
        schritt(a, 1 / 60, W);
        const v = Math.hypot(a.vx, a.vy, a.vz);
        assert.ok([a.x, a.y, a.z, v, ...a.f, ...a.u, a.fl].every(Number.isFinite), id + ' finite');
        assert.ok(a.z > -0.7, id + ' above the ground and the water: ' + a.z);
        assert.ok(
          Math.abs(Math.hypot(...a.f) - 1) < 1e-6 &&
            Math.abs(a.f[0] * a.u[0] + a.f[1] * a.u[1] + a.f[2] * a.u[2]) < 1e-6,
          id
        );
        vm = Math.max(vm, v);
      }
      assert.ok(vm < A.v * 2.2 + 1.6, id + ' speed ' + vm);
    }
});

test('a damselfly comes back to its stalk; a fly runs about where it smells', () => {
  for (const id of ['pracht', 'azur', 'fliege']) {
    const W = welt(4),
      a = neu(id, 1, 0, 0.8, W.R);
    let sitzt = 0,
      weit = 0;
    for (let i = 0; i < 60 * 60 && !a.weg; i++) {
      schritt(a, 1 / 60, W);
      if (a.st !== 'sitz') continue;
      sitzt++;
      weit = Math.max(weit, Math.hypot(a.x - a.site.x, a.y - a.site.y, a.z - a.site.z));
    }
    assert.ok(sitzt > 200, id + ' sits ' + sitzt);
    assert.ok(weit < 0.16, id + ' at its place: ' + weit.toFixed(3));
  }
});

test('a moth goes round and round the lamp and sits down beside it, on the wall and not in the air', () => {
  let runden = 0,
    ruht = 0,
    male = 0;
  for (const seed of [1, 5, 9, 12, 21, 34]) {
    const W = welt(seed),
      a = neu('motte', 3.5, -3, 1.5, W.R),
      l = W.lampe0;
    let w0 = null,
      summe = 0,
      seit = 0;
    for (let i = 0; i < 60 * 60 && !a.weg; i++) {
      schritt(a, 1 / 60, W);
      if (a.st === 'kreist') {
        assert.ok(Math.hypot(a.x - l.x, a.y - l.y, a.z - l.z) < 4.5, 'stays with the lamp');
        const w = Math.atan2(a.y - l.y, a.x - l.x);
        if (w0 !== null) summe += Math.abs(Math.atan2(Math.sin(w - w0), Math.cos(w - w0)));
        w0 = w;
      } else w0 = null;
      if (a.st === 'ruht') {
        ruht++;
        if (!seit++) male++;
        assert.ok(Math.hypot(a.x - a.rast.x, a.y - a.rast.y, a.z - a.rast.z) < 0.02, 'rests on something');
        // (at every rest: it has half a second to turn round)
        assert.ok(a.u[1] < -0.9 || seit < 30, 'its back to the wall ' + a.u.map(v => v.toFixed(2)) + ' after ' + seit);
      } else seit = 0;
    }
    runden += summe / 6.283;
  }
  assert.ok(runden > 12, 'rounds: ' + runden.toFixed(1));
  assert.ok(ruht > 60 && male > 2, 'rests: ' + ruht + ' frames, ' + male + ' times');
});

test('a candle on a table: beside and above it, not through the table', () => {
  let da = 0,
    drunter = 0;
  for (const seed of [3, 8, 13]) {
    const k = { key: 'kerze', x: 2, y: -2, z: 0.86, hell: 0.8, tief: 1 },
      W = welt(seed, { lampe: () => k, rast: () => null }),
      a = neu('motte', 3, -3, 1.4, W.R);
    for (let i = 0; i < 60 * 40 && !a.weg; i++) {
      schritt(a, 1 / 60, W);
      if (a.st !== 'kreist' || Math.hypot(a.x - k.x, a.y - k.y) > 0.6) continue;
      da++;
      if (a.z < 0.72) drunter++;
    }
  }
  assert.ok(da > 300, 'it is there: ' + da);
  assert.ok(drunter < da * 0.03, 'below the table top: ' + drunter + ' of ' + da);
});

test('glow-worms: the light comes and goes softly, never a flash; the females stay in the grass', () => {
  const W = welt(3);
  for (let n = 0; n < 6; n++) {
    const a = neu('leucht', 0, 0, 0.6, W.R);
    a.muster = n < 2 ? 0.1 : 0.7;
    let alt = null,
      sprung = 0,
      an = 0,
      aus = 0;
    for (let i = 0; i < 60 * 60; i++) {
      schritt(a, 1 / 60, W);
      if (alt !== null) sprung = Math.max(sprung, Math.abs(a.glut - alt));
      alt = a.glut;
      if (a.glut > 0.4) an++;
      if (a.glut < 0.1) aus++;
    }
    assert.ok(sprung < 0.08, 'soft: ' + sprung);
    assert.ok(an > 400 && aus > 20, 'on ' + an + ', off ' + aus);
    if (n < 2) assert.ok(a.z < 0.2, 'a female sits low');
  }
});

test('a grasshopper leaps away from who comes near and lands in the grass again', () => {
  const W = welt(6);
  W.beob = [0, 0, 1.6];
  let nah = false;
  W.stoert = (a, r) => nah && Math.hypot(a.x - W.beob[0], a.y - W.beob[1]) < r;
  const a = neu('heuschrecke', 0.5, 0.2, 0, W.R);
  for (let i = 0; i < 60; i++) schritt(a, 1 / 60, W);
  assert.equal(a.st, 'sitz');
  const d0 = Math.hypot(a.x, a.y);
  nah = true;
  let hoch = 0;
  for (let i = 0; i < 90; i++) {
    schritt(a, 1 / 60, W);
    hoch = Math.max(hoch, a.z);
    if (i > 20) nah = false;
  }
  assert.ok(Math.hypot(a.x, a.y) > d0 + 0.3, 'it is further away');
  assert.ok(hoch > 0.18 && hoch < 0.8, 'a flat bow: ' + hoch.toFixed(2));
  assert.ok(a.z < 0.3 && a.st !== 'sprung', 'and sits again');
});

test('midges dance as a column, and close again behind whoever walked through', () => {
  const R = zufall(8),
    S = schwarm(70, R);
  for (let i = 0; i < 600; i++) schwarmSchritt(S, 1 / 60, R, null);
  const breit = () => S.x.reduce((a, x, i) => a + Math.hypot(x, S.y[i]), 0) / S.n,
    b0 = breit();
  assert.ok(b0 < 0.6 && S.z.every(z => z > -0.4 && z < 2.6), 'a column ' + b0.toFixed(2));
  for (let i = 0; i < 60; i++) schwarmSchritt(S, 1 / 60, R, [0, 0]);
  assert.ok(breit() > b0 * 1.15, 'scattered');
  for (let i = 0; i < 300; i++) schwarmSchritt(S, 1 / 60, R, null);
  assert.ok(breit() < b0 * 1.35, 'and together again');
});

test('ants keep to their road', () => {
  const R = zufall(2),
    P = Array.from({ length: 15 }, (_, i) => [i * 0.18, Math.sin(i) * 0.03]),
    S = strasse(P, 20, R);
  for (let i = 0; i < 60 * 60; i++) strasseSchritt(S, 1 / 60, R);
  for (const a of S.A) {
    const [x, y, h] = strasseOrt(S, a);
    assert.ok(x > -0.05 && x < 2.6 && Math.abs(y) < 0.08 && Number.isFinite(h));
  }
});

test('the singers: each in its season and at its hours', () => {
  const abend = (d, h, T) => L(d, { min: h * 60, el: -8, T });
  assert.ok(singt('grille', abend(170, 22.5, 16)) > 0.9 && singt('grille', abend(225, 22.5, 16)) === 0);
  assert.ok(singt('heupferd', abend(220, 23, 17)) > 0.9 && singt('heupferd', abend(170, 23, 17)) === 0);
  assert.ok(singt('strauch', abend(285, 21, 10)) > 0.8, 'the dark bush-cricket still in cool October');
  assert.ok(singt('huepfer', L(220, { min: 780, T: 24 })) > 0.9 && singt('huepfer', abend(220, 23, 17)) === 0);
  // after midnight: the hours run on
  assert.ok(singt('heupferd', abend(220, 0.3, 17)) > 0.9 && singt('heupferd', abend(220, 4, 12)) === 0);
  for (const id of Object.keys(SAENGER)) {
    assert.equal(singt(id, L(15, { min: 1300, T: 0 })), 0, id + ' in January');
    assert.equal(singt(id, L(210, { min: 1320, regen: 1 })), 0, id + ' in the rain');
  }
});

test('the same cricket in the same place, wherever one stands; only where the ground suits', () => {
  const wo = (id, x) => (x > 0 ? 1 : 0),
    a = plaetze(0, 0, wo),
    b = plaetze(4, 3, wo);
  assert.ok(a.length > 12 && a.every(s => s.x > 0));
  let gleich = 0;
  for (const s of a) {
    const t = b.find(q => q.key === s.key);
    if (t) {
      gleich++;
      assert.ok(Math.hypot(t.x - s.x, t.y - s.y) < 1e-9);
    }
  }
  assert.ok(gleich > a.length * 0.6);
});

test('whoever walks up silences it at once; who stands still hears it again within half a minute, softly first', () => {
  const R = zufall(4),
    s = { id: 'grille', ruhe: 0, an: 1 };
  assert.ok(stille(s, 9, 1.4, 0.05, R) > 0.9, 'far: it sings');
  assert.equal(stille(s, 4.5, 1.4, 0.05, R), 0, 'near and walking: silent at once');
  for (let i = 0; i < 40; i++) assert.equal(stille(s, 3, 1.4, 0.05, R), 0);
  let t = 0,
    v = 0;
  while (!(v = stille(s, 3, 0, 0.05, R)) && t < 60) t += 0.05;
  assert.ok(t > 6 && t < 26, 'silent for ' + t.toFixed(1) + ' s');
  assert.ok(v < 0.5, 'it begins softly');
  for (let i = 0; i < 200; i++) v = stille(s, 3, 0, 0.05, R);
  assert.ok(v > 0.95, 'and sings again');
});

test('what they sound like: a cricket nearly a pure tone, the bush-cricket a high whirr; loops without a click; never loud', () => {
  const gz = (d, sr, f) => {
      const c = 2 * Math.cos((2 * Math.PI * f) / sr);
      let a = 0,
        b = 0;
      for (const x of d) {
        const q = x + c * a - b;
        b = a;
        a = q;
      }
      return Math.sqrt(Math.max(0, a * a + b * b - c * a * b)) / d.length;
    },
    fest = (d, sr, f0, f1) => {
      let m = 0;
      for (let f = f0; f <= f1; f += (f1 - f0) / 24) m += gz(d, sr, f) ** 2;
      return m;
    };
  const g = welle('grille', 24000, zufall(1)),
    h = welle('heupferd', 24000, zufall(1));
  assert.ok(fest(g, 24000, 4300, 4900) > 30 * fest(g, 24000, 6000, 9000), 'a tone');
  assert.ok(fest(h, 24000, 7000, 10000) > 8 * fest(h, 24000, 800, 3000), 'high');
  for (const [k, d] of Object.entries({
    g,
    h,
    z: welle('strauch1', 24000, zufall(2)),
    v: welle('huepfer2', 24000, zufall(2)),
  })) {
    assert.ok(d.length > 2000 && d.every(Number.isFinite), k);
    assert.ok(Math.abs(d[0]) < 0.02 && Math.abs(d[d.length - 1]) < 0.02, k + ' begins and ends in silence');
    assert.ok(d.reduce((m, x) => Math.max(m, Math.abs(x)), 0) <= 0.96, k);
  }
  for (const id of Object.keys(SAENGER)) {
    assert.ok(laut(id, 1) < 0.06 && laut(id, 3) > laut(id, 9) && laut(id, SAENGER[id].weit + 1) === 0, id);
  }
});

test('the singers have their page in the book', () => {
  for (const [id, A] of Object.entries(SAENGER))
    if (A.text)
      for (const k of ['name', 'latin', 'text', 'wo', 'wann'])
        assert.ok(A[k].length > 3 && A[k].length < 150, id + '.' + k);
});

test('what is drawn, cut out in slices and asked by rays: the near face, never the back of one, the wall and not the room behind it', () => {
  // a box as three has it: 24 corners, 12 triangles, outward
  const kiste = (w, h, t) => {
      const P = [],
        X = [];
      for (const [u, v, n, s] of [
        [1, 2, 0, 1],
        [2, 1, 0, -1],
        [2, 0, 1, 1],
        [0, 2, 1, -1],
        [0, 1, 2, 1],
        [1, 0, 2, -1],
      ]) {
        const g = [w / 2, h / 2, t / 2],
          b = P.length / 3;
        for (const [i, j] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const p = [0, 0, 0];
          p[u] = i * g[u];
          p[v] = j * g[v];
          p[n] = s * g[n];
          P.push(...p);
        }
        X.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
      return {
        P: { count: P.length / 3, getX: i => P[i * 3], getY: i => P[i * 3 + 1], getZ: i => P[i * 3 + 2] },
        X: { count: X.length, getX: i => X[i] },
      };
    },
    // three's axes: x, up, −y; k: mirrored along x
    netz = (w, h, t, [x, y, z], k = 1, r = 9) => ({
      ...kiste(w, h, t),
      m: [k, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, z, -y, 1],
      c: [-x * k, -z, y],
      r,
      von: 0,
      bis: 36,
      beide: 0,
    });
  const S0 = INSREIN.schnitt([netz(1, 1, 1, [0, 0, 0])]);
  assert.equal(S0.weiter(50), true);
  assert.equal(S0.zahl(), 12);
  for (const [d, n] of [
    [
      [1, 0, 0],
      [-1, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, -1, 0],
    ],
    [
      [0, 0, -1],
      [0, 0, 1],
    ],
  ]) {
    const h = S0.strahl(-2 * d[0] + 0.1, -2 * d[1] + 0.1, -2 * d[2] + 0.1, ...d, 5);
    assert.ok(h && Math.abs(h.d - 1.5 + (d[0] + d[1] + d[2]) * 0.1) < 1e-6, JSON.stringify(h));
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(h.n[i] - n[i]) < 1e-6, d + ' → ' + h.n);
  }
  // from inside: only backs
  assert.equal(S0.strahl(0, 0, 0, 1, 0, 0, 5), null, 'the back of a face is not there');
  // a mirrored one shows its outside just the same; the nearer of two wins; nothing nearer than ab
  const S1 = INSREIN.schnitt([netz(1, 1, 1, [3, 0, 0], -1), netz(0.1, 1, 1, [2, 0, 0])]);
  while (!S1.weiter(50));
  const h = S1.strahl(0, 0, 0.1, 1, 0, 0, 5);
  assert.ok(Math.abs(h.x - 1.95) < 1e-6 && h.n[0] < -0.99);
  const w = S1.strahl(0, 0, 0.1, 1, 0, 0, 5, 2);
  assert.ok(Math.abs(w.x - 2.5) < 1e-6 && w.n[0] < -0.99, JSON.stringify(w));
  assert.equal(S1.strahl(0, 0, 0.1, 1, 0, 0, 1.5), null, 'no further than asked');
  // only what is near is cut out, and a large mesh takes several turns
  assert.equal(INSREIN.schnitt([netz(1, 1, 1, [30, 0, 0], 1, 1)]).weiter(50), true);
  let uhr = 0,
    male = 0;
  const viel = Array.from({ length: 40 }, () => ({ ...netz(1, 1, 1, [0, 0, 0]) })),
    S2 = INSREIN.schnitt(viel, () => (uhr += 0.3));
  while (!S2.weiter(1)) male++;
  assert.ok(male >= 5, 'turns: ' + male);
  assert.equal(S2.zahl(), 480, 'and none is lost or counted twice');
  assert.ok(S2.ganz());
});

test('two whites meet: they whirl round each other, climb, and part again; one of them gone, the other flies on', () => {
  for (const seed of [2, 6, 11]) {
    let L = [];
    const W = welt(seed, { paar: a => L.find(b => b !== a && b.st === 'flug') || null }),
      a = neu('weissling', 0, 0, 0.8, W.R),
      b = neu('weissling', 1.8, 0.6, 1, W.R);
    L = [a, b];
    let eng = 0,
      runden = 0,
      w0 = null,
      tief = null,
      hoch = -9,
      v = 0,
      los = false,
      allein = 0,
      vorbei = 0;
    for (let i = 0; i < 60 * 40 && !vorbei; i++) {
      for (const q of L) schritt(q, 1 / 60, W);
      for (const q of L) assert.ok(Number.isFinite(q.x + q.y + q.z + q.fl), 'finite');
      if (a.st === 'wirbel') {
        // (the one hears of the end a frame after the other)
        if (b.st !== 'wirbel') allein++;
        los = true;
        if (tief === null) tief = a.z;
        hoch = Math.max(hoch, a.z);
        v = Math.max(v, Math.hypot(a.vx, a.vy, a.vz));
        const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        if (d < 0.36) eng++;
        const w = Math.atan2(a.y - b.y, a.x - b.x);
        if (w0 !== null) runden += Math.abs(Math.atan2(Math.sin(w - w0), Math.cos(w - w0))) / 6.283;
        w0 = w;
      } else if (los) vorbei = i;
    }
    assert.ok(allein < 2, 'both of them: ' + allein);
    assert.ok(eng > 60, 'close together for a while: ' + eng);
    assert.ok(runden > 3, 'rounds: ' + runden.toFixed(1));
    assert.ok(hoch - tief > 0.7, 'they climb: ' + (hoch - tief).toFixed(2));
    assert.ok(v < 3.2, 'no faster than they can: ' + v.toFixed(2));
    assert.ok(vorbei && a.st !== 'wirbel' && b.st !== 'wirbel' && !a.tanz && !b.tanz, 'and part');
  }
  // one is taken away in the middle of it
  const W = welt(3),
    a = neu('weissling', 0, 0, 0.8, W.R),
    b = neu('weissling', 0.6, 0, 1, W.R);
  a.st = b.st = 'flug';
  a.t = b.t = 9;
  a.imp =
    b.imp =
    a.jz =
    b.jz =
    a.js =
    b.js =
    a.jh =
    b.jh =
    a.umweg =
    b.umweg =
    a.uw =
    b.uw =
    a.hoch =
    b.hoch =
    a.pt =
      0;
  a.sx = a.sy = a.sz = b.sx = b.sy = b.sz = 0;
  W.paar = () => b;
  schritt(a, 1 / 60, W);
  assert.equal(a.st, 'wirbel');
  INSREIN.frei(b);
  schritt(a, 1 / 60, W);
  assert.notEqual(a.st, 'wirbel', 'the other one is gone');
});

test('the panes that shine: middle, size and outward side; light on the ground, a shut pane and a turned house', () => {
  // quads as garden/details_haus1_licht.js makes them, corners low left, low right, high right, high left as seen from outside (three's axes)
  const netz = Q => {
      const p = [],
        ix = [];
      for (const E of Q) {
        const i = p.length / 3;
        for (const [x, y, z] of E) p.push(x, z, -y);
        ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
      }
      return [
        { count: p.length / 3, getX: i => p[i * 3], getY: i => p[i * 3 + 1], getZ: i => p[i * 3 + 2] },
        { count: ix.length, getX: i => ix[i] },
      ];
    },
    eins = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    // the south wall of a house at y = −2, its window from x 1 to 2, z 1 to 2, seen from the south: left is the west
    sued = [
      [1, -2, 1],
      [2, -2, 1],
      [2, -2, 2],
      [1, -2, 2],
    ],
    boden = [
      [1, -5, 0.14],
      [2, -5, 0.14],
      [2, -2, 0.14],
      [1, -2, 0.14],
    ],
    zu = sued.map(([, y, z]) => [1.5, y, z]);
  const [P, X] = netz([boden, sued, zu]),
    L = INSREIN.scheiben(P, X, eins);
  assert.equal(L.length, 1, 'only the pane');
  const q = L[0];
  assert.ok(Math.hypot(q.x - 1.5, q.y + 2, q.z - 1.5) < 1e-9, JSON.stringify(q));
  assert.ok(
    Math.abs(q.n[1] + 1) < 1e-9 && Math.abs(q.b - 1) < 1e-9 && Math.abs(q.h - 1) < 1e-9,
    'towards the garden: ' + q.n
  );
  // without an index (details_haus2.js), the house turned by a quarter and moved: south becomes east
  const E = [0, 1, 2, 0, 2, 3].map(i => sued[i]),
    ohne = { count: 6, getX: i => E[i][0], getY: i => E[i][2], getZ: i => -E[i][1] },
    // three's turn about its upright axis by +90°: x → −z, z → x; then 10 to the east
    m = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 10, 0, 0, 1],
    [w] = INSREIN.scheiben(ohne, null, m);
  assert.ok(Math.hypot(w.x - 12, w.y - 1.5, w.z - 1.5) < 1e-9, JSON.stringify(w));
  assert.ok(Math.abs(w.n[0] - 1) < 1e-9, 'its side turns with it: ' + w.n);
});

test('the tips of a tuft: what of its picture is to be seen, not the corners of its strips', () => {
  // on the picture (v = 0 above, as in the models) one blade, a tenth wide, from the foot up to seven tenths, and one leaning to the side, up to half. Each
  // on a strip of its own, as the tufts of the garden are made; the strips are larger than what is to be seen of them
  const n = 100,
    A = new Uint8Array(n * n),
    hoch = (i, j) => (i >= 45 && i < 55 && j >= 30) || (j >= 50 && Math.abs(i - 55 - (100 - j) * 0.7) < 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) A[j * n + i] = hoch(i, j) ? 255 : 0;
  const ecken = [],
    bild = [],
    ix = [];
  for (const [x0, x1, y1, z] of [
    [0, 0.56, 1, 0],
    [0.56, 1, 0.55, 0.4],
  ]) {
    const e = ecken.length;
    ecken.push([x0, 0, z], [x1, 0, z], [x1, y1, z], [x0, y1, z]);
    bild.push([x0, 1], [x1, 1], [x1, 1 - y1], [x0, 1 - y1]);
    ix.push(e, e + 1, e + 2, e, e + 2, e + 3);
  }
  const at = Q => ({ count: Q.length, getX: i => Q[i][0], getY: i => Q[i][1], getZ: i => Q[i][2] }),
    X = { count: ix.length, getX: i => ix[i] },
    L = INSREIN.spitzen(at(ecken), at(bild), X, { n, A }, 6);
  assert.ok(L.some(p => p[2] === 0) && L.some(p => p[2] === 0.4), 'both blades: ' + JSON.stringify(L));
  for (const p of L) {
    assert.ok(hoch(Math.min(99, Math.floor(p[0] * n)), Math.min(99, Math.floor((1 - p[1]) * n))), 'on a blade: ' + p);
    assert.ok(p[2] === 0 || p[2] === 0.4, 'on a strip: ' + p);
  }
  assert.ok(
    Math.abs(L[0][1] - 0.7) < 0.03 && Math.abs(L[0][0] - 0.5) < 0.06,
    'the tip of the tallest blade first: ' + L[0]
  );
  // without an index, and a strip on which nothing is drawn
  const E = ix.map(i => ecken[i]),
    B = ix.map(i => bild[i]);
  assert.deepEqual(INSREIN.spitzen(at(E), at(B), null, { n, A }, 6), L);
  assert.deepEqual(INSREIN.spitzen(at(E), at(B), null, { n, A: new Uint8Array(n * n) }, 6), []);
});

test('who visits somebody at rest stays, though nothing blooms there; not in the rain, and not once it is over', () => {
  const tag = L(200, { T: 24, wind: 0.5 }),
    a = { id: 'weissling', besuch: true, site: { art: 'besuch' } };
  assert.ok(INSREIN.gast(a, tag), 'on its way or sitting there');
  assert.ok(!INSREIN.gast(a, L(200, { T: 24, regen: 1 })), 'it rains');
  assert.ok(!INSREIN.gast(a, L(200, { T: 14, el: -12, min: 1380 })), 'night has come');
  assert.ok(!INSREIN.gast({ ...a, site: { art: 'klee' } }, tag), 'it has flown on to a flower');
  assert.ok(!INSREIN.gast({ ...a, site: null }, tag), 'it has left');
  assert.ok(!INSREIN.gast({ id: 'weissling', site: { art: 'besuch' } }, tag), 'no visitor');
});
