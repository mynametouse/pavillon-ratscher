// what is said about a garden drawn for the plot is true, and the same everywhere: the words on the card, the plan and the garden one walks through (src/entwurf, src/grund/entwuerfe/entw_motor.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hol, DB, GBIDEEN, ENTWLAGE, GBFORM, grundstueck, ideenOrt, motor } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF, ENTVORLAGEN, ENTWMOTOR, entwurf } = await motor(),
  DA = new Map();
function garten(n, id, antworten = {}) {
  const k = JSON.stringify([n, id, antworten]);
  if (!DA.has(k)) {
    const p = grundstueck(n);
    globalThis.GRUNDSTUECK = p;
    const site = ideenOrt(p);
    DA.set(k, { site, D: entwurf(site, id, antworten) });
  }
  return DA.get(k);
}
const was = it => (it.typ === 'ding' && it.o.moebel ? it.o.moebel[0].d : it.typ);

test('as many chairs in the words as in the plan and round the table one sits at', () => {
  const ZAHL = { 2: 'zwei', 4: 'vier', 6: 'sechs' },
    n = { 0: 0, 2: 0, 4: 0, 6: 0 };
  for (const p of ['reihe', 'klein', 'teich', 1, 6, 9])
    for (const id of ['klar', 'diagonal', 'wild']) {
      const { site, D } = garten(p, id);
      if (!D) continue;
      const wo = `${p}/${id}`,
        stuehle = D.moebel.filter(m => m.was === 'stuhl').length,
        satz = D.terrasse.grund,
        I = ENTWMOTOR.idee(D, site).items.filter(it => it.st === 'terrasse').map(was),
        sitze = { tafel: 6, gartengarnitur: 2 }[I.find(w => w === 'tafel' || w === 'gartengarnitur')] ?? I.filter(w => /stuhl$/.test(w)).length; // prettier-ignore
      n[stuehle]++;
      assert.equal(sitze, stuehle, `${wo}: ${stuehle} drawn, ${sitze} in the garden`);
      const m = satz.match(/Tisch mit (\S+) Stühlen/);
      if (m) assert.equal(m[1], ZAHL[stuehle], `${wo}: ${satz}`);
    }
  assert.ok(n[6] && n[4], 'large tables and small ones: ' + JSON.stringify(n));
});

test('no card speaks against its own garden', () => {
  for (const p of ['reihe', 'klein', 'steil', 'teich', 'hof', 1, 5]) {
    const g = grundstueck(p);
    globalThis.GRUNDSTUECK = g;
    const V = ENTVORLAGEN.fuer(ENTWURF.lies(ideenOrt(g), {}), {});
    // (V57: a court, a narrow garden, a gravel garden are offered only where the plot is one for them)
    assert.ok(V.length >= ENTVORLAGEN.LISTE.filter(v => !v.passt).length && V.length >= 15, `${p}: ${V.length}`);
    for (const { K, warum } of V) assert.doesNotMatch(warum, /^(Dafür ist|Für große Kreise fehlt|Eine Lichtung braucht|Schwünge brauchen|Eine Achse braucht|Am Hang bricht|Zu viel Schatten|Für Ernte im Großen ist)/, `${p}/${K.id}`); // prettier-ignore
  }
});

test('a card tells which wishes its garden meets, and which it has no room for', () => {
  const { site, D } = garten('teich', 'klar', { wofuer: ['gemuese', 'feuer', 'wasser'] }),
    k = ENTWMOTOR.karte(D, site);
  assert.match(k.wunsch, /Gemüse/);
  for (const w of ['Gemüse', 'Feuer', 'Wasser']) assert.match(k.wunsch, new RegExp(w), k.wunsch);
  // the row house has no room for all of it: every wish is named, those without a room of their own as what they are
  const eng = garten('reihe', 'klar', { wofuer: ['gemuese', 'feuer', 'wasser'], haus: ['pavillon'] }),
    satz = ENTWMOTOR.karte(eng.D, eng.site).wunsch,
    [mit, ohne2 = ''] = satz.split('Kein Platz für:');
  for (const [w, r] of [['Gemüse', 'kueche'], ['Wasser', 'wasser'], ['Gartenhaus', 'haeuschen']]) assert.match(eng.D.raum[r] ? mit : ohne2, new RegExp(w), `${w}: ${satz}`); // prettier-ignore
  assert.ok(ohne2, 'the example has a wish without room: ' + satz);
  // nobody asked: nothing is said
  const ohne = garten('teich', 'klar');
  assert.equal(ENTWMOTOR.karte(ohne.D, ohne.site).wunsch, '');
});

test('no raised bed lies so that the adviser would turn it', () => {
  for (const [p, id] of [
    ['reihe', 'diagonal'],
    ['reihe', 'ernte'],
    ['klein', 'ernte'],
  ]) {
    // prettier-ignore
    const { site, D } = garten(p, id);
    if (!D) continue;
    const L = GBIDEEN.pruefe(ENTWMOTOR.idee(D, site), site, ENTWLAGE.recht(DB, site.land), {}),
      T = (Array.isArray(L) ? L : Object.values(L).flat()).map(h => String(h.text || h));
    assert.deepEqual(
      T.filter(t => /Ost-West/.test(t)),
      [],
      `${p}/${id}`
    );
  }
});
