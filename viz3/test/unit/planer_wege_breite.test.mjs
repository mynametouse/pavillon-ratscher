// The ways of a garden in 3D are the ways of its drawing: as wide as they are drawn, from the gate on, and none of them runs through a wall (entwurf/entwurf_dinge.js drinnen, hinein)
import test from 'node:test';
import assert from 'node:assert/strict';
import { FELD, BODEN } from '../../extra/entwurf/gelaende.mjs';
import { motor, DB, GBFORM } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await motor();
function garten(ort, id) {
  const s = FELD[ort](),
    site = { ...s, land: 'BY', formen: true, ort: { ...s.ort, bundesland: 'BY', boden: BODEN.lehm } },
    L = ENTWURF.lies(site, {}),
    { K } = ENTVORLAGEN.fuer(L, {}).find(q => q.K.id === id),
    D = ENTWURF.zeichne(L, K, {}, { ...ENTWMOTOR.haken(site, DB), versuche: 1, streng: true });
  return { D, site, wege: ENTWMOTOR.idee(D, site).items.filter(q => q.typ === 'weg-frei') };
}
const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('a way that runs straight from the gate to the door keeps its width, and ends inside the border', () => {
  for (const [ort, id] of [
    ['hang400-auf15', 'naturgarten'],
    ['hang400-ab12', 'landhaus'],
    ['hang400-ab12', 'modern'],
  ]) {
    const { D, site, wege } = garten(ort, id),
      weg = D.flaechen.find(f => f.art === 'weg' && f.linie && weit(f.linie[0], site.gate) < 0.5),
      ende = weg.linie[weg.linie.length - 1],
      it = wege.find(q => GBFORM.welt(q, q.o.f.p).some(p => weit(p, ende) < 0.2));
    assert.ok(it.o.f.b > weg.b - 0.05, `${ort} ${id}: ${it.o.f.b} m instead of ${weg.b} m`);
    for (const p of GBFORM.umriss(it.o.f, it.o))
      assert.ok(GBFORM.abstand(site.boundary, it.x + p[0], it.y + p[1]) > 0, `${ort} ${id}: in the street`);
  }
});

test('no way runs through a house, not even where it is led between the house and its garage', () => {
  for (const [ort, id] of [
    ['hang', 'wassergarten'],
    ['hang', 'tafelgarten'],
    ['dreieck', 'modern'],
    ['hinten', 'kiesgarten'],
  ]) {
    const { site, wege } = garten(ort, id);
    for (const q of wege) {
      const L = GBFORM.welt(q, q.o.f.p);
      for (const p of GBFORM.umriss(q.o.f, q.o).map(p => [q.x + p[0], q.y + p[1]])) {
        // (close to the wall it ends, at a door or at the terrace)
        if (Math.min(weit(p, L[0]), weit(p, L[L.length - 1])) < 1) continue;
        const tief = Math.max(...site.buildings.map(b => GBFORM.abstand(b.foot, p[0], p[1])));
        assert.ok(tief < 0.03, `${ort} ${id}: a way of ${q.o.belag} lies ${tief.toFixed(2)} m in the house`);
      }
    }
  }
});
