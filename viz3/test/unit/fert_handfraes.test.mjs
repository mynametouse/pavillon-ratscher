// V50: the routing place one works by hand (fert/fert_handfraes.js, fert_mod_handfraes.js, fert_st_handfraes.js, gg/gg_fs_handfraes.js)
// Falko, 26.12.2026, 21:03: „… achte genaustens auf Details und Umsetzbarkeit und jegliche Zwischenschritte und physische, prozessuale Sinnhaftigkeit von Aufbau und einzelnen Schritten“
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FHANDF } from '../../src/fert/fert_handfraes.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FBLOCK } from '../../src/fert/fert_block.js';
import { FHANDW } from '../../src/fert/fert_hand.js';
import { FHALLE } from '../../src/fert/fert_halle.js';
import { FSTATION } from '../../src/fert/fert_station.js';
import { FERTIGUNG } from '../../src/fert/fert_typen.js';
import { FABLAUF } from '../../src/fert/fert_ablauf.js';
for (const n of ['leim', 'saege', 'tisch', 'oel', 'laser', 'packen', 'arm', 'idee', 'teilen', 'handfraes'])
  await import(`../../src/fert/fert_st_${n}.js`);
const GR = { klein: { l: 300, b: 198, h: 25 }, mittel: { l: 398, b: 250, h: 30 }, gross: { l: 498, b: 300, h: 35 } },
  brett = (g, o = {}) => FBRETT.ok(Object.assign({ rille: true, unten: 'schweizer' }, GR[g], o)),
  P = FABLAUF.PLATZ.wege,
  N = FABLAUF.stufeVon('schnell').wege,
  nimm = (...K) => Object.assign({}, N, Object.fromEntries(K.map(k => [k, P[k]]))),
  // what one can choose: all of it, the bare table, the table and the bridge, the bridge alone, the Swiss edge alone, a block that was grooved
  WEGE = {
    alles: P,
    klein: nimm('rille', 'kante'),
    dazu: nimm('rille', 'kante', 'planen-o', 'planen-u'),
    bruecke: nimm('planen-o', 'planen-u'),
    schraege: nimm('schweizer'),
    nut: Object.assign({}, P, { kante: 'vnut' }),
  };
const geschichte = (B, wege) =>
  FBLOCK.ablauf(B, { rauch: false, presse: 'rahmen', hand: FHANDW.schritte(B, wege, () => 1), wege, min: () => 1 }).schritte; // prettier-ignore
const amPlatz = (B, wege) => geschichte(B, wege).filter(s => s.szene === 'handfraes');
const griffe = L => L.flatMap(s => s.griffe.map(g => ({ teil: s.teil, name: g[0], s: g[1], arg: g[2] })));

test('it works for every size and every edge: no cutter in the clamps, no plate that tips, no spot the bridge does not reach', () => {
  let n = 0;
  for (const g of Object.keys(GR))
    for (const h of [25, 30, 35, 40])
      for (const kante of ['fase', 'rund', 'scharf'])
        for (const unten of ['fase', 'rund', 'schweizer'])
          for (const rille of [true, false])
            for (const w of Object.values(WEGE)) {
              const B = brett(g, { h, kante, unten, rille });
              assert.deepEqual(FHANDF.pruefe(B, FHANDF.was(w)), [], JSON.stringify([g, h, kante, unten, rille]));
              n++;
            }
  assert.ok(n > 1000);
});
test('the order is the one that spares the wood: the edge is broken before the bridge comes, the face before the groove, the upper side before the lower, the Swiss edge last', () => {
  for (const g of Object.keys(GR)) {
    const ids = w => FHANDF.gaenge(brett(g), FHANDF.was(w)).map(q => q.id);
    assert.deepEqual(ids(WEGE.alles), ['brechen', 'planen', 'rille', 'kante', 'brechenU', 'planenU', 'schraeg'], g);
    assert.deepEqual(ids(WEGE.klein), ['rille', 'kante'], g);
    // (wherever the edges are finished: before the bridge they are broken here)
    assert.deepEqual(ids(WEGE.bruecke), ['brechen', 'planen', 'brechenU', 'planenU'], g);
    // (a groove round the block has broken them already)
    assert.deepEqual(ids(WEGE.nut), ['planen', 'rille', 'planenU', 'schraeg'], g);
    assert.deepEqual(ids(WEGE.schraege), ['schraeg'], g);
  }
});
test('no pass takes more than a hand can hold, edges go against the clock, the groove with it', () => {
  // the area a way encloses: positive against the clock, seen from above
  const drall = Q => Q.P.reduce((s, p, i) => (i && p[2] === Q.P[i - 1][2] ? s + Q.P[i - 1][0] * p[1] - p[0] * Q.P[i - 1][1] : s), 0); // prettier-ignore
  for (const g of Object.keys(GR))
    for (const mehr of [1.5, 2, 3]) {
      const B = brett(g);
      B.mehr = mehr;
      const H = FHANDF.hoehen(B),
        G = Object.fromEntries(FHANDF.gaenge(B).map(q => [q.id, q]));
      assert.ok(
        H.roh - H.oben > 0.4 && H.roh - H.oben <= 1.51 && H.oben - H.fertig <= 1.51,
        `${g} ${mehr}: ${H.roh} ${H.oben}`
      );
      const z = id => [...new Set(G[id].P.map(p => Math.round(p[2] * 100) / 100))];
      assert.ok(z('rille').length === 2 && z('rille')[0] - z('rille')[1] <= 3, 'the groove in two rounds');
      const S = z('schraeg');
      assert.ok(S.length >= 2 && S.every((v, i) => !i || v < S[i - 1]) && S[S.length - 2] - S[S.length - 1] <= 5.1, 'the last round takes little'); // prettier-ignore
      for (const id of ['brechen', 'kante', 'brechenU', 'schraeg']) assert.ok(drall(G[id]) > 0, id);
      assert.ok(drall(G.rille) < 0);
      // under a thinner board lies a sheet: every upper face is as high over the bed, no router is set anew
      assert.equal(H.fertig + H.boden - H.hub, FHANDF.M.hoch);
    }
});
test('one visit, whatever is done there; what has to be sawn is sawn before', () => {
  for (const g of Object.keys(GR))
    for (const [name, w] of Object.entries(WEGE)) {
      const B = brett(g),
        S = geschichte(B, w),
        F = FHALLE.folge({ schritte: S }, w);
      assert.equal(F.filter(f => f.ort === 'fraesplatz').length, 1, `${g} ${name}: ${F.map(f => f.ort)}`);
      const L = amPlatz(B, w);
      assert.equal(L[0].teil, 'richten');
      assert.equal(L[L.length - 1].teil, 'weiter');
      for (const s of L) assert.ok(s.d >= 3 && s.d <= 16, `${name} ${s.teil}: ${s.d}`);
      assert.ok(L.reduce((n, s) => n + s.d, 0) < 135, name);
    }
  // today's block is not planed: its boards get their sides on the table saw first
  const heute = Object.assign({}, FABLAUF.STUFEN[0].wege, WEGE.alles, { format: FABLAUF.STUFEN[0].wege.format }),
    ids = geschichte(brett('mittel'), heute).map(s => s.id);
  assert.ok(ids.indexOf('saeumen') > 0 && ids.indexOf('saeumen') < ids.findIndex(q => /^handfraes/.test(q)));
});
test('grip by grip: nothing is let go before it is held, nothing is routed that is not held, everything goes back to its place', () => {
  for (const g of Object.keys(GR))
    for (const [name, w] of Object.entries(WEGE))
      for (const unten of ['schweizer', 'fase']) {
        if (name === 'schraege' && unten === 'fase') continue; // (nothing to do there)
        const B = brett(g, { unten }),
          G = griffe(amPlatz(B, w)),
          wer = `${g} ${name} ${unten}`;
        // what lies in the hand or is switched on is put back: each opens and shuts
        const paare = { besenher: 'besenweg', probe: 'probeweg', kantenfraese: 'kanteweg', rahmenher: 'rahmenweg' };
        for (const [a, z] of Object.entries(paare)) {
          let auf = 0;
          for (const q of G) {
            if (q.name === a) assert.equal(auf++, 0, `${wer}: ${a} twice`);
            if (q.name === z) assert.equal(--auf, 0, `${wer}: ${z} without ${a}`);
          }
          assert.equal(auf, 0, `${wer}: ${a} stays`);
        }
        // glasses and ear defenders: on before the first router runs, off after the last one, the arms of the glasses under the rings
        const an = [];
        for (const { name: n, arg } of G) {
          if (n === 'auf') an.push(arg);
          if (n === 'ab') assert.equal(an.pop(), arg, `${wer}: ${arg} off`);
          if (/^(rund.|bahnen|kantenfraese)$/.test(n)) assert.deepEqual(an, ['brille', 'ohr'], `${wer}: ${n}`);
        }
        assert.deepEqual(an, [], wer);
        let zu = false, // the clamps
          klotz = false,
          fest = false; // the board on the block
        for (const { name: n } of G) {
          if (n === 'spannen') zu = true;
          if (n === 'loesen') (assert.ok(zu, `${wer}: loesen`), (zu = false));
          if (n === 'klotzher') klotz = true;
          if (n === 'auflegen') (assert.ok(klotz, `${wer}: no block there`), (fest = true));
          if (/^(rundK|bahnen|rundR)$/.test(n)) assert.ok(zu, `${wer}: ${n} on a loose board`);
          if (n === 'rundS') assert.ok(fest && !zu, `${wer}: the clamps are in the way of the bearing`);
          if (/^(aufstellen|abheben)$/.test(n)) assert.ok(!zu, `${wer}: ${n} against the clamps`);
          if (n === 'abheben') fest = false;
        }
        assert.ok(!zu, wer);
        // the hose is changed over just as often as it is counted
        const S = FHANDF.schlauch(B, FHANDF.was(w));
        assert.equal(G.filter(q => q.name === 'schlauch').length, Object.values(S.wechsel).filter(Boolean).length, wer); // prettier-ignore
      }
});
test('every grip of the story is drawn', () => {
  const da = fs.readFileSync(new URL('../../src/gg/gg_fs_handfraes.js', import.meta.url), 'utf8'),
    N = new Set();
  for (const w of Object.values(WEGE))
    for (const unten of ['schweizer', 'fase']) for (const q of griffe(amPlatz(brett('mittel', { unten }), w))) N.add(q.name); // prettier-ignore
  assert.ok(N.size > 30, String(N.size));
  for (const n of N) assert.match(da, new RegExp(`\\n  ${n}(: )?\\(c, k`), n);
});
test('the minutes of the ways are the sum of the grips, and they grow with the board', () => {
  const B = FBRETT.ok({ l: 500, b: 300, h: 35, rille: true, unten: 'schweizer' }),
    Z = FHANDF.zeit(B),
    T = { 'planen-o': 'plan', 'planen-u': 'planU', rille: 'rille', kante: 'kante', schweizer: 'schraeg' };
  for (const [id, k] of Object.entries(T)) {
    const W = FABLAUF.weg(FABLAUF.SCHRITTE.find(s => s.id === id), P[id]); // prettier-ignore
    assert.ok(Math.abs(W.m - Z[k].m) < 0.06 && Math.abs(W.a - Z[k].a) < 0.06, `${id}: ${W.m} ${Z[k].m.toFixed(2)}, ${W.a} ${Z[k].a.toFixed(2)}`); // prettier-ignore
  }
  const summe = (g, w) => Object.values(FHANDF.zeit(brett(g), FHANDF.was(w))).reduce((n, q) => n + q.m, 0);
  for (const w of Object.values(WEGE)) assert.ok(summe('klein', w) < summe('mittel', w) && summe('mittel', w) < summe('gross', w)); // prettier-ignore
  // both faces in one go: one of them at the bridge, the other one, too; the pass with 120 alone belongs to planing on the drum
  const J = FABLAUF.rechne({ B: brett('mittel'), wege: Object.assign({}, N, { 'planen-u': 'bruecke' }) });
  assert.deepEqual([J.wege['planen-o'], J.wege['planen-u'], J.wege.schleifen], ['bruecke', 'bruecke', 'fein']);
  assert.equal(FABLAUF.passend(N), N, 'who does not use the bridge keeps his ways');
});
test('what it costs: the bare table, what is added to it, and never twice', () => {
  const T = FERTIGUNG.typen(H => H).find(t => t.id === 'fert-fraesplatz').masch || FERTIGUNG.masch['fert-fraesplatz'],
    preis = (b, s) => T.technik({ bruecke: b, schraege: s }).preis,
    klein = preis('nein', 'nein'),
    alles = preis('ja', 'ja');
  assert.deepEqual(T.technik({}).preis, klein, 'bought bare');
  // (V52: the bars of the bridge and the large router stand in the shop already)
  assert.ok(klein[0] > 150 && klein[1] < 600 && alles[0] > klein[0] + 120 && alles[1] < 1100, `${klein} ${alles}`);
  for (const i of [0, 1]) assert.ok(Math.abs(alles[i] - klein[i] - (preis('ja', 'nein')[i] - klein[i]) - (preis('nein', 'ja')[i] - klein[i])) < 1e-9); // prettier-ignore
  const B = brett('mittel'),
    J = w => FABLAUF.rechne({ B, wege: w }),
    eur = (a, b) => FABLAUF.dazu(J(a), J(b)).L.find(q => q.typ === 'fert-fraesplatz').eur;
  assert.deepEqual(eur(N, WEGE.klein), klein);
  assert.deepEqual(eur(N, WEGE.alles), alles);
  // (who has the table pays for the bridge only)
  const mehr = eur(WEGE.klein, WEGE.dazu);
  assert.deepEqual(mehr, preis('ja', 'nein').map((v, i) => v - klein[i])); // prettier-ignore
});
