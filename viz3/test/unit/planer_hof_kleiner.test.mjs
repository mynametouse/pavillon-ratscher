// A yard behind the house that is most of the garden (the aerial photo shows it, grund/baeume/boden_fund.js). „What is there stays“ made a grey yard with a bed at its end of every proposal there. Now
// the plot itself suggests that it gets smaller: a terrace before the door stays, the rest is taken up, and the design says so. Somebody who answers „Alles bleibt“ keeps his yard, a yard the cars
// need and one before the house are never touched. Invented plots of the acceptance; pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { motor, hol, grundstueck, ideenOrt, urteil, DB, GBFORM } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await motor(),
  { ENTLAGE } = await hol('entwurf/entwurf_lage.js'),
  { ENTFRAGEN } = await hol('entwurf/entwurf_fragen.js');
await hol('gbau/gb_innen.js');
await hol('gbau/gb_mehr.js');
const ABNAHME = fileURLToPath(new URL('../../../tools/planer/abnahme_orte.mjs', import.meta.url)),
  hof = umriss => ({ id: 'hof1', typ: 'flaeche', art: 'hof', umriss, sicher: 0.8, quelle: 'luftbild' }),
  kasten = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], // prettier-ignore
  // plot, what is laid into it
  ORTE = {
    // a terraced house, its yard as wide as the house and ten metres deep: two thirds of the garden
    reihe: ['reihenhaus', hof([[-11.23, -21.79], [-5.41, -23.91], [-1.67, -13.65], [-7.5, -11.53]])], // prettier-ignore
    // a yard round a house on 800 m², with the terrace of the plot in it: most of it lies behind the house
    gross: ['siedlung', hof(kasten(-10, 10, -32, -4))],
    // … the same, and a garage at its end
    auto: ['siedlung', hof(kasten(-10, 10, -32, -4)), { id: 'haus2', typ: 'haus', funktion: 'garage', dach: 'flach', grundriss: kasten(4, 9.5, -38, -32) }], // prettier-ignore
    // before the house
    vorn: ['siedlung', hof(kasten(-10, 10, -6, 0))],
    // a yard of 30 m² in a garden of 500
    klein: ['siedlung', hof(kasten(-5, 5, -18, -15))],
  },
  DA = new Map();
function platz(wo) {
  if (!DA.has(wo)) {
    const [ort, ...dazu] = ORTE[wo],
      p = JSON.parse(execFileSync(process.execPath, ['--no-warnings', ABNAHME, ort], { maxBuffer: 1 << 28 }));
    p.bestand.push(...dazu);
    const P = grundstueck(p),
      site = ideenOrt(P);
    DA.set(wo, { P, site, L: ENTWURF.lies(site, {}) });
  }
  const O = DA.get(wo);
  globalThis.GRUNDSTUECK = O.P;
  return O;
}
function garten(wo, id, antworten = {}) {
  const { site, L } = platz(wo),
    { K } = ENTVORLAGEN.fuer(L, antworten).find(q => q.K.id === id),
    D = ENTWURF.zeichne(L, K, antworten, { ...ENTWMOTOR.haken(site, DB), versuche: 1, streng: true });
  return { D, L, site, idee: ENTWMOTOR.idee(D, site) };
}
const frage = L => ENTFRAGEN.fuer(L).find(f => f.id === 'bestand'),
  // m² of the garden proper under what fits
  m2 = (D, art) => D.L.gebiet.reduce((s, g, k) => s + (g === 1 && D.art[k] && art(D.flaechen[D.art[k] - 1]) ? D.L.q * D.L.q : 0), 0), // prettier-ignore
  grau = f =>
    /^(terrasse|platz|weg|bestand|hof|stell)$/.test(f.art) && !/^(holz|mulch|kies|splitt|tritt)$/.test(f.belag || '');

test('the plot says itself that its yard is most of the garden, and suggests that it gets smaller', () => {
  for (const wo of ['reihe', 'gross']) {
    const { L } = platz(wo);
    assert.ok(L.hof && L.hof.zuviel && L.hof.m2 > 50, wo + JSON.stringify(L.hof));
    assert.equal(frage(L).vorschlag(L), 'hof', wo);
    assert.ok(frage(L).opt.some(o => o.id === 'hof'));
    assert.ok(
      L.befund.some(b => b.id === 'hof' && / m² gepflastert/.test(b.satz)),
      wo + ' is not told'
    );
  }
});

test('a yard the cars need, one before the house and a small one stay, and nobody is asked about them', () => {
  for (const wo of ['auto', 'vorn', 'klein']) {
    const { L } = platz(wo);
    assert.ok(!(L.hof && L.hof.zuviel), wo + JSON.stringify(L.hof));
    assert.equal(frage(L).vorschlag(L), 'bleibt', wo);
    assert.ok(!frage(L).opt.some(o => o.id === 'hof'), wo);
    assert.equal(ENTLAGE.ohneHof(L), L, wo);
  }
});

test('the terraced house: a terrace stays, the rest becomes garden, and the design says how much', () => {
  for (const id of ['familiengarten', 'naturgarten', 'modern', 'bauerngarten']) {
    const { D, L, idee } = garten('reihe', id),
      weg = D.text.warum.find(w => w.was === 'Kommt weg');
    assert.ok(
      D.flaechen.some(f => f.art === 'terrasse' && f.bestand && f.m2 > 14),
      id + ': no terrace of today'
    );
    assert.ok(m2(D, grau) < 0.5 * L.typ.garten, `${id}: ${Math.round(m2(D, grau))} of ${L.typ.garten} m² are grey`);
    assert.ok(weg && /gepflastert/.test(weg.satz) && /versickert/.test(weg.satz) && /Kosten/.test(weg.satz), id + JSON.stringify(weg)); // prettier-ignore
    const n = +weg.satz.match(/(\d+) m² davon/)[1];
    assert.ok(n > 25 && n < L.hof.m2 - 12, `${id}: ${n} of ${L.hof.m2}`);
    // (judged on the plot as it is then: nothing lies on the paving that stays)
    assert.deepEqual(urteil(idee, D.L.site).fehler.filter(q => q.art !== 'berater').map(q => q.text), [], id); // prettier-ignore
  }
});

test('the house with a yard all round: before it and beside it the yard stays', () => {
  const { D, L } = garten('gross', 'landhaus'),
    B = D.L.site.belag.filter(b => b.art === 'hof');
  assert.ok(B.length, 'nothing is left of it');
  for (const b of B) for (const p of b.P) assert.ok(L.R.lok(p[0], p[1])[1] < 0.3, 'behind the house: ' + p);
  // (twenty metres by eleven, the house stands in the middle of it)
  assert.ok(
    Math.abs(B.reduce((s, b) => s + Math.abs(GBFORM.inhalt(b.P)), 0) - 220) < 4,
    'beside the house and before it'
  );
  // (… and what goes is the yard behind the house without the terrace: 340 m² of it, 24 of them terrace)
  assert.ok(Math.abs(D.L.rueckbau.hof - 316) < 5 && D.L.rueckbau.von === 340, JSON.stringify(D.L.rueckbau));
  // (the terrace that is there is the terrace)
  assert.equal(D.L.site.belag.filter(b => b.art === 'terrasse').length, 1);
});

test('„Alles bleibt“ leaves the yard, „Wege und Terrasse dürfen neu“ takes it too', () => {
  const bleibt = garten('reihe', 'familiengarten', { bestand: 'bleibt' }),
    neu = garten('reihe', 'familiengarten', { bestand: 'wege' });
  assert.ok(m2(bleibt.D, grau) > 0.55 * bleibt.L.typ.garten, 'the yard is gone');
  assert.ok(!bleibt.D.text.warum.some(w => w.was === 'Kommt weg'));
  assert.ok(m2(neu.D, grau) < 0.5 * neu.L.typ.garten && !neu.D.flaechen.some(f => f.art === 'terrasse' && f.bestand));
  assert.ok(/gepflastert/.test(neu.D.text.warum.find(w => w.was === 'Kommt weg').satz));
});
