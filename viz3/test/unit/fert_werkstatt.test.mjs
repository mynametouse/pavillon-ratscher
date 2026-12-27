// V44: the ready-made workshops (fert/fert_werkstatt.js): every place of the film has its floor, no way is blocked, nothing stands in a tree, the prices keep Falko's 10.000 €
// (25.12.2026: „Bäume stehen in der Werkstatt … Alles ist sehr unrealistisch geplant, das darf nicht sein.“)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)),
  SRC = path.join(HERE, '../../src');
// (the steps of the story register themselves)
for (const f of fs.readdirSync(path.join(SRC, 'fert'))) if (/^fert_st_\w+\.js$/.test(f)) await import(path.join(SRC, 'fert', f)); // prettier-ignore
const { FHALLE } = await import('../../src/fert/fert_halle.js'),
  { FABLAUF } = await import('../../src/fert/fert_ablauf.js'),
  { FBRETT } = await import('../../src/fert/fert_brett.js'),
  { FVORSCHLAG } = await import('../../src/fert/fert_vorschlag.js'),
  { FWERKST } = await import('../../src/fert/fert_werkstatt.js'),
  { FPLATZ } = await import('../../src/fert/fert_platz.js'),
  { FWBILD } = await import('../../src/fert/fert_werkstatt_bild.js'),
  { FWBAU } = await import('../../src/fert/fert_werkstatt_bau.js'),
  { GBBAU } = await import('../../src/gbau/gb_bau.js'),
  { GBKAT } = await import('../../src/gbau/gb_katalog.js'),
  { GBBUDGET } = await import('../../src/gbau/gb_budget.js'),
  { GBLISTE } = await import('../../src/gbau/gb_liste.js'),
  { SITE } = await import('./hilfe_vor.mjs');
const B = FBRETT.ok({ l: 398, b: 250, h: 30, holz: 'raeucher', gravur: 'Ratscher', rille: true, unten: 'schweizer' }),
  wegeVon = st => FABLAUF.stufeVon(st).wege,
  FOLGE = Object.fromEntries(FWERKST.STUFEN.map(s => [s.id, FHALLE.folge(FVORSCHLAG.geschichte(B, wegeVon(s.id), { E: { B, wege: wegeVon(s.id) } }), wegeVon(s.id))])); // prettier-ignore
const FAELLE = FWERKST.LISTE.flatMap(W => FWERKST.STUFEN.filter(s => FWERKST.geht(W, s.id)).map(s => ({ W, st: s.id, F: FOLGE[s.id], name: W.id + ' ' + s.id }))); // prettier-ignore
const drin = (r, R, g = 0.02) => r[0] >= R[0] - g && r[1] <= R[1] + g && r[2] >= R[2] - g && r[3] <= R[3] + g;
const ueber = (a, b) =>
  Math.min(Math.min(a[1], b[1]) - Math.max(a[0], b[0]), Math.min(a[3], b[3]) - Math.max(a[2], b[2]));
const inP = (p, P) => {
  let r = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > p[1] !== P[j][1] > p[1] && p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; // prettier-ignore
  return r;
};
// the furniture of every place of the story, in the drawing: [{ id, M: [[x0, x1, y0, y1, h] …] }]
function orte({ W, st, F }) {
  const L = FWERKST.lageVon(W, st);
  return [...new Set(F.map(f => f.ort))].filter(id => L[id]).map(id => ({ id, M: FWERKST.szenen(id, F).flatMap(S => S.moebel.map(r => [...FWERKST.lege(r, L[id], L[id][2]), r[4]])) })); // prettier-ignore
}
test('jede Werkstatt hat jeden Platz des Films, und zwar in einem ihrer Räume', () => {
  for (const c of FAELLE) {
    const L = FWERKST.lageVon(c.W, c.st),
      R = Object.values(FWERKST.raeume(c.W));
    // (the mill of the small one stands half under the lean-to, half in the yard before it, as today)
    if (c.W.alt) R.push([c.W.hof[0], c.W.hof[1], FWERKST.unterstand(c.W)[2], c.W.hof[3]]);
    for (const f of c.F) assert.ok(L[f.ort], `${c.name}: ${f.ort} fehlt`);
    for (const o of orte(c)) {
      if (o.id === 'rauch') continue; // (the smoke belongs outside)
      for (const r of o.M)
        assert.ok(
          R.some(q => drin(r, q, 0.13)),
          `${c.name}: ${o.id} ${r} steht in keinem Raum`
        );
    }
  }
});
// v51 (Falko, 27.12.2026: „Außerdem ist die angedockte garage mit satteldach bei einer werkstatt mit pultdach sowie anderen dachformen der werkstatt an vielen stellen luftoffen wodurch die
// warme luft des werkstattofens verfliegen würde.“)
test('v51: wo ein Ofen steht, bleibt die Wärme drin – keine offene Seite, keine Fuge, und in die Garage geht es durch einen Rahmen', () => {
  for (const c of FAELLE) {
    const ofen = FWERKST.lageVon(c.W, c.st).ofen;
    if (!ofen) continue;
    const R = FWERKST.raeume(c.W),
      in_ = Object.keys(R).find(k => drin([ofen[0] - 0.1, ofen[0] + 0.1, ofen[1] - 0.1, ofen[1] + 0.1], R[k]));
    assert.ok(/^(Halle|Garage)/.test(in_), `${c.name}: der Ofen steht in ${in_}`);
    // (in the garage: it keeps its own two leaves)
    if (/^Garage/.test(in_)) {
      assert.equal(FWERKST.durch(c.W), false, c.name);
      continue;
    }
    const H = c.W.bau.find(b => Math.abs(ofen[0] - b.m[0]) < b.o.w / 2 && Math.abs(ofen[1] - b.m[1]) < b.o.d / 2),
      L = GBBAU.build('werkschuppen', H.o).facts.luft;
    assert.equal(L.alle, 0, `${c.name}: offen sind ${JSON.stringify(L)}`);
    if (!FWERKST.durch(c.W)) continue;
    // the gate of the garage stands before the way through, a hand's breadth from the wall: the frame reaches over
    const G = c.W.garage,
      spalt = G[0] - 2 - (H.m[0] + H.o.w / 2);
    assert.equal(G[2], 270, c.name + ': ihr Tor schaut zur Halle');
    assert.ok(Math.abs(G[1] - H.m[1]) < 0.01, `${c.name}: Tor und Durchgang um ${G[1] - H.m[1]} m versetzt`);
    assert.ok(spalt > 0.05 && spalt < 0.17, `${c.name}: ${spalt.toFixed(2)} m zwischen den Wänden`);
  }
});
test('nichts steht in etwas anderem, auch nicht in einer Wand', () => {
  // (v51, Falko: „teilweise überlappen sich in den filmen auch immernoch maschinen“ – what stands outside as well: generator, barrow, the mower that has left the garage, the pallet with
  // the wood at the fence)
  const DRAUSSEN = { aggregat: [0.4, 0.4], karre: [0.45, 0.75] },
    HOLZ = [-9.75, -7.65, -40.6, -38.5];
  for (const c of FAELLE) {
    const O = orte(c),
      L = FWERKST.lageVon(c.W, c.st),
      WAND = FWERKST.waende(c.W);
    for (const [k, [b, t]] of Object.entries(DRAUSSEN))
      if (L[k]) O.push({ id: k, M: [L[k][2] % 180 ? [L[k][0] - t, L[k][0] + t, L[k][1] - b, L[k][1] + b, 1] : [L[k][0] - b, L[k][0] + b, L[k][1] - t, L[k][1] + t, 1]] }); // prettier-ignore
    O.push({ id: 'maeher', M: [[...FWERKST.maeher(c.W), 1]] }, { id: 'holz', M: [[...HOLZ, 1]] });
    for (const [i, a] of O.entries()) {
      for (const r of a.M) for (const w of WAND) assert.ok(ueber(r, w) < 0.09, `${c.name}: ${a.id} in der Wand ${w}`);
      for (const b of O.slice(i + 1)) {
        if ([a.id, b.id].sort().join() === 'leim,saege') continue; // (one place: the block is only tipped over)
        for (const r of a.M) for (const q of b.M) assert.ok(ueber(r, q) < 0.09, `${c.name}: ${a.id} in ${b.id}`);
      }
    }
  }
});
test('der Rollwagen wartet auf derselben Seite der Wand wie sein Platz', () => {
  const quert = (a, b, r) => {
    let t0 = 0,
      t1 = 1;
    for (const i of [0, 1]) {
      const d = b[i] - a[i];
      if (Math.abs(d) < 1e-9) {
        if (a[i] < r[i * 2] || a[i] > r[i * 2 + 1]) return false;
        continue;
      }
      const u = (r[i * 2] - a[i]) / d,
        v = (r[i * 2 + 1] - a[i]) / d;
      t0 = Math.max(t0, Math.min(u, v));
      t1 = Math.min(t1, Math.max(u, v));
    }
    return t0 < t1;
  };
  for (const c of FAELLE)
    for (const o of orte(c)) {
      const p = FWERKST.lageVon(c.W, c.st)[o.id],
        w = FWERKST.szenen(o.id, c.F)[0].wagen,
        a = FWERKST.lege([w[0], w[0], w[1], w[1]], p, p[2]),
        m = o.M[0];
      for (const r of FWERKST.waende(c.W)) assert.ok(!quert([a[0], a[2]], [(m[0] + m[1]) / 2, (m[2] + m[3]) / 2], r), `${c.name}: ${o.id}, der Wagen steht hinter einer Wand`); // prettier-ignore
    }
});
test('V52: wer arbeitet, steht in keiner Wand; kein Wagen wartet in etwas anderem', () => {
  const karre = w => (w[2] % 180 === 90 ? [w[0] - 0.55, w[0] + 0.55, w[1] - 0.32, w[1] + 0.32] : [w[0] - 0.32, w[0] + 0.32, w[1] - 0.55, w[1] + 0.55]), // prettier-ignore
    n360 = a => ((a % 360) + 360) % 360,
    steht = s => {
      const quer = Math.abs((n360(s.az || 0) % 180) - 90) < 45;
      return quer ? [s.x - s.d / 2, s.x + s.d / 2, s.y - s.w / 2, s.y + s.w / 2] : [s.x - s.w / 2, s.x + s.w / 2, s.y - s.d / 2, s.y + s.d / 2]; // prettier-ignore
    };
  for (const c of FAELLE) {
    const L = FWERKST.lageVon(c.W, c.st);
    for (const id of new Set(c.F.map(f => f.ort)))
      if (L[id])
        for (const S of FWERKST.szenen(id, c.F))
          for (const w of FWERKST.waende(c.W)) assert.ok(ueber(FWERKST.lege(S.leute, L[id], L[id][2]), w) < 0.06, `${c.name}: ${id}, da arbeitet jemand in der Wand`); // prettier-ignore
    const { plan: P } = FWERKST.plan(c.W, c.st, wegeVon(c.st), c.F),
      M = P.L.flatMap(e => e.moebel.map(r => [e.id, r])).concat(P.sperr.map(s => ['Möbel oder Wand', steht(s)])),
      wagen = P.L.filter(e => !e.aussen).map(e => [e.id, e.wagen]).concat(Object.entries(P.park).filter(e => e[1]).map(e => ['Ecke ' + e[0], e[1]])); // prettier-ignore
    for (const [id, w] of wagen) for (const [q, r] of M) assert.ok(ueber(karre([w[0], w[1], n360(w[2])]), r) < 0.04, `${c.name}: der Wagen von ${id} steht in ${q}`); // prettier-ignore
  }
});
test('jeder Weg der Geschichte ist frei', () => {
  for (const c of FAELLE) {
    const P = FWERKST.plan(c.W, c.st, wegeVon(c.st), c.F);
    assert.ok(P.wege.length >= 7, `${c.name}: ${P.wege.length} Wege`);
    for (const w of P.wege) assert.ok(w.frei, `${c.name}: ${w.von} → ${w.nach} ist verstellt`);
    // (V52: and with some room to spare: however the grid of the search lies – in the garden it lies differently, with every tree it knows)
    for (const [i, j] of [[0, 0], [1, 2], [2, 1]]) {
      const q = Object.assign({}, P.plan, { sperr: [...P.plan.sperr, { x: -20 - i * 0.04, y: -8.5 - j * 0.04, w: 0.1, d: 0.1, az: 0 }] }); // prettier-ignore
      let a = null;
      for (const f of c.F) {
        if (!q.ort[f.ort] || q.ort[f.ort].aussen) continue;
        const z = a && a !== f.ort && FHALLE.weg(q, a, f.ort);
        assert.ok(!z || z.frei, `${c.name}: ${a} → ${f.ort} geht nur eben so`);
        a = f.ort;
      }
    }
    assert.ok(P.m < 130, `${c.name}: ${P.m.toFixed(0)} m`);
  }
});
test('der Film findet jeden Platz an dem Ding, das für ihn aufgestellt ist, und stellt kein zweites hinein', () => {
  // (V49: in der Halle mit Giebeldach lag der Leim auf dem Tisch für die Platten, darin stand noch der Leimtisch; gg/gg_fertigung_halle.js fragt nach dem Nächsten an der Säge zuerst)
  for (const c of FAELLE) {
    const L = FWERKST.lageVon(c.W, c.st),
      wege = wegeVon(c.st),
      heute = f => ['saege', 'trommel', 'kreis'].includes(f.ort),
      // (the film begins at the gluing table, before anybody fetches a panel)
      F = [{ ort: 'leim', szene: 'film', weg: '' }, ...c.F].filter(f => !heute(f)),
      weit = d => Math.hypot(d.x - L.saege[0], d.y - L.saege[1]),
      D = FWERKST.sachen(c.W, c.st, c.F, wege)
        .dinge.map((d, i) => ({
          key: i + ' ' + d.typ,
          typ: d.typ,
          o: GBKAT.typ(d.typ) ? GBKAT.opts(d.typ, d.o) : {},
          x: d.x,
          y: d.y,
          az: d.w,
        })) // prettier-ignore
        .sort((a, b) => weit(a) - weit(b)),
      S = FPLATZ.suche(F, wege, D),
      plan = { ort: {} };
    for (const [id, p] of Object.entries(L)) plan.ort[id] = { x: p[0], y: p[1], az: p[2] };
    for (const id of new Set(F.filter(f => FPLATZ.dinge(f, wege).length).map(f => f.ort))) {
      const q = S.fest[id],
        p = plan.ort[id];
      assert.ok(q, `${c.name}: ${id} nicht gefunden`);
      assert.ok(Math.hypot(q.x - p.x, q.y - p.y) < 0.02, `${c.name}: ${id} liegt bei ${q.key}`);
      assert.ok(Math.abs(((q.az - p.az + 540) % 360) - 180) < 1, `${c.name}: ${id} steht verdreht`);
    }
    assert.deepEqual(FPLATZ.stelle(plan, F, wege, S.dinge).map(e => e.ort + ' ' + e.typ), [], c.name + ': doppelt'); // prettier-ignore
  }
});
test('Halle, Garage und Hof liegen im Grundstück, in keinem Stamm und in keinem Haus', () => {
  const andere = SITE.buildings.filter(b => b.key !== 'werkstatt' && b.key !== 'garage');
  for (const W of FWERKST.LISTE) {
    const T = [...W.bau.map(b => FWERKST.lege([-b.o.w / 2, b.o.w / 2, -b.o.d / 2, b.o.d / 2], b.m, b.w)), FWERKST.lege([-2, 2, -2, 2], W.garage, W.garage[2])]; // prettier-ignore
    if (W.alt) T.push(FWERKST.unterstand(W));
    for (const r of T) {
      for (const p of [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]]) assert.ok(inP(p, SITE.boundary), `${W.id}: ${p} außerhalb`); // prettier-ignore
      for (const t of SITE.trees) assert.ok(!(t[0] > r[0] - 0.4 && t[0] < r[1] + 0.4 && t[1] > r[2] - 0.4 && t[1] < r[3] + 0.4), `${W.id}: Baum bei ${t[0]}, ${t[1]}`); // prettier-ignore
      for (const b of andere) for (const p of b.foot) assert.ok(!(p[0] > r[0] && p[0] < r[1] && p[1] > r[2] && p[1] < r[3]), `${W.id}: ${b.key}`); // prettier-ignore
      assert.ok(r[3] < -28, `${W.id}: hinten am Rand`);
    }
    // … and none of its own buildings stands in another one
    for (const [i, a] of T.entries()) for (const b of T.slice(i + 1)) assert.ok(ueber(a, b) < 0.02, `${W.id}: Bauten ineinander`); // prettier-ignore
  }
});
test('was an den Wänden steht, nimmt keinem Platz den Boden', () => {
  for (const c of FAELLE) {
    const M = FWERKST.moebel(c.W, c.st, c.F),
      O = orte(c);
    assert.ok(M.length >= 6, `${c.name}: ${M.length} Stücke`);
    for (const m of M) {
      assert.ok(m.text.length > 12);
      if (m.z > 0.5) continue;
      for (const o of O) for (const r of o.M) assert.ok(ueber(m.r, r) < 0.03, `${c.name}: ${m.d} in ${o.id}`);
    }
  }
});
test('die größte bleibt mit eigenem Holz unter 10.000 €, die kleine kostet fast nichts', () => {
  const eur = W => W.bau.reduce((s, b) => s + GBLISTE.summe(GBBAU.build('werkschuppen', GBKAT.opts('werkschuppen', GBBUDGET.solide('werkschuppen', b.o)))).eigen, 0); // prettier-ignore
  const E = Object.fromEntries(FWERKST.LISTE.map(W => [W.id, eur(W)]));
  assert.equal(E.umzug, 0);
  for (const [k, v] of Object.entries(E)) assert.ok(v < 8500, `${k}: ${v.toFixed(0)} €`); // (garage, slabs, stove and power come on top: under 1.500 €)
  assert.ok(E.scheune < E.lang, 'offen ist billiger als zu');
});
test('der Plan zeigt jeden Platz mit seiner Nummer und nennt ihn daneben', () => {
  for (const c of FAELLE) {
    const Q = FWERKST.plan(c.W, c.st, wegeVon(c.st), c.F),
      M = FWERKST.moebel(c.W, c.st, c.F);
    for (const ebene of ['weg', 'lager', 'strom']) {
      const s = FWBILD.svg(c.W, c.st, Q, M, { ebene });
      assert.ok(!/NaN|undefined|Infinity/.test(s), `${c.name} ${ebene}`);
      const L = FWBILD.liste(c.W, c.st, c.F, M, ebene);
      assert.ok(L.length >= 4 && L.every(q => q.name && q.text), `${c.name} ${ebene}: ${JSON.stringify(L.find(q => !q.text))}`); // prettier-ignore
    }
    const n = (FWBILD.svg(c.W, c.st, Q, M, {}).match(/class="fv-nr"/g) || []).length;
    assert.equal(n, FWBILD.liste(c.W, c.st, c.F, M, 'weg').length, c.name);
  }
});
test('der Aufbau geht der Reihe nach, am Ende steht alles', () => {
  for (const W of FWERKST.LISTE) {
    const E = FWBAU.etappen(W, 'heute'),
      F = FOLGE.heute,
      D = FWERKST.sachen(W, 'heute', F, wegeVon('heute')).dinge;
    assert.equal(E[0].id, 'platz');
    assert.equal(E[E.length - 1].id, 'einrichten');
    assert.ok(
      E.every(e => e.tage > 0 && e.leute >= 1 && e.text.length > 30),
      W.id
    );
    let n = -1;
    for (const e of E) {
      const k = D.filter(d => FWBAU.stand(e.id).teil(d)).length;
      assert.ok(k >= n, `${W.id} ${e.id}: es wird weniger`);
      n = k;
    }
    assert.equal(n, D.length, W.id);
  }
});
test('1000 Bretter im Jahr zu zweit: heute rund 90 Tage, mit Fräse rund 30', () => {
  const t = st => FWERKST.ziel(FABLAUF.rechne({ B, wege: wegeVon(st) }).m, 1000, 2).tage;
  assert.ok(t('heute') > 75 && t('heute') < 105, t('heute'));
  assert.ok(t('halb') > 22 && t('halb') < 40, t('halb'));
});
test('V52: wie weit der kleine Ofen reicht – ungedämmt ein gutes Dutzend Grad, gedämmt auch bei Frost', () => {
  for (const W of FWERKST.LISTE) {
    const w = FWERKST.waerme(W, 'heute');
    assert.ok(w && w.grad >= 10 && w.grad <= 22 && w.gradD > 40 && w.eur[0] >= 400 && w.eur[1] <= 2500, JSON.stringify(w));
    assert.equal(w.raum, /umzug|scheune/.test(W.id) ? 'Garage' : 'Halle', W.id);
  }
});
test('V52: auch was gerade niemand braucht, steht in nichts anderem; am Ofen liegt kein Karton', () => {
  const FUSS = { ofen: [-0.35, 0.35, -0.35, 0.35], schrank: [-0.55, 0.55, -0.25, 0.25], trocken: [-0.6, 0.6, -0.3, 0.3] };
  for (const c of FAELLE) {
    const L = FWERKST.lageVon(c.W, c.st),
      O = orte(c),
      fuss = Object.keys(FUSS)
        .filter(k => L[k])
        .map(k => [k, FWERKST.lege(FUSS[k], L[k], L[k][2])]),
      M = [...O.flatMap(o => o.M.map(r => [o.id, r])), ...fuss, ...FWERKST.waende(c.W).map(r => ['Wand', r])];
    for (const k of ['trommel', 'kreis'])
      if (L[k] && !O.some(o => o.id === k))
        for (const q of FWERKST.szenen(k, [])[0].moebel) for (const [n, r] of M) assert.ok(ueber(FWERKST.lege(q, L[k], L[k][2]), r) < 0.02, `${c.name}: ${k} steht in ${n}`); // prettier-ignore
    const ofen = fuss.find(f => f[0] === 'ofen'),
      packen = O.find(o => o.id === 'ende');
    if (ofen && packen) for (const r of packen.M) assert.ok(ueber(ofen[1], r) < -0.55, `${c.name}: der Karton liegt ${(-ueber(ofen[1], r)).toFixed(2)} m neben dem Ofen`); // prettier-ignore
  }
});
