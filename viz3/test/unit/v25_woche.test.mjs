// v25-praxis: the sheet „Dieses Wochenende“ (gg/gg_wochenende_rein.js) – two real days laid out: light, weather, quiet Sundays, waiting concrete. Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import '../../src/gbau/gb_innen.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { GBHEFT } from '../../src/gbau/gb_heft.js';
import { GGWOREIN as R } from '../../src/gg/gg_wochenende_rein.js';
import { GGWOBLATT } from '../../src/gg/gg_wochenende_blatt.js';

const FALL = new Map();
function vorhaben(typ, ab = 0) {
  if (!FALL.has(typ)) {
    const B = GBBAU.build(typ, {}),
      W = GBWERK.planVon(B),
      P = GBHEFT.positionen(W);
    FALL.set(typ, { W, B, E: GBHEFT.einkauf(B, W, P, GBHEFT.saege(P)), name: B.facts.name });
  }
  return { ...FALL.get(typ), ab };
}
// hours as the forecast gives them; per day { nacht, vm, nm }, a half day { T, P (mm in all), G, H, C }
function stunden(iso, L) {
  const H = new Map(),
    n0 = R.zahl(iso);
  L.forEach((d, k) => {
    const u0 = (n0 + k) * 24 - (R.sommerzeit(n0 + k) ? 2 : 1);
    for (let h = 0; h < 24; h++) {
      const q = h < 8 || h > 18 ? { T: d.nacht } : h < 13 ? d.vm : d.nm;
      H.set(u0 + h, { T: q.T, P: h > 8 && h <= 18 ? (q.P || 0) / 5 : 0, G: q.G || 15, SN: 0, WC: 3, H: q.H || 70, C: q.C ?? 60 });
    }
  });
  return H;
}
const blatt = (vor, tag, x = {}) => {
  const we = R.wochenenden(tag, 2)[0];
  return R.blatt({ we, H: x.wetter ? stunden(we.id, x.wetter) : null, n: x.n || 2, eigen: x.eigen !== false, vor, heute: R.zahl(tag), kalender: null });
};
const schritte = (D, k) => (k == null ? D.P.tage : [D.P.tage[k]]).flatMap(t => t.zeilen.filter(z => z.art === 'schritt'));
const SCHOEN = { nacht: 9, vm: { T: 15 }, nm: { T: 20 } };

test('the calendar: weekends grow by the holidays of Thuringia, the last day with open shops', () => {
  const tage = (iso, k = 0) => R.wochenenden(iso, k + 1)[k].tage.map(t => t.kurz + t.d);
  assert.deepEqual(tage('2026-12-23'), ['Fr25', 'Sa26', 'So27']);
  assert.deepEqual(tage('2027-03-24'), ['Fr26', 'Sa27', 'So28', 'Mo29'], 'Easter');
  assert.deepEqual(tage('2027-05-12'), ['Sa15', 'So16', 'Mo17'], 'Whitsun');
  assert.deepEqual(tage('2027-06-09'), ['Sa12', 'So13']);
  assert.deepEqual(tage('2027-06-13'), ['Sa12', 'So13'], 'on a Sunday one is in the middle of it');
  assert.equal(R.feiertag(R.zahl('2027-05-06')), 'Himmelfahrt');
  assert.equal(R.feiertag(R.zahl('2027-09-20')), 'Weltkindertag');
  const w = R.wochenenden('2026-12-23', 2);
  assert.match(w[0].einkauf.text, /Donnerstag, 24\. Dezember, 14 Uhr/);
  assert.match(w[1].einkauf.text, /Donnerstag, 31\. Dezember, 14 Uhr/, 'New Year is a Friday');
  assert.match(R.wochenenden('2027-06-09', 1)[0].einkauf.text, /^Freitag, 11\. Juni$/);
});

test('the light: sunrise and sunset by the clock on the wall', () => {
  const nah = (iso, auf, unter) => {
    const l = R.tagVon(R.zahl(iso)).licht;
    assert.ok(Math.abs(l.auf - auf) < 0.15 && Math.abs(l.unter - unter) < 0.15, `${iso}: ${R.uhr(l.auf)} – ${R.uhr(l.unter)}`);
  };
  nah('2027-06-21', 5.05, 21.55);
  nah('2026-12-21', 8.25, 16.25);
  assert.ok(R.sommerzeit(R.zahl('2027-03-28')) && !R.sommerzeit(R.zahl('2027-03-27')));
  assert.ok(R.sommerzeit(R.zahl('2027-10-30')) && !R.sommerzeit(R.zahl('2027-10-31')));
});

test('the forecast: the hours of the day by local time, half a forecast is none', () => {
  const t = R.tagVon(R.zahl('2027-06-12')),
    w = R.wetter(stunden('2027-06-12', [{ nacht: 7, vm: { T: 14, P: 5 }, nm: { T: 21 } }]), t);
  assert.equal(w.nacht, 7);
  assert.ok(Math.abs(w.regen - 5) < 1.01 && w.nm.regen < 1.01, `${w.vm.regen} and ${w.nm.regen} mm`);
  assert.match(R.wetterText(w), /^vormittags Regen, nachmittags (wolkig|Schauer), 14 bis 21 °C$/);
  assert.equal(R.wetter(stunden('2027-06-10', [SCHOEN]), t), null);
  assert.ok(R.ueblich(t).ueblich && R.ueblich(t).tmax > 17);
});

test('what the weather forbids: concrete in frost, paint in the cold, the roof in the rain, tomatoes before mid-May', () => {
  const S = vorhaben('schuppen').W,
    H = vorhaben('hochbeet').W,
    tag = (iso, d) => {
      const t = R.tagVon(R.zahl(iso));
      return { ...t, wetter: R.wetter(stunden(iso, [d, d]), t) };
    },
    grund = (W, re, t, h = 14) => R.hindert(R.braucht(W, W.schritte.find(s => re.test(s.titel))), t, h),
    schoen = tag('2027-05-22', SCHOEN);
  for (const s of S.schritte) assert.equal(R.hindert(R.braucht(S, s), schoen, 14), '', s.titel);
  assert.match(grund(S, /vorstreich/i, tag('2027-03-13', { nacht: -2, vm: { T: 3 }, nm: { T: 6 } })), /Zu kalt für Farbe/);
  assert.match(grund(S, /Dachpappe|Vordeckbahn/, tag('2027-05-22', { nacht: 8, vm: { T: 12, P: 4 }, nm: { T: 13, P: 4 } })), /trockenes Wetter/);
  assert.equal(grund(S, /vorstreich/i, tag('2027-05-22', { nacht: 8, vm: { T: 12, P: 8 }, nm: { T: 13, P: 8 } })), '', 'under the roof of the workshop');
  const P = vorhaben('pergola').W;
  assert.match(grund(P, /^Beton/, tag('2027-11-13', { nacht: -4, vm: { T: 6 }, nm: { T: 8 } })), /Beton/, 'a frosty night is enough');
  assert.match(grund(H, /pflanz/i, tag('2027-04-24', SCHOEN)), /15\. Mai/);
  assert.equal(grund(H, /pflanz/i, schoen), '');
});

test('two people, one weekend in May: raised bed and bench are done, row after row, in the light, with a break at noon', () => {
  const D = blatt([vorhaben('hochbeet'), vorhaben('gartenbank')], '2027-05-19', { wetter: [SCHOEN, SCHOEN, SCHOEN] });
  assert.ok(D.P.vor.every(v => v.fertig), D.saetze.join(' '));
  for (const t of D.P.tage) {
    let h = 0;
    for (const z of t.zeilen) {
      assert.ok(z.von >= h - 1e-6 && z.bis >= z.von, `${t.tag.kurz} ${R.uhr(z.von)}`);
      assert.ok(z.von >= 8 && z.bis <= t.tag.licht.unter, 'by daylight, not before eight');
      if (z.art === 'schritt') assert.ok(z.von < 12.49 || z.von >= 13 - 1e-6, 'nobody begins during lunch');
      h = z.bis;
    }
  }
  for (const [p, v] of D.P.vor.entries()) {
    const nr = schritte(D).filter(z => z.p === p && !z.weiter).map(z => z.nr);
    assert.deepEqual(nr, v.W.schritte.map(s => s.nr), v.name + ': every step once, in its order');
  }
});

test('Sundays and holidays are quiet: no saw, no hammer; what the quiet day needs is cut the day before', () => {
  let mit = 0;
  for (let ab = 4; ab < 18; ab++) {
    const D = blatt([vorhaben('schuppen', ab)], '2027-04-14', { n: 3, wetter: [SCHOEN, SCHOEN] }),
      saegt = schritte(D, 1).filter(z => R.braucht(D.P.vor[0].W, z.s).saegen > 0.06 && !z.weiter),
      vor = D.P.tage[0].zeilen.find(z => z.art === 'vor');
    if (!saegt.length) continue;
    mit++;
    assert.ok(vor && vor.min >= 10, 'sawn ahead on Saturday');
    for (const z of saegt) assert.ok(vor.fuer.includes(z.s) && !z.leise, z.titel);
  }
  assert.ok(mit > 0, 'a Sunday that needs the saw');
  // the first of May: a Saturday without a saw, and nobody to cut the day before
  const M = blatt([vorhaben('hochbeet')], '2027-04-28', { wetter: [SCHOEN, SCHOEN] });
  assert.equal(M.tage[0].feiertag, 'Tag der Arbeit');
  assert.ok(schritte(M).some(z => z.leise), 'then the hand saw');
});

test('concrete rests: the pergola waits two days, the bench has its turn meanwhile', () => {
  const D = blatt([vorhaben('pergola'), vorhaben('gartenbank')], '2027-06-09', { n: 3, wetter: [SCHOEN, SCHOEN] }),
    W = D.P.vor[0].W,
    beton = schritte(D).find(z => z.p === 0 && z.s.warten >= 24);
  assert.ok(beton, 'the concrete is poured');
  const n = D.P.tage.findIndex(t => t.zeilen.includes(beton));
  for (const [k, t] of D.P.tage.entries())
    for (const z of t.zeilen)
      if (z.art === 'schritt' && z.p === 0 && z.i > beton.i) assert.ok((k - n) * 24 + z.von >= beton.bis + beton.s.warten - 0.01, `${W.schritte[z.i].titel} on fresh concrete`);
  assert.ok(D.P.vor[1].nrn.length > 0, 'the bench');
});

test('rain on Saturday: nobody on the roof, the boards are painted ahead under cover – and only once', () => {
  const D = blatt([vorhaben('schuppen', 20)], '2027-04-21', {
      n: 3,
      wetter: [
        { nacht: 6, vm: { T: 9, P: 6 }, nm: { T: 10, P: 4 } },
        { nacht: 5, vm: { T: 11, C: 20 }, nm: { T: 15, C: 20 } },
      ],
    }),
    sa = schritte(D, 0),
    v = sa.find(z => z.vorab);
  assert.ok(v && /vorstreich/i.test(v.titel), 'painted ahead');
  for (const z of sa) assert.ok(!R.braucht(D.P.vor[0].W, z.s).dach, z.titel);
  assert.equal(schritte(D).filter(z => z.i === v.i && !z.weiter).length, 1);
  for (const z of D.P.tage[0].zeilen) for (const q of z.tun || []) assert.ok(!q.text.includes(v.titel), 'not proposed once more');
  assert.ok(D.P.gruende.some(g => /Dach/.test(g.text)));
  assert.ok(schritte(D, 1).some(z => R.braucht(D.P.vor[0].W, z.s).dach), 'on the dry Sunday one is up there');
});

test('shopping: only what these days need, own timber apart, the sum is the sum', () => {
  const v = vorhaben('schuppen'),
    D = blatt([v], '2027-04-14', { n: 2 }),
    K = blatt([v], '2027-04-14', { n: 2, eigen: false }),
    alles = v.E.gruppen.filter(g => g.id !== 'da').flatMap(g => g.zeilen);
  assert.ok(D.einkauf.kaufen.length > 0 && D.einkauf.kaufen.length < alles.length);
  assert.ok(!D.einkauf.kaufen.some(z => /rinne|farbe|lasur|türb|fassad/i.test(z.was)), 'no gutter and no paint on the first weekend');
  assert.ok(D.einkauf.holz.length > 0 && K.einkauf.holz.length === 0 && K.einkauf.eur > D.einkauf.eur + 20);
  // the wood of these days, not that of the whole shed: no roof boards before there is a roof
  assert.ok(!K.einkauf.kaufen.some(z => /Dachschalung|Deckel/.test(z.was)), K.einkauf.kaufen.map(z => z.was).join(', '));
  for (const e of [D.einkauf, K.einkauf]) assert.ok(Math.abs(e.kaufen.reduce((s, z) => s + (z.eur || 0), 0) - e.eur) < 0.01);
  // the same thing for two buildings is one line
  const Z = blatt([vorhaben('hochbeet'), vorhaben('gartenbank')], '2027-05-19'),
    was = Z.einkauf.kaufen.map(z => z.was);
  assert.equal(new Set(was).size, was.length);
});

test('shopping: the boards of a table come along, even those that are paid with a set', () => {
  const alles = (typ, eigen) => {
    const v = vorhaben(typ);
    return R.einkauf([{ E: v.E, nrn: v.W.schritte.map(s => s.nr), anfang: true }], { eigen });
  };
  for (const [typ, n] of [
    ['sitzplatz', 3],
    ['insektenhotel', 4],
  ]) {
    const holz = z => /^(Balken|Bretter|Bohlen) \d/.test(z.was);
    assert.equal(alles(typ, false).kaufen.filter(holz).length, n, typ + ', bought');
    assert.equal(alles(typ, true).holz.filter(holz).length, n, typ + ', from one’s own saw');
    assert.ok(!alles(typ, true).kaufen.some(holz), typ);
  }
  // nobody can buy a foundation: its cement and gravel stand on the line, and are carried
  const D = alles('holzdeck', true),
    f = D.kaufen.map(R.kaufZeile).filter(t => /fundament/i.test(t));
  assert.equal(f.length, 1);
  assert.match(f[0], /\(aus .*Sack Zement.*Kies/);
  assert.ok(D.fracht.kg > 1500, D.fracht.text);
});

test('shopping: where the first step cuts everything, all the wood lies ready on that day – and is not bought again a week later', () => {
  for (const typ of ['gartenbank', 'hochbeet']) {
    const v = vorhaben(typ),
      nr = v.W.schritte.map(s => s.nr),
      alles = v.E.gruppen.find(g => g.id === 'holz').zeilen.map(z => z.was),
      sa = R.einkauf([{ E: v.E, W: v.W, nrn: [nr[0]], erster: nr[0], anfang: true }], { eigen: true }),
      dann = R.einkauf([{ E: v.E, W: v.W, nrn: nr.slice(1), erster: nr[1] }], { eigen: false });
    for (const w of alles) assert.ok(sa.holz.some(z => z.was === w), `${typ}: ${w} for the cutting`);
    for (const w of alles) assert.ok(!dann.kaufen.some(z => z.was === w) && dann.nochDa.includes(w), `${typ}: ${w} is there already`);
  }
  // a shed is sorted, not cut, on its first day: no roof boards yet
  const s = vorhaben('schuppen'),
    e = R.einkauf([{ E: s.E, W: s.W, nrn: [1], erster: 1, anfang: true }], { eigen: true });
  assert.ok(!e.holz.some(z => /Dachschalung/.test(z.was)));
});

test('gravel by the ton: ordered two working days ahead, or fetched when it is too late', () => {
  const D = blatt([vorhaben('schuppen')], '2027-04-12', { n: 4 }),
    S = blatt([vorhaben('schuppen')], '2027-04-16', { n: 4 }),
    z = q => q.klaeren.find(t => /liefer/i.test(t)) || '';
  if (!D.einkauf.fracht.liefern) return;
  assert.match(z(D), /bis Mittwoch bestellen, für Freitag liefern lassen/);
  assert.match(S.klaeren.join(' '), /zu spät/);
  assert.match(S.einkauf.fracht.text, /Fahrten mit dem Autoanhänger/);
  assert.ok(!/liefern lassen/.test(S.einkauf.fracht.text + S.klaeren.join(' ')), 'one says the same twice');
});

test('the diary decides where one goes on; things without a work plan get a few honest steps', () => {
  const W = vorhaben('schuppen').W;
  assert.equal(R.abNach(W, 0), 0);
  let vor = -1;
  for (const h of [2, 10, 30, 60, 100]) {
    const i = R.abNach(W, h);
    assert.ok(i > vor, `${h} hours: step ${i}`);
    vor = i;
  }
  assert.equal(R.abNach(W, 1000), W.schritte.length);
  for (const typ of ['hecke-frei', 'lattenzaun', 'stauden', 'weg-frei', 'teich-frei', 'mauer-frei', 'ufer-bank', 'gartentor', 'wiese-frei', 'etwas']) {
    const O = R.ohnePlan(typ, 'Ding', 12);
    assert.ok(Math.abs(O.schritte.reduce((s, q) => s + q.minuten, 0) - 720) < 1, typ);
    const D = blatt([{ W: O, B: null, E: null, ab: 0, name: 'Ding' }], '2027-10-13');
    assert.ok(D.P.vor[0].nrn.length > 0, typ);
    assert.ok(typ === 'etwas' || D.werkzeug.n >= 4, typ + ': something to work with');
  }
  // a hedge in June: said, not hidden
  const D = blatt([{ W: R.ohnePlan('hecke', 'Hecke', 8), ab: 0, name: 'Hecke' }], '2027-06-09');
  assert.ok(D.eilig.some(t => /Oktober bis März/.test(t)));
});

test('the garden goes on: tasks of the month, warnings from the forecast, no hedge cutting in the nesting season', () => {
  const G = (tag, wetter) => blatt([], tag, { wetter });
  assert.equal(G('2027-05-19').P, null);
  for (let m = 1; m <= 12; m++) {
    const D = G(`2027-${String(m).padStart(2, '0')}-10`);
    assert.ok(D.garten.length > 0, 'month ' + m);
    if (m >= 3 && m <= 9) for (const q of D.garten) assert.ok(!/Hecke.*(kräftig|roden|auf den Stock)/i.test(q.text), `${m}: ${q.text}`);
  }
  // a mower on a Sunday: no
  for (const m of ['05-05', '07-07', '09-08']) {
    const D = blatt([{ ...vorhaben('hochbeet'), ab: 5 }], `2027-${m}`, { wetter: [SCHOEN, SCHOEN] });
    for (const t of D.P.tage) if (t.tag.ruhe) for (const z of t.zeilen) for (const q of z.garten || []) assert.ok(!/mähen/i.test(q.text), q.text);
  }
  assert.ok(G('2027-02-10').garten.some(q => /28\. Februar/.test(q.text)));
  assert.ok(G('2027-04-21', [{ nacht: -1, vm: { T: 6 }, nm: { T: 12 } }, { nacht: 0, vm: { T: 6 }, nm: { T: 12 } }]).eilig.some(t => /Vlies/.test(t)));
  assert.ok(G('2027-10-20', [{ nacht: -4, vm: { T: 2 }, nm: { T: 6 } }, { nacht: -5, vm: { T: 2 }, nm: { T: 6 } }]).eilig.some(t => /leeren/.test(t)));
});

test('in words: every weekend of a year reads clean', () => {
  const V = [
    [vorhaben('schuppen', 4), vorhaben('hochbeet')],
    [vorhaben('laube', 12)],
    [vorhaben('pergola'), vorhaben('gartenbank')],
  ];
  for (const [i, we] of R.wochenenden('2026-12-23', 52).entries()) {
    const D = R.blatt({ we, H: null, n: 1 + (i % 5), eigen: i % 2 > 0, vor: V[i % 3], heute: R.zahl('2026-12-23') }),
      t = R.text(D);
    assert.ok(!/undefined|NaN|\[object|null/.test(t), `${we.id}: ${(t.match(/.*(undefined|NaN|\[object|null).*/) || [])[0]}`);
    assert.ok(D.saetze[0].length > 10 && D.saetze[0].length < 160, D.saetze[0]);
    assert.ok(D.P.tage.every(q => q.zeilen.length < 26), we.id);
  }
});

test('built at weekends only: each weekend goes on where the last one ended, paint waits for the spring, and one knows when it stands', () => {
  const v = vorhaben('schuppen'),
    K = R.kette({ vor: [v], n: 2 }, R.wochenenden('2026-12-23', 54)),
    F = R.fertigAm(K);
  for (let i = 1; i < K.length; i++) assert.equal(K[i].vor[0].ab, K[i - 1].P.vor[0].bis, K[i].we.id);
  const alle = K.flatMap(k => k.P.vor[0].nrn);
  assert.equal(new Set(alle).size, v.W.schritte.length, 'every step has its weekend');
  assert.ok(F && F.we.tage[0].y === 2027 && F.we.tage[0].m >= 3 && F.we.tage[0].m <= 5, F && F.we.text);
  assert.ok(F.ruht > 3 && /Farbe/.test(F.grund), `${F.ruht}: ${F.grund}`);
  const M = R.fertigAm(R.kette({ vor: [v], n: 3 }, R.wochenenden('2027-05-05', 54)));
  assert.ok(M.n < F.n - F.ruht + 1 && !M.ruht, `${M.n} weekends with three in May`);
  assert.equal(R.fertigAm(R.kette({ vor: [vorhaben('laube')], n: 1 }, R.wochenenden('2027-05-05', 2))), null);
  // half a step is not done twice
  const t0 = K.flatMap(k => k.P.tage.flatMap(t => t.zeilen.filter(z => z.art === 'schritt'))),
    lang = new Map();
  for (const z of t0) lang.set(z.nr, (lang.get(z.nr) || 0) + (z.bis - z.von));
  for (const z of t0) if (!z.weiter) assert.ok(lang.get(z.nr) * 60 < z.min + 90, `step ${z.nr}: ${lang.get(z.nr).toFixed(1)} h for ${z.min.toFixed(0)} min`);
});

test('what was bought for an earlier step is looked for, not bought again', () => {
  const D = blatt([vorhaben('schuppen', 9)], '2027-04-14', { n: 3, eigen: false }),
    A = blatt([vorhaben('schuppen')], '2027-04-14', { n: 3, eigen: false });
  assert.ok(D.einkauf.nochDa.length > 0, 'something is left over');
  for (const w of D.einkauf.nochDa) assert.ok(!D.einkauf.kaufen.some(z => z.was === w), w);
  assert.ok(A.einkauf.nochDa.length === 0);
});

test('the page: the days left, the lists right, clean HTML, nothing of the outside', () => {
  const D = blatt([vorhaben('schuppen'), vorhaben('hochbeet')], '2027-04-14', { n: 4 }),
    h = GGWOBLATT.seite(D, { namen: ['Schuppen <b>'], stand: 'Vorhersage: keine.', fertig: '' });
  assert.ok(!/undefined|NaN|\[object|http|<script|url\(/.test(h), (h.match(/.{30}(undefined|NaN|\[object|http|<script).{30}/) || [])[0]);
  assert.ok(h.includes('Schuppen &lt;b&gt;'), 'names are text');
  for (const w of ['Samstag', 'Sonntag', 'Vorher klären', 'Einkaufen bis', 'Eigenes Holz bereitlegen', 'Einpacken', 'Im Garten']) assert.ok(h.includes(w), w);
  for (const t of ['section', 'ul', 'ol', 'li', 'div', 'p', 'span', 'main']) assert.equal(h.split(`<${t}`).length - 1 - (t === 'p' ? 0 : 0), h.split(`</${t}>`).length - 1, t);
  // without a building: the garden alone
  const G = GGWOBLATT.seite(blatt([], '2027-04-14'), {});
  assert.ok(G.includes('Zwei Tage für den Garten') && !/undefined/.test(G));
});

test('rain before the walls stand: the frames are put together lying in the workshop, and only raised later', () => {
  const regen = { nacht: 5, vm: { T: 9, P: 9 }, nm: { T: 9, P: 9 } },
    D = blatt([vorhaben('schuppen', 2)], '2027-04-14', { n: 3, wetter: [regen, SCHOEN] }),
    sa = schritte(D, 0);
  assert.ok(sa.length >= 2 && sa.every(z => z.vorab && /liegend/.test(z.titel)), sa.map(z => z.titel).join(' | '));
  const v = D.P.vor[0];
  assert.ok(schritte(D, 1).every(z => !sa.some(q => q.i === z.i && !q.offen)), 'no frame twice');
  // the next weekend knows of them
  const K = R.kette({ vor: [{ ...vorhaben('schuppen', 2) }], n: 3, H: stunden('2027-04-17', [regen, SCHOEN]) }, R.wochenenden('2027-04-14', 8)),
    alle = K.flatMap(k => k.P.tage.flatMap(t => t.zeilen.filter(z => z.art === 'schritt' && !z.offen).map(z => z.i)));
  assert.equal(new Set(alle).size, alle.length, 'every step is finished once');
  assert.ok(v.vorab.length > 0 && K[1].vor[0].vorab.length > 0);
});

test('on Saturday morning: nothing begins on the roof or with concrete before the weather allows it, whatever the weekend', () => {
  // twelve random forecasts, three crews: no step ever stands on an hour that forbids it
  let z0 = 7;
  const zufall = () => ((z0 = (z0 * 1103515245 + 12345) & 0x7fffffff) >> 8) / (0x7fffffff >> 8);
  for (let k = 0; k < 24; k++) {
    const iso = `2027-${String(1 + Math.floor(zufall() * 12)).padStart(2, '0')}-${String(1 + Math.floor(zufall() * 27)).padStart(2, '0')}`,
      halb = b => ({ T: b + zufall() * 10, P: zufall() < 0.4 ? zufall() * 12 : 0, G: 10 + zufall() * 60, C: zufall() * 100 }),
      tag = () => {
        const b = -6 + zufall() * 24;
        return { nacht: b - 3, vm: halb(b), nm: halb(b + 2) };
      },
      V = [vorhaben(['schuppen', 'pergola', 'laube', 'hochbeet'][k % 4], Math.floor(zufall() * 12)), vorhaben('gartenbank')],
      D = blatt(V, iso, { n: 1 + (k % 5), wetter: [tag(), tag(), tag(), tag(), tag()] });
    for (const t of D.P.tage)
      for (const z of t.zeilen)
        if (z.art === 'schritt') {
          const g = R.hindert(R.braucht(D.P.vor[z.p].W, z.s), t.tag, z.von);
          assert.equal(g, '', `${iso} ${t.tag.kurz} ${R.uhr(z.von)} ${z.titel}: ${g}`);
        }
    assert.ok(!/undefined|NaN/.test(R.text(D)), iso);
  }
});

test('the message for the helpers: when, what, the weather, what to bring – no prices, nobody\'s list', () => {
  const D = blatt([vorhaben('schuppen'), vorhaben('gartenbank')], '2027-05-19', { n: 3, wetter: [SCHOEN, SCHOEN, SCHOEN] }),
    t = R.helfer(D);
  assert.match(t, /^Am Wochenende Sa 22\. bis So 23\. Mai bauen wir: „Geräteschuppen“/);
  assert.match(t, /Samstag, 22\. Mai, 8:00 bis etwa \d+:\d\d Uhr: /);
  assert.match(t, /Bitte mitbringen: feste Schuhe und Handschuhe, wer hat: /);
  assert.ok(!/€|undefined|NaN/.test(t) && t.length < 900, t);
  const frost = { nacht: -8, vm: { T: -5 }, nm: { T: -2 } };
  assert.match(R.helfer(blatt([vorhaben('schuppen', 25)], '2027-01-13', { wetter: [frost, frost] })), /bauen wir nicht/);
});

test('the steps in words: runs, single ones, those pulled ahead', () => {
  const f = R.reihe;
  assert.deepEqual([f([3]), f([3, 4]), f([1, 2, 3]), f([1, 2, 3, 4, 9, 11, 13, 15]), f([1, 2, 5, 6, 7])], ['3', '3 und 4', '1 bis 3', '1 bis 4, 9, 11, 13 und 15', '1, 2 und 5 bis 7']);
  const D = blatt([vorhaben('schuppen')], '2027-04-21', { n: 3, wetter: [{ nacht: 5, vm: { T: 9, P: 9 }, nm: { T: 9, P: 9 } }, SCHOEN] });
  assert.match(D.saetze[0], /^Vier Wände liegen fertig unter Dach\. Schritt 1 bis \d+, 9, .* und 15 von 39 sind getan\.$/, D.saetze[0]);
  // one line across the break at noon
  for (const t of D.P.tage) t.zeilen.forEach((z, i) => i && z.art === 'schritt' && assert.ok(z.i !== t.zeilen[i - 1].i || z.p !== t.zeilen[i - 1].p, z.titel));
});

test('before one begins: the building office, the lines in the ground, the helpers\' insurance – once, not every weekend', () => {
  const k = (typ, ab, n) => blatt([vorhaben(typ, ab)], '2027-04-12', { n }).klaeren.join(' | ');
  assert.match(k('schuppen', 0, 3), /Bauamt.*Kabel oder Rohr.*Helfer versichern/);
  assert.ok(!/Helfer/.test(k('schuppen', 0, 1)), 'alone: nobody to insure');
  assert.ok(!/Helfer|Bauamt/.test(k('schuppen', 12, 3)), 'later: it is done');
  assert.ok(!/Helfer|Bauamt/.test(k('hochbeet', 0, 3)), 'a raised bed is a favour');
});

test('on the days themselves: Saturday the shops are still open, what is done is done, on Sunday one goes on from there', () => {
  const we = R.wochenenden('2027-04-21', 1)[0],
    titel = tag => R.blatt({ we, H: null, n: 2, eigen: true, vor: [vorhaben('schuppen')], heute: R.zahl(tag) }).kaufTitel;
  assert.equal(titel('2027-04-21'), 'Einkaufen bis Freitag, 23. April');
  assert.equal(titel('2027-04-24'), 'Heute noch einkaufen');
  assert.match(titel('2027-04-25'), /Läden sind heute zu/);
  // Saturday is in the diary: the weekend that is left is its Sunday, and when that is done too the next one
  const sa = R.zahl('2027-04-24'),
    W1 = R.wochenenden('2027-04-24', 2, sa),
    W2 = R.wochenenden('2027-04-25', 1, sa + 1);
  assert.deepEqual(W1.map(w => [w.name, w.text]), [['Dieses Wochenende', 'Sonntag, 25. April'], ['Nächstes Wochenende', 'Sa 1. bis So 2. Mai']]);
  assert.equal(W1[0].einkauf.text, 'Samstag, 24. April');
  assert.deepEqual([W2[0].name, W2[0].text], ['Nächstes Wochenende', 'Sa 1. bis So 2. Mai']);
  assert.equal(R.wochenenden('2027-04-21', 54).length, 54);
});

test('cut off after a day: the whole plan is what plane says, Saturday alone is what stood on the sheet for Saturday', () => {
  let z0 = 11;
  const zufall = () => ((z0 = (z0 * 1103515245 + 12345) & 0x7fffffff) >> 8) / (0x7fffffff >> 8);
  for (let k = 0; k < 24; k++) {
    const V = [vorhaben(['schuppen', 'pergola', 'laube', 'hochbeet'][k % 4], Math.floor(zufall() * 14)), vorhaben('gartenbank')],
      nass = { nacht: 5, vm: { T: 9, P: zufall() < 0.5 ? 8 : 0 }, nm: { T: 9, P: zufall() < 0.5 ? 8 : 0 } },
      D = blatt(V, '2027-04-21', { n: 1 + (k % 5), wetter: [nass, SCHOEN] }),
      n = D.P.tage.length,
      ende = R.bisTag(D.P, V, D.P.tage[n - 1].tag.n);
    D.P.vor.forEach((v, p) => {
      const e = ende[p];
      assert.equal(e.bis, v.bis, `${k} ${v.name}`);
      assert.deepEqual(e.nrn, v.nrn);
      assert.ok(Math.abs(e.std - v.std) < 1e-6 && e.fertig === v.fertig, `${e.std} ${v.std}`);
      assert.ok(Math.abs((e.rest || 0) - (v.rest || 0)) < 1e-6, `${k} ${v.name}: rest ${e.rest} ${v.rest}`);
      assert.deepEqual([...e.vorab].sort(), [...v.vorab].sort());
      if (v.bereit) assert.ok(Math.abs(e.bereit - v.bereit) < 1e-6, `${e.bereit} ${v.bereit}`);
    });
    // Saturday, then Sunday from there: nothing twice, nothing lost
    const sa = R.bisTag(D.P, V, D.P.tage[0].tag.n),
      nrSa = new Set(D.P.tage[0].zeilen.filter(z => z.art === 'schritt').map(z => z.p + ':' + z.nr));
    assert.equal(sa.reduce((s, v) => s + v.nrn.length, 0), nrSa.size);
    const so = R.plane({ vor: V.map((v, p) => ({ ...v, ab: sa[p].bis, rest: sa[p].rest, vorab: sa[p].vorab, bereit: sa[p].bereit })), n: 1 + (k % 5), tage: D.tage.slice(1) });
    so.vor.forEach((v, p) => assert.ok(v.bis >= sa[p].bis && Math.abs(v.bis - D.P.vor[p].bis) <= 1, `${k} ${v.name}: ${v.bis} against ${D.P.vor[p].bis}`));
  }
});

test('a garden path: tons of gravel to be ordered and earth that has to go somewhere, said before one digs', () => {
  const f = { p: Array.from({ length: 11 }, (_, i) => [i * 4 - 20, Math.sin(i) * 1.5]), b: 1.3 },
    weg = belag => {
      const B = GBBAU.build('weg-frei', { belag, f });
      return { W: R.ohnePlan('weg-frei', 'Weg', 38, B), B, E: null, ab: 0, name: 'Weg' };
    },
    D = blatt([weg('splitt')], '2027-05-10', { n: 3 }),
    M = blatt([weg('mulch')], '2027-05-10', { n: 3 });
  assert.match(D.klaeren.join(' '), /Aushub: rund (9|10) m³ Erde/);
  assert.match(D.P.tage[0].zeilen[0].titel, /20 cm tief/);
  assert.match(M.P.tage[0].zeilen[0].titel, /Grasnarbe/);
  assert.ok(/rund 3 m³/.test(M.klaeren.join(' ')), M.klaeren.join(' '));
});

test('what to begin with: nobody sows a meadow in January, and a lawn is made last at any time of the year', () => {
  assert.deepEqual(['wiese-frei', 'rasen', 'hecke-frei', 'beet-frei', 'weg-frei', 'schuppen'].map(t => R.jetzt(t, 1)), [false, false, true, false, true, true]); // prettier-ignore
  assert.deepEqual(['wiese-frei', 'hecke-frei', 'beet-frei'].map(t => R.jetzt(t, 5)), [true, false, true]);
  assert.deepEqual(['wiese-frei', 'rasen', 'beet-frei', 'platz'].map(R.amEnde), [true, true, false, false]);
});
