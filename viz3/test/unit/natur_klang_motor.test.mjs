// Unit test of natur-klang's engine (audio/klang.js with klang_haus.js) without a browser: the garden, the clock, the weather and the sound card are small
// stand-ins; what runs is the real module. A May morning, an October night, rain under and beside every roof, the drip after it, wind, snow and thaw, a stove,
// cranes, steps, sound off – it never throws, sings from places that exist, keeps its upper limits, and nothing it hands to the sound card is NaN.
// Run: node --test viz3/test/unit/natur_klang_motor.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// ---------------- the sound card ----------------
let uhr = 0;
const laufend = new Set();
class Param {
  constructor(v = 0) {
    this.value = v;
  }
  setTargetAtTime(v, t, tau) {
    assert.ok(Number.isFinite(v) && Number.isFinite(t) && tau > 0, 'a value for the sound card: ' + v);
    this.value = v;
  }
}
class Knoten {
  constructor(art) {
    Object.assign(this, {
      art,
      ziele: [],
      gain: new Param(1),
      frequency: new Param(350),
      Q: new Param(1),
      pan: new Param(0),
      playbackRate: new Param(1),
    });
  }
  connect(z) {
    assert.ok(z, 'connected to something');
    this.ziele.push(z);
  }
  disconnect() {
    this.ziele.length = 0;
  }
  start(t, ab = 0) {
    assert.ok(this.buffer && Number.isFinite(t) && Number.isFinite(ab));
    this.bis = this.loop ? Infinity : t + this.buffer.duration / this.playbackRate.value;
    laufend.add(this);
  }
  stop(t) {
    this.bis = Math.min(this.bis, t);
  }
}
const ctx = {
  state: 'running',
  sampleRate: 48000,
  get currentTime() {
    return uhr;
  },
  createBuffer(k, n, sr) {
    const D = Array.from({ length: k }, () => new Float32Array(n));
    return {
      length: n,
      duration: n / sr,
      sampleRate: sr,
      getChannelData: i => D[i],
      copyToChannel: (x, i) => D[i].set(x),
    };
  },
};
for (const a of ['Gain', 'BufferSource', 'BiquadFilter', 'StereoPanner', 'Convolver'])
  ctx['create' + a] = () => new Knoten(a);
const bus = { ctx, nat: new Knoten('nat'), natIn: new Knoten('natIn'), sfx: new Knoten('sfx') };

// ---------------- the garden ----------------
const P = {
  mode: 'walk',
  x: 3,
  y: 12,
  feet: 0,
  eyeH: 1.62,
  yaw: 0,
  az: 225,
  el: 16,
  r: 20,
  tx: 0,
  ty: 0,
  th: 90,
  speed: 0,
  mvx: 0,
  mvy: 1,
};
const takte = [];
let tonAn = true,
  drin = null;
const rect = (x, y, hx, hy, az = 20) => ({ c: [x, y], az, hx, hy });
const HAUS = {
  bungalow: rect(9, 8, 2.5, 2.5),
  holzhaus: rect(5, -8, 1.5, 1.8, 113),
  greenhouse: rect(7, -4.6, 1, 0.7),
  washhouse: rect(9, -1.7, 1, 1.2, 113),
  carport: rect(0.5, 14.6, 3, 2, 114),
};
const DOOR = { holz: { kind: 'hinge', pos: [4.4, -6.4], t: 0, target: 0 } };
const inR = (r, x, y, pad = 0) => {
  const a = (r.az * Math.PI) / 180,
    dx = x - r.c[0],
    dy = y - r.c[1];
  return (
    Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) <= r.hx + pad &&
    Math.abs(-dx * Math.cos(a) + dy * Math.sin(a)) <= r.hy + pad
  );
};
const wetter = { w: null, cur: { rain: 0, wind: 1, gust: 2, vis: 40000 }, snowC: 0, frostC: 0, wet: 0 };
const HOERT = new Map(), // message → who listens to it
  melde = (e, d = {}) => (HOERT.get(e) || []).forEach(f => f(d));
const T = {
  late: { LATE: {} },
  kern: {
    KERN: {
      tick: f => takte.push(f),
      on: (e, f) => HOERT.set(e, [...(HOERT.get(e) || []), f]),
      ground: () => 0,
      surface: () => null,
      inside: (x, y) => Object.entries(HAUS).some(([k, r]) => k !== 'carport' && inR(r, x, y)),
    },
  },
  head: { QS: new Map(), scene: { add() {} } },
  gartenrahmen: { LAGE: { C: [1.4, 0.3], an: true, kasten: () => rect(1.4, 0.3, 2, 2, 113) } },
  geo: {
    BUILD: Object.fromEntries(Object.entries(HAUS).map(([k, r]) => [k, { r }])),
    bldRects: B => [B.r],
    inRect: inR,
    PHN: { bestand: 0 },
  },
  stream_geo: {
    STREAM: {
      inWater: (x, y) => Math.abs(x + 9) < 0.5 && Math.abs(y) < 60,
      onBridge: () => false,
      loc: (x, y) => [y, x + 9],
      wpt: (t, o) => [o - 9, t],
      cOff: t => 0.5 * Math.sin(t * 0.5),
      tLim: [-60, 60],
      TE: 55,
      TB: 20,
      STAIRS: [{ t: 3 }],
    },
  },
  trees: {
    TREES: {
      ash: {
        items: [
          [12, 20, 13, 3],
          [-4, 30, 11, 2.5],
          [-6, -20, 12, 3],
        ],
      },
      aspen: { items: [[-3, 22, 12, 2]] },
      oakA: { items: [[20, -6, 14, 5]] },
      bushA: { items: Array.from({ length: 30 }, (_, i) => [15, i - 10, 3, 1.4]) },
    },
  },
  grass: { gravelMask: (x, y) => (Math.abs(x) < 1 && y > 3 && y < 11 ? 1 : 0) },
  walkable: {
    P,
    PHASE: 0,
    DOOR,
    DKEYS: () => Object.keys(DOOR),
    doorOn: () => true,
    floorInfo: (x, y) => [0, T.kern.KERN.inside(x, y) ? 'wood' : 'ground'],
  },
  places: { sitePlace: () => null },
  site_base: { INSIDE: [], worldOf: () => [0, 0] },
  garage: { GARAGE: { off: false, leaves: [] } },
  // (v25-blick: klang_haus.js asks the workshop for its roofs – its outlines are the ground it takes up)
  workshop: { WORKS: { daecher: () => (HAUS.werkstatt ? [HAUS.werkstatt] : []) } },
  ratscher: {
    RATSCHER: {
      treeRecs: Array.from({ length: 400 }, (_, i) => ({
        x: 90 + (i % 20) * 5,
        y: 40 + Math.floor(i / 20) * 5,
        h: 14,
        con: i % 3 === 0,
        kind: i % 4,
      })),
    },
  },
  forest: { FOREST: { amb: () => 0 } },
  village: {
    VILLAGE: {
      bld: [
        { cx: 80, cy: -60, h: 6 },
        { cx: 60, cy: -80, h: 5 },
      ],
    },
  },
  clock: { CLOCK: { t: 600 } },
  daynight: { DN: { active: true, mode: 'auto', jdOf: () => 2461181, riseSet: () => ({ up: 300, down: 1270 }) } },
  gplan: { GPLAN: { data: null, state: null } },
  gb_3d: { GB3D: { LIVE: new Map() } },
  wx_wind: { WXWIND: { U: { wxSw: { value: [0, 0, 0, 0.5] } } } },
  wetter: { WETTER: { S: wetter, fall: { S: { gustK: 0.4 } } } },
  bw_karte: { BWKARTE: { codeAt: () => 0 } },
  klang_zug: { KLANGZUG: { zeige() {}, weg() {}, da: () => false } },
  audio: {
    audio: {
      raw: () => bus,
      ready: () => tonAn,
      zeit: () => 'day',
      inside: () => false,
      vogelmass: () => 1,
      hasLoop: () => true,
      loopVol: v => assert.ok(v),
      vols: () => ({ gesamt: 1, umgebung: 1, natur: 1 }),
    },
    setSound: v => (tonAn = v),
  },
};
globalThis.__T = T;
globalThis.window = globalThis;
globalThis.document = { querySelector: () => null };
registerHooks({
  resolve(spec, c, next) {
    const m = /([\w]+)\.js$/.exec(spec);
    if (m && T[m[1]] && c.parentURL && /src\/audio\/klang/.test(c.parentURL))
      return { url: 'stub:' + m[1], shortCircuit: true };
    return next(spec, c);
  },
  load(url, c, next) {
    if (!url.startsWith('stub:')) return next(url, c);
    const k = url.slice(5);
    return {
      format: 'module',
      shortCircuit: true,
      source: Object.keys(T[k])
        .map(n => `export const ${n} = globalThis.__T.${k}.${n};`)
        .join('\n'),
    };
  },
});
const { KLANG } = await import('../../src/audio/klang.js');
const { KLANGPROBE } = await import('../../src/audio/klang_probe.js');
const { KLANGHAUS } = await import('../../src/audio/klang_haus.js');

let meist = { vogel: 0, klein: 0, schleife: 0 };
function laufe(sek, dt = 0.05) {
  for (let t = 0; t < sek; t += dt) {
    uhr += dt;
    for (const q of [...laufend])
      if (q.bis <= uhr) {
        laufend.delete(q);
        if (q.onended) q.onended();
      }
    for (const f of takte) f(dt);
    const st = KLANG.S.stimmen;
    meist.vogel = Math.max(meist.vogel, st.filter(s => s.vogel).length);
    meist.klein = Math.max(meist.klein, st.filter(s => !s.vogel).length);
  }
  assert.equal(KLANG.S.fehler, null);
  return KLANG.stand();
}
const arten = st => new Set(st.log.filter(e => e.art).map(e => e.art));

test('a May morning: many kinds, each from a tree, a bush, a roof or the brook, never too many', () => {
  KLANG.probe({ doy: 140, min: 305, auf: 315, unter: 1263, regen: 0, wind: 1 });
  const st = laufe(60);
  assert.ok(arten(st).size >= 9, [...arten(st)].join(', '));
  assert.ok(arten(st).has('amsel'));
  const B = [...KLANG.baeume().map(b => [b[0], b[1]]), ...T.ratscher.RATSCHER.treeRecs.map(q => [q.x, q.y])];
  for (const b of st.voegel)
    if (['baum', 'busch', 'wald', 'rand', 'fern'].includes(b.wo))
      assert.ok(
        B.some(q => Math.hypot(q[0] - b.p[0], q[1] - b.p[1]) < 0.2),
        b.art + ' sits in a tree ' + b.p
      );
  assert.ok(meist.vogel <= 10, 'voices ' + meist.vogel);
  assert.match(KLANG.zeile(), /^Gerade zu hören: .+\.$/);
});
test('an October night: the owl; a winter noon: next to nothing', () => {
  KLANG.probe({ doy: 293, min: 1290, auf: 472, unter: 1085, regen: 0, wind: 1 });
  assert.deepEqual(
    [...arten(laufe(90))].filter(a => a !== 'kranich'),
    ['waldkauz']
  );
  KLANG.probe({ doy: 357, min: 740, auf: 497, unter: 978, regen: 0, wind: 1 });
  const st = laufe(40);
  assert.ok(st.log.length < 20, 'winter ' + st.log.length); // (chance has its say; a May morning has sixty and more in that time)
});
test('rain: overhead by the covering, beside it by the nearest roofs, then the drip', () => {
  for (const [k, deck] of [
    ['bungalow', 'schindel'],
    ['holzhaus', 'schindel'],
    ['greenhouse', 'glas'],
    ['carport', 'blech'],
  ]) {
    [P.x, P.y] = HAUS[k].c;
    KLANG.probe({ doy: 190, min: 800, auf: 300, unter: 1280, regen: 3, wind: 1, nass: 1 });
    const st = laufe(25);
    assert.equal(st.ueber, deck, k);
    assert.ok(
      st.schleifen.some(s => s.name.startsWith('ueber') && s.art.startsWith(deck)),
      k + ' ' + JSON.stringify(st.schleifen)
    );
    assert.ok(st.schleifen.length <= 18);
    assert.equal(!!KLANG.raumton(), k !== 'carport', k + ' a room');
  }
  [P.x, P.y] = [3, 12];
  const st = laufe(25);
  assert.equal(st.ueber, null);
  assert.ok(st.schleifen.some(s => s.name.startsWith('dach')));
  assert.ok(meist.klein <= 15, 'drops ' + meist.klein);
  KLANG.S.probe = { ...KLANG.S.probe, regen: 0 };
  const nach = laufe(12);
  assert.ok(!nach.schleifen.some(s => /^(ueber|dach)/.test(s.name)) && KLANG.S.tropft.length > 0, 'the eaves drip on');
  assert.ok(nach.nachlauf > 0.3 && laufe(400, 0.2).nachlauf < 0.05, 'and stop in the end');
});
test('wind by the crown, thaw from the roofs, gurgling at the brook', () => {
  KLANG.probe({ doy: 190, min: 800, auf: 300, unter: 1280, regen: 0, wind: 9, gust: 12, gustK: 0.5 });
  const st = laufe(25),
    K = st.schleifen.filter(s => s.name.startsWith('krone'));
  assert.ok(
    K.length >= 2 &&
      K.length <= 4 &&
      K.some(s => s.art.startsWith('flirr')) &&
      K.some(s => s.art.startsWith('laubwind')),
    JSON.stringify(K)
  );
  KLANG.probe({
    doy: 20,
    min: 720,
    auf: 480,
    unter: 1000,
    regen: 0,
    wind: 9,
    gust: 12,
    gustK: 0.5,
    schnee: 0.8,
    temp: 4,
  });
  const w = laufe(25);
  assert.ok(
    w.schleifen.filter(s => s.name.startsWith('krone')).every(s => /^(kahl|nadel|flirr)/.test(s.art)),
    JSON.stringify(w.schleifen)
  );
  assert.ok(KLANG.S.tropft.length > 0, 'the snow melts from the roof');
  [P.x, P.y] = [-7.5, 19];
  assert.ok(laufe(10).schleifen.some(s => s.name.startsWith('bach')));
  [P.x, P.y] = [3, 12];
});
test('a door: shut it is quiet, open the garden comes in; a stove burns as long as it is tended', () => {
  [P.x, P.y] = HAUS.holzhaus.c;
  KLANG.probe({ doy: 140, min: 330, auf: 315, unter: 1263, regen: 0, wind: 1 });
  laufe(1);
  const zu = KLANG.raumton();
  DOOR.holz.t = 1;
  laufe(1);
  const auf = KLANG.raumton();
  DOOR.holz.t = 0;
  assert.ok(zu.v < 0.2 && auf.v > 3 * zu.v && auf.lp > 5 * zu.lp);
  for (let i = 0; i < 12; i++) {
    assert.ok(KLANG.feuer([5, -8, 0.5], 'ofen'));
    laufe(1);
  }
  assert.ok(KLANG.stand().schleifen.some(s => s.art === 'ofen|1' && s.laut > 0.2));
  assert.ok(!laufe(5).schleifen.some(s => s.art === 'ofen|1'));
  [P.x, P.y] = [3, 12];
});
test('steps: gravel, lawn, water, snow; indoors the recordings stay', () => {
  const tritt = (x, y, o = {}) => {
    [P.x, P.y] = [x, y];
    KLANG.probe({ doy: 170, min: 700, auf: 300, unter: 1280, regen: 0, wind: 1, nass: 0, ...o });
    laufe(0.3);
    return KLANG.schritt('grass', 1, false) ? KLANG.S.log.filter(e => e.schritt).pop().schritt : null;
  };
  assert.equal(tritt(0, 6), 'kies');
  assert.equal(tritt(4, 16), 'gras');
  assert.equal(tritt(-9, 5), 'wasser');
  assert.equal(tritt(4, 16, { schnee: 0.9 }), 'schnee');
  assert.equal(tritt(4, 16, { frost: 0.9 }), 'reif');
  assert.equal(tritt(12.5, 20, { doy: 325 }), 'laub');
  assert.equal(tritt(...HAUS.bungalow.c), null);
  P.speed = 2.5;
  tritt(4, 16);
  laufe(1);
  assert.ok(KLANG.schrittBei(6, 16, 0.3), 'somebody else');
  P.speed = 0;
  assert.equal(KLANG.S.fehler, null);
});
test('cranes pass over; sound off: nothing is computed any more', () => {
  [P.x, P.y] = [3, 12];
  KLANG.probe({ doy: 293, min: 900, auf: 472, unter: 1085, regen: 0, wind: 1, zug: 1 });
  const st = laufe(30);
  assert.ok(arten(st).has('kranich') && st.zug, JSON.stringify(st.log.slice(-3)));
  const t = KLANG.S.t;
  tonAn = false;
  laufe(5);
  assert.equal(KLANG.S.t, t);
  assert.equal(KLANG.stand().jobs + KLANG.S.voegel.length + KLANG.stand().schleifen.length, 0);
  assert.equal(KLANG.zeile(), '');
  tonAn = true;
});
test('a planned pond: frogs on a June evening; they fall silent when somebody comes, and call again when he has gone', () => {
  const LIVE = T.gb_3d.GB3D.LIVE;
  [P.x, P.y] = [3, 12];
  LIVE.set(7, {
    it: { id: 7, typ: 'teich-rund', x: 16, y: 26, az: 90, o: { w: 4, d: 3 } },
    group: { visible: true },
    r: { c: 1, s: 0 },
    B: {},
  });
  T.trees.TREES.aspen.items.push([60, 60, 9, 2]); // (a step aside makes it look round anew)
  [P.x, P.y] = [40, 40];
  laufe(0.3);
  [P.x, P.y] = [3, 12];
  const abend = { doy: 160, min: 1340, auf: 300, unter: 1290, regen: 0, wind: 1, temp: 18 };
  KLANG.probe(abend);
  let st = laufe(40);
  const F = st.voegel.filter(b => b.art === 'teichfrosch');
  assert.ok(F.length === 4 && F.every(b => Math.hypot(b.p[0] - 16, b.p[1] - 26) < 2), JSON.stringify(F));
  assert.ok(st.log.filter(e => e.art === 'teichfrosch').length > 6);
  assert.match(KLANG.zeile(), /Frösche/);
  [P.x, P.y, P.speed] = [15, 25, 1.2];
  laufe(1.5);
  const n = () => KLANG.S.log.filter(e => e.art === 'teichfrosch').length,
    still = () => KLANG.S.stimmen.filter(s => s.art === 'teichfrosch').every(s => s.v === 0);
  // (a call worked out just before one came may begin in this very step; the next look round takes it back – it was red once in five rounds)
  for (let i = 0; i < 4 && !still(); i++) laufe(0.3);
  assert.ok(still(), 'silent');
  const vor = n();
  laufe(10);
  assert.equal(n(), vor, 'nobody calls');
  [P.x, P.y, P.speed] = [3, 12, 0];
  laufe(70);
  assert.ok(n() > vor, 'and again');
  LIVE.clear();
  KLANG.probe(null);
});
test('a planned roof is off the list the moment „Vorher“ hides it, and back the moment it ends (the drops one sees fall from this list)', () => {
  const LIVE = T.gb_3d.GB3D.LIVE,
    L = {
      it: { id: 8, typ: 'laube', x: 12, y: -20, az: 0, o: { w: 3, d: 2.4, h: 2.2, dach: 'sattel' } },
      group: { visible: true },
      gz: 0,
    },
    da = () => KLANGHAUS.daecher().some(r => r.plan === 8);
  LIVE.set(8, L);
  melde('gbau:geaendert'); // (as gbau/gb_modus.js says it)
  assert.ok(da(), 'it stands there');
  for (const an of [false, true]) {
    L.group.visible = an;
    assert.equal(da(), !an, 'asked again within 2.5 s it answers from memory …');
    melde('gg:vorher', { on: !an });
    assert.equal(da(), an, '… the message makes it look anew');
  }
  LIVE.clear();
  melde('gbau:geaendert');
  assert.ok(!da());
});

test('listening to another hour: each scene has its own sound, then it is now again', () => {
  [P.x, P.y] = [3, 12];
  const S = {};
  for (const { id, name } of KLANGPROBE.SZENEN) {
    tonAn = false; // (choosing one switches the sound on)
    assert.ok(KLANGPROBE.waehle(id), id);
    if (id === 'jetzt') {
      tonAn = true;
      continue;
    }
    assert.ok(tonAn, 'sound on');
    const st = laufe(40);
    S[id] = {
      arten: arten(st),
      n: st.log.length,
      art: st.schleifen.map(s => s.name.replace(/[\d.,-].*/, '') + ':' + s.art.split('|')[0]),
    };
    assert.ok(KLANGPROBE.zeile().startsWith('Nur der Ton: ' + name + '. Gerade'), KLANGPROBE.zeile());
  }
  assert.ok(S.mai.arten.size >= 9 && S.juni.arten.has('amsel') && S.juni.n > 10, 'morning and evening');
  assert.ok(
    S.regen.art.some(a => a.startsWith('dach')) && S.regen.arten.size < S.mai.arten.size,
    'rain ' + S.regen.art
  );
  assert.ok(S.sturm.art.filter(a => a.startsWith('krone')).length >= 2, 'storm ' + S.sturm.art);
  assert.deepEqual([...S.nacht.arten], ['waldkauz']);
  assert.ok(S.schnee.n < 0.4 * S.mai.n, 'winter ' + S.schnee.n + ', May ' + S.mai.n);
  KLANGPROBE.waehle('jetzt');
  assert.equal(KLANG.S.probe, null);
  assert.ok(!KLANGPROBE.zeile().startsWith('Nur'));
});
