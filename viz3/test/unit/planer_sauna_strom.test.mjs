// A sauna with an electric heater beside the one with a wood stove (gbau/gb_katalog.js wahl „ofen“; F17, package 5): no flue, no sparks, no chimney sweep, and a cable somebody who may do it connects.
// Most garden saunas in Germany are heated like that, and on a small plot it is the only one that fits: a wood stove keeps five metres from every building.
// Whoever has chosen nothing keeps the wood stove, in every list and every step. Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBINNEN } from '../../src/gbau/gb_innen.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBAUFBAU } from '../../src/gbau/gb_aufbau.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { VSKERN } from '../../src/vs/vs_kern.js';
import { RECHT } from '../../src/grund/klima/recht.js';
const TYPEN = ['sauna', 'sauna-veranda'],
  STROM = { ofen: 'strom' },
  groessen = T => [
    {},
    { w: T.lim.w[0], d: T.lim.d[0], h: T.lim.h[0] },
    { w: T.lim.w[1], d: T.lim.d[1], h: T.lim.h[1] },
    { tuerpos: 'rechts' },
  ],
  hoch = P =>
    Math.max(...P.map(p => (p.t === 'box' ? p.a[5] : p.c ? p.c[2] + (p.ax === 'z' ? p.len / 2 : p.r || 0) : 0)));

test('without a choice a sauna is what it was: a wood stove with its flue', () => {
  for (const typ of TYPEN) {
    const A = GBBAU.build(typ, {}),
      B = GBBAU.build(typ, { ofen: 'holz' });
    assert.equal(JSON.stringify(A.parts), JSON.stringify(B.parts));
    assert.equal(JSON.stringify(A.list), JSON.stringify(B.list));
    assert.ok(A.facts.feuer && A.extra.flue && !A.facts.strom);
    assert.ok(A.parts.some(p => p.bt === 'Ofenrohr'));
    // … and both are offered
    const w = (GBKAT.typ(typ).wahl || []).find(e => e.k === 'ofen');
    assert.deepEqual(
      w.opt.map(q => q.id),
      ['holz', 'strom']
    );
    assert.equal(GBKAT.opts(typ, { ofen: 'gas' }).ofen, 'holz');
  }
});

test('with an electric heater nothing goes through the roof, nothing burns, and it is as strong as the room is large', () => {
  for (const typ of TYPEN)
    for (const g of groessen(GBKAT.typ(typ))) {
      const B = GBBAU.build(typ, { ...g, ...STROM }),
        H = GBBAU.build(typ, g),
        was = `${typ} ${JSON.stringify(g)}`;
      for (const t of ['Ofenrohr', 'Dachdurchführung', 'Regenhaube', 'Hitzeschutz']) assert.ok(!B.parts.some(p => p.bt === t), `${was}: ${t}`); // prettier-ignore
      assert.ok(!B.parts.some(p => p.m === 'glut'), `${was}: embers`);
      assert.ok(B.parts.some(p => p.bt === 'Ofen') && B.parts.some(p => p.m === 'ofenstein'), `${was}: no heater`);
      assert.ok(
        hoch(B.parts) < B.facts.first + 0.1 && hoch(H.parts) > hoch(B.parts) + 0.3,
        `${was}: ${hoch(B.parts)} m`
      );
      assert.equal(B.facts.feuer, false);
      assert.equal(B.extra.flue, null);
      // (small rooms a kilowatt for each cubic metre: BAUR, toom, EnBW; from 9 m³ what the makers' data sheets say: EOS Euromax and Saunadome, 1.1.2027)
      const m3 = B.facts.innen * B.o.h,
        blatt = [[14, 9], [18, 12], [25, 15], [30, 18], [99, 24]].find(([bis]) => m3 <= bis)[1], // prettier-ignore
        kw = B.facts.strom;
      assert.ok(m3 > 9 ? kw === blatt : kw >= m3 - 0.01 && kw < m3 + 1.6, `${was}: ${kw} kW for ${m3.toFixed(1)} m³`);
      const z = B.list.find(e => /^Elektro-Saunaofen/.test(e.bez));
      assert.ok(z && z.bez.includes(String(B.facts.strom).replace('.', ',') + ' kW'), `${was}: ${z && z.bez}`);
      assert.ok(!B.list.some(e => /Ofenrohr|Holz-Saunaofen/.test(e.bez)), was);
    }
});

test('what it costs: the heater with its control and the work of the electrician, no flue', () => {
  const B = GBBAU.build('sauna', STROM),
    F = GBLISTE.rows(B).fl;
  for (const re of [/^Elektro-Saunaofen/, /^Kabel und Anschluss/]) {
    const r = F.find(q => re.test(q.bez)),
      eur = r ? GBLISTE.preis(r, B.o)[0] : 0;
    assert.ok(eur > 200 && eur < 2500, `${re}: ${eur}`);
  }
  assert.ok(!F.some(q => /Ofenrohr|Hitzeschutz/.test(q.bez)));
});

test('the adviser: no sparks beside a house, no chimney sweep, and who connects it', () => {
  const site = {
      boundary: [[-20, -20], [20, -20], [20, 20], [-20, 20]], // prettier-ignore
      trees: [],
      buildings: [{ key: 'haus', name: 'Wohnhaus', h: 6, foot: [[-5, 4], [5, 4], [5, 12], [-5, 12]] }], // prettier-ignore
    },
    pruef = o => GBREGELN.check([{ id: 1, typ: 'sauna', x: 0, y: 0, az: 90, B: GBBAU.build('sauna', o) }], site, {}),
    [H, S] = [pruef({}), pruef(STROM)],
    ofen = L => L.find(w => w.k === 'ofen');
  assert.ok(
    H.some(w => w.k === 'feuer-nah-haus'),
    H.map(w => w.k).join()
  );
  assert.ok(!S.some(w => /^(feuer|funken)/.test(w.k)), S.map(w => w.k).join());
  assert.match(ofen(H).text, /schornsteinfeger/i);
  assert.match(ofen(S).text, /Elektrofachkraft/);
  assert.match(ofen(S).grund, /VG Bayreuth.*Bauamt/); // (one court, so the office has the last word)
  // (more than 12 kW: the company that runs the grid has to agree; TAB 2023, table 1)
  assert.ok(!/Netzbetreiber/.test(ofen(S).grund));
  assert.match(ofen(pruef({ w: 3.4, d: 3, ...STROM })).grund, /12 kW.*Netzbetreiber/);
  assert.ok(!S.some(w => /schornsteinfeger|Ofenrohr|Funken/i.test(w.text + (w.grund || ''))));
  assert.ok(GBREGELN.RAT.has('ofen'), 'good to know, nothing against the plan');
});

test('on current it is no room to live in: free of a permit where a shed of its size is (VG Bayreuth, 14 August 2024, B 2 K 22.692)', () => {
  for (const typ of TYPEN)
    for (const land of ['BB', 'NW', 'BW', 'BY', 'TH']) {
      const frei = o => {
        const f = GBBAU.build(typ, o).facts;
        return RECHT.frei(land, 'schuppen', { name: f.name, raum: f.raum, flaeche: f.grund, feuer: !!f.feuer, aufenthalt: !!f.aufenthalt }).gruende.map(g => g.text); // prettier-ignore
      };
      assert.deepEqual(frei({ ...STROM, w: 3, d: 2.4 }), [], `${typ} ${land}`);
      if (/BB|NW/.test(land)) assert.ok(frei({ w: 3, d: 2.4 }).length, `${typ} ${land}: with a stove it is asked for`);
    }
  // (the person's own garden and every other with a wood stove: as before)
  assert.ok(GBBAU.build('sauna', {}).facts.aufenthalt && GBBAU.build('laube', {}).facts.aufenthalt);
});

test('how it is built: every part once, the heater before the electrician, nothing about a flue', () => {
  for (const typ of TYPEN)
    for (const g of groessen(GBKAT.typ(typ))) {
      const B = GBBAU.build(typ, { ...g, ...STROM }),
        W = GBWERK.planVon(B),
        alles = JSON.stringify(W.schritte);
      assert.deepEqual(GBWERK.pruefe(B, W), [], `${typ} ${JSON.stringify(g)}`);
      assert.ok(!/Ofenrohr|Schornsteinfeger|Feuertür|Kohlenmonoxid|Streichholz/.test(alles), typ);
      const i = W.schritte.findIndex(s => /Elektro-Ofen/.test(s.titel)),
        k = W.schritte.findIndex(s => /Elektrofachkraft/.test(s.text + s.sicher));
      assert.ok(i >= 0 && k >= i, `${typ}: ${W.schritte.map(s => s.titel).join(' | ')}`);
    }
  assert.ok(!/Schornsteinfeger|Rohr/.test(GBAUFBAU.phasen('sauna', STROM).at(-1).text));
  assert.match(GBAUFBAU.phasen('sauna', {}).at(-1).text, /Schornsteinfeger/);
});

test('in the garden one switches it on, and what it takes is known', () => {
  const ofen = o => GBINNEN.nutzen('sauna', o).find(n => n.art === 'ofen');
  assert.ok(!ofen({}).strom && ofen({}).flue);
  assert.ok(ofen(STROM).strom && !ofen(STROM).flue);
  const last = o => VSKERN.bedarf({ typ: 'sauna', o }).find(e => e.id === 'saunaofen');
  assert.equal(last({}), undefined);
  assert.equal(last(STROM).W, GBBAU.build('sauna', STROM).facts.strom * 1000);
});

test('the proposals take the electric one only where a wood stove would stand too near a house or needs a permit, and never in the garden that is not the planner’s', async () => {
  const hilfe = await import('./planer_entwuerfe_hilfe.mjs'),
    { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await hilfe.motor(),
    // a house at the street, its garden behind it: tief metres of it, 18 wide
    ort = (tief, mehr) => ({
      boundary: [[0, 0], [18, 0], [18, 14 + tief], [0, 14 + tief]], // prettier-ignore
      buildings: [{ key: 'haus', name: 'Wohnhaus', h: 6.5, foot: [[4, 4], [14, 4], [14, 14], [4, 14]] }], // prettier-ignore
      doors: [{ x: 9, y: 14, n: [0, 1], haus: 'haus' }], // prettier-ignore
      gates: [{ x: 9, y: 0 }],
      trees: [],
      ort: { lat: 50, lon: 11, bundesland: 'BY' },
      land: 'BY',
      ...mehr,
    }),
    saunen = (tief, mehr) => {
      const site = ort(tief, mehr),
        L = ENTWURF.lies(site, {}),
        aus = [];
      for (const { K } of ENTVORLAGEN.fuer(L, {}).slice(0, 6)) {
        const D = ENTWURF.zeichne(
          L,
          K,
          { haus: 'sauna' },
          { ...ENTWMOTOR.haken(site, hilfe.DB), versuche: 1, streng: true }
        );
        for (const it of (D ? ENTWMOTOR.idee(D, site).items : []).filter(q => /^sauna/.test(q.typ))) {
          const P = hilfe.GBFORM.welt(it, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [(a * it.o.w) / 2, (b * it.o.d) / 2])), // prettier-ignore
            F = site.buildings[0].foot;
          aus.push({ id: K.id, strom: it.o.ofen === 'strom', m: Math.min(...P.map(p => -hilfe.GBFORM.abstand(F, ...p)), ...F.map(p => -hilfe.GBFORM.abstand(P, ...p))) }); // prettier-ignore
        }
      }
      return aus;
    },
    nah = saunen(9, { formen: true }),
    weit = saunen(20, { formen: true }),
    eigen = saunen(9, {});
  assert.ok(nah.length > 2 && nah.some(s => s.m < 5), JSON.stringify(nah));
  for (const s of [...nah, ...weit]) assert.equal(s.strom, s.m < 5, `${s.id}: ${s.m.toFixed(2)} m, strom ${s.strom}`);
  assert.ok(weit.some(s => !s.strom), JSON.stringify(weit)); // prettier-ignore
  assert.ok(eigen.length > 2 && eigen.every(s => !s.strom), JSON.stringify(eigen));
  // (§ 62 BauO NRW: free without a permit are buildings without a fireplace; in Bavaria a stove changes nothing)
  const nrw = saunen(20, { formen: true, land: 'NW', ort: { lat: 50, lon: 7, bundesland: 'NW' } });
  assert.ok(nrw.length > 2 && nrw.every(s => s.strom), JSON.stringify(nrw));
});
