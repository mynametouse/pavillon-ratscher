// The plan of the window „Vorschläge für dein Grundstück“ that one can read (30.12.2026, Falko's laptop: names four, five pixels high, „Bungalow“ three times, beside the narrow plan
// everything empty): entwurf/entwurf_namen.js, entwurf_orte.js. What one sees of it: viz3/test/entwurf_fenster.py:plan. Run: node --test viz3/test/unit/entwurf_blatt.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { ENTMUSTER } from '../../src/entwurf/entwurf_muster.js';
import { ENTNAMEN } from '../../src/entwurf/entwurf_namen.js';
import { ENTORTE } from '../../src/entwurf/entwurf_orte.js';
import { ENTBILD } from '../../src/entwurf/entwurf_bild.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GGORT } from '../../src/gg/gg_ort.js';

const ACHSE = 23.457, // (core/gartenrahmen.js LAGE with ?lage=echt, as in natur_vorlagen.test.mjs)
  [c, s] = [Math.cos((ACHSE * Math.PI) / 180), Math.sin((ACHSE * Math.PI) / 180)],
  FALKO = GGORT.ort(JSON.parse(fs.readFileSync(new URL('./fixtures/garten_site0_echt.json', import.meta.url), 'utf8')), { nach: (x, y) => [-1.2298 + x * c + y * s, -0.7766 - x * s + y * c], achse: ACHSE, hoehe: () => 0, ...GGORT.RATSCHER }), // prettier-ignore
  LAPTOP = [882, 541],
  HANDY = [349, 188],
  RAND = 1.6,
  garten = (site, id) => {
    const L = ENTWURF.lies(site, {}),
      A = ENTWURF.liste(L, {});
    return ENTWURF.zeichne(L, (A.find(a => a.K.id === id) || A[0]).K, {}, { versuche: 1 });
  },
  // the names as the window lays them out: letters of so many pixels in a picture of w × h (entwurf_blatt.js)
  namen = (D, [w, h], px, zoom = 1) => {
    const bd = D.L.site.boundary,
      dreh = ENTORTE.lage(bd, w, h, RAND),
      K = GBFORM.kasten(bd.map(ENTNAMEN.dreher(dreh))),
      m = zoom * Math.min(w / (K[1] - K[0] + 2 * RAND), h / (K[3] - K[2] + 2 * RAND)),
      [x, y] = [(K[0] + K[1]) / 2, (K[2] + K[3]) / 2],
      rahmen = [x - w / 2 / m, x + w / 2 / m, y - h / 2 / m, y + h / 2 / m];
    return { N: ENTNAMEN.setze(D, { gr: px / m, rahmen, dreh, ganz: zoom === 1, dicht: 0.25 * Math.min(GBFORM.inhalt(bd), (w * h) / m ** 2), breite: t => 0.56 * t.length }), m, rahmen, dreh }; // prettier-ignore
  };

test('a building of several parts has one name, and no two names lie over each other, on a laptop, on a phone, enlarged', () => {
  for (const [site, id] of [
    [FALKO, 'skandinavisch'],
    [FALKO, 'waldgarten'],
    [ENTMUSTER.ort('siedlung'), 'landhaus'],
    [ENTMUSTER.ort('bauernhof'), 'naturgarten'],
    [ENTMUSTER.ort('reihenhaus'), 'gartenzimmer'],
  ]) {
    // prettier-ignore
    const D = garten(site, id);
    for (const [bild, px, zoom] of [
      [LAPTOP, 13, 1],
      [HANDY, 12, 1],
      [LAPTOP, 13, 2.6],
      [HANDY, 12, 2.8],
    ]) {
      // prettier-ignore
      const { N, m, rahmen } = namen(D, bild, px, zoom),
        wo = `${id} ${bild} ×${zoom}`,
        K = N.map(n => ({ t: n.t, x: n.x, y: n.y + (0.33 * n.k * px) / m, b: (0.28 * n.t.length * n.k * px) / m, h: (0.42 * n.k * px) / m })); // prettier-ignore
      assert.ok(N.length >= (zoom > 1 ? 1 : 4), `${wo}: ${N.length} names`);
      for (const [i, a] of K.entries()) {
        assert.ok(a.x - a.b > rahmen[0] && a.x + a.b < rahmen[1] && a.y - a.h > rahmen[2] && a.y + a.h < rahmen[3], `${wo}: „${a.t}“ outside`); // prettier-ignore
        for (const b of K.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) > a.b + b.b || Math.abs(a.y - b.y) > a.h + b.h, `${wo}: „${a.t}“ on „${b.t}“`); // prettier-ignore
      }
      for (const h of ENTORTE.haeuser(D.L)) assert.ok(N.filter(n => n.t === h.name).length <= 1, `${wo}: ${h.name} once`); // prettier-ignore
      // what has no room is known, so that the pointer can say it
      for (const q of N.ohne) assert.ok(q.t && q.id, wo);
    }
  }
  const H = ENTORTE.haeuser(ENTWURF.lies(FALKO, {}));
  assert.equal(H.length, new Set(FALKO.buildings.map(b => b.key)).size);
  assert.ok(FALKO.buildings.filter(b => b.key === 'bungalow').length > 1 && H.find(h => h.name === 'Bungalow').foot.length > 1); // prettier-ignore
});

test('on a phone only what matters is written into the small plan, the house and the terrace among it', () => {
  const D = garten(FALKO, 'skandinavisch'),
    eng = namen(D, HANDY, 12).N,
    weit = namen(D, LAPTOP, 13).N;
  assert.ok(eng.length < weit.length && eng.ohne.length > 3, `${eng.length} / ${weit.length}`);
  for (const t of ['Terrasse', 'Bungalow', 'Lichtung', 'Sauna']) assert.ok(eng.some(n => n.t === t), t); // prettier-ignore
});

test('from every sentence to its place, and from the place back to the sentence', () => {
  let n = 0;
  for (const [site, id] of [
    [FALKO, 'skandinavisch'],
    [FALKO, 'wassergarten'],
    [ENTMUSTER.ort('siedlung'), 'familiengarten'],
    [ENTMUSTER.ort('bauernhof'), 'naturgarten'],
    [ENTMUSTER.ort('reihenhaus'), 'gartenzimmer'],
  ]) {
    // prettier-ignore
    const D = garten(site, id),
      { warum, von } = D.text,
      bd = D.L.site.boundary;
    assert.equal(warum.length, von.length);
    let ohne = 0;
    warum.forEach((w, i) => {
      const F = ENTORTE.formen(D, i);
      if (!F.length) return void ohne++;
      for (const f of F)
        for (const p of f.r ? [[f.x, f.y]] : f.P || f.L) assert.ok(GBFORM.abstand(bd, p[0], p[1]) > -1.2, `${id}: ${w.was} lies on the plot`); // prettier-ignore
      // somewhere on it the pointer finds this very sentence
      const K = GBFORM.kasten(F.flatMap(f => (f.r ? [[f.x - f.r, f.y - f.r], [f.x + f.r, f.y + f.r]] : f.P || f.L))); // prettier-ignore
      let da = false;
      for (let x = K[0]; x <= K[1] && !da; x += 0.25) for (let y = K[2]; y <= K[3] && !da; y += 0.25) da = (ENTORTE.bei(D, x, y) || {}).i === i; // prettier-ignore
      assert.ok(da, `${id}: „${w.was}“ is found where it lies`);
      n++;
    });
    assert.ok(ohne <= 3, `${id}: ${ohne} sentences without a place`);
  }
  assert.ok(n > 40, String(n));
  const D = garten(FALKO, 'skandinavisch'),
    b = FALKO.buildings.find(q => q.key === 'holzhaus');
  assert.equal(ENTORTE.bei(D, ...GBFORM.mitte(b.foot)).t, 'Holzhaus');
  assert.equal(ENTORTE.bei(D, 400, 400), null);
});

test('a long narrow plot lies on its side in a broad window, north on its left; a square one stays as it is', () => {
  const steht = [[0, 0], [12, 0], [12, 40], [0, 40]], // prettier-ignore
    gedreht = (P, g) => P.map(ENTNAMEN.dreher(g)),
    mass = (P, w, h, g) => {
      const K = GBFORM.kasten(gedreht(P, g));
      return Math.min(w / (K[1] - K[0] + 2 * RAND), h / (K[3] - K[2] + 2 * RAND));
    };
  assert.equal(ENTORTE.lage(steht, ...LAPTOP, RAND), 90);
  assert.equal(ENTORTE.lage(steht, 300, 700, RAND), 0, 'upright where the picture is');
  assert.equal(ENTORTE.lage([[0, 0], [30, 0], [30, 30], [0, 30]], ...LAPTOP, RAND), 0); // prettier-ignore
  // askew on the ground: it fills the picture the same way, and north points to the left half of it
  for (const g of [-35, -20, 15, 23, 40]) {
    const P = gedreht(steht, g),
      d = ENTORTE.lage(P, ...LAPTOP, RAND);
    assert.ok(Math.abs(mass(P, ...LAPTOP, d) - mass(steht, ...LAPTOP, 90)) < 0.15, `${g}: ${d}`);
    assert.ok(d > 0 && d < 180, `${g}: ${d}`);
  }
  const bd = FALKO.boundary,
    d = ENTORTE.lage(bd, ...LAPTOP, RAND);
  assert.ok(mass(bd, ...LAPTOP, d) > 1.35 * mass(bd, ...LAPTOP, 0), 'a third larger at least');
  assert.ok(ENTORTE.hoehe(bd, 349, 290, RAND) < 200, 'on a phone it leaves the rest to the list');
});

test('the drawing turned by any angle keeps the ground and the letters apart', () => {
  const D = garten(FALKO, 'skandinavisch'),
    svg = ENTBILD.plan(D, { dreh: 116.5, namen: false }),
    [x, y, w, h] = svg
      .match(/viewBox="([^"]+)"/)[1]
      .split(' ')
      .map(Number),
    K = GBFORM.kasten(FALKO.boundary.map(ENTNAMEN.dreher(116.5)));
  assert.ok(!/<text/.test(svg) && /matrix\(-0\.446/.test(svg));
  assert.ok(x < K[0] && x + w > K[1] && -y > K[3] && -y - h < K[2], 'all of the plot in the picture');
});
