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
    staemme: SITE.trees.map(t => [t[0], t[1], 0.2]),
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
test('every finished garden has its day: gate, bloom, noon, from above, low sun, lights, night', () => {
  const N = [];
  for (const S of G.D.GAERTEN) {
    const g = G.erzeuge({ site: SITE, db: DB, gestalt: S.id, seed: S.beste[0], zeit: 1e9 }),
      L = pruefe(S.id, welt(g.items, g.pflanzen));
    N.push(L.length);
    // two different places by day, or the same one from another side
    const P = L.filter(q => q.gruppe).map(q => q.kam(0).p);
    for (let i = 1; i < P.length; i++) assert.ok(weit(P[i - 1], P[i]) > 1.5, `${S.id}: twice the same picture`);
    // plain names under the pictures
    for (const q of L) assert.ok(q.art === 'nacht' || (q.name && !/[_#]|undefined/.test(q.name)), S.id + ': ' + q.name);
  }
  assert.ok(N.filter(n => n >= 7).length >= 8, 'most have all seven pictures: ' + N);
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
