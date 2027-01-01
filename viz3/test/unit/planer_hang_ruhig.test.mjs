// A garden of the library arrives without a remark in the bar: nothing in it may be what the program's own advisers would object to a moment later (orange there: a warning, or a hint
// that speaks against the plan, gbau/gb_hinweis_rein.js). On slopes and on large plots, where the ways to it are narrow (F17, package 5)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FELD, BODEN } from '../../extra/entwurf/gelaende.mjs';
import { motor, hol, DB, GBIDEEN, GBFORM, ENTWLAGE, grundstueck, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await motor(),
  { GBHINWEIS } = await hol('gbau/gb_hinweis_rein.js'),
  { ENTWMUSTER } = await hol('grund/entwuerfe/entw_muster.js');
await hol('gbau/gb_innen.js');
await hol('gbau/gb_mehr.js');
const DA = new Map(),
  MUSTER = new Set([...Object.keys(ENTWMUSTER.ORTE), ...Object.keys(ENTWMUSTER.KLEIN)]),
  ORTE = fileURLToPath(new URL('../../../tools/planer/abnahme_orte.mjs', import.meta.url));
function garten(ort, id, erde = 'lehm') {
  const k = [ort, id, erde].join();
  if (!DA.has(k)) {
    // (a plot of the test field, one of the invented properties with a yard and a pond, or one of the places of the acceptance as the planner gets it: those only they know, or with a * before the name)
    const s = FELD[ort] && FELD[ort](),
      P = s ? null : grundstueck(MUSTER.has(ort) ? ort : JSON.parse(execFileSync(process.execPath, ['--no-warnings', ORTE, ort.replace('*', '')], { maxBuffer: 1 << 28 }))), // prettier-ignore
      site = s
        ? { ...s, land: 'BY', formen: true, ort: { ...s.ort, bundesland: 'BY', boden: BODEN[erde] } }
        : ideenOrt(P);
    globalThis.GRUNDSTUECK = P || { id: 'x', ort: { land: 'DE', bundesland: 'BY' }, grenze: site.boundary };
    const L = ENTWURF.lies(site, {}),
      { K } = ENTVORLAGEN.fuer(L, {}).find(q => q.K.id === id),
      D = ENTWURF.zeichne(L, K, {}, { ...ENTWMOTOR.haken(site, DB), versuche: 1, streng: true });
    DA.set(k, { D, site, I: ENTWMOTOR.idee(D, site) });
  }
  return DA.get(k);
}
// what would stand in orange in the bar, the things measured as they are really built
const orange = ({ I, site }) =>
  GBIDEEN.pruefe(I, site, ENTWLAGE.recht(DB, site.land), { echt: true })
    .filter(w => /^(warn|hint)$/.test(w.lvl) && !GBHINWEIS.rat({ lv: w.lvl, k: w.k, art: w.art }))
    .map(w => w.text);

test('the way from the gate to the door is as wide in 3D as it is drawn', () => {
  for (const [ort, id] of [
    ['hang400-auf15', 'naturgarten'],
    ['hang400-ab12', 'landhaus'],
  ]) {
    const { D, I, site } = garten(ort, id),
      weg = D.flaechen.find(f => f.art === 'weg' && f.linie && Math.hypot(f.linie[0][0] - site.gate[0], f.linie[0][1] - site.gate[1]) < 0.5), // prettier-ignore
      ende = weg.linie[weg.linie.length - 1],
      it = I.items.find(q => q.typ === 'weg-frei' && GBFORM.welt(q, q.o.f.p).some(p => Math.hypot(p[0] - ende[0], p[1] - ende[1]) < 0.2)); // prettier-ignore
    assert.ok(it.o.f.b > weg.b - 0.05, `${ort} ${id}: ${it.o.f.b} m instead of ${weg.b} m`);
  }
});

for (const [was, L] of Object.entries({
  'no crown over flowers that need the sun': [
    ['hang800-ab25', 'tafelgarten'],
    ['hang900-auf30', 'regengarten'],
    ['hang800-ab45', 'landhaus'],
    ['hang800-ab45', 'haengematte'],
    ['hang400-auf15', 'naturgarten'],
    ['hang2500-ab15', 'rosengarten'],
    ['hang3000-quer20', 'tafelgarten'],
    ['mulde', 'modern'], // (a tree of the design beside the bench of a corner)
  ],
  'a sauna three metres from the border and five from the house': [
    ['land3000', 'skandinavisch'],
    ['land3000', 'japanisch'],
    ['hang2500-ab15', 'skandinavisch'],
    ['hang3000-quer20', 'skandinavisch'],
    ['hang1500-auf18', 'skandinavisch'],
    ['hof', 'skandinavisch'], // (a stable seven metres off: the hut stands on the other side of its place)
  ],
  'raised beds lie north to south, also before a house that looks north or south': [
    ['ecke', 'selbstversorger'],
    ['hang400-ab12', 'selbstversorger'],
    ['stadt', 'modern'],
  ],
  'no way through the pond of today or over a trunk, no lantern and no hammock in a bush': [
    ['teich', 'haengematte'],
    ['hang3000-quer20', 'haengematte'],
    ['terrassen4500', 'rosengarten'],
  ],
  'no sandpit in a garden with a pond, unless somebody asked for it; and nobody in front of an open-air cinema looks into the evening sun':
    [['halle25000', 'regengarten']],
  'the box round the beds keeps half a metre from the border': [['winzig', 'bauerngarten']],
  'no smoke over the border, no wall on it, no veranda to the north': [
    ['hang800-ab45', 'rosengarten'],
    ['eben1800', 'mediterran'],
    ['hang3000-quer20', 'familiengarten'],
  ],
  'nothing in the ten metres of a brook, no lantern either': [
    ['beispiel-hang', 'japanisch'],
    ['bach', 'naturgarten'],
    ['bach', 'rosengarten'],
    ['bach', 'wassergarten'],
    ['tal7600', 'familiengarten'],
    ['tal7600', 'selbstversorger'],
  ],
  'the largest plots: the lawn inside every corner of the border, yard and tree house three metres from it, no pond beside the sandpit':
    [
      ['kuppe7900', 'skandinavisch'],
      ['kuppe7900', 'naturgarten'],
      ['hang5000-ab35', 'familiengarten'],
      ['hang5000-auf25', 'landhaus'],
      ['huegel25000', 'rosengarten'],
    ],
}))
  test(`${was}: no remark comes with the garden`, () => {
    const da = L.flatMap(([ort, id]) => orange(garten(ort, id)).map(t => `${ort} ${id}: ${t}`));
    assert.deepEqual(da, []);
  });

test('the shower of a sauna stands beside the loungers, also where its place is only four metres wide', () => {
  assert.deepEqual(
    orange(garten('mulde', 'skandinavisch')).filter(t => /überschneiden/.test(t)),
    []
  );
});
test('no step is too high to climb or too shallow to stand on: a place lies only as far above or below its way as that one has room for steps', () => {
  const da = [];
  for (const [ort, id, erde] of [
    ['hang3000-quer20', 'selbstversorger', 'lehm'], // a yard beside the way round the house
    ['hang3000-quer20', 'landhaus', 'sand'],
    ['hang3000-quer20', 'modern', 'lehm'], // a lawn two metres beside the terrace and two below it
    ['hang800-ab25', 'rosengarten', 'ton'], // two ways that begin a metre apart
    ['hang600-quer15', 'bauerngarten', 'ton'], // a bend right before the terrace
  ])
    for (const it of garten(ort, id, erde).I.items)
      for (const [a, b, n, oben, unten, f] of (it.typ === 'boden-stufen' && it.o.erd && it.o.erd.laeufe) || []) {
        const lang = Math.abs(b - a),
          [hoch, tief] = [(oben - unten - Math.abs(f || 0) * lang) / n, lang / n].map(v => Math.round(100 * v));
        if (hoch > 19 || tief < 24) da.push(`${ort} ${id} at ${it.x},${it.y}: ${n} steps ${hoch} cm high, ${tief} deep`); // prettier-ignore
      }
  assert.deepEqual(da, []);
});

test('the round beds of a part keep inside the border', () => {
  const { D, site } = garten('hang5000-auf25', 'familiengarten', 'fels'),
    raus = D.beete.filter(b => b.P && GBFORM.kurve(b.P, true, 0.4).some(p => GBFORM.abstand(site.boundary, p[0], p[1]) < -0.05)); // prettier-ignore
  assert.deepEqual(raus.map(b => `${b.name} ${b.P[0]}`), []); // prettier-ignore
});

test('a workshop stands three metres from the border, also where its yard lies at the edge of the plot', () => {
  assert.deepEqual(orange(garten('gross', 'skandinavisch')), []);
});

test('the path of a ready corner ends before the border', () => {
  assert.deepEqual(orange(garten('ecke', 'waldgarten')), []);
});

test('on a large plot a fire keeps three metres from the border, or a bowl by the seat does', () => {
  assert.deepEqual(orange(garten('*eben1800', 'rosengarten')), []);
});

test('a shepherd’s hut for guests stands three metres from the border with all its length', () => {
  assert.deepEqual(orange(garten('*halle25000', 'wassergarten')), []);
});
