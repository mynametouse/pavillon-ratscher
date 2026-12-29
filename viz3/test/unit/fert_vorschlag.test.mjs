// V42: the five complete workshops one can choose from (fert/fert_vorschlag.js, fert/fert_dach.js), laid out beside the mill in the garden of the fixture with its trees and its lean-to
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FABLAUF } from '../../src/fert/fert_ablauf.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FDACH } from '../../src/fert/fert_dach.js';
import { FHALLE } from '../../src/fert/fert_halle.js';
import { FVORSCHLAG } from '../../src/fert/fert_vorschlag.js';
import { WPREIN } from '../../src/werk/platz_rein.js';
for (const s of ['leim', 'saege', 'tisch', 'oel', 'laser', 'packen', 'arm', 'fraese', 'idee', 'teilen'])
  await import(`../../src/fert/fert_st_${s}.js`);

const site = JSON.parse(fs.readFileSync(new URL('./fixtures/garten_site0.json', import.meta.url))),
  P = { x: -1.5, y: -34.1, az: 180 },
  baum = site.trees
    .map(t => [...WPREIN.lokal(P, t[0], t[1]).slice(0, 2), t[2]])
    .filter(p => Math.hypot(p[0], p[1]) < 30),
  sperr = baum.map(p => ({ x: p[0], y: p[1], az: 0, w: 0.4, d: 0.4 })),
  da = [[0.2, 2.7, -3.65, 3.15]],
  B = FBRETT.ok({ l: 398, b: 250, h: 30, holz: 'raeucher', gravur: 'Ratscher', rille: true, unten: 'schweizer' }),
  E = { B };
const PLAN = FABLAUF.STUFEN.map(st => {
  const F = FVORSCHLAG.folge(B, st.wege, { E });
  return { st, F, plan: FHALLE.plan(F, { stufe: st.id, sperr, arm: st.wege.wenden === 'arm' }) };
});
const alle = wahl => {
  const L = [];
  for (const { st, F, plan } of PLAN)
    L.push(FVORSCHLAG.bau({ E, stufe: st.id, plan, F, wahl, da, baum, vor: L[L.length - 1] || null }));
  return L;
};

test('the sums are the sums of their parts, and every step costs more and takes less time', () => {
  for (const wahl of ['noetig', 'alles', 'plane']) {
    const L = alle(wahl);
    assert.equal(L.length, 5);
    for (const [i, V] of L.entries()) {
      for (const k of [0, 1]) {
        const s = ['geraete', 'dach', 'boden', 'strom'].reduce((a, q) => a + V.eur[q][k], 0);
        assert.ok(Math.abs(V.eur.alles[k] - s) <= 5, `${V.id} ${wahl}: ${V.eur.alles[k]} is not ${s}`);
        assert.equal(
          V.eur.geraete[k],
          V.L.reduce((a, q) => a + q.eur[k], 0)
        );
      }
      for (const q of V.L) assert.ok(q.eur[0] > 0 && q.eur[0] <= q.eur[1], `${V.id}: ${q.name} ${q.eur}`);
      for (const q of ['geraete', 'dach', 'boden', 'strom', 'alles'])
        assert.ok(V.eur[q][0] <= V.eur[q][1], `${V.id} ${q}`);
      if (!i) {
        assert.equal(V.gewinn, null);
        continue;
      }
      assert.ok(V.eur.alles[0] > L[i - 1].eur.alles[0], `${V.id} costs more than ${L[i - 1].id}`);
      assert.ok(V.zeit.m < L[i - 1].zeit.m && V.zeit.eur < L[i - 1].zeit.eur, `${V.id} is quicker and cheaper a board`);
      assert.equal(V.gewinn.kosten, V.eur.alles[0] - L[i - 1].eur.alles[0]);
      assert.ok(
        V.gewinn.ab * V.gewinn.eur >= V.gewinn.kosten - 1e-6 && (V.gewinn.ab - 1) * V.gewinn.eur < V.gewinn.kosten
      );
    }
  }
});
test('what must stay dry is under a roof, no trunk is, and a tarpaulin costs a tarpaulin', () => {
  for (const wahl of ['noetig', 'alles'])
    for (const V of alle(wahl)) {
      const D = [...da, ...V.dach.L.map(q => q.r)];
      assert.deepEqual(V.dach.mussOffen, [], `${V.id} ${wahl}`);
      for (const e of V.plan.L)
        if (!e.aussen && FHALLE.ORT[e.id].dach === 'muss')
          assert.ok(FDACH.unter(FVORSCHLAG.trocken(e), D) > 0.7, `${V.id}: ${e.id} is wet`);
      for (const q of V.dach.L) {
        assert.ok(q.w <= FDACH.LANG && q.d <= FDACH.TIEF, `${V.id}: a roof of ${q.w} × ${q.d}`);
        for (const [x, y] of baum) assert.ok(!(x > q.r[0] && x < q.r[1] && y > q.r[2] && y < q.r[3]), `${V.id}: a trunk goes through the roof`); // prettier-ignore
      }
      if (wahl === 'alles') assert.ok(V.dach.offen.length <= 1, `${V.id}: ${V.dach.offen}`);
    }
  for (const V of alle('plane')) {
    assert.equal(V.dach.L.length, 0);
    assert.equal(V.dach.planen, V.dach.mussOffen.length);
    assert.equal(V.eur.dach[0], V.dach.planen * FVORSCHLAG.PLANE[0]);
  }
});
test('floor and power: slabs from the router on, two loads that do not go together are said', () => {
  const L = alle('noetig');
  for (const V of L) {
    const cnc = V.J.wege['planen-o'] === 'cnc';
    assert.equal(V.boden.art, cnc ? 'platten' : 'kies');
    assert.equal(!!V.boden.osb, cnc);
    assert.equal(V.strom.reicht, V.strom.kw <= 5.8);
    if (!V.strom.reicht) assert.match(V.strom.satz, /nacheinander/);
    assert.equal(V.strom.volt400, /400 Volt/.test(V.strom.satz));
  }
  assert.equal(L[0].eur.strom[0], 0);
});
test('the ground plan: all names, the wood in its order, nothing off the paper', () => {
  for (const V of alle('noetig')) {
    const s = FVORSCHLAG.svg(V, { nord: -90, breite: 828, hoehe: 304 }),
      [, w, h] = s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
    assert.ok(!/NaN|undefined|Infinity/.test(s), V.id);
    assert.ok(Math.abs(w - 828) < 0.2 && h <= 304.2, `${V.id}: ${w} × ${h}`);
    const wort = [...s.matchAll(/<text class="fv-name"[^>]*>([^<]*)</g)].map(q => q[1]).join(' ');
    for (const e of V.plan.L) if (!e.aussen) assert.ok(wort.includes((FVORSCHLAG.NAME[e.id] || [FHALLE.ORT[e.id].n])[0].replace(/-$/, '')), `${V.id}: ${e.id} in ${wort}`); // prettier-ignore
    const nr = [...s.matchAll(/<text class="fv-nrt"[^>]*>([^<]*)</g)].flatMap(q => q[1].split(' · ').map(Number)).sort((a, b) => a - b); // prettier-ignore
    assert.deepEqual(
      nr,
      nr.map((_, i) => i + 1),
      V.id
    );
    assert.ok(V.wege.every(q => q.P.length > 1 && q.m > 0) && V.m > 20, V.id);
    for (const [, x, y] of s.matchAll(/<text class="[\w-]+" x="([\d.-]+)" y="([\d.-]+)"/g)) assert.ok(+x > 0 && +x < w && +y > 0 && +y < h, `${V.id}: a word at ${x}, ${y}`); // prettier-ignore
  }
});
test('it speaks of things, not of buying and selling', () => {
  const s = JSON.stringify(alle('noetig').map(V => [V.satz, V.strom.satz, V.strom.braucht, V.boden.satz, V.L.map(q => q.name + ' ' + q.wie)])); // prettier-ignore
  assert.ok(!/https?:|Kunde|[Vv]erkauf|Bestellung|[Ss]hop/.test(s));
  assert.ok(!/\b(ae|oe|ue)\w|fuer|ueber/.test(s), 'umlauts');
});
