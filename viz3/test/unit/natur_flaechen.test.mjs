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
    // (herbs are small, a rock garden is half gravel; a large bed is planted in islands)
    // (v27-insel: the edible bed is half herbs and strawberries)
    const [a, b] =
      s === 'kraeuter' || s === 'essbar' ? [5, 16] : s === 'steingarten' || s === 'kiesbeet' ? [3.5, 13] : [4.5, 13];
    assert.ok(je > a && je < b, `${n}: ${je.toFixed(1)} per m²`);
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
      mitte(innen) >
        mitte(rand) + ({ steingarten: 0.08, schatten: 0, kraeuter: 0.12, essbar: 0.12, waldboden: 0, teppich: 0, polster: 0, kiesbeet: 0.1 }[s] ?? 0.2), // prettier-ignore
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
      assert.ok(
        // (ground cover is planted for its leaves)
        bl.length >= (/^(steingarten|schatten|teppich)$/.test(s) ? 1 : 3),
        `${n}: day ${tag} only ${bl.length} plants in bloom`
      );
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
    assert.ok(B.pflanzen.length > F * 5 && B.pflanzen.length <= 2600, `${art}: ${B.pflanzen.length}`);
    // built leaf by leaf are only daisies, poppies, cornflowers, buttercups along the rim, and not many of them
    const nah = B.pflanzen.filter(p => p.nah);
    assert.ok(nah.length > 30 && nah.length < 340 && nah.every(p => p.d < 1.1), `${art}: ${nah.length} in detail`);
    const [haupt] = Object.entries(GBPFLANZUNG.WIESEN[art].arten).sort((a, b) => b[1] - a[1])[0];
    assert.ok(z[haupt] > B.pflanzen.length * 0.1, `${art}: ${haupt} ${z[haupt]}`);
    // it runs out into the lawn: single stems up to 40 cm beyond its outline, fewer the further out, none beyond
    const aus = B.pflanzen.filter(p => !GBFORM.drin(P, p.x, p.y)),
      A2 = q => GBFORM.abstand(P, q.x, q.y);
    assert.ok(aus.length > 12 && aus.length < B.pflanzen.length * 0.2, `${art}: ${aus.length} beyond the outline`);
    assert.ok(
      [...B.pflanzen, ...B.halme].every(p => A2(p) > -0.42),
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

test('large beds: islands of planting, never more than some 750 plants; a sketch while the outline is drawn', () => {
  for (const [w, d] of [
    [14, 9],
    [40, 40],
  ])
    for (const s of STILE) {
      const P = GBFORM.umriss({ p: GBFORM.rund(w, d, 5, { wellig: 0.13 }), zu: true }),
        B = GBPFLANZUNG.beet(P, s, { k: 5 }),
        L = GBPFLANZUNG.beet(P, s, { k: 5, leicht: true });
      assert.ok(B.pflanzen.length > 120 && B.pflanzen.length <= 780, `${s} ${w} × ${d}: ${B.pflanzen.length}`);
      assert.ok(L.pflanzen.length > 15 && L.pflanzen.length <= 130, `${s} ${w} × ${d} sketched: ${L.pflanzen.length}`);
      for (const p of [...B.pflanzen, ...L.pflanzen]) assert.ok(GBFORM.drin(P, p.x, p.y));
      // the planting reaches into every quarter of it
      const K = GBFORM.kasten(P);
      for (const [a, b] of [
        [0.35, 0.35],
        [0.65, 0.35],
        [0.35, 0.65],
        [0.65, 0.65],
      ]) {
        const x = K[0] + a * (K[1] - K[0]),
          y = K[2] + b * (K[3] - K[2]);
        assert.ok(
          B.pflanzen.some(p => Math.hypot(p.x - x, p.y - y) < Math.max(1.5, w * 0.13)),
          `${s} ${w} × ${d}: nothing near ${a}, ${b}`
        );
      }
    }
  // the sketch is never kept, and it is much less work
  const o = GBKAT.opts('beet-frei', { w: 12, d: 8, skizze: true });
  assert.equal(o.skizze, true);
  assert.ok(
    !('skizze' in GBKAT.opts('beet-frei', { w: 12, d: 8 })) && !('skizze' in GBKAT.opts('laube', { skizze: true }))
  );
  const n = B => B.parts.reduce((t, p) => t + (p.tri ? p.tri.length / 3 : 0) + (p.liste ? p.liste.length * 200 : 0), 0);
  for (const id of ['beet-frei', 'wiese-frei', 'teich-frei'])
    assert.ok(n(GBBAU.build(id, { w: 12, d: 8, skizze: true })) < n(GBBAU.build(id, { w: 12, d: 8 })) * 0.6, id);
});

test('ready-made pieces: the same plants at the same places, finite, each laid by its foot', async () => {
  const { GBBAUSATZ } = await import('../../src/gbau/gb_bausatz.js');
  const L = GBPFLANZUNG.wiese(form(7, 4.6, 5), 'bunt', { k: 5 }),
    liste = L.pflanzen.map(p => ({ art: p.art, x: p.x, y: p.y, z: 0, h: p.h, k: p.k })),
    a = GBBAUSATZ.netz(liste, { tag: 165, schnitt: [196, 268] }),
    b = GBGRUEN.netz(liste, { tag: 165, schnitt: [196, 268] });
  assert.ok(Math.abs(a.n - b.n) < b.n * 0.12, `${a.n} and ${b.n} triangles`);
  for (const k of ['pos', 'nor', 'uv', 'col', 'wind']) assert.ok(a[k].every(Number.isFinite), k);
  assert.ok(a.idx.every(i => i < a.pos.length / 3));
  let ecken = 0;
  for (let i = 0; i < a.stiele.length; i += 4) {
    assert.equal(a.stiele[i], ecken);
    ecken += a.stiele[i + 1];
    // its corners stand round its foot
    for (let j = a.stiele[i]; j < ecken; j += 7)
      assert.ok(Math.hypot(a.pos[j * 3] - a.stiele[i + 2], -a.pos[j * 3 + 2] - a.stiele[i + 3]) < 1.2);
  }
  assert.equal(ecken, a.pos.length / 3);
  // mown: the day after the cut no flower stands any more
  assert.equal(GBBAUSATZ.netz(liste, { tag: 198, schnitt: [196, 268] }).n, 0);
});

test('a large meadow is a light haze of flowers, no mat: many of them, few triangles, its grass no taller than in a small one', async () => {
  const { GBWIESENBILD: W } = await import('../../src/gbau/gb_wiesenbild.js'),
    { GBBAUSATZ } = await import('../../src/gbau/gb_bausatz.js'),
    groesse = {};
  for (const [w, d] of [
    [6, 4],
    [15, 9],
    [24, 11],
    [40, 30],
  ])
    for (const wiese of ['bunt', 'hoch']) {
      const B = GBBAU.build('wiese-frei', { w, d, wiese }),
        F = GBFORM.inhalt(GBFORM.umriss(B.o.f)),
        h = B.parts.find(p => p.t === 'halme'),
        g = B.parts.find(p => p.t === 'bausatz'),
        a = W.netz(h, { tag: 165, schnitt: h.schnitt }),
        n = `${wiese} ${w} × ${d}`;
      assert.equal(h.m, 'wiese');
      for (const k of ['pos', 'nor', 'uv', 'col', 'wind']) assert.ok(a[k].every(Number.isFinite), n + ' ' + k);
      assert.ok(a.idx.every(i => i < a.pos.length / 3) && a.idx.length === a.n * 3, n);
      let ecken = 0;
      for (let i = 0; i < a.stiele.length; i += 4) {
        assert.equal(a.stiele[i], ecken);
        ecken += a.stiele[i + 1];
      }
      assert.equal(ecken, a.pos.length / 3, n);
      const tri = a.n + GBBAUSATZ.netz(g.liste, { tag: 165, schnitt: g.schnitt }).n;
      assert.ok(tri < 64000, `${n}: ${tri} triangles`);
      if (F < 300)
        assert.ok(h.liste.length + g.liste.length > F * 6.5, `${n}: ${h.liste.length} on ${Math.round(F)} m²`);
      // (the mats of 23.12.: their tufts grew with the meadow until they were bushes)
      groesse[n] = Math.max(...h.halme.map(e => e.h));
      assert.ok(groesse[n] <= 1.25, `${n}: ${groesse[n]}`);
      // lit like the ground: every corner of the grass looks up; the day after the cut it is short and nothing blooms, in January it is thin
      const v = h.halme.length * 12;
      for (let i = 0; i < v; i += 5) assert.ok(a.nor[i * 3 + 1] > 0.99, n);
      const s = W.netz(h, { tag: 198, schnitt: h.schnitt });
      assert.equal(s.n, h.halme.length * 6, n + ': mown');
      let hoch = 0;
      for (let i = 1; i < s.pos.length; i += 3) hoch = Math.max(hoch, s.pos[i]);
      assert.ok(hoch < 0.17, `${n}: ${hoch} m after the cut`);
    }
  // the sheet: every picture painted, cut out clear of its edge, colours without a dark rim
  const B = W.bild();
  assert.equal(B.px.length, B.n * B.n * 4);
  for (const [id, o] of Object.entries(W.ORT)) {
    const X = (o % 4) * W.T,
      Y = Math.floor(o / 4) * W.T;
    let voll = 0,
      rand = 0;
    for (let j = 0; j < W.T; j++)
      for (let i = 0; i < W.T; i++) {
        const a = B.px[((Y + j) * B.n + X + i) * 4 + 3];
        if (a > 128) voll++;
        if ((i < 1 || i > W.T - 2) && a > 128) rand++;
      }
    assert.ok(voll > W.T * W.T * 0.04, `${id}: ${voll} painted`);
    if (id !== 'voll') assert.ok(rand < 6, `${id}: ${rand} at its edge`);
  }
});

test('a dug pond: level water below the lawn, a bank all round, a beach in front, reeds at the back, as deep as its width allows', async () => {
  const { GBTEICH } = await import('../../src/gbau/gb_teich.js');
  const T = GBKAT.typ('teich-frei');
  assert.ok(T && T.frei === 'flaeche' && T.wasser === 'teich' && GBKAT.wasser('teich-frei') === 'teich');
  let last = 0;
  for (const [w, d] of [
    [2.2, 1.8],
    [5.4, 3.8],
    [11, 6.5],
  ])
    for (const c of T.karten) {
      const B = GBBAU.build('teich-frei', Object.assign({ w, d }, c.o)),
        F = GBTEICH.feld(B.o.f, B.o.ufer),
        P = GBFORM.umriss(B.o.f),
        n = `${c.id} ${w} × ${d}`,
        teil = m => B.parts.find(p => p.m === m);
      // nothing sticks out of the ground at the rim, the deepest place lies well inside
      for (const q of P) assert.ok(Math.abs(F.tiefe(q[0], q[1])) < 0.05, n + ': an edge at the rim');
      assert.ok(F.tief <= 0.5 * F.D + 0.11 && F.tief >= 0.26, `${n}: ${F.tief} deep at ${F.D}`);
      assert.ok(B.extra.teich > 0 && B.extra.tief < 1.05, n);
      // the lid covers no place where the basin's floor may have holes, and never the rim itself
      const G = teil('teich_grund'),
        D = teil('teich_deckel');
      for (const i of D.tri)
        assert.ok(G.f[i * 4 + 3] === 1 && GBFORM.abstand(P, G.pos[i * 3], G.pos[i * 3 + 1]) > 0, n + ': the lid');
      // the water is level and covers the more the deeper it is
      const W = teil('teich_wasser');
      for (let i = 0; i < W.pos.length; i += 3) assert.equal(W.pos[i + 2], -GBTEICH.WS);
      for (let i = 0; i < W.pos.length / 3; i++) {
        const t = F.tiefe(W.pos[i * 3], W.pos[i * 3 + 1]) - GBTEICH.WS;
        if (t < 0.005) assert.ok(W.f[i * 4 + 3] < 0.15, n + ': clear at its edge');
        if (t > 0.45) assert.ok(W.f[i * 4 + 3] > 0.9, n + ': dark over the deep');
      }
      // a beach at the front, nothing tall there; every stretch of the rim has its kind
      const vorn = P.reduce((a, q) => (q[1] < a[1] ? q : a));
      assert.equal(F.bei(F.rand(...vorn)[1]).art, 'strand', n);
      const Q = teil('teich_gruen').liste;
      for (const q of Q) {
        assert.ok(GBFORM.drin(P, q.x, q.y) && GBGRUEN.ARTEN[q.art], `${n}: ${q.art}`);
        if (q.art === 't_kolben' || q.art === 't_schilf')
          assert.ok(q.y > (F.K[2] + F.K[3]) / 2 - 0.35 * (F.K[3] - F.K[2]), `${n}: ${q.art} in front`);
      }
      // lilies only where it is deep enough
      const L = teil('teich_blatt');
      if (L) for (const q of L.liste) assert.ok(F.tiefe(q.x, q.y) > GBTEICH.WS + 0.12, n + ': a lily on the bank');
      assert.ok(GBLISTE.summe(B).alles > 200, n);
      if (c.id === 'natur') {
        assert.ok(B.extra.teich > last, n + ': the larger the more water');
        last = B.extra.teich;
      }
    }
  // lilies: pads and flowers in summer, nothing in winter
  const L = [
    { x: 0, y: 0, z: 0, h: 1, k: 3 },
    { x: 1, y: 0, z: 0, h: 1, k: 4, rosa: true },
  ];
  assert.ok(GBTEICH.seerosen(L, 200).tri.length > 300 && GBTEICH.seerosen(L, 20).tri.length === 0);
  const S = GBTEICH.seerosen(L, 200);
  assert.ok(S.pos.every(Number.isFinite) && S.tri.every(i => i < S.pos.length / 3));
  // a stone: closed upwards, finite, no higher than asked
  const X = { pos: [], nor: [], uv: [], tri: [], stk: [], st: 0, n: 0 };
  GBTEICH.findling(X, 0, 0, 0, 0.2, 0.14, 0.12, 0.4, 5);
  assert.ok(
    X.pos.every(Number.isFinite) &&
      X.nor.every(Number.isFinite) &&
      Math.max(...X.pos.filter((_, i) => i % 3 === 2)) <= 0.13
  );
});

test('a bed of one kind says so, in one', async () => {
  const { GBFLAECHE } = await import('../../src/gbau/gb_flaeche.js');
  const satz = arten =>
    GBFLAECHE.rat('beet-frei', {
      o: { pflanzung: 'schatten' },
      facts: { grund: 1.2, name: 'Schattenbeet' },
      extra: { pflanzen: 11, arten },
    }).find(q => q[1] === 'stauden')[2];
  assert.match(satz({ farn: 11 }), /11 Pflanzen einer Art, /);
  assert.match(satz({ farn: 6, funkie: 5 }), /11 Pflanzen in 2 Arten, /);
});

test('what a place is large enough for: a bench, two chairs, a table for four from three by three metres on, a long table', async () => {
  const { GBFLAECHE } = await import('../../src/gbau/gb_flaeche.js'),
    satz = (w, d) => {
      const B = GBBAU.build('platz-frei', { w, d }),
        [, , t] = GBFLAECHE.rat('platz-frei', B).find(q => q[1] === 'platz');
      return [B.facts.flaeche.m2 || B.facts.flaeche, t];
    };
  for (const [w, d, was] of [[1.5, 1.4, /eine Bank/], [2.4, 2.4, /zwei Stühle/], [3.4, 3.4, /vier Stühlen/], [5, 4.5, /lange Tafel/]]) assert.match(satz(w, d)[1], was, `${w} × ${d}: ${satz(w, d)}`); // prettier-ignore
});
