// The plants of the 3D garden, seen from where the garden lies (src/grund/klima/standort.js, put in by planer/naht_klima.py).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STANDORT } from '../../src/grund/klima/standort.js';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js';
import { BODEN } from '../../src/grund/klima/boden.js';
import { GPSCHEMA } from '../../src/gplan/gplan_schema.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';

const text = n => fs.readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/' + n, import.meta.url), 'utf8'),
  lies = n => JSON.parse(text(n)),
  roh = () => ({ pflanzen: lies('pflanzen.json'), regeln: lies('regeln.json'), gilden: lies('gilden.json') }),
  beispiel = n => JSON.parse(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8'));
const SAND = beispiel('eben'),
  LEHM = beispiel('l-form'),
  arten = [...lies('pflanzen.json').arten, ...ARTENNEU.arten],
  art = id => arten.find(a => a.id === id);
const in_ = (paket, f) => {
  globalThis.GRUNDSTUECK = structuredClone(paket);
  try {
    return f();
  } finally {
    delete globalThis.GRUNDSTUECK;
  }
};
const ohneBoden = p => ({ ort: p.ort });

test('the climate is the packet’s, else that of the built-in map; the soil is the packet’s', () => {
  in_(SAND, () => {
    assert.equal(STANDORT.klima().zone, '7b');
    assert.equal(STANDORT.boden().art, 'sand');
  });
  in_({ ...SAND, klima: { zone: '5a', tmin: -28 } }, () => assert.equal(STANDORT.klima().zone, '5a'));
  in_({ ort: { lat: -33.87, lon: 151.2, land: 'AU' } }, () => assert.equal(STANDORT.klima(), null));
  assert.equal(STANDORT.klima(), null);
});

test('a plant is judged by the place; what is not known is not spoken of', () => {
  in_(SAND, () => {
    assert.equal(STANDORT.urteil(art('rosmarin')).passt, 'nein');
    assert.equal(STANDORT.urteil(art('christrose')).passt, 'knapp');
    assert.equal(STANDORT.urteil(art('birke')).passt, 'ja');
  });
  in_(ohneBoden(SAND), () => {
    const u = STANDORT.urteil(art('vogelkirsche'));
    assert.equal(u.passt, 'ja');
    assert.ok(!u.gruende.some(g => ['boden', 'ph'].includes(g.was)));
  });
  in_({ ort: { lat: -33.87, lon: 151.2 } }, () => assert.equal(STANDORT.urteil(art('birke')), null));
});

test('three questions later the soil is another one, and so is the verdict', () => {
  in_(LEHM, () => {
    assert.equal(STANDORT.urteil(art('christrose')).passt, 'ja');
    STANDORT.setze({ boden: BODEN.ausAntworten({ kneten: 'zerfaellt', rollen: 'nein', reiben: 'koernig' }) });
    assert.equal(STANDORT.boden().art, 'sand');
    assert.equal(STANDORT.urteil(art('christrose')).passt, 'knapp');
  });
});

test('what suits comes first, in each group in the order of the data', () => {
  in_(SAND, () => {
    const L = [art('rosmarin'), art('christrose'), art('birke'), art('hasel')],
      R = STANDORT.reihe(L);
    assert.deepEqual(R.map(p => p.id), ['birke', 'hasel', 'christrose', 'rosmarin']); // prettier-ignore
    assert.deepEqual(STANDORT.zahlen(L), { ja: 2, knapp: 1, nein: 1 });
    assert.deepEqual(STANDORT.reihe(L, true).map(p => p.id), ['birke', 'hasel']); // prettier-ignore
  });
  // nobody knows the place: everything as it came
  assert.deepEqual(STANDORT.reihe([art('rosmarin'), art('birke')], true).map(p => p.id), ['rosmarin', 'birke']); // prettier-ignore
});

test('the adviser: one note for plants with the same trouble, frost is worse than soil', () => {
  in_(SAND, () => {
    const R = STANDORT.rat([
      { p: art('rosmarin'), items: [0] },
      { p: art('liebstoeckel'), items: [1, 2] },
      { p: art('vogelkirsche'), items: [3] },
      { p: art('birke'), items: [4] },
    ]);
    const frost = R.filter(r => r[4] === 'frost'),
      boden = R.filter(r => r[4] === 'boden');
    assert.equal(frost.length, 1);
    assert.equal(frost[0][0], 'warn');
    assert.deepEqual(frost[0][1], [0]);
    assert.match(frost[0][2], /^Rosmarin: Verträgt nur bis −8 °C/);
    assert.match(frost[0][3], /Winterhärtezone 7b/);
    assert.equal(boden.length, 1);
    assert.equal(boden[0][0], 'hint');
    assert.deepEqual(boden[0][1], [1, 2, 3]);
    assert.match(boden[0][2], /^Will schwereren Boden.*Das gilt für Liebstöckel und Vogelkirsche\.$/);
    assert.match(boden[0][3], /Sandboden/);
    for (const [, , a, b] of R)
      for (const t of [a, b]) assert.ok(/[.!?]$/.test(t) && !/undefined|NaN|null|  |\.\./.test(t), t);
  });
  in_(ohneBoden(SAND), () => assert.deepEqual(STANDORT.rat([{ p: art('vogelkirsche'), items: [0] }]), []));
  assert.deepEqual(STANDORT.rat([{ p: art('rosmarin'), items: [0] }]), []);
});

test('a garden full of plants: three names are enough', () => {
  in_(SAND, () => {
    const R = STANDORT.rat(
        ['reneklode-graf-althans', 'liebstoeckel', 'vogelkirsche', 'gartenerdbeere', 'maedesuess'].map((id, i) => ({
          p: art(id),
          items: [i],
        }))
      ),
      b = R.find(r => /schwereren Boden/.test(r[2]));
    assert.ok(b[1].length > 4, 'five species: ' + b[1].length);
    assert.match(b[2], /Das gilt für [^,]+, [^,]+, [^,]+ und 2 weitere\.$/);
  });
});

test('the late frost of the place, not of a valley', () => {
  in_(SAND, () => {
    assert.match(STANDORT.frostsatz(), /19\. April.*4\. Mai/);
    assert.equal(STANDORT.frostblueht(art('pfirsich')), true);
  });
  // a place without frost in April: the blossom is safe
  in_(
    {
      ort: SAND.ort,
      klima: {
        zone: '9a',
        tmin: -5,
        frostfrei: ['02-20', '12-10'],
        spaet: '03-05',
        regen: Array(12).fill(60),
        sonne: Array(12).fill(5),
      },
    },
    () => assert.equal(STANDORT.frostblueht(art('pfirsich')), false)
  );
  const sued = {
    zone: '8b',
    tmin: -8,
    frostfrei: ['10-05', '04-28'],
    spaet: '10-20',
    regen: Array(12).fill(60),
    sonne: Array(12).fill(5),
  };
  in_({ ort: { lat: -45, lon: 170 }, klima: sued }, () => {
    assert.match(STANDORT.frostsatz(), /5\. Oktober.*20\. Oktober/);
    assert.equal(STANDORT.frostblueht(art('pfirsich')), true); // it blossoms in October
  });
  in_(
    { ort: { lat: -33, lon: 151 }, klima: { ...sued, tmin: 6, frostfrei: ['07-01', '06-30'], spaet: '07-01' } },
    () => {
      assert.equal(STANDORT.frostsatz(), '');
      assert.equal(STANDORT.frostblueht(art('pfirsich')), false);
    }
  );
  assert.equal(STANDORT.frostsatz(), '');
  assert.equal(STANDORT.frostblueht(art('pfirsich')), true); // nobody knows: the old rule goes on
});

test('one line about the soil of the garden, in the plant’s tips', () => {
  in_(LEHM, () => assert.equal(STANDORT.bodenwort(art('hasel')), 'passt zu deinem Lehmboden'));
  in_(SAND, () => assert.equal(STANDORT.bodenwort(art('christrose')), 'passt nur bedingt zu deinem Sandboden'));
  in_(ohneBoden(SAND), () => assert.equal(STANDORT.bodenwort(art('hasel')), ''));
});

test('the new ones are in the plant data, once, with their sources, and the program takes them', () => {
  const d = STANDORT.daten(roh()),
    ids = d.pflanzen.arten.map(a => a.id);
  assert.equal(ids.length, 137 + ARTENNEU.arten.length);
  assert.equal(new Set(ids).size, ids.length);
  for (const a of ARTENNEU.arten) for (const q of a.quellen) assert.ok(d.pflanzen.quellen[q], a.id + ': ' + q);
  assert.deepEqual(GPSCHEMA.validatePlants(d.pflanzen, d.regeln).errors, []);
  assert.deepEqual(GPSCHEMA.validateGuilds(d.gilden, d.pflanzen).errors, []);
  const db = GPMODEL.index(d);
  assert.ok(db.byId.get('birke') && db.byId.get('hasel'));
  // twice is not double
  assert.equal(STANDORT.daten(d).pflanzen.arten.length, 137 + ARTENNEU.arten.length);
});

test('no word of the other garden is left, and every rule of the list still has its place', () => {
  const vorher = text('pflanzen.json') + text('gilden.json');
  for (const [alt] of STANDORT.WORTE) assert.equal(vorher.split(alt).length, 2, alt);
  const d = STANDORT.daten(roh()),
    L = [];
  (function geh(x, wo) {
    if (typeof x === 'string') L.push([wo, x]);
    else if (x && typeof x === 'object')
      for (const [k, v] of Object.entries(x)) if (!['quellen', '_hinweis', 'bezug'].includes(k)) geh(v, wo + '/' + k);
  })({ arten: d.pflanzen.arten, gilden: d.gilden.gilden }, '');
  // („Auenlehm“ and the woods of Thuringia are the business of naht_worte.py)
  for (const [wo, t] of L) assert.doesNotMatch(t, /Tallage|Pavillon|Ziegenweide|beim Nachbarn\)|1 m; bei/, wo);
});
