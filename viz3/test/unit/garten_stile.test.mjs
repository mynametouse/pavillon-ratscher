// feat/garten-stile: the named styles of a planned building (gbau/gb_stile.js) – pure, no browser. Every style offered for a type sets
// only values the catalogue keeps for that type, its roofing fits the roof's pitch, applying it and recognising it go round, applying it
// twice changes nothing, and it is one set of values (one GBAU.setze, one step of „Rückgängig“ – in the browser: test/garten_stile.py).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBSTILE } from '../../src/gbau/gb_stile.js';

// what GBAU.setze (gbau/gb_modus.js) does with the values: merged into the options, completed and cut to what differs from the type
function setze(it, vals) {
  const o = Object.assign({}, it.o);
  for (const k of Object.keys(vals)) o[k] = vals[k];
  const full = GBKAT.opts(it.typ, o),
    def = GBKAT.typ(it.typ).def,
    r = {};
  for (const q of Object.keys(full)) if (full[q] !== def[q]) r[q] = full[q];
  return { typ: it.typ, o: r };
}
// option sets beyond the defaults a thing can have when a style is chosen: other roofs, pitches, doors, windows, sizes, a porch
const VAR = [
  {},
  { dach: 'sattel', neig: 35 },
  { dach: 'sattel', neig: 18 },
  { dach: 'pult', neig: 20 },
  { dach: 'pult', neig: 6 },
  { dach: 'flach' },
  { dach: 'sattel', first: 'traufe' },
  { tuer: 'doppel', w: 4 },
  { tuer: 'doppelglas', w: 4 },
  { tuer: 'glas' },
  { fenster: 'keine' },
  { fenster: 'tief' },
  { fenster: 'band' },
  { veranda: 1.8 },
  { veranda: 1.8, dach: 'pult' },
  { w: 1.9, tuer: 'doppel' },
  { farbe: 'blau', wand: 'block', deck: 'well' },
];
const styledTypes = GBKAT.TYPEN.filter(T => T.kind === 'haus' || T.kind === 'offen');

test('8 to 10 named styles, each with a German name, a plain text and options the catalogue has', () => {
  assert.ok(GBSTILE.STILE.length >= 8 && GBSTILE.STILE.length <= 10, 'count ' + GBSTILE.STILE.length);
  const ids = new Set();
  for (const S of GBSTILE.STILE) {
    assert.ok(!ids.has(S.id), 'unique id ' + S.id);
    ids.add(S.id);
    assert.ok(S.name && S.text && S.text.length > 30, S.id + ': name and text');
    assert.ok(GBKAT.FARBEN.some(f => f.id === S.farbe), S.id + ': colour of the catalogue');
    if (S.wand) assert.ok(GBKAT.WAENDE.some(f => f.id === S.wand && f.id !== 'glas'), S.id + ': cladding of the catalogue');
    for (const d of S.deck || []) assert.ok(GBKAT.DECKUNG.some(f => f.id === d && f.id !== 'glas'), S.id + ': roofing of the catalogue ' + d);
    for (const d of Object.values(S.dach || {})) assert.ok(GBKAT.DACH.some(f => f.id === d), S.id + ': roof of the catalogue ' + d);
    if (S.tuer) assert.ok(GBSTILE.TUER[S.tuer], S.id + ': kind of door');
    if (S.fenster) assert.ok(GBSTILE.FENSTER[S.fenster], S.id + ': kind of windows');
    for (const t of Object.values(GBSTILE.TUER[S.tuer] || {})) assert.ok(GBKAT.TUEREN.some(f => f.id === t), 'door ' + t);
    for (const t of Object.values(GBSTILE.FENSTER[S.fenster] || {})) assert.ok(GBKAT.FENSTER.some(f => f.id === t), 'windows ' + t);
    // no brands: plain words only
    assert.ok(!/®|™|©/.test(S.name + S.text), S.id + ': no brand marks');
  }
});

test('which types get styles: houses and open buildings; small things and areas none; glass houses only frame colours', () => {
  for (const T of GBKAT.TYPEN) {
    const L = GBSTILE.fuer(T.id);
    if (T.kind === 'klein') assert.equal(L.length, 0, T.id + ': no style for small things');
    else assert.ok(L.length >= 4, T.id + ': at least four styles, got ' + L.length);
    const glas = GBKAT.opts(T.id, {}).wand === 'glas';
    for (const S of L) {
      const v = GBSTILE.anwenden({ typ: T.id, o: {} }, S);
      if (glas) assert.deepEqual(Object.keys(v), ['farbe'], T.id + ' ' + S.id + ': a glass house keeps glass walls and roof');
      for (const k of S.kern) assert.ok(!(T.fest || []).includes(k), T.id + ' ' + S.id + ': core option ' + k + ' is free');
    }
    // none offered twice with the same result
    const keys = L.map(S => JSON.stringify(GBSTILE.anwenden({ typ: T.id, o: {} }, S)));
    assert.equal(new Set(keys).size, keys.length, T.id + ': every style gives something else');
  }
  assert.ok(GBSTILE.fuer('laube').length >= 8, 'an arbour has every style');
  assert.ok(!GBSTILE.fuer('sauna').some(S => S.id === 'waldhuette'), 'the sauna keeps its cladding: no log hut');
  assert.deepEqual(GBSTILE.fuer('nichtda'), [], 'an unknown type has none');
});

test('every style is valid for every type it is offered for: values the catalogue keeps, roofing that fits the pitch', () => {
  let n = 0;
  for (const T of styledTypes)
    for (const S of GBSTILE.fuer(T.id))
      for (const o0 of VAR) {
        const it = setze({ typ: T.id, o: {} }, o0),
          v = GBSTILE.anwenden(it, S),
          tag = T.id + ' ' + S.id + ' ' + JSON.stringify(o0);
        assert.ok(Object.keys(v).length > 0, tag + ': the style changes something');
        const full = GBKAT.opts(T.id, Object.assign({}, it.o, v));
        for (const k of Object.keys(v)) assert.equal(full[k], v[k], tag + ': the catalogue keeps ' + k);
        for (const k of Object.keys(v)) assert.ok(!(T.fest || []).includes(k), tag + ': no fixed option set (' + k + ')');
        if (full.dach !== 'pergola' && full.deck) {
          const dk = GBKAT.DECKUNG.find(e => e.id === full.deck);
          if ('deck' in v) assert.ok(full.neig >= dk.min && full.neig <= dk.max, tag + ': ' + dk.name + ' at ' + full.neig + '°');
        }
        // the style's colour always, its cladding wherever the type lets it change
        if (!(T.fest || []).includes('farbe')) assert.equal(v.farbe, S.farbe, tag + ': colour');
        if (S.wand && !(T.fest || []).includes('wand') && GBKAT.opts(T.id, it.o).wand !== 'glas') assert.equal(v.wand, S.wand, tag + ': cladding');
        n++;
      }
  assert.ok(n > 600, 'cases ' + n);
});

test('anwenden and erkenne go round; applying twice changes nothing; a change by hand is „eigener Stil“', () => {
  for (const T of styledTypes)
    for (const S of GBSTILE.fuer(T.id))
      for (const o0 of VAR) {
        const it0 = setze({ typ: T.id, o: {} }, o0),
          tag = T.id + ' ' + S.id + ' ' + JSON.stringify(o0);
        const v = GBSTILE.anwenden(it0, S),
          it1 = setze(it0, v);
        const e = GBSTILE.erkenne(it1);
        assert.ok(e && e.id === S.id, tag + ': recognised as ' + (e && e.id));
        // once more: the same values, nothing changes
        const v2 = GBSTILE.anwenden(it1, S);
        for (const k of Object.keys(v2)) assert.equal(v2[k], GBKAT.opts(T.id, it1.o)[k], tag + ': again the same ' + k);
        assert.deepEqual(setze(it1, v2).o, it1.o, tag + ': applying twice changes nothing');
        // size and place are no part of a style
        const it2 = setze(it1, { w: T.lim.w[1] });
        assert.equal((GBSTILE.erkenne(it2) || {}).id, S.id, tag + ': another width keeps the style');
      }
  // by hand: the colour of a styled arbour changed – no style any more
  const a = setze({ typ: 'laube', o: {} }, GBSTILE.anwenden({ typ: 'laube', o: {} }, 'schwedenrot'));
  assert.equal(GBSTILE.erkenne(a).id, 'schwedenrot');
  const b = setze(a, { farbe: 'blau' });
  assert.equal(GBSTILE.erkenne(b), null, 'a colour by hand: no style');
  assert.equal(GBSTILE.katalog(b), false, 'and not the catalogue look either');
  assert.equal(GBSTILE.katalog({ typ: 'laube', o: {} }), true, 'a fresh arbour has the catalogue look');
  assert.equal(GBSTILE.katalog({ typ: 'laube', o: { w: 4, d: 3 } }), true, 'size is no part of the look');
});

test('real combinations: what a carpenter would build', () => {
  const an = (typ, o, s) => GBKAT.opts(typ, Object.assign({}, o, GBSTILE.anwenden({ typ, o }, s)));
  // Lärche natur: a green roof on a mono-pitch or flat roof, shingles on a saddle roof of 25°
  assert.equal(an('pulthaus', {}, 'laerche').deck, 'gruen');
  assert.equal(an('kubus', {}, 'laerche').deck, 'gruen');
  assert.equal(an('laube', {}, 'laerche').deck, 'schindel');
  // Grau modern: no saddle roof – a mono-pitch roof with its usual pitch, metal, a glass door and a band of windows
  const m = an('laube', {}, 'modern');
  assert.deepEqual([m.dach, m.neig, m.deck, m.tuer, m.fenster], ['pult', 10, 'blech', 'glas', 'band']);
  assert.equal(an('kubus', {}, 'modern').dach, 'flach', 'a flat roof stays flat');
  // a double door stays double; a narrow front gets a single one (the catalogue's rule)
  assert.equal(an('schuppen', {}, 'geflammt').tuer, 'doppelglas');
  assert.equal(an('schuppen', { w: 1.8 }, 'geflammt').tuer, 'glas');
  // Landhaus: tiles only from 22°, else roofing felt
  assert.equal(an('laube', {}, 'landhaus').deck, 'ziegel');
  assert.equal(an('schuppen', {}, 'landhaus').deck, 'pappe');
  // Schwedenrot: Falun red with white trim, black felt, a board door
  const r = an('laube', {}, 'schwedenrot');
  assert.deepEqual([r.farbe, r.deck, r.tuer], ['rot', 'pappe', 'einfach']);
  assert.equal(GBKAT.FARBEN.find(f => f.id === 'rot').trim, 0xf1efe8, 'white trim');
  // glass houses: only the frame
  assert.deepEqual(GBSTILE.anwenden({ typ: 'orangerie', o: {} }, 'skandi'), { farbe: 'weiss' });
  // the catalogue's own looks that are a style
  assert.equal(GBSTILE.erkenne({ typ: 'pulthaus', o: {} }).id, 'geflammt');
  assert.equal(GBSTILE.erkenne({ typ: 'kubus', o: {} }).id, 'modern');
});

test('chips: a small house in the style\'s colours, the roof as it would be', () => {
  const it = { typ: 'laube', o: {} };
  const m = GBSTILE.muster(it, 'modern');
  assert.equal(m.dach, 'pult');
  assert.equal(m.wand, GBKAT.FARBEN.find(f => f.id === 'grau').hex);
  const svg = GBSTILE.bild(GBSTILE.muster(it, 'schwedenrot'));
  assert.ok(svg.startsWith('<svg') && svg.includes('#8b2f24') && svg.includes('#f1efe8'), svg.slice(0, 120));
  assert.ok(GBSTILE.bild(GBSTILE.muster({ typ: 'gewaechshaus', o: {} }, 'geflammt')).includes('#cfe3ea'), 'glass walls on a glass house');
  assert.equal(GBSTILE.bild(null), '');
});

test('„Varianten“: six versions – other styles in its size, then other sizes; valid, none as it is, none twice; applied they are recognised', () => {
  for (const T of styledTypes)
    for (const o0 of [{}, { w: T.lim.w[1] }]) {
      const it = setze({ typ: T.id, o: {} }, o0),
        L = GBSTILE.varianten(it, 6),
        tag = T.id + ' ' + JSON.stringify(o0),
        cur = JSON.stringify(GBKAT.opts(T.id, it.o));
      assert.ok(L.length >= 4 && L.length <= 6, tag + ': count ' + L.length);
      assert.equal(new Set(L.map(v => v.id)).size, L.length, tag + ': ids unique');
      const seen = new Set();
      for (const v of L) {
        const full = GBKAT.opts(T.id, Object.assign({}, it.o, v.vals)),
          k = JSON.stringify(full);
        assert.notEqual(k, cur, tag + ' ' + v.id + ': not as it is now');
        assert.ok(!seen.has(k), tag + ' ' + v.id + ': not twice');
        seen.add(k);
        for (const q of Object.keys(v.vals)) assert.equal(full[q], v.vals[q], tag + ' ' + v.id + ': the catalogue keeps ' + q);
        assert.ok(v.name && v.name.length > 3, tag + ': a name');
        if (v.stil) assert.equal((GBSTILE.erkenne(setze(it, v.vals)) || {}).id, v.stil, tag + ' ' + v.id + ': applied, the style is recognised');
        if (v.gr) assert.ok(T.gr.some(g => g[0] === v.gr && full.w === g[1] && full.d === g[2]), tag + ' ' + v.id + ': a size of the catalogue');
      }
    }
  const L = GBSTILE.varianten({ typ: 'laube', o: {} }, 6);
  assert.equal(L.length, 6);
  assert.deepEqual(L.slice(0, 4).map(v => v.gr), [null, null, null, null], 'four styles in its own size first');
  assert.deepEqual(L.slice(4).map(v => v.gr), ['klein', 'groß'], 'then the two other sizes');
  assert.equal(GBSTILE.varianten({ typ: 'hochbeet', o: {} }).length, 0, 'small things: none');
});

test('Alter: neu – vergraut – bemoost; the catalogue keeps it for houses and open buildings; tints a carpenter would see', () => {
  const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2],
    sat = c => (Math.max(...c) - Math.min(...c)) / Math.max(...c);
  assert.deepEqual(
    GBSTILE.ALTER.map(a => [a.id, a.name]),
    [
      ['neu', 'neu'],
      ['grau', 'vergraut'],
      ['moos', 'bemoost'],
    ]
  );
  assert.equal(GBKAT.opts('laube', { alter: 'grau' }).alter, 'grau');
  assert.equal(GBKAT.opts('pergola', { alter: 'moos' }).alter, 'moos');
  assert.equal(GBKAT.opts('laube', {}).alter, 'neu', 'new by default');
  assert.equal(GBKAT.opts('hochbeet', { alter: 'moos' }).alter, 'neu', 'small things stay new');
  assert.equal(GBKAT.opts('laube', { alter: 'alt' }).alter, 'neu', 'an unknown value: new');
  // GBAU.setze keeps it; 'neu' is the default and not stored
  const a = setze({ typ: 'laube', o: {} }, { alter: 'moos' });
  assert.equal(a.o.alter, 'moos');
  assert.equal(setze(a, { alter: 'neu' }).o.alter, undefined);
  // a style keeps the age, the age keeps the style; the catalogue look ignores the age
  const b = setze(a, GBSTILE.anwenden(a, 'schwedenrot'));
  assert.equal(b.o.alter, 'moos');
  assert.equal(GBSTILE.erkenne(b).id, 'schwedenrot');
  assert.equal(GBSTILE.katalog(a), true);
  assert.ok(GBSTILE.varianten(a).every(v => !('alter' in v.vals)), 'the variants keep the age');
  // the tints: untreated larch silver, moss darker and greener, paint only fades, metal stays, a black felt gets green
  const larch = [1.27, 0.89, 0.44];
  const g = GBSTILE.alterFarbe(larch, 'fassV', { farbe: 'natur', alter: 'grau' }, true),
    m = GBSTILE.alterFarbe(larch, 'fassV', { farbe: 'natur', alter: 'moos' }, true);
  assert.ok(sat(g) < sat(larch) * 0.5, 'untreated larch turns grey ' + g);
  assert.ok(lum(m) < lum(g) && m[1] / m[0] > g[1] / g[0], 'moss: darker and greener ' + m);
  const rg = GBSTILE.alterFarbe([0.56, 0.07, 0.05], 'fassV', { farbe: 'rot', alter: 'grau' }, true);
  assert.ok(rg[0] > rg[1] * 2, 'a red paint fades but stays red ' + rg);
  assert.equal(GBSTILE.alterFarbe([0.5, 0.5, 0.5], 'dach_blech', { alter: 'grau' }, true), null, 'metal does not grey');
  // V20p: the moss itself is drawn by the shader in patches (core/assets.js grime) – the roofing only pales or dulls, no green tint
  const felt = GBSTILE.alterFarbe([0.007, 0.006, 0.005], 'dach_pappe', { alter: 'moos' }, false),
    feltG = GBSTILE.alterFarbe([0.007, 0.006, 0.005], 'dach_pappe', { alter: 'grau' }, false);
  assert.ok(lum(feltG) > lum(felt) && lum(felt) > 0.006 && lum(feltG) < 0.05, 'old felt pales and stays dark ' + felt + ' ' + feltG);
  const sh = GBSTILE.alterFarbe([1, 1, 1], 'dach_schindel', { alter: 'moos' }, true);
  assert.ok(lum(sh) < 1 && Math.max(...sh) - Math.min(...sh) < 0.1, 'shingles under moss: a little duller and darker, not green ' + sh);
  // untreated boards: the mean of weathered larch (the photo of weathered boards is drawn with it: gbau/gb_3d.js alt)
  assert.ok(g[0] > g[2] && g[0] - g[2] < 0.08 && lum(g) > 0.2 && lum(g) < 0.32, 'weathered larch: silver grey with a little brown ' + g);
  for (const k of ['glas', 'dach_glas', 'dach_gruen', 'erde', 'moebel', 'boden'])
    assert.equal(GBSTILE.alterFarbe([0.5, 0.5, 0.5], k, { farbe: 'natur', alter: 'moos' }, true), null, k + ' does not age');
  assert.equal(GBSTILE.alterFarbe(larch, 'fassV', { farbe: 'natur', alter: 'neu' }, true), null, 'new: no tint');
});
