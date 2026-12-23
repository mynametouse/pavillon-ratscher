// echt-bauen werkplan: how every planned building is really built (gbau/gb_werk.js, gb_werk_klein.js, gb_werk_texte.js) – the plans of all
// types keep the laws of the contract (docs/plans/auftraege/echt-bauen.md): every part set once, nothing in the air, helpers go again,
// two for what is heavy, the sum is the finished building. GBWERK.pruefe says what is wrong with a plan; here it runs over the catalogue
// and over the plans buildings bring themselves (gbau/gb_wg.js). Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import '../../src/gbau/gb_innen.js';
import { GBAUFBAU } from '../../src/gbau/gb_aufbau.js';
import { GBOEFFREIN } from '../../src/gbau/gb_oeffnung_rein.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { GBWKLEIN } from '../../src/gbau/gb_werk_klein.js';

// (walls, terraces … bring their own plans from gbau/gb_gelaende_werk.js: garten_gelaende.test.mjs checks their laws)
// (natur-spass: what is fun brings the kit's plan with steps of its own: natur_spass.test.mjs checks the same laws)
const TYPEN = GBKAT.TYPEN.filter(T => !T.fl && !T.gel && !T.spass && !T.ohneKarte),
  // what changes the way of building: foundation, roof, ridge, cladding, covering, openings, porch, a house behind it, size
  HAUS = [
    { dach: 'sattel', first: 'traufe', wand: 'stulp', veranda: 1.8, w: 4.2, fenster: 'zwei', tuer: 'doppel' },
    { dach: 'pult', wand: 'block', fund: 'platten', fenster: 'band', tuer: 'glas', farbe: 'rot' },
    { dach: 'flach', deck: 'gruen', fund: 'beton', regen: true, tuer: 'doppelglas' },
    { an: 'x', traufe: 2.1, aufz: 2.3 },
    { an: 'x', traufe: 3.4, wand: 'stulp', fund: 'beton', durch: { a: 0, b: 0.9, h: 2 } },
    { deck: 'ziegel', neig: 30, dach: 'sattel', fund: 'schraub', innen: 'leer' },
    { deck: 'blech', dach: 'sattel', first: 'giebel', veranda: 1.5, fenster: 'keine', regen: true },
    { deck: 'well', dach: 'pult', wand: 'deckel', fenster: 'tief' },
    { gross: true },
    { klein: true },
    { oeffnungen: true },
  ],
  OFFEN = [
    { dach: 'sattel', first: 'traufe', deck: 'ziegel', neig: 25 },
    { an: 'x', traufe: 2.1, aufz: 2.3 },
    { an: 'x', traufe: 3.2, deck: 'blech', gelaender: false },
    { gross: true },
    { klein: true },
  ],
  form = (T, o) => {
    if (o.gross) return { w: T.lim.w[1], d: T.lim.d[1], h: T.lim.h[1] };
    if (o.klein) return { w: T.lim.w[0], d: T.lim.d[0], h: T.lim.h[0] };
    if (o.oeffnungen)
      return {
        oeff: [
          { art: 'tuer', w: 'v', a: 0, b: 0.85 },
          { art: 'fenster', w: 'h', a: 0.3, b: 0.8 },
          { art: 'fenster', w: 'l', a: 0, b: 0.8 },
          { art: 'tuer', w: 'r', a: 0, b: 0.8 },
        ],
        oeffv: GBOEFFREIN.stand(GBKAT.opts(T.id, {})),
      };
    return Object.assign({}, o);
  },
  // the plain building of every type, and a few forms each – shifted from type to type, so that each form is built by three houses
  FAELLE = TYPEN.flatMap((T, i) => {
    const L = T.kind === 'haus' ? HAUS : OFFEN,
      n = T.kind === 'haus' ? 3 : 2;
    return [{}, ...Array.from({ length: n }, (_, k) => L[(i * n + k) % L.length])].map(o => [T, form(T, o)]);
  }),
  // a gable as the bungalow's (garten_wg.test.mjs)
  WIRT = {
    art: 'giebel',
    vor: 0.5,
    uk: [
      [-2.95, 3 - 0.42 * 2.95],
      [0, 3],
      [2.95, 3 - 0.42 * 2.95],
    ],
    first: { x: 0, z: 3, tan: 0.42 },
    wandOk: 2.15,
    oeff: [
      { a: -0.4, b: 0.4, s: 0.12, h: 2.02, tuer: true },
      { a: -1.32, b: -0.62, s: 1, h: 1.8, tuer: false },
    ],
  },
  GIEBEL = [
    {},
    { wgdach: 'vsg', wgboden: 'dielen' },
    { wgbruest: 'ohne', wgboden: 'kies', w: 4.2, d: 4 },
    { typ: 'anbau-raum', fenster: 'zwei', deck: 'schindel', w: 3, d: 2.4 },
    { typ: 'anbau-vordach', w: 3.6, d: 3, deck: 'glas' },
    { typ: 'anbau-veranda', w: 3.6, d: 2.4 },
  ],
  anGiebel = o =>
    GBBAU.build(
      o.typ || 'anbau-wintergarten',
      Object.assign({ an: 'bungalow', traufe: 1.96, form: 'giebel', wirt: WIRT, w: 3.6, d: 3.1 }, o)
    ),
  // built once, used by every test
  PLAENE = new Map(),
  plaene = () => {
    if (!PLAENE.size)
      for (const [T, o] of FAELLE) {
        const B = GBBAU.build(T.id, o);
        PLAENE.set(T.id + ' ' + JSON.stringify(o), { T, o, B, W: GBWERK.planVon(B) });
      }
    return PLAENE;
  };

test('every building of the catalogue has a plan; areas, fences and a thing on its own have none', () => {
  for (const [tag, { T, B, W }] of plaene()) {
    assert.ok(W && W.schritte.length >= (T.kind === 'klein' ? 4 : 11), `${tag}: ${W && W.schritte.length} steps`);
    assert.equal(W.typ, T.id);
    assert.ok(W.name && W.annahmen.every(a => a.text && ['angenommen', 'modell'].includes(a.art)), tag);
    if (T.kind === 'klein')
      assert.ok(
        // (v25-maschinen, v25-fertigung: a machine brings its own)
        GBWKLEIN.typen.includes(T.id) || (T.vs && (T.vs.schritte || T.vs.werk)) || [T.werk, T.auf].some(q => q && q.schritte),
        T.id + ' has a plan of its own, not the general one'
      );
    // the steps go with the building's phases
    const N = new Set(['Vorbereiten', 'Einrichtung', 'Fertigstellen', ...GBAUFBAU.phasenVon(B).map(p => p.name)]);
    for (const s of W.schritte) assert.ok(N.has(s.phase), `${tag}: ${s.id} belongs to the phase ${s.phase}`);
  }
  for (const id of ['rasen', 'staudenbeet', 'hecke', 'lattenzaun', 'gartentor'].filter(id => GBKAT.typ(id)))
    assert.equal(GBWERK.planVon(GBBAU.build(id, {})), null, id);
  // (echt-bauen gelaende: ponds, a brook, gravel and slabs are dug and laid – they have plans of their own)
  for (const id of ['teich', 'teich-rund', 'teich-lang', 'teichfrei', 'wasserlauf', 'kies', 'platten'])
    assert.ok(GBWERK.planVon(GBBAU.build(id, {})).schritte.length >= 7, id);
  assert.equal(GBWERK.planVon(null), null);
});

test('the laws, over every type in several forms: once each, on something that stands, two for the heavy, nothing left over', () => {
  const schlecht = [];
  for (const [tag, { B, W }] of plaene()) for (const p of GBWERK.pruefe(B, W)) schlecht.push(tag + ': ' + p);
  assert.deepEqual(schlecht.slice(0, 12), []);
});

test('what carries stands before what it carries: no step goes back to an earlier phase, few parts come before theirs', () => {
  for (const [tag, { T, o, W }] of plaene()) {
    const H = new Map(W.teile.map(t => [t.id, t]));
    let vor = 0;
    for (const s of W.schritte) {
      assert.ok(s.ph >= vor, `${tag}: ${s.id} (${s.ph}) after a step of phase ${vor}`);
      vor = s.ph;
      for (const id of s.setzt) {
        const t = H.get(id);
        if (t.hilf || t.tuer || T.kind === 'klein') continue;
        for (const p of t.p) {
          if (p.ph === s.ph) continue;
          // at a house nobody gets behind the back wall later: its boards go up with the frame; and the porch's posts need a board to stand on
          const frueh =
            s.ph === 3 && ((o.an && p.bg === 'h' && /Schalung|Innenseite/.test(p.bt)) || p.bt === 'Verandadiele');
          assert.ok(frueh, `${tag}: ${id} (phase ${p.ph}) in ${s.id} (phase ${s.ph})`);
        }
      }
    }
  }
});

test('few enough parts to follow and to draw, one for every hole, and a footing of the same number fills it', () => {
  for (const [tag, { T, W }] of plaene()) {
    const ohne = W.teile.filter(t => t.tief == null);
    assert.ok(ohne.length <= (T.kind === 'haus' ? 390 : 260), `${tag}: ${ohne.length} parts`);
    for (const t of W.teile)
      if (/^loch-/.test(t.id)) {
        assert.ok(t.hilf && t.tief > 0.1 && t.tief <= 0.9 && t.p.length === 1, `${tag}: ${t.id}`);
        const f = W.teile.find(q => q.id === t.id.replace(/^loch/, 'fund'));
        if (!f) continue;
        const [a, b] = [t.p[0].a, f.p[0].a],
          mitte = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2];
        assert.ok(
          mitte[0] > a[0] && mitte[0] < a[1] && mitte[1] > a[2] && mitte[1] < a[3],
          `${tag}: ${f.id} is in its hole`
        );
      }
  }
});

test('a frame is put together lying and raised in the next step: the grips fit in both poses', () => {
  let n = 0;
  for (const [tag, { W }] of plaene())
    W.schritte.forEach((s, i) => {
      if (!s.liegt) return void assert.ok(!s.griffe.some(g => g.liegend), `${tag}: ${s.id}`);
      n++;
      const L = GBWERK.lage(s),
        auf = W.schritte[i + 1];
      assert.ok(
        auf.richtet && auf.richtet.teile.every(id => s.liegt.teile.includes(id)),
        `${tag}: ${s.id} is raised next`
      );
      assert.ok(Math.abs(Math.abs(L.winkel) - Math.PI / 2) < 1e-9, tag);
      const T = new Map(W.teile.map(t => [t.id, t]));
      for (const g of s.griffe) {
        if (g.ort) continue;
        // turned about the axis both are the same point, and lying it is within reach over the ground
        const um = (p, i) => p[i] - L.um[i],
          r = p => (L.achse[0] ? Math.hypot(um(p, 1), um(p, 2)) : Math.hypot(um(p, 0), um(p, 2)));
        assert.ok(Math.abs(r(g.an) - r(g.liegend.an)) < 0.004, `${tag}: ${s.id} ${g.art}`);
        assert.ok(g.liegend.an[2] > -0.05 && g.liegend.an[2] < 1, `${tag}: ${s.id} ${g.art} at ${g.liegend.an[2]} m`);
        if (g.teil && T.has(g.teil) && ['setzen', 'legen'].includes(g.art)) {
          const h = GBWERK.huelleVon(T.get(g.teil).p);
          for (let k = 0; k < 3; k++)
            assert.ok(
              g.an[k] > h[2 * k] - 0.05 && g.an[k] < h[2 * k + 1] + 0.05,
              `${tag}: ${s.id} holds ${g.teil} where it will stand`
            );
        }
      }
    });
  assert.ok(n > 60, n + ' frames');
});

test('who sets a part holds it where it is', () => {
  for (const [tag, { W }] of plaene()) {
    const T = new Map(W.teile.map(t => [t.id, t]));
    for (const s of W.schritte)
      for (const g of s.griffe) {
        const t = g.teil && T.get(g.teil);
        if (!t || !t.p.length || !['setzen', 'legen'].includes(g.art)) continue;
        const h = GBWERK.huelleVon(t.p);
        for (const an of [g.an, g.an2])
          if (an)
            for (let k = 0; k < 3; k++)
              assert.ok(
                an[k] > h[2 * k] - 0.35 && an[k] < h[2 * k + 1] + 0.35,
                `${tag}: ${s.id} ${g.art} ${t.id} at ${an}, it is ${h}`
              );
      }
  }
});

test('the laws notice what is wrong', () => {
  const B = GBBAU.build('laube', {}),
    neu = () => structuredClone(GBWERK.planVon(B)),
    sagt = (tu, was) => {
      const W = neu();
      tu(W);
      const P = GBWERK.pruefe(B, W);
      assert.ok(
        P.some(p => was.test(p)),
        `${was}: ${P.slice(0, 3).join(' | ') || 'nothing said'}`
      );
    },
    schritt = (W, id) => W.schritte.find(s => s.id === id);
  assert.deepEqual(GBWERK.pruefe(B, neu()), []);
  assert.deepEqual(GBWERK.pruefe(B, null), ['kein Plan']);
  sagt(W => schritt(W, 'steine').setzt.pop(), /0 Mal gesetzt|Teil fehlt/);
  sagt(W => W.schritte.reverse(), /hängt in der Luft/);
  sagt(W => (schritt(W, 'fertig').nimmt = []), /Hilfsteil bleibt stehen/);
  sagt(W => (schritt(W, 'steine').achten = ''), /achten fehlt/);
  sagt(W => (schritt(W, 'steine').was = 'Ein Stein ist undefined cm breit.'), /Fehler im Text/);
  sagt(W => (W.schritte[4].fehler = W.schritte[3].fehler), /wie in Schritt/);
  sagt(W => W.schritte.forEach(s => s.griffe.forEach(g => (g.mit = null))), /trägt einer allein/);
  sagt(W => (W.teile.find(t => /^diele/.test(t.id)).p[0].a[1] -= 0.3), /davon gesetzt|andere Umrisse/);
});

test('texts: said to a beginner, with the numbers of this building, never „du“, never a promise that it holds', () => {
  const alle = new Set();
  for (const [tag, { W }] of plaene())
    for (const s of W.schritte)
      for (const k of ['titel', 'was', 'achten', 'fehler', 'sicher'])
        if (s[k] && !alle.has(s[k])) {
          alle.add(s[k]);
          const wo = `${tag}: ${s.id} ${k}: ${s[k]}`;
          assert.ok(!/\b(du|dir|dich|dein\w*)\b/i.test(s[k]), wo);
          assert.ok(!/\bDIN\b|\bEN \d|statisch sicher|garantiert/.test(s[k]), wo);
          assert.ok(k === 'titel' || /[.!?]$/.test(s[k]), wo);
          assert.ok(k !== 'titel' || s[k].length <= 48, wo);
          assert.ok(s[k].length <= 520, wo);
        }
  assert.ok(alle.size > 600, alle.size + ' different sentences');
  const W = GBWERK.plan('laube', { w: 4, d: 3 }),
    t = W.schritte.map(s => s.was).join(' ');
  assert.match(t, /4 × 3 m/);
  // glass overhead and rafters: ask somebody who knows
  assert.match(
    GBWERK.plan('gewaechshaus', {})
      .schritte.map(s => s.sicher)
      .join(' ') + JSON.stringify(GBWERK.plan('gewaechshaus', {}).annahmen),
    /Zimmermann|Statiker/
  );
});

test('a building that brings its own plan keeps it (the winter garden at a gable), and that plan keeps the laws too', () => {
  for (const o of GIEBEL) {
    const B = anGiebel(o),
      W = GBWERK.planVon(B);
    assert.equal(typeof B.werk, 'function');
    assert.deepEqual(
      W.schritte.map(s => s.id),
      B.werk().schritte.map(s => s.id)
    );
    // (it names its helpers' grips more loosely; that every part touches what carries it holds for it to the millimetre)
    assert.deepEqual(GBWERK.pruefe(B, W, { streng: false }), [], JSON.stringify(o));
    assert.deepEqual(
      GBWERK.pruefe(B, W).filter(p => /Luft|Mal gesetzt|bleibt stehen|fehlt/.test(p)),
      [],
      JSON.stringify(o)
    );
  }
});

test('the plan is arithmetic: the same twice, and the building stays as it was', () => {
  const B = GBBAU.build('sauna', {}),
    vorher = JSON.stringify(B.parts),
    a = JSON.stringify(GBWERK.planVon(B));
  assert.equal(JSON.stringify(GBWERK.planVon(B)), a);
  assert.equal(JSON.stringify(B.parts), vorher);
});
