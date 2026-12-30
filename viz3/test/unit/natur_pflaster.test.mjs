// Paving (gbau/gb_pflaster.js): concrete pavers, clinker and grass pavers for ways, driveways and places – the bond, the row along the edge, the edging stones, what lies
// under a car and what it takes, how much rain runs off, and that a plan without paving knows none of it (pure, no browser)
// Run: node --test viz3/test/unit/natur_pflaster.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBKAUF } from '../../src/gbau/gb_kauf.js';
import { GBEINKAUF } from '../../src/gbau/gb_einkauf.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBPROJ } from '../../src/gbau/gb_projekte.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBPFLASTER as P } from '../../src/gbau/gb_pflaster.js';

const nah = (a, b, e, w) => assert.ok(Math.abs(a - b) <= e, `${w}: ${a} instead of ${b}`),
  gerade = (l, b) => ({ p: [[-l / 2, 0], [0, 0], [l / 2, 0]], b }), // prettier-ignore
  eck = (w, d) => ({ zu: true, p: [[-w / 2, -d / 2, 1], [w / 2, -d / 2, 1], [w / 2, d / 2, 1], [-w / 2, d / 2, 1]] }), // prettier-ignore
  weg = (o, f = gerade(8, 3)) => GBBAU.build('weg-frei', { belag: 'pflaster', rand: 'bord', last: 'auto', ...o, f }),
  platz = (o, f = eck(5, 4)) => GBBAU.build('platz-frei', { belag: 'pflaster', rand: 'bord', ...o, f }),
  flaeche = B => B.parts.find(p => /^weg_pf_/.test(p.m)),
  zeile = (B, re) => B.list.find(r => re.test(r.bez));

test('the bond: every place lies on one stone of the right size, as many to the square metre as are ordered, herringbone half this way and half that way', () => {
  for (const [name, S] of Object.entries(P.STEIN).flatMap(([b, V]) =>
    Object.entries(V).map(([v, S]) => [b + ' ' + v, S])
  )) {
    const [l, w, , kind] = S,
      M = new Map(),
      n = 460,
      G = 8 * l; // (a patch that repeats: whole stones in both directions)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = ((i + 0.5) / n) * G,
          y = ((j + 0.5) / n) * G,
          q = P.bond(S, x, y);
        assert.ok(Math.abs(q.p[0]) <= q.h[0] + 1e-9 && Math.abs(q.p[1]) <= q.h[1] + 1e-9, name);
        const k = q.id.join();
        if (!M.has(k)) M.set(k, { n: 0, h: q.h, m: [x - q.p[0], y - q.p[1]] });
        const e = M.get(k);
        e.n++;
        // (the stone's middle is the same from wherever on it one asks)
        nah(e.m[0], x - q.p[0], 1e-9, name + ' middle');
        nah(e.m[1], y - q.p[1], 1e-9, name + ' middle');
      }
    // (whole stones only: those with their middle well inside)
    const ganz = [...M.values()].filter(e => e.m[0] > l && e.m[0] < G - l && e.m[1] > l && e.m[1] < G - l),
      je = (G / n) ** 2;
    assert.ok(ganz.length > 20, name);
    for (const e of ganz) nah(e.n * je, l * w, l * w * 0.06, name + ' area');
    if (kind === 1) nah(ganz.filter(e => e.h[0] > e.h[1]).length / ganz.length, 0.5, 0.08, name + ' lying');
  }
  nah(1 / (0.204 * 0.102), 48, 0.2, 'clinker to the square metre, as the makers say');
  nah(1 / (0.6 * 0.4), 4.17, 0.01, 'grass pavers to the square metre');
});

test('the lattice: 42 of 100 open, no opening touches the next one or a joint', () => {
  const S = P.STEIN.rasengitter.reihe;
  let offen = 0;
  const n = 900;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const q = P.bond(S, (i / n) * 1.2 + 0.0003, (j / n) * 0.8 + 0.0003);
      if (!q.offen) continue;
      offen++;
      assert.ok(q.h[0] - Math.abs(q.p[0]) > 0.002 && q.h[1] - Math.abs(q.p[1]) > 0.002);
    }
  nah(offen / n / n, 0.42, 0.01, 'share of the openings (a maker says 42)');
});

test('the surface: one net as large as its outline, facing up, a row along the edge as wide as it says, whole stones across a driveway of three metres', () => {
  for (const B of [
    weg(),
    weg({ belag: 'klinker' }),
    weg({ belag: 'rasengitter' }),
    platz(),
    platz({ belag: 'klinker' }, eck(3.3, 2.2)),
  ]) {
    const p = flaeche(B),
      f = B.facts;
    let m2 = 0;
    for (let i = 0; i < p.tri.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map(j => p.tri[i + j]);
      if (p.nor[a * 3 + 2] < 0.5) continue; // (its side)
      const d =
        (p.pos[b * 3] - p.pos[a * 3]) * (p.pos[c * 3 + 1] - p.pos[a * 3 + 1]) -
        (p.pos[b * 3 + 1] - p.pos[a * 3 + 1]) * (p.pos[c * 3] - p.pos[a * 3]);
      assert.ok(d >= -1e-9, 'a triangle looks down');
      m2 += d / 2;
    }
    nah(m2, f.grund, f.grund * 0.004, f.name + ' m²');
    nah(B.extra.pflaster.m2, f.grund, 0.06, 'the same area everywhere');
    assert.ok(p.f.every(Number.isFinite) && p.uv.every(Number.isFinite));
    assert.ok(p.tri.length / 3 < 1500, 'triangles ' + p.tri.length / 3);
  }
  // the row: 1000 m added, never wider than a stone; the field begins with a joint on the left and ends with one on the right
  const p = flaeche(weg());
  const feld = [];
  for (let i = 0; i < p.uv.length; i += 2) p.uv[i] > 500 ? assert.ok(p.uv[i + 1] <= 0.1 + 1e-9) : feld.push(p.uv[i]);
  const breit = Math.max(...feld) - Math.min(...feld);
  nah(breit, 2.8, 1e-6, 'between the rows');
  nah(Math.min(...feld) / 0.2, Math.round(Math.min(...feld) / 0.2), 1e-6, 'a joint on the left');
  nah(Math.max(...feld) / 0.2, Math.round(Math.max(...feld) / 0.2), 1e-6, 'a joint on the right');
});

test('the bond lies along the way: its rows run square to it, whichever way it was drawn; a crooked place follows its long side', () => {
  for (const w of [0, 37, 90, 141, 180, 260]) {
    const a = (w * Math.PI) / 180,
      L = [-4, 0, 4].map(t => [t * Math.cos(a), t * Math.sin(a)]),
      r = P.richtung(L);
    nah(Math.abs(Math.sin(r.w - a)), 0, 1e-6, 'direction of a way at ' + w);
  }
  const c = Math.cos(0.4),
    s = Math.sin(0.4),
    E = eck(6, 3).p.map(([x, y]) => [x * c - y * s, x * s + y * c]);
  nah(Math.abs(Math.sin(2 * (P.richtung(E, true, true).w - 0.4))), 0, 1e-6, 'direction of a place');
  assert.ok(
    P.richtung(
      GBFORM.kurve(
        eck(4, 4).p.map(q => [q[0], q[1]]),
        true,
        0.2
      ),
      true,
      true
    ).klar < 1
  );
});

test('edging stones: along both sides of a way, all round a place, higher than the paving by a finger, their faces outside', () => {
  const B = weg(),
    p = B.parts.find(q => q.m === 'weg_randstein');
  nah(B.extra.pflaster.rand, 16, 0.1, 'metres');
  assert.equal(zeile(B, /^Randsteine/).m2, 16);
  assert.match(zeile(B, /^Randsteine/).bez, /× 8 cm/);
  nah(Math.max(...p.pos.filter((_, i) => i % 3 === 2)) - P.Z, 0.022, 0.003, 'above the paving');
  let raum = 0;
  for (let i = 0; i < p.tri.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(j => p.pos.slice(p.tri[i + j] * 3, p.tri[i + j] * 3 + 3));
    raum +=
      (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) /
      6;
  }
  // (open below: only its sides and its top are there; what is missing lies at z = −6 cm)
  assert.ok(raum > 0, 'inside out: ' + raum);
  assert.equal(zeile(platz(), /^Randsteine/).m2, 18);
  assert.ok(!platz({ rand: 'buendig' }).parts.some(q => q.m === 'weg_randstein'));
  assert.ok(zeile(platz({ rand: 'buendig' }), /^Beton unter der Randreihe/));
});

test('what lies under it: 35 cm of gravel for a car, 20 for people, 4 cm of chippings, sand in the joints; ordered loose, a quarter more', () => {
  const B = weg(),
    F = weg({ last: 'fuss' }),
    m2 = 24,
    grube = m2 + 16 * 0.15;
  nah(B.facts.grund, m2, 0.01, 'm²');
  assert.match(zeile(B, /^Schotter/).bez, /35 cm/);
  nah(zeile(B, /^Schotter/).m2, grube * 0.35 * 1.25, 0.02, 'gravel');
  assert.match(zeile(F, /^Schotter/).bez, /20 cm/);
  nah(zeile(F, /^Schotter/).m2, grube * 0.2 * 1.25, 0.02, 'gravel for people');
  nah(zeile(B, /^Wegesplitt/).m2, m2 * 0.044, 0.02, 'chippings');
  nah(zeile(B, /^Betonpflaster/).m2, m2 * 1.05, 0.06, 'stones');
  const fuge = 1 - (0.1958 * 0.0958) / 0.02;
  nah(zeile(B, /^Fugensand/).m2, m2 * fuge * 0.08 * 1.1, 0.02, 'sand');
  nah(zeile(B, /^Boden abtragen/).m2, grube * 0.46, 0.1, 'digging');
  nah(B.extra.aushub, zeile(B, /^Boden abtragen/).m2, 0.1, 'the weekend’s sheet digs as much');
  // grass pavers: by the piece, soil and seed for the openings, no sand
  const G = weg({ belag: 'rasengitter' });
  nah(zeile(G, /^Rasengittersteine/).m2, 104, 0, 'lattice stones');
  assert.ok(zeile(G, /^Erde und Kompost/) && zeile(G, /^Rasensaat/) && !zeile(G, /^Fugensand/));
  // clinker on edge takes nearly twice the stones
  assert.match(zeile(weg({ belag: 'klinker', verband: 'hochkant' }), /^Pflasterklinker/).bez, /hochkant/);
});

test('every row has its price and its weight, the sum of the list is that of its rows, a driveway comes by lorry and takes days', () => {
  for (const o of [
    {},
    { ton: 'anthrazit' },
    { ton: 'sand' },
    { belag: 'klinker' },
    { belag: 'klinker', verband: 'hochkant' },
    { belag: 'rasengitter' },
    { rand: 'stahl' },
    { rand: 'buendig', last: 'fuss' },
  ]) {
    const B = weg(o);
    for (const r of B.list) {
      const eur = GBLISTE.preis(r, B.o)[0],
        kg = GBKAUF.gewicht({ was: r.bez, menge: r.m2, einheit: r.einheit });
      if (!/^Boden abtragen/.test(r.bez)) assert.ok(eur > 0, r.bez + ': no price');
      if (!/^(Boden abtragen|Wegevlies|Rasensaat|Randband)/.test(r.bez)) assert.ok(kg > 0, r.bez + ': no weight');
    }
  }
  const B = weg(),
    E = GBEINKAUF.zusammen([B]);
  assert.match(E.fracht, /Lastwagen|liefern/);
  // gravel 19.6 t, stones 4.6 t, chippings 1.8 t, edging stones 0.7 t
  assert.ok(E.kg > 25500 && E.kg < 28500, 'kg ' + E.kg);
  nah(
    B.extra.pflaster.kg / 1000,
    26.4 * 0.35 * 1.25 * 1.7 + 24 * 0.044 * 1.7 + 24 * 0.184,
    0.1,
    'what the adviser says it weighs'
  );
  const h = GBPROJ.arbeit(B);
  assert.ok(h > 40 && h < 70, 'hours ' + h);
  assert.ok(h > GBPROJ.arbeit(weg({ last: 'fuss' })) + 5);
});

test('options: gravel knows none of these words, a wrong one is put right, an edge that thins out ends in a row set in concrete – and comes back', () => {
  const kies = GBKAT.opts('weg-frei', {
    belag: 'kies',
    rand: 'stein',
    ton: 'rot',
    verband: 'fisch',
    last: 'auto',
    f: gerade(6, 1.2),
  });
  for (const k of ['ton', 'verband', 'last']) assert.ok(!(k in kies), k);
  assert.equal(kies.rand, 'stein');
  const p = GBKAT.opts('weg-frei', {
    belag: 'pflaster',
    rand: 'weich',
    ton: 'rot',
    verband: 'hochkant',
    f: gerade(6, 1.2),
  });
  assert.deepEqual([p.rand, p.ton, p.verband, p.last], ['buendig', 'grau', 'reihe', 'fuss']);
  assert.equal(GBKAT.opts('weg-frei', { ...p, belag: 'kies' }).rand, 'weich');
  assert.equal(GBKAT.opts('platz-frei', { belag: 'klinker', rand: 'stein', f: eck(3, 3) }).rand, 'bord');
  assert.ok(!('last' in GBKAT.opts('platz-frei', { belag: 'platten', f: eck(3, 3) })));
  // a choice offers what makes sense for the covering
  const T = GBKAT.typ('weg-frei'),
    zeigt = (k, o) =>
      T.wahl
        .find(e => e.k === k)
        .opt.filter(q => !q.wenn || q.wenn(o))
        .map(q => q.id);
  assert.deepEqual(zeigt('rand', { belag: 'pflaster' }), ['buendig', 'bord', 'stahl']);
  assert.ok(!zeigt('rand', { belag: 'kies' }).includes('bord') && zeigt('rand', { belag: 'kies' }).includes('weich'));
  assert.deepEqual(zeigt('ton', { belag: 'klinker' }), ['rot', 'braun']);
  assert.deepEqual(zeigt('verband', { belag: 'pflaster' }), ['reihe', 'fisch']);
});

test('the adviser: gravel for two tonnes, how much of the rain runs off – seven tenths from paving, two from a lattice', () => {
  const sagt = (typ, B) => {
    const it = { id: 1, typ, x: 0, y: 0, az: 90, o: B.o, B };
    return GBREGELN.check([it], { grenze: null, buildings: [], trees: [] }).filter(n =>
      /pflaster/.test(n.key || n.k || JSON.stringify(n))
    );
  };
  nah(P.regen('pflaster', 24, 20), 336, 1e-6, 'litres');
  nah(P.regen('rasengitter', 24, 20), 96, 1e-6, 'litres');
  const W = P.rat(weg());
  assert.match(W[0][2], /24 m².*zwei Tonnen.*35 cm Schotter/);
  assert.match(W[1][2], /etwa 340 Liter/);
  assert.match(P.rat(weg({ belag: 'rasengitter' }))[1][2], /versickert das meiste.*nur etwa 100 Liter/);
  assert.equal(P.rat(weg({ last: 'fuss' }, gerade(4, 1))).length, 1, 'a small path says nothing about rain');
  assert.ok(sagt('weg-frei', weg()).length >= 2 && sagt('platz-frei', platz()).length >= 2);
});

test('the cards: a paved and a clinker path, a driveway in each of the three, three places – each builds, costs something and has nothing against it', () => {
  const K = [...GBKAT.typ('weg-frei').karten, ...GBKAT.typ('platz-frei').karten].filter(k => P.ist(k.o.belag));
  assert.deepEqual(
    K.map(k => k.id),
    ['pflaster', 'klinker', 'einfahrt', 'einfahrt-klinker', 'einfahrt-gitter', 'pflaster', 'klinker', 'rasengitter']
  );
  for (const k of K) {
    const typ = k.f.zu ? 'platz-frei' : 'weg-frei',
      B = GBBAU.build(typ, { ...k.o, f: k.f });
    assert.ok(GBLISTE.summe(B).alles > 300, k.name);
    if (k.id.startsWith('einfahrt'))
      assert.ok(B.facts.breit === 3 && B.o.last === 'auto' && /^Einfahrt aus /.test(B.facts.name), k.name);
    // the plan's outline is the paved one, its ends are square
    nah(GBFORM.inhalt(B.foot.form), B.facts.grund, 0.01, k.name);
    const schlimm = GBREGELN.check([{ id: 1, typ, x: 0, y: 0, az: 90, o: B.o, B }], {
      grenze: null,
      buildings: [],
      trees: [],
    }).filter(n => n.lvl === 'warn' || n.lvl === 'hint');
    assert.deepEqual(
      schlimm.map(n => n.text),
      [],
      k.name
    );
  }
});

test('a car stands along the way it is set on, along the longer side of its place or its roof, and as somebody likes where neither is', () => {
  const lege = (typ, L, o) => ({ typ, ...GBFORM.legen(L, o) }),
    weg = lege('weg-frei', [[9.2, 19.9], [9.2, 13.5], [9.1, 1.2]], { b: 3 }), // prettier-ignore
    bogen = lege('weg-frei', [[-20, 0], [-14, 1], [-10, 5], [-9, 11]], { b: 3 }), // prettier-ignore
    platz = lege('platz-frei', [[0, 0, 1], [2.5, 0, 1], [2.5, 5, 1], [0, 5, 1]], { zu: true }), // prettier-ignore
    dach = { typ: 'sitzpavillon', x: 30, y: 0, az: 235, o: { w: 3.2, d: 5 } },
    hof = lege('platz-frei', [[24, -6, 1], [40, -6, 1], [40, 6, 1], [24, 6, 1]], { zu: true }), // prettier-ignore
    alle = [weg, bogen, platz, dach, hof],
    // the angle between two directions, whichever way they point
    ab = (r, w) => (Math.acos(Math.min(1, Math.abs(r[0] * Math.cos(w) + r[1] * Math.sin(w)))) * 180) / Math.PI;
  assert.ok(ab(P.laengs(alle, 9.6, 10), Math.PI / 2) < 1.5, 'along the drive');
  const [a, b] = [P.laengs(alle, -17, 0.4), P.laengs(alle, -9.4, 9)];
  assert.ok(ab(a, 0) < 15 && ab(b, Math.PI / 2) < 20, 'and along its bend: ' + JSON.stringify([a, b]));
  assert.ok(ab(P.laengs(alle, 1.2, 2), Math.PI / 2) < 0.5, 'along the longer side of the parking place');
  // (a roof in the middle of a yard: the roof counts. Its depth lies 90° left of its azimuth 235°)
  assert.ok(ab(P.laengs(alle, 30.3, 0.4), ((180 - 235) * Math.PI) / 180) < 0.5, 'under the roof');
  assert.ok(ab(P.laengs(alle, 25, -5), 0) < 0.5, 'beside it: along the yard');
  assert.equal(P.laengs(alle, 5, -20), null);
});
