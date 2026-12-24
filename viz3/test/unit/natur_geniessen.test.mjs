// natur-geniessen: what „Garten genießen“ offers, in which words, which thing is meant, the lights of a day (gg/gg_geniessen_rein.js) – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGGENREIN as R } from '../../src/gg/gg_geniessen_rein.js';

test('what belongs to planning is never offered, what one uses is', () => {
  for (const [id, l] of [
    ['gg:griff', 'Gartenbank anfassen'],
    ['gg:griff', 'Gartenbank hier absetzen'],
    ['gg:hier', 'Gartenbank hier setzen'],
    ['gg:baum', 'Weide umsetzen'],
    ['gginnen:waehle', 'Regal versetzen · drehen · entfernen'],
    ['gbfrei:auf', 'Im Baukasten ändern'],
    ['ggmasse:band', 'Maßband anlegen'],
    ['fertigung', 'Fertigung planen: Bretter fast von selbst'],
    ['vsm:4', 'Messen · Powerstation'],
    ['ggtb:hier', 'Fotos von hier ansehen'],
    ['gplan:here', 'Quitte hier setzen'],
    ['irgendwas', null],
  ])
    assert.equal(R.erlaubt(id, l), false, id + ' ' + l);
  for (const [id, l] of [
    ['gginnen:12:0', 'Hinsetzen · Gartenbank'],
    ['door:gbau:3a', 'Gartentor öffnen'],
    ['fertigung', 'Der Fräse zusehen'],
    ['ggernte', 'Pflücken · 3 Äpfel'],
    ['ggernte:tisch', 'Hinsetzen und essen · Kürbissuppe'],
    ['gg-wasser:7', 'Pumpen'],
    ['gg-waerme:9', 'Holz einlegen · Holzherd'],
    ['seat:garten:bank-am-bach', 'Auf die Bank am Bach setzen'],
    ['maschine:5', 'Einschalten · Bandsäge'],
    ['spass:8:0', 'Losfahren'],
  ])
    assert.equal(R.erlaubt(id, l), true, id + ' ' + l);
});

test('two or three words, and what counts as one kind', () => {
  const W = {
    'Hinsetzen · Gartenbank': 'Hinsetzen',
    'Holz einlegen · Feuerschale': 'Feuer anzünden',
    'Feuer anzünden · Feuerschale': 'Feuer anzünden',
    'Auf die Bank in die Sonne setzen': 'Hinsetzen',
    'In die Koje legen': 'Hinlegen',
    'Auf der Bank ausstrecken': 'Hinlegen',
    'Ans Feuer setzen': 'Ans Feuer setzen',
    'Oben hinsetzen': 'Oben hinsetzen',
    'Eier einsammeln (3)': 'Eier einsammeln',
    'Tafel lesen: Der Bach': 'Tafel lesen',
    'Eine Platte auflegen': 'Eine Platte auflegen',
    'Einen Stein setzen': 'Einen Stein setzen',
    'Aufguss · 80 °C · 12 %': 'Aufguss',
  };
  for (const [l, w] of Object.entries(W)) assert.equal(R.kurz(l), w, l);
  const gleich = (a, b) => assert.equal(R.art(a), R.art(b), a + ' / ' + b);
  gleich('Tür öffnen', 'Tür schließen');
  gleich('Gartentor öffnen', 'Tür schließen');
  gleich('Laterne anzünden', 'Laterne löschen');
  gleich('Licht an', 'Licht aus');
  gleich('Holz einlegen · Grill', 'Holz nachlegen · Feuerschale');
  gleich('Hinsetzen · Bank', 'Auf den Steg setzen');
  gleich('Pflücken · 3 Äpfel', 'Schneiden · 1 Bund');
  assert.notEqual(R.art('Hinsetzen'), R.art('Hinlegen'));
  assert.notEqual(R.art('Feuer anzünden'), R.art('Laterne anzünden'));
});

// one stands at the origin and looks north, the eyes at 1.62 m
const S = (o = {}) => Object.assign({ fuss: [0, 0, 0], auge: [0, 0, 1.62], yaw: 0, pitch: -12, war: null }, o);

test('only what one stands before and looks at – one at a time', () => {
  const bank = { id: 'bank', p: [0, 1.7, 0.6], r: 1.2, prio: 2.88 };
  assert.equal(R.waehle([bank], S()), 0, 'before the bench, a step away');
  assert.equal(R.waehle([bank], S({ yaw: 60 })), -1, 'looking past it');
  assert.equal(R.waehle([bank], S({ yaw: 180 })), -1, 'the bench behind one');
  assert.equal(R.waehle([Object.assign({}, bank, { p: [0, 3.4, 0.6] })], S()), -1, 'too far');
  assert.equal(R.waehle([bank], S({ pitch: 40 })), -1, 'looking up into the crowns');
  const lampe = { id: 'lampe', p: [0.75, 1.6, 1.3], r: 1.3, prio: 3.05 };
  assert.equal(R.waehle([bank, lampe], S({ yaw: 25, pitch: -8 })), 1, 'the one looked at of two');
  assert.equal(R.waehle([bank, lampe], S({ yaw: -4, pitch: -30 })), 0);
  // it does not flicker between two equally near ones
  const a = { id: 'a', p: [-0.25, 1.5, 0.8], r: 1.4, prio: 0 },
    b = { id: 'b', p: [0.25, 1.5, 0.8], r: 1.4, prio: 0 };
  assert.equal(R.waehle([a, b], S({ yaw: 1.5, war: 'a' })), 0);
  assert.equal(R.waehle([a, b], S({ yaw: -1.5, war: 'b' })), 1);
  // a throw going on has the button to itself
  assert.equal(R.waehle([bank, { id: 'spass:tat', p: [0, 0, 1], r: 9, prio: 50 }], S({ yaw: 120 })), 1);
});

test('over the shoulder of the figure it is the same thing', () => {
  // the camera 3.2 m behind and a little to the right, looking down a little
  const D = S({ auge: [0.4, -3.2, 2.2], yaw: 0, pitch: -14 });
  assert.equal(R.waehle([{ id: 'bank', p: [0, 1.6, 0.6], r: 1.2, prio: 0 }], D), 0);
  assert.equal(
    R.waehle([{ id: 'eimer', p: [0.3, -1.4, 0.3], r: 1.4, prio: 0 }], D),
    -1,
    'between the camera and the back'
  );
  assert.equal(R.waehle([{ id: 'seite', p: [2.2, 0.4, 0.8], r: 1.6, prio: 0 }], D), -1, 'beside the figure');
});

test('the lights of a day follow each other, whatever hour it is', () => {
  const H = R.stunden(312, 1286); // the first of June: 5:12, 21:26
  assert.deepEqual(
    H.map(h => h.id),
    ['morgen', 'mittag', 'abend', 'nacht']
  );
  for (let i = 1; i < 4; i++) assert.ok(H[i].min > H[i - 1].min + 60, 'in their order');
  assert.ok(H[3].min < 1440);
  assert.equal(R.naechste(16 * 60, H).id, 'abend');
  assert.equal(R.naechste(H[2].min, H).id, 'nacht');
  assert.equal(R.naechste(H[3].min, H).id, 'morgen');
  assert.equal(R.naechste(30, H).id, 'morgen', 'after midnight');
  // four steps lead once round, from any minute, also in January
  for (const Q of [H, R.stunden(490, 990)])
    for (let m = 0; m < 1440; m += 37) {
      const L = [];
      let t = m;
      for (let i = 0; i < 4; i++) {
        const q = R.naechste(t, Q);
        L.push(q.id);
        t = q.min;
      }
      assert.equal(new Set(L).size, 4, m + ': ' + L.join());
    }
  assert.equal(R.uhr(1286), '21:26');
  assert.equal(R.uhr(1445), '0:05');
});

test('coming in one looks where the garden is, not at a wall', () => {
  const D = [
    { x: 6, y: 14, w: 1 },
    { x: 8, y: 18, w: 1 },
    { x: -20, y: 3, w: 1 },
  ];
  const y = R.blick([0, 0], 0, D);
  assert.ok(y > 5 && y < 46, String(y));
  assert.ok(R.blick([0, 0], 0, []) === 0, 'an empty garden: along the way');
  // a wall right there: past it
  const z = R.blick([0, 0], 0, D, (x, yy) => x > 1 && x < 4 && yy > 1 && yy < 4);
  assert.ok(z < y || z > 340, String(z));
});

test('every thing that got a use of its own is one of the catalogue', async () => {
  const { readFileSync } = await import('node:fs'),
    { GBKAT } = await import('../../src/gbau/gb_katalog.js'),
    { GBINNEN } = await import('../../src/gbau/gb_innen.js');
  await import('../../src/gg/gg_dinge_daten.js');
  const text = readFileSync(new URL('../../src/gg/gg_geniessen_tun.js', import.meta.url), 'utf8'),
    keys = n =>
      [
        ...text
          .split(`const ${n} = {`)[1]
          .split('\n  };')[0]
          .matchAll(/^ {4}'?([a-z0-9-]+)'?:/gm),
      ].map(m => m[1]),
    typen = new Set(GBKAT.TYPEN.map(t => t.id));
  assert.ok(keys('BAU').length > 30 && keys('DING').length > 30);
  assert.deepEqual(
    keys('BAU').filter(k => !typen.has(k)),
    []
  );
  assert.deepEqual(
    keys('DING').filter(k => !GBINNEN.ding(k)),
    []
  );
});
