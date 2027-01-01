// „Bachlauf am Hang“: drawn as one line from its spring downhill, it runs in level basins from stone to stone and falls from each into the next – the steps come from the ground,
// not from a choice (gbau/gb_hangbach.js; F17, package 5: today's brook lies level in pieces of four metres, which on a slope became a row of brown mounds)
import test from 'node:test';
import assert from 'node:assert/strict';
import { hol } from './planer_entwuerfe_hilfe.mjs';
const { GBKAT } = await hol('gbau/gb_katalog.js'),
  { GBBAU } = await hol('gbau/gb_bau.js'),
  { GBUFER } = await hol('gbau/gb_bachufer.js'),
  { GBLISTE } = await hol('gbau/gb_liste.js'),
  { GBREGELN } = await hol('gbau/gb_regeln.js'),
  { GBHANGBACH } = await hol('gbau/gb_hangbach.js');
await hol('gbau/gb_innen.js');
await hol('gbau/gb_mehr.js');
const ID = 'wasserlauf-frei',
  BAHN = { p: [[-3, 0.5], [-1, -0.3], [1, 0.4], [3, -0.2]], b: 1.2 }, // prettier-ignore
  bau = (o = {}) => GBBAU.build(ID, { f: BAHN, ...o }),
  // the points of a part on a ground: every one on the place it stands on
  punkte = (p, boden) => {
    const n = GBUFER.netz(p),
      aus = [];
    for (let i = 0; i < n.pos.length / 3; i++) {
      const [x, y] = [n.pos[i * 3], -n.pos[i * 3 + 2]],
        frei = Number.isNaN(n.fuss[i * 2]);
      aus.push({ x, y, z: n.pos[i * 3 + 1] + boden(frei ? x : n.fuss[i * 2], frei ? y : n.fuss[i * 2 + 1]), z0: n.pos[i * 3 + 1] }); // prettier-ignore
    }
    return aus;
  },
  hang = g => x => -g * x; // falls towards +x, the way the brook is drawn

test('it is drawn as a line, and the older brook in pieces stays as it is', () => {
  const T = GBKAT.typ(ID);
  assert.ok(T, 'no such thing in the catalogue');
  assert.equal(T.name, 'Bachlauf am Hang');
  assert.equal(T.frei, 'linie');
  assert.ok(T.fl, 'it lies on the ground');
  assert.equal(GBKAT.typ('wasserlauf').name, 'Bachlauf');
});

test('on any slope its water stands level in every basin, above the ground, and each lies lower than the one before', () => {
  const B = bau();
  for (const g of [0.03, 0.12, 0.26, 0.45]) {
    const W = B.parts.filter(p => p.m === 'u_wasser' && p.u.becken != null).sort((a, b) => a.u.becken - b.u.becken),
      hoch = W.map(p => punkte(p, hang(g)));
    assert.ok(W.length >= 8, `only ${W.length} basins on 6 m`);
    hoch.forEach((P, i) => {
      const z = P.map(q => q.z);
      assert.ok(Math.max(...z) - Math.min(...z) < 1e-6, `slope ${g}: basin ${i} is not level`);
      // (its middle: across the line the ground may rise a hand)
      for (const q of W[i].u.L) assert.ok(z[0] > hang(g)(q[0]) + 0.004, `slope ${g}: basin ${i} lies in the ground at ${q[0].toFixed(2)}`); // prettier-ignore
      if (i) assert.ok(z[0] < hoch[i - 1][0].z - 0.3 * g, `slope ${g}: basin ${i} lies no lower than the one before`);
    });
  }
});

test('on level ground too one sees its water: it stands over the gravel it lies in', () => {
  const B = bau(),
    kies = B.parts.filter(p => p.m === 'u_kies' && p.u.P && p.u.hoch),
    oben = Math.max(...kies.map(p => p.u.hoch));
  assert.ok(kies.length, 'no bed of gravel');
  for (const p of B.parts.filter(q => q.m === 'u_wasser' && q.u.becken != null))
    for (const q of punkte(p, () => 0)) assert.ok(q.z > oben + 0.012, `basin ${p.u.becken}: its water at ${q.z}, the gravel at ${oben}`); // prettier-ignore
});

test('the water falls from each basin into the next, and nothing stands in the air', () => {
  const B = bau();
  for (const g of [0.03, 0.12, 0.26, 0.45]) {
    const boden = hang(g),
      spiegel = new Map(B.parts.filter(p => p.m === 'u_wasser' && p.u.becken != null).map(p => [p.u.becken, punkte(p, boden)[0].z])); // prettier-ignore
    for (const p of B.parts.filter(q => q.u && q.u.fall != null)) {
      const P = punkte(p, boden),
        [oben, unten] = [Math.max(...P.map(q => q.z)), Math.min(...P.map(q => q.z))],
        ziel = spiegel.get(p.u.fall + 1) ?? boden(P.reduce((a, q) => (q.z < a.z ? q : a)).x);
      if (p.m === 'u_wasser') assert.ok(oben >= spiegel.get(p.u.fall) - 0.002, `slope ${g}: the lip ${p.u.fall} begins below its basin`); // prettier-ignore
      else assert.ok(unten <= ziel + 0.002, `slope ${g}: the fall ${p.u.fall} ends ${(unten - ziel).toFixed(2)} m above the water`); // prettier-ignore
    }
    // what carries a basin reaches into the ground all along its lower end
    for (const p of B.parts.filter(q => q.u && q.u.kern != null)) {
      const P = punkte(p, boden);
      for (const q of P) assert.ok(Math.min(...P.filter(r => Math.hypot(r.x - q.x, r.y - q.y) < 0.05).map(r => r.z)) < boden(q.x) + 0.01, `slope ${g}: body ${p.u.kern} hangs in the air`); // prettier-ignore
    }
  }
});

test('it falls in strands between which one sees the wet stone, not as a sheet of white', () => {
  const B = bau(),
    lippen = new Map(B.parts.filter(p => p.m === 'u_wasser' && p.u.fall != null).map(p => [p.u.fall, p.u.L[0]]));
  assert.ok(lippen.size >= 8);
  const weiss = B.parts
    .filter(p => p.m === 'u_gruen' && p.u.L && p.u.L.some(q => q.includes('schaum') && q[4] > 2))
    .flatMap(p => p.u.L); // (hanging, not lying)
  for (const [i, l] of lippen) {
    const F = B.parts.filter(p => p.m === 'u_strahl' && p.u.fall === i),
      breit = F.reduce((s, p) => s + p.u.L[p.u.L.length >> 1][3], 0) / l[3],
      hell = weiss.filter(q => Math.hypot(q[0] - l[0], q[1] - l[1]) < 2 * l[3]).reduce((s, q) => s + q[6], 0) / (2 * l[3]); // prettier-ignore
    assert.ok(F.length >= 2, `fall ${i}: one sheet`);
    assert.ok(breit > 0.35 && breit < 0.75, `fall ${i}: water over ${Math.round(100 * breit)} % of the sill`);
    assert.ok(hell > 0.15 && hell < 0.5, `fall ${i}: white over ${Math.round(100 * hell)} % of it`);
  }
});

test('no two basins are alike: a long pool, then a hurried step', () => {
  const L = bau().extra.bach.becken.map(([x, y], i, A) => (i ? Math.hypot(x - A[i - 1][0], y - A[i - 1][1]) : 0)).slice(1), // prettier-ignore
    [kurz, lang] = [Math.min(...L), Math.max(...L)];
  assert.ok(lang > 1.5 * kurz, `all between ${kurz.toFixed(2)} and ${lang.toFixed(2)} m`);
  assert.ok(kurz > 0.3 && lang < 1.1, `${kurz.toFixed(2)} to ${lang.toFixed(2)} m`);
});

test('froth stays where the water falls in: no flakes drift about on the pools like scraps of paper', () => {
  const B = bau(),
    faelle = B.parts.filter(p => p.m === 'u_strahl' && p.u.fall != null),
    karten = B.parts.filter(p => p.m === 'u_gruen' && p.u.L && p.u.L.some(q => q.includes('schaum')));
  assert.ok(faelle.length >= 8 && karten.length >= 8);
  let n = 0;
  for (const p of karten)
    for (const q of p.u.L.filter(q => q.includes('schaum'))) {
      // (from the nearest end of a fall, the card's own size counted in)
      const d = Math.min(...faelle.map(f => f.u.L.at(-1)).map(z => Math.hypot(z[0] - q[0], z[1] - q[1])));
      assert.ok(d < 0.3, `a flake ${d.toFixed(2)} m from the next fall`);
      n++;
    }
  assert.ok(n / faelle.length <= 9, `${(n / faelle.length).toFixed(1)} pieces of froth for each fall`);
});

test('a wider one is wider water, a longer one has more basins, and the stone is a choice', () => {
  const schmal = bau({ f: { ...BAHN, b: 0.8 } }),
    breit = bau({ f: { ...BAHN, b: 2 } }),
    lang = bau({ f: { p: [[-5, 0], [0, 0.6], [5, 0]], b: 1.2 } }); // prettier-ignore
  assert.ok(breit.extra.bach.breit > 1.6 * schmal.extra.bach.breit);
  assert.ok(lang.extra.bach.becken.length > bau().extra.bach.becken.length);
  assert.deepEqual(GBKAT.typ(ID).wahl.find(w => w.k === 'stein').opt.map(o => o.id), ['kalk', 'sand', 'grau']); // prettier-ignore
  assert.ok(bau({ stein: 'sand' }).list.some(e => /Sandstein/.test(e.bez)));
  // (light enough for a laptop: eleven metres of brook are a few trees)
  const tri = lang.parts.filter(p => p.u).reduce((s, p) => s + GBUFER.netz(p).n, 0);
  assert.ok(tri < 45000, `${tri} triangles`);
});

test('the list has all it takes – liner, stones, gravel, pump, hose, plants – each with a price', () => {
  const B = bau(),
    R = GBLISTE.rows(B).fl;
  for (const re of [/Teichfolie/, /Uferstein/, /Kies/, /pumpe/i, /schlauch/i, /^Pflanze/]) assert.ok(R.some(r => re.test(r.bez)), String(re)); // prettier-ignore
  for (const r of R) assert.ok(r.m2 > 0 && GBLISTE.preis(r, B.o)[0] > 0, 'no price: ' + r.bez);
  // (running into a pond it needs no basin of its own)
  assert.ok(
    R.some(r => /Wasserbecken/.test(r.bez)) && !bau({ ende: 'teich' }).list.some(e => /Wasserbecken/.test(e.bez))
  );
});

test('it is laid from above downhill, whichever way it was drawn', () => {
  const P = [[0, 0], [2, 1], [5, 1]]; // prettier-ignore
  assert.deepEqual(
    GBHANGBACH.bergab(P, x => -0.2 * x),
    P
  );
  assert.deepEqual(
    GBHANGBACH.bergab(P, x => 0.2 * x),
    P.slice().reverse()
  );
  // (on level ground it stays as it was drawn)
  assert.deepEqual(
    GBHANGBACH.bergab(P, () => 3),
    P
  );
});

test('the adviser says how it is built, how high the pump has to lift it, and where the ground is against it', () => {
  const it = { id: 1, typ: ID, x: 0, y: 0, az: 90, o: { f: BAHN } },
    B = bau(),
    rat = (site = {}) =>
      GBREGELN.check([{ ...it, B }], { brook: null, trees: [], ...site }, {}).filter(w => w.id === 1),
    [tipp] = rat().filter(w => w.k === 'hangbach');
  assert.ok(tipp && tipp.lvl === 'tipp', JSON.stringify(rat()));
  for (const re of [/waagerecht/, /Folie/, /Vlies/, /FI-Schalter/]) assert.match(tipp.grund, re);
  assert.match(tipp.text, /Becken am Ende/);
  assert.match(GBHANGBACH.rat(ID, bau({ ende: 'teich' }), {})[0][2], /im Teich/);
  assert.deepEqual(GBHANGBACH.rat('wasserlauf', B, {}), []);
  // within ten metres of a real brook it is not to be joined to it
  assert.ok(rat({ brook: () => 4 }).some(w => w.k === 'bach-teich' && w.lvl === 'hint'));
  // what only the ground knows
  const sagt = boden => GBHANGBACH.gelaende(it, B, boden);
  const [hub, ...mehr] = sagt(x => -0.25 * x);
  assert.deepEqual(mehr, []);
  assert.equal(hub.lvl, 'tipp');
  // 6 m of line at one in four are 1.5 m, and a tenth for every metre of hose
  assert.match(hub.text, /1,5 m hoch.*rund 2,3 m/);
  assert.match(hub.grund, /3700 Liter/);
  assert.deepEqual(sagt(x => 0.25 * x).map(w => [w.lvl, w.k]), [['hint', 'bach-bergauf']]); // prettier-ignore
  assert.deepEqual(sagt(x => (x < 0 ? -0.25 * x : 0.2 * x)).map(w => w.k), ['bach-bergauf']); // prettier-ignore
  // (the bank round a pond falls one metre in one and a half: that it can do)
  assert.deepEqual(
    sagt(x => -0.66 * x).map(w => w.k),
    ['bach-hub']
  );
  assert.deepEqual(sagt(x => -0.8 * x).map(w => w.k), ['bach-hub', 'bach-steil']); // prettier-ignore
});

test('what it costs is said as an estimate: once to build it, and every year for the pump', () => {
  const it = { id: 1, typ: ID, x: 0, y: 0, az: 90, o: { f: BAHN } },
    [k, ...mehr] = GBHANGBACH.kosten(it, bau(), 1834);
  assert.deepEqual(mehr, []);
  assert.deepEqual([k.id, k.lvl, k.k], [1, 'tipp', 'bach-kosten']);
  // 110 W, ten hours a day from April to October, 37 cents: 87 €
  assert.match(k.text, /rund 1\.800 €.*rund 90 € im Jahr/);
  assert.match(k.grund, /geschätzt/i);
  assert.match(k.grund, /110 Watt.*37 Cent.*BDEW/);
  assert.match(GBHANGBACH.kosten(it, bau({ f: { ...BAHN, b: 0.8 } }), 640)[0].text, /rund 650 €.*rund 50 € im Jahr/); // prettier-ignore
});
