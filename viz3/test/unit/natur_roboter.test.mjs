// v25-roboter: the garden's helpers – how the mower finds its way (pflege/rob_plan.js), their bodies (pflege/rob_form.js, rob_maeher.js), their picture
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
globalThis.window = globalThis.window || globalThis;
const { ROBPLAN: P } = await import('../../src/pflege/rob_plan.js');
const { ROBFORM } = await import('../../src/pflege/rob_form.js');
const { ROBMAL } = await import('../../src/pflege/rob_bild_rein.js');
const { ROBMAEHER } = await import('../../src/pflege/rob_maeher.js');
const { ROBBEET } = await import('../../src/pflege/rob_beet.js');
const { ROBWASSER } = await import('../../src/pflege/rob_wasser.js');
const { ROBERNTE } = await import('../../src/pflege/rob_ernte.js');
const { ROBGLAS } = await import('../../src/pflege/rob_glas.js');
const { ROBHUEHNER } = await import('../../src/pflege/rob_huehner.js');
const { ROBARM } = await import('../../src/pflege/rob_arm.js');
const { ROBKARRE } = await import('../../src/pflege/rob_karre.js');
const { PFGERAET } = await import('../../src/pflege/pf_geraete.js');
const { VSWFORM } = await import('../../src/vs/vs_wasser_form.js');
const { GBBAU } = await import('../../src/gbau/gb_bau.js');
const { GBKAT } = await import('../../src/gbau/gb_katalog.js');
const { VSPROD } = await import('../../src/vs/vs_produkte.js');
const { PFPLAN } = await import('../../src/pflege/pf_plan.js');
const zufall = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const nah = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t || ''} ${a} statt ${b}`);

// a garden of 28 × 38 m with a bed, two trees and a path across
function garten() {
  const R = P.raster(-5, -5, 160, 200, 0.25);
  P.aussen(R, [[0, 0], [28, 2], [30, 40], [-1, 38]], 0.4); // prettier-ignore
  P.sperre(R, [[8, 10], [14, 10], [14, 15], [8, 15]], 0.28); // prettier-ignore
  P.kreis(R, 20, 22, 0.8);
  P.kreis(R, 5, 25, 0.8);
  P.sperre(R, [[-1, 18], [30, 20], [30, 21], [-1, 19]], 0, 2); // prettier-ignore
  return R;
}
const dock = { x: 3, y: 3, az: 45 };
const plan = (R, art, m2) => {
  const Z = P.neu(dock),
    tor = P.tor(Z),
    G = P.fertig(P.gebiet(R, tor, m2));
  Z.P = P.fertig(P.tagwerk({ R, G, tor, art, w: P.laengs(R, G), az: Z.az0, zufall: zufall(7) }));
  return { Z, G, tor };
};

test('sein Rasen: nicht mehr, als er schafft, nichts Gesperrtes, zusammenhängend über den Weg hinweg', () => {
  const R = garten(),
    { G } = plan(R, 'frei', 500);
  assert.ok(G.m2 <= 500 && G.m2 > 495, String(G.m2));
  for (const k of G.z) assert.equal(R.s[k], 0);
  assert.ok(
    G.z.some(k => P.ort(R, k)[1] > 23),
    'jenseits des Weges'
  );
  const H = P.fertig(P.gebiet(R, P.tor(P.neu(dock)), 250));
  assert.ok(H.m2 <= 250 && H.m2 > 245);
});

test('in Bahnen: jede Stelle einmal, wenig Leerfahrt, Streifen aus drei Bahnen hin und drei zurück', () => {
  const R = garten(),
    { Z, G } = plan(R, 'frei', 500),
    F = Z.P.F;
  let maeht = 0,
    leer = 0;
  const je = new Map();
  for (const b of F.B) {
    if (!b.l.mow) {
      leer += b.s;
      continue;
    }
    maeht += b.s;
    const k = b.l.mow.b,
      w = Math.round((b.w + b.d + 360) % 360);
    if (!je.has(k)) je.set(k, new Set());
    je.get(k).add(w);
  }
  assert.ok(maeht > 1700 && maeht < 2300, 'mäht ' + maeht);
  assert.ok(leer < 0.16 * maeht, 'leer ' + leer);
  // one direction a lane, the same for the three of a stripe, the other one in the next
  for (const [k, S] of je) {
    assert.equal(S.size, 1, 'Bahn ' + k);
    const s = Math.floor(k / P.STREIF);
    for (const [q, U] of je) {
      const g = Math.abs((((([...S][0] - [...U][0] + 540) % 360) + 360) % 360) - 180);
      if (Math.floor(q / P.STREIF) === s) assert.ok(g < 2);
      else if (Math.abs(Math.floor(q / P.STREIF) - s) === 1) assert.ok(g > 178);
    }
  }
  // every cell has its second, in the order in which it is reached
  for (const k of G.z) assert.ok(Z.P.wann[k] >= 0 && Z.P.wann[k] <= F.T + 1e-3);
  for (let i = 1; i < Z.P.reihe.length; i++) assert.ok(Z.P.wann[Z.P.reihe[i - 1]] <= Z.P.wann[Z.P.reihe[i]]);
});

test('ein Tag: rückwärts hinaus, mähen, heim bei Regen, weiter, am Ende in der Station; nie auf Gesperrtem, nie ein Sprung', () => {
  for (const [art, m2] of [
    ['frei', 260],
    ['draht', 250],
  ]) {
    const R = garten(),
      { Z, G, tor } = plan(R, art, m2),
      X = { an: true, R, G };
    let war = 0,
      heim = 0,
      vor = [Z.x, Z.y, Z.az];
    for (let i = 0; i < 60000; i++) {
      const s = i * 0.1;
      X.an = !(s > 300 && s < 700);
      P.schritt(Z, 0.1, X);
      nah(Math.hypot(Z.x - vor[0], Z.y - vor[1]), 0, 0.04, 'Sprung ' + Z.tut);
      assert.ok(Math.abs(P.dreh(vor[2], Z.az)) < 13, 'Drehung ' + Z.tut);
      vor = [Z.x, Z.y, Z.az];
      if (Z.tut === 'maehen') {
        war++;
        assert.ok(P.frei(R, Z.x, Z.y), `${Z.x}, ${Z.y}`);
      }
      if (s > 650 && s < 700) {
        heim++;
        assert.equal(Z.tut, 'laden');
      }
      if (Z.t >= Z.P.F.T && Z.tut === 'laden') break;
    }
    assert.ok(war > 3000 && heim > 400);
    assert.equal(Z.tut, 'laden');
    nah(Z.x, dock.x, 1e-6);
    nah(Z.y, dock.y, 1e-6);
    nah(Math.abs(P.dreh(Z.az, dock.az)), 180, 0.01, 'mit der Nase zum Turm');
    assert.ok(Math.hypot(tor[0] - dock.x, tor[1] - dock.y) > 1);
  }
});

test('es hält an, solange jemand im Weg steht; versetzt steht es, wo die Uhr es will', () => {
  const R = garten(),
    { Z, G } = plan(R, 'frei', 300),
    X = { an: true, R, G };
  for (let i = 0; i < 600; i++) P.schritt(Z, 0.1, X);
  assert.equal(Z.tut, 'maehen');
  const p = [Z.x, Z.y, Z.t];
  X.halt = true;
  for (let i = 0; i < 50; i++) P.schritt(Z, 0.1, X);
  assert.deepEqual([Z.x, Z.y, Z.t], p);
  nah(Z.wartet, 5, 1e-6);
  X.halt = false;
  P.schritt(Z, 0.1, X);
  assert.equal(Z.wartet, 0);
  P.versetzen(Z, 1000);
  const q = Z.P.F.wo(1000);
  nah(Z.x, q.x, 1e-9);
  P.versetzen(Z, null);
  assert.equal(Z.tut, 'laden');
  nah(Z.x, dock.x, 1e-9);
});

test('die Räder rollen, wie der Boden unter ihnen wegläuft', () => {
  const R = garten(),
    { Z, G } = plan(R, 'frei', 300);
  let l0 = Z.links,
    r0 = Z.rechts;
  // straight on both turn the same way
  const lang = Z.P.F.B.find(b => b.s > 6);
  P.versetzen(Z, lang.t + lang.dt + 5);
  [l0, r0] = [Z.links, Z.rechts];
  for (let i = 0; i < 5; i++) P.schritt(Z, 0.1, { an: true, R, G });
  nah(Z.links - l0, Z.rechts - r0, 1e-6);
  assert.ok(Z.links - l0 > 0.05);
});

// ---------------- bodies ----------------
const Pn = p => VSWFORM.netz(p);
const bauten = [
  ['vs-maeher', { produkt: 'draht', haus: 'gruen' }],
  ['vs-maeher', { produkt: 'frei', haus: 'ohne' }],
  ['pf-beetroboter', { w: 3.4, bett: 'hoch' }],
  ['pf-beetroboter', { w: 2.4, bett: 'flach' }],
  ['pf-ventile', { kreise: '6' }],
  ['pf-ventile', { kreise: '4' }],
  ['pf-fuehler', {}],
  ['pf-mikro', { w: 4, d: 2.4 }],
  ['pf-netz', { w: 3.6, d: 3.8 }],
  ['pf-huehner', {}],
  ['pf-erntearm', {}],
  ['pf-karre', {}],
  ['pf-trommel', {}],
  ['gewaechshaus', { klima: 'wachs' }],
];
for (const [typ, o] of bauten)
  test(`${typ} ${JSON.stringify(o)}: ganze Dreiecke, Normalen nach außen, Bilder in ihrem Feld`, () => {
    const B = GBBAU.build(typ, o);
    let n = 0,
      falsch = 0;
    for (const p of B.parts) {
      if (!p.vsw) continue;
      const N = Pn(p),
        tuch = (p.vsw.v || p.vsw).art === 'tuch'; // (both sides of the shading cloth are lit from above: light comes through it)
      assert.equal(N.pos.length % 9, 0);
      for (let i = 0; i < N.pos.length; i += 9) {
        const [a, b, c] = [0, 3, 6].map(k => [N.pos[i + k], N.pos[i + k + 1], N.pos[i + k + 2]]),
          u = b.map((v, k) => v - a[k]),
          v = c.map((v, k) => v - a[k]),
          g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
          m = [0, 1, 2].map(k => N.nor[i + k] + N.nor[i + 3 + k] + N.nor[i + 6 + k]);
        n++;
        if (!tuch && Math.hypot(...g) > 1e-10 && g[0] * m[0] + g[1] * m[1] + g[2] * m[2] < -1e-9) falsch++;
      }
      for (const q of N.pos) assert.ok(Number.isFinite(q));
      // its box is reckoned without triangles: they all lie in it, and it is not much larger
      const K = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
      for (let i = 0; i < N.pos.length; i += 3)
        [N.pos[i], -N.pos[i + 2], N.pos[i + 1]].forEach((q, k) => {
          K[2 * k] = Math.min(K[2 * k], q);
          K[2 * k + 1] = Math.max(K[2 * k + 1], q);
        });
      const halme = (p.vsw.v || p.vsw).art === 'schnipsel'; // (slivers lie as they fell)
      for (let k = 0; k < 6; k++) {
        const d = (k % 2 ? 1 : -1) * (p.a[k] - K[k]);
        assert.ok(
          d > (halme ? -0.05 : -0.012) && d < (halme ? 0.2 : 0.09),
          `${(p.vsw.v || p.vsw).art} ${k}: ${p.a[k]} statt ${K[k]}`
        );
      }
      if (p.m !== 'rob_netz') for (const q of N.uv) assert.ok(q >= 0 && q <= 1); // (a net's are metres)
    }
    assert.ok(n > 1200 && n < 40000, n + ' Dreiecke');
    assert.ok(falsch < n * 0.002, falsch + ' verkehrt herum von ' + n);
    const F = B.foot || {};
    assert.ok(B.facts, JSON.stringify(F));
  });

test('jedes Gerät im Regal „Pflege“: Preis für jede Zeile, Zeile in PFGERAET, Bauschritte, die alle Teile nennen, ein Platz im Regal', () => {
  const mein = GBKAT.TYPEN.filter(t => t.gruppe === 'Pflege');
  assert.ok(mein.length >= 5, mein.map(t => t.id).join());
  for (const t of mein) {
    const o = GBKAT.opts(t.id, {}),
      B = GBBAU.build(t.id, o),
      z = PFPLAN.team([{ id: 1, typ: t.id, o }])[0];
    assert.ok(z, t.id + ' fehlt in PFGERAET');
    assert.ok(z.R.preis[0] < z.R.preis[1] && z.R.grenze.length > 20 && z.R.stand, t.id);
    assert.ok(B.list.length > 0);
    let summe = 0;
    for (const l of B.list) {
      assert.ok(VSPROD.preis(l.bez) > 0, `${t.id}: kein Preis für „${l.bez}“`);
      summe += VSPROD.preis(l.bez) * l.m2;
    }
    assert.ok(
      summe > z.R.preis[0] * 0.55 && summe < z.R.preis[1] * 1.35,
      `${t.id}: Liste ${Math.round(summe)} €, Spanne ${z.R.preis}`
    );
    const S = typeof t.vs.schritte === 'function' ? t.vs.schritte(o, B) : t.vs.schritte,
      teile = new Set(S.flatMap(s => s.teile || [])),
      da = new Set(B.parts.map(p => p.bt).filter(Boolean));
    teile.delete('Empfänger'); // (only the mower without a wire has one)
    for (const n of teile) assert.ok(da.has(n), `${t.id}: Schritt nennt „${n}“, das gibt es nicht (${[...da]})`);
    for (const p of t.vs.phasen) assert.ok(p[2].length >= 60 && p[2].length <= 430, `${t.id} ${p[0]}: ${p[2].length}`);
  }
});

test('der Mäher ist so groß wie ein echter und steht mit der Nase am Turm', () => {
  const B = GBBAU.build('vs-maeher', { produkt: 'frei', haus: 'gruen' }),
    K = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
  for (const p of B.parts)
    if (p.m.startsWith('vsb:') && (p.vsw.v || p.vsw).art !== 'schnipsel')
      for (let k = 0; k < 6; k++) K[k] = k % 2 ? Math.max(K[k], p.a[k]) : Math.min(K[k], p.a[k]);
  nah(K[1] - K[0], 0.42, 0.04, 'breit');
  nah(K[3] - K[2], 0.63, 0.05, 'lang');
  nah(K[5] - K[4], 0.27, 0.03, 'hoch');
  nah(K[2], -0.235, 0.02, 'Nase am Turm');
  // under its roof there is room above it
  assert.ok(ROBMAEHER.HAUS.hint > K[5] + 0.05);
});

test('der Beetroboter: jede Runde holt ihr Werkzeug und bringt es zurück, bleibt über dem Beet, macht jede Pflanze und jedes Kraut einmal', () => {
  for (const o of [
    { w: 2.2, bett: 'flach' },
    { w: 3.4, bett: 'hoch' },
    { w: 6, bett: 'hoch' },
  ]) {
    const M = ROBBEET.masse(o),
      P = ROBBEET.pflanzen(M),
      U = ROBBEET.unkraut(M);
    assert.ok(P.length > 20 && U.length > 12, `${o.w}: ${P.length} Pflanzen, ${U.length} Kräuter`);
    for (const [was, werk, tut, n] of [
      ['messen', 'fuehler', 'misst', 6],
      ['giessen', 'brause', 'giesst', P.length],
      ['hacken', 'hacke', 'hackt', U.length],
      ['saeen', 'saat', 'sät', 7],
      ['bilder', '', 'fotografiert', 9],
    ]) {
      const F = ROBBEET.fahrplan(ROBBEET.programm(M, was, 2), M.start),
        war = new Set();
      let vor = null,
        zahl = 0;
      for (let t = 0; t <= F.T; t += 0.05) {
        const q = ROBBEET.wo(F, t);
        if (vor) {
          assert.ok(Math.hypot(q.x - vor.x, q.y - vor.y) < 0.03 && Math.abs(q.z - vor.z) < 0.012, was + ' springt');
          if (q.tut === tut && vor.tut !== tut) zahl++;
        }
        assert.ok(q.x > M.x0 && q.x < M.x1 && Math.abs(q.y) < M.gleis, was + ' neben dem Beet');
        // low only where it works: everywhere else it passes over the leaves
        if (q.z < M.h + 0.1 && q.tut) assert.ok(q.tut === tut || /greift|legt|Korn/.test(q.tut), q.tut);
        if (q.tut === tut) {
          assert.equal(q.werk, werk);
          war.add(q.i);
        }
        vor = q;
      }
      assert.ok(zahl >= n, `${was}: ${zahl} von ${n}`);
      if (was === 'giessen' || was === 'hacken') assert.equal(war.size, n);
      const e = ROBBEET.wo(F, F.T + 1);
      assert.equal(e.werk, '');
      nah(Math.hypot(e.x - M.start[0], e.y - M.start[1], e.z - M.start[2]), 0, 1e-6, 'zu Hause');
      assert.ok(F.T > 40 && F.T < 1500, `${was} dauert ${F.T}`);
    }
    // the chains keep their length and end where the portal is
    const { x: A } = ROBBEET.ketten(M),
      len = L => L.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - L[i][0], p[1] - L[i][1]), 0);
    for (const port of [M.fahr.x0, 0, M.fahr.x1]) {
      const L = ROBFORM.kettenlage({ ...A, port: port - M.vor - 0.02 });
      nah(len(L), (A.n - 1) * A.teil, 0.03, 'Kette');
      nah(L[L.length - 1][0], port - M.vor - 0.02, 0.05, 'am Portal');
    }
  }
});

test('das Erntenetz: von überall rollt ein Apfel um den Stamm herum in die Rinne und in die Kiste, nie durch das Netz', () => {
  for (const o of [
    { w: 2.6, d: 3 },
    { w: 3.6, d: 3.8 },
    { w: 5.4, d: 5.6 },
  ]) {
    const M = ROBERNTE.masse(o),
      h = ROBERNTE.hoehe(o);
    for (let k = 0; k < 40; k++) {
      const x = (2 * ROBFORM.wurf(k, 1) - 1) * (M.hw - 0.25),
        y = M.y0 + 0.2 + (M.y1 - M.y0 - 0.5) * ROBFORM.wurf(k, 2),
        L = ROBERNTE.rolle(o, x, y, 3, k),
        e = L[L.length - 1];
      assert.ok(e[0] > 1.5 && e[0] < 22, `${o.w}: ${e[0]} s`);
      nah(e[1], M.kiste.x, 0.1);
      assert.ok(e[2] > M.kiste.y - 0.2 && e[2] < M.kiste.y + 0.2 && e[3] < M.kiste.z + 0.25, 'in der Kiste');
      for (const p of L) if (p[2] < M.y1 - 0.1) assert.ok(p[3] > h(p[1], p[2]) + 0.02, 'über dem Netz');
    }
  }
});

test('das Glashaus: Dach erkannt, zwei Fenster zwischen den Sparren, der Zylinder reicht in jeder Größe', () => {
  for (const o of [{}, { w: 1.8, d: 1.8 }, { w: 4.5, d: 6 }]) {
    const B = GBBAU.build('gewaechshaus', GBKAT.opts('gewaechshaus', Object.assign({ klima: 'wachs' }, o))),
      D = ROBGLAS.dach(B.parts);
    assert.ok(D, JSON.stringify(o));
    const L = ROBGLAS.luken(D);
    assert.ok(L.length >= 1);
    for (const l of L) {
      assert.ok(l.y1 - l.y0 > 0.3 && l.t1 - l.t0 > 0.3);
      const d = Math.hypot(l.g[0] - l.f[0], l.g[2] - l.f[2]);
      assert.ok(d > 0.1 && d < 0.4, 'Zylinder ' + d);
    }
    assert.ok(ROBGLAS.tuchLang(D) > ROBGLAS.TUCH.zu);
  }
  assert.ok(
    !GBBAU.build('gewaechshaus', GBKAT.opts('gewaechshaus', { klima: 'hand' })).parts.some(p => p.m.startsWith('vsb:'))
  );
});

test('die Hühner: von jedem freien Platz führt ein Weg zu jedem anderen, um alles herum, was dort steht; Eier nach der Jahreszeit', () => {
  const H = ROBHUEHNER,
    P = [];
  for (let i = 0; P.length < 90; i++) {
    const p = [-2 + 4 * ROBFORM.wurf(i, 1), -1 + 2 * ROBFORM.wurf(i, 2)];
    if (H.platz(p)) P.push(p);
  }
  for (let i = 0; i + 1 < P.length; i++) {
    const w = H.weg(P[i], P[i + 1]);
    assert.ok(w && w.length < 9, `kein Weg von ${P[i]} nach ${P[i + 1]}`);
    let a = P[i];
    for (const b of w) {
      for (let k = 0; k <= 20; k++) {
        const q = [a[0] + ((b[0] - a[0]) * k) / 20, a[1] + ((b[1] - a[1]) * k) / 20];
        assert.ok(q[0] > H.RAND.x0 - 0.01 && q[0] < H.RAND.x1 + 0.01 && Math.abs(q[1]) <= 1.01);
        for (const [x, y, r] of H.HIND) assert.ok(Math.hypot(q[0] - x, q[1] - y) > r - 0.002);
      }
      a = b;
    }
    assert.deepEqual(a, P[i + 1]);
  }
  // feeder, drinker, the dry places under the house, the foot of the ramp: all of them can be reached
  for (const p of [...H.ORT.futter, ...H.ORT.trink, ...H.ORT.unten, H.ORT.fuss, H.ORT.sand])
    assert.ok(H.platz(p) && H.weg(P[3], p), String(p));
  const im = m => Array.from({ length: 200 }, (_, k) => H.eier(m, k)).reduce((a, b) => a + b, 0) / 200;
  assert.ok(im(5) > 3.2 && im(12) < 1.6 && im(12) > 0.4, `${im(5)} im Mai, ${im(12)} im Dezember`);
});
test('der Erntearm: erreicht jede Tomate, der Weg hat keinen Sprung, die Hand kommt nie in die Erde, die Frucht landet in der Kiste', () => {
  const A = ROBARM,
    M = A.masse();
  let von = A.HEIM;
  for (const f of A.fruechte()) {
    const L = A.runde(f, von),
      ende = L[L.length - 1][0];
    let h0 = null;
    assert.ok(ende > 6 && ende < 16, ende + ' s');
    for (let t = 0; t <= ende; t += 0.04) {
      const { q } = A.wo(L, t),
        G = A.gelenke(q);
      assert.ok(G, `Tomate ${f[4]} bei ${t.toFixed(2)} s nicht erreichbar`);
      nah(Math.hypot(...G.p2.map((v, k) => v - G.p1[k])), M.L1, 1e-9, 'Oberarm');
      nah(Math.hypot(...G.p3.map((v, k) => v - G.p2[k])), M.L2, 1e-9, 'Unterarm');
      assert.ok(G.hand[2] > 0.5 && G.p2[2] > M.zs - 0.05);
      if (h0) assert.ok(Math.hypot(...G.hand.map((v, k) => v - h0[k])) < 0.06, 'kein Sprung');
      h0 = G.hand;
    }
    // where it grips, and where it lets go
    const g = L.find(e => e[2] === 'greift')[1],
      l = L.find(e => e[2] === 'legt')[1];
    A.gelenke(g).hand.forEach((v, k) => nah(v, f[k], 1e-6, 'Griff'));
    const K = A.gelenke(l).hand;
    nah(K[0], l.x + M.korb, 0.02, 'über der Kiste');
    assert.ok(K[2] > M.zr + 0.15 && K[2] < M.zr + 0.32);
    von = L[L.length - 1][1];
  }
});
test('die Schubkarre: fährt den gegangenen Weg nach, hält Abstand, fährt nie über ihn hinaus, wartet nach einem Sprung', () => {
  const Z = ROBKARRE.neu(0, -1.5, 0),
    W = [];
  // straight on, round a corner, back again
  const weg = t => (t < 8 ? [0, t] : t < 14 ? [t - 8, 8] : t < 20 ? [6, 8 - (t - 14)] : [6, 2]);
  let naechst = 9,
    neben = 0,
    p0 = [Z.x, Z.y];
  for (let t = 0; t < 27; t += 0.05) {
    const p = weg(t);
    W.push(p);
    ROBKARRE.merke(Z, p[0], p[1]);
    ROBKARRE.folge(Z, p[0], p[1], 0.05);
    naechst = Math.min(naechst, Math.hypot(Z.x - p[0], Z.y - p[1]));
    assert.ok(Math.hypot(Z.x - p0[0], Z.y - p0[1]) < 0.15, 'kein Sprung');
    p0 = [Z.x, Z.y];
    if (t > 2) neben = Math.max(neben, Math.min(...W.map(w => Math.hypot(w[0] - Z.x, w[1] - Z.y))));
  }
  assert.ok(naechst > 0.95, 'kommt ihm bis ' + naechst.toFixed(2) + ' m nah');
  assert.ok(neben < 0.55, 'weicht ' + neben.toFixed(2) + ' m vom Weg ab');
  nah(Math.hypot(Z.x - 6, Z.y - 2), 1.55, 0.35, 'am Ende dahinter');
  nah(Z.v, 0, 0.02, 'steht');
  // he is somewhere else at once: it stays, and comes when it is fetched
  ROBKARRE.merke(Z, 30, 30);
  assert.ok(Z.wartet && !Z.spur.length);
  ROBKARRE.merke(Z, Z.x + 1, Z.y);
  assert.ok(!Z.wartet);
});
test('das Glashaus aus einem alten Plan bleibt, wie es war; „von selbst“ ist eine Wahl', () => {
  assert.equal(GBKAT.opts('gewaechshaus', {}).klima, 'hand');
  assert.ok(!GBBAU.build('gewaechshaus', {}).parts.some(p => p.m.startsWith('vsb:')));
  assert.ok(PFGERAET.glashausluft.wenn(GBKAT.opts('gewaechshaus', PFGERAET.glashausluft.o)));
  // … and then a drip pipe passes every tomato, with a step of its own in the booklet
  for (const o of [{}, { w: 2, d: 2.6 }, { w: 3.2, d: 4.4 }]) {
    const B = GBBAU.build('gewaechshaus', GBKAT.opts('gewaechshaus', Object.assign({ klima: 'wachs' }, o))),
      N = B.parts.filter(p => p.bt === 'Tropfrohr').map(p => p.a),
      T = B.parts.filter(p => p.t === 'pflanze' && p.art === 'tomate');
    assert.ok(T.length > 3);
    for (const q of T)
      assert.ok(N.some(a => q.c[0] > a[0] - 0.12 && q.c[0] < a[1] + 0.12 && q.c[1] > a[2] - 0.05 && q.c[1] < a[3] + 0.05 && a[3] - a[2] < 0.3), `${q.c}`); // prettier-ignore
  }
});
test('das Bild wird in Scheiben gemalt, kein Feld bleibt leer', () => {
  const M = ROBMAL.maler();
  let n = 0;
  while (!M.schritt(4)) n++;
  assert.ok(M.fertig && n > 5);
  for (const [k, [x, y, w, h]] of Object.entries(ROBFORM.FELD)) {
    const c = (((y + h / 2) | 0) * ROBFORM.N + ((x + w / 2) | 0)) * 4;
    assert.ok(M.farbe[c] + M.farbe[c + 1] + M.farbe[c + 2] < 760, k);
    assert.ok(ROBMAL.MALEN[k], k);
  }
});
test('der feine Regen der Kreisregner: fällt im Bogen bis auf die Erde, bleibt im Kreis, nichts unter dem Boden, wenige Dreiecke', () => {
  const B = GBBAU.build('pf-mikro', { w: 3.2, d: 1.2 }),
    { koepfe, r } = B.extra.vs.dreh;
  assert.ok(koepfe.length >= 3);
  for (const k of [0, 1, 2]) {
    const { pos, uv } = ROBWASSER.regen(koepfe, r, k);
    assert.equal(pos.length / 3, uv.length / 2);
    assert.ok(pos.every(Number.isFinite) && uv.every(u => u >= 0 && u <= 1));
    assert.ok(pos.length / 9 / koepfe.length < 1300, `${pos.length / 9} Dreiecke`);
    let tief = 9,
      weit = 0;
    for (let i = 0; i < pos.length; i += 3) {
      const [x, z, y] = [pos[i], pos[i + 1], -pos[i + 2]];
      assert.ok(z >= -0.003, `unter dem Boden: ${z}`);
      tief = Math.min(tief, z);
      weit = Math.max(weit, Math.min(...koepfe.map(q => Math.hypot(x - q[0], y - q[1]))));
    }
    assert.ok(tief < 0.03 && weit < r * 1.2, `tief ${tief}, weit ${weit}`);
  }
});
test('jeder Antrieb merkt, wenn sein Ding still neu gebaut wurde (Pflanzen geladen, neue Woche)', () => {
  const D = new URL('../../src/pflege/', import.meta.url),
    L = readdirSync(D).filter(f => /^rob_leben.*\.js$/.test(f));
  assert.ok(L.length >= 9, L.join());
  for (const f of L) {
    const s = readFileSync(new URL(f, D), 'utf8');
    assert.match(s, /GB3D\.LIVE\.get\(T\.id\)[\s\S]{0,80}!== T\.L\)[\s\S]{0,40}sammeln\(\)/, f);
  }
});
