// v27-netz: the real numbers of waldgarten.json (viz3/extra/waldgarten, written by `wissen`) through GPWALD: the contract holds, every kind of plant comes out in
// whole sentences, and a planted forest garden bears about what the study of Freising says (Knoll 2025, HSWT: 66 plants, fruit in kg a year).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GPWALD } from '../../src/gplan/gp_waldgarten.js';
import { GPWALDSCHEMA as SCH } from '../../src/gplan/gp_waldgarten_schema.js';
import { GPWALDWORT as T } from '../../src/gplan/gp_waldgarten_worte.js';
const wo = f => new URL('../../extra/' + f, import.meta.url),
  WALD = wo('waldgarten/dist/gartenplaner/waldgarten.json'),
  da = fs.existsSync(WALD),
  lies = f => JSON.parse(fs.readFileSync(f, 'utf8')),
  P = lies(wo('pflanzen/dist/gartenplaner/pflanzen.json')),
  W = da ? lies(WALD) : null,
  D = GPWALD.daten({ pflanzen: P, regeln: lies(wo('pflanzen/dist/gartenplaner/regeln.json')), wald: W }),
  mit = da ? {} : { skip: 'waldgarten.json liegt noch nicht hier' },
  FELD = { boundary: [[-30, -30], [32, -30], [32, 40], [-30, 40]], buildings: [], trees: [], paths: [] }; // prettier-ignore

test('waldgarten.json hält den Vertrag, und jede Pflanze des Planers hat einen Eintrag', mit, () => {
  const R = SCH.pruefe(W, P);
  assert.deepEqual(R.errors, []);
  const ohne = P.arten.filter(p => D.W(p.id).geschaetzt).map(p => p.id);
  assert.ok(ohne.length < P.arten.length * 0.05, 'ohne Eintrag: ' + ohne.join(' '));
  for (const p of P.arten)
    assert.ok(T.kennt(p.name), 'kein Geschlecht für ' + p.name + ' (gp_waldgarten_worte.js ENDE)');
});
test('Alle Arten in einem Garten: jeder Satz ist ganz, jede Zahl ist eine', mit, () => {
  const pflanzen = P.arten.map((p, i) => ({
      key: 'p' + i,
      id: p.id,
      x: -28 + (i % 14) * 4.2,
      y: -28 + Math.floor(i / 14) * 5,
      alter: 0,
    })),
    R = GPWALD.rechne({ daten: D, site: FELD, pflanzen, bauten: [], jahr: 12 }),
    S = [
      ...R.paare.map(q => q.satz),
      ...R.gruppen.map(q => q.satz),
      ...Object.values(R.je).flatMap(k => k.saetze),
      ...R.luecken.flatMap(l => [l.satz, ...l.fuellt.map(f => f.warum)]),
      ...R.tiere.map(t => t.satz),
      R.essen.satz,
      ...R.essen.mehr.map(m => m.satz),
    ];
  assert.equal(Object.keys(R.je).length, P.arten.length);
  for (const s of S) assert.ok(/^[A-ZÄÖÜ0-9½].*[.!]$/.test(s) && !/undefined|NaN|null|  /.test(s), s);
  for (const k of Object.values(R.je))
    assert.ok([k.sonne_h, k.traegt, k.kg, k.n.braucht, k.n.bekommt].every(Number.isFinite), k.name);
  assert.ok(R.essen.monate.every(m => m.anteil.vitc >= 0 && m.anteil.vitc <= 1));
});
test('Ernte in der Größenordnung der Studie aus Freising (Knoll 2025)', mit, () => {
  const L = [['apfel-rebella', 3], ['apfel-rewena', 3], ['zwetsche-stanley', 2], ['zwetsche-wangenheim', 2], ['quitte', 2], ['birne-williams', 1], ['birne-clapps', 1], ['suesskirsche-regina', 1], ['suesskirsche-namare', 1], ['himbeere-herbst', 15], ['felsenbirne', 2], ['kornelkirsche', 1], ['aronia', 1], ['hasel', 3], ['johannisbeere-rot', 4], ['stachelbeere', 4]], // prettier-ignore
    pflanzen = L.flatMap(([id, n]) => Array(n).fill(id)).map((id, i) => ({
      key: 'p' + i,
      id,
      x: -28 + (i % 8) * 7.5,
      y: -28 + Math.floor(i / 8) * 7.5,
    })),
    ein = { daten: D, site: FELD, pflanzen, bauten: [] };
  for (const [jahr, kg] of [
    [2, 29],
    [5, 142],
    [8, 290],
    [12, 620],
  ]) {
    // prettier-ignore
    const hier = GPWALD.essen(ein, jahr).kg;
    assert.ok(hier > kg * 0.45 && hier < kg * 1.8, `Jahr ${jahr}: hier ${hier.toFixed(0)} kg, dort ${kg} kg`);
  }
  // … and even such a garden feeds two people only in part
  const E = GPWALD.essen(ein, 12);
  assert.ok(E.anteil.energie > 0.02 && E.anteil.energie < 0.2, String(E.anteil.energie));
});
test(
  'Der leere Garten: ein Apfel, zwei Beerensträucher; der Boden unter Obst schließt sich mit Teppichen, die man nutzt',
  mit,
  () => {
    const SITE = lies(new URL('./fixtures/garten_site_echt.json', import.meta.url)),
      leer = GPWALD.rechne({ daten: D, site: SITE, pflanzen: [], bauten: [], jahr: 5 }),
      F = leer.luecken[0].fuellt;
    assert.equal(leer.luecken[0].id, 'anfang');
    assert.equal(F.length, 3);
    assert.match(F[0].id, /^apfel-/);
    for (const f of F.slice(1)) {
      const w = D.W(f.id);
      assert.ok(w.stockwerk === 'strauch' && /^frisch/.test(w.isst[0].wie), f.id);
    }
    for (const m of leer.essen.mehr) assert.ok(m.n >= 1 && m.n <= 24 && /[.!]$/.test(m.satz), m.satz);
    // forty of them, five years on: strawberries and clover have closed a good part of what was open under the trees
    const baeume = ['apfel-topaz', 'apfel-rebella', 'quitte'].map((id, i) => ({
        key: 'b' + i,
        id,
        x: -10 + i * 9,
        y: 0,
      })),
      ein = { daten: D, site: FELD, pflanzen: baeume, bauten: [], jahr: 5 },
      vor = GPWALD.rechne(ein),
      l = vor.luecken.find(q => q.id === 'boden');
    assert.deepEqual(l.fuellt.map(f => f.id), ['walderdbeere', 'weissklee', 'waldmeister']); // prettier-ignore
    const neu = ['walderdbeere', 'weissklee'].flatMap((id, j) =>
        GPWALD.plaetze(j ? { ...ein, pflanzen: baeume } : ein, id, 12).map((q, i) => ({
          key: id + i,
          id,
          x: q.x,
          y: q.y,
        }))
      ),
      nach = GPWALD.rechne({ ...ein, pflanzen: [...baeume, ...neu] });
    assert.ok(neu.length > 12, neu.length + ' Plätze');
    assert.ok(nach.boden.bedeckt > vor.boden.bedeckt + 0.3, `${vor.boden.bedeckt} → ${nach.boden.bedeckt}`);
  }
);
test(
  'Wer jedem Vorschlag folgt, bekommt einen Waldgarten: jeder findet Platz, am Ende ist niemand im Dunkeln und niemand hungert',
  mit,
  () => {
    const SITE = lies(new URL('./fixtures/garten_site_echt.json', import.meta.url)),
      mal = {};
    let pflanzen = [],
      bauten = [],
      n = 0,
      R;
    const ein = () => ({ daten: D, site: SITE, pflanzen, bauten, jahr: 5 });
    for (let s = 0; s < 20; s++) {
      R = GPWALD.rechne(ein());
      // the most important gap, its first answer; none more than twice
      const l = R.luecken.find(q => !(mal[q.id] >= 2));
      if (!l) break;
      mal[l.id] = (mal[l.id] || 0) + 1;
      const f = l.fuellt[0],
        nahe = pflanzen.find(q => (l.keys || []).includes(q.key)),
        o = nahe ? { nahe: [nahe.x, nahe.y] } : {},
        [, art, typ] = /^(bau|ding):(.*)$/.exec(f.id) || [];
      if (art) {
        const q = GPWALD.platz(ein(), f.id, o);
        assert.ok(q, l.titel + ': kein Platz für ' + f.name);
        bauten = [...bauten, { key: 'x' + n++, typ: art === 'ding' ? 'ding' : typ, x: q.x, y: q.y, o: art === 'ding' ? { moebel: [{ d: typ }] } : f.o || {} }]; // prettier-ignore
      } else {
        const O = GPWALD.plaetze(ein(), f.id, f.n, o);
        assert.ok(O.length, l.titel + ': kein Platz für ' + f.name);
        pflanzen = [...pflanzen, ...O.map(q => ({ key: 'p' + n++, id: f.id, x: q.x, y: q.y }))];
      }
    }
    const J = Object.values(R.je).filter(k => !k.heute);
    assert.ok(J.length > 25, J.length + ' Pflanzen');
    assert.deepEqual(J.filter(k => k.licht === 'dunkel' || k.naehr === 'hungert').map(k => k.name), []); // prettier-ignore
    assert.deepEqual(R.bluete.luecken, []);
    assert.ok(R.tiere.filter(t => t.stand === 'wohnt').length >= 25);
    assert.ok(R.essen.kg > R.essen.alt_kg + 20, `${R.essen.kg} kg`);
  }
);
test(
  'Sanddorn: zwei weibliche tragen nichts, ein männlicher in der Nähe genügt; der Speierling lässt sich Zeit',
  mit,
  () => {
    const kg = (L, jahr = 8) =>
    GPWALD.essen({ daten: D, site: FELD, bauten: [], pflanzen: L.map((id, i) => ({ key: 'p' + i, id, x: i * 3, y: 0 })) }, jahr).kg; // prettier-ignore
    assert.ok(kg(['sanddorn-weiblich', 'sanddorn-weiblich']) < 1);
    assert.ok(kg(['sanddorn-weiblich', 'sanddorn-maennlich']) > 1.5);
    assert.equal(kg(['speierling'], 12), 0);
    assert.ok(kg(['speierling'], 20) > 1);
  }
);
test(
  'Beeren in einer Reihe: wer vor der Nachbarin blüht, hält die Hummeln am Ort; nie eine Art vor sich selbst',
  mit,
  () => {
    const L = ['johannisbeere-rot', 'aronia', 'himbeere-sommer', 'stachelbeere', 'brombeere-dornenlos', 'jostabeere'],
      R = GPWALD.rechne({ daten: D, site: FELD, bauten: [], jahr: 5, pflanzen: L.map((id, i) => ({ key: id, id, x: i * 1.8, y: 0 })) }), // prettier-ignore
      F = R.paare.filter(p => p.wodurch === 'bestaeubung' && / blüht vor /.test(p.satz));
    assert.ok(F.length >= 3, F.map(p => p.satz).join('\n'));
    for (const p of F) {
      const [a, b] = [p.a, p.b].map(id => D.db.byId.get(id).bluete.monate);
      assert.ok(a[0] < b[0] && a[1] >= b[0] - 1 && p.a !== p.b, p.satz);
    }
    assert.ok(R.je.aronia.saetze.some(s => /^Die Rote Johannisbeere blüht vor der Aronia/.test(s)));
  }
);
