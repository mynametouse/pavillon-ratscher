// planer: what the photo shows and what was measured from the air, put together (grund/karte/hochfund.js). Heights and finds are made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOCHFUND } from '../../src/grund/karte/hochfund.js';
import { FUNDEREIN } from '../../src/grund/baeume/funde_rein.js';
import { boden } from './planer_karte_boden.mjs';

const G = [[-15, -15], [15, -15], [15, 15], [-15, 15]], // prettier-ignore
  ORT = { lat: 51.0375, lon: 13.7628, bundesland: 'SN' },
  hoch = (A, mehr) => ({ R: { ...A.R, land: 'SN', ...mehr }, land: 'SN', tag: '27.11. – 28.12.2024' }),
  foto = (typ, x, y, krone, hoehe, sicher) => ({ typ, x, y, krone, hoehe, sicher, quelle: 'luftbild' }),
  liste = L => JSON.stringify(L),
  // together, with a photo finder that has these finds and a service that says so much of a high tree
  finde = (P, H, { sagt = null, ...o } = {}) => {
    const gefragt = [];
    return HOCHFUND.finde(P && { data: {} }, { grenze: G, haeuser: [], ...o }, H, {
      ort: ORT,
      sucht: () => Object.assign(P.map(p => ({ ...p })), { kahl: true }),
      spitze: async (ort, orte, wie) => (gefragt.push({ orte, ...wie }), sagt),
    }).then(L => Object.assign(L, { gefragt })); // prettier-ignore
  },
  bei = (L, x, y, r = 1) => {
    const Q = L.filter(d => Math.hypot(d.x - x, d.y - y) < r);
    assert.equal(Q.length, 1, `one find near ${x}, ${y}: ${liste(L)}`);
    return Q[0];
  };

test('where the laser flew, its tree stands for the photo’s: place, crown and a height that is measured', async () => {
  const L = await finde([foto('baum', 5, 5, 6, 9, 0.6)], hoch(boden().laub(5.8, 5.2, 4, 12)));
  assert.equal(L.length, 1, liste(L));
  const d = bei(L, 5.8, 5.2);
  assert.ok(Math.abs(d.krone - 8) < 1 && Math.abs(d.hoehe - 12) < 0.4, liste(d));
  assert.deepEqual([d.typ, d.quelle, d.gemessen, d.geschaetzt], ['baum', 'hoehen', 2024, undefined]);
  assert.ok(d.sicher >= 0.9, 'seen by both: ' + d.sicher);
  assert.equal(L.kahl, false, 'a bare photo is no reason to look closely where the laser saw the crowns');
  assert.match(L.satz, /2024 vom Flugzeug/);
  assert.match(L.quelle.was, /Laser/);
  assert.match(L.quelle.stand, /2024/);
});

test('a bare tree that the photo does not show is there, small things are asked about', async () => {
  const L = await finde([], hoch(boden().laub(-6, 0, 3, 8).laub(7, 7, 0.9, 1.6)));
  assert.equal(L.length, 2, liste(L));
  assert.ok(bei(L, -6, 0).sicher > 0.8);
  const s = bei(L, 7, 7);
  assert.equal(s.typ, 'strauch');
  assert.ok(s.sicher < 0.5, 'a bush, or a rain barrel: ' + s.sicher);
});

test('what the photo sees goes where nothing stands, however sure it is; where something low stands it is asked about', async () => {
  const L = await finde(
    [
      foto('strauch', -8, -8, 2, 2, 0.35),
      foto('baum', 8, -8, 5, 7, 0.8), // (a darker spot of the lawn)
      foto('strauch', -8, 4, 2, 2, 0.35),
      foto('baum', 9, 4, 3, 4, 0.7),
    ],
    hoch(boden().laub(0, 9, 3, 8).laub(-8, 4, 0.7, 0.75, 0).laub(9, 4, 0.7, 0.75, 0))
  );
  assert.equal(L.length, 2, liste(L));
  const d = bei(L, 9, 4);
  assert.deepEqual([d.typ, d.quelle, d.gemessen], ['strauch', 'luftbild', 2024]);
  assert.ok(d.sicher < 0.5 && Math.abs(d.hoehe - 0.7) < 0.15, liste(d));
  // nobody knows what stands there: it stays as it was
  const A = boden().laub(0, 8, 3, 8);
  A.R.H.forEach((v, i) => i > 0.6 * A.R.H.length && (A.R.H[i] = NaN));
  assert.equal(bei(await finde([foto('strauch', -8, -8, 2, 2, 0.35)], hoch(A)), -8, -8).sicher, 0.35);
});

test('on something tall that is no crown a sure find of the photo stays as sure as it was, an unsure one goes', async () => {
  // (a car, a wall, a pile: plane or narrow, no crown for the laser. 5 m of it are more than any bush)
  const H = () => hoch(boden().dach(-8, 0, 4, 1.8, 1.5, 1.5).dach(8, 0, 4, 1.8, 6, 6)),
    P = s => [foto('baum', -8, 0, 3, 4, s), foto('strauch', 8, 0, 3, 2.5, s)],
    L = await finde(P(0.6), H()),
    [tief, hohe] = [bei(L, -8, 0), bei(L, 8, 0)];
  assert.equal(L.length, 2, liste(L));
  assert.deepEqual([tief.typ, tief.hoehe, tief.sicher, tief.gemessen, tief.quelle], ['strauch', 1.5, 0.6, 2024, 'luftbild']); // prettier-ignore
  assert.deepEqual([hohe.typ, hohe.hoehe, hohe.sicher], ['baum', 6, 0.6]);
  assert.deepEqual([...(await finde(P(0.4), H()))], []);
});

test('in cells of a metre small crowns are missed: what the photo sees on something tall stays, an unsure find too, and bare trees are still worth a look', async () => {
  const A = boden(60, 50, 1).laub(-8, 6, 4, 11).laub(8.5, -6.5, 0.6, 5, 0).laub(8, 7, 0.9, 1, 0),
    P = [foto('baum', 8.4, -6.6, 2.5, 4, 0.4), foto('strauch', 8, 7, 2, 2, 0.4), foto('baum', -8, -8, 5, 7, 0.8)],
    L = await finde(P, hoch(A));
  assert.equal(L.length, 2, liste(L));
  assert.equal(bei(L, -8, 6).quelle, 'hoehen');
  const d = bei(L, 8.4, -6.6);
  assert.deepEqual([d.typ, d.quelle, d.gemessen], ['baum', 'luftbild', 2024]);
  assert.ok(d.sicher >= 0.5 && Math.abs(d.hoehe - 5) < 0.6, liste(d));
  assert.equal(L.kahl, true);
  // (a car is no tree there either, and hedges are left to the photo, with the height that was measured)
  const h = { typ: 'hecke', linie: [[-10, 0], [10, 0]], breite: 1, hoehe: 1.5, sicher: 0.6, quelle: 'luftbild' }, // prettier-ignore
    M = await finde([h, foto('baum', 0, 9, 4, 6, 0.4)], hoch(boden(60, 50, 1).hecke([-10, 0], [10, 0], 1.6, 2.1).dach(0, 9, 4, 1.8, 1.4, 1.4))); // prettier-ignore
  assert.deepEqual(M.map(d => [d.typ, d.gemessen, Math.round(d.hoehe)]), [['hecke', 2024, 2]], liste(M)); // prettier-ignore
});

test('hedges: the measured one stands for the photo’s, a dark strip goes however sure the photo is, one the laser does not take for a hedge gets its height', async () => {
  const p = (a, b, sicher) => ({ typ: 'hecke', linie: [a, b], breite: 1, hoehe: 1.5, sicher, quelle: 'luftbild' }),
    // (the third is so short that nobody would call it a hedge by its heights alone)
    H = hoch(boden().hecke([-12, -13], [6, -13], 1, 2).laub(12, 0, 0.6, 1.4).laub(12, 0.9, 0.6, 1.5).laub(12, 1.7, 0.6, 1.4).hecke([-12, 12], [4, 12], 0.5, 0.5)), // prettier-ignore
    L = await finde([p([-12, -12.6], [5, -12.7], 0.55), p([-10, 5], [2, 5], 0.8), p([12, -0.4], [12, 2.2], 0.6), p([-12, 12], [4, 12], 0.6)], H), // prettier-ignore
    Q = L.filter(d => d.typ === 'hecke');
  assert.equal(Q.length, 3, liste(L));
  const lang = Q.find(d => d.quelle === 'hoehen'),
    [kurz, buchs] = Q.filter(d => d.quelle === 'luftbild');
  assert.ok(Math.abs(buchs.hoehe - 0.5) < 0.1 && buchs.gemessen === 2024, liste(buchs));
  assert.ok(Math.abs(lang.hoehe - 1.9) < 0.2 && lang.gemessen === 2024 && lang.sicher >= 0.8, liste(lang));
  assert.ok(Math.abs(kurz.hoehe - 1.4) < 0.25 && kurz.gemessen === 2024, liste(kurz));
});

test('a strip of the photo beneath tall crowns is their shade, no hedge; a sure one is asked about', async () => {
  const p = sicher => [{ typ: 'hecke', linie: [[-9, 0], [9, 0]], breite: 1, hoehe: 1.5, sicher, quelle: 'luftbild' }], // prettier-ignore
    H = () => hoch(boden().laub(-5, 0.5, 4.5, 12).laub(5, -0.5, 4.5, 14)),
    hecken = async s => (await finde(p(s), H())).filter(d => d.typ === 'hecke');
  assert.deepEqual(await hecken(0.45), []);
  const [h, ...mehr] = await hecken(0.7);
  assert.ok(h.sicher < 0.5 && h.hoehe === 1.5 && !h.gemessen && !mehr.length, liste(h));
});

test('a shed no map knows comes as a small building; one of an earlier look does not hide it', async () => {
  const A = () => hoch(boden().dach(4, 6, 4, 3, 2.3, 2.6)),
    [h] = await finde([], A());
  assert.deepEqual([h.typ, h.funktion, h.quelle, h.dach], ['haus', 'schuppen', 'hoehen', 'flach'], liste(h));
  assert.ok(h.grundriss.length === 4 && h.traufe === h.first);
  const wieder = await finde([], A(), { haeuser: [{ ...h, id: 'haus1' }] });
  assert.equal(wieder.length, 1, 'suggested again');
  assert.deepEqual(await finde([], A(), { haeuser: [{ ...h, id: 'haus1', sicher: 1 }] }).then(L => [...L]), [], 'said yes to: known'); // prettier-ignore
});

test('how tall the tall ones are is asked for those near the property, the others are at least so tall', async () => {
  const A = () => boden(110, 110, 0.25, 14.96).laub(-8, 0, 5, 22).laub(38, 30, 5, 24),
    L = await finde([], hoch(A()), { sagt: 21.6 }),
    nah = bei(L, -8, 0),
    fern = bei(L, 38, 30);
  assert.equal(L.gefragt.length, 1, 'one tree asked about');
  assert.deepEqual([L.gefragt[0].orte.length, L.gefragt[0].m], [5, 0.25], 'at five places, in the cells they were seen in'); // prettier-ignore
  assert.deepEqual([nah.hoehe, nah.gemessen, nah.geschaetzt], [21.6, 2024, undefined]);
  assert.ok(fern.hoehe >= 15 && fern.geschaetzt && !fern.gemessen, liste(fern));
  const still = bei(await finde([], hoch(A())), -8, 0);
  assert.ok(still.hoehe >= 15 && still.geschaetzt, 'the service says nothing: ' + liste(still));
  assert.ok(
    L.every(d => !d.offen && !d.orte),
    'nothing left of the search'
  );
});

test('the service is not asked more than a page may ask: two places for a neighbour’s tree, three each where many are tall', async () => {
  const fragen = async A => (await finde([], hoch(A), { sagt: 20 })).gefragt.map(g => g.orte.length).sort(),
    A = () => boden(110, 110, 0.25, 14.96);
  assert.deepEqual(await fragen(A().laub(0, 0, 4.5, 22).laub(22, 0, 4.5, 22)), [2, 5]);
  const viele = A();
  for (const x of [-10, 0, 10]) for (const y of [-10, 0, 10]) viele.laub(x, y, 4.5, 22);
  assert.deepEqual(await fragen(viele), [3, 3, 3, 3, 3, 3, 3, 3, 3]);
});

test('heights reckoned from photos help the finds of the photo, and add what is tall', async () => {
  const H = () => ({ ...hoch(boden(80, 80, 1).laub(-6, 0, 2, 13).laub(8, -4, 1.6, 7).laub(30, 0, 1.6, 11), { art: 'bild', land: 'BE' }), land: 'BE', tag: '' }), // prettier-ignore
    L = await finde([foto('baum', -6.5, 0.4, 8, 10, 0.45), foto('baum', 5, 10, 6, 8, 0.6)], H()),
    da = bei(L, -6.5, 0.4),
    ohne = bei(L, 5, 10),
    neu = bei(L, 8, -4, 1.5);
  assert.ok(
    da.krone === 8 && da.hoehe > 11.5 && da.gemessen && da.sicher > 0.55 && da.quelle === 'luftbild',
    liste(da)
  );
  assert.deepEqual(
    [ohne.hoehe, ohne.sicher, ohne.gemessen],
    [8, 0.6, undefined],
    'much that is bare is missing in such heights'
  );
  assert.ok(
    neu.quelle === 'hoehen' && neu.sicher < 0.5 && neu.krone >= 2,
    'what only they show is asked about: ' + liste(neu)
  );
  assert.match(L.quelle.was, /Luftbildern/);
  assert.match(L.satz, /Luftbildern berechnet/);
  assert.equal(L.kahl, true, 'there a bare tree is missing in the heights as well');
  // something tall stands there, but a guess of the photo does not become a certainty by it (it may be a lorry, or the rim of the next tree)
  const K = H().R,
    Q = bei(await finde([foto('baum', -6.5, 3.4, 2.5, 4, 0.2)], { ...H(), R: { ...K, H: K.H.map(h => (h > 3 ? h : 0)) } }), -6.5, 3.4); // prettier-ignore
  assert.ok(Q.sicher >= 0.2 && Q.sicher < 0.5, liste(Q));
  // lower than the crown lets expect: the guess stays the guess
  const M = bei(await finde([foto('baum', 8, -4, 9, 11, 0.6)], H()), 8, -4);
  assert.ok(M.hoehe === 11 && !M.gemessen, liste(M));
});

test('without heights it is what the photo shows, without a photo what the heights show, without both nothing', async () => {
  const P = [foto('baum', 5, 5, 6, 9, 0.6)],
    L = await finde(P, null);
  assert.deepEqual([[...L], L.kahl, L.quelle], [P, true, undefined]);
  assert.equal((await finde(null, hoch(boden().laub(0, 0, 3, 8)))).length, 1);
  await assert.rejects(finde(null, null));
  // a picture without heights (the service has a bad day) says nothing about the photo's finds
  const leer = boden();
  leer.R.H.fill(NaN);
  assert.deepEqual([...(await finde(P, hoch(leer)))], P);
});

test('a slow service is not waited for for ever', async () => {
  const L = await HOCHFUND.finde({ data: {} }, { grenze: G, haeuser: [] }, new Promise(() => {}), { ort: ORT, sucht: () => [foto('baum', 5, 5, 6, 9, 0.6)], geduld: 0.05 }); // prettier-ignore
  assert.equal(L.length, 1);
});

test('fuer: asks in states that measure, for the property and what lies around it, and never fails', async () => {
  const gefragt = [],
    pixel = async (url, b, h) => (gefragt.push(url), { data: new Uint8ClampedArray(b * h * 4), width: b, height: h }),
    holen = async url => (
      gefragt.push(url),
      { ok: true, text: async () => '<Name>Datum</Name><Wert>27.11. - 28.12.2024</Wert>' }
    ),
    paket = { ort: ORT, grenze: G };
  assert.equal(await HOCHFUND.fuer({ ...paket, ort: { ...ORT, bundesland: 'TH' } }, { pixel, holen }), null);
  assert.equal(gefragt.length, 0);
  const H = await HOCHFUND.fuer(paket, { pixel, holen });
  assert.equal(H.tag, '27.11. – 28.12.2024');
  assert.ok(H.R.x0 <= -55 && H.R.x0 + H.R.b * H.R.m >= 55 && H.R.y1 >= 55, `${H.R.x0} ${H.R.y1} ${H.R.b}`);
  // (a large property: not much more than itself)
  const gross = await HOCHFUND.fuer({ ort: ORT, grenze: G.map(p => p.map(v => 12 * v)) }, { pixel, holen });
  assert.ok(gross.R.b * gross.R.m < 410, gross.R.b * gross.R.m + ' m');
  assert.equal(await HOCHFUND.fuer(paket, { pixel: async () => { throw new Error('not today'); }, holen }), null); // prettier-ignore
});

// ---------------- in the list of the third step (grund/baeume/funde_rein.js) ----------------
const mass = (typ, x, y, krone, hoehe, sicher) => ({
    typ,
    x,
    y,
    krone,
    hoehe,
    sicher,
    quelle: 'hoehen',
    gemessen: 2024,
  }),
  neu = mehr => FUNDEREIN.neu({ v: 1, id: 'g', name: 'G', ort: ORT, grenze: G, bestand: [], ...mehr });

test('list: a measured height is no estimate, a photo’s guess is one', () => {
  const Z = neu().finde([
      mass('baum', 0, 0, 8, 12.3, 0.9),
      foto('baum', 9, 9, 5, 7, 0.8),
      { ...foto('baum', -9, 9, 5, 9.1, 0.8), gemessen: true },
      { ...mass('baum', 9, -9, 9, 16, 0.9), gemessen: undefined, geschaetzt: true },
    ]),
    [a, b, c, d] = [[0, 0], [9, 9], [-9, 9], [9, -9]].map(p => Z.dinge.find(q => q.x === p[0] && q.y === p[1])); // prettier-ignore
  assert.deepEqual([a.geschaetzt, a.gemessen, a.hoehe], [undefined, 2024, 12.3]);
  assert.deepEqual([b.geschaetzt, b.gemessen], [true, undefined]);
  assert.deepEqual([c.geschaetzt, c.gemessen], [undefined, true]);
  assert.equal(d.geschaetzt, true, 'taller than the map can say');
  // a crown pulled wider: the measured height stays
  assert.equal(FUNDEREIN.mitKrone(a, 10).hoehe, 12.3);
  // set by hand: neither
  Z.aendere(a.id, { hoehe: 10 });
  assert.deepEqual([Z.ding(a.id).hoehe, Z.ding(a.id).gemessen, Z.ding(a.id).geschaetzt], [10, undefined, undefined]);
  Z.aendere(c.id, { krone: 7 });
  assert.deepEqual([Z.ding(c.id).hoehe, Z.ding(c.id).gemessen], [9.1, true]);
});

test('list: a tree of a map gets the measured height, its kind stays', () => {
  const karte = {
      id: 'b1',
      typ: 'baum',
      x: 0.5,
      y: 0,
      krone: 8,
      hoehe: 11,
      geschaetzt: true,
      art: 'linde',
      quelle: 'osm',
      sicher: 0.8,
    },
    da = mehr => neu({ bestand: [{ ...karte, ...mehr }] }),
    [a, ...rest] = da().finde([mass('baum', 0, 0, 7, 14.2, 0.9)]).dinge;
  assert.equal(rest.length, 0, 'one tree');
  assert.deepEqual(
    [a.id, a.art, a.x, a.krone, a.hoehe, a.gemessen, a.geschaetzt],
    ['b1', 'linde', 0, 7, 14.2, 2024, undefined]
  );
  // also instead of one that somebody has typed into a map
  assert.equal(da({ geschaetzt: undefined }).finde([mass('baum', 0, 0, 7, 14.2, 0.9)]).dinge[0].hoehe, 14.2);
  // a photo's guess does not
  assert.equal(da({ geschaetzt: undefined }).finde([foto('baum', 0, 0, 7, 9, 0.9)]).dinge[0].hoehe, 11);
  // what the person has said yes to stays as it is
  assert.equal(da({ sicher: 1 }).finde([mass('baum', 0, 0, 7, 14.2, 0.9)]).dinge[0].hoehe, 11);
});

test('list: a neighbour’s tree of a map gets what was measured, a photo’s guess leaves it as it is', () => {
  const karte = { umgebung: { radius: 60, baeume: [[28, 1, 5, 9, 'linde'], [-28, 0, 5, 9]] } }, // prettier-ignore
    um = L => neu(karte).finde(L).paket().umgebung.baeume;
  assert.deepEqual(um([mass('baum', 29, 0.5, 8, 14, 0.9), mass('baum', 0, 30, 6, 10, 0.9)]), [
    [29, 0.5, 8, 14, 'linde'],
    [-28, 0, 5, 9],
    [0, 30, 6, 10],
  ]);
  assert.deepEqual(um([foto('baum', 29, 0.5, 8, 11, 0.9)]), karte.umgebung.baeume);
});

test('list: another look makes room, the doubtful ones are not too many', () => {
  const Z = neu().finde([mass('baum', 0, 0, 8, 12, 0.9), mass('baum', 9, 0, 6, 9, 0.9)]);
  Z.ja(Z.dinge[0].id);
  Z.finde([]);
  assert.deepEqual(Z.dinge.map(d => d.x), [0]); // prettier-ignore
  const viele = Array.from({ length: 40 }, (_, i) =>
    mass('strauch', -14 + (i % 8) * 4, -14 + ((i / 8) | 0) * 5, 1.4, 1.5, 0.35)
  );
  assert.equal(neu().finde(viele).offen().length, 9);
});

test('list: a shed is not there twice', () => {
  const haus = (x, y, mehr) => ({ typ: 'haus', funktion: 'schuppen', grundriss: [[x, y], [x + 4, y], [x + 4, y + 3], [x, y + 3]], dach: 'flach', traufe: 2.4, first: 2.4, quelle: 'hoehen', gemessen: 2024, sicher: 0.75, ...mehr }), // prettier-ignore
    Z = neu({ bestand: [haus(0, 0, { id: 'haus1', quelle: 'osm', sicher: undefined })] }).finde([
      haus(0.6, 0.4),
      haus(-10, 5),
    ]);
  assert.deepEqual(Z.dinge.map(d => [d.quelle, d.grundriss[0][0]]), [['osm', 0], ['hoehen', -10]]); // prettier-ignore
  assert.equal(Z.zaehle().klein, 2);
  assert.equal(Z.dazu({ bestand: [haus(-10.4, 5.2, { quelle: 'osm' })] }), 0, 'nor when OpenStreetMap comes later');
});

test('a click into a crown: the measured one, else the photo’s with the height that was measured there', async () => {
  const L = await finde([], hoch(boden().laub(-6, 0, 3, 8).laub(7, 7, 0.55, 1.3))),
    k = L.krone(-5, 1, 'baum', { x: -5, y: 1, krone: 5, hoehe: 7 });
  assert.ok(Math.hypot(k.x + 6, k.y) < 0.3 && Math.abs(k.krone - 6) < 0.6 && Math.abs(k.hoehe - 8) < 0.3 && k.gemessen === 2024, liste(k)); // prettier-ignore
  // a bush below the tree is a bush
  assert.deepEqual(L.krone(-5, 1, 'strauch', null), null);
  const s = L.krone(7, 7, 'strauch', { x: 7, y: 7, krone: 1.2, hoehe: 2 });
  assert.ok(s.krone === 1.2 && s.hoehe < 1.4 && s.gemessen === 2024, liste(s));
  // nothing stands there: what the photo said
  assert.deepEqual(L.krone(10, -10, 'baum', { x: 10, y: -10, krone: 4, hoehe: 6 }), { x: 10, y: -10, krone: 4, hoehe: 6 }); // prettier-ignore
  assert.equal(L.krone(10, -10, 'baum', null), null);
  // set by hand it is no estimate
  const Z = neu();
  assert.deepEqual([Z.ding(Z.setze({ typ: 'baum', ...k })).geschaetzt, Z.ding(Z.setze({ typ: 'baum', x: 5, y: 5, krone: 4, hoehe: 6 })).geschaetzt], [undefined, true]); // prettier-ignore
});
