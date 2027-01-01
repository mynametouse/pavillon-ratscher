// A garden that is about water, on a slope (F17, package 5): the water comes up between stones above the pond and runs down to it from basin to basin (gbau/gb_hangbach.js), instead of lying
// at the foot of stairs where nobody sees it. Invented plots of the acceptance; pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { motor, hol, grundstueck, ideenOrt, DB, GBFORM, ENTWHANG } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await motor();
await hol('gbau/gb_innen.js');
await hol('gbau/gb_mehr.js');
const ORTE = fileURLToPath(new URL('../../../tools/planer/abnahme_orte.mjs', import.meta.url)),
  DA = new Map();
function garten(ort, id, W = {}, mehr = {}) {
  const k = JSON.stringify([ort, id, W, mehr]);
  if (!DA.has(k)) {
    const P = grundstueck(JSON.parse(execFileSync(process.execPath, ['--no-warnings', ORTE, ort], { maxBuffer: 1 << 28 }))), // prettier-ignore
      site = { ...ideenOrt(P), ...mehr };
    globalThis.GRUNDSTUECK = P;
    const L = ENTWURF.lies(site, W),
      { K } = ENTVORLAGEN.fuer(L, W).find(q => q.K.id === id),
      D = ENTWURF.zeichne(L, K, W, { ...ENTWMOTOR.haken(site, DB), versuche: 1, streng: true });
    DA.set(k, { L, D, site, bach: D.flaechen.find(f => f.art === 'bach'), items: ENTWMOTOR.idee(D, site).items });
  }
  return DA.get(k);
}
const hoehe = ({ boden: B }, [x, y]) => {
    const u = Math.max(0, Math.min(B.nx - 1.001, (x - B.x0) / B.schritt)),
      v = Math.max(0, Math.min(B.ny - 1.001, (y - B.y0) / B.schritt)),
      [i, j] = [Math.floor(u), Math.floor(v)],
      z = (a, b) => B.z[(j + b) * B.nx + i + a] / 100;
    return (z(0, 0) * (1 - u + i) + z(1, 0) * (u - i)) * (1 - v + j) + (z(0, 1) * (1 - u + i) + z(1, 1) * (u - i)) * (v - j); // prettier-ignore
  },
  HANG = [['steil', 'wassergarten'], ['steil', 'japanisch'], ['hang3000-quer20', 'wassergarten'], ['hang3000-quer20', 'japanisch']]; // prettier-ignore

test('on a slope the water comes up above the pond and runs down into it', () => {
  for (const [ort, id] of HANG) {
    const { bach, items } = garten(ort, id),
      wo = `${ort}/${id}`;
    assert.ok(bach, `${wo}: no brook`);
    // (it ends over the water)
    const teich = items.find(q => q.typ === 'teich-frei' && /teich|wasser/.test(q.st)),
      U = GBFORM.kurve(GBFORM.welt(teich, teich.o.f.p), true, 0.2),
      z = bach.linie.at(-1),
      d = GBFORM.abstand(U, z[0], z[1]);
    assert.ok(d > -0.1 && d < 0.5, `${wo}: its end lies ${d.toFixed(2)} m in the pond`);
    const ding = items.find(q => q.typ === 'wasserlauf-frei');
    assert.ok(ding && ding.o.ende === 'teich' && ding.o.f.b === bach.b, JSON.stringify(ding));
  }
});

test('it falls where the ground falls: beside the level ground of the pond, not on it', () => {
  for (const [ort, id] of HANG) {
    const { bach, items, site } = garten(ort, id),
      wo = `${ort}/${id}`,
      boden = ENTWHANG.mit(items.filter(q => q.typ === 'boden-eben'), (x, y) => hoehe(site, [x, y])), // prettier-ignore
      H = bach.dicht.map(p => boden(p[0], p[1])),
      weg = i => Math.hypot(bach.dicht[i][0] - bach.dicht[i - 1][0], bach.dicht[i][1] - bach.dicht[i - 1][1]);
    const unten = H.at(-1);
    let frei = 0;
    for (let i = 1; i < H.length; i++) if (H[i] > unten + 0.05) frei += weg(i);
    assert.ok(H[0] - unten > 0.5, `${wo}: it falls only ${(H[0] - unten).toFixed(2)} m`);
    assert.ok(frei > 3.2, `${wo}: only ${frei.toFixed(1)} m of it lie above the pond`);
    H.forEach((h, i) => assert.ok(!i || h < Math.min(...H.slice(0, i)) + 0.12, `${wo}: it would have to run uphill at ${bach.dicht[i].map(v => v.toFixed(1))}`)); // prettier-ignore
  }
});

test('it winds down to the pond: no five metres of it are straight as a ditch', () => {
  for (const [ort, id] of [
    ...HANG,
    ['hang', 'wassergarten'],
    ['hang900-auf30', 'wassergarten'],
    ['hang800-ab25', 'wassergarten'],
  ]) {
    const { bach } = garten(ort, id),
      P = bach.dicht,
      weg = P.reduce((A, p, i) => [...A, i ? A[i - 1] + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0], []);
    for (let i = 0; i < P.length; i++) {
      const j = weg.findIndex(l => l >= weg[i] + 5);
      if (j < 0) break;
      const [a, c] = [P[i], P[j]],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]),
        aus = Math.max(...P.slice(i, j + 1).map(p => Math.abs((c[0] - a[0]) * (p[1] - a[1]) - (c[1] - a[1]) * (p[0] - a[0])) / l)); // prettier-ignore
      assert.ok(
        aus > 0.12,
        `${ort}/${id}: straight from ${weg[i].toFixed(1)} to ${weg[j].toFixed(1)} m (${aus.toFixed(2)} m)`
      );
    }
  }
});

test('the lawn stays one: it runs along the edge of the open middle, not through its heart', () => {
  for (const [ort, id, soll] of [
    ['hang', 'wassergarten', 0.8],
    ['hang', 'japanisch', 0.9],
  ]) {
    const { D, bach } = garten(ort, id),
      teil = D.guete.teile.find(t => t.name === 'Offene Mitte');
    assert.ok(bach, `${ort}/${id}: no brook`);
    assert.ok(teil.wert > soll, `${ort}/${id}: ${teil.wert.toFixed(2)}`); // (1 without it)
  }
});

test('it gives way to all that is there: ways, places, houses, the border', () => {
  for (const [ort, id] of HANG) {
    const { bach, D, L } = garten(ort, id);
    for (const p of bach.dicht) {
      const [u, v] = L.R.lok(p[0], p[1]),
        k = L.R.zelle(u, v);
      assert.ok(L.dG[k] > bach.b / 2 + 0.3, `${ort}/${id}: ${L.dG[k].toFixed(2)} m from the border`);
      assert.ok(L.dH[k] > bach.b / 2 + 0.5, `${ort}/${id}: ${L.dH[k].toFixed(2)} m from a house`);
      for (const f of D.flaechen.filter(f => f.art === 'weg' && f.linie)) {
        const d = -GBFORM.abstand(GBFORM.band(GBFORM.kurve(f.linie, false, 0.3), f.b).P, p[0], p[1]);
        // (a mown path through the meadow may touch the gravel of its spring)
        assert.ok(
          d > (f.belag === 'gras' ? -0.15 : bach.b / 2 - 0.15),
          `${ort}/${id}: ${d.toFixed(2)} m from „${f.name}“`
        );
      }
    }
  }
});

test('nothing hides it: no hedge, no bed and no trunk beside it, a strip of grass on both sides', () => {
  for (const [ort, id] of HANG) {
    const { bach, D, items } = garten(ort, id),
      wo = `${ort}/${id}`,
      nah = P => Math.min(...bach.dicht.map(p => -GBFORM.abstand(P, p[0], p[1]))) - bach.b / 2;
    for (const it of items.filter(q => /^(hecke|beet)-frei$/.test(q.typ))) {
      const d = nah(GBFORM.welt(it, GBFORM.umriss(it.o.f, { q: 0.2 })));
      assert.ok(d > (it.typ === 'hecke-frei' ? 0.2 : 0.4), `${wo}: ${d.toFixed(2)} m to ${it.typ} (${it.st}) at ${it.x}, ${it.y}`); // prettier-ignore
    }
    for (const t of D.baeume) {
      const d = Math.min(...bach.dicht.map(p => Math.hypot(p[0] - t.x, p[1] - t.y))) - bach.b / 2;
      assert.ok(d > 0.5, `${wo}: ${t.id} stands ${d.toFixed(2)} m from it`);
    }
  }
});

test('its stones are those of the garden: grey in the Japanese one, warm limestone in the others', () => {
  const stein = (ort, id) => garten(ort, id).items.find(q => q.typ === 'wasserlauf-frei').o.stein;
  assert.equal(stein('steil', 'japanisch'), 'grau');
  assert.equal(stein('steil', 'wassergarten'), 'kalk');
});

test('no step is dug for it: it lies on the ground as it is', () => {
  for (const [ort, id] of HANG) {
    const { D, site, items } = garten(ort, id),
      erde = I => I.filter(q => /^boden/.test(q.typ)).map(q => JSON.stringify([q.typ, q.x, q.y, q.o]));
    const ohne = ENTWMOTOR.idee({ ...D, flaechen: D.flaechen.filter(f => f.art !== 'bach') }, site).items;
    assert.ok(erde(ohne).length, `${ort}/${id}: nothing level at all`);
    assert.deepEqual(erde(items), erde(ohne), `${ort}/${id}`);
  }
});

test('on level ground there is none, nor where small children play, nor in a garden that is not the planner’s', () => {
  assert.equal(garten('eben1800', 'wassergarten').bach, undefined);
  assert.equal(garten('steil', 'wassergarten', { wer: ['kinder'] }).bach, undefined);
  assert.equal(garten('steil', 'wassergarten', {}, { formen: false, ring: false }).bach, undefined);
});
