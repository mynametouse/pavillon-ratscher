// feat/garten-innen: the furnishing of the planned buildings as data (gbau/gb_innen.js) – sets laid out for every type and size, the rules,
// the use points, the list in the options, the construction with the list – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBINNEN } from '../../src/gbau/gb_innen.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';

const TYPEN = GBKAT.TYPEN.filter(T => GBINNEN.art(T.id));
const sizes = T => [
  { w: T.lim.w[0], d: T.lim.d[0] },
  { w: T.def.w, d: T.def.d },
  { w: T.lim.w[1], d: T.lim.d[1] },
];
// the materials gb_3d.js knows (FIX and the façade's own)
const MATS = new Set(
  [...fs.readFileSync(new URL('../../src/gbau/gb_3d.js', import.meta.url), 'utf8').matchAll(/^\s+([a-z_0-9]+): \(\) =>/gm)].map(m => m[1])
);
const inR = (h, r) => h[0] >= r[0] - 0.01 && h[1] <= r[1] + 0.01 && h[2] >= r[2] - 0.01 && h[3] <= r[3] + 0.01;
const ov = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];

test('the furnished kinds: arbours and saunas; the own things are complete and drawn with known materials', () => {
  assert.deepEqual([...new Set(TYPEN.map(T => GBINNEN.art(T.id)))].sort(), ['gewaechshaus', 'laube', 'orangerie', 'sauna', 'schuppen']);
  assert.ok(TYPEN.length >= 7, TYPEN.map(T => T.id).join());
  // (built by gb_innen.js itself, not by gg_dinge.js: that check of the data does not apply)
  assert.deepEqual(GGDATEN.pruefe(GBINNEN.EIGEN).filter(e => !/is not built/.test(e)), [], 'own things in the format of gg/gg_dinge_daten.js');
  for (const d of GBINNEN.EIGEN) {
    assert.ok(!GGDATEN.byId.has(d.id), d.id + ': not twice');
    const P = GBINNEN.teile(d.id);
    assert.ok(P.length >= 1, d.id + ': parts');
    for (const p of P) assert.ok(MATS.has(p.m), d.id + ': material ' + p.m);
  }
  for (const k of Object.keys(GBINNEN.SAETZE))
    for (const s of Object.values(GBINNEN.SAETZE[k]))
      for (const rq of s) for (const id of [rq.d, ...(rq.alt || [])]) assert.ok(GBINNEN.ding(id), k + ': thing ' + id);
});

test('the list lives in the options: GBKAT.opts keeps a well formed list (rounded, turned into 0…359) and the set, drops the rest', () => {
  const o = GBKAT.opts('laube', {
    moebel: [
      { d: 'holzstuhl', x: 0.123456, y: -0.5, az: -90 },
      { d: 'laterne', x: 0, y: 0, az: 450, z: 0.744 },
      { d: 'Böses<Ding>', x: 0, y: 0 },
      { d: 'bank', x: NaN, y: 0 },
      null,
      { d: 'hocker', x: 1, y: 1 },
    ],
    einr: 'schlicht',
  });
  assert.deepEqual(o.moebel, [
    { d: 'holzstuhl', x: 0.12, y: -0.5, az: 270 },
    { d: 'laterne', x: 0, y: 0, az: 90, z: 0.74 },
    { d: 'hocker', x: 1, y: 1, az: 90 },
  ]);
  assert.equal(o.einr, 'schlicht');
  assert.equal(GBKAT.opts('laube', { moebel: 'x', einr: 'x<' }).moebel, undefined);
  assert.equal(GBKAT.opts('laube', {}).moebel, undefined, 'no list: the set applies');
  assert.deepEqual(GBKAT.opts('laube', { moebel: [] }).moebel, [], 'an empty list is a choice too');
});

test('every type × three sizes × every set: the proposal fits – inside, door and windows free, stove kept at a distance, a way to every seat', () => {
  let n = 0;
  for (const T of TYPEN)
    for (const sz of sizes(T))
      for (const satz of ['schlicht', 'gemuetlich', 'leer']) {
        const tag = `${T.id} ${sz.w}×${sz.d} ${satz}`,
          L = GBINNEN.vorschlag(T.id, sz, satz),
          R = GBINNEN.raum(T.id, sz),
          P = GBINNEN.pruefe(T.id, sz, L);
        if (satz === 'leer') {
          assert.deepEqual(L, [], tag);
          continue;
        }
        assert.ok(L.length >= 1, tag + ': something');
        assert.deepEqual(GBINNEN.vorschlag(T.id, sz, satz), L, tag + ': the same every time');
        assert.deepEqual(P.filter(q => q.lvl === 'warn'), [], tag + ': no warning');
        assert.ok(!P.some(q => q.k === 'fenster' || q.k === 'luft' || q.k === 'voll'), tag + ': ' + JSON.stringify(P));
        const frei = GBINNEN._frei(R);
        for (const e of L) {
          const d = GBINNEN.ding(e.d),
            h = GBINNEN.huelle(e, R);
          assert.ok(inR(h, [-R.hw, R.hw, -R.hd, R.hd]) || (R.veranda && inR(h, R.veranda)), tag + ': inside ' + e.d);
          if (!d.klein && !d.decke && !GBINNEN.flach(d) && h[4] < 1) for (const z of frei) assert.ok(!ov(h, z.r), tag + ': ' + e.d + ' in the way ' + z.k);
          if (R.ofen && !(R.veranda && inR(h, R.veranda))) {
            const o = R.ofen.r,
              a = Math.hypot(Math.max(0, h[0] - o[1], o[0] - h[1]), Math.max(0, h[2] - o[3], o[2] - h[3]));
            assert.ok(a >= GBINNEN.OFEN_ABSTAND - 0.01, tag + ': ' + e.d + ' ' + a.toFixed(2) + ' m from the stove');
          }
        }
        n++;
      }
  assert.ok(n >= 40, 'sets laid out: ' + n);
  // a larger room holds at least as much as a small one; „gemütlich“ more than „schlicht“
  for (const T of TYPEN) {
    const [a, , c] = sizes(T).map(sz => GBINNEN.vorschlag(T.id, sz, 'gemuetlich').length);
    assert.ok(c >= a, T.id + ': big ' + c + ' small ' + a);
    assert.ok(GBINNEN.vorschlag(T.id, T.def, 'gemuetlich').length > GBINNEN.vorschlag(T.id, T.def, 'schlicht').length, T.id);
  }
});

test('an arbour: bench, table, seats, a lamp over the table; the porch gets its own; the sauna: the bucket on the lower bench, things on the wall', () => {
  const L = GBINNEN.vorschlag('laube', {}, 'gemuetlich'),
    ids = L.map(e => e.d);
  for (const id of ['bank', 'tisch-holz', 'holzstuhl', 'haengelampe']) assert.ok(ids.includes(id), id + ' in ' + ids);
  const t = L.find(e => e.d === 'tisch-holz'),
    lamp = L.find(e => e.d === 'haengelampe'),
    R = GBINNEN.raum('laube', {});
  assert.ok(Math.abs(lamp.x - t.x) < 0.01 && Math.abs(lamp.y - t.y) < 0.01 && lamp.z === GBINNEN.hangZ(R, lamp.x, lamp.y), 'the lamp hangs over the table');
  // the arbour is open to its saddle roof: the lamp hangs from the rafters, its globe well above the heads at the table (≥ 0.6 m over the top)
  const hl = GBINNEN.huelle(lamp, R),
    ht = GBINNEN.huelle(t, R);
  assert.ok(lamp.z > R.zh && hl[4] - ht[5] >= 0.6 && hl[5] <= R.zh + 1.2, JSON.stringify([lamp, hl, ht]));
  const V = GBINNEN.vorschlag('laube-veranda', {}, 'gemuetlich'),
    RV = GBINNEN.raum('laube-veranda', {});
  assert.ok(V.some(e => e.y > RV.d / 2), 'something on the porch');
  const S = GBINNEN.vorschlag('sauna', {}, 'gemuetlich'),
    RS = GBINNEN.raum('sauna', {}),
    eimer = S.find(e => e.d === 'saunakuebel');
  assert.ok(eimer && Math.abs(eimer.z - RS.baenke.zu) < 0.01, 'the bucket on the lower bench');
  assert.ok(S.some(e => e.d === 'klimamesser' && e.z > 1.2), 'a thermometer on the wall');
  assert.ok(S.some(e => e.d === 'saunalampe' && e.z > 1.2), 'a lamp on the wall');
  assert.ok(S.some(e => e.d === 'kopfstuetze' && Math.abs(e.z - RS.baenke.zo) < 0.01), 'a head rest on the upper bench');
});

test('the rules find what is wrong – with reasons', () => {
  const o = {},
    R = GBINNEN.raum('laube', o),
    k = (L, typ = 'laube', oo = o) => GBINNEN.pruefe(typ, oo, L).map(q => q.k);
  assert.ok(k([{ d: 'holzstuhl', x: 0, y: R.hd - 0.3, az: 270 }]).includes('tuer'), 'a chair inside the door');
  assert.ok(k([{ d: 'bank', x: R.hw - 0.3, y: 0, az: 90 }]).includes('wand'), 'half in the wall');
  assert.ok(k([{ d: 'laterne', x: 0, y: -0.5, az: 90, z: 0.4 }]).includes('luft'), 'a lantern in the air');
  assert.ok(k([{ d: 'tisch-holz', x: 0, y: -0.3, az: 90 }, { d: 'tisch-holz', x: 0.2, y: -0.3, az: 90 }]).includes('ueber'), 'two tables in one place');
  // a tall thing before the side window (sill 0,95 m)
  const f = R.fenster.find(q => q.wand === 'l' || q.wand === 'r');
  assert.ok(f, 'the arbour has a side window');
  const x = f.wand === 'l' ? -R.hw + 0.45 : R.hw - 0.45;
  assert.ok(k([{ d: 'tagesbett', x, y: (f.a0 + f.a1) / 2, az: f.wand === 'l' ? 180 : 0 }]).includes('fenster'), 'before the window');
  // the way to the bench blocked by a row of tables
  const B = [{ d: 'bank', x: 0, y: -R.hd + 0.26, az: 90 }];
  for (const xx of [-1.05, 0, 1.05]) B.push({ d: 'tisch-holz', x: xx, y: -R.hd + 0.62, az: 90 });
  assert.ok(k(B).includes('weg') || k(B).includes('ueber'), 'no way to the bench: ' + k(B));
  // too much for the room
  const voll = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) voll.push({ d: 'tisch-holz', x: -0.95 + i * 0.95, y: -0.7 + j * 0.9, az: 90 });
  assert.ok(k(voll).includes('voll'), 'too much');
  // the sauna's stove: wood at 20 cm, a stool before the fire door
  const RS = GBINNEN.raum('sauna', {}),
    of = RS.ofen.r;
  const sx = RS.ofen.x > 0 ? of[0] - 0.2 - 0.21 : of[1] + 0.2 + 0.21,
    n1 = GBINNEN.pruefe('sauna', {}, [{ d: 'hocker', x: sx, y: (of[2] + of[3]) / 2, az: 90 }]);
  const near = n1.find(q => q.k === 'ofen');
  assert.ok(near, JSON.stringify(n1));
  assert.match(near.grund, /Feuerungsverordnung/);
  // the arbour proposed is fine
  assert.ok(GBINNEN.pruefe('laube', {}).some(q => q.lvl === 'gut'));
});

test('the use points: seats with eyes and looks, the ceiling lamp at its switch by the door, the sauna benches to sit and lie on', () => {
  const N = GBINNEN.nutzen('laube', {}),
    R = GBINNEN.raum('laube', {});
  const sitz = N.filter(n => n.art === 'sitzen');
  assert.ok(sitz.length >= 3, 'bench (two) and a chair');
  for (const n of sitz) {
    assert.ok(n.eye > n.z + 0.5 && n.eye < 1.6, 'eye ' + n.eye);
    assert.ok(n.yaw >= 0 && n.yaw < 360);
    assert.ok(Math.abs(n.x) <= R.hw && Math.abs(n.y) <= R.hd);
  }
  // the bench at the back wall looks to the front
  const bank = N.filter(n => n.d === 'bank');
  assert.ok(bank.length === 2 && bank.every(n => n.yaw === 0), JSON.stringify(bank));
  const licht = N.find(n => n.art === 'licht' && n.d === 'haengelampe');
  assert.ok(licht && licht.schalter && Math.abs(licht.schalter[1] - R.hd) < 0.05 && licht.schalter[2] === 1.05, 'switch by the door');
  const S = GBINNEN.nutzen('sauna', {});
  assert.ok(S.filter(n => n.fest === 'oben' && n.art === 'sitzen').length >= 2);
  assert.ok(S.some(n => n.fest === 'unten' && n.art === 'sitzen'));
  assert.ok(S.some(n => n.art === 'liegen' && n.fest === 'oben' && n.eye < 1.4));
  const RS = GBINNEN.raum('sauna', {});
  assert.ok(S.filter(n => n.fest === 'unten').every(n => Math.abs(n.x - RS.ofen.x) > 0.45), 'nobody sits right at the stove');
});

test('GBBAU.build with gb_innen: the loose pieces are out of the geometry, the things\' boxes are colliders, the built-ins stay', () => {
  const B0 = GBBAU.build('laube', {});
  assert.ok(B0.innen && B0.innen.liste.length >= 4 && B0.innen.satz === 'gemuetlich' && !B0.innen.eigen);
  assert.ok(!B0.parts.some(p => p.m === 'tasse' || p.m === 'lampe' || p.m === 'teppich' || p.m === 'kiste'), 'no baked cups, lantern, rug, boxes');
  assert.ok(B0.parts.some(p => p.m === 'stoff'), 'the jacket on the coat rail stays');
  assert.ok(B0.list.some(r => r.bez.startsWith('Wandregal')), 'the list names what is built in');
  assert.ok(B0.parts.every(p => p.ph >= 1), 'every part in a building phase');
  const L = [
    { d: 'tisch-holz', x: 0.3, y: -0.4, az: 90 },
    { d: 'laterne', x: 0.3, y: -0.4, az: 90, z: 0.74 },
    { d: 'teppich', x: 0, y: 0, az: 90 },
  ];
  const B1 = GBBAU.build('laube', { moebel: L }),
    zf = B1.innen.raum.zf;
  assert.ok(B1.innen.eigen && B1.innen.satz === 'eigen' && B1.innen.liste.length === 3);
  const extra = B1.cols.length - GBBAU.build('laube', { moebel: [] }).cols.length;
  assert.equal(extra, 1, 'one collider: the table (not the lantern on it, not the rug)');
  assert.ok(B1.cols.some(c => Math.abs(c[0] - (0.3 - 0.525)) < 0.01 && Math.abs(c[3] - (-0.4 + 0.33)) < 0.01 && Math.abs(c[4] - zf) < 0.01 && Math.abs(c[5] - (zf + 0.74)) < 0.01), 'the table\'s box');
  // the sauna: benches, stove, stones and lining stay; the bucket and its ladle are things now
  const S = GBBAU.build('sauna', {});
  assert.ok(S.parts.some(p => p.m === 'ofenstein') && S.parts.some(p => p.m === 'liner'), 'built-ins');
  assert.ok(!S.parts.some(p => p.m === 'stiel'), 'no baked ladle');
  assert.ok(S.parts.some(p => p.decke), 'the ceiling is marked (furnishing from above leaves it out)');
  assert.ok(S.innen.liste.some(e => e.d === 'saunakuebel'));
  // empty: the built-ins only; a type not furnished here: as before
  assert.deepEqual(GBBAU.build('laube', { innen: 'leer' }).innen.liste, []);
  assert.equal(GBBAU.build('holzlager', {}).innen, null);
});

test('setting a thing near a point: walls, table tops, the ceiling; the cost', () => {
  const R = GBINNEN.raum('sauna', {}),
    w = GBINNEN.stelle('sauna', {}, 'klimamesser', -R.hw + 0.2, -0.3, []);
  assert.ok(Math.abs(w.x - (-R.hw + 0.012 + 0.01 + 0.01)) < 0.02 && w.az === 180 && w.z === 1.45, JSON.stringify(w));
  const L = [{ d: 'tisch-holz', x: 0, y: -0.3, az: 90 }],
    k = GBINNEN.stelle('laube', {}, 'laterne', 0.1, -0.25, L);
  assert.equal(k.z, 0.74, 'onto the table');
  const RL = GBINNEN.raum('laube', {}),
    h = GBINNEN.stelle('laube', {}, 'haengelampe', 0.2, 0.1, L);
  assert.equal(h.z, GBINNEN.hangZ(RL, 0.2, 0.1), 'up to the rafters');
  assert.ok(h.z > RL.zh, 'higher than the wall top under the open roof');
  const RS = GBINNEN.raum('sauna', {});
  assert.equal(GBINNEN.hangZ(RS, 0, 0), RS.zh, 'the sauna has a ceiling');
  const b = GBINNEN.stelle('laube', {}, 'bank', 0.1, -RL.hd + 0.3, L);
  assert.equal(b.az, 90, 'back to the back wall');
  assert.ok(Math.abs(b.y - (-RL.hd + 0.26)) < 0.02, JSON.stringify(b));
  assert.deepEqual(GBINNEN.kosten([{ d: 'holzstuhl' }, { d: 'holzstuhl' }, { d: 'bank' }]), { n: 3, eur: 230 });
  assert.equal(GBINNEN.satz('laube', {}), 'gemuetlich');
  assert.equal(GBINNEN.satz('laube', { moebel: [] }), 'eigen');
  assert.deepEqual(GBINNEN.saetze('sauna').map(s => s.id), ['schlicht', 'gemuetlich', 'leer']);
});

test('what is built in to use: fire place, tub, swing, shower, tank, beds, cold frame, bench, seats – where gb_bau.js builds them', () => {
  const at = (typ, o = {}) => GBINNEN.nutzen(typ, o),
    B = (typ, o = {}) => GBBAU.build(typ, o);
  // the swing: a seat board under each place
  for (const w of [2.0, 3.0]) {
    const N = at('schaukel', { w }).filter(n => n.art === 'schaukeln'),
      P = B('schaukel', { w }).parts.filter(p => p.t === 'box' && p.m === 'moebel');
    assert.equal(N.length, w >= 2.6 ? 2 : 1);
    for (const n of N) assert.ok(P.some(p => Math.abs((p.a[0] + p.a[1]) / 2 - n.x) < 0.01 && Math.abs(p.a[5] - n.z) < 0.01), 'seat board at ' + n.x);
  }
  // the fire place: the fire in the middle, a stump under every seat
  const F = at('feuerstelle'),
    FP = B('feuerstelle').parts.filter(p => p.t === 'pipe' && p.m === 'stamm');
  assert.ok(F.some(n => n.art === 'feuer'));
  const st = F.filter(n => n.art === 'sitzen');
  assert.equal(st.length, FP.length);
  for (const n of st) {
    assert.ok(FP.some(p => Math.hypot(p.c[0] - n.x, p.c[1] - n.y) < 0.02), 'stump at ' + n.x + ',' + n.y);
    // looking into the fire: the look points at the middle
    const yx = Math.sin((n.yaw * Math.PI) / 180), yy = Math.cos((n.yaw * Math.PI) / 180);
    assert.ok(-(n.x * yx + n.y * yy) > 0.9 * Math.hypot(n.x, n.y), 'looks at the fire');
  }
  // the tub: in the water, its stove; the shower under its rose; the tank's tap
  const Z = at('badezuber'), ZP = B('badezuber').parts.find(p => p.m === 'wasser');
  const bad = Z.find(n => n.art === 'baden');
  assert.ok(bad && Math.hypot(bad.wasser[0] - ZP.c[0], bad.wasser[1] - ZP.c[1]) < 0.01 && bad.eye > ZP.c[2], JSON.stringify(bad));
  assert.ok(Z.some(n => n.art === 'ofen' && n.zuber));
  const D = at('dusche').find(n => n.art === 'wasser' && n.was === 'dusche'),
    DP = B('dusche').parts.filter(p => p.m === 'stahl' && p.t === 'pipe' && p.ax === 'z');
  assert.ok(D && DP.some(p => Math.hypot(p.c[0] - D.brause[0], p.c[1] - D.brause[1]) < 0.01), 'under the rose');
  assert.ok(at('wassertank').some(n => n.art === 'wasser' && n.was === 'hahn'));
  for (const typ of ['hochbeet', 'fruehbeet', 'gewaechshaus']) assert.ok(at(typ).some(n => n.art === 'giessen'), typ);
  assert.ok(at('fruehbeet').some(n => n.art === 'oeffnen') && at('gewaechshaus').some(n => n.art === 'oeffnen'));
  assert.equal(at('gartenbank').filter(n => n.art === 'sitzen').length, 2);
  assert.equal(at('pergola').filter(n => n.art === 'sitzen').length, 4);
  // the sauna: its stove and the Aufguss
  const S = at('sauna');
  assert.ok(S.some(n => n.art === 'ofen' && n.flue) && S.some(n => n.art === 'aufguss'));
  // nothing to furnish there, but a list of one's own is fine and checked
  assert.equal(GBINNEN.vorschlag('feuerstelle', {}).length, 0);
  assert.ok(GBINNEN.pruefe('feuerstelle', {}, [{ d: 'gartenstuhl', x: 0, y: 0, az: 90 }]).some(n => n.k === 'ueber' || n.k === 'fest' || n.lvl === 'gut'));
});

test('the inner finish looks real: strike plate, sills and handles, boards across the joists; the sauna: guard rail, vents, a shorter lower bench, the floor plate', () => {
  const T = GBBAU.T,
    B = GBBAU.build('laube', {}),
    o = B.o,
    hd = o.d / 2;
  // the floor's boards run along x, across the joists (along y)
  const floor = B.parts.find(p => p.m === 'boden' && p.t === 'box' && Math.abs(p.a[0] + o.w / 2 - T) < 1e-6);
  assert.equal(floor.g, 'x');
  assert.ok(B.parts.filter(p => p.m === 'holz' && p.g === 'y' && p.a[5] - p.a[4] < 0.06).length >= 3, 'joists along y');
  // the strike plate on the latch side of the door frame at handle height
  const zf = B.innen.raum.zf,
    a1 = B.foot.door[1];
  assert.ok(B.parts.some(p => p.m === 'stahl' && p.t === 'box' && Math.abs(p.a[1] - (a1 + 0.002)) < 0.01 && p.a[4] > zf + 0.9 && p.a[5] < zf + 1.2 && p.a[2] > hd - 0.1), 'strike plate');
  // every window: a sill inside; the opening ones a handle
  const R = B.innen.raum;
  assert.ok(R.fenster.length >= 2);
  const sills = B.parts.filter(p => p.m === 'trim' && p.t === 'box' && p.a[5] - p.a[4] < 0.03 && p.a[5] > zf + 0.5 && p.a[5] < zf + 1.3);
  for (const f of R.fenster) assert.ok(sills.some(p => Math.abs(p.a[5] - (zf + f.s)) < 0.005), 'sill under a window at ' + f.s);
  const handles = B.parts.filter(p => p.m === 'stahl' && p.t === 'box' && p.a[5] - p.a[4] > 0.1 && p.a[5] - p.a[4] < 0.13);
  assert.ok(handles.length >= R.fenster.length, 'a handle for each opening window: ' + handles.length);
  // the sauna: no sill inside (lining), the guard rail of aspen beside and before the stove, open at the fire door, two vents
  for (const sz of [{ w: 1.8, d: 1.6 }, {}, { w: 4.5, d: 3.5 }]) {
    const S = GBBAU.build('sauna', sz),
      RS = S.innen.raum,
      [sx, sy] = [RS.ofen.x, RS.ofen.y],
      guard = S.parts.filter(p => p.m === 'liner' && p.t === 'box' && p.a[2] < sy && p.a[3] > sy - 0.4 && Math.abs((p.a[0] + p.a[1]) / 2 - sx) < 0.36 && p.a[5] - RS.zf < 0.85 && p.a[5] - RS.zf > 0.3);
    assert.ok(guard.length >= 7, 'guard rail ' + guard.length);
    // open before the fire door: no rail crosses the door's middle
    assert.ok(!guard.some(p => p.a[0] < sx - 0.02 && p.a[1] > sx + 0.02 && p.a[2] < sy - 0.3), 'open at the fire door');
    assert.equal(S.parts.filter(p => p.m === 'stahl' && p.t === 'box' && p.a[1] - p.a[0] > 0.2 && p.a[5] - p.a[4] < 0.13).length, 2, 'fresh and stale air');
    // the lower bench keeps clear of the stove (10 cm and more); the plate reaches 50 cm before the fire door
    const B2 = RS.baenke,
      d = Math.max(0, Math.max(B2.xu0 - (sx + 0.24), sx - 0.24 - B2.xu1)) || Math.max(0, sy - 0.28 - (B2.u0 + B2.ud + B2.ld));
    assert.ok(d >= 0.1, JSON.stringify(sz) + ' lower bench ' + d.toFixed(2) + ' m from the stove');
    assert.ok(S.parts.some(p => p.m === 'platte' && p.a[5] - p.a[4] < 0.04 && p.a[2] <= sy - 0.25 - 0.5 + 1e-6), 'the floor plate before the fire door');
    assert.ok(!GBINNEN.pruefe('sauna', sz).some(n => n.k === 'ofenbank'), 'the benches keep their distance now');
  }
  // what the empty house gets: the same strike plate and sills (they belong to the door and windows), no furnishing phase
  const L0 = GBBAU.build('laube', { innen: 'leer' });
  assert.ok(L0.parts.some(p => p.m === 'stahl' && p.ph === 6) && !L0.parts.some(p => p.ph === 8));
});
