// How a thing out of a picture comes to be (src/grund/ideen/bau_schritte.js, bau_film.js): every piece in one step, nothing in the air, each step with its reason; what one buys is only put down;
// and the film ends with the thing exactly as it was.      node --test viz3/test/unit/planer_schritte.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { BAUFILM } from '../../src/grund/ideen/bau_film.js';
import { BAUFORM } from '../../src/grund/ideen/bau_form.js';
import { BAUHAUS } from '../../src/grund/ideen/bau_haus.js';
import { BAUMUSTER } from '../../src/grund/ideen/bau_muster.js';
import { BAUORTE } from '../../src/grund/ideen/bau_orte.js';
import { BAUPLAN } from '../../src/grund/ideen/bau_plan.js';
import { BAUSCHRITTE } from '../../src/grund/ideen/bau_schritte.js';

const { abs, hypot, max, min } = Math,
  ORT = new URL('../../', import.meta.url),
  lies = p => fs.readFileSync(new URL(p, ORT), 'utf8'),
  BUCH = JSON.parse(lies('planer/blick/muster.json')),
  P = new Map(BUCH.map(m => [m.id, BAUPLAN.lies(BAUMUSTER.plan(m, BAUMUSTER.vorgabe(m))).plan]));
for (const n of ['brunnen', 'gartenhaus', 'bank']) P.set(n + '*', BAUPLAN.lies(lies(`extra/planer-ideen/plaene/${n}.json`)).plan); // prettier-ignore
for (const n of ['insektenhotel', 'schaeferwagen', 'strandkorb']) P.set(n + '*', BAUPLAN.lies(lies(`extra/planer-ideen-ki/antworten/${n}.json`)).plan); // prettier-ignore
const Q = new Map([...P].map(([id, plan]) => [id, BAUSCHRITTE.film(plan)])),
  ids = id => Q.get(id).steps.map(s => s.id);

test('every piece comes in exactly one step, in nine steps at most, each with a name and one short reason', () => {
  assert.ok(P.size > 100);
  for (const [id, q] of Q) {
    const alle = q.steps.flatMap(s => s.stuecke);
    assert.equal(alle.length, q.S.length, id);
    assert.equal(new Set(alle).size, q.S.length, id + ': twice');
    assert.ok(q.steps.length >= 1 && q.steps.length <= 9, `${id}: ${q.steps.length} steps`);
    assert.equal(new Set(q.steps.map(s => s.name)).size, q.steps.length, `${id}: ${q.steps.map(s => s.name)}`);
    for (const s of q.steps) assert.ok(s.name.length > 2 && s.name.length < 24 && /[.!]$/.test(s.why) && s.why.length < 130, `${id}: ${s.name} – ${s.why}`); // prettier-ignore
  }
});

test('what carries comes before what is carried: no piece waits in the air for one that comes in a later step', () => {
  const nah = (p, q) => [0, 1, 2].every(e => p[e] - 0.031 < q[3 + e] && q[e] - 0.031 < p[3 + e]);
  for (const [id, { S, steps, made, art }] of Q) {
    if (made === 'bought' || art === 'hang') continue;
    const B = S.map(s => s.k.b),
      tief = min(...B.map(b => b[1])),
      boden = i => B[i][1] - tief < 0.045,
      // (what hangs together with the ground at the end)
      fest = new Set(B.map((_, i) => i).filter(boden));
    for (const i of fest) for (let j = 0; j < B.length; j++) if (!fest.has(j) && nah(B[i], B[j])) fest.add(j);
    const da = new Set();
    let n = 0;
    for (const s of steps) {
      // (within a step several come at once: they hold each other)
      const offen = new Set(s.stuecke.filter(i => fest.has(i)));
      for (let neu = true; neu;) {
        neu = false;
        for (const i of offen) if (boden(i) || [...da].some(j => nah(B[i], B[j]))) (offen.delete(i), da.add(i), (neu = true)); // prettier-ignore
      }
      n += offen.size;
      for (const i of offen) da.add(i);
    }
    assert.equal(n, 0, `${id}: ${n} pieces in the air`);
  }
});

test('the order a builder would choose', () => {
  const vor = (id, ...L) => {
    const da = ids(id),
      n = L.map(w => da.indexOf(w));
    assert.ok(n.every((v, i) => v >= 0 && (!i || v > n[i - 1])), `${id}: ${da} – wanted ${L}`); // prettier-ignore
  };
  vor('gartenhaus*', 'fundament', 'wand', 'dachstuhl', 'dach', 'fenster');
  vor('haus-giebel', 'boden', 'pfosten', 'wand', 'dachstuhl', 'dach', 'fenster');
  vor('schuppen-pult', 'boden', 'wand', 'dachstuhl', 'dach');
  vor('pergola', 'pfosten', 'dachstuhl');
  vor('pavillon-acht', 'boden', 'pfosten', 'balken', 'gelaender', 'dach');
  vor('hochbeet', 'pfosten', 'wand', 'erde', 'pflanze');
  vor('brunnen*', 'unten', 'mitte', 'aufsatz');
  vor('kamin', 'unten', 'mitte', 'oben', 'holz', 'licht');
  vor('bruecke', 'traeger', 'bohlen', 'gelaender');
  vor('picknicktisch', 'beine', 'gestell', 'platte');
  vor('zaun-latten', 'pfosten', 'riegel', 'latten');
  vor('tor-holz', 'pfosten', 'fluegel');
  vor('gabione', 'korb', 'steine');
  vor('teich', 'ufer', 'wasser', 'pflanze');
  vor('fasssauna', 'auflager', 'wand', 'reifen', 'fenster');
  vor('trampolin', 'beine', 'haengt', 'netz');
  vor('schaukelbank', 'beine', 'gestell', 'haengt');
  vor('feuerring', 'sandbett', 'ring', 'holz', 'licht');
  vor('huehnerstall', 'geruest', 'wand', 'dach', 'gitter');
});

test('round things: what is the same on every side comes in the same step, though some of it stands askew', () => {
  for (const [id, n] of [
    ['pavillon-acht', 8],
    ['pavillon-sechs', 6],
  ]) {
    // prettier-ignore
    const { S, steps } = Q.get(id),
      tief = min(...S.map(s => s.k.b[1])),
      stueck = w => steps.find(s => s.id === w).stuecke.map(i => S[i].k);
    assert.deepEqual(ids(id), ['boden', 'pfosten', 'balken', 'gelaender', 'dach'], id);
    // the beams that join the posts, and after them an arch under each
    const H = stueck('balken');
    assert.equal(H.length, 2 * n, id);
    assert.ok(H.slice(0, n).every(k => !k.lauf && k.b[1] - tief > 2) && H.slice(n).every(k => k.lauf && k.b[1] - tief > 1.7), id + ': beams, then arches'); // prettier-ignore
    // every rail belongs to the railing, the one on top too: two on each side but the one where one walks in
    const G = stueck('gelaender');
    assert.ok(
      G.every(k => k.b[4] - tief < 1.3),
      id
    );
    assert.equal(G.filter(k => k.l[0] > 0.9 && abs(k.d[1]) < 0.1).length, 2 * (n - 1), id);
  }
  // (like pieces in the walls and the windows of a house stay where they are)
  assert.equal(Q.get('gartenhaus*').steps.find(s => s.id === 'wand').stuecke.length, 8);
});

test('what one builds, what comes as a kit, and what one buys', () => {
  const made = (wie, ...L) => L.forEach(id => assert.equal(Q.get(id).made, wie, id));
  made('built', 'gartenhaus*', 'brunnen*', 'hochbeet', 'pergola', 'kamin', 'zaun-latten', 'gabione', 'palettensofa', 'kubus-sauna', 'teich', 'insektenhotel*', 'picknicktisch'); // prettier-ignore
  made('kit', 'trampolin', 'hollywood', 'gewaechshaus', 'tipi', 'haengesessel', 'pavillon-stoff', 'brunnen-schalen');
  made('bought', 'strandkorb*', 'bank*', 'laterne', 'grill', 'topf-rund', 'liege', 'schirm', 'schaeferwagen*', 'vogelbad', 'stuhl-holz', 'tisch-rund'); // prettier-ignore
  // (only one step, and then what one fills in oneself)
  assert.deepEqual(ids('strandkorb*'), ['hin']);
  assert.deepEqual(ids('topf-rund'), ['hin', 'erde', 'pflanze']);
  for (const [id, q] of Q) assert.equal(q.steps[0].id === 'hin', q.made === 'bought', id);
});

test('a plan that says it itself is followed, and what it gives no step to goes with what it touches', () => {
  const holz = { kind: 'wood', color: 'a98250' },
    k = (x, y, z, w, h, d, step) => ({
      is: 'box',
      mat: 'holz',
      at: [x, y, z],
      size: [w, h, d],
      ...(step ? { step } : {}),
    }),
    { plan } = BAUPLAN.lies({ v: 1, name: 'Regal', size: [1, 1.5, 0.4], made: 'built', mats: { holz }, steps: [{ name: 'Seiten', why: 'Sie tragen die Böden.' }, { name: 'Böden', why: 'Jetzt halten die Seiten sie.' }], // prettier-ignore
      parts: [k(-0.48, 0.75, 0, 0.04, 1.5, 0.4, 1), k(0.48, 0.75, 0, 0.04, 1.5, 0.4, 1), k(0, 0.5, 0, 0.92, 0.03, 0.4, 2), k(0, 1, 0, 0.92, 0.03, 0.4), k(0, 1.03, 0, 0.1, 0.03, 0.1)] }), // prettier-ignore
    q = BAUSCHRITTE.film(plan);
  assert.deepEqual(q.steps.map(s => s.name), ['Seiten', 'Böden']); // prettier-ignore
  assert.ok(q.steps.every(s => s.eigen));
  assert.equal(q.steps.flatMap(s => s.stuecke).length, 5);
  // (bought is bought, whatever steps somebody wrote)
  const { plan: p2 } = BAUPLAN.lies({ ...plan, made: 'bought' });
  assert.deepEqual(BAUSCHRITTE.von(p2).steps.map(s => s.id), ['hin']); // prettier-ignore
});

// ---------------- the film ----------------
function koerper(plan, E = BAUFORM.baue(plan, { ziel: 6000, schatten: false })) {
  const [x, y, z] = [(E.box[0] + E.box[3]) / 2, E.box[1], (E.box[2] + E.box[5]) / 2],
    G = new THREE.Group();
  for (const t of E.L) {
    // (as lazy/bauen.js puts it: its front to −z)
    for (let i = 0; i < t.pos.length; i += 3) ((t.pos[i] = x - t.pos[i]), (t.pos[i + 1] -= y), (t.pos[i + 2] = z - t.pos[i + 2]), (t.nor[i] *= -1), (t.nor[i + 2] *= -1)); // prettier-ignore
    const g = new THREE.BufferGeometry();
    for (const [n, a, k] of [['position', t.pos, 3], ['normal', t.nor, 3], ['uv', t.uv, 2], ['color', t.far, 3]]) g.setAttribute(n, new THREE.BufferAttribute(a, k)); // prettier-ignore
    g.setIndex(new THREE.BufferAttribute(t.idx, 1));
    g.userData.st = t.st;
    const n = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    if (t.teil) n.userData.blatt = t.teil;
    G.add(n);
  }
  return G;
}
test('the film: everything lies beside its place first, moves without a jump, and at the end the thing stands as it was', () => {
  const stoff = new THREE.MeshBasicMaterial();
  for (const id of [
    'gartenhaus*',
    'pavillon-acht',
    'hochbeet',
    'picknicktisch',
    'strandkorb*',
    'topf-rund',
    'trampolin',
    'gabione',
  ]) {
    const G = koerper(P.get(id)),
      war = G.children.map(n => [...n.geometry.attributes.position.array]),
      F = BAUFILM.neu(G, { ...Q.get(id), kiste: stoff, karton: stoff });
    assert.ok(F, id);
    assert.equal(F.N, Q.get(id).steps.length);
    const lang = F.dauer.reduce((a, v) => a + v, 0);
    assert.ok(lang >= 3 && lang < 60 && F.dauer.every(v => v >= 3 && v <= 9), `${id}: ${F.dauer}`);
    assert.ok(
      G.children.filter(n => n.name !== 'bau-film' && n.isMesh).every(n => !n.visible),
      id + ': the thing itself rests'
    );
    const punkte = () => F.netze.map(n => n.geometry.attributes.position.array.slice());
    // (nothing of the first step is at its place yet, and nothing has gone to where nobody sees it)
    F.zeit(0, 0);
    assert.equal(F.da, 0, id);
    const K = F.kasten(0);
    let vor = punkte();
    for (const a of vor) for (let i = 0; i < a.length; i += 3) assert.ok(a[i] > K[0] - 0.3 && a[i] < K[3] + 0.3 && a[i + 1] > -0.4 && a[i + 1] < 4.6 && a[i + 2] > K[2] - 0.3 && a[i + 2] < K[5] + 0.3, `${id}: ${a.slice(i, i + 3)}`); // prettier-ignore
    for (let k = 0; k < F.N; k++)
      for (let t = 0; t <= F.dauer[k] + 1e-6; t += 1 / 30) {
        F.zeit(k, t);
        const nun = punkte();
        let weit = 0;
        // (what is poured in rises where it is going to be; its heap beside it gets smaller)
        for (const t of F.teile)
          if (!t.fest)
            for (const [N, v0, m] of t.W) {
              const e = F.netze.indexOf(N.netz);
              for (let i = v0 * 3; i < (v0 + m) * 3; i++) weit = max(weit, abs(nun[e][i] - vor[e][i]));
            }
        assert.ok(weit < 0.9, `${id}: step ${k} at ${t.toFixed(2)} s jumps ${weit.toFixed(2)} m`);
        vor = nun;
      }
    for (const ende of [() => F.zeit(F.N, 0), () => F.stelle(F.N)]) {
      ende();
      punkte().forEach((a, n) => a.forEach((v, i) => assert.ok(abs(v - war[n][i]) < 1e-5, id)));
    }
    // (the slider: the first step alone, the rest is not there)
    F.stelle(1);
    F.weg();
    assert.equal(G.children.length, war.length, id + ': nothing of the film stays');
    assert.ok(
      G.children.every(n => n.visible),
      id
    );
  }
});
// (every corner of a side of the box, in G's own measures)
const seiten = G => {
  const K = G.children.find(n => n.name === 'bau-karton');
  K.updateMatrixWorld(true);
  return K.children.map(g => {
    const L = [];
    g.traverse(n => {
      if (n.isMesh) for (let i = 0, p = n.geometry.attributes.position; i < p.count; i++) L.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(n.matrixWorld)); // prettier-ignore
    });
    return L;
  });
};
test('what is bought gets to its place as in life: its box stands there and is opened round it, a cart rolls, what is tall is carried upright; only what is small is lifted out', () => {
  const weise = id => Q.get(id).steps[0].weise;
  for (const [w, L] of [
    ['karton', ['strandkorb*', 'bank', 'tisch-holz', 'badefass', 'sitzgruppe', 'grill', 'steinlaterne']],
    ['heben', ['topf-rund', 'laterne', 'wegleuchte', 'futterspender']],
    ['rollen', ['schubkarre', 'wagen', 'schaeferwagen*']],
    ['tragen', ['schirm', 'laterne-pfosten']],
  ])
    for (const id of L) assert.equal(weise(id), w, id);
  const stoff = new THREE.MeshBasicMaterial();
  // the box: on a lawn, on a slope, before a wall, on the other side
  const wand = z0 => (x, z) => z < z0;
  for (const [id, wie, mehr] of [
    ['strandkorb*', 'lawn', {}],
    ['tisch-holz', 'lawn, more room on the right', { seite: -1 }],
    ['tisch-holz', 'slope', { boden: (x, z) => 0.16 * x - 0.08 * z }],
    ['bank', 'wall', { frei: wand(0.42) }],
    ['strandkorb*', 'deck', { boden: () => -0.25 }],
  ]) {
    const G = koerper(P.get(id)),
      ende = G.children.map(n => [...n.geometry.attributes.position.array]),
      boden = mehr.boden || (() => 0),
      F = BAUFILM.neu(G, { ...Q.get(id), kiste: stoff, karton: stoff, ...mehr }),
      B = F.ding,
      sagt = `${id}, ${wie}`;
    for (let t = 0; t < F.dauer[0]; t += 1 / 15) {
      F.zeit(0, t);
      // the thing has not moved, and is not there as long as nobody sees it
      F.netze.forEach((n, i) => n.geometry.attributes.position.array.forEach((v, k) => assert.ok(abs(v - ende[i][k]) < 1e-5, `${sagt}: it moves at ${t}`))); // prettier-ignore
      assert.equal(F.da, t >= 3 && F.da ? 1 : 0, sagt);
      for (const L of seiten(G))
        for (const p of L) {
          const in_ = [p.x, p.y, p.z].every((v, e) => v > B[e] + 0.03 && v < B[3 + e] - 0.03);
          assert.ok(!in_, `${sagt}: a side goes through it at ${t.toFixed(2)} s: ${p.toArray()} ${B}`);
          if (mehr.frei) assert.ok(p.z < B[5] + 0.15, `${sagt}: into the wall at ${t.toFixed(2)} s: ${p.z}`);
          // (a box stands level, on a slope its foot is in the ground on one side; what lies there is not)
          if (wie !== 'deck' && (F.da || wie !== 'slope')) assert.ok(p.y > boden(p.x, p.z) - 0.09, `${sagt}: into the ground at ${t.toFixed(2)} s: ${p.y - boden(p.x, p.z)}`); // prettier-ignore
        }
    }
    assert.equal(F.da, 1, sagt);
    // closed it holds all of it; at the end its four sides lie on one another beside it
    F.zeit(0, 0);
    const Z = seiten(G).flat(),
      eck = e => [min(...Z.map(p => p.getComponent(e))), max(...Z.map(p => p.getComponent(e)))];
    for (const e of [0, 1, 2]) assert.ok(eck(e)[0] < B[e] + 1e-3 && eck(e)[1] > B[3 + e] + 0.01, `${sagt}: ${e}`); // prettier-ignore
    for (const ende of [() => F.zeit(0, 99), () => F.zeit(F.N, 0)]) {
      ende();
      const M = seiten(G).map(L => L.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / L.length)),
        m = M.reduce((a, p) => a.clone().add(p)).multiplyScalar(1 / M.length),
        unter = wie === 'deck' ? 0 : boden(m.x, m.z);
      assert.equal(M.length, 4);
      assert.ok(M.every(p => hypot(p.x - m.x, p.z - m.z) < 0.35 && p.y - unter < 0.2), `${sagt}: ${M.map(p => p.toArray().map(v => v.toFixed(2)))}`); // prettier-ignore
      assert.ok(m.x < B[0] - 0.1 || m.x > B[3] + 0.1 || m.z < B[2] - 0.1 || m.z > B[5] + 0.1, sagt);
    }
    F.weg();
    assert.equal(G.children.length, ende.length, sagt);
  }
  // rolling: close over the ground, its wheels on it, and they turn
  for (const id of ['schubkarre', 'schaeferwagen*', 'schirm']) {
    const G = koerper(P.get(id)),
      F = BAUFILM.neu(G, { ...Q.get(id), kiste: stoff, karton: stoff }),
      [t] = F.teile.filter(t => t.hin),
      tief = (W, f) => W.reduce((a, [N, v0, n]) => { for (let v = v0; v < v0 + n; v++) a = f(a, N.pos.getY(v)); return a; }, f === min ? 99 : -99); // prettier-ignore
    F.zeit(1, 0);
    const oben = tief(t.W, max);
    assert.ok(!G.children.some(n => n.name === 'bau-karton'), id);
    for (let z = 0; z < F.dauer[0]; z += 1 / 15) {
      F.zeit(0, z);
      assert.ok(
        tief(t.W, min) > -0.03 && tief(t.W, max) < oben + 0.2,
        `${id}: ${tief(t.W, min)} ${tief(t.W, max)} at ${z}`
      );
      if (!t.rad) continue;
      const R = t.W.filter(w => t.rad.has(w[3]));
      assert.ok(R.length && abs(tief(R, min)) < 0.06, `${id}: its wheels are ${tief(R, min)} over the ground at ${z}`);
    }
    F.weg();
  }
});
test('a house one can walk into: its doors come with the windows, each in one piece, a floor laid for it comes first; its leaves on their hinges are not there twice', () => {
  for (const [id, flaechen] of [
    ['schuppen-pult', 1],
    ['haus-giebel', 0],
    ['gartenhaus*', 0],
  ]) {
    // prettier-ignore
    // (as lazy/bauen.js goes about it)
    const plan = P.get(id),
      S = BAUPLAN.stuecke(plan),
      K = BAUORTE.koerper(plan),
      R = BAUORTE.raster(K),
      H = BAUHAUS.sieh(plan, K, R),
      E = BAUFORM.baue(plan, { ziel: 9000, schatten: false, trenne: H.trenne });
    BAUHAUS.mach(plan, E, H);
    const q = BAUSCHRITTE.film(plan, H, E.L),
      alle = q.steps.flatMap(s => s.stuecke);
    assert.equal(q.S.length, S.length + flaechen, id);
    assert.deepEqual([...alle].sort((a, b) => a - b), [...q.S.keys()], id + ': every piece once'); // prettier-ignore
    for (const t of E.L) for (let i = 0; i < t.st.length; i += 3) assert.ok(t.st[i] < q.S.length && t.st[i + 1] + t.st[i + 2] <= t.pos.length / 3, id + ' ' + t.mat); // prettier-ignore
    if (flaechen) assert.ok(q.steps[0].id === 'boden' && q.steps[0].stuecke.includes(S.length), `${id}: ${q.steps.map(s => s.id)}`); // prettier-ignore
    const wer = S.map((s, i) => H.trenne(s, i)),
      da = q.steps.findIndex(s => s.id === 'fenster');
    wer.forEach((w, i) => w && assert.ok(q.steps[da].stuecke.includes(i), `${id}: ${w}, piece ${i}`));
    // in the garden its leaves hang on their hinges, and those of its own body rest (id_eigen.js)
    const G = koerper(plan, E),
      L = G.children.filter(n => n.userData.blatt);
    for (const n of L) n.visible = false;
    const F = BAUFILM.neu(G, q);
    for (const w of new Set(wer.filter(Boolean))) assert.equal(F.teile.filter(t => t.L.some(i => wer[i] === w)).length, 1, `${id}: ${w} in one piece`); // prettier-ignore
    const netze = F.netze.filter((_, i) => L.includes(G.children[i]));
    assert.ok(netze.length >= L.length && L.length, id);
    for (const [k, da] of [
      [0, true],
      [F.N, false],
      [F.N - 1, true],
    ]) {
      // prettier-ignore
      F.zeit(k, 0);
      assert.ok(netze.every(n => n.visible === da), `${id}: step ${k}`); // prettier-ignore
      F.stelle(k);
      assert.ok(netze.every(n => n.visible === da), `${id}: up to step ${k}`); // prettier-ignore
    }
    F.weg();
    assert.ok(
      G.children.every(n => n.visible === !n.userData.blatt),
      id
    );
  }
});
test('the graphics card gets everything that has moved, also when pictures are left out in between', () => {
  const G = koerper(P.get('hochbeet')),
    F = BAUFILM.neu(G, { ...Q.get('hochbeet') }),
    A = F.netze.flatMap(n => [n.geometry.attributes.position, n.geometry.attributes.normal]),
    dort = A.map(a => a.array.slice()),
    stand = A.map(a => a.version);
  // (as three does it: three/src/renderers/webgl/WebGLAttributes.js updateBuffer)
  const hoch = () =>
    A.forEach((a, n) => {
      if (a.version === stand[n]) return;
      stand[n] = a.version;
      if (!a.updateRanges.length) dort[n].set(a.array);
      for (const r of a.updateRanges) dort[n].set(a.array.subarray(r.start, r.start + r.count), r.start);
      a.clearUpdateRanges();
      a.onUploadCallback();
    });
  let z = 5;
  const wuerfel = n => (z = (z * 16807) % 2147483647) % n;
  for (let i = 0; i < 160; i++) {
    for (let j = wuerfel(9); j >= 0; j--) F.zeit(wuerfel(F.N + 1), wuerfel(50) / 10);
    hoch();
    A.forEach((a, n) => assert.ok(a.array.every((v, k) => v === dort[n][k]), `picture ${i}`)); // prettier-ignore
  }
  F.weg();
});
