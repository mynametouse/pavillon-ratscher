// natur-wasser: pressure, flow, filters, frost of a garden's water (vs/vs_wasser_regeln.js) – against numbers from tables and by hand
import test from 'node:test';
import assert from 'node:assert/strict';
import { VSWR as W } from '../../src/vs/vs_wasser_regeln.js';
const nahe = (a, b, e, t = '') => assert.ok(Math.abs(a - b) <= e, `${t} ${a} instead of ${b}`);

test('friction: as in the tables for PE pipe, more with flow, less with width, none at rest', () => {
  // 32 × 3.0 (26 mm inside), 20 l/min (0.63 m/s): about 2 mbar a metre; 13 mm hose with the same flow: about sixty times as much a metre² …
  nahe(W.verlust(20, 26, 100), 0.22, 0.05, 'PE 32, 100 m');
  nahe(W.verlust(15, 13, 20), 0.95, 0.35, 'half-inch hose, 20 m');
  assert.equal(W.verlust(0, 26, 100), 0);
  assert.ok(W.verlust(20, 20.4, 50) > 2.5 * W.verlust(20, 26, 50));
  assert.ok(W.verlust(30, 26, 50) > 1.9 * W.verlust(20, 26, 50) && W.verlust(30, 26, 50) < 2.3 * W.verlust(20, 26, 50));
  let v = 0;
  for (let q = 0.5; q < 40; q += 0.5) {
    const n = W.verlust(q, 20.4, 30);
    assert.ok(n > v, 'rises steadily, over the change from smooth to turbulent, too: ' + q);
    v = n;
  }
  nahe(W.tempo(20, 26), 0.63, 0.01);
});

test('what a pump delivers: height, friction and pressure together; nothing where it cannot reach', () => {
  const k = W.kurveBogen(3700 / 60, 41),
    R = { di: 26, m: 30, bogen: 5 },
    a = W.arbeitspunkt(k, 5, R, 2);
  assert.ok(a.lmin > 30 && a.lmin < 48, JSON.stringify(a));
  nahe(k(a.lmin), W.hoehe(a.lmin, 5, R, 2), 0.1);
  assert.equal(W.arbeitspunkt(k, 45, R, 0).lmin, 0);
  assert.ok(W.arbeitspunkt(k, 5, { ...R, di: 20.4 }, 2).lmin < a.lmin, 'a thin pipe costs water');
  const s = W.kurveAus([
    [0, 75],
    [5.17, 70],
    [6.17, 48],
    [6.67, 18],
    [7.33, 6],
  ]);
  nahe(s(6.17), 48, 1e-9);
  assert.ok(s(9) < 6 && s(0) === 75);
  assert.ok(W.saughoehe(390) > 7 && W.saughoehe(390) < 8, 'a suction pump: 7 to 8 m, never 10');
});

test('the thinnest pipe that will do, a vessel’s useful water, its rhythm', () => {
  assert.equal(W.duenn(6, 20).id, 'pe20');
  assert.equal(W.duenn(20, 30).id, 'pe25');
  assert.equal(W.duenn(30, 60).id, 'pe32');
  assert.equal(W.duenn(60, 80).id, 'pe50');
  nahe(W.kessel(100, 1.5, 3), 34.5, 1);
  nahe(W.kessel(25, 1.5, 3), 8.6, 0.4);
  assert.ok(W.kessel(100, 1.5, 3) < 40, 'a vessel of 100 litres never gives 100');
  assert.ok(W.takt(W.kessel(25, 1.5, 3), 10) >= 3);
});

test('filters: coarse before fine, germs last; drinking water only with a barrier and a laboratory', () => {
  const gut = { eisen: 1.4, mangan: 0.04, nitrat: 22, bakterien: 2, ph: 7.1 },
    voll = ['eisen', 'fein', 'kohle', 'uf', 'uv'];
  assert.deepEqual(W.kette(voll, gut).hinweise, []);
  assert.equal(W.kette(voll, gut).trinkbar, true);
  assert.equal(W.kette(voll).trinkbar, false, 'nobody drinks before the laboratory has spoken');
  assert.match(W.kette(voll).hinweise[0].text, /Labor/);
  const falsch = W.kette(['uv', 'kohle', 'fein'], gut);
  assert.ok(!falsch.trinkbar && falsch.hinweise.filter(h => h.lv === 1).length >= 3, JSON.stringify(falsch.hinweise));
  const n = W.kette(voll, { ...gut, nitrat: 68 });
  assert.ok(!n.trinkbar && /Nitrat/.test(n.hinweise[0].text) && /Umkehrosmose/.test(n.hinweise[0].warum));
  assert.equal(W.kette(['eisen', 'fein', 'kohle', 'osmose', 'uv'], { ...gut, nitrat: 68 }).trinkbar, true);
  assert.equal(W.kette(['sieb'], gut).trinkbar, false);
  assert.match(W.kette(voll, { ...gut, ph: 6.2 }).hinweise[0].text, /sauer/);
  assert.equal(
    W.kette(['fein', 'kohle'], gut).hinweise.some(h => /Sperre/.test(h.text)),
    true
  );
  for (const s of W.STUFEN) {
    assert.ok(Object.keys(s.weg).every(k => W.STOFFE.some(q => q.id === k)) && s.tut.length > 40 && s.wechsel, s.id);
    assert.ok(
      s.vor.flat().every(k => W.stufe(k)),
      s.id
    );
  }
  assert.equal(W.stufe('kohle').weg.nitrat, undefined, 'carbon holds no nitrate');
  assert.equal(W.stufe('uv').weg.eisen, undefined);
});

test('frost: how deep, how soon, what a heating cable eats', () => {
  nahe(W.frosttiefe(200), 0.86, 0.05);
  assert.ok(W.frosttiefe(350) > 1.05 && W.frosttiefe(350) < 1.25, 'a hard winter goes below one metre');
  assert.equal(W.frosttiefe(0), 0);
  const nackt = W.einfrieren({ da: 25, di: 20.4, ta: -10 }),
    warm = W.einfrieren({ da: 25, di: 20.4, ta: -10, daemm: 30 });
  assert.ok(nackt.kalt > 0.3 && nackt.kalt < 2 && nackt.zu > 3.5 && nackt.zu < 8, JSON.stringify(nackt));
  assert.ok(warm.kalt > 2.5 * nackt.kalt && warm.zu < 72, 'insulation only buys time: ' + JSON.stringify(warm));
  assert.equal(W.einfrieren({ da: 25, di: 20, ta: 2 }).zu, Infinity);
  assert.deepEqual(W.heizkabel(10, 10, 90), { watt: 100, tag: 2.4, jahr: 216 });
});

test('hot water, rain, watering, people', () => {
  nahe(W.warm(35, 10, 40), 1.22, 0.02, 'a shower');
  nahe(W.holz(W.warm(100, 10, 60)), 2.6, 0.2, 'kilograms of wood for the bath stove');
  assert.equal(W.mischen(100, 60), 167);
  assert.equal(W.mischen(35, 30), 0);
  assert.equal(W.regen(40, 60), 1728);
  assert.equal(W.giessen(0, 20, 30), 0);
  assert.ok(W.giessen(6, 20, 70) > 1000 && W.giessen(6, 20, 200) === 0);
  nahe(W.regner(600, 6), 5.3, 0.1);
  const t = W.tropf(50);
  nahe(t.lh, 267, 1);
  assert.ok(t.bar > 0.02 && t.bar < 0.4, JSON.stringify(t));
  const b = W.bedarf('jahr', 2);
  assert.ok(b.summe > 100 && b.summe < 140 && b.trink === 20 && b.warm < b.summe, JSON.stringify(b));
  assert.ok(W.bedarf('tag', 1).summe < 12);
  assert.equal(W.bedarf('jahr', 2, ['dusche']).teile.dusche, undefined);
  assert.equal(W.kanister(23, 2), 8);
  assert.equal(W.schilf(3), 6);
});

import { VSPROD_WASSER, VSWRECHT } from '../../src/vs/vs_produkte_wasser.js';
test('products: a source, a price and a date for each, no hole in the data', () => {
  const L = Object.entries(VSPROD_WASSER.produkte);
  assert.ok(L.length >= 25);
  for (const [k, p] of L) {
    assert.ok((p.annahme && !p.url) || /^https:\/\//.test(p.url), k + ' source');
    assert.ok(
      p.eur > 5 &&
        /202[56]$/.test(p.datum) &&
        p.name.length > 8 &&
        p.her &&
        ['guenstig', 'solide', 'sehrgut'].includes(p.kl),
      k
    );
    assert.ok(!/undefined|NaN/.test(JSON.stringify(p)), k);
  }
  for (const r of Object.values(VSWRECHT)) assert.ok(r.text.length > 40 && r.quelle);
});

import { VSWFORM as FO } from '../../src/vs/vs_wasser_form.js';
// closed shapes: the volume by the divergence theorem is right and positive (every triangle faces out), the normals look the same way
const koerper = v => {
  const B = FO.dreiecke(v);
  let vol = 0,
    gut = 0;
  for (let i = 0; i < B.pos.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map(k => B.pos.slice(i + k, i + k + 3)),
      u = b.map((x, k) => x - a[k]),
      w = c.map((x, k) => x - a[k]),
      n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    vol += (a[0] * n[0] + a[1] * n[1] + a[2] * n[2]) / 6;
    const m = [0, 3, 6].reduce(
      (s, k) => s + n[0] * B.nor[i + k] + n[1] * B.nor[i + k + 1] + n[2] * B.nor[i + k + 2],
      0
    );
    if (m >= -1e-9) gut++;
  }
  assert.ok(B.pos.every(Number.isFinite) && B.uv.length * 3 === B.pos.length * 2);
  assert.equal(gut, B.pos.length / 9, v.art + ': normals look out');
  return vol;
};
test('shapes: closed, facing out, of the right size', () => {
  nahe(koerper({ art: 'kasten', f: 'blau', q: [1, 2, 0, 1, 0, 1], r: 0 }), 1, 1e-6);
  nahe(koerper({ art: 'kasten', f: 'blau', q: [1, 2, 0, 1, 0, 1], r: 0.02 }), 1, 0.01);
  for (const ax of ['x', 'y', 'z', [1, 1, 0.5]])
    nahe(
      koerper({
        art: 'dreh',
        f: 'guss',
        c: [3, 2, 1],
        p: [
          [0, 0],
          [0.5, 0],
          [0.5, 2],
          [0, 2],
        ],
        ax,
        seg: 60,
      }),
      Math.PI * 0.5,
      0.01
    );
  nahe(
    koerper({
      art: 'rohr',
      f: 'pe',
      p: [
        [0, 0, 0],
        [0, 0, 1],
        [1, 0, 1],
      ],
      r: 0.05,
      biege: 0.1,
      seg: 24,
      zu: true,
    }),
    2 * Math.PI * 0.0025,
    0.002
  );
  nahe(
    koerper({ art: 'ring', f: 'rot', c: [0, 0, 2], R: 0.5, r: 0.1, ax: 'y', seg: 60 }),
    2 * Math.PI ** 2 * 0.5 * 0.01,
    0.012
  );
  for (const n of ['v', 'h', 'l', 'r', 'o'])
    koerper({ art: 'bild', b: 'druck', c: [0, 0, 1], w: 0.1, h: 0.1, n, kipp: 0.3 });
  assert.ok(FO.KEYS.length <= 64, 'four rows of colours');
  const R = Object.values(FO.BILD);
  for (const a of R) {
    assert.ok(a[0] >= 0 && a[1] >= 128 && a[0] + a[2] <= FO.N && a[1] + a[3] <= FO.N);
    for (const b of R)
      if (a !== b)
        assert.ok(
          a[0] + a[2] <= b[0] || b[0] + b[2] <= a[0] || a[1] + a[3] <= b[1] || b[1] + b[3] <= a[1],
          a + ' over ' + b
        );
  }
});

import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { VSPROD } from '../../src/vs/vs_produkte.js';
import { VSKERN } from '../../src/vs/vs_kern.js';
import { VSWASSER } from '../../src/vs/vs_wasser.js';
const TYPEN = GBKAT.TYPEN.filter(T => T.vs && T.vs.gewerk === 'wasser');
// every choice of every device: products, ways of building, sizes
const FORMEN = TYPEN.flatMap(T => {
  let L = [{}];
  if (T.vs.produkte) L = T.vs.produkte.map(produkt => ({ produkt }));
  for (const w of T.wahl || []) L = L.flatMap(o => w.opt.map(q => ({ ...o, [w.k]: q.id })));
  if (T.lim.w[1] > T.lim.w[0] && !T.vs.ok)
    for (const i of [0, 1]) L.push({ w: T.lim.w[i], d: T.lim.d[i], h: T.lim.h[i] });
  return L.map(o => [T, o, T.id + ' ' + JSON.stringify(o)]);
});
test('devices: every choice builds, stands inside its place, carries prices and connections', () => {
  assert.ok(TYPEN.length >= 14 && FORMEN.length >= 40, FORMEN.length + ' forms');
  for (const [T, o, tag] of FORMEN) {
    const B = GBBAU.build(T.id, o),
      q = B.o;
    assert.ok(B.parts.length > 5 && (B.cols.length || T.id === 'vs-tropf'), tag); // nobody bumps into a drip pipe
    for (const p of B.parts) {
      assert.ok(p.ph > 0 && p.bt, tag + ' unnamed part ' + p.m);
      if (p.vsw) assert.ok(p.a.every(Number.isFinite) && p.a[5] <= 3.2, tag);
    }
    const tris = B.parts.reduce((s, p) => s + (p.vsw ? FO.dreiecke(p.vsw).pos.length / 9 : 12), 0);
    assert.ok(tris < 42000, tag + ' ' + tris + ' triangles');
    for (const r of GBLISTE.rows(B).fl) assert.ok(GBLISTE.preis(r, q)[0] > 0, tag + ': no price for ' + r.bez);
    assert.ok(GBLISTE.summe(B).alles > 20 && GBLISTE.summe(B).alles < 9000, tag + ' ' + GBLISTE.summe(B).alles);
    const an = T.vs.anschl(q);
    for (const a of an) assert.ok(VSKERN.NETZ[a.netz] && a.p.every(Number.isFinite) && typeof a.ein === 'boolean', tag);
    if (q.produkt) assert.ok(VSPROD.von(q.produkt), tag);
    assert.ok(
      T.text.length > 60 && !/undefined|NaN/.test(JSON.stringify(typeof T.vs.w === 'function' ? T.vs.w(q) : T.vs.w)),
      tag
    );
  }
});
test('work plans: every choice can be watched, by the laws of the plan', () => {
  const schlecht = [];
  for (const [T, o, tag] of FORMEN) {
    const B = GBBAU.build(T.id, o),
      W = GBWERK.planVon(B);
    assert.ok(W.schritte.length >= 4, tag);
    for (const s of GBWERK.pruefe(B, W)) schlecht.push(tag + ': ' + s);
  }
  assert.deepEqual(schlecht.slice(0, 25), []);
});

import { VSWTEXT } from '../../src/vs/vs_wasser_text.js';
test('words: every choice of every device says something true and readable', () => {
  for (const [T, o0, tag] of FORMEN) {
    const o = GBKAT.opts(T.id, o0),
      w = typeof T.vs.w === 'function' ? T.vs.w(o) : T.vs.w,
      F = VSWTEXT.fakten(T.id, o, w);
    assert.ok(F.zeilen.length + F.satz.length + (F.kette ? F.kette.length : 0) > 0 || T.id === 'vs-spuele', tag);
    for (const t of [...F.zeilen.flat(), ...F.satz])
      assert.ok(
        typeof t === 'string' && t.length > 2 && !/undefined|NaN|Infinity|\d\.(?!\d{3}(?!\d))\d|–/.test(t),
        tag + ': ' + t
      );
  }
  const f = (stufen, labor) => VSWTEXT.fakten('vs-filter', {}, { stufen }, labor),
    lv = (F, n) => F.tafel.find(q => q.name === n).lv;
  const L = T => T.split(' ');
  assert.equal(lv(f(L('sieb fein kohle uf uv')), 'Nitrat'), 2, 'only osmosis takes nitrate');
  assert.equal(lv(f(L('sieb eisen fein kohle osmose uv')), 'Nitrat'), 0);
  assert.equal(lv(f(L('sieb fein kohle uf uv')), 'Bakterien'), 0);
  assert.ok(
    f(L('sieb fein kohle uf uv')).hinweise.some(h => /Labor/.test(h.text)),
    'the laboratory first'
  );
  assert.ok(f(L('sieb fein kohle uf uv'), { nitrat: 80 }).hinweise.some(h => /Nitrat/.test(h.text)));
  assert.ok(
    f(L('sieb fein kohle uf uv'), {
      nitrat: 12,
      eisen: 0.1,
      bakterien: 4,
      ph: 7,
      uran: 1,
      arsen: 1,
      blei: 0,
    }).satz.some(t => /Grenzwerte/.test(t))
  );
  const halb = f(L('sieb fein kohle uf uv'), { ph: 7 });
  assert.ok(
    !halb.satz.length && halb.hinweise.some(h => /Noch kein Trinkwasser.*Nitrat.*Blei/.test(h.text)),
    'half a laboratory sheet never says yes'
  );
  const u = f(L('sieb fein kohle uf uv'), { uran: 22, nitrat: 5 });
  assert.ok(u.hinweise.some(h => /Uran: 22/.test(h.text)) && !u.satz.length, 'uranium is no drinking water');
  assert.ok(!f(L('sieb eisen fein kohle osmose uv'), { uran: 22 }).hinweise.some(h => /Uran/.test(h.text)));
  assert.deepEqual(VSWTEXT.laborOk({ eisen: 1.2, nitrat: 'x', ph: 99, boese: 1 }), { eisen: 1.2 });
  assert.equal(VSWTEXT.laborOk(null), null);
});

import { VSWBUDGET } from '../../src/vs/vs_wasser_budget.js';
const NU = [
  { wie: 'tag', leute: 2 },
  { wie: 'wochenende', leute: 2 },
  { wie: 'sommer', leute: 3 },
  { wie: 'jahr', leute: 6 },
];
test('budget: a ladder without a gap, more money never buys less, the range and the hours', () => {
  for (const nu of NU) {
    const L = VSWBUDGET.leiter(nu),
      St = VSWBUDGET.stufen(nu);
    assert.ok(nu.wie !== 'tag' || !L.some(s => s.fach === 'dusche'), 'a day visitor buys no shower');
    // every rung costs something, the levels rise
    for (let i = 1; i < L.length; i++)
      assert.ok(VSWBUDGET.stand(i, nu).neu > VSWBUDGET.stand(i - 1, nu).neu, nu.wie + ' ' + L[i].id);
    for (let g = 1; g < 4; g++) assert.ok(St[g].i > St[g - 1].i && St[g].std > St[g - 1].std, nu.wie + ' level ' + g);
    assert.ok(St[0].neu > 300 && St[0].neu < 900, 'the simple way is cheap: ' + St[0].neu);
    let vor = -1;
    for (let e = 0; e < St[3].neu + 200; e += 170) {
      const F = VSWBUDGET.fuer(e, nu);
      assert.ok(F.neu <= e && F.i >= vor && F.von <= F.neu && F.bis >= F.neu, nu.wie + ' ' + e);
      if (F.naechste)
        assert.ok(
          F.naechste.eur > e && F.naechste.plus > 0 && F.naechste.was.length > 5 && /[.!]$/.test(F.naechste.nutzen)
        );
      vor = F.i;
    }
    assert.equal(VSWBUDGET.fuer(1e6, nu).naechste, null);
    // water runs off somewhere before a sink or a shower on the mains is bought, the laboratory comes before the filter
    const wo = id => L.findIndex(s => s.id === id);
    if (nu.wie !== 'tag')
      assert.ok(wo('labor') < wo('filter') && wo('schilf') < wo('spuele') && wo('schilf') < wo('saeule'));
  }
});
test('budget: what if – the cases are worked out, not claimed', () => {
  const nu = NU[1],
    [einfach, solide, hoch, besonders] = VSWBUDGET.stufen(nu),
    fall = (S, id) => VSWBUDGET.wenn(S, nu).find(w => w.id === id);
  for (const S of [einfach, solide, hoch, besonders])
    for (const w of VSWBUDGET.wenn(S, nu)) {
      assert.ok(
        [w.trink, w.rest, w.warm].every(v => v >= 0 && v <= 1) && w.text.length > 10 && !/undefined|NaN/.test(w.text),
        w.id
      );
      assert.ok(w.lv > 0 || (w.trink > 0.9 && w.rest > 0.9), S.id + ' ' + w.id + ' good without water?');
    }
  // canisters need no power and no pump; the filter does; a pump with its own modules runs on
  assert.ok(
    fall(einfach, 'strom').trink > 0.95 && fall(solide, 'strom').trink < 0.05 && fall(hoch, 'strom').trink > 0.95
  );
  // four guests empty two canisters
  assert.ok(fall(einfach, 'gaeste').trink < 0.9 && /Kanister/.test(fall(einfach, 'gaeste').text));
  // the store in the house carries some days, the large tank the week
  assert.ok(fall(hoch, 'pumpe').durst >= 3 && fall(besonders, 'pumpe').trink > 0.95);
  // frost: only the pump deep in the well still gives water, a boiler in the open none
  assert.ok(fall(solide, 'frost').rest < 0.1 && fall(hoch, 'frost').rest > 0.95 && fall(hoch, 'frost').warm < 0.05);
  assert.ok(/UV/.test(fall(besonders, 'strom').text), 'the lamp needs power');
  assert.ok(!VSWBUDGET.wenn(einfach, NU[0]).some(w => w.id === 'frost'));
});
test('budget: what stands already is not bought twice, a better thing takes the place of the simple one', () => {
  const nu = NU[1],
    site = {
      buildings: [],
      boundary: [
        [-30, -30],
        [30, -30],
        [30, 30],
        [-30, 30],
      ],
    },
    netz = items => VSKERN.netz(items, site, {}),
    [einfach, solide] = VSWBUDGET.stufen(nu);
  const items = [
    { id: 1, typ: 'vs-kanister', x: 0, y: 0, az: 0, o: {} },
    { id: 2, typ: 'vs-dusche', x: 5, y: 0, az: 0, o: { bauart: 'sack' } },
    { id: 3, typ: 'vs-toilette', x: 9, y: 0, az: 0, o: {} },
  ];
  const S = VSWBUDGET.stand(einfach.i, nu, netz(items));
  assert.ok(S.dinge.filter(d => d.da).length === 3, 'canisters, bag and a toilet better than asked for');
  assert.ok(S.neu < einfach.neu && S.eur === einfach.eur);
  const P = VSWBUDGET.plan(VSWBUDGET.stand(solide.i, nu, netz(items)), netz(items));
  assert.deepEqual(P.weg, [2], 'the bag goes for the column');
  assert.ok(
    P.dinge.some(d => d.typ === 'vs-filter' && d.o.stufen === 'klein') && !P.dinge.some(d => d.typ === 'vs-toilette')
  );
  assert.ok(P.linien.some(l => l.netz === 'ab'));
  for (const d of P.dinge)
    assert.ok(GBKAT.typ(d.typ) && ['haus', 'waschhaus', 'garten', 'brunnen', 'traufe'].includes(d.wo), d.typ);
});
test('canisters: full when somebody comes, gone when they are drunk', () => {
  const K = new Map([['k', { id: 'k', gewerk: 'wasser', art: 'kanister', w: { l: 40 }, p: [0, 0] }]]),
    Z = VSWASSER.start({ knoten: K, haus: [], kanten: [] }),
    e = { id: 'trinken', netz: 'trink', l: 1 },
    std = (d, da, l) =>
      VSWASSER.rechne(
        Z,
        { T: 20, G: 0, regen: 0 },
        { lasten: l ? [{ ort: 'x', e, l }] : [], d, m: 6, h: 12, da, stromDa: false, monat: { Tmin: 9 } }
      ).trinkDa;
  assert.equal(std(0, 0, 5), 0, 'nobody has brought any');
  assert.equal(std(1, 2, 30), 30);
  assert.equal(std(2, 2, 30), 10);
  assert.equal(std(3, 2, 30), 0);
  assert.equal(std(4, 2, 30), 30, 'fetched anew on the third day');
});
