// natur-hand: the rules of doing it oneself (gg/gg_selbst_rein.js) and the workplace without a page (gg/gg_selbst_kern.js) – beside the measure is
// beside the cut, a calm hand saws straight, a hurried one does not, the bubble goes to the higher end and needs its time, the nail bends when
// it is hit beside its head; every step of every building offers sensible work. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis;
globalThis.addEventListener ||= () => {};
globalThis.removeEventListener ||= () => {};
const GG = new URL('../../src/gg/', import.meta.url).href,
  THREE = await import('three'),
  { GGSREIN: R } = await import(GG + 'gg_selbst_rein.js'),
  { GGSBILD } = await import(GG + 'gg_selbst_bild.js'),
  { GGSKERN } = await import(GG + 'gg_selbst_kern.js'),
  { GBBAU } = await import('../../src/gbau/gb_bau.js'),
  { GBWERK } = await import('../../src/gbau/gb_werk.js'),
  { GBKAT } = await import('../../src/gbau/gb_katalog.js');
const nah = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t || ''}: ${a} is not ${b} ± ${e}`);

// a hand that saws: strokes of the half length a (m), a round in T seconds, the side error x(d, t) in metres
function saege(o = {}) {
  const q = R.saege({ b: o.b || 0.08, h: o.h || 0.08, seed: o.seed || 3 }),
    dt = 1 / 60;
  let t = 0;
  while (!q.S.ab && t < 90) {
    t += dt;
    q.zug(-Math.cos((t / (o.T || 1.25)) * 2 * Math.PI) * (o.a || 0.16), o.x ? o.x(q.S.d, t) : q.S.x * 0.5, dt);
  }
  return { q, t, e: q.ergebnis() };
}

test('marking: beside the measure is beside the cut, the rule put on wrongly counts too', () => {
  assert.equal(R.strich(87.4, 87.4), 0);
  assert.equal(R.strich(87.4, 87.6), 2);
  assert.equal(R.strich(87.4, 87.4, 3), -3, 'the zero stands 3 mm over the end: the part becomes shorter');
  assert.equal(R.urteil('anzeichnen', { ab: 0.4 }).stufe, 3);
  assert.equal(R.urteil('anzeichnen', { ab: -1.2 }).stufe, 2);
  const schlecht = R.urteil('anzeichnen', { ab: 9 });
  assert.equal(schlecht.stufe, 0);
  assert.ok(schlecht.reparatur && schlecht.reparatur.text, 'a mistake can be repaired');
});

test('sawing: a calm hand on the line is straight, in a number of strokes a person has the patience for', () => {
  for (const [b, h] of [
    [0.06, 0.04],
    [0.08, 0.08],
    [0.16, 0.08],
    [0.2, 0.024],
  ]) {
    const { t, e } = saege({ b, h });
    assert.ok(t > 5 && t < 26, `${b} × ${h}: ${t.toFixed(1)} s`);
    assert.ok(e.zuege >= 5 && e.zuege <= 20, e.zuege + ' strokes');
    nah(e.ab, 0, 0.8, 'offset');
    nah(e.winkel, 0, 0.6, 'square');
    assert.equal(R.urteil('saegen', e).stufe, 3, R.urteil('saegen', e).text);
  }
});

test('sawing: whoever steers off gets a slanting cut, whoever hurries a rough one with a splinter', () => {
  const weg = saege({ x: () => 0.006 }).e;
  assert.ok(weg.ab > 1.5 && Math.abs(weg.winkel) > 0.9, JSON.stringify(weg));
  assert.ok(R.urteil('saegen', weg).stufe < 3);
  const R0 = R.zufall(4),
    hast = saege({ T: 0.5, x: () => (R0() - 0.5) * 0.014 }).e;
  assert.ok(hast.rau > 0.28, 'rough: ' + hast.rau);
  assert.ok(hast.riss > 0.25, 'splinter: ' + hast.riss);
  assert.ok(R.urteil('saegen', hast).stufe < 3);
  assert.match(R.urteil('saegen', hast).text, /Eile|Span/);
  // too long can be cut again, too short needs other wood
  assert.equal(R.urteil('saegen', { ...weg, gesamt: 7 }).reparatur.id, 'nach');
  assert.equal(R.urteil('saegen', { ...weg, gesamt: -7 }).reparatur.id, 'holz');
});

test('sawing: the blade cuts the far edge first, only on the push, and the kerf stays where it was cut', () => {
  const q = R.saege({ b: 0.08, h: 0.08, seed: 3 });
  q.setze(0.001);
  q.zug(-0.15, 0, 1 / 60);
  q.zug(-0.16, 0, 1 / 60); // pulling back
  assert.equal(q.S.d, 0, 'nothing is cut on the pull');
  for (let i = 0; i < 40 && q.S.d < 0.3; i++) {
    for (let s = -0.16; s < 0.16; s += 0.01) q.zug(s, 0, 1 / 60);
    for (let s = 0.16; s > -0.16; s -= 0.01) q.zug(s, 0, 1 / 60);
  }
  assert.ok(q.grund(0.08) < q.grund(0), 'deeper at the far side');
  assert.equal(q.tiefeBei(0.08, 0.08), 0);
  nah(q.tiefeBei(0, 0), 1, 1e-9);
  const x = q.flaeche(0.078, 0.075);
  for (let i = 0; i < 6; i++) for (let s = -0.16; s < 0.16; s += 0.01) q.zug(s, 0.02, 1 / 60);
  nah(q.flaeche(0.078, 0.075), x, 1e-6, 'what is cut does not move any more');
});

test('the level: the bubble runs to the higher end, stops at the glass, calms down in the middle after a moment', () => {
  const B = R.blase({ x: 0 });
  for (let i = 0; i < 120; i++) B.takt(1 / 60, 12);
  assert.equal(B.x, R.ENDE, 'at the end of the glass');
  for (let i = 0; i < 10; i++) B.takt(1 / 60, 0);
  assert.ok(B.x > 3 && B.ruhig === 0, 'it takes its time');
  for (let i = 0; i < 200; i++) B.takt(1 / 60, 0);
  assert.ok(B.mitte && B.ruhig > 0.8);
  for (let i = 0; i < 200; i++) B.takt(1 / 60, -2);
  nah(B.x, -2 * R.WEITE, 0.05);
  // the same at 20 and at 120 pictures a second
  const a = R.blase({ x: 10 }),
    b = R.blase({ x: 10 });
  for (let i = 0; i < 20; i++) a.takt(1 / 20, 3);
  for (let i = 0; i < 120; i++) b.takt(1 / 120, 3);
  nah(a.x, b.x, 0.25);
  assert.deepEqual(
    [0, 0.8, 2, 6].map(n => R.urteil('waage', { n }).stufe),
    [3, 2, 1, 0]
  );
});

test('the nail: a tap and three blows, beside the head it bends, bent it is drawn', () => {
  const N = R.nagel();
  N.schlag(0.45, 1);
  assert.ok(N.tief > 0.05 && N.tief < 0.2, 'the first one only sets it');
  for (let i = 0; i < 3; i++) N.schlag(0.88, 1);
  assert.ok(N.fertig && N.schlaege === 4, JSON.stringify(N));
  assert.equal(R.urteil('nageln', N).stufe, 3);
  const K = R.nagel();
  K.schlag(0.45, 0);
  K.schlag(0.95, 7.5);
  K.schlag(0.95, 7.5);
  assert.ok(K.krumm >= 28 && !K.fertig, 'bent: ' + K.krumm);
  assert.equal(R.urteil('nageln', K).reparatur.id, 'neu');
  K.zieh();
  assert.equal(K.tief + K.krumm, 0);
  const H = R.nagel();
  H.schlag(0.9, 16);
  assert.ok(H.delle > 0 && H.tief === 0, 'the wood was hit');
});

test('drilling and screwing: slanted stays slanted, the head draws the board up, too long tears the thread', () => {
  const B = R.bohrer();
  for (let i = 0; i < 400 && !B.fertig; i++) B.takt(1 / 60, 1, 0.5, 0);
  assert.ok(B.fertig && B.winkel() < 1);
  const S = R.bohrer();
  for (let i = 0; i < 400 && !S.fertig; i++) S.takt(1 / 60, 1, 8, 2);
  assert.equal(R.urteil('bohren', { winkel: S.winkel() }).stufe, 0);
  const a = R.schraube({ spalt: 3 });
  let t = 0;
  while (!a.sitzt() && t < 12) a.takt(1 / 60, 1, 0) && (t += 1 / 60);
  assert.ok(t > 1.5 && t < 6 && a.spalt <= 0.02, t + ' s');
  assert.equal(R.urteil('schrauben', a).stufe, 3);
  for (let i = 0; i < 240; i++) a.takt(1 / 60, 1, 0);
  assert.ok(a.ueber, 'the trigger was held too long');
  assert.equal(R.urteil('schrauben', a).reparatur.id, 'dick');
  const o = R.schraube({ gebohrt: false });
  for (let i = 0; i < 900 && !o.sitzt(); i++) o.takt(1 / 60, 1, 0);
  assert.ok(o.platzt > 0.5, 'without a hole the wood splits');
});

test('texts: friendly, short, without a dash, a sentence of craft for each kind of work', () => {
  const alle = Object.values(R.WISSEN).flat();
  assert.ok(alle.length >= 24 && new Set(alle).size === alle.length);
  for (const t of alle) {
    assert.ok(t.length < 150, t);
    assert.ok(!/[–—]|\b(Error|Level|Tool)\b/.test(t), t);
  }
  for (const art of ['anzeichnen', 'saegen', 'waage', 'bohren', 'schrauben', 'nageln'])
    for (let n = 0; n < 6; n++) assert.ok(R.wissen(art, n).length > 20);
});

test('every building offers work of one’s own in most of its steps, with measures that fit on two trestles', () => {
  let mit = 0,
    alle = 0;
  const arten = new Set();
  for (const { id: typ } of GBKAT.TYPEN) {
    let W = null;
    try {
      W = GBWERK.planVon(GBBAU.build(typ, {}));
    } catch (e) {
      continue;
    }
    if (!W || !W.schritte) continue;
    W.schritte.forEach((s, i) => {
      alle++;
      const L = R.aufgaben(W, i);
      if (L.length) mit++;
      for (const a of L) {
        arten.add(a.art);
        if (a.art !== 'anzeichnen' && a.art !== 'saegen') continue;
        assert.ok(a.b >= a.h && a.h >= 1.4 && a.b <= 32 && a.l >= 18, `${typ} ${i}: ${JSON.stringify(a)}`);
      }
    });
  }
  assert.ok(alle > 400, alle + ' steps');
  assert.ok(mit / alle > 0.6, `${mit} of ${alle} steps`);
  for (const a of ['anzeichnen', 'saegen', 'waage', 'schrauben']) assert.ok(arten.has(a), a);
});

// ---------------- the workplace, played by a script ----------------
function platz(o = {}) {
  const T = [],
    U = {
      scene: new THREE.Scene(),
      mat: q => new THREE.MeshStandardMaterial(q),
      figur: () => null,
      boden: () => 0,
      dirty() {},
      ton: n => T.push(n),
      lauf: () => ({ vol() {}, tempo() {}, aus: () => T.push('aus') }),
      seite: () => 16 / 9,
    },
    K = GGSKERN.bank(U, { ort: { x: 3, y: -2, z: 0.4, az: 130 }, b: 0.08, h: 0.06, l: 0.874, seed: 5, ...o }),
    zeig = p => {
      const q = K.P.bild(p);
      K.zeiger(q[0], q[1]);
    };
  return {
    K,
    T,
    U,
    zeig,
    lauf(t, p) {
      for (let i = 0; i < t * 60; i++) {
        if (p) zeig(typeof p === 'function' ? p() : p);
        K.takt(1 / 60);
      }
    },
    klick() {
      K.taste(true);
      K.takt(1 / 60);
      K.taste(false);
    },
    bis(ph, s = 12) {
      for (let i = 0; i < s * 60 && K.S.ph !== ph && !K.fertig; i++) K.takt(1 / 60);
      return K.S.ph === ph;
    },
  };
}

test('the workplace: rule, tick, square, line – the pointer is the pencil', () => {
  for (const [l, fehler] of [
    [0.874, 0],
    [0.42, 0.003],
    [3.12, -0.002],
  ]) {
    const P = platz({ l }),
      { K } = P,
      top = K.top;
    K.beginne('anzeichnen');
    if (l > 2) assert.equal(K.S.ph, 'haken', 'a tape for a long one');
    else {
      assert.equal(K.S.ph, 'null');
      assert.ok(Math.abs(K.S.null) > 0.005, 'the rule does not lie right by itself');
      P.lauf(1.2, [-l, 0.03, top]);
      nah(K.S.null, 0, 0.0009, 'the zero at the edge');
    }
    P.klick();
    assert.ok(P.bis('strich'));
    P.lauf(1.2, [fehler, 0.03, top + 0.003]);
    P.klick();
    assert.ok(P.bis('winkel'));
    P.lauf(1.2, [fehler, 0.03, top + 0.002]);
    P.klick();
    P.bis('nie', 8);
    assert.ok(K.fertig, 'marked');
    nah(K.fertig.e.ab, fehler * 1000, 1, 'where the line is');
    nah(K.hilfe.zahl ? 1 : 0, 1, 0);
    K.ende();
    assert.equal(P.U.scene.children.length, 0, 'nothing stays behind');
  }
});

test('the workplace: a calm saw goes through on the line and the offcut falls; the button alone will do as well', () => {
  for (const wie of ['maus', 'taste']) {
    const P = platz(),
      { K } = P,
      S = K.S;
    K.beginne('saegen');
    P.lauf(1.2, [0.0011, 0.03, K.top]);
    nah(S.xs, 0, 0.0004, 'the thumb leads the blade');
    P.klick();
    assert.equal(S.ph, 'saegen');
    const v0 = K.P.zeig[1],
      u0 = K.P.zeig[0];
    let t = 0;
    while (S.ph === 'saegen' && t < 60) {
      t += 1 / 60;
      if (wie === 'maus') K.zeiger(u0, v0 + 0.24 * (1 - Math.cos((t / 1.2) * 2 * Math.PI)));
      else K.taste(t % 1.1 < 0.55);
      K.takt(1 / 60);
    }
    assert.equal(S.ph, 'faellt', `${wie}: after ${t.toFixed(0)} s only ${S.K.S.d.toFixed(2)}`);
    assert.ok(t < 40, wie + ': ' + t.toFixed(1) + ' s');
    P.bis('nie', 5);
    assert.ok(K.fertig && S.fall.lag, 'it lies on the ground');
    assert.ok(R.urteil('saegen', K.fertig.e).stufe >= 2, wie + ': ' + JSON.stringify(K.fertig.e));
    assert.ok(P.T.includes('abschnitt') && P.T.includes('aus'));
    K.ende();
  }
});

test('the picture of the wood can be painted in slices and is the same', () => {
  const H = GGSBILD.holz({ b: 0.05, h: 0.03, seed: 9 });
  let n = 0;
  while (!GGSBILD.bild(H, 0) && n < 4000) n++;
  assert.ok(n > 10, 'in slices: ' + n);
  const T = GGSBILD.bild(H);
  assert.equal(T.d.length, T.w * T.hoch * 4);
  assert.ok(T.sb > 40 && T.nb > 20);
});
