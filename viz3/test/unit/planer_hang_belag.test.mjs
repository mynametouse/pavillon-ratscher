// Paving beside a retaining wall (F17, package 5): a level place was dug 35 cm larger all round than what is laid there, so between the slabs of a terrace and the wall that holds it ran a strip of
// grass no mower reaches, 28 to 39 m of it in one garden. Now the paving goes up to the wall (grund/entwuerfe/entw_hang.js ebenen). Invented plots of the acceptance; pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { motor, hol, grundstueck, ideenOrt, DB, GBFORM } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await motor();
await hol('gbau/gb_innen.js');
await hol('gbau/gb_mehr.js');
const ORTE = fileURLToPath(new URL('../../../tools/planer/abnahme_orte.mjs', import.meta.url)),
  GARTEN = [['steil', 'modern'], ['steil', 'familiengarten'], ['hang', 'tafelgarten'], ['hang', 'modern']], // prettier-ignore
  DA = new Map();
function garten(ort, id) {
  const k = ort + id;
  if (!DA.has(k)) {
    const P = grundstueck(JSON.parse(execFileSync(process.execPath, ['--no-warnings', ORTE, ort], { maxBuffer: 1 << 28 }))), // prettier-ignore
      site = ideenOrt(P);
    globalThis.GRUNDSTUECK = P;
    const L = ENTWURF.lies(site, {}),
      { K } = ENTVORLAGEN.fuer(L, {}).find(q => q.K.id === id),
      D = ENTWURF.zeichne(L, K, {}, { ...ENTWMOTOR.haken(site, DB), versuche: 1, streng: true }),
      { items } = ENTWMOTOR.idee(D, site),
      als = re => items.filter(q => re.test(q.typ) && q.o && q.o.f).map(q => ({ q, P: GBFORM.welt(q, GBFORM.umriss(q.o.f)) })); // prettier-ignore
    DA.set(k, { site, items, belag: als(/^(platz-frei|terrasse)/), ebenen: als(/^boden-eben/) });
  }
  return DA.get(k);
}
// every wall in pieces: its middle, its length and how high it is there
const mauern = items =>
  items.flatMap(q =>
    ((q.o && q.o.erd && q.o.erd.mauer) || []).flatMap(m => {
      const W = GBFORM.welt(q, m.p.map(p => [p[0], p[1]])); // prettier-ignore
      return W.slice(1).map((b, i) => ({
        p: [(W[i][0] + b[0]) / 2, (W[i][1] + b[1]) / 2],
        l: Math.hypot(b[0] - W[i][0], b[1] - W[i][1]),
        h: (m.p[i][3] - m.p[i][2] + m.p[i + 1][3] - m.p[i + 1][2]) / 2,
      }));
    })
  );

test('the paving reaches the wall that holds it: no strip of grass in between', () => {
  for (const [ort, id] of GARTEN) {
    const { items, belag } = garten(ort, id);
    let nah = 0,
      streifen = 0;
    for (const w of mauern(items)) {
      if (w.h < 0.2) continue;
      const d = Math.min(...belag.map(b => -GBFORM.abstand(b.P, ...w.p)));
      if (d < 0.12) nah += w.l;
      else if (d < 0.6) streifen += w.l;
    }
    assert.ok(nah > 8, `${ort}/${id}: only ${nah.toFixed(1)} m of wall at the paving`);
    assert.ok(
      streifen < 0.25 * nah,
      `${ort}/${id}: ${streifen.toFixed(1)} m of wall with a strip, ${nah.toFixed(1)} m without`
    );
  }
});

test('at the house nothing opens between the terrace and the wall: the level ground goes on into it', () => {
  for (const [ort, id] of GARTEN) {
    const { site, items, ebenen } = garten(ort, id),
      T = items.find(q => q.st === 'terrasse' && q.o && q.o.f),
      P = GBFORM.welt(T, GBFORM.umriss(T.o.f));
    let n = 0;
    for (const b of site.buildings)
      for (let i = 0; i < b.foot.length; i++) {
        const [a, c] = [b.foot[i], b.foot[(i + 1) % b.foot.length]],
          l = Math.hypot(c[0] - a[0], c[1] - a[1]);
        for (let t = 0.15; t < l; t += 0.3) {
          const p = [0, 1].map(j => a[j] + ((c[j] - a[j]) * t) / l),
            raus = [1, -1].map(s => [p[0] + ((c[1] - a[1]) / l) * 0.45 * s, p[1] - ((c[0] - a[0]) / l) * 0.45 * s]);
          // (only where the terrace lies before it)
          if (!raus.some(q => GBFORM.abstand(P, ...q) > 0)) continue;
          n++;
          assert.ok(ebenen.some(e => GBFORM.abstand(e.P, ...p) > -0.02), `${ort}/${id}: a gap before the house at ${p.map(v => v.toFixed(1))}`); // prettier-ignore
        }
      }
    assert.ok(n > 5, `${ort}/${id}: the terrace does not lie at the house`);
  }
});
