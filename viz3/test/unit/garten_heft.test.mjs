// echt-bauen heft: the building booklet (gbau/gb_heft.js, gb_heft_seiten.js, gb_heft_szene.js, gb_heft_bild.js) – one number for equal
// pieces, a saw plan that works out with every timber exactly once, amounts that agree with the list and the plan, every step there and
// whole, numbers in the pictures that sit on what one sees and do not cover each other. For the winter garden at the gable, a plan of three
// steps, one of sixty, and every building of the catalogue that has a plan (gbau/gb_werk.js). Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBHEFT } from '../../src/gbau/gb_heft.js';
import { GBHEFTBILD } from '../../src/gbau/gb_heft_bild.js';
import { GBHEFTSZENE } from '../../src/gbau/gb_heft_szene.js';
import { GBHEFTSEITEN } from '../../src/gbau/gb_heft_seiten.js';
let GBWERK = null;
try {
  ({ GBWERK } = await import('../../src/gbau/gb_werk.js'));
} catch (e) {
  GBWERK = null; // the plans of the other buildings are not there yet: the winter garden brings its own
}

const WIRT = {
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
  wg = (o = {}) =>
    GBBAU.build(
      'anbau-wintergarten',
      Object.assign({ an: 'bungalow', traufe: 1.96, form: 'giebel', wirt: WIRT, w: 3.6, d: 3.1 }, o)
    ),
  VARIANTEN = [
    {},
    { wgdach: 'vsg', wgwand: 'glas' },
    { wgbruest: 'ohne' },
    { wgboden: 'dielen' },
    { w: 3.2, d: 2.2, regen: false },
    { w: 4.2, d: 4, innen: 'kahl' },
  ];
// a plan of n steps after the contract: posts set one after the other, a helper that comes and goes
function kleiner(n) {
  const teile = [],
    schritte = [];
  for (let i = 0; i < n; i++) {
    const x = (i % 12) * 0.4 - 2.2,
      y = Math.floor(i / 12) * 0.5;
    teile.push({
      id: 'p' + i,
      name: 'Pfosten ' + (i + 1),
      m: 'holz',
      p: [{ t: 'box', m: 'holz', a: [x, x + 0.1, y, y + 0.1, 0, 1.5 + (i % 3) * 0.2], g: 'z' }],
      mass: [10, 10, 150 + (i % 3) * 20],
      kg: 7,
      lager: 'holz',
    });
    schritte.push({
      id: 's' + i,
      nr: i + 1,
      phase: i < n / 2 ? 'Fundament' : 'Gerüst, das trägt, und noch etwas mehr',
      titel: 'Pfosten Nummer ' + (i + 1) + ' stellen',
      was: 'Den Pfosten in den Schuh stellen und ausrichten.',
      achten: 'Er steht im Lot.',
      fehler: 'Ihn nach Augenmaß stellen.',
      sicher: '',
      werkzeug: ['Wasserwaage'],
      material: ['4 Schrauben 6 × 80'],
      leute: 2,
      minuten: 20,
      warten: 0,
      setzt: ['p' + i],
      nimmt: [],
      griffe: [{ wer: 0, art: 'setzen', an: [x, y, 1], n: [0, 1], teil: 'p' + i, mit: null, dauer: 3, zeit: 0 }],
    });
  }
  teile.push({
    id: 'h',
    name: 'Stütze',
    hilf: true,
    m: 'holz',
    p: [{ t: 'stab', m: 'holz', von: [0, 1, 0], bis: [0, 0.1, 1.2], q: [0.06, 0.06] }],
    mass: null,
    kg: 4,
    lager: 'holz',
  });
  schritte[0].setzt.push('h');
  schritte[n - 1].nimmt.push('h');
  return { v: 1, typ: 'probe', name: 'Probestück', annahmen: [{ text: 'Breite 4 m', art: 'angenommen' }], teile, schritte };
}
const PROBE = n => [
  { typ: 'probe', o: { w: 4.6, d: 2.6 }, parts: [], facts: { name: 'Probestück', first: 1.9 }, list: [] },
  kleiner(n),
];
const faelle = () => [
  ...VARIANTEN.map(o => {
    const B = wg(o);
    return ['Wintergarten ' + JSON.stringify(o), B, B.werk()];
  }),
  ['drei Schritte', ...PROBE(3)],
  ['sechzig Schritte', ...PROBE(60)],
];
// the timbers of a plan: every wooden part of every piece that stays, counted from the parts themselves
const WERKSTATT = (W, f) => {
  for (const t of W.teile) if (!t.hilf) f(t, GBHEFT.hoelzer(t));
};

test('equal pieces share one number, every piece that stays has exactly one, helpers have letters', () => {
  for (const [tag, , W] of faelle()) {
    const P = GBHEFT.positionen(W),
      nr = P.liste.map(p => p.nr);
    assert.equal(new Set(nr).size, nr.length, tag + ': numbers are unique');
    assert.deepEqual(
      P.liste.filter(p => !p.hilf).map(p => p.nr),
      P.liste.filter(p => !p.hilf).map((_, i) => i + 1),
      tag + ': 1, 2, 3 … in the order of setting'
    );
    const ids = P.liste.flatMap(p => p.ids);
    assert.equal(new Set(ids).size, ids.length, tag + ': no piece in two positions');
    for (const t of W.teile) {
      assert.ok(P.von.has(t.id), `${tag}: ${t.id} is known`);
      const p = P.von.get(t.id);
      // earth, holes and heaps are shown but not brought along
      if (!p) assert.ok(t.m === 'erde' || t.m === 'sack' || (t.hilf && t.lager === 'schuett'), `${tag}: ${t.id} has no number`);
      else assert.equal(/^[A-Z]/.test(String(p.nr)), !!t.hilf, `${tag}: ${t.id}`);
    }
  }
  // the eight posts of the winter garden are one position, whether at the corner or not; the rafters of both sides too
  const P = GBHEFT.positionen(wg().werk());
  assert.equal(P.von.get('pfosten-l0'), P.von.get('pfosten-r2'));
  assert.equal(P.von.get('pfosten-l0').n, 8);
  assert.equal(P.von.get('sparren-l0'), P.von.get('sparren-r3'));
  assert.notEqual(P.von.get('schwelle-l'), P.von.get('schwelle-vl'));
});

test('the saw plan works out: every timber exactly once, blade and first cut counted, stock lengths of 4, 5 and 6 m, little waste', () => {
  for (const [tag, , W] of faelle()) {
    const P = GBHEFT.positionen(W),
      SP = GBHEFT.saege(P),
      da = new Map();
    for (const g of SP.gruppen)
      for (const b of g.staebe) {
        const summe = b.stuecke.reduce((s, e) => s + e.l + GBHEFT.BLATT, GBHEFT.ANSCHNITT);
        assert.ok(summe <= b.L, `${tag}: ${g.name}, ${b.L} mm holds ${summe}`);
        assert.equal(b.rest, b.L - summe, tag + ': the rest');
        assert.ok(b.sonder ? b.L > 6000 : [4000, 5000, 6000].includes(b.L), `${tag}: ${b.L} is a stock length`);
        for (const e of b.stuecke) da.set(e.id, (da.get(e.id) || 0) + 1);
      }
    let lang = 0;
    WERKSTATT(W, (t, H) => {
      const n = H.reduce((s, h) => s + h.n, 0);
      assert.equal(da.get(t.id) || 0, n, `${tag}: ${t.id} is cut ${da.get(t.id) || 0} times, not ${n}`);
      if (GBHEFT.istHolz(t) && t.mass) assert.ok(n >= 1, `${tag}: ${t.id} is wood and must be cut`);
      lang += H.reduce((s, h) => s + h.n * h.l, 0);
    });
    // pieces up to 3 mm apart are one position, all cut to the longest
    assert.ok(SP.lfm >= lang && SP.lfm <= lang + 3 * SP.n, `${tag}: the lengths add up (${SP.lfm}, ${lang})`);
    assert.equal(SP.kauf, SP.gruppen.flatMap(g => g.staebe).reduce((s, b) => s + b.L, 0));
    for (const g of SP.gruppen) {
      // at most one stock length more than the pieces need without any waste
      const mind = g.staebe.reduce((s, b) => s + b.L, 0) - 6000;
      assert.ok(mind < g.lfm + g.n * 4 + g.staebe.length * 10 + g.staebe.length * 900, `${tag}: ${g.name} wastes too much`);
    }
  }
  const SP = GBHEFT.saege(GBHEFT.positionen(wg().werk()));
  assert.ok(SP.rest / SP.kauf < 0.12, 'winter garden: waste ' + SP.rest / SP.kauf);
});

test('packing: many random sets of lengths, each piece once, never too full, better than one piece after the other', () => {
  let s = 99;
  const zf = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < 40; r++) {
    const S = Array.from({ length: 3 + Math.floor(zf() * 30) }, (_, i) => ({ l: 150 + Math.floor(zf() * (r % 5 ? 3000 : 7500)), k: i })),
      B = GBHEFT.packe(S),
      alle = B.flatMap(b => b.stuecke.map(e => e.k));
    assert.equal(alle.length, S.length);
    assert.equal(new Set(alle).size, S.length);
    for (const b of B) assert.ok(b.stuecke.reduce((q, e) => q + e.l + 4, 10) <= b.L && b.rest >= 0);
    const einzeln = S.reduce((q, e) => q + Math.max(4000, Math.ceil((e.l + 14) / 500) * 500), 0);
    assert.ok(B.reduce((q, b) => q + b.L, 0) <= einzeln);
  }
  // eight boards of 72 cm come out of 6 m, nothing else fits as well
  assert.deepEqual(
    GBHEFT.packe(Array.from({ length: 16 }, () => ({ l: 720 }))).map(b => [b.L, b.stuecke.length]),
    [
      [6000, 8],
      [6000, 8],
    ]
  );
});

test('the amounts agree with the list and with the plan', () => {
  for (const o of VARIANTEN) {
    const B = wg(o),
      W = B.werk(),
      tag = JSON.stringify(o),
      P = GBHEFT.positionen(W),
      SP = GBHEFT.saege(P),
      E = GBHEFT.einkauf(B, W, P, SP),
      R = GBLISTE.rows(B);
    // the money: the trades add up to what the list says for the whole building
    const S = GBLISTE.summe(B);
    assert.ok(Math.abs(E.gruppen.reduce((s, g) => s + g.eur, 0) - S.alles) < 0.5, tag + ': the sum');
    assert.equal(E.alles, S.alles);
    // the timber: as many pieces and as many metres of every cross-section as in the list (it rounds each up to 5 cm)
    for (const q of new Set(R.holz.map(r => [...r.q].sort((a, b) => a - b).join('×')))) {
      const L = R.holz.filter(r => [...r.q].sort((a, b) => a - b).join('×') === q),
        G = SP.gruppen.filter(g => g.q.join('×') === q),
        n = L.reduce((s, r) => s + r.n, 0),
        lfm = L.reduce((s, r) => s + r.lfm, 0);
      assert.equal(
        G.reduce((s, g) => s + g.n, 0),
        n,
        `${tag}: ${q} pieces`
      );
      const m = G.reduce((s, g) => s + g.lfm, 0) / 1000;
      assert.ok(lfm - m > -0.011 * n && lfm - m < 0.061 * n, `${tag}: ${q} list ${lfm} m, saw plan ${m} m`);
    }
    // things one counts
    const n = re => W.teile.filter(t => !t.hilf && re.test(t.name)).length,
      zeile = re => E.gruppen.flatMap(g => g.zeilen).find(z => re.test(z.was));
    for (const [re, name] of [
      [/^Punktfundamente/, /^Punktfundament/],
      [/^Randsteine/, /^Randstein/],
      [/^Trittplatten/, /^Trittplatte/],
      [/^Fensterflügel/, /^Fensterflügel/],
      [/^Regentonne/, /^Regentonne/],
    ]) {
      const z = zeile(re);
      assert.equal(z ? parseInt(z.menge, 10) : 0, n(name), `${tag}: ${re}`);
    }
    // nothing twice
    for (const g of E.gruppen) assert.equal(new Set(g.zeilen.map(z => z.was)).size, g.zeilen.length, `${tag}: ${g.name} names something twice`);
  }
});

test('screws and sacks of all steps are added up', () => {
  const W = {
    schritte: [
      { nr: 1, material: ['14 Winkelverbinder', '13 Sack Zement', 'rund 0,2 t Schotter', 'Dichtband 8 mm'] },
      { nr: 2, material: ['8 Winkelverbinder', '2 Sack Zement', 'rund 2,7 t Schotter 0–32', 'Dichtband'] },
      { nr: 3, material: ['4 Holzbauschrauben 8 × 200', '32 Schrauben 6 × 140'] },
      { nr: 4, material: ['12 Holzbauschrauben 8 × 200'] },
    ],
  };
  const M = GBHEFT.material(W).map(m => [m.menge, m.einheit, m.was, m.schritte.join()]);
  assert.deepEqual(M, [
    [22, '', 'Winkelverbinder', '1,2'],
    [15, 'Sack', 'Zement', '1,2'],
    [2.9, 't', 'Schotter 0–32', '1,2'],
    [null, '', 'Dichtband 8 mm', '1,2'],
    [16, '', 'Holzbauschrauben 8 × 200', '3,4'],
    [32, '', 'Schrauben 6 × 140', '3'],
  ]);
});

test('slanted ends: a rafter and a post under the roof say how they are cut', () => {
  const P = GBHEFT.positionen(wg().werk()),
    sp = P.von.get('sparren-l0').holz[0],
    po = P.von.get('stiel-hl').holz[0];
  assert.deepEqual(sp.q, [8, 12]);
  assert.ok(sp.enden.every(v => Math.abs(Math.abs(v) - 22.8) < 0.2) && Math.sign(sp.enden[0]) === Math.sign(sp.enden[1]), JSON.stringify(sp));
  assert.ok(po.enden.filter(v => v === 0).length === 1 && po.l - po.kurz > 38 && po.l - po.kurz < 46, JSON.stringify(po));
});

test('a timber keeps its nominal cross-section at every pitch of the house', () => {
  // the drawn rafter is rounded to millimetres: at some pitches it measures 12.05 – the merchant sells 12
  let n = 0;
  for (const tan of [0.3, 0.36, 0.4, 0.42, 0.44, 0.47, 0.5]) {
    const wirt = Object.assign({}, WIRT, { first: { x: 0, z: 3, tan }, uk: [-2.95, 0, 2.95].map(x => [x, 3 - tan * Math.abs(x)]) }),
      B = wg({ wirt }),
      SP = B.werk && GBHEFT.saege(GBHEFT.positionen(B.werk()));
    if (!SP || B.facts.anbau.form !== 'giebel') continue;
    n++;
    for (const g of SP.gruppen.filter(e => !e.brett)) assert.ok(g.q.every(v => Number.isInteger(v)), `${tan}: ${g.name}`);
  }
  assert.ok(n >= 3, n + ' pitches with a saddle roof');
});

const seitenVon = (B, W, o) => GBHEFTSEITEN.plane(B, W, Object.assign({ datum: '22.12.2026' }, o));
test('the pages: every step once and whole, two on a page at most, nothing fuller than the page, no letter under 10 pt', () => {
  for (const [tag, B, W] of faelle()) {
    const H = seitenVon(B, W),
      html = GBHEFTSEITEN.html(H, new Map(H.bilder.map(b => [b.key, '<svg class="bild"></svg>'])));
    for (const s of W.schritte) {
      assert.equal(html.split(`id="schritt-${s.nr}"`).length - 1, 1, `${tag}: step ${s.nr} once`);
      const wo = H.seiten.filter(q => q.html.includes(`id="schritt-${s.nr}"`));
      assert.equal(wo.length, 1);
      // its text and its foot stand on the same page
      const t = s.was.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
      assert.ok(wo[0].html.includes(t), `${tag}: step ${s.nr} is whole`);
    }
    for (const q of H.seiten) if (q.nrn) assert.ok(q.nrn.length <= 2 && (q.nrn.length === 1 || q.nrn[1] === q.nrn[0] + 1), tag);
    // the heights given to the steps of a page fit into it
    for (const q of H.seiten.filter(e => e.nrn)) {
      const h = [...q.html.matchAll(/class="schritt[^"]*"[^>]*style="height:([\d.]+)mm"/g)].map(m => +m[1]);
      assert.ok(h.reduce((s, v) => s + v, 0) + (h.length - 1) * 3 <= GBHEFTSEITEN.HOCH + 0.01, `${tag}: page of step ${q.nrn[0]}`);
    }
    assert.ok(!/\{\{B:/.test(html), tag + ': every picture is in');
    assert.ok(!/undefined|NaN|\[object/.test(html.replace(/<svg[\s\S]*?<\/svg>/g, '')), tag + ': no hole in the text');
    // the contents name real pages
    for (const m of html.matchAll(/<div class="inhalt">([\s\S]*?)<\/div>/g))
      for (const n of m[1].matchAll(/<b>(\d+)<\/b>/g)) assert.ok(+n[1] >= 1 && +n[1] <= H.seiten.length, tag);
  }
  for (const m of GBHEFTSEITEN.CSS.matchAll(/(?:font-size:|font:[^;}]*?)([\d.]+)pt/g)) assert.ok(+m[1] >= 10, 'a font of ' + m[1] + ' pt');
});

test('the numbers in the steps are those of cutting list and parts list', () => {
  const B = wg(),
    H = seitenVon(B, B.werk()),
    nummern = h => new Set([...h.matchAll(/<b class="pn(?: h)?">([^<]+)<\/b>/g)].map(m => m[1])),
    vorn = nummern(H.seiten.filter(s => !s.nrn && s.abschnitt !== 'So liest du dieses Heft').map(s => s.html).join('')),
    hinten = nummern(H.seiten.filter(s => s.nrn).map(s => s.html).join(''));
  for (const n of hinten) assert.ok(vorn.has(n), `number ${n} of a step stands in no list`);
  for (const p of H.P.liste) assert.ok(hinten.has(String(p.nr)), `position ${p.nr} is in no step`);
});

test('the pictures: numbers inside, none over another, each new position that one sees is named; quick enough', () => {
  const leer = () => '';
  for (const [tag, B, W] of [faelle()[0], ['drei Schritte', ...PROBE(3)]]) {
    const P = GBHEFT.positionen(W),
      Z = GBHEFTSZENE.fuer(B, W, P);
    for (const s of W.schritte) {
      const svg = Z.schritt(s.nr, [108, 86], leer),
        w = 108 * 8,
        h = 86 * 8,
        g = (svg.match(/<g class="nr">([\s\S]*?)<\/g>/) || [, ''])[1],
        K = [...g.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(m => m.slice(1).map(Number)),
        T = [...g.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]);
      assert.equal(K.length, T.length, `${tag} ${s.nr}`);
      for (const [x, y, b, c] of K) assert.ok(x >= 0 && y >= 0 && x + b <= w && y + c <= h, `${tag} step ${s.nr}: a number runs out of the picture`);
      for (let i = 0; i < K.length; i++)
        for (let j = i + 1; j < K.length; j++) {
          const [a, e] = [K[i], K[j]];
          assert.ok(
            a[0] + a[2] <= e[0] || e[0] + e[2] <= a[0] || a[1] + a[3] <= e[1] || e[1] + e[3] <= a[1],
            `${tag} step ${s.nr}: ${T[i]} covers ${T[j]}`
          );
        }
      const neu = new Set((s.setzt || []).map(id => P.von.get(id)).filter(Boolean));
      for (const p of neu) assert.ok(T.includes(String(p.nr)), `${tag} step ${s.nr}: ${p.name} (${p.nr}) has no number in the picture`);
    }
  }
});

test('the drawing: a box in front hides one behind, a pane does not, edges end where something stands before them', () => {
  const box = (y0, y1, z1 = 1, m = 'holz') => ({ t: 'box', m, a: [-0.5, 0.5, y0, y1, 0, z1], g: 'z' }),
    K = GBHEFTBILD.kamera(0, 0),
    male = S => GBHEFTBILD.zeichne(S, { w: 200, h: 200, K, mitte: [0, 0.5], mass: 100 });
  const hinten = { p: [{ t: 'box', m: 'holz', a: [-0.45, 0.45, -1, -0.8, 0.05, 0.95], g: 'z' }], art: 'alt', id: 'a' },
    vorn = { p: [box(0.8, 1)], art: 'neu', id: 'b' };
  let B = male([hinten, vorn]);
  assert.equal(B.sicht[1], 0);
  assert.ok(B.sicht[2] > 9000);
  assert.equal((B.linien['alt|au'] || []).length, 0, 'no line of what one cannot see');
  B = male([hinten, { p: [box(0.8, 1, 1, 'glas')], art: 'alt', id: 'b' }]);
  assert.ok(B.sicht[1] > 7500, 'seen through the pane');
  B = male([hinten, { p: [box(0.8, 1, 0.5)], art: 'neu', id: 'b' }]);
  assert.ok(B.sicht[1] > 3600 && B.sicht[1] < 4500, 'half of it');
  // a front view shows left and right as one sees them standing before it: +x lies on the left
  assert.ok(GBHEFTBILD.punkt(B, [1, 0, 0])[0] < GBHEFTBILD.punkt(B, [-1, 0, 0])[0]);
});

test('every building of the catalogue that has a plan gets a booklet', { skip: !GBWERK && 'gbau/gb_werk.js is not there yet' }, () => {
  let n = 0;
  for (const T of GBKAT.TYPEN) {
    const B = GBBAU.build(T.id, {}),
      W = B && GBWERK.planVon(B);
    if (!W) continue;
    n++;
    const H = seitenVon(B, W),
      html = GBHEFTSEITEN.html(H, new Map(H.bilder.map(b => [b.key, '<svg class="bild"></svg>'])));
    for (const s of W.schritte) assert.equal(html.split(`id="schritt-${s.nr}"`).length - 1, 1, `${T.id}: step ${s.nr} once`);
    const da = new Map();
    for (const g of H.SP.gruppen)
      for (const b of g.staebe) {
        assert.ok(b.stuecke.reduce((s, e) => s + e.l + 4, 10) <= b.L, T.id);
        // (v25-praxis: a board wider than those one buys is made of two beside each other, each of them counts half)
        for (const e of b.stuecke) da.set(e.id, (da.get(e.id) || 0) + 1 / (e.h.teil || 1));
      }
    WERKSTATT(W, (t, L) => assert.equal(da.get(t.id) || 0, L.reduce((s, h) => s + h.n, 0), `${T.id}: ${t.id}`));
    // no skin of the 3D model among the boards
    for (const g of H.SP.gruppen) assert.ok(g.q[0] >= 0.8, `${T.id}: ${g.name} is no board`);
    assert.ok(Math.abs(H.EK.gruppen.reduce((s, g) => s + g.eur, 0) - H.EK.alles) < 6, `${T.id}: the sum ${H.EK.alles}`);
    assert.ok(!/undefined|NaN|\[object/.test(html.replace(/<svg[\s\S]*?<\/svg>/g, '')), T.id + ': no hole in the text');
    // one picture of each: the first step that sets something, for every fifth building the last one (its view follows from those of all steps
    // before it, drawn point by point – for all of them that took a minute)
    const setzt = W.schritte.filter(q => (q.setzt || []).length),
      s = setzt[n % 5 ? 0 : setzt.length - 1];
    assert.match(H.SZ.schritt(s.nr, [70, 56], () => ''), /<path/, T.id);
  }
  assert.ok(n >= 20, n + ' buildings');
});
