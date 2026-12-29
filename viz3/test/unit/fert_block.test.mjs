// V28: the block of glued panels, its blanks, the chain that is reckoned with it – Falko's own numbers of 23.12.2026, 22:08 and 22:22.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FBLOCK } from '../../src/fert/fert_block.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FBAHN } from '../../src/fert/fert_bahn.js';
import { FRAND } from '../../src/fert/fert_rand.js';
import { FABLAUF } from '../../src/fert/fert_ablauf.js';
import { FMBLOCK } from '../../src/fert/fert_mod_block.js';
import { FHANDW } from '../../src/fert/fert_hand.js';
import { FHALLE } from '../../src/fert/fert_halle.js';
import { FWAGEN } from '../../src/fert/fert_wagen.js';
const { abs } = Math;
const [KLEIN, MITTEL, GROSS] = FBLOCK.GROESSEN;

test('the three blocks as he makes them: panels, layers, slices', () => {
  const m = FBLOCK.plan(MITTEL);
  // „14 ungefähr von diesen 40 × 80 … 40 cm breit, 80 cm hoch, 25 cm, vielleicht 26 cm tief“, „bei den mittleren 3,3 cm“
  assert.deepEqual([m.platten, m.w, m.l, m.t, m.dicke, m.quer], [14, 400, 800, 252, 33, false]);
  const k = FBLOCK.plan(KLEIN); // „20 cm breit und 80 cm lang“
  assert.deepEqual([k.platten, k.w, k.t, k.dicke, k.quer], [17, 200, 306, 28, true]);
  // „50 cm breit und 80 cm lang“, so he thought on 23.12.; on 24.12., 16:22: „leider keine 80 cm … 2,20 Meter … durch 3“ – then the block is 73 cm high and gives two boards less
  const g = FBLOCK.plan(GROSS);
  assert.deepEqual([g.platten, g.w, g.l, g.t, g.dicke, g.quer], [17, 500, 731, 306, 38, false]);
  const kurz = FBLOCK.plan(GROSS, { laden: 'globus' });
  assert.deepEqual(
    [kurz.l, kurz.n, kurz.kauf.P.b],
    [800, 17, 600],
    'where one gets 80 × 60 the block is as high as the others'
  );
  for (const [B, P] of [
    [KLEIN, k],
    [MITTEL, m],
    [GROSS, g],
  ]) {
    // the rest on a wooden block: cut lower, but never into the screws in its foot
    const K = FBLOCK.plan(B, { klotz: true });
    assert.ok(K.n === P.n + 2 && K.n2 === P.n && K.rest >= FBLOCK.KLOTZ.schraube + 2 && K.uebrig === P.rest, B.id);
    assert.ok(FBLOCK.BAND.brett + FBLOCK.KLOTZ.h + K.rest >= FBLOCK.BAND.tief, 'and the blade gets there');
    // every blank really comes out of the block's height, and every cut lies where the blade of the small mill can be: standing on the ground, then on the board
    assert.equal(P.oben + P.n * P.hub + P.rest, P.l);
    const { hoch, tief, brett } = FBLOCK.BAND,
      zb = k => P.l - P.oben - k * P.hub + (k > P.n1 ? brett : 0);
    for (let i = 0; i <= P.n; i++) assert.ok(zb(i) <= hoch && zb(i) >= tief, `${B.id}: cut ${i} at ${zb(i)}`);
    assert.ok(zb(P.n1) - P.hub < tief && zb(P.n) - P.hub < tief, 'and not one more would go');
    assert.ok(Math.abs(P.halb - P.l / 2) < 80, '„ungefähr die Hälfte“');
    assert.ok(P.roh[0] >= B.l + 2 && P.roh[1] >= B.b + 2, 'there is something to trim off all round');
    assert.deepEqual(P.fertig, [B.l, B.b, B.h]);
    assert.ok(P.kilo > 30 && P.kilo < 90 && P.nutzen > 0.68 && P.nutzen < 0.8);
  }
  assert.deepEqual([k.n, m.n, g.n, k.n1, m.n1, g.n1], [23, 20, 15, 11, 10, 7]);
});

test('so many boards of every size: whole blocks', () => {
  const Q = FBLOCK.bedarf([
    { B: MITTEL, n: 30 },
    { B: GROSS, n: 0 },
    { B: KLEIN, n: 25 },
  ]);
  assert.deepEqual(
    Q.zeilen.map(z => [z.bloecke, z.gibt, z.uebrig, z.platten]),
    [
      [2, 40, 10, 28],
      [2, 46, 21, 34],
    ]
  );
  assert.deepEqual(Q.platten, [
    [200, 34],
    [400, 28],
  ]);
  // V33: what it costs: the panels of the shop, short ones without delivery
  assert.equal(Q.kauf.lieferung, 0);
  assert.ok(Math.abs(Q.kauf.eur - (34 * 10.95 + 28 * 21.95)) < 0.01, String(Q.kauf.eur));
});

test('smoked over night: about a centimetre and a half deep, the middle board dark all through', () => {
  assert.ok(FBLOCK.tief(12) > 13 && FBLOCK.tief(12) < 16);
  assert.ok(FBLOCK.durch(MITTEL.h) < FBLOCK.RAUCH);
  let v = -1;
  for (let h = 0; h <= 24; h++) {
    assert.ok(FBLOCK.dunkel(h) > v && FBLOCK.dunkel(h) <= 1);
    v = FBLOCK.dunkel(h);
  }
});

test('the story: chapters in their order, four hours in the press, a night in the box, the sanded board last before the oil', () => {
  // as today with clamps and by hand; pressed in the frame, the rest on a wooden block, then the router
  for (const B of FBLOCK.GROESSEN)
    for (const [rauch, presse, klotz] of [
      [false, 'zwingen', false],
      [true, 'rahmen', false],
      [true, 'zwingen', true],
      [false, 'rahmen', true],
    ]) {
      const zw = presse === 'zwingen',
        A = FBLOCK.ablauf(B, { rauch, presse, klotz, fraese: !zw }),
        id = A.schritte.map(s => s.id),
        w = {};
      assert.deepEqual(
        A.kapitel.map(k => k.id),
        ['leimen', 'saegen', 'fraesen', ...(rauch ? ['rauch'] : []), 'oel']
      );
      assert.equal(A.schritte.find(s => s.id === 'trocknen').min, 240);
      assert.equal(id.filter(q => /^scheibe-/.test(q)).length, A.P.n);
      assert.equal(id.filter(q => /^leim-/.test(q)).length, A.P.fugen);
      // the press is laid on, the stack held at the sides, only then the pressure comes on – and all that while the glue is open
      const L0 = [
        'leim-' + A.P.fugen,
        ...(zw ? ['ausrichten', 'auflegen'] : ['auflegen', 'ausrichten']),
        'pressen',
        'trocknen',
      ];
      assert.deepEqual(id.slice(id.indexOf(L0[0]), id.indexOf(L0[0]) + L0.length), L0);
      const erst = A.schritte.find(s => s.id === 'leim-1'),
        zu = A.schritte.find(s => s.id === 'pressen');
      assert.ok(zu.m0 - erst.m0 <= 11, `the first joint waits ${zu.m0 - erst.m0} minutes for the press`);
      assert.ok(zu.text.includes(zw ? 'Zwingen' : `${A.P.presse.nm} Newtonmetern`));
      // the last of it on its wooden block: two boards more
      assert.equal(id.includes('klotz'), klotz);
      if (klotz) assert.equal(id[id.indexOf('klotz') + 1], 'scheibe-' + (A.P.n2 + 1));
      assert.equal(A.P.n, FBLOCK.plan(B).n + (klotz ? 2 : 0));
      // as deep as the saw goes, out, the board, back onto it, on
      const S0 = ['scheibe-' + A.P.n1, 'tief', 'ausheben', 'brett', 'drauf', 'wieder', 'scheibe-' + (A.P.n1 + 1)];
      assert.deepEqual(id.slice(id.indexOf(S0[0]), id.indexOf(S0[0]) + S0.length), S0);
      if (rauch) {
        assert.equal(A.schritte.find(s => s.id === 'nacht').min, 960);
        assert.ok(id.indexOf('stapel') < id.indexOf('kiste') && id.indexOf('heraus') === id.indexOf('oelen') - 1);
      }
      assert.ok(A.d > 80 && A.d < 250, 'it does not take longer than one likes to look: ' + A.d);
      for (const s of A.schritte)
        assert.ok(s.text.length < 44 && s.tun && !/undefined|NaN/.test(s.text + s.tun), s.text);
      for (let t = 0; t <= A.d; t += 0.37) {
        FBLOCK.stelle(A, t, w);
        assert.ok(w.u >= 0 && w.u <= 1 && t >= w.s.t0 - 1e-9 && t <= w.s.t0 + w.s.d + 1e-9);
      }
      assert.equal(FBLOCK.stelle(A, A.d, w).s.id, 'fertig');
    }
});

test('the grain: a row for every panel, staves in it, not one gap', () => {
  for (const g of [...FBLOCK.GROESSEN, { l: 598, b: 400, h: 60 }, { l: 350, b: 260, h: 30 }]) {
    const B = FBRETT.ok(g),
      { L, w, t } = FBRETT.lagen(B),
      P = FBLOCK.plan(B);
    assert.equal(L.length, P.platten);
    assert.ok(Math.abs(L[0].v0 + t / 2) < 1e-9 && Math.abs(L[L.length - 1].v1 - t / 2) < 1e-9);
    for (const e of L) {
      assert.ok(e.stuecke[0].u0 <= -w / 2 && e.stuecke[e.stuecke.length - 1].u1 >= w / 2);
      e.stuecke.forEach((q, i) => i && assert.ok(Math.abs(q.u0 - e.stuecke[i - 1].u1) < 1e-9 && q.u1 - q.u0 > 13));
    }
    const Q = FBRETT.bild(B, 0.5),
      z = new Uint8ClampedArray(Q.W * 4);
    Q.zeile(Q.H >> 1, z);
    for (let i = 3; i < z.length; i += 4) assert.equal(z[i], 255);
  }
});

test('the router trims the sides: nothing of the rough rim stays, whatever the size', () => {
  for (const g of [
    ...FBLOCK.GROESSEN,
    { l: 598, b: 400, h: 60 },
    { l: 210, b: 130, h: 22 },
    { l: 450, b: 280, h: 40, ecke: 24 },
  ]) {
    const B = FBRETT.ok(g),
      P = FBAHN.programm(B),
      F = FRAND.neu(B, P.R);
    assert.ok(F.steht() > 0.95);
    let nachA = 0;
    for (const s of P.schritte) {
      if (s.art !== 'bahn') continue;
      if (s.wz === 'plan' || s.wz === 'kontur')
        for (let i = 1; i < s.P.length; i++) F.schnitt(s.seite, s.wz, s.P[i - 1], s.P[i], FBAHN.WZ[s.wz].r);
      if (s.id === 'kontur-A') nachA = F.steht();
    }
    assert.ok(nachA > 0.1 && nachA < 0.75, 'on the first side what lies beside the stop stays: ' + nachA);
    assert.ok(F.steht() < 1e-6, JSON.stringify([g, F.steht()]));
    // and it is worth the hand's work it spares: a few minutes, not a quarter of an hour
    const mehr = (P.maschine - FBAHN.programm(B, { rand: false }).maschine) / 60;
    assert.ok(mehr > 2 && mehr < 13, 'minutes for it: ' + mehr);
  }
});

test('the chain: what is done at the block is shared by its boards, smoking only where it is smoked', () => {
  const hell = FBRETT.ok(MITTEL),
    dunkel = FBRETT.ok(Object.assign({}, MITTEL, { holz: 'raeucher' }));
  const S = FABLAUF.STUFEN.map(s => FABLAUF.stufe(s.id, { B: dunkel }));
  for (let i = 1; i < S.length; i++) assert.ok(S[i].m < S[i - 1].m, S.map(j => j.m.toFixed(1)).join(' '));
  const J = S[0];
  // gluing and sawing are a few minutes a board, though both of them are at it: twenty share them
  assert.ok(J.S.platten.m + J.S.leimen.m + J.S.saegen.m < 9, String(J.S.leimen.m));
  assert.equal(J.S.leimen.p, 20);
  assert.equal(J.S.leimen.w, 240);
  assert.ok(J.S.raeuchern.da && J.S.raeuchern.w === 960);
  assert.ok(J.S.format.weg === 'schlitten' && S[1].S.format.weg === 'hobel' && S[2].S.format.W.cnc, 'today the table saw, then the whole block, then the router'); // prettier-ignore
  const K = FABLAUF.stufe('heute', { B: hell });
  assert.ok(!K.S.raeuchern.da && !K.gruppen.some(g => g.id === 'rauch') && J.gruppen.some(g => g.id === 'rauch'));
  assert.ok(J.tage === K.tage + 1);
  for (const j of [...S, K])
    for (const z of j.schritte) assert.ok(Number.isFinite(z.m) && Number.isFinite(z.a) && z.m >= 0, z.id);
  // every step has its words
  for (const s of FABLAUF.SCHRITTE)
    assert.ok(FABLAUF.BEI[s.id] && s.wege.length > 1 && FABLAUF.GRUPPEN.some(g => g.id === s.g), s.id);
  for (const s of FABLAUF.STUFEN)
    for (const q of FABLAUF.SCHRITTE)
      assert.ok(
        q.wege.some(w => w.k === s.wege[q.id]),
        s.id + ' ' + q.id
      );
});

test('box, table, press, clamps: made of whole triangles, the boards fit into the box', () => {
  const K = FMBLOCK.KISTE(12);
  for (const B of FBLOCK.GROESSEN)
    assert.ok(B.l / 1000 < K.d - 0.04 && B.b / 1000 < K.h - K.boden + 0.03 && B.h / 1000 < K.abstand * 0.55, B.id);
  for (const [n, N] of Object.entries({
    kiste: FMBLOCK.kiste({ n: 12 }),
    gross: FMBLOCK.kiste({ n: 24 }),
    tisch: FMBLOCK.tisch(0.4),
    klein: FMBLOCK.klein(0.4),
    anschlagZ: FMBLOCK.anschlagZ(0.4, 0.232),
    klotz: FMBLOCK.klotz(0.37, 0.22, 0.1),
    unten: FMBLOCK.unten(0.4),
    oben: FMBLOCK.oben(),
    stange: FMBLOCK.stange(0.778),
    klemme: FMBLOCK.klemme(),
    schluessel: FMBLOCK.schluessel(),
    anschlagBreit: FMBLOCK.anschlag(0.5, 0.286),
    zwinge: FMBLOCK.zwinge(0.37),
    unterlage: FMBLOCK.unterlage(0.62, 0.58, 0.018),
    anschlag: FMBLOCK.anschlag(0.4, 0.232),
    leiste: FMBLOCK.leiste(0.232),
    kanister: FMBLOCK.kanister(),
  }))
    for (const [k, g] of Object.entries(N))
      assert.ok(g.idx.length && g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite), n + ' ' + k);
});

// ---------------------------------------------------------------- V42: the wood is brought from place to place ----------------------------------------------------------------
for (const n of ['leim', 'saege', 'tisch', 'oel', 'laser', 'packen', 'arm', 'idee', 'teilen'])
  await import(`../../src/fert/fert_st_${n}.js`);
const DUNKEL = FBRETT.ok(Object.assign({}, MITTEL, { holz: 'raeucher', gravur: 'Ratscher' }));
// the story of one stage as the film tells it (gg/gg_fertigung_block.js)
function geschichte(we, { plane = false, fraese = we['planen-o'] === 'cnc' } = {}) {
  return FBLOCK.ablauf(DUNKEL, { rauch: true, presse: we.leimen === 'zwingen' ? 'zwingen' : 'rahmen', fraese, hobeln: we.format === 'hobel', hand: FHANDW.schritte(DUNKEL, we, () => 1), wege: we, plane, min: () => 1 }); // prettier-ignore
}
// … laid out beside the mill, with its trips; nah: the glue is put on right before the rails
function gelegt(st, o = {}) {
  const A = geschichte(st.wege, o),
    F = FHALLE.folge(A, st.wege),
    p = FHALLE.plan(F, { stufe: st.id, arm: st.wege.wenden === 'arm' }),
    nah = p.ort.leim.x === FHALLE.TISCH[0],
    am = ([x, y, az]) => ({ x, y, az }),
    weg = (a, b, was) => {
      const w = FHALLE.weg(p, a, b, { was });
      return w && { P: w.P, m: w.m, von: am(p.ort[a].wagen), nach: am(p.ort[b].wagen) };
    };
  FBLOCK.fahrten(A, {
    ort: FHALLE.ortVon,
    fraese: A.fraese && !!p.ort.fraese,
    weg: (a, b, was) => (was !== 'block' ? weg(a, b, was) : nah ? null : weg(a, 'vortisch', was)),
    holt: () => (nah || p.ort.leim.szene === 'rahmenpresse' ? null : weg('vortisch', 'leim', 'block')),
    dauer: f => FWAGEN.bahn(f).d,
    ueber: ['Die Werkstatt', 'So steht sie da.'],
  });
  return { A, p, nah };
}
test('from place to place somebody brings them: seven seconds at most, as many as there are, as they are by then', () => {
  for (const st of FABLAUF.STUFEN) {
    const { A, nah } = gelegt(st),
      S = A.schritte,
      T = S.filter(s => s.fahrt);
    assert.deepEqual([S[0].id, S[0].d, S[0].kap], ['ueberblick', 3, S[1].kap], st.id);
    assert.equal(new Set(S.map(s => s.id)).size, S.length, st.id + ': every step has a name of its own');
    // no gap in the time, no jump from one place to another without a trip between
    let t = 0,
      ort = null;
    for (const s of S) {
      assert.ok(abs(s.t0 - t) < 1e-9 && Number.isFinite(s.d) && s.d > 0, st.id + ' ' + s.id);
      t += s.d;
      if (s.fahrt && !s.fahrt.n) {
        // (the empty cart for the block is fetched where it does not wait beside the press)
        assert.ok(st.id === 'linie' && s.fahrt.was === 'block' && s.ort === ort && S[S.indexOf(s) + 1].fahrt.n === 1);
      } else if (s.fahrt) {
        assert.ok(
          s.fahrt.a === ort && s.fahrt.b !== ort && s.ort === s.fahrt.b,
          `${st.id} ${s.id}: ${ort} → ${s.fahrt.b}`
        );
        assert.ok(s.d >= 2 && s.d <= 7.001, `${st.id} ${s.id}: ${s.d} s`);
        if (s.fahrt.was !== 'arm') {
          assert.match(s.text, /^(Mit dem (Rollwagen|Plattenwagen)|Auf dem Hubwagen) /);
          assert.match(s.tun, s.fahrt.was === 'block' ? /Kilo rollen/ : /^\d+ m, \d+ (Bretter|Platten) auf einmal\.$/);
          assert.equal(s.fahrt.n, { bretter: A.P.n, platten: A.P.platten, block: 1 }[s.fahrt.was]);
        }
        assert.equal(s.kap, s.fahrt.b === 'fraese' ? 'fraesen' : S[S.indexOf(s) + 1].kap, 'it belongs to what follows');
      } else if (s.ort && ort && s.ort !== ort)
        assert.ok(
          nah && ort === 'leim' && s.ort === 'saege',
          `${st.id} ${s.id}: nobody brings it from ${ort} to ${s.ort}`
        ); // (two carry the block over)
      ort = s.ort || ort;
    }
    assert.ok(abs(A.d - t) < 1e-9 && t < 640, `${st.id}: ${t} s`);
    // raw behind the saw, never raw again once planed, dark behind the smoke, oiled to the end
    const zu = T.filter(s => s.fahrt.was === 'bretter').map(s => s.fahrt.zu),
      rang = { roh: 0, fein: 1, nass: 1, rauch: 2, oel: 3 };
    assert.equal(zu[0], 'roh', st.id);
    assert.ok(zu.every((z, i) => !i || rang[z] >= rang[zu[i - 1]]) && zu.at(-1) === 'oel', st.id + ' ' + zu);
    const nachRauch = T.find(s => s.fahrt.a === 'rauch');
    assert.equal(nachRauch.fahrt.zu, 'rauch', st.id);
    // the router waits at the end of the trip to it
    if (A.fraese) {
      const i = S.findIndex(s => s.fahrt && s.fahrt.b === 'fraese');
      assert.ok(
        S[i - 1].kap === 'saegen' && abs(A.halt - S[i].t0 - S[i].d) < 1e-9 && S[i + 1].fahrt.a === 'fraese',
        st.id
      );
      assert.equal(A.kapitel.find(k => k.id === 'fraesen').t0, S[i].t0);
      assert.ok(S[i + 1].fahrt.zu !== 'roh');
    }
  }
});
test('no cart for the panels: they are carried, four at a time, and no cart is on its way that nobody has', () => {
  for (const st of FABLAUF.STUFEN) {
    const { A, nah } = gelegt(st),
      T = A.schritte.filter(s => s.fahrt),
      L = T.filter(s => s.fahrt.a === 'platten'),
      f = L[0].fahrt,
      m = Math.max(1, Math.round(f.m));
    assert.equal(L.length, 1, st.id);
    if (st.wege.platten !== 'einzeln') {
      assert.deepEqual([f.was, f.n], ['platten', A.P.platten], st.id);
      continue;
    }
    assert.deepEqual([f.was, f.zu, f.n, f.b], ['arm', 'platten', 4, 'leim'], st.id);
    assert.equal(L[0].text, 'Die Platten zum Leimtisch tragen');
    assert.equal(A.P.platten, 14);
    assert.equal(L[0].tun, `${m} m, 14 Platten in vier Gängen.`);
    // every time there and back
    assert.ok(abs(L[0].min - 4 * (0.5 + f.m / 25)) < 0.051 && L[0].min > 2, String(L[0].min));
    assert.ok(!T.some(s => s.fahrt.was === 'platten') && nah && !T.some(s => s.fahrt.was === 'block'), st.id);
    // slower than with a few boards, and never longer than one watches
    assert.ok(L[0].d > FWAGEN.bahn({ ...f, zu: 'fein' }).d && L[0].d <= 7.001, String(L[0].d));
  }
});
test('today it stands under a sheet: that is taken off first, once, and only where it is used', () => {
  const heute = FABLAUF.STUFEN[0].wege,
    A = geschichte(heute, { plane: true }),
    ids = A.schritte.map(s => s.id),
    i = ids.indexOf('plane');
  assert.ok(i > ids.indexOf('stapel') && ids.filter(q => q === 'plane').length === 1 && /^trommel/.test(ids[i + 1]), ids.join(' ')); // prettier-ignore
  assert.ok(!geschichte(heute).schritte.some(s => s.id === 'plane'));
  assert.ok(!geschichte(FABLAUF.STUFEN[4].wege, { plane: true }).schritte.some(s => s.id === 'plane'));
});
test('the router is not set up yet: no trip to it, it waits behind the saw as before', () => {
  const st = FABLAUF.STUFEN.find(s => s.wege['planen-o'] === 'cnc'),
    A = geschichte(st.wege);
  FBLOCK.fahrten(A, {
    ort: s => (s.kap === 'leimen' ? 'leim' : s.kap === 'saegen' ? 'saege' : 'bank'),
    weg: () => null,
  });
  const k = A.kapitel.find(q => q.id === 'saegen');
  assert.ok(!A.schritte.some(s => s.fahrt || s.id === 'ueberblick') && abs(A.halt - k.t1) < 1e-9);
});
