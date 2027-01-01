// steps in the ways of a drawn garden (src/grund/entwuerfe/entw_stufen.js): on every slope one gets everywhere on foot
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hol, GBFORM, ENTWLAGE, grundstueck, ideenOrt, motor } from './planer_entwuerfe_hilfe.mjs';
const { ENTWMOTOR, entwurf } = await motor(),
  { ENTWSTUFEN } = await hol('grund/entwuerfe/entw_stufen.js'),
  { FORMENREIN } = await hol('grund/formen/formen_rein.js'),
  { FORMENWEG } = await hol('grund/formen/formen_weg.js'),
  { GBKAT } = await hol('gbau/gb_katalog.js');
const DA = new Map();
function garten(n, id, antworten = {}) {
  const k = n + id + JSON.stringify(antworten);
  if (!DA.has(k)) {
    const p = grundstueck(n);
    globalThis.GRUNDSTUECK = p;
    const site = ideenOrt(p),
      I = ENTWMOTOR.idee(entwurf(site, id, antworten), site),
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
// as high as one stands: on the ground, on a step, on the wall a stair stands before (that one is its topmost step)
const stand = (K, x, y) => {
  let h = K.hoehe(x, y);
  for (const W of K.werke)
    for (const q of W.frei || []) {
      const [dx, dy] = [x - q.x, y - q.y],
        s = dx * q.u[0] + dy * q.u[1],
        stufe = (q.z - q.fuss) / q.n;
      if (Math.abs(dy * q.u[0] - dx * q.u[1]) > q.b / 2 + 0.05 || s < -0.5 || s > q.n * q.l) continue;
      h = Math.max(h, s < 0 ? q.z : q.z - Math.floor(s / q.l) * stufe);
    }
  return h;
};
// a way by its length: [{ s, x, y, h }] every five centimetres
const gang = ({ K }, w) => {
  const L = GBFORM.welt(w, GBFORM.kurve(w.o.f.p, false, 0.25)),
    ort = FORMENWEG.ort(L),
    n = Math.floor(GBFORM.laenge(L) / 0.05);
  return Array.from({ length: n + 1 }, (_, i) => ({ s: i * 0.05, ...ort(i * 0.05) })).map(q => ({
    ...q,
    h: stand(K, q.x, q.y),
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
const ENG = [...HANG, [1, 'diagonal'], [1, 'klar'], [8, 'diagonal'], [8, 'achse']]; // prettier-ignore
test('no step is too high or too short for a foot, and every way ends on the ground', () => {
  for (const [n, id] of ENG)
    for (const w of garten(n, id).K.werke.filter(q => q.art === 'stufen')) {
      const wo = `${n}/${id} at ${w.L[0].map(v => v.toFixed(1))}`;
      for (const q of w.stufen) {
        const h = q.oben - q.unten;
        assert.ok(h < 0.2 && h > 0.09, `${wo}: ${h.toFixed(3)} high`);
      }
      // (as deep as the norm asks of a stair in a house, 23 cm; before a single step there is level ground enough, however short its stone; steps that stand free before a wall are counted from there)
      w.stufen.forEach((q, i) => {
        const v = w.stufen[i - 1];
        if (!v || v.dir !== q.dir) return;
        // (stones that stand free before a wall count from there)
        const l = !v.frei === !q.frei ? q.s - v.s : Math.hypot(q.x - v.x, q.y - v.y);
        assert.ok(l > 0.245, `${wo}: ${l.toFixed(2)} deep`);
      });
      assert.ok(!w.eng, `${wo}: too steep`);
      for (const d of w.haengt) assert.ok(Math.abs(d) < 0.08, `${wo}: ends ${d.toFixed(2)} off the ground`);
    }
});
test('what has to stand level stays level: no way beside it lies on it, no bank runs over it', () => {
  for (const [n, id] of ENG) {
    const { K, site } = garten(n, id),
      wege = K.werke.filter(q => q.art === 'stufen');
    for (const w of K.werke.filter(q => q.art === 'eben')) {
      const [x0, x1, y0, y1] = GBFORM.kasten(w.P);
      for (let x = x0; x < x1; x += 0.25)
        for (let y = y0; y < y1; y += 0.25) {
          if (w.R.an(x, y) < 0.05 || site.buildings.some(b => GBFORM.abstand(b.foot, x, y) > -0.1)) continue;
          // (but where a stair is cut into it)
          if (wege.some(v => v.R.an(x, y) > -0.3 && v.stufen.some(t => !t.frei && Math.hypot(t.x - x, t.y - y) < 1.6))) continue; // prettier-ignore
          assert.ok(Math.abs(K.hoehe(x, y) - w.stand(x, y)) < 0.03, `${n}/${id} at ${x.toFixed(1)} ${y.toFixed(1)}: ${(K.hoehe(x, y) - w.stand(x, y)).toFixed(2)}`); // prettier-ignore
        }
      // a way that only passes by does not lie on it; one that comes in askew is as high as the place from where its first side touches it
      for (const v of wege) {
        const ort = FORMENWEG.ort(v.L),
          lang = GBFORM.laenge(v.L),
          drauf = s => {
            const { x, y } = ort(s);
            return w.R.an(x, y) > -1e-3;
          };
        for (let s = 0; s < lang; s += 0.25) {
          if ([-1, -0.5, 0, 0.5, 1].some(d => drauf(Math.max(0, Math.min(lang, s + d))))) continue;
          const { x, y, u } = ort(s);
          for (const q of [-1, 1]) {
            const t = (q * v.b) / 2,
              kante = Math.abs(K.hoehe(x - u[1] * t * 0.9, y + u[0] * t * 0.9) - K.hoehe(x, y));
            assert.ok(w.R.an(x - u[1] * t, y + u[0] * t) < 0.08 || kante < 0.03, `${n}/${id}: the edge of a place, ${kante.toFixed(2)} high, in a way at ${x.toFixed(1)} ${y.toFixed(1)}`); // prettier-ignore
          }
        }
      }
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
      // (a modern garden holds its ground with concrete, its stairs are of the same: entwurf_vorlagen.js mauer)
      const beton = E.some(q => q.typ === 'boden-eben' && q.o.mauer === 'beton');
      assert.ok(beton ? s.o.art === 'beton' : s.o.art === (['mulch', 'gras', 'bohlen'].includes(w.o.belag) ? 'holz' : 'stein') || (w.o.belag === 'gras' && s.o.art === 'stein')); // prettier-ignore
      assert.ok(s.o.erd && Array.isArray(s.o.erd.laeufe), 'measured');
      const hoch = Math.max(0, ...s.o.erd.mauer.map(m => m.hoch));
      assert.ok(s.o.rand === 'mauer' ? hoch > 0.35 : !hoch, `${n}/${id}: ${s.o.rand} ${hoch}`);
    }
  }
  assert.ok(garten('steil', 'fluss').stufen.length >= 2);
});
test('a stair and the walls beside it are of the same kind as the wall it leads through', () => {
  const site = { boden: true, buildings: [] },
    weg = (belag, p = [[0, 0], [0, -7]]) => ({ id: 4, typ: 'weg-frei', x: 0, y: 0, az: 90, o: { belag, f: { p, b: 1.2 } } }), // prettier-ignore
    platz = o => ({ id: 1, typ: 'boden-eben', x: 0, y: 1, az: 90, o: { f: { p: [[-4, -2.5, 1], [4, -2.5, 1], [4, 2.5, 1], [-4, 2.5, 1]], zu: true }, rand: 'mauer', stufe: 'oben', ...o } }), // prettier-ignore
    art = (belag, eben, p) => (s => [s.o.art, s.o.mauer].join())(ENTWSTUFEN.lege([weg(belag, p)], eben, site, (x, y) => 0.3 * y)[0]); // prettier-ignore
  assert.equal(art('kies', [platz({ mauer: 'trocken' })]), 'stein,trocken');
  assert.equal(art('kies', [platz({ mauer: 'beton' })]), 'beton,beton');
  assert.equal(art('platten', [platz({ mauer: 'gabionen' })]), 'stein,gabionen');
  assert.equal(art('kies', [platz({ mauer: 'palisaden' })]), 'holz,palisaden');
  // in the lawn beside a wall of stone: stone, too; bark and boards ask for timber
  assert.equal(art('gras', [platz({ mauer: 'trocken' })]), 'stein,trocken');
  assert.equal(art('mulch', [platz({ mauer: 'trocken' })]), 'holz,trocken');
  // a place with banks has none, one far away does not count
  assert.equal(art('gras', [platz({ rand: 'boeschung', mauer: 'beton' })]), 'holz,trocken');
  assert.equal(art('kies', [platz({ mauer: 'beton' })], [[9, 0], [9, -7]]), 'stein,trocken'); // prettier-ignore
});
test('whoever wants it easy in old age has a hand on a rail beside every stair, the others are not given one', () => {
  for (const [id, art] of [
    ['klar', 'stahl'],
    ['ernte', 'holz'],
  ]) {
    // prettier-ignore
    const S = garten('steil', id, { wer: ['alt'] }).stufen;
    assert.ok(S.length, id);
    assert.deepEqual([...new Set(S.map(s => s.o.gel))], [art], id);
  }
  assert.deepEqual([...new Set(garten('steil', 'klar').stufen.map(s => s.o.gel))], ['aus']);
});
test('on level ground nothing of this is there', () => {
  for (const [n, id] of [['reihe', 'klar'], ['klein', 'fluss']]) assert.equal(garten(n, id).stufen.length, 0); // prettier-ignore
});
