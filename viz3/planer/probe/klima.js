// probe: climate, soil, plants that suit and boundary distances of a place: …/planer/probe/klima.html        docs/planer/klima.md
//   ?ort=th     one of the public places below (a state's letters)      ?lat=…&lon=…&hoehe=…&land=TH   any place      ?netz=nein   the built-in map only, nobody is asked
// window.PROBE = { klima, boden, liste, recht } once it is done (window.PROBE_FERTIG)
import { T } from '../../src/grund/grund_text.js';
import { KLIMA } from '../../src/grund/klima/klima.js';
import { BODEN } from '../../src/grund/klima/boden.js';
import { PASST } from '../../src/grund/klima/passt.js';
import { RECHT } from '../../src/grund/klima/recht.js';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js';
import { ARTENMEHR } from '../../src/grund/klima/arten_mehr.js';
import alt from '../../extra/pflanzen/dist/gartenplaner/pflanzen.json';

// parks, palace gardens and squares, one in each state: nobody's home
const ORTE = {
  bw: ['Schlossgarten Schwetzingen', 49.3838, 8.5703, 101],
  by: ['Hofgarten München', 48.1431, 11.5797, 516],
  be: ['Schlossgarten Charlottenburg', 52.5217, 13.2957, 32],
  bb: ['Park Sanssouci, Potsdam', 52.4037, 13.0386, 35],
  hb: ['Bürgerpark Bremen', 53.0893, 8.8189, 4],
  hh: ['Jenischpark Hamburg', 53.5531, 9.8655, 20],
  he: ['Karlsaue Kassel', 51.3056, 9.4987, 140],
  mv: ['Schlossgarten Schwerin', 53.6228, 11.4192, 40],
  ni: ['Herrenhäuser Gärten Hannover', 52.3916, 9.6976, 51],
  nw: ['Schlosspark Brühl', 50.8277, 6.9087, 62],
  rp: ['Palastgarten Trier', 49.7521, 6.6437, 137],
  sl: ['Schlossgarten Saarbrücken', 49.2312, 6.9906, 205],
  sn: ['Zwinger Dresden', 51.0531, 13.7338, 113],
  st: ['Schlosspark Wörlitz', 51.8437, 12.4206, 62],
  sh: ['Schlossgarten Eutin', 54.1374, 10.6183, 33],
  th: ['Park an der Ilm, Weimar', 50.9776, 11.3353, 208],
};
document.head.appendChild(document.createElement('style')).textContent = `
  :root { color-scheme: light }
  * { box-sizing: border-box }
  body { margin: 0; height: 100vh; display: grid; grid-template-columns: 312px minmax(0, 1fr) 316px; background: #f4f3ec; color: #23301f; font: 14px/1.42 system-ui, "Segoe UI", Roboto, sans-serif }
  body > * { padding: 14px 16px; overflow: auto; min-width: 0 } main { background: #fbfaf5; border: solid #d9d6c8; border-width: 0 1px }
  h1 { font-size: 18px; margin: 0 0 8px } h2 { font-size: 13px; margin: 14px 0 5px } p { margin: 0 0 5px }
  select, button { font: inherit; padding: 5px 8px; border: 1px solid #b9b6a6; border-radius: 6px; background: #fff; color: inherit } select { width: 100% } button { cursor: pointer }
  button:focus-visible, select:focus-visible, a:focus-visible { outline: 2px solid #3f6b3a; outline-offset: 1px }
  .zone { display: flex; gap: 10px; align-items: baseline } .zone b { font-size: 30px; line-height: 1.1; color: #3f6b3a }
  table { border-collapse: collapse; width: 100%; font-size: 11.5px; font-variant-numeric: tabular-nums } td, th { text-align: right; padding: 1px 0 1px 3px; font-weight: 400; letter-spacing: -.02em } th { color: #5d6a57 }
  .wahl { display: flex; gap: 4px; flex-wrap: wrap } .wahl button { padding: 3px 8px; font-size: 13px } .wahl button[aria-pressed=true] { background: #3f6b3a; color: #fff; border-color: #3f6b3a }
  .leise { color: #5d6a57; font-size: 12.5px } a { color: #3f6b3a }
  .kopf { display: flex; gap: 6px; align-items: center; margin-bottom: 8px } .kopf h1 { margin: 0 auto 0 0 }
  ol { list-style: none; margin: 0; padding: 0 } li { padding: 5px 0; border-top: 1px solid #e6e3d6; display: grid; grid-template-columns: 172px 1fr; gap: 10px }
  .hinweis { border-left: 3px solid #b9b6a6; padding: 2px 0 2px 9px; margin: 0 0 8px; font-size: 13px } .hinweis.zu-nah, .hinweis.genehmigung { border-color: #b4531f } .hinweis.offen { border-color: #c49a2a } .hinweis.vorbehalt { color: #5d6a57 }`;
const el = (art, eltern, text, o = {}) => {
  const e = eltern.appendChild(document.createElement(art));
  if (text) e.textContent = text;
  return Object.assign(e, o);
};
const q = new URLSearchParams(location.search),
  links = el('aside', document.body),
  mitte = el('main', document.body),
  rechts = el('section', document.body);
const alle = [...alt.arten, ...ARTENNEU.arten.map(p => ({ ...p, ...ARTENNEU.mehr[p.id] })), ...ARTENMEHR.arten];
const frei = q.has('lat') ? ['Eigener Ort', +q.get('lat'), +q.get('lon'), +(q.get('hoehe') || 0)] : null;
let land = (q.get('land') || (ORTE[(q.get('ort') || '').toLowerCase()] ? q.get('ort') : 'th')).toUpperCase(),
  licht = 'sonne',
  zeige = 'ja',
  klima = null,
  boden = { art: 'lehm', ph: null },
  antworten = {},
  runde = 0;

function links_() {
  links.textContent = '';
  el('h1', links, T('Klima und Boden'));
  const s = el('select', links);
  if (frei) el('option', s, T(frei[0]), { value: '' });
  for (const [k, o] of Object.entries(ORTE))
    el('option', s, T(o[0]), { value: k, selected: !frei && k === land.toLowerCase() });
  s.onchange = () => (location.search = `?ort=${s.value}${q.has('netz') ? '&netz=' + q.get('netz') : ''}`);
  if (!klima) return void el('p', links, T('Klima wird geholt …'), { className: 'leise' });
  const z = el('p', links, '', { className: 'zone', style: 'margin-top:10px' });
  el('b', z, klima.zone);
  el('span', z, T('Winterhärtezone'));
  for (const t of KLIMA.saetze(klima).slice(1)) el('p', links, t);
  const t = el('table', links);
  for (const [name, W] of [
    ['', Array.from({ length: 12 }, (_, m) => KLIMA.monat(m + 1)[0])],
    ['mm', klima.regen],
    ['h', klima.sonne.map(v => v.toFixed(1).replace('.', ','))],
  ]) {
    // prettier-ignore
    const r = el('tr', t);
    el('th', r, name, { style: 'text-align:left' });
    for (const v of W) el(name ? 'td' : 'th', r, String(v));
  }
  el('p', links, T('Regen im Monat, Sonnenstunden am Tag. Quelle: {q}.', { q: klima.quelle }) + (klima.hinweis ? ' ' + klima.hinweis : ''), { className: 'leise' }); // prettier-ignore
  el('h2', links, T('Dein Boden'));
  for (const f of BODEN.FRAGEN) {
    el('p', links, f.tun + ' ' + f.frage, { className: 'leise', style: 'margin:7px 0 3px' });
    const w = el('div', links, '', { className: 'wahl' });
    for (const a of f.antworten) {
      const b = el('button', w, a.text, { type: 'button' });
      b.dataset.antwort = f.id + ':' + a.id;
      b.setAttribute('aria-pressed', antworten[f.id] === a.id);
      b.onclick = () => {
        antworten = { ...antworten, [f.id]: a.id };
        boden = { ph: boden.ph, ...(BODEN.ausAntworten(antworten) || boden) };
        male();
      };
    }
  }
  const b = BODEN.ART[boden.art];
  el('p', links, `${b.name}. ${b.text} ${b.tun}`, { style: 'margin-top:9px' });
  if (boden.hinweis) el('p', links, boden.hinweis, { className: 'leise' });
}
function mitte_() {
  mitte.textContent = '';
  if (!klima) return [];
  const L = PASST.liste(alle, { klima, boden, licht }),
    k = el('div', mitte, '', { className: 'kopf' }),
    knopf = (eltern, text, an, tun) => {
      const b = el('button', eltern, text, { type: 'button', onclick: tun });
      b.setAttribute('aria-pressed', an);
      return b;
    };
  el('h1', k, T('Was hier wächst'));
  const w = el('div', k, '', { className: 'wahl' });
  for (const [l, n] of [['sonne', 'Sonne'], ['halbschatten', 'Halbschatten'], ['schatten', 'Schatten']]) knopf(w, T(n), licht === l, () => ((licht = l), male())); // prettier-ignore
  const v = el('div', mitte, '', { className: 'wahl', style: 'margin-bottom:8px' });
  for (const [p, n] of [['ja', 'Passt'], ['knapp', 'Geht mit Mühe'], ['nein', 'Passt nicht']]) knopf(v, `${T(n)}: ${L.filter(r => r.passt === p).length}`, zeige === p, () => ((zeige = p), male())); // prettier-ignore
  const o = el('ol', mitte);
  for (const r of L.filter(x => x.passt === zeige)) {
    const li = el('li', o);
    el('b', li, r.name);
    el('span', li, r.warum);
  }
  return L;
}
function rechts_() {
  rechts.textContent = '';
  el('h1', rechts, T('Abstand zur Grenze'));
  const alles = {};
  for (const [titel, o] of [
    ['Rotbuche, 2 m vor der Grenze', { ding: alt.arten.find(p => p.id === 'rotbuche'), abstand: 2 }],
    ['Hecke, 1,80 m hoch, 0,30 m vor der Grenze', { ding: 'hecke', hoehe: 1.8, abstand: 0.3 }],
    [
      'Gartenhaus 4 × 3 m, 1 m vor der Grenze',
      { ding: 'schuppen', hoehe: 2.4, laenge: 4, flaeche: 12, raum: 30, abstand: 1 },
    ],
  ]) {
    el('h2', rechts, T(titel));
    alles[titel] = RECHT.hinweise(land, o);
    for (const h of alles[titel].slice(0, -1)) {
      const p = el('p', rechts, h.text + ' ', { className: 'hinweis ' + h.art });
      el('a', p, h.paragraf || T('Quelle'), { href: h.link, target: '_blank', rel: 'noopener' });
    }
  }
  el('p', rechts, RECHT.hinweise(land, { ding: 'baum' }).at(-1).text, { className: 'hinweis vorbehalt' });
  return alles;
}
function male() {
  const y = links.scrollTop;
  links_();
  links.scrollTop = y;
  window.PROBE = { klima, boden, liste: mitte_(), recht: rechts_(), land, runde: ++runde };
}
male();
(async () => {
  const [, lat, lon, hoehe] = frei || ORTE[land.toLowerCase()],
    ort = { lat, lon, hoehe },
    netz = q.get('netz') !== 'nein';
  klima = netz ? await KLIMA.hole(ort) : KLIMA.schaetze(ort);
  male();
  const b = netz ? await BODEN.vorschlag(ort) : null;
  if (b && !BODEN.ausAntworten(antworten)) boden = b;
  male();
  window.PROBE_FERTIG = true;
})();
