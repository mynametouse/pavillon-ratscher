// v45-aufbau: people put up a workshop – what stands in the model is taken apart (gg/gg_zerlegt.js), moved after a plan (gg/gg_umzug.js) and played on the stage
// (gg/gg_schau_rein.js, gg_schau_buch.js: part.wo, part.spann, W.ankunft). That nothing gets lost, nothing jumps, nobody appears in the middle. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis;
globalThis.addEventListener ||= () => {};
globalThis.document ||= { body: { dataset: {} }, activeElement: null };
const GG = new URL('../../src/gg/', import.meta.url).href,
  THREE = await import('three'),
  { GGZERL: Z } = await import(GG + 'gg_zerlegt.js'),
  { GGUMZUG: U } = await import(GG + 'gg_umzug.js'),
  { GGSCHREIN: R } = await import(GG + 'gg_schau_rein.js'),
  { GGSCHBUCH: Q } = await import(GG + 'gg_schau_buch.js'),
  { FWBAU } = await import('../../src/fert/fert_werkstatt_bau.js'),
  { FWERKST } = await import('../../src/fert/fert_werkstatt.js');
const RAND = new THREE.MeshStandardMaterial(),
  PLATTEN = new THREE.MeshStandardMaterial(),
  BUNT = new THREE.MeshStandardMaterial({ vertexColors: true });
// a box as the model has them: [x0, x1, y0, y1, z0, z1], in a frame that stands somewhere in the garden
const DORT = U.ort(12, -30, 23.5, 1.2);
function netz(b, m, P = DORT) {
  const g = new THREE.BoxGeometry(b[1] - b[0], b[5] - b[4], b[3] - b[2]);
  g.translate((b[0] + b[1]) / 2, (b[4] + b[5]) / 2, -(b[2] + b[3]) / 2);
  if (m.vertexColors) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.4), 3)); // prettier-ignore
  const o = new THREE.Mesh(g, m);
  o.applyMatrix4(Z.matrix(P));
  o.updateMatrixWorld(true);
  return o;
}
const zu = Z.matrix(DORT).invert(),
  flaeche = geo => {
    const p = geo.attributes.position,
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      c = new THREE.Vector3();
    let s = 0;
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i);
      s += b.fromBufferAttribute(p, i + 1).sub(a).cross(c.fromBufferAttribute(p, i + 2).sub(a)).length() / 2; // prettier-ignore
    }
    return s;
  };
// the base of the garage as garden/garage.js draws it
const sockel = () => [
  netz([-2.06, 2.06, -2.06, 2.06, 0.095, 0.147], PLATTEN),
  ...[[-2.14, -2.06, -2.14, 2.14], [2.06, 2.14, -2.14, 2.14], [-2.06, 2.06, -2.14, -2.06], [-2.06, 2.06, 2.06, 2.14]].map(b => netz([...b, -0.35, 0.147], RAND)), // prettier-ignore
];

test('taken apart: sixteen kerb stones and sixty-four slabs, not a square centimetre lost', () => {
  const N = sockel(),
    { teile, rest } = Z.nimm(N, zu, U.SOCKEL.regeln({ platten: PLATTEN, rand: RAND })),
    zahl = a => teile.filter(t => t.art === a).length;
  assert.equal(zahl('rand'), 16);
  assert.equal(zahl('platte'), 64);
  assert.equal(rest.length, 0);
  const vorher = N.reduce((s, o) => s + flaeche(o.geometry.toNonIndexed()), 0),
    nachher = teile.flatMap(t => t.netze).reduce((s, n) => s + flaeche(n.geo), 0);
  assert.ok(Math.abs(vorher - nachher) < 1e-3, `${vorher} m² before, ${nachher} m² after`);
  for (const t of teile.filter(q => q.art === 'platte')) assert.ok(Math.abs(t.mass.l[0] - 0.515) < 1e-4, t.id);
  // a net with colours at its corners keeps them (a part without them would be black)
  const b = Z.ganz([netz([0, 1, 0, 1, 0, 1], BUNT)], zu, { id: 'bunt' });
  assert.ok(Math.abs(b.netze[0].geo.attributes.color.getX(5) - 0.4) < 1e-6);
  assert.equal(teile[0].netze[0].geo.attributes.color, undefined);
});

// ten sheets that stand as a wall and are laid on a pile 14 m away
const BLECHE = Array.from({ length: 10 }, (_, i) => netz([i * 0.9 - 4.5, i * 0.9 - 3.62, -0.02, 0.01, 0.1, 2.1], RAND)),
  tafeln = () => Z.nimm(BLECHE, zu, [{ id: 'blech', name: 'Blech', kg: 9, lager: 'blech', n: [0, 1], je: true, passt: () => true }]).teile; // prettier-ignore
function umzugFilm(x = {}) {
  const teile = tafeln(),
    H = U.haeufen(teile, [[{ art: 'flach', ids: teile.map(t => t.id) }]]),
    ziel = U.ort(4, -18, -10, 1.1);
  return U.film(Object.assign({ id: 'probe', name: 'Probe', teile, von: () => DORT, nach: id => U.nach(ziel, H.lage.get(id)), rahmen: DORT, haus: true, leisten: [{ von: ziel, a: H.leisten }], dreh: Z.dreh, ankunft: [40, 25], // prettier-ignore
    schritte(K) {
      K.schritt('eins', 'Abbauen', 'Die ersten', { setzt: K.je('blech').slice(0, 5) }, () => K.hol('blech-1', 0, 1));
      K.schritt('zwei', 'Abbauen', 'Der Rest', { setzt: K.je('blech').slice(5, 9) });
    } }, x)); // prettier-ignore
}

test('a plan of a move: every piece is set once, also what no step names', () => {
  const W = umzugFilm(),
    gesetzt = W.schritte.flatMap(s => s.setzt),
    alle = W.teile.filter(t => t.wo).map(t => t.id);
  assert.equal(new Set(gesetzt).size, gesetzt.length);
  assert.deepEqual(gesetzt.slice().sort(), alle.slice().sort());
  assert.ok(W.ohneHof);
  // each stands at first where it stood in the building
  for (const t of W.teile.filter(q => q.wo)) assert.ok(Math.abs(t.wo.m[2] - 1.1) < 1e-3 && t.wo.haus, t.id);
});

test('played: nothing is missing for a moment, nothing jumps, everything arrives', () => {
  const W = umzugFilm(),
    P = R.plane(W, { frei: () => true, da: [0, 1, 2, 3] }),
    ids = W.teile.filter(t => t.wo).map(t => t.id),
    S = Q.neuerStand(),
    letzte = new Map(ids.map(id => [id, W.teile.find(t => t.id === id).wo.m.slice()]));
  let start = R.ankunft(P, W.ankunft);
  // they come in at the edge towards the gate, one behind the other
  const rand = Math.max(...P.bauH.map(Math.abs));
  for (const w of P.da)
    assert.ok(Math.hypot(start.leute[w].x, start.leute[w].y) > rand, `person ${w} begins at the edge`);
  for (let i = 0; i < W.schritte.length; i++) {
    const D = Q.drehbuch(P, i, start);
    assert.equal(D.geister, 0);
    for (let t = 0; t <= D.T; t += 0.05) {
      Q.stand(P, D, t, S);
      for (const [id, o] of S.teile) {
        if (!letzte.has(id)) continue;
        assert.ok(o.da, `${id} is there at ${t.toFixed(2)} s of step ${i + 1}`);
        const v = letzte.get(id),
          d = Math.hypot(o.m[0] - v[0], o.m[1] - v[1], o.m[2] - v[2]);
        assert.ok(
          d < 0.62,
          `${id} moves ${d.toFixed(2)} m in a twentieth of a second (step ${i + 1}, ${t.toFixed(2)} s)`
        );
        letzte.set(id, o.m.slice());
      }
    }
    start = D.ende;
  }
  for (const id of ids) {
    const c = P.M.get(id).c,
      m = letzte.get(id);
    assert.ok(Math.hypot(c[0] - m[0], c[1] - m[1], c[2] - m[2]) < 0.02, id + ' lies on the pile');
  }
});

test('the base of the garage: laid from a yard of its own, in three steps', () => {
  const { teile } = Z.nimm(sockel(), zu, U.SOCKEL.regeln({ platten: PLATTEN, rand: RAND })),
    da = () => DORT,
    W = U.film({ id: 'boden', name: 'Boden', teile, von: da, nach: da, rahmen: DORT, dazu: U.SOCKEL.splitt(-0.04, 0.095), schritte: U.SOCKEL.bauen, dreh: Z.dreh }); // prettier-ignore
  for (const t of W.teile) delete t.wo;
  W.ohneHof = false;
  assert.deepEqual(W.schritte.map(s => s.id), ['rand', 'splitt', 'platten']); // prettier-ignore
  assert.equal(
    W.schritte.reduce((s, q) => s + q.setzt.length, 0),
    16 + 4 + 64
  );
  const P = R.plane(W, { frei: () => true, da: [0, 1, 2, 3] });
  let start = null;
  for (let i = 0; i < 3; i++) {
    const D = Q.drehbuch(P, i, start);
    assert.equal(D.geister, 0, W.schritte[i].id);
    assert.ok(D.dauer > 3 && D.dauer < 60, `${W.schritte[i].id}: ${D.dauer} s`);
    start = D.ende;
  }
});

test('a string comes off the reel behind whoever walks from peg to peg', () => {
  const von = [-4, 0, 0.36],
    bis = [4, 0, 0.36],
    W = {
      v: 1,
      typ: 'platz',
      name: 'Schnur',
      annahmen: [],
      ohneHof: true,
      teile: [
        { id: 'p1', name: 'Pflock', kg: 1, lager: 'klein', da: true, p: [{ t: 'box', m: 'holz', a: [-4.02, -3.98, -0.02, 0.02, 0, 0.42] }] }, // prettier-ignore
        { id: 'p2', name: 'Pflock', kg: 1, lager: 'klein', da: true, p: [{ t: 'box', m: 'holz', a: [3.98, 4.02, -0.02, 0.02, 0, 0.42] }] }, // prettier-ignore
        { id: 's', name: 'Schnur', kg: 0.1, lager: 'klein', spann: { von, bis }, p: [{ t: 'stab', m: 'bl_gelb', von, bis, q: [0.006, 0.006] }] }, // prettier-ignore
      ],
      schritte: [{ id: 'schnur', nr: 1, phase: 'Platz', titel: 'Schnur', was: '', achten: '', fehler: '', sicher: '', werkzeug: [], material: [], leute: 2, minuten: 5, warten: 0, setzt: ['s'], nimmt: [], griffe: [] }], // prettier-ignore
    },
    P = R.plane(W, { frei: () => true, da: [0, 1] }),
    D = Q.drehbuch(P, 0, null),
    S = Q.neuerStand();
  let vor = -1;
  for (let t = 0; t <= D.T; t += 0.1) {
    Q.stand(P, D, t, S);
    const o = S.teile.get('s'),
      s = o.da ? o.s : 0;
    assert.ok(s >= vor - 1e-9, 'it only gets longer');
    vor = s;
    // somebody is where its end is
    if (s > 0.15 && s < 0.9) assert.ok(P.da.some(w => Math.abs(S.leute[w].x - (von[0] + 8 * s)) < 1.1), `at ${s.toFixed(2)}`); // prettier-ignore
  }
  assert.equal(vor, 1);
});

test('the calendar: every stage follows the one before', () => {
  for (const W of FWERKST.LISTE)
    for (const st of FWERKST.STUFEN.map(s => s.id)) {
      const K = FWBAU.kalender(W, st),
        E = FWBAU.etappen(W, st);
      let bis = 1;
      for (const e of E) {
        const [a, b] = K[e.id];
        assert.ok(a >= bis && a <= bis + 1 && b >= a, `${W.id} ${e.id}: ${a}–${b} after ${bis}`);
        bis = b;
      }
      assert.equal(K[E[0].id][0], 1);
      assert.equal(bis, Math.ceil(E.reduce((s, e) => s + e.tage, 0) - 1e-6));
    }
});

test('V65: beside somebody who goes a long way into a hall the eye stays out of its rafters', () => {
  // (Falko, 25.12.2026, 13:06: „… zuschauen können, wie das Ganze aufgebaut wird“. The sheets of the roof are off then, the timber stays: the eye went through it)
  const W = umzugFilm(),
    P = R.plane(W, { frei: () => true, da: [0, 1] }),
    D = Q.drehbuch(P, 0, R.ankunft(P, W.ankunft)),
    r = 8.4,
    HOLZ = [[-9, 9, 2.35, 2.5, 2.35, 2.5], [-9, 9, -2.5, -2.35, 2.35, 2.5], [-9, 9, -0.06, 0.06, 3.5, 3.65]]; // prettier-ignore
  for (let x = -9; x <= 9.01; x += 0.9) HOLZ.push([x - 0.04, x + 0.04, -2.6, 0, 2.45, 3.62], [x - 0.04, x + 0.04, 0, 2.6, 2.45, 3.62]); // prettier-ignore
  let vorher = 0;
  for (const [von, nach] of [
    [
      [0, 8],
      [0, -1],
    ],
    [
      [-7, 6],
      [5, 0],
    ],
    [
      [6, 7],
      [-6, 1],
    ],
    [
      [-8, 0],
      [8, 0],
    ],
  ]) {
    D.held = { w: 0, von, nach };
    const quer = k => {
      const e = (k.el * Math.PI) / 180,
        a = (k.az * Math.PI) / 180,
        K = Array.from({ length: 41 }, (_, i) => [
          von[0] + ((nach[0] - von[0]) * i) / 40 + Math.sin(a) * Math.cos(e) * r,
          von[1] + ((nach[1] - von[1]) * i) / 40 + Math.cos(a) * Math.cos(e) * r,
          1 + Math.sin(e) * r,
        ]);
      // (a hand's breadth beside it is as good as through it)
      return K.filter((p, i) => Q.steckt(p, HOLZ, 0.3) || (i && !Q.freieSicht(K[i - 1], p, HOLZ))).length;
    };
    for (const az of [0, 75, 160, 250]) {
      const o = { az, hind: [], weit: 1 },
        k = Q.blick(P, D, { ...o, holz: HOLZ, r });
      vorher += quer(Q.blick(P, D, o));
      assert.equal(quer(k), 0, `from ${von} to ${nach}, seen from ${az}: ${JSON.stringify(k)}`);
      assert.ok(k.el <= 50, 'not from straight above');
    }
  }
  assert.ok(vorher > 0, 'without the timbers it would have gone through them');
});

test('V65: whoever is still inside leaves by the gate: its rail, over it and at its foot, is no wall', () => {
  // a shed four metres wide, its gate slid open: three walls, a sheet on each side of the opening, the rail with the guides on the ground (one piece, as high as the gate); the ladder hangs outside
  const WAND = [[-2, -1.96, -2, 2], [1.96, 2, -2, 2], [-1.96, 1.96, -2, -1.96], [-1.96, -1.25, 1.96, 2], [1.25, 1.96, 1.96, 2]], // prettier-ignore
    haus = [
      ...WAND.map(b => netz([...b, 0.02, 2.2], RAND)),
      netz([-2.6, 2.6, 2.06, 2.1, 2.2, 2.3], PLATTEN),
      netz([-1.3, 1.3, 2.06, 2.1, 0.02, 0.08], PLATTEN),
      netz([-2.12, -2.04, -1.2, 0.8, 0.9, 1.3], BUNT),
    ],
    raus = tuer => {
      const regeln = [
          { id: 'wand', name: 'Wand', kg: 20, lager: 'blech', n: [0, 1], je: true, passt: (b, m) => m === RAND },
          { id: 'schiene', name: 'Laufschiene', kg: 13, lager: 'holz', tuer, n: [0, 1], passt: (b, m) => m === PLATTEN }, // prettier-ignore
          { id: 'leiter', name: 'Leiter', kg: 9, lager: 'holz', n: [-1, 0], passt: (b, m) => m === BUNT },
        ],
        { teile } = Z.nimm(haus, zu, regeln),
        H = U.haeufen(teile, [[{ art: 'flach', ids: teile.map(t => t.id) }]]),
        ziel = U.ort(4, -18, -10, 1.1),
        schritte = K => K.schritt('eins', 'Abbauen', 'Die Leiter', { setzt: K.je('leiter') }, () => K.hol('leiter', 0)),
        W = U.film({ id: 'schuppen', name: 'Schuppen', teile, von: () => DORT, nach: id => U.nach(ziel, H.lage.get(id)), rahmen: DORT, haus: true, leisten: [], dreh: Z.dreh, ankunft: [[...U.um(DORT, [0, -0.6, 0]).slice(0, 2), 0]], schritte }), // prettier-ignore
        P = R.plane(W, { frei: () => true, da: [0] }),
        D = Q.drehbuch(P, 0, R.ankunft(P, W.ankunft)),
        S = Q.neuerStand();
      assert.equal(teile.filter(t => t.id === 'schiene').length, 1, 'rail and guides are one piece');
      // how long he is in the middle of a sheet
      let drin = 0;
      for (let t = 0; t <= D.T; t += 0.02) {
        Q.stand(P, D, t, S);
        const { x, y } = S.leute[0];
        if (WAND.some(b => x > b[0] - 0.03 && x < b[1] + 0.03 && y > b[2] - 0.03 && y < b[3] + 0.03)) drin++;
      }
      return [D.geister, drin];
    };
  assert.deepEqual(raus(true), [0, 0]);
  const zuvor = raus(false);
  assert.ok(zuvor[0] > 0 && zuvor[1] > 0, `taken for a wall it shuts him in, and he goes through a sheet: ${zuvor}`);
  // … and the garage says so of both, rail and frame
  assert.deepEqual(U.GARAGE.regeln({}, 0.15, 2.25).filter(r => r.tuer).map(r => r.id), ['schiene', 'rahmen']); // prettier-ignore
});
