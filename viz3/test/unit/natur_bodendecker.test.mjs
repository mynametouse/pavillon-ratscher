// The plantings that close the ground (gbau/gb_pflanzung.js teppich, polster, kiesbeet): ground cover in a few large blocks, for shade and for sun, and plants in gravel without boulders.
// What they are for: the floor under shrubs beside the places one sits at and the ways (entwurf/entwurf_pflanzung.js), where bare bark was before.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBGRUEN } from '../../src/gbau/gb_gruen.js';
import { GBPFLANZUNG } from '../../src/gbau/gb_pflanzung.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';

const A = GBGRUEN.ARTEN,
  form = (w, d, k) => GBFORM.kurve(GBFORM.rund(w, d, k, { wellig: 0.13 }), true, 0.2),
  BEETE = [[5.2, 2.8, 3], [9, 5, 7], [15, 7, 2]], // prettier-ignore
  // how much of the ground inside (a hand's breadth from the edge) lies under leaves
  deckt = (B, P) => {
    const K = GBFORM.kasten(P);
    let n = 0,
      m = 0;
    for (let x = K[0]; x < K[1]; x += 0.15)
      for (let y = K[2]; y < K[3]; y += 0.15) {
        if (GBFORM.abstand(P, x, y) < 0.15) continue;
        n++;
        if (B.pflanzen.some(p => Math.hypot(p.x - x, p.y - y) < A[p.art].b * 0.5 * p.h)) m++;
      }
    return m / n;
  },
  gruppen = B => {
    const G = new Map();
    for (const p of B.pflanzen) if (p.g !== -1) G.set(p.g, [...(G.get(p.g) || []), p]);
    return [...G.values()];
  },
  niedrig = L => L.filter(p => A[p.art].h < 0.6);

const decken = f => {
  for (const s of ['teppich', 'polster']) for (const [w, d, k] of BEETE) f(s, form(w, d, k), k, `${s} ${w} × ${d} m`);
};
test('ground cover closes the ground, also of a large bed', () => {
  decken((s, P, k, wo) => {
    const B = GBPFLANZUNG.beet(P, s, { k }),
      F = GBFORM.inhalt(P);
    assert.ok(deckt(B, P) > 0.85, `${wo}: ${Math.round(deckt(B, P) * 100)} % of the ground under leaves`);
    assert.ok(
      B.pflanzen.length / F > 4.5 && B.pflanzen.length / F < 10,
      `${wo}: ${(B.pflanzen.length / F).toFixed(1)} per m²`
    );
    assert.equal(B.steine.length, 0);
  });
});

test('ground cover lies in a few large blocks, not in a mixture', () => {
  decken((s, P, k, wo) => {
    const B = GBPFLANZUNG.beet(P, s, { k }),
      F = GBFORM.inhalt(P),
      L = niedrig(B.pflanzen),
      G = gruppen(B).filter(q => niedrig(q).length);
    assert.ok(new Set(L.map(p => p.art)).size <= 4, `${wo}: ${[...new Set(L.map(p => p.art))]}`);
    assert.ok(F / G.length > 2.4, `${wo}: ${G.length} blocks on ${Math.round(F)} m²`);
    // (what rises from it are a few single ones)
    assert.ok(B.pflanzen.length - L.length <= F / 4, `${wo}: ${B.pflanzen.length - L.length} tall ones`);
  });
  // (barrenwort burns in the sun)
  assert.ok(!GBPFLANZUNG.beet(form(9, 5, 7), 'polster', { k: 7 }).arten.includes('elfenblume'));
});

test('a gravel bed is made of plants: no boulders, more green than gravel, and gravel between', () => {
  for (const [w, d, k] of BEETE) {
    const P = form(w, d, k),
      B = GBPFLANZUNG.beet(P, 'kiesbeet', { k }),
      F = GBFORM.inhalt(P),
      wo = `${w} × ${d} m`;
    assert.equal(B.steine.length, 0);
    assert.ok(
      deckt(B, P) > 0.55 && deckt(B, P) < 0.9,
      `${wo}: ${Math.round(deckt(B, P) * 100)} % of the ground under leaves`
    );
    // (five to six to the square metre, NABU on gravel gardens: .claude/skills/gartenentwurf/referenz/quellen.md)
    assert.ok(
      B.pflanzen.length / F > 4 && B.pflanzen.length / F < 9,
      `${wo}: ${(B.pflanzen.length / F).toFixed(1)} per m²`
    );
  }
});

test('the ground cover stands in mulch, the gravel bed in chippings, and the list of what to buy says so', () => {
  const liste = was => {
      const B = GBBAU.build('beet-frei', { w: 6, d: 4, pflanzung: was });
      return JSON.stringify(B.list);
    },
    T = liste('teppich'),
    K = liste('kiesbeet');
  assert.match(T, /Mulch/);
  assert.match(K, /splitt/i);
  assert.doesNotMatch(K, /Mulch|Findling/);
});

test('both are in the catalogue as every other planting: a name, a sentence, a card, a colour on the plan', () => {
  const T = GBKAT.typ('beet-frei'),
    W = T.wahl.find(w => w.k === 'pflanzung'),
    idee = fs.readFileSync(new URL('../../src/gbau/gb_ideen.js', import.meta.url), 'utf8'),
    familie = fs.readFileSync(new URL('../../src/gg/gg_familie.js', import.meta.url), 'utf8');
  for (const [id, name] of [
    ['teppich', 'Bodendecker'],
    ['polster', 'Bodendecker'],
    ['kiesbeet', 'Kiesbeet'],
  ]) {
    // prettier-ignore
    assert.ok(JSON.stringify(W).includes(`"${id}"`), id + ': not among the plantings');
    assert.ok(
      T.karten.some(k => k.id === id && k.name.startsWith(name) && k.text.length < 110),
      id + ': no card'
    );
    assert.equal(GBBAU.build('beet-frei', { pflanzung: id }).facts.name, name);
    assert.equal(
      (idee.match(new RegExp(`^ {4,6}${id}: `, 'gm')) || []).length,
      2,
      id + ': no colour on the sheet of ideas'
    );
    assert.ok(familie.includes(`beet-frei:${id}=`), id + ': not on the shelf');
  }
});
