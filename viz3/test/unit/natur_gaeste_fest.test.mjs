// natur-gaeste: the party as people live it – they drive up and park, carry in what they brought, grill, queue for the toilet, take part in what is on, put up tents and
// sleep in them, run from a shower, drive home. Worked out without a page (gbau/gb_gaeste_*.js); natur_gaeste.test.mjs has the ways and the first findings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GBGAESTE as G } from '../../src/gbau/gb_gaeste_rein.js';
import { GBGAFESTE as FE } from '../../src/gbau/gb_gaeste_feste.js';
import { GBGANETZ as NZ } from '../../src/gbau/gb_gaeste_netz.js';
import { GBGAPLATZ as PL } from '../../src/gbau/gb_gaeste_platz.js';
import { GBGAANREISE as AN } from '../../src/gbau/gb_gaeste_anreise.js';
import { GBGAPROG as PR } from '../../src/gbau/gb_gaeste_programm.js';
import { GBGAWORTE as WO } from '../../src/gbau/gb_gaeste_worte.js';
import { GBGAREGELN as B } from '../../src/gbau/gb_gaeste_regeln.js';
import { GBGAMIENE as MI } from '../../src/gbau/gb_gaeste_miene.js';

const box = (x0, x1, y0, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
// a garden of 28 × 42 m behind a lane; o: { klo, haus: false, dach: false, pl: places to park, sitze, strasse: false }
function welt(o = {}) {
  const sitze = [];
  for (let i = 0; i < (o.sitze ?? 8); i++)
    sitze.push({
      id: 's' + i,
      gr: 'tisch' + Math.floor(i / 4),
      name: 'Sitzplatz',
      x: -4 + (i % 2) * 0.7 + Math.floor(i / 4) * 3,
      y: -4 + (i % 4 < 2 ? 0.75 : -0.75),
      yaw: i % 4 < 2 ? 180 : 0,
      h: 0.45,
      z: 0,
      art: 'sitzen',
    });
  const tische = [...new Set(sitze.map(s => s.gr))].map((_, i) => box(-4.6 + i * 3, -2.7 + i * 3, -4.95, -3.05)),
    y0 = 24,
    strasse = {
      L: [
        [55, y0],
        [-40, y0],
      ],
      b: 3.2,
      mitte: 0.2,
      plaetze: [0, 1, 2, 3].slice(0, o.pl ?? 4).map(i => ({ s: 51 - i * 6.5, o: 2 })),
      raeder: [0, 1, 2, 3].map(i => ({ s: 56.5 + i * 0.6, o: -1.1 })),
      fuss: [20, y0 + 0.6],
    };
  const W = {
    rand: box(-14, 14, -22, 20),
    zugang: [
      [0, 23.2],
      [0, 16],
    ],
    offen: [box(-41, 56, y0 - 1.7, y0 + 3.9)],
    strasse: o.strasse === false ? null : strasse,
    zu: [box(3, 8, 2, 7), box(-8, -4, 3, 5), box(4, 8, -10, -6), ...tische],
    wege: [
      {
        id: 'w',
        name: 'Kiesweg',
        b: 1.4,
        L: [
          [0, 18],
          [0, 4],
          [-1.5, 0],
          [-2, -2],
        ],
      },
    ],
    plaetze: [{ id: 'p', name: 'Terrasse', P: box(-6, 1, -7, -2), hart: true }],
    sitze,
    orte: [
      { id: 'teich', name: 'Teich', x: 6, y: -8, art: 'teich' },
      { id: 'beet', name: 'Beet', x: -6, y: 4, art: 'hochbeet' },
      { id: 'rose', name: 'Rosenbogen', x: -10, y: -12, art: 'rosenbogen' },
      { id: 'baum', name: 'Apfelbaum', x: 9, y: 12, art: 'baum' },
    ],
    haus: o.haus === false ? null : { x: 3, y: 4.5, name: 'Haus' },
    betten: 2,
    klos: o.klo ? [{ name: 'Toilette', x: -11, y: 9, yaw: 270, vor: 1.1 }] : [],
    dach:
      o.dach === false
        ? []
        : [
            [-9, 8],
            [-9, 9],
            [-9, 10],
          ],
    baeume: [[9, 12]],
    bach: null,
  };
  if (o.klo) W.zu.push(box(-12, -11, 8.4, 9.6));
  const li = AN.linie(strasse.L);
  if (W.strasse) for (const p of strasse.plaetze) W.zu.push(AN.kasten(li, p));
  return W;
}
const fest = (W, art, n, k = 1, o = {}) => {
  const { N, P0 } = PL.richte(W, art, n, { klo: !!o.mietklo });
  return G.fest(N, Object.assign({ fest: art, n, k, P0, dunkel: 21.6 * 60, hell: 4.7 * 60 }, o));
};
// step by step to its end; jeder(F) sees every tenth of a second (dt: how many pictures a second the page has)
function lauf(F, jeder, dt = 0.1) {
  const max = ((F.D.bis - F.D.von) / G.TAKT) * 1.7;
  while (!F.ende && F.s < max) {
    F.takt(dt);
    if (jeder) jeder(F);
  }
  return F;
}
const wer = F => F.G.map(a => `${a.name}:${a.zust}/${(a.tun || {}).art}`).join(' ');

// ---------------------------------------------------------------- the whole of it ----------------------------------------------------------------
for (const art of Object.keys(G.FESTE))
  test(`${art}: they arrive, take part in what is on and all go home; nobody through anything or anybody`, () => {
    for (const [n, k] of [
      [4, 1],
      [8, 2],
      [12, 5],
    ]) {
      const W = welt({ klo: k !== 2 });
      let nah = 9;
      const F = lauf(fest(W, art, n, k), F => {
        const L = F.G.filter(a => !a.drin && !['draussen', 'weg', 'faehrt'].includes(a.zust));
        const rutscht = q => ['setzt', 'auf', 'sitzt', 'schaukelt', 'boden'].includes(q.zust);
        L.forEach((a, i) => {
          assert.ok(Number.isFinite(a.x + a.y + a.az), a.zust);
          if (!rutscht(a)) for (const P of W.zu) assert.ok(!NZ.inP(P, a.x, a.y), `${a.name} ${a.zust} in etwas`);
          for (let j = i + 1; j < L.length; j++)
            if (!rutscht(a) && !rutscht(L[j])) nah = Math.min(nah, Math.hypot(a.x - L[j].x, a.y - L[j].y));
        });
      });
      assert.ok(F.ende, `${n} kommen zu Ende: ` + wer(F));
      assert.equal(F.mess.kommt, F.G.length);
      assert.equal(F.mess.geht, F.G.length);
      assert.ok(nah > 0.3, 'die zwei nächsten: ' + nah.toFixed(2));
      // what is on the programme took place, or it is said why not
      for (const p of F.programm) {
        const m = F.mess.moment[p.id];
        assert.ok(m && (m.ging || m.grund.length > 10), `${art} ${n}: ${p.id} ${JSON.stringify(m)}`);
      }
      if (n === 8)
        assert.ok(
          Object.values(F.mess.moment).some(m => m.ging),
          'etwas fand statt'
        );
    }
  });
// (the check for a free place in front of the chair once hung on a time and was left out at 20 pictures a second: they stood up into each other)
test('at 5, 20 and 60 pictures a second alike: nobody gets up into somebody, everybody gets up in the end', () => {
  for (const [art, n, k, dt] of [
    ['film', 12, 14, 0.05],
    ['kinder', 12, 7, 0.1],
    ['nacht', 12, 10, 0.1],
    ['wein', 12, 8, 0.05],
    ['wein', 12, 14, 0.2],
    ['grill', 12, 5, 0.1],
    ['grill', 8, 3, 1 / 60],
  ]) {
    let nah = 9;
    const F = fest(welt({ klo: k % 2 === 1 }), art, n, k),
      sitzt = q => ['setzt', 'auf', 'sitzt', 'schaukelt'].includes(q.zust);
    lauf(
      F,
      F => {
        const L = F.G.filter(a => !a.drin && !sitzt(a) && !['draussen', 'weg', 'faehrt'].includes(a.zust));
        for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) nah = Math.min(nah, Math.hypot(L[i].x - L[j].x, L[i].y - L[j].y)); // prettier-ignore
      },
      dt
    );
    assert.ok(F.ende, `${art} ${n}/${k}: ` + wer(F));
    assert.ok(nah > 0.3, `${art} ${n}/${k} bei ${Math.round(1 / dt)} Bildern: ${nah.toFixed(2)} m`);
  }
});
// ---------------------------------------------------------------- coming and going ----------------------------------------------------------------
test('cars come one after the other, each to its own place, wait for nobody on the lane to be hurt, and leave', () => {
  const zust = new Set(),
    F = fest(welt(), 'geburtstag', 12, 3);
  let naechste = 99;
  lauf(F, F => {
    const A = F.autos.filter(a => !['fern', 'weg'].includes(a.zust));
    for (const a of A) zust.add(a.zust);
    for (let i = 0; i < A.length; i++)
      for (let j = i + 1; j < A.length; j++)
        if (!A[i].rad && !A[j].rad && (A[i].zust === 'steht') === (A[j].zust === 'steht'))
          naechste = Math.min(naechste, Math.hypot(A[i].x - A[j].x, A[i].y - A[j].y));
  });
  assert.deepEqual([...zust].sort(), ['faehrt', 'kommt', 'steht']);
  assert.ok(F.mess.parken.autos >= 2, 'Autos ' + F.mess.parken.autos);
  assert.ok(naechste > 4, 'die zwei nächsten Autos ' + naechste.toFixed(1));
  assert.ok(F.autos.every(a => a.zust === 'weg'));
  assert.equal(new Set(F.autos.filter(a => !a.rad).map(a => a.S)).size, F.autos.filter(a => !a.rad).length);
});
test('no place to park: they walk, and that is one of the findings; no lane known: everybody on foot', () => {
  const F = lauf(fest(welt({ pl: 1 }), 'nacht', 12, 2));
  assert.equal(F.mess.parken.autos, 1);
  assert.ok(F.mess.parken.ohne > 0);
  const q = B.befunde(F, { alle: true, lampen: [], nachbarn: [] }).find(q => q.k === 'parken');
  assert.ok(q && q.lv !== 'gut', JSON.stringify(q));
  const Z = lauf(fest(welt({ strasse: false }), 'grill', 8, 2));
  assert.equal(Z.autos.length, 0);
  assert.ok(Z.ende);
});
test('what they bring lands on the table, in both hands on the way there', () => {
  const F = fest(welt(), 'grill', 8, 2),
    getragen = new Set();
  lauf(F, F => F.G.forEach(a => a.traegt && getragen.add(a.traegt)));
  const mit = F.G.filter(a => a.bringt).map(a => a.bringt);
  assert.ok(mit.length >= 3);
  for (const w of mit) assert.ok(getragen.has(w), w + ' wurde getragen');
  assert.ok(F.auftisch.filter(q => mit.includes(q.was)).length >= mit.length - 1, F.auftisch.map(q => q.was).join());
});
// ---------------------------------------------------------------- needs ----------------------------------------------------------------
test('everybody needs the toilet once in an evening: with one they queue, without one it is the house or a bush – and a finding', () => {
  const mit = lauf(fest(welt({ klo: true }), 'grill', 12, 1)),
    ohne = lauf(fest(welt({ haus: false }), 'grill', 12, 1)),
    miet = lauf(fest(welt({ haus: false }), 'grill', 12, 1, { mietklo: true }));
  assert.ok(mit.mess.klo.mal >= 8, 'mal ' + mit.mess.klo.mal);
  assert.equal(mit.mess.klo.busch, 0);
  assert.ok(ohne.mess.klo.busch + ohne.mess.klo.ohne > 0, JSON.stringify(ohne.mess.klo));
  const q = F => B.befunde(F, { alle: true, lampen: [], nachbarn: [] }).find(q => q.k === 'klo');
  assert.equal(q(ohne).lv, 'fehlt');
  assert.equal(q(ohne).abhilfe.art, 'mietklo');
  assert.ok(miet.P0.klo, 'the hired one has a place');
  assert.ok(miet.mess.klo.mal >= 8 && !miet.mess.klo.busch, JSON.stringify(miet.mess.klo));
  assert.notEqual(q(miet).lv, 'fehlt');
});
test('the grill: flames first, then embers, the first sausage not before a quarter of an hour, and nobody goes hungry', () => {
  const F = fest(welt({ klo: true }), 'grill', 8, 4),
    K = [];
  lauf(F, F => K[K.length - 1] !== F.kohle.zust && K.push(F.kohle.zust));
  assert.deepEqual(K.slice(0, 3), ['kalt', 'an', 'glut'], K.join());
  const M = F.mess.grill;
  assert.ok(M.erste > F.D.von + 15, 'erste Wurst ' + M.erste);
  assert.ok(M.portionen >= 8, 'Portionen ' + M.portionen);
  assert.equal(
    M.wer.size,
    F.G.length,
    'jeder hatte etwas vom Grill: ' + F.G.filter(a => !M.wer.has(a.i)).map(a => a.name)
  );
  assert.ok(F.G.filter(a => a.satt).length >= 7, wer(F));
});
test('nobody goes home hungry: called to the front, no game before the meal, the kettle stays warm, breakfast for those who stayed', () => {
  for (const art of Object.keys(FE.FESTE)) {
    let alle = 0,
      satt = 0,
      frueh = 0;
    for (const [n, k] of [
      [4, 2],
      [8, 1],
      [8, 11],
      [12, 4],
    ]) {
      const F = lauf(fest(welt({ klo: k % 2 === 1 }), art, n, k));
      alle += F.G.length;
      satt += F.G.filter(a => a.gegessen).length;
      frueh += F.G.filter(a => a.frueh).length;
      if (F.grill) assert.equal(F.mess.grill.wer.size, F.G.length, `${art} ${n}/${k}: ` + F.G.filter(a => !F.mess.grill.wer.has(a.i)).map(a => a.name)); // prettier-ignore
    }
    // (visitors of an open garden come to look, many of them take no cake)
    assert.ok(satt >= alle * (art === 'offen' ? 0.25 : 0.85), `${art}: ${satt} von ${alle}`);
    if (art === 'nacht') assert.ok(frueh >= alle * 0.9, `Frühstück: ${frueh} von ${alle}`);
  }
});
test('a kettle over the fire: vegetables are cut first, two hours it hangs there, somebody always stirs, then everybody gets a bowl', () => {
  for (const [n, k] of [
    [4, 2],
    [12, 2],
  ]) {
    const F = fest(welt({ klo: true }), 'nacht', n, k),
      koeche = new Set(),
      schuesseln = new Set();
    let an = 0,
      gar = 0,
      allein = 0,
      geruehrt = 0;
    lauf(F, F => {
      if (F.kohle.zust === 'an') {
        an = an || F.min;
        if (F.grillt !== null && F.G[F.grillt].zust === 'grillt') geruehrt++;
        else allein++;
      }
      if (F.kohle.zust === 'glut') gar = gar || F.min;
      if (F.grillt !== null) koeche.add(F.grillt);
      for (const a of F.G) if (a.teller === 'gulasch') schuesseln.add(a.i);
    });
    assert.ok(F.P0.grill.kessel);
    assert.ok(F.mess.moment.schnippeln.ging, JSON.stringify(F.mess.moment.schnippeln));
    assert.ok(gar - an >= 110 && gar - an <= 150, `${an} → ${gar}`);
    assert.ok(koeche.size >= 2, 'abgelöst: ' + koeche.size);
    assert.ok(geruehrt > allein * 1.5, `gerührt ${geruehrt}, allein ${allein}`);
    assert.equal(schuesseln.size, F.G.length, `${schuesseln.size} von ${F.G.length}`);
    const L = B.befunde(F, { alle: true, lampen: [], nachbarn: [] });
    assert.ok(L.some(q => /Kessel/.test(q.titel)) && !L.some(q => /Heimweg|Würste/.test(q.titel + q.text)));
  }
  assert.ok(FE.einkauf('nacht', G.gaeste('nacht', 8, 1)).some(q => q.was === 'Rindergulasch' && q.menge === '1,75 kg'));
});
test('a night in tents: they stand before dark, all sleep, there is breakfast, and the tents are taken down', () => {
  const F = fest(welt({ klo: true }), 'nacht', 8, 1);
  let schlafen = 0,
    auf = 0;
  lauf(F, F => {
    if (F.min > 1440 + 120 && F.min < 1440 + 180) schlafen = Math.max(schlafen, F.G.filter(a => a.drin).length);
    if (F.zelte) auf = Math.max(auf, F.zelte.filter(z => z.auf >= 1).length);
  });
  assert.ok(F.ende, wer(F));
  assert.ok(auf >= 2, 'Zelte ' + auf);
  assert.equal(schlafen, F.G.length, 'alle schlafen um zwei');
  assert.equal(F.mess.bett.ohne, 0, JSON.stringify(F.mess.bett));
  assert.ok(
    F.auftisch.some(q => q.was === 'broetchen'),
    F.auftisch.map(q => q.was).join()
  );
  assert.ok(F.zelte.filter(z => z.bringer !== null).every(z => z.auf < 0.05), 'am Ende sind die Zelte eingepackt: ' + JSON.stringify(F.zelte)); // prettier-ignore
});
test('a shower: under the roof if there is one, else a finding with a remedy; afterwards it goes on', () => {
  const o = { schauer: G.FESTE.kaffee.von + 60 },
    unter = lauf(fest(welt({ klo: true }), 'kaffee', 8, 3, o)),
    ohne = lauf(fest(welt({ klo: true, dach: false, haus: false }), 'kaffee', 8, 3, o));
  assert.ok(unter.ende && ohne.ende);
  assert.ok(unter.mess.regen.trocken > 0 && ohne.mess.regen.dach === 0, JSON.stringify([unter.mess.regen, ohne.mess.regen])); // prettier-ignore
  const q = B.befunde(ohne, { alle: true, lampen: [], nachbarn: [] }).find(q => q.k === 'regen');
  assert.equal(q.abhilfe.art, 'dach');
  assert.equal(unter.regen, false);
});
// ---------------------------------------------------------------- what one starts oneself ----------------------------------------------------------------
test('started by hand: toast, song, dance, conga, picture, a walk round – with enough guests; with one it says why not', () => {
  for (const id of ['anstossen', 'staendchen', 'tanz', 'polonaise', 'foto', 'rundgang']) {
    const F = fest(welt({ klo: true }), 'offen', 8, 6);
    G.durch(F, F.D.von + 70);
    if (F.M) F.M.schluss();
    F.M = null;
    assert.ok(!F.mach(id).grund, id + ' ' + JSON.stringify(F.mess.moment[id]));
    let los = 0;
    for (let i = 0; i < 1200 && F.M && F.M.id === id; i++) {
      F.takt(0.1);
      if (F.M && F.M.id === id && F.M.phase === 'los') los++;
    }
    assert.ok(los > 50, id + ' lief ' + los / 10 + ' s');
  }
  const E = fest(welt({ klo: true }), 'offen', 1, 1);
  G.durch(E, E.D.von + 60);
  assert.ok(E.mach('polonaise').grund);
  assert.ok(E.mess.moment.polonaise.grund.length > 10);
});
test('the group picture: somebody takes it, the others stand in front of him and look at him; whoever is late stands at the end', () => {
  const F = fest(welt({ klo: true }), 'geburtstag', 8, 3);
  G.durch(F, F.D.von + 90);
  if (F.M) F.M.schluss();
  F.M = null;
  assert.ok(!F.mach('foto').grund);
  while (F.M && (F.M.phase !== 'los' || F.M.u < 6)) F.takt(0.1);
  const M = F.M,
    k = F.G[M.knipst],
    L = M.L.filter(i => i !== M.knipst).map(i => F.G[i]);
  assert.equal(k.pose, 'knipst');
  assert.ok(L.length >= 5);
  for (const a of L.filter(a => a.zust === 'moment')) {
    const d = Math.abs(NZ.dreh(a.az, NZ.azVon(k.x - a.x, k.y - a.y)));
    assert.ok(d < 45, `${a.name} schaut ${d.toFixed(0)}° vorbei`);
  }
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length; j++) assert.ok(Math.hypot(L[i].x - L[j].x, L[i].y - L[j].y) > 0.3);
});
test('faces: always within what a face can do; asleep with closed eyes, laughing wide, speaking moves the mouth, one always blinks in the picture', () => {
  const F = fest(welt({ klo: true }), 'geburtstag', 8, 4),
    a = F.G[1],
    mal = (p, o, n = 60) =>
      Array.from({ length: n }, (_, i) => MI.wunsch(a, Object.assign({}, F, { s: 100 + i / 30, M: null }), p, o));
  lauf(F, F => {
    if (F.nr % 7) return;
    for (const g of F.G) {
      const W = MI.wunsch(g, F, g.pose, { spricht: g.redet, isst: !!g.teller, essen: (F.s * 0.7) % 1 });
      for (const [k, von, bis] of [['froh', -1, 1.3], ['auf', 0, 1], ['zu', 0, 1], ['braue', -1, 1]]) assert.ok(W[k] >= von && W[k] <= bis, `${g.pose} ${k} ${W[k]}`); // prettier-ignore
    }
  });
  const auf = L => [Math.min(...L.map(W => W.auf)), Math.max(...L.map(W => W.auf))];
  assert.ok(mal('doest').every(W => W.zu === 1 && W.auf > 0 && W.auf < 0.4));
  assert.ok(mal(null, { lacht: true }).every(W => W.froh === 1 && W.auf > 0.25));
  assert.ok(auf(mal(null, { spricht: true }))[0] < 0.1 && auf(mal(null, { spricht: true }))[1] > 0.2);
  assert.ok(auf(mal('singt'))[1] > 0.35);
  assert.ok(
    mal('hampelt').every(W => W.froh < 0),
    'who must go does not smile'
  );
  // a blink every few seconds, and short: closed for well under a tenth of the time
  const Z = Array.from({ length: 3600 }, (_, i) => MI.lid(i / 60, 3)),
    blinz = Z.filter((z, i) => z > 0.5 && !(Z[i - 1] > 0.5)).length;
  assert.ok(blinz >= 8 && blinz <= 30, 'in einer Minute ' + blinz);
  assert.ok(Z.filter(z => z > 0.5).length < 3600 * 0.09);
  // the picture: all smile, exactly one has his eyes shut at the click, only then
  const P = fest(welt({ klo: true }), 'geburtstag', 8, 4);
  G.durch(P, P.D.von + 95);
  if (P.M) P.M.schluss();
  P.M = null;
  assert.ok(!P.mach('foto').grund);
  while (P.M && (P.M.phase !== 'los' || P.M.u < 5.8)) P.takt(0.05);
  const L = P.M.L.filter(i => i !== P.M.knipst).map(i => P.G[i]),
    W = L.map(g => MI.wunsch(g, P, g.pose, {}));
  assert.ok(
    W.every(w => w.froh > 0.9),
    L.map((g, i) => g.pose + W[i].froh).join()
  );
  assert.equal(W.filter(w => w.zu === 1).length, 1);
  // … and they stand close: nobody has a gap of a metre beside him, nobody's arm lies round thin air
  const R = L.filter(g => !g.tun.kniet && g.zust === 'moment'),
    n = g => Math.min(...R.filter(b => b !== g).map(b => Math.hypot(b.x - g.x, b.y - g.y)));
  for (const g of R) assert.ok(n(g) < 0.75, `${g.name}: ${n(g).toFixed(2)} m bis zum Nächsten`);
});
test('the host among them: they come up to him to say hello, and leave him room', () => {
  const F = fest(welt(), 'kaffee', 4, 2);
  F.wirt = { x: -1, y: -0.5, v: 0, vx: 0, vy: 0 };
  let nah = 9,
    gruss = 0;
  while (!F.ende && F.min < F.D.von + 60) {
    F.takt(0.1);
    for (const a of F.G)
      if (!a.drin && !['draussen', 'weg'].includes(a.zust)) {
        nah = Math.min(nah, Math.hypot(a.x + 1, a.y + 0.5));
        if (a.zust === 'gruesst') gruss++;
      }
  }
  assert.ok(gruss > 10, 'gegrüßt');
  assert.ok(nah > 0.5, 'nie näher als ' + nah.toFixed(2));
});
// ---------------------------------------------------------------- words, the shopping list, the neighbours ----------------------------------------------------------------
test('what they say is short, German and never empty; the same line does not come twice while others are left', () => {
  let s = 0;
  const R = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647,
    war = new Set(),
    gesagt = [];
  for (const id of ['gruss', 'hunger', 'prost', 'foto', 'regen', 'trocken', 'nass', 'regenbogen', 'mussMal', 'danke']) {
    const t = WO.satz(id, { a: { name: 'Uwe', i: 0 }, i: 0, was: 'salat' }, R, war);
    if (t !== null) {
      assert.ok(typeof t === 'string' && t.length > 1 && t.length < 90, id + ': ' + t);
      assert.ok(!/undefined|null|NaN|\[object/.test(t), t);
      gesagt.push(t);
    }
  }
  assert.ok(gesagt.length >= 7, gesagt.join(' | '));
  const F = fest(welt(), 'grill', 8, 2);
  G.durch(F, F.D.von + 80);
  for (const a of F.G.filter(a => a.begruesst)) assert.ok(WO.anWirt(a, F, R, war).length > 1);
});
test('the shopping list: sausages by the head, coal by what lies on the grill, no odd numbers, more guests cost more', () => {
  for (const art of Object.keys(G.FESTE)) {
    let vor = 0;
    for (const n of G.ZAHLEN) {
      const L = FE.einkauf(art, G.gaeste(art, n, 1)),
        eur = FE.summe(L);
      assert.ok(L.length >= 3, art);
      for (const q of L) {
        assert.ok(q.was && q.menge && q.gruppe && Number.isInteger(q.eur), JSON.stringify(q));
        assert.ok(!/undefined|NaN|\d\.\d/.test(q.was + q.menge), q.menge);
      }
      assert.ok(eur >= vor && eur > 0 && eur < 60 * (n + 1), `${art} ${n}: ${eur} €`);
      vor = eur;
    }
  }
  const w = FE.einkauf('grill', G.gaeste('grill', 8, 1)).find(q => /Rostbratwürste/.test(q.was));
  assert.ok(parseInt(w.menge) >= 14 && parseInt(w.menge) <= 20, w.menge);
});
test('the two neighbours come on foot, with something in their hands', () => {
  const L = G.gaeste('grill', 4, 1, { nachbarn: true });
  assert.deepEqual(L.slice(-2).map(q => q.name), ['Hubert', 'Ronald']); // prettier-ignore
  const F = lauf(fest(welt({ klo: true }), 'grill', 4, 1, { nachbarn: true }));
  assert.equal(F.G.length, 6);
  assert.equal(F.wie[F.G[5].gruppe], 'fuss');
  assert.ok(F.ende);
});
test('every finding there is: words, a mark, and a remedy the page knows', () => {
  const ART = ['bank', 'breiter', 'schirm', 'tisch', 'licht', 'klo', 'mietklo', 'grill', 'dach'],
    da = new Set();
  for (const art of Object.keys(G.FESTE))
    for (const w of [{}, { klo: true, sitze: 0 }, { haus: false, dach: false, pl: 0 }]) {
      const F = G.durch(fest(welt(w), art, 8, 2, { schauer: G.FESTE[art].winter ? 0 : G.FESTE[art].von + 70 })),
        L = B.befunde(F, { alle: true, sonne: () => true, lampen: [], nachbarn: [{ name: 'Nachbarhaus', x: -30, y: 0 }], klotyp: 'vs-toilette' }); // prettier-ignore
      assert.equal(L.filter(q => q.oben).length, 5, art);
      for (const q of L) {
        da.add(q.k);
        assert.ok(q.titel.length > 3 && q.text.length > 15 && q.text.length < 300, q.text);
        assert.ok(!/undefined|NaN|\d\.\d|null/.test(q.titel + q.text), q.text);
        if (q.ort) assert.ok(q.ort.every(Number.isFinite));
        if (q.abhilfe) assert.ok(ART.includes(q.abhilfe.art) && q.abhilfe.name, JSON.stringify(q.abhilfe));
      }
    }
  for (const k of ['sitze', 'klo', 'parken', 'regen']) assert.ok(da.has(k), k + ' in ' + [...da].join());
});
test('every moment has a name the window can show, and a least number of guests makes sense', () => {
  for (const [k, n] of Object.entries(PR.NAMEN)) assert.ok(n && n.length < 26, k);
  for (const [k, n] of Object.entries(PR.AB)) assert.ok(PR.NAMEN[k] && n >= 2 && n <= 4);
  for (const D of Object.values(G.FESTE))
    for (const [min, id] of D.prog) assert.ok(PR.NAMEN[id] && min >= D.von && min <= D.bis, id);
});
// ---------------------------------------------------------------- what one hears ----------------------------------------------------------------
test('the sounds are worked out without a hole, and no step of a tune takes long', async () => {
  // (the module speaks to the page's audio: here it gets a silent one)
  const quelle = readFileSync(new URL('../../src/gg/gg_gaeste_ton.js', import.meta.url), 'utf8')
    .replace(/^import .*$/gm, '')
    .replace('export const GGGATON', 'const GGGATON')
    .replace(/^window\.GGGATON.*$/m, '');
  const T = new Function('BASE', 'cam', 'audio', 'window', quelle + '\nreturn GGGATON;')(
    '',
    { position: { x: 0, y: 0, z: 0 } },
    { raw: () => null },
    {}
  );
  for (const art of [
    ...Object.keys(T.GERAEUSCH),
    ...Object.keys(T.MUSIK),
    'm',
    'f',
    'k',
    'lachen-m',
    'lachen-k',
    'klirren',
  ]) {
    // prettier-ignore
    const x = T.rechne(art, 1);
    let hoch = 0;
    for (const v of x) {
      if (!Number.isFinite(v)) assert.fail(art);
      hoch = Math.max(hoch, Math.abs(v));
    }
    assert.ok(hoch > 0.05 && hoch < 2.5, `${art} ${hoch.toFixed(2)}`);
    assert.ok(x.length / T.SR < 60, art);
  }
  for (const k in T.MUSIK) {
    const g = T.MUSIK[k](0);
    let n = 0;
    while (!g.next().done) n++;
    assert.ok(n > 15, `${k} in ${n} Schritten`);
  }
});
