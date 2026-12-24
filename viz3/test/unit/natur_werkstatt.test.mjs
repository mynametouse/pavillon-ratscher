// v25-werkstatt: the machines and benches of today's workshop as things a draft can move, turn, put away and change in size – the sums (werk/platz_rein.js) and
// the workshop itself as its modules build it, in node: net, collider and footprint of a piece stand in the same place, whatever is done to it and to the building.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WPREIN } from '../../src/werk/platz_rein.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { lade } from './fixtures/garten_bauten.mjs';

const nah = (a, b, t, was) => assert.ok(Math.abs(a - b) <= t, `${was}: ${a} statt ${b}`);
const { SAEGE } = WPREIN;

test('Schienen: die Stücke ergeben die Länge, der Stamm liegt zwischen freiem Ende und Sägekopf', () => {
  for (const l of SAEGE.L) {
    nah(
      SAEGE.STUECKE[l].reduce((a, b) => a + b, 0),
      l,
      1e-9,
      `Stücke für ${l} m`
    );
    assert.ok(
      SAEGE.STUECKE[l].every(s => [1, 1.5, 2].includes(s)),
      `${l} m aus Stücken von 1, 1,5 und 2 m`
    );
    const [a, b] = SAEGE.zone(l);
    nah(b - a, SAEGE.stamm(l), 0.011, `längster Stamm auf ${l} m`);
    for (const L of [1.2, SAEGE.stamm(l)]) {
      const m = SAEGE.mitte(l, L);
      assert.ok(
        m - L / 2 >= a - 0.011 && m + L / 2 <= b + 0.011,
        `Stamm von ${L} m auf ${l} m Schienen bleibt in seiner Zone`
      );
    }
    const B = SAEGE.baenke(l);
    assert.ok(B.length >= 2 && B.every(x => x > -l / 2 && x < b + 0.01), `Bänke auf ${l} m`);
  }
  assert.equal(SAEGE.stamm(4), 2.8);
  assert.equal(SAEGE.stamm(7), 5.8);
});
test('Rahmen: hin und zurück, vorn liegt bei az − 90°', () => {
  const P = { x: 3, y: -2, az: 90 };
  // x along the heading 90° = east, the front looks north
  assert.deepEqual(WPREIN.welt(P, 1, 0).map(WPREIN.r2), [4, -2]);
  assert.deepEqual(WPREIN.welt(P, 0, 1).map(WPREIN.r2), [3, -1]);
  for (const az of [0, 33, 145, 270]) {
    const Q = { x: 1.5, y: 7, az },
      w = WPREIN.welt(Q, 0.7, -1.3),
      l = WPREIN.lokal(Q, w[0], w[1]);
    nah(l[0], 0.7, 1e-9, 'x');
    nah(l[1], -1.3, 1e-9, 'y');
  }
});
test('zu eng: ein Satz je Fall, frei bleibt still', () => {
  const T = WPREIN.TYP,
    mach = (key, typ, x, y, az, o = {}) => {
      const m = T[typ].masse(o);
      return { key, name: T[typ].name, x, y, az, w: m.w, d: m.d, freiR: T[typ].frei(o).flaechen };
    };
  // a table saw looking north, a bench 40 cm before it
  const A = mach('a', 'ws-tischkreissaege', 0, 0, 90),
    B = mach('b', 'ws-werkbank', 0, 0.44 + 0.4 + 0.315, 90);
  const L = WPREIN.eng([A, B]).filter(q => q.key === 'a');
  assert.equal(L[0].was, 'person');
  assert.match(L[0].text, /davor bleiben nur 40 cm zum Stehen\. Im Weg: Werkbank\./);
  assert.equal(WPREIN.eng([A, mach('b', 'ws-werkbank', 0, 6, 270)]).length, 0, 'weit auseinander: nichts');
  assert.match(WPREIN.eng([A, mach('b', 'ws-werkbank', 0.2, 0.1, 90)])[0].text, /stehen ineinander/);
  // a closed wall counts too, an open side does not
  const G = { x: 0, y: -1, az: 90, l: 9, d: 4 }, // (its front wall 1 m before the saw's middle)
    zuWand = o => WPREIN.eng([A], WPREIN.waende(Object.assign({ offen: o }, G))).map(q => q.text);
  assert.match(zuWand([]).join(), /davor bleiben nur \d+ cm zum Stehen, dann kommt die Wand\./);
  assert.deepEqual(
    zuWand(['n']).filter(t => /davor/.test(t)),
    [],
    'vorn offen'
  );
  // the nearest free place does not touch anything and leaves room to stand
  const E = Object.assign(mach(null, 'ws-werkbank', 0, 0, 90), { key: null }),
    p = WPREIN.suche(E, [A, B], null, [0, 0], { az: 90 });
  assert.ok(p, 'ein Platz gefunden');
  const neu = Object.assign({}, E, p, { key: 'neu' });
  assert.equal(
    WPREIN.eng([A, B, neu])
      .filter(q => q.mit === 'neu' || q.key === 'neu')
      .filter(q => q.was === 'koerper' || q.was === 'person').length,
    0
  );
});
test('Gute Aufstellung: alles steht in der Halle, vor dem Tor bleibt frei, niemand steht im Weg, das Holz läuft in einer Richtung', () => {
  const T = WPREIN.TYP,
    G = { x: 0, y: 0, az: 90, l: 8, d: 5, offen: [], tore: [[-1.2, 1.2, 1, 4]] },
    mach = (key, typ, rang, x, y) => {
      const m = T[typ].masse({});
      return {
        key,
        typ,
        rang,
        name: key,
        x,
        y,
        az: 90,
        w: m.w,
        d: m.d,
        freiR: T[typ].frei({}).flaechen,
        technik: { volt: 230 },
      };
    };
  // everything in one heap in the middle, as nobody would leave it
  const L = [
    mach('lager', 'ws-lager', 'lager', 0, 0),
    mach('saege', 'ws-tischkreissaege', 'zuschnitt', 0.2, 0),
    mach('leim', 'ws-werkbank', 'leim', 0, 0.3),
    mach('schleifer', 'ws-trommelschleifer', 'schleif', -0.2, 0),
    mach('schrank', 'ws-schrank', 'neben', 0.4, 0.2),
  ].filter(E => E.typ !== 'ws-lager'); // (the wood lies outside and stays there)
  const vorher = WPREIN.eng(L).filter(q => q.was === 'koerper').length;
  assert.ok(vorher > 3, 'vorher steht alles ineinander');
  const g = WPREIN.ordne(L, G);
  let r,
    n = 0,
    lang = 0;
  do {
    const t = performance.now();
    r = g.next();
    if (n++ > 3) lang = Math.max(lang, performance.now() - t);
  } while (!r.done);
  const neu = L.map(E => Object.assign({}, E, r.value.find ? r.value.find(q => q.key === E.key) : r.value[E.key]));
  const w = WPREIN.eng(neu).filter(q => q.was === 'koerper' || q.was === 'person' || q.was === 'tuer');
  assert.deepEqual(
    w.map(q => q.text),
    []
  );
  for (const E of neu) {
    const [u, v] = WPREIN.lokal(G, E.x, E.y),
      quer = Math.abs(Math.sin(((E.az - G.az) * Math.PI) / 180)) > 0.5,
      [a, b] = quer ? [E.d / 2, E.w / 2] : [E.w / 2, E.d / 2];
    assert.ok(Math.abs(u) + a <= 4.01 && Math.abs(v) + b <= 2.51, `${E.key} steht in der Halle`);
    assert.ok(!(u + a > -1.2 && u - a < 1.2 && v + b > 1.05), `${E.key} steht nicht vor dem Tor`);
  }
  const ort = k => WPREIN.lokal(G, neu.find(E => E.key === k).x, neu.find(E => E.key === k).y)[0],
    [a, b, c] = ['saege', 'leim', 'schleifer'].map(ort);
  assert.ok((a < b && b < c) || (a > b && b > c), `Zuschnitt, Leimen, Schleifen in einer Richtung: ${a}, ${b}, ${c}`);
});
test('Strom und Staub: sagt nur, was nicht reicht', () => {
  const M = (name, technik) => ({ name, technik }),
    A = M('Stromaggregat', { gibt: 3.5 }),
    K = M('Tischkreissäge', { kw: 2, volt: 230, anlauf: 2, luft: 600 }),
    S = M('Trommelschleifer', { kw: 1.8, volt: 230, anlauf: 2, luft: 800 }),
    H = M('Abrichte', { kw: 3, volt: 400, luft: 900 });
  const s = L => WPREIN.strom(L).saetze.join(' ');
  assert.match(s([A, K]), /3,5 kW, das reicht für alle Maschinen mit 230 Volt/);
  assert.match(s([A, K, S]), /zusammen 3,8 kW – nacheinander einschalten/);
  assert.match(s([A, H]), /Abrichte braucht Drehstrom \(400 Volt\)/);
  assert.match(s([K]), /Kein Aggregat in der Werkstatt: Tischkreissäge braucht einen Anschluss/);
  assert.match(
    s([A, K, M('Absaugung', { kw: 0.5, volt: 230, foerdert: 900 })]),
    /Absaugung ist für Tischkreissäge zu klein/
  );
  assert.equal(s([Object.assign({ weg: true }, K), A]), '', 'was weggestellt ist, braucht keinen Strom');
});
test('Bänke: die Maße von heute sind immer dabei', () => {
  const w = WPREIN.bankWahl({ w: 1.82, d: 0.63, h: 0.82 });
  for (const [k, v] of [
    ['w', 1.82],
    ['d', 0.63],
    ['h', 0.82],
  ]) {
    assert.ok(w[k].werte.includes(v), k);
    assert.deepEqual(
      w[k].werte,
      w[k].werte.slice().sort((a, b) => a - b)
    );
  }
});
test('Werkstatt als Bauwerk: jede Größe und jede Seite baut sich, mit Aufbauplan; das Lichtdach liegt auf den Brettern auf', () => {
  for (const o of [
    {},
    { zu: 'drei' },
    { w: 8, d: 5, h: 2.6, zu: 'rund', licht: 'halb', boden: 'beton' },
    { w: 12, d: 5.5, h: 3, zu: 'rund', dach: 'sattel', neig: 25, licht: 'eins' },
    { w: 2.5, d: 2, h: 1.9, zu: 'dach' },
    { w: 8, d: 5, h: 2.6, zu: 'rund', licht: 'halb', stark: { s: [8, 20] } },
  ]) {
    const was = JSON.stringify(o),
      B = GBBAU.build('werkschuppen', o),
      hoch = n =>
        B.parts
          .filter(p => p.bt === n && p.t === 'prism')
          .map(p => Math.min(...p.poly.map(q => q[1])))
          .sort((a, b) => a - b)[0];
    assert.ok(B.parts.length > 20, was);
    for (const p of B.parts)
      for (const v of (p.a || []).concat(...(p.poly || []))) assert.ok(Number.isFinite(v), `${was}: ${p.bt}`);
    const W = GBWERK.planVon(B);
    assert.deepEqual(GBWERK.pruefe(B, W), [], was + ': Aufbauplan');
    if (o.zu === 'rund') assert.ok(B.doors.length && B.parts.some(p => p.bt === 'Laufschiene'), was + ': Schiebetor');
    if (o.licht) {
      nah(hoch('Lichtplatte'), hoch('Deckung'), 0.002, was + ': Lichtplatten in der Höhe der Deckung');
      nah(hoch('Dachlatte'), hoch('Dachschalung'), 0.002, was + ': Latten in der Höhe der Bretter');
    }
  }
});

let X = null;
const werkstatt = async () => {
  if (X) return X;
  globalThis.PHASE = 0;
  X = await lade(
    'core/geo.js',
    'garden/workshop.js',
    'garden/heute_reg.js',
    'render/zmerge.js',
    'werk/platz_loesen.js',
    'werk/platz_stueck.js',
    'gbau/gb_bestand.js'
  );
  globalThis.PHASE = 0;
  globalThis.WORKS.layout(true);
  // a saved draft is read before the page knows what was put right of today: a size is kept as it is until then
  assert.deepEqual(globalThis.GBBEST.norm({ o: { l: 7 } }, 'h:ws-saege').o, { l: 7 }, 'vor dem Laden');
  globalThis.GBBEST.grundDing({});
  return X;
};
const saege = () => globalThis.WORKS.machines.find(m => m.key === 'saw').state;
const rahmen = (C, i) => C[i][9];
// how many triangles of today's lean-to are drawn (a piece taken out takes nothing away and adds nothing)
const dreiecke = () => {
  let n = 0;
  globalThis.BUILD.werkstatt.root.traverse(o => {
    if (o.isMesh && (o.userData.merged || o.userData.haus2) && o.userData.phEnd === 1)
      n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  return n;
};

test('jede Maschine und Bank von heute ist ein eigenes Stück – aber nichts, was Ideen wegräumen', async () => {
  await werkstatt();
  const { GBBEST } = globalThis,
    K = GBBEST.dinge({ werk: true })
      .filter(d => d.werk)
      .map(d => d.key);
  for (const k of [
    'saege',
    'aggregat',
    'kreissaege',
    'schleifer',
    'bank-hinten',
    'bank-west',
    'bank-weiss',
    'schubladen',
    'bank-anbau',
    'tisch',
    'holz',
  ])
    assert.ok(K.includes('h:ws-' + k), k);
  assert.ok(!GBBEST.dinge().some(d => d.werk), 'ohne Nachfrage keine');
  assert.deepEqual(
    GBBEST.norm({ dx: 0, dy: 0, da: 0, o: { l: 7, quatsch: 3 } }, 'h:ws-saege'),
    null,
    'wie heute: keine Änderung'
  );
  assert.deepEqual(GBBEST.norm({ o: { l: 4, stand: 'fuesse' } }, 'h:ws-saege').o, { l: 4, stand: 'fuesse' });
});
test('Säge verschoben, gedreht, gekürzt: Netz, Kasten und Umriss stehen am selben Platz; Rückgängig stellt sie zurück', async () => {
  const { COL } = await werkstatt(),
    { GBBEST, BUILD } = globalThis,
    S = saege(),
    k = 'h:ws-saege',
    pruef = (was, l) => {
      const r = GBBEST.ding(k).r,
        F = rahmen(COL, S.cols[0]);
      S.g.updateMatrixWorld(true);
      const p = S.g.localToWorld(S.g.position.clone().set(S.xc, 0, -(S.ys + S.yn) / 2));
      nah(p.x, r.c[0], 0.002, was + ': Netz x');
      nah(-p.z, r.c[1], 0.002, was + ': Netz y');
      nah(F.cx, r.c[0], 0.002, was + ': Kasten x');
      nah(F.cy, r.c[1], 0.002, was + ': Kasten y');
      nah(COL[S.cols[0]][3] - COL[S.cols[0]][2], l, 1e-6, was + ': Kasten so lang wie die Schienen');
      nah(r.hx * 2, l, 1e-6, was + ': Umriss');
      // the parked head lies at the end +x of the footprint
      const a = (r.az * Math.PI) / 180,
        kopf = S.g.localToWorld(S.g.position.clone().set(S.xc, 0, -S.s0));
      nah(
        (kopf.x - r.c[0]) * Math.sin(a) + (-kopf.z - r.c[1]) * Math.cos(a),
        l / 2 - 0.55,
        0.003,
        was + ': Kopf am Ende'
      );
    };
  const r0 = GBBEST.ding(k).r;
  pruef('heute', 7);
  GBBEST.setze({ [k]: { dx: 2, dy: 1, da: 90 } });
  pruef('gedreht', 7);
  nah(GBBEST.ding(k).r.c[0], r0.c[0] + 2, 1e-6, 'zwei Meter nach Osten');
  GBBEST.setze({ [k]: { dx: 2, dy: 1, da: 30, o: { l: 4, stand: 'fahrgestell' } } });
  pruef('kurz', 4);
  assert.equal(S.bett0.visible, false);
  GBBEST.setze({ [k]: { dx: 2, dy: 1, da: 30, o: { l: 5 } }, werkstatt: { dx: -3, dy: 2, da: 40 } });
  pruef('mit dem Haus', 5);
  nah(BUILD.werkstatt.da, 40, 1e-9, 'das Haus ist gedreht');
  GBBEST.setze({ [k]: { weg: true } });
  assert.equal(S.g.visible, false);
  assert.ok(COL[S.cols[0]][7] > 1e6, 'weggestellt: kein Kasten');
  GBBEST.setze({});
  pruef('zurück', 7);
  assert.equal(S.g.visible, true);
  assert.ok(!(COL[S.cols[0]][7] > 0), 'der Kasten ist wieder da');
  assert.equal(S.bett0.visible, true);
  assert.deepEqual(GBBEST.ding(k).r, r0);
});
test('eine Bank wird erst beim Verschieben aus dem Sammelnetz genommen: kein Dreieck geht verloren, der Pfosten bleibt', async () => {
  const { COL } = await werkstatt(),
    { GBBEST, WORKS, BUILD } = globalThis,
    n0 = dreiecke();
  for (const [key, S] of WORKS.stk) {
    if (S.X) continue;
    assert.equal(S.g, null, key + ' liegt noch im Sammelnetz');
    GBBEST.setze({ ['h:ws-' + key]: { dx: 1, dy: 0.5, da: 90 } });
    assert.ok(S.g && S.g.children.length, key + ' hat jetzt eigene Netze');
    assert.equal(dreiecke(), n0, key + ': gleich viele Dreiecke');
    // (who draws copies of the nets must notice that a part of them is gone: render/farb_buendel.js compares the version of the index)
    BUILD.werkstatt.root.traverse(o => {
      const g = o.isMesh && o.userData.wsOrt && o.geometry;
      if (g && g.index && g.index.count < g.attributes.position.count)
        assert.ok(g.index.version > 0, `${key}: ${o.name} gilt als geändert`);
    });
    assert.ok(S.cols.length, key + ' hat einen Kasten');
    // the net lies within the footprint (what overhangs a little: handles, a sheet)
    const r = GBBEST.ding('h:ws-' + key).r,
      a = (r.az * Math.PI) / 180,
      weit = key === 'karre' ? 1.1 : key === 'tisch' ? 0.75 : 0.2;
    S.g.updateMatrixWorld(true);
    for (const m of S.g.children) {
      if (!m.isMesh || !m.geometry.boundingBox) continue;
      const P = m.geometry.attributes.position,
        I = m.geometry.index;
      for (let i = 0; i < I.count; i += 7) {
        const v = m.position.clone().fromBufferAttribute(P, I.getX(i)).applyMatrix4(m.matrixWorld),
          dx = v.x - r.c[0],
          dy = -v.z - r.c[1],
          u = Math.abs(dx * Math.sin(a) + dy * Math.cos(a)),
          w = Math.abs(-dx * Math.cos(a) + dy * Math.sin(a));
        assert.ok(u < r.hx + weit && w < r.hy + weit, `${key}: Punkt ${u.toFixed(2)}/${w.toFixed(2)} außerhalb`);
        assert.ok(v.y > -0.05 && v.y < 1.7, `${key}: Höhe ${v.y}`);
      }
    }
    for (const i of S.cols) {
      const F = COL[i][9];
      nah(Math.hypot(F.cx - r.c[0], F.cy - r.c[1]), 0, 0.002, key + ': Kasten am Stück');
    }
    GBBEST.setze({});
    nah(S.g.position.length(), 0, 1e-6, key + ' steht wieder, wo es stand');
  }
  assert.ok(BUILD.werkstatt.root.children.length > 5);
});
test('die Plätze des Spiels gehen mit: wer an der Kreissäge steht, steht an der verschobenen Säge', async () => {
  await werkstatt();
  const { GBBEST, WORKS } = globalThis,
    p0 = WORKS.mpos('tablesaw');
  GBBEST.setze({ 'h:ws-kreissaege': { dx: 1, dy: 2, da: 180 } });
  const p = WORKS.mpos('tablesaw'),
    P = WORKS.stk.get('kreissaege').P;
  // turned by half a turn about the middle, then moved
  nah(p[0], 2 * P[0] - p0[0] + 1, 1e-6, 'x');
  nah(p[1], 2 * P[1] - p0[1] + 2, 1e-6, 'y');
  assert.equal(WORKS.fehlt('tablesaw'), false);
  GBBEST.setze({ 'h:ws-kreissaege': { weg: true } });
  assert.equal(WORKS.fehlt('tablesaw'), true);
  GBBEST.setze({});
  assert.deepEqual(WORKS.mpos('tablesaw'), p0);
});
test('das Kabel geht mit dem Aggregat: von seiner Dose zum selben Pfosten, ohne Aggregat keins', async () => {
  await werkstatt();
  const { GBBEST, WORKS, BUILD } = globalThis,
    B = BUILD.werkstatt,
    S = WORKS.stk.get('aggregat'),
    // the cables that lie there now: [x, y] of both ends, in the workshop as built
    kabel = () => {
      B.root.updateMatrixWorld(true);
      const inv = B.root.matrixWorld.clone().invert(),
        out = [];
      for (const g of B.root.children) {
        if (g.isMesh || !g.visible || !g.children.length || !g.children.every(m => m.isMesh)) continue;
        const P = [];
        for (const m of g.children) {
          const p = m.geometry.attributes.position,
            I = m.geometry.index;
          for (let i = 0; i < (I ? I.count : p.count); i++)
            P.push(
              m.position
                .clone()
                .fromBufferAttribute(p, I ? I.getX(i) : i)
                .applyMatrix4(inv.clone().multiply(m.matrixWorld))
            );
        }
        if (P.some(v => v.y > 0.05 || v.y < 0)) continue;
        const X = P.map(v => v.x + B.pivot[0]),
          Y = P.map(v => -v.z + B.pivot[1]);
        out.push([Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]);
      }
      return out;
    };
  GBBEST.setze({ 'h:ws-aggregat': { dx: -2, dy: -1.5, da: 0 } });
  WORKS.layout('platz');
  const K = kabel(),
    a = S.tf(-6.95, -39.2);
  assert.equal(K.length, 1, 'ein Kabel');
  nah(K[0][0], Math.min(a[0], -4.4), 0.03, 'beginnt an der Dose');
  nah(K[0][1], Math.max(a[0], -4.4), 0.03, 'endet am Pfosten');
  GBBEST.setze({ 'h:ws-aggregat': { weg: true } });
  WORKS.layout('platz');
  assert.equal(kabel().length, 0, 'ohne Aggregat kein Kabel');
  GBBEST.setze({});
  WORKS.layout('platz');
  nah(kabel()[0][0], -6.95, 0.03, 'wie heute');
});
test('„Als Heute übernehmen“ nimmt auch die Größe: die Säge von heute ist 4 m lang, ein Entwurf kann davon abweichen', async () => {
  await werkstatt();
  const { GBBEST, WSTUECK } = globalThis,
    k = 'h:ws-saege',
    S = saege();
  GBBEST.grundDing({ 'ws-saege': { dx: 1, dy: 0.5, da: 0, o: { l: 4, stand: 'fuesse', quatsch: 1 } } });
  assert.deepEqual(GBBEST.grundDingState()['ws-saege'], { dx: 1, dy: 0.5, da: 0, o: { l: 4, stand: 'fuesse' } });
  assert.equal(S.stamm().max, 2.8, 'ohne Entwurf: 4 m Schienen');
  assert.equal(GBBEST.norm({ o: { l: 4 } }, k), null, 'wie heute ist keine Änderung');
  GBBEST.setze({ [k]: { o: { l: 7 } } });
  assert.deepEqual(GBBEST.aend(k).o, { l: 7 });
  nah(S.stamm().max, 5.8, 1e-9, 'der Entwurf macht sie länger');
  assert.equal(S.stk.o.stand, 'fuesse', 'was der Entwurf nicht ändert, bleibt');
  // a place given in the garden counts from where it really stands
  const r = GBBEST.ding(k).r,
    c = WSTUECK.aenderung(k, { x: r.c[0] + 1, y: r.c[1] });
  nah(c.dx, 1, 0.011, 'nur der Meter des Entwurfs');
  nah(c.dy, 0, 0.011, 'sonst nichts');
  GBBEST.setze({});
  GBBEST.grundDing({});
  assert.equal(S.stamm().max, 5.8, 'zurück zum Grundstand');
  assert.deepEqual(GBBEST.grundDingState(), {});
});
test('Stamm auf der Säge: die Zone folgt der Länge der Schienen', async () => {
  await werkstatt();
  const { GBBEST } = globalThis,
    S = saege();
  nah(S.stamm().max, 5.8, 1e-9, 'heute');
  GBBEST.setze({ 'h:ws-saege': { o: { l: 4 } } });
  const z = S.stamm(2.8);
  nah(S.stamm().max, 2.8, 1e-9, '4 m Schienen');
  assert.ok(z.m - 1.4 >= z.y0 - 0.011 && z.m + 1.4 <= z.y1 + 0.011, 'der längste Stamm passt in die Zone');
  assert.ok(S.s0 < z.y0 && S.s1 > z.m, 'der Kopf steht davor und kommt durch');
  GBBEST.setze({});
});
test('v29: im Gartenplaner steht die kleine Säge auf ihren Steinen, das Kopfende bleibt, wo es ist; das Spiel sägt auf der großen', async () => {
  const { COL } = await werkstatt(),
    { GBBEST, KERN, WSTUECK } = globalThis,
    S = saege(),
    k = 'h:ws-saege',
    // the end of the rails with the parked head
    ende = () => {
      const r = GBBEST.ding(k).r,
        a = (r.az * Math.PI) / 180;
      return [r.c[0] + Math.sin(a) * r.hx, r.c[1] + Math.cos(a) * r.hx];
    },
    gleich = (was, l) => {
      const r = GBBEST.ding(k).r,
        F = rahmen(COL, S.cols[0]);
      S.g.updateMatrixWorld(true);
      const p = S.g.localToWorld(S.g.position.clone().set(S.xc, 0, -(S.ys + S.yn) / 2)),
        e = ende();
      nah(p.x, r.c[0], 0.002, was + ': Netz x');
      nah(-p.z, r.c[1], 0.002, was + ': Netz y');
      nah(F.cx, r.c[0], 0.002, was + ': Kasten x');
      nah(F.cy, r.c[1], 0.002, was + ': Kasten y');
      nah(r.hx * 2, l, 1e-6, was + ': Schienen');
      nah(e[0], e0[0], 0.02, was + ': Kopfende x');
      nah(e[1], e0[1], 0.02, was + ': Kopfende y');
    };
  GBBEST.setze({});
  const e0 = ende();
  gleich('im Spiel', 7);
  // a draft from before that day: only the rails shortened, the head's end kept
  GBBEST.setze({ [k]: WSTUECK.kopfFest(k, { l: 4 }, null) });
  gleich('alter Entwurf im Spiel', 4);
  const alt = GBBEST.aend(k);
  KERN.emit('gg:modus', { on: true });
  gleich('alter Entwurf im Planer', 1.5);
  assert.deepEqual(GBBEST.aend(k), alt, 'der Entwurf bleibt, wie er war');
  GBBEST.setze({});
  gleich('im Planer', 1.5);
  assert.deepEqual([S.stk.o.bau, S.stk.o.stand, S.stk.H.o0.l], ['klein', 'steine', 1.5]);
  // the later phases of the plan have the large one in their hall
  globalThis.PHASE = 2;
  KERN.emit('phase', { ph: 2, was: 0 });
  assert.deepEqual([S.stk.o.bau, S.l], [undefined, 7]);
  globalThis.PHASE = 0;
  KERN.emit('phase', { ph: 0, was: 2 });
  gleich('wieder in Phase 0', 1.5);
  assert.deepEqual(Object.keys(S.stk.H.wahl), ['bau', 'l', 'antrieb']);
  // longer rails, the large one, back again: the head's end never moves
  const stelle = o => GBBEST.setze({ [k]: WSTUECK.kopfFest(k, Object.assign({}, S.stk.o, o), GBBEST.aend(k)) });
  stelle({ l: 3 });
  gleich('zwei Stück Schiene', 3);
  assert.deepEqual(GBBEST.aend(k).o, { bau: 'klein', l: 3 });
  stelle({ bau: 'gross', l: 5, durch: 70, antrieb: 'benzin', stand: 'kloetze' });
  gleich('die große', 5);
  assert.deepEqual(Object.keys(S.stk.H.wahl), ['bau', 'l', 'durch', 'antrieb', 'stand']);
  KERN.emit('gg:modus', { on: false });
  gleich('die große auch im Spiel', 5);
  KERN.emit('gg:modus', { on: true });
  stelle(Object.assign({}, S.stk.H.o0));
  gleich('wieder wie heute', 1.5);
  assert.equal(GBBEST.aend(k), null, 'keine Änderung mehr');
  KERN.emit('gg:modus', { on: false });
  gleich('zurück im Spiel', 7);
  GBBEST.setze({});
});
