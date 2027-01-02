// The adviser of the 3D garden speaks the law of the state the garden lies in (src/grund/klima/ortsrecht.js, put in by planer/naht_klima.py).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { ORTSRECHT } from '../../src/grund/klima/ortsrecht.js';
import { GPSCHEMA } from '../../src/gplan/gplan_schema.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';

const lies = n =>
    JSON.parse(fs.readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/' + n, import.meta.url), 'utf8')),
  roh = { pflanzen: lies('pflanzen.json'), regeln: lies('regeln.json'), gilden: lies('gilden.json') };
const LAENDER = ['BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV', 'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH'];
const in_ = (land, f) => {
  globalThis.GRUNDSTUECK = { ort: { lat: 51, lon: 10, bundesland: land } };
  try {
    return f();
  } finally {
    delete globalThis.GRUNDSTUECK;
  }
};
const huette = { geschlossen: true, aufenthalt: false, feuer: null, wandMittel: 2.5, grund: 8, raum: 20 };
const satz = (r, was) => {
  assert.equal(r.length, 4, was);
  const [stufe, key, text, warum] = r;
  assert.ok(['tipp', 'gut', 'hint', 'warn'].includes(stufe) && key, was);
  for (const t of [text, warum])
    assert.ok(t.length > 15 && /[.!?]$/.test(t) && !/undefined|NaN|null|[{}<>]|  |\.\./.test(t), `${was}: ${t}`);
  return r;
};

test('the state is that of the packet; abroad there is none', () => {
  assert.equal(
    in_('BY', () => ORTSRECHT.land()),
    'BY'
  );
  assert.equal(
    in_('SL', () => ORTSRECHT.wo()),
    'im Saarland'
  );
  assert.equal(
    in_('BY', () => ORTSRECHT.wo()),
    'in Bayern'
  );
  assert.equal(
    in_(undefined, () => ORTSRECHT.land()),
    ''
  );
  assert.equal(
    in_('XX', () => ORTSRECHT.land()),
    ''
  );
  assert.equal(ORTSRECHT.land(), '', 'without a packet, too');
});

test('Thuringia: a hedge is judged as in the garden this planner grew from', () => {
  const alt = h => (h <= 1 ? 0.25 : h <= 1.5 ? 0.5 : h <= 2 ? 0.75 : Math.round((0.75 + (h - 2)) * 100) / 100);
  in_('TH', () => {
    for (const h of [0.4, 1, 1.2, 1.5, 1.8, 2, 2.3, 3, 4.5])
      for (const dm of [0, 0.2, 0.25, 0.5, 0.74, 0.75, 1, 1.49, 1.5, 3, 6]) {
        const soll = dm < alt(h) - 1e-6 ? 'warn' : dm < 2 * alt(h) ? 'hint' : '';
        assert.equal(
          (ORTSRECHT.heckenrat({ name: 'Hecke', h, mitte: dm, tiefe: 0.6 }) || [''])[0],
          soll,
          `${h} m high, ${dm} m off`
        );
        assert.equal(ORTSRECHT.heckenstufe(h, dm, 0.6), soll || 'ok');
      }
  });
});

test('twice the distance beside a field: said where there is one, and where nobody knows what lies next door', () => {
  const grenze = [[0, 0], [20, 0], [20, 30], [0, 30]], // prettier-ignore
    acker = { art: 'acker', umriss: [[21, -5], [60, -5], [60, 40], [21, 40]] }, // prettier-ignore
    rat = (flaechen, P) => {
      const vor = globalThis.GRUNDSTUECK;
      globalThis.GRUNDSTUECK = { ort: { bundesland: 'TH' }, grenze, ...(flaechen && { umgebung: { flaechen } }) };
      try {
        return ORTSRECHT.heckenrat({ name: 'Hecke', h: 1.8, mitte: 0.9, tiefe: 0.6, P });
      } finally {
        globalThis.GRUNDSTUECK = vor;
      }
    },
    osten = [[19, 2], [19, 28]], // prettier-ignore
    westen = [[1, 2], [1, 28]]; // prettier-ignore
  assert.equal(rat([acker], osten)[0], 'hint', 'the hedge beside the field');
  assert.equal(rat([acker], westen), null, 'the one on the other side');
  assert.equal(rat([acker])[0], 'hint', 'where it stands is not said: a field touches the plot');
  assert.equal(rat([{ ...acker, art: 'wald' }], osten), null, 'a wood is no field');
  assert.equal(rat([{ ...acker, art: 'wiese' }], osten)[0], 'hint', 'a meadow is');
  assert.equal(rat(null, osten)[0], 'hint', 'nobody knows');
  // the same sentence for every piece of a hedge: it is said once then (the pieces lie at different distances)
  const satz = m => in_('TH', () => ORTSRECHT.heckenrat({ name: 'Hecke', h: 1.8, mitte: m, tiefe: 0.6, eng: true })[2]);
  assert.equal(satz(0.9), satz(1.1));
});

test('a hedge: how far, in which state, after which law', () => {
  in_('HE', () => {
    const r = satz(ORTSRECHT.heckenrat({ name: 'Hecke', h: 1.8, mitte: 0.3, tiefe: 0.6 }), 'HE');
    assert.deepEqual(r.slice(0, 2), ['warn', 'hecke-grenze']);
    assert.match(r[2], /^Hecke, 1,8 m hoch: ihre Mitte steht 0,3 m von der Grenze/);
    assert.match(r[2], /in Hessen/);
    assert.match(r[2], /0,5 m/);
    assert.match(r[3], /§ 39 HNRG/);
    assert.match(r[3], /doppel/i);
    assert.doesNotMatch(r.join(' '), /Thüring/);
    assert.match(ORTSRECHT.heckenrat({ name: 'Hecke', h: 1.8, mitte: 0.7, tiefe: 0.6 })[2], /reicht.*Acker/);
  });
  in_('BE', () =>
    assert.equal(
      ORTSRECHT.heckenrat({ name: 'Hecke', h: 1.8, mitte: 0.6, tiefe: 0.6 }),
      null,
      'enough, and nothing doubles there'
    )
  );
  in_('BY', () => {
    assert.equal(
      ORTSRECHT.heckenrat({ name: 'Hecke', h: 2.2, mitte: 1.5, tiefe: 0.6 })[0],
      'warn',
      'Bavaria: 2 m from 2 m of height on'
    );
    assert.match(
      ORTSRECHT.heckenrat({ name: 'Hecke', h: 2.2, mitte: 1.5, tiefe: 0.6, eng: true })[2],
      /an der engsten Stelle 1,5 m/
    );
  });
});

test('where the law measures from the side of the hedge, its depth counts', () => {
  in_('NW', () => {
    const r = ORTSRECHT.heckenrat({ name: 'Hecke', h: 1.8, mitte: 0.7, tiefe: 0.8 });
    assert.equal(r[0], 'warn', 'its side is 0.3 m off');
    assert.match(r[2], /ihre Seite steht 0,3 m/);
    assert.equal(ORTSRECHT.heckenstufe(1.8, 0.7, 0.8), 'warn');
    assert.equal(ORTSRECHT.heckenstufe(1.8, 1.5, 0.8), 'ok');
  });
});

test('hedges of the ideas stand so that the adviser stays quiet', () => {
  for (const land of LAENDER)
    in_(land, () => {
      for (const h of [0.8, 1.4, 1.8, 2.4]) {
        const d = ORTSRECHT.heckenplatz(h, 0.7);
        assert.equal(ORTSRECHT.heckenrat({ name: 'Hecke', h, mitte: d, tiefe: 0.7 }), null, `${land} ${h}`);
        assert.ok(d >= 0.35 && d < 3.2, `${land} ${h}: ${d}, and all of it on the own ground`);
      }
    });
});

test('without a neighbour law, and abroad, no hedge is told off', () => {
  for (const land of ['HB', 'HH', 'MV', undefined])
    in_(land, () => {
      assert.equal(ORTSRECHT.heckenrat({ name: 'Hecke', h: 3, mitte: 0.1, tiefe: 0.6 }), null);
      assert.equal(ORTSRECHT.heckenstufe(3, 0.1, 0.6), 'ok');
    });
});

test('in Italy the municipality is asked, and no German office or law is named', () => {
  globalThis.GRUNDSTUECK = { ort: { land: 'IT' } };
  const b = ORTSRECHT.baurat({ name: 'Laube', d: 1, f: huette, lang: 4 }).rat,
    g = n => ORTSRECHT.genehmigung(Array.from({ length: n }, () => ({ typ: 'laube', name: 'Laube', f: huette })));
  assert.deepEqual([b.slice(0, 2), ORTSRECHT.baurat({ name: 'Laube', d: 3, f: huette, lang: 4 })], [['hint', 'grenze-offen'], null]); // prettier-ignore
  assert.match(b[3], /mindestens 3 m .*Art\. 873 Codice civile/);
  assert.match(g(1)[2], /^Laube: Frag vor dem Bauen bei der Gemeinde/);
  assert.match(g(2)[2], /die 2 geplanten Gebäude/);
  for (const t of [b, g(1), g(2), ORTSRECHT.pergola()]) assert.ok(!/Bauamt|Baugesetz|Bundesland|§|in vielen Ländern/.test(t.join(' ')), t.join(' ')); // prettier-ignore
  assert.equal(ORTSRECHT.heckenrat({ name: 'Hecke', h: 3, mitte: 0.1, tiefe: 0.6 }), null);
});

test('Thuringia: a building at the boundary is judged as before', () => {
  in_('TH', () => {
    const r = (d, f, lang = 4) => ORTSRECHT.baurat({ name: 'Laube', d, f: { ...huette, ...f }, lang });
    assert.equal(ORTSRECHT.bauabstand(), 3);
    assert.equal(r(3, {}), null);
    assert.deepEqual(r(1, {}).rat.slice(0, 2), ['hint', 'grenze-ok']);
    assert.equal(r(1, {}).anGrenze, 4);
    assert.deepEqual(r(1, { feuer: 'ofen' }).rat.slice(0, 2), ['warn', 'grenze-3m']);
    assert.equal(r(1, { feuer: 'ofen' }).anGrenze, 0);
    assert.match(r(1, { feuer: 'ofen' }).rat[2], /Laube: nur 1 m von der Grenze – 3 m Abstand halten\./);
    assert.match(r(1, { aufenthalt: true }).rat[3], /Aufenthaltsraum/);
    assert.match(r(1, { wandMittel: 3.4 }).rat[3], /3 m/);
    assert.deepEqual(r(1, { geschlossen: false }).rat.slice(0, 2), ['hint', 'grenze-offen']);
    assert.equal(ORTSRECHT.baustufe(1, { ...huette }), 'hint');
    assert.equal(ORTSRECHT.baustufe(1, { ...huette, aufenthalt: true }), 'warn');
    assert.equal(ORTSRECHT.baustufe(3, { ...huette, aufenthalt: true }), 'ok');
  });
});

test('other states: 2.5 m in three of them, higher walls in one, a small room only in another', () => {
  assert.deepEqual(LAENDER.filter(l => in_(l, () => ORTSRECHT.bauabstand()) === 2.5).sort(), ['BW', 'HE', 'HH']);
  in_('BW', () => {
    assert.equal(
      ORTSRECHT.baurat({ name: 'Sauna', d: 2.6, f: { ...huette, feuer: 'ofen', aufenthalt: true }, lang: 3 }),
      null
    );
    assert.match(
      ORTSRECHT.baurat({ name: 'Sauna', d: 2.4, f: { ...huette, aufenthalt: true }, lang: 3 }).rat[2],
      /2,5 m Abstand/
    );
  });
  in_('RP', () =>
    assert.equal(
      ORTSRECHT.baurat({ name: 'Hütte', d: 0, f: { ...huette, wandMittel: 3.15 }, lang: 4 }).rat[1],
      'grenze-ok'
    )
  );
  in_('NW', () => {
    const r = ORTSRECHT.baurat({ name: 'Hütte', d: 0, f: { ...huette, raum: 45 }, lang: 5 }).rat;
    assert.equal(r[1], 'grenze-3m');
    assert.match(r[3], /30 m³/);
  });
});

test('a roof without walls near the boundary is a building, too; a pergola is not', () => {
  in_('BY', () => {
    const offen = { ...huette, geschlossen: false };
    assert.match(
      satz(ORTSRECHT.baurat({ name: 'Pavillon', d: 1, f: offen, lang: 4, dach: true }).rat, 'roof')[3],
      /Dach.*Gebäude/
    );
    assert.doesNotMatch(
      satz(ORTSRECHT.baurat({ name: 'Pergola', d: 1, f: offen, lang: 4, dach: false }).rat, 'pergola')[3],
      /Gebäude/
    );
  });
});

test('all buildings at the boundary together', () => {
  in_('TH', () => {
    assert.equal(ORTSRECHT.grenzsumme(8, 5), null);
    assert.equal(satz(ORTSRECHT.grenzsumme(11, 6), '11 m')[0], 'hint', 'two boundaries may carry nine metres each');
    assert.equal(satz(ORTSRECHT.grenzsumme(19, 8), '19 m')[0], 'warn');
    assert.match(ORTSRECHT.grenzsumme(19, 8)[2], /18 m/);
  });
  in_('RP', () => assert.equal(ORTSRECHT.grenzsumme(11.5, 11.5), null));
  in_('HE', () => {
    assert.equal(ORTSRECHT.grenzsumme(14, 10), null, 'Hesse: 15 m altogether, no number for one boundary');
    assert.equal(satz(ORTSRECHT.grenzsumme(16, 8), 'HE')[0], 'warn');
  });
  in_(undefined, () => assert.equal(ORTSRECHT.grenzsumme(40, 20), null));
});

test('does it need a permit? the size, the stove, the state', () => {
  const g = (land, ...B) =>
    in_(land, () =>
      satz(ORTSRECHT.genehmigung(B.map(b => ({ typ: 'laube', name: 'Gartenlaube', f: { ...huette, ...b } }))), land)
    );
  assert.deepEqual(g('BY', { raum: 60 }).slice(0, 2), ['gut', 'aussenbereich']);
  assert.match(g('BY', { raum: 60 })[2], /in Bayern.*keine Genehmigung/);
  assert.match(g('BY', { raum: 60 })[3], /75 m³.*Art\. 57.*[Aa]ußerhalb des Orts/);
  const zu = g('BY', { raum: 90 });
  assert.deepEqual(zu.slice(0, 2), ['hint', 'aussenbereich']);
  assert.match(zu[2], /Gartenlaube.*in Bayern.*Genehmigung/);
  assert.match(zu[3], /90 m³/);
  assert.equal(g('BE', { grund: 12 })[0], 'hint', 'Berlin: 10 m²');
  assert.equal(g('BB', { feuer: 'ofen' })[0], 'hint');
  assert.match(g('BB', { feuer: 'ofen' })[3], /Feuerstätte/);
  assert.match(g('BY', {}, {}, { raum: 60 })[2], /3 geplanten Gebäude/);
  assert.match(g('BY', {}, { raum: 90 }, { raum: 100 })[2], /2 der 3 geplanten Gebäude/);
  const weg = g(undefined, {});
  assert.equal(weg[0], 'hint');
  assert.doesNotMatch(weg.join(' '), /Bundesland|Thüring|§/, 'abroad nobody knows German paragraphs');
});

test('a pergola and a terrace', () => {
  in_('TH', () => {
    const r = satz(ORTSRECHT.pergola(), 'TH');
    assert.deepEqual(r.slice(0, 2), ['gut', 'pergola']);
    assert.match(r[3], /§ 63/);
  });
  in_('NW', () => assert.match(satz(ORTSRECHT.pergola(), 'NW')[2], /meist/));
  in_(undefined, () => assert.doesNotMatch(satz(ORTSRECHT.pergola(), 'abroad').join(' '), /§/));
});

test('every state answers in whole sentences', () => {
  for (const land of [...LAENDER, undefined])
    in_(land, () => {
      for (const f of [
        {},
        { feuer: 'ofen' },
        { aufenthalt: true },
        { wandMittel: 4 },
        { raum: 500, grund: 200 },
        { geschlossen: false },
      ])
        satz(
          ORTSRECHT.baurat({ name: 'Laube', d: 0.4, f: { ...huette, ...f }, lang: 12, dach: true }).rat,
          `${land} ${JSON.stringify(f)}`
        );
      satz(ORTSRECHT.genehmigung([{ typ: 'laube', name: 'Laube', f: { ...huette, raum: 500, grund: 200 } }]), land);
      satz(ORTSRECHT.pergola(), land);
    });
});

test('the plant data get the distances of the state, for the height the plant grows to', () => {
  const D = land => in_(land, () => GPMODEL.index(ORTSRECHT.daten(roh))),
    m = (db, id) => (db.legal.get(db.byId.get(id).nachbarrecht) || {}).abstand_m;
  const th = D('TH'),
    alt = GPMODEL.index(roh);
  for (const p of roh.pflanzen.arten) assert.equal(m(th, p.id), m(alt, p.id), 'TH ' + p.id);
  assert.equal(m(D('HE'), 'rotbuche'), 4);
  assert.equal(m(D('BY'), 'rotbuche'), 2);
  assert.equal(m(D('NI'), 'rotbuche'), 8, 'Lower Saxony goes by the height');
  assert.equal(m(D('HH'), 'rotbuche'), 0);
  assert.equal(m(D(undefined), 'rotbuche'), 0);
  const sh = D('SH'),
    b = sh.byId.get('rotbuche');
  assert.equal(m(sh, 'rotbuche'), Math.round((b.hoehe_m[1] / 3) * 100) / 100, 'a third of its height');
  assert.equal(b.nachbarrecht.replace(/-cm\d+$/, ''), 'baum-sehr-stark', 'its kind can still be read');
  assert.equal(
    roh.pflanzen.arten.find(p => p.id === 'rotbuche').nachbarrecht,
    'baum-sehr-stark',
    'the data themselves stay as they are'
  );
  assert.match(D('HE').messung, /§ 41 HNRG/);
});

test('the data stay whole: the checks of the plant planner have nothing to say', () => {
  for (const land of [...LAENDER, undefined]) {
    const d = in_(land, () => ORTSRECHT.daten(roh));
    assert.deepEqual(GPSCHEMA.validatePlants(d.pflanzen, d.regeln).errors, [], land);
    assert.deepEqual(GPSCHEMA.validateRules(d.regeln).errors, [], land);
    const ids = d.regeln.fakten.map(f => f.id);
    assert.equal(new Set(ids).size, ids.length, land);
    for (const id of ['bodenprobe', 'gilde-funktionen', 'spaetfrost-tallage', 'ueberhang'])
      assert.ok(ids.includes(id), `${land}: ${id} is good advice anywhere`);
    if (land !== 'TH')
      assert.doesNotMatch(
        JSON.stringify([d.regeln.fakten, d.regeln.grenzabstand, d.regeln.messung]),
        /ThürNRG|Ratscher|Schmalkalden/,
        land
      );
  }
});

test('a sentence of the law ends once', () => {
  in_('BY', () => {
    for (const g of ORTSRECHT.daten(roh).regeln.grenzabstand)
      assert.doesNotMatch(g.text, /\.$/, 'the adviser puts the paragraph and the full stop behind it');
  });
});

test('that wheels do not save a shepherd’s hut the permit is good to know and nothing against the plan; the other garden counts it as before', () => {
  const planer = new URL('../../planer/', import.meta.url),
    regeln = fs.readFileSync(new URL('../../src/gbau/gb_regeln.js', import.meta.url), 'utf8'),
    rat = t => /const RAT = new Set\(\s*'([^']+)'/.exec(t)[1].split(' '),
    T = JSON.parse(execFileSync('python3', ['-c', "import json, naht_klima; print(json.dumps(naht_klima.TEXT['gbau/gb_regeln.js']))"], { cwd: planer })), // prettier-ignore
    dort = T.filter(q => q.length === 2).reduce((t, [da, neu]) => t.replace(da, () => neu), regeln);
  assert.ok(rat(dort).includes('wagen-recht'));
  assert.ok(!rat(regeln).includes('wagen-recht'));
  assert.deepEqual(rat(regeln), rat(dort).filter(k => k !== 'wagen-recht')); // prettier-ignore
});
