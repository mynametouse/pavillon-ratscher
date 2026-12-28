// V57 (28.12.2026): four more templates in the one library, each for a plot of a kind of its own – a court without lawn, a long narrow garden, one for the rain of the roof, one that is hardly
// watered (src/entwurf/entwurf_vorlagen.js passt, mal). They are offered where they belong, what they are about is really there, and the advisers of the planner have nothing against them.
// Run: node --no-warnings --test viz3/test/unit/natur_vorlagen_klein.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DB, ENTWLAGE, ENTWMUSTER, GBFORM, GBIDEEN, grundstueck, hol, ideenOrt, motor, urteil } from './planer_entwuerfe_hilfe.mjs'; // prettier-ignore
const { ENTWURF, ENTWMOTOR } = await motor(),
  { ENTMUSTER } = await hol('entwurf/entwurf_muster.js'),
  { ENTWORTE } = await hol('entwurf/entwurf_worte.js'),
  ort = name => ((globalThis.GRUNDSTUECK = grundstueck(name)), ideenOrt(globalThis.GRUNDSTUECK)),
  wahl = (site, id) => ENTWURF.liste(ENTWURF.lies(site, {}), {}).find(a => a.K.id === id),
  male = (site, id, versuche = 2) =>
    ENTWURF.zeichne(ENTWURF.lies(site, {}), wahl(site, id).K, {}, { ...ENTWMOTOR.haken(site, DB), streng: true, versuche }), // prettier-ignore
  weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  // (what the law allows is no objection: as in planer_vorschlaege_urteil.test.mjs)
  ERLAUBT = new Set(['hecke-grenze', 'grenze-ok', 'beet-sonne']),
  einwaende = (I, site) => [
    ...GBIDEEN.pruefe(I, site, ENTWLAGE.recht(DB, site.land), {}).filter(w => !w.ok && !ERLAUBT.has(w.k)).map(w => w.text), // prettier-ignore
    ...urteil(I, site).fehler.filter(q => q.art !== 'berater').map(q => q.text),
  ],
  // the points of a way, a hand's breadth apart
  punkte = L => GBFORM.kurve(L.map(p => p.slice()), false, 0.15); // prettier-ignore

test('each is offered where the plot is one for it, and first where it is made for it', () => {
  const rang = (name, id) => {
    const L = ENTWURF.lies(typeof name === 'string' ? ort(name) : name, {});
    return ENTWURF.liste(L, {}).findIndex(a => a.K.id === id) + 1;
  };
  assert.equal(rang('innenhof', 'hof'), 1);
  assert.equal(rang('handtuch', 'gartenzimmer'), 1);
  for (const n of ['hof', 'teich', 'steil']) {
    assert.equal(rang(n, 'hof'), 0, n + ' is no court');
    assert.equal(rang(n, 'gartenzimmer'), 0, n + ' is not narrow');
    assert.ok(rang(n, 'regengarten') > 0, n);
  }
  assert.equal(rang('steil', 'kiesgarten'), 0, 'gravel rolls away on a slope');
  // sand suits the gravel, clay does not; where the page cannot shape its ground there is no hollow
  const site = ort('klein'),
    mit = art => wahl({ ...site, ort: { ...site.ort, boden: { art } } }, 'kiesgarten').wert;
  assert.ok(mit('sand') > mit('lehm') && mit('lehm') > mit('ton'));
  assert.equal(rang({ ...site, formen: false }, 'regengarten'), 0);
});

test('the court: paving instead of a lawn, a tree in it with a bench round its trunk, green on the walls, lights over the table', () => {
  for (const name of ['innenhof', 'reihe']) {
    const site = ort(name),
      D = male(site, 'hof', 6),
      I = ENTWMOTOR.idee(D, site),
      baum = D.baeume.find(b => b.wozu === 'hof'),
      haken = ENTWMOTOR.haken(site, DB);
    assert.ok(!D.flaechen.some(f => /^(rasen|wiese|obst|hain)$/.test(f.art) && f.id !== 'vornMitte'), name);
    assert.ok(baum && GBFORM.abstand(D.raum.mitte.P, baum.x, baum.y) > 1.4, name + ': it stands in the paving');
    assert.ok(GBFORM.abstand(site.boundary, baum.x, baum.y) >= haken.abstand(baum.h, 'baum', baum.id), 'as far from the neighbour as the law asks'); // prettier-ignore
    const bank = I.items.find(it => it.typ === 'ding' && it.o.moebel[0].d === 'baumbank');
    assert.ok(bank && weit([bank.x, bank.y], [baum.x, baum.y]) < 0.02);
    // (its round of chippings is cut out of the slabs: nothing lies on something else)
    for (const it of I.items.filter(q => q.st === 'ent-mitte'))
      assert.ok(GBFORM.abstand(GBFORM.welt(it, GBFORM.umriss(it.o.f)), baum.x, baum.y) < -1.3, name);
    assert.equal(I.items.filter(it => it.typ === 'lichterkette-frei').length, 2);
    if (name === 'innenhof') assert.ok(D.ranken.length > 0 && D.ranken.every(r => DB.byId.get(r.id).schicht === 'kletter')); // prettier-ignore
    assert.deepEqual(einwaende(I, site), [], name);
  }
});

test('the narrow garden: hedges reach past the middle from one side and then from the other, and the way goes round them', () => {
  const site = ort('handtuch'),
    D = male(site, 'gartenzimmer', 6),
    H = D.hecken.filter(h => h.quer),
    R = D.L.R;
  assert.equal(H.length, 2);
  const lage = H.map(h => h.L.map(p => R.lok(p[0], p[1])[0]).sort((a, b) => a - b)),
    halb = D.L.typ.breite / 2;
  for (const [a, b] of lage) assert.ok(b - a > halb * 0.75 && b - a < 2 * halb - 1.2, `${b - a} m of ${2 * halb}`);
  assert.ok(Math.sign(lage[0][0] + lage[0][1]) !== Math.sign(lage[1][0] + lage[1][1]), 'from both sides');
  for (const w of D.wege)
    for (const p of punkte(w.L))
      for (const h of H) assert.ok(-GBFORM.abstand(GBFORM.band(h.L, h.b).P, p[0], p[1]) > w.b / 2 - 0.05, w.name + ' runs through a hedge'); // prettier-ignore
  assert.equal(D.guete.teile.find(t => t.id === 'wege').wert > 0.9, true, 'every room can be reached');
  assert.deepEqual(einwaende(ENTWMOTOR.idee(D, site), site), []);
});

test('the rain garden: a hollow large enough for the roof, away from walls and neighbour, dug before anything grows in it', () => {
  for (const name of ['teich', 'handtuch', 'hof']) {
    const site = ort(name),
      D = male(site, 'regengarten'),
      I = ENTWMOTOR.idee(D, site),
      f = D.raum.mulde,
      dach = GBFORM.inhalt(D.L.haus.foot);
    assert.ok(f && f.m2 >= 3.6 && f.m2 <= 0.24 * dach, `${name}: ${f.m2} m² for ${dach} m² of roof`);
    for (const p of f.P) {
      assert.ok(GBFORM.abstand(site.boundary, p[0], p[1]) > 1.6, name + ': from the neighbour');
      for (const b of site.buildings) assert.ok(GBFORM.abstand(b.foot, p[0], p[1]) < -2.4, name + ': from the walls');
    }
    const i = I.items.findIndex(it => it.typ === 'boden-mulde'),
      j = I.items.findIndex(it => it.typ === 'beet-frei' && it.o.pflanzung === 'feucht');
    assert.ok(i >= 0 && j > i, 'the ground first');
    assert.ok(
      D.baeume.every(b => -GBFORM.abstand(f.P, b.x, b.y) > b.r),
      name + ': no crown over it'
    );
    for (const w of D.wege) assert.ok(punkte(w.L).every(p => GBFORM.abstand(f.P, p[0], p[1]) < 0.1), w.name + ' runs through it'); // prettier-ignore
    // (the bed of the rain ends in it, or at the last way before it: under that it runs through a pipe)
    const R = I.items.filter(it => it.st === 'ent-rinne');
    if (f.rinne) assert.ok(R.length && R.some(it => GBFORM.welt(it, it.o.f.p).some(p => GBFORM.abstand(f.P, p[0], p[1]) > -2.6)), name); // prettier-ignore
    assert.deepEqual(einwaende(I, site), [], name);
  }
});

test('the gravel garden: islands of plants with room to walk all round, in one piece of gravel', () => {
  for (const name of ['teich', 'klein']) {
    const site = ort(name),
      D = male(site, 'kiesgarten'),
      I = ENTWMOTOR.idee(D, site),
      S = D.flaechen.filter(f => f.insel),
      G = GBFORM.kurve(D.raum.mitte.P, true, 0.25);
    assert.ok(S.length, name);
    for (const f of S) for (const p of f.P) assert.ok(GBFORM.abstand(G, p[0], p[1]) > 0.4, name + ': gravel all round');
    for (const [k, f] of S.entries()) for (const g of S.slice(k + 1)) for (const p of g.P) assert.ok(-GBFORM.abstand(f.P, p[0], p[1]) > 0.5, name + ': and between them'); // prettier-ignore
    assert.equal(I.items.filter(it => it.st === 'ent-mitte').length, 1, 'not cut to pieces');
    assert.ok(!D.flaechen.some(f => f.art === 'rasen' && !f.frei), name + ': no lawn');
    assert.deepEqual(einwaende(I, site), [], name);
  }
});

test('on plots by chance they come out whole or not at all, and say everything in both languages', () => {
  // (the names of the trees have their English in the planner's own tables)
  const J = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')),
    ORDNER = '../../src/grund/sprache/en/',
    EN = Object.assign(J('../../extra/entwurf/englisch.json'), ...fs.readdirSync(new URL(ORDNER, import.meta.url)).filter(f => /\.json$/.test(f)).map(f => J(ORDNER + f))), // prettier-ignore
    S = new Set();
  let n = 0;
  ENTWORTE.sprache((satz, w) => (S.add(satz), satz.replace(/\{(\w+)\}/g, (g, k) => (w && w[k] !== undefined ? w[k] : assert.fail(satz + ' without ' + k))))); // prettier-ignore
  try {
    for (const site of [
      ...['stadt', 'reihenhaus', 'doppelhaus', 'breit', 'sued'].map(ENTMUSTER.ort),
      ...[3, 7, 21, 61, 72, 77].map(ENTMUSTER.zufall),
    ]) {
      // prettier-ignore
      site.formen = true;
      const L = ENTWURF.lies(site, {});
      for (const { K } of ENTWURF.liste(L, {}).filter(a =>
        /^(kiesgarten|regengarten|gartenzimmer|hof)$/.test(a.K.id)
      )) {
        // prettier-ignore
        const D = ENTWURF.zeichne(L, K, {}, { streng: true, versuche: 1 });
        if (!D) continue;
        n++;
        assert.ok(D.guete.punkte > 60, `${K.id}: ${D.guete.punkte}`);
        assert.ok({ hof: D.raum.hofbaum, regengarten: D.raum.mulde, gartenzimmer: D.hecken.some(h => h.quer), kiesgarten: D.raum.mitte }[K.id], K.id); // prettier-ignore
      }
    }
  } finally {
    ENTWORTE.sprache();
  }
  assert.ok(n >= 22, n + ' gardens');
  assert.deepEqual(
    [...S].filter(x => !EN[x] && !/^\{/.test(x) && x.length > 3),
    [],
    'without English'
  );
  assert.ok(Object.keys(ENTWMUSTER.KLEIN).length === 2);
});
