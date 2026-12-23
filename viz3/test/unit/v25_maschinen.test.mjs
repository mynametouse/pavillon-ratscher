// V25 maschinen: every machine of the workshop in every size – measures, free space, power, dust, price; choices as words and as numbers; the list
import test from 'node:test';
import assert from 'node:assert/strict';
import { WSMASCH } from '../../src/gbau/gb_mehr_werkstatt.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { GBHEFTBILD } from '../../src/gbau/gb_heft_bild.js';

const RANG = ['lager', 'zuschnitt', 'hobel', 'leim', 'trocken', 'plan', 'fraes', 'schleif', 'oel', 'regal', 'neben'];
const TYPEN = GBKAT.TYPEN.filter(T => T.masch && T.gruppe === 'Werkstatt' && T.id.startsWith('ws-')); // (v25-fertigung: the board shop's own cell stands in the same group; the duct is drawn, below)
// every choice with every other
const alle = T => (T.wahl || []).reduce((L, e) => L.flatMap(o => e.opt.map(q => ({ ...o, [e.k]: q.id }))), [{}]);
const ok = v => Number.isFinite(v);

test('the shelf: twenty machines and pieces, each with its masch', () => {
  assert.equal(TYPEN.length, 20);
  assert.deepEqual(
    TYPEN.map(T => T.id),
    WSMASCH.KENN
  );
  for (const T of TYPEN) {
    assert.match(T.id, /^ws-[a-z]+$/);
    assert.ok(T.name && T.text && T.text.length < 140, T.id);
    assert.ok(RANG.includes(T.masch.rang), T.id + ' ' + T.masch.rang);
    assert.equal(T.masch, WSMASCH.masch[T.id]);
    // the usual choice is one of those offered
    for (const e of T.wahl)
      assert.ok(
        e.opt.some(q => q.id === T.def[e.k]),
        `${T.id} ${e.k}`
      );
  }
});

test('measures, free space, technical data in every size', () => {
  for (const T of TYPEN)
    for (const o of alle(T)) {
      const wo = T.id + ' ' + JSON.stringify(o),
        m = T.masch.masse(o),
        F = T.masch.frei(o),
        t = T.masch.technik(o);
      assert.ok(m.w > 0.3 && m.w <= 8 && m.d > 0.3 && m.d < 4 && m.h > 0.5 && m.h <= 2.45, wo + JSON.stringify(m));
      assert.ok(F.flaechen.length && F.flaechen.some(e => e.art === 'person'), wo);
      for (const e of F.flaechen) {
        assert.ok(['person', 'ein', 'aus', 'tuer'].includes(e.art), wo);
        assert.ok(e.r.every(ok) && e.r[0] < e.r[1] && e.r[2] < e.r[3], wo + JSON.stringify(e));
        // what must stay free lies beside the machine, not under it
        const u = Math.min(e.r[1], m.w / 2) - Math.max(e.r[0], -m.w / 2),
          v = Math.min(e.r[3], m.d / 2) - Math.max(e.r[2], -m.d / 2);
        assert.ok(u <= 0.03 || v <= 0.03, `${wo} ${e.art} ${JSON.stringify(e.r)} lies on ${JSON.stringify(m)}`);
      }
      for (const k of ['op', 'ein', 'aus']) assert.ok(F[k].length === 2 && F[k].every(ok), wo + k);
      // one stands in front, in the free space, not in the machine
      const p = F.flaechen.find(e => e.art === 'person').r;
      assert.ok(F.op[0] >= p[0] - 0.01 && F.op[0] <= p[1] + 0.01 && F.op[1] >= p[2] && F.op[1] <= p[3], wo + ' op');
      assert.ok(F.op[1] > 0, wo);
      assert.ok(F.holz.length >= 2 && F.holz.every(q => q.every(ok)), wo);
      assert.ok(ok(t.kw) && [0, 230, 400].includes(t.volt) && t.anlauf >= 1 && ok(t.luft) && ok(t.db) && t.kg > 10, wo);
      assert.ok(t.preis[0] > 0 && t.preis[1] > t.preis[0], wo + t.preis);
      assert.ok(/23\.12\.2026/.test(t.quelle) && Array.isArray(t.ann), wo);
      if (t.volt === 0 && t.kw > 0) assert.equal(o.antrieb, 'benzin', wo);
      // the air follows from the ports: 20 m/s
      if (t.luft && t.luft !== 3100) assert.equal(t.luft, WSMASCH.luft(t.stutzen), wo);
    }
});

test('a longer piece asks for more room', () => {
  for (const id of ['ws-tischkreissaege', 'ws-hobel', 'ws-bandsaege', 'ws-trommelschleifer', 'ws-kappsaege']) {
    const M = WSMASCH.masch[id],
      raum = l => M.frei({ lang: l }).flaechen.reduce((s, e) => s + (e.r[1] - e.r[0]) * (e.r[3] - e.r[2]), 0);
    assert.ok(raum(4) > raum(1.5) + 0.3, `${id} ${raum(1.5)} ${raum(4)}`);
  }
});

test('the band sawmill: rails in pieces, the largest log follows, shorter is lighter and cheaper', () => {
  const M = WSMASCH.masch['ws-blockbandsaege'];
  assert.deepEqual(WSMASCH.SCHIENEN, [2.5, 3.5, 4, 5, 5.5, 6.5, 7, 8]);
  for (const l of WSMASCH.SCHIENEN) {
    assert.equal(M.masse({ l }).w, l);
    assert.ok(Math.abs(M.frei({ l }).lang - (l - 1.2)) < 1e-9);
  }
  const heute = { l: 7, durch: 70, antrieb: 'benzin', stand: 'kloetze' },
    kurz = { ...heute, l: 4 };
  assert.ok(M.technik(kurz).kg < M.technik(heute).kg && M.technik(kurz).preis[0] < M.technik(heute).preis[0]);
  // near the two data sheets: 4.26 m and 55 cm weigh 355 kg, 5.1 m and 66 cm about 400
  assert.ok(Math.abs(M.technik({ l: 4, durch: 50 }).kg - 355) < 20);
  assert.ok(Math.abs(M.technik({ l: 5, durch: 60 }).kg - 400) < 20);
  assert.equal(M.technik({ ...heute, antrieb: 'strom' }).volt, 400);
});

test('in the catalogue: choices as words and as numbers, the box follows, nothing one can drag', () => {
  const o = GBKAT.opts('ws-blockbandsaege', { l: 7, durch: 70, antrieb: 'benzin', stand: 'kloetze' });
  assert.equal(o.l, '7');
  assert.equal(o.w, 7);
  assert.equal(o.d, 2.12);
  assert.equal(GBKAT.opts('ws-blockbandsaege', { l: '2.5', w: 9 }).w, 2.5);
  assert.equal(GBKAT.opts('ws-blockbandsaege', { l: 3.14 }).l, '4');
  // kept and read again it stays the same
  for (const T of TYPEN) {
    for (const q of alle(T).slice(0, 12)) {
      const a = GBKAT.opts(T.id, q),
        b = GBKAT.opts(T.id, JSON.parse(JSON.stringify(a)));
      // (the overhang of a roof it does not have is lifted to 5 cm by the catalogue: no matter here)
      assert.deepEqual({ ...a, ueb: 0 }, { ...b, ueb: 0 }, T.id);
      assert.deepEqual([a.w, a.d, a.h], Object.values(T.masch.masse(q)), T.id);
    }
    assert.ok(T.lim.w[0] === T.lim.w[1] && T.lim.d[0] === T.lim.d[1] && T.lim.h[0] === T.lim.h[1], T.id);
  }
});

test('built: inside its box, on the list with one price', () => {
  for (const T of TYPEN) {
    const B = GBBAU.build(T.id, {}),
      t = T.masch.technik(B.o),
      R = B.list.filter(r => r.kat === 'Werkstatt'),
      s = GBLISTE.summe(B);
    assert.ok(B.parts.length && B.cols.length, T.id);
    assert.equal(R.length, 1, T.id);
    assert.ok(R[0].bez.startsWith(T.name), R[0].bez);
    assert.ok(s.alles >= t.preis[0] && s.alles <= t.preis[1], `${T.id} ${s.alles} ${t.preis}`);
  }
});

// one choice changed at a time
const einzeln = T => [
  {},
  ...(T.wahl || []).filter(e => e.k !== 'lack').flatMap(e => e.opt.map(q => ({ [e.k]: q.id }))),
];
const dreiecke = B => B.parts.reduce((s, p) => s + (p.mw ? p.mw.pos.length / 9 : 0), 0);
const farben = B =>
  B.parts.reduce((s, p) => s + (p.mw ? p.mw.col.reduce((a, v, i) => a + (i % 4 === 0 ? v : 0), 0) : 0), 0);

test('few triangles in every size; no chips on a lawn, chips under a roof; another lacquer is another colour', () => {
  let mehr = 0;
  for (const T of TYPEN) {
    // (the band sawmill: the longest rails with every stand and engine as well)
    const L = einzeln(T);
    if (T.id === 'ws-blockbandsaege')
      for (const stand of ['kloetze', 'fuesse', 'fahrgestell'])
        for (const antrieb of ['benzin', 'strom']) L.push({ l: '8', durch: '90', stand, antrieb });
    for (const o of L) {
      const n = dreiecke(GBBAU.build(T.id, { ...o, spaene: true }));
      assert.ok(n > 800 && n <= 12000, `${T.id} ${JSON.stringify(o)}: ${n} triangles`);
    }
    const ohne = dreiecke(GBBAU.build(T.id, {})),
      mit = dreiecke(GBBAU.build(T.id, { spaene: true }));
    assert.ok(mit >= ohne, T.id);
    if (mit > ohne) mehr++;
    const l = T.wahl.find(e => e.k === 'lack');
    if (l)
      assert.equal(
        new Set(l.opt.map(q => farben(GBBAU.build(T.id, { lack: q.id })).toFixed(3))).size,
        l.opt.length,
        T.id
      );
  }
  assert.ok(mehr >= 8, mehr + ' machines drop chips');
});

test('its data in one line, and where the numbers are from', () => {
  for (const T of TYPEN)
    for (const o of einzeln(T)) {
      const z = T.masch.zeile(GBKAT.opts(T.id, o));
      assert.match(z.text, /neu [\d.]+ bis [\d.]+ €$/, T.id);
      assert.ok(!/undefined|NaN|null/.test(z.text + z.quelle), T.id + z.text + z.quelle);
      assert.match(z.quelle, /23\.12\.2026/, T.id);
    }
});

test('how it is set up: every step holds, the pieces weigh together what the machine weighs', () => {
  for (const T of TYPEN)
    for (const o of einzeln(T)) {
      const B = GBBAU.build(T.id, { ...o, spaene: true }),
        W = GBWERK.planVon(B),
        wo = T.id + ' ' + JSON.stringify(o);
      assert.deepEqual(GBWERK.pruefe(B, W), [], wo);
      assert.ok(W.schritte.length >= 4, wo);
      const kg = B.parts.reduce((s, p) => s + (p.kg || 0), 0);
      assert.ok(Math.abs(kg - T.masch.technik(B.o).kg) < 0.5, `${wo}: ${kg}`);
      for (const s of W.schritte)
        for (const k of ['titel', 'was', 'achten', 'fehler', 'sicher'])
          assert.ok(!/\b(du|dir|dich|dein\w*|undefined|NaN)\b/i.test(s[k] || ''), `${wo} ${s.titel}: ${s[k]}`);
    }
});

test('the duct: drawn from point to point, elbows, stands and gates on the list, it hangs on nothing thin', () => {
  const T = GBKAT.typ('ws-rohr');
  assert.equal(T.frei, 'linie');
  for (const dn of ['100', '125', '160'])
    for (const ab of ['beide', 'eins', 'keiner']) {
      const B = GBBAU.build('ws-rohr', { dn, ab, f: { p: [[-3, -1], [1, -1], [1, 2], [4, 2]], b: 0.16 } }), // prettier-ignore
        wo = dn + ' ' + ab,
        n = k => (B.list.find(r => r.bez.startsWith(k)) || { m2: 0 }).m2;
      assert.ok(dreiecke(B) < 9000, wo);
      assert.equal(n('Absperrschieber'), { beide: 2, eins: 1, keiner: 0 }[ab], wo);
      assert.equal(n('Bogen'), 2 + { beide: 2, eins: 1, keiner: 0 }[ab], wo);
      assert.ok(n('Rohrständer') >= 5 && B.cols.length === n('Rohrständer'), wo);
      // ten metres along the way, and the drops
      assert.ok(
        Math.abs(n('Wickelfalzrohr') - 10 - { beide: 2, eins: 1, keiner: 0 }[ab] * 1.58) < 0.2,
        wo + ' ' + n('Wickelfalzrohr')
      );
      assert.deepEqual(GBWERK.pruefe(B, GBWERK.planVon(B)), [], wo);
      const s = GBLISTE.summe(B).alles;
      assert.ok(s > 180 && s < 700, wo + ' ' + s);
    }
});

test('the booklet draws a machine as it stands: every body fills its own box, upright', () => {
  for (const id of ['ws-tischkreissaege', 'ws-absaugung', 'ws-blockbandsaege', 'ws-rohr']) {
    const B = GBBAU.build(id, {});
    for (const p of B.parts.filter(q => q.mw)) {
      const K = GBHEFTBILD.koerper(p);
      for (let c = 0; c < 3; c++) {
        const L = K.V.map(v => v[c]);
        assert.ok(
          Math.abs(Math.min(...L) - p.a[2 * c]) < 2e-3 && Math.abs(Math.max(...L) - p.a[2 * c + 1]) < 2.5e-3,
          `${id} ${p.bt} ${'xyz'[c]}`
        );
      }
    }
  }
});
