// staking a garden out with two tapes (gg/gg_papier_absteck_rein.js, _liste.js, _absteck.js): do the two lengths lead to the place, does nothing stand in a tape's way, does the phone read
// what the paper holds? The folder and the page themselves: viz3/test/planer_absteck.py
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis;
const { GGPAPIERREIN: R } = await import('../../src/gg/gg_papier_rein.js');
const { GGABSTECKREIN: A } = await import('../../src/gg/gg_papier_absteck_rein.js');
const { GGABSTECKLISTE: L } = await import('../../src/gg/gg_papier_absteck_liste.js');
const { GGABSTECK: K } = await import('../../src/gg/gg_papier_absteck.js');
const { GGPAPIERBLATT: B } = await import('../../src/gg/gg_papier_blatt.js');
const { GBFORM } = await import('../../src/gbau/gb_form.js');

const { hypot, cos, sin, PI } = Math,
  Q = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], // prettier-ignore
  rund = (x, y, a, b, n = 48) =>
    Array.from({ length: n }, (_, i) => [x + a * cos((i * 2 * PI) / n), y + b * sin((i * 2 * PI) / n)]),
  nah = (a, b, t, was) => assert.ok(Math.abs(a - b) <= t, `${was || ''} ${a} statt ${b}`);
let id = 0;
const ding = (typ, name, gruppe, P, o = {}) => ({ id: 'd' + ++id, typ, name, gruppe, kind: 'klein', P, m2: R.flaeche(P), w: 1, d: 1, h: 0.1, jahr: 2026, stand: 'geplant', eur: 10, eigen: 6, std: 2, flaeche: true, ...o }); // prettier-ignore
// 22 × 40 metres, the house in the north; a round pond, a bed with a swinging edge along the way, a hedge, trees behind it
function garten(o = {}) {
  id = 0;
  const BEETE = 'Beete, Rasen und Wiesen',
    W = 'Wege und Plätze';
  return {
    name: 'Mustergarten', entwurf: 'A', titel: 'Muster', tag: '2026-12-31', grenze: Q(0, 0, 22, 40),
    haus: [{ name: 'Haus', nachbar: false, h: 8, P: Q(6, 28, 10, 8) }, { name: 'Nachbarhaus', nachbar: true, h: 8, P: Q(28, 28, 10, 8) }],
    alt: { flaechen: [{ art: 'terrasse', P: Q(8, 25, 6, 3) }], wege: [], linien: [] },
    baeume: [],
    dinge: [
      ding('platz-frei', 'Splittplatz', W, Q(2, 12, 5, 4)),
      ding('weg-frei', 'Splittweg', W, Q(10.4, 6, 1.2, 19), { achse: [[11, 25, 1], [11, 6, 1]], breit: 1.2 }),
      ding('teich-frei', 'Naturteich', 'Teich und Wasser', rund(17, 16, 3, 2).map(([x, y], i) => [x + 0.25 * sin(i / 3), y])),
      ding('sitzkreis', 'Kiesplatz', W, rund(4.5, 5, 1.8, 1.8)),
      ding('stauden-frei', 'Blumenbeet', BEETE, [...Array.from({ length: 21 }, (_, i) => [13.4 + 0.5 * sin(i / 2.5), 7 + i * 0.3]), [11.6, 13], [11.6, 7]]),
      ding('hochbeet', 'Hochbeet', BEETE, Q(16, 5, 1.2, 2.4), { flaeche: false, h: 0.45 }),
      ding('hecke-frei', 'Schnitthecke', 'Pflanzen', Q(0.4, 0.5, 21, 0.8), { h: 1.8, achse: [[0.4, 0.9, 1], [21.4, 0.9, 1]], breit: 0.8 }),
    ],
    gehoelze: [[3, 20], [19, 24], [19.5, 3]].map(([x, y], i) => ({ key: i ? 'aronia' : 'apfel', name: i ? 'Aronia' : 'Apfel', latein: '', x, y, h: i ? 2 : 6, w: i ? 2 : 6, wuchs: i ? '' : 'baum', bl: null, ernte: null, pflanz: [10, 3], eur: 20, jahr: 2026 })),
    arten: {}, einkauf: { eur: 100, fracht: '', gruppen: [] }, jahre: [{ jahr: 2026, titel: '2026' }], umbau: [], heute: 2026, summe: { eur: 100, eigen: 80, holz: 0, m3: 0, std: 10 }, hinweise: [], hoehen: [], hoehenWas: '', quellen: [], amt: '', boden: null, ...o,
  }; // prettier-ignore
}
const plan = D => A.plan(D, R.sorten(D)),
  pfloecke = P => P.teile.flatMap(t => t.Z.flatMap(z => z.L.filter(e => !e.wie).map(e => ({ t, z, e }))));

test('two lengths, two corners: the peg stands where the plan has it', () => {
  const D = garten(),
    P = plan(D),
    ort = b => P.ecken.find(e => e.b === b) || pfloecke(P).map(q => q.e).find(e => e.id === b); // prettier-ignore
  assert.ok(P.n > 25 && P.n < 80, 'Pflöcke ' + P.n);
  assert.equal(P.ohne, 0);
  assert.equal(P.schraeg, false);
  let n = 0;
  for (const { z, e } of pfloecke(P)) {
    if (e.wand) continue;
    assert.ok(e.von, `${e.id} (${z.name}) hat keine zwei Längen`);
    const [[a, la], [b, lb]] = e.von,
      [f, g] = [ort(a), ort(b)],
      p = A.schnitt([f.x, f.y], [g.x, g.y], la, lb, [e.x, e.y]);
    // (written to the centimetre: where the tapes meet flat that is a few more)
    nah(hypot(p[0] - e.x, p[1] - e.y), 0, 0.05, e.id);
    assert.ok(e.fehler < 0.25, `${e.id} kann ${e.fehler} m danebenstehen`);
    n++;
  }
  assert.ok(n > 20);
});

test('no tape goes through the house, none is longer than fifty metres', () => {
  const D = garten(),
    P = plan(D),
    H = D.haus[0].P;
  for (const { e } of pfloecke(P))
    for (const [b, l] of e.von || []) {
      assert.ok(l <= 50);
      const f = P.ecken.find(q => q.b === b);
      if (!f) continue;
      for (let i = 1; i < 20; i++) {
        const [x, y] = [f.x + ((e.x - f.x) * i) / 20, f.y + ((e.y - f.y) * i) / 20];
        assert.ok(!GBFORM.drin(H, x, y) || GBFORM.abstand(H, x, y) < 0.08, `${e.id} von ${b} durchs Haus`);
      }
    }
});

test('a hose through the pegs lies where the line is planned; an edge that is there already needs none', () => {
  const D = garten(),
    P = plan(D),
    Z = P.teile.flatMap(t => t.Z),
    teich = Z.find(z => z.name === 'Naturteich'),
    S = GBFORM.kurve(teich.L.map(e => [e.x, e.y, e.ecke ? 1 : 0]), true, 0.1), // prettier-ignore
    soll = D.dinge.find(d => d.name === 'Naturteich').P;
  for (const p of S) assert.ok(A.daneben(p, soll, true) < 0.25);
  assert.ok(teich.L.length < 12);
  // a circle: its middle and a string; a way: its middle line; the bed: only where it is not at the way
  const kreis = Z.find(z => z.name === 'Kiesplatz'),
    w = Z.find(z => z.name === 'Splittweg'),
    beet = Z.find(z => z.name === 'Blumenbeet');
  assert.equal(kreis.form, 'kreis');
  nah(kreis.r, 1.8, 0.02);
  assert.equal(kreis.L.length, 1);
  assert.equal(w.form, 'linie');
  assert.equal(w.L.length, 2);
  assert.equal(w.b, 1.2);
  assert.ok(beet.an.some(q => q.nr === w.nr), 'das Beet liegt am Weg'); // prettier-ignore
  assert.ok(beet.L.every(e => e.x > 11.5));
});

test('the order is that of the work, every peg has a name of its own', () => {
  const P = plan(garten()),
    N = pfloecke(P).map(q => q.e.id);
  assert.deepEqual(P.teile.map(t => t.id), ['fest', 'teich', 'bau', 'gehoelz', 'stauden'].filter(t => P.teile.some(q => q.id === t))); // prettier-ignore
  assert.equal(new Set(N).size, N.length);
  for (const { z, e } of pfloecke(P)) assert.equal(parseInt(e.id, 10), z.nr);
  // A and B are where most is measured from
  assert.deepEqual(P.ecken.slice(0, 2).map(e => e.b), ['A', 'B']); // prettier-ignore
  assert.ok(P.ecken.every(e => e.hilf || /^(Süd|Nord|Ost|West)/.test(e.wo)));
});

test('on a slope the lengths are those of a tape over the ground, on level ground those of the plan', () => {
  const eben = garten(),
    // a hill across the garden, three metres high
    h = (x, y) => 3 * Math.exp(-(((y - 14) / 5) ** 2)),
    D = garten();
  assert.equal(A.boden(eben, () => 100, () => 100.2), null); // prettier-ignore
  D.boden = A.boden(D, h, h);
  const P = plan(D);
  assert.equal(P.schraeg, true);
  const H = A.hoehe(D.boden, D.boden.h);
  nah(H(11, 14), 3, 0.15);
  let laenger = 0;
  for (const { e } of pfloecke(P))
    for (const [b, l] of e.von || []) {
      const f = P.ecken.find(q => q.b === b);
      if (!f) continue;
      const luft = hypot(f.x - e.x, f.y - e.y);
      assert.ok(l >= luft - 0.011, `${e.id} von ${b}: ${l} kürzer als ${luft}`);
      if (l > luft + 0.05) laenger++;
    }
  assert.ok(laenger > 5, 'über den Hügel ist das Band länger: ' + laenger);
  // straight over a hollow it does not touch the ground
  nah(
    A.band([0, 0], [10, 0], x => -((x - 5) ** 2) / 10 - 0),
    hypot(5, 2.5) * 2,
    1.2
  );
  nah(
    A.band([0, 0], [10, 0], x => (x - 5) ** 2 / 25),
    10,
    0.01
  );
});

test('without a house one measures from the corners of the property; without anything planned there is no sheet', () => {
  const P = plan(garten({ haus: [] }));
  assert.ok(P.ecken.length >= 2 && P.ecken.filter(e => !e.hilf).every(e => e.was === 'Grenze'));
  assert.equal(P.ohne, 0);
  const D = garten({ dinge: [], gehoelze: [] }),
    E = B.entwurf(D);
  assert.equal(plan(D).n, 0);
  assert.equal(K.blaetter(D, E, () => 'x'), ''); // prettier-ignore
  assert.equal(K.masse(D, E), ''); // prettier-ignore
});

test('the phone reads what the paper holds: every place, length, name and word', () => {
  for (const D of [
    garten(),
    garten({
      boden: A.boden(
        garten(),
        (x, y) => y / 8,
        (x, y) => y / 8
      ),
    }),
    garten({ haus: [] }),
    garten({ name: 'Omas Garten – „Süd“ 🌳', titel: '' }),
  ]) {
    // prettier-ignore
    const P = plan(D),
      B = L.packe(D, P),
      T = L.lies(B);
    assert.ok(T, 'lesbar');
    assert.equal(T.garten, D.name);
    assert.equal(T.tag, D.tag);
    assert.equal(T.n, P.n);
    assert.deepEqual(T.ecken.map(e => [e.b, e.was, e.x, e.y, e.a, e.b2]), P.ecken.map(e => [e.b, e.was, e.x, e.y, e.a, e.b2])); // prettier-ignore
    assert.deepEqual(T.paare.map(p => p.d), P.paare.map(p => p.d)); // prettier-ignore
    assert.deepEqual(T.teile.map(t => t.name), P.teile.map(t => t.name)); // prettier-ignore
    const zeile = e => [e.id, e.x, e.y, !!e.wie, e.wie ? null : e.von || null, e.wand || null];
    assert.deepEqual(T.teile.flatMap(t => t.Z.map(z => [z.nr, z.name, z.form, z.L.map(zeile)])), P.teile.flatMap(t => t.Z.map(z => [z.nr, z.name, z.form, z.L.map(zeile)]))); // prettier-ignore
    assert.deepEqual(T.teile.flatMap(t => t.Z.map(z => L.worte(z).art)), P.teile.flatMap(t => t.Z.map(z => L.worte(z).art))); // prettier-ignore
    // as letters for a printed code and for a message
    for (const c of [true, false]) assert.deepEqual([...L.bytes(L.wort(B, c))], [...B]);
    assert.match(L.wort(B, true), /^Q[0-9A-Z$*+.-]+$/);
    assert.match(L.wort(B), /^L[A-Za-z0-9_-]+$/);
  }
});

test('a code printed on the last day of 2026 is still read: the letters stay as they are', () => {
  // (an invented terraced house. Whoever changes the form of the bytes gives them another number and reads this one as before: the paper is in somebody's hand)
  const T = L.lies(L.bytes('QJ239N1CG0QV9ZCP.A6.E6CBBCBBTMH4LN6WP$AYBJAB.PPGB3ZQ0V9000174V60QM$000KHKB1M891UTHA221D09KJB00F-9800LHUNFI0LJ000LN4KM1Y4YW00F10L2H8930$4500.9T+1XC*9E+S9KJWTBB7M4DNISINYC-O5J53C-LV83DF4NE3ZD0AX0ILJUZCYV8B9CKG0B1C66M5303T07J3-I0HFC2Y1EUA6MU*9AE733F12MJODZ*H2+JU36N3X9N60O91ELJE75QX5N10JJ0DCN880GT5**0*UO22LJYF4W1W6ADK5FQ71X0.NJZEB7HRL+L5Z2ZZV.NJXWCTGDR4LULNGCMOKY7JE.ZK$EEVQ25JAUNT*P0Z69.C0F-CM000UKLK0-POENAC00-V247U$.L9H6MY9OZM.CE072L3HODZY9F6OC.I0P2NYN1T0F6P2*B402E+9T$1UBJUBTM.5W2-4T93*4R8WA253VY9UG6B6N346.M64IA.A6I519T0BW5L9QE2WQ6KLWE$9TVJ0GCK2E047UF+L*0L+3HN4L7IXEEM$WK900MTEBSPI.O5P0QFN101LU20*4+RCJM8WMAGTG-J2.ZD10MQUU170B1B8LJFZ1W93TATWW2AX3P4LT$JPWE592J5AOIO.3LOSOR*9J2H+G62$4TJ031WD2AEQ0W+AGU22N3')); // prettier-ignore
  assert.deepEqual([T.garten, T.entwurf, T.tag, T.n], ['Reihenhausgarten', 'Gartenzimmer', '2026-12-31', 36]);
  assert.deepEqual(T.paare.map(q => T.ecken[q.i].b + T.ecken[q.j].b + ' ' + q.d), ['AB 6', 'CD 6']); // prettier-ignore
  const Z = T.teile.flatMap(t => t.Z),
    b = Z.find(z => z.name === 'Kupfer-Felsenbirne');
  assert.deepEqual([b.nr, b.L[0].id, b.L[0].von], [12, '12', [['A', 10.04], ['B', 9.89]]]); // prettier-ignore
  assert.deepEqual(Z.find(z => z.form === 'linie').L.map(e => e.id), ['2a', '2b', '2c', '2d']); // prettier-ignore
});

test('an address with a piece missing, or one somebody made up, is no list and does no harm', () => {
  const D = garten(),
    P = plan(D),
    w = L.wort(L.packe(D, P), true);
  assert.equal(L.bytes(''), null);
  assert.equal(L.bytes('Q<script>'), null);
  assert.equal(L.bytes('L' + 'A'.repeat(20000)), null);
  for (const n of [12, 60, (w.length * 0.5) | 0, w.length - 9]) assert.equal(L.lies(L.bytes(w.slice(0, 1 + 3 * Math.floor(n / 3)))), null, 'halbe Adresse ' + n); // prettier-ignore
  // anything at all: a list or nothing, never an error, and never long
  let z = 7;
  const zufall = () => (z = (z * 48271) % 2147483647) / 2147483647,
    t = Date.now();
  for (let i = 0; i < 400; i++) {
    const B = Uint8Array.from({ length: 20 + zufall() * 900 }, () => zufall() * 256);
    B[0] = 16 + (B[0] & 15);
    const T = L.lies(B);
    assert.ok(T === null || Array.isArray(T.teile));
  }
  const gut = L.packe(D, P);
  for (let i = 0; i < 400; i++) {
    const B = gut.slice();
    B[(zufall() * B.length) | 0] ^= 1 << (zufall() * 8);
    const T = L.lies(B);
    assert.ok(T === null || Array.isArray(T.teile));
  }
  assert.ok(Date.now() - t < 4000, 'so lange: ' + (Date.now() - t));
});

test('what a name says is text on every page', () => {
  const D = garten();
  D.name = '<img src=x onerror=alert(1)>';
  D.dinge[0].name = '<b>Platz</b> & "Co"';
  D.alt.flaechen[0].art = 'terrasse';
  const E = B.entwurf(D),
    h = K.masse(D, E);
  assert.ok(!h.includes('<b>Platz</b>') && h.includes('&lt;b&gt;Platz'));
  assert.ok(!B.heft(D, E, {}, {}).includes('<img src=x'));
});

test('the house is a hand longer than in the plan: its corners move, and every length with them', () => {
  const D = garten(),
    T = L.lies(L.packe(D, plan(D))),
    q = T.paare.find(q => !T.ecken[q.i].hilf && !T.ecken[q.j].hilf),
    [a, b] = [T.ecken[q.i], T.ecken[q.j]],
    name = `${a.b}–${b.b}`,
    alt = JSON.stringify(T.teile);
  assert.equal(L.gemessen(T, {}), null);
  const M = L.gemessen(T, { [name]: q.d + 0.14 });
  nah(hypot(M[q.i][0] - M[q.j][0], M[q.i][1] - M[q.j][1]), q.d + 0.14, 0.01);
  // both a little rather than one a lot
  assert.ok(hypot(M[q.i][0] - a.x, M[q.i][1] - a.y) < 0.12);
  L.masse(T, M);
  for (const t of T.teile)
    for (const z of t.Z)
      for (const e of z.L) {
        if (e.wie || e.nah || !e.von) continue;
        const [f, g] = e.von.map(([b]) => M[T.ecken.findIndex(k => k.b === b)]),
          p = A.schnitt(f, g, e.von[0][1], e.von[1][1], [e.x, e.y]);
        nah(hypot(p[0] - e.x, p[1] - e.y), 0, 0.06, e.id);
      }
  L.masse(T);
  assert.equal(JSON.stringify(T.teile), alt);
});

test('printed: one code for a garden of this size; a large one gets several, and every peg is in one of them', () => {
  const D = garten(),
    A1 = 'https://example.org/planer/abstecken.html',
    M = L.mappe(D, plan(D), A1);
  assert.equal(M.codes.length, 1);
  assert.ok(M.link.startsWith(A1 + '#L') && L.lies(L.bytes(M.link.split('#')[1])).n === plan(D).n);
  const { svg, n, mm } = M.codes[0];
  assert.equal((n - 17) % 4, 0);
  assert.ok(mm / (n + 6) >= 0.5 && mm >= 45 && mm < 70, mm + ' mm');
  assert.match(svg, /^<svg viewBox="-3 -3 \d+ \d+"/);
  // two hundred bushes
  const G = garten();
  for (let i = 0; i < 200; i++) G.gehoelze.push({ ...G.gehoelze[1], name: 'Strauch ' + (i >> 4), key: 's' + (i >> 4), x: 2 + (i % 14) * 1.3, y: 2 + ((i / 14) | 0) * 1.5 }); // prettier-ignore
  const P = plan(G),
    V = L.mappe(G, P, A1).codes;
  assert.ok(V.length > 1 && V.length < 7, V.map(c => c.n).join());
  for (const c of V) assert.ok(c.n <= 117 && c.name, c.name + ' ' + c.n);
  // (each says which numbers it has)
  assert.ok(V.some(c => /Bäume, Sträucher und Hecken, Nr\. \d+/.test(c.name)));
});

test('in the folder: the drawing at a true scale, then the lengths, before what is bought', () => {
  const D = garten(),
    E = B.entwurf(D),
    h = B.heft(D, E, {}, { handy: L.mappe(D, K.plan(D, E), 'https://example.org/planer/abstecken.html') }),
    i = h.indexOf('<h2>Abstecken<small>'),
    k = h.indexOf('<h2>Abstecken: die Maße in Metern</h2>');
  assert.ok(i > 0 && k > i && h.indexOf('Material zum Bestellen') > k);
  const S = plan(D);
  for (const { e } of pfloecke(S)) assert.ok(h.includes(`<b>${e.id}</b>`), e.id + ' fehlt in der Liste');
  for (const e of S.ecken) assert.ok(h.includes(`>${e.b}</b>`));
  assert.ok(h.includes('class="gp-handy"') && h.includes('Zum Abhaken am Handy'));
  // … and without the phone
  const o = B.heft(D, B.entwurf(D), {}, {});
  assert.ok(!o.includes('class="gp-handy"') && !o.includes('Zum Abhaken am Handy') && o.includes('<h2>Abstecken: die Maße in Metern</h2>')); // prettier-ignore
  // a drawing: as many millimetres as its scale says
  const X = { m: 200, x0: 0, y0: 0, x1: 22, y1: 40 },
    [, w, q] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(K.zeichnung(D, S, X)).map(Number);
  nah(w, 110, 0.02);
  nah(q, 200, 0.02);
});
