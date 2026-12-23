// v27-insel: the ready-made forest garden and the eight islands as the window „Waldgarten“ and the two advisers see them, without a browser: dead wood and mushrooms
// in every mixture at both sites, the ground covered, nothing in the dark, nothing hungry – and no word from an adviser against an island at its best places.
// Run: node --test viz3/test/unit/v27_insel.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GBIDEEN } from '../../src/gbau/gb_ideen.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBSZENEN as G } from '../../src/gbau/gb_szenen.js';
import '../../src/gbau/gb_innen.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import '../../src/gg/gg_szenen_dinge.js';
import { GPRULES } from '../../src/gplan/gplan_rules.js';
import { GPSUN } from '../../src/gplan/gplan_sun.js';
import { GPWALD } from '../../src/gplan/gp_waldgarten.js';

GBIDEEN.dinge = GGDATEN;
const lies = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')),
  PF = '../../extra/pflanzen/dist/gartenplaner/',
  DATEN = GPWALD.daten({
    pflanzen: lies(PF + 'pflanzen.json'),
    regeln: lies(PF + 'regeln.json'),
    gilden: lies(PF + 'gilden.json'),
    wald: lies('../../extra/waldgarten/dist/gartenplaner/waldgarten.json'),
  }),
  DB = DATEN.db,
  LAGEN = { echt: lies('fixtures/garten_site_echt.json'), alt: lies('fixtures/garten_site0.json') },
  WALD = GBIDEEN.D.GAERTEN.find(g => g.id === 'waldgarten');

// a drawn garden → what the window takes (gg/gg_waldgarten.js sammle): outlines and options of the things, the kinds a bed is made of, by their number
function eingabe(site, idee, jahr) {
  const arten = B => {
    const z = {};
    for (const p of B.parts || [])
      for (const q of p.t === 'pflanze' ? [p] : /^(gruen|bausatz|halme)$/.test(p.t) ? p.liste || [] : [])
        if (q.art) z[q.art] = (z[q.art] || 0) + 1;
    return z;
  };
  return {
    daten: DATEN,
    site,
    jahr,
    bauten: idee.items.map((it, i) => {
      const o = GBKAT.opts(it.typ, it.o),
        B = GBBAU.build(it.typ, it.o);
      return {
        key: 'g:' + i,
        typ: it.typ,
        name: it.name || it.typ,
        x: it.x,
        y: it.y,
        az: it.az,
        o,
        arten: arten(B),
        P: o.f ? GBFORM.welt(it, GBFORM.umriss(o.f)).map(p => [p[0], p[1]]) : GBREGELN.grundriss(it, B),
      };
    }),
    pflanzen: idee.pflanzen.map((q, i) => ({ key: 'p:' + i, id: q.id, x: q.x, y: q.y })),
  };
}
const ding = (I, d) => I.items.filter(it => it.o && it.o.moebel && it.o.moebel[0].d === d).length;

test('the forest garden, freshly laid: every mixture at both sites has dead wood and mushrooms, and its ground is grown over', () => {
  for (const [lage, site] of Object.entries(LAGEN))
    for (const seed of WALD.beste) {
      const I = GBIDEEN.erzeuge({ site, db: DB, gestalt: 'waldgarten', seed, zeit: 1e9 }),
        R = GPWALD.rechne(eingabe(site, I, 5)),
        wo = `${lage}, Mischung ${seed}`,
        neu = Object.values(R.je).filter(k => !k.heute);
      assert.ok(ding(I, 'sz-totholz') >= 1 && ding(I, 'sz-pilzstaemme') >= 1, `${wo}: altes Holz, Pilzstämme`);
      assert.ok(!R.luecken.some(l => l.id === 'totholz'), `${wo}: ${R.luecken.map(l => l.id)}`);
      assert.equal(R.schichten.find(s => s.id === 'pilz').stand, 'da', `${wo}: Stockwerk Pilz`);
      assert.deepEqual(neu.filter(k => k.licht === 'dunkel' || k.naehr === 'hungert').map(k => k.name), [], wo); // prettier-ignore
      assert.deepEqual(R.bluete.luecke || [], [], `${wo}: von März bis Oktober blüht etwas`);
      // (at the real site; the older one is narrower and has more of today in it)
      assert.ok(R.boden.bedeckt >= (lage === 'echt' ? 0.55 : 0.4), `${wo}: ${R.boden.satz}`);
      // what the card promises
      if (lage === 'echt')
        for (const st of [
          'waldlichtung',
          'lichtungsbaeume',
          'insel-schatten',
          'insel-apfel',
          'insel-sonne',
          'insel-beeren',
          'bachwald',
          'wildecke',
          'tafelrund',
        ])
          // prettier-ignore
          assert.ok(I.stuecke.includes(st), `${wo}: ${st} fehlt`);
      if (lage === 'echt') assert.ok(I.pflanzen.filter(p => p.id === 'hasel').length >= 2, `${wo}: Haseln am Rand`);
    }
});

test('an island at its best places: neither adviser has a word against light, distance or the direction an animal’s house looks to', () => {
  const S = LAGEN.echt,
    segD = (p, a, b) => {
      const ux = b[0] - a[0],
        uy = b[1] - a[1],
        l2 = ux * ux + uy * uy,
        t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l2)) : 0;
      return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
    },
    brook = (x, y) => Math.min(...S.bach.line.slice(1).map((b, i) => segD([x, y], S.bach.line[i], b))),
    werfer = [
      ...S.buildings.filter(b => b.h).map(b => ({ foot: b.foot, h: b.h })),
      ...S.trees.map(t => ({ x: t[0], y: t[1], c: { zb: t[3] * 0.35, zc: t[3] * 0.65, a: t[3] * 0.32, r: t[2] } })),
    ],
    ctx = { boundary: S.boundary, buildings: S.buildings, paths: S.paths, pathW: S.pathW, bridge: S.bridge, brook, ditch: S.bach.ditch, wet: S.bach.wet, trees: S.trees }, // prettier-ignore
    U = {
      grenze: S.boundary,
      bauten: S.buildings.map(b => ({ key: b.key, name: b.name, gen: b.gen, h: b.h, P: b.foot })),
      baeume: S.trees.map(t => ({ x: t[0], y: t[1], R: t[2] || 1.5, h: t[3] || 6, r: 0.25, name: 'dem Baum' })),
      dinge: [],
      geplant: [],
      wege: S.paths.map(p => p.pts || p).filter(p => Array.isArray(p) && Array.isArray(p[0])),
      bach: brook,
      bruecke: S.bridge,
      boden: () => 0,
      nord: 0,
      sonne: (m, h) => GPSUN.sun(2026, m, 15, h),
      schatten: (x, y, z, dazu = []) => GPSUN.shadeShare(x, y, z, [...werfer, ...dazu], 2026, 6, 21, 40).share,
    },
    dreh = it => (((it.az - 90) % 360) + 360) % 360;
  let n = 0;
  for (const Z of G.LISTE.filter(z => z.gruppe === 'insel'))
    for (const g of [0, 1]) {
      const L = G.baue(Z.id, { g, k: 0 }),
        O = G.plaetze(Z.id, U, 2, L);
      assert.ok(O.length, `${Z.id}: kein Platz`);
      for (const o of O) {
        const E = G.setze(L, o, U),
          plan = { items: E.pflanzen.map(q => ({ id: q.id, x: q.x, y: q.y, jahr: 2026 })) },
          W = [5, 10].flatMap(age => GPRULES.check(plan, DB, ctx, { year: 2026, age })).filter(w => w.level === 'warn' || /^(licht|krone|grenze)$/.test(w.key)); // prettier-ignore
        assert.deepEqual([...new Set(W.map(w => w.text))], [], `${Z.id} ${g} bei ${o.x}/${o.y}`);
        for (const it of E.items) {
          const w = dreh(it);
          if (it.typ === 'nistkasten' || it.typ === 'igelhaus')
            assert.ok(w > 20 && w < 215, `${Z.id}: ${it.typ} schaut nach ${w}`);
          if (it.typ === 'steinhaufen' || it.typ === 'insektenhotel')
            assert.ok(w > 110 && w < 250, `${Z.id}: ${it.typ} schaut nach ${w}`);
        }
        n++;
      }
    }
  assert.ok(n >= 16, n + ' Plätze');
});

test('where it is too dark for a small plant of an island, its like for the shade takes its place', () => {
  const L = G.baue('insel-bach', { g: 1, k: 0 }),
    hell = G.setze(L, { x: 0, y: 0, az: 90 }, { schatten: () => 0.2 }).pflanzen.map(p => p.id),
    dunkel = G.setze(L, { x: 0, y: 0, az: 90 }, { schatten: () => 0.9 }).pflanzen.map(p => p.id);
  assert.ok(hell.includes('maedesuess') && !hell.includes('straussenfarn'));
  assert.ok(!dunkel.includes('maedesuess') && dunkel.includes('straussenfarn'));
  assert.equal(hell.length, dunkel.length);
  // (the layout itself stays as it is: the next place has light again)
  assert.ok(L.pflanzen.some(p => p.id === 'maedesuess'));
});
