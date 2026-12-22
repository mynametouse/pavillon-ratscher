// feat/garten-ideen: whole gardens as ideas (gbau/gb_ideen.js) on the site of today (fixtures/garten_site0.json, exported from the running
// model by viz3/test/garten_ideen.py) – every theme with 30 seeds: nothing the advisers warn about (asked here directly, not through the
// generator's own check), everything on the plot, nothing in anything else, the paths one net from the gate, the same seed the same
// garden, another seed another one, the time. Run: node --test viz3/test/unit/garten_ideen.test.mjs (tools/check.sh does it)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GBIDEEN as G } from '../../src/gbau/gb_ideen.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { GPRULES } from '../../src/gplan/gplan_rules.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures/garten_site0.json'), 'utf8'));
const PF = path.join(HERE, '../../extra/pflanzen/dist/gartenplaner/');
const J = f => JSON.parse(fs.readFileSync(path.join(PF, f), 'utf8'));
const DB = GPMODEL.index({ pflanzen: J('pflanzen.json'), regeln: J('regeln.json'), gilden: J('gilden.json') });
const SEEDS = 30;
// themes whose pieces are built (all six in the end)
const THEMEN = G.THEMEN.filter(t => t.stuecke.every(([id]) => typeof G.STUECK[id] === 'function'));

// ---- the site as the app's advisers take it (gplan/gplan.js site()): today's buildings and the footprints of the plan, the brook as
// metres from its axis – built here, independent of the generator ----
const segD = (p, a, b) => {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    l2 = ux * ux + uy * uy,
    t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l2)) : 0;
  return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
};
const BERATER = {
  boundary: SITE.boundary,
  buildings: [...SITE.buildings, ...SITE.reserve],
  paths: SITE.paths,
  pathW: SITE.pathW,
  bridge: SITE.bridge,
  brook: (x, y) => {
    let d = Infinity;
    for (let i = 0; i + 1 < SITE.bach.line.length; i++)
      d = Math.min(d, segD([x, y], SITE.bach.line[i], SITE.bach.line[i + 1]));
    return d;
  },
  ditch: SITE.bach.ditch,
  wet: SITE.bach.wet,
  trees: SITE.trees,
};
// notes that come with a thing itself, wherever it stands: the building permit in the Außenbereich, the chimney sweep for a stove, the
// rules for an open fire, frost in an orangery; for plants late frost of a kind, the soil, protection at planting. Everything else the
// advisers say (level warn or hint) must not be in a generated garden.
const MIT_DEM_DING = {
  bau: new Set(['aussenbereich', 'ofen', 'feuer-regel', 'frost']),
  pflanze: new Set(['frost', 'boden', 'schutz']),
};
function berater(idee) {
  const items = idee.items.map((it, i) => ({
      id: i + 1,
      typ: it.typ,
      x: it.x,
      y: it.y,
      az: it.az,
      B: GBBAU.build(it.typ, it.o),
    })),
    plants = idee.pflanzen.map(q => {
      const p = DB.byId.get(q.id);
      return {
        x: q.x,
        y: q.y,
        r: GPMODEL.sizeAt(p, 999, GPMODEL.seedOf(q)).w / 2,
        tree: GPMODEL.isTree(p),
        name: p.name,
      };
    }),
    out = [];
  for (const w of GBREGELN.check(items, BERATER, { plants }))
    if (w.lvl === 'warn' || (w.lvl === 'hint' && !MIT_DEM_DING.bau.has(w.k))) out.push(`${w.lvl} ${w.k}: ${w.text}`);
  if (idee.pflanzen.length) {
    const plan = { items: idee.pflanzen.map(q => ({ id: q.id, x: q.x, y: q.y, jahr: 2026 })) };
    for (const age of [0, 5, 10, 20])
      for (const w of GPRULES.check(plan, DB, BERATER, { year: 2026, age }))
        if (w.level === 'warn' || !MIT_DEM_DING.pflanze.has(w.key))
          out.push(`Pflanzen (${age} J.) ${w.level} ${w.key}: ${w.text}`);
  }
  return { out, items };
}
const eng = (it, B, m) =>
  GBREGELN.corners(it, [-B.foot.hx + m, B.foot.hx - m, -B.foot.hy + m, B.foot.hy + B.foot.ver - m]);
const dichteVon = seed => [0.2, 0.5, 0.85][seed % 3];
// gardens are made once and shared by the tests
const CACHE = new Map();
function garten(thema, seed, extra = {}) {
  const k = thema + '|' + seed + '|' + JSON.stringify(extra);
  if (!CACHE.has(k)) {
    const t0 = performance.now(),
      idee = G.erzeuge(Object.assign({ site: SITE, db: DB, thema, seed, dichte: dichteVon(seed), zeit: 1e9 }, extra));
    CACHE.set(k, { idee, ms: performance.now() - t0 });
  }
  return CACHE.get(k);
}

test('the site of today: plot, buildings, the plan kept free, brook, trees, doors', () => {
  assert.ok(SITE.boundary.length > 20 && SITE.bach.line.length > 20 && SITE.trees.length > 20);
  const keys = SITE.buildings.map(b => b.key);
  for (const k of ['bungalow', 'carport', 'holzhaus', 'greenhouse', 'washhouse', 'werkstatt', 'garage'])
    assert.ok(keys.includes(k), k);
  // phase 0: the old garage stands on the slab at the origin, the pavilion is not there – its footprint is kept free (the app's adviser
  // counts it in every phase); the garage's later place at the south end is free in phase 0
  const garage = SITE.buildings.find(b => b.key === 'garage');
  assert.ok(GBREGELN.inP([2, 2], garage.foot) && !keys.includes('pavillon'));
  assert.deepEqual(
    SITE.reserve.map(b => b.key),
    ['pavillon']
  );
  // the trees of today, also the two cherries that go with phase 1
  assert.ok(SITE.trees.filter(t => t[5] === 1).length >= 2);
  assert.ok(
    SITE.doors.some(d => d.key === 'werkstatt') && SITE.doors.some(d => d.key === 'bungalowS') && SITE.gate.length === 2
  );
  const L = G.lies(SITE);
  // the plot is long and narrow, the brook in the north: no building ground within 10 m of it, sun in the open middle
  assert.ok(L.box[3] - L.box[2] > 2.5 * (L.box[1] - L.box[0]));
  assert.ok(L.at(L.dB, -5, -15) > 30 && L.at(L.dB, 0, 24) < 10);
  assert.ok(
    L.at(L.s6, -5, -15) > 10 && L.at(L.s6, -5, -15) > L.at(L.s6, 9, 13),
    "June sun: open lawn against the bungalow's north side"
  );
  for (const k of [2, 3, 4, 5]) {
    const RM = G.raeume(L, k);
    assert.equal(RM.R.length, k + 1);
    assert.ok(RM.R[0].bach && RM.R.slice(1).every(r => r.frei > 60 && r.name), 'rooms ' + k);
  }
});

test('themes: at least two are built, each with pieces, names and a path material', () => {
  assert.equal(THEMEN.length, 6, 'themes with all their pieces: ' + THEMEN.map(t => t.id));
  for (const t of G.THEMEN) {
    assert.ok(t.name && t.text && ['mulchweg', 'kies', 'platten'].includes(t.weg) && t.stuecke.length >= 6, t.id);
    for (const [id] of t.stuecke) assert.ok(G.D.STUECKE[id], t.id + ' piece ' + id);
    assert.ok((G.D.NAMEN[t.id] || []).length >= 5, t.id + ' names');
  }
  for (const [typ, st] of Object.entries(G.D.TYP_STUECK))
    assert.ok(GBKAT.typ(typ) && G.D.STUECKE[st], typ + ' → ' + st);
});

for (const T of THEMEN)
  test(`${T.id}: ${SEEDS} gardens – nothing the advisers warn about, all on the plot, nothing in anything else, one net of paths`, () => {
    let wege = 0,
      mitHaupt = 0;
    const namen = new Set();
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { idee } = garten(T.id, seed),
        wo = `${T.id} seed ${seed} (${idee.name})`;
      assert.ok(idee && idee.items.length >= 8 && idee.name && idee.text.length > 40, wo + ' is a garden');
      assert.equal(idee.phase, 0);
      namen.add(idee.name);
      if (idee.stuecke.includes(T.stuecke[0][0])) mitHaupt++;
      // 1 the advisers
      const { out, items } = berater(idee);
      assert.deepEqual(out, [], wo + ' – the advisers object');
      // 2 everything on the plot, as the catalogue allows it
      for (const it of items) {
        assert.ok(it.B && GBKAT.typ(it.typ), wo + ' type ' + it.typ);
        assert.deepEqual(
          GBKAT.opts(it.typ, idee.items[it.id - 1].o),
          it.B.o,
          wo + ' options within the catalogue: ' + it.typ
        );
        for (const p of GBREGELN.corners(it, GBREGELN.wallRect(it.B)))
          assert.ok(GBREGELN.inP(p, SITE.boundary), wo + ' on the plot: ' + it.typ);
        assert.ok(
          Math.abs(it.x * 10 - Math.round(it.x * 10)) < 1e-6 && Number.isInteger(it.az),
          wo + " on GBAU's grid: " + it.typ
        );
      }
      for (const q of idee.pflanzen)
        assert.ok(DB.byId.has(q.id) && GBREGELN.inP([q.x, q.y], SITE.boundary), wo + ' plant on the plot: ' + q.id);
      // 3 nothing in anything else: what stands not in what stands; what lies not in what lies; what stands on an area only where it
      // belongs (a pergola on its slabs, an arch over the path); no plant in a thing
      const steht = items.filter(it => !it.B.facts.flaeche),
        liegt = items.filter(it => it.B.facts.flaeche);
      for (let i = 0; i < steht.length; i++)
        for (let j = i + 1; j < steht.length; j++)
          assert.ok(
            !GBREGELN.overlap(eng(steht[i], steht[i].B, 0), eng(steht[j], steht[j].B, 0)),
            `${wo}: ${steht[i].typ} in ${steht[j].typ}`
          );
      for (let i = 0; i < liegt.length; i++)
        for (let j = i + 1; j < liegt.length; j++)
          assert.ok(
            !GBREGELN.overlap(eng(liegt[i], liegt[i].B, 0.05), eng(liegt[j], liegt[j].B, 0.05)),
            `${wo}: ${liegt[i].typ} on ${liegt[j].typ}`
          );
      const DARF = {
        pergola: ['platten'],
        sitzpavillon: ['platten', 'kies'],
        rosenbogen: ['platten', 'kies', 'mulchweg'],
        holzlager: ['kies'],
        schuppen: ['kies'],
        sitzplatz: ['kies', 'platten'],
        grill: ['platten', 'kies'],
      };
      for (const s of steht)
        for (const a of liegt)
          if (GBREGELN.overlap(eng(s, s.B, 0.05), eng(a, a.B, 0.05)))
            assert.ok(
              (DARF[s.typ] || []).includes(a.typ) || ((a.typ === 'wiese' || a.typ === 'rasen') && s.B.facts.klein),
              `${wo}: ${s.typ} stands in ${a.typ}`
            );
      for (const q of idee.pflanzen)
        for (const s of steht) assert.ok(!GBREGELN.inP([q.x, q.y], eng(s, s.B, 0)), `${wo}: ${q.id} in ${s.typ}`);
      // 4 the paths: one net, it begins at the gate and reaches the workshop
      // (the yard before the workshop is part of the net: the spine ends at it, the door opens onto it)
      const weg = items.filter(
        it => idee.items[it.id - 1].st === 'weg' || (idee.items[it.id - 1].st === 'werkhof' && it.typ === 'kies')
      );
      if (weg.length) {
        wege++;
        const P = weg.map(it => eng(it, it.B, 0)),
          seen = new Set([0]),
          todo = [0];
        while (todo.length) {
          const i = todo.pop();
          for (let j = 0; j < P.length; j++)
            if (!seen.has(j) && (GBREGELN.overlap(P[i], P[j]) || GBREGELN.polyDist(P[i], P[j]) < 0.06)) {
              seen.add(j);
              todo.push(j);
            }
        }
        assert.equal(seen.size, P.length, wo + ' the paths are one net');
        const nah = p =>
          Math.min(
            ...P.map(q => (GBREGELN.inP(p, q) ? 0 : Math.min(...q.map((a, i) => segD(p, a, q[(i + 1) % q.length])))))
          );
        assert.ok(nah(SITE.gate) < 3.6, wo + ' the net begins at the gate: ' + nah(SITE.gate).toFixed(1));
        const werk = SITE.doors.find(d => d.key === 'werkstatt');
        assert.ok(nah([werk.ax, werk.ay]) < 2.5, wo + ' the net reaches the workshop');
        // a door of the garden's own buildings: a path comes within a few steps
        for (const it of steht)
          if (it.B.foot.door && it.typ !== 'schuppen') {
            const f = it.B.foot,
              a = (it.az * Math.PI) / 180,
              lx = (f.door[0] + f.door[1]) / 2,
              ly = f.hy + f.ver + 1.3,
              p = [it.x + lx * Math.sin(a) - ly * Math.cos(a), it.y + lx * Math.cos(a) + ly * Math.sin(a)];
            assert.ok(nah(p) < 4.2, `${wo}: a path to the door of ${it.typ} (${nah(p).toFixed(1)} m)`);
          }
        assert.ok(idee.weg > 30 && idee.weg < 220, wo + ' path length ' + idee.weg);
      }
      // 5 what an idea tells: cost, what the advisers still note
      assert.ok(idee.kosten.alles >= idee.kosten.eigen && idee.kosten.alles > 300, wo + ' cost');
      for (const h of idee.hinweise) assert.ok(MIT_DEM_DING.bau.has(h.k), wo + ' note ' + h.k);
      assert.equal(idee.knapp, false);
    }
    assert.equal(wege, SEEDS, T.id + ': every garden has paths');
    assert.ok(mitHaupt >= SEEDS - 2, `${T.id}: the main piece (${T.stuecke[0][0]}) stands in ${mitHaupt} of ${SEEDS}`);
    assert.ok(namen.size >= 4, T.id + ': names ' + [...namen].join(', '));
  });

test('the same seed gives the same garden, another seed another one', () => {
  for (const T of THEMEN) {
    const a = garten(T.id, 7).idee,
      b = G.erzeuge({ site: SITE, db: DB, thema: T.id, seed: 7, dichte: dichteVon(7), zeit: 1e9 });
    assert.deepEqual(b, a, T.id + ' seed 7 twice');
    const texte = new Set();
    for (let seed = 1; seed <= SEEDS; seed++)
      texte.add(JSON.stringify(garten(T.id, seed).idee.items.map(it => [it.typ, it.x, it.y, it.az])));
    assert.equal(texte.size, SEEDS, T.id + ': every seed its own garden');
  }
});

test('teichplatz: a spring stone (allein) by the pond, no warning, and the pond and stauden stay put', () => {
  const T = THEMEN.find(t => t.stuecke.some(([id]) => id === 'teichplatz'));
  assert.ok(T, 'a theme with a teichplatz: ' + THEMEN.map(t => t.id).join(', '));
  const ecken = it => {
    const B = GBBAU.build(it.typ, it.o);
    return GBREGELN.corners(it, [-B.foot.hx, B.foot.hx, -B.foot.hy, B.foot.hy + (B.foot.ver || 0)]);
  };
  let mit = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    if (dichteVon(seed) <= 0.35) continue;
    const a = garten(T.id, seed).idee;
    if (!a.items.some(it => it.typ === 'quellstein')) continue;
    mit++;
    const wo = `${T.id} seed ${seed}`,
      teiche = a.items.filter(it => it.typ === 'teich');
    assert.ok(teiche.length, wo + ' has a pond');
    // by the pond (it lies a metre and a half off the near edge)
    for (const q of a.items.filter(it => it.typ === 'quellstein'))
      assert.ok(
        teiche.some(t => Math.hypot(q.x - t.x, q.y - t.y) < 5),
        wo + ' the spring stone is by the pond'
      );
    // nothing the advisers warn about
    assert.deepEqual(berater(a).out, [], wo + ' – the advisers object');
    // the stone draws no random numbers: pond and stauden land the same with and without it. A bench may move – the stone
    // reroutes the way that would cross its ground, and the orchard follows its own centre – but if it stands, it stands
    // valid, clear of everything else
    const b = garten(T.id, seed, { ohne: ['quellstein'] }).idee;
    for (const typ of ['teich', 'stauden'])
      assert.deepEqual(
        a.items.filter(it => it.typ === typ).map(it => [it.x, it.y, it.az]),
        b.items.filter(it => it.typ === typ).map(it => [it.x, it.y, it.az]),
        wo + ' ' + typ + ' in the same place'
      );
    for (const bk of a.items.filter(it => it.typ === 'gartenbank'))
      for (const it of a.items)
        if (it !== bk) assert.ok(!GBREGELN.overlap(ecken(bk), ecken(it)), wo + ' the bench stands clear of ' + it.typ);
  }
  assert.ok(mit >= 1, 'at least one garden with a spring stone by the pond');
});

test('density: few things with much lawn … every room has a purpose; must and without', () => {
  for (const T of THEMEN) {
    let wenig = 0,
      viel = 0;
    for (let seed = 1; seed <= 6; seed++) {
      wenig += garten(T.id, seed, { dichte: 0.05 }).idee.stuecke.length;
      viel += garten(T.id, seed, { dichte: 0.95 }).idee.stuecke.length;
    }
    assert.ok(viel > wenig * 1.3, `${T.id}: pieces at 0.05 ${wenig}, at 0.95 ${viel}`);
  }
  const mit = garten('selbstversorger', 3, { muss: ['teich'], ohne: ['gewaechshaus', 'kompost'] }).idee,
    typen = mit.items.map(it => it.typ);
  assert.ok(
    typen.includes('teich') && !typen.includes('gewaechshaus') && !typen.includes('kompost'),
    'must and without: ' + [...new Set(typen)]
  );
  assert.deepEqual(berater(mit).out, []);
});

test('the time: a garden is made well within the budget; a budget used up ends early with a garden that still passes', () => {
  const ms = [];
  for (const T of THEMEN) for (let seed = 1; seed <= SEEDS; seed++) ms.push(garten(T.id, seed).ms);
  ms.sort((a, b) => a - b);
  const median = ms[ms.length >> 1];
  console.log(
    `  ${ms.length} gardens: median ${median.toFixed(0)} ms, slowest ${ms[ms.length - 1].toFixed(0)} ms (budget 1200 ms)`
  );
  assert.ok(median < 1200, 'median ' + median.toFixed(0) + ' ms');
  // the clock runs out after the first piece: the rest is left, the paths and the check still happen
  let t = 0;
  const knapp = G.erzeuge({
    site: SITE,
    db: DB,
    thema: THEMEN[0].id,
    seed: 4,
    dichte: 0.9,
    zeit: 5,
    uhr: () => (t += 2),
  });
  assert.equal(knapp.knapp, true);
  assert.ok(
    knapp.items.length > 3 && knapp.stuecke.length < garten(THEMEN[0].id, 4, { dichte: 0.9 }).idee.stuecke.length
  );
  assert.deepEqual(berater(knapp).out, []);
});

test('in slices: the same garden as in one go', async () => {
  const schritte = [],
    a = await G.erzeugeLangsam(
      { site: SITE, db: DB, thema: THEMEN[0].id, seed: 11, dichte: 0.5, zeit: 1e9 },
      async s => void schritte.push(s)
    ),
    b = G.erzeuge({ site: SITE, db: DB, thema: THEMEN[0].id, seed: 11, dichte: 0.5, zeit: 1e9 });
  assert.deepEqual(a, b);
  assert.ok(schritte.length >= 6 && schritte.includes('rückgrat') && schritte.includes('wege'), schritte.join(' '));
});

test("the sketch: an upright SVG with the plot, today's buildings, the things and the crowns", () => {
  const { idee } = garten(THEMEN[THEMEN.length - 1].id, 2),
    svg = G.skizze(idee, SITE, { b: 150, db: DB });
  assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>') && svg.length > 2000 && svg.length < 80000);
  const m = /width="(\d+)" height="(\d+)"/.exec(svg);
  assert.ok(m && +m[2] > 2 * +m[1], 'upright: ' + (m && m[0]));
  assert.ok((svg.match(/<polygon/g) || []).length >= idee.items.length * 0.7 + SITE.buildings.length);
  assert.ok(!/NaN|undefined|Infinity/.test(svg));
  // without an idea: the plot of today alone
  assert.ok(G.skizze(null, SITE).includes('<polygon'));
  assert.equal(G.skizze(idee, null), '');
});

// what every idea must be, in short (mixtures, curated gardens, wishes): the advisers have nothing, all on the plot
function gut(idee, wo) {
  assert.ok(idee && idee.items.length >= 8 && idee.name, wo + ' is a garden');
  const { out, items } = berater(idee);
  assert.deepEqual(out, [], wo + ' – the advisers object');
  for (const it of items)
    for (const p of GBREGELN.corners(it, GBREGELN.wallRect(it.B)))
      assert.ok(GBREGELN.inP(p, SITE.boundary), wo + ' on the plot: ' + it.typ);
}

test('mixtures of themes: the main pieces of both, nothing the advisers warn about', () => {
  for (const themen of [
    { wellness: 0.6, natur: 0.4 },
    { feste: 0.5, familie: 0.5 },
    { selbstversorger: 0.7, werkhof: 0.5 },
  ])
    for (let seed = 1; seed <= 8; seed++) {
      const idee = G.erzeuge({ site: SITE, db: DB, themen, seed, dichte: dichteVon(seed), zeit: 1e9 }),
        wo = JSON.stringify(themen) + ' seed ' + seed;
      gut(idee, wo);
      const T = Object.keys(themen).map(id => G.THEMEN.find(t => t.id === id));
      assert.ok(idee.stuecke.includes(T[0].stuecke[0][0]) || seed % 4 === 0, wo + ": the first theme's main piece");
    }
});

test('the curated gardens: 8 to 10, each one clean, each with its own name', () => {
  const K = G.kuratiert;
  assert.ok(K.length >= 8 && K.length <= 10);
  const namen = new Set();
  for (const k of K) {
    const idee = G.erzeuge(Object.assign({ site: SITE, db: DB, zeit: 1e9 }, k));
    gut(idee, 'curated ' + JSON.stringify(k));
    namen.add(idee.name);
  }
  assert.equal(namen.size, K.length, [...namen].join(', '));
  const svg = G.skizze(G.erzeuge(Object.assign({ site: SITE, db: DB, zeit: 1e9 }, K[0])), SITE, {
      b: 300,
      quer: true,
      db: DB,
    }),
    m = /width="(\d+)" height="(\d+)"/.exec(svg);
  assert.ok(m && +m[1] > 2 * +m[2] && !/NaN|undefined/.test(svg), "the card's sketch lies on its side");
});

test('the wish in key words: themes, must, without, the amount', () => {
  const a = G.wunsch('Platz für Feste mit Sauna, wenig Arbeit');
  assert.ok(
    a.themen.feste > 0.5 && a.themen.wellness > 0.5 && a.muss.includes('sauna') && a.dichte === 0.2,
    JSON.stringify(a)
  );
  const b = G.wunsch('Gemüse und Obst, aber keine Sauna und kein Teich!');
  assert.ok(
    b.themen.selbstversorger === 1 && b.muss.includes('gemuese') && b.stuecke.includes('obstwiese'),
    JSON.stringify(b)
  );
  for (const t of ['sauna', 'sauna-veranda', 'teich']) assert.ok(b.ohne.includes(t) && !b.muss.includes(t), t);
  const c = G.wunsch('Schaukel und Sandkasten für die Enkel, viel Abwechslung');
  assert.ok(
    c.themen.familie === 1 && c.muss.includes('schaukel') && c.muss.includes('sandkasten') && c.dichte === 0.85,
    JSON.stringify(c)
  );
  // a word inside another word does not count („Bereich“ is not „reich“, „Gästehaus“ is not „haus“)
  const d = G.wunsch('Ein schöner Bereich zum Lesen');
  assert.equal(d.dichte, null);
  assert.deepEqual(G.wunsch(''), { themen: {}, muss: [], ohne: [], stuecke: [], dichte: null, erkannt: [] });
  // a garden after the wish: no sauna, no pond, the kitchen garden, still clean
  const idee = G.erzeuge({
    site: SITE,
    db: DB,
    themen: b.themen,
    muss: b.muss,
    ohne: b.ohne,
    stuecke: b.stuecke,
    seed: 3,
    dichte: 0.5,
    zeit: 1e9,
  });
  gut(idee, 'after the wish');
  const typen = idee.items.map(it => it.typ);
  assert.ok(
    !typen.includes('sauna') &&
      !typen.includes('sauna-veranda') &&
      !typen.includes('teich') &&
      idee.stuecke.includes('kuechengarten'),
    typen.join(',')
  );
});

test('the wish with AI: what leaves the browser, good and broken answers', () => {
  const q = G.kiFrage('Ruhig, mit Sauna und Teich');
  assert.ok(q.user.includes('Ruhig, mit Sauna und Teich') && q.user.includes('sauna') && q.schema && q.max <= 600);
  // only the wish and the catalogue: no coordinates, no names of the place
  assert.ok(!/\d+\.\d+/.test(q.user + q.system) && !/Ratscher|Bungalow|Flurst/i.test(q.user + q.system));
  const gut1 = {
    name: 'Abend am Wasser',
    themen: { wellness: 0.9, selbstversorger: 0, natur: 0.4, werkhof: 0, feste: 0, familie: 0 },
    muss: ['sauna', 'teich'],
    ohne: ['grill'],
    dichte: 0.4,
    satz: 'Sauna und Teich, sonst Wiese.',
  };
  const a = G.pruefeAntwort(JSON.stringify(gut1));
  assert.deepEqual(a, {
    themen: { wellness: 0.9, natur: 0.4 },
    muss: ['sauna', 'teich'],
    ohne: ['grill'],
    stuecke: [],
    dichte: 0.4,
    name: 'Abend am Wasser',
    satz: 'Sauna und Teich, sonst Wiese.',
  });
  const kaputt = [
    'kein JSON',
    '[1,2]',
    JSON.stringify(Object.assign({}, gut1, { themen: { wellness: 2 } })),
    JSON.stringify(Object.assign({}, gut1, { themen: { garten: 1 } })),
    JSON.stringify(Object.assign({}, gut1, { themen: { wellness: 0, natur: 0 } })),
    JSON.stringify(Object.assign({}, gut1, { muss: ['whirlpool'] })),
    JSON.stringify(Object.assign({}, gut1, { ohne: 'sauna' })),
    JSON.stringify(Object.assign({}, gut1, { dichte: '0.5' })),
    JSON.stringify(Object.assign({}, gut1, { dichte: 7 })),
    JSON.stringify(Object.assign({}, gut1, { name: '<img src=x onerror=alert(1)>' })),
    JSON.stringify(Object.assign({}, gut1, { muss: Array(30).fill('sauna') })),
  ];
  for (const k of kaputt) assert.equal(G.pruefeAntwort(k), null, k.slice(0, 80));
  // a type in both lists counts as „without“
  assert.deepEqual(G.pruefeAntwort(Object.assign({}, gut1, { ohne: ['sauna'] })).muss, ['teich']);
});
