// „Bestand darf sich ändern“ (V65): which building of today stands where in a new garden is settled before one is drawn (gbau/gb_umzug.js), then the design engine draws all of its templates
// on the plot as it is then – up to V64 an older generator did it, and the newest templates were missing there. Falko, 20.12.2026, 11:18: „das Holzhaus nicht, die Garage schon grundsätzlich, das
// Betonfundament der Garage aber nicht, der Bungalow nicht und auch nicht der Wohnwagen bzw. Carport.“ Run: node --test viz3/test/unit/gb_umzug.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GBUMZUG } from '../../src/gbau/gb_umzug.js';
import { GBVORDAT } from '../../src/gbau/gb_vor_daten.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBIDEEN } from '../../src/gbau/gb_ideen.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBLASTHILF } from '../../src/gbau/gb_last_hilf.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import { GGORT } from '../../src/gg/gg_ort.js';
import { ENTORTE } from '../../src/entwurf/entwurf_orte.js';
import { ENTVORLAGEN } from '../../src/entwurf/entwurf_vorlagen.js';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { ENTWLAGE } from '../../src/grund/entwuerfe/entw_lage.js';
import { ENTWMOTOR } from '../../src/grund/entwuerfe/entw_motor.js';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js';
import { STANDORT } from '../../src/grund/klima/standort.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
const J = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')),
  P = '../../extra/pflanzen/dist/gartenplaner/',
  PFL = J(P + 'pflanzen.json'),
  DB = GPMODEL.index({ pflanzen: { ...PFL, arten: [...PFL.arten, ...ARTENNEU.arten] }, regeln: J(P + 'regeln.json'), gilden: J(P + 'gilden.json') }), // prettier-ignore
  S0 = J('./fixtures/garten_site0_echt.json'),
  ACHSE = 23.457,
  [c, s] = [Math.cos((ACHSE * Math.PI) / 180), Math.sin((ACHSE * Math.PI) / 180)],
  WIE = { nach: (x, y) => [-1.2298 + x * c + y * s, -0.7766 - x * s + y * c], achse: ACHSE, ...GGORT.RATSCHER },
  // the settings as they are preset (gg/gg_ideen.js UMBAU_VOR), the places for the garage of the proposals of the 25th
  VOR = { garage: ['versetzen', 'abreissen', 'farbe'], werkstatt: ['versetzen', 'farbe'], holzhaus: ['anbau', 'farbe'], bungalow: ['anbau', 'farbe'], carport: ['anbau', 'farbe'], greenhouse: ['versetzen', 'abreissen'], washhouse: ['versetzen', 'abreissen', 'farbe'] }, // prettier-ignore
  plaetze = ['neben', 'gang', 'fluegel'].map(v => ({ v, m: GBVORDAT.GARAGE[v].slice(0, 2), h: GBVORDAT.GARAGE[v][2] })), // (as gg/gg_ideen.js umzug reads them)
  plan = (anders = {}, dazu = {}) => GBUMZUG.plan(S0, { darf: { ...VOR, ...anders }, plaetze, dazu }),
  fuss = (S, k) => S.buildings.filter(b => b.key === k).map(b => b.foot);
GBIDEEN.dinge = GGDATEN;
STANDORT.hier({ ort: { ...GGORT.RATSCHER, bundesland: 'TH' } });

test('as preset: the garage goes to the back, its slab stays, all other houses stand where they stand', () => {
  const alt = JSON.stringify(S0),
    A = plan(),
    S = GBUMZUG.ort(S0, A),
    [z] = A.zieht;
  assert.deepEqual([A.zieht.length, z.key, A.weg, A.anbau, A.platte], [1, 'garage', [], [], true]);
  assert.equal(JSON.stringify(S0), alt, 'the plot of today is not touched');
  for (const k of ['werkstatt', 'holzhaus', 'bungalow', 'carport', 'washhouse', 'greenhouse']) assert.deepEqual(fuss(S, k), fuss(S0, k), k); // prettier-ignore
  // it has its size, stands on the plot, clear of every other house and tree, at the workshop
  const [f] = fuss(S, 'garage'),
    [f0] = fuss(S0, 'garage');
  assert.ok(Math.abs(GBFORM.inhalt(f) - GBFORM.inhalt(f0)) < 0.1);
  assert.equal(GBUMZUG.geht(S, 'garage', f), '');
  for (const p of f) assert.ok(GBFORM.abstand(S0.boundary, p[0], p[1]) > 0.3);
  for (const b of S.buildings) if (b.key !== 'garage') assert.ok(!GBREGELN.overlap(f, b.foot), b.name);
  assert.ok(
    Math.min(
      ...fuss(S0, 'werkstatt')
        .flat()
        .map(p => Math.hypot(p[0] - z.cx - z.dx, p[1] - z.cy - z.dy))
    ) < 9
  );
  // its door came along: right before its wall, on free ground
  const d = S.doors.find(q => q.key === 'garage');
  assert.ok(Math.abs(GBFORM.abstand(f, d.x, d.y)) < 0.2 && GBFORM.abstand(f, d.ax, d.ay) < -1);
  assert.ok(!S.buildings.some(b => GBFORM.drin(b.foot, d.ax, d.ay)));
  assert.equal(S.doors.length, S0.doors.length);
  // … and the ground before it stays open
  const [v] = S.vorTor;
  assert.ok(S.vorTor.length === 1 && GBFORM.drin(v.P, d.ax, d.ay) && GBFORM.inhalt(v.P) > 12);
  assert.ok(
    !S.buildings.some(b =>
      GBREGELN.overlap(
        v.P.map(p => [p[0] + 0.05 * Math.sign(d.ax - d.x), p[1]]),
        b.foot
      )
    )
  );
  assert.equal(GBUMZUG.ort(S0, plan({ garage: ['farbe'] })).vorTor, undefined);
  assert.deepEqual(S.platte, GBUMZUG.PLATTE);
  // it says what changed, and what is gained by it, with what was measured
  assert.match(
    A.worte[0].satz,
    /^Sie steht jetzt hinten .*Am alten Platz endete der Blick von der Terrasse nach \d+ m, jetzt reicht er \d+ m weit\./
  );
  const mit = plan({}, { garage: GBVORDAT.LISTE.find(q => q.id === 'garage').dazu }).worte[0].satz;
  assert.match(mit, /weit\. Nicht im Preis: die Gehwegplatten unter der Garage, rund \d+ bis \d\.\d{3} €\.$/);
  const [vorher, nachher] = A.worte[0].satz
      .match(/nach (\d+) m, jetzt reicht er (\d+) m/)
      .slice(1)
      .map(Number),
    T = GBUMZUG.terrasse(S0);
  assert.ok(nachher > vorher + 8 && Math.abs(GBUMZUG.sicht(S0, T.p, [z.cx, z.cy]) - vorher) < 0.6 && Math.abs(GBUMZUG.sicht(S, T.p, [z.cx, z.cy]) - nachher) < 0.6); // prettier-ignore
});

test('nothing is done that the settings do not allow', () => {
  const nichts = plan({ garage: [], holzhaus: [], bungalow: [], carport: [] });
  assert.deepEqual([nichts.zieht, nichts.weg, nichts.anbau, nichts.worte], [[], [], [], []]);
  assert.equal(GBUMZUG.ort(S0, nichts), S0);
  const weg = plan({ garage: ['abreissen'] });
  assert.deepEqual([weg.zieht, weg.weg, weg.platte], [[], ['garage'], true]);
  assert.ok(!fuss(GBUMZUG.ort(S0, weg), 'garage').length);
  // no good place for it, and it may not go: it stays
  assert.deepEqual(GBUMZUG.plan(S0, { darf: { garage: ['versetzen'] }, plaetze: [{ v: 'x', m: [-3, 13], h: 0 }] }).zieht, []); // prettier-ignore
  // the garage stays: then one new roof at a house, three metres from the border, its back on the wall
  const bleibt = plan({ garage: ['farbe'] }),
    [a] = bleibt.anbau;
  assert.deepEqual(
    [bleibt.zieht, bleibt.weg, bleibt.anbau.length, a.typ, a.o.an],
    [[], [], 1, 'anbau-veranda', 'holzhaus']
  );
  for (const p of a.foot) assert.ok(GBFORM.abstand(S0.boundary, p[0], p[1]) >= 3);
  assert.ok(!S0.buildings.some(b => b.key !== 'holzhaus' && GBREGELN.overlap(a.foot, b.foot)));
  assert.match(bleibt.worte[0].satz, /angebaut/);
  // a shed where somebody has allowed one
  assert.deepEqual(
    plan({ werkstatt: ['schuppen'] }).anbau.map(q => [q.typ, q.key]),
    [['anbau-raum', 'werkstatt']]
  );
});

test('all sixteen templates on that plot, by the same engine: the slab has its pergola, no adviser warns, and the first sentence says what moved', () => {
  for (const [was, A, mind] of [
    ['the garage at the back', plan(), 16],
    ['a covered terrace at the wooden house', plan({ garage: ['farbe'] }), 3],
  ]) {
    // prettier-ignore
    const site = { ...GGORT.ort(GBUMZUG.ort(S0, A), WIE), boden: J('./fixtures/garten_boden_echt.json') },
      L = ENTWURF.lies(site, {}),
      haken = ENTWMOTOR.haken(site, DB),
      recht = ENTWLAGE.recht(DB, 'TH'),
      V = ENTWURF.liste(L, {}).slice(0, mind);
    if (mind > 3) assert.deepEqual(V.map(a => a.K.id).sort(), ENTVORLAGEN.LISTE.filter(v => !v.passt || v.passt(L)).map(v => v.id).sort()); // prettier-ignore
    assert.ok(V.length === mind, was + ': ' + V.length);
    for (const { K } of V) {
      const D = ENTWURF.zeichne(L, K, {}, { ...haken, streng: true, versuche: 1 });
      assert.ok(D && D.guete.punkte >= 74, `${was}, ${K.id}: ${D && D.guete.punkte}`);
      const I = ENTWMOTOR.idee(D, site);
      if (A.platte) {
        const m = GBFORM.mitte(site.belag.find(b => b.id === 'platte').P),
          p = I.items.filter(it => it.st === 'ent-platte');
        assert.deepEqual(p.map(it => it.typ), ['pergola', 'ding'], K.id); // prettier-ignore
        for (const it of p) assert.ok(Math.hypot(it.x - m[0], it.y - m[1]) < 0.1, `${K.id}: ${it.typ} in the middle of the slab`); // prettier-ignore
        const last = GBLASTHILF.plan('pergola', GBKAT.opts('pergola', p[0].o)).vor;
        assert.equal(last.stufe, 0, `${K.id}: snow and storm do not harm the pergola (${last.eta.toFixed(2)})`);
        assert.ok(
          D.text.warum.some(w => w.was === 'Pergola' && /Betonplatte/.test(w.satz)),
          K.id
        );
      }
      for (const b of site.buildings) assert.ok(!(I.pflanzen || []).some(q => GBFORM.drin(b.foot, q.x, q.y)), `${K.id}: a plant in ${b.name}`); // prettier-ignore
      // before its gate: open ground, no bed, no trunk, nothing that stands there
      for (const v of site.vorTor || []) {
        const da = [...I.items.filter(it => it.typ === 'ding'), ...(I.pflanzen || [])].filter(q => GBFORM.drin(v.P, q.x, q.y)); // prettier-ignore
        assert.deepEqual(da.map(q => q.typ || q.id), [], K.id + ': before the gate'); // prettier-ignore
        const vor = D.flaechen.find(f => f.tor),
          k = L.R.zelle(...L.R.lok(...v.m));
        assert.ok(vor && vor.m2 > 8 && D.art[k] === vor.nr, K.id + ': open ground before the gate');
      }
      const warnt = GBIDEEN.pruefe(I, site, recht, { alter: [0, 10] }).filter(w => w.lvl === 'warn');
      assert.deepEqual(warnt.map(w => w.k + ': ' + w.text), [], `${was}, ${K.id}`); // prettier-ignore
      assert.equal(D.text.warum[0].satz, A.worte[0].satz);
      assert.ok(ENTORTE.formen(D, 0).length === 1 && ENTORTE.bei(D, ...GBFORM.mitte(ENTORTE.formen(D, 0)[0].P)).i === 0, 'the window marks it in the plan'); // prettier-ignore
    }
  }
});
