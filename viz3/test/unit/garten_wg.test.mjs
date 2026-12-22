// echt-bauen: the winter garden at a gable (gbau/gb_wg.js) and its building plan (gbau/gb_wg_plan.js) – that it fits under the house's
// verge without cutting anything, that every piece rests on something when it is set, and that the plan keeps the laws of the contract
// (docs/plans/auftraege/echt-bauen.md). Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBWG } from '../../src/gbau/gb_wg.js';
import { GBWGPLAN } from '../../src/gbau/gb_wg_plan.js';
import { GBAUFBAU } from '../../src/gbau/gb_aufbau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';

const kiste = GBWGPLAN.kiste,
  // a gable as the bungalow's: ridge of the verge at 3.00 m, slope 0.42, half a metre of overhang, a door in the middle
  WIRT = {
    art: 'giebel',
    vor: 0.5,
    uk: [
      [-2.95, 3 - 0.42 * 2.95],
      [0, 3],
      [2.95, 3 - 0.42 * 2.95],
    ],
    first: { x: 0, z: 3, tan: 0.42 },
    wandOk: 2.15,
    oeff: [
      { a: -0.4, b: 0.4, s: 0.12, h: 2.02, tuer: true },
      { a: -1.32, b: -0.62, s: 1, h: 1.8, tuer: false },
    ],
  },
  bau = o =>
    GBBAU.build(
      o.typ || 'anbau-wintergarten',
      Object.assign({ an: 'bungalow', traufe: 1.96, form: 'giebel', wirt: WIRT, w: 3.6, d: 3.1 }, o)
    ),
  VARIANTEN = [
    {},
    { wgdach: 'vsg' },
    { wgwand: 'glas' },
    { wgwand: 'steg' },
    { wgbruest: 'ohne' },
    { wgboden: 'dielen' },
    { wgboden: 'kies' },
    { w: 3.2, d: 2.2 },
    { w: 4.2, d: 4 },
    { regen: false },
    // a closed room of the same frame
    { typ: 'anbau-raum' },
    { typ: 'anbau-raum', fenster: 'zwei', deck: 'schindel', w: 3, d: 2.4 },
    { typ: 'anbau-raum', fenster: 'keine', deck: 'pappe', w: 2.4, d: 1.8 },
    { typ: 'anbau-raum', fenster: 'band', tuer: 'doppel', w: 4.2, d: 3 },
    // a porch and a veranda on posts
    { typ: 'anbau-vordach', w: 3, d: 1.8 },
    { typ: 'anbau-vordach', w: 3.6, d: 3, deck: 'glas' },
    { typ: 'anbau-veranda', w: 3.6, d: 2.4 },
    { typ: 'anbau-veranda', w: 3.6, d: 3.2, deck: 'schindel' },
    { typ: 'anbau-veranda', w: 4.4, d: 2.8, gelaender: false },
  ],
  abstand = (a, b) => Math.max(a[0] - b[1], b[0] - a[1], a[2] - b[3], b[2] - a[3], a[4] - b[5], b[4] - a[5]);

test('a saddle roof fits under the verge with headroom, or the winter garden gets narrower, or it does not fit at all', () => {
  const f = GBWG.passt(WIRT, 3.6);
  assert.ok(f && f.w === 3.6 && f.mitte >= 2.4 && f.seite >= 1.7, JSON.stringify(f));
  // the highest point of its skin stays 8 cm under the verge
  assert.ok(Math.abs(3 - f.z - 0.08) < 1e-9);
  const niedrig = JSON.parse(JSON.stringify(WIRT));
  niedrig.uk = niedrig.uk.map(([x, z]) => [x, z - 0.2]);
  niedrig.first.z -= 0.2;
  const g = GBWG.passt(niedrig, 4.6);
  assert.ok(g && g.w < 4.6 && g.seite >= 1.55, 'a lower house takes a narrower one: ' + JSON.stringify(g));
  niedrig.uk = niedrig.uk.map(([x, z]) => [x, z - 0.6]);
  niedrig.first.z -= 0.6;
  assert.equal(GBWG.passt(niedrig, 3.6), null);
  assert.equal(GBWG.passt({ art: 'traufe', uk: [[0, 2]] }, 3.6), null);
});

test('nothing of it reaches into the house or its overhang, in every variant', () => {
  for (const o of VARIANTEN) {
    const B = bau(o),
      tag = JSON.stringify(o) + ': ';
    assert.equal(B.facts.anbau.form, 'giebel', tag);
    assert.equal(B.facts.anbau.ueber, false, tag);
    for (const p of B.parts) {
      const k = kiste([p]),
        s0 = k[2] + B.o.d / 2;
      assert.ok(s0 > -1e-6, tag + p.m + ' reaches into the wall');
      // under the overhang (but the flashing on the wall itself): below the verge at every corner
      if (s0 < WIRT.vor && s0 > 0.02) {
        const ecken =
          p.t === 'prism' && p.ax === 'y'
            ? p.poly
            : p.t === 'stab'
              ? [p.von, p.bis].map(q => [q[0], q[2]])
              : [k[0], k[1]].map(x => [x, k[5]]);
        for (const [x, z] of ecken)
          assert.ok(z <= 3 - 0.42 * Math.abs(x) - 0.02, `${tag}${p.m} at x ${x} reaches ${z}`);
      }
    }
    // headroom: under the ridge purlin and at the sides
    assert.ok(B.facts.anbau.mitte >= 2.05 && B.facts.anbau.licht >= 1.55, tag + 'headroom ' + JSON.stringify(B.facts.anbau));
  }
});

test('the building plan: every piece once, everything rests on something, helpers go again, the sum is the finished building', () => {
  for (const o of VARIANTEN) {
    const B = bau(o),
      W = B.werk(),
      T = new Map(W.teile.map(t => [t.id, t])),
      tag = JSON.stringify(o) + ': ',
      da = new Map(),
      wieoft = new Map();
    assert.equal(T.size, W.teile.length, tag + 'ids are unique');
    assert.equal(new Set(W.schritte.map(s => s.id)).size, W.schritte.length, tag + 'step ids are unique');
    W.schritte.forEach((s, i) => {
      assert.equal(s.nr, i + 1);
      for (const k of ['titel', 'was', 'achten', 'fehler'])
        assert.ok(s[k] && s[k].length > 3, `${tag}${s.id} says ${k}`);
      assert.ok(s.werkzeug.length && s.griffe.length && s.minuten > 0 && s.leute >= 1, tag + s.id);
      for (const id of s.nimmt) assert.ok(da.delete(id), `${tag}${s.id} takes ${id} away`);
      const neu = s.setzt.map(id => {
        assert.ok(T.has(id), `${tag}${s.id} sets the unknown ${id}`);
        wieoft.set(id, (wieoft.get(id) || 0) + 1);
        return T.get(id);
      });
      for (const t of neu) {
        const k = kiste(t.p),
          andere = [...da.values(), ...neu.filter(e => e !== t)];
        if (k[4] > 0.03)
          assert.ok(
            k[2] < -B.o.d / 2 + 0.06 || andere.some(e => abstand(k, kiste(e.p)) <= 0.03),
            `${tag}${s.id}: ${t.id} hangs in the air`
          );
        if (t.kg > 25 || (t.mass && t.lager === 'holz' && t.mass[2] > 300))
          assert.ok(s.leute >= 2, `${tag}${t.id} needs two`);
      }
      for (const t of neu) da.set(t.id, t);
      for (const g of s.griffe) {
        assert.ok(g.wer >= 0 && g.wer <= 3 && g.an.length === 3 && g.dauer > 0, tag + s.id);
        assert.ok(!g.teil || T.has(g.teil), `${tag}${s.id} handles the unknown ${g.teil}`);
      }
    });
    for (const t of W.teile) {
      assert.equal(wieoft.get(t.id), 1, `${tag}${t.id} is set once`);
      assert.equal(da.has(t.id), !t.hilf, `${tag}${t.id} stays or goes`);
    }
    // the door leaves hang from B.doors in the finished building
    assert.equal(
      W.teile.filter(t => !t.hilf && !t.tuer).reduce((n, t) => n + t.p.length, 0),
      B.parts.length,
      tag + 'the sum of the pieces is the building'
    );
    assert.equal(W.teile.filter(t => t.tuer).length, B.doors.length);
  }
});

test('the carrying order: footings, sills, posts, plates, purlin, rafters, roof', () => {
  const W = bau({}).werk(),
    nr = id => W.schritte.find(s => s.setzt.includes(id)).nr;
  const reihe = [
    'fund-l1',
    'schwelle-l',
    'pfosten-l1',
    'raehm-l',
    'firstpfette',
    'sparren-l1',
    'platte-l1',
    'profil-l1',
    'fluegel-l00',
    'bodenplatte-0-0',
  ].map(nr);
  for (let i = 1; i < reihe.length; i++) assert.ok(reihe[i] >= reihe[i - 1], 'order ' + reihe.join(' '));
  // the props go only once the panels brace the frame
  assert.ok(W.schritte.find(s => s.nimmt.includes('stuetze-v1')).setzt.some(id => id.startsWith('steif-')));
});

test('the phases and the list know it: names of its own, prices for its panels, no building without a verge to fit', () => {
  const P = GBAUFBAU.phasenVon(bau({}));
  assert.ok(P.length >= 6 && P.some(p => /Firstpfette/.test(p.text)), P.map(p => p.name).join(', '));
  const S = GBLISTE.summe(bau({}));
  assert.ok(S.alles > 1500 && S.alles < 9000 && S.eigen < S.alles, JSON.stringify([S.alles, S.eigen]));
  // glass costs more than twin-wall panels
  assert.ok(GBLISTE.summe(bau({ wgdach: 'vsg', wgwand: 'glas' })).alles > S.alles + 1000);
  // options: only known ones pass
  const o = GBKAT.opts('anbau-wintergarten', {
    an: 'bungalow',
    traufe: 1.96,
    form: 'giebel',
    wirt: WIRT,
    wgdach: 'gold',
    wgwand: 'steg',
  });
  assert.notEqual(o.wgdach, 'gold');
  assert.equal(o.wgwand, 'steg');
});
