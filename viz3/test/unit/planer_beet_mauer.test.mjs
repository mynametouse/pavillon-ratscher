// A bed beside a retaining wall (F17, package 5): the soil of a bed is a net whose corners lie on the ground, so where a wall ran through its outline it hung across the wall like a cloth – brown
// patches on the concrete. Now a bed ends at the wall and goes on behind it as a bed of its own (grund/entwuerfe/entw_hang.js anMauern). Invented plots of the acceptance; pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { motor, hol, grundstueck, ideenOrt, DB, GBFORM } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await motor();
await hol('gbau/gb_innen.js');
await hol('gbau/gb_mehr.js');
const { FORMENREIN } = await hol('grund/formen/formen_rein.js');
const ORTE = fileURLToPath(new URL('../../../tools/planer/abnahme_orte.mjs', import.meta.url)),
  GARTEN = [['steil', 'modern'], ['steil', 'japanisch'], ['steil', 'mediterran'], ['hang', 'modern'], ['hang', 'landhaus']], // prettier-ignore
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
      beete = items.filter(q => q.typ === 'beet-frei').map(q => ({ q, P: GBFORM.welt(q, GBFORM.umriss(q.o.f)) })),
      // the middle of every wall, a point each 30 cm: it stands to the right of its line
      mauern = items.flatMap(q =>
        ((q.o.erd && q.o.erd.mauer) || []).map(m => {
          const dick = FORMENREIN.DICK[q.o.mauer] || FORMENREIN.DICK.trocken,
            M = m.p.map((p, i) => {
              const a = m.p[Math.max(0, i - 1)],
                b = m.p[Math.min(m.p.length - 1, i + 1)],
                l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
              return [p[0] + ((b[1] - a[1]) / l) * (dick / 2), p[1] - ((b[0] - a[0]) / l) * (dick / 2), p[3] - p[2]];
            });
          return {
            q,
            P: GBFORM.welt(
              q,
              M.map(p => [p[0], p[1]])
            ).map((p, i) => [p[0], p[1], M[i][2]]),
          };
        })
      );
    DA.set(k, { D, items, beete, mauern });
  }
  return DA.get(k);
}
// the points along a line, one each q metres (its ends left out: there the wall runs out in the ground)
const entlang = (P, q = 0.2) =>
  P.slice(1).flatMap((b, i) => {
    const a = P[i],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / q));
    return Array.from({ length: n }, (_, k) => [0, 1, 2].map(j => a[j] + ((b[j] - a[j]) * (k + 0.5)) / n));
  });

test('no bed lies in a wall', () => {
  let n = 0;
  for (const [ort, id] of GARTEN) {
    const { beete, mauern } = garten(ort, id);
    for (const m of mauern)
      for (const [x, y, h] of entlang(m.P)) {
        if (h < 0.15) continue;
        n++;
        for (const b of beete) {
          const tief = GBFORM.abstand(b.P, x, y);
          assert.ok(tief < 0.02, `${ort}/${id}: a bed of ${b.q.o.pflanzung} reaches ${tief.toFixed(2)} m into a wall ${h.toFixed(2)} m high at ${x.toFixed(1)}, ${y.toFixed(1)}`); // prettier-ignore
        }
      }
  }
  assert.ok(n > 300, `only ${n} places asked`);
});

test('nothing of it gets lost: it goes on at the foot and on top of the wall', () => {
  for (const [ort, id] of GARTEN) {
    const { D, beete } = garten(ort, id),
      // (beds in the middle of a lawn are laid by themselves, the plan counts them the same way)
      soll = [...D.grund.filter(g => g.art !== 'saum'), ...D.beete.filter(b => b.art !== 'gehoelz' && !b.flaeche)].reduce((s, b) => s + b.m2, 0), // prettier-ignore
      ist = beete.reduce((s, b) => s + GBFORM.inhalt(b.P), 0);
    assert.ok(ist > 0.86 * soll, `${ort}/${id}: ${Math.round(ist)} of ${Math.round(soll)} m² of beds`);
    for (const b of beete) assert.ok(GBFORM.inhalt(b.P) > 0.4, `${ort}/${id}: a bed of ${GBFORM.inhalt(b.P).toFixed(2)} m²`); // prettier-ignore
  }
});
