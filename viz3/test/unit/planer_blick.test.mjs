// planer: the garden from above – all of it in the picture (gg/gg_im_bild.js), from the side that shows the most of it (grund/pruefer/blick_von_oben.js). node --test viz3/test/unit/planer_blick.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GGIMBILD } from '../../src/gg/gg_im_bild.js';
import { GGAR } from '../../src/gg/gg_ansicht_rein.js';
import { punkteVon, seiteVonOben } from '../../src/grund/pruefer/blick_von_oben.js';
import { ENTWMUSTER } from '../../src/grund/entwuerfe/entw_muster.js';
import { GRUND } from '../../src/grund/grund_schema.js';

const RAD = Math.PI / 180;
const beispiel = b => GRUND.lies(readFileSync(new URL(`../../planer/beispiele/${b}.json`, import.meta.url), 'utf8')).paket;
const GAERTEN = {
  ...Object.fromEntries(['eben', 'hang', 'l-form'].map(b => [b, beispiel(b)])),
  ...Object.fromEntries(Object.keys(ENTWMUSTER.ORTE).map(k => [k, GRUND.lies(ENTWMUSTER.ORTE[k].paket()).paket])),
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(n => ['zufall ' + n, GRUND.lies(ENTWMUSTER.zufall(n)).paket])),
};
// where a point stands in the picture (px), drawn as game/camera.js does
function px(q, V, { az, el, W, H, z }) {
  const [a, e] = [az * RAD, el * RAD],
    d = [q[0] - V.x - V.r * Math.sin(a) * Math.cos(e), q[1] - V.y - V.r * Math.cos(a) * Math.cos(e), q[2] - z - V.r * Math.sin(e)],
    mal = u => d[0] * u[0] + d[1] * u[1] + d[2] * u[2],
    tief = mal([-Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), -Math.sin(e)]) * Math.tan(22.5 * RAD);
  return [W / 2 + (mal([-Math.cos(a), Math.sin(a), 0]) / tief) * (H / 2), H / 2 - (mal([-Math.sin(a) * Math.sin(e), -Math.cos(a) * Math.sin(e), Math.cos(e)]) / tief) * (H / 2)];
}
const FENSTER = {
  laptop: { W: 1280, H: 631, rand: { l: 312, r: 0, t: 72, b: 60 }, el: 38 },
  'both panels': { W: 1280, H: 631, rand: { l: 312, r: 340, t: 72, b: 60 }, el: 38 },
  phone: { W: 390, H: 844, rand: { t: 112, b: 76 }, el: 50 },
};

for (const [n, p] of Object.entries(GAERTEN))
  test(`${n}: the whole garden lies in what the panels leave free, and fills it`, () => {
    const P = punkteVon(p),
      m = [0, 1].map(k => (Math.min(...p.grenze.map(q => q[k])) + Math.max(...p.grenze.map(q => q[k]))) / 2),
      z = GRUND.hoehe(p)(m[0], m[1]) + 1;
    for (const [f, c] of Object.entries(FENSTER))
      for (const az of [0, 55, 200, 250, 310]) {
        const V = GGIMBILD.rahme(P, { ...c, az, z, rmin: 10 }),
          B = P.map(q => px(q, V, { ...c, az, z })),
          R = { l: 0, r: 0, t: 0, b: 0, ...c.rand },
          frei = [R.l, c.W - R.r, R.t, c.H - R.b],
          da = [0, 1].flatMap(k => [Math.min(...B.map(q => q[k])), Math.max(...B.map(q => q[k]))]);
        assert.ok(da[0] >= frei[0] && da[1] <= frei[1] && da[2] >= frei[2] && da[3] <= frei[3], `${f} ${az}: ${da.map(Math.round)} in ${frei}`);
        const voll = Math.max((da[1] - da[0]) / (frei[1] - frei[0]), (da[3] - da[2]) / (frei[3] - frei[2]));
        assert.ok(voll > 0.85, `${f} ${az}: fills ${voll.toFixed(2)}`);
      }
  });

test('no side shows clearly more than the one that is taken, and a slope is looked at from its foot', () => {
  for (const [n, p] of Object.entries(GAERTEN)) {
    const L = seiteVonOben.werte(p),
      az = seiteVonOben(p),
      q = L.find(s => s.az === az);
    assert.ok(q && Math.max(...L.map(s => s.wert)) - q.wert <= 0.04 + 1e-9, n);
    assert.ok(q.sicht >= Math.max(...L.map(s => s.sicht)) - 0.3, `${n}: ${q.sicht.toFixed(2)} from ${az}`);
  }
  // the ground falls to the south
  for (const n of ['steil', 'hang']) assert.ok(Math.abs(seiteVonOben(GAERTEN[n]) - 195) <= 30, `${n}: ${seiteVonOben(GAERTEN[n])}`);
});

test('a house in the west does not stand before the garden behind it', () => {
  const p = GRUND.lies({ ...ENTWMUSTER.ORTE.klein.paket(), grenze: [[-10, -8], [22, -8], [22, 8], [-10, 8]], bestand: [{ id: 'haus1', typ: 'haus', grundriss: [[-9, -7], [1, -7], [1, 7], [-9, 7]], traufe: 9, first: 13, dach: 'sattel', az: 0 }], umgebung: { radius: 120, haeuser: [], baeume: [], wege: [] } }).paket, // prettier-ignore
    L = seiteVonOben.werte(p),
    az = seiteVonOben(p);
  assert.ok(L.find(q => q.az === az).sicht > L.find(q => q.az === 250).sicht + 0.1 && Math.abs(az - 250) > 20, `from ${az}`);
});

test('a garden that says nothing is looked at as before', () => {
  const g = GGAR.rahmen([[-14, -46], [18, -46], [18, 40], [-14, 40]]), // prettier-ignore
    c = { garten: g, W: 1280, H: 631, rand: { l: 312 }, orbmax: 70, topmax: 170, boden: () => 0, von: 'orbit', ganz: true, P: { r: 30, tgt: [0, 0, 0], az: 10, el: 20 } }; // prettier-ignore
  assert.deepEqual(GGAR.zielVogel(c), { mode: 'orbit', tgt: [2, -3, 1], r: 68, az: 250, el: 38, ganz: true });
  const p = GAERTEN.steil,
    s = GGAR.rahmen(p.grenze, null, { punkte: punkteVon(p), seite: 190 }),
    V = GGAR.zielVogel({ ...c, garten: s });
  assert.equal(V.az, 190);
  // … and where it says something: the plan opened from there shows the whole garden, too
  assert.equal(GGAR.zielPlan({ ...c, garten: s, ganz: false, P: { ...c.P, ...V } }).ganz, true);
});
