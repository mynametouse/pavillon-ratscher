// natur-strom: the electrical rules (vs/vs_strom_rein.js) and the products (vs/vs_produkte_strom.js) without a browser
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VSELEK as E } from '../../src/vs/vs_strom_rein.js';
import { VSPSTROM as P } from '../../src/vs/vs_produkte_strom.js';

const near = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was}: ${a} (erwartet ${b} ± ${tol})`);
const { m440, m445, m100 } = P.MODUL,
  { s1, s2, s3 } = P.STATION;

test('kalte Module: Leerlaufspannung bei −15 °C aus dem Datenblatt', () => {
  // 38,9 V × (1 + 0,26 % × 40) = 42,9 V
  near(E.strang(m440).vocKalt, 42.9, 0.1, '440 W');
  near(E.strang(m445).vocKalt, 57.6, 0.1, '445 W');
  near(E.strang(m440, 3).vocKalt, 128.8, 0.3, 'drei in Reihe');
});

test('zwei 440er in Reihe zerstören einen 60-V-Eingang, einzeln passen sie', () => {
  const W = E.passt(m440, 2, 1, s1.ein[0]);
  assert.equal(W.lv, 2);
  assert.match(W.saetze[0].text, /86 V bei Frost/);
  assert.ok(E.passt(m440, 1, 1, s1.ein[0]).lv < 2);
});

test('ein 445er am 60-V-Eingang ist knapp – die Zahl auf dem Typenschild verrät es nicht', () => {
  const W = E.passt(m445, 1, 1, s1.ein[0]);
  assert.equal(W.lv, 1);
  assert.match(W.saetze[0].text, /knapp/);
});

test('der große Eingang bis 150 V: drei 440er in Reihe ja, vier nein', () => {
  assert.equal(E.passt(m440, 3, 1, s3.ein[0]).lv, 0);
  assert.equal(E.passt(m440, 4, 1, s3.ein[0]).lv, 2);
  // zwei Reihen bringen 27 A an einen 15-A-Eingang: kein Schaden, aber die Hälfte bleibt liegen
  const W = E.passt(m440, 2, 2, s3.ein[0]);
  assert.equal(W.lv, 1);
  assert.ok(W.pNutz < W.p * 0.6);
});

test('Regler: Kurzschlussstrom ist eine harte Grenze, die Startspannung hängt am Akku', () => {
  const R = { v: P.REGLER.r150.v, a: 35, hart: 35, start: 53, p: 2000 };
  assert.equal(E.passt(m440, 1, 1, R).lv, 2); // 32 V laden keinen 48-V-Akku
  assert.equal(E.passt(m440, 3, 2, R).pNutz, 2000); // 2640 W an 2000 W: im Winter hilft es
  assert.equal(E.passt(m440, 3, 3, R).lv, 2); // 43 A
});

test('verteile: vier Module an der großen Station – drei in Reihe am großen, eines am kleinen Eingang', () => {
  const V = E.verteile(m440, 4, s3.ein);
  assert.equal(V.uebrig, 0);
  assert.deepEqual(
    V.teile.map(t => [t.ein.id, t.n, t.par]),
    [
      ['pv1', 3, 1],
      ['pv2', 1, 1],
    ]
  );
  // an der mittleren: je eines an jedem Eingang, alles darüber findet keinen guten Platz mehr
  assert.equal(E.verteile(m440, 2, s2.ein).uebrig, 0);
});

test('Spannungsfall: 100 W über 20 m bei 12 V braucht zehnmal so viel Kupfer wie bei 48 V', () => {
  const W = E.leitung(20, 100 / 12, 12, 2.5);
  near(W.du, 2.38, 0.02, 'Volt');
  near(W.proz, 19.8, 0.2, 'Prozent');
  assert.equal(E.pruefeLeitung(20, 100 / 12, 12, 2.5).lv, 2);
  assert.equal(E.querschnitt(20, 100 / 12, 12).q, 25);
  assert.equal(E.querschnitt(20, 100 / 48, 48).q, 1.5);
  // 230 V: 2000 W über 30 m
  assert.equal(E.querschnitt(30, 2000 / 230, 230).q, 1.5);
});

test('ein zu dünnes Kabel wird heiß, bevor die Sicherung kommt – sicherung() lässt das nicht zu', () => {
  assert.equal(E.pruefeLeitung(1, 80, 12, 6).lv, 2);
  for (const q of E.Q)
    for (const i of [1, 5, 12, 30, 60, 100]) {
      const f = E.sicherung(i, q);
      if (f) assert.ok(f >= i && f <= E.IZ[q], `${i} A in ${q} mm²: ${f} A`);
      else assert.ok(i > E.IZ[q] * 0.75, `${i} A in ${q} mm²: keine Sicherung`);
    }
});

test('Tischkreissäge: Dauerleistung reicht überall, der Anlauf nur bei der großen', () => {
  const G = { name: 'Tischkreissäge', w: 2000, motor: 'induktion' };
  assert.equal(E.anlauf(G, s1).lv, 2);
  assert.equal(E.anlauf(G, s2).lv, 1); // mit Sanftanlauf
  assert.equal(E.anlauf(G, s3).lv, 0);
  assert.equal(E.anlauf({ name: 'Handkreissäge', w: 1200, motor: 'sanft' }, s1).lv, 0);
});

test('Wind im Tal: ein Rad für 2900 € bringt keine 45 kWh im Jahr, ein Modul für 90 € rund 400', () => {
  const W = E.wind(P.WIND.k12, 2.3);
  assert.ok(W.kwh > 5 && W.kwh < 45, 'kWh im Jahr: ' + W.kwh);
  // oben am Rennsteig (5 m/s) wäre es etwas anderes
  assert.ok(E.wind(P.WIND.k12, 5).kwh > 6 * W.kwh);
});

test('Wasserrad: 15 l/s auf 40 cm sind 24 W, Tag und Nacht', () => {
  near(E.wasserrad(15, 0.4).w, 23.5, 0.2, 'Watt');
  near(E.wasserrad(15, 0.4).kwhTag, 0.565, 0.01, 'kWh am Tag');
});

test('Sauna elektrisch: ein Abend leert zwei große Speicher, dafür reichen vier Kilo Buche', () => {
  const S = E.sauna(6);
  assert.equal(S.kw, 6);
  assert.ok(S.drehstrom);
  near(S.kwh, 10.5, 0.1, 'kWh');
  near(S.holzKg, 4.4, 0.2, 'kg Holz');
});

test('ein Tag mit Akku: Energie geht nicht verloren und entsteht nicht', () => {
  const e = Array.from({ length: 24 }, (_, h) => (h > 8 && h < 16 ? 200 : 0)),
    l = Array.from({ length: 24 }, (_, h) => (h > 17 && h < 23 ? 150 : 0));
  const T = E.tag(e, l, { wh: 2048, nutz: 0.95, laden: [0, 45] }, { wg: 0.9, idle: 10, soc: 0.2, temp: 10 });
  assert.equal(T.fehlt, 0);
  near(T.nutz, 750, 0.01, 'genutzt');
  const rein = 1400 - T.frei,
    raus = 750 / 0.9 + 50,
    dSoc = (T.ende - 0.2) * 2048 * 0.95;
  near(rein * 0.95 - raus, dSoc, 1, 'Bilanz');
  // im Frost lädt LiFePO4 nicht – außer mit Heizung
  assert.ok(E.tag(e, l, { wh: 2048, nutz: 0.95, laden: [0, 45] }, { soc: 0.1, temp: -4 }).kalt);
  assert.ok(!E.tag(e, l, { wh: 1280, laden: [-20, 50], heizt: true }, { soc: 0.1, temp: -4 }).kalt);
});

test('Produkte: jede Zahl mit Quelle, Preis mit Datum, Leistung = Volt × Ampere', () => {
  for (const [g, L] of Object.entries(P.alle))
    for (const [k, q] of Object.entries(L)) {
      assert.ok(q.quelle.length && q.quelle.every(u => /^https:\/\//.test(u)), g + ' ' + k);
      assert.ok(q.preis > 0 && /2026/.test(q.stand), g + ' ' + k);
      assert.ok(Array.isArray(q.ann), g + ' ' + k);
    }
  for (const [k, m] of Object.entries(P.MODUL)) near(m.vmp * m.imp, m.p, m.p * 0.012, k);
});
