// natur-tierchen: the things that bring animals into the garden (gbau/gb_mehr_tierchen.js) – nest box, feeder, heap of leaves, heap of stones,
// hedgehog's hut: meshes that face outwards and stay in their size, a plan that keeps the laws for every size and every choice, prices, hours,
// the adviser's words, the places they keep for birds. Pure, no browser.  Run: node --test viz3/test/unit/natur_tierchen_dinge.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERE2 } from '../../src/gbau/gb_mehr_tierchen.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import '../../src/gbau/gb_innen.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBPROJ } from '../../src/gbau/gb_projekte.js';
import { GTREIN } from '../../src/tiere/garten_tierchen_rein.js';

const FAELLE = TIERE2.DATEN.flatMap(e => {
  const T = GBKAT.typ(e.id),
    va = e.wahl ? e.wahl[0].opt.map(q => ({ [e.wahl[0].k]: q.id })) : [{}],
    G = [...T.gr.map(([, w, d, h]) => ({ w, d, h: h ?? e.h })), { w: T.lim.w[0], d: T.lim.d[0], h: T.lim.h[0] }, { w: T.lim.w[1], d: T.lim.d[1], h: T.lim.h[1] }];
  return va.flatMap(v => G.map(g => [e.id, { ...v, ...g }]));
});
const tag = (id, o) => id + ' ' + JSON.stringify(o);

test('five things, each in the library with a picture’s size, a word and a price', () => {
  assert.deepEqual(TIERE2.DATEN.map(e => e.id), ['nistkasten', 'futterhaus', 'laubhaufen', 'steinhaufen', 'igelhaus']);
  for (const e of TIERE2.DATEN) {
    const T = GBKAT.typ(e.id);
    assert.equal(T.gruppe, 'Garten und Ausstattung');
    assert.ok(T.text.length > 60 && T.text.length < 190 && !/\b(du|dein\w*)\b/i.test(T.text), e.id);
    assert.ok(GBPROJ.arbeit(GBBAU.build(e.id, {})) > 0, e.id + ' hours');
    // whom it brings: the plan's line names somebody
    assert.match(GTREIN.zeile(e.id, GTREIN.merkmale([{ typ: e.id, o: {} }]), {}).text, /^Hierher kommen: /, e.id);
  }
});

test('the meshes: finite, unit normals, faces outwards, inside their size, few enough triangles', () => {
  for (const [id, o] of FAELLE) {
    const B = GBBAU.build(id, o);
    let n = 0,
      falsch = 0;
    for (const p of B.parts) {
      assert.equal(p.t, 'netz');
      assert.ok(p.bt && p.ph >= 1 && p.kg > 0, tag(id, o) + ' ' + p.bt);
      assert.ok([p.pos, p.nor, p.c, p.tri].every(L => L.every(Number.isFinite)), tag(id, o));
      assert.ok(p.pos.length === p.nor.length && p.pos.length === p.c.length && p.tri.every(i => i < p.pos.length / 3), tag(id, o));
      for (let i = 0; i < p.nor.length; i += 3) assert.ok(Math.abs(Math.hypot(p.nor[i], p.nor[i + 1], p.nor[i + 2]) - 1) < 1e-6, tag(id, o) + ' ' + p.bt);
      for (let i = 0; i < p.pos.length; i += 3) {
        assert.ok(Math.abs(p.pos[i]) < B.o.w / 2 + 0.4 && Math.abs(p.pos[i + 1]) < B.o.d / 2 + 0.45, tag(id, o) + ' ' + p.bt + ' sticks out');
        assert.ok(p.pos[i + 2] > -0.3 && p.pos[i + 2] < B.o.h + 0.18, tag(id, o) + ' ' + p.bt + ' height ' + p.pos[i + 2]);
      }
      for (let i = 0; i < p.tri.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map(k => p.tri[i + k] * 3),
          u = [0, 1, 2].map(k => p.pos[b + k] - p.pos[a + k]),
          v = [0, 1, 2].map(k => p.pos[c + k] - p.pos[a + k]),
          q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        n++;
        // (blades of grass and straw are lit from above whichever way they bend)
        if (!/Einflug|Grün/.test(p.bt) && Math.hypot(...q) > 1e-9 && q[0] * p.nor[a] + q[1] * p.nor[a + 1] + q[2] * p.nor[a + 2] < 0) falsch++;
      }
    }
    assert.ok(falsch < n * 0.02, `${tag(id, o)}: ${falsch} of ${n} triangles face inwards`);
    assert.ok(n < 26000, `${tag(id, o)}: ${n} triangles`);
    // the same twice: a garden must not look different after every reload
    assert.equal(JSON.stringify(GBBAU.build(id, o).parts), JSON.stringify(B.parts), tag(id, o));
  }
});

test('the plans keep the laws in every size and for every choice; the numbers in the texts are the thing’s', () => {
  for (const [id, o] of FAELLE) {
    const B = GBBAU.build(id, o),
      W = GBWERK.planVon(B);
    assert.deepEqual(GBWERK.pruefe(B, W), [], tag(id, o));
    assert.ok(W.schritte.length >= 4, tag(id, o));
  }
  const text = (typ, o) => GBWERK.plan(typ, o).schritte.map(s => s.was).join(' ');
  assert.match(text('nistkasten', { fuer: 'blau' }), /27 mm/);
  assert.match(text('nistkasten', { fuer: 'halb' }), /halben Höhe/);
  assert.match(text('igelhaus', {}), /13 × 13 cm/);
  // what weighs a lot is carried by two
  assert.ok(GBWERK.plan('steinhaufen', {}).teile.some(t => t.kg > 25));
});

test('the list: every row has a price of its own; what the garden gives is free', () => {
  for (const e of TIERE2.DATEN) {
    const B = GBBAU.build(e.id, {});
    for (const r of GBLISTE.rows(B).fl) {
      const p = TIERE2.PREISE.filter(q => r.bez.startsWith(q[0]));
      assert.equal(p.length, 1, `${e.id}: ${r.bez}`);
      assert.equal(p[0][1] === 0, /Reisig|Laub/.test(r.bez), r.bez);
    }
  }
});

test('the adviser: a word for each, and it sees which way the thing looks', () => {
  const sagt = (typ, front) => TIERE2.rat(typ, GBBAU.build(typ, {}).o, front);
  for (const e of TIERE2.DATEN) for (const f of [0, 90, 135, 180, 270]) for (const [stufe, key, text, grund] of sagt(e.id, f)) assert.ok(['gut', 'tipp', 'hint'].includes(stufe) && key && text.length > 20 && grund.length > 80 && !/undefined|NaN/.test(text + grund), e.id);
  // the hole: east to south-east is right, the weather side is not
  assert.equal(sagt('nistkasten', 100)[0][0], 'gut');
  assert.equal(sagt('nistkasten', 270)[0][0], 'hint');
  // the sand: towards the sun
  assert.equal(sagt('steinhaufen', 180)[0][0], 'gut');
  assert.equal(sagt('steinhaufen', 0)[0][0], 'hint');
  // through the plan's own check: one of them placed, its word is there
  const it = { id: 1, typ: 'laubhaufen', x: 0, y: 0, az: 0, o: GBKAT.opts('laubhaufen', {}) };
  it.B = GBBAU.build(it.typ, it.o);
  const L = GBREGELN.check([it], {});
  assert.ok(JSON.stringify(L).includes('halbschattige Ecke'), JSON.stringify(L).slice(0, 300));
});

test('birds: the hole of the nest box and the rim of the feeder are where the mesh is', () => {
  assert.deepEqual(TIERE2.sitz('laubhaufen', {}), []);
  for (const [id, o] of FAELLE.filter(f => /nist|futter/.test(f[0]))) {
    const B = GBBAU.build(id, o),
      S = TIERE2.sitz(id, B.o);
    assert.equal(S.length, id === 'futterhaus' ? 6 : 1);
    for (const s of S) {
      assert.ok([s.x, s.y, s.z].every(Number.isFinite));
      let d = 9;
      for (const p of B.parts) if (/Rand|Vorderwand|Einflug/.test(p.bt)) for (let i = 0; i < p.pos.length; i += 3) d = Math.min(d, Math.hypot((p.pos[i] - s.x) * 0.6, p.pos[i + 1] - s.y, p.pos[i + 2] - s.z));
      assert.ok(d < 0.05, `${tag(id, o)} ${s.art}: ${d} m from the wood`);
    }
  }
  // what a planned thing keeps may leave out the defaults
  assert.ok(TIERE2.sitz('nistkasten', {}).every(s => Number.isFinite(s.z)));
});
