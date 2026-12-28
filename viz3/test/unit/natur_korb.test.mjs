// natur-korb: the basket set down and taken up again, dishes from what lies in it, cooked in the kitchen, carried out, eaten – in node: the pure parts
// (gp_gerichte.js, gp_teller_form.js, gg_ablage_rein.js), then gg/gg_korb.js and gg/gg_kochen.js as they are in the stand-in for the page (natur_ernte_welt.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from 'three';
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
    'game/hud.js',
    'audio/audio.js',
    'time/clock.js',
    'time/daynight.js',
    'gplan/gplan.js',
    'gbau/gb_modus.js',
    'gbau/gb_3d.js',
    'gg/gg_bluete.js',
    'gg/gg_feuer.js',
    'gg/gg_innen.js',
    'garden/site_base.js',
    'garden/stream_geo.js',
    'garden/carport.js',
  ];
registerHooks({
  resolve(s, c, next) {
    const r = next(s, c);
    return ERSATZ.some(q => r.url.endsWith('/viz3/src/' + q)) ? { url: WELT, shortCircuit: true } : r;
  },
});
const { GPERNTE: E } = await import('../../src/gplan/gp_ernte.js'),
  { GPGERICHTE: R } = await import('../../src/gplan/gp_gerichte.js'),
  { GPTELLER } = await import('../../src/gplan/gp_teller_form.js'),
  { GPEFORM: F } = await import('../../src/gplan/gp_ernte_form.js'),
  { GGABLAGEREIN: A } = await import('../../src/gg/gg_ablage_rein.js');
const korb = o => Object.entries(o).map(([s, kg]) => ({ s, kg, n: 1, tag: 20000 }));

// ---------------- what can be cooked ----------------
test('a handful is enough: chives, a few berries, three tomatoes, one apple', () => {
  for (const [o, name] of [
    [{ schnittlauch: 0.025 }, /Schnittlauch/],
    [{ erdbeere: 0.15 }, /Erdbeerquark/],
    [{ tomate: 0.28 }, /Tomaten/],
    [{ apfel: 0.16 }, /Äpfeln|Apfel/],
    [{ minze: 0.035 }, /Pfefferminztee/],
    [{ kuerbis: 1.3 }, /Kürbissuppe/],
    [{ gurke: 0.32 }, /Gurkensalat/],
    [{ radieschen: 0.13 }, /Radieschenbrot/],
    [{ 'rote-bete': 0.36 }, /Rote-Bete-Suppe/],
    [{ esskastanie: 0.2 }, /Geröstete Esskastanien/],
    [{ blutpflaume: 0.4 }, /Blutpflaumenkuchen/],
    [{ basilikum: 0.025 }, /Kräuterbutter/],
  ]) {
    const L = R.vorschlaege(korb(o), { h: 13 });
    assert.ok(L.length >= 1 && L.length <= 3, JSON.stringify(o));
    assert.match(L[0].name, name);
  }
});

test('never more than three, no two of a kind, only what is there, everything explained in four steps', () => {
  const voll = korb({
    tomate: 1,
    zucchini: 0.5,
    zwiebel: 0.3,
    moehre: 0.5,
    kartoffel: 0.8,
    salat: 0.32,
    petersilie: 0.03,
    thymian: 0.025,
    bohne: 0.2,
    apfel: 1,
    erdbeere: 0.3,
  });
  for (const ofen of [true, false])
    for (const h of [8, 13, 16, 20]) {
      const L = R.vorschlaege(voll, { h, ofen });
      assert.equal(L.length, 3);
      assert.equal(new Set(L.map(v => v.art)).size, 3);
      for (const v of L) {
        assert.ok(ofen || !['ofen', 'kuchen'].includes(v.art), v.name);
        assert.equal(v.schritte.length, 4);
        for (const [s, kg] of v.nimmt) assert.ok(kg > 0 && kg <= E.korb.hat(voll, s) + 1e-9, v.name + ' ' + s);
        for (const s of [...v.g.S, ...v.g.K])
          assert.ok(
            v.nimmt.some(q => q[0] === s),
            `${v.name}: ${s} is on the plate and not in the pot`
          );
      }
    }
});

test('nothing that must not be eaten raw is offered raw', () => {
  for (const s of [
    'bohne',
    'dicke-bohne',
    'feuerbohne',
    'kartoffel',
    'holunder',
    'vogelbeere',
    'schlehe',
    'farnspitzen',
    'esskastanie',
  ])
    for (const v of R.vorschlaege(korb({ [s]: 0.5, salat: 0.3 }), { h: 13 }, 9))
      if (['salat', 'brot', 'quark', 'roh'].includes(v.art)) assert.ok(!v.g.S.includes(s), v.name + ' with ' + s);
});

test('every kind that is good to eat gives something, and cooking takes just that out of the basket', () => {
  const ohne = Object.keys(E.SORTEN).filter(
    s => !R.vorschlaege(korb({ [s]: Math.max(0.25, E.SORTEN[s].g / 1000) }), { h: 13 }).length
  );
  assert.ok(ohne.length <= 12, 'nothing for: ' + ohne.join(', '));
  const K = korb({ tomate: 0.9, petersilie: 0.03 }),
    v = R.vorschlaege(K, { h: 13 })[0],
    vor = E.korb.hat(K, 'tomate');
  R.nimm(K, v);
  assert.ok(Math.abs(vor - E.korb.hat(K, 'tomate') - v.nimmt.find(q => q[0] === 'tomate')[1]) < 0.002);
});

test('a dish comes back from the store as it went in; nonsense does not', () => {
  for (const v of R.vorschlaege(korb({ tomate: 1, zwiebel: 0.2, petersilie: 0.03, erdbeere: 0.3 }), { h: 13 }, 9)) {
    const g = R.rein(JSON.parse(JSON.stringify(v.g)));
    assert.deepEqual(JSON.parse(JSON.stringify(g)), JSON.parse(JSON.stringify(v.g)), v.name);
  }
  for (const x of [null, 3, {}, { art: 'x', name: 'y' }, { art: 'kuchen', name: 'K', S: ['nix'] }, { art: 'suppe' }])
    assert.equal(R.rein(x), null);
  const Z = E.sanitize({
    v: 1,
    steht: { x: 1, y: 2, z: 0.9, a: 0.3, art: 'platte' },
    teller: [{ g: { art: 'suppe', name: 'S' }, rest: 0.5, x: 1, y: 1, z: 0, a: 0, art: 'boden' }, { g: 7 }],
  });
  assert.deepEqual(Z.steht, { x: 1, y: 2, z: 0.9, a: 0.3, art: 'platte' });
  assert.equal(Z.teller.length, 1);
  assert.equal(E.sanitize({ v: 1, steht: { x: 'a' } }).steht, null);
});

// ---------------- the models ----------------
test('every dish, full, half and empty, is a sound net and light', () => {
  const D = {
    suppe: { S: ['tomate'], K: ['petersilie'], c: '#c23a1c', d: '#9a2412', st: ['#d8502a'] },
    tee: { S: ['minze'], K: [], c: '#b59a35' },
    quark: { S: ['erdbeere'], K: [], c: '#b3231f' },
  };
  for (const art of GPTELLER.GERICHTE)
    for (const rest of [1, 0.5, 0]) {
      const g = Object.assign(
          { art, S: ['apfel', 'tomate'], K: ['schnittlauch'], c: '#b98f48', d: '#8d6a30', k: 1 },
          D[art]
        ),
        n = F.ding('gericht', { g, rest });
      assert.ok(n.pos.every(Number.isFinite) && n.nor.every(Number.isFinite), art);
      assert.ok(n.idx.length / 3 < 16000, `${art}: ${n.idx.length / 3}`);
      let y0 = 9;
      for (let i = 1; i < n.pos.length; i += 3) y0 = Math.min(y0, n.pos[i]);
      assert.ok(y0 > -0.012 && y0 < 0.006, `${art} stands on the table: ${y0.toFixed(3)}`);
    }
});

test('every kind can be cut', () => {
  for (const s of Object.keys(E.SORTEN))
    for (const p of [0, 0.5, 1]) {
      const n = F.ding('zerlegt', { s, p });
      assert.ok(n.pos.every(Number.isFinite) && n.idx.length / 3 < 26000, `${s} ${p}: ${n.idx.length / 3}`);
    }
});

// ---------------- where it can stand ----------------
const kasten = (x0, x1, y0, y1, z0, z1) => {
  const T = [],
    v = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0],
    q = (a, b, c, d) => T.push(...a, ...b, ...c, ...a, ...c, ...d);
  q(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1));
  q(v(0, 0, 0), v(0, 1, 0), v(1, 1, 0), v(1, 0, 0));
  q(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1));
  q(v(0, 1, 0), v(0, 1, 1), v(1, 1, 1), v(1, 1, 0));
  q(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0));
  q(v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), v(1, 0, 1));
  return T;
};
const KORB = { a: 0.158, b: 0.12, A: 0.2, B: 0.152, za: 0.1, h: 0.4 };
test('on a table it stands where one looks; beside what lies there; not on a narrow board', () => {
  const tisch = kasten(-0.6, 0.6, 1, 1.7, 0.7, 0.74),
    T = new Float32Array(tisch);
  const h = A.strahl(
    T,
    T.length,
    [0, 0, 1.6],
    [0, 0.85, -0.53].map(v => v / Math.hypot(0.85, 0.53)),
    3
  );
  assert.ok(h && Math.abs(h.z - 0.74) < 1e-4 && h.nz > 0.99);
  const frei = A.platz(A.feld(T, T.length, h.x, h.y, h.z), KORB, h.x, h.y, 0, {});
  assert.ok(frei && frei.d < 0.03, JSON.stringify(frei));
  // a loaf and a jug right there
  const voll = new Float32Array([...tisch, ...kasten(h.x - 0.12, h.x + 0.12, h.y - 0.08, h.y + 0.08, 0.74, 0.86)]),
    p = A.platz(A.feld(voll, voll.length, h.x, h.y, 0.74), KORB, h.x, h.y, 0, {});
  assert.ok(p && p.d > 0.2, JSON.stringify(p));
  assert.ok(Math.abs(p.x) + 0.1 < 0.6);
  // a shelf 14 cm deep does not carry a basket; under a cupboard it does not fit
  const bord = new Float32Array(kasten(-0.6, 0.6, 1, 1.14, 0.7, 0.74));
  assert.equal(A.platz(A.feld(bord, bord.length, 0, 1.07, 0.74), KORB, 0, 1.07, 0, {}), null);
  const eng = new Float32Array([...tisch, ...kasten(-0.7, 0.7, 0.9, 1.8, 1.0, 1.4)]);
  assert.equal(A.platz(A.feld(eng, eng.length, 0, 1.35, 0.74), KORB, 0, 1.35, 0, {}), null);
});

// ---------------- in the page ----------------
const W = await import('./natur_ernte_welt.mjs'),
  { scene, P, PLAY, ACTS, LOG, BODEN, CLOCK, BLD, worldOf, step } = W;
const TASTEN = [];
globalThis.addEventListener = (t, f) => TASTEN.push([t, f]);
const { GGERNTE: G } = await import('../../src/gg/gg_ernte.js'),
  { GGERNTEKUECHE: KU } = await import('../../src/gg/gg_ernte_kueche.js'),
  { GGKORB } = await import('../../src/gg/gg_korb.js'),
  { GGKOCHEN } = await import('../../src/gg/gg_kochen.js');
const WARN = [];
console.warn = (...a) => WARN.push(a.map(x => (x && x.stack) || String(x)).join(' '));
const taste = (key, code = '') => {
  const e = {
    key,
    code,
    repeat: false,
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    stopImmediatePropagation() {},
  };
  for (const [t, f] of TASTEN) if (t === 'keydown') f(e);
  return e.defaultPrevented;
};
const mat = new THREE.MeshStandardMaterial();
const klotz = (x0, x1, y0, y1, z0, z1) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0), mat);
  m.position.set((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2);
  scene.add(m);
  m.updateMatrixWorld(true);
  return m;
};
const dazu = L => {
  for (const [s, kg] of L) G.E.korb.dazu(G.Z.korb, s, kg, G.tag());
  G.fuelle();
};
const spiel = (n = 900) => {
  let i = 0;
  while (KU.SP.L && i++ < n) step(0.05);
  return i;
};
const zu = id => ACTS.find(a => a.id === id);

test('Q sets the basket on the table one looks at; the hint shows only then; E takes it again; it is there after a reload', () => {
  globalThis.GGABLAGE.vergiss();
  const tisch = klotz(4.4, 5.6, 1.0, 1.7, 0.72, 0.76);
  Object.assign(P, { mode: 'walk', x: 5, y: 0.5, yaw: 0, pitch: 0, feet: 0 });
  dazu([
    ['tomate', 0.8],
    ['petersilie', 0.03],
  ]);
  G.U.trage = true;
  step(0.05, 12);
  // standing before it with the look over it: its top is offered, too; turned away it is not, nor while something ripe is in reach
  assert.ok(GGKORB.zustand().hinweis && GGKORB.zustand().ziel.art === 'platte', 'the table before one');
  PLAY.best = { id: 'ggernte', prio: 0.6 };
  step(0.05, 2);
  assert.equal(GGKORB.zustand().hinweis, false, 'picking goes first');
  PLAY.best = null;
  P.yaw = 180;
  step(0.05, 12);
  assert.equal(GGKORB.zustand().hinweis, false, 'turned away: no hint');
  P.yaw = 0;
  P.pitch = -48;
  step(0.05, 12);
  const z = GGKORB.zustand();
  assert.ok(z.hinweis && z.ziel.art === 'platte' && Math.abs(z.ziel.z - 0.76) < 0.002, JSON.stringify(z.ziel));
  assert.equal(PLAY.zweite().label, 'Korb abstellen');
  assert.ok(PLAY.zweite().allein);
  PLAY.zweite().run();
  step(0.05, 16);
  const s = GGKORB.zustand();
  assert.equal(s.traegt, '');
  assert.ok(Math.abs(s.steht.z - 0.76) < 0.002 && s.steht.y > 1.1 && s.steht.y < 1.6);
  const k = G.korbDa();
  assert.ok(k.visible && Math.abs(k.position.y - 0.76) < 0.003 && Math.abs(-k.position.z - s.steht.y) < 0.003);
  assert.ok(G.zustand().inhalt > 500, 'one sees what is in it');
  // it stays when one goes, and after a reload
  P.x = 9;
  step(0.05, 20);
  assert.ok(k.visible && Math.abs(k.position.x - s.steht.x) < 1e-6);
  G.sofort();
  const Z = JSON.parse(JSON.stringify(W.SAVE.get('pav-ernte-v1')));
  assert.deepEqual(E.sanitize(Z).steht, Z.steht);
  // (what the drawing keeps lies a step beside it here, as in the page: read again it is the very place)
  assert.ok(Math.abs(Z.steht.x - s.steht.x) > 0.3);
  G.Z.steht = E.sanitize(Z).steht;
  G.U.steht = null;
  GGKORB.lade();
  for (const q of ['x', 'y', 'z', 'a']) assert.ok(Math.abs(G.U.steht[q] - s.steht[q]) < 0.002, q);
  // back again: E
  P.x = 5;
  step(0.05, 6);
  assert.equal(zu('ggkorb').label(), 'Korb nehmen');
  zu('ggkorb').run();
  step(0.05, 16);
  assert.equal(GGKORB.zustand().traegt, 'korb');
  assert.equal(zu('ggkorb').label(), null);
  tisch.removeFromParent();
});

test('Q without a hint: on the ground before one’s feet; the hint for the ground only when one looks down', () => {
  globalThis.GGABLAGE.vergiss();
  Object.assign(P, { x: 20, y: 20, yaw: 90, pitch: -10, feet: 0.6 });
  G.U.trage = true;
  step(0.05, 14);
  assert.equal(GGKORB.zustand().hinweis, false);
  P.pitch = -60;
  step(0.05, 14);
  assert.equal(GGKORB.zustand().hinweis, true);
  P.pitch = 5;
  step(0.05, 14);
  assert.equal(PLAY.zweite(), null);
  assert.equal(taste('q'), true);
  step(0.05, 16);
  const s = GGKORB.zustand().steht;
  assert.ok(s && s.art === 'boden' && s.x > 20.3 && s.x < 21.6 && Math.abs(s.y - 20) < 0.5, JSON.stringify(s));
  assert.ok(Math.abs(s.z - (0.02 * s.x + 0.01 * s.y)) < 0.01);
});

test('one sits down with it: it stands beside the seat; up again: on the arm', () => {
  GGKORB.holen();
  step(0.05, 4);
  PLAY.sit({ x: 21, y: 21, eye: 1.8, yaw: 0, pitch: 0, kind: 'sit', back: [20, 20, 0.6] });
  step(0.05, 4);
  assert.equal(G.zustand().korbWo, 'neben');
  PLAY.stand(true);
  step(0.05, 4);
  assert.equal(G.zustand().korbWo, 'arm');
});

test('picking: the basket that stands far away comes along, the one beside the bed gets filled where it stands', () => {
  W.GPLAN.state.items.push({ id: 'thymian', x: 30, y: 10 }, { id: 'moehre', x: 33, y: 10 });
  W.DN.e0 = Date.UTC(2026, 7, 16) / 864e5;
  W.GPLAN.view3d();
  Object.assign(P, { x: 30, y: 9.2, yaw: 0, pitch: -30, feet: 0.7 });
  G.U.trage = false;
  G.U.steht = { x: 5, y: 5, z: 0.15, a: 0, art: 'boden' };
  step(0.05, 12);
  const los = s => {
    const o = G.U.L.find(q => q.s === s && q.st.reif);
    assert.ok(o, s);
    G.ernte(o.key);
    let n = 0;
    while (G.U.lauf && n++ < 400) step(0.05);
    return o;
  };
  los('thymian');
  assert.ok(G.U.trage && !G.U.steht);
  G.U.trage = false;
  G.U.steht = { x: 33.5, y: 9.4, z: 0.75, a: 0, art: 'boden' };
  Object.assign(P, { x: 33, y: 9.2 });
  step(0.05, 12);
  const vor = G.E.korb.gewicht(G.Z.korb);
  los('moehre');
  step(0.05, 3);
  assert.ok(!G.U.trage && G.U.steht && G.U.steht.x === 33.5);
  assert.ok(G.E.korb.gewicht(G.Z.korb) > vor);
});

test('in the bungalow’s kitchen: three dishes at most, E cooks the first, the plate stands there, carried out, eaten', () => {
  const b = BLD.bungalow,
    w = (x, y) => worldOf(b, x, y),
    M = new THREE.Group();
  // the worktops of the kitchen, in the house's own frame
  for (const [x0, x1, y0, y1] of [
    [1.78, 2.4, 0.64, 2.4],
    [0.53, 1.78, 1.78, 2.4],
  ]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.04, y1 - y0), mat),
      p = w((x0 + x1) / 2, (y0 + y1) / 2);
    m.position.set(p[0], 1.02, -p[1]);
    m.rotation.y = ((90 - b.az) * Math.PI) / 180;
    M.add(m);
  }
  scene.add(M);
  M.updateMatrixWorld(true);
  BODEN.extra = (x, y) => (Math.hypot(x - b.c[0], y - b.c[1]) < 3 ? 0.14 : undefined);
  globalThis.GGABLAGE.vergiss();
  const an = (x, y, yaw, pitch) => {
    const p = w(x, y);
    Object.assign(P, { x: p[0], y: p[1], yaw: b.az + yaw, pitch, feet: 0.14 });
  };
  for (const q of G.Z.korb.slice()) G.E.korb.weg(G.Z.korb, q.s, 99);
  dazu([
    ['tomate', 1.2],
    ['zwiebel', 0.2],
    ['petersilie', 0.03],
    ['apfel', 1.2],
    ['kartoffel', 0.6],
    ['erdbeere', 0.4],
  ]);
  G.U.steht = null;
  G.U.trage = true;
  // looking at the worktop to the left of the sink
  an(1.35, 1.35, -90, -42);
  step(0.05, 20);
  assert.ok(GGKORB.zustand().hinweis, JSON.stringify(GGKORB.zustand()));
  PLAY.zweite().run();
  step(0.05, 16);
  assert.ok(Math.abs(G.U.steht.z - 1.04) < 0.003, String(G.U.steht.z));
  step(0.05, 40);
  const z = GGKOCHEN.zustand();
  assert.equal(z.kueche, 'bungalow');
  assert.ok(z.vorschlaege.length === 3, z.vorschlaege.join());
  assert.match(zu('ggkorb').label(), /kochen$/);
  assert.equal(PLAY.zweite().label, 'Korb mitnehmen');
  const gewicht = G.E.korb.gewicht(G.Z.korb),
    t0 = CLOCK.t;
  zu('ggkorb').run();
  assert.ok(KU.SP.L && PLAY.seat);
  const n = spiel();
  assert.ok(n > 120 && n < 700, n + ' steps');
  assert.ok(!PLAY.seat && G.E.korb.gewicht(G.Z.korb) < gewicht && CLOCK.t > t0);
  let T = GGKORB.zustand().teller;
  assert.equal(T.length, 1);
  assert.equal(T[0].name, z.vorschlaege[0]);
  assert.ok(Math.abs(T[0].z - 1.075) < 0.01, String(T[0].z));
  // take it, a second one for someone else
  assert.match(zu('ggteller').label(), /nehmen$/);
  zu('ggteller').run();
  step(0.05, 14);
  assert.ok(GGKORB.zustand().teller[0].hand && GGKORB.zustand().traegt === 'teller');
  // out onto a table in the garden
  const tisch = klotz(4.4, 5.6, 1.0, 1.7, 0.72, 0.76);
  globalThis.GGABLAGE.vergiss();
  Object.assign(P, { x: 5, y: 0.5, yaw: 0, pitch: -48, feet: 0 });
  step(0.05, 14);
  assert.equal(PLAY.zweite().label, 'Abstellen');
  PLAY.zweite().run();
  step(0.05, 14);
  T = GGKORB.zustand().teller;
  assert.ok(!T[0].hand && Math.abs(T[0].z - 0.76) < 0.003, JSON.stringify(T[0]));
  assert.match(zu('ggteller').label(), /^Essen/);
  zu('ggteller').run();
  assert.ok(KU.SP.L);
  spiel();
  T = GGKORB.zustand().teller;
  assert.ok(T[0].rest === 0 && !PLAY.seat);
  assert.ok(LOG.some(l => l.startsWith('emit ernte:gegessen')));
  assert.equal(zu('ggteller').label(), 'Abräumen');
  zu('ggteller').run();
  assert.equal(GGKORB.zustand().teller.length, 0);
  tisch.removeFromParent();
});

test('every kind of dish can be cooked to its end; Q in the middle of it jumps to the plate', () => {
  const b = BLD.bungalow,
    hin = () => {
      const p = worldOf(b, 1.35, 1.35);
      Object.assign(P, { x: p[0], y: p[1], yaw: b.az - 90, pitch: -42, feet: 0.14 });
      G.U.trage = false;
      const q = worldOf(b, 1.3, 1.98);
      G.U.steht = { x: q[0], y: q[1], z: 1.04, a: 0, art: 'platte' };
      step(0.05, 30);
    };
  const gesehen = new Set();
  for (const [o, i] of [
    [{ schnittlauch: 0.05 }, 0],
    [{ erdbeere: 0.3 }, 0],
    [{ salat: 0.4, tomate: 0.2, zwiebel: 0.1 }, 0],
    [{ apfel: 1.4 }, 0],
    [{ minze: 0.05 }, 0],
    [{ kartoffel: 0.7 }, 0],
    [{ kuerbis: 1.3, moehre: 0.3, rosmarin: 0.035 }, 0],
    [{ apfel: 0.3 }, 0],
    [{ kartoffel: 0.4, schnittlauch: 0.05 }, 1],
    [{ walnuss: 0.2 }, 0],
    [{ rhabarber: 0.3 }, 0],
    [{ sonnenblume: 0.09 }, 0],
    [{ schnittlauch: 0.05 }, 1],
  ]) {
    for (const q of G.Z.korb.slice()) G.E.korb.weg(G.Z.korb, q.s, 99);
    dazu(Object.entries(o));
    for (const t of GGKORB.L.slice()) GGKORB.weg(t, true);
    GGKOCHEN.raeume();
    hin();
    const V = GGKOCHEN.vorschlaege(),
      v = V[Math.min(i, V.length - 1)];
    assert.ok(v, JSON.stringify(o));
    gesehen.add(v.art);
    assert.equal(GGKOCHEN.koche(Math.min(i, V.length - 1)), true, v.name);
    if (gesehen.size % 4 === 3) {
      step(0.05, 60);
      PLAY.stand(true);
      step(0.05, 3);
    } else spiel(1200);
    assert.ok(!KU.SP.L && !PLAY.seat, v.name);
    assert.ok(
      GGKORB.zustand().teller.some(t => t.name === v.name),
      v.name
    );
  }
  assert.ok(gesehen.size >= 9, [...gesehen].join());
});

test('nothing went wrong on the way', () => {
  assert.deepEqual(WARN, []);
});
