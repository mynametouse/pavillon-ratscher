// V65: goggles, ear defenders and dust mask (fert/fert_schutz.js): nobody at a running machine without them, nobody at the glue, the oil or the parcels with them, and the board with the hooks
// stands in nobody's way – today beside the lean-to and in every one of the ready-made workshops
// (Falko, 26.12.2026: „Ja, bitte achte genaustens auf Details und Umsetzbarkeit und jegliche Zwischenschritte“)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src');
for (const f of fs.readdirSync(path.join(SRC, 'fert'))) if (/^fert_st_\w+\.js$/.test(f)) await import(path.join(SRC, 'fert', f)); // prettier-ignore
const { FSCHUTZ } = await import('../../src/fert/fert_schutz.js'),
  { FBLOCK } = await import('../../src/fert/fert_block.js'),
  { FLADEN } = await import('../../src/fert/fert_laden.js'),
  { FHALLE } = await import('../../src/fert/fert_halle.js'),
  { FHANDW } = await import('../../src/fert/fert_hand.js'),
  { FABLAUF } = await import('../../src/fert/fert_ablauf.js'),
  { FBRETT } = await import('../../src/fert/fert_brett.js'),
  { FSTATION } = await import('../../src/fert/fert_station.js'),
  { FWERKST } = await import('../../src/fert/fert_werkstatt.js');
const STUFEN = [...FABLAUF.STUFEN, ...(FABLAUF.NEBEN || [])],
  BRETTER = [
    { l: 298, b: 198, h: 25 },
    { l: 398, b: 250, h: 30, holz: 'raeucher', gravur: 'Ratscher' },
    { l: 498, b: 300, h: 35 },
  ];
// the story of a stage with its trips over the plan p (null: laid out by the film itself)
function geschichte(st, b, p = null) {
  const wege = FABLAUF.passend(FABLAUF.stufeVon(st).wege),
    B = FBLOCK.brett(FBRETT.ok(Object.assign({ rille: true, unten: 'schweizer' }, b)), wege),
    fraese = wege['planen-o'] === 'cnc',
    A = FBLOCK.ablauf(B, { rauch: B.holz === 'raeucher', presse: wege.leimen === 'zwingen' ? 'zwingen' : 'rahmen', hobeln: /^(hobel|fein)$/.test(wege.format), fraese, hand: FHANDW.schritte(B, wege, () => 1), wege, min: () => 1, plane: true, schutz: true }), // prettier-ignore
    plan = p || FHALLE.plan(FHALLE.folge(A, wege), { stufe: st, arm: wege.wenden === 'arm' }),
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
  // (as in the film: first the hands at the trolley, then the gear)
  FLADEN.dazu(A, FBLOCK.zeiten);
  FSCHUTZ.dazu(A, FBLOCK.zeiten);
  return { A, plan, B, wege };
}
const LAUT = /^(teilen|hobeln|gerade|scheibe-\d+|trommel-[ou]|fein-[ou]|saeumen|fase|rille|schweizer|g120|k\d+)$/;
test('every scene of the film is known: loud, dusty or quiet', () => {
  // (whoever adds one with a motor says so in FSCHUTZ)
  const laut = ['formatsaege', 'breitband', 'breitbandfein', 'schiene', 'lohn', 'fraestisch', 'fraeskante', 'nachschleifen', 'feingang', 'arm_schleif', 'blockrund', 'vnut', 'feld', 'scheibeteilen', 'handfraes'], // prettier-ignore
    da = FSTATION.L.filter(d => FSCHUTZ.braucht({ szene: d.id, id: d.id + ':x', kap: d.kap }) > 0).map(d => d.id);
  assert.deepEqual(da.sort(), laut.sort());
});
test('no machine runs before goggles and ear defenders are on, the hand-held sander has the mask besides; at glue, water, oil and parcels all of it hangs on its hook', () => {
  for (const { id: st } of STUFEN)
    for (const b of BRETTER) {
      const { A } = geschichte(st, b),
        wer = `${st} ${b.l}`;
      let an = [null, null];
      for (const [i, s] of A.schritte.entries()) {
        const sagt = `${wer}: ${s.id}`;
        assert.ok(Array.isArray(s.schutz) && s.schutz.length === 2, sagt);
        // (what the step says is what the ones before have done)
        for (const p of [0, 1]) if (s.schutz[p]) assert.ok(an[p] && Object.keys(s.schutz[p]).every(k => an[p][k]), `${sagt}: something is on that nobody has put on`); // prettier-ignore
        if (s.schutzt) {
          an = s.schutz.map((w, p) => {
            const L = s.schutzt.wer[p];
            if (!L) return w && { ...w };
            assert.ok(L.length > 0 && new Set(L).size === L.length, sagt);
            const n = { ...w };
            for (const k of L) {
              assert.equal(!!n[k], !s.schutzt.an, `${sagt}: ${k} twice`);
              if (s.schutzt.an) n[k] = true;
              else delete n[k];
            }
            return Object.keys(n).length ? n : null;
          });
          continue;
        }
        an = s.schutz.map(w => w && { ...w });
        const n = FSCHUTZ.braucht(s);
        if (LAUT.test(s.id)) assert.ok(n > 0, sagt);
        if (n > 0) assert.ok(an[0].brille && an[0].ohr, `${sagt}: without`);
        if (n > 1) assert.ok(an[0].maske, `${sagt}: no mask`);
        // (all round the mill and at both ends of the drum sander there are two)
        if (/^(gerade|scheibe-|trommel-|fein-)/.test(s.id)) assert.ok(an[1] && an[1].brille && an[1].ohr, `${sagt}: his brother without`); // prettier-ignore
        if (n < 0) assert.deepEqual(an, [null, null], `${sagt}: still on`);
        if (i) assert.ok(!(A.schritte[i - 1].schutzt && !A.schritte[i - 1].schutzt.an && n > 0), `${sagt}: off for nothing`); // prettier-ignore
      }
      assert.deepEqual(an, [null, null], `${wer}: at the end`);
      // (never on, off, on again without anything between; no glove anywhere)
      const S = A.schritte.filter(s => s.schutzt);
      assert.ok(S.length >= 2 && S.length <= 8, `${wer}: ${S.length}`);
      for (const s of S) assert.ok(s.d > 1.8 && s.d < 6.5 && s.min === 0 && s.text && s.tun, `${wer}: ${s.id} ${s.d}`);
    }
});
test('the film grows by less than a twentieth, the minutes of a board not at all', () => {
  for (const { id: st } of STUFEN) {
    const { A } = geschichte(st, BRETTER[1]),
      mehr = A.schritte.reduce((n, s) => n + (s.schutzt ? s.d : 0), 0);
    assert.ok(mehr < 0.05 * (A.d - mehr), `${st}: ${mehr.toFixed(1)} s of ${A.d.toFixed(0)}`);
    assert.equal(
      A.min,
      A.schritte.filter(s => !s.schutzt).reduce((n, s) => n + s.min, 0),
      st
    );
    // (times and chapters are reckoned anew, the place where it hands over to the router with them)
    let t = 0;
    for (const s of A.schritte) (assert.ok(Math.abs(s.t0 - t) < 1e-6, s.id), (t += s.d));
    if (A.fraese) assert.ok(A.schritte.some(s => Math.abs(s.t0 + s.d - A.halt) < 1e-6 && (s.id === 'stapel' || (s.fahrt && s.fahrt.b === 'fraese'))), st); // prettier-ignore
  }
});
test('first the mask, then the glasses, then the ear defenders; back the other way; at the hand-worked place he does not put them on twice', () => {
  const { A } = geschichte('fraesplatz', BRETTER[1]),
    an = A.schritte.filter(s => s.schutzt);
  for (const s of an) for (const L of s.schutzt.wer) if (L) assert.deepEqual(L, FSCHUTZ.AUF.filter(k => L.includes(k)).sort((a, b) => (s.schutzt.an ? 1 : -1) * (FSCHUTZ.AUF.indexOf(a) - FSCHUTZ.AUF.indexOf(b)))); // prettier-ignore
  for (const s of A.schritte) for (const g of s.griffe || []) assert.ok(!/^(auf|ab)$/.test(g[0]), `${s.id}: ${g}`);
  assert.ok(A.schritte.some(s => /^handfraes:/.test(s.id)));
  // each thing in its time, one after the other, never two in one hand
  for (const s of an)
    for (const i of [0, 1]) {
      const g = FSCHUTZ.griffe(s.schutzt, i);
      let t = g.von;
      for (const [, a, b] of g.L) (assert.ok(a >= t - 1e-9 && b > a + 0.8, s.id), (t = b));
      assert.ok(!g.L.length || g.bis <= s.d + 1e-9, s.id);
    }
});
test('the hooks: nothing hangs in anything else, all within reach of him it belongs to', () => {
  const H = [0, 1].flatMap(i => ['brille', 'ohr', 'maske'].map(k => ({ i, k, p: FSCHUTZ.haken(i, k) }))),
    HALB = { ohr: [0.152, 0.05], brille: [0.075, 0.022], maske: [0.092, 0.06] };
  for (const [n, a] of H.entries()) {
    const [x, y] = FSCHUTZ.STEH(a.i);
    assert.ok(Math.hypot(a.p[0] - x, a.p[1] - y) < 0.62 && a.p[2] > 1.1 && a.p[2] < 1.6, `${a.k} ${a.i}`);
    assert.ok(Math.abs(a.p[0]) + HALB[a.k][0] < FSCHUTZ.BRETT.w / 2 + 0.03, `${a.k} ${a.i} beside the board`);
    for (const b of H.slice(n + 1)) {
      const w = HALB[a.k][0] + HALB[b.k][0] - Math.abs(a.p[0] - b.p[0]),
        h = HALB[a.k][1] + HALB[b.k][1] - Math.abs(a.p[2] - b.p[2]);
      assert.ok(w < 0.012 || h < 0.012, `${a.k} ${a.i} in ${b.k} ${b.i}: ${w.toFixed(3)} ${h.toFixed(3)}`);
    }
  }
});
// ---------------------------------------------------------------- where it stands ----------------------------------------------------------------
const trifft = (a, b, g = 0) => a[0] < b[1] + g && a[1] > b[0] - g && a[2] < b[3] + g && a[3] > b[2] - g;
function fuss(q, [a, b, c, d]) {
  const s = Math.round(Math.sin((q.az * Math.PI) / 180)),
    k = Math.round(Math.cos((q.az * Math.PI) / 180)),
    E = [[a, c], [b, d]].map(([x, y]) => [q.x + x * k + y * s, q.y - x * s + y * k]); // prettier-ignore
  return [Math.min(E[0][0], E[1][0]), Math.max(E[0][0], E[1][0]), Math.min(E[0][1], E[1][1]), Math.max(E[0][1], E[1][1])]; // prettier-ignore
}
function steht(wer, plan, A, dach, tore) {
  const q = FSCHUTZ.platz(plan, A, dach, tore);
  assert.ok(q, `${wer}: no place for it`);
  const { w, d } = FSCHUTZ.BRETT,
    k = fuss(q, [-w / 2, w / 2, -d / 2, d / 2]);
  for (const e of plan.L) {
    if (e.aussen) continue;
    for (const r of e.moebel) assert.ok(!trifft(k, r), `${wer}: in ${e.id}`);
    for (const r of e.frei) assert.ok(!trifft(k, r, -0.05), `${wer}: on the floor of ${e.id}`);
  }
  for (const s of A.schritte) {
    if (!s.fahrt || !s.fahrt.P) continue;
    // the cart as it is really pushed, and whoever goes behind it
    const P = s.fahrt.P;
    for (let i = 1; i < P.length; i++)
      for (let u = 0; u <= 1; u += 0.1) {
        const x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u,
          y = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u;
        assert.ok(!trifft(k, [x - 0.27, x + 0.27, y - 0.27, y + 0.27]), `${wer}: ${s.id} runs over it`);
      }
  }
  return q;
}
test('the board stands beside the mill, in nobody’s way: on the lawn beside the lean-to, for every stage and every size', () => {
  for (const { id: st } of STUFEN)
    for (const b of BRETTER) {
      const { A, plan } = geschichte(st, b);
      steht(`${st} ${b.l}`, plan, A);
    }
});
// from the garden into the frame of the mill of a workshop
const rein = P => {
  const [o, ex, ey] = [P.hin(0, 0), P.hin(1, 0), P.hin(0, 1)];
  return (x, y) => [ex, ey].map(e => (x - o[0]) * (e[0] - o[0]) + (y - o[1]) * (e[1] - o[1]));
};
// its rooms (all but the open yard)
function daecher(W, P) {
  const R = rein(P);
  return Object.entries(FWERKST.raeume(W))
    .filter(([k]) => k !== 'Hof')
    .map(([, r]) => {
      const [a, b] = [R(r[0], r[2]), R(r[1], r[3])];
      return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, az: 0, w: Math.abs(b[0] - a[0]), d: Math.abs(b[1] - a[1]) };
    });
}
// its gate: the floor that stays free there, and the middle of it two metres outside (GGFHALLE.tore, .draussen)
function tore(W, P) {
  const R = rein(P);
  return W.bau
    .filter(b => b.o.sv === 'tor')
    .map(({ o, m, w }) => {
      const [a, b] = FWERKST.torFeld(o),
        r = FWERKST.lege([a, b, o.d / 2 - 0.5, o.d / 2 + 2.2], m, w),
        v = FWERKST.lege([(a + b) / 2, (a + b) / 2, o.d / 2 + 2, o.d / 2 + 2], m, w),
        [c, e] = [R(r[0], r[2]), R(r[1], r[3])];
      return { feld: [Math.min(c[0], e[0]), Math.max(c[0], e[0]), Math.min(c[1], e[1]), Math.max(c[1], e[1])], vor: R(v[0], v[2]) }; // prettier-ignore
    });
}
test('… and in every ready-made workshop, for every equipment it has room for: never in its gate, and dry but where the hall is full', () => {
  const VOLL = ['ell ideen', 'lang ideen'];
  let eng = 0,
    n = 0;
  for (const W of FWERKST.LISTE)
    for (const { id: st } of FWERKST.STUFEN) {
      if (!FWERKST.geht(W, st)) continue;
      const wer = `${W.id} ${st}`,
        wege = FABLAUF.passend(FABLAUF.stufeVon(st).wege),
        F = FHALLE.folge(geschichte(st, BRETTER[1]).A, wege),
        P = FWERKST.plan(W, st, wege, F),
        { A } = geschichte(st, BRETTER[1], P.plan),
        T = tore(W, P),
        q = steht(wer, P.plan, A, daecher(W, P), T.map(t => t.feld)); // prettier-ignore
      n++;
      if (q.eng) eng++;
      assert.equal(q.dach, !VOLL.includes(wer), `${wer}: ${JSON.stringify(q)}`);
      assert.ok(q.m < 7.6, `${wer}: ${q.m} m`);
      const { w, d } = FSCHUTZ.BRETT,
        k = fuss(q, [-w / 2, w / 2, -d / 2, d / 2]);
      for (const t of T) {
        assert.ok(!trifft(k, t.feld), `${wer}: in the gate`);
        // (the two come in through it: from the trolley at the mill one gets there on foot)
        assert.ok(FHALLE.gehweit(P.plan, P.plan.ort.saege.wagen)(t.vor) < 12, `${wer}: no way to the gate`);
      }
    }
  assert.ok(n >= 20 && eng <= n / 3, `${eng} of ${n} only just`);
});
