// the engine's ways on a slope: they branch off where the other way is as high as the place they lead to (src/entwurf/entwurf_form.js weg)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { ENTFORM } from '../../src/entwurf/entwurf_form.js';
import { ENTKONZEPT } from '../../src/entwurf/entwurf_konzept.js';
import { ENTMUSTER } from '../../src/entwurf/entwurf_muster.js';
import { ENTWURF } from '../../src/entwurf/entwurf.js';

// a way of today runs along x = 0 down the slope (12 cm a metre), beside it from y = 5 to 13 a place that lies level, its middle as high as the land there
const R = { q: 0.2, nu: 50, nv: 110, u0: -2, v0: -1 },
  L = { R },
  ort = k => [R.u0 + ((k % R.nu) + 0.5) * R.q, R.v0 + (((k / R.nu) | 0) + 0.5) * R.q],
  lage = fall => {
    const kosten = new Float32Array(R.nu * R.nv),
      hoehe = new Float32Array(R.nu * R.nv);
    for (let k = 0; k < kosten.length; k++) {
      const [x, y] = ort(k),
        platz = x > 1.6 && x < 5.6 && y > 5 && y < 13;
      kosten[k] = Math.abs(x) < 0.6 ? 0.25 : platz ? 0.6 : 1.05;
      hoehe[k] = -fall * (platz ? 9 : y);
    }
    return { kosten, hoehe };
  },
  // where a line enters the place
  hinein = P => {
    for (let i = 1; i < P.length; i++)
      if (P[i][0] > 1.6) {
        const t = (1.6 - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
        return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t;
      }
  };

test('on level ground a way takes the shortest line into a place', () => {
  const { kosten } = lage(0);
  assert.ok(hinein(ENTFORM.weg(L, kosten, [0, 0], [3.6, 9], {})) < 7.5);
});
test('on a slope it goes on until it is as high as the place, then straight in without a step', () => {
  for (const gerade of [false, true]) {
    const { kosten, hoehe } = lage(0.12),
      P = ENTFORM.weg(L, kosten, [0, 0], [3.6, 9], { hoehe, gerade }),
      y = hinein(P);
    assert.ok(Math.abs(y - 9) < 1.3, `it enters at ${y}`);
  }
});
test('… but no long way round for a small step', () => {
  const { kosten, hoehe } = lage(0.12);
  for (let k = 0; k < hoehe.length; k++) if (ort(k)[1] > 5 && ort(k)[0] > 1.6) hoehe[k] = -0.12 * 5 - 0.1; // prettier-ignore
  assert.ok(hinein(ENTFORM.weg(L, kosten, [0, 0], [3.6, 9], { hoehe })) < 7.5);
});

// the width of a way is free: a bed, a chair or the sand at its end or beside it would be walked into
let gemerkt = null;
const gaerten = () => {
  if (gemerkt) return gemerkt;
  gemerkt = [];
  for (const [id, site] of [
    ...ENTMUSTER.ORTE.map(o => [o.id, ENTMUSTER.ort(o.id)]),
    ...Array.from({ length: 12 }, (_, i) => [`Zufall ${100 + i}`, ENTMUSTER.zufall(100 + i)]),
  ]) {
    // prettier-ignore
    const L = ENTWURF.lies(site);
    for (const K of ENTKONZEPT.KONZEPTE) {
      const D = ENTWURF.zeichne(L, K, {}, { streng: true, versuche: 1 });
      if (D) gemerkt.push([`${id}/${K.id}`, D]);
    }
  }
  return gemerkt;
};
test('no way runs through a house', () => {
  for (const [wo, D] of gaerten())
    for (const w of D.wege)
      for (const p of GBFORM.kurve(w.L, false, 0.2))
        for (const h of D.L.site.buildings) assert.ok(GBFORM.abstand(h.foot, p[0], p[1]) < 0.05, `${wo}: ${w.name} im Haus ${h.name || h.key}`); // prettier-ignore
});
test('nothing stands in a way: no bed, no chair, no sandpit, no shed, at its end or beside it', () => {
  for (const [wo, D] of gaerten()) {
    const dinge = [...(D.beetreihen || []).map(b => ['Beet', b.P]), ...[...(D.moebel || []), ...(D.bauten || [])].filter(m => m.P).map(m => [m.was || m.typ, m.P])]; // prettier-ignore
    for (const w of D.wege) {
      // (as it is drawn: a soft one with round ends, one with an edge of steel all but straight)
      const W = GBFORM.band(GBFORM.kurve(w.L, false, 0.2), w.b, {
        kappe: ['fluss', 'kreis'].includes(D.form) ? 0.6 : 0.1,
      }).P;
      for (const [was, P] of dinge)
        P.forEach((p, i) => {
          const q = P[(i + 1) % P.length];
          for (let t = 0; t < 1; t += 0.1) {
            const rein = GBFORM.abstand(W, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t);
            assert.ok(rein < 0.08, `${wo}: ${was} steht ${Math.round(rein * 100)} cm im ${w.name}`);
          }
        });
    }
  }
});
test('a way ends where its room begins, straight on to it, and leaves no gap', () => {
  for (const [wo, D] of gaerten())
    for (const w of D.wege) {
      const L = GBFORM.kurve(w.L, false, 0.1);
      for (const Q of [L, [...L].reverse()]) {
        const [p, q] = [Q[0], Q[1]],
          raum = D.flaechen.find(f => f.P && ['kueche', 'hof', 'spiel', 'platz'].includes(f.art) && GBFORM.abstand(GBFORM.kurve(f.P, true, 0.3), p[0], p[1]) > 0); // prettier-ignore
        if (!raum) continue;
        assert.ok(GBFORM.abstand(GBFORM.kurve(raum.P, true, 0.3), p[0], p[1]) < 0.1, `${wo}: ${w.name} läuft in „${raum.name}“`); // prettier-ignore
        assert.ok(q);
      }
    }
});
