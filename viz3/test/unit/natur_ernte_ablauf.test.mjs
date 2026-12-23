// natur-ernte: the whole way from the bed to the plate in node – gg/gg_ernte.js and gg/gg_ernte_kueche.js as they are, the page around them replaced by
// natur_ernte_welt.mjs (no browser, no picture): every grip of the hand, every jar, every spoon.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const WELT = new URL('./natur_ernte_welt.mjs', import.meta.url).href,
  ERSATZ = [
    'core/head.js',
    'core/kern.js',
    'core/assets.js',
    'core/save.js',
    'core/geo.js',
    'core/mats.js',
    'game/play.js',
    'game/player.js',
    'game/walkable.js',
    'audio/audio.js',
    'time/clock.js',
    'time/daynight.js',
    'gplan/gplan.js',
    'gbau/gb_modus.js',
    'gbau/gb_3d.js',
    'gg/gg_bluete.js',
    'gg/gg_feuer.js',
    'garden/site_base.js',
  ];
registerHooks({
  resolve(s, c, next) {
    const r = next(s, c);
    return ERSATZ.some(q => r.url.endsWith('/viz3/src/' + q)) ? { url: WELT, shortCircuit: true } : r;
  },
});
const W = await import('./natur_ernte_welt.mjs'),
  { GGERNTE: E } = await import('../../src/gg/gg_ernte.js'),
  { GGERNTEKUECHE: K } = await import('../../src/gg/gg_ernte_kueche.js');
const { P, PLAY, GPLAN, GBAU, GB3D, ACTS, LOG, HAENDE, step } = W;
const WARN = [];
console.warn = (...a) => WARN.push(a.map(x => (x && x.stack) || String(x)).join(' '));
const spiel = (n = 900) => {
  let i = 0;
  while ((K.SP.L || K.U.warte) && i < n) {
    step(0.05);
    i++;
  }
  return i;
};
const endlich = g => {
  let n = 0;
  g.traverse(o => {
    const p = o.isMesh && o.geometry.attributes.position;
    if (!p) return;
    for (const v of p.array) if (!Number.isFinite(v)) throw new Error(o.name + ' is not finite');
    n += p.count;
  });
  return n;
};
const dazu = L => {
  for (const [s, kg] of L) E.E.korb.dazu(E.Z.korb, s, kg, E.tag());
};
const pflanzen = id =>
  GB3D.LIVE.get(id)
    .B.parts.filter(p => p.t === 'gruen')
    .reduce((a, p) => a + p.liste.length, 0);
let beet = 0;

test('in winter the sheet offers a kitchen garden; laid out, it is the middle of August', () => {
  E.zeige(true);
  step(0.05, 12);
  assert.equal(E.zustand().reif.length, 0);
  assert.match(E.U.el.innerHTML, /nichts reif/);
  assert.match(E.U.el.innerHTML, /Küchengarten anlegen/);
  beet = E.anlegen();
  step(0.05, 12);
  const z = E.zustand();
  assert.equal(z.tag, 228);
  assert.ok(new Set(z.reif.map(q => q.s)).size >= 9, z.reif.map(q => q.s).join());
});

test('E in front of ripe things: the hand takes them, the basket holds just these, the bed shows the gap', () => {
  GPLAN.state.items.push(
    { id: 'apfel-topaz', x: 8, y: -5 },
    { id: 'himbeere-herbst', x: 10, y: -8 },
    { id: 'thymian', x: 7, y: -10 },
    { id: 'moehre', x: 6, y: -10 }
  );
  GPLAN.view3d();
  P.mode = 'walk';
  step(0.05, 12);
  const vorher = pflanzen(beet);
  for (const s of ['tomate', 'moehre', 'thymian', 'zucchini', 'salat', 'kartoffel', 'himbeere', 'zwiebel']) {
    const o = E.U.L.find(q => q.s === s && q.st.reif);
    assert.ok(o, s);
    P.x = o.pts[0].x + 0.3;
    P.y = o.pts[0].y - 0.9;
    E.hin(o.key);
    step(0.05, 12);
    const a = ACTS.find(q => q.id === 'ggernte'),
      text = a.label(),
      vor = E.E.korb.hat(E.Z.korb, s),
      kg = o.st.kg;
    assert.ok(text.includes(o.st.menge), `${s}: ${text}`);
    a.run();
    assert.ok(E.U.lauf && PLAY.seat, s);
    let n = 0;
    while (E.U.lauf && n++ < 400) step(0.05);
    assert.ok(n > 10 && n < 300 && !PLAY.seat, `${s}: ${n} steps`);
    assert.ok(Math.abs(E.E.korb.hat(E.Z.korb, s) - vor - kg) < 0.003, s);
    assert.ok(!E.U.L.find(q => q.key === o.key).st.reif, s + ' is picked');
  }
  assert.ok(pflanzen(beet) < vorher);
  assert.ok(HAENDE.n > 200 && HAENDE.max < 2.2, `the hands stay within reach: ${HAENDE.max.toFixed(2)}`);
});

test('leaving in the middle of it loses nothing', () => {
  const o = E.U.L.find(q => q.s === 'kohl' && q.st.reif);
  P.x = o.x;
  P.y = o.y - 0.9;
  E.ernte(o.key);
  step(0.05, 6);
  PLAY.stand(true);
  step(0.05, 4);
  assert.ok(!E.U.lauf && Math.abs(E.E.korb.hat(E.Z.korb, 'kohl') - o.st.kg) < 0.003 + o.st.kg);
  assert.ok(E.E.korb.hat(E.Z.korb, 'kohl') > 0.1);
});

test('over the fire: every dish is cooked, served beside it and eaten', () => {
  dazu([
    ['kartoffel', 3],
    ['moehre', 1],
    ['zwiebel', 0.5],
    ['zucchini', 1],
    ['tomate', 2],
    ['apfel', 1],
    ['minze', 0.07],
  ]);
  for (const id of ['eintopf', 'pfanne', 'bratkartoffeln', 'glutkartoffeln', 'stockbrot', 'tomatensuppe', 'kompott']) {
    const g = K.koche(id);
    assert.ok(g && g.name, id);
    spiel();
    const z = K.zustand();
    assert.ok(z.tisch && z.tisch.name === g.name && !z.tisch.leer && !PLAY.seat, id);
    assert.ok(endlich(K.U.tisch.g) > 3000, id);
    assert.equal(K.iss(), true);
    spiel();
    assert.ok(K.zustand().tisch.leer && !PLAY.seat, id);
  }
  assert.equal(GBAU.state.items.filter(q => q.typ === 'feuerstelle').length, 1);
  K.koche('', { tee: 'minze' });
  spiel();
  assert.equal(K.zustand().tisch.name, 'Pfefferminztee');
  K.iss();
  spiel();
  assert.ok(K.zustand().tisch.leer);
});

test('jam at the stove of the bungalow: jar after jar, then into the rack; without the house over the fire', () => {
  dazu([
    ['erdbeere', 1.2],
    ['apfel', 2],
  ]);
  const g = K.koche('marmelade');
  spiel();
  assert.equal(g.name, 'Erdbeermarmelade');
  assert.ok(K.U.tisch.herd && K.zustand().glaeser.length === g.glaeser);
  // the jars stand on the worktop beside the cooker, in the house's own frame
  const b = W.BLD.bungalow,
    a = (b.az * Math.PI) / 180,
    p = K.U.tisch.g.position,
    dx = p.x - b.c[0],
    dy = -p.z - b.c[1],
    lx = dx * Math.sin(a) + dy * Math.cos(a),
    ly = dx * Math.sin(a - Math.PI / 2) + dy * Math.cos(a - Math.PI / 2);
  assert.ok(lx > 1.8 && lx < 1.95 && ly > 1.15 && ly < 1.32 && Math.abs(p.y - 1.041) < 0.01, [lx, ly, p.y].join());
  assert.equal(K.insRegal(), g.glaeser);
  step(0.05, 30);
  assert.ok(K.U.regal && endlich(K.U.regal) > 2500 && K.U.schild, String(endlich(K.U.regal)));
  BUILD.bungalow.weg = true;
  const m = K.koche('apfelmus');
  spiel();
  assert.ok(m && !K.U.tisch.herd && K.zustand().glaeser.includes('Apfelmus'));
  BUILD.bungalow.weg = false;
  K.insRegal();
});

test('herbs hang up, a week passes, what rustles goes into jars; back home nothing has aged', () => {
  dazu([
    ['minze', 0.07],
    ['salbei', 0.07],
    ['apfel', 1],
  ]);
  const n = K.aufhaengen();
  spiel();
  assert.ok(n >= 4 && K.zustand().trocken.length === n);
  assert.equal(K.ringe(), true);
  K.klick('woche', {});
  K.klick('woche', {});
  step(0.05, 30);
  assert.ok(K.zustand().trocken.every(q => q.tage === 14 && q.fertig));
  assert.ok(K.abnehmen() >= 5 && !K.zustand().trocken.length);
  E.heim();
  step(0.05, 12);
  assert.equal(E.zustand().tag, 357);
  assert.ok(E.Z.glaeser.every(q => q.tag <= E.tag()));
  assert.ok(Object.values(E.Z.geerntet).every(q => q.t <= E.tag()));
  const Z = JSON.parse(JSON.stringify(E.Z));
  assert.deepEqual(E.E.sanitize(Z), Z);
});

test('nothing went wrong on the way', () => {
  assert.deepEqual(WARN, []);
  assert.ok(LOG.some(l => l.startsWith('denkt:')) && LOG.some(l => l.startsWith('emit ernte:gegessen')));
});

test('a tree planted in the game: its kilos stand in the planner’s harvest book – and go again on the way back from a summer to come', () => {
  const it = { id: 'apfel-rebella', x: 9, y: -4, st: 'gepflanzt', pd: 17000, alter: 8 };
  GPLAN.state.items.push(it);
  // it is the first of June; the apples hang in September
  E.heim();
  W.DN.e0 = Date.UTC(2026, 5, 1) / 864e5;
  W.CLOCK.t = 14 * 60;
  E.datum(262);
  GPLAN.view3d();
  step(0.05, 12);
  const o = E.orte(true).find(q => q.e && q.e.it === it),
    jahr = GPLAN.year();
  assert.ok(o && o.st.reif, o && o.st.satz);
  assert.ok(E.ernte(o.key, true));
  assert.ok(Math.abs(GPLAN.state.ernte[jahr]['apfel-rebella'] - o.st.kg) < 0.06, JSON.stringify(GPLAN.state.ernte));
  const q = LOG.find(t => t.startsWith('emit gplan:geerntet'));
  assert.deepEqual(Object.keys(JSON.parse(q.slice(20))).sort(), ['i', 'id', 'jahr', 'kg']);
  E.heim();
  assert.deepEqual(GPLAN.state.ernte, {});
  assert.equal(it.h, undefined);
  assert.deepEqual(WARN, []);
});
