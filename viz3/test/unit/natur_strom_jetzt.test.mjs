// natur-strom: what the meter in one's hand shows (vs/vs_strom_jetzt.js) – volts and amperes that fit each other and the hour, from the same day the core counts.
//   node --test viz3/test/unit/natur_strom_jetzt.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { VSKERN } from '../../src/vs/vs_kern.js';
import { VSJETZT } from '../../src/vs/vs_strom_jetzt.js';
import { VSTROM } from '../../src/vs/vs_strom.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';

const FOOT = [
  [7, -2],
  [11, -2],
  [11, 2],
  [7, 2],
];
const leitung = (id, von, nach, x) => ({
  id,
  typ: 'leitung',
  x,
  y: 0,
  az: 90,
  o: { netz: 'pv', von, nach, q: 6, f: { p: [[-4, 0], [4, 0]], b: 0.1 } }, // prettier-ignore
});
// a bungalow somebody lives in, a switchboard at it, modules on the lawn
const garten = (zentrale = {}, module = { anz: '2' }) =>
  VSKERN.netz(
    [
      { id: 1, typ: 'vs-zentrale', x: 9, y: -2.3, az: 270, o: Object.assign({ sys: '48' }, zentrale) },
      ...(module ? [{ id: 2, typ: 'vs-modul', x: 0, y: 0, az: 270, o: Object.assign({ produkt: 'm440', winkel: 'winter' }, module) }, leitung(3, [2, 'pv'], [1, 'pv'], 4)] : []), // prettier-ignore
    ],
    { buildings: [{ key: 'bungalow', name: 'Bungalow', h: 3, foot: FOOT }] },
    { heute: { module: 0, akku: 0, pumpe: 'keine', filter: false, ofen: false } }
  );
const NUTZ = { wie: 'jahr', leute: 2 };

test('eine Zelle: mehr Ladung heißt mehr Volt, in der Mitte fast flach, beim Laden etwas höher', () => {
  let vor = 0;
  for (let v = 0; v <= 1.0001; v += 0.02) {
    const u = VSJETZT.zelle(v);
    assert.ok(u >= vor, `${v}`);
    vor = u;
  }
  assert.ok(VSJETZT.zelle(0.9) - VSJETZT.zelle(0.2) < 0.12, 'zwischen 20 und 90 Prozent kaum ein Zehntel Volt');
  assert.ok(VSJETZT.zelle(0.5, 0.3) > VSJETZT.zelle(0.5) && VSJETZT.zelle(0.5, -0.3) < VSJETZT.zelle(0.5));
});

test('was hereinkommt, was herausgeht und was der Akku macht, passt zusammen – jede Stunde, Sommer wie Winter', () => {
  const N = garten();
  for (const [m, art] of [
    [5, 'sonne'],
    [8, 'misch'],
    [11, 'trueb'],
  ]) {
    const D = VSJETZT.tag(N, NUTZ, m, art);
    assert.equal(VSTROM.EXT.je, false, 'das Jahr rechnet danach wieder ohne die Einzelheiten');
    for (let h = 0.5; h < 24; h += 1) {
      const J = VSJETZT.jetzt(D, 1, h);
      assert.ok(J.nimmt <= J.da + 1e-6 && J.gibt <= J.braucht + 1e-6, `${m} ${h}`);
      assert.ok(J.voll >= 0 && J.voll <= 1);
      // into the battery less what it gives, its own needs and losses: never more than what is left over
      assert.ok(J.laedt <= J.nimmt - J.gibt * 0.8 + 1, `${m} ${h}: ${J.laedt} ${J.nimmt} ${J.gibt}`);
    }
  }
});

test('nachts: Module 0 Volt, der Strom am Akku läuft hinaus, die Steckdose hat 230 Volt', () => {
  const N = garten(),
    D = VSJETZT.tag(N, NUTZ, 9, 'misch'),
    k = N.knoten.get(1);
  assert.ok(VSJETZT.punkt(D, k, 'module', 22).zahl < 5);
  const a = VSJETZT.punkt(D, k, 'strom', 21.5);
  assert.ok(a.zahl < 0, `${a.zahl}`);
  assert.match(a.satz, /gibt .* ab/);
  assert.ok(Math.abs(VSJETZT.punkt(D, k, 'dose', 21.5).zahl - 230) < 3);
});

test('mittags: Volt mal Ampere sind die Watt, die Volt liegen zwischen Arbeits- und Leerlaufspannung', () => {
  const N = garten({}, { anz: '2' }),
    k = N.knoten.get(2);
  for (const [m, art] of [
    [3, 'sonne'],
    [11, 'trueb'],
    [6, 'misch'],
  ]) {
    const D = VSJETZT.tag(N, NUTZ, m, art),
      f = VSJETZT.feld(D, k, 12.5);
    assert.ok(f.da > 5, `${m}: ${f.da}`);
    assert.ok(Math.abs(f.u * f.i - f.w) < 0.01);
    assert.ok(f.u > f.s.S.vmp * 0.7 && f.u < f.s.S.vocKalt, `${f.u} zwischen ${f.s.S.vmp} und ${f.s.S.vocKalt}`);
  }
});

test('die Sicherung: 0 Volt heißt heil; ohne Module sagt das Gerät, warum es leer ist', () => {
  const N = garten(),
    D = VSJETZT.tag(N, NUTZ, 5, 'sonne'),
    q = VSJETZT.punkt(D, N.knoten.get(1), 'sicherung', 12);
  assert.equal(q.zahl, 0);
  assert.match(q.satz, /heil/);
  const L = garten({}, null),
    E = VSJETZT.tag(L, NUTZ, 5, 'sonne');
  assert.match(VSJETZT.punkt(E, L.knoten.get(1), 'dose', 12).satz, /noch kein Modul/);
  assert.match(VSJETZT.punkt(E, L.knoten.get(1), 'module', 12).satz, /noch kein Modul/);
});

test('jeder Punkt an jedem Gerät hat einen Satz: kurz, ohne NaN, ohne Fachkürzel', () => {
  const N = garten({ schrank: true }),
    D = VSJETZT.tag(N, NUTZ, 0, 'sonne');
  for (const o of [{ sys: '12' }, { sys: '48' }, { sys: '48x2', schrank: true }])
    for (const p of VSTROM.punkte('vs-zentrale', Object.assign({ schrank: false }, o)))
      for (const h of [3, 8.4, 12.5, 16.2, 22]) {
        const q = VSJETZT.punkt(D, N.knoten.get(1), p.id, h);
        assert.ok(Number.isFinite(q.zahl), p.id);
        assert.ok(q.satz.length > 20 && q.satz.length < 170, `${q.satz.length}: ${q.satz}`);
        assert.doesNotMatch(q.satz, /NaN|undefined|MPPT|SoC|LiFePO|DIN/);
      }
});

test('draußen im Schrank: der Akku lädt auch im Januar, die Heizmatte kostet ein wenig Strom', () => {
  const frost = VSJETZT.tag(garten({ schrank: true }), NUTZ, 0, 'sonne'),
    warm = VSJETZT.tag(garten(), NUTZ, 0, 'sonne');
  const J = VSJETZT.jetzt(frost, 1, 12);
  assert.equal(J.kalt, false);
  const nacht = D => VSJETZT.jetzt(D, 1, 4).laedt;
  assert.ok(nacht(frost) < nacht(warm) - 1 && nacht(frost) > nacht(warm) - 25, `${nacht(frost)} ${nacht(warm)}`);
});

test('der Strom, den man sieht: mittags von den Modulen in Akku und Haus, abends aus dem Akku, und was hineinfließt, fließt auch heraus', () => {
  for (const art of ['sonne', 'misch', 'trueb'])
    for (const m of [0, 3, 6, 11]) {
      const D = VSJETZT.tag(garten({ regler: '2' }), NUTZ, m, art);
      for (let h = 0.25; h < 24; h += 0.5) {
        const F = VSJETZT.fluss(D, 1, h);
        assert.equal(F.pvs, F.pv + F.pv2);
        assert.equal(F.pv2, 0); // (nothing hangs at the second controller)
        assert.ok(F.pv >= 0 && F.wr >= 0);
        const rest = F.pvs - F.akku - F.wr; // what the devices use up themselves
        assert.ok(rest > -25 - 0.12 * F.pvs && rest < 60 + 0.25 * F.pvs, `${art} ${m} ${h}: ${JSON.stringify(F)}`);
      }
    }
  const D = VSJETZT.tag(garten(), NUTZ, 3, 'sonne'),
    nacht = VSJETZT.fluss(D, 1, 22);
  assert.ok(VSJETZT.fluss(D, 1, 12).pv > 20);
  assert.ok(nacht.pv < 1 && nacht.akku < -1);
});

test('die Wege des Stroms auf der Tafel: jeder Fluss kommt hin und zurück, kein Weg hängt in der Luft', () => {
  const enden = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const o of [{ sys: '12' }, { sys: '48' }, { sys: '48x2', regler: '2', schrank: true }]) {
    const W = GBBAU.build('vs-zentrale', o).extra.vs.wege,
      von = f => W.filter(w => w.f === f);
    for (const f of ['pv', 'pvs', 'akku', 'wr', ...(o.regler ? ['pv2'] : [])]) assert.equal(von(f).length % 2, 0, f); // plus and minus
    assert.equal(von('ac').length, 3);
    // beginning and end of every way lie at another one or at a housing: the rails join what comes and goes
    const L = W.filter(w => w.f === 'pvs' || (w.f === 'wr' && w.P.length === 2));
    for (const w of W.filter(w => w.P.length > 3 && w.f !== 'ac')) {
      const d = Math.min(...L.flatMap(l => [w.P[0], w.P.at(-1)].flatMap(e => l.P.map(p => enden(e, p)))));
      assert.ok(d < 0.03, `${JSON.stringify(o)} ${w.f}: ${d.toFixed(3)}`);
    }
    for (const w of W) for (const p of w.P) assert.ok(Math.abs(p[0]) < 0.66 && p[2] > 0.05 && p[2] < 2, `${w.f} ${p}`);
  }
});
