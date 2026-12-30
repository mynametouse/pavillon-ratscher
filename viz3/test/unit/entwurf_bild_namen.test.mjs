// The names in a plan that is turned to fill its card (entwurf/entwurf_bild.js, entwurf_namen.js): the ground turns, the words stay upright – they stand on their things all the same,
// inside the picture and on no other name; scale and north arrow, too. Run: node --test viz3/test/unit/entwurf_bild_namen.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { ENTMUSTER } from '../../src/entwurf/entwurf_muster.js';
import { ENTKONZEPT } from '../../src/entwurf/entwurf_konzept.js';
import { ENTBILD } from '../../src/entwurf/entwurf_bild.js';
import { GBFORM } from '../../src/gbau/gb_form.js';

const NATUR = ENTKONZEPT.KONZEPTE.find(k => k.id === 'natur') || ENTKONZEPT.KONZEPTE[0],
  feld = s =>
    s
      .match(/viewBox="([^"]+)"/)[1]
      .split(' ')
      .map(Number),
  // every word with its place in the picture and what turns it: the groups it stands in
  worte = s => {
    const offen = [],
      aus = [];
    for (const m of s.matchAll(/<(\/?)(g|text)([^>]*)>([^<]*)/g)) {
      const [, zu, tag, attr, t] = m;
      if (tag === 'g') {
        if (zu) offen.pop();
        else offen.push((attr.match(/transform="([^"]+)"/) || [])[1] || '');
      } else if (!zu) aus.push({ t, gruppen: offen.filter(Boolean), x: +(attr.match(/ x="([^"]+)"/) || [])[1], y: +(attr.match(/ y="([^"]+)"/) || [])[1], gr: +(attr.match(/font-size="([^"]+)"/) || [])[1] }); // prettier-ignore
    }
    return aus;
  };

let gedreht = 0,
  gerade = 0;
for (const o of ENTMUSTER.ORTE) {
  const site = ENTMUSTER.ort(o.id);
  if (!site) continue;
  test(`${o.id}: the words stand upright, on their things and in the picture`, () => {
    const L = ENTWURF.lies(site),
      D = ENTWURF.zeichne(L, NATUR, {}, { versuche: 1 });
    // both ways: a card lying flat and one standing up – one of the two turns a plot that is not square
    for (const form of [1.6, 0.62]) {
      const s = ENTBILD.plan(D, { form }),
        quer = /matrix\(0 -1 -1 0 0 0\)/.test(s),
        [vx, vy, vw, vh] = feld(s),
        W = worte(s);
      quer ? gedreht++ : gerade++;
      assert.ok(W.length >= 4, `${W.length} words`);
      for (const w of W) {
        assert.ok(!w.gruppen.some(g => /matrix|rotate/.test(g)), `„${w.t}“ is turned: ${w.gruppen}`);
        if (!w.gruppen.length) assert.ok(w.x > vx && w.x < vx + vw && w.y > vy && w.y < vy + vh, `„${w.t}“ outside the picture`); // prettier-ignore
      }
      // the house carries its name
      const H = (L.site.buildings || [])[0];
      if (H) {
        const K = GBFORM.kasten(H.foot.map(p => (quer ? [-p[1], -p[0]] : [p[0], -p[1]]))),
          w = W.find(q => q.t === (H.name || 'Haus'));
        assert.ok(w, 'the house has its name');
        assert.ok(w.x > K[0] - 3 * w.gr && w.x < K[1] + 3 * w.gr && w.y > K[2] - 3 * w.gr && w.y < K[3] + 3 * w.gr, `the name of the house beside it: ${w.x}/${w.y} at ${K}`); // prettier-ignore
      }
      // no name on another
      const N = W.filter(w => !w.gruppen.length);
      for (let i = 0; i < N.length; i++)
        for (let k = i + 1; k < N.length; k++) {
          const a = N[i],
            b = N[k],
            hb = (a.t.length * a.gr + b.t.length * b.gr) * 0.27,
            hh = (a.gr + b.gr) * 0.4;
          assert.ok(Math.abs(a.x - b.x) > hb || Math.abs(a.y - b.y) > hh, `„${a.t}“ on „${b.t}“`);
        }
    }
  });
}
test('some of the plots were turned, others not', () => assert.ok(gedreht > 3 && gerade > 3, `${gedreht} turned, ${gerade} not`)); // prettier-ignore
