// feat/garten-aufbau: „Aufbau zeigen“ – the phases of every planned building, their parts, rows and cost, and the cutting list – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBAUFBAU } from '../../src/gbau/gb_aufbau.js';
import { merken } from './fixtures/merken.mjs';
merken(GBBAU, 1200);

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
// option sets beyond the defaults: every roof, wall, window, foundation and covering a house can have, with and without a porch
const HAUS_VAR = [];
for (const dach of ['sattel', 'pult', 'flach'])
  for (const first of ['giebel', 'traufe'])
    for (const wand of ['deckel', 'stulp', 'block'])
      for (const veranda of [0, 1.8])
        HAUS_VAR.push({
          dach,
          first,
          wand,
          veranda,
          fenster: ['keine', 'eins', 'zwei', 'band', 'tief'][HAUS_VAR.length % 5],
          tuer: ['einfach', 'glas', 'doppel', 'doppelglas'][HAUS_VAR.length % 4],
          w: 4.2,
        });
for (const fund of ['punkt', 'schraub', 'platten', 'beton'])
  HAUS_VAR.push({ fund, regen: fund !== 'beton', innen: fund === 'platten' ? 'leer' : undefined });
for (const deck of ['schindel', 'pappe', 'blech', 'well', 'ziegel', 'gruen'])
  HAUS_VAR.push({ deck, neig: deck === 'gruen' ? 15 : 25, dach: deck === 'gruen' ? 'pult' : 'sattel' });
// (natur: a free form at its limits – a bed of 40 × 40 m with every single plant – is minutes of work and says nothing about phases)
// (V26: a house with a builder of its own – T.ganz: wagon, yurt, round house … – knows none of those options; it comes in its three sizes)
const variants = T =>
  T.frei
    ? [{}, { w: Math.min(10, T.lim.w[1]), d: Math.min(6, T.lim.d[1]) }]
    : T.kind === 'haus' && !T.ganz
      ? [{}, ...HAUS_VAR, { w: T.lim.w[1], d: T.lim.d[1] }, { w: T.lim.w[0], d: T.lim.d[0] }]
      : [
          {},
          { w: T.lim.w[1], d: T.lim.d[1], h: T.lim.h[1] },
          { w: T.lim.w[0], d: T.lim.d[0], h: T.lim.h[0] },
          { dach: 'sattel', first: 'traufe' },
          { dach: 'pult', regen: true },
        ];

// (natur-linien, 23.12.2026: hedges, fences and walls along a curve bring steps of their own – B.phasen – and keep the same laws)
test('every part and every list row of every type is in exactly one phase; areas, hedges and fences have none unless they bring their own', () => {
  for (const T of GBKAT.TYPEN.filter(T => !T.ohneKarte))
    // (natur-versorgung: a line is laid by its tool)
    for (const o of variants(T)) {
      const B = GBBAU.build(T.id, o),
        P = GBAUFBAU.phasen(T.id, o),
        tag = T.id + ' ' + JSON.stringify(o);
      // (natur-linien: a hedge, a fence or a wall along a curve brings steps of its own – they must be whole like a building's)
      if (T.fl && !B.phasen && !(T.frei && P.length)) {
        assert.deepEqual(P, [], tag + ': an area has no phases');
        assert.ok(
          B.parts.every(p => p.ph === 0) && B.list.every(e => e.ph === 0),
          tag + ": no phase in an area's parts"
        );
        continue;
      }
      // a part without a phase would never be shown while the thing is built up: add K.phase(n) in gbau/gb_bau.js and name it in gbau/gb_aufbau.js
      const lost = B.parts.find(p => !(p.ph >= 1));
      assert.ok(!lost, tag + ': a part without a phase ' + JSON.stringify(lost || '').slice(0, 100));
      assert.ok(
        B.list.every(e => e.ph >= 1),
        tag + ': a list row without a phase ' + JSON.stringify(B.list.find(e => !(e.ph >= 1)) || '')
      );
      const phs = new Set(P.map(p => p.ph));
      assert.equal(phs.size, P.length, tag + ': phase numbers unique');
      assert.ok(
        B.parts.every(p => phs.has(p.ph)) && B.list.every(e => phs.has(e.ph)),
        tag + ': every part in a phase that is offered'
      );
      assert.equal(
        P.reduce((s, p) => s + p.teile, 0),
        B.parts.length,
        tag + ': the parts of all phases are all parts'
      );
      assert.deepEqual(
        P.map(p => p.n),
        P.map((p, i) => i + 1),
        tag + ': numbered 1 … k'
      );
      assert.ok(
        P.every((p, i) => !i || p.ph > P[i - 1].ph),
        tag + ': in building order'
      );
      assert.ok(
        P.every(p => p.teile > 0 || p.zeilen.length > 0),
        tag + ': no empty phase'
      );
      // the rows of the phases are the rows of the list: running metres per timber, amounts per area row
      const whole = GBLISTE.rows(B),
        key = r => [r.kat, r.bez, r.q ? r.q.join('×') + '|' + r.len : r.einheit].join('|'),
        sum = new Map();
      for (const p of P)
        for (const r of [...p.liste.holz, ...p.liste.fl]) sum.set(key(r), (sum.get(key(r)) || 0) + (r.q ? r.n : r.m2));
      for (const r of [...whole.holz, ...whole.fl])
        assert.ok(near(sum.get(key(r)), r.q ? r.n : r.m2, 1e-6), tag + ': row ' + key(r));
      assert.equal(sum.size, whole.holz.length + whole.fl.length, tag + ': no row twice or missing');
    }
});

test('houses and open buildings: the phases a carpenter builds in, small things two or three steps – with names and true-to-the-model texts', () => {
  const ids = (typ, o) => GBAUFBAU.phasen(typ, o).map(p => p.id);
  assert.deepEqual(ids('laube-veranda', {}), [
    'fundament',
    'boden',
    'geruest',
    'dachstuhl',
    'dach',
    'fassade',
    'anbau',
    'innen',
  ]);
  assert.deepEqual(
    GBAUFBAU.phasen('laube-veranda', {}).map(p => p.name),
    [
      'Fundament',
      'Boden',
      'Wandgerüst',
      'Dachstuhl',
      'Dachschalung und Deckung',
      'Fassade, Fenster, Tür',
      'Veranda und Regenrinne',
      'Einrichtung',
    ]
  );
  // a type skips what it has not: a shed without gutter and porch, an empty hut, a pergola
  assert.deepEqual(ids('schuppen', {}), ['fundament', 'boden', 'geruest', 'dachstuhl', 'dach', 'fassade', 'innen']);
  assert.deepEqual(ids('laube', { innen: 'leer', regen: false }), [
    'fundament',
    'boden',
    'geruest',
    'dachstuhl',
    'dach',
    'fassade',
  ]);
  assert.deepEqual(ids('pergola', {}), ['fundament', 'geruest', 'dachstuhl', 'innen']);
  assert.deepEqual(
    GBAUFBAU.phasen('pergola', {}).map(p => p.name),
    ['Fundament', 'Tragwerk', 'Auflagehölzer', 'Tisch und Bänke']
  );
  assert.deepEqual(
    GBAUFBAU.phasen('holzlager', {}).map(p => p.name),
    ['Fundament', 'Tragwerk', 'Dachstuhl', 'Dachschalung und Deckung', 'Lattenwände', 'Lagerhölzer', 'Brennholz']
  );
  assert.deepEqual(
    GBAUFBAU.phasen('gewaechshaus', {})
      .map(p => p.name)
      .slice(4, 6),
    ['Glasdach', 'Verglasung und Tür']
  );
  assert.equal(GBAUFBAU.phasen('sauna', {}).at(-1).name, 'Innenausbau und Ofen');
  assert.deepEqual(
    GBAUFBAU.phasen('hochbeet', {}).map(p => p.name),
    ['Kasten', 'Füllung', 'Bepflanzung']
  );
  assert.deepEqual(
    GBAUFBAU.phasen('gartenbank', {}).map(p => p.name),
    ['Seitenteile', 'Sitz und Lehne']
  );
  for (const T of GBKAT.TYPEN.filter(T => !T.ohneKarte && (!T.fl || GBBAU.build(T.id, {}).phasen))) {
    const n = GBAUFBAU.phasen(T.id, {}).length;
    assert.ok(T.kind === 'klein' ? n === 2 || n === 3 : n >= 4 && n <= 8, T.id + ' has ' + n + ' phases');
    for (const o of variants(T)) {
      const P = GBAUFBAU.phasen(T.id, o);
      assert.equal(new Set(P.map(p => p.name)).size, P.length, T.id + ': names differ');
      for (const p of P) {
        const tag = T.id + ' ' + JSON.stringify(o) + ' phase ' + p.n + ': ';
        assert.ok(
          p.name && p.kurz && p.name.length <= 26 && p.kurz.length <= 24 && !/^Schritt/.test(p.name),
          tag + 'name ' + p.name
        );
        assert.ok(
          p.text.length >= 60 && p.text.length <= 430 && /[.!]$/.test(p.text),
          tag + 'text ' + p.text.length + ' ' + p.text
        );
        assert.ok(!/undefined|NaN|null|\[object|  /.test(p.text + p.name + p.zeilen.join(' ')), tag + p.text);
      }
    }
  }
  // the texts speak of what is built: the count of foundations, the foundation chosen, the roofing chosen, the porch
  const t = (typ, o, id) => GBAUFBAU.phasen(typ, o).find(p => p.id === id).text;
  assert.match(t('laube', {}, 'fundament'), /^9 Punktfundamente .*Diagonalen/);
  assert.match(t('laube', { fund: 'schraub' }, 'fundament'), /Schraubfundamente lotrecht/);
  assert.match(t('laube', { fund: 'beton' }, 'fundament'), /Platte .* gießen/);
  assert.match(t('laube', { fund: 'beton' }, 'boden'), /auf die Platte/);
  assert.match(t('laube', {}, 'boden'), /Sperrbahn .*Dielen bis an die Außenkante: die Wände stehen darauf/);
  assert.match(t('gewaechshaus', {}, 'boden'), /Bodenplatten/);
  assert.match(
    t('laube-veranda', {}, 'geruest'),
    /Die 3 Verandapfosten, ihr Rähm und links und rechts je eine Fußpfette vom Haus zum Rähm gehören dazu: sie tragen später das Dach/
  );
  assert.match(
    t('laube-veranda', { dach: 'pult' }, 'geruest'),
    /Die 3 Verandapfosten und ihr Rähm gehören dazu: sie tragen/
  );
  assert.match(t('laube', {}, 'dachstuhl'), /Giebelpfosten .*68 cm/);
  assert.match(t('pulthaus', {}, 'dachstuhl'), /vom niedrigen Rähm hinten auf das hohe vorn/);
  assert.match(t('kubus', {}, 'dachstuhl'), /2° Gefälle/);
  assert.match(t('kubus', {}, 'dach'), /wurzelfeste Abdichtung.*95 kg/);
  assert.match(t('laube', { deck: 'ziegel' }, 'dach'), /Konterlatten und Dachlatten .*nicht in der Liste/);
  assert.match(t('orangerie', {}, 'dachstuhl'), /62 cm.*Firstpfette/);
  assert.match(t('blockhaus', {}, 'fassade'), /Blockbohlen .*Feder nach oben.*Das Fenster und die Tür/);
  assert.match(t('laube', {}, 'fassade'), /Deckleisten .*Die Fenster und die Tür .*Trittstufe/);
  assert.match(t('schuppen', {}, 'fassade'), /Die Tür ins Lot/);
  assert.match(t('laube-veranda', {}, 'anbau'), /Terrassendielen .*Rinne/);
  assert.match(t('sauna', {}, 'innen'), /Dampfsperre .*Schornsteinfeger/);
  assert.match(GBAUFBAU.phasen('badezuber', {})[0].text, /rund 2 Tonnen/);
  assert.match(GBAUFBAU.phasen('wassertank', {})[0].text, /rund 1000 kg/);
  assert.match(GBAUFBAU.phasen('holzdeck', {})[0].text, /^12 Punktfundamente/);
});

test('what carries stands before what it carries: foundations, floor, frame with the porch posts, rafters, roofing, façade, furnishing', () => {
  // (natur-haeuser: !T.ganz – a wagon, a yurt, a round house have no such frame; natur_haeuser.test.mjs holds their rules)
  for (const T of GBKAT.TYPEN.filter(T => T.kind === 'haus' && !T.ganz))
    for (const o of variants(T)) {
      const B = GBBAU.build(T.id, o),
        tag = T.id + ' ' + JSON.stringify(o) + ': ',
        hd = B.o.d / 2,
        ph = f => [...new Set(B.parts.filter(f).map(p => p.ph))].sort().join();
      // foundations end at 12 cm above the ground; bearers, joists and boards lie on them, below 25 cm
      assert.equal(
        ph(
          p =>
            p.m === 'beton' ||
            (p.m === 'stahl' && p.t === 'pipe' && p.c[2] < 0.1) ||
            (p.m === 'platte' && p.t === 'box' && p.a[5] <= 0.1201)
        ),
        '1',
        tag + 'foundation'
      );
      assert.equal(
        ph(
          p =>
            p.t === 'box' &&
            p.a[4] >= 0.1199 &&
            p.a[5] <= 0.2501 &&
            (p.m === 'holz' || p.m === 'boden' || p.m === 'platte') &&
            p.a[2] < hd - 0.2
        ),
        '2',
        tag + 'floor frame and boards'
      );
      // rafters: prisms of timber across the roof; nothing of the roof's skin before them
      assert.equal(
        ph(p => p.t === 'prism' && (p.m === 'holz' || p.m === 'trim') && p.a1 - p.a0 < 0.07 && p.a1 - p.a0 > 0.05),
        '4',
        tag + 'rafters'
      );
      assert.equal(
        ph(p => p.m.startsWith('dach_')),
        '5',
        tag + 'roofing'
      );
      assert.equal(
        ph(p => p.m === 'fassV' || p.m === 'fassH'),
        '6',
        tag + 'cladding'
      );
      assert.ok(
        B.parts.filter(p => p.m === 'glas').every(p => p.ph === 6),
        tag + 'panes with the façade'
      );
      assert.ok(
        B.parts.filter(p => p.ph === 8).length === 0 || B.o.innen !== 'leer',
        tag + 'furnishing only when furnished'
      );
      assert.ok(
        B.parts
          .filter(p => ['moebel', 'liner', 'ofen', 'ofenstein', 'kiste', 'teppich'].includes(p.m))
          .every(p => p.ph === 8),
        tag + 'furniture last'
      );
      assert.ok(
        B.parts.filter(p => p.m === 'zink' && p.ph !== 8).every(p => p.ph === 7) &&
          B.parts.filter(p => p.m === 'tonne').every(p => p.ph === 7),
        tag + 'gutter and barrel'
      );
      if (B.o.veranda > 0) {
        // the porch: its posts (9 × 9 cm, standing) and the plate on them go up with the frame, boards and railings come late
        const posts = B.parts.filter(
          p =>
            p.t === 'box' && p.m === 'holz' && p.a[2] > hd + 0.5 && near(p.a[1] - p.a[0], 0.09) && p.a[5] - p.a[4] > 1.5
        );
        assert.ok(posts.length >= 2 && posts.every(p => p.ph === 3), tag + 'porch posts with the frame');
        assert.equal(
          ph(p => p.t === 'box' && p.m === 'holz' && p.a[2] > hd + 0.5 && p.a[1] - p.a[0] > 1.5 && p.a[4] > 1.5),
          '3',
          tag + 'the porch plate'
        );
        assert.equal(
          ph(p => p.t === 'box' && p.m === 'boden' && p.a[2] >= hd - 1e-9 && p.a[3] > hd + 0.9),
          '7',
          tag + 'porch boards'
        );
        assert.equal(B.list.find(e => e.kat === 'Veranda' && e.bez === 'Pfosten').ph, 3);
        assert.equal(B.list.find(e => e.kat === 'Veranda' && e.bez === 'Rähm').ph, 3);
        assert.equal(B.list.find(e => e.kat === 'Veranda' && e.bez === 'Geländerholm').ph, 7);
      }
      const row = bez => B.list.filter(e => e.bez.startsWith(bez)).map(e => e.ph);
      assert.ok(
        row('Lagerholz').every(n => n === 2) &&
          row('Schwelle').every(n => n === 3) &&
          row('Pfosten').every(n => n === 3) &&
          row('Riegel').every(n => n === 3),
        tag + 'rows of floor and frame'
      );
      assert.ok(
        row('Sparren').every(n => n === 4) &&
          row('Giebelpfosten').every(n => n === 4) &&
          row('Dachschalung').every(n => n === 5) &&
          row('Ortgangbrett').every(n => n === 5),
        tag + 'rows of the roof'
      );
      assert.ok(
        B.list
          .filter(e => e.kat === 'Türen und Fenster' || e.kat === 'Glas' || (e.kat === 'Wände' && !e.q))
          .every(e => e.ph === 6),
        tag + 'rows of the façade'
      );
      assert.ok(
        B.list.filter(e => e.kat === 'Regen').every(e => e.ph === 7) &&
          B.list.filter(e => e.kat === 'Sauna' || e.kat === 'Ausstattung').every(e => e.ph === 8),
        tag + 'rows of gutter and furnishing'
      );
    }
  for (const T of GBKAT.TYPEN.filter(T => T.kind === 'offen'))
    for (const o of variants(T)) {
      const B = GBBAU.build(T.id, o),
        tag = T.id + ' ' + JSON.stringify(o) + ': ';
      assert.ok(
        B.parts.filter(p => p.m === 'beton').every(p => p.ph === 1) &&
          B.list.filter(e => e.kat === 'Fundament').every(e => e.ph === 1),
        tag + 'footings first'
      );
      assert.ok(
        B.list.filter(e => e.kat === 'Tragwerk' && e.bez !== 'Auflageholz').every(e => e.ph === 3),
        tag + 'posts and beams'
      );
      assert.ok(
        B.list.filter(e => e.bez === 'Sparren' || e.bez === 'Auflageholz').every(e => e.ph === 4),
        tag + 'rafters'
      );
      assert.ok(
        B.parts.filter(p => p.m === 'kies').every(p => p.ph === 7),
        tag + 'the gravel floor after the roof'
      );
    }
});

test("cost: the phases add up to the list's sums, bought and with one's own timber", () => {
  let n = 0;
  for (const T of GBKAT.TYPEN.filter(T => !T.fl && !T.ohneKarte))
    for (const o of variants(T)) {
      const B = GBBAU.build(T.id, o),
        S = GBLISTE.summe(B),
        P = GBAUFBAU.phasen(T.id, o),
        tag = T.id + ' ' + JSON.stringify(o) + ': ';
      assert.equal(
        P.reduce((s, p) => s + p.kosten.alles, 0),
        S.alles,
        tag + 'bought'
      );
      assert.equal(
        P.reduce((s, p) => s + p.kosten.eigen, 0),
        S.eigen,
        tag + 'own timber'
      );
      assert.deepEqual([P.at(-1).bis.alles, P.at(-1).bis.eigen], [S.alles, S.eigen], tag + 'the last sum is the whole');
      assert.ok(
        near(P.at(-1).bis.m3, S.m3, 1e-9) &&
          near(
            P.reduce((s, p) => s + p.m3, 0),
            S.m3,
            1e-9
          ),
        tag + 'timber volume'
      );
      let a = 0,
        e = 0;
      for (const p of P) {
        assert.ok(
          p.kosten.alles >= 0 &&
            p.kosten.eigen >= 0 &&
            p.kosten.eigen <= p.kosten.alles &&
            p.kosten.alles % 10 === 0 &&
            p.kosten.eigen % 10 === 0,
          tag + 'phase ' + p.n + ' ' + JSON.stringify(p.kosten)
        );
        a += p.kosten.alles;
        e += p.kosten.eigen;
        assert.deepEqual([p.bis.alles, p.bis.eigen], [a, e], tag + 'sums so far, phase ' + p.n);
      }
      n++;
    }
  assert.ok(n > 400, n + ' buildings checked');
  // a frame of one's own timber costs little, the roofing is bought either way
  const P = GBAUFBAU.phasen('laube', {});
  assert.ok(
    P[2].kosten.eigen < P[2].kosten.alles / 4 && P[4].kosten.eigen > P[4].kosten.alles / 3,
    JSON.stringify(P.map(p => p.kosten))
  );
});

test("the cutting list: the list's timbers by cross-section, cut from timbers of 3, 4 and 5 m – nothing overfilled, every piece once", () => {
  for (const T of GBKAT.TYPEN.filter(T => !T.ohneKarte))
    // (natur-versorgung: a line is laid by its tool)
    for (const o of variants(T)) {
      const B = GBBAU.build(T.id, o),
        R = GBLISTE.rows(B),
        Z = GBAUFBAU.zuschnitt(T.id, o),
        tag = T.id + ' ' + JSON.stringify(o) + ': ';
      const lfm = R.holz.reduce((s, r) => s + r.lfm, 0);
      assert.ok(
        near(Z.lfm, lfm, 1e-6) &&
          near(
            Z.gruppen.reduce((s, g) => s + g.stuecke.reduce((q, e) => q + e.len * e.n, 0), 0),
            lfm,
            1e-6
          ),
        tag + "lengths sum to the list's running metres"
      );
      assert.equal(
        Z.n,
        R.holz.reduce((s, r) => s + r.n, 0),
        tag + 'count'
      );
      assert.equal(new Set(Z.gruppen.map(g => g.name)).size, Z.gruppen.length, tag + 'one group per cross-section');
      let kauf = 0,
        rest = 0;
      for (const g of Z.gruppen) {
        const want = [];
        for (const s of g.stuecke) {
          assert.ok(
            near(s.lang, s.len + s.zu, 1e-9) && s.zu >= 0 && s.zu <= 0.25,
            tag + 'allowance ' + JSON.stringify(s)
          );
          for (let i = 0; i < s.n; i++) want.push(s.lang);
        }
        const got = g.plan.staebe.flatMap(b => b.schnitte);
        assert.deepEqual(
          got.slice().sort((a, b) => a - b),
          want.sort((a, b) => a - b),
          tag + g.name + ': every piece once'
        );
        for (const b of g.plan.staebe) {
          const sum = b.schnitte.reduce((s, l) => s + l, 0);
          assert.ok(sum <= b.L + 1e-9, tag + g.name + ' overfilled ' + JSON.stringify(b));
          assert.ok(near(b.rest, b.L - sum, 1e-9) && b.rest >= 0, tag + 'rest');
          if (b.sonder)
            assert.ok(
              b.schnitte.length === 1 && b.L > 5 && b.L - sum < 0.5,
              tag + 'a piece longer than 5 m ' + JSON.stringify(b)
            );
          else {
            assert.ok(GBAUFBAU.LAGER.includes(b.L), tag + 'stock length ' + b.L);
            // the saw cuts fit too, with at most a centimetre of the timber's usual extra length
            assert.ok(
              sum + GBAUFBAU.FUGE * (b.schnitte.length - 1) <= b.L + 0.01 + 1e-9,
              tag + g.name + ' no room for the saw cuts ' + JSON.stringify(b)
            );
            // no shorter stock length would do
            const shorter = GBAUFBAU.LAGER.filter(L => L < b.L).pop();
            assert.ok(
              !shorter || sum > shorter || sum + GBAUFBAU.FUGE * (b.schnitte.length - 1) > shorter + 0.01,
              tag + g.name + ' a shorter timber would do ' + JSON.stringify(b)
            );
          }
          kauf += b.L;
          rest += b.rest;
        }
        assert.ok(
          near(
            g.plan.lfm,
            g.plan.staebe.reduce((s, b) => s + b.L, 0),
            1e-9
          ),
          tag + 'plan length'
        );
      }
      assert.ok(near(Z.kauf, kauf, 1e-6) && near(Z.rest, rest, 1e-6) && Z.kauf >= Z.lfm - 1e-9, tag + 'sums');
      const txt = GBAUFBAU.text(T.id, o, { datum: '3.12.2026' });
      assert.ok(
        txt.startsWith('Zuschnittliste – ' + B.facts.name) && !/undefined|NaN/.test(txt),
        tag + txt.slice(0, 80)
      );
    }
  // rafters and barge boards are cut plumb: their allowance is the depth times the tangent of the pitch
  const Z = GBAUFBAU.zuschnitt('laube', { neig: 25 }),
    sp = Z.gruppen.find(g => g.name === '6/12').stuecke.find(s => s.bez === 'Sparren'),
    og = Z.gruppen.find(g => g.name === '2,2/14').stuecke.find(s => s.bez === 'Ortgangbrett');
  assert.deepEqual([sp.zu, og.zu, sp.lang], [0.06, 0.07, 2.06]);
  // a knee brace is listed at its long edge (gbau/gb_bau.js): no allowance on top
  assert.deepEqual(
    GBAUFBAU.zuschnitt('pergola', {})
      .gruppen.find(g => g.name === '7/7')
      .stuecke.map(s => [s.bez, s.len, s.zu]),
    [['Kopfband', 0.8, 0]]
  );
  assert.ok(Z.gruppen.find(g => g.name === '7/7').stuecke.every(s => s.zu === 0));
  // the larch post lying or standing is the same timber; the groups from the strongest cross-section down
  const V = GBAUFBAU.zuschnitt('laube-veranda', {});
  assert.deepEqual(
    V.gruppen.map(g => g.name),
    ['9/12', '9/9', '6/12', '7/7', '5/8', '2,2/14', '5/6', '4/7']
  );
  assert.ok(V.rest / V.kauf < 0.15, 'waste ' + V.rest / V.kauf);
  const txt = GBAUFBAU.text('laube-veranda', {}, { datum: '3.12.2026' }),
    BV = GBBAU.build('laube-veranda', {}),
    RV = GBLISTE.rows(BV),
    de1 = v => GBLISTE.de(v, 1);
  assert.match(txt, /7\/7 – 46 Stück, 74,9 lfm/);
  assert.match(txt, / 19 ×  1,95 {2}Pfosten/);
  assert.match(txt, / 2 ×  1,75 {2}Fußpfette/);
  assert.match(txt, /Sparren – schräge Enden, 2,31 sägen/);
  assert.match(txt, /Dafür sägen oder kaufen: \d+ × 5 m/);
  assert.ok(
    txt.includes(
      `Zusammen ${RV.holz.reduce((s, r) => s + r.n, 0)} Stück mit ${de1(RV.holz.reduce((s, r) => s + r.lfm, 0))} lfm aus `
    ),
    txt
  );
  // the floor's boards with the strips under the sills (gbau/gb_bau.js): 8,5 m², not the 7,8 m² inside the walls
  const dielen = BV.list.filter(e => e.bez === 'Dielen 27 mm').reduce((s, e) => s + e.m2, 0);
  assert.ok(dielen > (BV.o.w - 0.18) * (BV.o.d - 0.18) + 0.5);
  assert.ok(txt.includes(`Dazu Bretter nach Fläche:\n     ${de1(dielen)} m²  Dielen 27 mm`), txt);
  // longer than the longest timber: named
  assert.match(
    GBAUFBAU.text('pergola', { w: 7 }),
    /2 × Überlänge 7,5 m: 7,50[\s\S]*Überlänge: länger als das längste Holz/
  );
  assert.match(GBAUFBAU.text('rasen', {}), /Kein Holz nach Stück/);
});

test('packing timbers: first fit decreasing, shortened to the shortest stock length, the saw cut counted', () => {
  const plan = L => GBAUFBAU.packe(L).map(b => [b.L, b.schnitte.join('+'), +b.rest.toFixed(3)]);
  assert.deepEqual(plan([2, 2]), [[4, '2+2', 0]]);
  assert.deepEqual(plan([3]), [[3, '3', 0]]);
  assert.deepEqual(plan([1.95, 1.95, 1.95]), [
    [4, '1.95+1.95', 0.1],
    [3, '1.95', 1.05],
  ]);
  // four pieces of 1.25 m do not come out of 5 m (three saw cuts are more than a centimetre) – two timbers of 3 m are less wood
  assert.deepEqual(plan([1.25, 1.25, 1.25, 1.25]), [
    [3, '1.25+1.25', 0.5],
    [3, '1.25+1.25', 0.5],
  ]);
  assert.deepEqual(plan([1.24, 1.24, 1.24, 1.24]), [[5, '1.24+1.24+1.24+1.24', 0.04]]);
  assert.deepEqual(plan([5.6]), [[6, '5.6', 0.4]]);
  assert.equal(GBAUFBAU.packe([5.6])[0].sonder, true);
  assert.deepEqual(plan([0.6, 3.4, 0.9, 3.4, 1.0]), [
    [5, '3.4+1+0.6', 0],
    [5, '3.4+0.9', 0.7],
  ]);
  assert.deepEqual(plan([]), []);
  // other stock lengths, another saw
  assert.deepEqual(
    GBAUFBAU.packe([2.4, 2.4, 1.1], [2.5, 6], 0.003).map(b => [b.L, b.schnitte.length]),
    [[6, 3]]
  );
  assert.deepEqual(
    GBAUFBAU.gleiche(GBAUFBAU.packe([2, 2, 2, 2, 2, 2])).map(b => [b.mal, b.L]),
    [[3, 4]]
  );
});

test('boards by the square metre: the same wood as the list counts into the sawn timber', () => {
  for (const T of GBKAT.TYPEN.filter(T => !T.ohneKarte)) {
    const B = GBBAU.build(T.id, {}),
      Z = GBAUFBAU.zuschnitt(T.id, {});
    assert.ok(
      near(
        Z.bretter.reduce((s, b) => s + b.m3, 0),
        GBLISTE.summe(B).bretter,
        1e-9
      ),
      T.id + ' ' + JSON.stringify(Z.bretter) + ' vs ' + GBLISTE.summe(B).bretter
    );
  }
  assert.deepEqual(
    GBAUFBAU.zuschnitt('laube', {}).bretter.map(b => [b.bez.split(' ')[0], b.dicke]),
    [
      ['Dielen', 0.027],
      ['Boden-Deckel-Schalung', 0.02],
      ['Dachschalung', 0.02],
    ]
  );
});

test('the sheet to print: phases with texts, rows and cost, the cutting list with a sketch of every timber', () => {
  const h = GBAUFBAU.blatt('laube-veranda', {}, { datum: '3.12.2026' });
  assert.ok(
    h.startsWith('<!doctype html>') &&
      h.includes('onclick="print()"') &&
      h.includes('<title>Aufbau und Zuschnitt – Laube mit Veranda</title>') &&
      h.includes('<h1>Aufbau und Zuschnitt</h1>') &&
      h.includes('Laube mit Veranda 3,4 × 2,6 m, Veranda 1,8 m')
  );
  // (2.1.2027: one sheet for everything that is printed, and on a phone a page to read)
  assert.ok(h.includes('width=device-width') && h.includes('class="gp-zu"'));
  assert.equal((h.match(/<tr><td>\d<\/td><td><b>/g) || []).length, 8);
  const S = GBLISTE.summe(GBBAU.build('laube-veranda', {}));
  assert.ok(
    h.includes('<b>Wandgerüst</b>') &&
      h.includes('19 × Pfosten 7/7, 1,95 m') &&
      h.includes(`bis hierher ${S.alles} € / ${S.eigen} €`),
    'whole ' + JSON.stringify(S)
  );
  assert.equal((h.match(/<svg viewBox/g) || []).length, 8);
  assert.ok(
    (h.match(/class="st"/g) || []).length >= 20 &&
      h.includes('class="re"') &&
      h.includes('Sparren – schräge Enden, 2,31 sägen')
  );
  assert.ok(!/undefined|NaN|\[object/.test(h));
  // a thing without phases still has its cutting list; one without timber says so
  assert.ok(
    GBAUFBAU.blatt('zaun', {}).includes('Zaunpfosten') && !GBAUFBAU.blatt('zaun', {}).includes('Aufbau in Phasen')
  );
  assert.ok(GBAUFBAU.blatt('rasen', {}).includes('Kein Holz nach Stück'));
  for (const T of GBKAT.TYPEN) assert.ok(!/undefined|NaN|\[object/.test(GBAUFBAU.blatt(T.id, {})), T.id);
});

test('showing a phase: GBAUFBAU.zeige and .roentgen hand over to the stage that draws (gg/gg_aufbau.js)', () => {
  assert.equal(GBAUFBAU.zeige(3, 2), false); // no stage: nothing to show, nothing breaks
  assert.deepEqual(GBAUFBAU.stand(), { id: 0, n: null, rx: false });
  const calls = [],
    S = { id: 0, n: null, rx: false };
  GBAUFBAU.buehne({
    zeige(id, n, rx) {
      calls.push([id, n, rx]);
      Object.assign(S, n == null && !rx ? { id: 0, n: null, rx: false } : { id, n, rx });
      return true;
    },
    stand: () => S,
  });
  assert.equal(GBAUFBAU.zeige(7, 3), true);
  GBAUFBAU.roentgen(7, true); // X-ray keeps the phase
  GBAUFBAU.zeige(7, 4); // another phase keeps the X-ray
  GBAUFBAU.zeige(7, null); // whole again: everything as it always stands
  GBAUFBAU.roentgen(9, true); // X-ray of a whole thing
  GBAUFBAU.zeige(9, 1); // … then a phase of it
  GBAUFBAU.roentgen(9, false);
  assert.deepEqual(calls, [
    [7, 3, false],
    [7, 3, true],
    [7, 4, true],
    [7, null, false],
    [9, null, true],
    [9, 1, true],
    [9, 1, false],
  ]);
  GBAUFBAU.buehne(null);
});
