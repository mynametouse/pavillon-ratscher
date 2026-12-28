// the invented land round the invented gardens (src/grund/ferne/ferne_muster.js): it fits the garden, its road goes on, there are woods, villages, water. docs/planer/ferne.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { FERNEREIN as F } from '../../src/grund/ferne/ferne_rein.js';
import { FERNEDATEN as D } from '../../src/grund/ferne/ferne_daten.js';
import { FERNEDINGE as G } from '../../src/grund/ferne/ferne_dinge.js';
import { FERNEMUSTER as M } from '../../src/grund/ferne/ferne_muster.js';

const { K } = F,
  ende = g => {
    for (let r = g.next(); ; r = g.next()) if (r.done) return r.value;
  },
  bau = name => {
    const P = JSON.parse(readFileSync(new URL(`../../planer/beispiele/${name}.json`, import.meta.url))),
      h0 = GRUND.hoehe(P),
      nah = (x, y) => h0(Math.max(-120, Math.min(120, x)), Math.max(-120, Math.min(120, y))),
      t = performance.now(),
      L = M.mach(P),
      ms = performance.now() - t,
      h = F.hoehen({ nah, felder: L.hoehen }),
      B = [[1024, 512], [512, 2560], [512, 16384]].map(([n, halb]) => { const b = F.bild(n, halb); ende(D.lege(b, L, { paket: P, hoehe: h, nn: P.ort.hoehe })); return b; }); // prettier-ignore
    return { P, L, h, nah, B, ms };
  },
  WELT = Object.fromEntries(['eben', 'hang', 'l-form'].map(n => [n, bau(n)])),
  jede = f => Object.entries(WELT).forEach(([n, w]) => f(w, n)),
  an = (B, x, y) => B.k[Math.floor((y + B.halb) / B.m) * B.n + Math.floor((x + B.halb) / B.m)],
  anteil = (B, ids) => B.k.reduce((s, c) => s + ids.includes(c), 0) / B.k.length;

test('it is there at once, the same every time, another one for another garden, and names no source', () =>
  jede(({ P, L, ms }) => {
    assert.ok(ms < 1500, `${ms} ms`);
    assert.deepEqual(M.mach(P).hoehen, L.hoehen);
    assert.equal(L.quellen.length, 0);
    assert.equal(L.v, D.V);
  }) || assert.notDeepEqual(WELT.eben.L.hoehen[0].z, WELT.hang.L.hoehen[0].z));

test('it goes on as the garden’s own ground begins: no step, no cliff', () =>
  jede(({ h }, n) => {
    for (let k = 0; k < 72; k++) {
      const [c, s] = [Math.cos((k * Math.PI) / 36), Math.sin((k * Math.PI) / 36)];
      for (let r = 125; r < 700; r += 10) {
        const d = Math.abs(h(c * (r + 10), s * (r + 10)) - h(c * r, s * r)) / 10;
        assert.ok(d < (n === 'hang' ? 0.42 : 0.12), `${n}: slope ${d.toFixed(2)} at ${r} m, ${k * 5}°`);
      }
    }
  }));

test('what grows at the near ground’s edge goes on beyond it and ends along no straight line', () =>
  jede(({ B }, n) => {
    const E = [];
    for (let t = -118; t <= 118; t += 4)
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // prettier-ignore
        const da = r => an(B[0], a * r + b * t, b * r + a * t);
        let r = 117;
        if (da(r) !== K.gruen) continue; // (the street)
        while (r < 260 && da(r) === K.gruen) r++;
        E.push(r);
      }
    E.sort((a, b) => a - b);
    const q = f => E[Math.floor(E.length * f)];
    assert.ok(E.length > 180 && q(0.03) > 128 && q(0.9) - q(0.1) > 25, `${n}: ${E.length} places, it ends at ${q(0.03)} … ${q(0.1)} … ${q(0.9)} m`);
  }));

test('hills in Thuringia, hardly any in Brandenburg', () => {
  const spanne = ({ h }) => {
    const L = [];
    for (let y = -6000; y <= 6000; y += 300) for (let x = -6000; x <= 6000; x += 300) L.push(h(x, y));
    return Math.max(...L) - Math.min(...L);
  };
  assert.ok(spanne(WELT.hang) > 90, String(spanne(WELT.hang)));
  assert.ok(spanne(WELT.eben) < 45, String(spanne(WELT.eben)));
});

test('woods, fields, villages and water share the land as they do in the country', () =>
  jede(({ B }, n) => {
    const wald = anteil(B[2], [...F.WALD]),
      ort = anteil(B[2], [K.garten, K.siedlung, K.industrie]);
    assert.ok(wald > 0.12 && wald < 0.55, `${n}: wood ${wald}`);
    assert.ok(ort > 0.008 && ort < 0.12, `${n}: villages ${ort}`);
    assert.ok(anteil(B[1], [K.wasser]) > 0.0005, `${n}: no water at all`);
  }) || assert.ok(anteil(WELT.eben.B[2], [K.wasser]) > 0.01, 'no lakes in Brandenburg'));

test('the road by the garden goes on beyond the near ground, on both sides', () =>
  jede(({ P, B }, n) => {
    const R = P.umgebung.wege.find(w => w.belag === 'asphalt').linie;
    for (const [e, v] of [[R[0], R[1]], [R[R.length - 1], R[R.length - 2]]]) {
      const l = Math.hypot(e[0] - v[0], e[1] - v[1]),
        u = [(e[0] - v[0]) / l, (e[1] - v[1]) / l];
      for (const s of [4, 14, 30, 50]) {
        const [x, y] = [e[0] + u[0] * s, e[1] + u[1] * s];
        let da = false;
        for (let q = -5; q <= 5; q++) da = da || an(B[0], x - u[1] * q, y + u[0] * q) === K.strasse;
        assert.ok(da, `${n}: it ends ${s} m behind ${e}`);
      }
    }
  }));

test('a village begins there: houses on their plots along the streets, a church; none on a road, in the water, in another or on the near ground', () =>
  jede(({ P, L, h, B }, n) => {
    const { nah: N } = L,
      H = [];
    for (let i = 0, r = 0, o = 0; i < N.art.length; i++) {
      const Q = Array.from({ length: N.laenge[r] }, (_, q) => [N.xy[o + 2 * q] * N.mass, N.xy[o + 2 * q + 1] * N.mass]);
      if (N.art[i] === K.dach && N.namen[N.was[i]] !== 'fremd') H.push({ Q, was: N.namen[N.was[i]], x: Q.reduce((s, p) => s + p[0], 0) / Q.length, y: Q.reduce((s, p) => s + p[1], 0) / Q.length });
      for (let k = 0; k < N.ringe[i]; k++, r++) o += 2 * N.laenge[r];
    }
    assert.ok(H.length > 40 && H.length < 700, `${n}: ${H.length} houses`);
    assert.ok(H.some(q => q.was === 'Kirche'), `${n}: no church`);
    const S = F.bild(1024, 1024); // the streets alone
    S.k.fill(K.acker);
    ende(D.lege(S, { ...L, nah: null, grob: L.strassen }));
    for (const q of H) {
      assert.ok(Math.max(Math.abs(q.x), Math.abs(q.y)) > 126, `${n}: on the near ground: ${q.x} ${q.y}`);
      for (const p of [...q.Q, [q.x, q.y]]) assert.ok(![K.strasse, K.wasser].includes(an(S, ...p)), `${n}: ${q.was} on a road or in the water at ${p}`);
    }
    for (let i = 0; i < H.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(H[i].x - H[j].x, H[i].y - H[j].y) > 7, `${n}: one in the other`);
    const Z = ende(G.haeuser({ nah: N, hoehe: h, land: P.ort.bundesland }));
    assert.ok(Z.zahl > H.length * 0.95 && Z.zahl < H.length + 200);
  }));
