// railings where one could fall more than a metre, handrails beside steps (src/grund/formen/formen_gelaender.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FORMENGELAENDER as G } from '../../src/grund/formen/formen_gelaender.js';
import { FORMENREIN as F } from '../../src/grund/formen/formen_rein.js';
import { ERDE } from '../../src/grund/formen/formen_typen.js';
import { GBFORM } from '../../src/gbau/gb_form.js';

const nah = (a, b, q, was = '') => assert.ok(Math.abs(a - b) <= q, `${was} ${a} statt ${b} (± ${q})`),
  RE = (x0, y0, x1, y1) => ({ p: [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]], zu: true }), // prettier-ignore
  // a level area 8 × 5 m in a slope that rises to the north, its frame that of the world
  platz = (o = {}) => ({ id: 1, typ: 'boden-eben', x: 0, y: 0, az: 90, o: { f: RE(-4, -2.5, 4, 2.5), rand: 'mauer', mauer: 'beton', stufe: 'aus', belag: 'gras', gel: 'stahl', ...o } }), // prettier-ignore
  hang = g => (x, y) => g * y,
  T = Object.fromEntries(ERDE.typen(d => ({ ...d }), []).map(t => [t.id, t]));
// a thing among the others of a draft, as the program builds it: its parts as triangles in its own frame, what is bought, where one is stopped
function bau(L, land, nr = 0, geh) {
  const K = F.aus(L, land),
    it = L[nr],
    i = K.werke.findIndex(w => w.id === it.id),
    o = { ...T[it.typ].def, ...it.o, erd: ERDE.rein(ERDE.miss(K, i, it, G.wehren(L), geh && G.gehbar(L))) },
    X = { P: [], C: [], W: [], L: [], netz: (m, p) => X.P.push({ m, ...p }), fl: (kat, was, menge, e) => X.L.push([was, menge, e]), holz: (...z) => X.L.push(z) }, // prettier-ignore
    B = ERDE.klein[it.typ](X, T[it.typ], o, {}),
    D = X.P.filter(p => /^Gel|^Hand/.test(p.bt || '')).flatMap(({ m, bt, pos, tri }) =>
      Array.from({ length: tri.length / 3 }, (_, t) => ({
        m,
        bt,
        e: [0, 1, 2].map(k => (q => [pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]])(tri[t * 3 + k])),
      }))
    );
  return { K, X, B, D, W: K.werke[i], o, E: D.flatMap(d => d.e) };
}
const stelle = (E, x, y, r) => E.filter(e => Math.hypot(e[0] - x, e[1] - y) < r);

test('two kinds and none, each with a name and a sentence; steel is what one gets unasked', () => {
  assert.deepEqual(Object.keys(G.ARTEN), ['stahl', 'holz', 'aus']);
  for (const a of Object.values(G.ARTEN)) assert.ok(a.name && a.text);
  assert.equal(T['boden-eben'].def.gel, 'stahl');
  assert.equal(T['boden-stufen'].def.gel, 'aus', 'a handrail is asked for');
});
test('above a drop of more than a metre stands a railing, at least 90 cm high; without one, nothing', () => {
  for (const gel of ['stahl', 'holz']) {
    const { E, W, X } = bau([platz({ gel, stufe: 'oben' })], hang(0.3)); // the valley side lies 1.5 m lower
    assert.ok(E.length > 100, gel);
    const oben = Math.max(...E.map(e => e[2]));
    assert.ok(oben >= 0.9 && oben <= 1.15, `${gel}: ${oben}`);
    // along the whole valley side, just inside its edge
    for (let x = -3.8; x <= 3.8; x += 0.2) {
      const S = stelle(E, x, -2.42, 0.2);
      assert.ok(S.length && Math.max(...S.map(e => e[2])) >= 0.9, `${gel}: open at ${x.toFixed(1)}`);
    }
    assert.ok(Math.min(...E.map(e => e[1])) > -2.6, 'not out over the wall');
    assert.ok(!stelle(E, 0, 2.4, 0.6).length, 'none where it lies level with the land');
    assert.ok(
      X.L.some(z => /^Geländer/.test(z[0]) && z[1] > 8 && z[2] === 'm'),
      JSON.stringify(X.L)
    );
    assert.ok(W);
  }
  assert.equal(bau([platz({ gel: 'aus', stufe: 'oben' })], hang(0.3)).D.length, 0);
});
test('a drop of less than a metre needs none', () => {
  assert.equal(bau([platz({ stufe: 'oben' })], hang(0.15)).D.length, 0);
  assert.equal(bau([platz({ rand: 'boeschung', stufe: 'oben' })], hang(0.3)).D.length, 0, 'a bank is no drop');
});
test('no child slips through: between two bars less than 12 cm, posts no more than 1.5 m apart', () => {
  for (const gel of ['stahl', 'holz']) {
    const { E } = bau([platz({ gel, stufe: 'oben' })], hang(0.3)),
      // everything that stands at half its height along the valley side
      X = [...new Set(E.filter(e => e[1] < -2.2 && e[2] > 0.02).map(e => Math.round(e[0] * 1000) / 1000))].sort((a, b) => a - b); // prettier-ignore
    for (let i = 1; i < X.length; i++) assert.ok(X[i] - X[i - 1] < 0.121, `${gel}: ${X[i - 1]} … ${X[i]}`);
  }
});
test('above a wall that holds the hill it stands on the land behind the wall', () => {
  const { E, W } = bau([platz({ stufe: 'unten' })], hang(0.3)); // dug in: the hill stands 1.5 m above it
  const S = stelle(E, 0, 2.5 + 0.14 + 0.1, 0.25);
  assert.ok(S.length, 'behind the wall');
  nah(Math.max(...S.map(e => e[2])), 0.3 * 2.7 - W.z + 0.95, 0.12, 'as high over the land there');
  assert.ok(!stelle(E, 0, -2.4, 0.5).length);
});
test('it opens where a way comes through', () => {
  const weg = { id: 2, typ: 'boden-stufen', x: 0, y: 0, az: 90, o: { f: { p: [[0, -1], [0, -9]], b: 1.2 }, art: 'stein', rand: 'mauer', mauer: 'beton' } }, // prettier-ignore
    { E } = bau([platz({ stufe: 'oben' }), weg], hang(0.3));
  assert.ok(!E.some(e => Math.abs(e[0]) < 0.55 && e[1] < -2), 'free, as wide as the way');
  assert.ok(stelle(E, 1.2, -2.42, 0.3).length && stelle(E, -1.2, -2.42, 0.3).length, 'and closed beside it');
});
test('a walker is stopped by it', () => {
  const { X } = bau([platz({ stufe: 'oben' })], hang(0.3)),
    C = X.C.filter(c => c[5] > 0.8 && c[4] < 0.3);
  assert.ok(C.length > 3);
  assert.ok(C.reduce((s, c) => s + c[1] - c[0], 0) > 7.5, 'all along');
});

// ---------------- handrails ----------------
const treppe = (o = {}, p = [[0, 2.5], [0, -2.5]]) => ({ id: 9, typ: 'boden-stufen', x: 0, y: 0, az: 90, o: { f: { p, b: 1.2 }, art: 'stein', rand: 'boeschung', mauer: 'beton', gel: 'stahl', seite: 'rechts', ...o } }); // prettier-ignore
test('a handrail runs 85 to 90 cm over the front edges of the steps, on the right as one goes down', () => {
  for (const p of [
    [
      [0, 2.5],
      [0, -2.5],
    ],
    [
      [0, -2.5],
      [0, 2.5],
    ],
  ])
    // prettier-ignore
    for (const gel of ['stahl', 'holz']) {
      const { E, W } = bau([treppe({ gel }, p)], hang(0.45)),
        z0 = W.stand(0, 0);
      assert.ok(W.stufen.length > 8);
      // (down is south, so the right hand is in the west)
      assert.ok(E.every(e => e[0] < -0.6), `${gel}: beside the way, not in it`);
      for (const q of W.stufen) {
        const S = E.filter(e => Math.abs(e[1] - q.y) < 0.25 && e[2] > q.oben - z0 + 0.5);
        assert.ok(S.length, `${gel}: none at ${q.y.toFixed(2)}`);
        const h = Math.max(...S.map(e => e[2])) - (q.oben - z0);
        assert.ok(h > 0.8 && h < 1.06, `${gel}: ${h.toFixed(2)} over the step at ${q.y.toFixed(2)}`);
      }
      // a hand finds it before the first step and after the last
      const Y = E.map(e => e[1]);
      assert.ok(Math.max(...Y) > Math.max(...W.stufen.map(q => q.y)) + 0.25, 'above');
      assert.ok(Math.min(...Y) < Math.min(...W.stufen.map(q => q.y)) - 0.25, 'below');
    }
});
test('on the left, on both sides, or none', () => {
  const x = o => bau([treppe(o)], hang(0.45)).E.map(e => e[0]);
  assert.ok(x({ seite: 'links' }).every(v => v > 0.6));
  const b = x({ seite: 'beide' });
  assert.ok(b.some(v => v > 0.6) && b.some(v => v < -0.6));
  assert.equal(x({ gel: 'aus' }).length, 0);
});
test('steps between high walls get the railing of a drop, and no second rail beside it', () => {
  // the way leaves an area 1.8 m over the land: its side walls are higher than a metre up there
  const oben = platz({ f: RE(-4, 0, 4, 5), stufe: 'oben', h: 1.6, gel: 'aus' }),
    w = treppe({ rand: 'mauer', seite: 'beide' }, [[0, 1], [0, -7]]), // prettier-ignore
    { E, X } = bau([w, oben], () => 0);
  assert.ok(E.length);
  assert.ok(X.L.some(z => /^Geländer/.test(z[0])) || X.L.some(z => /^Handlauf/.test(z[0])));
  assert.ok(!E.some(e => Math.abs(e[0]) < 0.6 && e[1] < 0), 'the way stays free');
});
test('… and steps cut deep into the land none where a hedge runs along the cut', () => {
  // the way climbs out of an area dug 1.8 m into level land: whoever walks up there could fall onto the steps
  const unten = platz({ f: RE(-4, -5, 4, 0), stufe: 'oben', h: -1.8, gel: 'aus' }),
    w = treppe({ rand: 'mauer' }, [[0, -1], [0, 7]]), // prettier-ignore
    hecke = x => ({ id: 7, typ: 'hecke-frei', x: 0, y: 0, az: 90, o: { h: 1.5, f: { p: [[x, -0.5], [x, 7]] } } }), // prettier-ignore
    seite = (B, s) => B.E.filter(e => e[0] * s > 0.6).length,
    ohne = bau([w, unten], () => 0),
    mit = bau([w, unten, hecke(1.3)], () => 0);
  assert.ok(seite(ohne, 1) && seite(ohne, -1), 'on both sides without one');
  assert.equal(seite(mit, 1), 0, 'the hedge guards the cut');
  assert.equal(seite(mit, -1), seite(ohne, -1), 'the other side as before');
});
test('everything it needs has a price', () => {
  const naht = readFileSync(new URL('../../planer/naht_formen.py', import.meta.url), 'utf8'),
    liste = readFileSync(new URL('../../src/gbau/gb_liste.js', import.meta.url), 'utf8'),
    PREISE = [...(naht + liste).matchAll(/\['([^'\]]+)', ([\d.]+),/g)].map(m => m[1]);
  for (const gel of ['stahl', 'holz'])
    for (const { X } of [bau([platz({ gel, stufe: 'oben' })], hang(0.3)), bau([treppe({ gel })], hang(0.45))])
      for (const [was] of X.L.filter(z => /Gel|Hand|Pfosten/.test(z[0])))
        assert.ok(PREISE.some(p => was.startsWith(p)), was); // prettier-ignore
});
test('a long railing stays light enough for a laptop', () => {
  const { D } = bau([platz({ stufe: 'oben' })], hang(0.3));
  assert.ok(D.length < 260 * 12, `${D.length} triangles for 12 m`);
  assert.ok(GBFORM);
});
test('where a hedge, a fence or a wall keeps one from the edge there is no railing', () => {
  const talseite = (...L) => bau([platz({ stufe: 'oben' }), ...L], hang(0.3)),
    frei = (typ, y, h, p = [[-4, 0], [0.5, 0]]) => ({ id: 2, typ, x: 0, y, az: 90, o: { h, f: { p } } }), // prettier-ignore
    lang = B => +(B.X.L.find(z => /^Geländer/.test(z[0])) || [0, 0])[1],
    ganz = lang(talseite());
  // along half of the valley side: there none, beyond it as before
  for (const was of [
    frei('hecke-frei', -2.1, 1.5),
    frei('zaun-frei', -2.2, 1),
    { id: 2, typ: 'hecke', x: -1.75, y: -2.1, az: 90, o: { w: 4.5, h: 1.6 } },
  ]) {
    const B = talseite(was);
    assert.ok(!stelle(B.E, -2, -2.42, 0.8).length, `${was.typ}: none behind it`);
    assert.ok(stelle(B.E, 2.5, -2.42, 0.3).length, `${was.typ}: beyond its end there is`);
    assert.ok(lang(B) < ganz - 3, `${lang(B)} of ${ganz} m`);
  }
  // a low one, one that stands down at the foot of the wall, one in the middle of the area: none of them helps
  for (const was of [
    frei('hecke-frei', -2.1, 0.4),
    frei('hecke-frei', -3.2, 1.5),
    frei('hecke-frei', 0, 1.5, [
      [-2.5, 0],
      [0.5, 0],
    ]),
  ])
    nah(lang(talseite(was)), ganz, 0.01, JSON.stringify(was.o));
});
test('above a wall that holds the hill one stands only where one walks up there: along a way or a seat, not along a meadow', () => {
  const lang = B => +(B.X.L.find(z => /^Geländer/.test(z[0])) || [0, 0])[1],
    unten = platz({ stufe: 'unten' }), // (its uphill side is dug 1.5 m into the hill)
    F0 = (typ, p, o = {}) => ({ id: 2, typ, x: 0, y: 0, az: 90, o: { ...o, f: { p, ...(typ === 'weg-frei' ? { b: 1 } : { zu: true }) } } }), // prettier-ignore
    kasten = (x0, y0, x1, y1) => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]], // prettier-ignore
    wie = (...L) => bau([unten, ...L], hang(0.3), 0, true);
  assert.ok(lang(bau([unten], hang(0.3))) > 7, 'nothing is known of what lies up there: a railing');
  assert.equal(lang(wie()), 0, 'nothing lies up there: none');
  assert.equal(lang(wie(F0('wiese-frei', kasten(-6, 2.6, 6, 8)))), 0, 'a meadow');
  assert.equal(lang(wie(F0('beet-frei', kasten(-6, 2.6, 6, 4)))), 0, 'a bed');
  assert.equal(
    lang(
      wie(
        F0('weg-frei', [
          [-6, 4.9],
          [6, 4.9],
        ])
      )
    ),
    0,
    'a way two metres behind it'
  );
  assert.ok(
    lang(
      wie(
        F0('weg-frei', [
          [-6, 3.3],
          [6, 3.3],
        ])
      )
    ) > 7,
    'a way along the edge'
  );
  const halb = lang(wie(F0('platz-frei', kasten(-4, 2.7, -1, 6))));
  assert.ok(halb > 2.5 && halb < 5.5, `a seat at one end of it: ${halb} m`);
  // on the area itself one always walks: its valley side has one, whatever lies on the hill
  assert.ok(lang(bau([platz({ stufe: 'oben' })], hang(0.3), 0, true)) > 7);
});
test('it runs on to where the drop ends, and never stands there as a single piece', () => {
  // the land before the edge dips: more than a metre lower only along a good metre in the middle, more than 70 cm along three and a half
  const mulde = (x, y) => (y < -2.5 ? -0.4 - 0.7 * Math.exp(-((x / 2.1) ** 2)) : 0),
    { X, B } = bau([platz({ stufe: 'aus', h: 0 })], mulde),
    lang = +(X.L.find(z => /^Geländer/.test(z[0])) || [0, 0])[1];
  assert.ok(B.gelaender, 'a railing');
  assert.ok(lang > 3.2 && lang < 6, `${lang} m`);
});

test('an edge shorter than a step gets none: it would be a post or two that keep nobody back', () => {
  const kante = l => [{ seite: 'tal', zu: false, hoch: 1.5, lang: l, p: [[0, 0, 0, 1.5], [l, 0, 0, 1.5]] }]; // prettier-ignore
  assert.equal(G.strecken(kante(0.6), 0.3, undefined, 1).length, 0, '60 cm');
  assert.equal(G.strecken(kante(1.2), 0.3, undefined, 1).length, 1, '1.20 m');
});
