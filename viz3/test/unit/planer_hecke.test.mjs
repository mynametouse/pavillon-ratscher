// The walls of a garden and the ways in it, every template on plots of very different shape (src/entwurf/entwurf_pflanzung.js hecke, entwurf_plan.js erstInnen, entwurf_dinge.js angeschlossen).
// What is measured here is what stands there in the end, not what the engine thinks of it: from where people sit one looks along straight lines to the border, and something has to be in between
// (seen on the live page on 1.1.2027: beside the fire the hedge had a hole of four metres, and one looked from the fire into the garden next door; the way ended two metres before it in the lawn)
// Run: node --test viz3/test/unit/planer_hecke.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB, ENTWLAGE, GBFORM, GBIDEEN, hol, motor } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await motor(),
  { ENTMUSTER } = await hol('entwurf/entwurf_muster.js');
const ORTE = ['siedlung', 'doppelhaus', 'altbestand', 'sued', 'schrebergarten'],
  // (the templates with a fire on some more of them: a corner, a slope, a triangle, a brook, a plot behind another one)
  FEUER = [
    ['hinten', 'ecke', 'dreieck', 'bach', 'breit', 'hang'],
    ['familiengarten', 'abendgarten', 'skandinavisch'],
  ],
  GEMALT = {};
function alle(ort, nur, von = ort) {
  if (GEMALT[ort]) return GEMALT[ort];
  const site = { ...ENTMUSTER.ort(von), land: 'BY', formen: true };
  site.ort = { ...site.ort, bundesland: 'BY', boden: { art: 'lehm' } };
  globalThis.GRUNDSTUECK = { id: 'pruef-' + ort, ort: { land: 'DE', bundesland: 'BY' }, grenze: site.boundary };
  const L = ENTWURF.lies(site, {});
  return (GEMALT[ort] = ENTVORLAGEN.fuer(L, {})
    .filter(v => !nur || nur.includes(v.K.id))
    .map(({ K }) => {
      const D = ENTWURF.zeichne(L, K, {}, { ...ENTWMOTOR.haken(site, DB), versuche: 1 });
      return { id: K.id, wo: `${ort}/${K.id}`, D, L, site, I: ENTWMOTOR.idee(D, site) };
    }));
}
const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  was = it => (it.o && it.o.moebel ? it.o.moebel[0].d : it.typ),
  // a thing with a free outline in the world: a closed one as its outline, an open one as its line
  form = it => GBFORM.welt(it, it.o.f.zu ? GBFORM.umriss(it.o.f, { q: 0.3 }) : GBFORM.kurve(it.o.f.p.map(q => q.slice(0, 2)), false, 0.25)), // prettier-ignore
  eck = it => {
    const [b, d, a] = [it.o.w || 0.8, it.o.d || 0.8, ((it.az || 0) * Math.PI) / 180],
      k = [Math.sin(a), Math.cos(a)];
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [it.x + (u * b * k[0]) / 2 - (v * d * k[1]) / 2, it.y + (u * b * k[1]) / 2 + (v * d * k[0]) / 2]); // prettier-ignore
  },
  zu = (p, P) => -GBFORM.abstand(P, p[0], p[1]); // (metres from p to a shape, 0 and less inside)

// what hides a seat from next door: hedges (a wild one and one of berries are shrubs in a row), screens, walls as lines, and houses, sheds, trellises as shapes
function waende({ I, L, D }) {
  const H = [...D.hecken.map(h => GBFORM.kurve(h.L.map(p => [p[0], p[1]]), false, 0.25)), ...I.items.filter(it => it.o && it.o.f && /^(hecke|zaun|mauer)-frei$/.test(it.typ)).map(form)], // prettier-ignore
    B = [...(L.site.buildings || []).map(b => b.foot), ...I.items.filter(it => it.o && !it.o.f && /haus|huette|laube|schuppen|sauna|kompost|rankgitter|spalier/.test(was(it))).map(eck)]; // prettier-ignore
  return p => Math.min(99, ...H.map(Q => Math.min(...Q.map(q => weit(p, q)))), ...B.map(P => Math.max(0, zu(p, P))));
}
// the metres of border within reach of m that one sees from there with nothing in between
function loch(g, m, reich) {
  const { L, D } = g,
    wand = waende(g),
    rand = GBFORM.kurve(
      L.site.boundary.map(p => [p[0], p[1]]),
      true,
      0.5
    ),
    offen = [...(L.site.wege || []).filter(w => w.L).flatMap(w => w.L), ...(L.gate ? [L.gate] : [])];
  let n = 0;
  for (const p of rand) {
    const l = weit(p, m);
    // (to the street a garden may be open, and where a way of today comes in there is none)
    const k = L.R.zelle(...L.R.lok(p[0] + ((m[0] - p[0]) * 1) / l, p[1] + ((m[1] - p[1]) * 1) / l));
    if (l > reich || l < 0.3 || k < 0 || L.gebiet[k] === L.vorn || offen.some(q => weit(q, p) < 2)) continue;
    // (the line of sight, from half a metre before the seat to the border)
    let frei = true;
    for (let s = 0.5; s <= l && frei; s += 0.2)
      if (wand([m[0] + ((p[0] - m[0]) * s) / l, m[1] + ((p[1] - m[1]) * s) / l]) < 0.55) frei = false;
    if (frei) n += 0.5;
  }
  return n;
}

test('nobody who sits at the fire looks through a hole in the hedge into the garden next door', () => {
  let n = 0;
  const F = [];
  for (const g of [...ORTE.flatMap(o => alle(o)), ...FEUER[0].flatMap(o => alle(o, FEUER[1]))])
    for (const f of g.I.items.filter(it => /lagerfeuer|kesselfeuer|feuerkorb|feuerschale/.test(was(it)))) {
      n++;
      const l = loch(g, [f.x, f.y], 6.5);
      if (l > 1) F.push(`${g.wo}: ${l} m`);
    }
  assert.ok(n > 20, `${n} fires`);
  assert.deepEqual(F, []);
});

test('beside a terrace, a table and a bench the wall of the garden goes on, too', () => {
  let n = 0,
    mit = 0;
  const F = [];
  for (const ort of ORTE)
    for (const g of alle(ort)) {
      n++;
      const P = g.D.flaechen.filter(f => f.P && /^(terrasse|platz|kueche)$/.test(f.art)),
        l = P.map(f => [f.name, loch(g, GBFORM.mitte(f.P.map(p => [p[0], p[1]])), 5)]).filter(x => x[1] > 1);
      if (l.length) mit++;
      for (const x of l) if (x[1] > 2.5) F.push(`${g.wo}: ${x.join(' ')} m`);
    }
  assert.deepEqual(F, []);
  assert.ok(mit < 0.1 * n, `${mit} of ${n} gardens with a hole of more than a metre`);
});

test('a way ends at what it leads to: at the fire, at the hammock, at the deck, and not somewhere in the lawn', () => {
  const SITZT = /bank|stuhl|sessel|liege|haengematte|tisch|tafel|garnitur|deck/,
    wert = it => (SITZT.test(was(it)) ? 9 : 0) + it.o.w * it.o.d,
    F = [];
  let n = 0;
  for (const ort of ORTE)
    for (const { wo, D, L, I } of alle(ort)) {
      const wege = [...D.wege, ...(L.site.wege || [])].filter(w => w.L && w.L.length > 1).map(w => ({ L: GBFORM.kurve(w.L.map(q => q.slice(0, 2)), false, 0.2), b: w.b || 1 })), // prettier-ignore
        fest = D.flaechen.filter(f => f.P && !f.ecke && /^(terrasse|platz|hof|bestand|spiel)$/.test(f.art)).map(f => GBFORM.kurve(f.P.map(q => q.slice(0, 2)), true, 0.3)), // prettier-ignore
        amWeg = p => Math.min(99, ...wege.map(w => Math.min(...w.L.map(q => weit(p, q))) - w.b / 2), ...fest.map(P => zu(p, P))); // prettier-ignore
      for (const e of D.flaechen.filter(f => f.ecke && f.art === 'platz')) {
        n++;
        const T = I.items.filter(it => it.st === 'ent-ecke-' + e.ecke),
          boden = T.filter(it => it.o.f && ((/^(platz|weg)-frei$/.test(it.typ) && !/^(gras|tritt)$/.test(it.o.belag)) || it.typ === 'teich-frei')), // prettier-ignore
          ding = T.filter(it => !it.o.f && it.o.w * it.o.d > 0.3).sort((a, b) => wert(b) - wert(a))[0],
          ziel = [...boden.map(it => ({ P: form(it), zu: it.o.f.zu, b: it.o.f.b || 0 })), ...(ding ? [{ P: eck(ding), zu: true, b: 1.1 }] : [])], // prettier-ignore
          bis = p => Math.min(99, ...ziel.map(z => (z.zu ? zu(p, z.P) - (z.b || 0) / 2 : Math.min(...z.P.map(q => weit(p, q))) - z.b / 2))), // prettier-ignore
          direkt = Math.min(99, ...wege.flatMap(w => w.L.map(p => bis(p) - w.b / 2)), ...fest.flatMap(P => P.map(bis))),
          steine = T.filter(it => it.typ === 'weg-frei' && /^(tritt|platten)$/.test(it.o.belag)).map(form),
          hin = steine.some(S => [S, S.slice().reverse()].some(Q => amWeg(Q[0]) < 0.5 && bis(Q[Q.length - 1]) < 0.6));
        // (one long step is no gap)
        if (direkt > 1 && !hin) F.push(`${wo}: ${e.name}, ${direkt.toFixed(1)} m`);
      }
    }
  // (an allotment is drawn without them: entwurf_schreber.js)
  assert.ok(n > 50, `${n} corners`);
  assert.deepEqual(F, []);
});

test('a garden that has not asked for it keeps its places where they were: the rule belongs to the planner', () => {
  const site = ENTMUSTER.ort('siedlung'),
    L = ENTWURF.lies(site, {}),
    { K } = ENTVORLAGEN.fuer(L, {}).find(v => v.K.id === 'familiengarten');
  assert.ok(!site.formen && !site.ring);
  assert.equal(ENTWURF.zeichne(L, K, {}, { versuche: 1 }).o.hecke, 0);
  const M = ENTWURF.lies({ ...site, formen: true }, {});
  assert.ok(ENTWURF.zeichne(M, K, {}, { versuche: 1 }).o.hecke > 0.8);
});

test('no garden arrives with a remark in orange: what the advisers of the program object to a moment later is not proposed', async () => {
  const { GBHINWEIS } = await hol('gbau/gb_hinweis_rein.js');
  await hol('gbau/gb_innen.js');
  await hol('gbau/gb_mehr.js');
  const F = [];
  let n = 0;
  // (what has been drawn for the tests above, and the gardens that came with one on 1.1.2027: a sauna in a garden nine metres wide, raised beds along the noon sun, a path into the hedge)
  for (const g of [
    ...Object.values(GEMALT).flat(),
    ...alle('hinten-matte', ['haengematte'], 'hinten'),
    ...alle('ecke-insel', ['waldgarten'], 'ecke'),
    ...alle('dreieck-hof', ['skandinavisch'], 'dreieck'),
  ]) {
    // prettier-ignore
    n++;
    globalThis.GRUNDSTUECK = { id: 'pruef', ort: { land: 'DE', bundesland: 'BY' }, grenze: g.site.boundary };
    for (const w of GBIDEEN.pruefe(g.I, g.site, ENTWLAGE.recht(DB, g.site.land), { echt: true }))
      if (/^(warn|hint)$/.test(w.lvl) && !GBHINWEIS.rat({ lv: w.lvl, k: w.k, art: w.art })) F.push(`${g.wo}: ${w.text}`); // prettier-ignore
  }
  assert.ok(n > 80, `${n} gardens`);
  assert.deepEqual(F, []);
});
