// terraced houses, yards and small corner plots (src/entwurf/entwurf_klein.js with its parts in entwurf_klein_teile.js), every template on every one of them. On fifty square metres there is room
// for one idea: what a theme is about IS the garden there. And what makes a small garden good is the same for all of them: a free view from the table, something taller than oneself, an old tree
// that keeps its place, plants that live in the light there is (Falko, 31.12.2026, F17: „Reihenhaus 6 × 20 m, … Eckgrundstück, Hof. Jede Vorlage auf jedes legen, ansehen, nachbessern“)
// Run: node --test viz3/test/unit/planer_kleine_gaerten.test.mjs       the plots: extra/entwurf/klein.mjs, the pictures: extra/entwurf/testfeld.mjs --klein --orte reihe,hof,ecke
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB, ENTWLAGE, GBFORM, GBIDEEN } from './planer_entwuerfe_hilfe.mjs';
import { alle, dinge, einer, gebiet, imGarten, sonne } from './planer_kleine_hilfe.mjs';
import { messe, urteile, muster, anders, rundum, aufWegen, engstelle } from '../../extra/entwurf/messen.mjs';
const REIHE = ['reihe-sued', 'reihe-west', 'reihe-lang-sued', 'reihe-schmal', 'reihe-baum', 'reihe-ende'],
  HOF = ['hof-winzig', 'hof-stadt', 'hof-tief'],
  ALLE = [...REIHE, ...HOF, 'ecke-klein'];

test('every template is drawn on every one of them, and neither the engine nor the advisers object', () => {
  for (const ort of ALLE) {
    assert.ok(alle(ort).length >= 18, `${ort}: ${alle(ort).length} themes`);
    for (const { wo, D, site, I } of alle(ort)) {
      assert.ok(D.gezeichnet, `${wo}: drawn as a small garden`);
      // (much planting is much work: that is said, and it is no mistake)
      assert.deepEqual(urteile(messe(D, site, { I }), D, site).map(e => e.text).filter(t => !/Bepflanzung sind viel Arbeit/.test(t)), [], wo); // prettier-ignore
      // (the lavender before a fence is no hedge, and a shed of two square metres may stand at the border)
      assert.deepEqual(GBIDEEN.pruefe(I, site, ENTWLAGE.recht(DB, 'BY'), {}).filter(w => !w.ok && !/^(hecke-grenze|grenze-ok|beet-sonne|beet-schatten|abend)$/.test(w.k)).map(w => w.text), [], wo); // prettier-ignore
    }
  }
});

test('eighteen themes are eighteen gardens', () => {
  for (const ort of ALLE) {
    const G = alle(ort).map(g => ({ id: g.id, m: muster(g.D) })),
      P = G.flatMap((a, i) => G.slice(i + 1).map(b => ({ p: `${a.id}/${b.id}`, w: anders(a.m, b.m) })));
    assert.deepEqual(P.filter(q => q.w < 0.05).map(q => q.p), [], `${ort}: nearly the same plan twice`); // prettier-ignore
    const m = P.reduce((s, q) => s + q.w, 0) / P.length;
    assert.ok(m > 0.31, `${ort}: ${Math.round(100 * m)} % of the ground differ between two of them`);
  }
});

test('one looks down the garden from the table: no trunk stands right before the terrace of a long garden', () => {
  for (const ort of ['reihe-lang-sued', 'reihe-schmal', 'reihe-baum', 'reihe-ende', 'ecke-klein'])
    for (const { id, wo, D } of alle(ort))
      for (const b of D.baeume) {
        // (the court theme is about the tree in its paving)
        if (id === 'hof' || b.m[0] < D.tb.u0 || b.m[0] > D.tb.u1 || b.m[1] < D.tb.v1) continue;
        assert.ok(b.m[1] - D.tb.v1 > 2.2, `${wo}: ${b.name} ${(b.m[1] - D.tb.v1).toFixed(1)} m before the terrace`);
      }
});

test('something is taller than oneself: a tree, shrubs in the corners, something on the wall, or yew where the sun never comes', () => {
  let ohne = 0;
  for (const ort of ALLE)
    for (const { wo, D, site } of alle(ort)) {
      const n = [...D.baeume, ...D.straeucher.filter(s => s.h > 1), ...(site.trees || []).map(t => ({ x: t[0], y: t[1] }))].filter(p => imGarten(D, p)).length + (D.ranken || []).length + D.hecken.filter(h => h.kissen || h.h >= 1.2).length; // prettier-ignore
      // (grasses in gravel reach to the shoulder, and five metres square with walls round them need no more)
      if (!n) {
        ohne++;
        assert.match(wo, /kiesgarten$|^hof-winzig/, `${wo}: nothing but what reaches to the knee`);
      }
      for (const s of D.straeucher.filter(s => imGarten(D, s))) assert.ok(s.r <= 1.2, `${wo}: ${s.name} stays small`); // prettier-ignore
    }
  assert.ok(ohne < 9, `${ohne} gardens without any height`);
});

test('a tree that was there keeps its place, and the seat under it is the best one', () => {
  for (const { wo, D, site, I } of alle('reihe-baum')) {
    const [x, y] = site.trees[0],
      f = D.flaechen.find(q => q.id === 'baumplatz'),
      bank = D.klein.sachen.find(s => s.ding === 'baumbank');
    assert.ok(f && GBFORM.abstand(f.P, x, y) > 1, `${wo}: a place under the crown`);
    assert.ok(bank && Math.hypot(bank.x - x, bank.y - y) < 0.1, `${wo}: the bench runs round its trunk`);
    assert.ok(JSON.stringify(I.items).includes('"baumbank"'), `${wo}: … in 3D as well`);
    for (const q of D.flaechen) if (q.P && q !== f && q.art !== 'beet') assert.ok(GBFORM.abstand(q.P, x, y) < 0, `${wo}: ${q.name} lies on its roots`); // prettier-ignore
  }
});

test('where children play there is one lawn, the sand on it, and nothing poisonous', () => {
  for (const ort of ['reihe-sued', 'reihe-lang-sued', 'reihe-ende', 'ecke-klein']) {
    const { D, I, wo } = einer(ort, 'familiengarten'),
      S = D.raum.spiel;
    assert.ok(S && S.imRasen, `${wo}: the sand stands on the lawn`);
    const rasen = I.items.filter(q => q.typ === 'rasen-frei');
    assert.equal(rasen.filter(q => Math.hypot(q.x - S.ort?.[0], q.y - S.ort?.[1]) < 0.3).length, 0, `${wo}: no second lawn under it`); // prettier-ignore
  }
  for (const ort of ALLE)
    for (const { id, wo, D } of [
      ...alle(ort).filter(g => g.id === 'familiengarten'),
      ...(ort === 'hof-stadt' ? alle(ort, { wer: ['kinder'] }) : []),
    ])
      // prettier-ignore
      assert.ok(!D.hecken.some(h => h.kissen), `${wo} (${id}): no yew beside the sandpit`);
});

test('a dark yard is no failed sunny one: fern and hydrangeas, not roses and tomatoes', () => {
  let eiben = 0;
  for (const ort of ['hof-stadt', 'hof-winzig'])
    for (const { wo, D } of alle(ort)) {
      for (const f of D.flaechen) {
        if (f.art === 'kueche') assert.ok(sonne(D, f) >= 4.5, `${wo}: vegetables with ${sonne(D, f).toFixed(1)} hours of sun`); // prettier-ignore
        if (/^(rosen|lavendel|praerie|stauden|kraeuter)$/.test(f.pflanzung || '')) assert.ok(sonne(D, f) >= 3, `${wo}: ${f.name} with ${sonne(D, f).toFixed(1)} hours of sun`); // prettier-ignore
        if (f.art === 'rasen' || f.art === 'wiese') assert.ok(sonne(D, f) >= 3, `${wo}: grass in the shade`);
      }
      assert.ok(!dinge(D).includes('feuerschale'), `${wo}: no open fire between walls`);
      eiben += D.hecken.some(h => h.kissen) ? 1 : 0;
    }
  assert.ok(eiben >= 20, `clipped yew in ${eiben} of the dark yards`);
});

test('a long garden of gravel is a garden: planting reaches into it from both sides, and a tree stands in it', () => {
  for (const ort of ['reihe-lang-sued', 'reihe-schmal'])
    for (const id of ['mediterran', 'kiesgarten']) {
      const { D, wo } = einer(ort, id),
        f = D.raum.mitte,
        K = GBFORM.kasten(f.P),
        voll = (K[1] - K[0]) * (K[3] - K[2]),
        m2 = GBFORM.inhalt(f.P);
      assert.ok(
        f.belag === 'kies' && m2 / voll < 0.78,
        `${wo}: ${Math.round((100 * m2) / voll)} % of its frame are gravel`
      );
      assert.ok(
        D.baeume.some(b => imGarten(D, b)),
        `${wo}: a tree`
      );
    }
});

test('the seat of a tiny yard: three themes, three places for it', () => {
  const X = ['abendgarten', 'rosengarten', 'landhaus'].map(id => einer('hof-winzig', id).D.raum.ziel.m[0]);
  for (const [i, a] of X.entries()) for (const b of X.slice(i + 1)) assert.ok(Math.abs(a - b) > 0.6, X.map(v => v.toFixed(1)).join(' ')); // prettier-ignore
});

test('one way, never two side by side; where a shed stands today it leads on to its door', () => {
  // how many metres of one way run beside another, closer than one would walk between them (where one goes on from the other's end, they are one way)
  const neben = (a, b) => {
    const [A, B] = [a, b].map(f =>
      GBFORM.kurve(
        f.linie.map(p => p.slice()),
        false,
        0.2
      )
    );
    return (
      0.2 *
      A.filter(p => {
        const W = B.map(q => Math.hypot(q[0] - p[0], q[1] - p[1])),
          i = W.indexOf(Math.min(...W));
        return i > 1 && i < B.length - 2 && W[i] < (a.b + b.b) / 2 + 1;
      }).length
    );
  };
  for (const ort of ['beispiel:reihe', 'reihe-lang-nord', ...ALLE])
    for (const { id, wo, D } of alle(ort)) {
      const { R, tueren } = D.L,
        W = D.flaechen.filter(f => f.art === 'weg' && f.linie && !/Tonnen|Beet/.test(f.name));
      for (const [i, a] of W.entries()) for (const b of W.slice(i + 1)) assert.ok(Math.min(neben(a, b), neben(b, a)) < 1.2, `${wo}: ${a.name} and ${b.name} side by side`); // prettier-ignore
      for (const t of tueren) {
        let n = 9;
        for (let k = 0; k < R.n; k++) if (D.art[k] && /^(weg|platz|terrasse)$/.test(D.flaechen[D.art[k] - 1].art)) n = Math.min(n, Math.hypot(R.ort(k)[0] - t.an[0], R.ort(k)[1] - t.an[1])); // prettier-ignore
        assert.ok(n < 0.7, `${wo}: ${n.toFixed(1)} m of planting before the door of the ${t.name}`);
      }
      if (ort === 'beispiel:reihe' && id !== 'bauerngarten') assert.ok(W.some(f => /Schuppen/.test(f.name) && f.belag === W.find(q => q.name === 'Gartenweg').belag), `${wo}: paved alike all the way`); // prettier-ignore
    }
});

// (seen on the live page on 1.1.2027, reihenhaus/modern: low grasses on both sides, and one sat at the table right beside the table of the neighbours)
test('beside the terrace of a terraced house stands a screen, in every template and on both sides', () => {
  for (const ort of ['beispiel:reihe', ...REIHE.filter(o => o !== 'reihe-ende')])
    for (const { wo, D, I } of alle(ort)) {
      const { L } = D,
        t = D.flaechen.find(f => f.art === 'terrasse').P.map(p => L.R.lok(p[0], p[1])),
        [u0, u1, v0] = [Math.min(...t.map(p => p[0])), Math.max(...t.map(p => p[0])), Math.min(...t.map(p => p[1]))],
        W = I.items.filter(it => it.typ === 'zaun-frei' && it.o.h >= 1.5).map(it => GBFORM.welt(it, GBFORM.kurve(it.o.f.p.map(p => [p[0], p[1]]), false, 0.1))); // prettier-ignore
      for (const u of [u0, u1]) {
        const S = Array.from({ length: 14 }, (_, i) => L.R.welt(u, v0 + 0.2 + 0.2 * i)),
          zu = S.filter(p => W.some(Q => Q.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.35))).length;
        assert.ok(zu >= 13, `${wo}: ${zu} of 14 places beside the terrace are closed`);
      }
      // (and nothing that stands on the terrace stands in it)
      for (const m of D.moebel)
        for (const q of W.flat()) assert.ok(m.P ? GBFORM.abstand(m.P, q[0], q[1]) < -0.04 : Math.hypot(q[0] - m.x, q[1] - m.y) > m.r + 0.04, `${wo}: ${m.was} in the screen`); // prettier-ignore
      assert.match(D.flaechen.find(f => f.art === 'terrasse').grund, /Sichtschutz/, wo);
    }
});

// (… and its garden lay open in the meadow next door on both sides)
test('every side of a small garden ends somewhere: at a hedge, a low fence, a wall, a house', () => {
  for (const ort of ['beispiel:reihe', ...REIHE, 'ecke-klein'])
    for (const { wo, D, site, I } of alle(ort)) {
      const r = rundum(D, site, I);
      assert.ok(r.zu > 0.95 && r.offen < 1.6, `${wo}: ${Math.round(100 * r.zu)} %, ${r.offen} m open in one piece`);
      // (low enough to talk over, or a screen beside the terrace)
      for (const q of (D.klein.linien || []).filter(q => q.rand)) assert.ok(q.o.h <= 1.25, `${wo}: a fence of ${q.o.h} m`); // prettier-ignore
    }
});

test('a way keeps its breadth: no hedge hangs over it, no bed lies on it, and a wheelbarrow passes the house', () => {
  for (const ort of [...REIHE, 'ecke-klein', 'ecke-offen'])
    for (const { wo, D, site, I } of alle(ort)) {
      const w = aufWegen(D),
        e = engstelle(D, site, I);
      assert.ok(w.hecke < 0.3, `${wo}: ${w.hecke} m of way under a hedge`);
      assert.ok(w.beet < 0.5, `${wo}: ${w.beet.toFixed(1)} m of bed on a way`);
      assert.ok(!e || e.b > 0.95, `${wo}: ${e && e.b.toFixed(2)} m wide at ${e && e.p}`);
    }
});

test('in a front garden of a few metres the way round the house runs along its wall, in one piece, and the bins stay at the gate', () => {
  for (const ort of ['reihe-ende', 'ecke-klein', 'ecke-offen'])
    for (const { wo, D, site } of alle(ort)) {
      const { L } = D,
        W = D.flaechen.filter(f => f.art === 'weg' && f.linie && /ums Haus|am Haus/.test(f.name)),
        vorn = p => gebiet(D, p[0], p[1]) === L.vorn,
        // (from the line of the front wall: beside the house the way goes on past its corner)
        wand = Math.min(...site.buildings[0].foot.map(p => L.R.lok(p[0], p[1])[1])),
        zumHaus = p => wand - L.R.lok(p[0], p[1])[1];
      let n = 0;
      for (const f of W)
        for (const p of GBFORM.kurve(
          f.linie.map(q => q.slice()),
          false,
          0.3
        ).filter(vorn)) {
          // prettier-ignore
          n++;
          assert.ok(zumHaus(p) - f.b / 2 < 0.6, `${wo}: ${(zumHaus(p) - f.b / 2).toFixed(1)} m from the wall`);
          for (const q of D.flaechen) if (q.P && q !== f && !q.gehbar && /^(platz|stell|beet|kueche)$/.test(q.art)) assert.ok(GBFORM.abstand(q.P, p[0], p[1]) < 0.05, `${wo}: the way runs across ${q.name}`); // prettier-ignore
        }
      assert.ok(n > 6, `${wo}: a way along the house`);
      assert.ok(
        dinge(D).some(s => /^al-tonnenbox/.test(s)),
        `${wo}: a place for the bins`
      );
    }
});
