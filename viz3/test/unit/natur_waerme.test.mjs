// natur waerme: heat loss, insulation, warming up, wood, stoves in their building (vs/vs_waerme*.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { VSWHAUS as H } from '../../src/vs/vs_waerme_haus.js';
import { VSWHOLZ as W } from '../../src/vs/vs_waerme_holz.js';
import { VSWAERME as V } from '../../src/vs/vs_waerme.js';
import { VSWORT } from '../../src/vs/vs_waerme_ort.js';
import { VSWART } from '../../src/vs/vs_waerme_arten.js';
import { VSKERN } from '../../src/vs/vs_kern.js';
import { VSPROD } from '../../src/vs/vs_produkte.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GGSCHREIN as SR } from '../../src/gg/gg_schau_rein.js';

const R = (x0, x1, y0, y1) => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ],
  ORT = {
    boundary: R(-40, 40, -40, 40),
    buildings: [
      { key: 'bungalow', name: 'Bungalow', h: 3.3, foot: R(-20, -15, 5, 10) },
      { key: 'holzhaus', name: 'Holzhaus', h: 2.8, foot: R(5, 8, -12, -8.4) },
    ],
    paths: [],
    trees: [],
  },
  haus = (typ, o = {}, w) => H.vonO(GBKAT.typ(typ), GBKAT.opts(typ, o), w),
  GUT = { stoff: 'holzfaser', cm: 16, glas: 'zwei' };

test('Wand: U-Werte in der bekannten Größe, dicker dämmt besser', () => {
  // a boarded wall about 3, with 10 cm of wood fibre between studs about 0.35 W/(m² K)
  assert.ok(H.uGefach(H.warmOk(), 0.02, 0) > 2.7 && H.uGefach(H.warmOk(), 0.02, 0) < 3.4);
  const u = [6, 10, 16, 20].map(cm => H.uGefach(H.warmOk({ stoff: 'holzfaser', cm })));
  for (let i = 1; i < 4; i++) assert.ok(u[i] < u[i - 1]);
  assert.ok(u[1] > 0.25 && u[1] < 0.42, String(u[1]));
  // U of a layer after ISO 6946 by hand: 1 / (0.13 + 0.1/0.04 + 0.04)
  assert.ok(Math.abs(H.uVon([['x', 0.1, 0.04]]) - 1 / 2.67) < 1e-9);
});

test('Gebäude: Flächen und Verlust passen zur Größe; Dämmung halbiert mindestens', () => {
  for (const T of GBKAT.TYPEN.filter(T => T.kind === 'haus')) {
    const o = GBKAT.opts(T.id, {}),
      S = H.vonO(T, o),
      v = H.verlust(S);
    assert.ok(S.V > 2 && S.V < 160, T.id + ' V ' + S.V);
    assert.ok(
      v.teile.every(t => t.w >= 0 && Number.isFinite(t.w)),
      T.id
    );
    assert.ok(Math.abs(v.teile.reduce((s, t) => s + t.anteil, 0) - 1) < 1e-9);
    assert.ok(H.last(S) > 0.5 && H.last(S) < 16, T.id + ' ' + H.last(S));
    const g = H.vonO(T, o, GUT);
    if (o.innen !== 'sauna' && !T.ganz) assert.ok(H.verlust(g).h < v.h * 0.55, T.id); // (ganz: a yurt takes no boards of insulation)
  }
  assert.ok(H.verlust(haus('laube', { w: 4, d: 3 })).h > H.verlust(haus('laube', { w: 2.4, d: 2 })).h);
  for (const k of H.HEUTE) {
    const S = H.heute(k);
    assert.ok(H.verlust(H.heute(k, GUT)).h < H.verlust(S).h * 0.4, k);
  }
  assert.equal(H.heute('carport'), null);
  assert.equal(H.vonO(GBKAT.typ('pergola'), GBKAT.opts('pergola', {})), null);
});

test('Aufheizen: gedämmt schneller, ein größerer Ofen schneller, der Speicherofen hält länger', () => {
  const S = haus('laube'),
    D = haus('laube', {}, GUT),
    st = { kw: 5, kg: 83 };
  const a = H.aufheizen(S, st),
    b = H.aufheizen(D, st),
    c = H.aufheizen(D, { kw: 3.9, kg: 75 });
  assert.ok(a.min && b.min && b.min < a.min && b.min < c.min, [a.min, b.min, c.min].join());
  assert.ok(b.min > 15 && b.min < 90);
  for (let i = 1; i < 10; i++) assert.ok(b.P[i][1] >= b.P[i - 1][1] - 1e-6);
  assert.ok(Math.max(...a.P.map(p => p[3])) < 260, 'der Ofen glüht nicht');
  // eight hours without fire
  assert.ok(H.auskuehlen(D, 20, -2, 8) > H.auskuehlen(S, 20, -2, 8) + 5);
  assert.equal(H.aufheizen(haus('orangerie'), { kw: 3, kg: 60 }).min, null);
});

test('Taupunkt: 20 °C und 50 % geben 9,3 °C; innen dichter als außen bleibt trocken', () => {
  assert.ok(Math.abs(H.tauVon(H.psat(20) * 0.5) - 9.27) < 0.1);
  assert.equal(H.taupunkt(GUT).nass, false);
  assert.equal(H.taupunkt(GUT, { bremse: false, aussen: 'pappe' }).nass, true);
});

test('Holz: Werte des LfL-Merkblatts, ein Sommer zum Trocknen, rund zwei Jahre', () => {
  // leaflet 12: spruce 1333, pine 1516, beech 1885, oak 1929 kWh per Raummeter at 20 % water
  for (const [a, w] of [
    ['fichte', 1333],
    ['kiefer', 1516],
    ['buche', 1885],
    ['eiche', 1929],
  ])
    assert.ok(Math.abs(W.kwhRm(a, 0.2) - w) < 0.015 * w, a + ' ' + W.kwhRm(a, 0.2));
  const f = W.trocken({ art: 'fichte' });
  assert.ok(f.fertig > 5 && f.fertig < 12);
  assert.ok(W.trocken({ art: 'fichte', spalt: false }).fertig > 14);
  const m = W.menge(1000, { eta: 0.8 });
  assert.ok(m.rm > 0.8 && m.rm < 1.1 && m.fm < m.rm && m.srm > m.rm);
  assert.ok(W.arbeit(2, { spalter: true }).h < W.arbeit(2).h);
  assert.ok(W.wald().rm > 4 && W.wald().rm < 15);
  assert.ok(W.hausen(2.6, 2) > W.hausen(1.8, 2));
});

test('Geräte: jedes baut, kostet etwas, nennt seine Quelle, hat einen sauberen Bauplan', () => {
  const G = GBKAT.TYPEN.filter(T => T.vs && T.vs.gewerk === 'waerme');
  assert.ok(G.length >= 10);
  for (const T of G)
    for (const p of T.vs.produkte || [null]) {
      const B = GBBAU.build(T.id, p ? { produkt: p } : {});
      assert.ok(B.parts.length > 9, T.id);
      if (p) {
        assert.equal(B.o.produkt, p);
        assert.ok(/^https:/.test(VSPROD.von(p).url) && VSPROD.von(p).eur > 0, p);
      }
      assert.ok(GBLISTE.summe(B).alles > 0, T.id);
      for (const r of B.list) assert.ok(VSPROD.preis(r.bez) > 0, T.id + ': ' + r.bez);
      const P = GBWERK.planVon(B);
      assert.deepEqual(GBWERK.pruefe(B, P), [], T.id + ' ' + p);
      // … and in a house: on its floor, through its roof – no step leaves anything hanging in the air
      if (!T.vs.zahl || !T.vs.zahl.zb) continue;
      for (const im of [
        { zb: 0.25, zd: 2.9, zk: 3.9 },
        { zb: 0.35, zd: 2.75, zk: 3.6 },
        { zb: 0.82, zd: 3.3, zk: 3.8 },
        { zb: 0.25, zd: 2.69, zk: 3.69, zx: 0, zy: 0.36, zi: 2.51 },
        { zb: 0.25, zd: 2.61, zk: 3.26, zx: -0.14, zy: 0.1, zi: 2.27, zf: 1 },
      ]) {
        const D = GBBAU.build(T.id, Object.assign(p ? { produkt: p } : {}, im));
        assert.deepEqual(GBWERK.pruefe(D, GBWERK.planVon(D)), [], T.id + ' ' + p + ' ' + JSON.stringify(im));
      }
    }
});

test('Der Ofen richtet sich nach dem Gebäude: Boden, Dach, Mündung 40 cm über dem First', () => {
  const L = [
    { id: 1, typ: 'laube', x: 0, y: 20, az: 90, o: {} },
    { id: 2, typ: 'vs-ofen', x: 0.4, y: 20.2, az: 90, o: {} },
    { id: 3, typ: 'vs-ofen', x: -18, y: 8, az: 0, o: {} },
    { id: 4, typ: 'vs-ofen', x: 30, y: 0, az: 0, o: { zk: 3 } },
    { id: 5, typ: 'vs-daemmung', x: 6.5, y: -10, az: 0, o: {} },
  ];
  assert.equal(VSWORT.passe(L, ORT), true);
  assert.equal(VSWORT.passe(L, ORT), false, 'zweimal ist nichts mehr zu tun');
  const first = GBBAU.build('laube', {}).facts.first;
  assert.ok(Math.abs(L[1].o.zb - 0.25) < 0.01);
  assert.ok(L[1].o.zk > first + 0.3 && L[1].o.zk < first + 0.55, `${L[1].o.zk} über ${first}`);
  assert.ok(L[1].o.zd < L[1].o.zk && L[1].o.zd > 2);
  assert.ok(L[2].o.zk > 3.6 && L[2].o.zb === 0.14);
  assert.equal(L[3].o.zk, undefined, 'im Freien kein Schornstein');
  assert.ok(L[4].o.aw > 15 && L[4].o.ag > 2);
  // the chimney ends there, nothing of the stove hangs under the floor
  const B = GBBAU.build('vs-ofen', L[1].o);
  assert.ok(Math.abs(B.facts.first - L[1].o.zk) < 0.35);
  assert.ok(B.parts.every(p => p.t !== 'box' || p.a[4] >= L[1].o.zb - 1e-6));
  // … and nobody complains that it stands in a house
  const W2 = GBREGELN.check(
    L.map(it => Object.assign({ B: GBBAU.build(it.typ, it.o) }, it)),
    ORT,
    { inPoly: () => true, edgeDist: () => 9, plants: [] }
  );
  assert.ok(!W2.some(w => /^ueber-/.test(w.k)), JSON.stringify(W2.filter(w => /^ueber-/.test(w.k))));
});

test('Jahr: Dämmung spart Holz, ohne Ofen fehlt Wärme, ein Kessel braucht einen Puffer', () => {
  const L = [
      { id: 1, typ: 'laube', x: 0, y: 20, az: 90, o: {} },
      { id: 2, typ: 'vs-ofen', x: 0, y: 20, az: 90, o: {} },
    ],
    N = VSKERN.netz(L, ORT),
    ND = VSKERN.netz(L.concat({ id: 3, typ: 'vs-daemmung', x: 0.8, y: 20, az: 90, o: {} }), ORT),
    nu = { wie: 'jahr', leute: 2 };
  const a = V.hausjahr(V.haus(N, 1), V.quellen(N, 1), nu),
    b = V.hausjahr(V.haus(ND, 1), V.quellen(ND, 1), nu);
  assert.ok(b.kwh < a.kwh * 0.35, `${b.kwh} von ${a.kwh}`);
  assert.ok(b.rm < 1.5 && a.rm > 3 && a.rm < 9);
  assert.ok(b.deckung > 0.97);
  const kalt = VSKERN.jahr(VSKERN.netz([], ORT, { heute: { ofen: false } }), nu);
  assert.equal(kalt.antwort.waerme.lv, 'fehlt');
  const K = VSKERN.pruefe(VSKERN.netz([{ id: 9, typ: 'vs-kessel', x: 6.5, y: -10, az: 0, o: {} }], ORT));
  assert.ok(K.some(w => w.lv === 2 && /Pufferspeicher fehlt/.test(w.text)));
  // too near to the wall
  const E = VSKERN.pruefe(VSKERN.netz([{ id: 9, typ: 'vs-ofen', x: 5.4, y: -10, az: 90, o: {} }], ORT));
  assert.ok(
    E.some(w => /Holzwand|Wand/.test(w.text)),
    JSON.stringify(E.map(w => w.text))
  );
});

test('Ein gedämmtes Haus ist innen verschalt: jede Bauart, die Öffnungen bleiben frei', () => {
  for (const T of GBKAT.TYPEN.filter(T => T.kind === 'haus'))
    for (const o of [{}, { dach: 'sattel', first: 'traufe' }, { dach: 'flach' }, { dach: 'pult', veranda: 1.5 }]) {
      const A = GBBAU.build(T.id, o),
        B = GBBAU.build(T.id, Object.assign({ innenhaut: true }, o)),
        L = B.parts.filter(p => p.bt === 'Innenschalung');
      if (B.o.wand === 'glas' || B.o.innen === 'sauna' || T.ganz) {
        assert.equal(B.parts.length, A.parts.length, T.id);
        continue;
      }
      assert.ok(L.length > 5, T.id + ' ' + L.length);
      const hw = B.o.w / 2,
        hd = B.o.d / 2;
      for (const p of L) {
        const z = p.t === 'box' ? p.a : [p.a0, p.a1, ...p.poly.flat()];
        assert.ok(z.every(Number.isFinite), T.id);
        if (p.t === 'box')
          assert.ok(p.a[0] >= -hw && p.a[1] <= hw && p.a[2] >= -hd && p.a[3] <= hd && p.a[5] > p.a[4], T.id);
        else
          assert.ok(
            p.poly.every(q => q[1] < A.facts.first),
            T.id + ' unter dem Dach'
          );
      }
      // the door stays open
      const [d0, d1] = B.foot.door,
        m = (d0 + d1) / 2;
      assert.ok(
        !L.some(p => p.t === 'box' && p.a[3] > hd - 0.12 && p.a[0] < m && p.a[1] > m && p.a[4] < 1.2 && p.a[5] > 0.5),
        T.id + ' Tür zu'
      );
    }
});

test('watching a stove go into a house: people walk on its floor and round its furniture, nothing is stored in there', () => {
  const W0 = GBWERK.planVon(GBBAU.build('vs-ofen', { zb: 0.25 })),
    // the house: 4 × 3 m with 0.6 m round it, a table in one corner
    innen = (x, y) => {
      const t = Math.min(2 - Math.abs(x), 1.5 - Math.abs(y));
      return t < -0.6 ? null : x > 1 && y > 0.6 ? -1 : t > 0 ? 0.25 : 0;
    },
    zu = (x, y) => innen(x, y) === null, // for the material the whole house is closed
    P = SR.drinnen(SR.plane(W0, { frei: zu }), innen),
    F = SR.feld(P, 0);
  assert.ok(Math.abs(SR.hoeheWeich(F, -1, -0.8) - 0.25) < 1e-6);
  assert.equal(SR.hoehe(F, 0, -2.8), 0);
  assert.ok(SR.freiBei(F, -1, -0.8) && SR.freiBei(F, -2.2, 0) && !SR.freiBei(F, 1.4, 1));
  for (const s of P.stapel) {
    const [x, y] = s.stell0(0, 0);
    assert.ok(Number.isFinite(x) && innen(x, y) === null, JSON.stringify([s.art, x, y]));
  }
  // without a house nothing changes
  assert.equal(SR.plane(W0, { frei: zu }).G.innen, undefined);
});

// the library's houses with a build-up of their own (feat/natur-haeuser): type and options as their catalogue entries have them
const GANZ = {
  schaeferwagen: { w: 2.3, d: 4.8, h: 1.95, fenster: 'eins', tuer: 'einfach', innen: 'wagen' },
  jurte: { w: 5, d: 5, h: 1.8, neig: 30, fenster: 'keine', tuer: 'einfach', innen: 'jurte' },
  rundhaus: { w: 5.2, d: 5.2, h: 2.15, neig: 22, mauer: 'scheit', innen: 'rund' },
  teehaus: { w: 3.6, d: 2.9, h: 2.15, neig: 32, wand2: 'papier', innen: 'tee' },
  baumhaus: { w: 2.7, d: 2.5, h: 1.95, neig: 38, stelz: 'mittel', innen: 'baum' },
  'fass-sauna': { w: 2.2, d: 2.4, h: 1.9, innen: 'fass' },
};
const ganz = (id, x) => [{ id, name: id, kind: 'haus', ganz: true }, Object.assign({}, GANZ[id], x)];

test('wagon, yurt, round house, tea house, tree house, barrel: each loses heat as it is built, and says what helps', () => {
  assert.deepEqual(VSWART.KENNT.slice().sort(), Object.keys(GANZ).sort());
  const kw = id => H.last(H.vonO(...ganz(id)));
  // the wagon has insulation and is small, a yurt of 5 m with one layer of felt wants 4 … 5 kW at −15 °C, paper keeps nothing
  assert.ok(kw('schaeferwagen') > 0.8 && kw('schaeferwagen') < 1.7, kw('schaeferwagen'));
  assert.ok(kw('jurte') > 3.5 && kw('jurte') < 5.5, kw('jurte'));
  assert.ok(kw('rundhaus') > 2.5 && kw('rundhaus') < 4.5, kw('rundhaus'));
  assert.ok(kw('teehaus') > 4.5, kw('teehaus'));
  for (const id of Object.keys(GANZ)) {
    const S = H.vonO(...ganz(id)),
      v = H.verlust(S);
    assert.ok(Number.isFinite(v.h) && v.h > 15 && v.h < 220, id + ' ' + v.h);
    assert.ok(Math.abs(v.teile.reduce((s, t) => s + t.anteil, 0) - 1) < 1e-9, id);
    assert.ok(S.annahme.length && S.V > 5 && S.grund > 3 && S.cwirk > 50, id);
    // what is said to help does help
    for (const e of S.hilft) if (e.S) assert.ok(H.verlust(e.S).h < v.h * 0.99, id + ': ' + e.text);
    // a board of insulation changes nothing in them, and no lining is put in
    assert.equal(H.verlust(H.vonO(...ganz(id), { stoff: 'holzfaser', cm: 16 })).h, v.h);
    // larger is more
    const g = ganz(id);
    assert.ok(H.verlust(H.vonO(g[0], Object.assign({}, g[1], { w: g[1].w * 1.15, d: g[1].d * 1.15 }))).h > v.h, id);
  }
  // a second layer of felt: a fifth to a third less
  const J = H.vonO(...ganz('jurte')),
    zwei = 1 - H.verlust(J.hilft[0].S).h / H.verlust(J).h;
  assert.ok(zwei > 0.18 && zwei < 0.35, zwei);
  // their own stoves: there with the furniture, gone with it; none where a fire does not belong
  assert.deepEqual(
    Object.keys(GANZ).filter(id => H.vonO(...ganz(id)).ofen),
    ['schaeferwagen', 'jurte', 'rundhaus', 'fass-sauna']
  );
  assert.equal(H.vonO(...ganz('jurte', { innen: 'leer' })).ofen, null);
  assert.ok(H.vonO(...ganz('teehaus')).sommer && H.vonO(...ganz('baumhaus')).sommer);
  // the yurt is warm in two hours on a January morning, clay takes longer than the first evening
  const auf = id => H.aufheizen(H.vonO(...ganz(id)), H.vonO(...ganz(id)).ofen, { ta: -3, t0: 0, dauer: 180 });
  assert.ok(auf('jurte').min > 60 && auf('jurte').min < 150, auf('jurte').min);
  assert.equal(auf('rundhaus').min, null);
  // a house nobody told us about: its box
  assert.match(H.vonO({ id: 'xy', name: 'X', kind: 'haus', ganz: true }, { w: 4, d: 3, h: 2.2 }).annahme[0], /Umriss/);
});

test('a stove set into a round or arched house finds floor, roof and the mouth of its chimney', () => {
  for (const id of Object.keys(GANZ)) {
    const [T, o] = ganz(id),
      M = VSWART.mass(T, o),
      mitte = VSWORT.geplant(T, o, 0, 0),
      rand = VSWORT.geplant(T, o, M.quer ? 0 : o.w / 2 - 0.3, M.quer ? o.d / 2 - 0.3 : 0);
    assert.ok(M.zb > 0.2 && M.traufe > M.zb + 0.8 && M.first > M.traufe, id + JSON.stringify(M));
    assert.ok(Math.abs(mitte.zd - M.first) < 1e-6 && rand.zd < mitte.zd && rand.zd > M.traufe - 1e-6, id);
    // 40 cm over the ridge, over a roof of cloth 80 cm (Thüringer Feuerungsverordnung § 9 (1))
    assert.ok(Math.abs(mitte.zk - M.first - (id === 'jurte' ? 0.8 : 0.4)) < 1e-6 && rand.zk === mitte.zk, id);
  }
});

test('what a bigger budget builds in counts: 6 cm in walls and roof, the floor stays cold', () => {
  const T = GBKAT.typ('blockhaus'),
    o = GBKAT.opts('blockhaus', { w: 4.6, d: 3.4 }),
    S0 = H.vonO(T, o),
    S6 = H.vonO(T, Object.assign({}, o, { qDaemm: 'faser' })),
    S16 = H.vonO(T, Object.assign({}, o, { qDaemm: 'faser' }), { stoff: 'holzfaser', cm: 16 }),
    u = (S, k) => S.teile.find(t => t.k === k).U;
  assert.ok(S6.schon && !S0.schon && !S16.schon);
  assert.ok(u(S6, 'wand') > 0.45 && u(S6, 'wand') < 0.7 && u(S6, 'dach') < 0.7);
  assert.equal(u(S6, 'boden'), u(S0, 'boden'));
  const [a, b, c] = [S0, S6, S16].map(S => H.verlust(S).h);
  assert.ok(c < b && b < a * 0.62, [a, b, c].join(' '));
  // boards for the looks keep a little, too
  assert.ok(u(H.vonO(T, Object.assign({}, o, { iw: 'weiss' })), 'wand') < u(S0, 'wand'));
});

test('a stove in a building gets its air from outside: a pipe of 15 cm in the floor, a step of its own, in the list', () => {
  for (const id of ['vs-ofen', 'vs-herd', 'vs-badeofen', 'vs-wasserofen', 'vs-ofenbank']) {
    const drin = GBBAU.build(id, { zb: 0.25, zd: 2.9, zk: 3.9 }),
      draus = GBBAU.build(id, {}),
      z = drin.parts.filter(p => p.bt === 'Zuluft');
    // 150 cm² into the open (Thüringer Feuerungsverordnung § 3 (2)), flush with the boards, down to the air under them
    assert.ok(z.length >= 6 && Math.PI * 7.5 ** 2 > 150, id);
    assert.ok(Math.max(...z.map(p => (p.t === 'box' ? p.a[5] : p.c[2] + p.len / 2))) < 0.25 + 0.02, id);
    assert.ok(
      z.some(p => p.m === 'zink' && p.c[2] - p.len / 2 < 0.05 && p.r >= 0.075),
      id
    );
    assert.ok(
      drin.list.some(r => /^Zuluftrohr DN 150/.test(r.bez)),
      id
    );
    const titel = B => GBWERK.planVon(B).schritte.map(q => q.titel);
    assert.ok(titel(drin).includes('Frische Luft holen'), id);
    assert.ok(!titel(draus).includes('Frische Luft holen') && !draus.parts.some(p => p.bt === 'Zuluft'), id);
    // beside the stove, not under it
    const x = z[0].c[0];
    assert.ok(x < -drin.o.w / 2 - 0.05, id + ' ' + x);
  }
});

test('the chimney meets the roof as it is built: the flashing lies on the covering, the plate under the ceiling, no rafter is cut', () => {
  const C = new Map(),
    built = it => {
      const k = it.typ + JSON.stringify(it.o);
      if (!C.has(k)) C.set(k, GBBAU.build(it.typ, it.o));
      return C.get(k);
    },
    welt = (it, x, y) => GBFORM.welt(it, [[x, y]])[0];
  let ruecken = 0;
  for (const [typ, o] of [
    ['blockhaus', { w: 4.6, d: 3.4 }],
    ['blockhaus', { innenhaut: true }],
    ['laube', { first: 'traufe', neig: 35 }],
    ['laube-veranda', {}],
    ['pulthaus', {}],
    ['kubus', {}],
    ['anbau-raum', {}],
    ['sauna-veranda', {}],
  ])
    for (const [fx, fy, az] of [
      [-0.7, 0.1, 120],
      [0.62, -0.35, 300],
      [0.2, -0.6, 30],
      [-0.35, 0.2, 75],
    ]) {
      const h = { id: 1, typ, x: 12, y: 7, az: 30, o },
        O = GBKAT.opts(typ, o),
        [x, y] = welt(h, (fx * O.w) / 2, (fy * O.d) / 2),
        s = { id: 2, typ: 'vs-ofen', x, y, az, o: {} },
        wo = `${typ} ${JSON.stringify(o)} ${fx}|${fy}`;
      const d = VSWORT.ruecken(s, [h, s], null, built);
      if (d) {
        ruecken++;
        assert.ok(Math.hypot(...d) < 0.45, wo + ' ' + d);
        [s.x, s.y] = [s.x + d[0], s.y + d[1]];
      }
      assert.equal(VSWORT.ruecken(s, [h, s], null, built), null, wo);
      VSWORT.passe([h, s], null, built);
      const B = built(h),
        [px, py] = VSWORT.rohrVon(s, GBKAT.typ('vs-ofen')),
        ueber = (dx, dy) => VSWORT.schichten(B, ...GBFORM.eigen(h, [welt(s, px + dx, py + dy)])[0]),
        q = s.o;
      assert.ok(q.zk >= q.zd + 0.4 - 1e-6 && q.zi < q.zd && q.zi > 2, wo + JSON.stringify(q));
      const mitte = ueber(0, 0);
      assert.ok(Math.abs(mitte.aussen - q.zd) < 0.006 && Math.abs(mitte.innen - q.zi) < 0.006, wo);
      // … a hand's breadth beside the pipe too
      for (const [dx, dy] of [
        [0.11, 0],
        [-0.11, 0.05],
        [0, -0.12],
      ]) {
        const S = ueber(dx, dy);
        assert.ok(Math.abs(S.aussen - (q.zd + q.zx * dx + q.zy * dy)) < 0.015, `${wo}: covering`);
        if (Math.abs(S.innen - mitte.innen) > 0.2) continue; // (over the wall of a sauna's cabin the ceiling jumps)
        const k = q.zf ? 0 : 1;
        assert.ok(Math.abs(S.innen - (q.zi + k * (q.zx * dx + q.zy * dy))) < 0.015, `${wo}: ceiling`);
      }
      // nothing of the flashing comes through the ceiling, no plate hangs in the room
      const P = GBBAU.build('vs-ofen', q).parts,
        blech = P.filter(p => p.bt === 'Dachdurchführung' || p.bt === 'Deckenblende');
      assert.ok(blech.length >= 5, wo);
      for (const p of blech) {
        const E = p.t === 'stab' ? [p.von, p.bis] : [[p.c[0], p.c[1], p.c[2] - p.len / 2]];
        for (const e of E) {
          const S = ueber(e[0] - px, e[1] - py),
            rand = p.t === 'stab' ? 0 : Math.max(p.r, p.r2 || 0) * Math.hypot(q.zx, q.zy);
          if (!S || Math.abs(S.innen - mitte.innen) > 0.2) continue;
          if (p.bt === 'Deckenblende') assert.ok(S.innen - e[2] < 0.03 && S.innen - e[2] > -0.005, `${wo}: ${e[2]} under ${S.innen}`);
          else assert.ok(e[2] - rand > S.innen, `${wo}: the flashing at ${e[2]} (ceiling ${S.innen})`);
        }
      }
    }
  assert.ok(ruecken > 2, 'some of these places had a rafter in the way: ' + ruecken);
  // the hut of today: eight rafters across it
  const s = { id: 2, typ: 'vs-ofen', x: 6, y: -10, az: 90, o: {} };
  for (let i = 0; i < 12; i++) {
    s.y = -11.2 + i * 0.17;
    const d = VSWORT.ruecken(s, [s], ORT, built);
    if (d) {
      s.y += d[1];
      s.x += d[0];
    }
    assert.equal(VSWORT.ruecken(s, [s], ORT, built), null, 'Holzhaus ' + i);
  }
});
