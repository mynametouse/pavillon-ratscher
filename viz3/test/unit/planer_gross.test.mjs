// A garden of the library on a large plot (from 1,300 square metres on it has parts): one sees from the terrace what it is about, its far borders hold it together, a grove is a grove,
// and nothing lies there that nobody would want to look after (F17, package 5: the judgement is in docs/planer/entwuerfe.md)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FELD, BODEN } from '../../extra/entwurf/gelaende.mjs';
import { motor, hol, DB, grundstueck, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await motor(),
  { ENTECKEN } = await hol('entwurf/entwurf_ecken.js'),
  { ENTHIER } = await hol('entwurf/entwurf_hier.js'),
  { GBFORM } = await hol('gbau/gb_form.js');
await hol('gbau/gb_innen.js');
await hol('gbau/gb_mehr.js');
const DA = new Map(),
  ORTE = fileURLToPath(new URL('../../../tools/planer/abnahme_orte.mjs', import.meta.url)),
  weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function garten(ort, id) {
  const k = ort + '/' + id;
  if (!DA.has(k)) {
    // (a plot of the test field, or one only the places of the acceptance know; a * before the name: as the planner gets it, with its trees)
    const s = FELD[ort] && FELD[ort](),
      P = s ? null : grundstueck(JSON.parse(execFileSync(process.execPath, ['--no-warnings', ORTE, ort.replace('*', '')], { maxBuffer: 1 << 28 }))), // prettier-ignore
      site = s ? { ...s, land: 'BY', formen: true, ort: { ...s.ort, bundesland: 'BY', boden: BODEN.lehm } } : ideenOrt(P); // prettier-ignore
    globalThis.GRUNDSTUECK = P || { id: 'x', ort: { land: 'DE', bundesland: 'BY' }, grenze: site.boundary };
    const L = ENTWURF.lies(site, {}),
      { K } = ENTVORLAGEN.fuer(L, {}).find(q => q.K.id === id),
      D = ENTWURF.zeichne(L, K, {}, { ...ENTWMOTOR.haken(site, DB), versuche: 1, streng: true });
    DA.set(k, { D, K, L, site, tm: [(D.tb.u0 + D.tb.u1) / 2, D.tb.v1] });
  }
  return DA.get(k);
}
// metres from a point to a line
const zurLinie = (p, Q) => {
  let d = 1e9;
  for (let i = 1; i < Q.length; i++) {
    const [a, b] = [Q[i - 1], Q[i]],
      l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1e-9,
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l));
    d = Math.min(d, Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1])));
  }
  return d;
};

test('what a garden is about lies where one sees it from the terrace', () => {
  for (const [ort, id] of [
    ['land3000', 'tafelgarten'],
    ['land3000', 'landhaus'],
    ['land3000', 'rosengarten'],
    ['eben1800', 'bauerngarten'],
    ['eben1800', 'mediterran'],
    ['eben1800', 'modern'],
    // (in a part of its own that is hardly wider than the glade it needs)
    ['eben1800', 'haengematte'],
    ['eben1800', 'japanisch'],
  ]) {
    const { D, K, tm } = garten(ort, id),
      f = D.flaechen.find(q => q.ecke === K.ecken[0][0]);
    assert.ok(f, `${ort} ${id}: no ${K.ecken[0][0]}`);
    assert.ok(f.m[1] > tm[1], `${ort} ${id}: ${f.ecke} at ${f.m.map(v => v.toFixed(0))}, the terrace ends at ${tm[1].toFixed(0)}`); // prettier-ignore
  }
});

test('the long table has its full length, and no second table right beside it', () => {
  const { D } = garten('land3000', 'tafelgarten'),
    tische = D.flaechen.filter(f => f.ecke && ENTECKEN.finde(f.ecke).gruppe === 'tisch'),
    tafel = tische.find(f => f.ecke === 'kaffeetafel');
  assert.ok(tafel.r > 0.9 * ENTECKEN.finde('kaffeetafel').r[1], `radius ${tafel.r.toFixed(1)} m`);
  for (const f of tische)
    if (f !== tafel) assert.ok(weit(f.m, tafel.m) - f.r - tafel.r >= 5, `${f.ecke} ${weit(f.m, tafel.m).toFixed(1)} m away`); // prettier-ignore
});

test('the far borders hold a large plot together, and leave the long look and the gate open', () => {
  for (const [ort, id] of [
    ['land3000', 'skandinavisch'],
    ['land3000', 'modern'],
    ['eben1800', 'naturgarten'],
  ]) {
    const { D, site, L } = garten(ort, id),
      R = L.R,
      P = site.boundary,
      rand = D.hecken.filter(h => h.rahmen);
    const lang = rand.reduce((n, h) => n + h.dicht.slice(1).reduce((m, p, i) => m + weit(p, h.dicht[i]), 0), 0);
    assert.ok(rand.length >= 2 && lang > 25, `${ort} ${id}: ${rand.length} pieces, ${lang.toFixed(0)} m`);
    for (const h of rand) {
      assert.ok(Math.min(...h.dicht.map(p => weit(p, site.gate))) > 4, `${ort} ${id}: a hedge before the gate`);
      // (half its width and half a metre: what the law asks for, and room to cut it from behind)
      assert.ok(Math.min(...h.dicht.map(p => zurLinie(p, [...P, P[0]]))) > h.b / 2 + 0.45, `${ort} ${id}: too near the border`); // prettier-ignore
      const b = D.ausbau.weitblick;
      if (b) {
        const t = [(D.tb.u0 + D.tb.u1) / 2, D.tb.v1];
        for (const p of h.dicht) assert.ok(zurLinie(R.lok(p[0], p[1]), [t, b.m]) > h.b / 2 + 1.5, `${ort} ${id}: a hedge in the long look`); // prettier-ignore
      }
    }
  }
});

test('a small grove is one: trees so close that their crowns touch', () => {
  for (const id of ['skandinavisch', 'rosengarten', 'modern', 'waldgarten']) {
    const { D } = garten('land3000', id),
      z = D.ausbau.zonen.find(q => q.art === 'wald'),
      n = D.baeume.filter(b => b.zone === z.nr).length;
    assert.ok(n >= 6, `${id}: ${n} trees on ${z.m2.toFixed(0)} m²`);
  }
});

test('no trunk stands in a hedge', () => {
  for (const id of ['familiengarten', 'tafelgarten', 'skandinavisch', 'mediterran']) {
    const { D } = garten('land3000', id);
    for (const b of D.baeume)
      for (const h of D.hecken) {
        if (h.zone === undefined && !h.rahmen) continue;
        const d = zurLinie([b.x, b.y], h.dicht || h.L) - h.b / 2;
        assert.ok(d > 0.5, `${id}: ${b.name} ${d.toFixed(2)} m from a hedge`);
      }
  }
});

test('sheep only where the garden is about animals', () => {
  for (const ort of ['hang3000-quer20', 'land3000'])
    for (const id of ['naturgarten', 'haengematte', 'wassergarten'])
      assert.ok(!garten(ort, id).D.ausbau.zonen.some(z => z.art === 'weide'), `${ort} ${id}: a pasture`);
});

test('the small ones play where somebody on the terrace sees them, even if the part to play in lies far out', () => {
  const { D, tm } = garten('land3000', 'familiengarten'),
    f = D.flaechen.find(q => q.art === 'spiel');
  assert.ok(f, 'no place to play near the house');
  assert.ok(weit(f.m, tm) < 22, `${weit(f.m, tm).toFixed(0)} m`);
});

test('a garden has its open middle on a wide plot too: the gravel of a gravel garden', () => {
  const m = garten('land3000', 'kiesgarten').D.flaechen.find(f => f.id === 'mitte');
  assert.ok(m, 'no open middle');
  assert.ok(m.art === 'platz' && m.m2 > 80, `${m.art} ${m.m2.toFixed(0)} m²`);
});

test('a garden about water has a pond one sees as one from the terrace, with a deck at its edge, and no puddle beside it', () => {
  for (const ort of ['land3000', 'eben1800'])
    for (const id of ['wassergarten', 'japanisch']) {
      const { D, tm } = garten(ort, id),
        was = `${ort} ${id}`,
        T = D.flaechen.filter(f => f.art === 'wasser'),
        f = T[0];
      assert.equal(T.length, 1, `${was}: ${T.length} ponds`);
      assert.ok(f.m2 > 40, `${was}: ${Math.round(f.m2)} m²`);
      assert.ok(f.m[1] > tm[1] && weit(f.m, tm) < 17 && Math.abs(f.m[0] - tm[0]) < f.m[1] - tm[1] + 6, `${was}: at ${f.m.map(v => v.toFixed(0))}, the terrace ends at ${tm.map(v => v.toFixed(0))}`); // prettier-ignore
      assert.ok(!D.flaechen.some(q => q.ecke === 'teich'), `${was}: a second, small one`);
      const deck = D.flaechen.find(q => q.name === 'Deck am Wasser');
      assert.ok(deck && weit(deck.m, f.m) < 0.5 * Math.hypot(f.w, f.d) + 3, `${was}: no deck`);
    }
});

test('in a garden of middle size the pond is smaller, and neither it nor its deck lies in the line of the hedge', () => {
  for (const [ort, id] of [
    ['siedlung', 'wassergarten'],
    ['siedlung', 'japanisch'],
    ['sued', 'wassergarten'],
  ]) {
    const { D, L } = garten(ort, id),
      R = L.R,
      was = `${ort} ${id}`,
      f = D.raum.wasser;
    assert.ok(f && f.weiher && f.m2 > 24 && f.m2 < 60, `${was}: ${f ? Math.round(f.m2) : 'no'} m²`);
    assert.ok(D.raum.mitte && D.raum.mitte.m2 > 70, `${was}: no middle left`);
    assert.equal(D.raum.ziel && D.raum.ziel.name, 'Deck am Wasser', was);
    for (const q of [f, D.raum.ziel]) {
      let drin = 0;
      for (let k = 0; k < R.n; k++) if (D.art[k] === q.nr && L.dG[k] < D.o.hecke + 0.35) drin++; // (its leaves hang over its line)
      assert.ok(drin * R.q * R.q < 0.15, `${was}: ${(drin * R.q * R.q).toFixed(1)} m² of ${q.name} in the hedge`);
    }
  }
});

test('round a pond small children have no meadow to play on, unless somebody asks for one', () => {
  const { D, K, L, site } = garten('gross', 'japanisch'),
    spielt = d => d.flaechen.some(f => f.art === 'rasen' && f.name === 'Spielwiese');
  assert.ok(D.raum.wasser.weiher, 'no pond');
  assert.ok(!spielt(D), 'sand and a swing beside open water');
  const W = ENTWURF.zeichne(L, K, { wofuer: ['spiel'] }, { ...ENTWMOTOR.haken(site, DB), versuche: 1, streng: true });
  assert.ok(spielt(W), 'asked for, but not there');
});

test('what is built in the parts of a large plot stands clear of trunks, of houses and of the border', () => {
  for (const [ort, id, typ] of [
    ['*mulde7900', 'familiengarten', 'murmelbahn'],
    ['*huegel25000', 'familiengarten', 'werkschuppen'],
    ['*hang5000-auf25', 'mediterran', 'holzlager'],
  ]) {
    const { D, site } = garten(ort, id),
      da = D.ausbau.sachen.filter(s => s.typ === typ);
    assert.ok(da.length, `${ort} ${id}: no ${typ}`);
    for (const s of da) {
      // (points all along its four sides)
      const P = s.P.flatMap((a, i) => [0, 0.25, 0.5, 0.75].map(t => [0, 1].map(j => a[j] + t * (s.P[(i + 1) % s.P.length][j] - a[j])))), // prettier-ignore
        am = Math.min(...P.map(p => GBFORM.abstand(site.boundary, ...p))),
        haus = Math.min(...site.buildings.filter(b => b.foot).flatMap(b => P.map(p => -GBFORM.abstand(b.foot, ...p))));
      assert.ok(!(site.trees || []).some(t => GBFORM.abstand(s.P, t[0], t[1]) > -0.3), `${ort} ${id}: a trunk in the ${typ}`); // prettier-ignore
      if (s.bau) assert.ok(am >= 3, `${ort} ${id}: ${typ} ${am.toFixed(2)} m from the border`);
      if (s.bau) assert.ok(haus >= 1, `${ort} ${id}: ${typ} ${haus.toFixed(2)} m from a house`);
    }
  }
});

test('the card of a garden about water speaks of its pond', () => {
  const { D } = garten('land3000', 'wassergarten');
  assert.ok(D.raum.wasser && D.raum.wasser.weiher);
  const q = ENTHIER.saetze(D).find(x => x.kern);
  assert.match(q.satz, /^Der Teich liegt \d+ m von der Terrasse/);
});

test('the deck at a pond leaves a brook the ten metres it has for itself', () => {
  for (const id of ['wassergarten', 'japanisch']) {
    const { D, site } = garten('bach', id),
      z = D.raum.ziel,
      B = site.bach.line;
    assert.ok(D.raum.wasser, `${id}: no water`);
    if (!z) continue;
    const d = Math.min(...z.P.map(p => zurLinie(p, B))) - (site.bach.w || 1) / 2;
    assert.ok(d >= 10, `${id}: ${z.name} ${d.toFixed(1)} m from the brook`);
  }
});

test('no crown grows over the shed or the tree house: one tree grows wider than the next of its kind', () => {
  for (const [ort, id, was] of [
    ['land3000', 'japanisch', 'Schuppen'],
    ['hang3000-quer20', 'familiengarten', 'Baumhaus'],
    ['hang5000-ab35', 'familiengarten', 'Baumhaus'],
  ]) {
    const { D, L } = garten(ort, id),
      q = [...D.bauten, ...((D.ausbau || {}).sachen || [])].find(x => x.name === was),
      a = ((q.az - 90) * Math.PI) / 180,
      // (the veranda of a tree house reaches 2.5 metres to its front, its back 1.25: gbau/gb_masse.js ecken)
      [v, h] = was === 'Baumhaus' ? [2.5, 1.25] : [q.d / 2, q.d / 2],
      P = [[-1, v], [1, v], [1, -h], [-1, -h]].map(([s, b]) => [q.x + Math.sin(a) * b + (Math.cos(a) * s * q.w) / 2, q.y + Math.cos(a) * b - (Math.sin(a) * s * q.w) / 2]); // prettier-ignore
    for (const b of D.baeume) {
      const d = -GBFORM.abstand(P, b.x, b.y);
      assert.ok(d >= 1.1 * b.r, `${ort} ${id}: ${b.name}, ${d.toFixed(2)} m from ${was}, grows to ${b.r} m and more`);
    }
    assert.ok(L);
  }
});
