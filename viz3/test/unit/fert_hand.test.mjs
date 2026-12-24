// V30: one board by hand (viz3/src/fert/fert_hand.js): every step of today and of the proposals – where the board is, how its form grows, nothing jumps, no finger near a blade
import test from 'node:test';
import assert from 'node:assert/strict';
import { FHANDW } from '../../src/fert/fert_hand.js';
import { FWERDEN } from '../../src/fert/fert_werden.js';
import { FWEGE } from '../../src/fert/fert_wege.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FBLOCK } from '../../src/fert/fert_block.js';
const { abs, hypot, max, min, sin, cos, PI } = Math,
  mix = (a, b, k) => a + (b - a) * k;
const stufe = id => FWEGE.STUFEN.find(q => q.id === id).wege;
const BRETTER = [...FBLOCK.GROESSEN, { l: 300, b: 200, h: 28, rille: false, unten: 'fase' }].map(g => FBRETT.ok(g));
const WEGE = { heute: stufe('heute'), schnell: stufe('schnell') };
const alle = fn => {
  for (const B0 of BRETTER)
    for (const [w, wege] of Object.entries(WEGE)) {
      const B = Object.assign({}, B0, { mehr: wege.zugabe }), // (3 mm to take off, 2 when the band runs straight)
        W = FWERDEN.neu(B),
        S = FHANDW.schritte(B, wege, () => 5);
      for (const s of S) s.glatt = wege.format === 'hobel';
      fn(B, S, W, w);
    }
};
const bei = (B, s, u, W, o) => FHANDW.bild(B, s, u, Object.assign(o || FHANDW.leer(), { W }));

test('today: drum, saw, router, template, tilted saw, 120, water, 150, 240, 320 – in the order he told it', () => {
  const B = BRETTER[1],
    L = FHANDW.schritte(B, WEGE.heute, id => id.length);
  assert.deepEqual(
    L.map(s => s.id),
    [
      'trommel-o',
      'trommel-u',
      'saeumen',
      'fase',
      'rille',
      'schweizer',
      'g120',
      'wasser',
      'trocken',
      'k150',
      'k240',
      'k320',
    ]
  );
  assert.ok(L.every(s => s.d > 1 && s.min > 0 && s.text && s.tun && s.kap === 'hand'));
  const d = L.reduce((n, s) => n + s.d, 0);
  assert.ok(d > 45 && d < 85, `${d} seconds`);
  // the minutes of the sanding are shared out, none is lost
  const k = L.filter(s => /^k\d/.test(s.id)).reduce((n, s) => n + s.min, 0);
  assert.ok(abs(k - 'fein'.length) < 1e-9);
  // the proposals: no trimming when the block was planed, no 320, the template and the sled
  const Q = FHANDW.schritte(B, WEGE.schnell, () => 1),
    von = id => Q.find(s => s.id === id);
  assert.ok(!von('saeumen') && !von('k320') && von('rille').rahmen && von('schweizer').lade && von('wasser').spitzen);
  assert.equal(von('trommel-o').serie, 2);
  assert.ok(/40er/.test(von('trommel-o').tun) && /120/.test(von('trommel-u').tun), 'which belts');
  assert.ok(/zwei 80er/i.test(L[0].tun));
  assert.ok(von('g120').rand && von('k240').letzt);
  // without a groove and with a plain edge below neither template nor tilted blade
  const O = FHANDW.schritte(BRETTER[3], WEGE.heute, () => 1).map(s => s.id);
  assert.ok(!O.includes('rille') && !O.includes('schweizer'));
  for (const s of [...L, ...Q])
    assert.ok(!/[–—]/.test(s.text + s.tun) && s.tun.length < 92 && s.text.length < 44, `${s.id}: ${s.tun.length}`);
});

test('the board only gets smaller, from the blank to the finished measures; each step begins as the last one ended', () => {
  alle((B, S, W, w) => {
    const R = FBRETT.roh(B);
    let alt = null;
    const wert = F => [
      F.dick,
      ...F.raus.map((r, j) => r * (1 - F.saum[j])),
      1 - F.fase,
      1 - F.rille,
      ...F.bevel.map(v => 1 - v),
    ];
    for (const s of S)
      for (let i = 0; i <= 200; i++) {
        const o = bei(B, s, i / 200, W),
          v = wert(o.form);
        assert.ok(v.every(Number.isFinite), `${w} ${s.id}`);
        if (alt)
          for (const [k, q] of v.entries())
            assert.ok(q <= alt[k] + 1e-9, `${w} ${s.id} ${i}: ${k} grows from ${alt[k]} to ${q}`);
        if (!alt) assert.equal(o.form.dick, R.h);
        alt = v;
      }
    assert.ok(abs(alt[0] - B.h) < 1e-9, `${alt[0]} ${B.h}`);
    assert.ok(alt.slice(5).every((v, i) => v === 0 || (i === 1 && !B.rille)), JSON.stringify(alt)); // prettier-ignore
    if (WEGE[w].format !== 'hobel') assert.ok(alt.slice(1, 5).every(v => v === 0));
  });
});

test('nothing jumps: the board, the sled, the fence and the tool go their way step by step', () => {
  alle((B, S, W, w) => {
    for (const s of S) {
      let a = null;
      const n = Math.round(s.d * 120); // 120 pictures a second
      for (let i = 0; i <= n; i++) {
        const o = bei(B, s, i / n, W),
          q = [
            ...o.p,
            o.lade ?? 0,
            o.zaun ?? 0,
            o.zeug.art ? o.zeug.x / 1000 : 0,
            o.zeug.art ? o.zeug.y / 1000 : 0,
            o.zeug.z || 0,
          ];
        if (a) {
          const weit = hypot(...q.map((v, k) => v - a.q[k]));
          assert.ok(weit < 0.06, `${w} ${B.l} ${s.id} ${(i / n).toFixed(3)}: ${weit.toFixed(3)} m in one picture`);
          const dreh = abs(o.az - a.az) + abs(o.roll - a.roll);
          assert.ok(dreh < 0.12, `${w} ${s.id} ${(i / n).toFixed(3)}: turns by ${dreh.toFixed(2)}`);
        }
        a = { q, az: o.az, roll: o.roll };
      }
    }
  });
});

test('at the drum sander the wood lies on its belt while it goes through, and passes the machine at its right end', () => {
  alle((B, S) => {
    const R = FBRETT.roh(B),
      l2 = R.l / 2000,
      b2 = R.b / 2000,
      T = FHANDW.TR;
    for (const s of S.filter(q => q.wo === 'trommel' && !q.serie))
      for (let i = 0; i <= 600; i++) {
        const o = bei(B, s, i / 600);
        const [x, y, z] = o.p,
          unterHaube = abs(y) < l2 + T.haube;
        if (abs(z - T.z) < 1e-6) {
          assert.ok(x + b2 < T.x + 0.32 && x - b2 > T.x - 0.32);
          continue;
        }
        // in the air: beside the machine (57 cm from its middle) or over its hood (up to 1.12 m)
        if (unterHaube) assert.ok(x + b2 < -0.57 || z - (o.roll ? b2 : 0) > 1.12 || z > 1.12, `${s.id} ${i} at ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`); // prettier-ignore
      }
  });
});

test('board after board: every row is one pass further, laid on and taken off beside the one who stands there', () => {
  for (const n of [6, 8]) {
    const L = Array.from({ length: n + 1 }, (_, j) => FHANDW.eben(j, n));
    assert.ok(L[0] === 0 && abs(L[n] - 1) < 1e-9 && L.every((v, i) => !i || v > L[i - 1]), L.join());
  }
  for (const B of BRETTER) {
    const s = FHANDW.schritte(B, WEGE.schnell, () => 5).find(q => q.id === 'trommel-o'),
      Q = bei(B, s, 0.5, FWERDEN.neu(B)).reihe,
      w = [0, 0, 0];
    let alt = null;
    for (let i = 0; i <= 400; i++) {
      const y = mix(Q.ein + Q.l, -Q.ein - Q.l, i / 400),
        r = FHANDW.neben(Q, y, w);
      if (abs(y) <= Q.ein) assert.ok(r === 0 && w[0] === 0 && abs(w[1] - y) < 1e-9 && w[2] === 0);
      if (alt) assert.ok(hypot(w[0] - alt[0], w[1] - alt[1], w[2] - alt[2]) < 0.02, 'jumps at ' + y);
      alt = w.slice();
      // the edges of the row: in front of the machine's housing, and not in him who stands 94 cm from its middle (his front some 13 cm before that, 20 cm to either side)
      const x = [FHANDW.TR.x + w[0] - (Q.q * Q.b) / 2, FHANDW.TR.x + w[0] + (Q.q * Q.b) / 2],
        v = [abs(w[1]) - Q.l / 2, abs(w[1]) + Q.l / 2];
      if (r > 0.3) assert.ok(v[0] > 0.215, 'in the hood ' + v);
      if (x[1] > FHANDW.TR.x - 0.2) assert.ok(v[1] < 0.94 - 0.13 + 0.05, `${B.l} in his belly: ${x} ${v}`);
    }
    assert.ok(
      bei(B, s, 0.95, FWERDEN.neu(B)).reihe.weg && !bei(B, s, 0.2, FWERDEN.neu(B)).reihe.weg,
      'the first ones lie on the pile again'
    );
  }
});

test('at the table saw the sawn side runs along the blade, the board lies to the right of it, by sled or along the fence', () => {
  alle((B, S, W, w) => {
    for (const s of S.filter(q => q.wo === 'saege')) {
      const e = s.id === 'schweizer' ? B.tief / 1000 / Math.tan((B.winkel * PI) / 180) : 0;
      const seiten = new Set();
      for (let i = 0; i <= 800; i++) {
        const u = i / 800,
          o = bei(B, s, u, W),
          j = min(3, Math.floor(u * 4)),
          v = u * 4 - j;
        if (v < 0.26 || v > 0.84) continue;
        seiten.add(j);
        // the corners of the finished outline in the saw's frame
        const E = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const x = (a * B.l) / 2000, y = (b * B.b) / 2000; return [o.p[0] + x * cos(o.az) - y * sin(o.az), o.p[1] + x * sin(o.az) + y * cos(o.az)]; }); // prettier-ignore
        const X = E.map(q => q[0]);
        // its edge stands over the blade's line at the table by what is cut away there
        assert.ok(abs(max(...X) - e) < 1e-6, `${w} ${s.id} side ${j}: ${X}`);
        if (o.zaun !== null) assert.ok(abs(min(...X) - o.zaun) < 1e-6, `${w}: the fence is at its other side`);
        // it is side j that lies there: its middle is nearest to the blade
        const M = [[0, 1], [-1, 0], [0, -1], [1, 0]][j], mx = (M[0] * B.l) / 2000, my = (M[1] * B.b) / 2000; // prettier-ignore
        const x = o.p[0] + mx * cos(o.az) - my * sin(o.az);
        assert.ok(abs(x - e) < 1e-6, `${s.id} side ${j} is not at the blade: ${x}`);
        assert.ok(o.form[s.id === 'schweizer' ? 'bevel' : 'saum'][(j + 1) % 4] === (j === 3 ? 1 : 0));
        assert.ok(s.id === 'schweizer' ? o.kipp < -0.5 : o.kipp === 0, 'it leans away from the board');
      }
      assert.equal(seiten.size, 4);
    }
  });
});

test('hand tools: the router stands on the board or on the template, sander and sponge stay over the face, chips fly from the cutter', () => {
  alle((B, S, W) => {
    const h = B.h / 1000;
    for (const s of S.filter(q => q.wo === 'tisch'))
      for (let i = 0; i <= 400; i++) {
        const o = bei(B, s, i / 400, W),
          Z = o.zeug;
        if (!Z.art) continue;
        assert.ok(Z.z >= -1e-9 && Z.z < h + 0.13, `${s.id}: ${Z.z}`);
        assert.ok(abs(Z.x) < B.l / 2 + 150 && abs(Z.y) < B.b / 2 + 60, `${s.id}: ${Z.x} ${Z.y}`);
        if (o.span) assert.ok(hypot(o.span[0] * 1000 - Z.x, o.span[1] * 1000 - Z.y) < 8 && Z.an > 0.9);
        if (o.form.rille > 0 && o.form.rille < 1 && s.id === 'rille') assert.ok(o.schablone && abs(o.schablone.x) + abs(o.schablone.y) < 1e-9 && abs(Z.z - h - 0.012) < 1e-9); // prettier-ignore
      }
  });
});

test('the lanes cover the whole face', () => {
  for (const B of BRETTER)
    for (const Q of [FHANDW.schleifbahn(B), FHANDW.wasserbahn(B)])
      for (let x = -B.l / 2 + 3; x < B.l / 2; x += 12)
        for (let y = -B.b / 2 + 3; y < B.b / 2; y += 12) {
          let d = 1e9;
          for (let i = 1; i < Q.P.length; i++) {
            const [a, b] = [Q.P[i - 1], Q.P[i]],
              t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1))); // prettier-ignore
            d = min(d, hypot(x - a[0] - t * (b[0] - a[0]), y - a[1] - t * (b[1] - a[1])));
          }
          assert.ok(d < Q.w / 2 + 3, `${B.l}: ${x} ${y} stays ${d}`);
        }
});
