// garten-jahr: the village's trees through the year (garden/laub_jahr_rein.js: DORF, eigen, faktor, schleier). Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LAUBREIN } from '../../src/garden/laub_jahr_rein.js';

const { zustand, eigen, faktor, schleier, doy, DORF, ARTEN, REISIG } = LAUBREIN;
const D = (m, d) => doy(new Date(Date.UTC(2026, m - 1, d)));
const LOOKS = ['oakA', 'ash', 'oakB', 'aspen'];

test('the village has days for each of its four broadleaf looks – its own, not the garden’s', () => {
  assert.deepEqual(Object.keys(DORF).sort(), LOOKS.slice().sort());
  for (const k of LOOKS) assert.ok(Number.isFinite(DORF[k].aus) && Number.isFinite(DORF[k].herbst), k);
  // every look is full by the end of May, also a tree six days behind: the first of June is summer as built
  for (const k of LOOKS) assert.ok(LAUBREIN.TAGE.AUS1 + DORF[k].aus + 6 < D(6, 1), k);
  // the garden's kinds keep theirs (V21a)
  assert.ok(ARTEN.oakA.aus === 8 && ARTEN.oakA.herbst === 8);
});

test('the four season buttons of the garden mode: each shows its season on the village’s trees', () => {
  // winter (15 January): every look bare
  for (const k of LOOKS) assert.equal(zustand(D(1, 15), DORF[k]).phase, 'kahl', k);
  // summer (21 June) and the first of June: full and green
  for (const k of LOOKS)
    for (const d of [D(6, 1), D(6, 21)]) {
      const Z = zustand(d, DORF[k]);
      assert.ok(Z.phase === 'sommer' && Z.anteil === 1 && Z.gelb === 0, k);
      assert.deepEqual(Z.farbe, [1, 1, 1]);
    }
  // autumn (10 October): the row of trees is of more than one mind – one look well turned, one beginning, one still green, the
  // ash green to the end
  const H = Object.fromEntries(LOOKS.map(k => [k, zustand(D(10, 10), DORF[k])]));
  assert.ok(H.oakA.phase === 'herbst' && H.oakA.gelb > 0.6, 'lime and maple are gold');
  assert.ok(
    H.aspen.phase === 'herbst' && H.aspen.gelb > 0.25 && H.aspen.gelb < H.oakA.gelb,
    'birch and aspen have begun'
  );
  assert.ok(H.oakB.gelb < 0.15, 'the oaks are still green');
  assert.ok(H.ash.gelb === 0 && H.ash.sichtbar, 'the ash stays green');
  for (const k of LOOKS) assert.ok(H[k].anteil > 0.9, k + ' still has its leaves');
  // spring (15 April): the first green on two looks, the late ones still bare
  const F = Object.fromEntries(LOOKS.map(k => [k, zustand(D(4, 15), DORF[k])]));
  for (const k of ['oakA', 'aspen']) {
    assert.equal(F[k].phase, 'austrieb', k);
    assert.ok(F[k].anteil > 0.2 && F[k].anteil < 0.6, k);
    assert.ok(F[k].farbe[1] > 1 && F[k].farbe[2] < 0.9, k + ' fresh green');
  }
  for (const k of ['ash', 'oakB']) assert.equal(F[k].phase, 'kahl', k);
});

test('by mid-November the village is bare, by late May it is full', () => {
  for (const k of LOOKS) {
    assert.equal(zustand(D(11, 28), DORF[k]).phase, 'kahl', k);
    assert.equal(zustand(D(5, 31), DORF[k]).phase, 'sommer', k);
  }
  // mid-November: the oaks' last leaves, brown, a share of them
  const Z = zustand(D(11, 10), DORF.oakB);
  assert.ok(Z.phase === 'herbst' && Z.anteil < 1 && Z.farbe[0] > Z.farbe[1] && Z.farbe[1] > Z.farbe[2]);
});

test('a tree ahead of its kind turns earlier, one behind later – within the kind’s time in leaf', () => {
  const T = DORF.oakB,
    d = D(10, 20);
  const vor = eigen(d, T, 6),
    mit = eigen(d, T, 0),
    nach = eigen(d, T, -6);
  assert.deepEqual(mit, zustand(d, T));
  assert.ok(vor.gelb > mit.gelb && mit.gelb > nach.gelb, [vor.gelb, mit.gelb, nach.gelb].join(' '));
  // in deep summer all are the same
  for (const t of [6, -6]) {
    const Z = eigen(D(7, 15), T, t);
    assert.ok(Z.phase === 'sommer' && Z.anteil === 1 && Z.gelb === 0, String(t));
    assert.deepEqual(Z.farbe, [1, 1, 1]);
  }
  // the last day in leaf: a tree ahead is not bare (its leaves are the kind's), it wears the last brown
  const letzter = LAUBREIN.TAGE.KAHL + T.herbst - 1;
  assert.equal(zustand(letzter, T).phase, 'herbst');
  assert.equal(eigen(letzter, T, 6).phase, 'herbst');
  assert.equal(eigen(letzter, T, 6).sichtbar, true);
  // the first day: a tree behind wears the first fresh green, not nothing
  const erster = LAUBREIN.TAGE.AUS0 + T.aus;
  assert.equal(eigen(erster, T, -6).phase, 'austrieb');
  // a bare kind: every tree is bare
  assert.equal(eigen(D(1, 15), T, 6).sichtbar, false);
  assert.equal(eigen(D(1, 15), T, -6).phase, 'kahl');
});

test('the factor on a tree’s leaves: a green picture takes the season’s colour, the yellow twig is tinted green until autumn', () => {
  const S = zustand(D(6, 21), DORF.aspen),
    komp = [0.2, 0.9, 0.5];
  assert.deepEqual(faktor(S, null), { f: [1, 1, 1], gruen: false });
  assert.deepEqual(faktor(S, komp), { f: komp, gruen: true });
  // spring: the tint times the fresh green
  const F = zustand(D(4, 20), DORF.aspen),
    ff = faktor(F, komp);
  assert.ok(ff.gruen && Math.abs(ff.f[0] - komp[0] * F.farbe[0]) < 1e-9);
  // late October: the tint has faded – the picture is its own autumn (factor near 1 in red), browner as the leaves fall
  const H = zustand(D(10, 22), DORF.aspen),
    fh = faktor(H, komp);
  assert.ok(H.gelb > 0.9 && !fh.gruen && fh.f[0] > 0.85 && fh.f[0] <= 1 && fh.f[2] > 0.8, JSON.stringify(fh));
  const N = zustand(D(11, 5), DORF.aspen),
    fn = faktor(N, komp);
  assert.ok(N.anteil < 0.6 && fn.f[1] < fh.f[1] && fn.f[2] < fh.f[2], JSON.stringify(fn));
  // a green picture in October: the lime's clear yellow – several times the red of the green leaf, red over green
  const O = faktor(zustand(D(10, 12), DORF.oakA), null).f;
  assert.ok(O[0] > 3.5 && O[0] > 2.4 * O[1] && O[2] < 0.7, String(O));
  // the garden's own oaks: copper too since garten-jahr (V21a's common gold turned the green oak picture olive); the aspen keeps it
  assert.deepEqual(zustand(LAUBREIN.TAGE.FALL0 + ARTEN.oakA.herbst, ARTEN.oakA).farbe, [3.6, 1.3, 0.4]);
  assert.deepEqual(zustand(LAUBREIN.TAGE.FALL0 + ARTEN.aspen.herbst, ARTEN.aspen).farbe, [1.95, 1.2, 0.36]);
  // (natur-baeume: the hedge wears green pictures of its own since 23.12.2026 – the hazel turns a clear yellow like the lime)
  const H1 = zustand(LAUBREIN.TAGE.FALL0 + ARTEN.bushA.herbst, ARTEN.bushA).farbe;
  assert.ok(H1[0] > 3.5 && H1[0] > 2.4 * H1[1] && H1[2] < 0.7, String(H1));
});

test('a bare crown from far: a thin veil of twigs, grey-brown whatever the leaf picture’s colour', () => {
  assert.ok(REISIG.anteil > 0.1 && REISIG.anteil < 0.5);
  assert.ok(
    REISIG.farbe[0] > REISIG.farbe[1] && REISIG.farbe[1] > REISIG.farbe[2],
    'grey-brown: red over green over blue'
  );
  assert.ok(REISIG.farbe[0] - REISIG.farbe[2] < 0.4 * REISIG.farbe[0], 'more grey than brown');
  for (const mittel of [
    [0.08, 0.2, 0.03],
    [0.5, 0.35, 0.05],
  ]) {
    const f = schleier(mittel),
      c = mittel.map((v, i) => v * f[i]);
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(c[i] - REISIG.farbe[i]) < 1e-6, String(c));
  }
  // a picture with almost no blue: the factor is limited
  assert.ok(schleier([0.1, 0.1, 0.0001])[2] <= 4);
});

test('the ground under lawn and meadow: summer as it was, towards a dull olive-brown in winter, on the way in October and March', () => {
  const { boden } = LAUBREIN;
  // from late April to mid-September nothing changes (the first of June, the season button's 21 June, August)
  for (const [m, d] of [
    [4, 26],
    [6, 1],
    [6, 21],
    [8, 15],
    [9, 15],
  ])
    assert.equal(boden(D(m, d)).k, 0, m + '/' + d);
  // December to early March: all the way (the season button's 15 January)
  for (const [m, d] of [
    [12, 5],
    [1, 15],
    [3, 5],
  ])
    assert.equal(boden(D(m, d)).k, 1, m + '/' + d);
  // 10 October (the button „Herbst“): begun; 15 April („Frühling“): nearly green again
  assert.ok(boden(D(10, 10)).k > 0.2 && boden(D(10, 10)).k < 0.4);
  assert.ok(boden(D(4, 15)).k > 0.1 && boden(D(4, 15)).k < 0.35);
  // no jumps from day to day through the year
  let v = boden(366).k;
  for (let d = 1; d <= 366; d++) {
    const k = boden(d).k;
    assert.ok(k >= 0 && k <= 1 && Math.abs(k - v) < 0.03, 'day ' + d);
    v = k;
  }
  // the colour of winter grass at brightness 1: olive-brown – red a little over green, far less blue; about as bright as the ground was
  const t = boden(15).ton,
    hell = 0.3 * t[0] + 0.59 * t[1] + 0.11 * t[2];
  assert.ok(t[0] > t[1] && t[0] < 1.5 * t[1] && t[2] < 0.6 * t[1], String(t));
  assert.ok(hell > 0.9 && hell < 1.15, String(hell));
});

test('the garden’s alder: on the garden mode’s 15 April only its first leaves – a fifth of its cards, no more', () => {
  const Z = zustand(D(4, 15), ARTEN.alder);
  assert.ok(Z.phase === 'austrieb' && Z.sichtbar && Z.anteil > 0.1 && Z.anteil < 0.25, JSON.stringify(Z));
  assert.equal(zustand(D(5, 31), ARTEN.alder).anteil, 1);
});

test('reeds and bulrushes: green in summer, straw in winter and on 15 April, turning in October; plants in pots out from mid-May to October', () => {
  const { schilf, kuebel } = LAUBREIN;
  for (const [m, d] of [
    [6, 1],
    [6, 21],
    [8, 15],
  ])
    assert.equal(schilf(D(m, d)), 0, m + '/' + d);
  for (const [m, d] of [
    [1, 15],
    [4, 15],
    [11, 15],
  ])
    assert.equal(schilf(D(m, d)), 1, m + '/' + d);
  assert.ok(schilf(D(10, 10)) > 0.4 && schilf(D(10, 10)) < 0.7);
  let v = schilf(366);
  for (let d = 1; d <= 366; d++) {
    assert.ok(Math.abs(schilf(d) - v) < 0.05, 'day ' + d);
    v = schilf(d);
  }
  // the garden mode's buttons: Sommer outside; Herbst (10 October), Winter, Frühling (15 April) inside
  assert.equal(kuebel(D(6, 21)), true);
  assert.equal(kuebel(D(6, 1)), true);
  for (const [m, d] of [
    [10, 10],
    [1, 15],
    [4, 15],
    [5, 10],
  ])
    assert.equal(kuebel(D(m, d)), false, m + '/' + d);
});
