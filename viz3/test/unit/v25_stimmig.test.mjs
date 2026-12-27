// v25-stimmig (Falko, 23.12.2026: „… der aber insgesamt immer noch stimmig, harmonisch und funktional ist“): what makes a garden hang together, asked of all ten
// ready-made gardens and all eight styles at the garden's real place (gbau/gb_ideen_raum.js and the data of gb_ideen_gaerten.js, gb_ideen_daten.js): one idea in one
// sentence, one planting, one meadow, one kind of chair at a table, a back for the places, trees where a seat looks out of the garden, no lantern on the way to the
// compost, nothing poisonous beside the goats' pasture, something in bloom from spring to September and something left in winter.
// Run: node --test viz3/test/unit/v25_stimmig.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GBFORM as F } from '../../src/gbau/gb_form.js';
import { GBIDEEN as G } from '../../src/gbau/gb_ideen.js';
import { GBIDBLICK as B } from '../../src/gbau/gb_ideen_blick.js';
import { GBBLICKRAT as BR } from '../../src/gbau/gb_blickrat.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBSTRAUCHREIN } from '../../src/gbau/gb_strauch_rein.js';
import { GBGRUEN } from '../../src/gbau/gb_gruen.js';
import { GBPFLANZUNG } from '../../src/gbau/gb_pflanzung.js';
import { GBPROJ } from '../../src/gbau/gb_projekte.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import '../../src/gbau/gb_innen.js';
import '../../src/gg/gg_szenen_dinge.js'; // (v27-insel: the corners' own things too, as in the page – without them other gardens come out)
G.dinge = GGDATEN;
const lies = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')),
  ECHT = lies('./fixtures/garten_site_echt.json'),
  PF = '../../extra/pflanzen/dist/gartenplaner/',
  DB = GPMODEL.index({
    pflanzen: lies(PF + 'pflanzen.json'),
    regeln: lies(PF + 'regeln.json'),
    gilden: lies(PF + 'gilden.json'),
  }),
  L = G.D.GAERTEN,
  S = G.D.GESTALT,
  ALLE = [...L, ...S],
  DA = new Map(ALLE.map(g => [g.id, G.erzeuge({ site: ECHT, db: DB, gestalt: g.id, seed: g.beste[0], zeit: 1e9 })]));
const was = it => (it.o && it.o.moebel ? it.o.moebel[0].d : it.typ),
  umriss = it => F.welt(it, F.umriss(it.o.f, { q: 0.4 })),
  winkel = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

test('every garden and every style says what it is about in one sentence – calm, without an exclamation, no two alike', () => {
  for (const g of ALLE) {
    assert.ok(g.idee, g.id + ': an idea');
    assert.ok(g.idee.length >= 40 && g.idee.length <= 125, `${g.id}: ${g.idee.length} letters`);
    assert.match(g.idee, /^[A-ZÄÖÜ].*\.$/, g.id);
    assert.ok(!/[!;]|\b(ihr|euch|dein|du|Sie|Ihr)\b/.test(g.idee), g.id + ': ' + g.idee);
    // (one or two short sentences, not a list)
    assert.ok((g.idee.match(/\. /g) || []).length <= 1, g.id + ': ' + g.idee);
    assert.ok(DA.get(g.id).idee === g.idee, g.id + ': the drawn garden knows it');
  }
  assert.equal(new Set(ALLE.map(g => g.idee)).size, ALLE.length);
});
test('the names fit on a card (two side by side in the shelf), and none reads like the beginning of another one’s', () => {
  // („Bauerngarten mit …“ stood beside „Bauerngarten“, „Duft- und Kräuterg…“ and „Garten für lange T…“ below them)
  for (const g of ALLE) {
    assert.ok(g.name.length <= 17, `${g.name}: ${g.name.length} letters`);
    for (const h of ALLE) if (h !== g) assert.ok(!h.name.startsWith(g.name.slice(0, 11)), `${g.name} – ${h.name}`);
  }
});
test('one planting comes back in all beds, a second one stands only beside the main piece; one meadow, one more at most between gate and house', () => {
  for (const g of ALLE) {
    const beete = DA.get(g.id)
        .items.filter(it => it.typ === 'beet-frei')
        .map(it => it.o.pflanzung),
      eigen = g.organ.beet,
      // (v27-insel: a garden may name a planting of its own for the shade, and one for the foot of its trees)
      dazu = [g.organ.kiesBeet, g.organ.schatten, g.organ.fuss && g.organ.fuss.art, 'schatten', 'gemuese', 'kraeuter'];
    assert.ok(eigen.length >= 1 && eigen.length <= 2, g.id + ': ' + eigen);
    for (const b of beete) assert.ok(eigen.includes(b) || dazu.includes(b), `${g.id}: a bed with ${b}`);
    if (beete.length > 3)
      assert.ok(
        // (v51: in a garden under trees what comes back may be the floor of the wood)
        Math.max(...[eigen[0], (g.organ.fuss || {}).art].map(e => beete.filter(b => b === e).length)) >=
          Math.min(2, beete.length / 3),
        `${g.id}: ${beete.join(', ')}`
      );
    const wiesen = new Set(
      DA.get(g.id)
        .items.filter(it => it.typ === 'wiese-frei')
        .map(it => it.o.wiese)
    );
    assert.ok(wiesen.size <= 2 && g.organ.wiese.length <= 2, `${g.id}: ${[...wiesen].join(', ')}`);
  }
  // … and the ten gardens differ: at least six plantings among them
  assert.ok(new Set(L.map(g => g.organ.beet[0])).size >= 6, L.map(g => g.organ.beet[0]).join(', '));
});
test('at one table one kind of chair, in the ten gardens at least four kinds of tables, three kinds of fire places', () => {
  const tische = new Set(),
    feuer = new Set();
  for (const g of L) {
    const am = DA.get(g.id)
        .items.filter(it => it.st === 'tafelrund' && it.typ === 'ding')
        .map(was),
      stuehle = new Set(am.filter(d => /stuhl/.test(d)));
    assert.ok(stuehle.size <= 1, `${g.id}: ${[...stuehle].join(', ')}`);
    const t = am.find(d => /tafel|tisch|garnitur|baumscheibe/.test(d));
    if (t) tische.add(t);
    const f = DA.get(g.id).items.find(it => it.st === 'feuerrund' && it.typ === 'ding' && /feuer/.test(was(it)));
    if (f) feuer.add(was(f));
  }
  assert.ok(tische.size >= 4, [...tische].join(', '));
  assert.ok(feuer.size >= 3, [...feuer].join(', '));
});
test('the places have a back: beds or a low wall along their edge, and the way in stays open', () => {
  let mit = 0,
    alle = 0;
  for (const g of ALLE) {
    const I = DA.get(g.id).items,
      wege = I.filter(it => it.typ === 'weg-frei').map(umriss);
    for (const st of ['feuerrund', 'tafelrund', 'sitzplatz', 'sternplatz', 'teichplatz']) {
      const hof = I.find(it => it.st === st && it.typ === 'platz-frei');
      if (!hof) continue;
      alle++;
      const P = umriss(hof),
        an = I.filter(
          it =>
            it.st === st &&
            ['beet-frei', 'mauer-frei', 'teich-frei'].includes(it.typ) &&
            umriss(it).some(p => -F.abstand(P, p[0], p[1]) < 1)
        );
      if (an.length) mit++;
      assert.ok(
        wege.some(w => w.some(p => -F.abstand(P, p[0], p[1]) < 0.6)),
        `${g.id}/${st}: a way leads to it`
      );
    }
  }
  assert.ok(alle >= 14, alle + ' places');
  assert.ok(mit >= 0.75 * alle, `${mit} of ${alle} places have something in their back`);
});
test('trees stand where a seat looks out of the garden onto the neighbours’ yard, always the same few kinds', () => {
  const { unruhe } = G._.NAT;
  let gut = 0,
    n = 0;
  for (const g of ALLE) {
    const i = DA.get(g.id),
      T = i.pflanzen.filter(p => p.st === 'gehoelz'),
      hof = i.items.find(
        it => ['feuerrund', 'tafelrund', 'sternplatz', 'sitzplatz'].includes(it.st) && it.typ === 'platz-frei'
      );
    if (!T.length) continue;
    assert.ok(new Set(T.map(p => p.id)).size <= 4, `${g.id}: ${[...new Set(T.map(p => p.id))].join(', ')}`);
    if (!hof) continue;
    n++;
    if (
      T.some(p => {
        const a = (Math.atan2(p.x - hof.x, p.y - hof.y) * 180) / Math.PI;
        return (
          Math.hypot(p.x - hof.x, p.y - hof.y) < 20 &&
          unruhe({ neigh: ECHT.neigh }, [hof.x, hof.y], (a + 360) % 360) > 0.3
        );
      })
    )
      gut++;
  }
  assert.ok(n >= 8 && gut >= 0.7 * n, `${gut} of ${n} gardens`);
});
test('lanterns stand along the ways to where one sits, not on the way to the compost or the shed', () => {
  // (v26: the eight styles too – a few, warm, where one walks and sits)
  for (const g of ALLE) {
    const I = DA.get(g.id).items,
      am = I.filter(it => it.st === 'lichterweg'),
      dunkel = I.filter(it => ['kompost', 'schuppen'].includes(it.typ));
    assert.ok(am.length >= 3, `${g.id}: ${am.length} lights along the ways`);
    for (const l of am)
      assert.ok(
        dunkel.every(k => Math.hypot(k.x - l.x, k.y - l.y) > 4),
        g.id
      );
  }
  // a style's lights come last of all: without them the garden is the same, and nobody pays for a floodlight
  for (const g of S) {
    const A = g.organ.abend,
      n = DA.get(g.id).items.filter(it => it.st === 'lichterweg').length;
    assert.ok(n <= 12, `${g.id}: ${n} lights`);
    g.organ.abend = undefined;
    const ohne = G.erzeuge({ site: ECHT, db: DB, gestalt: g.id, seed: g.beste[0], zeit: 1e9 });
    g.organ.abend = A;
    assert.deepEqual(
      DA.get(g.id).items.filter(it => it.st !== 'lichterweg'),
      ohne.items,
      g.id + ': nothing gives way to a light'
    );
  }
  // one kind of lamp along the ways of a garden
  for (const g of L)
    assert.equal(
      new Set(
        DA.get(g.id)
          .items.filter(it => it.st === 'lichterweg')
          .map(was)
      ).size,
      1,
      g.id
    );
});
test('nothing that kills a goat grows beside their pasture (yew, spindle, privet)', () => {
  const gift = ['eibe', 'pfaffenhuetchen', 'liguster'];
  for (const g of ALLE) {
    const text = JSON.stringify(g.pal || {});
    for (const id of gift) assert.ok(!text.includes(`"${id}"`), `${g.id}: ${id}`);
  }
});
test('the year: something begins to bloom by May, the beds go on to September, something stands in winter', () => {
  for (const g of ALLE) {
    const t = DA.get(g.id).text,
      m = /Im (Februar|März|April|Mai) blüht als Erstes (?:der|die) ([^,;.]+)/.exec(t);
    if (!DA.get(g.id).pflanzen.length) continue;
    assert.ok(m, `${g.id}: ${t.slice(-160)}`);
    assert.ok(
      DA.get(g.id).pflanzen.some(p => DB.byId.get(p.id).name.startsWith(m[2])),
      `${g.id}: ${m[2]} stands there`
    );
  }
  assert.ok(
    ALLE.filter(g => /im Winter bleib(en|t) /.test(DA.get(g.id).text)).length >= 14,
    'most gardens keep something for the winter'
  );
});
test('what the ideas promise is there: the play lawn seen from fire and table, table and wood’s edge facing each other, a light across the pond, low lights under the stars', () => {
  const haus = () => ECHT.buildings.map(b => b.foot),
    frei = (a, b, H) => {
      for (let t = 0; t <= 1; t += 0.02)
        if (H.some(P => F.drin(P, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))) return false;
      return true;
    },
    I = id => DA.get(id).items,
    ein = (id, st, typ) => I(id).find(it => it.st === st && it.typ === typ);
  // the family's garden
  const wiese = ein('familiengarten', 'spielwiese', 'rasen-frei');
  for (const st of ['feuerrund', 'tafelrund']) {
    const p = ein('familiengarten', st, 'platz-frei');
    assert.ok(frei([p.x, p.y], [wiese.x, wiese.y], haus()), 'familiengarten: the lawn is seen from ' + st);
  }
  // the wood's edge
  const bank = I('waldrandgarten').find(it => it.st === 'waldrand' && /bank/.test(was(it))),
    tisch = ein('waldrandgarten', 'tafelrund', 'platz-frei'),
    zum = (Math.atan2(tisch.x - bank.x, tisch.y - bank.y) * 180) / Math.PI;
  assert.ok(
    frei([bank.x, bank.y], [tisch.x, tisch.y], haus()) && winkel(zum, bank.az - 90) < 45,
    'the bench looks at the table'
  );
  // the pond: a light on the shore opposite the bench
  const teich = ein('bachgarten', 'teichplatz', 'teich-frei'),
    b2 = ein('bachgarten', 'teichplatz', 'gartenbank'),
    hin = (Math.atan2(teich.x - b2.x, teich.y - b2.y) * 180) / Math.PI;
  assert.ok(
    I('bachgarten').some(it => {
      if (!/latern/.test(was(it))) return false;
      const a = (Math.atan2(it.x - teich.x, it.y - teich.y) * 180) / Math.PI;
      return Math.hypot(it.x - teich.x, it.y - teich.y) < 4.5 && winkel(a, hin) < 70;
    }),
    'a light at the far shore'
  );
  // the stars: nothing that shines is taller than 80 cm, no string of lights
  for (const it of I('sternengarten'))
    if (/latern|leucht|licht|kette|fackel/.test(was(it))) assert.ok(GGDATEN.byId.get(was(it)).mass[1] < 0.8, was(it));
  // the arches: three over the way
  assert.equal(I('rosenbogen').filter(it => it.typ === 'rosenbogen').length, 3);
});
test('one looks at what the garden is about: nothing upright right before it, the same place by day and in the evening', () => {
  for (const g of L) {
    const i = DA.get(g.id),
      o = { site: ECHT, db: DB, zeig: g.zeig[0], sicht: g.sicht },
      p = B.platz(i, { ...o, abend: false }),
      q = B.platz(i, { ...o, abend: true });
    assert.deepEqual(p, q, g.id);
    const held = { feuerrund: /feuer/, tafelrund: /tafel|tisch/, haengeplatz: /haengematte/, sternplatz: /liege/ }[
        g.zeig[0]
      ],
      h = held && i.items.find(it => it.st === g.zeig[0] && held.test(was(it)));
    if (!h) continue;
    const w = (Math.atan2(h.x - p.x, h.y - p.y) * 180) / Math.PI;
    assert.ok(winkel(w, p.yaw) < 12, `${g.id}: ${was(h)} is in the middle of the picture`);
    for (const l of i.items.filter(it => was(it) === 'laterne-haken')) {
      const d = Math.hypot(l.x - p.x, l.y - p.y),
        a = (Math.atan2(l.x - p.x, l.y - p.y) * 180) / Math.PI;
      assert.ok(
        d > Math.hypot(h.x - p.x, h.y - p.y) - 0.6 || winkel(a, p.yaw) > 5,
        `${g.id}: a lantern stands before it`
      );
    }
    // (an oven, a tall pot, a hanging chair between here and there: the laid table stood behind the pizza oven)
    for (const l of i.items.filter(
      it => it !== h && it.st && !(it.o && it.o.f) && (it.typ !== 'ding' || it.o.h > 1.15)
    )) {
      if (!/ofen|grill|kompost|insektenhotel/.test(was(l)) && l.typ !== 'ding') continue;
      if (/lichterkette|laterne|fackel|wegweiser/.test(was(l))) continue;
      const d = Math.hypot(l.x - p.x, l.y - p.y),
        quer = Math.abs((l.x - p.x) * (h.y - p.y) - (l.y - p.y) * (h.x - p.x)) / Math.hypot(h.x - p.x, h.y - p.y);
      assert.ok(
        d > Math.hypot(h.x - p.x, h.y - p.y) ||
          winkel((Math.atan2(l.x - p.x, l.y - p.y) * 180) / Math.PI, p.yaw) > 80 ||
          quer > 0.6,
        `${g.id}: ${was(l)} hides the ${was(h)}`
      );
    }
  }
});

test('nothing upright within 2,5 m before the camera, and no wall over a third of the picture – from both places to stand in all ten gardens', () => {
  for (const g of L) {
    const i = DA.get(g.id),
      // circles [what, x, y, r] and outlines [what, corners], gathered here once more and not asked of the code that chose the place
      K = ECHT.trees.map(t => ['a tree of today', t[0], t[1], 0.3]),
      H = ECHT.buildings.map(b => [b.key, b.foot]);
    for (const q of i.pflanzen) if (GPMODEL.isTree(DB.byId.get(q.id))) K.push([q.id, q.x, q.y, 0.1]);
    for (const it of i.items) {
      if (it.o && it.o.f) continue;
      const a = (it.az * Math.PI) / 180,
        am = l => [it.x + l * Math.sin(a), it.y + l * Math.cos(a)];
      if (was(it) === 'lichterkette-pfosten')
        for (const l of [-2.05, 2.05]) K.push(['a post of the lights', ...am(l), 0.05]);
      else if (/laterne-haken|fackel|wegweiser/.test(was(it))) K.push([was(it), it.x, it.y, 0.03]);
      else if (it.typ === 'ding' && GGDATEN.byId.get(was(it)).mass[1] > 1.3 && !g.zeig.includes(it.st))
        K.push([was(it), it.x, it.y, 0.3]); // (an oven, a hanging chair … that is not what one looks at)
      else if (it.typ === 'rosenbogen') for (const l of [-it.o.w / 2, it.o.w / 2]) K.push(['the arch', ...am(l), 0.15]);
      else if ((GBKAT.typ(it.typ) || {}).kind === 'haus')
        H.push([it.typ, GBREGELN.grundriss(it, GBBAU.build(it.typ, it.o)), it.st]);
    }
    for (const [k, st] of g.zeig.entries()) {
      const p = B.platz(i, { site: ECHT, db: DB, zeig: st, sicht: k ? '' : g.sicht });
      assert.ok(p, `${g.id}/${st}: a place to stand`);
      let wand = 0,
        n = 0;
      for (let da = -42; da <= 42; da += 1.5, n++) {
        const u = [Math.sin(((p.yaw + da) * Math.PI) / 180), Math.cos(((p.yaw + da) * Math.PI) / 180)];
        for (let t = 0.05; t < 6; t += 0.05) {
          const x = p.x + u[0] * t,
            y = p.y + u[1] * t,
            h = H.find(([, P]) => F.drin(P, x, y)),
            c = t < 2.45 && K.find(q => Math.hypot(q[1] - x, q[2] - y) < q[3]);
          assert.ok(!c, `${g.id}/${st}: ${c && c[0]} ${t.toFixed(1)} m before the camera, ${da}° beside the middle`);
          if (!h) continue;
          assert.ok(t > 2.45, `${g.id}/${st}: ${h[0]} ${t.toFixed(1)} m before the camera, ${da}° beside the middle`);
          if (h[2] !== st) wand++;
          break;
        }
      }
      assert.ok(wand / n < 0.3, `${g.id}/${st}: a wall closes ${Math.round((100 * wand) / n)} % of the picture`);
    }
  }
});
test('a finished garden leaves no planting hole open, and nothing of today lies about in it; the old fire place goes where one looks at it', () => {
  for (const g of ALLE) {
    const weg = B.reste(DA.get(g.id), ECHT);
    // (v26, the lead: blue tarpaulins, canisters and builders' clutter have no business in a finished garden, wherever one looks from)
    for (const k of ['pflanzloecher', 'kram', 'waesche', 'liegestuhl', 'tank', 'bretter'])
      assert.ok(weg.includes('h:' + k), `${g.id}: ${k}`);
    // the table, the bench, the terrace, the fence, the young trees stay
    for (const k of weg)
      assert.ok(
        ['h:pflanzloecher', 'h:kram', 'h:waesche', 'h:liegestuhl', 'h:tank', 'h:bretter', 'h:feuerstelle'].includes(k),
        k
      );
  }
  const klein = ECHT.klein.find(k => k.key === 'h:feuerstelle'),
    m = F.mitte(klein.P),
    leer = { items: [], pflanzen: [] },
    offen = { ...ECHT, buildings: [] };
  assert.ok(!B.reste(leer, offen).includes('h:feuerstelle'), 'nobody looks at the old fire place');
  assert.ok(B.reste(leer, offen, [{ x: m[0], y: m[1] - 5, yaw: 0 }]).includes('h:feuerstelle'), 'it is in the picture');
  assert.ok(!B.reste(leer, offen, [{ x: m[0], y: m[1] - 5, yaw: 180 }]).includes('h:feuerstelle'), 'behind one’s back');
  // … and the project list says it in one line
  assert.equal(GBPROJ.raeumen({}), null);
  assert.equal(
    GBPROJ.raeumen({ 'h:pflanzloecher': { weg: true } }).satz,
    'Zuerst aufräumen: die zwei Pflanzlöcher verfüllen, etwa 20 Minuten.'
  );
  assert.match(
    GBPROJ.raeumen({ 'h:waesche': { weg: true }, 'h:pflanzloecher': { weg: true }, 'h:bank': { dx: 1 } }).satz,
    /^Zuerst aufräumen: die zwei Pflanzlöcher verfüllen und die Wäschestange herausnehmen, etwa eine Stunde\.$/
  );
});
test('a garden over three years: every thing once, first the place that carries it with the main path, the beds last', () => {
  for (const g of ALLE) {
    const items = DA.get(g.id).items.map((it, i) => ({ it: { ...it, id: i + 1 }, B: GBBAU.build(it.typ, it.o) })),
      // (the page asks gg/gg_fertig.js sitz() for the seat of the piece that carries the garden)
      sitz = g.zeig && items.find(e => e.it.st === g.zeig[0] && /bank|stuhl|sessel|liege|tafel/.test(was(e.it))),
      J = GBPROJ.etappen(items, sitz ? sitz.it.id : 0),
      typ = id => items[id - 1].it.typ,
      st = id => items[id - 1].it.st;
    assert.equal(J.length, 3);
    assert.deepEqual(
      J.flat().sort((a, b) => a - b),
      items.filter(e => e.B).map(e => e.it.id),
      g.id + ': every thing in exactly one year'
    );
    assert.ok(J[0].length >= 2 && J[2].length >= 3, `${g.id}: ${J.map(L => L.length)}`);
    // one way in the first year, and it is the widest
    const wege = J[0].filter(id => typ(id) === 'weg-frei');
    assert.equal(wege.length, 1, g.id);
    assert.ok(
      items.every(e => e.it.typ !== 'weg-frei' || e.it.o.f.b <= items[wege[0] - 1].it.o.f.b),
      g.id + ': the main path'
    );
    for (const id of J[2])
      assert.ok(/^(beet|wiese|rasen|ding|rosenbogen|insektenhotel)/.test(typ(id)), `${g.id}: ${typ(id)}`);
    for (const id of [...J[0], ...J[1]]) assert.ok(!/^(beet|wiese|rasen)/.test(typ(id)), `${g.id}: ${typ(id)}`);
    // where a garden is about its fire or its table, one sits there in the first year
    if (g.zeig && ['feuerrund', 'tafelrund', 'sternplatz'].includes(g.zeig[0]))
      assert.ok(
        J[0].filter(id => st(id) === g.zeig[0] && typ(id) === 'ding').length >= 2,
        `${g.id}: ${J[0].map(st).join(', ')}`
      );
  }
});
test('the project list: the same thing several times over is one line, with the sums of all of them', () => {
  const S = L => L.reduce((s, r) => s + (r.alles ?? r.eur), 0);
  let kurz = 0;
  for (const g of ALLE) {
    const D = DA.get(g.id),
      R = GBPROJ.jahre(
        D.items.map((it, i) => ({ id: i + 1, typ: it.typ, o: it.o, B: GBBAU.build(it.typ, it.o) })),
        (D.pflanzen || []).map((p, i) => ({ i, jahr: 2026, fest: false, p: DB.byId.get(p.id) })).filter(p => p.p),
        { heute: 2026 }
      ),
      G = GBPROJ.gleiche(R.ansteht),
      namen = G.map(r => r.art + r.name);
    assert.equal(new Set(namen).size, namen.length, g.id + ': one line per thing');
    assert.equal(G.flatMap(r => r.mehr).length, R.ansteht.length, g.id + ': nothing lost');
    assert.ok(Math.abs(S(G) - S(R.ansteht)) < 1e-6, g.id + ': the same money');
    if (G.length < R.ansteht.length * 0.75) kurz++;
    const t = GBPROJ.text(R)
      .split('\n')
      .filter(z => /^ {2}(geplant|pflanzen)/.test(z));
    assert.equal(new Set(t).size, t.length, g.id + ': nor is a line said twice in the text');
  }
  assert.ok(kurz >= 12, `shorter by a quarter in ${kurz} of ${ALLE.length}`);
  // another year or another state is another line; a job of the rebuilding stays one of its own
  const r = (jahr, stand, art = 'bau') => ({
    art,
    name: 'Weg',
    jahr,
    stand,
    alles: 10,
    eigen: 5,
    holzEur: 0,
    m3: 0,
    std: 2,
  });
  const L = GBPROJ.gleiche([
    r(2026, 'geplant'),
    r(2027, 'geplant'),
    r(2026, 'geplant'),
    r(2026, 'gebaut'),
    r(2026, 'geplant', 'umbau'),
    r(2026, 'geplant', 'umbau'),
  ]);
  assert.deepEqual(
    L.map(q => [GBPROJ.malName(q), q.alles, q.std]),
    [
      ['2 × Weg', 20, 4],
      ['Weg', 10, 2],
      ['Weg', 10, 2],
      ['Weg', 10, 2],
      ['Weg', 10, 2],
    ]
  );
});
test('in January something stands in every bed: grasses, seed heads, evergreens, the canes of the roses', () => {
  const P = [
    [-3, -1.1],
    [0, -1.5],
    [3, -1],
    [3.2, 0.6],
    [0.4, 1.4],
    [-3, 1],
  ];
  for (const st of Object.keys(GBPFLANZUNG.STILE)) {
    let alle = 0,
      da = 0;
    for (let k = 1; k <= 6; k++)
      for (const q of GBPFLANZUNG.beet(P, st, { k }).pflanzen) {
        const A = GBGRUEN.ARTEN[q.art];
        if (!A) continue;
        const f = (A.b * (q.h || 1)) ** 2,
          s = GBGRUEN.stufe(q.art, 15, q.k | 0);
        alle += f;
        if (s && s.g > 0.3) da += f;
      }
    assert.ok(da / alle > 0.33, `${st}: ${Math.round((100 * da) / alle)} % stand in January`);
  }
  // a rose is a shrub: canes with hips all winter, no leap when the leaves come
  for (const d of [15, 60, 80, 95, 110]) assert.ok(GBGRUEN.stufe('rose', d, 3).g >= 0.86, 'rose, day ' + d);
  assert.equal(GBGRUEN.stufe('rose', 15, 3).bl, 0);
});
test('no bench at the brook stands in the elder and hazel of today', () => {
  // the hedge as it grows today (the page gives it to the generator: gg/gg_ideen.js busch)
  assert.ok(ECHT.busch.length > 40, ECHT.busch.length + ' bushes');
  for (const it of DA.get('bachgarten').items)
    if (/bank|liege|stuhl/.test(was(it)) || /^ufer-bank/.test(it.typ))
      assert.ok(
        ECHT.busch.every(b => Math.hypot(b[0] - it.x, b[1] - it.y) > 0.5 * b[2]),
        `${was(it)} at ${it.x}, ${it.y}`
      );
  const zieh = busch =>
      G.erzeuge({
        site: { ...ECHT, busch },
        db: DB,
        gestalt: 'bachgarten',
        seed: L.find(g => g.id === 'bachgarten').beste[0],
        zeit: 1e9,
      }).items.find(it => it.typ === 'ufer-bank'),
    bank = zieh([]),
    neu = zieh([[bank.x, bank.y, 1.3, 2.5]]);
  assert.ok(!neu || Math.hypot(neu.x - bank.x, neu.y - bank.y) > 1, 'it looks for another place');
});
test('nobody walks through a crown: planned trees and shrubs stay off the main way as far as they reach after ten years', () => {
  for (const g of ALLE) {
    const i = DA.get(g.id),
      W = i.items
        .filter(it => it.typ === 'weg-frei')
        .map(it => ({ L: F.welt(it, F.kurve(it.o.f.p, false, 0.3)), b: it.o.f.b })),
      haupt = W.reduce((a, b) => (F.laenge(b.L) > F.laenge(a.L) ? b : a));
    for (const p of i.pflanzen) {
      const S = GPMODEL.sizeAt(DB.byId.get(p.id), 10);
      if (S.h < 1.3 || DB.byId.get(p.id).schicht === 'kletter') continue;
      const d = Math.min(...haupt.L.map(q => Math.hypot(q[0] - p.x, q[1] - p.y))) - haupt.b / 2;
      assert.ok(d > S.w / 2 - 0.4, `${g.id}: ${p.id} hangs ${(S.w / 2 - d).toFixed(1)} m over the main way`);
    }
  }
});
test('the hedge of today stays: none of the gardens digs out hazel, elder or hawthorn for a hedge, a lawn or a place of its own', () => {
  for (const g of ALLE)
    for (const it of DA.get(g.id).items) {
      const art = GBSTRAUCHREIN.art(it.typ, GBKAT.typ(it.typ), it.o || {}),
        P = it.o && it.o.f ? umriss(it) : GBREGELN.grundriss(it, GBBAU.build(it.typ, it.o)),
        weg = ECHT.busch.filter(b => GBSTRAUCHREIN.weicht(art, P, { x: b[0], y: b[1], r: b[2] }));
      assert.equal(weg.length, 0, `${g.id}: ${was(it)} (${it.st}) at ${weg[0]}`);
    }
});
test('a deck chair is of cloth: its foot end stays more than a metre and a quarter from the flames', () => {
  for (const g of ALLE) {
    const I = DA.get(g.id).items,
      feuer = I.filter(it => /feuerkorb|feuerschale|lagerfeuer|kesselfeuer/.test(was(it)));
    for (const s of I.filter(it => was(it) === 'liegestuhl'))
      for (const f of feuer)
        assert.ok(
          Math.hypot(s.x - f.x, s.y - f.y) - 0.65 > 1.25,
          `${g.id}: ${Math.hypot(s.x - f.x, s.y - f.y).toFixed(2)} m`
        );
  }
});
test('what one looks at from a seat: the yard is named, a goal in reach is offered, a seat that looks at the pond is left alone', () => {
  const W = {
      neigh: [
        [
          [-30, -10],
          [-20, -10],
          [-20, 10],
          [-30, 10],
        ],
      ],
      bauten: [
        {
          key: 'garage',
          foot: [
            [-2, 14],
            [2, 14],
            [2, 18],
            [-2, 18],
          ],
        },
      ],
      baeume: [],
      ziele: [{ art: 'teich', x: 9, y: 0, r: 2.6 }],
      hecken: [],
      bach: [],
    },
    west = BR.rat([0, 0], 270, W),
    ost = BR.rat([0, 0], 90, W);
  assert.ok(west.hier.hof > 0.9, 'to the west lies the yard: ' + west.hier.hof);
  assert.ok(
    west.besser && west.besser.sieh.ziel.art === 'teich' && winkel(west.besser.a, 90) <= 30,
    JSON.stringify(west.besser)
  );
  assert.equal(ost.hier.ziel.art, 'teich');
  assert.equal(ost.besser, null, 'nothing better than the pond');
  assert.equal(BR.wohin(ost.hier.ziel), 'auf den Teich');
  assert.equal(BR.wohin(BR.sieh([0, 0], 0, W).ziel), 'auf die Garage');
  // a tree before the yard hides it
  const zu = BR.sieh([0, 0], 270, { ...W, baeume: [{ x: -8, y: 0, r: 5, art: '' }] });
  assert.ok(zu.hof < 0.1 && zu.ziel.art === 'gehoelz', JSON.stringify(zu));
  // who sits under the old apple tree looks out from under it
  assert.equal(BR.sieh([0, 0], 90, { ...W, baeume: [{ x: 1, y: 1, r: 4, art: 'apple' }] }).ziel.art, 'teich');
});
