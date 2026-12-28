// entwurf_halt / entwurf_wandel (src/entwurf/): a garden somebody changes. On small, large and sloping plots, in soft, straight, round and diagonal gardens: drawn again from what it says of
// itself a garden is the same; whatever one moves, enlarges, takes away, swaps or puts in is there afterwards and the rest has stayed – or there is a sentence that says why not.
// Run: node --test viz3/test/unit/entwurf_wandel.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { ENTHALT } from '../../src/entwurf/entwurf_halt.js';
import { ENTWANDEL } from '../../src/entwurf/entwurf_wandel.js';
import { ENTBEREICH } from '../../src/entwurf/entwurf_bereiche.js';
import { ENTVORLAGEN } from '../../src/entwurf/entwurf_vorlagen.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { FELD } from '../../extra/entwurf/gelaende.mjs';

const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  FERTIG = new Map(),
  garten = (ort, idee, antworten = {}) => {
    const k = [ort, idee, JSON.stringify(antworten)].join('/');
    if (!FERTIG.has(k)) {
      const L = ENTWURF.lies(FELD[ort](), {}),
        a = ENTVORLAGEN.fuer(L, antworten).find(x => x.K.id === idee);
      FERTIG.set(k, ENTWURF.zeichne(L, a.K, antworten, { versuche: 1, streng: true }));
    }
    return FERTIG.get(k);
  },
  platz = (D, id) => ENTWANDEL.platz(D, id),
  tu = (D, was) => ENTWANDEL.tu(D, was),
  wert = (D, k) => (D.art[k] ? D.flaechen[D.art[k] - 1].id : '-'),
  // the share of the plot that is something else now
  anders = (D, E) => {
    let [n, m] = [0, 0];
    for (let k = 0; k < D.L.R.n; k++) if (D.L.innen[k]) (n++, (m += wert(D, k) !== wert(E, k)));
    return m / n;
  },
  welt = (D, u, v) => D.L.R.welt(u, v);

// what holds for every garden, whatever somebody has done to it
function ganz(D, wo) {
  const bd = D.L.site.boundary;
  assert.ok(D.guete.punkte > 60, `${wo}: ${D.guete.punkte} Punkte, ${D.guete.maengel.join(' ')}`);
  for (const f of D.flaechen) {
    if (!f.P || f.bestand) continue;
    const P = f.P.some(p => !p[2]) ? GBFORM.kurve(f.P, true, 0.4) : f.P;
    for (const p of P) {
      assert.ok(GBFORM.abstand(bd, p[0], p[1]) > -0.75, `${wo}: ${f.name} ragt ${(-GBFORM.abstand(bd, p[0], p[1])).toFixed(2)} m über die Grenze`); // prettier-ignore
      assert.ok(!D.L.site.buildings.some(b => GBFORM.abstand(b.foot, p[0], p[1]) > 0.75), `${wo}: ${f.name} liegt in einem Haus`); // prettier-ignore
    }
  }
  // no two rooms on one another
  const F = D.flaechen.filter(
    f => f.P && f.r !== undefined && (f.ecke || ENTWANDEL.RAEUME[f.id] || f.id === 'haeuschen')
  );
  for (const [i, a] of F.entries())
    for (const b of F.slice(i + 1)) {
      const m = GBFORM.mitte(a.P);
      assert.ok(!GBFORM.drin(b.P, m[0], m[1]), `${wo}: ${a.name} liegt auf ${b.name}`);
    }
}
// it worked, or it says why it did not
function satz(r, wo) {
  if (r.D) return ganz(r.D, wo);
  assert.ok(/[.!?]$/.test(r.satz) && !/undefined|NaN|\{/.test(r.satz), `${wo}: „${r.satz}“`);
}

const GAERTEN = [
  ['siedlung', 'familiengarten'],
  ['reihenhaus', 'rosengarten'],
  ['hang', 'naturgarten'],
  ['sued', 'modern'],
  ['ecke', 'tafelgarten'],
  ['eben1800', 'selbstversorger'],
  ['land3000', 'japanisch'],
  ['hang2500-ab15', 'modern'],
];

test('drawn again from what it says of itself a garden is the same', () => {
  for (const [o, i] of GAERTEN) {
    const D = garten(o, i),
      plan = JSON.parse(JSON.stringify(ENTHALT.ist(D))),
      E = ENTWURF.zeichne(D.L, D.K, D.wunsch.antworten, { ...D.wunsch.o, streng: true, variante: { ...D.o, plan } });
    assert.ok(anders(D, E) < 0.012, `${o}/${i}: ${(100 * anders(D, E)).toFixed(1)} % sind anders`);
    assert.ok(JSON.stringify(plan).length < 12000, `${o}/${i}: ${JSON.stringify(plan).length} Zeichen`);
    // … and a second time
    const P2 = ENTHALT.ist(E),
      F = ENTWURF.zeichne(E.L, E.K, E.wunsch.antworten, {
        ...E.wunsch.o,
        streng: true,
        variante: { ...E.o, plan: P2 },
      });
    assert.ok(anders(D, F) < 0.015, `${o}/${i}, zweimal: ${(100 * anders(D, F)).toFixed(1)} %`);
  }
});

test('every place says what can be done to it, and that is done or refused with a sentence', () => {
  let [ging, nicht] = [0, 0];
  for (const [o, i] of GAERTEN) {
    const D = garten(o, i),
      P = ENTWANDEL.plaetze(D);
    assert.ok(P.length > 3, `${o}/${i}: ${P.length} Plätze`);
    assert.equal(new Set(P.map(p => p.id)).size, P.length, 'every id once');
    for (const p of P) {
      assert.ok(p.name && p.m.every(Number.isFinite) && p.m2 > 0, JSON.stringify(p).slice(0, 200));
      const U = ENTWANDEL.umriss(D, p.id);
      assert.ok(U && U.P.length > 2, `${o}/${i}: ${p.id} hat keinen Umriss`);
      if (p.P && p.art !== 'mitte') assert.equal((ENTWANDEL.bei(D, GBFORM.mitte(p.P)) || {}).id, p.id, `${o}/${i}: ein Klick auf ${p.id}`); // prettier-ignore
    }
    // one of each kind of place (all of them would take minutes)
    const da = new Set();
    for (const p of P) {
      if (da.has(p.art)) continue;
      da.add(p.art);
      for (const [k, was] of [
        ['groesser', { tu: 'groesse', id: p.id, mal: 1.25 }],
        ['kleiner', { tu: 'groesse', id: p.id, mal: 0.8 }],
        ['weg', { tu: 'weg', id: p.id }],
      ]) {
        if (!p.kann[k]) continue;
        const r = tu(D, was),
          wo = `${o}/${i} ${k} ${p.id}`,
          q = r.D && platz(r.D, p.id);
        satz(r, wo);
        if (!r.D) {
          nicht++;
          continue;
        }
        ging++;
        if (k === 'weg')
          assert.ok(!q || p.art === 'mitte' || p.art === 'teil' || p.art === 'fuell', `${wo}: ist noch da`); // prettier-ignore
        else assert.ok(q && (k === 'groesser' ? q.m2 > p.m2 : q.m2 < p.m2), `${wo}: ${p.m2} → ${q && q.m2}`);
        // (what nobody has touched stays; round a part its neighbours move)
        assert.ok(anders(D, r.D) < (p.art === 'teil' || p.art === 'mitte' ? 0.45 : 0.2), `${wo}: ${(100 * anders(D, r.D)).toFixed(0)} % sind anders`); // prettier-ignore
      }
    }
  }
  assert.ok(ging > 3 * nicht, `${ging} gingen, ${nicht} nicht`);
});

test('a place goes where one puts it, or says why it lies elsewhere', () => {
  for (const [o, i, id, u, v] of [
    ['siedlung', 'familiengarten', 'spiel', 3, 9],
    ['sued', 'modern', 'ziel', -4, 9],
    ['land3000', 'japanisch', 'ziel', 8, 10],
    ['land3000', 'japanisch', 'kueche', -9, 6],
  ]) {
    const D = garten(o, i);
    if (!platz(D, id)) continue;
    const nach = welt(D, u, v),
      r = tu(D, { tu: 'schiebe', id, nach });
    satz(r, `${o}/${i} ${id}`);
    if (!r.D) continue;
    const p = platz(r.D, id),
      d = weit(p.m, nach);
    assert.ok(d < Math.max(3, 1.2 * p.r) + 0.1, `${o}/${i} ${id}: ${d.toFixed(1)} m daneben`);
    assert.ok(d < 0.85 || r.satz, `${o}/${i} ${id}: ${d.toFixed(1)} m daneben, ohne ein Wort`);
  }
  // beyond the border
  const D = garten('siedlung', 'familiengarten'),
    r = tu(D, { tu: 'schiebe', id: ENTWANDEL.plaetze(D).find(p => p.kann.schieben).id, nach: [500, 500] });
  assert.equal(r.D, null);
  assert.equal(r.satz, 'Dort endet das Grundstück.');
});

test('what is offered fits, lies under the pointer as large as it will be, and can be put in', () => {
  for (const [o, i, n] of [
    ['siedlung', 'familiengarten', 4],
    ['hang', 'naturgarten', 3],
    ['land3000', 'japanisch', 3],
  ]) {
    const D = garten(o, i),
      A = ENTWANDEL.angebot(D);
    assert.ok(A.length > 15 && A.every(a => a.name && a.kurz && Number.isFinite(a.wert)));
    for (const a of A.filter(q => !q.da && q.gruppe !== 'teil' && q.wert > 0.3).slice(0, n)) {
      const r = tu(D, { tu: 'dazu', neu: a.id }),
        wo = `${o}/${i} dazu ${[].concat(a.id)[0]}`;
      satz(r, wo);
      if (!r.D) continue;
      const p = platz(r.D, r.id);
      assert.ok(p, `${wo}: ${r.id} ist nicht da`);
      const F = ENTWANDEL.figur(D, [].concat(a.id).find(x => ENTWANDEL.finde(x).ecke === (r.D.flaechen.find(f => f.id === r.id) || {}).ecke) || a.id, p.m); // prettier-ignore
      assert.ok(F && F.length > 2 && weit(GBFORM.mitte(F), p.m) < 0.5, `${wo}: der Schatten liegt woanders`);
      // … and out again: the garden it was before
      const z = tu(r.D, { tu: 'weg', id: r.id });
      satz(z, wo + ', wieder weg');
      assert.ok(z.D && !platz(z.D, r.id), `${wo}: geht nicht wieder weg`);
    }
  }
});

test('the parts of a large plot: larger, smaller, a side, another kind, swapped, one more', () => {
  for (const [o, i] of [
    ['land3000', 'japanisch'],
    ['hang2500-ab15', 'modern'],
    ['eben1800', 'selbstversorger'],
  ]) {
    const D = garten(o, i),
      Z = ENTWANDEL.plaetze(D).filter(p => p.art === 'teil'),
      land = Z.reduce((s, p) => s + p.m2, 0);
    assert.ok(Z.length > 2, `${o}/${i}: ${Z.length} Bereiche`);
    // (mehr: so much of it the house garden may have given or got)
    const gut = (r, wo, mehr = 0) => {
      satz(r, wo);
      if (!r.D) return;
      const Y = ENTWANDEL.plaetze(r.D).filter(p => p.art === 'teil');
      assert.ok(Math.abs(Y.reduce((s, p) => s + p.m2, 0) - land) < 0.04 * land + 30 + mehr, `${wo}: ein Stück fehlt`);
      for (const p of Y) assert.ok(p.m2 > 0.5 * ENTBEREICH.finde(p.was.slice(5)).m2[0], `${wo}: ${p.name} hat nur ${p.m2} m²`); // prettier-ignore
    };
    const a = Z[0],
      G = ENTWANDEL.griffe(D, a.id);
    assert.ok(G.length, `${o}/${i}: ${a.id} hat keinen Griff`);
    // (what one sees while pulling is what one gets)
    for (const d of [2.5, -2]) {
      const V = ENTWANDEL.vorschau(D, a.id, G[0].seite, d),
        r = tu(D, { tu: 'rand', id: a.id, seite: G[0].seite, d });
      gut(r, `${o}/${i} Rand ${d}`, 1.3 * Math.abs(d) * G[0].laenge);
      assert.equal(!!V.P, !!r.D || !V.satz, `${o}/${i}: Vorschau und Ergebnis`);
      if (!r.D) continue;
      const p = platz(r.D, a.id);
      assert.ok(d > 0 ? p.m2 > a.m2 : p.m2 < a.m2, `${o}/${i} Rand ${d}: ${a.m2} → ${p.m2}`);
    }
    const I = ENTWANDEL.ideen(D, a.id, 6);
    assert.ok(I.length > 2 && I[0].anders, `${o}/${i}: ${I.length} Ideen`);
    for (const q of I.slice(0, 3)) {
      const r = tu(D, q.was);
      gut(r, `${o}/${i} ${a.id} → ${q.name}`);
      if (r.D) assert.equal(platz(r.D, a.id).name, q.name);
    }
    gut(tu(D, { tu: 'tausche', id: Z[0].id, mit: Z[1].id }), `${o}/${i} getauscht`);
    const neu = ENTWANDEL.angebot(D).find(q => q.gruppe === 'teil' && !q.da && q.wert > 0.2);
    if (neu) {
      const r = tu(D, { tu: 'dazu', neu: neu.id });
      satz(r, `${o}/${i} + ${neu.name}`);
      if (r.D) assert.equal(platz(r.D, r.id).was, neu.id);
    }
  }
});

test('one change after the other, and all of them are still there', () => {
  let D = garten('land3000', 'japanisch');
  const Z = ENTWANDEL.plaetze(D).filter(p => p.art === 'teil'),
    tat = [];
  for (const was of [
    { tu: 'groesse', id: 'terrasse', mal: 1.25 },
    { tu: 'dazu', neu: 'ecke-abendbank' },
    { tu: 'groesse', id: Z[0].id, mal: 1.2 },
    { tu: 'weg', id: 'hof' },
    { tu: 'dazu', neu: ['ecke-feuerplatz', 'feuer'] },
  ]) {
    const r = tu(D, was);
    satz(r, JSON.stringify(was));
    if (r.D) [D] = [r.D, tat.push(was)];
  }
  assert.ok(tat.length >= 4, `${tat.length} von 5`);
  const P = ENTWANDEL.plaetze(D).map(p => p.id);
  assert.ok(P.some(id => /ecke-abendbank$/.test(id)) && P.some(id => /ecke-feuerplatz$|^feuer$/.test(id)) && !P.includes('hof'), P.join(' ')); // prettier-ignore
});
