// natur-erleben (Falko, 23.12.2026: „… für ein absolut großartiges Erlebnis aus allen erdenklichen Perspektiven“): the walk in which a garden shows itself
// (gg/gg_rundgang_rein.js), worked out for each of the ten finished gardens at its real place and for the garden of today – no camera inside a house, a crown or
// outside the plot, the hours in the order of the day, an even pace, from the gate to the night.   node --test viz3/test/unit/natur_erleben.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GBFORM as F } from '../../src/gbau/gb_form.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBIDEEN as G } from '../../src/gbau/gb_ideen.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import { GGAR } from '../../src/gg/gg_ansicht_rein.js';
import { GGRUNDREIN as R } from '../../src/gg/gg_rundgang_rein.js';
import '../../src/gbau/gb_innen.js';
G.dinge = GGDATEN;
const lies = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')),
  SITE = lies('./fixtures/garten_site_echt.json'),
  PF = '../../extra/pflanzen/dist/gartenplaner/',
  DB = GPMODEL.index({
    pflanzen: lies(PF + 'pflanzen.json'),
    regeln: lies(PF + 'regeln.json'),
    gilden: lies(PF + 'gilden.json'),
  }),
  weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  mitte = P => P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]);
// the garden as gg/gg_rundgang.js reads it from the page, here from the draft alone
function welt(items, pflanzen) {
  const W = {
    rand: SITE.boundary,
    tor: SITE.paths[0][0],
    weg: SITE.paths[0],
    koerper: SITE.buildings.map((b, i) => ({ poly: b.foot, z0: -1, z1: b.h, id: 'h' + i })),
    kronen: SITE.trees.map(t => ({ x: t[0], y: t[1], z: t[3] * 0.65, rh: t[2], rv: t[3] * 0.32 })),
    staemme: SITE.trees.map(t => [t[0], t[1], Math.min(0.5, Math.max(0.18, t[2] * 0.085))]),
    dinge: SITE.buildings.map((b, i) => {
      const c = mitte(b.foot);
      return {
        id: 'h' + i,
        x: c[0],
        y: c[1],
        r: 2.5,
        h: b.h,
        art: 'haus',
        name: b.name || b.key,
        front: null,
        heute: true,
      };
    }),
    pflanzen: [],
    gruen: [],
    nass: () => false,
    boden: () => 0,
    sonne: { morgen: 95, mittag: 170, nachmittag: 225, abend: 275 },
  };
  const wege = [];
  items.forEach((it, i) => {
    const B = GBBAU.build ? GBBAU.build(it.typ, it.o) : GBBAU.bau(it.typ, it.o),
      Y = GBKAT.typ(it.typ) || {},
      d = it.o && it.o.moebel && it.o.moebel[0] && it.o.moebel[0].d,
      dd = d && GGDATEN.byId.get(d),
      f = it.o && it.o.f,
      art = R.art({
        typ: it.typ,
        gruppe: Y.gruppe,
        zu: !!B.facts.geschlossen,
        d,
        nutzen: ((dd && dd.nutzen) || []).map(n => n.art),
      }),
      h = Math.max(0.3, B.facts.first || (dd && dd.mass && dd.mass[1]) || 1);
    if (art === 'weg') {
      if (f) wege.push({ L: F.welt(it, F.kurve(f.p, false, 0.5)), b: f.b || 1 });
      return;
    }
    if (!art) return;
    const U = f ? F.welt(it, F.umriss(f)) : null,
      ecken = U || GBREGELN.corners(it, GBREGELN.wallRect(B)),
      c = U ? F.mitte(U) : [it.x, it.y];
    if (art === 'haus' || (art === 'blick' && h > 1.3)) W.koerper.push({ poly: ecken, z0: -1, z1: h, id: i });
    if (art === 'blick') return;
    if (art === 'beet' || art === 'wiese')
      W.gruen.push({ poly: ecken, z0: -1, z1: art === 'beet' ? 0.95 : 0.5, id: i });
    W.dinge.push({
      id: i,
      x: c[0],
      y: c[1],
      r: Math.max(0.3, Math.max(...ecken.map(p => weit(p, c))) * 0.8),
      h,
      art,
      name: (dd && dd.name) || Y.name || it.typ,
      front: f ? null : GBREGELN.frontDeg(it),
    });
  });
  for (const p of pflanzen) {
    const q = DB.byId.get(p.id);
    if (!q) continue;
    const s = GPMODEL.sizeAt(q, 10, 1);
    W.pflanzen.push({
      x: p.x,
      y: p.y,
      h: s.h,
      w: s.w,
      bunt: /stauden|kraut|zwiebel|blume/i.test(String(q.schicht || '')),
    });
    if (s.h > 2.2) W.kronen.push({ x: p.x, y: p.y, z: s.h * 0.65, rh: s.w / 2, rv: s.h * 0.32 });
    else if (s.h > 0.9) W.kronen.push({ x: p.x, y: p.y, z: s.h * 0.5, rh: s.w / 2, rv: s.h * 0.48 });
  }
  let best = null;
  for (const w of wege)
    for (const L of [w.L, w.L.slice().reverse()]) {
      const d = weit(L[0], W.tor),
        l = R.linie(L).lang,
        s = w.b * 10 + Math.min(l, 40) - d;
      if (d < 6 && l > 6 && (!best || s > best.s)) best = { L, s };
    }
  if (best) W.weg = [W.tor, ...best.L];
  return W;
}
let hohe = 0;
const AUF = 5 * 60 + 12,
  UNTER = 21 * 60 + 5;
function pruefe(name, W) {
  const L = R.film(W, { auf: AUF, unter: UNTER }),
    arten = L.map(q => q.art),
    lang = L.reduce((s, q) => s + q.t, 0);
  assert.equal(arten[0], 'tor', name);
  assert.equal(arten[arten.length - 1], 'nacht', name);
  assert.ok(L[L.length - 1].ende, name);
  assert.ok(arten.includes('oben') && arten.includes('licht') && arten.includes('gold'), name + ': ' + arten);
  assert.ok(lang > 40 && lang < 75, `${name}: ${lang} s`);
  // and a year at one place: from April to the snow, the camera never jumps from one month to the next
  const J = R.jahr(W, () => ({ auf: AUF, unter: UNTER }));
  assert.equal(J.length, 8, name);
  assert.ok(J[0].tag[0] === 4 && J[7].wetter === 'verschneit' && J[7].ende, name);
  // … and no bed between: its grasses stand as tall as a man from August on
  const hoch = Object.assign({}, W, {
      gruen: W.gruen.map(k => (k.z1 > 0.9 ? Object.assign({}, k, { z1: 1.9 }) : k)),
    }),
    frei = R.sicht(J[4].kam(0).p, J[4].gruppe, hoch);
  assert.ok(frei > 0.6, `${name}: a bed before the year's place (${frei.toFixed(2)})`);
  J.forEach((q, i) => {
    const a = q.kam(0),
      b = q.kam(1);
    if (i) assert.ok(weit(J[i - 1].kam(1).p, a.p) < 1e-6, `${name}: jumps to ${q.name}`);
    for (const c of [a, b]) {
      for (const k of W.koerper)
        assert.ok(!(c.p[2] < k.z1 && GGAR.inPoly(c.p[0], c.p[1], k.poly)), `${name}/${q.name}`);
      assert.ok(GGAR.inPoly(c.p[0], c.p[1], W.rand), `${name}/${q.name}: over the fence`);
    }
    assert.ok(q.min > AUF && (q.ende ? q.min > UNTER : q.min < UNTER), `${name}/${q.name}: by day, the last at dusk`);
  });
  // the evening's place is to be seen: most lines to it are free, also of the beds in front of it
  const abend = L.find(q => q.art === 'licht');
  if (abend && abend.gruppe) {
    const v = R.sicht(abend.kam(0.5).p, abend.gruppe, W);
    assert.ok(v > 0.6, `${name}: the evening's place is hidden (${v.toFixed(2)})`);
  }
  // no trunk, bush or wall right beside one takes up the picture (up to two thirds of it before 23.12.2026, 09:30)
  for (const q of L)
    if (q.gruppe) {
      const c = q.kam(0.5),
        v = R.voll(
          c.p,
          1.6,
          R.kompass(c.p, c.b),
          weit(c.p, [q.gruppe.x, q.gruppe.y]),
          W,
          new Set(q.gruppe.dinge.map(d => d.id))
        );
      assert.ok(v < 0.4, `${name}/${q.art}: ${(v * 100).toFixed(0)} % of the picture is something near`);
    }
  // something tall, a tree house, is seen as a whole: from far enough, and one looks up at it (before 26.12.2026 one stood under its stairs)
  for (const q of L)
    if (q.gruppe && q.gruppe.h > 4) {
      const c = q.kam(0.5),
        d = weit(c.p, [q.gruppe.x, q.gruppe.y]);
      hohe++;
      assert.ok(d > q.gruppe.h * 1.15, `${name}/${q.art}: ${d.toFixed(1)} m from something ${q.gruppe.h} m high`);
      assert.ok(c.b[2] > q.gruppe.h * 0.3, `${name}/${q.art}: one looks at its feet (${c.b[2].toFixed(1)} m)`);
    }
  // the day goes on, never back
  L.reduce((a, q) => (assert.ok(q.min > a, `${name}: ${q.art} at ${q.min}`), q.min), -1);
  for (const q of L) {
    let v = null,
      weg = 0;
    for (let i = 0; i <= 40; i++) {
      const c = q.kam(i / 40),
        z = c.p[2];
      assert.ok([...c.p, ...c.b, c.fov].every(Number.isFinite), `${name}/${q.art}: a number is missing`);
      // never in a house, never in a crown, on foot never outside
      for (const b of W.koerper)
        assert.ok(!(z < b.z1 && GGAR.inPoly(c.p[0], c.p[1], b.poly)), `${name}/${q.art} at ${i}: inside ${b.id}`);
      for (const k of W.kronen)
        assert.ok(
          Math.hypot((c.p[0] - k.x) / k.rh, (c.p[1] - k.y) / k.rh, (z - k.z) / k.rv) > 1 || q.art === 'tor',
          `${name}/${q.art} at ${i}: in a crown`
        );
      if (z < 3 && q.art !== 'tor')
        assert.ok(GGAR.inPoly(c.p[0], c.p[1], W.rand), `${name}/${q.art} at ${i}: over the fence`);
      if (v) {
        const s = Math.hypot(c.p[0] - v.p[0], c.p[1] - v.p[1], c.p[2] - v.p[2]);
        weg += s;
        // no step a head could not take: under 1.6 m a second on foot, 4 from above
        assert.ok(
          s / (q.t / 40) < (z < 3 ? 1.7 : 4),
          `${name}/${q.art} at ${i}: ${(s / (q.t / 40)).toFixed(2)} m a second`
        );
        const w = R.winkel(R.kompass(v.p, v.b), R.kompass(c.p, c.b)) / (q.t / 40);
        assert.ok(w < 32, `${name}/${q.art} at ${i}: turns ${w.toFixed(0)} degrees a second`);
      }
      v = c;
    }
    assert.ok(weg > 0.25, `${name}/${q.art}: stands still (${weg.toFixed(2)} m)`);
  }
  return L;
}
const N = {};
for (const S of G.D.GAERTEN)
  test(`${S.id} has its day: gate, bloom, noon, from above, low sun, lights, night`, () => {
    const g = G.erzeuge({ site: SITE, db: DB, gestalt: S.id, seed: S.beste[0], zeit: 1e9 }),
      L = pruefe(S.id, welt(g.items, g.pflanzen));
    N[S.id] = L.length;
    // two different places by day, or the same one from another side
    const P = L.filter(q => q.gruppe).map(q => q.kam(0).p);
    for (let i = 1; i < P.length; i++) assert.ok(weit(P[i - 1], P[i]) > 1.5, `${S.id}: twice the same picture`);
    // plain names under the pictures
    for (const q of L) assert.ok(q.art === 'nacht' || (q.name && !/[_#]|undefined/.test(q.name)), S.id + ': ' + q.name);
  });
test('most gardens have all seven pictures', t => {
  // (one garden alone, by --test-name-pattern: nothing to compare)
  if (Object.keys(N).length < G.D.GAERTEN.length) return t.skip('not all gardens were looked at');
  assert.ok(Object.values(N).filter(n => n >= 7).length >= 8, JSON.stringify(N));
});
test('without a draft the garden of today shows itself', () => {
  const L = pruefe('heute', welt([], []));
  assert.ok(L.length >= 5, L.map(q => q.art).join());
});
test('the hours follow the sun of the day, in December too', () => {
  for (const [a, u] of [
    [312, 1265],
    [490, 970],
    [NaN, NaN],
  ]) {
    const H = R.stunden(a, u),
      Z = [H.tor, H.blume, H.platz, H.oben, H.gold, H.licht, H.nacht];
    Z.reduce((x, y) => (assert.ok(y > x, Z.join()), y));
    if (a === a) assert.ok(H.tor > a && H.gold < u && H.licht > u && H.nacht - u < 80);
  }
});
test('what a thing is for the film', () => {
  assert.equal(R.art({ typ: 'weg-frei' }), 'weg');
  assert.equal(R.art({ typ: 'platz-frei' }), '');
  assert.equal(R.art({ typ: 'staudenbeet-frei' }), 'beet');
  assert.equal(R.art({ typ: 'ding', d: 'x', nutzen: ['liegen'] }), 'liege');
  assert.equal(R.art({ typ: 'hecke-frei', gruppe: 'Hecken und Zäune' }), 'blick');
});
// what the views' flight learned for coming down (gg/gg_ansicht_rein.js flug, steil): it still begins and ends exactly at its two cameras and only sinks,
// and staying up longer brings it over a crown that stands in the way
test('coming down more steeply: the same ends, never up again, over the crown', () => {
  const A = { p: [-58, -1, 43], h: 85, n: -32, fov: 40, nah: 0.4, d: 80 },
    B = { p: [3, 12, 1.62], h: 200, n: -4, fov: 58, nah: 0.08, d: null },
    k = { x: -1, y: 16, z: 6, rh: 5, rv: 4 };
  const drin = q => {
    let n = 0,
      z = 1e9;
    for (let i = 0; i <= 40; i++) {
      const c = GGAR.flug(A, B, GGAR.ease(i / 40), () => 0, q);
      assert.ok(c.p[2] <= z + 1e-6, `steil ${q}: rises at ${i}`);
      z = c.p[2];
      if (Math.hypot((c.p[0] - k.x) / k.rh, (c.p[1] - k.y) / k.rh, (c.p[2] - k.z) / k.rv) < 1) n++;
    }
    return n;
  };
  for (const q of [0, 0.5, 1, 1.7, 2.6, 4]) {
    assert.deepEqual(GGAR.flug(A, B, 0, null, q).p, A.p);
    assert.deepEqual(GGAR.flug(A, B, 1, null, q).p, B.p);
  }
  const N = [0, 0.5, 1, 1.7, 2.6, 4].map(drin);
  assert.ok(N[5] <= N[0], 'inside the crown: ' + N);
});
test('the light one plans by: the sun half high, beside the one who looks – never flat, never before him', () => {
  // a day in June, the sun as it stands there: from the east over the south to the west (minute, height, compass)
  const L = [
    [450, 19, 81],
    [540, 33, 99],
    [600, 43, 112],
    [720, 58, 149],
    [780, 61, 176],
    [900, 55, 229],
    [970, 45, 250],
    [1020, 38, 261],
    [1140, 19, 285],
  ].map(([m, el, az]) => ({ m, el, az }));
  assert.equal(R.schoenste(L, 274), 970, 'from the west: the afternoon');
  assert.ok([540, 600].includes(R.schoenste(L, 90)), 'from the east: the morning');
  assert.equal(R.schoenste([], 274), null);
});
test('how much of the picture something near fills', () => {
  const leer = { koerper: [], kronen: [], staemme: [] },
    v = W => R.voll([0, 0], 1.6, 0, 6, Object.assign({}, leer, W));
  assert.equal(v({}), 0);
  // a trunk 1.2 m away, just beside the line of sight: about a third; the same one behind what one looks at, or behind one's back: nothing
  const nah = v({ staemme: [[0.6, 1.04, 0.35]] });
  assert.ok(nah > 0.25 && nah < 0.5, String(nah));
  assert.equal(v({ staemme: [[0.6, 7, 0.35]] }), 0);
  assert.equal(v({ staemme: [[0.6, -1.04, 0.35]] }), 0);
  // a bush counts, a crown high over one's head does not
  assert.ok(v({ kronen: [{ x: 1.6, y: 2.2, z: 1.4, rh: 1.3, rv: 1.4 }] }) > 0.3);
  assert.equal(v({ kronen: [{ x: 1.6, y: 2.2, z: 7, rh: 1.3, rv: 2 }] }), 0);
  // the wall one stands against
  const wand = [
    [0.8, -1],
    [0.8, 5],
    [4, 5],
    [4, -1],
  ];
  assert.ok(v({ koerper: [{ poly: wand, z0: 0, z1: 2.4 }] }) > 0.2);
  assert.equal(v({ koerper: [{ poly: wand, z0: 0, z1: 0.6 }] }), 0);
  // … unless it is what one looks at
  assert.equal(
    R.voll(
      [0, 0],
      1.6,
      0,
      6,
      Object.assign({}, leer, { koerper: [{ poly: wand, z0: 0, z1: 2.4, id: 'h1' }] }),
      new Set(['h1'])
    ),
    0
  );
});
test('at least one of the gardens has something that tall', () => assert.ok(hohe > 0, String(hohe)));
