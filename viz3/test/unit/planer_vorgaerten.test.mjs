// front gardens of a few metres (src/entwurf/entwurf_vorn.js), every template on every one of them. A front garden is the way home: the way, the bins, one planting and one small tree – and still
// every theme has a plan of its own, not the same one with other flowers (Falko, 31.12.2026, F17: „Vorgarten 8 × 4 m … Jede Vorlage auf jedes legen, ansehen, nachbessern“)
// Run: node --test viz3/test/unit/planer_vorgaerten.test.mjs       the plots: extra/entwurf/klein.mjs, the pictures: extra/entwurf/testfeld.mjs --klein --orte vorgarten
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB, ENTWLAGE, GBFORM, GBIDEEN, grundstueck, hol, ideenOrt, motor } from './planer_entwuerfe_hilfe.mjs';
import { KLEIN } from '../../extra/entwurf/klein.mjs';
import { messe, urteile, muster, anders } from '../../extra/entwurf/messen.mjs';
const { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await motor(),
  { ENTWMUSTER } = await hol('grund/entwuerfe/entw_muster.js');
const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  GEMALT = {};
// all gardens of one plot, each once
function alle(ort) {
  if (GEMALT[ort]) return GEMALT[ort];
  const site = { ...KLEIN[ort](), land: 'BY', formen: true };
  site.ort = { ...site.ort, bundesland: 'BY', boden: { art: 'lehm' } };
  globalThis.GRUNDSTUECK = { id: 'pruef-' + ort, ort: { land: 'DE', bundesland: 'BY' }, grenze: site.boundary };
  const L = ENTWURF.lies(site, {});
  return (GEMALT[ort] = ENTVORLAGEN.fuer(L, {}).map(({ K }) => {
    const D = ENTWURF.zeichne(L, K, {}, { ...ENTWMOTOR.haken(site, DB), versuche: 1 });
    assert.ok(D, `${ort}/${K.id}: a garden`);
    return { id: K.id, wo: `${ort}/${K.id}`, D, site, I: ENTWMOTOR.idee(D, site) };
  }));
}
const TIEF = ['vorgarten-nord', 'vorgarten-sued', 'vorgarten-tuer', 'vorgarten-tief', 'vorgarten-haus'],
  ALLE = [...TIEF, 'vorgarten-schmal'];

test('the way home, the bins, a tree: nothing is missing before any door, and no adviser objects', () => {
  for (const ort of ALLE)
    for (const { id, wo, D, site, I } of alle(ort)) {
      const S = D.klein.sachen.map(q => q.ding || q.typ);
      assert.ok(D.nurVorn, `${wo}: known as a front garden`);
      assert.deepEqual(urteile(messe(D, site, { I }), D, site).map(e => e.text), [], wo); // prettier-ignore
      assert.deepEqual(GBIDEEN.pruefe(I, site, ENTWLAGE.recht(DB, 'BY'), {}).filter(w => !w.ok && !/^(hecke-grenze|grenze-ok|beet-sonne|quellstein|abend)$/.test(w.k)).map(w => w.text), [], wo); // prettier-ignore
      assert.ok(S.some(s => /^al-tonnenbox/.test(s)), `${wo}: a place for the bins`); // prettier-ignore
      // (two metres to every side is what the law asks for a tree: on three metres there is none, and fruit grows flat along the wall)
      if (TIEF.includes(ort)) assert.ok(D.baeume.length > 0 || id === 'selbstversorger', `${wo}: a small tree`);
      for (const b of D.baeume) assert.ok(b.h <= 5.5 && b.r <= 2.6, `${wo}: ${b.name} is a small one`);
      // half of it grows: gravel with nothing in it is no garden, and in several states not allowed
      const Z = [...muster(D)].filter(c => c !== '.'),
        gruen = Z.filter(c => /[srbgh]/i.test(c)).length / Z.length,
        kies = Z.filter(c => /k/i.test(c)).length / Z.length;
      assert.ok(gruen > 0.34, `${wo}: ${Math.round(gruen * 100)} % green`);
      assert.ok(kies < 0.4, `${wo}: ${Math.round(kies * 100)} % gravel`);
    }
});

test('eighteen themes are eighteen plans', () => {
  for (const [ort, mittel] of [
    ['vorgarten-nord', 0.3],
    ['vorgarten-sued', 0.28],
    ['vorgarten-tuer', 0.27],
    ['vorgarten-tief', 0.19],
  ]) {
    const G = alle(ort).map(g => ({ id: g.id, m: muster(g.D) })),
      P = G.flatMap((a, i) => G.slice(i + 1).map(b => ({ p: `${a.id}/${b.id}`, w: anders(a.m, b.m) }))),
      gleich = P.filter(q => q.w < 0.015);
    assert.ok(G.length >= 17, `${ort}: ${G.length} themes`);
    assert.deepEqual(gleich.map(q => q.p), [], `${ort}: the same plan twice`); // prettier-ignore
    const m = P.reduce((s, q) => s + q.w, 0) / P.length;
    assert.ok(m > mittel, `${ort}: ${Math.round(100 * m)} % of the ground differ between two of them`);
  }
});

test('the door of the house behind the border: the way leads there, and nothing stands before it', () => {
  for (const ort of ['vorgarten-tuer', 'vorgarten-tief', 'vorgarten-schmal'])
    for (const { wo, D, site } of alle(ort)) {
      const [t] = site.nachbartueren,
        l = weit([t.x, t.y], [t.ax, t.ay]),
        n = [(t.ax - t.x) / l, (t.ay - t.y) / l];
      for (const s of [0.4, 0.8]) {
        const p = [t.x + n[0] * s, t.y + n[1] * s],
          k = D.L.R.zelle(...D.L.R.lok(p[0], p[1]));
        assert.ok(D.art[k] && D.flaechen[D.art[k] - 1] === D.terrasse, `${wo}: ${s} m before the door is the place before it`); // prettier-ignore
        for (const q of D.klein.sachen) if (!q.ueber) assert.ok(GBFORM.abstand(q.P, p[0], p[1]) < -0.35, `${wo}: ${q.name} stands before the door`); // prettier-ignore
      }
    }
});

test('the planner tells the engine of that door, and only of doors that open onto the plot', () => {
  const p = grundstueck('teich'),
    K = GBFORM.kasten(p.grenze),
    ohne = ideenOrt(p);
  assert.equal('nachbartueren' in ohne, false, 'a usual plot knows nothing of it');
  const [x, y] = [(K[0] + K[1]) / 2, K[2]],
    tuer = (dx, dy, az, art = 'haustuer') => ({ x: x + dx, y: y + dy, az, art }),
    mit = T => ideenOrt({ ...p, umgebung: { ...p.umgebung, tueren: T } }).nachbartueren || [];
  // (az: where the door looks. North of the southern border lies the garden)
  const P = [[K[0], K[2]], [K[1], K[2]], [K[1], K[3]], [K[0], K[3]]], // prettier-ignore
    q = { ...p, grenze: P },
    hier = T => ideenOrt({ ...q, umgebung: { ...q.umgebung, tueren: T } }).nachbartueren || [];
  assert.deepEqual(hier([tuer(0, -0.2, 0)]).map(d => [d.art, Math.round(d.ay - d.y)]), [['haustuer', 1]]); // prettier-ignore
  assert.equal(hier([tuer(0, -0.2, 180)]).length, 0, 'it looks the other way');
  assert.equal(hier([tuer(0, -3, 0)]).length, 0, 'three metres behind the border');
  assert.equal(hier([tuer(0, -0.2, 0, 'tor')]).length, 0, 'a garage');
  assert.equal(mit([]).length, 0);
  assert.ok(ENTWMUSTER.ORTE.teich);
});
