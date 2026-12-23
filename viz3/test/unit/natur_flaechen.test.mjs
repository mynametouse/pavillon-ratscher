// natur-flaechen: what stands where in a free bed or meadow (gbau/gb_pflanzung.js), the plants through the year (gbau/gb_gruen.js), the types
// (gbau/gb_flaeche.js) – the rules a good gardener plants by, without a browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBGRUEN } from '../../src/gbau/gb_gruen.js';
import { GBPFLANZUNG } from '../../src/gbau/gb_pflanzung.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';

const form = (w, d, k) => GBFORM.kurve(GBFORM.rund(w, d, k, { wellig: 0.13 }), true, 0.2),
  BEETE = [
    [5.2, 2.8, 3],
    [8, 3.4, 7],
    [3, 1.8, 11],
    [12, 5, 2],
  ],
  STILE = Object.keys(GBPFLANZUNG.STILE),
  A = GBGRUEN.ARTEN;
const alle = f => {
  for (const [w, d, k] of BEETE)
    for (const s of STILE) f(GBPFLANZUNG.beet(form(w, d, k), s, { k }), form(w, d, k), s, `${s} ${w} × ${d}`);
};

test('every plant stands inside the outline, five to ten to the square metre, the same every time', () => {
  alle((B, P, s, n) => {
    const F = GBFORM.inhalt(P),
      je = B.pflanzen.length / F;
    assert.ok(je > 4.5 && je < 13, `${n}: ${je.toFixed(1)} per m²`);
    for (const p of B.pflanzen) assert.ok(GBFORM.drin(P, p.x, p.y), `${n}: ${p.art} outside`);
  });
  const a = GBPFLANZUNG.beet(form(5.2, 2.8, 3), 'stauden', { k: 3 }),
    b = GBPFLANZUNG.beet(form(5.2, 2.8, 3), 'stauden', { k: 3 });
  assert.deepEqual(a.pflanzen, b.pflanzen);
});

test('low at the edge, tall in the middle', () => {
  alle((B, P, s, n) => {
    const h = p => A[p.art].h,
      mitte = L => L.reduce((t, p) => t + h(p), 0) / Math.max(1, L.length),
      fest = B.pflanzen.filter(p => p.g !== -1),
      rand = fest.filter(p => p.d < 0.35),
      innen = fest.filter(p => p.d > Math.max(0.5, B.D * 0.6));
    if (innen.length < 3) return;
    assert.ok(
      mitte(innen) > mitte(rand) + 0.2,
      `${n}: ${mitte(rand).toFixed(2)} at the edge, ${mitte(innen).toFixed(2)} inside`
    );
    assert.ok(rand.filter(p => h(p) <= 0.55).length >= rand.length * 0.8, `${n}: something tall stands at the edge`);
  });
});

test('seen from one side: what is tall stands behind', () => {
  const P = form(7, 2.6, 5),
    B = GBPFLANZUNG.beet(P, 'stauden', { k: 5, hinten: [0, 1] }),
    fest = B.pflanzen.filter(p => p.g !== -1),
    m = L => L.reduce((t, p) => t + A[p.art].h, 0) / Math.max(1, L.length);
  assert.ok(m(fest.filter(p => p.y > 0.3)) > m(fest.filter(p => p.y < -0.3)) + 0.15);
});

test('groups, not a mixture: most kinds stand three, five or seven together; neighbours have room', () => {
  alle((B, P, s, n) => {
    const G = new Map();
    for (const p of B.pflanzen) if (p.g !== -1) G.set(p.g, [...(G.get(p.g) || []), p]);
    for (const L of G.values()) assert.equal(new Set(L.map(p => p.art)).size, 1, `${n}: a group of several kinds`);
    const zu = [...G.values()].filter(L => L.length >= 3).reduce((t, L) => t + L.length, 0),
      fest = B.pflanzen.filter(p => p.g !== -1);
    assert.ok(zu >= fest.length * 0.45, `${n}: only ${zu} of ${fest.length} in groups of three and more`);
    for (let i = 0; i < fest.length; i++)
      for (let j = i + 1; j < fest.length; j++) {
        const a = fest[i],
          b = fest[j],
          d = Math.hypot(a.x - b.x, a.y - b.y);
        assert.ok(
          d > 0.1 + 0.18 * Math.min(A[a.art].b, A[b.art].b),
          `${n}: ${a.art} and ${b.art} ${d.toFixed(2)} m apart`
        );
      }
  });
});

test('no rows and no grid: the directions from plant to nearest plant are spread all round', () => {
  alle((B, P, s, n) => {
    const F = new Array(12).fill(0),
      L = B.pflanzen.filter(p => p.g !== -1);
    if (L.length < 40) return;
    for (const p of L) {
      let b = null,
        bd = 1e9;
      for (const q of L) {
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (q !== p && d < bd) {
          bd = d;
          b = q;
        }
      }
      F[Math.floor((((Math.atan2(b.y - p.y, b.x - p.x) + Math.PI) % Math.PI) / Math.PI) * 12) % 12]++;
    }
    assert.ok(Math.max(...F) < L.length * 0.3, `${n}: ${F}`);
  });
});

test('something is in bloom from the middle of May to the end of September', () => {
  alle((B, P, s, n) => {
    if (GBFORM.inhalt(P) < 6) return;
    for (const tag of [140, 160, 185, 210, 235, 262]) {
      const bl = B.pflanzen.filter(p => {
        const q = GBGRUEN.stufe(p.art, tag, p.k);
        return q && q.bl > 0.3;
      });
      assert.ok(bl.length >= 3, `${n}: day ${tag} only ${bl.length} plants in bloom`);
    }
  });
});

test('the year of a plant: nothing of a plantain-like one in winter, dry stems of a coneflower, a green lavender', () => {
  assert.equal(GBGRUEN.stufe('storchschnabel', 20, 1), null);
  const s = GBGRUEN.stufe('sonnenhut_rot', 20, 1);
  assert.ok(s && s.tr === 1 && s.bl === 0 && s.sa === 1);
  const l = GBGRUEN.stufe('lavendel', 20, 1);
  assert.ok(l && l.g > 0.8 && l.tr === 0 && l.bl === 0);
  assert.ok(GBGRUEN.stufe('salbei', 160, 1).bl > 0.8 && GBGRUEN.stufe('sonnenhut_rot', 160, 1).bl === 0);
});

test('every kind can be built on any day: finite numbers, unit normals, nothing below its foot, affordable', () => {
  for (const art of Object.keys(A))
    for (const tag of [15, 100, 135, 160, 200, 240, 280, 340]) {
      const n = GBGRUEN.netz([{ art, x: 0.4, y: -0.3, z: 0.1, h: 1, k: 7 }], { tag });
      assert.ok(
        n.pos.every(Number.isFinite) &&
          n.nor.every(Number.isFinite) &&
          n.uv.every(v => v >= 0 && v <= 1) &&
          n.col.every(v => v >= 0 && v < 1.6),
        `${art} ${tag}`
      );
      assert.ok(n.n < 2600, `${art} on day ${tag}: ${n.n} triangles`);
      for (let i = 0; i < n.pos.length; i += 3) {
        assert.ok(n.pos[i + 1] > 0.05, `${art} ${tag}: a corner ${n.pos[i + 1]} below the ground`);
        assert.ok(Math.abs(Math.hypot(n.nor[i], n.nor[i + 1], n.nor[i + 2]) - 1) < 0.35, `${art} ${tag}: normal`);
        assert.ok(
          Math.hypot(n.pos[i] - 0.4, n.pos[i + 2] - 0.3) < A[art].b * 1.3 + 0.75 * A[art].h,
          `${art} ${tag}: reaches ${Math.hypot(n.pos[i] - 0.4, n.pos[i + 2] - 0.3).toFixed(2)} m`
        );
      }
      const m = n.pos.length / 3;
      assert.ok(n.idx.every(i => i < m));
    }
});

test('a meadow in clouds: its main flowers there, a lower rim, not evenly thick', () => {
  for (const art of Object.keys(GBPFLANZUNG.WIESEN)) {
    const P = form(9, 6, 4),
      B = GBPFLANZUNG.wiese(P, art, { k: 4 }),
      F = GBFORM.inhalt(P),
      z = {};
    for (const p of B.pflanzen) z[p.art] = (z[p.art] || 0) + 1;
    assert.ok(B.pflanzen.length > F * 5 && B.pflanzen.length <= 1100, `${art}: ${B.pflanzen.length}`);
    const [haupt] = Object.entries(GBPFLANZUNG.WIESEN[art].arten).sort((a, b) => b[1] - a[1])[0];
    assert.ok(z[haupt] > B.pflanzen.length * 0.1, `${art}: ${haupt} ${z[haupt]}`);
    // it runs out into the lawn: single stems up to 40 cm beyond its outline, fewer the further out, none beyond
    const aus = B.pflanzen.filter(p => !GBFORM.drin(P, p.x, p.y)),
      A2 = q => GBFORM.abstand(P, q.x, q.y);
    assert.ok(aus.length > 12 && aus.length < B.pflanzen.length * 0.2, `${art}: ${aus.length} beyond the outline`);
    assert.ok(
      [...B.pflanzen, ...B.boden].every(p => A2(p) > -0.42),
      art
    );
    assert.ok(aus.filter(p => A2(p) < -0.2).length < aus.filter(p => A2(p) >= -0.2).length, art);
    // thick and thin: cells of a metre differ much more than chance
    const C = new Map();
    for (const p of B.pflanzen.filter(q => q.d > 0.8))
      C.set(Math.floor(p.x) + ',' + Math.floor(p.y), (C.get(Math.floor(p.x) + ',' + Math.floor(p.y)) || 0) + 1);
    const v = [...C.values()];
    assert.ok(Math.max(...v) >= 2 * Math.min(...v), `${art}: ${v}`);
  }
});

test('the types: a natural outline without being asked, the size of the box from it, choices kept, a price', () => {
  for (const id of ['beet-frei', 'wiese-frei']) {
    const T = GBKAT.typ(id),
      o = GBKAT.opts(id, {});
    assert.ok(T && T.frei === 'flaeche' && T.fl && T.gruppe === 'Flächen und Beete');
    assert.ok(o.f && o.f.zu && o.f.p.length >= 7);
    assert.ok(Math.abs(o.w - T.def.w) < 0.25 && Math.abs(o.d - T.def.d) < 0.25, `${id}: ${o.w} × ${o.d}`);
    const B = GBBAU.build(id, {});
    assert.ok(B.foot.form.length > 20 && B.foot.drape);
    assert.ok(GBLISTE.summe(B).alles > 5, id);
    for (const e of T.wahl) for (const q of e.opt) assert.equal(GBKAT.opts(id, { [e.k]: q.id })[e.k], q.id);
    for (const c of T.karten) assert.ok(c.name && c.text && GBBAU.build(id, c.o));
  }
  // drawn by hand: the outline is the drawn one
  const f = {
      p: [
        [-2, -1],
        [2, -1.2],
        [2.4, 0.8],
        [0, 1.4],
        [-2.2, 0.9],
      ],
      zu: true,
    },
    B = GBBAU.build('beet-frei', { f, rand: 'stein', pflanzung: 'praerie' });
  assert.deepEqual(B.o.f.p, f.p);
  assert.ok(B.parts.some(p => p.t === 'gruen') && B.list.some(r => r.bez.startsWith('Feldsteine')));
  assert.ok(GBBAU.build('beet-frei', { pflanzung: 'leer' }).parts.every(p => p.t !== 'gruen'));
});

test('a gentle mound: no edge at its rim, no slope steeper than soil lies, its height kept or said why not', async () => {
  const { GBHUEGEL } = await import('../../src/gbau/gb_huegel.js');
  const { GBFLAECHE } = await import('../../src/gbau/gb_flaeche.js');
  for (const [w, d, h, k] of [
    [6.6, 4.8, 0.55, 9],
    [9, 6, 0.8, 2],
    [5, 4, 0.35, 4],
    [16, 7, 1.1, 6],
  ]) {
    const f = { p: GBFORM.rund(w, d, k, { wellig: 0.14 }), zu: true },
      F = GBHUEGEL.feld(f, h),
      P = GBFORM.umriss(f);
    assert.ok(F.hoch <= h * 1.12 && F.hoch > Math.min(h, GBHUEGEL.hoechst(F.D)) * 0.85, `${w} × ${d}: ${F.hoch}`);
    assert.ok(F.steil < 0.62, `${w} × ${d}: slope ${F.steil}`);
    // level at the rim and outside it, highest well inside
    for (const q of P) assert.ok(F.hoehe(q[0], q[1]) < 0.03, 'an edge at the rim');
    for (const q of GBFORM.streu(P, 0.5, 1)) {
      const a = GBFORM.abstand(P, q[0], q[1]);
      if (a < 0.25) assert.ok(F.hoehe(q[0], q[1]) < 0.1 * h + 0.03);
      assert.ok(F.hoehe(q[0], q[1]) >= 0);
    }
    assert.equal(F.hoehe(w, d), 0);
    assert.ok(F.m3 > 0 && F.m3 < GBFORM.inhalt(P) * F.hoch * 0.7);
  }
  const T = GBKAT.typ('huegel-frei');
  assert.ok(T && T.gruppe === 'Gelände' && T.frei === 'flaeche');
  assert.equal(GBKAT.opts('huegel-frei', { hoch: 0.8 }).h, 0.8);
  assert.equal(GBKAT.opts('huegel-frei', { h: 0.4, hoch: 0.8 }).h, 0.4);
  for (const c of T.karten) {
    const B = GBBAU.build('huegel-frei', c.o);
    assert.ok(B.parts.some(p => p.t === 'haut') && B.facts.name === c.name && B.extra.m3 > 1, c.id);
    assert.ok(GBLISTE.summe(B).alles > 20);
  }
  // a narrow one asked to be high: the adviser says so
  const B = GBBAU.build('huegel-frei', {
    f: {
      p: [
        [-2, -0.8],
        [2, -0.8],
        [2, 0.8],
        [-2, 0.8],
      ],
      zu: true,
    },
    h: 1.1,
  });
  assert.ok(GBFLAECHE.rat('huegel-frei', B).some(q => q[1] === 'huegel-schmal'));
  assert.ok(GBFLAECHE.rat('huegel-frei', GBBAU.build('huegel-frei', {})).every(q => q[1] !== 'huegel-schmal'));
});
