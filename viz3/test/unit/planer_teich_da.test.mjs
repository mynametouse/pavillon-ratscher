// A pond that is there already (F17, package 5, H17): it is the pond of the garden, whatever the garden is about. Before, the garden about water dug a second one five metres beside it and all the
// others passed it by. Now one sits at it, a way leads there, its shore is planted and open towards the house – and nobody digs a second one. Invented plots of the acceptance with a pond laid into
// them; pure, no browser. What it goes by: .claude/skills/gartenentwurf/referenz/teile.md (Teich)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { motor, hol, grundstueck, ideenOrt, DB, GBFORM } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await motor();
await hol('gbau/gb_innen.js');
await hol('gbau/gb_mehr.js');
const ABNAHME = fileURLToPath(new URL('../../../tools/planer/abnahme_orte.mjs', import.meta.url)),
  rund = (x, y, r, k = 0.8) => Array.from({ length: 11 }, (_, i) => [x + r * Math.cos(i * 0.5712), y + r * k * Math.sin(i * 0.5712)].map(v => Math.round(v * 100) / 100)), // prettier-ignore
  // plot, the pond in it (null: it has one of its own), what it is there for
  ORTE = {
    garten: ['teich', null], // 29 m², fourteen metres before the terrace
    klein: ['siedlung', rund(3.4, -26, 1.5)], // 5.6 m²
    gross: ['land3000', rund(-19, -36, 4.6)], // 53 m² on 3,000 m²
    hang: ['hang800-ab25', rund(2.5, -31, 2.9)], // 21 m², below the house
    nachbar: ['siedlung', rund(12.6, -26, 2)], // on the other side of the fence
    pfuetze: ['siedlung', rund(3.4, -26, 0.75)], // 1.4 m²: a basin nobody sits at
    pool: [
      'siedlung',
      [
        [0.5, -24],
        [6.5, -24],
        [6.5, -27.2],
        [0.5, -27.2],
      ],
      'becken',
    ], // 19 m², a swimming pool
  },
  DA = new Map(),
  paket = ort => JSON.parse(execFileSync(process.execPath, ['--no-warnings', ABNAHME, ort], { maxBuffer: 1 << 28 }));
function platz(wo, antworten = {}) {
  const k = wo + JSON.stringify(antworten);
  if (!DA.has(k)) {
    const [ort, teich, art = 'teich'] = ORTE[wo],
      p = paket(ort);
    if (teich) p.bestand.push({ id: 'wasser1', typ: 'wasser', art, umriss: teich });
    const P = grundstueck(p),
      site = ideenOrt(P),
      L = ENTWURF.lies(site, {});
    DA.set(k, { P, site, L, U: site.reserve[0].foot, D: new Map(), antworten });
  }
  const O = DA.get(k);
  globalThis.GRUNDSTUECK = O.P;
  return O;
}
function garten(wo, id, antworten) {
  const O = platz(wo, antworten);
  if (!O.D.has(id)) {
    const { K } = ENTVORLAGEN.fuer(O.L, O.antworten).find(q => q.K.id === id) || {},
      D = K && ENTWURF.zeichne(O.L, K, O.antworten, { ...ENTWMOTOR.haken(O.site, DB), versuche: 1, streng: true });
    O.D.set(id, D ? { D, items: ENTWMOTOR.idee(D, O.site).items } : null);
  }
  return O.D.get(id);
}
const alle = wo => ENTVORLAGEN.fuer(platz(wo).L, {}).map(q => q.K.id),
  // how far a point is from the water's edge
  vomUfer = (U, p) => Math.abs(GBFORM.abstand(U, p[0], p[1])),
  // the line of a fence as it lies on the site
  welt = q =>
    GBFORM.welt(
      q,
      q.o.f.p.map(p => [p[0], p[1]])
    ),
  TEICH = /^(teich|badeteich|schwimmteich)/,
  sitze = (D, U) => D.flaechen.filter(f => f.art === 'platz' && f.P && Math.min(...f.P.map(p => vomUfer(U, p))) <= 1.3),
  // the shore, a point each thirty centimetres, and whether wet plants stand there
  ufer = (D, U) => {
    const B = [...D.flaechen.filter(f => f.pflanzung === 'feucht' && f.P), ...(D.beete || []).filter(b => b.pflanzung === 'feucht')]; // prettier-ignore
    return GBFORM.kurve(U, true, 0.3).map(p => ({ p, gruen: B.some(b => GBFORM.abstand(b.P, p[0], p[1]) > -0.4) }));
  };

test('nobody digs a second pond where there is one', () => {
  for (const wo of ['garten', 'gross', 'hang', 'klein'])
    for (const id of alle(wo)) {
      const g = garten(wo, id);
      if (!g) continue;
      const T = g.items.filter(q => TEICH.test(q.typ));
      assert.equal(T.length, 0, `${wo}/${id}: ${T.map(q => `${q.typ} at ${q.x}, ${q.y}`).join(' · ')}`);
      assert.ok(!g.D.flaechen.some(f => f.art === 'wasser' && !f.bestand), `${wo}/${id}: an area of new water`);
    }
});

test('one sits at it, and a way leads there', () => {
  for (const wo of ['garten', 'gross']) {
    const { U } = platz(wo);
    for (const id of alle(wo)) {
      const g = garten(wo, id);
      if (!g) continue;
      const S = sitze(g.D, U);
      assert.ok(S.length, `${wo}/${id}: nobody sits at the water`);
      const wege = g.D.flaechen.filter(f => /^(weg|rasen|wiese|terrasse)$/.test(f.art));
      assert.ok(
        S.some(s => wege.some(w => (w.dicht || w.P || []).some(p => GBFORM.abstand(s.P, p[0], p[1]) > -(w.b || 0) / 2 - 1.2))), // prettier-ignore
        `${wo}/${id}: no way to ${S.map(s => s.name).join()}`
      );
    }
  }
});

test('its shore is planted, and open where one looks at it from the house', () => {
  for (const wo of ['garten', 'gross', 'klein']) {
    const { U, site } = platz(wo),
      t = site.doors.find(d => d.art === 'terrasse'),
      m = GBFORM.mitte(U),
      zur = Math.atan2(t.ay - m[1], t.ax - m[0]);
    for (const id of alle(wo)) {
      const g = garten(wo, id);
      if (!g) continue;
      const A = ufer(g.D, U),
        anteil = A.filter(q => q.gruen).length / A.length,
        vorn = A.filter(({ p }) => Math.cos(Math.atan2(p[1] - m[1], p[0] - m[0]) - zur) > 0.94);
      assert.ok(anteil >= 0.25 && anteil <= 0.75, `${wo}/${id}: ${Math.round(anteil * 100)} % of the shore is planted`);
      assert.ok(!vorn.some(q => q.gruen), `${wo}/${id}: the plants stand between the house and the water`);
    }
  }
});

test('no high grass hides it from the terrace: a mown lane or a way leads through a flower meadow', () => {
  let n = 0;
  for (const wo of ['garten', 'klein'])
    for (const id of alle(wo)) {
      const { U, L } = platz(wo),
        { D, items } = garten(wo, id) || { D: { flaechen: [] } },
        mitte = D.flaechen.find(f => f.id === 'mitte'),
        Te = D.flaechen.find(f => f.art === 'terrasse' && f.P);
      if (!mitte || mitte.art !== 'wiese' || !Te) continue;
      const lok = [GBFORM.mitte(U), ...Te.P].map(p => L.R.lok(p[0], p[1])),
        [u, ...T] = lok.map(p => p[0]),
        [u0, u1] = [Math.min(...T), Math.max(...T)];
      // (a garden of straight lines has no lane across: there only water before the terrace counts)
      if (!/fluss|kreis/.test(D.K.form) && (u < u0 || u > u1)) continue;
      // from the middle of the terrace and from both halves to the water, every 20 cm: what lies on top there
      const oben = p => D.flaechen.filter(f => f.P && GBFORM.abstand(f.P, ...p) > 0).pop() || {},
        v = GBFORM.mitte(lok.slice(1))[1],
        blick = t => {
          const a = [u0 + (u1 - u0) * t, v],
            len = Math.ceil(Math.hypot(u - a[0], lok[0][1] - v) / 0.2),
            Z = Array.from({ length: len }, (_, i) => L.R.welt(a[0] + ((u - a[0]) * i) / len, v + ((lok[0][1] - v) * i) / len)).filter(p => GBFORM.abstand(Te.P, ...p) < 0 && GBFORM.abstand(U, ...p) < 0); // prettier-ignore
          return Z.filter(p => oben(p).art === 'wiese').length / Z.length;
        },
        hoch = Math.min(...[0.25, 0.5, 0.75].map(blick));
      n++;
      // (and nothing of the meadow grows in the lane: in the garden that is built the two are two things)
      for (const f of D.flaechen.filter(x => x.gasse)) {
        const W = items.filter(i => i.typ === 'wiese-frei').map(i => GBFORM.welt(i, GBFORM.umriss(i.o.f))),
          K = GBFORM.kasten(f.P),
          Q = GBFORM.kurve(f.P, true, 0.3);
        for (let x = K[0]; x < K[1]; x += 0.3)
          for (let y = K[2]; y < K[3]; y += 0.3)
            if (GBFORM.abstand(Q, x, y) > 0.25)
              assert.ok(!W.some(P => GBFORM.abstand(P, x, y) > 0.05), `${wo}/${id}: meadow in the lane at ${x.toFixed(1)}, ${y.toFixed(1)}`); // prettier-ignore
      }
      assert.ok(hoch < 0.4, `${wo}/${id}: ${Math.round(hoch * 100)} % of the view to the water is high grass`);
    }
  assert.ok(n > 3, `only ${n} gardens with a meadow in the middle`);
});

test('the garden says so, and the water lies where it lay', () => {
  for (const wo of ['garten', 'gross']) {
    const { U } = platz(wo);
    for (const id of ['wassergarten', 'naturgarten', 'modern', 'japanisch', 'landhaus']) {
      const g = garten(wo, id);
      if (!g) continue;
      // (on a large plot it is the middle of a part of its own)
      const W = g.D.raum.wasser || g.D.statt.wasser;
      assert.ok(W && W.bestand, `${wo}/${id}: the pond is no part of the garden`);
      assert.ok(Math.hypot(...GBFORM.mitte(W.P).map((v, i) => v - GBFORM.mitte(U)[i])) < 0.05, `${wo}/${id}`);
      assert.ok(g.D.text.warum.some(w => /Teich/.test(w.was + w.satz) && /schon da|von heute/.test(w.was + w.satz)), `${wo}/${id}: ${JSON.stringify(g.D.text.warum.map(w => w.was))}`); // prettier-ignore
      // nothing stands in it, nobody plants a tree that drops its leaves into it
      for (const b of g.D.baeume) assert.ok(-GBFORM.abstand(U, b.x, b.y) > 1.5, `${wo}/${id}: ${b.id} at the water`);
    }
  }
});

test('the brook on a slope runs into it', () => {
  let n = 0;
  for (const id of ['wassergarten', 'japanisch']) {
    const g = garten('hang', id),
      B = g && g.D.flaechen.find(f => f.art === 'bach');
    if (!B) continue;
    n++;
    const ende = B.linie[B.linie.length - 1],
      { U } = platz('hang');
    assert.ok(GBFORM.abstand(U, ende[0], ende[1]) > -0.3, `${id}: it ends ${(-GBFORM.abstand(U, ende[0], ende[1])).toFixed(1)} m before the water`); // prettier-ignore
  }
  assert.ok(n, 'no brook on the slope');
});

test('the pond next door and a basin one steps over do not count: then the garden about water has one of its own', () => {
  for (const wo of ['nachbar', 'pfuetze']) {
    const g = garten(wo, 'wassergarten');
    assert.ok(g && g.items.some(q => TEICH.test(q.typ) || /^(quellstein|becken)/.test(q.typ)), wo);
  }
});

test('with small children nobody sits over the water, and a fence with a gate goes all round it', () => {
  for (const [wo, ids] of [
    ['garten', ['familiengarten', 'naturgarten', 'modern', 'wassergarten']],
    ['gross', ['familiengarten', 'naturgarten']],
  ])
    // prettier-ignore
    for (const id of ids) {
      const g = garten(wo, id, { wer: ['kinder'] }),
        { U } = platz(wo, { wer: ['kinder'] });
      if (!g) continue;
      assert.ok(!g.D.flaechen.some(f => /Deck am Wasser|Steg/.test(f.name)), `${wo}/${id}: a deck over the water`);
      const Z = g.items.filter(q => q.typ === 'zaun-frei').map(q => ({ q, P: welt(q) })).filter(({ P }) => GBFORM.drin(P, ...GBFORM.mitte(U))); // prettier-ignore
      assert.equal(Z.length, 1, `${wo}/${id}: ${Z.length} fences round the pond`);
      const [{ q, P }] = Z,
        luecke = Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]);
      assert.ok(q.o.h >= 1, `${wo}/${id}: ${q.o.h} m high`);
      assert.ok(luecke < 0.3, `${wo}/${id}: a gap of ${luecke.toFixed(2)} m`);
      assert.ok(Number.isFinite(q.o.tor), `${wo}/${id}: no gate`);
      for (const p of U) assert.ok(GBFORM.abstand(P, p[0], p[1]) > 0.25, `${wo}/${id}: the fence stands in the water`);
      // (nothing of the garden runs through it, and one comes to the gate)
      for (const f of g.D.flaechen)
        if (/^(weg|platz|terrasse)$/.test(f.art))
          for (const p of f.dicht || f.P || []) assert.ok(GBFORM.abstand(P, p[0], p[1]) < 0.3, `${wo}/${id}: ${f.name} inside the fence`); // prettier-ignore
      assert.ok(g.D.text.warum.some(w => /Zaun/.test(w.satz) && /Kind/.test(w.satz)), `${wo}/${id}: nobody says why`);
      assert.ok(!g.D.guete.maengel.some(w => /kein offenes Wasser/.test(w)), `${wo}/${id}: ${g.D.guete.maengel.join(' · ')}`);
    }
});

test('a pool is water enough: no pond beside it, a place for the loungers at its rim, no reeds round it', () => {
  const { U } = platz('pool');
  for (const id of alle('pool')) {
    const g = garten('pool', id);
    if (!g) continue;
    assert.ok(!g.items.some(q => TEICH.test(q.typ)), `${id}: a pond beside the pool`);
    const S = sitze(g.D, U);
    assert.ok(S.length, `${id}: nobody sits at the pool`);
    for (const f of S) for (const p of f.P) assert.ok(GBFORM.abstand(U, p[0], p[1]) < 0.15, `${id}: ${f.name} hangs over the pool`); // prettier-ignore
    assert.ok(!ufer(g.D, U).some(q => q.gruen), `${id}: reeds at the pool`);
    for (const b of g.D.baeume)
      assert.ok(-GBFORM.abstand(U, b.x, b.y) > 2, `${id}: ${b.id} drops its leaves into the pool`);
  }
  // (with small children a fence goes round it as well)
  const g = garten('pool', 'familiengarten', { wer: ['kinder'] });
  assert.ok(
    g.items.some(q => q.typ === 'zaun-frei' && GBFORM.drin(welt(q), ...GBFORM.mitte(U))),
    'no fence round the pool'
  );
});

test('where the pond of today is too small to sit at, the garden says why a new one comes', () => {
  const g = garten('pfuetze', 'wassergarten');
  assert.ok(g.D.text.warum.some(w => /zu klein/.test(w.satz) && /Teich von heute/.test(w.satz)), JSON.stringify(g.D.text.warum.map(w => w.satz))); // prettier-ignore
});
