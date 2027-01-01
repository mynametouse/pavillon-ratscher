// planer, V65: where „Hineingehen“ leads on a plot nobody has seen before (gbau/gb_ideen_blick.js wahl): not before a wall, not to the edge of the garden with the neighbours' lawn in the picture
// Run: node --test viz3/test/unit/planer_hinein.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DB, GRUND, grundstueck, hol, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
import { KLEIN } from '../../extra/entwurf/klein.mjs';
const { ENTWMOTOR } = await hol('grund/entwuerfe/entw_motor.js'),
  { ENTVORLAGEN } = await hol('entwurf/entwurf_vorlagen.js'),
  { GBIDBLICK } = await hol('gbau/gb_ideen_blick.js');
const beispiel = b =>
  GRUND.lies(readFileSync(new URL(`../../planer/beispiele/${b}.json`, import.meta.url), 'utf8')).paket;

for (const ort of ['hang', 'l-form'])
  test(`${ort}: every template is entered where there is something to see, and it is one's own garden`, async () => {
    const p = beispiel(ort);
    globalThis.GRUNDSTUECK = p;
    const site = ideenOrt(p),
      K = new Map();
    await ENTWMOTOR.lauf(site, { db: DB }, z => (z.karten || []).forEach(k => K.set(k.id, k)));
    assert.ok(K.size >= 10, `${K.size} gardens`);
    let eigen = 0,
      aus = 0;
    for (const k of K.values()) {
      // (as grund/entwurf_ein.js gastgeber hands them over)
      const T = ENTVORLAGEN.finde(k.id) || {},
        L = ENTVORLAGEN.blicke(k.id, k.idee.items, true),
        [a, b] = GBIDBLICK.wahl(k.idee, { site, db: DB, zeig: [L[0], L[1] || L[0]], mehr: L.slice(2), sicht: T.sicht }),
        erst = GBIDBLICK.platz(k.idee, { site, db: DB, zeig: L[0], sicht: (T.sicht && T.sicht[L[0]]) || '' });
      assert.ok(a && b, `${k.id}: a place to stand`);
      assert.ok(a.w >= 5, `${k.id}: ${a.w} at ${a.x}/${a.y}`);
      assert.ok(a.aus <= 0.25, `${k.id}: ${a.aus} of the picture is the neighbours'`);
      // the template's own piece is what one sees first, wherever it can be looked at
      if (erst && erst.w >= 6) assert.deepEqual([a.x, a.y], [erst.x, erst.y], k.id);
      eigen += !!erst && a.x === erst.x && a.y === erst.y;
      aus += a.aus / K.size;
    }
    assert.ok(eigen >= K.size * 0.6, `${eigen} of ${K.size} before their own piece`);
    assert.ok(aus < 0.06, `${aus.toFixed(3)} of the picture beyond the border, on average`);
  });

// F17, package 4: in a garden between walls the picture is the one from the terrace into the garden. On the terraced house's sample four of nineteen templates showed the wall of the house
// with its table, in yards one stood nowhere at all
for (const ort of ['reihe', 'innenhof', 'klein:hof-winzig', 'klein:reihe-west', 'klein:reihe-baum'])
  test(`${ort}: whoever comes into a small garden stands where the house opens and looks into the garden`, async () => {
    const { ENTWURF } = await hol('entwurf/entwurf.js'),
      { ENTDINGE } = await hol('entwurf/entwurf_dinge.js'),
      klein = ort.startsWith('klein:') && { ...KLEIN[ort.slice(6)](), land: 'BY', formen: true };
    globalThis.GRUNDSTUECK = klein ? { id: 'x', ort: { land: 'DE', bundesland: 'BY' }, grenze: klein.boundary } : grundstueck(ort); // prettier-ignore
    const site = klein || ideenOrt(globalThis.GRUNDSTUECK),
      L = ENTWURF.lies(site, {}),
      R = L.R;
    let n = 0;
    for (const { K } of ENTVORLAGEN.fuer(L, {})) {
      const I = ENTDINGE.idee(ENTWURF.zeichne(L, K, {}, { ...ENTWMOTOR.haken(site, DB), versuche: 1 })),
        B = ENTVORLAGEN.blicke(K.id, I.items, true),
        [a] = GBIDBLICK.wahl(I, { site, db: DB, zeig: [B[0], B[1] || B[0]], mehr: B.slice(2), sicht: (ENTVORLAGEN.finde(K.id) || {}).sicht }), // prettier-ignore
        r = a && (a.yaw * Math.PI) / 180,
        weg = a && R.lok(a.x + Math.sin(r), a.y + Math.cos(r))[1] - R.lok(a.x, a.y)[1];
      n++;
      assert.ok(a, `${K.id}: a place to stand`);
      assert.ok(weg > -0.2, `${K.id}: back at the house, ${weg.toFixed(2)} at ${a.x}/${a.y}`);
      assert.ok(R.lok(a.x, a.y)[1] < 8, `${K.id}: near the house`);
    }
    assert.ok(n >= 15, `${n} gardens`);
  });

test("what one is led to: the template's own piece first, on a large plot the big pond of the part for water", () => {
  const da = (...st) => st.map(q => ({ st: q }));
  assert.deepEqual(ENTVORLAGEN.blicke('wassergarten', da('terrasse', 'ent-ecke-teich', 'ent-ecke-leseecke', 'ent-beet'), true), ['ent-ecke-teich', 'ent-ecke-leseecke', 'terrasse']); // prettier-ignore
  const gross = da('terrasse', 'ent-ecke-teich', 'ent-z1-wasser', 'ent-z4-bank');
  assert.deepEqual(ENTVORLAGEN.blicke('wassergarten', gross, true), ['ent-z1-wasser', 'ent-ecke-teich', 'terrasse']);
  // (Falko's own garden is shown as its photos were taken)
  assert.deepEqual(ENTVORLAGEN.blicke('wassergarten', gross), ['ent-ecke-teich', 'terrasse']);
  assert.deepEqual(ENTVORLAGEN.blicke('gibt es nicht', gross), ['terrasse']);
});

// ---------------- the lie of the land ----------------
// a fire with lanterns to the north of it: on level ground one stands south of it and has them all in the picture
const PLATZ = { boundary: [[-20, -20], [20, -20], [20, 20], [-20, 20]], buildings: [], trees: [], things: [], land: 'TH' }, // prettier-ignore
  ding = (d, x, y) => ({ typ: 'ding', st: d === 'feuerschale' ? 'ent-ecke-feuerplatz' : 'licht', x, y, az: 0, o: { moebel: [{ d }], w: 0.4, d: 0.4, h: 0.5 } }), // prettier-ignore
  feuer = (pflanzen = []) => ({ items: [ding('feuerschale', 0, 0), ding('laterne', -1, 6), ding('laterne', 1, 6), ding('laterne', 0, 8)], pflanzen }), // prettier-ignore
  steht = (o = {}, g = feuer()) => GBIDBLICK.platz(g, { site: PLATZ, db: DB, zeig: 'ent-ecke-feuerplatz', ...o });

test('on level ground one looks at the fire with the lanterns behind it', () => {
  const p = steht();
  assert.ok(p.y < -3, `${p.x}/${p.y}`);
  assert.deepEqual(steht({ boden: () => 7.3 }), p, 'the same on a plateau');
});
test('not from below a wall, where its railing and its edge are in the picture', () => {
  const p = steht({ boden: (x, y) => (y < -2 ? -1.5 : 0) });
  assert.ok(p.y > -2, `${p.x}/${p.y}`);
});
test('not from behind a bank that hides it', () => {
  const p = steht({ boden: (x, y) => (y < -1 && y > -2.6 ? 1.9 : 0) });
  assert.ok(p.y > -2, `${p.x}/${p.y}`);
});
test('on a slope one looks along it or down, not up at the thing from its foot', () => {
  for (const k of [0.25, 0.45]) {
    const p = steht({ boden: (x, y) => k * y });
    assert.ok(k * (0 - p.y) < 0.9, `${k}: ${(k * -p.y).toFixed(2)} m below it`);
  }
});
test('nobody stands on the edge of a wall or in a shrub', () => {
  // (a wall two metres high runs north to south right where one would stand)
  const p = steht({ boden: x => (x > 0.2 ? 0 : 0.8) });
  assert.ok(Math.abs(p.x - 0.2) >= 0.5, `${p.x}`);
  // … nor with one's head in the leaves of what will be a big shrub: hazels all round, only the west is open
  const q = steht({}, feuer([[4.5, -4.5], [0, -6], [-4.5, -4.5], [6, 0], [4.5, 4.5]].map(([x, y]) => ({ id: 'hasel', x, y })))); // prettier-ignore
  assert.ok(q.x < -3, `${q.x}/${q.y}`);
});
