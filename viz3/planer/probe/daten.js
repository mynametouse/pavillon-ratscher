// probe: what the open services know about a place, as a plan from above: …/planer/probe/daten.html        docs/planer/daten.md
//   ?ort=th     one of the public places below (a state's letters, or a town abroad)      ?lat=…&lon=…   any place      ?ort=muster   a made-up one, without any network
//   &radius=120
// window.PROBE = { paket, ergebnis } once it is done (window.PROBE_FERTIG), window.PROBE.fehler when it is not
import { GRUND } from '../../src/grund/grund_schema.js';
import { T } from '../../src/grund/grund_text.js';
import { DATEN } from '../../src/grund/daten/daten.js';
import { HAEUSER } from '../../src/grund/daten/haeuser.js';
import { MUSTER } from '../../src/grund/daten/muster.js';

// parks, palace gardens and squares, one in each state: nobody's home
const ORTE = {
  muster: ['Erfundener Ort (ohne Netz)', 52.4042, 13.0385],
  bw: ['Schlossgarten Schwetzingen', 49.3838, 8.5703],
  by: ['Hofgarten München', 48.1431, 11.5797],
  be: ['Schlossgarten Charlottenburg', 52.5217, 13.2957],
  bb: ['Park Sanssouci, Potsdam', 52.4037, 13.0386],
  hb: ['Bürgerpark Bremen', 53.0893, 8.8189],
  hh: ['Jenischpark Hamburg', 53.5531, 9.8655],
  he: ['Karlsaue Kassel, an der Orangerie', 51.309, 9.501],
  mv: ['Burggarten Schwerin', 53.6238, 11.4197],
  ni: ['Herrenhäuser Gärten Hannover', 52.3899, 9.6976],
  nw: ['Schlosspark Brühl', 50.8277, 6.9087],
  rp: ['Palastgarten Trier', 49.7521, 6.6437],
  sl: ['Schlossgarten Saarbrücken', 49.2302, 6.9915],
  sn: ['Zwinger Dresden', 51.0531, 13.7338],
  st: ['Schlosspark Wörlitz', 51.8449, 12.4212],
  sh: ['Schlossgarten Eutin', 54.1365, 10.6212],
  th: ['Park an der Ilm, Weimar', 50.9776, 11.3353],
  // abroad: next door, at the Mediterranean, overseas, south of the equator (land: whose it is)
  wien: ['Schlosspark Schönbrunn, Wien', 48.1831, 16.3108, 'AT'],
  zuerich: ['Rieterpark, Zürich', 47.3589, 8.5297, 'CH'],
  rom: ['Villa Borghese, Rom', 41.9142, 12.4922, 'IT'],
  athen: ['Nationalgarten, Athen', 37.9732, 23.7376, 'GR'],
  granada: ['Generalife, Granada', 37.1769, -3.5857, 'ES'],
  newyork: ['Central Park, New York', 40.7812, -73.9665, 'US'],
  kapstadt: ['Botanischer Garten Kirstenbosch, Kapstadt', -33.9877, 18.4326, 'ZA'],
  sydney: ['Botanischer Garten, Sydney', -33.8642, 151.2166, 'AU'],
};
const F = {
  haus: [178, 92, 66], nachbar: [188, 160, 142], baum: '#4f7f42', strauch: '#7aa35c', hecke: '#3c6636', zaun: '#7d6a4c', mauer: '#8a8780', wasser: '#5d95b8', grenze: '#c0392b',
  weg: { asphalt: '#a9a9a6', pflaster: '#b9b1a5', platten: '#c4bdb0', kies: '#d2c3a0', erde: '#bfa57e', gras: '#a9bd84', holz: '#b08d62' },
  flaeche: { wald: '#8fae7c', gehoelz: '#9dba86', wiese: '#cddba9', rasen: '#c3d79d', acker: '#e0d3a8', garten: '#d3dfb4', park: '#cbdcab', friedhof: '#c5d0ae', obst: '#c4d796', wein: '#cfd394', sand: '#eadcab',
    schotter: '#cfc9bb', schilf: '#b9c58f', moor: '#b7b98f', heide: '#cfbfae', parkplatz: '#c9c7c2', platz: '#d6d0c4', strasse: '#bdbcb8', spielplatz: '#e2cf9f', sportplatz: '#c7d69c' },
}; // prettier-ignore
const NAME = { haus: 'Häuser', baum: 'Bäume', strauch: 'Sträucher', hecke: 'Hecken', zaun: 'Zäune', mauer: 'Mauern', weg: 'Wege', wasser: 'Gewässer', flaeche: 'Flächen' }; // prettier-ignore

document.head.appendChild(document.createElement('style')).textContent = `
  :root { color-scheme: light }
  * { box-sizing: border-box }
  body { margin: 0; height: 100vh; display: grid; grid-template-columns: 330px 1fr; background: #f4f3ec; color: #23301f; font: 14px/1.45 system-ui, "Segoe UI", Roboto, sans-serif }
  aside { padding: 14px 16px; overflow: auto; border-right: 1px solid #d9d6c8 }
  h1 { font-size: 18px; margin: 0 0 8px } h2 { font-size: 13px; margin: 14px 0 4px }
  select, button { font: inherit; padding: 5px 8px; border: 1px solid #b9b6a6; border-radius: 6px; background: #fff; color: inherit }
  select { width: 100% }
  .balken { height: 6px; border-radius: 3px; background: #dfdccd; margin: 10px 0 4px; overflow: hidden } .balken i { display: block; height: 100%; width: 0; background: #3f6b3a }
  table { border-collapse: collapse; width: 100% } td { padding: 1px 0; vertical-align: top } td + td { text-align: right; font-variant-numeric: tabular-nums }
  ul { margin: 0; padding-left: 17px } .leise { color: #5d6a57; font-size: 12.5px } a { color: #3f6b3a }
  main { position: relative; min-width: 0 } canvas { display: block; width: 100%; height: 100% }`;
const el = (art, eltern, text, o = {}) => {
  const e = eltern.appendChild(document.createElement(art));
  if (text) e.textContent = text;
  return Object.assign(e, o);
};
const seite = el('aside', document.body),
  haupt = el('main', document.body),
  c = el('canvas', haupt),
  q = new URLSearchParams(location.search);
el('h1', seite, T('Was die offenen Karten wissen'));
const wahl = el('select', seite);
for (const [k, o] of Object.entries(ORTE)) el('option', wahl, T(o[0]), { value: k });
const balken = el('i', el('div', seite, '', { className: 'balken' })),
  sagt = el('div', seite, '', { className: 'leise' }),
  liste = el('div', seite);

// a property that is nobody's: 34 × 52 m, slightly turned
const GRENZE = [[-17, -27], [16, -29], [18.5, 24], [-14, 26]]; // prettier-ignore

function male(p, radius) {
  const dpr = Math.min(2, devicePixelRatio || 1),
    W = (c.width = Math.round(haupt.clientWidth * dpr)),
    H = (c.height = Math.round(haupt.clientHeight * dpr)),
    g = c.getContext('2d'),
    s = Math.min(W / (2 * radius * 1.32), H / (2 * radius * 0.86)),
    X = x => W / 2 + x * s,
    Y = y => H / 2 - y * s,
    U = p.umgebung,
    h = GRUND.hoehe(p);
  // the ground, lit from the north west
  const z = 4,
    nx = Math.ceil(W / z),
    ny = Math.ceil(H / z),
    I = new ImageData(nx, ny);
  for (let j = 0, k = 0; j < ny; j++)
    for (let i = 0; i < nx; i++, k += 4) {
      const x = (i * z + z / 2 - W / 2) / s,
        y = (H / 2 - j * z - z / 2) / s,
        d = 1.2,
        l = 1 + Math.max(-0.4, Math.min(0.25, 1.5 * ((h(x + d, y) - h(x - d, y)) / (2 * d) - (h(x, y + d) - h(x, y - d)) / (2 * d)))); // prettier-ignore
      I.data.set([Math.min(255, 224 * l), Math.min(255, 226 * l), Math.min(255, 203 * l), 255], k);
    }
  const t = Object.assign(document.createElement('canvas'), { width: nx, height: ny });
  t.getContext('2d').putImageData(I, 0, 0);
  g.imageSmoothingEnabled = true;
  g.drawImage(t, 0, 0, nx * z, ny * z);
  g.lineCap = g.lineJoin = 'round';
  const zug = (L, zu) => {
    L.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](X(v[0]), Y(v[1])));
    if (zu) g.closePath();
  };
  const flaeche = (d, farbe, a = 1) => {
    g.globalAlpha = a;
    g.fillStyle = farbe;
    g.beginPath();
    zug(d.umriss || d.grundriss, true);
    for (const l of d.loecher || []) zug(l, true);
    g.fill('evenodd');
    g.globalAlpha = 1;
  };
  const band = (d, farbe, b, strich) => {
    g.strokeStyle = farbe;
    g.lineWidth = Math.max(1.4 * dpr, b * s);
    g.setLineDash(strich ? strich.map(v => v * dpr) : []);
    g.beginPath();
    zug(d.linie);
    g.stroke();
    g.setLineDash([]);
  };
  function haus(d, eigen) {
    const B = eigen ? F.haus : F.nachbar,
      D = HAEUSER.dachflaechen(d);
    if (!D) flaeche(d, `rgb(${B})`);
    else
      for (const f of D) {
        // the face's normal: how it looks to the light from the north west
        const n = [0, 0, 0];
        f.forEach((a, i) => {
          const b = f[(i + 1) % f.length];
          n[0] += (a[1] - b[1]) * (a[2] + b[2]);
          n[1] += (a[2] - b[2]) * (a[0] + b[0]);
          n[2] += (a[0] - b[0]) * (a[1] + b[1]);
        });
        const l = Math.hypot(...n) || 1,
          k = 0.62 + 0.55 * Math.max(0, (-0.5 * n[0] + 0.5 * n[1] + 0.71 * n[2]) / l);
        g.fillStyle = g.strokeStyle = `rgb(${B.map(v => Math.min(255, Math.round(v * k)))})`;
        g.lineWidth = 0.6;
        g.beginPath();
        zug(f, true);
        g.fill();
        g.stroke();
      }
    g.strokeStyle = eigen ? '#5a2c1d' : '#8d7466';
    g.lineWidth = (eigen ? 1.4 : 0.8) * dpr;
    g.beginPath();
    zug(d.grundriss, true);
    g.stroke();
  }
  const krone = (x, y, r, farbe, a) => {
    g.globalAlpha = a;
    g.fillStyle = farbe;
    g.beginPath();
    g.arc(X(x), Y(y), Math.max(1.5, r * s), 0, 7);
    g.fill();
    g.globalAlpha = 1;
  };
  const einer = (d, eigen) => {
    if (d.typ === 'flaeche') flaeche(d, F.flaeche[d.art] || '#d8d4c2', 0.75);
    else if (d.typ === 'wasser') d.umriss ? flaeche(d, F.wasser) : band(d, F.wasser, d.breite || 1);
    else if (d.typ === 'weg')
      d.umriss ? flaeche(d, F.weg[d.belag] || '#bbb') : band(d, F.weg[d.belag] || '#bbb', d.breite || 1, d.art === 'gleis' && [6, 5]); // prettier-ignore
    else if (d.typ === 'haus') haus(d, eigen);
    else if (d.typ === 'baum' || d.typ === 'strauch') krone(d.x, d.y, d.krone / 2, F[d.typ], 0.72);
    else band(d, F[d.typ], d.typ === 'zaun' ? 0.15 : d.breite || 0.4, d.typ === 'zaun' && [5, 4]);
  };
  for (const k of ['flaechen', 'wege', 'wasser', 'linien', 'haeuser']) for (const d of U[k] || []) einer(d, false);
  for (const [x, y, k] of U.baeume || []) krone(x, y, k / 2, F.baum, 0.55);
  // beyond the property a little paler
  g.fillStyle = 'rgba(244,243,236,.38)';
  g.beginPath();
  g.rect(0, 0, W, H);
  zug(p.grenze, true);
  g.fill('evenodd');
  const REIHE = ['flaeche', 'weg', 'wasser', 'mauer', 'zaun', 'hecke', 'haus', 'strauch', 'baum'];
  for (const d of [...p.bestand].sort((a, b) => REIHE.indexOf(a.typ) - REIHE.indexOf(b.typ))) einer(d, true);
  g.strokeStyle = F.grenze;
  g.lineWidth = 2.2 * dpr;
  g.beginPath();
  zug(p.grenze, true);
  g.stroke();
  // a scale of 20 m and the north
  g.fillStyle = g.strokeStyle = '#23301f';
  g.lineWidth = 2 * dpr;
  g.font = `600 ${12 * dpr}px system-ui, sans-serif`;
  g.beginPath();
  g.moveTo(16 * dpr, H - 16 * dpr);
  g.lineTo(16 * dpr + 20 * s, H - 16 * dpr);
  g.stroke();
  g.fillText('20 m', 16 * dpr, H - 22 * dpr);
  g.fillText('N ↑', W - 40 * dpr, 24 * dpr);
}

function berichte(p, r) {
  liste.textContent = '';
  const tafel = (titel, zeilen) => {
    el('h2', liste, titel);
    const t = el('table', liste);
    for (const [a, b] of zeilen) {
      const z = el('tr', t);
      el('td', z, a);
      el('td', z, String(b));
    }
  };
  const zahl = {};
  for (const d of p.bestand) zahl[d.typ] = (zahl[d.typ] || 0) + 1;
  tafel(T('Auf dem Grundstück'), Object.entries(zahl).map(([k, n]) => [T(NAME[k]), n])); // prettier-ignore
  const U = p.umgebung;
  tafel(T('Drumherum'), [
    [T('Häuser'), U.haeuser.length],
    [T('Bäume'), U.baeume.length],
    [T('Wege'), U.wege.length],
    [T('Gewässer'), U.wasser.length],
    [T('Hecken, Zäune, Mauern'), U.linien.length],
    [T('Flächen'), U.flaechen.length],
  ]);
  const g = p.gelaende;
  if (g) {
    const Z = g.z.map(v => v / 100);
    tafel(T('Gelände'), [
      [T('Höhe über dem Meer'), T('{h} m', { h: Math.round(p.ort.hoehe * 10) / 10 })],
      [T('Unterschied auf dem Grundstück'), T('{h} m', { h: Math.round((Math.max(...Z) - Math.min(...Z)) * 10) / 10 })],
    ]);
  }
  const M = r.messung;
  tafel(T('So lange hat es gedauert'), [
    [T('Zusammen'), T('{s} s', { s: Math.round(M.ms / 100) / 10 })],
    ...Object.entries({ haeuser: 'Häuser', gelaende: 'Gelände', karte: 'Amtliche Karte', osm: 'OpenStreetMap' }).map(([k, n]) => [T(n), M.teile[k] ? T('{s} s', { s: Math.round(M.teile[k] / 100) / 10 }) : T('kommt noch')]),
    [T('Geladen'), T('{m} MB, {n} Anfragen', { m: Math.round(M.bytes / 1e5) / 10, n: M.anfragen })],
    [T('Paket'), T('{k} kB', { k: Math.round(DATEN.groesse(p) / 1000) })],
  ]); // prettier-ignore
  if (r.hinweise.length) {
    el('h2', liste, T('Hinweise'));
    const u = el('ul', liste);
    for (const t of r.hinweise) el('li', u, t);
  }
  el('h2', liste, T('Quellen'));
  for (const s of r.quellen) {
    const z = el('div', liste, `${s.was}: `, { className: 'leise' });
    el('a', z, s.von, { href: s.link, target: '_blank', rel: 'noopener' });
    z.append(`, ${s.lizenz}`);
  }
}

let lauf = null;
async function zeige(k) {
  if (lauf) lauf.abort();
  const ich = (lauf = new AbortController());
  window.PROBE_FERTIG = false;
  window.PROBE = null;
  liste.textContent = '';
  const o = ORTE[k] || ORTE.muster,
    lat = k === 'frei' ? +q.get('lat') : o[1],
    lon = k === 'frei' ? +q.get('lon') : o[2],
    radius = Math.min(300, +q.get('radius') || 120),
    m = k === 'muster' && MUSTER.ort({ lat, lon }),
    grenze = m ? m.grenze : GRENZE,
    ort = { lat, lon, land: o[3] || 'DE' };
  const stelle = r => {
    const L = GRUND.lies(DATEN.paket({ id: 'probe', name: o[0], ort, grenze }, r));
    if (!L.paket) throw new Error(L.fehler.join(' '));
    liste.textContent = '';
    male(L.paket, radius);
    berichte(L.paket, r);
    window.PROBE = { paket: L.paket, ergebnis: r, hinweise: L.hinweise };
    onresize = () => male(L.paket, radius);
  };
  try {
    stelle(
      await DATEN.hole(
        { ort, grenze },
        {
          radius,
          daecher: true,
          abbruch: ich.signal,
          ...(m ? { holen: m.holen } : {}),
          zwischen: r => lauf === ich && stelle(r),
          meldung(t, a) {
            if (lauf !== ich) return;
            balken.style.width = Math.round(a * 100) + '%';
            if (t) sagt.textContent = T(t);
          },
        }
      )
    );
  } catch (e) {
    if (e.art === 'abbruch') return;
    sagt.textContent = T('Das hat nicht geklappt. Bitte noch einmal versuchen.');
    window.PROBE = { fehler: String((e && e.stack) || e) };
  }
  window.PROBE_FERTIG = true;
}
const erst = q.has('lat') ? 'frei' : ORTE[q.get('ort')] ? q.get('ort') : 'muster';
if (erst !== 'frei') wahl.value = erst;
wahl.onchange = () => {
  history.replaceState(null, '', '?ort=' + wahl.value);
  zeige(wahl.value);
};
zeige(erst);
