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
  { GGSBAU } = await import(GG + 'gg_selbst_bau.js'),
  { GGSCHREIN: Q } = await import(GG + 'gg_schau_rein.js'),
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

// ---------------- at the building itself: a stage that only writes down where its parts are put ----------------
function buehne(typ) {
  const W = GBWERK.planVon(GBBAU.build(typ, {})),
    P = Q.plane(W, { da: [0, 1, 2, 3] }),
    LAGE = new Map();
  return {
    P,
    W,
    LAGE,
    N: W.schritte.length,
    i: 0,
    gz: 0,
    D: null,
    G: new THREE.Group(),
    S: { teile: new Map() },
    bau() {},
    loecher() {},
    Z: { setze: (id, m, q, s, da) => LAGE.set(id, { m: m.slice(), q: q.slice(), da }), schicke() {} },
    zuOrt: (x, y) => [x, y],
    vonOrt: (x, y) => [x, y],
    azOrt: a => a,
    fuss: (x, y, z) => z,
  };
}
// (V24: without the devices of natur-versorgung – a tank, a stove, a post brings its own words along, few of its steps have a level piece)
const HAEUSER = GBKAT.TYPEN.filter(t => !t.vs).map(t => t.id);
const LAUBE = buehne('laube'),
  schritt = titel => LAUBE.W.schritte.findIndex(s => s.titel.includes(titel));
function amBau(titel, art, B = LAUBE) {
  const T = [];
  B.i = B === LAUBE ? schritt(titel) : B.W.schritte.findIndex(s => s.titel === titel);
  B.LAGE.clear();
  assert.ok(B.i >= 0, titel);
  const a = art === 'einpassen' ? { art, teil: null, g: null } : R.aufgaben(B.W, B.i).find(q => q.art === art),
    U = {
      scene: new THREE.Scene(),
      mat: q => new THREE.MeshStandardMaterial(q),
      figur: () => null,
      dirty() {},
      ton: n => T.push(n),
      lauf: () => ({ vol() {}, tempo() {}, aus: () => T.push('aus') }),
      seite: () => 16 / 9,
    };
  assert.ok(a, titel + ': ' + art);
  const K = GGSBAU.stelle(U, B, a);
  K.beginne(art);
  return {
    K,
    B,
    T,
    U,
    a,
    zeig(p) {
      const q = K.P.bild(p);
      K.zeiger(q[0], q[1]);
    },
    lauf(t, f) {
      for (let i = 0; i < t * 60 && !K.fertig; i++) {
        if (f) f();
        K.takt(1 / 60);
      }
    },
    klick() {
      K.taste(true);
      K.takt(1 / 60);
      K.taste(false);
    },
    // a patient hand: it looks at the bubble only
    libelle(t = 9) {
      let da = 0;
      for (let i = 0; i < t * 60 && da < 40; i++) {
        const x = K.S.blase.x,
          d = Math.max(-0.006, Math.min(0.006, x * 0.0006));
        da = Math.abs(x) < 0.4 ? da + 1 : 0;
        if (K.S.steht) K.zeiger(K.P.zeig[0] + d, 0);
        else K.zeiger(0, K.P.zeig[1] - d);
        K.takt(1 / 60);
      }
      return da >= 40;
    },
  };
}
// how far a part leans (mm per metre) as it was put last: its long axis turned by its quaternion
function neigung(B, id, achse) {
  const { q } = B.LAGE.get(id),
    v = Q.dreheQ(q, B.P.M.get(id).a[0], [0, 0, 0]);
  return achse === 'steht' ? Math.hypot(v[0], v[1]) * 1000 : Math.abs(v[2]) * 1000;
}

test('the level finds a real part in nearly every step that asks for it; what fits nothing is not offered', () => {
  const Z = {},
    RUND = {}; // (the round houses of natur-haeuser: hoops, felt, shingles, clay – few of their steps have a level piece, all of them some)
  let n = 0;
  for (const typ of HAEUSER) {
    const rund = !!GBKAT.typ(typ).ganz;
    let B = null;
    try {
      B = buehne(typ);
    } catch (e) {
      continue;
    }
    B.W.schritte.forEach((s, i) => {
      const a = R.aufgaben(B.W, i).find(q => q.art === 'waage');
      if (!a) return;
      const y = GGSBAU.wofuer(B, i, a.g.an, Q.feld(B.P, Math.min(i + 1, B.N)));
      if (rund) {
        RUND[typ] = (RUND[typ] || 0) + (y.art === 'latte' ? 0 : 1);
      } else {
        n++;
        Z[y.art] = (Z[y.art] || 0) + 1;
      }
      assert.equal(GGSKERN.kann('waage', B, i, a), y.art !== 'latte');
      if (y.art === 'latte') return;
      assert.ok(y.m && y.gruppe.includes(y.id), `${typ} ${s.titel}`);
      assert.equal(Q.zustand(B.P, y.id, i + 1), 'steht', `${typ} ${s.titel}: ${y.id}`);
      if (y.art === 'liegt') assert.ok(Math.abs(y.m.box[5] - a.g.an[2]) < 0.13, `${typ} ${s.titel}: ${y.id}`);
      if (y.art === 'wand') assert.ok(y.m.l[0] > 1.2 && y.gruppe.length > 2, `${typ} ${s.titel}`);
    });
  }
  assert.ok(n > 200, n + ' steps');
  assert.ok((Z.latte || 0) / n < 0.15, JSON.stringify(Z));
  for (const k of ['liegt', 'steht', 'wand', 'stein']) assert.ok(Z[k] > 5, k + ': ' + JSON.stringify(Z));
  assert.ok(Object.keys(RUND).length >= 6 && Object.values(RUND).every(m => m >= 2), JSON.stringify(RUND));
});

test('the hands lie on the wood and not in it, whatever stands beside the post; a wall is held at its free end', () => {
  const Z = GGSGRIFFE.Z,
    L = [];
  let n = 0;
  for (const typ of (process.env.ALLE ? HAEUSER : ['laube', 'pavillon', 'gewaechshaus', 'carport']).filter(t =>
    HAEUSER.includes(t)
  )) {
    let B = null;
    try {
      B = typ === 'laube' ? LAUBE : buehne(typ);
    } catch (e) {
      continue;
    }
    B.W.schritte.forEach((s, i) => {
      const a = R.aufgaben(B.W, i).find(q => q.art === 'waage'),
        y = a && GGSBAU.wofuer(B, i, a.g.an, Q.feld(B.P, Math.min(i + 1, B.N)));
      if (!y || !/^(wand|steht)$/.test(y.art) || B.W.schritte.findIndex(q => q.titel === s.titel) !== i) return;
      const { K, lauf } = amBau(s.titel, 'waage', B),
        P = K.P;
      lauf(1);
      K.S.lehne.fill(0);
      lauf(0.1);
      n++;
      for (const w of ['links', 'rechts'])
        for (const t of [-0.04, 0, 0.04, 0.09]) {
          const H = Z[w],
            l = Math.hypot(...H.f),
            p = H.p.map((x, k) => x + (H.f[k] / l) * t),
            z = P.bau[2] + p[2];
          for (const [id, e] of B.P.M)
            if (
              !y.hilft.includes(id) && // (the plan's own supports come when it stands)
              GGSBAU.belegt(
                { P: { ...B.P, M: new Map([[id, e]]) } },
                i,
                P.bau[0] + P.re[0] * p[0] + P.vor[0] * p[1],
                P.bau[1] + P.re[1] * p[0] + P.vor[1] * p[1],
                z,
                z,
                () => false
              )
            )
              L.push(`${typ} ${s.titel}: ${w} ${t} in ${id}`);
        }
      K.ende();
    });
  }
  assert.ok(n >= 12, n + ' posts and walls');
  assert.deepEqual(L, []);
});

test('a bearer is brought level with a wedge: the wood itself turns, the bubble says when', () => {
  const P = amBau('Lagerh', 'waage'),
    { K, B } = P,
    S = K.S;
  assert.equal(S.ziel, 'liegt');
  assert.ok(S.mitKeil, 'there is room for a wedge under it');
  P.lauf(1.5);
  assert.equal(S.ph, 'stellen');
  const n0 = Math.abs(S.n);
  assert.ok(n0 > 2, 'it does not lie right by itself: ' + n0);
  nah(neigung(B, S.id), n0, 0.05, 'the beam leans as much as the level says');
  assert.ok(P.libelle(), 'the bubble stands: ' + S.blase.x);
  assert.ok(Math.abs(S.n) < 0.5, 'level: ' + S.n);
  P.klick();
  P.lauf(4);
  assert.ok(K.fertig && R.urteil('waage', K.fertig.e).stufe >= 2, JSON.stringify(K.fertig));
  // one who does not look at the bubble
  K.beginne('waage');
  P.lauf(1.6);
  P.klick();
  P.lauf(4);
  const U2 = R.urteil('waage', K.fertig.e);
  assert.ok(U2.stufe < 2 && U2.reparatur, JSON.stringify([K.fertig, U2]));
  K.ende();
  assert.equal(P.U.scene.children.length, 0);
});

test('a post stands upright in two directions, each held by its brace', () => {
  const P = amBau('Giebelpfosten', 'waage'),
    { K, B } = P,
    S = K.S;
  assert.equal(S.ziel, 'steht');
  P.lauf(1.5);
  nah(neigung(B, S.id, 'steht'), Math.hypot(...S.lehne), 0.1, 'both leans together');
  const blick = K.P.blickAz;
  assert.ok(P.libelle(), 'the first side: ' + S.blase.x);
  P.klick();
  P.lauf(3.5);
  assert.equal(S.seite, 1, 'one goes round the corner');
  nah(Math.abs(((K.P.blickAz - blick + 540) % 360) - 180), 90, 0.5, 'a quarter turn');
  assert.ok(P.libelle(), 'the second side: ' + S.blase.x);
  P.klick();
  P.lauf(5);
  assert.ok(K.fertig, S.ph);
  assert.ok(Math.abs(K.fertig.e.n) < 0.6 && neigung(B, S.id, 'steht') < 0.9, JSON.stringify(K.fertig));
  K.ende();
  assert.equal(P.U.scene.children.length, 0);
});

test('a wall just raised moves as a whole, seen along it, and its own supports come when it stands', () => {
  const P = amBau('Rückwand aufrichten', 'waage'),
    { K, B } = P,
    S = K.S;
  assert.equal(S.ziel, 'wand');
  P.lauf(1.5);
  const bewegt = [...B.LAGE].filter(([, e]) => e.da && Math.abs(e.q[3]) < 1 - 1e-9).length;
  assert.ok(bewegt >= 5, bewegt + ' parts lean together');
  const stuetzen = B.W.schritte[B.i].setzt.filter(q => /^stuetze/.test(q));
  assert.ok(stuetzen.length && stuetzen.every(q => B.LAGE.get(q).da === false), 'not there yet');
  assert.ok(P.libelle());
  P.klick();
  P.lauf(1);
  assert.ok(
    stuetzen.some(q => B.LAGE.get(q).da),
    'a support holds it'
  );
  P.lauf(4);
  assert.ok(K.fertig && R.urteil('waage', K.fertig.e).stufe >= 2);
  K.ende();
});

test('drill, screw, nail at the building: the button works, the board is drawn up, the nail goes in', () => {
  for (const titel of ['Lagerh', 'Rückwand verschalen']) {
    const P = amBau(titel, 'bohren'),
      { K } = P,
      S = K.S;
    P.lauf(1.4, () => P.zeig([0, 0, 0]));
    assert.ok(Math.hypot(S.lx, S.lv) < 0.001, titel + ': on the cross');
    K.taste(true);
    P.lauf(6);
    K.taste(false);
    P.lauf(2);
    assert.ok(K.fertig && K.fertig.e.winkel < 9, titel + ' ' + JSON.stringify(K.fertig));
    assert.ok(P.T.includes('aus'), 'the motor stops');
    K.ende();
  }
  const V = amBau('Rückwand verschalen', 'schrauben'),
    C = V.K.S.schraube;
  assert.equal(V.K.S.oben, false, 'a board on a wall is screwed from the front');
  V.lauf(0.3);
  const m0 = V.B.P.M.get(V.K.S.id).c,
    ab = () => Math.hypot(...V.B.LAGE.get(V.K.S.id).m.map((x, k) => x - m0[k])) * 1000;
  nah(ab(), 2.6, 0.05, 'the board stands off');
  V.K.taste(true);
  for (let i = 0; i < 900 && !(C().sitzt() && C().senk > 0.7); i++) V.K.takt(1 / 60);
  V.K.taste(false);
  nah(ab(), 0, 0.05, 'the head has drawn it up');
  V.lauf(3);
  assert.ok(R.urteil('schrauben', V.K.fertig.e).stufe >= 2, JSON.stringify(V.K.fertig));
  V.K.ende();
  const N = amBau('Schnurger', 'nageln'),
    S = N.K.S,
    kopf = () => N.zeig(S.oben ? [0, 0, S.kopfHoch()] : [0, -S.kopfHoch(), 0]);
  N.lauf(1.4, kopf);
  for (const t of [0.08, 0.8, 0.8, 0.8, 0.8]) {
    N.K.taste(true);
    N.lauf(t, kopf);
    N.K.taste(false);
    N.lauf(0.5, kopf);
  }
  N.lauf(2);
  assert.ok(N.K.fertig && N.K.fertig.e.krumm < 5 && N.K.fertig.e.schlaege <= 5, JSON.stringify(N.K.fertig));
  assert.ok(N.T.filter(t => t === 'nagel').length >= 3);
  N.K.ende();
  assert.equal(N.U.scene.children.length, 0);
});

test('a long timber for two: one lowers one’s end onto the pencil marks, the other one says how far', () => {
  let n = 0;
  // (every other building: the grid of each step takes its time)
  for (const typ of HAEUSER.filter((x, k) => k % 2 === 0)) {
    let B = null;
    try {
      B = buehne(typ);
    } catch (e) {
      continue;
    }
    B.W.schritte.forEach((s, i) => {
      const e = GGSBAU.balken(B, i, Q.feld(B.P, Math.min(i + 1, B.N)));
      if (!e) return;
      n++;
      const t = B.P.M.get(e.auf);
      assert.ok(s.setzt.includes(e.id) && e.m.l[0] >= 1.7, `${typ} ${s.titel}`);
      assert.ok(
        !/liegend/.test(s.titel) && !Q.lage(B.P, e.id, i + 1),
        `${typ} ${s.titel}: a wall that still lies is not lifted into the air`
      );
      assert.ok(Math.abs(t.box[5] - e.m.box[4]) < 0.02 && e.um < 0.7, `${typ} ${s.titel}: it rests on ${e.auf}`);
    });
  }
  assert.ok(n > 12, n + ' steps with a beam for two'); // (without the walls that are put together lying)
  const P = amBau('Lagerh', 'einpassen'),
    { K, B } = P,
    S = K.S,
    X = S.last,
    c = B.P.M.get(S.id).c;
  P.lauf(2.6);
  assert.equal(S.ph, 'richten');
  assert.ok(Math.hypot(X.x, X.y) > 0.04, 'it does not come down on its place by itself');
  assert.ok(B.LAGE.get(S.id).m[2] > c[2] + 0.05, 'it hovers');
  // the hand goes on until the edges are on the lines, as the other one says
  P.lauf(1);
  assert.match(S.hinweis, /^Noch .*(nach links|nach rechts|zu dir|von dir weg)\.$/, S.hinweis);
  for (let i = 0; i < 900 && (Math.abs(X.x) > 0.0008 || Math.abs(X.y) > 0.0008); i++) {
    const m = K.P.bild([0, 0, 0.07])[2] * Math.tan((K.P.K.fov * Math.PI) / 360); // metres in half a picture
    K.zeiger(K.P.zeig[0] - (X.x * 0.03) / (m * 1.78), K.P.zeig[1] - (X.y * 0.03) / (m * 1.25));
    K.takt(1 / 60);
  }
  P.lauf(0.1);
  assert.match(S.hinweis, /Passt/, `${S.hinweis} ${X.x} ${X.y}`);
  P.klick();
  P.lauf(4);
  assert.ok(P.T.includes('balken'), 'it is heard');
  assert.ok(K.fertig && R.urteil('einpassen', K.fertig.e).stufe === 3, JSON.stringify(K.fertig));
  assert.ok(
    B.LAGE.get(S.id).m.every((x, k) => Math.abs(x - c[k]) < 0.003),
    'it lies where the plan has it'
  );
  // let down at once: beside the marks, and it can be lifted again
  K.beginne('einpassen');
  P.lauf(3);
  P.klick();
  P.lauf(4);
  const u = R.urteil('einpassen', K.fertig.e);
  assert.ok(u.stufe <= 1 && u.reparatur, JSON.stringify([K.fertig, u]));
  K.ende();
  assert.equal(P.U.scene.children.length, 0);
});
