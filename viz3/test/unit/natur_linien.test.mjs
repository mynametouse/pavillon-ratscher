// natur-linien (22.12.2026): hedges, fences and walls along a curve (gbau/gb_linie.js) – posts at real distances, nothing even, a gate anywhere
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM as F } from '../../src/gbau/gb_form.js';
import { GBLINIE as L } from '../../src/gbau/gb_linie.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBGRUEN } from '../../src/gbau/gb_gruen.js';

const S = { p: [[-5, -0.9], [-2.6, 0.7], [0.4, -0.2], [3, -1], [5.2, 0.8]] }; // a calm swing
const ECKE = { p: [[-4, 0], [0, 0, 1], [0, 4]] };
const KREIS = { p: [[0, 0], [2, 1.6], [4, 0], [2.4, -1.8]] }; // tight
const near = (a, b, e = 1e-6, w = '') => assert.ok(Math.abs(a - b) <= e, `${w} ${a} ≠ ${b}`);
const winkel = (a, b, c) => {
  const v = Math.atan2(b.y - a.y, b.x - a.x), w = Math.atan2(c.y - b.y, c.x - b.x);
  return Math.abs(((w - v + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
};
const abstandZug = (W, x, y) => Math.min(...W.L.slice(1).map((q, i) => F.fuss([x, y], W.L[i], q).d));

test('posts: one at both ends, all on the line, no field longer than the trade allows, shorter ones in the bend', () => {
  for (const f of [S, KREIS, { p: [[0, 0], [9, 0]] }, { p: [[0, 0], [0.5, 0.1]] }]) {
    const W = L.linie(f);
    for (const Z of Object.values(L.ZAEUNE)) {
      const P = L.posten(W, Z);
      near(P[0].s, 0);
      near(P[P.length - 1].s, W.G, 1e-6);
      for (const p of P) assert.ok(abstandZug(W, p.x, p.y) < 0.02);
      for (let i = 1; i < P.length; i++) {
        const l = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
        assert.ok(l <= Z.feld + 0.03, `${Z.name}: ${l} > ${Z.feld}`);
        // the field stays near the line: it reads as a curve
        const m = [(P[i].x + P[i - 1].x) / 2, (P[i].y + P[i - 1].y) / 2];
        assert.ok(abstandZug(W, ...m) < Z.stich * 1.7, `${Z.name}: ${abstandZug(W, ...m)} from the line`);
      }
      for (let i = 2; i < P.length; i++) assert.ok(winkel(P[i - 2], P[i - 1], P[i]) < Z.winkel * 1.6, Z.name);
    }
  }
  // straight: real distances, evenly; bent: shorter
  const g = L.posten(L.linie({ p: [[0, 0], [8, 0]] }), L.ZAEUNE.lattenzaun), k = L.posten(L.linie(KREIS), L.ZAEUNE.lattenzaun);
  assert.equal(g.length, 5);
  assert.ok(L.linie(KREIS).G / (k.length - 1) < 1.4);
});
test('a sharp corner has its post; a gate stands where it is wanted, as wide as asked, never half off the end', () => {
  const W = L.linie(ECKE), P = L.posten(W, { feld: 2 });
  assert.ok(P.some(p => p.art === 'ecke' && Math.hypot(p.x, p.y) < 0.02));
  const V = L.linie(S);
  for (const s of [0, 0.4, 3, 7.7, V.G]) {
    const Q = L.posten(V, { feld: 2, tor: [s, 1.1] }), T = Q.filter(p => p.art === 'tor' || p.s === Q.tor[0] || p.s === Q.tor[1]);
    near(Q.tor[1] - Q.tor[0], 1.1, 1e-6);
    assert.ok(Q.tor[0] >= -1e-9 && Q.tor[1] <= V.G + 1e-9);
    assert.ok(T.length >= 2);
    if (s > 1 && s < V.G - 1) near((Q.tor[0] + Q.tor[1]) / 2, s, 1e-6);
    // nothing stands in it
    assert.ok(!Q.some(p => p.s > Q.tor[0] + 1e-6 && p.s < Q.tor[1] - 1e-6));
  }
  assert.equal(L.posten(L.linie({ p: [[0, 0], [1.4, 0]] }), { feld: 2, tor: [0.7, 1.1] }).tor, null); // too short for one
});

// a net: every number sound, its triangles turned to the side their light comes from
function pruefeNetz(p, name) {
  const { pos, nor, uv, col } = p, n = pos.length / 3;
  assert.equal(pos.length, nor.length, name);
  assert.equal(uv.length, n * 2, name);
  assert.equal(col.length, n * 3, name);
  assert.equal(n % 3, 0, name);
  let falsch = 0;
  for (let i = 0; i < pos.length; i++) assert.ok(Number.isFinite(pos[i]) && Number.isFinite(nor[i]) && col[i] >= 0 && col[i] < 6, `${name}: corner ${i}`);
  for (let i = 0; i < uv.length; i++) assert.ok(Number.isFinite(uv[i]), name);
  for (let t = 0; t < n; t += 3) {
    const P = [0, 1, 2].map(j => [0, 1, 2].map(c => pos[(t + j) * 3 + c])), N = [0, 1, 2].map(c => nor[t * 3 + c] + nor[t * 3 + 3 + c] + nor[t * 3 + 6 + c]),
      u = P[1].map((v, c) => v - P[0][c]), v = P[2].map((q, c) => q - P[0][c]),
      k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (k[0] * N[0] + k[1] * N[1] + k[2] * N[2] < -1e-9) falsch++;
    near(Math.hypot(nor[t * 3], nor[t * 3 + 1], nor[t * 3 + 2]), 1, 0.02, name);
  }
  return { n: n / 3, falsch };
}
// (as three draws them: x, up, −y; with their box)
const drei = p => {
  const n = p.tri.length, q = { m: p.m, ph: p.ph, bt: p.bt, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), uv: p.uv, col: p.c, a: [9, -9, 9, -9, 9, -9] };
  for (let i = 0; i < n; i++) {
    const j = p.tri[i] * 3;
    q.pos.set([p.pos[j], p.pos[j + 2], -p.pos[j + 1]], i * 3);
    q.nor.set([p.nor[j], p.nor[j + 2], -p.nor[j + 1]], i * 3);
    for (let c = 0; c < 3; c++) (q.a[2 * c] = Math.min(q.a[2 * c], p.pos[j + c])), (q.a[2 * c + 1] = Math.max(q.a[2 * c + 1], p.pos[j + c]));
  }
  return q;
};
const linien = B => B.parts.filter(p => p.t === 'netz' && !p.m.startsWith('weg_') && p.m !== 'gel_rasen').map(drei);
const tris = B => linien(B).reduce((s, p) => s + p.pos.length / 9, 0);
const ZIDS = Object.keys(L.ZAEUNE), HIDS = Object.keys(L.HECKEN), MIDS = Object.keys(L.MAUERN);

test('every kind of fence: sound nets, the outside outside, within its height, light enough, always the same', () => {
  for (const zaun of ZIDS) {
    const B = GBBAU.build('zaun-frei', { f: S, zaun, tor: 4 }), C = GBBAU.build('zaun-frei', { f: S, zaun, tor: 4 });
    assert.ok(new Set(linien(B).map(p => p.m)).size <= 3, zaun + ': few draw calls');
    for (const p of linien(B)) {
      const r = pruefeNetz(p, zaun + ' ' + p.m);
      assert.ok(r.falsch < r.n * 0.01, `${zaun} ${p.m}: ${r.falsch} of ${r.n} turned the wrong way`);
      assert.ok(p.a[4] > -0.12 && p.a[5] < B.o.h + 0.4, `${zaun}: ${p.a[4]} … ${p.a[5]}`);
      assert.ok(p.ph >= 1 && p.bt, zaun);
    }
    assert.ok(tris(B) < 26000, `${zaun}: ${tris(B)} triangles`);
    assert.deepEqual(linien(B).map(p => [...p.pos.slice(0, 90)]), linien(C).map(p => [...p.pos.slice(0, 90)]));
    assert.ok(GBLISTE.summe(B).alles >= 40, zaun);
    near(B.facts.lang, L.linie(S).G, 0.15, zaun);
    assert.equal(B.facts.linie, true);
  }
});
test('nothing even: the heads of the pales lie up and down, no two tones alike', () => {
  const B = GBBAU.build('zaun-frei', { f: S, zaun: 'kastanie' }), p = linien(B).find(q => q.ph === 3), toene = new Set();
  // the highest corner in every 10 cm along the line
  const H = new Map();
  for (let i = 0; i < p.pos.length; i += 3) {
    const k = Math.round(p.pos[i] * 10);
    H.set(k, Math.max(H.get(k) ?? 0, p.pos[i + 1]));
    toene.add(p.col[i].toFixed(2));
  }
  const V = [...H.values()], m = V.reduce((a, b) => a + b, 0) / V.length, st = Math.sqrt(V.reduce((a, b) => a + (b - m) ** 2, 0) / V.length);
  assert.ok(st > 0.008 && st < 0.12, String(st));
  assert.ok(toene.size > 60, String(toene.size));
});
test('it stops the walker along the whole line and lets him through at the gap and the gate', () => {
  const drin = (B, x, y) => B.cols.some(c => {
    const q = c[6], w = (q.w * Math.PI) / 180, dx = x - q.x, dy = y - q.y, u = dx * Math.cos(w) + dy * Math.sin(w), v = -dx * Math.sin(w) + dy * Math.cos(w);
    return u > c[0] - 0.12 && u < c[1] + 0.12 && v > c[2] - 0.14 && v < c[3] + 0.14;
  });
  const W = L.linie(S);
  for (const [typ, o] of [...ZIDS.map(zaun => ['zaun-frei', { zaun }]), ...HIDS.map(hecke => ['hecke-frei', { hecke }]), ...MIDS.map(mauer => ['mauer-frei', { mauer }])]) {
    const B = GBBAU.build(typ, { f: { ...S, b: 0.6 }, ...o, tor: 6 }), zu = GBBAU.build(typ, { f: { ...S, b: 0.6 }, ...o });
    for (let s = 0.2; s < W.G - 0.1; s += 0.1) {
      const q = W.at(s);
      assert.ok(drin(zu, q.x, q.y), `${JSON.stringify(o)} at ${s.toFixed(1)}`);
      if (Math.abs(s - 6) < 0.3) assert.ok(!drin(B, q.x, q.y), `${JSON.stringify(o)} at the gate`);
    }
    // a gate really is a door – where it was asked for, along the fence's own direction there
    if (typ === 'zaun-frei') {
      assert.equal(B.doors.length, 1);
      const d = B.doors[0], q = W.at(6), a = (d.dreh * Math.PI) / 180;
      assert.ok(Math.hypot(d.x + (Math.cos(a) * d.w) / 2 - q.x, d.y + (Math.sin(a) * d.w) / 2 - q.y) < 0.12);
      assert.ok(d.w > 0.85 && d.w < 1.05 && Math.cos(a) * q.tx + Math.sin(a) * q.ty > 0.97);
      assert.equal(GBBAU.build(typ, { f: S, ...o, tor: 6, torart: 'luecke' }).doors.length, 0);
    } else assert.equal(B.doors.length, 0);
  }
});
test('a gate leaf: hung at 0, as wide as the door, in the make of its fence', () => {
  for (const zaun of ZIDS) for (const seite of [1, -1]) {
    const T = L.torblatt({ w: 0.95, z0: 0.06, z1: 1.05, ln: { zaun, alter: 'grau' } }, seite);
    let x0 = 9, x1 = -9, n = 0, falsch = 0;
    for (const { m, N } of T) {
      const r = pruefeNetz({ pos: N.p, nor: N.n, uv: N.t, col: N.c }, `${zaun} ${m}`);
      n += r.n;
      falsch += r.falsch;
      for (let i = 0; i < N.p.length; i += 3) (x0 = Math.min(x0, N.p[i])), (x1 = Math.max(x1, N.p[i]));
    }
    assert.ok(n > 60 && falsch < n * 0.01, `${zaun} ${seite}: ${falsch} of ${n}`);
    assert.ok(x0 > -0.08 && x1 < 0.95 + 0.08, `${zaun}: ${x0} … ${x1}`);
  }
});
test('hedges: a closed dark body under a skin of leaves, as high and wide as asked, a gap where it is wanted', () => {
  for (const hecke of HIDS) {
    const h = hecke === 'buchs' ? 0.35 : 1.4, b = hecke === 'buchs' ? 0.35 : 0.8, B = GBBAU.build('hecke-frei', { f: { ...S, b }, hecke, h, tor: 6 }), W = L.linie(S);
    const kern = linien(B).find(p => p.m.startsWith('ln_kern')), laub = linien(B).find(p => p.m.startsWith('ln_laub'));
    if (hecke === 'wild' || hecke === 'lavendel' || hecke === 'benjes') continue; // their own test
    // (the young shoots are seen from behind, too)
    assert.ok(pruefeNetz(kern, hecke).falsch === 0 && pruefeNetz(laub, hecke).falsch < 0.07 * (laub.pos.length / 9), hecke);
    assert.ok(kern.a[5] > h * 0.7 && kern.a[5] < h * 1.15, `${hecke}: ${kern.a[5]}`);
    let weit = 0, imTor = 0;
    for (let i = 0; i < laub.pos.length; i += 9) {
      const x = laub.pos[i], y = -laub.pos[i + 2], d = abstandZug(W, x, y), q = W.at(6);
      weit = Math.max(weit, d);
      if (Math.hypot(x - q.x, y - q.y) < 0.25) imTor++;
    }
    assert.ok(weit < b / 2 + 0.4, `${hecke}: leaves ${weit} from the middle`);
    assert.equal(imTor, 0, hecke);
    assert.ok(tris(B) < 16000, `${hecke}: ${tris(B)}`);
    // the lawn goes along the curve only
    assert.ok(Array.isArray(B.foot.bareForm) && B.foot.bareForm.length === 2);
    assert.ok(F.inhalt(B.foot.bareForm[0]) + F.inhalt(B.foot.bareForm[1]) < W.G * (b + 0.45));
  }
});

test('a wall along a curve: every stone sound and turned outwards, as high as asked, thick enough for its height, always the same', () => {
  for (const mauer of MIDS) {
    const o = { f: S, mauer, h: 0.8 }, B = GBBAU.build('mauer-frei', o), C = GBBAU.build('mauer-frei', o), N = linien(B).filter(p => p.m === 'ln_stein');
    // (all its stones one material; the ferns in it a second, the seat of a sitting wall a third)
    assert.deepEqual([...new Set(linien(B).map(p => p.m))].filter(m => m !== 'ln_laub:ef'), mauer === 'sitz' ? ['ln_stein', 'ln_holz'] : ['ln_stein'], mauer);
    for (const p of N) {
      const r = pruefeNetz(p, mauer + ' ' + p.bt);
      assert.ok(r.falsch < r.n * 0.02, `${mauer} ${p.bt}: ${r.falsch} of ${r.n} turned the wrong way`);
      assert.ok(p.a[4] > -0.13 && p.a[5] < B.o.h + 0.12, `${mauer}: ${p.a[4]} … ${p.a[5]}`);
    }
    assert.ok(Math.max(...N.map(p => p.a[5])) > B.o.h - 0.05, mauer);
    assert.ok(tris(B) < 60000, `${mauer}: ${tris(B)} triangles`);
    // the trade's thickness: about 35 cm and a quarter of the height, a wall to sit on is 40 cm broad
    assert.ok(B.extra.dick >= 0.34 + 0.24 * B.o.h - 0.05 || mauer === 'sitz', `${mauer}: ${B.extra.dick}`);
    assert.deepEqual(N.map(p => [...p.pos.slice(0, 60)]), linien(C).filter(p => p.m === 'ln_stein').map(p => [...p.pos.slice(0, 60)]));
    assert.deepEqual(Object.keys(B.phasen), ['1', '2', '3']);
    // (planer) its line goes along, for a crown that runs calmly over a dip of the ground (gb_3d.js krone)
    const A = B.foot.achse;
    assert.equal(A.h, B.o.h);
    near(A.P.length, F.laenge(F.kurve(S.p)) / A.s, 1.5, mauer);
    for (const [x, y] of A.P)
      assert.ok(
        F.drin(F.band(F.kurve(S.p), 0.2).P, x, y) ||
          Math.hypot(x - S.p[0][0], y - S.p[0][1]) < 0.3 ||
          Math.hypot(x - S.p[4][0], y - S.p[4][1]) < 0.3
      );
    assert.ok(GBLISTE.summe(B).alles > 300, mauer + ' ' + GBLISTE.summe(B).alles);
    assert.equal(B.facts.linie, true);
    // both faces lean in: at the head it is thinner than at the foot
    const W = L.linie(S), weit = (z0, z1) => { let m = 0; for (const p of N) if (p.bt === 'Mauerstein') for (let i = 0; i < p.pos.length; i += 9) if (p.pos[i + 1] > z0 && p.pos[i + 1] < z1) m = Math.max(m, abstandZug(W, p.pos[i], -p.pos[i + 2])); return m; };
    assert.ok(weit(0.5, 0.7) < weit(0, 0.2) - 0.005, `${mauer}: ${weit(0.5, 0.7)} at the head, ${weit(0, 0.2)} at the foot`);
  }
  // no two stones of one tone, none of the joints runs through two courses in a line (gb_gelaende.js lagen keeps them 9 cm apart)
  const p = linien(GBBAU.build('mauer-frei', { f: S })).find(q => q.bt === 'Mauerstein'), T = new Set();
  for (let i = 0; i < p.col.length; i += 90) T.add([p.col[i], p.col[i + 1], p.col[i + 2]].map(v => v.toFixed(2)).join());
  assert.ok(T.size > 150, String(T.size));
  // a long wall takes simpler stones
  const lang = GBBAU.build('mauer-frei', { f: { p: S.p.map(q => [q[0] * 3.4, q[1] * 2]) } });
  assert.ok(lang.facts.lang > 34 && tris(lang) < 95000, `${lang.facts.lang} m: ${tris(lang)}`);
});
test('a wall: thicker as it grows, never thinner than it must be; what grows on it follows the wish; a gap has head stones on both sides', () => {
  assert.ok(GBKAT.opts('mauer-frei', { h: 1.4 }).f.b > GBKAT.opts('mauer-frei', { h: 0.5 }).f.b + 0.15);
  assert.equal(GBKAT.opts('mauer-frei', { h: 1.4, f: { ...S, b: 0.2 } }).f.b, GBKAT.opts('mauer-frei', { h: 1.4 }).f.b);
  assert.equal(GBKAT.opts('mauer-frei', { h: 0.6, f: { ...S, b: 1.1 } }).f.b, 1.1);
  const n = w => (GBBAU.build('mauer-frei', { f: S, wuchs: w }).parts.find(p => p.t === 'gruen') || { liste: [] }).liste.length;
  assert.ok(n('ohne') === 0 && n('etwas') > 8 && n('viel') > 1.6 * n('etwas'), [n('ohne'), n('etwas'), n('viel')].join());
  for (const g of GBBAU.build('mauer-frei', { f: S, wuchs: 'viel' }).parts.find(p => p.t === 'gruen').liste) assert.ok(GBGRUEN.ARTEN[g.art], g.art);
  const W = L.linie(S), B = GBBAU.build('mauer-frei', { f: S, tor: 6, torw: 1 }), q = W.at(6);
  assert.equal(B.foot.bareForm.length, 2);
  for (const p of linien(B)) for (let i = 0; i < p.pos.length; i += 9) assert.ok(Math.hypot(p.pos[i] - q.x, -p.pos[i + 2] - q.y) > 0.3 || p.pos[i + 1] < -0.5, 'free way through');
});
test('a wall with a bed behind it: the earth on the side asked for, up to under the slabs, running out at both ends, the face free', () => {
  const W = L.linie(S);
  for (const [hang, s] of [['links', 1], ['rechts', -1]]) {
    const B = GBBAU.build('mauer-frei', { f: S, mauer: 'hang', h: 0.8, hang }), E = B.parts.find(p => p.m === 'gel_rasen'), T = B.extra.dick;
    let hoch = 0, tief = 0;
    for (let i = 0; i < E.pos.length; i += 3) {
      const [x, y, z] = E.pos.slice(i, i + 3), q = W.at(W.nah(x, y)), d = (x - q.x) * q.nx + (y - q.y) * q.ny;
      if (z > 0.05) assert.ok(d * s > T / 2 - 0.25, `${hang}: ${d}`);
      hoch = Math.max(hoch, z);
      tief = Math.max(tief, d * s);
      const u = W.nah(x, y);
      if (u < 0.05 || u > W.G - 0.05) assert.ok(z < 0.12, `open end ${z}`);
      assert.ok(E.nor[i + 2] > 0.25, 'the ground looks up');
    }
    // up to under the slabs, never over them; a slope of 1 : 1.5
    assert.ok(hoch > 0.7 && hoch < 0.8 + 0.03, String(hoch));
    assert.ok(tief > 1.5 && tief < 2.4, String(tief));
    // stones on the face all along, behind the earth none
    const N = linien(B).find(p => p.bt === 'Mauerstein'), n = { v: 0, h: 0 };
    for (let i = 0; i < N.pos.length; i += 9) { const x = N.pos[i], y = -N.pos[i + 2], u = W.nah(x, y), q = W.at(u), d = ((x - q.x) * q.nx + (y - q.y) * q.ny) * s; if (u > 3 && u < W.G - 3) d < -T / 4 ? n.v++ : d > T / 4 && N.pos[i + 1] < 0.4 && n.h++; }
    assert.ok(n.v > 2000 && n.h < n.v * 0.2, JSON.stringify(n));
    // plants stand on the earth, not in the air
    const g = B.parts.find(p => p.t === 'gruen').liste.filter(e => e.z > 0.4);
    assert.ok(g.length > 40 && g.every(e => e.z < 0.95), String(g.length));
  }
});
test('a hedge that flowers: single shrubs of many kinds, no two neighbours alike, stems on the ground, flowers by the month', () => {
  const B = GBBAU.build('hecke-frei', { f: { ...S, b: 1.6 }, hecke: 'wild', h: 1.8 }), N = linien(B), M = new Map(N.map(p => [p.m, p]));
  assert.ok(B.extra.arten.length >= 6 && B.extra.pflanzen >= 8, JSON.stringify(B.extra));
  for (const m of ['ln_rinde', 'ln_laub:so', 'ln_kern:sk']) assert.ok(M.has(m), m);
  assert.ok([...M.keys()].filter(m => m.startsWith('ln_bluet:')).length >= 2, [...M.keys()].join());
  for (const p of N) {
    pruefeNetz(p, p.m);
    assert.ok(p.a[4] > -0.1 && p.a[5] < 1.8 * 1.6, `${p.m}: ${p.a[4]} … ${p.a[5]}`);
  }
  assert.ok(pruefeNetz(M.get('ln_kern:sk'), 'kern').falsch === 0 && M.get('ln_rinde').a[4] < 0);
  assert.ok(M.get('ln_kern:sk').a[4] >= 0.04, 'a dark body never sinks into the ground');
  // no even band: along the line the top goes up and down by half a metre
  const W = L.linie(S), K = M.get('ln_laub:so'), H = new Map();
  for (let i = 0; i < K.pos.length; i += 9) { const k = Math.round(K.pos[i]); H.set(k, Math.max(H.get(k) ?? 0, K.pos[i + 1])); }
  const V = [...H.values()].slice(1, -1);
  assert.ok(Math.max(...V) - Math.min(...V) > 0.5, V.map(v => v.toFixed(2)).join());
  assert.ok(tris(B) < 42000 && W.G > 11, String(tris(B)));
  const lang = GBBAU.build('hecke-frei', { f: { p: S.p.map(q => [q[0] * 3, q[1] * 2]), b: 1.6 }, hecke: 'wild', h: 1.8 });
  assert.ok(tris(lang) < 100000, `${lang.facts.lang} m: ${tris(lang)}`);
});
test('a hedge of cut wood keeps between its stakes and below its height; a band of lavender is plants of the beds', () => {
  const b = 0.9, B = GBBAU.build('hecke-frei', { f: { ...S, b }, hecke: 'benjes', h: 1.05 }), W = L.linie(S), p = linien(B).find(q => q.m === 'ln_rinde' && q.ph === 2);
  let weit = 0, hoch = 0;
  for (let i = 0; i < p.pos.length; i += 9) (weit = Math.max(weit, abstandZug(W, p.pos[i], -p.pos[i + 2]))), (hoch = Math.max(hoch, p.pos[i + 1]));
  assert.ok(weit < b * 0.5 + 0.42, String(weit)); // (only the brushwood's tips stand out)
  assert.ok(hoch > 0.85 && hoch < 1.75, String(hoch));
  assert.ok(pruefeNetz(p, 'benjes').falsch < 0.01 * (p.pos.length / 9) && tris(B) < 36000, String(tris(B)));
  assert.ok(B.parts.some(q => q.ph === 1 && q.bt === 'Hecke'), 'the stakes come first');
  const V = GBBAU.build('hecke-frei', { f: { ...S, b: 0.45 }, hecke: 'lavendel' }), g = V.parts.find(q => q.t === 'gruen');
  assert.ok(g.liste.length > 32 && g.liste.length < 70 && g.liste.every(e => e.art === 'ln_lavendel' && abstandZug(W, e.x, e.y) < 0.12), String(g.liste.length));
  // no two alike: strong and weak ones; through the year buds in June, violet in July, cut in September, never gone
  const H = g.liste.map(e => e.h);
  assert.ok(Math.max(...H) > 1.5 * Math.min(...H) && new Set(H.map(h => h.toFixed(2))).size > 15, H.map(h => h.toFixed(2)).join());
  const n = tag => GBGRUEN.netz(g.liste, { tag, fein: g.fein }), J = n(195), farbe = N => { let v = 0; for (let i = 0; i < N.col.length; i += 4) if (N.col[i + 2] > 1.25 * N.col[i + 1] && N.col[i + 2] > 1.15 * N.col[i]) v++; return v / (N.col.length / 4); };
  for (const tag of [20, 100, 155, 195, 258, 340]) for (const N of [n(tag)]) assert.ok([N.pos, N.nor, N.uv, N.col].every(a => a.every(Number.isFinite)), 'every corner is a number, day ' + tag);
  assert.ok(farbe(J) > 0.12 && farbe(n(20)) < 0.01 && farbe(n(258)) < 0.01, [J, n(20), n(258)].map(N => farbe(N).toFixed(3)).join());
  assert.ok(n(155).idx.length > n(258).idx.length * 1.5 && n(20).idx.length > 9000, 'stalks in June, only the cushions after the cut');
  let spitze = 0;
  for (let i = 1; i < J.pos.length; i += 3) spitze = Math.max(spitze, J.pos[i]);
  assert.ok(spitze > 0.42 && spitze < 0.95 && J.idx.length / 3 < 42000, [spitze, J.idx.length / 3].join());
  for (const X of [B, V]) assert.ok(GBLISTE.summe(X).alles > 40 && Object.keys(X.phasen).length === 2);
});
test('roses on a fence: at every third post, along the fence and over it, never across the gate', () => {
  const W = L.linie(S), q = W.at(6);
  for (const ranke of ['rosen', 'waldrebe']) {
    const ohne = GBBAU.build('zaun-frei', { f: S, zaun: 'lattenzaun', tor: 6 }), B = GBBAU.build('zaun-frei', { f: S, zaun: 'lattenzaun', tor: 6, ranke }), N = linien(B).filter(p => /^ln_(laub|bluet)/.test(p.m));
    assert.ok(B.extra.ranken >= 3 && N.length === 2 && ohne.extra.ranken === undefined, JSON.stringify(B.extra));
    for (const p of N) for (let i = 0; i < p.pos.length; i += 9) {
      const x = p.pos[i], y = -p.pos[i + 2];
      assert.ok(abstandZug(W, x, y) < 0.55 && p.pos[i + 1] < B.o.h * 1.7);
      assert.ok(Math.hypot(x - q.x, y - q.y) > 0.22, 'free way through the gate');
    }
    assert.ok(GBLISTE.summe(B).alles > GBLISTE.summe(ohne).alles);
  }
  assert.equal(GBKAT.opts('zaun-frei', { ranke: 'hopfen' }).ranke, 'ohne');
});

test('roses climb before the fence and hang over it: below its top no leaf grows through the boards', () => {
  const G = { p: [[-4, 0], [4, 0]], b: 0.12 }, B = GBBAU.build('zaun-frei', { f: G, zaun: 'lattenzaun', h: 1.1, ranke: 'rosen' });
  let vorn = 0, hinten = 0, durch = 0;
  for (const p of linien(B).filter(q => q.m === 'ln_laub:so')) for (let i = 0; i < p.pos.length; i += 18) { // a card: two triangles, its middle
    let y = 0, z = 0; for (let j = 0; j < 6; j++) { y -= p.pos[i + j * 3 + 2] / 6; z += p.pos[i + j * 3 + 1] / 6; }
    if (z > 1.05) continue;
    if (y > 0.05) vorn++; else if (y < -0.03) hinten++; else durch++;
  }
  assert.ok(vorn > 200 && hinten > 20 && durch < 0.06 * (vorn + hinten), [vorn, hinten, durch].join());
});

test('grass stands at a fence’s feet where nobody mows: thick at the posts, none in the gate, none if so wished', () => {
  const W = L.linie(S), q = W.at(6);
  for (const zaun of Object.keys(L.ZAEUNE)) {
    const B = GBBAU.build('zaun-frei', { f: S, zaun, tor: 6 }), g = B.parts.filter(p => p.t === 'gruen');
    assert.equal(g.length, 1, zaun);
    assert.ok(g[0].liste.length > W.G * 2 && g[0].liste.every(t => GBGRUEN.ARTEN[t.art] && abstandZug(W, t.x, t.y) < 0.2 && Math.hypot(t.x - q.x, t.y - q.y) > 0.3 && t.h > 0.2), zaun);
    assert.ok(GBGRUEN.netz(g[0].liste, { tag: 165, fein: g[0].fein }).idx.length / 3 < 16000, zaun);
    assert.ok(!GBBAU.build('zaun-frei', { f: S, zaun, tor: 6, saum: 'kahl' }).parts.some(p => p.t === 'gruen'));
  }
  assert.equal(GBKAT.opts('zaun-frei', { saum: 'beton' }).saum, 'gras');
});
test('the options: a gate only as metres along the line, its width within reason, unknown kinds fall back', () => {
  const o = GBKAT.opts('zaun-frei', { zaun: 'gibt-es-nicht', tor: 'x', torw: 9, holz: 'neu' });
  assert.equal(o.zaun, 'kastanie');
  assert.equal(o.tor, undefined);
  assert.equal(o.torw, 1.6);
  assert.equal(o.holz, 'neu');
  assert.equal(GBKAT.opts('zaun-frei', { tor: 3.456 }).tor, 3.46);
  // each kind keeps to its own sizes, whatever the one before it had
  assert.deepEqual([GBKAT.opts('hecke-frei', { hecke: 'buchs', h: 1.8, f: { ...S, b: 1 } })].map(q => [q.h, q.f.b]), [[0.6, 0.5]]);
  assert.equal(GBKAT.opts('zaun-frei', { zaun: 'sichtschutz' }).h, 1.8);
  for (const id of ['hecke-frei', 'zaun-frei', 'mauer-frei']) {
    const K = GBKAT.typ(id).karten;
    assert.ok(K.length >= 3 && new Set(K.map(k => k.name)).size === K.length);
    for (const k of K) {
      const q = GBKAT.opts(id, { ...k.o, f: k.f });
      for (const [a, b] of Object.entries(k.o)) assert.equal(q[a], b, id + ' ' + k.id);
      near(q.f.b, k.f.b);
      assert.ok(k.name.length <= 26 && k.text.length >= 30 && k.text.length <= 110, k.text);
    }
  }
  const T = GBKAT.typ('hecke-frei');
  assert.equal(T.frei, 'linie');
  assert.ok(o.f && o.f.p.length >= 3, 'without a line it has a calm swing of its own');
});
test('the adviser measures a hedge along its whole curve (ThürNRG § 45): the belly near the border counts, not the ends', () => {
  const rand = [[-10, -2], [10, -2], [10, 20], [-10, 20]],
    rat = (o, y = 0) => {
      const B = GBBAU.build('hecke-frei', o);
      return GBREGELN.check([{ id: 1, typ: 'hecke-frei', x: 0, y, az: 90, B, o }], { boundary: rand, buildings: [], paths: [], trees: [] }, { plants: [] });
    },
    bauch = { p: [[-4, 1.6], [0, -1.5], [4, 1.6]], b: 0.5 };
  assert.deepEqual([0.8, 1, 1.4, 1.5, 1.9, 2, 2.5].map(L.heckenAbstand), [0.25, 0.25, 0.5, 0.5, 0.75, 0.75, 1.25]);
  const w = rat({ f: bauch, h: 1.8 }).find(q => q.k === 'hecke-grenze');
  assert.equal(w && w.lvl, 'warn', JSON.stringify(w));
  assert.ok(/0,5 m von der Grenze/.test(w.text) && /0,75 m/.test(w.text), w.text);
  assert.equal(rat({ f: bauch, h: 1.8 }, 2.5).find(q => q.k === 'hecke-grenze'), undefined);
  assert.equal(rat({ f: bauch, h: 1.2 }).find(q => q.k === 'hecke-grenze').lvl, 'hint');
});
test('the adviser about a wall: what it weighs and how it is set; near the border and at the brook a word more, none in the middle', () => {
  const site = { boundary: [[-10, -2], [10, -2], [10, 20], [-10, 20]], buildings: [], paths: [], trees: [], brook: (x, y) => Math.abs(y - 18) },
    rat = (typ, o, y) => GBREGELN.check([{ id: 1, typ, x: 0, y, az: 90, B: GBBAU.build(typ, o), o }], site, { plants: [] }).map(w => w.k).sort();
  const o = { f: { p: [[-4, 0], [0, 0.4], [4, 0]] }, h: 0.9 };
  assert.deepEqual(rat('mauer-frei', o, 8), ['mauer']);
  assert.deepEqual(rat('mauer-frei', o, -1.4), ['mauer', 'mauer-grenze']);
  assert.deepEqual(rat('mauer-frei', o, 15), ['bach', 'mauer']);
  assert.deepEqual(rat('zaun-frei', { ...o, zaun: 'zaun' }, 15), ['bach', 'zaun']);
  assert.ok(!rat('hecke-frei', { ...o, hecke: 'wild', h: 1.8 }, 15).includes('bach'));
});

test('ivy and ferns: close to the wall, never inside it, never in the gap; behind a wall with a bed only on its free side', () => {
  const W = L.linie(S), q = W.at(6), blatt = B => linien(B).filter(p => p.m === 'ln_laub:ef');
  for (const mauer of Object.keys(L.MAUERN)) {
    const B = GBBAU.build('mauer-frei', { f: { ...S, b: 0.6 }, mauer, tor: 6, wuchs: 'efeu' }), N = blatt(B), T = B.extra.dick;
    assert.equal(N.length, 1, mauer);
    let hoch = 0, tief = 0, n = 0;
    for (let i = 0; i < N[0].pos.length; i += 3) {
      const x = N[0].pos[i], z = N[0].pos[i + 1], y = -N[0].pos[i + 2], d = abstandZug(W, x, y);
      assert.ok(d < T / 2 + 0.75 && z > -0.2 && z < B.o.h + 0.5, [mauer, d, z].join());
      assert.ok(Math.hypot(x - q.x, y - q.y) > 0.12, 'the gap stays free');
      hoch = Math.max(hoch, z); n++;
      if (z < B.o.h * 0.6 && d < T / 2 - 0.2 * B.o.h - 0.16) tief++; // (a leaf's corner may reach into a joint)
    }
    assert.ok(hoch > B.o.h * 0.8 && tief < n * 0.02 && n / 3 < 14000, [mauer, hoch, tief, n].join());
    assert.ok(GBLISTE.rows(B).fl.some(z => /^Efeu/.test(z.bez) && z.m2 > 5), mauer);
  }
  // the earth of the bed lies on the left: there no ivy
  const B = GBBAU.build('mauer-frei', { f: { p: [[-4, 0], [4, 0]], b: 0.6 }, mauer: 'hang', hang: 'links', wuchs: 'efeu' });
  let hinten = 0;
  for (const p of blatt(B)) for (let i = 0; i < p.pos.length; i += 3) if (-p.pos[i + 2] > B.extra.dick / 2 + 0.05 && p.pos[i + 1] < B.o.h * 0.7) hinten++;
  assert.equal(hinten, 0);
  // a fence full of ivy keeps its gate free
  const Z = GBBAU.build('zaun-frei', { f: S, zaun: 'maschendraht', tor: 6, ranke: 'efeu' });
  assert.equal(blatt(Z).length, 1);
  for (const p of blatt(Z)) for (let i = 0; i < p.pos.length; i += 3) assert.ok(Math.hypot(p.pos[i] - q.x, -p.pos[i + 2] - q.y) > 0.15);
  assert.equal(blatt(GBBAU.build('mauer-frei', { f: { ...S, b: 0.6 }, wuchs: 'ohne' })).length, 0);
});

test('a seat of oak lies on the sitting wall, inside its breadth, level, one every five metres – and none if so wished', () => {
  for (const [lang, n] of [[2.4, 1], [5, 1], [11, 2]]) {
    const f = { p: [[-lang / 2, 0], [0, 0.25], [lang / 2, 0]], b: 0.5 }, W = L.linie(f), B = GBBAU.build('mauer-frei', { f, mauer: 'sitz', h: 0.45 }), N = linien(B).filter(p => p.m === 'ln_holz');
    assert.equal(N.length, 1);
    let u = 9, o = 0;
    for (let i = 0; i < N[0].pos.length; i += 3) {
      const z = N[0].pos[i + 1];
      u = Math.min(u, z); o = Math.max(o, z);
      assert.ok(abstandZug(W, N[0].pos[i], -N[0].pos[i + 2]) < B.extra.dick / 2 + 0.06);
    }
    assert.ok(u > 0.44 && o < 0.53, [u, o].join());
    // where one sits: on the boards
    assert.ok(B.extra.sitze.length === n && B.extra.sitze.every(q => abstandZug(W, q[0], q[1]) < 0.1 && Math.abs(q[2] - o) < 0.01 && Math.abs(Math.hypot(q[3], q[4]) - 1) < 1e-2), JSON.stringify(B.extra.sitze));
    const z = GBLISTE.rows(B).holz.find(r => /^Sitzbretter/.test(r.bez));
    assert.ok(z && z.len <= 1.65 && z.len > 1.2 && z.n % n === 0 && z.n / n >= 3 && z.n / n <= 4, JSON.stringify(z));
  }
  const f = { p: [[-3, 0], [3, 0]], b: 0.5 };
  assert.ok(!GBBAU.build('mauer-frei', { f, mauer: 'sitz', sitz: 'stein' }).parts.some(p => p.m === 'ln_holz'));
  assert.ok(!GBBAU.build('mauer-frei', { f, mauer: 'trocken' }).parts.some(p => p.m === 'ln_holz'));
});

test('every part and every row of the list belongs to a step that is there, whatever is chosen', () => {
  const da = (B, tag) => {
    const P = new Set(Object.keys(B.phasen).map(Number));
    for (const p of B.parts) assert.ok(P.has(p.ph), `${tag}: part ${p.m} in step ${p.ph} of ${[...P]}`);
    for (const e of B.list) assert.ok(P.has(e.ph), `${tag}: ${e.bez} in step ${e.ph} of ${[...P]}`);
  };
  for (const zaun of ZIDS) for (const x of [{}, { tor: 6 }, { ranke: 'rosen' }, { ranke: 'efeu', saum: 'kahl' }]) da(GBBAU.build('zaun-frei', { f: S, zaun, ...x }), zaun + JSON.stringify(x));
  for (const mauer of MIDS) for (const wuchs of ['ohne', 'viel', 'efeu']) da(GBBAU.build('mauer-frei', { f: { p: [[-2, 0], [2, 0]], b: 0.5 }, mauer, wuchs }), mauer + wuchs);
});
