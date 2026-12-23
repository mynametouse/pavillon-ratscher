// natur-ideen (Falko, 23.12.2026: „noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht“): the ready-made gardens of the shelf „Ideen“
// (gbau/gb_ideen_gaerten.js), drawn by the generator on the plot – at its real place (fixtures/garten_site_echt.json, tools/garten/lage_echt.mjs) and as it was
// drawn: each one clean for the advisers, on the plot, in free forms, with a reason why it stands here, with lights for the evening and a place to stand and look.
// Run: node --test viz3/test/unit/natur_gaerten.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { GBFORM as F } from '../../src/gbau/gb_form.js';
import { GBNATUR as N } from '../../src/gbau/gb_natuerlich.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBIDEEN as G } from '../../src/gbau/gb_ideen.js';
import { GBIDBLICK as B } from '../../src/gbau/gb_ideen_blick.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { GPSUN } from '../../src/gplan/gplan_sun.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import '../../src/gbau/gb_innen.js';
import '../../src/gg/gg_szenen_dinge.js'; // (v27-insel: the corners' own things too, as in the page – without them other gardens come out)
G.dinge = GGDATEN;
const lies = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')),
  ECHT = lies('./fixtures/garten_site_echt.json'),
  ALT = lies('./fixtures/garten_site0.json'),
  PF = '../../extra/pflanzen/dist/gartenplaner/',
  DB = GPMODEL.index({
    pflanzen: lies(PF + 'pflanzen.json'),
    regeln: lies(PF + 'regeln.json'),
    gilden: lies(PF + 'gilden.json'),
  }),
  L = G.D.GAERTEN;
const umriss = it => F.welt(it, F.umriss(it.o.f, { q: 0.4 })),
  mach = (S, site, seed = S.beste[0]) => G.erzeuge({ site, db: DB, gestalt: S.id, seed, zeit: 1e9 }),
  rest = (g, site) =>
    G.pruefe({ items: g.items, pflanzen: g.pflanzen }, site, DB, {})
      .filter(m => !m.ok)
      .map(m => m.k + ': ' + m.text);
const hauptweg = g =>
  g.items
    .filter(it => it.typ === 'weg-frei' && F.laenge(it.o.f.p) > 40)
    .reduce((a, it) => (!a || it.o.f.b > a.o.f.b ? it : a), null);
const DA = new Map(L.map(S => [S.id, mach(S, ECHT)]));

test('the real place: the fixture is what the modules of the app say', () => {
  const o = execFileSync(
    process.execPath,
    ['--no-warnings', fileURLToPath(new URL('../../../tools/garten/lage_echt.mjs', import.meta.url)), '--pruefe'],
    { encoding: 'utf8' }
  );
  assert.match(o, /unverändert/);
  for (const b of ECHT.buildings)
    for (const p of b.foot) assert.ok(F.drin(ECHT.boundary, p[0], p[1]), b.key + ' stands in the garden');
});
test('the sun stands as at the real place: the site says how the drawing lies to it, as gplan/gplan.js does in the app', () => {
  const S = L.find(g => g.id === 'duftgarten'), // (sun-loving plants: it came out with other shrubs under a sun 20° off)
    ohne = () => ({ ...ECHT, nord: undefined }), // (each time a new one: the generator keeps what it has read of a site)
    teile = g => JSON.stringify([g.items, g.pflanzen]);
  assert.ok(ECHT.nord < -15 && ECHT.nord > -25, 'nord ' + ECHT.nord);
  GPSUN.nord = ECHT.nord;
  const app = mach(S, ohne());
  GPSUN.nord = 0;
  assert.equal(teile(DA.get(S.id)), teile(app));
  assert.equal(GPSUN.nord, 0, 'put back');
  assert.notEqual(teile(mach(S, ohne())), teile(app));
});
test('ten gardens, each with its own idea, a reason, a price and a place to look from', () => {
  assert.ok(L.length >= 8, L.length + ' gardens');
  assert.equal(new Set(L.map(g => g.name)).size, L.length);
  for (const c of ['Naturgarten', 'Üppiger Bauerngarten', 'Weich und modern', 'Bach und Waldrand'])
    assert.ok(
      L.some(g => g.charakter === c),
      'one for „' + c + '“'
    );
  for (const S of L) {
    const g = DA.get(S.id),
      l = B.lichter(g);
    assert.ok(S.hier.length > 60 && /[.!]$/.test(S.hier), S.id + ': why here');
    assert.ok(!/undefined|NaN|null/.test(g.text + S.hier), S.id + ': ' + g.text);
    assert.equal(g.name, S.name);
    // (the trees the text names are there: the advisers take one out now and then)
    const obst = /(Ein|\d+) Obstb(?:aum|äume) steh(?:t|en) [^(]*\(([^)]*)\)/.exec(g.text);
    if (obst) {
      const da = g.pflanzen.map(p => DB.byId.get(p.id).name),
        namen = obst[2].split(', ');
      assert.ok(
        namen.every(n => da.includes(n)) && da.filter(n => namen.includes(n)).length >= (+obst[1] || 1),
        S.id + ': ' + obst[0] + ' – ' + da.join(', ')
      );
    }
    // (… nor does it promise the fire more room than it has, with the tree house and the trees the garden brings itself)
    const feuer = /(\d+) m vom nächsten Bau und (\d+) m von der nächsten Krone/.exec(g.text);
    if (feuer) {
      const f = g.items.find(it => it.typ === 'ding' && it.o.moebel && /feuer/.test(it.o.moebel[0].d)),
        ecken = it => {
          const b = GBBAU.build(it.typ, it.o);
          return b.facts.geschlossen ? GBREGELN.corners(it, [-b.foot.hx, b.foot.hx, -b.foot.hy, b.foot.hy]) : null;
        },
        weit = P => Math.min(...P.map(p => Math.hypot(p[0] - f.x, p[1] - f.y))), // (to a corner: never less than to the wall)
        bau = Math.min(...[...ECHT.buildings.map(b => b.foot), ...g.items.map(ecken).filter(Boolean)].map(weit)),
        krone = Math.min(
          ...ECHT.trees.map(t => Math.hypot(t[0] - f.x, t[1] - f.y) - t[2]),
          ...g.pflanzen
            .filter(q => GPMODEL.isTree(DB.byId.get(q.id)))
            .map(q => Math.hypot(q.x - f.x, q.y - f.y) - GPMODEL.finalSize(DB.byId.get(q.id)).w / 2)
        );
      assert.ok(+feuer[1] <= bau + 1, `${S.id}: ${feuer[0]} – ${bau.toFixed(1)} m`);
      assert.ok(+feuer[2] <= krone + 1.5, `${S.id}: ${feuer[0]} – ${krone.toFixed(1)} m`);
    }
    // (the card says about what it costs and how many lights it has before it is drawn)
    assert.ok(
      Math.abs(S.etwa[0] - g.kosten.alles) <= 0.1 * g.kosten.alles,
      `${S.id}: ${S.etwa[0]} € – ${g.kosten.alles} €`
    );
    assert.ok(l >= 5 && Math.abs(S.etwa[1] - l) <= 2, `${S.id}: ${S.etwa[1]} lights – ${l}`);
    for (const [zeig, abend] of [
      [S.zeig[0], false],
      [S.zeig[0], true],
      [S.zeig[1], true],
    ]) {
      const p = B.platz(g, { site: ECHT, db: DB, zeig, abend, sicht: zeig === S.zeig[0] ? S.sicht : '' });
      assert.ok(p, `${S.id}: a place to look at „${zeig}“ from`);
      assert.ok(F.drin(ECHT.boundary, p.x, p.y) && !ECHT.buildings.some(b => F.drin(b.foot, p.x, p.y)), S.id);
    }
    assert.ok(
      g.items.some(
        it =>
          S.zeig.includes(it.st) &&
          it.typ === 'ding' &&
          (GGDATEN.byId.get(it.o.moebel[0].d).nutzen || []).some(n => n.art === 'sitzen' || n.art === 'liegen')
      ),
      S.id + ': a seat to rest on'
    );
    // the pictures of the cards are there: the plan, and the two photos where the entry says so
    for (const f of [`${S.id}.svg`, ...(S.bild ? ['tag', 'abend'].map(z => `${S.id}-${z}.jpg`) : [])])
      assert.ok(fs.existsSync(new URL('../../extra/natur-ideen/dist/gaerten/' + f, import.meta.url)), f);
  }
});
test('every garden: everything is in the catalogue and on the plot, free forms, nothing on anything else, every place has its path, the advisers content', () => {
  for (const S of L) {
    const g = DA.get(S.id);
    for (const it of g.items) {
      assert.ok(GBKAT.typ(it.typ), g.id + ': ' + it.typ);
      if (it.typ === 'ding')
        for (const m of it.o.moebel) assert.ok(GGDATEN.byId.get(m.d), `${S.id}: ${m.d} is in the library`);
    }
    for (const p of g.pflanzen) assert.ok(DB.byId.get(p.id), S.id + ': ' + p.id);
    const frei = g.items.filter(it => it.o && it.o.f).map(it => ({ it, P: umriss(it) })),
      wege = frei.filter(e => e.it.typ === 'weg-frei');
    assert.ok(wege.length >= 5 && frei.length >= 14, `${S.id}: ${frei.length} free forms, ${wege.length} ways`);
    assert.deepEqual(
      g.items
        .filter(it =>
          ['kies', 'mulchweg', 'platten', 'wiese', 'rasen', 'stauden', 'hecke', 'wildhecke'].includes(it.typ)
        )
        .map(it => it.typ),
      [],
      S.id + ': straight pieces'
    );
    for (const { it, P } of frei)
      for (const p of P) assert.ok(F.abstand(ECHT.boundary, p[0], p[1]) > 0.05, `${S.id}: ${it.typ} leaves the plot`);
    const fl = frei.filter(e => !['weg-frei', 'platz-frei'].includes(e.it.typ));
    for (let i = 0; i < fl.length; i++)
      for (let j = i + 1; j < fl.length; j++)
        assert.ok(
          !N.nahe(fl[i].P, fl[j].P, -0.14),
          `${S.id}: ${fl[i].it.typ} on ${fl[j].it.typ} at ${fl[j].it.x}/${fl[j].it.y}`
        );
    // the main path: two people side by side, from the gate to the workshop
    // (a side path that goes on to the far end of the garden can be longer than the main one: the widest of the long ones)
    const haupt = hauptweg(g);
    assert.ok(haupt && haupt.o.f.b >= 1.1, `${S.id}: the main path is ${haupt && haupt.o.f.b} m wide`);
    assert.equal(g.wegOffen, 0, S.id + ': every place has its path');
    assert.deepEqual(rest(g, ECHT), [], S.id);
  }
});
test('the same seed gives the same garden; as the plot was drawn and with the other seeds they are clean too', () => {
  const S0 = L[0];
  assert.deepEqual(mach(S0, ECHT).items, DA.get(S0.id).items);
  // (every other one as the plot was drawn, the rest with another chosen seed: half the time)
  for (const [i, S] of L.entries())
    if (i % 2) assert.deepEqual(rest(mach(S, ALT), ALT), [], S.id + ' as drawn');
    else {
      const s = S.beste[1 + ((i / 2) % 2)];
      assert.deepEqual(rest(mach(S, ECHT, s), ECHT), [], S.id + ' ' + s);
    }
});
test('the gardens of the eight styles at the real place: a main path for two from the gate to the workshop, the advisers content, names of their own', () => {
  for (const S of G.D.GESTALT.filter(q => q.organ)) {
    const namen = new Set();
    for (const s of S.beste) {
      const g = mach(S, ECHT, s),
        haupt = hauptweg(g);
      namen.add(g.name);
      assert.ok(haupt && haupt.o.f.b >= 1.1, `${S.id}/${s}: the main path is ${haupt && haupt.o.f.b} m wide`);
      assert.deepEqual(rest(g, ECHT), [], `${S.id}/${s}`);
    }
    assert.equal(namen.size, S.beste.length, S.id + ': ' + [...namen].join(' | '));
  }
});
test('an idea by theme swings too: the same things, no straight path left, nothing more for the advisers', () => {
  for (const [thema, seed] of [
    ['natur', 13],
    ['feste', 15],
  ]) {
    const g = G.erzeuge({ site: ECHT, db: DB, thema, seed, dichte: 0.6, zeit: 1e9 }),
      steht = L =>
        L.filter(it => GBKAT.typ(it.typ) && ['laube', 'sitzplatz', 'pergola', 'kompost'].includes(it.typ)).length,
      vorher = steht(g.items);
    assert.deepEqual(rest(g, ECHT), [], thema);
    G.schwinge(g, { site: ECHT, db: DB });
    assert.ok(g.geschwungen, thema + ' swings');
    assert.equal(g.items.filter(it => ['mulchweg', 'kies', 'platten'].includes(it.typ)).length, 0, thema);
    assert.ok(g.items.some(it => it.typ === 'weg-frei') && steht(g.items) === vorher && g.kosten.alles > 500, thema);
    assert.deepEqual(rest(g, ECHT), [], thema + ', swinging');
  }
});
test('what other modules bring is taken up as soon as the catalogue has it: the bank of the brook, a shepherd’s wagon, a tree house', () => {
  for (const [id, typen, zahl] of [
    ['bachgarten', ['ufer-bank', 'ufer-lichter', 'ufer-wild', 'ufer-steingarten', 'ufer-tritte'], 2],
    ['haengematte', ['schaeferwagen'], 1],
    ['familiengarten', ['baumhaus'], 1],
  ]) {
    if (!typen.every(t => GBKAT.typ(t))) continue;
    const n = DA.get(id).items.filter(it => typen.includes(it.typ)).length;
    assert.ok(n >= zahl, `${id}: ${n} of ${typen.join(', ')}`);
  }
});
