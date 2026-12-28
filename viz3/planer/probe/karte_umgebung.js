// probe: services about the surroundings that do not answer computers in data centres. In what form do they answer a browser at home? Asked are public parks, each a few times.
//   …/planer/probe/karte_umgebung.html            all          ?nur=bfn,nw   only these
// Every line says what came back, so that the planner can be built for it without guessing. The result stands in window.PROBE_ERGEBNIS (viz3/test/planer_karte_umgebung.py). docs/planer/karte.md
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { T } from '../../src/grund/grund_text.js';
import { OBERFLAECHE } from '../../src/grund/karte/oberflaeche.js';

const PARKS = {
  BW: [48.804, 9.201, 'Rosensteinpark Stuttgart'],
  BY: [48.169, 11.609, 'Englischer Garten München'],
  BE: [52.4972, 13.241, 'Grunewald Berlin'],
  BB: [52.408, 13.093, 'Park Babelsberg'],
  HB: [53.0905, 8.823, 'Bürgerpark Bremen'],
  HH: [53.5965, 10.021, 'Stadtpark Hamburg'],
  HE: [50.148, 8.626, 'Niddapark Frankfurt'],
  MV: [53.622, 11.4187, 'Schlossgarten Schwerin'],
  NI: [52.376, 9.775, 'Eilenriede Hannover'],
  NW: [50.923, 6.905, 'Stadtwald Köln'],
  RP: [50.139, 7.729, 'Loreley'],
  SL: [49.223, 6.955, 'Deutsch-Französischer Garten Saarbrücken'],
  SN: [51.0379, 13.763, 'Großer Garten Dresden'],
  ST: [51.844, 12.42, 'Wörlitzer Park'],
  SH: [54.156, 10.408, 'Schlossgarten Plön'],
  TH: [50.9774, 11.3365, 'Park an der Ilm Weimar'],
};
const F = new URLSearchParams(location.search),
  nur = (F.get('nur') || '').toLowerCase().split(',').filter(Boolean),
  E = (n, o = {}, ...k) => {
    const e = Object.assign(document.createElement(n), o);
    e.append(...k);
    return e;
  },
  eine = s => String(s).replace(/\s+/g, ' ').trim(),
  q = p => new URLSearchParams(p).toString();

// ---------------- asking ----------------
async function hol(url) {
  const t0 = performance.now();
  let r;
  try {
    r = await fetch(url, { signal: AbortSignal.timeout(45000) });
  } catch (e) {
    // (does it answer at all, only not to a page of somebody else?)
    const da = await fetch(url, { mode: 'no-cors', signal: AbortSignal.timeout(20000) }).then(() => 1, () => 0); // prettier-ignore
    throw new Error(da ? 'antwortet, aber nicht für fremde Seiten (CORS)' : 'keine Verbindung (' + e.message + ')');
  }
  const b = await r.arrayBuffer(),
    typ = r.headers.get('content-type') || '',
    text = () => new TextDecoder(/8859-1/.test(typ) ? 'iso-8859-1' : 'utf-8').decode(b);
  return { b, typ, text, ok: r.ok, kurz: `HTTP ${r.status} ${typ.split(';')[0]} ${Math.ceil(b.byteLength / 102.4) / 10} kB ${Math.round((performance.now() - t0) / 100) / 10} s` }; // prettier-ignore
}
const xml = t => new DOMParser().parseFromString(t, 'text/xml'),
  alle = (X, n) => [...X.getElementsByTagNameNS('*', n)],
  kind = (e, n) => (([...e.children].find(c => c.localName === n) || {}).textContent || '').trim(),
  einmal = L => [...new Set(L)],
  // (of a refusal or a page only what it says)
  sagt = t => {
    if (/<html/i.test(t)) {
      const D = new DOMParser().parseFromString(t, 'text/html');
      D.querySelectorAll('style, script').forEach(e => e.remove());
      return eine(D.title + ' ' + D.body.textContent);
    }
    const X = /Exception/.test(t) && xml(t);
    return eine(
      (X && [...alle(X, 'ServiceException'), ...alle(X, 'ExceptionText')].map(e => e.textContent).join(' ')) || t
    );
  };
// what a picture is made of: the share that is painted, its colours, the most frequent first
async function farben(b) {
  const p = await createImageBitmap(new Blob([b])),
    c = new OffscreenCanvas(p.width, p.height).getContext('2d'),
    Z = new Map();
  c.drawImage(p, 0, 0);
  const d = c.getImageData(0, 0, p.width, p.height).data,
    n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    const k = d.slice(i, i + 4).join('/');
    Z.set(k, (Z.get(k) || 0) + 1);
  }
  const L = [...Z].sort((a, c2) => c2[1] - a[1]).slice(0, 4);
  return `${p.width}×${p.height}, ${Z.size} Farben: ${L.map(([k, z]) => `${k} ${Math.round((z / n) * 100)} %`).join(', ')}`;
}
const kasten = ([lat, lon], r) => {
  const [x, y] = GRUNDGEO.merc(lon, lat),
    f = r / Math.cos((lat * Math.PI) / 180);
  return [x - f, y - f, x + f, y + f].map(v => v.toFixed(2)).join();
};
const utm = ([lat, lon], r, zone) => {
  const [e, n] = GRUNDGEO.utm(lon, lat, zone).map(Math.round);
  return [e - r, n - r, e + r, n + r];
};

// ---------------- the four kinds of services ----------------
const WMS = url => ({
  was: async () => {
    const A = await hol(url + q({ SERVICE: 'WMS', REQUEST: 'GetCapabilities', VERSION: '1.3.0' })),
      X = xml(A.text()),
      form = n => alle(X, n).flatMap(e => [...e.children].filter(c => c.localName === 'Format').map(c => c.textContent)); // prettier-ignore
    return `${A.kurz}; Ebenen ${einmal(alle(X, 'Layer').map(e => kind(e, 'Name') + (kind(e, 'Title') !== kind(e, 'Name') ? '=' + kind(e, 'Title') : ''))).filter(s => !s.startsWith('=')).join(' | ').slice(0, 1500)}; Auskunft als ${form('GetFeatureInfo').join(', ')}; SLD ${(alle(X, 'UserDefinedSymbolization')[0] || { getAttribute: () => '?' }).getAttribute('SupportSLD')}; CRS ${einmal(alle(X, 'CRS').map(e => e.textContent)).filter(c => /3857|25832|25833/.test(c)).join()}`; // prettier-ignore
  },
  auskunft: async (ebene, ort, form) => {
    const A = await hol(url + q({ SERVICE: 'WMS', VERSION: '1.3.0', REQUEST: 'GetFeatureInfo', LAYERS: ebene, QUERY_LAYERS: ebene, STYLES: '', CRS: 'EPSG:3857', BBOX: kasten(ort, 50), WIDTH: 101, HEIGHT: 101, I: 50, J: 50, INFO_FORMAT: form, FEATURE_COUNT: 5, FORMAT: 'image/png' })); // prettier-ignore
    return [A, A.text()];
  },
  bild: async (ebene, ort, mehr = {}) => {
    const A = await hol(url + q({ SERVICE: 'WMS', VERSION: '1.3.0', REQUEST: 'GetMap', LAYERS: ebene, STYLES: '', CRS: 'EPSG:3857', BBOX: kasten(ort, 100), WIDTH: 200, HEIGHT: 200, FORMAT: 'image/png', TRANSPARENT: 'TRUE', ...mehr })); // prettier-ignore
    return `${A.kurz}; ${/image/.test(A.typ) ? await farben(A.b) : sagt(A.text()).slice(0, 200)}`;
  },
});
const WFS = url => ({
  was: async () => {
    const A = await hol(url + q({ SERVICE: 'WFS', REQUEST: 'GetCapabilities', VERSION: '2.0.0' })),
      X = xml(A.text()),
      op = alle(X, 'Operation').find(e => e.getAttribute('name') === 'GetFeature'),
      form = op ? alle(op, 'Parameter').filter(e => /outputFormat/i.test(e.getAttribute('name'))).flatMap(e => alle(e, 'Value').map(v => v.textContent)) : []; // prettier-ignore
    return `${A.kurz}; ${alle(X, 'FeatureType').map(e => kind(e, 'Name') + ' ' + kind(e, 'DefaultCRS').split(':').pop()).join(' | ')}; Formate ${form.join(', ')}; höchstens ${alle(X, 'Constraint').filter(e => e.getAttribute('name') === 'CountDefault').map(e => eine(e.textContent)).join()}`; // prettier-ignore
  },
  hol: async (typ, ort, mehr = {}) => {
    const K = utm(ort, 60, 32),
      crs = 'urn:ogc:def:crs:EPSG::25832',
      A = await hol(url + q({ SERVICE: 'WFS', VERSION: '2.0.0', REQUEST: 'GetFeature', TYPENAMES: typ, SRSNAME: crs, BBOX: [...K, crs].join(), COUNT: 5, ...mehr })), // prettier-ignore
      t = A.text();
    if (t.trim()[0] === '{') {
      const j = JSON.parse(t);
      return `${A.kurz}; JSON ${(j.features || []).length} Flächen; ${JSON.stringify(((j.features || [])[0] || {}).properties || j).slice(0, 500)}`;
    }
    const X = xml(t),
      f = [...alle(X, 'member'), ...alle(X, 'featureMember')].map(m => m.firstElementChild).filter(Boolean),
      zahlen = alle(X, 'posList').reduce((n, e) => n + eine(e.textContent).split(' ').length / 2, 0);
    return `${A.kurz}; gefunden ${(X.documentElement || {}).getAttribute ? X.documentElement.getAttribute('numberMatched') : '?'}, geliefert ${f.length}, ${zahlen} Punkte; ${f.length ? [...f[0].children].filter(c => !c.firstElementChild).map(c => c.localName + '=' + eine(c.textContent).slice(0, 60)).join(' | ') : sagt(t).slice(0, 200)}`; // prettier-ignore
  },
});
const REST = url => ({
  was: async () => {
    const A = await hol(url + '?f=json'),
      j = JSON.parse(A.text());
    return `${A.kurz}; ${j.error ? JSON.stringify(j.error) : `${j.currentVersion || ''} kann ${j.capabilities}, Farben ändern ${j.supportsDynamicLayers}; Ebenen ${(j.layers || []).map(l => l.id + '=' + l.name).join(' | ').slice(0, 1200)}`}`; // prettier-ignore
  },
  // exactly as the planner asks the map of the waters: which areas, then a picture of one in one colour
  flaeche: async ort => {
    const K = kasten(ort, 50),
      A = await hol(url + '/identify?' + q({ geometry: K, geometryType: 'esriGeometryEnvelope', sr: 3857, layers: 'all', tolerance: 0, mapExtent: K, imageDisplay: '100,100,96', returnGeometry: false, f: 'json' })), // prettier-ignore
      j = JSON.parse(A.text()),
      L = j.results || [];
    if (!L.length) return `${A.kurz}; ${JSON.stringify(j).slice(0, 200)}`;
    const { layerId: id, layerName, attributes: a } = L[0],
      nr = Object.keys(a).find(k => /objectid/i.test(k)),
      B = await hol(url + '/export?' + q({ bbox: K, bboxSR: 3857, imageSR: 3857, size: '100,100', dpi: 96, format: 'png32', transparent: true, f: 'image', dynamicLayers: JSON.stringify([{ id, source: { type: 'mapLayer', mapLayerId: id }, definitionExpression: `${nr} IN (${a[nr]})`, drawingInfo: { renderer: { type: 'simple', symbol: { type: 'esriSFS', style: 'esriSFSSolid', color: [255, 0, 0, 255], outline: { type: 'esriSLS', style: 'esriSLSNull', color: [0, 0, 0, 0], width: 0 } } } } }]) })); // prettier-ignore
    return `${A.kurz}; ${L.length} Flächen, ${id}=${layerName}: ${JSON.stringify(a).slice(0, 500)}; Bild ${B.kurz} ${/image/.test(B.typ) ? await farben(B.b) : sagt(B.text()).slice(0, 200)}`;
  },
});
const WCS = (url, zone) => ({
  was: async () => {
    const A = await hol(url + q({ SERVICE: 'WCS', REQUEST: 'GetCapabilities', VERSION: '2.0.1' })),
      X = xml(A.text());
    return `${A.kurz}; ${einmal(alle(X, 'CoverageId').map(e => e.textContent)).join(' | ')}; Formate ${einmal(alle(X, 'formatSupported').map(e => e.textContent)).join(', ')}`; // prettier-ignore
  },
  form: async id => {
    const A = await hol(url + q({ SERVICE: 'WCS', REQUEST: 'DescribeCoverage', VERSION: '2.0.1', COVERAGEID: id })),
      X = xml(A.text()),
      h = alle(X, 'Envelope')[0];
    return `${A.kurz}; Achsen ${h ? h.getAttribute('axisLabels') + ' in ' + h.getAttribute('srsName') : '?'}; Zellen ${alle(X, 'offsetVector').map(e => e.textContent.trim()).join(' / ')}; ${alle(X, 'nativeFormat').map(e => e.textContent).join()}`; // prettier-ignore
  },
  // a piece of 60 × 60 m, in its own system or, as the planner asks Brandenburg, in Web Mercator
  stueck: async (id, ort, netz) => {
    const eigen = !netz,
      K = eigen ? utm(ort, 30, zone) : kasten(ort, 30).split(',').map(Number),
      crs = 'http://www.opengis.net/def/crs/EPSG/0/3857',
      A = await hol(url + ['SERVICE=WCS', 'VERSION=2.0.1', 'REQUEST=GetCoverage', 'COVERAGEID=' + id, 'FORMAT=image/tiff', `SUBSET=x(${K[0]},${K[2]})`, `SUBSET=y(${K[1]},${K[3]})`, ...(eigen ? [] : ['SUBSETTINGCRS=' + crs, 'OUTPUTCRS=' + crs, 'SCALESIZE=x(60),y(60)'])].join('&')); // prettier-ignore
    if (!/^(II\*|MM\0)/.test(new TextDecoder('latin1').decode(A.b.slice(0, 4)))) return `${A.kurz}; ${sagt(A.text()).slice(0, 300)}`; // prettier-ignore
    try {
      const { b, h, H } = OBERFLAECHE.tiff(A.b),
        W = [...H].filter(v => v > -900 && v < 9000);
      return `${A.kurz}; ${b}×${h}, ${W.length} Höhen von ${Math.min(...W).toFixed(2)} bis ${Math.max(...W).toFixed(2)} m`;
    } catch (e) {
      return `${A.kurz}; ${e.message}: ${kopf(A.b)}`;
    }
  },
});
// a TIFF the planner cannot read yet: how is it packed?
function kopf(buffer) {
  const v = new DataView(buffer),
    le = v.getUint16(0) === 0x4949,
    an = v.getUint32(4, le),
    N = { 256: 'b', 257: 'h', 258: 'Bit', 259: 'gepackt', 277: 'Kanäle', 278: 'Zeilen', 317: 'Vorhersage', 322: 'Kachel', 339: 'Zahl' }; // prettier-ignore
  return Array.from({ length: v.getUint16(an, le) }, (_, i) => an + 2 + i * 12)
    .filter(o => N[v.getUint16(o, le)])
    .map(
      o =>
        N[v.getUint16(o, le)] + ' ' + (v.getUint16(o + 2, le) === 3 ? v.getUint16(o + 8, le) : v.getUint32(o + 8, le))
    )
    .join(', ');
}

// ---------------- who is asked what ----------------
const LSG = 'Landschaftsschutzgebiete',
  BFN = 'https://geodienste.bfn.de/',
  LUBW = 'https://rips-gdi.lubw.baden-wuerttemberg.de/arcgis/',
  [bfnW, bfnF, bfnR] = [WMS(BFN + 'ogc/wms/schutzgebiet?'), WFS(BFN + 'ogc/wfs/schutzgebiet?'), REST(BFN + 'arcgis/rest/services/bfn_sch/Schutzgebiet/MapServer')], // prettier-ignore
  // (one colour, no hatching: then every pixel says yes or no)
  SLD = `<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld"><NamedLayer><Name>${LSG}</Name><UserStyle><FeatureTypeStyle><Rule><PolygonSymbolizer><Fill><CssParameter name="fill">#ff0000</CssParameter></Fill></PolygonSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`,
  hoehen = (land, zone, ...D) =>
    D.flatMap(([url, wort]) => {
      const S = WCS(url, zone);
      let id = '';
      return [
        [wort, () => S.was().then(t => ((id = (/; ([^\s;|]+)/.exec(t) || [])[1] || ''), t))],
        [wort + ' Form', () => S.form(id)],
        [wort + ' Stück', () => S.stueck(id, PARKS[land])],
        [wort + ' Stück im Netz', () => S.stueck(id, PARKS[land], true)],
      ];
    });
// a WMS nobody knows the layers of: the first that speaks of flood plains or of zones, else the first
const bilder = (vorn, S, ort) => {
  let L = '';
  return [
    [vorn + 'WMS', () => S.was().then(t => ((L = ebene(t)), t))],
    ...['application/geo+json', 'text/plain', 'text/html'].map(f => [
      vorn + 'WMS Auskunft ' + f,
      () => S.auskunft(L, ort, f).then(([A, t]) => `${L}: ${A.kurz}; ${sagt(t).slice(0, 500)}`),
    ]),
    [vorn + 'WMS Bild', () => S.bild(L, ort).then(t => L + ': ' + t)],
  ];
};
function ebene(t) {
  const L = ((/Ebenen (.*?); Auskunft/.exec(t) || [])[1] || '').split(' | ').map(s => s.split('='));
  return (L.find(([n, titel = n]) => /festgesetzt|zone/i.test(titel)) || L.find(([n, titel = n]) => /schwemmung|schutz/i.test(titel)) || L[0])[0]; // prettier-ignore
}
const ST = 'https://www.geodatenportal.sachsen-anhalt.de/wss/service/ST_LVermGeo_';
const DIENSTE = {
  bfn: [
    T('Landschaftsschutzgebiete in allen Ländern (Bundesamt für Naturschutz)'),
    [
      ['WMS', bfnW.was],
      ...['application/geo+json', 'text/plain'].map(f => ['WMS Auskunft ' + f, () => bfnW.auskunft(LSG, PARKS.NI, f).then(([A, t]) => `${A.kurz}; ${sagt(t).slice(0, 700)}`)]), // prettier-ignore
      ['WMS Bild', () => bfnW.bild(LSG, PARKS.NI)],
      ['WMS Bild in einer Farbe', () => bfnW.bild(LSG, PARKS.NI, { SLD_BODY: SLD })],
      ['REST', bfnR.was],
      ['REST Fläche', () => bfnR.flaeche(PARKS.NI)],
      ['WFS', bfnF.was],
      ['WFS Fläche', () => bfnF.hol('bfn_sch_Schutzgebiet:' + LSG, PARKS.NI)],
      ['WFS Fläche als JSON', () => bfnF.hol('bfn_sch_Schutzgebiet:' + LSG, PARKS.NI, { OUTPUTFORMAT: 'GEOJSON' })],
      ['Länder', () => Promise.all(Object.keys(PARKS).map(l => bfnW.auskunft(LSG, PARKS[l], 'application/geo+json').then(([, t]) => `${l} ${(/"[^"]*name[^"]*"\s*:\s*"([^"]+)"/i.exec(t) || [])[1] || (/"features"\s*:\s*\[\s*\]/.test(t) ? '–' : sagt(t).slice(0, 40))}`, e => `${l} ${e.message}`))).then(L => L.join(' | '))], // prettier-ignore
    ],
  ],
  nw: [
    T('Höhe von Bäumen und Hecken in Nordrhein-Westfalen'),
    hoehen('NW', 32, ['https://www.wcs.nrw.de/geobasis/wcs_nw_dom?', 'Oberfläche'], ['https://www.wcs.nrw.de/geobasis/wcs_nw_dgm?', 'Boden']), // prettier-ignore
  ],
  st: [
    T('Höhe von Bäumen und Hecken in Sachsen-Anhalt'),
    hoehen('ST', 32, [ST + 'DOM1_WCS_OpenData/guest?', 'Oberfläche'], [ST + 'DGM1_WCS_OpenData/guest?', 'Boden']),
  ],
  bw: [
    T('Überschwemmungs- und Wasserschutzgebiete in Baden-Württemberg'),
    [
      ['Hochwasser', 'UIS_0100000003900001', [48.5178, 9.052]],
      ['Wasserschutz', 'UIS_0100007500200036_AGGR', [49.529, 8.522]],
    ].flatMap(([wort, was, ort]) => {
      const R = REST(LUBW + `rest/services/wms/${was}/MapServer`);
      return [
        [wort + ' REST', R.was],
        [wort + ' REST Fläche', () => R.flaeche(ort)],
        ...bilder(wort + ' ', WMS(LUBW + `services/wms/${was}/MapServer/WMSServer?`), ort),
      ];
    }),
  ],
  by: [
    T('Überschwemmungsgebiete in Bayern'),
    bilder('', WMS('https://www.lfu.bayern.de/gdi/wms/wasser/ueberschwemmungsgebiete?'), [48.1075, 11.557]),
  ],
};

// ---------------- the page ----------------
document.head.append(E('style', { textContent: `
  body { height: auto; padding: 22px 28px 40px; box-sizing: border-box }
  h1 { font-size: 22px; margin: 0 0 4px } h2 { font-size: 16px; margin: 20px 0 4px } p { margin: 0 0 14px; max-width: 70ch }
  li { font-size: 13px; line-height: 1.45; overflow-wrap: anywhere } ul { margin: 0; padding-left: 18px } .ja { color: #2c6a2c } .nein { color: #b3261e }
  button { font: inherit; font-size: 14px; border: 1px solid #b9b29c; background: #fff; border-radius: 8px; padding: 6px 12px; cursor: pointer }
  button:disabled { color: #7a7566; cursor: default }` })); // prettier-ignore
const aus = (window.PROBE_ERGEBNIS = {}),
  knopf = E('button', { type: 'button', disabled: true, textContent: T('Die Antworten kommen noch …') }),
  text = () => Object.entries(aus).map(([d, A]) => `## ${d}\n${Object.entries(A).map(([s, t]) => `${s}: ${t}`).join('\n')}`).join('\n'); // prettier-ignore
document.body.append(
  E('h1', { textContent: T('Antworten die Dienste für die Umgebung?') }),
  E('p', { textContent: T('Diese Seite fragt amtliche Dienste nach öffentlichen Parks und schreibt auf, in welcher Form sie antworten. Das dauert bis zu einer Minute. Kopier dann das Ergebnis und schick es im Chat.') }), // prettier-ignore
  E('p', {}, knopf)
);
knopf.onclick = () => navigator.clipboard.writeText(aus.text).then(() => (knopf.textContent = T('Kopiert')));
await Promise.all(
  Object.entries(DIENSTE)
    .filter(([d]) => !nur.length || nur.includes(d))
    .map(async ([d, [titel, SCHRITTE]]) => {
      const A = (aus[d] = {}),
        ul = E('ul');
      document.body.append(E('h2', { textContent: titel }), ul);
      for (const [name, tu] of SCHRITTE) {
        const li = E('li', {}, E('b', { textContent: name + ' ' }), '…');
        ul.append(li);
        const [gut, t] = await tu().then(s => [/HTTP 2\d\d|\|/.test(s) && !/Exception|"error"/.test(s), s], e => [false, 'FEHLT ' + (e.message || e)]); // prettier-ignore
        A[name] = t;
        li.lastChild.replaceWith(E('span', { className: gut ? 'ja' : 'nein', textContent: t.length > 260 ? t.slice(0, 260) + ' …' : t })); // prettier-ignore
      }
    })
);
aus.text = text();
knopf.disabled = false;
knopf.textContent = T('Ergebnis kopieren');
window.PROBE_FERTIG = true;
