// V65: the trolley is loaded and unloaded by hand (fert/fert_laden.js): every blank goes from the pile onto the trolley, with many of them in a time lapse the step names; the first board off the
// trolley at every machine, the last one back onto it before the trolley rolls on. No minute of the work is added or lost by that, the router still takes over where it did.
// (Falko, 25.12.2026, 0:17: „… es muss mit richtigen Werkzeugprozessen und so weiter von einer Prozessstelle zur nächsten kommen“)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src');
for (const f of fs.readdirSync(path.join(SRC, 'fert'))) if (/^fert_st_\w+\.js$/.test(f)) await import(path.join(SRC, 'fert', f)); // prettier-ignore
const { FLADEN } = await import('../../src/fert/fert_laden.js'),
  { FBLOCK } = await import('../../src/fert/fert_block.js'),
  { FHALLE } = await import('../../src/fert/fert_halle.js'),
  { FHANDW } = await import('../../src/fert/fert_hand.js'),
  { FABLAUF } = await import('../../src/fert/fert_ablauf.js'),
  { FBRETT } = await import('../../src/fert/fert_brett.js');
const STUFEN = [...FABLAUF.STUFEN, ...(FABLAUF.NEBEN || [])],
  BRETTER = [
    { l: 298, b: 198, h: 25 },
    { l: 398, b: 250, h: 30, holz: 'raeucher', gravur: 'Ratscher' },
    { l: 498, b: 300, h: 35 },
  ];
function vorher(st, b) {
  const wege = FABLAUF.passend(FABLAUF.stufeVon(st).wege),
    B = FBLOCK.brett(FBRETT.ok(Object.assign({ rille: true, unten: 'schweizer' }, b)), wege),
    fraese = wege['planen-o'] === 'cnc',
    A = FBLOCK.ablauf(B, { rauch: B.holz === 'raeucher', presse: wege.leimen === 'zwingen' ? 'zwingen' : 'rahmen', hobeln: /^(hobel|fein)$/.test(wege.format), fraese, hand: FHANDW.schritte(B, wege, () => 1), wege, min: () => 1, plane: true, schutz: true }), // prettier-ignore
    plan = FHALLE.plan(FHALLE.folge(A, wege), { stufe: st, arm: wege.wenden === 'arm' }),
    O = plan.ort;
  if (!O.vortisch) O.vortisch = { wagen: [-2.7, 0.94, 90] };
  FBLOCK.fahrten(A, {
    ort: FHALLE.ortVon,
    fraese: fraese && !!O.fraese,
    weg: (a, b2, was) => {
      if (was === 'block') return null;
      const w = O[a] && O[b2] && FHALLE.weg(plan, a, b2, { was });
      return w && { P: w.P, m: w.m, von: { x: 0, y: 0, az: 0 }, nach: { x: 0, y: 0, az: 0 } };
    },
    dauer: () => 5,
    ueber: ['', ''],
  });
  return { A, plan };
}
const minuten = A => A.schritte.reduce((n, s) => n + (s.min || 0), 0);
test('the pile at the mill: every board once, one after the other, and the time lapse is as fast as the step says', () => {
  for (const n of [1, 2, 3, 4, 5, 8, 14, 20, 27, 42]) {
    const T = FLADEN.takt(n);
    assert.equal(
      T.L.reduce((m, g) => m + g[3], 0),
      n,
      `${n} boards`
    );
    T.L.forEach((g, i) => {
      assert.ok(g[1] > g[0] && (!i || Math.abs(g[0] - T.L[i - 1][1]) < 1e-9) && g[2] === (i ? T.L[i - 1][2] + T.L[i - 1][3] : 0), `${n}: carry ${i}`); // prettier-ignore
    });
    assert.ok(T.d < 8, `${n} boards take ${T.d.toFixed(1)} s to watch`);
    // the factor is honest: so many boards at the pace of the first two, in the time they get
    if (n > 2) assert.ok(Math.abs(((n - 2) * FLADEN.ECHT) / (T.d - T.ab) - T.mal) <= 0.5, `${n}: ${T.mal}`);
    // nothing comes twice, nothing goes back
    let vorher = { liegt: 0, weg: 0 };
    for (let t = 0; t <= T.d + 0.01; t += 0.02) {
      const q = FLADEN.lage(T, t),
        da = `${n} boards, ${t.toFixed(2)} s`;
      assert.ok(q.liegt >= vorher.liegt && q.weg >= vorher.weg && q.weg >= q.liegt && q.weg <= n, da);
      // what is off the pile and not on the trolley is in his hands
      assert.equal(q.hat, q.weg > q.liegt, da);
      vorher = q;
    }
    assert.deepEqual([vorher.liegt, vorher.weg], [n, n], `${n}: all of them lie on the trolley`);
  }
});
test('at every place the first board comes off the trolley by hand and the last one goes back, in every ready-made workshop', () => {
  for (const { id: st } of STUFEN)
    for (const b of BRETTER) {
      const { A } = vorher(st, b),
        alt = A.schritte.map(s => s.id),
        m0 = minuten(A),
        halt = A.halt,
        nachWem = halt === undefined ? null : A.schritte.findLast(s => Math.abs(s.t0 + s.d - halt) < 1e-6),
        wer = `${st} ${b.l}`;
      FLADEN.dazu(A, FBLOCK.zeiten);
      const S = A.schritte;
      assert.deepEqual(S.filter(s => !s.laden).map(s => s.id), alt, `${wer}: the steps of the film are still there, in their order`); // prettier-ignore
      assert.ok(Math.abs(minuten(A) - m0) < 1e-9, `${wer}: no minute more, no minute less`);
      assert.equal(new Set(S.map(s => s.id)).size, S.length, `${wer}: every step has a name of its own`);
      S.forEach((s, i) => assert.ok(Math.abs(s.t0 - (i ? S[i - 1].t0 + S[i - 1].d : 0)) < 1e-6, `${wer}: ${s.id} follows on`)); // prettier-ignore
      assert.ok(Math.abs(S.at(-1).t0 + S.at(-1).d - A.d) < 1e-6, wer);
      if (nachWem) assert.ok(Math.abs(nachWem.t0 + nachWem.d - A.halt) < 1e-6, `${wer}: the router takes over after ${nachWem.id}`); // prettier-ignore
      const L = S.filter(s => s.laden);
      // (in the line an arm and a belt take the boards off the trolley: there only the pile is left to do by hand)
      assert.ok(L.length >= (st === 'linie' ? 1 : 4) && L[0].laden.art === 'stapel', `${wer}: the blanks from the mill, then the places: ${L.length}`); // prettier-ignore
      for (const s of L) {
        const i = S.indexOf(s),
          q = s.laden,
          sagt = `${wer}: ${s.id} (${q.art} ${q.bei || ''})`,
          v = S.slice(0, i).findLast(z => z.fahrt),
          n = S.slice(i).find(z => z.fahrt);
        assert.ok(q.n > 0 && s.d > 1.5 && s.d < 8.5 && s.text && s.tun && s.kap, sagt);
        if (q.art === 'stapel') {
          assert.equal(S[i - 1].id, 'stapel', sagt);
          assert.ok(
            n === S[i + 1] && n.fahrt.was === 'bretter' && n.fahrt.n === q.n,
            `${sagt}: then they roll away, all ${q.n}`
          );
          assert.equal(/so schnell/.test(s.tun), FLADEN.takt(q.n).mal > 1, `${sagt}: it says that it is faster`);
        } else if (q.art === 'holt') {
          assert.ok(v && v.fahrt.b === q.ort && v.fahrt.n === q.n && v.fahrt.zu === q.zu, `${sagt}: from the trolley that has just come`); // prettier-ignore
          assert.equal(S[i + 1].id, q.bei, sagt);
          assert.ok(s.tun.includes(` ${S[i + 1].serie ? q.n - 1 : q.n} `), `${sagt}: it says how many there are`);
        } else {
          assert.ok(n && n.fahrt.a === q.ort && n.fahrt.n === q.n && n.fahrt.zu === q.zu, `${sagt}: onto the trolley that leaves next`); // prettier-ignore
          assert.equal(S[i - 1].id, q.bei, sagt);
        }
      }
      // never twice to the same table without going back in between
      let auf = null;
      for (const s of S) {
        if (s.fahrt) auf = null;
        if (s.laden && s.laden.art === 'holt') {
          assert.equal(auf, null, `${wer}: ${s.id}`);
          auf = s.laden.ort;
        }
      }
    }
});
test('his way with the board: short, round the furniture, through a gap that is as wide as he is', () => {
  const R = [
      [0, 1, 0, 1, 0.9],
      [1.4, 2.4, 0, 1, 0.9],
      [0.4, 0.6, -1, -0.8, 0.05], // (a cable duct: he steps over it)
    ],
    frei = (P, r) => {
      for (let i = 1; i < P.length; i++)
        for (let k = 0; k <= 60; k++) {
          const x = P[i - 1][0] + ((P[i][0] - P[i - 1][0]) * k) / 60,
            y = P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * k) / 60;
          for (const q of R) if (q[4] > 0.15) assert.ok(Math.hypot(Math.max(q[0] - x, x - q[1], 0), Math.max(q[2] - y, y - q[3], 0)) > r, `${x.toFixed(2)} ${y.toFixed(2)}`); // prettier-ignore
        }
    };
  // nothing in between: straight on
  assert.deepEqual(FLADEN.weg(R, [0.5, -0.4], [2, -0.4]), [[0.5, -0.4], [2, -0.4]]); // prettier-ignore
  // round the corner of a table
  const P = FLADEN.weg(R, [-0.6, 0.5], [0.5, 1.6]);
  assert.ok(P.length === 3 && FLADEN.lang(P) < 1.9, JSON.stringify(P));
  frei(P, 0.2);
  // between two tables 40 cm apart: sideways through there, not all the way round
  const Q = FLADEN.weg(R, [1.2, -0.7], [1.2, 1.7]);
  assert.ok(FLADEN.lang(Q) < 2.5, JSON.stringify(Q));
  frei(Q, 0.1);
  // close to a table he works at: that one does not keep him from going
  const T = FLADEN.weg(R, [0.5, 1.12], [0.5, -0.5]);
  assert.ok(T && FLADEN.lang(T) < 3.4, JSON.stringify(T));
  frei(T.slice(1, -1).length ? T : [], 0.07);
});
