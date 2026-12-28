// steps in the ways of a drawn garden (src/grund/entwuerfe/entw_stufen.js): on every slope one gets everywhere on foot
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hol, DB, GBFORM, ENTWLAGE, grundstueck, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF } = await hol('entwurf/entwurf.js'),
  { ENTWMOTOR } = await hol('grund/entwuerfe/entw_motor.js'),
  { FORMENREIN } = await hol('grund/formen/formen_rein.js'),
  { FORMENWEG } = await hol('grund/formen/formen_weg.js'),
  { GBKAT } = await hol('gbau/gb_katalog.js');
const DA = new Map();
function garten(n, id) {
  const k = n + id;
  if (!DA.has(k)) {
    const p = grundstueck(n);
    globalThis.GRUNDSTUECK = p;
    const site = ideenOrt(p),
      g = ENTWURF.alle(ENTWURF.lies(site, {}), {}, { ...ENTWMOTOR.haken(site, DB), nur: id });
    let s;
    while (!(s = g.next()).done);
    const I = ENTWMOTOR.idee(s.value[0], site),
      E = I.items.map((it, i) => ({ ...it, id: i + 1, o: GBKAT.opts(it.typ, it.o) || it.o }));
    DA.set(k, {
      site,
      I,
      E,
      K: FORMENREIN.aus(E, ENTWLAGE.hoehe(site), { bleibt: site.buildings.map(b => b.foot) }),
      wege: E.filter(it => it.typ === 'weg-frei'),
      stufen: E.filter(it => it.typ === 'boden-stufen'),
    });
  }
  return DA.get(k);
}
const HANG = [['steil', 'fluss'], ['steil', 'klar'], ['hof', 'kreise'], ['teich', 'wild'], [3, 'ernte'], [5, 'achse']]; // prettier-ignore
// a way by its length: [{ s, x, y, h }] every five centimetres
const gang = ({ K }, w) => {
  const L = GBFORM.welt(w, GBFORM.kurve(w.o.f.p, false, 0.25)),
    ort = FORMENWEG.ort(L),
    n = Math.floor(GBFORM.laenge(L) / 0.05);
  return Array.from({ length: n + 1 }, (_, i) => ({ s: i * 0.05, ...ort(i * 0.05) })).map(q => ({
    ...q,
    h: K.hoehe(q.x, q.y),
  }));
};
test('on a slope one can walk every way: nowhere a wall to climb, nowhere so steep that one slides', () => {
  for (const [n, id] of HANG) {
    const G = garten(n, id),
      S = G.K.werke.flatMap(w => w.stufen || []);
    for (const w of G.wege) {
      const Q = gang(G, w),
        naht = Q.map(q => S.some(t => Math.hypot(t.x - q.x, t.y - q.y) < w.o.f.b / 2 + 0.6));
      for (let i = 1; i < Q.length; i++)
        assert.ok(Math.abs(Q[i].h - Q[i - 1].h) < 0.21, `${n}/${id}: ${(Q[i].h - Q[i - 1].h).toFixed(2)} m high at ${Q[i].x.toFixed(1)} ${Q[i].y.toFixed(1)}`); // prettier-ignore
      for (let i = 20; i < Q.length; i++)
        if (!naht.slice(i - 20, i + 1).some(Boolean))
          assert.ok(Math.abs(Q[i].h - Q[i - 20].h) < 0.2, `${n}/${id}: ${Math.round((Q[i].h - Q[i - 20].h) * 100)} % at ${Q[i].x.toFixed(1)} ${Q[i].y.toFixed(1)}`); // prettier-ignore
    }
  }
});
test('… and none hangs askew on the slope', () => {
  for (const [n, id] of HANG) {
    const G = garten(n, id);
    for (const w of G.wege) {
      const Q = gang(G, w).filter((_, i) => i % 5 === 0),
        schief = Q.filter(q => Math.abs(G.K.hoehe(q.x - q.u[1] * 0.3, q.y + q.u[0] * 0.3) - G.K.hoehe(q.x + q.u[1] * 0.3, q.y - q.u[0] * 0.3)) > 0.09); // prettier-ignore
      assert.ok(schief.length < 0.34 * Q.length + 4, `${n}/${id}: ${schief.length} of ${Q.length} places`);
    }
  }
});
test('steps know their way, are made of what suits it and have walls only where these hold something', () => {
  for (const [n, id] of HANG) {
    const G = garten(n, id),
      E = structuredClone(G.E);
    assert.equal(FORMENREIN.folge(E), false, 'nothing moves when a garden is laid');
    for (const s of E.filter(it => it.typ === 'boden-stufen')) {
      const w = E.find(it => it.id === s.o.fuer.id);
      assert.ok(w && w.typ === 'weg-frei' && w.x === s.x && w.y === s.y, `${n}/${id}: its way`);
      assert.equal(s.o.art, ['mulch', 'gras', 'bohlen'].includes(w.o.belag) ? 'holz' : 'stein');
      assert.ok(s.o.erd && Array.isArray(s.o.erd.laeufe), 'measured');
      const hoch = Math.max(0, ...s.o.erd.mauer.map(m => m.hoch));
      assert.ok(s.o.rand === 'mauer' ? hoch > 0.35 : !hoch, `${n}/${id}: ${s.o.rand} ${hoch}`);
    }
  }
  assert.ok(garten('steil', 'fluss').stufen.length >= 2);
});
test('on level ground nothing of this is there', () => {
  for (const [n, id] of [['reihe', 'klar'], ['klein', 'fluss']]) assert.equal(garten(n, id).stufen.length, 0); // prettier-ignore
});
