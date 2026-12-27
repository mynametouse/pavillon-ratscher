// V52: the workshop as a box of bricks. What a tick means (fert/fert_baukasten.js), is there room for it (fert/fert_aufstellen.js), which make (fert/fert_varianten.js), the page of one machine
// (fert/fert_lexikon.js) with its drawings (fert/fert_skizze.js).
// (Falko, 27.12.2026: „… mit Häkchen bestimmen, welche Maschinen aktiviert sind … was das jeweils auch kostet und was es an Zeit spart … wenn die Werkstatt zu klein wird, dann muss das natürlich angezeigt werden“)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)),
  SRC = path.join(HERE, '../../src');
for (const f of fs.readdirSync(path.join(SRC, 'fert'))) if (/^fert_st_\w+\.js$/.test(f)) await import(path.join(SRC, 'fert', f)); // prettier-ignore
const { FABLAUF } = await import('../../src/fert/fert_ablauf.js'),
  { FBK } = await import('../../src/fert/fert_baukasten.js'),
  { FSTELL } = await import('../../src/fert/fert_aufstellen.js'),
  { FVAR } = await import('../../src/fert/fert_varianten.js'),
  { FLEX } = await import('../../src/fert/fert_lexikon.js'),
  { FBRETT } = await import('../../src/fert/fert_brett.js'),
  { FHALLE } = await import('../../src/fert/fert_halle.js'),
  { FVORSCHLAG } = await import('../../src/fert/fert_vorschlag.js'),
  { FWERKST } = await import('../../src/fert/fert_werkstatt.js');
const B = FBRETT.ok({ l: 398, b: 250, h: 30, holz: 'raeucher', gravur: 'Ratscher', rille: true, unten: 'schweizer' }),
  E = { B },
  STUFEN = FWERKST.STUFEN.map(s => s.id);
const folge = wege => FVORSCHLAG.folge(B, wege, { E: { B, wege } });
// how the area „Werkstatt“ asks for it (gg/gg_werkbereich.js rechne)
function aufgabe(W, an) {
  const wege = FBK.wege(an, B),
    F = folge(wege),
    da = new Set(F.map(f => f.ort)),
    ruht = [...new Set(an.map(FBK.finde).filter(b => b.ort && b.typ && FHALLE.ORT[b.ort] && !da.has(b.ort)).map(b => b.ort))]; // prettier-ignore
  return FSTELL.aufgabe(W, F, { ruht, wege, dazu: an.includes('staub') ? ['staub'] : [] });
}
const stelle = (W, an, o = {}) => ((Q => ({ Q, P: FSTELL.stelle(Q, Object.assign({ basis: FSTELL.basis(W, an) }, o)) }))(aufgabe(W, an))); // prettier-ignore

test('the ticks of a ready stage are that stage: the same ways, minutes and euros', () => {
  for (const st of STUFEN) {
    const an = FBK.stufe(st),
      wege = FBK.wege(an, B),
      a = FABLAUF.rechne({ B, wege }),
      b = FABLAUF.rechne({ B, wege: FABLAUF.stufeVon(st).wege });
    assert.ok(Math.abs(a.m - b.m) < 0.01 && Math.abs(a.kosten.alles - b.kosten.alles) < 0.01, `${st}: ${a.m} ${b.m}`);
    assert.equal(FBK.name(an), st);
    // (in whatever order somebody sets them)
    assert.equal(FBK.name(an.slice().reverse()), st);
  }
});
test('every brick can be ticked and taken away again, with all it needs; what is fixed stays', () => {
  for (const st of STUFEN)
    for (const b of FBK.LISTE) {
      const an = FBK.stufe(st),
        neu = FBK.um(an, b.id);
      if (b.fest) {
        assert.ok(neu.includes(b.id), b.id);
        continue;
      }
      assert.equal(neu.includes(b.id), !an.includes(b.id), `${st} ${b.id}`);
      for (const id of neu) for (const n of FBK.finde(id).braucht || []) assert.ok(neu.includes(n), `${id} braucht ${n}`);
      assert.equal(new Set(neu).size, neu.length, 'nothing twice');
      const J = FABLAUF.rechne({ B, wege: FBK.wege(neu, B) });
      assert.ok(J.m > 10 && J.m < 200 && J.kosten.alles > 15 && J.kosten.alles < 400, `${st} ${b.id}: ${J.m} min, ${J.kosten.alles} €`); // prettier-ignore
    }
});
test('what is ticked last is what one sees at work', () => {
  // (Falko: „ob ich zum Beispiel den Block mit dem Handhobel nutze oder nicht, oder ob ich diese Rillen mit V-Nut reinsäge oder nicht“)
  const w = id => FBK.wege(FBK.mit(FBK.stufe('heute'), id), B);
  assert.equal(w('block').format, 'hobel');
  assert.equal(w('vnut').kante, 'vnut');
  assert.equal(w('fraesplatz').rille, 'platz');
  assert.equal(w('tauch').oelen, 'tauch');
  assert.equal(w('fraese')['planen-o'], 'cnc');
});
test('what a tick is worth: minutes, euros, what is to be bought for it, after how many boards it is paid', () => {
  const an = FBK.stufe('heute'),
    J = FABLAUF.rechne({ B, wege: FBK.wege(an, B) });
  for (const b of FBK.LISTE.filter(q => !q.fest)) {
    const q = FBK.wirkung(E, an, b.id, { J, hat: [] });
    assert.ok([q.m, q.eur, ...q.kauf].every(Number.isFinite), b.id);
    assert.ok(q.kauf[0] >= 0 && q.kauf[1] >= q.kauf[0], b.id + JSON.stringify(q.kauf));
    // (what one has is not bought)
    if (b.da) assert.equal(FBK.preis(b.id)[1], 0, b.id);
  }
  // the drum's fine sanding spares ten minutes and more, and costs a few belts
  const g = FBK.wirkung(E, an, 'glatt', { J, hat: [] });
  assert.ok(g.m > 8 && g.kauf[1] < 80, JSON.stringify(g));
});
test('the router is worth more when nobody only watches it', () => {
  const an = FBK.stufe('halb'),
    ohne = FBK.ohne(an, 'nebenher'),
    A1 = FBK.aufgabe(E, an, {}),
    A2 = FBK.aufgabe(E, ohne, {}),
    a = FABLAUF.rechne(A1),
    b = FABLAUF.rechne(A2);
  assert.ok(an.includes('nebenher') && ohne.includes('fraese') && !ohne.includes('nebenher'));
  assert.ok(A2.zusehen && !A1.zusehen);
  assert.ok(Math.abs(b.m - a.m - a.cnc.min) < 0.6, `${a.m} ${b.m} ${a.cnc.min}`);
  assert.ok(b.proTag < a.proTag);
});
test('the shopping list: only what is ticked and not there yet', () => {
  assert.deepEqual(FBK.kauf(FBK.stufe('heute'), []).L, []);
  const an = FBK.stufe('fraesplatz'),
    K = FBK.kauf(an, []),
    K2 = FBK.kauf(an, ['fraesplatz']);
  assert.ok(K.L.length > 3 && K.eur[0] < K.eur[1]);
  assert.ok(!K2.L.some(q => q.id === 'fraesplatz') && K2.eur[1] < K.eur[1]);
});
test('a ready stage stands as it was laid out: everything dry, nothing in the way of anything', () => {
  for (const W of FWERKST.LISTE)
    for (const st of STUFEN.filter(s => FWERKST.geht(W, s))) {
      const { P } = stelle(W, FBK.stufe(st), { fertig: true });
      assert.deepEqual([P.neu, P.stoesst, W.hof ? [] : P.nass], [[], {}, []], `${W.id} ${st}`);
      const L = FWERKST.lageVon(W, st);
      for (const [id, p] of Object.entries(P.L)) if (L[id]) assert.deepEqual(p, L[id], `${W.id} ${st} ${id}`);
    }
});
test('one machine more finds its place, or it is said that there is none', () => {
  for (const W of FWERKST.LISTE)
    for (const id of ['trommel', 'fraesplatz', 'tisch', 'fraese', 'staub', 'gross', 'tauch']) {
      const an = FBK.mit(FBK.stufe('heute'), id),
        { Q, P } = stelle(W, an),
        ort = FBK.finde(id).ort;
      assert.ok(P.L[ort] || P.stoesst[ort], `${W.id}: ${id}`);
      for (const [k, p] of Object.entries(P.L)) {
        assert.ok(p.every(Number.isFinite), `${W.id} ${id} ${k}`);
        // what was moved for it stands free
        if (!P.neu.includes(k) || P.stoesst[k]) continue;
        const ohne = Object.assign({}, P.L);
        delete ohne[k];
        assert.ok(!FSTELL.prueft(Q, ohne, k, p, P.nass.includes(k)), `${W.id} ${id}: ${k} ${FSTELL.prueft(Q, ohne, k, p, P.nass.includes(k))}`); // prettier-ignore
      }
    }
});
test('too much for the hall: something stands in the rain, a roof more takes it in', () => {
  const an = ['fraesplatz', 'fraese', 'tisch', 'gross', 'tauch', 'spitzen', 'regal', 'packen', 'plattenwagen', 'staub'].reduce((l, id) => FBK.mit(l, id), FBK.stufe('heute')); // prettier-ignore
  let nass = 0,
    trocken = 0;
  for (const W of FWERKST.LISTE.filter(q => q.bau.length)) {
    const { P } = stelle(W, an),
      n = P.nass.length + Object.keys(P.stoesst).length;
    nass += n;
    for (const a of FSTELL.anbauten(W)) {
      const Q = stelle(FSTELL.mitDach(W, [a.id]), an).P;
      trocken += Math.max(0, n - Q.nass.length - Object.keys(Q.stoesst).length);
      assert.ok(Q.nass.length + Object.keys(Q.stoesst).length <= n, `${W.id} ${a.id}: a roof never makes it worse`);
    }
  }
  assert.ok(nass > 0, 'all of it nowhere fits into one hall');
  assert.ok(trocken > 0, 'a roof more helps');
});
test('what somebody moves by hand stays where he puts it', () => {
  const W = FWERKST.finde('lang'),
    an = FBK.stufe('heute'),
    { P } = stelle(W, an, { fertig: true }),
    q = P.L.kreis.slice();
  q[2] = (q[2] + 180) % 360;
  const R = stelle(W, an, { hand: { kreis: q } }).P;
  assert.deepEqual(R.L.kreis, q);
});
test('every make has its words and its price, the first one is the one the plan reckons with', () => {
  for (const b of FBK.LISTE)
    for (const [i, g] of FVAR.gruppen(b.id).entries()) {
      assert.ok(g.name && g.L.length > 1, b.id);
      assert.equal(FVAR.wahl(b.id, {})[i].id, g.L[0].id, `${b.id} ${g.id}`);
      for (const v of g.L) {
        assert.ok(v.name && v.satz, `${b.id} ${g.id} ${v.id}`);
      }
    }
  assert.deepEqual(FVAR.sauber({ quatsch: 1, fraesplatz: { spannen: 'gibt es nicht' } }), {});
  assert.ok(!FVAR.anders('fraesplatz', undefined));
});
test('the small router costs a fifth and works longer; the reckoning knows it', () => {
  const an = FBK.stufe('halb'),
    r = v => FABLAUF.rechne(FBK.aufgabe(E, an, { var: { fraese: { groesse: v } } })),
    [p, k] = ['portal', 'klein'].map(r);
  assert.ok(k.proTag < p.proTag, `${k.proTag} ${p.proTag}`);
  assert.ok(FBK.preis('fraese', { groesse: 'klein' })[1] < FBK.preis('fraese', { groesse: 'portal' })[1] / 3);
});
test('the page of every machine and knack: what for, power, how one uses it, links that lead somewhere, drawings that can be drawn', () => {
  const J = FABLAUF.rechne({ B, wege: FBK.wege(FBK.stufe('fraesplatz'), B) });
  let bilder = 0;
  for (const b of FBK.LISTE) {
    const K = FLEX.karte(b.id, J, {});
    assert.ok(K.worum && K.worum.length > 30, b.id);
    assert.ok(K.benutzen.length || K.aufbau.length || K.achten.length, `${b.id}: how`);
    for (const k of K.kaufen) assert.match(k.url, /^https:\/\/[^\s"]+$/, `${b.id} ${k.name}`);
    if (K.plan) assert.ok(K.plan.std > 0 && K.plan.teile.length > 1 && Math.abs(K.plan.teile.reduce((n, t) => n + (t[1] || 0), 0) - K.plan.eur) < 0.51, `${b.id}: the parts are its price`); // prettier-ignore
    for (const s of [...K.bilder.map(q => q.svg), ...K.gruppen.flatMap(g => g.L.map(v => v.svg))].filter(Boolean)) {
      bilder++;
      assert.match(s, /^<svg [^>]*viewBox="[\d. -]+"/, b.id);
      assert.doesNotMatch(s, /NaN|undefined|null/, b.id);
      const [, , w, h] = s.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
      for (const m of s.matchAll(/<text[^>]* x="([\d.-]+)" y="([\d.-]+)"/g)) assert.ok(+m[1] >= -1 && +m[1] <= w + 1 && +m[2] >= 0 && +m[2] <= h + 1, `${b.id}: a word outside its drawing`); // prettier-ignore
    }
  }
  assert.ok(bilder >= 14, `${bilder} drawings`);
});
