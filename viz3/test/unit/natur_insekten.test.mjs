// natur-insekten: who hums when, and how each kind flies (tiere/insekten_rein.js). Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBSTAUDEBAU } from '../../src/gbau/gb_staude_bau.js';
import { INSREIN } from '../../src/tiere/insekten_rein.js';

const { ARTEN, aktiv, klima, lockt, neu, schritt, istFalter, laut, doppler, WELLEN, drin, verstellt } = INSREIN;
const L = (doy, o = {}) => ({ doy, el: 50, T: 20, regen: 0, wind: 1, wolken: 0, ...o });
const TAGS = ['biene', 'hummel', 'schwebfliege', ...Object.keys(ARTEN).filter(istFalter)];
function zufall(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// a bed of blossoms, some of them faces that stand upright
function welt(seed, n = 50) {
  const R = zufall(seed),
    orte = [];
  for (let i = 0; i < n; i++) {
    const w = R() * 6.283;
    orte.push({
      x: R() * 6 - 3,
      y: R() * 6 - 3,
      z: 0.3 + R() * 0.4,
      n: i % 2 ? [0, 0, 1] : [Math.cos(w), Math.sin(w), 0],
      r: 0.01,
    });
  }
  return {
    R,
    orte,
    boden: () => 0,
    beob: [0, 0, 1.6],
    wind: [0.3, 0.1],
    sonne: [0.3, -0.6, 0.74],
    weg: [-0.7, 0.7, 0],
    stoert: () => false,
    wahl(a, weit) {
      const f = orte.filter(o => !o.frei && o !== a.site);
      f.sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y));
      return f[Math.floor(R() * (weit ? f.length : 5))] || null;
    },
  };
}

test('nobody in winter but the winter gnats on a mild, sunny, still day; nobody in the rain, no day insect at night', () => {
  for (const d of [1, 20, 40, 325, 345, 365]) {
    for (const id of Object.keys(ARTEN))
      for (const el of [50, 14, 0, -20])
        if (id !== 'wintermuecke' || el !== 14)
          assert.equal(aktiv(id, L(d, { T: 12, el })), 0, id + ' day ' + d + ', sun ' + el);
    const m = o => aktiv('wintermuecke', L(d, { T: 7, el: 14, wind: 0.5, wolken: 0, ...o }));
    assert.ok(m() > 0.9, 'day ' + d);
    assert.ok(m({ T: 4.5 }) > 0.1 && m({ T: 4.5 }) < 0.7);
    assert.equal(m({ T: 3.4 }), 0, 'a cold day stays a still one');
    assert.equal(m({ regen: 0.6 }), 0);
    assert.equal(m({ wind: 4 }), 0);
    assert.equal(m({ wolken: 1 }), 0, 'they want the sun');
  }
  assert.equal(aktiv('wintermuecke', L(170, { T: 6, el: 14 })), 0, 'not in summer');
  for (const id of TAGS) {
    assert.equal(aktiv(id, L(175, { regen: 0.8 })), 0, id + ' in the rain');
    assert.equal(aktiv(id, L(175, { el: -8 })), 0, id + ' at night');
  }
});

test('bees from about ten degrees, bumblebees earlier; both on a June day', () => {
  assert.equal(aktiv('biene', L(120, { T: 8 })), 0);
  assert.ok(aktiv('biene', L(120, { T: 11.5 })) > 0.05);
  assert.ok(aktiv('biene', L(120, { T: 11.5 })) < aktiv('biene', L(120, { T: 16 })));
  assert.ok(aktiv('hummel', L(120, { T: 8 })) > 0.3);
  for (const id of ['biene', 'hummel', 'schwebfliege']) assert.ok(aktiv(id, L(160)) > 0.95, id);
});

test('each butterfly in its own weeks; wind and clouds keep them down', () => {
  assert.ok(aktiv('zitronenfalter', L(95, { T: 15 })) > 0.8);
  assert.ok(aktiv('pfauenauge', L(155)) < 0.1);
  assert.ok(aktiv('pfauenauge', L(215)) > 0.9);
  assert.ok(aktiv('blaeuling', L(160)) > 0.9);
  assert.ok(aktiv('weissling', L(210, { wind: 8 })) < 0.25);
  assert.ok(aktiv('fuchs_kl', L(210, { wolken: 1 })) < 0.35);
});

test('a usual temperature: cold in January, warm in July, the afternoon warmer than the morning', () => {
  assert.ok(klima(15, 720) < 5);
  assert.ok(klima(200, 900) > 21 && klima(200, 900) < 28);
  assert.ok(klima(105, 720) > 9 && klima(105, 720) < 16);
  for (const d of [20, 110, 200, 290]) assert.ok(klima(d, 900) > klima(d, 300) + 3, 'day ' + d);
  for (let d = 1; d < 366; d += 7) for (let m = 0; m < 1440; m += 60) assert.ok(Number.isFinite(klima(d, m)));
  // no jump over midnight
  assert.ok(Math.abs(klima(180, 1439) - klima(181, 0)) < 0.3);
});

test('what blooms draws them differently: lavender the bees, a begonia nobody, yarrow the hoverflies', () => {
  assert.ok(lockt('lavendel', 'biene') > 0.9 && lockt('begonie', 'biene') < 0.05);
  assert.ok(lockt('schafgarbe', 'schwebfliege') > lockt('schafgarbe', 'biene'));
  assert.ok(lockt('sommerflieder', 'pfauenauge') > lockt('sommerflieder', 'biene'));
  assert.equal(lockt('apfel-topaz', 'biene'), 1);
});

test('they fly: finite, above the ground, never faster than their kind, and they come to the blossoms', () => {
  for (const id of TAGS)
    for (const seed of [3, 11]) {
      const W = welt(seed),
        a = neu(id, 3, 2, 1.4, W.R),
        A = ARTEN[id];
      let sitzt = 0,
        vm = 0,
        blueten = 0;
      for (let i = 0; i < 60 * 60 && !a.weg; i++) {
        schritt(a, 1 / 60, W);
        const v = Math.hypot(a.vx, a.vy, a.vz);
        assert.ok([a.x, a.y, a.z, v, ...a.f, ...a.u, a.fl].every(Number.isFinite), id + ' finite');
        assert.ok(a.z > 0, id + ' above the ground');
        assert.ok(Math.abs(Math.hypot(...a.f) - 1) < 1e-6 && Math.abs(Math.hypot(...a.u) - 1) < 1e-6, id + ' axes');
        assert.ok(Math.abs(a.f[0] * a.u[0] + a.f[1] * a.u[1] + a.f[2] * a.u[2]) < 1e-6, id + ' square');
        vm = Math.max(vm, v);
        if (a.st === 'sitz') {
          sitzt++;
          const o = a.site;
          assert.ok(o, id + ' sits on something');
          assert.ok(Math.hypot(a.x - o.x, a.y - o.y, a.z - o.z) < 0.06, id + ' sits at its blossom');
        }
        blueten = Math.max(blueten, a.blueten);
      }
      assert.ok(vm < A.v * 1.8 + 1.2, id + ' speed ' + vm);
      assert.ok(blueten >= 1 && sitzt > 60, id + ' visits blossoms: ' + blueten + ', sat ' + sitzt);
    }
});

test('the flight is the kind’s own: a hoverfly stands still and shoots away, a butterfly tumbles', () => {
  const W = welt(5),
    h = neu('schwebfliege', 0, 0, 1, W.R);
  let still = 0,
    steht = 0,
    schnell = 0;
  for (let i = 0; i < 60 * 40 && !h.weg; i++) {
    schritt(h, 1 / 60, W);
    const v = Math.hypot(h.vx, h.vy, h.vz);
    if (h.st === 'steht') {
      steht++;
      if (v < 0.12) still++;
    }
    if (v > 1.5) schnell++;
  }
  assert.ok(steht > 300 && still / steht > 0.9, 'stands still ' + still + ' of ' + steht);
  assert.ok(schnell > 10, 'and shoots away ' + schnell);
  // a butterfly: up and down again and again, never on a straight line
  const f = neu('weissling', 3, 3, 1.2, W.R);
  let wechsel = 0,
    alt = 0,
    flug = 0;
  for (let i = 0; i < 60 * 30 && !f.weg; i++) {
    schritt(f, 1 / 60, W);
    if (f.st !== 'flug') continue;
    flug++;
    const s = Math.sign(f.vz);
    if (s && s !== alt) wechsel++;
    alt = s;
  }
  assert.ok(wechsel / (flug / 60) > 1, 'turns up and down ' + (wechsel / (flug / 60)).toFixed(2) + ' times a second');
});

test('a long frame flies like short ones: nothing leaps', () => {
  for (const id of TAGS) {
    const W = welt(9),
      a = neu(id, 1, 1, 1, W.R);
    let x = a.x,
      y = a.y,
      z = a.z;
    for (let i = 0; i < 400 && !a.weg; i++) {
      schritt(a, 0.1, W);
      assert.ok(Math.hypot(a.x - x, a.y - y, a.z - z) < (ARTEN[id].v * 1.8 + 1.2) * 0.12, id + ' leaps');
      x = a.x;
      y = a.y;
      z = a.z;
    }
  }
});

test('a house is flown round or over, never through', () => {
  // a hut of 4 × 3 m, turned by 30 degrees, in the middle of the flowers
  const w = Math.PI / 6,
    H = [{ x: 0, y: 0, c: Math.cos(w), s: Math.sin(w), hx: 2, hy: 1.5, z0: -1, z1: 2.8 }];
  assert.ok(drin(0, 0, 1, H) && !drin(0, 0, 3, H) && !drin(3, 0, 1, H));
  assert.ok(verstellt(-4, 0, 4, 0, 1, H), 'the hut stands between');
  assert.ok(!verstellt(-4, 0, 4, 0, 3.2, H), 'above the roof the way is free');
  assert.ok(!verstellt(-4, 3.4, 4, 3.4, 1, H), 'beside it too');
  for (const id of TAGS) {
    const W = welt(21, 80);
    W.haus = H;
    for (const o of W.orte) {
      // (the flowers stand outside)
      o.x += Math.sign(o.x) * 2.6;
      o.y += Math.sign(o.y) * 2.6;
    }
    const a = neu(id, 4, 4, 1.2, W.R);
    for (let i = 0; i < 60 * 60 && !a.weg; i++) {
      schritt(a, 1 / 60, W);
      assert.ok(!drin(a.x, a.y, a.z, H), id + ' in the hut at ' + [a.x, a.y, a.z].map(v => v.toFixed(2)));
    }
  }
});

test('the sound: softer with the distance, gone after five metres, higher when it comes', () => {
  assert.ok(laut(0.2) > laut(1) && laut(1) > laut(2) && laut(2) > laut(4));
  assert.equal(laut(5.1), 0);
  assert.ok(laut(0.05) < 0.25, 'never loud');
  assert.ok(doppler(4) > 1.02 && doppler(-4) < 0.98 && doppler(0) === 1);
  for (const [k, w] of Object.entries(WELLEN)) assert.ok(w.o.length >= 6 && Math.max(...w.o) <= 1, k);
  assert.ok(ARTEN.hummel.hz < ARTEN.biene.hz);
});

test('every kind has its page in the book: a name, one plain sentence, where and when', () => {
  for (const [id, A] of Object.entries(ARTEN)) {
    for (const k of ['name', 'latin', 'text', 'wo', 'wann'])
      assert.ok(typeof A[k] === 'string' && A[k].length > 3, id + '.' + k);
    assert.ok(A.text.length < 130 && /[.!]$/.test(A.text), id + ': ' + A.text);
  }
});

test('the perennials of the beds: every kind that opens its flowers says where they are, on the plant, and the insects know it by name', () => {
  // (gbau/gb_staude_bau.js; gb_staude.js hands the flowers of its fine models on as geometry.userData.blueten, under these names)
  let arten = 0;
  for (const art of Object.keys(GBSTAUDEBAU.ARTEN)) {
    let M = null;
    for (let tag = 105; tag < 270; tag += 15) {
      const q = GBSTAUDEBAU.modell(art, 0, { tag }, 1);
      if (q && q.blueten.length > (M ? M.blueten.length : 0)) M = q;
    }
    if (!M) continue;
    arten++;
    assert.ok(INSREIN.kennt(art), `${art}: no insect knows it (LOCKT in tiere/insekten_rein.js)`);
    for (const b of M.blueten.slice(0, 24)) {
      assert.ok(b.r > 0.003 && b.r < 0.08 && Math.abs(Math.hypot(...b.n) - 1) < 1e-6, `${art}: ${JSON.stringify(b)}`);
      let d = 1e9;
      for (let i = 0; i < M.n; i++)
        d = Math.min(d, Math.hypot(M.pos[i * 3] - b.x, M.pos[i * 3 + 1] - b.y, M.pos[i * 3 + 2] - b.z));
      assert.ok(d < 0.06, `${art}: a flower ${d.toFixed(2)} m off the plant`);
    }
  }
  assert.ok(arten >= 60, `${arten} kinds in flower`);
  // whoever they come for: bees to lavender and catmint, butterflies to the vervain, the hoverflies to yarrow – the white ones like the others
  assert.ok(
    lockt('lavendel', 'biene') > 0.9 &&
      lockt('eisenkraut', 'pfauenauge') > 0.9 &&
      lockt('schafgarbe', 'schwebfliege') > 0.9
  );
  for (const art of ['salbei', 'aster', 'schafgarbe'])
    for (const id of ['biene', 'weissling', 'schwebfliege']) assert.equal(lockt(art + '_weiss', id), lockt(art, id));
  assert.equal(lockt('t_minze', 'biene'), lockt('minze', 'biene'));
  assert.ok(!INSREIN.kennt('gibt_es_nicht') && lockt('gibt_es_nicht', 'biene') > 0);
});

test("a plant's picture is looked for where the flowers' own program has it on the sheet, in every layout of it", () => {
  // (the program's lines themselves, bewuchs/bw_blume.js flBlatt, read as they stand: once the sheet was laid out anew and the insects found no flower)
  const T = fs.readFileSync(new URL('../../src/bewuchs/bw_blume.js', import.meta.url), 'utf8'),
    i = T.indexOf('vec2 flBlatt( float cell, vec2 c ) {'),
    k = T.slice(T.indexOf('{', i) + 1, T.indexOf('\n}', i)).replace(/\bfloat (\w+) =/g, 'const $1 =');
  assert.ok(i > 0, 'the program says where a cell lies');
  const flBlatt = new Function('cell', 'c', 'uFlRows', 'vec2', 'step', k),
    vec2 = (x, y) => ({ x, y }),
    step = (e, x) => (x < e ? 0 : 1);
  for (const rows of [0, 16, 24])
    for (let c = 0; c < (rows === 16 ? 128 : 192); c++) {
      const [sp, ze, s, z] = INSREIN.zelle(c, rows);
      for (const [x, y] of [
        [0.5, 0.5],
        [0.1, 0.9],
      ]) {
        const q = flBlatt(c, vec2((c % 8) + x, (c >> 3) + y), rows, vec2, step);
        assert.ok(
          Math.abs(q.x - (s + x) / sp) < 1e-9 && Math.abs(1 - q.y - (z + y) / ze) < 1e-9,
          `cell ${c}, ${rows} rows: ${q.x} ${1 - q.y}`
        );
      }
    }
});

test("tall plants right before the eye are not drawn, small ones are: the insects go by the very line of the flowers' own program", () => {
  // (bewuchs/bw_blume.js flPlant; if the line goes or changes, INSREIN.linse has to follow: bees sat on nothing for who knelt beside them)
  const T = fs.readFileSync(new URL('../../src/bewuchs/bw_blume.js', import.meta.url), 'utf8'),
    m =
      /distance\( cameraPosition, vec3\( q\.x, zr \+ 0\.5 \* hf, - q\.y \) \) < ([\d.]+) \* smoothstep\( ([\d.]+), ([\d.]+), hf \)/.exec(
        T
      );
  assert.ok(m, 'the program leaves out what stands tall right before the lens');
  const [nah, von, bis] = m.slice(1).map(Number),
    regel = h => {
      const k = Math.min(1, Math.max(0, (h - von) / (bis - von)));
      return nah * k * k * (3 - 2 * k);
    };
  for (let h = 0; h < 1.8; h += 0.01) assert.ok(Math.abs(INSREIN.linse(h) - regel(h)) < 1e-9, `at ${h} m`);
  // who kneels down: a daisy (10 cm), clover (15 cm) and all of a hand's length stay, however near one comes
  for (const h of [0.05, 0.1, 0.15, 0.2])
    assert.ok(!INSREIN.vorLinse([3, -7, h], { fx: 3, fy: -7, fz: h / 2, fh: h }), `${h} m tall, right at the eye`);
  const R = zufall(5);
  let weg = 0,
    da = 0;
  for (let i = 0; i < 20000; i++) {
    const hf = 0.02 + R() * 1.4,
      zr = R() * 0.8 - 0.4,
      o = { fx: 3, fy: -7, fz: zr + 0.5 * hf, fh: hf },
      b = [3 + (R() - 0.5) * 2, -7 + (R() - 0.5) * 2, zr + R() * 1.6],
      fehlt = Math.hypot(b[0] - 3, b[1] + 7, b[2] - zr - 0.5 * hf) < regel(hf);
    assert.equal(INSREIN.vorLinse(b, o, 0), fehlt, JSON.stringify([b, o]));
    // (and a hand's breadth earlier, so that nobody is seen sitting on nothing)
    if (fehlt) assert.ok(INSREIN.vorLinse(b, o));
    if (fehlt) weg++;
    else da++;
  }
  assert.ok(weg > 1000 && da > 1000, `${weg} ${da}`);
  // beds, shrubs and trees are always drawn
  assert.ok(!INSREIN.vorLinse([0, 0, 0], { x: 0, y: 0, z: 0 }));
});

test('who kneels down among the flowers: on clover the bee stays and is seen, from a tall one it flies on, and nobody goes where no flower is drawn', () => {
  for (const id of [
    'biene',
    'hummel',
    'mauerbiene',
    'wespe',
    'schwebfliege',
    'marienkaefer',
    'weissling',
    'blaeuling',
    'pfauenauge',
    'pracht',
  ]) {
    const R = zufall(11),
      orte = Array.from({ length: 80 }, (_, i) => {
        const x = R() * 4 - 2,
          y = R() * 4 - 2,
          h = i % 2 ? 0.05 + R() * 0.15 : 0.45 + R() * 0.6;
        return { x, y, z: h, n: [0, 0, 1], r: 0.004, oben: 1, frei: 0, w: 0, fx: x, fy: y, fz: h / 2, fh: h };
      }),
      auge = [9, 9, 1.6],
      vorn = o => INSREIN.vorLinse(auge, o),
      wahl = a => {
        const F = orte.filter(o => !o.frei && o !== a.site && !vorn(o));
        return F[Math.floor(R() * F.length)] || null;
      },
      W = {
        R,
        boden: () => 0,
        beob: auge,
        blick: [0, 1, 0],
        v: 0,
        wind: [0, 0],
        sonne: [0.3, -0.6, 0.74],
        weg: [-0.7, 0.7, 0],
        haus: [],
        stoert: () => false,
        paar: () => null,
        vorn,
        wahl,
        halm: wahl,
      };
    let hoch = 0,
      klein = 0;
    for (let k = 0; k < 40; k++) {
      const a = neu(id, R() * 4 - 2, R() * 4 - 2, 0.9, R);
      for (let t = 0; t < 60 && !a.weg && !['sitz', 'steigt'].includes(a.st); t += 0.05) schritt(a, 0.05, W);
      if (a.weg || !a.site) continue;
      // down beside it, the eye two hands' breadths off; it would have sat there for a while yet
      const s = a.site;
      a.t = 3;
      auge[0] = s.fx + 0.25;
      auge[1] = s.fy;
      auge[2] = s.fz + 0.1;
      for (let i = 0; i < 16 && !a.weg; i++) schritt(a, 0.05, W);
      if (s.fh > 0.4) {
        hoch++;
        assert.ok(a.site !== s, `${id}: still on a tall one that is not drawn (${a.st})`);
      } else {
        klein++;
        assert.ok(a.site === s, `${id}: chased off a small one (${a.st})`);
      }
      for (let i = 0; i < 300 && !a.weg; i++) {
        schritt(a, 0.05, W);
        assert.ok(!a.site || !vorn(a.site), `${id}: on its way to a flower that is not drawn (${a.st})`);
      }
      INSREIN.frei(a);
      auge[0] = auge[1] = 9;
    }
    assert.ok(hoch >= 6 && klein >= 6, `${id}: ${hoch} times on a tall one, ${klein} times on a small one`);
  }
});

test("the two cards of a lawn flower: the picture runs on each of them as the flowers' own program turns it", () => {
  // bewuchs/bw_blume.js: a = ( aQ.z + th ) · π, dir = ( cos a, sin a ); aQ.z >= 1: dir = ( − dir.y, dir.x ); aQ.z = card (0, 1) + rot / 2
  const dir = (z, th) => {
    const a = (z + th) * Math.PI,
      d = [Math.cos(a), Math.sin(a)];
    return z >= 1 ? [-d[1], d[0]] : d;
  };
  for (const [rot, th] of [
    [0.1, 0.3],
    [0.9, 0.77],
    [0.45, 0.02],
  ])
    for (const s of [0, 1]) {
      const u = dir(rot * 0.5, th),
        soll = dir(s + rot * 0.5, th),
        ist = INSREIN.karte(u[0], u[1], s);
      assert.ok(Math.hypot(soll[0] - ist[0], soll[1] - ist[1]) < 1e-9, 'card ' + s + ': ' + ist + ' for ' + soll);
    }
});

test("bees in today's trees: on the outside of the crown, where the blossom is, high enough and not above it", () => {
  for (const t of [
    { x: 3, y: -8, h: 5.5, r: 2.4 },
    { x: -11, y: 2, h: 3.2, r: 1.3 },
    { x: 7, y: 7, h: 1.6, r: 0.8 },
  ]) {
    const richtung = new Set();
    for (let i = 0; i < 42; i++) {
      const [x, y, z, n] = INSREIN.krone(t, i),
        d = Math.hypot(x - t.x, y - t.y);
      assert.ok(d < t.r && d > t.r * 0.25, 'tree ' + t.h + ' m, ' + d.toFixed(2) + ' of ' + t.r);
      assert.ok(z < t.h && z > Math.min(1.4, t.h * 0.3), 'at ' + z.toFixed(2) + ' of ' + t.h);
      assert.ok((x - t.x) * n[0] + (y - t.y) * n[1] > 0 && n[2] > 0, 'it looks outwards');
      richtung.add(Math.floor(((Math.atan2(y - t.y, x - t.x) + Math.PI) / (2 * Math.PI)) * 4) % 4);
    }
    assert.equal(richtung.size, 4, 'all round the crown');
  }
  // the garden's list of trees is handed over (garden/trees.js), under the name asked for (tiere/insekten_orte.js)
  const lies = f => fs.readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
  assert.match(lies('garden/trees.js'), /export const BAUMLISTE = \[\];\s*window\.BAUMLISTE = BAUMLISTE;/);
  assert.match(lies('tiere/insekten_orte.js'), /window\.BAUMLISTE/);
});

test('the insect hotel one builds: reeds and holes inside their fields, on its open side, no new material, not too many', () => {
  for (const w of [0.5, 0.7, 1]) {
    const B = GBBAU.build('insektenhotel', { w }),
      L = B.parts.filter(p => p.bt === 'Löcher'),
      rest = new Set(B.parts.filter(p => p.bt !== 'Löcher').map(p => p.m)),
      innen = B.foot.hx - 0.06;
    assert.ok(L.length > 120 && L.length < 520, w + ' m: ' + L.length + ' parts');
    assert.deepEqual(
      [...new Set(L.map(p => p.m))].filter(m => !rest.has(m)),
      [],
      'materials the hotel has anyway'
    );
    const f = B.parts.filter(p => p.bt === 'Füllung').map(p => p.a),
      z0 = Math.min(...f.map(a => a[4])),
      z1 = Math.max(...f.map(a => a[5]));
    for (const p of L) {
      assert.ok(Math.abs(p.c[0]) + p.r < innen + 1e-6, 'beside the box: ' + p.c + ' at ' + w);
      assert.ok(p.c[2] - p.r > z0 - 1e-3 && p.c[2] + p.r < z1 + 1e-3, 'above or below its field: ' + p.c);
      assert.ok(p.c[1] - p.len / 2 >= 0.129 && p.c[1] + p.len / 2 < 0.16, 'on the open side, under the roof: ' + p.c);
    }
  }
});
