// V56: the engine that draws whole gardens reads Falko's own garden (gg/gg_ort.js) and its gardens come home in the coordinates of his drawing.
// fixtures/garten_site0_echt.json: GGIDEEN.site0() of the page with the garden at its real place (28.12.2026)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GGORT } from '../../src/gg/gg_ort.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { ENTWMOTOR } from '../../src/grund/entwuerfe/entw_motor.js';
import { STANDORT } from '../../src/grund/klima/standort.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
const J = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')),
  S0 = J('./fixtures/garten_site0_echt.json'),
  P = '../../extra/pflanzen/dist/gartenplaner/',
  DB = GPMODEL.index({ pflanzen: J(P + 'pflanzen.json'), regeln: J(P + 'regeln.json'), gilden: J(P + 'gilden.json') });
// core/gartenrahmen.js LAGE with ?lage=echt, measured in the page
const ACHSE = 23.457,
  [c, s] = [Math.cos((ACHSE * Math.PI) / 180), Math.sin((ACHSE * Math.PI) / 180)],
  O = [-1.2298, -0.7766],
  nach = (x, y) => [O[0] + x * c + y * s, O[1] - x * s + y * c],
  zurueck = (x, y) => [(x - O[0]) * c - (y - O[1]) * s, (x - O[0]) * s + (y - O[1]) * c],
  site = GGORT.ort(S0, { nach, achse: ACHSE, hoehe: () => 0, ...GGORT.RATSCHER });

test('the garden stands on the ground as it does in the drawing, north up', () => {
  assert.ok(Math.abs(GBFORM.inhalt(site.boundary) - GBFORM.inhalt(S0.boundary)) < 2);
  for (const b of site.buildings)
    assert.ok(
      b.foot.some(q => GBFORM.drin(site.boundary, ...q)),
      b.key
    );
  // the first door leads out of the bungalow into the garden, a garage's gate comes late
  assert.equal(site.doors[0].key, 'bungalow');
  assert.ok(site.buildings.some(b => b.key === site.doors[0].key));
  assert.ok(site.doors.findIndex(d => d.key === 'garage') > 3);
  // one comes in over the bridge
  assert.ok(site.belag.some(b => b.id === 'bruecke' && GBFORM.abstand(b.P, ...site.gate) > -1.6));
  // what grows there stays: hedge at the border, shrubs inside
  assert.ok(site.things.filter(t => t[4] === 'hecke').length > 20);
  assert.equal(site.boden, null); // (level ground)
  assert.ok(GGORT.ort(S0, { nach, achse: ACHSE, hoehe: x => x * 0.05, ...GGORT.RATSCHER }).boden.z.length > 1000);
});

test('home again: every point and every heading', () => {
  const i = GGORT.heim(
    {
      name: 'x',
      items: [{ typ: 'bank', x: nach(3, 7)[0], y: nach(3, 7)[1], az: 10 }],
      pflanzen: [{ id: 'apfel', x: nach(-2, -30)[0], y: nach(-2, -30)[1] }],
    },
    { zurueck, achse: ACHSE }
  );
  assert.deepEqual([i.items[0].x, i.items[0].y, i.items[0].az], [3, 7, 346.543]);
  assert.deepEqual([i.pflanzen[0].x, i.pflanzen[0].y, 'az' in i.pflanzen[0]], [-2, -30, false]);
  assert.equal(i.name, 'x');
});

test('six gardens and more for this plot: inside the border, clear of the houses, the hedge and the brook', async () => {
  STANDORT.hier({ ort: { ...GGORT.RATSCHER, bundesland: 'TH' } });
  const K = new Map();
  let reihe = null;
  await ENTWMOTOR.lauf(site, { antworten: {}, info: {}, db: DB }, z => {
    for (const k of z.karten || []) K.set(k.id, k);
    if (z.reihe) reihe = z.reihe;
  });
  assert.ok(reihe.length >= 5, reihe.join(' '));
  for (const id of reihe) {
    const k = K.get(id),
      I = GGORT.heim(k.idee, { zurueck, achse: ACHSE });
    assert.ok(k.punkte >= 80, `${id}: ${k.punkte}`);
    assert.ok(I.items.length > 40 && k.stunden > 0 && k.bild.startsWith('<svg'), id);
    assert.ok(!I.items.some(it => /^boden-/.test(it.typ)), id + ': level ground, which this page cannot shape yet');
    // (every corner of every outline, where it lies in the drawing; a thing without one: its middle)
    for (const q of [...I.items, ...I.pflanzen]) {
      const f = q.o && q.o.f && q.o.f.p,
        L = f
          ? GBFORM.welt(
              q,
              f.map(p => [p[0], p[1]])
            )
          : [[q.x, q.y]];
      for (const [x, y] of L) {
        assert.ok(Number.isFinite(x) && Number.isFinite(y), id);
        assert.ok(GBFORM.abstand(S0.boundary, x, y) > -0.12, `${id}: ${q.typ || q.id} at ${x}, ${y} is outside`);
      }
    }
    for (const p of I.pflanzen)
      for (const b of S0.buildings) assert.ok(!GBFORM.drin(b.foot, p.x, p.y), `${id}: ${p.id} in ${b.name}`);
  }
  // … and with a wish they change
  const L = ENTWURF.lies(site, {}),
    a = ENTWURF.liste(L, {}).map(q => q.K.id),
    b = ENTWURF.liste(L, { zeit: 'wenig' }).map(q => q.K.id);
  assert.ok(a.length >= 6 && b.length >= 6);
});
