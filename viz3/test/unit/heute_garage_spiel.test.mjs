// natur-haus2 (23.12.2026): a draft that moves today's garage takes along what stands in it – the mower and the cans of garden/garage_play.js, with every
// step of a drag, back for „Vorher“ and an undo; taken down they stand where they stood; kept by their place in the garage they are found again after a
// reload, whenever the draft is laid on. The player, his things, sounds and the clock are stand-ins; garage, floors and drafts are the real ones.
import test from 'node:test';
import assert from 'node:assert/strict';
const DING = `{ state: 'world', pos: [0, 0, 0], yaw: 0, place(x, y, z, w) { this.pos = [x, y, z]; this.yaw = w || 0; this.state = 'world'; }, gone() { this.state = 'gone'; } }`;
globalThis.SUCHE = '?lage=echt';
globalThis.STUMM_DAZU = {
  'game/player.js': { CAM3: '{}', go: '() => {}' },
  'game/play.js': {
    HELD: '{ anim: null, set() {} }',
    SFX: '{ click() {}, drop() {} }',
    PLAY: `{ thing: o => Object.assign(${DING}, o), act() {}, has: () => false, slotOf: () => -1, give() {}, think() {}, seated: () => false }`,
  },
  'game/quests.js': { QUESTS: `{ things: { CAN: ${DING} } }` },
  'audio/audio.js': { audio: '{ ready: () => false, hasLoop: () => false, has: () => false }' },
  'time/clock.js': { CLOCK: '{ t: 600 }' },
  'vehicles/vehicle.js': { VEH: '{ extra: [], boxHits: () => [] }' },
  'garden/workshop.js': { WORKS: '{ machines: [], genOn: false, noMerge: [] }' },
};
const { lade } = await import('./fixtures/garten_bauten.mjs');
const { KERN, LATE, GARAGE, GBBEST, LAGE, setPhase, rebuildGrids, WALK, MAT, B } = await lade(
  'core/late.js',
  'core/kern.js',
  'core/gartenrahmen.js',
  'core/mats.js',
  'core/geo.js',
  'pavilion/interior.js',
  'garden/site_base.js',
  'garden/garten_kit.js',
  'garden/huelle.js',
  'garden/garage.js',
  'game/walkable.js',
  'gbau/gb_bestand.js'
);
const TAKTE = [],
  takt0 = KERN.tick;
KERN.tick = (f, n) => TAKTE.push([f, n]);
const { GPLAY } = await lade('garden/garage_play.js');
KERN.tick = takt0;
const tick = () => TAKTE.find(q => q[1] === 'garden/garage_play')[0](0.05),
  ALT = GARAGE.GAR.alt;
// the slab as pavilion/house_common.js lays it (that module needs the whole pavilion)
B(-0.15, 4.15, -0.15, 4.15, 0, GARAGE.Z0, MAT.conc, { walk: 'stone' });
Object.assign(WALK.at(-1), { 6: 0, 7: undefined, 9: GARAGE.lage() });
rebuildGrids();
Object.assign(LATE, { PHASES: new Array(37).fill({}), phaseLabel() {}, giApply() {} });
setPhase(0);
// where they stand, in the garage's own coordinates
const wo = () => {
  const p = t => [...ALT.toL(t[0], t[1]), t[2]].map(v => Math.round(v * 1000) / 1000);
  return [p([GPLAY.M.x, GPLAY.M.y, GPLAY.M.z]), p(GPLAY.CANT.pos)];
};
const gleich = (a, b, was) =>
  a.flat().forEach((v, i) => assert.ok(Math.abs(v - b.flat()[i]) < 0.02, was + ' ' + JSON.stringify([a, b])));
const HIN = [-30, LAGE.nach(-6.5, -3.5)],
  drin = () => GARAGE.inside(GPLAY.M.x, GPLAY.M.y) && GARAGE.inside(...GPLAY.CANT.pos);

test('the mower and the can go along with the garage, in every step of a drag, for „Vorher“ and back', () => {
  GPLAY.load();
  tick();
  const daheim = wo();
  assert.ok(drin() && Math.abs(daheim[0][2] - GARAGE.Z0) < 0.01, JSON.stringify(daheim));
  const az0 = GPLAY.M.az;
  for (const k of [0.2, 0.5, 1]) {
    GBBEST.setze(
      { garage: GBBEST.garVon(HIN[0] * k, LAGE.nach(2 - 8.5 * k, 2 - 5.5 * k)) },
      { leicht: k < 1, schatten: false }
    );
    tick();
    gleich(wo(), daheim, 'step ' + k);
  }
  assert.ok(drin() && Math.abs(GPLAY.M.az - az0 - 30) < 0.1, 'the mower turns with it ' + GPLAY.M.az);
  GBBEST.vorher(true);
  tick();
  gleich(wo(), daheim, 'before');
  assert.ok(Math.hypot(GPLAY.M.x - LAGE.nach(2, 2.78)[0], GPLAY.M.y - LAGE.nach(2, 2.78)[1]) < 0.02);
  GBBEST.vorher(false);
  tick();
  gleich(wo(), daheim, 'after');
});
test('one that stands elsewhere in it keeps its place; one on the lawn stays there', () => {
  const p = ALT.toW(1.7, 1.6),
    draussen = [3, 11, 0];
  Object.assign(GPLAY.M, { x: p[0], y: p[1] });
  GPLAY.CANT.place(...draussen, 0);
  GBBEST.setze({ garage: GBBEST.garVon(75, LAGE.nach(-7, -9)) });
  tick();
  assert.ok(Math.hypot(wo()[0][0] - 1.7, wo()[0][1] - 1.6) < 0.02, JSON.stringify(wo()));
  assert.deepEqual(GPLAY.CANT.pos, draussen);
  GPLAY.mowerHome(0);
  GPLAY.CANT.place(...GARAGE.home(0).petrol.slice(0, 3), 0);
});
test('taken down they stand on the ground where they stood; built up again on its floor', () => {
  const c = GBBEST.garVon(...HIN);
  GBBEST.setze({ garage: c });
  tick();
  const drauf = wo();
  GBBEST.setze({ garage: Object.assign({}, c, { weg: true }) });
  tick();
  assert.ok(
    wo().every(q => Math.abs(q[2]) < 0.01),
    'on the lawn ' + JSON.stringify(wo())
  );
  GBBEST.setze({ garage: c });
  tick();
  gleich(wo(), drauf, 'again');
});
test('after a reload they stand in it, whether the draft is laid on before or after the save is read', () => {
  const c = GBBEST.garVon(...HIN);
  GBBEST.setze({ garage: c });
  tick();
  GPLAY.M.x = ALT.toW(1.8, 2.2)[0];
  GPLAY.M.y = ALT.toW(1.8, 2.2)[1];
  const vor = wo();
  GPLAY.save();
  GPLAY.load();
  tick();
  gleich(wo(), vor, 'the draft first');
  GBBEST.setze({});
  GPLAY.load();
  tick();
  gleich(wo(), vor, 'no draft: in the garage on its slab');
  GBBEST.setze({ garage: c });
  tick();
  gleich(wo(), vor, 'the save first');
  GBBEST.setze({});
  tick();
});
test('the place to jump to stands before its door', () => {
  GBBEST.setze({ garage: GBBEST.garVon(...HIN) });
  tick();
  const s = KERN.spot('garage'),
    l = ALT.toL(...s.pos),
    a = (s.yaw * Math.PI) / 180,
    vor = ALT.toL(s.pos[0] + Math.sin(a), s.pos[1] + Math.cos(a));
  assert.ok(Math.hypot(l[0] - 2, l[1] - 7.4) < 1e-6 && Math.abs(vor[1] - 6.4) < 1e-6, JSON.stringify([l, vor]));
  GBBEST.setze({});
  tick();
  assert.ok(Math.hypot(...KERN.spot('garage').pos.map((v, i) => v - LAGE.nach(2, 7.4)[i])) < 1e-9);
});
