// The floor under the shrubs (F17, package 5): beside the terrace, the seats and the ways it is planted until nothing of it shows, farther off it is high grass. Bare bark lay there before, in
// Modern and Mediterran up to a hundred square metres of it in sight (entwurf/entwurf_pflanzung.js D.grund). Invented plots of the acceptance; pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { motor, hol, grundstueck, ideenOrt, DB, GBFORM } from './planer_entwuerfe_hilfe.mjs';
const { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await motor();
await hol('gbau/gb_innen.js');
await hol('gbau/gb_mehr.js');
const { ENTGUETE } = await hol('entwurf/entwurf_guete.js'),
  { PFWERT } = await hol('pflege/pf_werte.js');
const ORTE = fileURLToPath(new URL('../../../tools/planer/abnahme_orte.mjs', import.meta.url)),
  DA = new Map(),
  WAS = { modern: ['teppich', 'polster'], mediterran: ['kiesbeet', 'teppich', 'polster'] },
  GARTEN = ['steil', 'hang', 'siedlung', 'ecke'].flatMap(ort => Object.keys(WAS).map(id => [ort, id]));
function garten(ort, id, aendern) {
  const k = ort + id + !!aendern;
  if (!DA.has(k)) {
    const P = grundstueck(JSON.parse(execFileSync(process.execPath, ['--no-warnings', ORTE, ort], { maxBuffer: 1 << 28 }))), // prettier-ignore
      site = ideenOrt(P);
    globalThis.GRUNDSTUECK = P;
    if (aendern) aendern(site);
    const L = ENTWURF.lies(site, {}),
      { K } = ENTVORLAGEN.fuer(L, {}).find(q => q.K.id === id),
      D = ENTWURF.zeichne(L, K, {}, { ...ENTWMOTOR.haken(site, DB), versuche: 1, streng: true });
    DA.set(k, { L, D, items: ENTWMOTOR.idee(D, site).items });
  }
  return DA.get(k);
}
const in_ = (g, x, y) => GBFORM.abstand(g.P, x, y) >= 0 && !(g.loecher || []).some(Q => GBFORM.abstand(Q, x, y) > 0),
  // how many square metres of these pieces lie within so many metres of a terrace, a seat (a) or a way (b)
  nah = (D, G, a, b) => {
    const S = D.flaechen.filter(f => /^(terrasse|platz)$/.test(f.art) && f.P),
      W = D.flaechen.filter(f => f.art === 'weg' && f.dicht);
    let n = 0;
    for (const g of G) {
      const K = GBFORM.kasten(g.P);
      for (let x = K[0]; x < K[1]; x += 0.4)
        for (let y = K[2]; y < K[3]; y += 0.4)
          if (in_(g, x, y) && (S.some(f => GBFORM.abstand(f.P, x, y) > -a) || W.some(f => f.dicht.some(p => Math.hypot(p[0] - x, p[1] - y) < b + f.b / 2)))) n += 0.16; // prettier-ignore
    }
    return n;
  };

test('no bare bark under the shrubs, neither near nor far', () => {
  for (const [ort, id] of GARTEN) {
    const { D, items } = garten(ort, id),
      leer = D.grund.filter(g => g.art === 'mulch');
    assert.equal(leer.length, 0, `${ort}/${id}: ${Math.round(leer.reduce((s, g) => s + g.m2, 0))} m² of bark`);
    assert.ok(!items.some(q => q.typ === 'beet-frei' && q.o.pflanzung === 'leer' && q.st === 'ent-gehoelz'), `${ort}/${id}`); // prettier-ignore
  }
});

test('beside the terrace, the seats and the ways it is planted, each garden in its own way', () => {
  let da = 0;
  for (const [ort, id] of GARTEN) {
    const { D, items } = garten(ort, id),
      wo = `${ort}/${id}`,
      gras = nah(
        D,
        D.grund.filter(g => g.art === 'saum'),
        2.5,
        0.7
      ),
      dicht = D.grund.filter(g => WAS[id].includes(g.art));
    assert.ok(gras < 5, `${wo}: ${gras.toFixed(1)} m² of high grass right beside where one sits and walks`);
    for (const g of D.grund) assert.ok(['saum', ...WAS[id]].includes(g.art), `${wo}: ${g.art}`);
    if (dicht.length) da++;
    assert.ok(items.filter(q => q.typ === 'beet-frei' && WAS[id].includes(q.o.pflanzung) && q.st === 'ent-gehoelz').length >= dicht.length, wo); // prettier-ignore
  }
  assert.ok(da >= 6, `only ${da} of ${GARTEN.length} gardens have planted ground`);
});

test('it is planted where one sees it, not everywhere: it costs as much as a bed', () => {
  for (const [ort, id] of GARTEN) {
    const { D } = garten(ort, id),
      wo = `${ort}/${id}`,
      G = D.grund.filter(g => g.art !== 'saum'),
      m2 = G.reduce((s, g) => s + g.m2, 0);
    // (on a steep plot the terrace stands over a bank that has to be held)
    assert.ok(m2 <= (ort === 'steil' ? 45 : 20) + 0.1 * D.gartenM2, `${wo}: ${Math.round(m2)} m² planted in a garden of ${Math.round(D.gartenM2)}`); // prettier-ignore
    // few and large
    for (const g of D.grund) assert.ok(g.m2 >= 1.5 || D.grund.length < 4, `${wo}: a piece of ${g.m2} m²`);
  }
});

test('what loves the sun stands in the sun, what bears shade in the shade, and no chippings lie on a bank', () => {
  const mittel = (L, g, W) => {
    const K = GBFORM.kasten(g.P);
    let n = 0,
      s = 0;
    for (let x = K[0]; x < K[1]; x += 0.5)
      for (let y = K[2]; y < K[3]; y += 0.5) {
        const k = in_(g, x, y) ? L.R.zelle(...L.R.lok(x, y)) : -1;
        if (k >= 0 && L.innen[k]) ((n += 1), (s += W[k]));
      }
    return n ? s / n : 0;
  };
  for (const [ort, id] of GARTEN) {
    const { D, L } = garten(ort, id);
    for (const g of D.grund.filter(g => g.art !== 'saum' && g.m2 > 4)) {
      const h = mittel(L, g, L.sonne),
        wo = `${ort}/${id}: ${g.art}, ${g.m2} m²`;
      if (g.art !== 'teppich') assert.ok(h >= 4.5, `${wo} with ${h.toFixed(1)} hours of sun`);
      if (g.art === 'kiesbeet' && L.relief) assert.ok(mittel(L, g, L.relief.steil) < 0.25, `${wo} on a bank of ${Math.round(mittel(L, g, L.relief.steil) * 100)} %`); // prettier-ignore
    }
  }
});

test('its work is counted, as the care window counts it: less than half of an ordinary bed', () => {
  const { D } = garten('steil', 'modern'),
    jahr = grund => ENTGUETE.miss(Object.assign(Object.create(D), { grund })).zahlen.stundenJahr,
    dicht = D.grund.filter(g => PFWERT.DICHT[g.art]),
    soll = dicht.reduce((s, g) => s + g.m2 * ENTGUETE.STUNDEN.beet * PFWERT.DICHT[g.art], 0);
  assert.ok(soll > 4, `only ${soll.toFixed(1)} hours`);
  // (the hours of a year are told in steps of five)
  const mehr = jahr(D.grund) - jahr([]);
  assert.ok(mehr > 0 && Math.abs(mehr - soll) < 5, `${jahr(D.grund)} instead of ${jahr([])} + ${soll.toFixed(1)} hours a year`); // prettier-ignore
});

test('the garden that is not one of the planner keeps its ground as it was', () => {
  const { D } = garten('siedlung', 'modern', site => (delete site.formen, delete site.ring));
  assert.ok(D.grund.length && D.grund.every(g => g.art === 'mulch'), D.grund.map(g => g.art).join());
});
