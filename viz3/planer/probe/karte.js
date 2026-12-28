// probe: do the map services of the states answer from this computer? Every one is asked once for a public park: the photo as the map shows it, the same as pixels, its infrared, the parcels.
//   …/planer/probe/karte.html            all sixteen          ?nur=TH,BY   only these          ?ohne=HE   without these
// Some services do not answer computers in data centres, so this page is for a browser at home, too. The result stands in window.PROBE_ERGEBNIS (viz3/test/planer_karte_dienste.py).
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { T } from '../../src/grund/grund_text.js';
import { LAND } from '../../src/grund/karte/laender.js';
import { LUFTBILD } from '../../src/grund/karte/luftbild.js';
import { FLUR } from '../../src/grund/karte/flurstuecke.js';
import { SUCHE } from '../../src/grund/karte/suche.js';

const ORTE = {
  BW: [49.0157, 8.4043, 'Schlossgarten Karlsruhe'],
  BY: [48.143, 11.58, 'Hofgarten München'],
  BE: [52.5257, 13.2955, 'Schlosspark Charlottenburg'],
  BB: [52.403, 13.0375, 'Park Sanssouci'],
  HB: [53.0905, 8.823, 'Bürgerpark Bremen'],
  HH: [53.5605, 9.9838, 'Planten un Blomen'],
  HE: [51.3158, 9.4153, 'Bergpark Wilhelmshöhe'],
  MV: [53.622, 11.4187, 'Schlossgarten Schwerin'],
  NI: [52.3892, 9.6985, 'Herrenhäuser Gärten'],
  NW: [50.8262, 6.9075, 'Schlosspark Brühl'],
  RP: [49.7509, 6.6432, 'Palastgarten Trier'],
  SL: [49.23, 6.99, 'Schlossgarten Saarbrücken'],
  SN: [51.0379, 13.763, 'Großer Garten Dresden'],
  ST: [51.844, 12.42, 'Wörlitzer Park'],
  SH: [54.329, 10.144, 'Schlossgarten Kiel'],
  TH: [50.9774, 11.3365, 'Park an der Ilm, Weimar'],
};
const F = new URLSearchParams(location.search),
  liste = n => (F.get(n) || '').toUpperCase().split(',').filter(Boolean),
  L = Object.keys(ORTE).filter(k => (!liste('nur').length || liste('nur').includes(k)) && !liste('ohne').includes(k)),
  E = (n, o = {}, ...k) => {
    const e = Object.assign(document.createElement(n), o);
    e.append(...k);
    return e;
  },
  zeit = t0 => T('{s} s', { s: Math.round((performance.now() - t0) / 100) / 10 }),
  grund = e => String((e && (e.grund || e.message)) || e).slice(0, 260);
document.head.append(E('style', { textContent: `
  body { height: auto; padding: 22px 28px 40px; box-sizing: border-box }
  h1 { font-size: 22px; margin: 0 0 4px } p { margin: 0 0 14px; max-width: 70ch }
  table { border-collapse: collapse; font-size: 14px } td, th { text-align: left; padding: 5px 16px 5px 0; border-top: 1px solid #d9d3c3; vertical-align: middle; font-weight: 400 } th { font-weight: 600 }
  canvas { display: block; width: 72px; height: 48px; object-fit: cover; border-radius: 5px; background: #ddd8c8 } .ja { color: #2c6a2c } .nein { color: #b3261e }
  button { font: inherit; font-size: 14px; border: 1px solid #b9b29c; background: #fff; border-radius: 8px; padding: 6px 12px; cursor: pointer }` })); // prettier-ignore
const koerper = E('tbody'),
  knopf = E('button', { type: 'button', textContent: T('Ergebnis kopieren') });
document.body.append(
  E('h1', { textContent: T('Antworten die Karten der Länder?') }),
  E('p', { textContent: T('Diese Seite fragt jeden Dienst einmal nach einem öffentlichen Park. Rot heißt: Von hier kommt gerade keine Antwort. Dann zeigt der Planer die Karte statt des Luftbilds, und die Grenze lässt sich zeichnen.') }), // prettier-ignore
  E('p', {}, knopf),
  E('table', {}, E('thead', {}, E('tr', {}, ...[T('Land'), '', T('Luftbild'), T('Infrarot'), T('Flurstücke')].map(t => E('th', { textContent: t })))), koerper) // prettier-ignore
);
const text = () => [`Grundkarte: ${aus.grundkarte || '…'}`, `Suche: ${aus.suche || '…'}`, ...L.map(k => `${k}: ${Object.entries(aus[k] || {}).map(([n, w]) => n + ' ' + w).join(' · ')}`)].join('\n'); // prettier-ignore
knopf.onclick = () => navigator.clipboard.writeText(text()).then(() => (knopf.textContent = T('Kopiert')));
const aus = (window.PROBE_ERGEBNIS = {});

// mean colour and how much it varies: a photo is never of one colour
function mass(d) {
  const s = [0, 0, 0],
    n = d.length / 4;
  let q = 0;
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k] / n;
  const h = (s[0] + s[1] + s[2]) / 3;
  for (let i = 0; i < d.length; i += 4) q += ((d[i] + d[i + 1] + d[i + 2]) / 3 - h) ** 2 / n;
  return s.map(Math.round).join('/') + ' ±' + Math.round(Math.sqrt(q));
}
const bildLaden = url =>
  new Promise(ok => {
    const b = new Image(),
      uhr = setTimeout(() => ok(''), 25000);
    b.onload = () => (clearTimeout(uhr), ok(b.naturalWidth + ' px'));
    b.onerror = () => (clearTimeout(uhr), ok(''));
    b.src = url;
  });
async function frage(land) {
  const [lat, lon, name] = ORTE[land],
    A = (aus[land] = {}),
    c = E('canvas', { width: 144, height: 96 }),
    zelle = () => E('td', { textContent: '…' }),
    [bild, rot, flur] = [zelle(), zelle(), zelle()],
    sag = (td, gut, t) => ((td.className = gut ? 'ja' : 'nein'), (td.textContent = t));
  koerper.append(E('tr', {}, E('td', {}, E('b', { textContent: LAND.NAME[land] }), E('br'), name), E('td', {}, c), bild, rot, flur)); // prettier-ignore
  const [x, y] = GRUNDGEO.kachel(18, lon, lat),
    kachel = () => LUFTBILD.lagen()[1].adressen(18, Math.floor(x), Math.floor(y)).pop().url;
  let t0 = performance.now();
  A.kachel = (await bildLaden(kachel())) || 'FEHLT';
  // (the service answers, but not with a picture: every way the planner tries by itself, and what each brought)
  if (A.kachel === 'FEHLT') {
    const W = [];
    if (await LUFTBILD.finde(land, { ort: { lat, lon }, sag: t => W.push(t) })) {
      A.anders = Object.values(LUFTBILD.LAND[land].weg || { wie: 'beim zweiten Mal' }).join(' ');
      t0 = performance.now();
      A.kachel = (await bildLaden(kachel())) || 'FEHLT';
    }
    A.wege = W.join(' | ');
  }
  if (A.kachel !== 'FEHLT') A.kachel += ' ' + zeit(t0);
  for (const infrarot of [false, true]) {
    const td = infrarot ? rot : bild,
      n = infrarot ? 'infrarot' : 'pixel';
    if (infrarot && !LUFTBILD.LAND[land].infrarot) {
      td.textContent = '–';
      continue;
    }
    t0 = performance.now();
    try {
      const b = await LUFTBILD.bild({ ort: { lat, lon }, kasten: [-60, -40, 60, 40], mProPx: 0.2, infrarot });
      A[n] = (b.land === land ? '' : b.land + '! ') + mass(b.data.data) + ' ' + zeit(t0);
      sag(td, true, T('ja, {t}', { t: zeit(t0) }));
      if (!infrarot) createImageBitmap(b.data).then(q => c.getContext('2d').drawImage(q, 0, 0, 144, 96));
    } catch (e) {
      A[n] = 'FEHLT ' + grund(e);
      sag(td, !infrarot && A.kachel !== 'FEHLT', !infrarot && A.kachel !== 'FEHLT' ? T('nur zum Ansehen') : T('keine Antwort')); // prettier-ignore
    }
  }
  t0 = performance.now();
  if (FLUR.LAND[land].bild) {
    // (only a picture of the lines: is the area round this place readable?)
    const S = FLUR.sammler();
    await S.hole([lon, lat], [land]);
    const b = S.bei(lon, lat);
    A.flurstuecke = S.stand(land).schlecht ? 'FEHLT ' + S.stand(land).fehler : b ? `abgelesen, ${b.t.aussen.length} Ecken, ${zeit(t0)}` : 'nichts abzulesen ' + zeit(t0); // prettier-ignore
    sag(flur, !S.stand(land).schlecht, b ? T('abgelesen in {t}', { t: zeit(t0) }) : T('ja, als Bild'));
    return;
  }
  const [e, n] = GRUNDGEO.utm(lon, lat, LAND.zone(land)),
    stopp = new AbortController(),
    uhr = setTimeout(() => stopp.abort(), 25000);
  try {
    const r = await fetch(FLUR.adresse(land, [e - 120, n - 120, e + 120, n + 120]), { signal: stopp.signal }),
      s = await r.text();
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const P = FLUR.lies(s, land),
      da = P.find(f => FLUR.teilBei(f, lon, lat));
    A.flurstuecke = `${P.length} (${Math.round(s.length / 1024)} kB, ${zeit(t0)}), an der Stelle: ${da ? 'ja' : 'nein'}${da && !da.nummer ? ', ohne Nummer' : ''}${da && !da.flaeche ? ', ohne Fläche' : ''}`; // prettier-ignore
    sag(flur, P.length > 0, T('ja, {n} in {t}', { n: P.length, t: zeit(t0) }));
  } catch (x) {
    A.flurstuecke = 'FEHLT ' + grund(x);
    sag(flur, false, T('keine Antwort'));
  }
  clearTimeout(uhr);
}
aus.grundkarte = (await bildLaden(LUFTBILD.BASIS.url(17, 70263, 42953))) || 'FEHLT';
if (!F.has('ohnesuche'))
  aus.suche = await SUCHE.finde('Schloss Sanssouci, Potsdam').then(
    A => (A.length ? 'ja' : 'nichts gefunden'),
    e => 'FEHLT ' + e.grund
  );
await Promise.all(L.map(frage));
aus.text = text();
window.PROBE_FERTIG = true;
