// V42: what to buy when (fert/fert_kauf.js FKAUF) and the cards that say how (fert/fert_anleitung.js FANLEIT)
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { FKAUF } from '../../src/fert/fert_kauf.js';
import { FANLEIT } from '../../src/fert/fert_anleitung.js';
import { FABLAUF as A } from '../../src/fert/fert_ablauf.js';
import { FHALLE } from '../../src/fert/fert_halle.js';
import { FERTIGUNG } from '../../src/fert/fert_typen.js';
import { WSMASCH } from '../../src/gbau/gb_mehr_werkstatt.js';

const MITTEL = { l: 398, b: 250, h: 30 },
  ALLE = { klein: { l: 300, b: 198, h: 25 }, mittel: MITTEL, gross: { l: 498, b: 300, h: 35 } },
  RANG = Object.fromEntries(FKAUF.ZEIT.map(([id], i) => [id, i])),
  plan = (monat, B = MITTEL, hat = [], E = {}) => (FKAUF.stand(hat), FKAUF.plan(Object.assign({ B }, E), hat, { monat })), // prettier-ignore
  alles = P => [...P.L, ...P.ideen, ...P.ab, ...P.nicht],
  wo = P => Object.fromEntries(alles(P).map(s => [s.id, s.wann])),
  mitte = v => (v[0] + v[1]) / 2,
  nah = (a, b, t = 1e-6) => Math.abs(a - b) < t;
afterEach(() => A.stand([]));

test('the order at twenty boards a month: free first, then the lungs and the joints, then what is paid soonest', () => {
  const P = plan(20),
    ids = P.L.map(s => s.id);
  assert.deepEqual(new Set(ids.slice(0, 3)), new Set(['serie', 'gang', 'fein']), ids.join(' '));
  assert.deepEqual(P.L.map(s => s.nr), P.L.map((_, i) => i + 1)); // prettier-ignore
  assert.ok(
    P.L.every((s, i) => !i || RANG[s.wann] >= RANG[P.L[i - 1].wann]),
    'no group comes twice'
  );
  assert.deepEqual(P.gruppen.slice(0, 2).map(g => g.id), ['sofort', 'next']); // prettier-ignore
  const n = P.gruppen[1].L.map(s => s.id);
  assert.deepEqual(n.slice(0, 2), ['staub', 'presse']);
  for (const id of ['block', 'spitzen', 'packen']) assert.ok(n.includes(id), n.join(' '));
  assert.equal(wo(P).fraese, 'ab');
  assert.ok(P.L.filter(s => s.wann === 'sofort').every(s => mitte(s.eur) <= 50));
  assert.ok(P.L.filter(s => !s.muss).every(s => s.monate <= FKAUF.ZWEI + 1e-6));
  assert.ok(P.nicht.length >= 6 && P.nicht.every(s => s.warum.length > 10), 'and why not');
});

test('the sums add up: money, minutes, groups, the picture', () => {
  for (const [name, B] of Object.entries(ALLE))
    for (const monat of [5, 20, 60, 100]) {
      const P = plan(monat, B),
        wer = `${name} ${monat}`;
      let m = P.heute.m,
        s0 = [0, 0];
      for (const s of P.L) {
        m -= s.minuten;
        assert.ok(nah(s.summe[0], s0[0] + s.eur[0]) && nah(s.summe[1], s0[1] + s.eur[1]), `${wer} ${s.id}`);
        if (!s.V) assert.ok(nah(m, s.J.m), `${wer} ${s.id}: ${m} ${s.J.m}`);
        s0 = s.summe;
      }
      const G = P.gruppen.filter(g => !['idee', 'ab', 'nicht'].includes(g.id));
      assert.ok(nah(G.reduce((n, g) => n + g.eur[1], 0), s0[1]) && nah(G.reduce((n, g) => n + g.minuten, 0), P.heute.m - m, 1e-3), wer); // prettier-ignore
      const K = P.kurve;
      assert.equal(K.length, P.L.length + 1);
      assert.ok(nah(K[0].summe, P.heute.kosten.alles) && K[0].eur === 0, wer);
      for (const p of [...K, ...(P.weiter ? [P.weiter.p] : [])]) {
        assert.ok(nah(p.summe, p.mat + p.zeit + p.geraet) && p.mat > 5 && p.zeit > 5, `${wer} ${p.id}`);
        assert.ok(nah(p.geraet, p.eur / (FKAUF.ZWEI * monat)), `${wer} ${p.id}`);
      }
      // (what is in the plan is paid within two years: the board gets no dearer by it, except for what is bought for the lungs and the joints)
      P.L.forEach((s, i) => s.muss || assert.ok(K[i + 1].summe <= K[i].summe + 1e-6, `${wer} ${s.id}`));
      if (P.weiter) assert.ok(P.weiter.p.summe > K[K.length - 1].summe && P.weiter.p.m < K[K.length - 1].m, wer);
    }
});

// (V50, Falko, 26.12.2026, 20:55: „Anstatt jetzt für über 7.000 € diese Fräse zu kaufen …“: the routing place one works by hand comes in for a twentieth of the money, so the big router
// needs more boards than before)
test('5, 20, 60 boards a month: everything moves the same way, the routing place into the plan long before the big router', () => {
  const [a, b, c] = [5, 20, 60].map(n => wo(plan(n)));
  for (const id of Object.keys(b)) if (!['nicht', 'idee'].includes(b[id])) assert.ok(RANG[a[id]] >= RANG[b[id]] && RANG[b[id]] >= RANG[c[id]], `${id}: ${a[id]} ${b[id]} ${c[id]}`); // prettier-ignore
  assert.deepEqual([a.fraesplatz, b.fraesplatz, c.fraesplatz], ['ab', 'spaeter', 'next']);
  assert.deepEqual([a.fraese, b.fraese, c.fraese], ['ab', 'ab', 'ab']);
  assert.ok(a.packen === 'spaeter' && b.packen === 'next' && c.packen === 'next');
  assert.ok(a.hub === 'ab' && b.hub === 'spaeter' && c.hub === 'next');
  for (const id of ['serie', 'rahmen', 'schraeg', 'klotz'])
    assert.ok(
      [a, b, c].every(w => w[id] === 'sofort'),
      id
    );
  // from the number on that is named it is in the plan, well below it is not
  const n = plan(20).ab.find(s => s.id === 'fraese').schwelle;
  assert.ok(n > 80 && n < 130, String(n));
  // (without the place before it: a good half of that)
  assert.ok(plan(5).ab.find(s => s.id === 'fraese').schwelle < n * 0.7);
  assert.equal(wo(plan(n + 3)).fraese, 'spaeter');
  assert.equal(wo(plan(n - 8)).fraese, 'ab');
  // a dearer hour: sooner
  assert.ok(plan(20, MITTEL, [], { satz: 50 }).L.some(s => s.id === 'fraese') || plan(20, MITTEL, [], { satz: 50 }).ab.find(s => s.id === 'fraese').schwelle < n); // prettier-ignore
});

test('what has to be there before is there before, or it is said', () => {
  for (const monat of [5, 20, 60, 130])
    for (const hat of [[], ['presse', 'staub'], ['serie', 'fraese'], ['fraesplatz']]) {
      const P = plan(monat, MITTEL, hat);
      for (const s of alles(P)) {
        const d = FKAUF.ding(s.id);
        for (const id of d.braucht || []) {
          const v = s.vor.find(q => q.text === FKAUF.ding(id).name);
          assert.ok(v, `${s.id} needs ${id}`);
          if (s.nr) assert.ok(v.ok === true || (v.ok > 0 && v.ok < s.nr), `${s.id}: ${id} comes before it`);
        }
      }
      for (const s of P.L) if (s.id === 'fraese') assert.ok(s.vor.some(v => /Dach/.test(v.text)) && s.vor.some(v => /Boden/.test(v.text)) && s.vor.some(v => /Volt/.test(v.text) && v.ok === true)); // prettier-ignore
    }
  const P = plan(20),
    b = P.nicht.find(s => s.id === 'breitband');
  assert.ok(b.vor.some(v => /400 Volt/.test(v.text) && v.ok === false) && b.vor.some(v => v.text === 'Druckluft'));
  for (const d of FKAUF.DINGE) if (d.ort) assert.ok(FHALLE.ORT[d.ort], `${d.id}: ${d.ort}`);
});

test('quality has points and a sentence; the frame earns its place with boards it saves', () => {
  for (const d of [...FKAUF.DINGE, FKAUF.ding('sonne')])
    assert.ok([0, 1, 2, 3].includes(d.q) && /\.$/.test(d.gut) && d.gut.length > 20, d.id);
  const s = plan(20).L.find(q => q.id === 'presse');
  assert.ok(s.q === 3 && s.rettet >= 4 && s.rettet <= 12, String(s.rettet));
});

test('the prices are those of fert/fert_wege.js and of the catalogue', () => {
  const P = plan(20, Object.assign({ holz: 'raeucher', gravur: 'x' }, MITTEL));
  for (const t of [...A.TIPPS, ...A.IDEEN, ...A.NEU]) {
    const s = alles(P).find(q => q.id === t.id);
    if (s && t.eur) assert.deepEqual(s.eur, t.eur, t.id);
  }
  for (const id of ['gross', 'tauch', 'format', 'laser']) assert.ok(alles(P).find(s => s.id === id).eur[1] > 100, id);
  // … also when this board does not need it
  assert.deepEqual(plan(20).nicht.find(s => s.id === 'gross').eur, alles(P).find(s => s.id === 'gross').eur);
});

test('second-hand is never dearer than new, and the size a card names is one the planner has', () => {
  const da = new Map([FERTIGUNG, WSMASCH].flatMap(X => X.typen(H => H)).map(t => [t.id, t]));
  for (const s of alles(plan(20, Object.assign({ holz: 'raeucher', gravur: 'x' }, MITTEL)))) {
    if (s.gebraucht) assert.ok(s.gebraucht[0] <= s.eur[0] || !s.eur[0], s.id);
    if (s.gebraucht) assert.ok(s.gebraucht[1] <= s.eur[1], s.id);
    if (s.typ) assert.ok(da.has(s.typ), `${s.id}: ${s.typ}`);
    if (!s.wahl) continue;
    const [, name, wert] = s.wahl.match(/^(.+) „(.+)“$/),
      w = da.get(s.typ).wahl.find(q => q.name === name);
    assert.ok(w && w.opt.some(o => o.name === wert), `${s.id}: ${s.wahl}`);
  }
});

test('a board without a groove needs no frame for it, a smoked one a larger box', () => {
  const ohne = plan(20, Object.assign({ rille: false, unten: 'fase' }, MITTEL));
  assert.match(ohne.nicht.find(s => s.id === 'rahmen').warum, /Saftrille/);
  assert.match(ohne.nicht.find(s => s.id === 'schraeg').warum, /Schweizer Kante/);
  assert.match(plan(20).nicht.find(s => s.id === 'gross').warum, /geräuchert/);
  assert.ok(plan(20, Object.assign({ holz: 'raeucher' }, MITTEL)).L.some(s => s.id === 'gross'));
});

test('„Haben wir jetzt“ also for what fert/fert_wege.js does not know', () => {
  const w0 = Object.assign({}, A.STUFEN[0].wege),
    P = plan(20, MITTEL, ['staub', 'tauch', 'serie']);
  assert.ok(A.STUFEN[0].wege.oelen === 'tauch' && A.STUFEN[1].wege.oelen === 'tauch' && A.STUFEN[0].wege['planen-o'] === 'serie'); // prettier-ignore
  assert.ok(!alles(P).some(s => ['staub', 'tauch', 'serie'].includes(s.id)));
  assert.ok(P.start > P.kurve[0].summe, 'they began dearer');
  FKAUF.stand([]);
  assert.deepEqual(A.STUFEN[0].wege, w0);
  // who has a press of steel is not told to build a frame of timber
  assert.ok(!plan(20, MITTEL, ['rahmenpresse']).L.some(s => s.id === 'presse'));
  // the router is there: what it does is not proposed any more
  const F = plan(20, MITTEL, ['fraese']);
  assert.ok(!F.L.some(s => ['rahmen', 'schraeg', 'serie', 'grob', 'block', 'fraesplatz', 'bruecke'].includes(s.id)));
  for (const id of ['tisch', 'fraesplatz', 'bruecke']) assert.match(F.nicht.find(s => s.id === id).warum, /Portalfräse/, id); // prettier-ignore
});

test('V50: the routing place pays by itself, its bridge only where a coarse belt will not plane the boards', () => {
  for (const [name, B] of Object.entries(ALLE)) {
    const P = plan(60, B),
      p = P.L.find(s => s.id === 'fraesplatz'),
      br = P.nicht.find(s => s.id === 'bruecke');
    assert.ok(p && p.minuten > 4 && p.jeBrett > 1.8 && p.ab < 200, `${name}: ${p && p.ab}`);
    // the belt is tried first, it costs next to nothing
    assert.ok(P.L.find(s => s.id === 'grob').nr < p.nr, name);
    assert.ok(br && br.minuten < 0 && /40er Band/.test(br.warum), name);
    // … and if the belt does not do it, the bridge spares about ten minutes a board
    const w = Object.assign({}, A.ANFANG, { rille: 'platz', kante: 'platz' }),
      m = q => A.rechne({ B, wege: Object.assign({}, w, q) }).m,
      spart = m({}) - m({ 'planen-o': 'bruecke', 'planen-u': 'bruecke' });
    assert.ok(spart > 8.5 && spart < 12.5, `${name}: ${spart}`);
  }
  // his own thought (120 and 150 on the drums, 240 once after the water) is an idea beside the others: it costs two belts
  const g = plan(20).ideen.find(s => s.id === 'glatt');
  assert.ok(g && g.minuten > 2.5 && g.eur[1] <= 50, JSON.stringify(g && g.minuten));
  // who has the place is not told to buy a frame for the groove, who has the bridge no coarse belt
  const hat = (id, L) => L.map(s => s.id).includes(id);
  assert.ok(!hat('rahmen', alles(plan(20, MITTEL, ['fraesplatz']))));
  assert.ok(!hat('grob', alles(plan(20, MITTEL, ['fraesplatz', 'bruecke']))));
});

test('every purchase has a card that says what it is about, how it goes together, how it is used, what to look out for', () => {
  const ids = [...FKAUF.DINGE.map(d => d.id), 'sonne'];
  assert.deepEqual(new Set(FANLEIT.IDS), new Set(ids));
  const J = A.rechne({ B: MITTEL });
  for (const id of ids) {
    const k = FANLEIT.karte(id, J),
      texte = [k.worum, ...k.aufbau, ...k.benutzen, ...k.achten];
    const saetze = k.worum.split(/[.!?](?:\s|$)/).filter(Boolean).length;
    assert.ok(saetze >= 2 && saetze <= 3, `${id}: ${saetze}`);
    for (const f of ['aufbau', 'benutzen']) assert.ok(k[f].length >= 3 && k[f].length <= 6, `${id} ${f}`);
    assert.ok(k.achten.length >= 2, id);
    for (const t of texte) {
      assert.ok(!/[{}]|undefined|NaN/.test(t), `${id}: ${t}`);
      assert.ok(!/[–—]/.test(t), `${id}: no dashes: ${t}`);
      assert.match(t, /[.?]$/, `${id}: ${t}`);
    }
    if (k.bauen) {
      assert.ok(nah(k.bauen.eur, k.bauen.teile.reduce((n, t) => n + t[1], 0)) && k.bauen.std > 0, id); // prettier-ignore
      // (what one makes oneself costs about what the plan reckons with)
      const e = plan(20, Object.assign({ holz: 'raeucher' }, MITTEL)),
        s = alles(e).find(q => q.id === id);
      if (s && s.bau) assert.ok(k.bauen.eur >= s.eur[0] * 0.95 && k.bauen.eur <= s.eur[1] * 1.05, `${id}: ${k.bauen.eur} ${s.eur}`); // prettier-ignore
    }
  }
});

test('the dangers are named where they are', () => {
  const J = A.rechne({ B: MITTEL }),
    acht = id => FANLEIT.karte(id, J).achten.join(' ');
  assert.match(acht('serie'), /Dickenhobel/);
  assert.match(acht('serie'), /Eiche und Buche/);
  for (const id of ['schraeg', 'format']) assert.match(acht(id), /Rückschlag.*Spaltkeil/);
  for (const id of ['gross', 'schrank']) assert.match(acht(id), /nur im Freien, mit Maske und Filter K.*Handschuhe/);
  for (const id of ['spitzen', 'tauch', 'regal']) assert.match(acht(id), /Öllappen können sich selbst entzünden/);
  assert.match(acht('laser'), /Haube.*Aufsicht.*Abluft/s);
  assert.match(acht('sonne'), /null Grad nicht laden/);
});
