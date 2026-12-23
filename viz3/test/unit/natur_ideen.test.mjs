// natur-ideen (Falko, 22.12.2026: „Kieswege … Zäune … alles ist sehr gerade, eckig, kantig, rechtwinklig“): gardens that swing by themselves
// (gbau/gb_ideen_natur.js) and „Natürlicher machen“ for a plan of straight pieces (gbau/gb_natuerlich.js) – pure geometry on the site of today:
// inside the border, nothing over a house, a trunk or water, ways wide enough and one net, nothing lost, the same seed the same garden.
// Run: node --test viz3/test/unit/natur_ideen.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GBFORM as F } from '../../src/gbau/gb_form.js';
import { GBNATUR as N } from '../../src/gbau/gb_natuerlich.js';
import { GBIDEEN as G } from '../../src/gbau/gb_ideen.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';

const SITE = JSON.parse(fs.readFileSync(new URL('./fixtures/garten_site0.json', import.meta.url), 'utf8'));
const PF = new URL('../../extra/pflanzen/dist/gartenplaner/', import.meta.url);
const J = f => JSON.parse(fs.readFileSync(new URL(f, PF), 'utf8'));
const DB = GPMODEL.index({ pflanzen: J('pflanzen.json'), regeln: J('regeln.json'), gilden: J('gilden.json') });
const ARTEN = ['weg', 'beet', 'wiese', 'rasen', 'platz', 'teich', 'huegel', 'hecke', 'zaun', 'mauer'];
// the free types come from other modules one after the other: here they count as there, so that the geometry is tested as it will be
const frei = f => {
  ARTEN.forEach(a => N.alsob.add(a + '-frei'));
  try {
    return f();
  } finally {
    N.alsob.clear();
  }
};
const umriss = it => F.welt(it, F.umriss(it.o.f, { q: 0.4 }));
const bach = (x, y) => N.randD(SITE.bach.line, x, y, true);
const linie = it => /^(weg|hecke|zaun|mauer)-frei$/.test(it.typ);
const weich = it => /^(wiese|rasen)-frei$/.test(it.typ);
// the largest turn within half a metre of a line (radians): a corner has about 1.5
const knick = L => {
  let k = 0;
  const Q = N.gleich(L, 0.5);
  for (let i = 1; i + 1 < Q.length; i++) {
    const a = Math.atan2(Q[i][1] - Q[i - 1][1], Q[i][0] - Q[i - 1][0]),
      b = Math.atan2(Q[i + 1][1] - Q[i][1], Q[i + 1][0] - Q[i][0]);
    k = Math.max(k, Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))));
  }
  return k;
};
// everything a free form may never do
function sauber(items, wo) {
  const L = items.filter(it => it.o && it.o.f).map(it => ({ it, P: umriss(it) }));
  for (const { it, P } of L) {
    const w = `${wo}: ${it.typ} bei ${it.x}/${it.y}`;
    assert.equal(F.kreuzt(P) && !linie(it), false, w + ' crosses itself');
    for (const p of P) assert.ok(F.abstand(SITE.boundary, p[0], p[1]) > 0.05, w + ' leaves the plot');
    for (const b of [...SITE.buildings, ...SITE.reserve]) {
      // (a way may brush the wall of the door it leads to; the place kept free for the pavilion is no wall: the old garage stands on it today,
      // its door 0.85 m inside that rim)
      const tief = Math.max(...P.map(p => F.abstand(b.foot, p[0], p[1])));
      assert.ok(
        tief < (it.typ === 'weg-frei' ? (b.key === 'pavillon' ? 0.9 : 0.35) : 0.05),
        `${w} lies ${tief.toFixed(2)} m inside ${b.key}`
      );
    }
    for (const t of SITE.trees) if (!weich(it)) assert.ok(!F.drin(P, t[0], t[1]), w + ' runs over a trunk');
    if (it.typ !== 'weg-frei' && !weich(it) && it.typ !== 'hecke-frei')
      assert.ok(Math.min(...P.map(p => bach(p[0], p[1]))) > 10, w + ' lies in the strip at the brook');
  }
  // what lies beside each other does not lie on each other (ways join, and lead into places)
  const fl = L.filter(e => e.it.typ !== 'weg-frei');
  for (let i = 0; i < fl.length; i++)
    for (let j = i + 1; j < fl.length; j++)
      assert.ok(
        !N.nahe(fl[i].P, fl[j].P, -0.12),
        `${wo}: ${fl[i].it.typ} on ${fl[j].it.typ} at ${fl[j].it.x}/${fl[j].it.y}`
      );
  for (const w of L.filter(e => e.it.typ === 'weg-frei'))
    for (const f of fl)
      if (f.it.typ !== 'platz-frei' && f.it.typ !== 'hecke-frei')
        assert.ok(!N.nahe(w.P, f.P, -0.15), `${wo}: a way over ${f.it.typ} at ${f.it.x}/${f.it.y}`);
  return L;
}
// the ways as lines: they hang together, begin at the gate, reach the workshop
function netzPruefen(items, wo) {
  const W = items
      .filter(it => it.typ === 'weg-frei')
      .map(it => ({ L: F.welt(it, F.kurve(it.o.f.p, false, 0.3)), b: it.o.f.b })),
    da = new Set([0]);
  for (const i of da)
    W.forEach((w, j) => {
      if (da.has(j)) return;
      const d = Math.min(...[w.L[0], w.L[w.L.length - 1]].map(p => N.randD(W[i].L, p[0], p[1], true) - W[i].b / 2)),
        e = Math.min(...[W[i].L[0], W[i].L[W[i].L.length - 1]].map(p => N.randD(w.L, p[0], p[1], true) - w.b / 2));
      if (Math.min(d, e) < 0.45) da.add(j);
    });
  const nah = p => Math.min(...[...da].map(i => N.randD(W[i].L, p[0], p[1], true)));
  assert.ok(nah(SITE.gate) < 1.2, wo + ' begins at the gate: ' + nah(SITE.gate).toFixed(2));
  const werk = SITE.doors.find(d => d.key === 'werkstatt');
  assert.ok(nah([werk.ax, werk.ay]) < 1.6, wo + ' reaches the workshop: ' + nah([werk.ax, werk.ay]).toFixed(2));
  return { W, da };
}

test('a way in straight pieces swings, keeps clear and is found along the trails of today', () => {
  const E = N.umfeld(SITE),
    werk = SITE.doors.find(d => d.key === 'werkstatt'),
    roh = N.suche(E, [SITE.gate], [werk.ax, werk.ay], { b: 1.4, pfad: 0.75 }),
    k = N.kurs(E, roh, { b: 1.4, weit: 0.9, k: 3 });
  assert.ok(roh.length > 40 && k.p.length < 40, `${roh.length} → ${k.p.length} points`);
  assert.ok(knick(k.L) < 0.6, 'no corner: ' + knick(k.L).toFixed(2));
  assert.ok(N.platz(E, k.L, 1.5) > 0.6, 'room for its width: ' + N.platz(E, k.L, 1.5).toFixed(2));
  // a side path leaves it like a branch: neither square nor along it
  const h = SITE.doors.find(d => d.key === 'holzhaus'),
    r = N.suche(E, [k.L], [h.ax, h.ay], { b: 0.9 }),
    g = N.gabel(E, Object.assign(k, { b: 1.4 }), r, { b: 0.9, weit: 0.3, k: 1 }),
    s = N.lot(k.L, g.L[0]),
    v = N.bei(k.L, s.s).v,
    a = N.bei(g.L, 1.4).p,
    w = [a[0] - g.L[0][0], a[1] - g.L[0][1]],
    winkel = (Math.acos(Math.abs(v[0] * w[0] + v[1] * w[1]) / Math.hypot(...w)) * 180) / Math.PI;
  assert.ok(winkel > 12 && winkel < 68, 'angle of the branch ' + winkel.toFixed(0) + '°');
  assert.ok(s.d < 0.7, 'it begins inside the main path');
});

test('soft shapes: a traced outline has the area of what it follows, a kidney fills its place', () => {
  const kreis = N.form((x, y) => 3 - Math.hypot(x, y), [-4, 4, -4, 4], { q: 0.3 });
  assert.ok(Math.abs(F.inhalt(F.kurve(kreis, true, 0.2)) - 28.3) < 1.6);
  const n = F.kurve(N.niere(6, 4, 3), true, 0.2),
    K = F.kasten(n);
  assert.ok(Math.abs(K[1] - K[0] - 6) < 0.15 && Math.abs(K[3] - K[2] - 4) < 0.15);
  assert.ok(F.inhalt(n) > 13 && F.inhalt(n) < 20 && !F.kreuzt(n));
  assert.ok(N.smin(1, 1, 0.5) < 1 && N.smin(0, 3, 0.5) === 0);
});

test('the adapter: the free type where the catalogue has it, the old ones in its place', () => {
  const W = [
      [0, 0],
      [3, 1.5],
      [6, 0],
      [9, -2],
    ],
    neu = frei(() => N.ding('weg', W, { b: 1.4, belag: 'mulch', rand: 'weich' }));
  assert.equal(neu.length, 1);
  assert.equal(neu[0].typ, 'weg-frei');
  F.welt(neu[0], neu[0].o.f.p).forEach((p, i) => assert.ok(N.weit(p, W[i]) < 0.02));
  assert.ok(neu[0].o.belag === 'mulch' && neu[0].o.f.b === 1.4 && Number.isInteger(neu[0].az));
  const hecke = N.da('hecke') ? null : N.ding('hecke', W, { b: 0.7, h: 1.5, hecke: 'schnitt' });
  if (hecke) assert.ok(hecke.length > 1 && hecke.every(it => it.typ === 'hecke' && it.o.h === 1.5));
});

const STILE = G.D.GESTALT.filter(g => g.organ);
test('the swinging gardens: free forms on the plot, nothing on anything else, one net from the gate to the workshop, clean for the advisers', () => {
  assert.ok(STILE.length >= 2);
  for (const S of STILE)
    for (const seed of S.beste.slice(0, 2)) {
      const wo = `${S.id}/${seed}`,
        g = frei(() => G.erzeuge({ site: SITE, db: DB, gestalt: S.id, seed, zeit: 1e9 })),
        L = sauber(g.items, wo),
        { W, da } = netzPruefen(g.items, wo);
      assert.equal(da.size, W.length, wo + ': one net');
      // hardly anything straight is left on the ground
      const alt = g.items.filter(it =>
        ['kies', 'mulchweg', 'platten', 'wiese', 'rasen', 'stauden', 'hecke', 'wildhecke'].includes(it.typ)
      );
      assert.deepEqual(
        alt.map(it => it.typ),
        [],
        wo + ': straight pieces'
      );
      assert.ok(W.length >= 5 && Math.max(...W.map(w => w.b)) >= 1.1, wo + ': a main path and side paths');
      assert.ok(
        W.every(w => knick(w.L) < 1.1),
        wo + ': no corner in a way'
      );
      assert.ok(
        L.filter(e => e.it.typ === 'beet-frei').length >= 2 && L.filter(e => weich(e.it)).length >= 3,
        wo + ': beds and meadows'
      );
      assert.equal(g.wegOffen, 0, wo + ': every place has its path');
      // and as the catalogue is today: the advisers find nothing
      const h = G.erzeuge({ site: SITE, db: DB, gestalt: S.id, seed, zeit: 1e9 }),
        reste = G.pruefe({ items: h.items, pflanzen: h.pflanzen }, SITE, DB, {}).filter(m => !m.ok);
      assert.deepEqual(
        reste.map(m => m.k + ': ' + m.text),
        [],
        wo
      );
      if (seed === S.beste[0])
        assert.deepEqual(
          G.erzeuge({ site: SITE, db: DB, gestalt: S.id, seed, zeit: 1e9 }).items,
          h.items,
          wo + ': the same seed'
        );
    }
});

test('„Natürlicher machen“: an old draft keeps everything – ways, areas, hedges get bends, what stands stays', () => {
  const werk = SITE.doors.find(d => d.key === 'werkstatt');
  for (const [gestalt, seed] of [
    ['naturgarten', 9],
    ['bauerngarten', 2],
    ['landhaus', 6],
  ]) {
    const wo = `${gestalt}/${seed}`,
      alt = G.erzeuge({ site: SITE, db: DB, gestalt, seed, zeit: 1e9, organ: false }),
      items = alt.items.map((it, i) => ({ id: i + 1, typ: it.typ, x: it.x, y: it.y, az: it.az, o: it.o })),
      pflanzen = alt.pflanzen.map(p => ({ x: p.x, y: p.y, tree: GPMODEL.isTree(DB.byId.get(p.id)) })),
      o = { site: SITE, tor: SITE.gate, ziel: [werk.ax, werk.ay], tueren: SITE.doors, pflanzen, k: seed };
    const flaeche = (L, t) =>
      L.filter(it => t.includes(it.typ) && !N.istWeg(it)).reduce(
        (s, it) => s + (it.o.f ? F.inhalt(umriss(it)) : (it.o.w ?? 6) * (it.o.d ?? 4)),
        0
      );
    for (const spiel of [0, 1]) {
      const r = frei(() => N.entwurf(items, { ...o, spiel })),
        weg = new Set(r.weg),
        rest = items.filter(it => !weg.has(it)),
        neu = [...rest, ...r.dazu];
      // what stands is untouched, nothing straight is left behind
      assert.ok(
        rest.every(it => !['mulchweg', 'wiese', 'rasen', 'hecke', 'wildhecke', 'stauden'].includes(it.typ)),
        wo
      );
      const steht = L =>
        L.filter(it =>
          ['gartenbank', 'sitzplatz', 'pergola', 'kompost', 'laube-veranda', 'insektenhotel', 'schuppen'].includes(
            it.typ
          )
        ).length;
      assert.equal(steht(neu), steht(items), wo + ': what stands');
      sauber(r.dazu, wo + ' ' + spiel);
      const { W } = netzPruefen(r.dazu, wo + ' ' + spiel);
      assert.ok(
        W.every(w => knick(w.L) < 1.2),
        wo + ': no corner'
      );
      // the areas keep their size
      for (const [a, b] of [
        [['wiese'], ['wiese-frei']],
        [['rasen'], ['rasen-frei']],
        [['stauden', 'gemuese'], ['beet-frei']],
      ]) {
        const f0 = flaeche(items, a),
          f1 = flaeche(r.dazu, b);
        if (f0 > 0) assert.ok(f1 / f0 > 0.66 && f1 / f0 < 1.25, `${wo} ${b}: ${f0.toFixed(0)} → ${f1.toFixed(0)} m²`);
      }
    }
    // the slider: more play, more swing – and the same again
    const lang = s => frei(() => N.entwurf(items, { ...o, spiel: s })).kurse.reduce((q, k) => q + F.laenge(k.L), 0);
    assert.notEqual(lang(0), lang(1));
    assert.equal(lang(0.5), lang(0.5));
  }
});

test('one thing alone: the whole path it belongs to, only that meadow, only that hedge', () => {
  const T = [
    { id: 1, typ: 'mulchweg', x: 0, y: -20, az: 0, o: { w: 6, d: 1 } },
    { id: 2, typ: 'platten', x: 0, y: -23.5, az: 0, o: { w: 1, d: 1 } },
    { id: 3, typ: 'mulchweg', x: 3, y: -23.5, az: 90, o: { w: 5, d: 1 } },
    { id: 4, typ: 'mulchweg', x: -6, y: -10, az: 0, o: { w: 4, d: 1 } },
    { id: 5, typ: 'wiese', x: -6, y: -17, az: 0, o: { w: 6, d: 4 } },
    { id: 6, typ: 'wiese', x: 6, y: -17, az: 0, o: { w: 6, d: 4 } },
    { id: 7, typ: 'hecke', x: 10, y: -26, az: 0, o: { w: 4, d: 0.7, h: 1.2 } },
    { id: 8, typ: 'hecke', x: 10, y: -30.4, az: 0, o: { w: 4, d: 0.7, h: 1.2 } },
  ];
  const nur = id => frei(() => N.entwurf(T, { site: SITE, spiel: 0.5, nur: T.find(t => t.id === id) }));
  assert.deepEqual(
    nur(3)
      .weg.map(t => t.id)
      .sort(),
    [1, 2, 3]
  );
  assert.equal(nur(3).dazu.length, 1);
  assert.deepEqual(
    nur(5).weg.map(t => t.id),
    [5]
  );
  assert.equal(nur(5).dazu[0].typ, 'wiese-frei');
  assert.deepEqual(
    nur(8)
      .weg.map(t => t.id)
      .sort(),
    [7, 8]
  );
  assert.equal(nur(8).dazu.length, 1);
  assert.ok(N.istWeg(T[1]) && !N.istWeg({ typ: 'kies', o: { w: 4, d: 3 } }));
});
