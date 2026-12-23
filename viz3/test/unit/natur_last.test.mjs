// natur-last (23.12.2026): snow and storm – the rough sums of gbau/gb_last.js against sums done by hand (the same numbers as in
// docs/features/natur-last.md), the remedies, the adviser's sentence, the show in numbers (gg/gg_last_rein.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBLAST as L } from '../../src/gbau/gb_last.js';
import { GBLASTBAU as LB } from '../../src/gbau/gb_last_bau.js';
import { GBFREIBSP } from '../../src/gbau/gb_frei_beispiele.js';
import { GBFREISTATIK } from '../../src/gbau/gb_frei_statik.js';
import { GBLASTFREI } from '../../src/gbau/gb_last_frei.js';
import { GBLASTHILF as H } from '../../src/gbau/gb_last_hilf.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import '../../src/gbau/gb_innen.js'; // (the loose furniture is a list, not parts of the building)
import { GGLASTREIN as R0 } from '../../src/gg/gg_last_rein.js';

const nah = (a, b, e = 1e-3, w = '') => assert.ok(Math.abs(a - b) <= e, `${w} ${a} ≠ ${b}`);
// (T.ganz: the round houses of natur-haeuser – wagon, yurt, barrel, a roof that carries itself – have no rafters in rows and no answer, see below)
const HAEUSER = GBKAT.TYPEN.filter(T => (T.kind === 'haus' || T.kind === 'offen') && !T.ganz),
  RUND = GBKAT.TYPEN.filter(T => (T.kind === 'haus' || T.kind === 'offen') && T.ganz);
const finde = (R, id) => R.alle.find(e => e.id === id);

test('the loads of the place: snow zone 2 at 400 m, wind zone 1', () => {
  // 0,25 + 1,91 · (540 / 760)² = 1,214 kN/m² on the ground, 0,8 of it on a roof up to 30°
  nah(L.sk(), 1.2143, 1e-3);
  nah(L.sk(375), 1.127, 1e-3); // the garden's real height
  nah(L.sk(400, 3), 1.779, 1e-3); // zone 3 beginnt am Rennsteig – not here
  nah(L.sk(100), 0.85, 1e-9); // never below the zone's least
  assert.deepEqual(
    [0, 30, 45, 60, 70].map(L.mu1).map(v => +v.toFixed(3)),
    [0.8, 0.8, 0.4, 0, 0]
  );
  nah(L.boe(0.5), 101.8, 0.1); // √(2 · 500 / 1,25) = 28,3 m/s
  // at the foot of a house 1 m higher: (5 + 2) / 2 = 3,5, but no more than 2 · 1 / 1,214 = 1,65
  nah(L.muSprung(1, 5, 2), 1.647, 1e-3);
  assert.equal(L.muSprung(0.4, 5, 2), 0.8);
  assert.equal(L.muSprung(9, 30, 20), 2.4);
  // the kit for free buildings reckons with the same snow and the same wind
  nah(GBFREISTATIK.W.schnee, 0.8 * L.sk(), 0.005);
  assert.equal(GBFREISTATIK.W.wind, L.ORT.qp);
});

test('a beam on two supports: 6 × 12 cm, 2,60 m, 1,31 kN/m', () => {
  const EI = L.H.E * L.quer(0.06, 0.12).I; // 11 000 N/mm² · 864 cm⁴ = 95,04 kNm²
  nah(EI, 95.04, 1e-6);
  const T = L.traeger({ a: 0, b: 2.6, S: [0, 2.6], q: 1.31, EI });
  nah(T.M, (1.31 * 2.6 ** 2) / 8, 1e-6); // q · l² / 8 = 1,107 kNm
  nah(T.V, (1.31 * 2.6) / 2, 1e-6);
  nah(T.R[0], 1.703, 1e-3);
  nah(T.R[0] + T.R[1], 1.31 * 2.6, 1e-6);
  nah(T.wmax, (5 * 1.31 * 2.6 ** 4) / (384 * EI), 1e-7); // 5 q l⁴ / 384 EI = 8,2 mm
  // 1,107 / 144 cm³ = 7,69 N/mm² of 0,9 · 24 · (150/120)^0,2 / 1,3 = 17,37 → 44 %
  nah(L.nBieg(T.M, 0.06, 0.12, 0.9), 0.4425, 5e-4);
  // shear: 1,5 · 1,703 / (6 · 12 · 0,5) = 0,71 of 0,9 · 4 / 1,3 = 2,77 N/mm²
  nah(L.nSchub(T.V, 0.06, 0.12, 0.9), 0.2563, 5e-4);
});

test('an overhang: 50 cm beyond the support', () => {
  const EI = 95.04,
    q = 1.31,
    l = 2.6,
    a = 0.5,
    T = L.traeger({ a: 0, b: l + a, S: [0, l], q, EI });
  nah(T.Mst, (q * a * a) / 2, 1e-6); // q · a² / 2
  nah(T.Mfeld, (q * (l * l - a * a) ** 2) / (8 * l * l), 1e-6);
  nah(T.w(l + a), ((q * a) / (24 * EI)) * (3 * a ** 3 + 4 * a * a * l - l ** 3), 1e-7); // its end is lifted: the field is longer
  // a long one sinks
  nah(
    L.traeger({ a: 0, b: 3, S: [0, 1.5], q, EI }).krag,
    ((q * 1.5) / (24 * EI)) * (3 * 1.5 ** 3 + 4 * 1.5 ** 3 - 1.5 ** 3),
    1e-6
  );
});

test('three supports, and a load in the middle', () => {
  const T = L.traeger({ a: 0, b: 4, S: [0, 2, 4], q: 3, EI: 50 });
  nah(T.Mst, (3 * 4) / 8, 1e-5); // q l² / 8 over the middle support
  nah(T.R[1], 1.25 * 3 * 2, 1e-4);
  nah(T.Mfeld, (9 / 128) * 3 * 4, 1e-4);
  const P = L.traeger({ a: 0, b: 3, S: [0, 3], q: 0, P: [[1.5, 4]], EI: 50 });
  nah(P.M, (4 * 3) / 4, 1e-6);
  nah(P.wmax, (4 * 27) / (48 * 50), 1e-6);
});

test('a post: 12 × 12 cm, 2,06 m, 12 kN', () => {
  // λ = 206 / 3,46 = 59,5 → λrel = 1,008 → kc = 0,683; 0,83 of 0,683 · 14,5 N/mm² = 8 %
  nah(L.knick(2.06, 0.12 / Math.sqrt(12)), 0.683, 1e-3);
  nah(L.nStuetze(12, 2.06, 0.12, 0.12, 0.9), 0.0839, 5e-4);
  // a slender one gives way: 7 × 7 cm, 3 m
  assert.ok(L.nStuetze(12, 3, 0.07, 0.07, 0.9) > 1);
});

test('the roof pushes the walls apart: arbour 3,0 × 2,4 m, 25°', () => {
  const B = GBBAU.build('laube', { w: 3, d: 2.4 }),
    R = L.pruefe(B),
    e = finde(R, 'schub'),
    g = R.last.g,
    s = 0.8 * 1.2143,
    half = 1.5 - 0.055, // the middle of the plate 7 × 7 behind the boards
    ov = 0.3 + 0.055,
    f = half * Math.tan((25 * Math.PI) / 180),
    q = 1.35 * g + 1.5 * s,
    Hd = (q * (half * half - ov * ov)) / (2 * f), // moments about the ridge
    l = 2.4 - 2 * 0.055,
    M = (Hd * l * l) / 8;
  assert.ok(g > 0.3 && g < 0.4, 'own weight ' + g);
  nah(e.eta, M / 57.17e-6 / 1000 / ((0.9 * 24 * (150 / 70) ** 0.2) / 1.3), 0.01); // 1,66
  assert.equal(e.stufe, 2);
  // … and does not any more with a ridge beam
  const N = L.pruefe(GBBAU.build('laube', { w: 3, d: 2.4, stark: { f: [8, 16] } }));
  assert.equal(finde(N, 'schub'), undefined);
  assert.equal(finde(N, 'first').stufe, 0);
});

test('a shed tips, slides, lifts: 2,4 × 1,5 m by hand', () => {
  const B = GBBAU.build('schuppen', { w: 2.4, d: 1.5 }),
    R = L.pruefe(B),
    e = finde(R, 'halt'),
    weg = n => e.wege.find(w => w.wie === n).eta;
  // weight: everything but the furniture 5,3 kN, six stones of 35 kg
  nah(R.last.bau, 5.3, 0.25);
  const Gs = R.last.bau + 6 * 0.35,
    hT = 2 + 0.247, // wall and floor
    dach = B.facts.first - hT,
    A = R.last.flaeche,
    Fw = 1.1 * 0.5 * 2.4 * hT, // (0,8 + 0,5) · 0,85 on the front
    Fd = 1.3 * 0.5 * (2.4 + 2 * 0.2) * dach * 0.8,
    sog = (0.8 + (0.1 * 3) / 10) * 0.5 * A; // 8° mono-pitch
  nah(A, 2.8 * 1.9, 0.01);
  nah(weg('abheben'), (1.5 * sog) / (0.9 * Gs), 0.01);
  nah(weg('rutschen'), (1.5 * (Fw + Fd)) / (0.6 * (0.9 * Gs - 1.5 * sog)), 0.03);
  const Mk = Fw * (hT / 2) + Fd * (hT + dach / 2) + sog * (0.75 + 0.12 * 1.9);
  nah(weg('kippen'), (1.5 * Mk) / (0.9 * Gs * 0.75), 0.06); // (the parts' middle is not quite the shed's)
  assert.equal(e.stufe, 2);
  // four ground anchors hold it
  const N = finde(L.pruefe(GBBAU.build('schuppen', { w: 2.4, d: 1.5, stark: { a: 4 } })), 'halt');
  assert.equal(N.anker, 4);
  assert.equal(N.stufe, 0);
  assert.ok(N.eta < 0.9 && e.eta > 2);
});

test('every building with a roof gets an answer, with sound numbers', () => {
  for (const T of HAEUSER)
    for (const [n, w, d] of T.gr) {
      const B = GBBAU.build(T.id, { w, d }),
        R = L.pruefe(B),
        tag = T.id + ' ' + n;
      assert.ok(R, tag);
      assert.ok(R.teile.length >= 2 && R.ganz.length >= 1, tag);
      for (const e of R.alle) {
        assert.ok(Number.isFinite(e.eta) && e.eta >= 0 && e.eta < 30, `${tag} ${e.id} ${e.eta}`);
        assert.ok(e.w == null || (Number.isFinite(e.w) && e.w >= -1e-9), `${tag} ${e.id} w ${e.w}`);
        assert.ok(e.rechnung.length && e.rechnung.every(t => t && !/NaN|undefined|Infinity/.test(t)), tag + ' ' + e.id);
        assert.ok(e.wo.every(Number.isFinite), tag + ' ' + e.id);
      }
      // the same object is worked out once
      assert.equal(L.von(B), L.von(B));
    }
  // areas, lines and small things have none
  for (const id of ['hochbeet', 'gemuese', 'sandkasten']) assert.equal(L.pruefe(GBBAU.build(id, {})), null, id);
});

test('a house without rafters in rows gets no answer instead of a wrong one, and nobody stumbles over it', () => {
  assert.ok(RUND.length >= 6);
  for (const T of RUND) {
    const B = GBBAU.build(T.id, {});
    assert.equal(L.pruefe(B), null, T.id);
    assert.equal(H.plan(T.id, {}), null, T.id);
    assert.equal(GBKAT.opts(T.id, { stark: { a: 4 } }).stark ?? null, null, T.id + ': nothing to choose either');
    assert.deepEqual(
      GBREGELN.check([{ id: 1, typ: T.id, x: 0, y: 0, az: 270, B }], null, { last: true }).filter(w => w.k === 'last'),
      [],
      T.id
    );
  }
});

test('a winter garden at the gable: its parts carry their names in the building plan', () => {
  const WIRT = {
      art: 'giebel',
      vor: 0.5,
      uk: [
        [-2.95, 1.76],
        [0, 3],
        [2.95, 1.76],
      ],
      first: { x: 0, z: 3, tan: 0.42 },
      wandOk: 2.15,
      oeff: [],
    },
    B = GBBAU.build('anbau-wintergarten', { an: 'bungalow', traufe: 1.96, form: 'giebel', wirt: WIRT, w: 3.6, d: 3.1 }),
    R = L.pruefe(B);
  assert.ok(R && finde(R, 'first') && finde(R, 'sparren') && finde(R, 'halt'));
  assert.equal(R.stufe, 0, JSON.stringify(R.schlimm)); // the ridge beam 8 × 16 cm on 2,9 m carries the snow
  assert.ok(R.reserve.schneeHoch > 0.6);
  assert.ok(R.B.parts.some(p => p.bt === 'Sparren') && !B.parts.some(p => p.bt === 'Sparren')); // (the building itself stays as it is)
});

test('more snow, longer timbers, thinner ones: always worse, never better', () => {
  const eta = (o, id) => finde(L.pruefe(GBBAU.build('pulthaus', o)), id).eta;
  assert.ok(eta({ w: 3.6, d: 4 }, 'sparren') > eta({ w: 3.6, d: 2.6 }, 'sparren') * 1.8);
  assert.ok(eta({ w: 3.6, d: 4, deck: 'gruen' }, 'halt') < eta({ w: 3.6, d: 4 }, 'halt')); // a green roof is heavy
  assert.ok(eta({ w: 3.6, d: 4, stark: { s: [8, 20] } }, 'sparren') < eta({ w: 3.6, d: 4 }, 'sparren') / 2.5);
});

test('the option is kept clean, the parts and the list follow it', () => {
  const T = GBKAT.typ('laube');
  assert.equal(LB.norm(null, T), null);
  assert.equal(LB.norm({ s: [7, 13], a: 5, q: 1, x: 3 }, T), null); // nothing a house can have
  assert.deepEqual(LB.norm({ s: [8, 16], f: [8, 16], a: 4, m: 1 }, T), { s: [8, 16], f: [8, 16], a: 4 });
  assert.deepEqual(LB.norm({ q: 1, a: 4, b: [8, 10] }, GBKAT.typ('pergola')), { q: 1, a: 4 });
  assert.equal(GBKAT.opts('hochbeet', { stark: { a: 4 } }).stark, undefined);
  assert.equal(GBKAT.opts('laube', {}).stark, undefined); // (an old plan stays as it was)
  const o = { w: 3, d: 2.4 },
    A = GBBAU.build('laube', o),
    B = GBBAU.build('laube', { ...o, stark: { s: [8, 16], f: [8, 16], a: 4, b: [8, 10], j: 1 } });
  assert.deepEqual(A.parts, GBBAU.build('laube', o).parts);
  const n = (X, bt) => X.parts.filter(p => p.bt === bt);
  assert.equal(n(A, 'Firstpfette').length, 0);
  assert.equal(n(B, 'Firstpfette').length, 1);
  assert.equal(n(B, 'Windanker').length, 4);
  nah(n(B, 'Sparren')[0].a1 - n(B, 'Sparren')[0].a0, 0.08, 1e-9);
  // the roofing lies on the higher rafters
  const oben = X => Math.max(...n(X, 'Deckung')[0].poly.map(q => q[1]));
  nah(oben(B) - oben(A), 0.04 / Math.cos((25 * Math.PI) / 180), 1e-6);
  // the king posts carry the beam
  const f = n(B, 'Firstpfette')[0].a;
  for (const g of n(B, 'Giebelpfosten')) nah(g.a[5], f[4], 1e-9);
  const Z = X =>
    GBLISTE.rows(X)
      .holz.filter(r => r.bez === 'Sparren')
      .map(r => r.q.join('×'))[0];
  assert.equal(Z(A), '6×12');
  assert.equal(Z(B), '8×16');
  assert.ok(GBLISTE.rows(B).fl.some(r => r.bez.startsWith('Windanker') && r.m2 === 4));
  assert.ok(H.euro(B) > H.euro(A) + 4 * LB.PREIS.anker);
  assert.ok(!/Windanker/.test(GBLISTE.text([{ B: A }])) && /Windanker/.test(GBLISTE.text([{ B }])));
});

test('for every weak spot there is a remedy, and with all of them every building holds', () => {
  let n = 0;
  for (const T of HAEUSER)
    for (const [name, w, d] of T.gr) {
      const P = H.plan(T.id, { w, d }),
        tag = T.id + ' ' + name;
      assert.equal(P.nach.stufe, 0, `${tag}: ${P.nach.alle.filter(e => e.stufe).map(e => e.id)}`);
      assert.equal(P.rest.length, 0);
      for (const e of P.L) {
        n++;
        assert.ok(
          e.name && e.warum && e.aufwand && Number.isFinite(e.eur) && e.eur >= 0 && e.eur < 700,
          tag + ' ' + JSON.stringify(e)
        );
        assert.ok(!/undefined|NaN|\d,0 ×/.test(e.name + e.warum), tag + ' ' + e.name + ' ' + e.warum);
        assert.ok(e.nach < e.vor || e.stufe < 2, tag + ' ' + e.id);
      }
      // the sum is what the stronger building costs more
      const plus = H.euro(GBBAU.build(T.id, { w, d, ...P.patch })) - H.euro(GBBAU.build(T.id, { w, d }));
      nah(P.eur, plus, 1.01, tag);
    }
  assert.ok(n > 60);
  // nothing to do: no remedies
  const o = { w: 3, d: 2.4 };
  assert.equal(H.plan('laube', { ...o, ...H.plan('laube', o).patch }).L.length, 0);
});

test('the step-by-step plan builds the stronger building too', () => {
  for (const T of HAEUSER) {
    const [, w, d] = T.gr[1] || T.gr[0],
      P = H.plan(T.id, { w, d }),
      B = GBBAU.build(T.id, { w, d, ...P.patch });
    assert.deepEqual(GBWERK.pruefe(B, GBWERK.planVon(B)), [], T.id);
  }
  const W = GBWERK.planVon(GBBAU.build('sitzpavillon', H.plan('sitzpavillon', {}).patch));
  for (const t of ['Windanker eindrehen', 'Kopfbänder quer einsetzen'])
    assert.ok(
      W.schritte.some(s => s.titel === t),
      t
    );
});

test('the adviser says it in one sentence, only when the planner asks and only while it does not hold', () => {
  const it = o => ({ id: 1, typ: 'laube', x: 0, y: 0, az: 270, B: GBBAU.build('laube', o) }),
    sagt = (o, x) => GBREGELN.check([it(o)], null, x).filter(w => w.k === 'last');
  assert.equal(sagt({}, {}).length, 0); // the place finder and the ideas do not weigh it
  const w = sagt({}, { last: true });
  assert.equal(w.length, 1);
  assert.equal(w[0].lvl, 'hint');
  assert.match(w[0].text, /Gartenlaube/);
  assert.match(
    w[0].text,
    /^„Gartenlaube“ hält so nicht: 49 cm Schnee können die Wände auseinanderdrücken, Böen ab \d+ km\/h den Bau /
  );
  assert.match(w[0].grund, /49 cm/);
  assert.ok(w[0].text.length < 230, w[0].text);
  assert.equal(sagt(H.plan('laube', {}).patch, { last: true }).length, 0);
});

test('words: a verdict with the reserve, or where it is weak', () => {
  const P = H.plan('laube', {}),
    a = H.urteil(P.vor),
    b = H.urteil(P.nach);
  assert.equal(a.gut, false);
  assert.match(a.t, /zwei schwache Stellen/);
  assert.equal(b.gut, true);
  assert.match(b.s, /Reserve: .*km\/h/);
  assert.match(H.vergleich(5.5), /Pferd/);
  const g = GBBAU.build('gewaechshaus', {}),
    T = H.hinweise(g, L.pruefe(g), [{ name: 'Die Erle', h: 14, d: 6 }]);
  assert.match(T[0], /Die Erle .*14 m hoch .*6 m weg/);
  assert.match(T[1], /Dachscheiben .*ausgelastet.*Tür und Fenster schließen/);
});

// ---------------------------------------------------------------- the show ----------------------------------------------------------------
test('how it moves: the ridge sinks, the walls go out, the floor and the footings stay', () => {
  const B = GBBAU.build('laube', { w: 3, d: 2.4 }),
    R = L.pruefe(B),
    f = R0.feld(R, B),
    p = bt => B.parts.find(q => q.bt === bt),
    wo = (bt, x, y, z) => f(p(bt), x, y, z, [0, 0, 0]).slice(),
    s = finde(R, 'schub');
  const first = wo('Deckung', 0.01, 0, 2.9),
    traufe = wo('Deckung', 1.445, 0, 2.3),
    wand = wo('Schalung', 1.5, 0, 2.2),
    giebel = wo('Deckung', 0.01, 1.14, 2.9);
  nah(-first[2], s.w / Math.tan((25 * Math.PI) / 180), 0.004); // the sides going apart let the ridge down
  nah(traufe[0], s.w, 0.003);
  assert.ok(wand[0] > 0.8 * s.w && Math.abs(wand[2]) < 1e-6);
  assert.ok(Math.abs(giebel[2]) < Math.abs(first[2]) * 0.2); // the gable walls hold their ends
  assert.deepEqual(wo('Fundament', 1, 1, 0.1), [0, 0, 0]);
  assert.deepEqual(f({ ph: 8, bt: 'Bank' }, 0, 0, 1, [1, 1, 1]), [0, 0, 0]);
  // drawn a hand's breadth at most
  for (const T of HAEUSER) {
    const Q = L.pruefe(GBBAU.build(T.id, {})),
      U = R0.ueberhoehung(Q);
    assert.ok(U.f * U.w <= 0.301 && U.f > 0 && U.f <= 20, T.id + JSON.stringify(U));
  }
});

test('what is new after a strengthening: the ridge beam, the anchors, nothing that stood there before', () => {
  const B0 = GBBAU.build('laube', {}),
    B1 = GBBAU.build('laube', { stark: { f: [8, 16], a: 4 } }),
    N = Object.fromEntries(R0.neues(B1, B0).map(e => [e.bt, e]));
  assert.deepEqual(Object.keys(N).sort(), ['Firstpfette', 'Giebelpfosten', 'Windanker']);
  assert.equal(N.Windanker.n, 4);
  assert.ok(N.Firstpfette.wo[2] > B0.facts.wand); // the mark points at the ridge
  assert.deepEqual(R0.neues(B0, B0), []);
});

test('the search for remedies a little at a time finds the same', async () => {
  const a = H.plan('schuppen', { w: 2.6, d: 1.6 }),
    b = await new Promise(f => H.nebenher('schuppen', { w: 2.6, d: 1.6, jahr: 2027 }, f, 1));
  assert.ok(a.L.length > 0);
  assert.deepEqual(
    b.L.map(e => [e.name, e.eur]),
    a.L.map(e => [e.name, e.eur])
  );
});

test('finer triangles: no edge longer than asked, the area the same, no gap at a shared edge', () => {
  const P = [0, 0, 0, 3, 0, 0, 3, 0, 1, 0, 0, 0, 3, 0, 1, 0, 0, 1],
    N = P.map((_, i) => (i % 3 === 1 ? 1 : 0)),
    U = P.filter((_, i) => i % 3 !== 1),
    E = R0.feiner(P, N, U, 0.42);
  let A = 0,
    lang = 0;
  const rand = new Set();
  for (let i = 0; i < E.P.length; i += 9) {
    const v = [0, 1, 2].map(k => E.P.slice(i + 3 * k, i + 3 * k + 3)),
      l = (a, b) => Math.hypot(...a.map((x, k) => x - b[k]));
    lang = Math.max(lang, l(v[0], v[1]), l(v[1], v[2]), l(v[2], v[0]));
    A += Math.abs((v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) - (v[1][2] - v[0][2]) * (v[2][0] - v[0][0])) / 2;
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ]) {
      const k = [v[a], v[b]]
        .map(q => q.map(x => x.toFixed(5)).join())
        .sort()
        .join('|');
      if (rand.has(k)) rand.delete(k);
      else rand.add(k);
    }
  }
  assert.ok(lang <= 0.4201, 'longest ' + lang);
  nah(A, 3, 1e-9);
  // what is left without a partner lies on the outline
  for (const k of rand) {
    const q = k.split('|').map(s => s.split(',').map(Number)),
      m = q[0].map((x, i) => (x + q[1][i]) / 2);
    assert.ok(m[0] < 1e-6 || m[0] > 3 - 1e-6 || m[2] < 1e-6 || m[2] > 1 - 1e-6, k);
  }
  assert.equal(E.U.length / 2, E.P.length / 3);
});

test('the snow: a rounded slab, full height in the middle, all its faces outward', () => {
  const D = R0.decke({ a0: 0, a1: 3, b0: 0, b1: 1.8, zo: b => 2 + 0.4 * b, offen: [1, 0, 1, 1] }),
    n = D.P.length / 3;
  assert.equal(D.H.length, n);
  assert.ok(Math.max(...D.H) > 0.95 && Math.max(...D.H) < 1.15 && Math.min(...D.H) === 0);
  assert.ok(D.I.length % 3 === 0 && D.I.every(i => i < n));
  // the volume under it is most of a block's
  let V = 0;
  const v = i => [D.P[3 * i], D.P[3 * i + 1], D.P[3 * i + 2] + D.H[i]];
  for (let i = 0; i < D.I.length; i += 3) {
    const [a, b, c] = [v(D.I[i]), v(D.I[i + 1]), v(D.I[i + 2])],
      A = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2,
      h = (D.H[D.I[i]] + D.H[D.I[i + 1]] + D.H[D.I[i + 2]]) / 3;
    V += A * h;
  }
  assert.ok(Math.abs(V) > 3 * 1.8 * 0.82 && Math.abs(V) < 3 * 1.8 * 1.05, 'volume ' + V);
});

test('a building from the kit: its own answer read for the film, snow only where nothing roofs it over', () => {
  const bau = (id, f = t => t) => {
      const q = GBFREIBSP.baue(id),
        B = GBBAU.build('frei', { teile: (Array.isArray(q) ? q : q.teile).map(f).filter(Boolean) });
      return [B, GBFREISTATIK.pruefe(B.o.teile, { boden: () => 0, nutz: B.o.nutz })];
    },
    R = id => GBLASTFREI.aus(...bau(id));
  for (const id of ['podest', 'stelzenhaus', 'turm', 'bruecke']) {
    const r = R(id);
    assert.equal(r.stufe, 0, id);
    assert.ok(r.frei && r.last.hoch > 0.4 && r.form.schnee.length > 0, id);
    assert.ok(r.ganz.some(e => e.id === 'halt') && r.teile[0].eta > 0.3 && r.teile[0].eta <= 1, id);
    assert.ok(r.B.parts.some(p => p.bt === 'Fundament') && r.form.teil.size > 10, id);
  }
  // the lower deck of the tower lies under the upper one, the room on stilts under its roof
  const T = R('turm').form.schnee,
    hoch = Math.max(...T.map(k => k.o[2]));
  assert.ok(T.every(k => k.o[2] > hoch - 0.1));
  // a beam nothing carries is found here as in the kit
  const [B, P] = bau('podest', t => (t.k === 'pfosten' ? null : t));
  assert.equal(GBLASTFREI.aus(B, P).stufe, 2);
  assert.equal(R('leer'), null); // four footings are nothing to test yet
  // colours: all loads are in one number, so the snow and the gust both bring it up
  const e = R('podest').teile[0];
  assert.ok(R0.genutzt([e], 1, 0) === e.eta && R0.genutzt([e], 0, 1) === e.eta && R0.genutzt([e], 0, 0) < 0.3 * e.eta);
});

test('icicles hang from the eave, a cap of snow sits on the barrel', () => {
  const Z = R0.zapfen({ a0: -1.5, a1: 1.5, b: 1.9, z: 2.2, k: 3 }),
    n = Z.P.length / 3;
  assert.ok(n > 60 && n % 15 === 0 && Z.L.length === n && Z.N.length === 3 * n);
  for (let i = 0; i < n; i++) {
    assert.ok(Math.abs(Z.P[3 * i]) <= 1.5 && Math.abs(Z.P[3 * i + 1] - 1.9) < 0.03 && Z.P[3 * i + 2] === 2.2);
    assert.ok(i % 3 === 1 ? Z.L[i] >= 0.05 && Z.L[i] <= 0.29 : Z.L[i] === 0); // the middle corner is the tip
  }
  const C = R0.haube(2, -1, 0.95, 0.31);
  assert.equal(Math.max(...C.I), C.P.length / 3 - 1);
  // every face that lies under the open sky looks up
  const q = i => [C.P[3 * i], C.P[3 * i + 1], C.P[3 * i + 2] + 0.2 * C.H[i]];
  for (let i = 0; i < C.I.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => q(C.I[i + k])),
      nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    assert.ok(nz > -1e-9, 'face ' + i);
  }
});

test('the storm: three gusts, each harder, the last one full; what holds stays', () => {
  const V = R0.STOSS.map(([t]) => R0.boe(t));
  assert.ok(V[0] < V[1] && V[1] < V[2] && V[2] > 0.97 && V[2] <= 1);
  assert.ok(R0.boe(0) < 0.05 && R0.boe(14.4) < 0.2);
  assert.equal(R0.halt(0.6, 1).los, 0);
  assert.ok(R0.halt(1.66, 1).los > 0.9);
  assert.equal(R0.halt(1.66, 0.6).los, 0); // the first gust it still stands
  // the film: its parts in order, and back to the verdict
  assert.equal(R0.stelle(0).ph, 'schnee');
  assert.equal(R0.stelle(R0.beginn('holz') + 0.1).ph, 'holz');
  assert.equal(R0.stelle(R0.beginn('sturm', 'kurz') + 0.1, 'kurz').ph, 'sturm');
  assert.equal(R0.stelle(999).ph, 'ergebnis');
  assert.ok(R0.beginn('ergebnis', 'kurz') < R0.beginn('ergebnis'));
  nah(R0.schneit(9, 9), 1, 1e-9);
  assert.equal(R0.verweht(5), 0);
  // colours: calm is green, critical red
  const ruhig = R0.farbe(0.1),
    viel = R0.farbe(1.4);
  assert.ok(ruhig[1] > ruhig[0] && viel[0] > 2.5 * viel[1]);
  // a timber's use grows with the snow, a brace's with the gust
  const R = L.pruefe(GBBAU.build('sitzpavillon', {})),
    von = (bt, i = 0) => R.form.teil.get(R.B.parts.filter(p => p.bt === bt)[i]) || [];
  assert.ok(R0.genutzt(von('Sparren'), 1, 0) > R0.genutzt(von('Sparren'), 0, 0));
  assert.ok(R0.genutzt(von('Pfosten'), 0, 1) > 1 && R0.genutzt(von('Pfosten'), 0, 0.3) < 0.5);
  // each timber by its own answer: the thrust is at the eaves, not at the beams under the gables
  assert.ok(R0.genutzt(von('Fußpfette'), 1, 0) > 1 && R0.genutzt(von('Pfette'), 1, 0) < 0.5);
});
