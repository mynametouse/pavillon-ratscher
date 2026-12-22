// echt-bauen assistent: the questions, the walls, the three proposals (gbau/gb_assistent.js) – that every proposal is a real building that
// stands where it says, cuts into no house, breaks no rule of the adviser, and that three proposals differ in thought; the wish in words.
// Pure, no browser: the houses of today as read from the model (daten/), the plot of fixtures/garten_site0.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HEUTE, ding, durchdringt, rahmen } from './daten/garten.mjs';
import { GBPASSREIN as PR } from '../../src/gbau/gb_passung_rein.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GPSONNE } from '../../src/gplan/gp_sonnenkarte.js';
import { GBASSI } from '../../src/gbau/gb_assistent.js';
import { GBASSIBILD } from '../../src/gbau/gb_assistent_bild.js';
import { GGAR } from '../../src/gg/gg_ansicht_rein.js';

const S0 = JSON.parse(fs.readFileSync(new URL('./fixtures/garten_site0.json', import.meta.url), 'utf8'));
const segD = (p, a, b) => {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    l = ux * ux + uy * uy,
    t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l)) : 0;
  return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
};
// the finished garden: the garage where the test data have it, the pavilion on its slab
const site = {
  ...S0,
  buildings: S0.buildings
    .filter(b => b.key !== 'garage')
    .concat([{ key: 'garage', name: 'Garage', g: 'f', h: 2.4, foot: HEUTE.find(h => h.key === 'garage').P }])
    .concat(S0.reserve),
  brook: (x, y) => Math.min(...S0.bach.line.map((p, i) => (i ? segD([x, y], S0.bach.line[i - 1], p) : 99))),
};
const ort = (x = {}) => ({
  haeuser: HEUTE,
  tabu: HEUTE.map(h => ({ key: h.key, name: h.name, trifft: P => PR.trifft(P, h.P) })).concat(
    S0.reserve.map(b => ({ key: b.key, name: b.name, trifft: P => PR.trifft(P, b.foot) }))
  ),
  site,
  items: [],
  plants: [],
  dinge: [],
  jahr: 2026,
  sonne: {
    sommer: GPSONNE.hindernisse({ site, phase: 23, items: [], monat: 6 }),
    winter: GPSONNE.hindernisse({ site, phase: 23, items: [], monat: 12 }),
  },
  ...x,
});
// a wish's options as gbau/gb_anbau.js completes them
const wunschVoll = (typ, o) => {
  const q = GBKAT.opts(typ, o);
  return o.wa ? Object.assign(q, { wa: true, w: GBKAT.typ(typ).def.w }) : q;
};
const ORT = ort(),
  W = GBASSI.waende(ORT),
  wand = id => W.find(w => w.id === id),
  // the brackets of a roof set on the house's roof go through its covering on purpose, its flashing lies on it (gbau/gb_passung_rein.js)
  tief = p =>
    durchdringt({ teile: p.B.parts, F: rahmen([p.x, p.y], p.az) }, HEUTE, 0.02, q => p.form === 'auf' && (q.m === 'zink' || q.m === 'stahl'));

test('at most five questions, one after the other, each with an answer to tap or none at all', () => {
  const A = {};
  const reihe = [];
  while (GBASSI.offen(A)) {
    const f = GBASSI.offen(A);
    reihe.push(f.id);
    assert.ok(f.titel.endsWith('?') && f.titel.length < 32 && f.hilfe.length < 64, f.titel);
    if (f.id !== 'wo') assert.ok(f.wahl.length >= 3 && f.wahl.every(w => w.name && w.name.length < 28 && w.text), f.id);
    A[f.id] = null; // „Weiß ich nicht, schlag vor“
  }
  assert.deepEqual(reihe, ['wofuer', 'wo', 'da', 'gross', 'mittel']);
  // the sizes speak of what it is for
  assert.match(GBASSI.fragen({ wofuer: 'pflanzen' }).find(f => f.id === 'gross').wahl[1].name, /Kübel/);
  assert.match(GBASSI.fragen({ wofuer: 'schwitzen' }).find(f => f.id === 'gross').titel, /viele/);
  for (const z of GBASSI.ZWECK) assert.ok(GBASSIBILD.ic(z.id).includes('<path'), z.id);
});

test('the walls: names by their direction, sun computed, the free depth to the next thing, a reason where nothing goes', () => {
  assert.equal(W.length, 30);
  const s = wand('bungalow:0'),
    n = wand('bungalow:1');
  assert.deepEqual([s.haus, s.name, s.art, n.name], ['Bungalow', 'Südgiebel', 'giebel', 'Nordgiebel']);
  assert.ok(s.winter >= 4 && n.winter < 1, `winter sun: south ${s.winter} h, north ${n.winter} h`);
  assert.ok(s.first > 2.9 && s.first < 3.1 && s.tuer && s.weg < 2, 'the ridge, its door, the path before it');
  assert.ok(s.geht, 'the path to the door is no obstacle: it can take a bend');
  // the wash house stands 60 cm from the boundary, the bungalow's back wall of one metre is too narrow
  const w = wand('washhouse:3');
  assert.ok(!w.geht && /Grenze/.test(w.grund), w.grund);
  assert.ok(!wand('bungalow:5').geht && /schmal/.test(wand('bungalow:5').grund));
  assert.ok(wand('greenhouse:1').nur && /Glas/.test(wand('greenhouse:1').nur));
  // only the walls of one house, one after the other
  const L = [...GBASSI.waendeNach(ORT, { haus: 'holzhaus' })];
  assert.equal(L.length, 4);
  // for plants the walls with winter sun come first, for storage the shady ones are no worse
  const best = z => W.filter(q => q.geht).sort((a, b) => GBASSI.eignung(b, z) - GBASSI.eignung(a, z))[0];
  assert.ok(best('pflanzen').winter >= 4.5, best('pflanzen').id);
  assert.ok(GBASSI.eignung(n, 'lager') > GBASSI.eignung(n, 'pflanzen'));
  for (const q of W) assert.ok(GBASSI.wort(q, 'sitzen').length > 3 && GBASSIBILD.wand(q).startsWith('<svg'));
});

// what somebody may answer
const FAELLE = [
  { wofuer: 'pflanzen', wo: 'bungalow:0', da: ['holz', 'fenster'], gross: 'mittel', mittel: 'gross' },
  { wofuer: 'pflanzen', wo: null, da: ['glas'], gross: 'gross', mittel: 'gross' },
  { wofuer: 'sitzen', wo: null, da: ['holz'], gross: 'mittel', mittel: 'mittel' },
  { wofuer: 'sitzen', wo: 'holzhaus:3', da: null, gross: 'klein', mittel: 'klein' },
  { wofuer: 'regen', wo: null, da: ['holz'], gross: null, mittel: null },
  { wofuer: 'lager', wo: 'werkstatt:1', da: ['stein'], gross: 'gross', mittel: null },
  { wofuer: 'schlafen', wo: null, da: ['holz', 'ziegel'], gross: null, mittel: null },
  { wofuer: 'schwitzen', wo: null, da: null, gross: 'mittel', mittel: null },
  { wofuer: 'treff', wo: 'bungalow:2', da: ['holz'], gross: 'gross', mittel: 'gross' },
  { wofuer: null, wo: null, da: null, gross: null, mittel: null },
];

test('three proposals for every kind of answers: real buildings that fit, break no rule and differ in thought', () => {
  let n = 0;
  for (const A of FAELLE) {
    const P = GBASSI.pool(A, ORT, W),
      tag = JSON.stringify(A) + ': ',
      D = GBASSI.drei(P, A);
    assert.equal(D.L.length, 3, tag + D.L.map(p => p.id));
    assert.equal(new Set(D.L.map(p => p.gr)).size, 3, tag + 'three thoughts ' + D.L.map(p => p.gr));
    assert.equal(new Set(D.L.map(p => p.gedanke)).size, 3, tag + 'three thoughts in words');
    if (!A.wofuer) assert.ok(new Set(D.L.map(p => p.zweck)).size >= 2, tag + 'open: for different purposes');
    for (const p of D.L) {
      n++;
      const t2 = tag + p.id + ': ';
      if (A.wo) assert.equal(p.wand, A.wo, t2);
      // inside the plot, in no other house
      const it = { id: -1, typ: p.typ, x: p.x, y: p.y, az: p.az, B: p.B },
        F = GBREGELN.corners(it, GBREGELN.wallRect(p.B));
      assert.ok(F.every(q => GBREGELN.inP(q, site.boundary)), t2 + 'on the plot');
      assert.deepEqual(tief(p), [], t2 + 'cuts into a house');
      // no rule broken; the one thing told instead: the path before the door takes a bend
      const w = GBREGELN.check([it], site, { plants: [], dinge: [] }).filter(q => q.id === -1 && q.lvl === 'warn');
      assert.ok(w.every(q => q.k === 'weg' && p.bogen && /Bogen/.test(p.aber)), t2 + w.map(q => q.k));
      // price, days, difficulty, an honest word
      assert.ok(p.preis.v > 0 && p.preis.v <= p.preis.alles && p.arbeit.tage >= 0.5, t2 + JSON.stringify([p.preis, p.arbeit]));
      if ((A.da || []).includes('holz')) assert.equal(p.preis.v, p.preis.eigen, t2 + 'with own timber');
      assert.ok(['leicht', 'mittel', 'anspruchsvoll'].includes(p.schwer.name));
      for (const k of ['warum', 'aber']) {
        assert.ok(p[k].length > 40 && p[k].length < 260, t2 + k + ' ' + p[k].length);
        assert.ok(!/undefined|NaN|null|Infinity|\$\{/.test(p[k]) && /[.!]$/.test(p[k]), t2 + p[k]);
      }
      assert.ok(p.B.facts.glas || p.form === 'auf' ? p.fachmann : true, t2 + 'glass overhead, brackets on the rafters: ask a carpenter');
      const svg = GBASSIBILD.bau(p, wand(p.wand));
      assert.ok(svg.startsWith('<svg') && !/NaN|undefined/.test(svg) && svg.length < 60000, t2 + 'its drawing');
    }
  }
  assert.equal(n, FAELLE.length * 3);
});

test('the winter garden at the bungalow’s south gable: under the verge, from the old windows, priced by its building plan', () => {
  const A = FAELLE[0],
    p = GBASSI.drei(GBASSI.pool(A, ORT, W), A).L[0];
  assert.deepEqual([p.idee, p.form, p.wand], ['wg-giebel', 'giebel', 'bungalow:0']);
  assert.equal(p.B.o.wgwand, 'fluegel');
  assert.ok(p.B.facts.anbau.mitte >= 2.1 && p.warum.includes(String(p.B.facts.anbau.mitte.toFixed(2)).replace('.', ',')), p.warum);
  // sorted by a quick estimate; what is shown takes its days from the building plan
  assert.equal(p.arbeit.quelle, 'faustwert');
  GBASSI.genau(p, null);
  assert.equal(p.arbeit.quelle, 'werkplan');
  const min = p.B.werk().schritte.reduce((s, q) => s + q.minuten, 0);
  assert.ok(Math.abs(p.arbeit.tage - min / 480) <= 0.25, 'days from the steps’ minutes');
  // set down as the garden mode does it (gbau/gb_anbau.js), the wish’s options lead to the same place and form
  const q = PR.ort(GBKAT.typ(p.typ), wunschVoll(p.typ, p.o), p.x, p.y, HEUTE, ORT.tabu);
  assert.ok(q && q.F.form === 'giebel' && Math.hypot(q.x - p.x, q.y - p.y) < 0.02, JSON.stringify(q && [q.F.form, q.x, q.y]));
});
test('what is set down has the size that was shown – also a winter garden whose width was found for it', () => {
  for (const wo of ['bungalow:0', 'bungalow:1', 'bungalow:2'])
    for (const p of GBASSI.pool({ wofuer: 'pflanzen', wo, da: ['holz', 'fenster'], gross: 'mittel', mittel: 'gross' }, ORT, W)) {
      if (p.form === 'garten') continue;
      // as gbau/gb_modus.js add() and gbau/gb_anbau.js complete the options (GBPASSREIN.wunsch: no width → width and depth are chosen)
      const o = PR.wunsch({ typ: p.typ, o: Object.assign({}, p.o) }),
        q = PR.ort(GBKAT.typ(p.typ), o, p.x, p.y, HEUTE, ORT.tabu);
      assert.ok(!o.wa && !o.da, p.id);
      assert.deepEqual([q.F.form, q.F.w, q.F.d], [p.form, p.B.o.w, p.B.o.d], p.id);
      assert.ok(Math.hypot(q.x - p.x, q.y - p.y) < 0.02, p.id);
    }
});
test('the camera looks from where the front looks to, near, with nothing standing before the building', () => {
  const H = site.buildings.map(b => ({ key: b.key, poly: b.foot, z0: -1, z1: b.h })),
    K = site.trees.map(t => ({ x: t[0], y: t[1], z: t[3] * 0.65, rh: t[2], rv: t[3] * 0.32 }));
  for (const A of FAELLE)
    for (const p of GBASSI.drei(GBASSI.pool(A, ORT, W), A).L) {
      const a = (p.az * Math.PI) / 180,
        n = [-Math.cos(a), Math.sin(a)],
        ohne = p.form === 'garten' ? '' : p.wand.split(':')[0],
        B = GBASSIBILD.sicht(
          { x: p.x, y: p.y, z: 0, n, w: p.B.o.w, d: p.B.o.d, h: Math.max(1, p.B.facts.first) },
          {
            fov: 45,
            breit: 864 / 720,
            seit: 208 / 720,
            boden: () => 0,
            zu: (u, v) =>
              H.some(k => k.key !== ohne && GGAR.durchKoerper(u, v, k)) || K.some(k => GGAR.durchKrone(u, v, k)),
          }
        ),
        front = (Math.atan2(n[0], n[1]) * 180) / Math.PI,
        ab = Math.abs(((B.az - front + 540) % 360) - 180);
      assert.ok(B.frei >= 0.99 && ab <= 43 && B.r < 14, p.id + ' ' + JSON.stringify(B));
      // the thing takes at least a third of the picture's height or half of its free width
      const t = 2 * Math.tan(Math.PI / 8) * B.r;
      assert.ok(p.B.facts.first / t > 0.3 || p.B.o.w / (t * 1.2) > 0.45, p.id + ' too far: ' + B.r);
    }
});
test('under the gable all four kinds are offered: winter garden, veranda, canopy, room – none cuts into the house', () => {
  for (const [wofuer, idee, typ] of [
    ['pflanzen', 'wg-giebel', 'anbau-wintergarten'],
    ['sitzen', 'veranda-giebel', 'anbau-veranda'],
    ['regen', 'vordach-giebel', 'anbau-vordach'],
    ['schlafen', 'raum-giebel', 'anbau-raum'],
  ]) {
    const A = { wofuer, wo: 'bungalow:0', da: ['holz'], gross: null, mittel: null },
      p = GBASSI.pool(A, ORT, W).find(q => q.idee === idee);
    assert.ok(p && p.typ === typ && p.form === 'giebel', idee);
    assert.deepEqual(tief(p), [], idee);
    GBASSI.genau(p, null);
    assert.ok(p.arbeit.schritte > 20 && p.B.facts.anbau.mitte >= 2, idee + JSON.stringify(p.arbeit));
  }
});

test('the quick estimate of the days is near the building plans that exist', () => {
  const A = { wofuer: null, wo: 'bungalow:0', da: null, gross: null, mittel: null };
  for (const p of GBASSI.pool(A, ORT, W).filter(q => q.form === 'giebel')) {
    const n = p.arbeit.tage;
    GBASSI.genau(p, null);
    assert.ok(Math.abs(p.arbeit.tage - n) <= 0.45 * p.arbeit.tage, `${p.id}: ${n} for ${p.arbeit.tage} days`);
  }
});

test('the price of a veranda: its small slabs are pieces, its deck is timber (4 × 2,4 m far below 3.000 €)', () => {
  const S = GBLISTE.summe(GBBAU.build('anbau-veranda', { an: 'bungalow', w: 4, d: 2.4 }));
  assert.ok(S.alles > 1200 && S.alles < 2600 && S.eigen < S.alles - 500, JSON.stringify(S));
});

test('„Drei andere“: new thoughts first, nothing twice until everything was shown, then it begins anew', () => {
  const A = { wofuer: 'sitzen', wo: null, da: ['holz'], gross: null, mittel: null },
    P = GBASSI.pool(A, ORT, W),
    gesehen = [];
  let D = GBASSI.drei(P, A, gesehen);
  const erste = D.L.map(p => p.gr);
  for (let i = 0; i < 40 && !D.neu; i++) {
    for (const p of D.L) {
      assert.ok(!gesehen.includes(p.id), p.id + ' twice');
      gesehen.push(p.id);
    }
    if (i === 1) assert.ok(D.L.filter(p => !erste.includes(p.gr)).length >= 2, 'the second three bring new thoughts: ' + D.L.map(p => p.gr));
    D = GBASSI.drei(P, A, gesehen);
  }
  assert.ok(D.neu && D.L.length === 3 && gesehen.length >= P.length - 2, `${gesehen.length} of ${P.length} shown`);
});

test('the budget counts: small asks for little money and few days', () => {
  for (const wofuer of ['sitzen', 'lager', 'regen']) {
    const A = { wofuer, wo: null, da: ['holz'], gross: null, mittel: 'klein' },
      D = GBASSI.drei(GBASSI.pool(A, ORT, W), A).L;
    assert.ok(D.every(p => p.preis.v <= 1000 && p.arbeit.tage <= 6), wofuer + ' ' + D.map(p => [p.idee, p.preis.v, p.arbeit.tage]));
  }
});

test('what stands in the plan already is in the way, and a planned house has walls of its own', () => {
  const A = FAELLE[0],
    p = GBASSI.pool(A, ORT, W).find(q => q.idee === 'wg-giebel'),
    d = ding(1, p.typ, p.x, p.y, p.az, p.voll),
    O2 = ort({ items: [{ id: 1, typ: p.typ, x: p.x, y: p.y, az: p.az, B: d.B }] }),
    P2 = GBASSI.pool(A, O2, GBASSI.waende(O2));
  assert.ok(!P2.some(q => q.idee === 'wg-giebel'), 'no second winter garden in the first one');
  for (const q of P2) assert.ok(!PR.trifft(GBREGELN.corners(q, GBREGELN.wallRect(q.B)), GBREGELN.corners(d, GBREGELN.wallRect(d.B))), q.id);
  // a planned summer house in the open: its walls are cards too
  const L = ding(2, 'laube', 2, -12, 270, {}),
    O3 = ort({ haeuser: HEUTE.concat([L]), items: [{ id: 2, typ: 'laube', x: 2, y: -12, az: 270, B: L.B }] }),
    W3 = GBASSI.waende(O3, { haus: 'p:2' });
  assert.equal(W3.length, 4);
  assert.ok(W3.some(w => w.geht));
  const A3 = { wofuer: 'regen', wo: null, haus: 'p:2', da: null, gross: null, mittel: null },
    D3 = GBASSI.drei(GBASSI.pool(A3, O3, W3), A3).L;
  assert.ok(D3.length && D3.every(q => q.wand.startsWith('p:2:')), D3.map(q => q.id));
});

test('the wish in words answers questions before they are asked', () => {
  const w = t => GBASSI.wunsch(t, W);
  const a = w('Wintergarten mit alten Fenstern für die Oliven');
  assert.deepEqual([a.wofuer, a.da, a.typ], ['pflanzen', ['fenster'], 'anbau-wintergarten']);
  const b = w('eine kleine Sauna, unter 6.000 Euro');
  assert.deepEqual([b.wofuer, b.gross, b.mittel, b.typ], ['schwitzen', 'klein', 'gross', 'sauna']);
  const c = w('Vordach am Bungalow, Nordseite, billig, aus eigenem Holz');
  assert.deepEqual([c.wofuer, c.wo, c.mittel, c.da], ['regen', 'bungalow:1', 'klein', ['holz']]);
  assert.equal(w('Platz zum Kaffeetrinken am Südgiebel').wo && w('Platz zum Kaffeetrinken am Südgiebel').wofuer, 'sitzen');
  assert.equal(w('Schuppen für die Geräte').wofuer, 'lager');
  assert.equal(w('Gästezimmer mit Bett').wofuer, 'schlafen');
  assert.equal(w('keine Sauna').wofuer, undefined);
  assert.deepEqual(w('hm').erkannt, []);
  assert.equal(w('blaue Elefanten auf dem Dach').wofuer, undefined);
  // the wish's own thing leads
  const A = { wofuer: a.wofuer, da: a.da, typ: a.typ, wo: null, gross: null, mittel: null };
  assert.equal(GBASSI.drei(GBASSI.pool(A, ORT, W), A).L[0].typ, 'anbau-wintergarten');
  const e = w('eine Pergola zum Sitzen'),
    B = { wofuer: 'sitzen', wo: null, da: null, gross: null, mittel: null };
  assert.equal(e.typ, 'pergola');
  assert.notEqual(GBASSI.drei(GBASSI.pool(B, ORT, W), B).L[0].typ, 'pergola', 'by itself another one leads');
  assert.equal(GBASSI.drei(GBASSI.pool({ ...B, typ: e.typ }, ORT, W), B).L[0].typ, 'pergola');
});

test('with a key: only the wish leaves, the answer is checked hard', () => {
  const f = GBASSI.kiFrage('Wintergarten für Oliven');
  assert.ok(f.user.includes('Wintergarten für Oliven') && f.schema.additionalProperties === false);
  assert.ok(!/Bungalow|Ratscher|Grundst/i.test(f.system + f.user), 'nothing about the garden or the place');
  const ok = { wofuer: 'pflanzen', da: ['fenster', 'fenster'], gross: 'offen', mittel: 'klein', satz: 'Ein Winterquartier für Oliven.' };
  assert.deepEqual(GBASSI.pruefeAntwort(JSON.stringify(ok)), { satz: ok.satz, wofuer: 'pflanzen', mittel: 'klein', da: ['fenster'] });
  for (const x of ['', '{', '[]', JSON.stringify({ ...ok, wofuer: 'fliegen' }), JSON.stringify({ ...ok, da: ['gold'] }), JSON.stringify({ ...ok, da: 'holz' })])
    assert.equal(GBASSI.pruefeAntwort(x), null, x);
  assert.equal(GBASSI.pruefeAntwort({ ...ok, satz: '<b>x</b>' }).satz, '');
});
