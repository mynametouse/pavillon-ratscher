// bau3d as a whole: the three invented properties, everything that stands there and around it (viz3/src/grund/bau/) – without three, the bags only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { BAUHAUS } from '../../src/grund/bau/bau_haus.js';
import { BAULINIE } from '../../src/grund/bau/bau_linie.js';
import { BAUBODEN } from '../../src/grund/bau/bau_boden.js';
import { BAUNETZ } from '../../src/grund/bau/bau_netz.js';
import { BAUDACH } from '../../src/grund/bau/bau_dach.js';
import { BAUWAND } from '../../src/grund/bau/bau_wand.js';
import { BAULOOK } from '../../src/grund/bau/bau_look.js';
import { WANDPLAN } from '../../src/grund/bau/bau_wand_plan.js';
const lade = b => GRUND.lies(readFileSync(new URL(`../../planer/beispiele/${b}.json`, import.meta.url), 'utf8')).paket;
const MACHER = {
  haus: BAUHAUS,
  hecke: BAULINIE,
  zaun: BAULINIE,
  mauer: BAULINIE,
  weg: BAUBODEN,
  wasser: BAUBODEN,
  flaeche: BAUBODEN,
};
const gesund = (N, wer) => {
  for (const [s, t] of N.teile) {
    const n = t.pos.length / 3;
    assert.ok(t.pos.every(Number.isFinite) && t.nor.every(Number.isFinite) && t.uv.every(Number.isFinite) && t.col.every(Number.isFinite), `${wer}/${s}: a number that is none`); // prettier-ignore
    assert.equal(t.nor.length, 3 * n, `${wer}/${s}: normals`);
    assert.equal(t.uv.length, 2 * n, `${wer}/${s}: uv`);
    assert.equal(t.col.length, 3 * n, `${wer}/${s}: colours`);
    assert.ok(
      t.idx.every(i => i >= 0 && i < n),
      `${wer}/${s}: corners`
    );
  }
};
for (const b of ['eben', 'hang', 'l-form'])
  test(`${b}: sound, on the ground, within the budget`, () => {
    const p = lade(b),
      hoehe = GRUND.hoehe(p),
      H = { hoehe, land: p.ort.bundesland, paket: p, fein: true };
    let summe = 0;
    const alles = BAUNETZ.neu();
    for (const d of p.bestand) {
      const m = MACHER[d.typ];
      if (!m) continue;
      const N = m.netz(d, H);
      gesund(N, `${b} ${d.id}`);
      assert.ok(N.zahl() > 0, `${d.id}: something to see`);
      summe += N.zahl();
    }
    for (const [k, typ] of [
      ['haeuser', 'haus'],
      ['wege', 'weg'],
    ])
      // prettier-ignore
      for (const d of p.umgebung[k] || []) alles.dazu(MACHER[typ].netz({ ...d, typ }, { ...H, fein: false, fern: true }));
    gesund(alles, `${b} around`);
    assert.ok(alles.teile.size <= 14, `materials of the surroundings: ${[...alles.teile.keys()]}`);
    assert.ok(summe + alles.zahl() < 130000, `triangles without ground and trees: ${summe} + ${alles.zahl()}`);
  });
test('a house says where its doors are', () => {
  for (const b of ['eben', 'hang', 'l-form']) {
    const p = lade(b),
      hoehe = GRUND.hoehe(p);
    for (const d of p.bestand.filter(d => d.typ === 'haus')) {
      const D = BAUHAUS.netz(d, { hoehe, land: p.ort.bundesland, paket: p, fein: true }).daten;
      assert.ok(D.tueren.length, `${b} ${d.id}: a way in`);
      assert.ok(Math.abs(D.fuss - BAUHAUS.fuss(d, { hoehe })) < 1e-9);
      for (const t of D.tueren) {
        // on the outline, and a step along az leads out of it
        const P = BAUHAUS.rein(d.grundriss),
          ab = Math.min(...P.map((a, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]); return Math.abs(((q[0] - a[0]) * (t.y - a[1]) - (q[1] - a[1]) * (t.x - a[0])) / l); })), // prettier-ignore
          x = t.x + Math.sin((t.az * Math.PI) / 180) * 0.5,
          y = t.y + Math.cos((t.az * Math.PI) / 180) * 0.5;
        let innen = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++)
          if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
            innen = !innen;
        assert.ok(ab < 0.01 && !innen, `${b} ${d.id}: ${JSON.stringify(t)}`);
      }
      if (d.funktion === 'wohnhaus') assert.equal(D.tueren[0].art, 'tuer', 'the front door comes first');
    }
  }
});
test("every material has a name of its own: no maker takes the place of another one's", () => {
  const wer = {};
  for (const [k, T] of Object.entries({
    dach: BAUDACH.STOFFE,
    wand: BAUWAND.STOFFE,
    linie: BAULINIE.STOFFE,
    boden: BAUBODEN.STOFFE,
  }))
    for (const n in T) (wer[n] ||= []).push([k, T[n]]);
  // (the very same entry in two tables is one material: the soil of the beds under a hedge)
  assert.deepEqual(Object.entries(wer).filter(([, L]) => L.some(q => q[1] !== L[0][1])).map(([n, L]) => [n, L.map(q => q[0])]), []); // prettier-ignore
});
// how much wall (m², upright faces) a bag has between two heights
const wand = (N, von, bis, wo = () => true) => {
  let s = 0;
  for (const t of N.teile.values())
    for (let i = 0; i < t.idx.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map(k => t.pos.slice(t.idx[i + k] * 3, t.idx[i + k] * 3 + 3)),
        n = BAUNETZ.kreuz(BAUNETZ.minus(b, a), BAUNETZ.minus(c, a)),
        l = Math.hypot(...n),
        m = [0, 1, 2].map(k => (a[k] + b[k] + c[k]) / 3);
      if (l > 1e-9 && Math.abs(n[2] / l) < 0.05 && m[2] > von && m[2] < bis && wo(m, [n[0] / l, n[1] / l])) s += l / 2;
    }
  return s;
};
const EBEN = { hoehe: () => 0, land: 'HE', paket: null };
test('a canopy stands on posts, open on all sides, without a door', () => {
  for (const funktion of ['ueberdachung', 'Carport', 'tankstelle'])
    for (const dach of ['flach', 'sattel', 'pult']) {
      const hoch = funktion === 'tankstelle' ? 2 : 0;
      const d = { typ: 'haus', grundriss: [[0, 0], [6, 0], [6, 5], [0, 5]], traufe: 2.6 + hoch, first: (dach === 'flach' ? 2.6 : 3.6) + hoch, dach, az: 90, funktion }; // prettier-ignore
      for (const fein of [true, false]) {
        const N = BAUHAUS.netz(d, { ...EBEN, fein }),
          w = wand(N, 0.3, 2);
        // (its walls would be 57 m²)
        assert.ok(w > 0.5 && w < 16, `${funktion} ${dach}: posts, no walls (${w.toFixed(1)} m²)`);
        assert.deepEqual(N.daten.tueren, []);
      }
    }
});
test('a house round a courtyard: walls towards the yard, no roof over it', () => {
  // 20 × 20 m, a yard of 8 × 8 m, four single pitches falling outwards
  const a = [
      [0, 0],
      [20, 0],
      [20, 20],
      [0, 20],
    ],
    b = [[6, 6], [14, 6], [14, 14], [6, 14]], // prettier-ignore
    flaechen = a.map((p, i) => { const q = a[(i + 1) % 4], s = b[(i + 1) % 4], r = b[i]; return [[...p, 5], [...q, 5], [...s, 8], [...r, 8]]; }), // prettier-ignore
    d = {
      typ: 'haus',
      grundriss: a,
      loecher: [[...b].reverse()],
      traufe: 5,
      first: 8,
      dach: 'unbekannt',
      flaechen,
      funktion: 'wohnhaus',
    };
  for (const fein of [true, false])
    for (const ringe of [d, { ...d, loecher: [b] }]) {
      const N = BAUHAUS.netz(ringe, { ...EBEN, fein });
      gesund(N, 'yard');
      const hof = wand(N, 0, 8, (m, n) => m[0] > 5.5 && m[0] < 14.5 && m[1] > 5.5 && m[1] < 14.5 && (m[0] - 10) * n[0] + (m[1] - 10) * n[1] < 0); // prettier-ignore
      assert.ok(hof > 4 * 8 * 7 * 0.7, `walls that look into the yard: ${hof.toFixed(0)} m²`);
      let drueber = 0;
      for (const t of N.teile.values())
        for (let i = 0; i < t.idx.length; i++) {
          const p = t.pos.slice(t.idx[i] * 3, t.idx[i] * 3 + 3);
          if (p[2] > 4 && Math.abs(p[0] - 10) < 2.5 && Math.abs(p[1] - 10) < 2.5) drueber++;
        }
      assert.equal(drueber, 0, 'the yard is open to the sky');
    }
});
test('what the lists call a building becomes a house that fits', () => {
  const art = (funktion, a, b, traufe = 3, first = traufe) => BAULOOK.art({ typ: 'haus', funktion, grundriss: [[0, 0], [a, 0], [a, b], [0, b]], traufe, first, dach: first > traufe ? 'sattel' : 'flach' }); // prettier-ignore
  for (const [soll, ...L] of [
    ['oeffentlich', ['oeffentlich', 30, 14, 9], ['schloss', 40, 15, 10, 15], ['klinik', 50, 16, 12], ['bahnhof', 25, 12, 6, 9], ['schwimmbad', 30, 20, 6], ['buero', 25, 12, 9], ['kindergarten', 20, 12, 3.5], ['turm', 6, 6, 20], ['sporthalle', 40, 22, 7]], // prettier-ignore
    ['technik', ['technik', 3, 2.5, 2.6], ['technik', 8, 6, 3.5, 5]],
    ['gewerbe', ['parkhaus', 60, 30, 9], ['halle', 40, 20, 7], ['technik', 20, 12, 6], ['laden', 40, 25, 5]],
    ['dach', ['ueberdachung', 6, 5], ['carport', 3, 5], ['tankstelle', 18, 9, 4.6]],
    // a shed of the property that the official list files under trade and industry
    ['schuppen', ['gewerbe', 3, 4, 2.3], ['gewerbe', 5, 5, 2.4, 3.4], ['huette', 4, 5, 2.4, 3.4], ['scheune', 3, 4, 2.4]], // prettier-ignore
    ['garage', ['gewerbe', 6, 6, 2.6], ['garage', 3, 6, 2.5], ['garage', 30, 6, 2.6]],
    ['scheune', ['gewerbe', 12, 8, 4, 8], ['schuppen', 14, 8, 4, 8]],
    ['wohnhaus', ['bauernhaus', 22, 10, 4, 9], ['gasthaus', 14, 11, 5.5, 9], ['', 10, 9, 4, 8], ['haus', 10, 9, 4, 8], ['laden', 12, 10, 5, 9]], // prettier-ignore
  ])
    for (const q of L) assert.equal(art(...q), soll, JSON.stringify(q));
});
test('a row of garages has a gate for each', () => {
  const d = { typ: 'haus', grundriss: [[0, 0], [18, 0], [18, 5.5], [0, 5.5]], traufe: 2.5, first: 2.5, dach: 'flach', funktion: 'garage' }, // prettier-ignore
    T = BAUHAUS.netz(d, { ...EBEN, fein: true }).daten.tueren;
  assert.equal(T.filter(t => t.art === 'tor').length, 6);
  assert.equal(new Set(T.filter(t => t.art === 'tor').map(t => Math.round(t.az))).size, 1);
});
test('a garage dug into the slope: the ground behind it does not come through its flat roof', () => {
  const hoehe = (x, y) => y * 0.45,
    d = { typ: 'haus', grundriss: [[0, 0], [6.5, 0], [6.5, 6.2], [0, 6.2]], traufe: 1.26, first: 1.26, dach: 'flach', funktion: 'garage' }, // prettier-ignore
    ueber = q => BAUHAUS.fuss(q, { hoehe }) + q.traufe - hoehe(0, 6.2);
  assert.ok(ueber(d) >= 0.1 && ueber(d) <= 0.3, 'the roof lies ' + ueber(d).toFixed(2) + ' m above the ground behind it');
  // one that stands clear of the slope stays where it was measured, and so does a pitched roof
  for (const q of [{ ...d, traufe: 3, first: 3 }, { ...d, dach: 'sattel', first: 4 }]) assert.ok(Math.abs(BAUHAUS.fuss(q, { hoehe }) - hoehe(0, 3.1)) < 1e-9); // prettier-ignore
});
test('under a flat roof the windows end below its skin, not up in the parapet; a hut of the power works has a door and no window', () => {
  const haus = (funktion, a, b, traufe) => ({ typ: 'haus', grundriss: [[0, 0], [a, 0], [a, b], [0, b]], traufe, first: traufe, dach: 'flach', funktion }), // prettier-ignore
    offen = d => {
      const look = BAULOOK.von(d, { land: 'HE' }),
        D = BAUDACH.neu(d, look);
      return WANDPLAN.plan({ P: d.grundriss, boden: () => 0, z0: 0, oben: D.oben, traufe: D.traufe, look, paket: null, attika: D.attika }).O; // prettier-ignore
    };
  for (let t = 5; t < 13; t += 0.5) {
    const O = offen(haus('schule', 18, 16, t));
    assert.ok(O.length > 8, 'windows at ' + t);
    for (const o of O) assert.ok(o.z1 <= t - 0.25, `${o.art} up to ${o.z1.toFixed(2)} under a roof at ${t}`);
  }
  const O = offen(haus('technik', 3, 2.6, 2.6));
  assert.deepEqual(O.map(o => o.art), ['bretter']); // prettier-ignore
});

// a chimney or a roof window more is a guess nobody minds; solar panels on a real roof that has none are a false statement
test('solar panels only where the packet says there are some', () => {
  // (chance follows the outline: every house stands somewhere else)
  const glas = (i, mehr) => {
    const x = 7 * i,
      d = { typ: 'haus', grundriss: [[x, 0], [x + 12, 0], [x + 12, 9], [x, 9]], traufe: 4, first: 8.2, dach: 'sattel', az: 90, funktion: 'wohnhaus', ...mehr }, // prettier-ignore
      t = BAUHAUS.netz(d, { ...EBEN, fein: true }).teile.get('dachglas');
    return t ? t.idx.length / 6 : 0;
  };
  let mit = 0;
  for (let i = 0; i < 60; i++) {
    assert.ok(glas(i) <= 3, `house ${i}: ${glas(i)} panes`); // (three roof windows at most)
    if (glas(i, { solar: true }) > 20) mit++;
  }
  assert.ok(mit > 50, String(mit));
});

test('the houses of trade in an old town: plaster, brick or timber under tiles, shop windows towards the street', () => {
  // nine rows of eight houses, a street between every two rows; the official list calls each of them a building for trade and industry
  const haeuser = [];
  for (let r = 0; r < 9; r++)
    for (let k = 0; k < 8; k++) {
      const x = k * 11 - 44 + (r % 2) * 1.5,
        y = r * 14 + (r >> 1) * 7 - 70;
      haeuser.push({ typ: 'haus', grundriss: [[x, y], [x + 10.5, y], [x + 10.5, y + 13], [x, y + 13]], traufe: 5.8, first: 10.6, dach: 'sattel', az: 0, funktion: 'gewerbe', quelle: 'lod2' }); // prettier-ignore
    }
  const wege = Array.from({ length: 5 }, (_, i) => ({ typ: 'weg', linie: [[-60, i * 35 - 73.5], [60, i * 35 - 73.5]], breite: 6, belag: 'asphalt' })), // prettier-ignore
    paket = { bestand: [], umgebung: { haeuser, wege } },
    dorf = { bestand: [], umgebung: { haeuser: haeuser.filter((_, i) => i % 9 === 0), wege } };
  assert.equal(BAUHAUS.stadt(paket), true);
  assert.equal(BAUHAUS.stadt(dorf), false);
  let laden = 0;
  for (const d of haeuser) {
    const N = BAUHAUS.netz(d, { hoehe: () => 0, land: 'NI', paket, fein: false, fern: true });
    assert.ok(!N.teile.has('blech'), 'no sheet metal');
    if (N.daten.laden) laden++;
  }
  assert.ok(laden > 72 * 0.35 && laden < 72 * 0.9, `${laden} of 72 have shop windows`);
  assert.ok(
    !BAUHAUS.netz(haeuser[0], { hoehe: () => 0, land: 'NI', paket: dorf, fein: false, fern: true }).daten.laden
  );
});
