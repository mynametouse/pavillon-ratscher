// planer: a new property (…/planer/neu.html): choose the place, take or draw the border, look at what was found. Bundled by bauen.sh; the packet: src/grund/grund_schema.js
// The map and everything on it: src/grund/karte/ (docs/planer/karte.md). What comes after the border: weiter.js.
//   …/planer/neu.html#ort=52.4042,13.0385,18   opens there          #suche=<place or address>   looks for it (typed on the first page)
//   …/planer/neu.html?aendern=<id>   „Grenze ändern“: a garden of the shelf (ablage/gaerten.js) on the map once more, one button takes the new border over
//   …/planer/neu.html?g=<id>         „Haus, Bäume, Wege ändern“: the same, what stands there. Whatever is planned stays (docs/planer/aendern.md, src/grund/ablage/aendern_rein.js)
import './stil.css';
import { SAVE } from '../src/core/save.js';
import { GBFORM } from '../src/gbau/gb_form.js';
import { ABLAGE } from '../src/grund/ablage/ablage.js';
import { AENDERN } from '../src/grund/ablage/aendern_rein.js';
import { RAUM } from '../src/grund/ablage/raum.js';
import { GELAENDE } from '../src/grund/daten/gelaende.js';
import { NETZ } from '../src/grund/daten/netz.js';
import { GRUNDGEO } from '../src/grund/grund_geo.js';
import { GRUND } from '../src/grund/grund_schema.js';
import { T } from '../src/grund/grund_text.js';
import { KARTE } from '../src/grund/karte/karte.js';
import { ADRESSE } from '../src/grund/karte/adresse.js';
import { LAND } from '../src/grund/karte/laender.js';
import { LUFTBILD } from '../src/grund/karte/luftbild.js';
import { SUCHE } from '../src/grund/karte/suche.js';
import { FLUR } from '../src/grund/karte/flurstuecke.js';
import { GRENZE } from '../src/grund/karte/grenze.js';
import { HERKUNFT } from '../src/grund/karte/herkunft.js';
import { KLEINKARTE } from '../src/grund/karte/kleingartenkarte.js';
import { SCHREBER } from '../src/grund/karte/schreber.js';
import { NAMEN } from '../src/grund/karte/namen.js';
import { VORHOLEN } from './vorholen.js';
import { WEITER } from './weiter.js';
import { PROGRAMMEVOR } from './programme_vor.js';

document.title = T('Gartenplaner für dein Grundstück');
const $ = id => document.getElementById(id);
// a little helper instead of a library: el('p', { class: 'leise' }, 'text', child …)
function el(name, eig = {}, ...kinder) {
  const e = document.createElement(name);
  for (const [k, v] of Object.entries(eig)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kinder.filter(k => k != null && k !== false));
  return e;
}

// ---------------- what is kept between two visits: where the person was and the border as far as it is ----------------
// (a garden that is changed has nothing to do with it: the new one somebody was busy with waits as it is)
const WUNSCH = new URLSearchParams(location.search),
  AENDERE = WUNSCH.get('aendern') || WUNSCH.get('g') || '';
const MERK = SAVE.key('pav-karte-v1', { owner: 'planer', kind: 'json', def: null, check: s => !!s && s.v === 1 });
const zuletzt = (!AENDERE && SAVE.get(MERK)) || {},
  aendern = id => 'neu.html?g=' + encodeURIComponent(id);
// the last one is on the shelf by now (fertig: its name there), so the next one begins with nothing of it. Who comes back with the browser's „Back“ wants to put something right in it
const alt = zuletzt.fertig ? { namen: zuletzt.namen } : zuletzt;
if (
  zuletzt.fertig &&
  (performance.getEntriesByType('navigation')[0] || {}).type === 'back_forward' &&
  (await ABLAGE.lies(zuletzt.fertig).catch(() => null))
) {
  location.replace(aendern(zuletzt.fertig));
  await new Promise(() => {}); // (this page is not needed any more)
}
const S = {
  schritt: 1,
  ort: '',
  bundesland: null,
  name: alt.name || '',
  id: alt.id || 'g' + Date.now().toString(36),
  paket: null,
  alt: null, // the garden whose border is being changed
  neu: null, // … and the same with its new border
};
// a name belongs to its property and a town to where it was found, not to the browser: [lon, lat] of the middle of the border, [lon, lat, so many metres around it]
S.bei = alt.bei || null;
S.ort = alt.ortName || '';
S.ortBei = alt.ortBei || null;

// ---------------- „Grundstück ändern“: a garden that is planned in already ----------------
// S.alt: the garden as it was kept (AENDERN.auf), S.gefunden: the same with what was put right on this visit so far
async function vomRegal() {
  await RAUM.heim().catch(() => {}); // (left in a hurry, the 3D garden has not brought its last changes onto the shelf yet)
  const p = GRUND.lies((await ABLAGE.lies(AENDERE).catch(() => null)) || {}).paket;
  if (!p) return T('Dieser Garten liegt nicht in diesem Browser. Ein Garten bleibt in dem Browser, in dem er geplant wurde.'); // prettier-ignore
  if (GRUND.erfunden(p)) return T('Dieses Grundstück ist erfunden. Es liegt auf keiner Karte, darum lässt es sich hier nicht ändern.'); // prettier-ignore
  S.alt = S.gefunden = AENDERN.auf(p);
  S.id = p.id;
  S.name = p.name;
  document.title = T('Grundstück ändern') + ' · ' + p.name;
  return '';
}
const nichts = AENDERE ? await vomRegal() : ''; // why there is nothing to change
const zurueckIn3D = () => location.assign('garten.html?g=' + encodeURIComponent(AENDERE));

const ausHash = () => {
  const m = location.hash.match(/ort=(-?[\d.]+),(-?[\d.]+)(?:,([\d.]+))?/);
  return m && { ort: [+m[2], +m[1]], zoom: +(m[3] || 18) };
};
const hash = AENDERE ? null : ausHash();
const anfang = hash
  ? hash
  : S.alt
    ? { ort: [S.alt.ort.lon, S.alt.ort.lat], zoom: 19 }
    : alt.karte
      ? { ort: [alt.karte.lon, alt.karte.lat], zoom: alt.karte.zoom }
      : { ort: [10.35, 51.1], zoom: 5.9 };
const linien = FLUR.lage(), // (only Bavaria has them as a picture)
  karte = KARTE.baue($('bild'), { ...anfang, lagen: [linien] }),
  namen = NAMEN.baue(karte, { an: alt.namen !== false }), // (before the border: that lies on top)
  sammler = FLUR.sammler(),
  grenze = GRENZE.baue(karte, {
    sammler,
    schreber: SCHREBER,
    start: !hash && alt.grenze && alt.grenze.P ? alt.grenze : null,
  });
if (S.alt) {
  grenze.bisher(S.alt.ort, S.alt.grenze, S.alt.ort.bundesland);
  if (HERKUNFT.gezeichnet(S.alt.quellen)) grenze.art('zeichnen');
}
const mitteVon = k => k && [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2];
if (S.name) S.bei = S.bei || mitteVon(grenze.kasten()); // (kept before it was noted)
const NAH = GRENZE.AB_FLUR; // from here on a single property can be seen
let sichern = 0,
  drin = '', // its name on the shelf, as soon as it is there
  eigene = false; // has there been a border on this visit? (a link to a place must not wipe out the one kept from last time)
function merke() {
  if (AENDERE || drin) return;
  clearTimeout(sichern);
  sichern = setTimeout(() => {
    const g = grenze.stand();
    eigene = eigene || g.P.length > 0;
    SAVE.set(MERK, { v: 1, id: S.id, name: S.name, bei: S.bei, ortName: S.ort, ortBei: S.ortBei, karte: karte.ort(), namen: namen.an(), grenze: g.P.length ? { o: g.o, P: g.P, zu: g.zu, S: g.S, hand: g.hand, art: g.art } : (!eigene && alt.grenze) || null }); // prettier-ignore
  }, 400);
}

// into the garden: it lies on the shelf now, what was kept for the next visit has done its work
async function ab(p) {
  const w = await WEITER.hinein(p);
  if (w) return w;
  clearTimeout(sichern);
  drin = p.id;
  if (!AENDERE) SAVE.set(MERK, { v: 1, fertig: p.id, namen: namen.an() }); // (else a new garden somebody was busy with waits meanwhile)
  return '';
}
// (kept whole by the browser, the page is there again as it was left, and would write the garden once more, without anything planned in it)
addEventListener('pageshow', e => e.persisted && drin && location.replace(aendern(drin)));

// ---------------- the panel ----------------
const tafel = $('tafel');
const feld = el('input', { type: 'text', name: 'q', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search', placeholder: T('Ort oder Adresse'), 'aria-label': T('Ort, Adresse oder Koordinaten') }), // prettier-ignore
  treffer = el('ul', { class: 'treffer' }),
  sucheSagt = el('p', { class: 'meldung', hidden: true, role: 'status' }),
  suchKnopf = el('button', { type: 'submit' }, T('Suchen')),
  kasten = el('div', { class: 'suche' }, el('form', { role: 'search', onsubmit: e => (e.preventDefault(), suche()) }, feld, suchKnopf), sucheSagt, treffer), // prettier-ignore
  rolle = el('div', { class: 'rolle' }),
  unten = el('div', { class: 'unten' });
tafel.append(kasten, rolle, unten);
const sag = (wo, text, rot) => {
  wo.hidden = !text;
  wo.textContent = text || '';
  wo.classList.toggle('rot', !!rot);
};
let suchLauf = 0,
  gefunden = []; // what the list shows
async function suche() {
  const q = feld.value.trim(),
    lauf = ++suchLauf;
  if (!q) return feld.focus();
  sag(sucheSagt, '');
  treffer.replaceChildren();
  suchKnopf.disabled = true;
  suchKnopf.textContent = T('Sucht …');
  try {
    const L = await SUCHE.finde(q);
    if (lauf !== suchLauf) return;
    if (!L.length) return sag(sucheSagt, SUCHE.anlage(q) ? T('Diese Gartenanlage finde ich nicht. Versuch es mit der Straße davor, oder nur mit dem Ort.') : T('Dazu finde ich in Deutschland und Italien nichts. Prüf die Schreibweise, oder versuch es nur mit dem Ort.')); // prettier-ignore
    if (L[0].art !== 'koordinaten') karte.quelle('suche', [SUCHE.QUELLE]);
    gefunden = L;
    treffer.hidden = false;
    treffer.replaceChildren(
      // (one other place stands there by itself, several wait behind one line: neuZwei)
      el('li', { class: 'oder' }, el('span', {}, T('Oder war dieser Ort gemeint?')), el('button', { type: 'button', 'aria-expanded': 'false', onclick: e => e.currentTarget.setAttribute('aria-expanded', String(treffer.classList.toggle('auf'))) }, T('Oder war ein anderer Ort gemeint?'))), // prettier-ignore
      ...L.map(
        t =>
        el('li', {}, el('button', { type: 'button', onclick: e => hin(t, e.currentTarget, q) }, el('b', {}, t.name), el('small', {}, t.dazu))) // prettier-ignore
      )
    );
    treffer.classList.remove('auf', 'knapp');
    hin(L[0], treffer.querySelector('li:not(.oder) button'), q);
  } catch (e) {
    if (lauf === suchLauf) sag(sucheSagt, e.message);
  } finally {
    if (lauf === suchLauf) {
      suchKnopf.disabled = false;
      suchKnopf.textContent = T('Suchen');
    }
  }
}
let hinLauf = 0;
async function hin(t, knopf, getippt = '') {
  const lauf = ++hinLauf;
  grenze.nimmAdresse(null); // (what the search before was still waiting for)
  sag(sucheSagt, '');
  treffer.querySelectorAll('[aria-current]').forEach(b => b.removeAttribute('aria-current'));
  if (knopf) knopf.setAttribute('aria-current', 'true');
  // the others stay on offer while the choice is only the planner's (neuZwei); not the shop in the same house
  const hier = q =>
    Math.hypot(...GRUNDGEO.meter(t, q.lon, q.lat)) < (q.strasse === t.strasse && q.nr === t.nr ? 150 : 25);
  if (knopf)
    treffer.querySelectorAll('li:not(.oder)').forEach((li, i) => li.classList.toggle('hier', hier(gefunden[i])));
  S.ort = t.ort || '';
  S.ortBei = [t.lon, t.lat, t.zoom >= NAH ? 400 : 0]; // (a village ends somewhere, and its neighbour begins)
  S.bundesland = t.bundesland;
  const dienst = LAND.dienste(t.lon, t.lat, 1)[0];
  sag(sucheSagt, [
    t.statt && T('„{strasse}“ finde ich auf keiner Karte. Hier ist {ort}, such dein Grundstück auf dem Bild.', { strasse: t.statt, ort: t.name }), // prettier-ignore
    !dienst && t.land === 'IT' && T('In Italien gibt es Luftbild und Flurstücke hier bisher nur für Sizilien. Anderswo zeichnest du deine Grenze selbst auf der Karte.'), // prettier-ignore
    !dienst && t.land !== 'IT' && T('Dieser Ort liegt weder in Deutschland noch in Italien. Luftbild und Grenzen gibt es hier noch nicht.'), // prettier-ignore
    dienst === 'SIZ' && T('Das Luftbild von Sizilien ist von 2012 oder 2013. Was seitdem gebaut oder gepflanzt wurde, fehlt darauf.'), // prettier-ignore
  ].filter(Boolean).join(' ')); // prettier-ignore
  if (karte.modus() === 'karte') karte.modus('luftbild');
  // a house number: the surveying office has a point of its own for it (adresse.js). Where OpenStreetMap knows only the street, that one leads to the house
  const nr = FLUR.LAND[t.bundesland] || dienst === 'SIZ' ? ADRESSE.gemeint(t.nr, ADRESSE.getippt(getippt, t.strasse)) : '', // prettier-ignore
    punkt =
      nr && dienst !== 'SIZ'
        ? ADRESSE.finde({ lon: t.lon, lat: t.lat, strasse: t.strasse, nr, weit: t.haus ? 250 : 1200 })
        : null,
    bis = ms => Promise.race([punkt, new Promise(ok => setTimeout(ok, ms))]);
  let amt = nr && !t.haus ? await bis(4000) : null;
  if (lauf !== hinLauf) return;
  const [ort, zoom] = amt ? [[amt.lon, amt.lat], 19] : [[t.lon, t.lat], t.zoom];
  karte.nadel(zoom >= NAH ? ort : null); // (a village needs none)
  if (nr && (amt || t.haus)) grenze.holeUm(...ort); // (on the way there already)
  await karte.zeige(...ort, zoom, { reise: true });
  if (lauf !== hinLauf || S.schritt > 2) return;
  zeig(karte.ort().zoom >= NAH ? 2 : 1);
  // another place, another property: an address would not be taken and no line begun with the old border there. A house that is known by its number need not be far: two streets on is enough
  if (grenze.abstand(ort) > (nr && (amt || t.haus) ? 40 : zoom >= NAH ? 300 : 5000)) grenze.woanders();
  // (nothing there to click on; whoever chose to draw by hand keeps it, here and at the next place)
  if (!grenze.stand().P.length) {
    if (!dienst && grenze.art() === 'klick') ((S.nurHand = true), grenze.art('zeichnen'));
    else if (dienst && S.nurHand) ((S.nurHand = false), grenze.art('klick'));
  }
  if (!nr) return;
  if (t.haus) amt = await bis(4000);
  if (lauf !== hinLauf || S.schritt !== 2 || grenze.art() !== 'klick' || !unberuehrt() || grenze.stand().wartet) return;
  if (!amt && !t.haus) return sag(sucheSagt, T('Die Hausnummer {nr} finde ich nicht, nur die Straße. Such dein Haus auf dem Bild und klick es an.', { nr })); // prettier-ignore
  // the parcels of the address are taken as a first guess, one click takes each away again
  if (grenze.stand().P.length) grenze.leere();
  geraten = amt ? [amt.lon, amt.lat] : ort;
  karte.nadel(geraten);
  grenze.nimmAdresse({ lon: geraten[0], lat: geraten[1], strasse: t.strasse, nr, amtlich: !!amt });
}
// no border yet, or only the one that was guessed from an address: the next address may guess anew
let geraten = null; // the place of a guess that is on its way: when it is there, all of it is shown
function unberuehrt() {
  const g = grenze.stand();
  return !g.P.length || !!g.adresse;
}

const zuSehen = ([w, s, o, n]) => {
  const [x0, y0] = karte.aufBild([w, n]),
    [x1, y1] = karte.aufBild([o, s]),
    r = karte.el.getBoundingClientRect();
  return x1 > 0 && y1 > 0 && x0 < r.width && y0 < r.height;
};
// a parcel larger than the picture (a castle's garden): step back until its whole border is seen, never nearer; not when the person has moved on to another place
function ganzImBild(ort) {
  const [w, s, o, n] = grenze.kasten(),
    [x0, y0] = karte.aufBild([w, n]),
    [x1, y1] = karte.aufBild([o, s]),
    [x, y] = karte.aufBild(ort),
    r = karte.el.getBoundingClientRect();
  if (x < 0 || y < 0 || x > r.width || y > r.height) return;
  if (schmal()) return void karte.passe([w, s, o, n], { rand: RAND(), hoechstens: 20 }); // (so small a picture: as large as it goes)
  if (Math.min(x0, y0, r.width - x1, r.height - y1) < 20)
    karte.passe([w, s, o, n], { rand: 70, hoechstens: karte.ort().zoom });
}
// The guess from an address is there. A large parcel may be a whole colony of allotments, and nobody’s garden is that large: then nothing is chosen, the map goes near enough to see the single gardens, and
// one clicks one’s own (a tester’s way on a phone, 2.1.2027: 46,000 m² were taken, each garden in it ten points wide). Any other parcel is shown whole
async function zeigGeraten(ort) {
  const g = grenze.stand(),
    bald = new Promise(ok => setTimeout(ok, 2500)),
    k = KLEINKARTE.gross(g.flaeche) && (await Promise.race([frageKolonie(g), bald]));
  if (S.schritt !== 2 || grenze.stand().S !== g.S) return; // (the person has gone on by now)
  if (!k) return ganzImBild(ort);
  grenze.leere();
  hierIst.set(genau(...ort), true);
  karte.nadel(ort);
  karte.zeige(...ort, schmal() ? 18.4 : 19, { reise: true });
}
// what lies on the picture at its edges, with the lengths that stand beside the border: on a phone the switches above and the two buttons for the zoom (Falko, 2.1.2027: the way on a phone)
const schmal = () => karte.el.clientWidth < 560,
  RAND = () => (schmal() ? { l: 36, r: 68, t: 74, b: 42 } : 70);

// ---------------- the four steps ----------------
const SCHRITTE = AENDERE
  ? [[2, T('Grenze')], [3, T('Haus, Bäume, Wege')]] // prettier-ignore
  : [T('Wo?'), T('Welches Grundstück?'), T('Das habe ich gefunden'), T('Hineingehen')].map((t, i) => [i + 1, t]);
let teil = null; // the step of somebody else that is showing
function zeig(n) {
  if (teil && teil.alles) S.gefunden = teil.paket(); // (what was set and put right there is still there when somebody has looked at the border once more)
  if (teil && teil.weg) teil.weg();
  teil = null;
  rolle.classList.remove('voll');
  S.schritt = n;
  tafel.dataset.schritt = n;
  kasten.hidden = n > 2 || !!AENDERE;
  grenze.an(n === 2 || (n > 2 && 'zeigen'));
  linien.an = n < 3;
  $('schritte').replaceChildren(
    ...SCHRITTE.map(([nr, t], i) => {
      const da = nr === n,
        offen = nr < n || (nr === 2 && n === 1) || !!S.alt,
        geh = () => (S.alt && S.schritt === 2 ? fertig() : zeig(nr)); // (a border that was changed is taken along)
      return el('li', { class: nr < n ? 'fertig' : null }, el('button', { type: 'button', 'aria-current': da ? 'step' : null, disabled: !offen && !da, onclick: () => nr !== S.schritt && geh() }, el('i', {}, String(i + 1)), el('span', {}, t))); // prettier-ignore
    })
  );
  rolle.scrollTop = 0;
  ({ 1: schritt1, 2: schritt2, 3: schritt3, 4: schritt4 })[n]();
}
function schritt1() {
  // (a town or a village was found: the rest of the way is on the picture)
  const da = treffer.querySelector('[aria-current]');
  rolle.replaceChildren(
    el('h1', {}, T('Wo liegt dein Garten?')),
    el('p', {}, da ? T('Klick auf dem Bild dorthin, wo dein Garten liegt. Dann kommt es näher.') : T('Gib deine Adresse ein. Bei einem Schrebergarten reicht der Name der Anlage mit dem Ort.')), // prettier-ignore
    el('p', { class: 'leise' }, matchMedia('(pointer: coarse)').matches ? T('Du kannst auch in der Karte suchen: Ein Finger verschiebt sie, zwei Finger holen sie näher.') : T('Du kannst auch in der Karte suchen: Ziehen verschiebt sie, das Mausrad holt sie näher. Koordinaten gehen ebenso, zum Beispiel 50,9787 11,0328.')), // prettier-ignore
    el('ul', { class: 'proben' }, el('li', {}, T('Zum Ausprobieren:')), ...PROBEN.map(p => el('li', {}, el('button', { type: 'button', onclick: () => hin(p) }, p.name)))), // prettier-ignore
    el('p', { class: 'leise' }, T('Die Suche fragt OpenStreetMap, die Bilder kommen von den Ämtern der Länder und der Region Sizilien. Deine Grenze bleibt in diesem Browser.')) // prettier-ignore
  );
  unten.replaceChildren();
}
// public places to try it with
const PROBEN = [
  { name: T('Park Sanssouci in Potsdam'), ort: 'Potsdam', bundesland: 'BB', lat: 52.4036, lon: 13.0386, zoom: 17.6 },
  { name: T('Großer Garten in Dresden'), ort: 'Dresden', bundesland: 'SN', lat: 51.0379, lon: 13.763, zoom: 17.6 },
  { name: T('Park an der Ilm in Weimar'), ort: 'Weimar', bundesland: 'TH', lat: 50.9737, lon: 11.3358, zoom: 17.6 },
  { name: T('Botanischer Garten in Palermo'), ort: 'Palermo', land: 'IT', bundesland: null, lat: 38.1125, lon: 13.3733, zoom: 17.6 }, // prettier-ignore
];

// step 2: the border. The panel is built once and then only changes its numbers, so that nothing jumps while a point is being dragged
let zwei = null;
const zahl = v => T('{v}', { v: v < 100 ? Math.round(v * 10) / 10 : Math.round(v) });
function schritt2() {
  const satz = el('p', { class: 'satz' }),
    meldung = el('p', { class: 'meldung', hidden: true, role: 'status' }),
    flaeche = el('dd', {}),
    umfang = el('dd', {}),
    herkunft = el('p', { class: 'herkunft' }),
    kolonie = el('p', { class: 'herkunft', 'data-art': 'achtung', hidden: true }),
    masse = el('dl', { class: 'masse' }, el('div', {}, el('dt', {}, T('Fläche')), flaeche), el('div', {}, el('dt', {}, T('Umfang')), umfang)), // prettier-ignore
    stuecke = el('ul', { class: 'stuecke' }),
    knopf = (text, tu) => el('button', { type: 'button', onclick: tu }, text),
    K = {
      klick: knopf(T('Anklicken'), () => grenze.art('klick')),
      zeichnen: knopf(T('Selbst zeichnen'), () => grenze.art('zeichnen')),
      zurueck: knopf(T('Rückgängig'), () => grenze.zurueck()),
      vor: knopf(T('Wiederholen'), () => grenze.vor()),
      punkt: knopf(T('Punkt löschen'), () => grenze.loesche()),
      neu: knopf(T('Neu anfangen'), () => grenze.leere()),
    },
    weiter = el(
      'button',
      { type: 'button', class: 'haupt', onclick: () => fertig(!!S.alt) },
      T('Das ist mein Grundstück')
    ),
    frage = el('h1', {}, T('Welches Grundstück ist es?'));
  rolle.replaceChildren(
    frage,
    el('div', { class: 'wahl', role: 'group', 'aria-label': T('Wie willst du die Grenze festlegen?') }, K.klick, K.zeichnen), // prettier-ignore
    satz,
    meldung,
    kolonie,
    masse,
    herkunft,
    stuecke,
    el('div', { class: 'werkzeug' }, K.zurueck, K.vor, K.punkt, K.neu)
  );
  unten.replaceChildren(weiter, ...(S.alt ? [ohneAenderung()] : []));
  let weg = 0;
  grenze.sag = text => {
    sag(meldung, text);
    clearTimeout(weg);
    weg = setTimeout(() => sag(meldung, ''), 9000);
  };
  // (one garden of a colony has been found: near enough to see its hedges)
  grenze.gefunden = k => {
    const { width, height } = karte.el.getBoundingClientRect();
    karte.passe(k, { rand: schmal() ? RAND() : Math.min(120, 0.17 * Math.min(width, height)), hoechstens: 20.3 });
  };
  zwei = {
    frage,
    satz,
    meldung,
    flaeche,
    umfang,
    herkunft,
    kolonie,
    masse,
    stuecke,
    K,
    weiter,
    vorS: null,
    kg: null,
    wo: null,
  }; // (wo: where the map was clicked last)
  neuZwei();
}
// V65: does the middle of the map lie in a colony of allotments? (one tile of the federal map, kept; asked where single gardens can be seen)
const hierIst = new Map(),
  genau = (...o) => o.map(v => v.toFixed(4)).join();
function schreberHier({ lon, lat, zoom }) {
  if (zoom < NAH || !LAND.bei(lon, lat, 0.5).length) return false;
  const k = genau(lon, lat);
  if (!hierIst.has(k)) {
    hierIst.set(k, false);
    KLEINKARTE.bei(lon, lat).then(q => q && (hierIst.set(k, true), neuZwei()));
  }
  return hierIst.get(k);
}
// a colony of allotments is one large parcel in the register, nobody's own garden stands there: chosen parcels → what the federal map says of them
const kolonien = new WeakMap(),
  gefragt = new WeakMap();
function frageKolonie(g) {
  if (!gefragt.has(g.S))
    gefragt.set(
      g.S,
      KLEINKARTE.fuer({ ort: g.o, grenze: g.P }).then(k => (k && (kolonien.set(g.S, k), neuZwei()), k))
    );
  return gefragt.get(g.S);
}
function kolonieVon(g) {
  if (g.garten) return g.garten;
  if (!g.zu || g.kreuzt || g.hand || !g.S.length || !KLEINKARTE.gross(g.flaeche)) return null;
  frageKolonie(g);
  return kolonien.get(g.S) || null;
}
function neuZwei() {
  if (S.schritt !== 2 || !zwei) return;
  // (the garden's files, while he looks at his border: on a phone only once there is one, they may cost him something)
  if (grenze.stand().zu || matchMedia('(pointer: fine)').matches) VORHOLEN.los();
  const g = grenze.stand(),
    { K } = zwei,
    w = karte.ort(),
    laender = LAND.dienste(w.lon, w.lat, 0.3),
    bild = laender.length > 0 && !!FLUR.LAND[laender[0]].bild, // (no parcels there, only a picture of them)
    amt = (laender.length > 0 && sammler.stand(laender[0])) || {},
    stumm = amt.schlecht >= 2 || (amt.schlecht > 0 && !amt.gut && !g.laedt); // (right above a house one box is all that is asked)
  K.klick.setAttribute('aria-pressed', String(g.art === 'klick'));
  K.zeichnen.setAttribute('aria-pressed', String(g.art === 'zeichnen'));
  let s,
    schreber = false; // (over a colony, and nothing chosen yet)
  if (g.sucht) s = T('Hier liegen Schrebergärten. Deiner wird auf dem Luftbild gesucht …');
  else if (g.kreuzt)
    s = T('Die roten Seiten kreuzen sich. Zieh einen ihrer Punkte weg, dann stimmt die Fläche wieder.');
  else if (g.garten && g.art === 'klick')
    s = T('Passt die Linie? Zieh Ecken und Seiten, bis sie stimmt. Ein Klick in einen anderen Garten wählt den.');
  else if (g.zu && S.alt && g.art === 'klick')
    s = T('Zieh Punkte und Seiten, oder klick an, was dazugehört. Was du geplant hast, bleibt an seinem Platz.');
  else if (g.zu)
    s = g.art === 'klick' ? T('Gehört noch etwas dazu? Klick es an, ein zweiter Klick nimmt es wieder weg. Punkte und Seiten kannst du ziehen.') : T('Zieh Punkte oder Seiten, bis alles passt. Das Plus auf einer Seite setzt einen neuen Punkt, ein Rechtsklick löscht einen.'); // prettier-ignore
  else if (g.wartet) s = bild ? T('Die Grenze wird abgelesen …') : T('Das Flurstück wird geholt …');
  else if (g.art === 'klick') {
    if (stumm)
      s = T('Die amtlichen Grenzen {in} antworten gerade nicht. Zeichne deine Grenze selbst, oder versuch es später noch einmal.', { in: LAND.IN[laender[0]] }); // prettier-ignore
    else if (w.zoom < NAH)
      s = T('Zoom näher heran, bis die Grenzen der Flurstücke erscheinen. Dann klick auf dein Grundstück.'); // prettier-ignore
    else if (!laender.length)
      s = T('Hier gibt es keine Flurstücke zum Anklicken. Nimm „Selbst zeichnen“ und setz die Ecken auf der Karte.');
    else if (bild)
      s = T('Klick mitten auf dein Grundstück. {land} gibt die Flurstücke nur als Bild frei, darum liest der Planer die Grenze vom amtlichen Kartenbild ab, auf etwa 20 cm genau.', { land: LAND.NAME[laender[0]] }); // prettier-ignore
    else if ((schreber = schreberHier(w)))
      s = T('Hier liegen Schrebergärten. Such deinen auf dem Bild und klick mitten hinein.');
    else if (g.laedt) s = T('Die amtlichen Grenzen kommen gleich. Dann klick auf dein Grundstück.');
    else s = T('Klick auf dein Grundstück. Gehören mehrere Flurstücke dazu, klick sie nacheinander an.');
  } else if (!g.P.length) s = T('Klick die Ecken deines Grundstücks der Reihe nach an.');
  else if (g.P.length < 3) s = T('Weiter mit der nächsten Ecke. Ab der dritten kannst du die Grenze schließen.');
  else s = T('Weiter bis zur letzten Ecke. Ein Klick auf den ersten Punkt schließt die Grenze, Enter auch.');
  if (zwei.satz.textContent !== s) zwei.satz.textContent = s;
  // (found: the room is needed for the numbers; only other places of that name stay, until the person has made this one theirs)
  // (on a phone the same before that: what is to be done now must be read there, not what was typed a moment ago)
  const andere = treffer.querySelectorAll('li:not(.hier, .oder)').length,
    eng = g.P.length > 0 || schmal();
  treffer.hidden = eng && !(andere && (g.adresse || !g.P.length));
  treffer.classList.toggle('knapp', eng);
  treffer.classList.toggle('viele', andere > 1);
  tafel.dataset.da = g.zu && !g.kreuzt ? '1' : '';
  zwei.masse.hidden = !g.P.length;
  zwei.masse.style.display = g.P.length ? '' : 'none';
  zwei.flaeche.replaceChildren(g.zu && !g.kreuzt ? zahl(g.flaeche) : '–', el('small', {}, ' m²'));
  zwei.umfang.replaceChildren(zahl(g.umfang), el('small', {}, ' m'));
  // what kind of border it is, and how sure the choice
  // (a garden that is there already: where its border came from is written in it)
  const h = S.alt && g.S.some(q => q.bisher) ? g.zu && !g.kreuzt && { art: g.hand ? 'geaendert' : 'amtlich', titel: HERKUNFT.zeile(grenzquellen(g)), saetze: [] } : GRENZE.worte(g); // prettier-ignore
  zwei.herkunft.hidden = !h;
  if (h) {
    zwei.herkunft.dataset.art = h.achtung ? 'achtung' : h.art;
    // (each sentence by itself: the English page translates them one by one)
    zwei.herkunft.replaceChildren(el('b', {}, h.titel), ...h.saetze.flatMap(t => [' ', el('span', {}, t.replace(/(\d) m²/g, '$1\u00a0m²'))])); // prettier-ignore
  }
  const kg = kolonieVon(g),
    kk = kg ? [kg.name, kg.wie, kg.n, kg.i, kg.teil, g.sucht].join() : g.teilbar && 'teilbar' + g.sucht;
  zwei.frage.textContent = S.alt
    ? T('Grenze ändern')
    : kg || g.sucht || schreber
      ? T('Welcher Garten ist es?')
      : T('Welches Grundstück ist es?');
  zwei.weiter.textContent = S.alt
    ? T('Grenze übernehmen')
    : g.garten || schreber
      ? T('Das ist mein Garten')
      : T('Das ist mein Grundstück');
  if (zwei.kg !== kk) {
    zwei.kg = kk;
    zwei.kolonie.hidden = !(kg || g.teilbar) || g.sucht;
    // (a large parcel in no colony: perhaps only a part of it is the garden)
    const [was, tu] = !kg ? [T('Ist nur ein Teil davon dein Garten?'), ''] : kg.teil ? [T('Ein Teil des Grundstücks.'), ''] : g.garten ? [KLEINKARTE.saetze(kg)[0].satz + '.', ''] : KLEINKARTE.ganz(kg), // prettier-ignore
      // (an allotment is some 15 × 20 m: close enough to see its hedges, where the parcel was clicked)
      selbst = () => {
        const [lon, lat] = zwei.wo || [karte.ort().lon, karte.ort().lat];
        grenze.leere();
        grenze.art('zeichnen');
        karte.zeige(lon, lat, Math.max(karte.ort().zoom, 20));
      };
    // (drawing by hand is one of the two buttons above; here it goes near enough at the same time, where nothing was found)
    const nurHand = g.S.some(q => q.land === 'SIZ'); // (what reads the hedges of a plot off the photo has learnt it in Germany)
    const knoepfe = g.garten ? [g.garten.n > 1 && [() => grenze.garten('weiter'), T('Anderer Vorschlag')], [() => grenze.garten('ganz'), kg.teil ? T('Ganzes Grundstück') : T('Ganze Anlage')]] : [kg || nurHand ? [selbst, T('Selbst zeichnen')] : [() => grenze.garten('teil'), T('Auf dem Luftbild suchen')]]; // prettier-ignore
    zwei.kolonie.dataset.art = g.garten || !kg ? 'gezeichnet' : 'achtung';
    if (kg || g.teilbar) zwei.kolonie.replaceChildren(el('b', {}, was), ' ', ...(tu ? [el('span', {}, tu), ' '] : []), el('span', { class: 'reihe' }, ...knoepfe.filter(Boolean).map(([onclick, t]) => el('button', { type: 'button', onclick }, t)))); // prettier-ignore
  }
  if (zwei.vorS !== g.S) {
    zwei.vorS = g.S;
    const weg = T('Dieses Flurstück gehört nicht dazu');
    zwei.stuecke.replaceChildren(...(g.garten ? [] : g.S).map((q, i) => !q.bisher && el('li', {}, el('span', {}, (q.gelesen ? T('Fläche {n}', { n: i + 1 }) : T('Flurstück {n}', { n: q.nummer || '?' })) + (q.gemarkung ? ', ' + q.gemarkung : '')), el('button', { type: 'button', title: weg, 'aria-label': weg, onclick: () => grenze.nimmWeg(i) }, '×'))).filter(Boolean)); // prettier-ignore
  }
  K.zurueck.disabled = !g.kannZurueck;
  K.vor.disabled = !g.kannVor;
  K.neu.disabled = !g.P.length;
  K.punkt.hidden = g.wahl < 0;
  zwei.weiter.disabled = !g.zu || g.kreuzt;
}
// a name somebody may change later goes into a field: in the language of the page (docs/planer/englisch.md)
const hier = t => (window.SPRACHE ? window.SPRACHE.u(t) : t);
// direkt: a border that was changed is kept at once and one is back in the garden. Where a larger piece has come to it one sees first what stands there (and so does whoever goes there himself)
const STUECK = 40; // m²
async function fertig(direkt) {
  const k = grenze.kasten(),
    g = grenze.stand();
  if (S.alt && (!g.zu || g.kreuzt)) return void (g.kreuzt || grenze.sag(T('Die Grenze ist noch nicht geschlossen.')));
  if (!k) return;
  let p = nochEinmal(g);
  if (p && S.name && p.name !== S.name) p = { ...p, name: S.name }; // (given in the fourth step, after the finds)
  if (p) {
    const mehr = S.alt ? AENDERN.flaeche(S.alt.grenze, p.grenze) : 0;
    S.paket = S.gefunden = p;
    return direkt === true && mehr < STUECK ? grenze.sag(await sichere(p)) : zeig(3);
  }
  if (S.alt && AENDERN.geplant(S.alt))
    return grenze.sag(T('Das ist ein anderes Grundstück. Leg dafür bei „Meine Gärten“ einen neuen Garten an.'));
  // (nothing planned yet, and another garden was meant: that one under the same name, looked at anew)
  S.gefunden = S.alt = null;
  const lon = (k[0] + k[2]) / 2,
    lat = (k[1] + k[3]) / 2,
    nah = LAND.dienste(lon, lat, 1.5);
  // near a border of two states the coarse outlines do not know for sure: the parcel does, else OpenStreetMap is asked
  let land = (g.S[0] && g.S[0].land) || (nah.length === 1 && nah[0]) || null;
  const fern = q => (q ? Math.hypot(...GRUNDGEO.meter({ lon, lat }, q[0], q[1])) : Infinity),
    binnen = (p, ms) => Promise.race([p, new Promise(ok => setTimeout(ok, ms))]);
  if (fern(S.bei) > WEIT + fern(k)) S.name = ''; // (neither in it nor beside it: the name was that of another property)
  S.bei = [lon, lat];
  // which town: the search says it for what it found, not for wherever the map was moved to afterwards
  const da = S.ort && S.ortBei && fern(S.ortBei) < S.ortBei[2],
    // (beyond both countries' services: which country is it?)
    wo = !nah.length || !land || !(S.name || da) ? SUCHE.wo(lat, lon) : null;
  if (!land && nah.length) land = ((await wo) || {}).bundesland || nah[0];
  // (the day of the photo is known by now, as a rule; a slow service is not waited for)
  const [w] = await Promise.all([binnen(wo, 1500), land && binnen(LUFTBILD.tag(land, { lon, lat }), 1500)]);
  if (w && w.ort) ((S.ort = w.ort), (S.ortBei = [lon, lat, 400]));
  else if (!da && !(fern(S.ortBei) < 4000)) S.ort = '';
  S.name = S.name || hier(S.ort ? T('Garten in {ort}', { ort: S.ort }) : T('Mein Garten'));
  const r = grenze.paket({ id: S.id, name: S.name, bundesland: land, staat: w && w.land, quellen: [land && LUFTBILD.quelle(land, { lon, lat })].filter(Boolean) }); // prettier-ignore
  if (!r || !r.paket) return grenze.sag((r && r.fehler[0]) || T('Die Grenze ist noch nicht geschlossen.'));
  S.paket = r.paket;
  zeig(3);
}

// the border once more after the finds, or a garden that is planned in already: what was found, set and put right stays, sorted anew into the property and around it.
// null: there is nothing of the kind yet, or this is another property altogether
const WEIT = 60; // m: so far away from where the first border had its middle what was fetched around it (120 m) still does
function nochEinmal(g) {
  const p0 = S.gefunden,
    P = p0 && grenze.um(p0.ort);
  if (!P || !AENDERN.traf(p0.grenze, P) || (!S.alt && Math.hypot(...GBFORM.mitte(P)) > WEIT)) return null;
  const p = AENDERN.umgrenzt(p0, P, dingnamen());
  if (p === p0) return p;
  p.quellen = HERKUNFT.statt(p.quellen, grenzquellen(g));
  // (an allotment that was only drawn along stays one; another choice on the map says anew what it is)
  const { kleingarten, bisher } = grenze.belege();
  if (kleingarten) p.kleingarten = kleingarten;
  else if (!bisher && !g.hand) delete p.kleingarten;
  // (whether the new piece is wet, protected or in another plan is asked anew, weiter.js; what was known before holds until then, sichere)
  if (AENDERN.flaeche(p0.grenze, P) > 5) for (const k of AMTLICH) delete p[k];
  return p;
}
// where the border is from, as it is now
function grenzquellen(g) {
  const { quellen, bisher } = grenze.belege();
  return bisher ? HERKUNFT.nachher(S.alt.quellen, quellen, g.hand) : HERKUNFT.eintraege(quellen, g.hand);
}
const AMTLICH = ['nass', 'schutz', 'bplan'],
  dingnamen = () => (S.alt ? S.alt.bestand.map(d => d.id) : []); // (the plan means what stands there by these)

function schritt3() {
  karte.passe(grenze.kasten(), { rand: RAND(), hoechstens: 20 });
  unten.replaceChildren();
  rolle.classList.add('voll');
  teil = WEITER.funde(rolle, karte, S.paket, {
    zeichnet: () => grenze.an(false), // (that step shows the border itself)
    hinein: p => ((S.paket = p), S.alt ? sichere(p) : ab(p)),
    fertig: p => ((S.paket = p), zeig(4)),
    zurueck: () => zeig(2),
    ...(S.alt && {
      titel: T('Was hier steht'),
      namen: dingnamen(),
      weiter: T('Speichern und in 3D öffnen'),
      fuss: [el('div', { class: 'gp-fu-paar' }, knopf('gp-fu-link', T('Grenze ändern'), () => zeig(2)), ohneAenderung('gp-fu-link'))], // prettier-ignore
      // (somebody lives with what stands there: the photo is searched for trees only where the property has grown)
      nur: (x, y) => !GBFORM.drin(S.alt.grenze, x, y),
    }),
  });
  // (said until somebody begins)
  if (S.alt && S.paket === S.alt && bleibt() && teil.funde) {
    const dies = teil;
    dies.funde.notiz(bleibt());
    $('bild').parentElement.addEventListener('pointerdown', () => dies === teil && dies.funde.notiz(''), {
      once: true,
    });
  }
}
// ---------------- „Grundstück ändern“: kept under the same name, what was planned stays, the state before is among „Frühere Stände“ ----------------
const knopf = (klasse, text, tu) => el('button', { type: 'button', class: klasse, onclick: tu }, text),
  ohneAenderung = (klasse = 'neben') => knopf(klasse, T('Zurück, ohne zu ändern'), () => ((gesichert = true), zurueckIn3D())), // prettier-ignore
  grenzeAnders = () => !!S.alt && !AENDERN.gleich(S.alt.grenze, grenze.um(S.alt.ort));
const bleibt = () => S.alt.entwurf && T('Was du in „{name}“ geplant hast, bleibt an seinem Platz.', { name: S.name });
let gesichert = false; // (or given up on purpose: nobody needs to be asked)
async function sichere(roh) {
  // (what a service did not say this time is still true)
  const p = {
      ...Object.fromEntries(Object.entries(S.alt).filter(([k]) => !['entfernt', 'offen'].includes(k))),
      ...roh,
    },
    neu = AENDERN.fertig(S.alt, p);
  if (AENDERN.anders(S.alt, neu)) {
    if (neu.gelaende && !AENDERN.bodenReicht(neu)) await neuerBoden(neu);
    const r = await ABLAGE.schreib(neu, { merken: true });
    if (!r.ok) return r.text;
  }
  gesichert = true;
  zurueckIn3D();
  return '';
}
// the property has grown beyond the ground that was fetched for it. No answer within a few seconds: beyond its rim the old one goes on level
async function neuerBoden(p) {
  const stopp = new AbortController(),
    uhr = setTimeout(() => stopp.abort(), 12000);
  const sagt = T('Einen Augenblick, das Gelände bis zur neuen Grenze wird geholt.');
  if (teil && teil.funde) teil.funde.notiz(sagt, true);
  else grenze.sag(sagt);
  try {
    const g = await GELAENDE.hole({ ort: p.ort, grenze: p.grenze }, { netz: NETZ.mach({ abbruch: stopp.signal }) });
    Object.assign(p, AENDERN.mitBoden(p, g));
  } catch (e) {
    console.info('planer: no new ground:', String((e && e.message) || e));
  }
  clearTimeout(uhr);
}
// the address names a garden that is not here, or one that is on no map
function gibtEsNicht() {
  $('schritte').replaceChildren();
  kasten.hidden = true;
  rolle.replaceChildren(el('h1', {}, T('Grundstück ändern')), el('p', { role: 'alert' }, nichts));
  unten.replaceChildren(knopf('haupt', T('Zu „Meine Gärten“'), () => location.assign('./')));
}
addEventListener('beforeunload', e => {
  if (S.alt && !gesichert && (grenzeAnders() || AENDERN.anders(S.alt, teil ? teil.paket() : S.gefunden)))
    e.preventDefault();
});
function schritt4() {
  karte.passe(grenze.kasten(), { rand: RAND(), hoechstens: 20 });
  uebersicht(T('Dein Garten'), T('Gib ihm einen Namen. Dann geht es hinein: du kannst hindurchgehen, planen und fertige Gärten darauf legen.')); // prettier-ignore
}
function uebersicht(titel, text) {
  const p = S.paket,
    f = GRUND.inhalt(p.grenze),
    name = el('input', { type: 'text', maxlength: '80', value: p.name, oninput: e => ((S.name = p.name = e.target.value.trim() || hier(T('Mein Garten'))), merke()) }); // prettier-ignore
  rolle.replaceChildren(
    el('h1', {}, titel),
    el('dl', { class: 'masse' }, el('div', {}, el('dt', {}, T('Fläche')), el('dd', {}, zahl(f), el('small', {}, ' m²'))), el('div', {}, el('dt', {}, T('Umfang')), el('dd', {}, zahl(GRUND.umfang(p.grenze)), el('small', {}, ' m')))), // prettier-ignore
    el('label', { class: 'namen' }, T('Name'), name),
    el('p', {}, text)
  );
  const auf = el('button', { type: 'button', class: 'haupt', onclick: hinein }, T('In 3D öffnen')),
    sagt = el('p', { class: 'meldung', hidden: true, role: 'status' });
  async function hinein() {
    auf.disabled = true;
    const w = await ab(p);
    if (!w) return;
    auf.disabled = false;
    sag(sagt, w);
  }
  unten.replaceChildren(
    sagt,
    auf,
    el('button', { type: 'button', class: 'neben', onclick: speichere }, T('Als Datei speichern')),
    el('button', { type: 'button', class: 'neben', onclick: () => zeig(3) }, T('Zurück zum Gefundenen'))
  );
}
// the packet as a file, as it is
function speichere() {
  const p = S.paket,
    a = el('a', { download: (p.name.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '-') || 'Garten') + '.garten.json', href: URL.createObjectURL(new Blob([JSON.stringify(p, null, 1)], { type: 'application/json' })) }); // prettier-ignore
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
// ---------------- everything together ----------------
let umriss = grenze.stand().P;
grenze.hoer(() => {
  neuZwei();
  // (taken back, the border may lie far from where the map is by now)
  const { P, zu } = grenze.stand();
  if (P !== umriss && zu && S.schritt === 2 && !zuSehen(grenze.kasten())) karte.passe(grenze.kasten(), { rand: RAND(), hoechstens: 20 }); // prettier-ignore
  umriss = P;
  if (geraten && grenze.stand().P.length) {
    const ort = geraten;
    geraten = null;
    if (unberuehrt()) zeigGeraten(ort);
  }
  if (grenze.stand().P.length) karte.nadel(null);
  const q = [...new Set([...grenze.stand().S.map(f => f.land), ...[...sammler.flaechen.values()].slice(-1).map(f => f.land)])]; // prettier-ignore
  karte.quelle('flur', q.filter(l => FLUR.LAND[l]).map(l => ({ text: T('Flurstücke {von}', { von: `${FLUR.LAND[l].von}, ${FLUR.LAND[l].lizenz}` }), link: FLUR.LAND[l].link }))); // prettier-ignore
  merke();
});
namen.hoer(merke);
// far away the outlines of the states decide what is asked (laender_form.js); near by the photo and the parcels name their own
const umrisse = () => karte.quelle('laender', karte.ort().zoom < LUFTBILD.AB && LAND.staat(karte.ort().lon, karte.ort().lat) !== 'IT' && [LAND.QUELLE]); // prettier-ignore
umrisse();
karte.hoer('klick', ({ lonlat }) => {
  if (zwei) zwei.wo = lonlat;
  // (too far away to choose anything: a click leads there)
  if (S.schritt === 1) karte.zeige(...lonlat, Math.min(18.4, karte.ort().zoom + 3), { reise: true });
});
karte.hoer('ruht', w => {
  umrisse();
  // near enough to see a single property: the second question. Far away again without a border: back to the first
  if (AENDERE) neuZwei();
  else if (S.schritt === 1 && w.zoom >= NAH) zeig(2);
  else if (S.schritt === 2 && w.zoom < 13 && !grenze.stand().P.length) zeig(1);
  else neuZwei();
  merke();
});
addEventListener('hashchange', () => {
  if (AENDERE) return;
  vonVorn();
  const h = ausHash();
  if (h)
    karte
      .zeige(h.ort[0], h.ort[1], h.zoom, { reise: true })
      .then(() => S.schritt < 3 && zeig(karte.ort().zoom >= NAH ? 2 : 1));
});
if (S.alt) {
  S.paket = S.alt;
  if (karte.modus() === 'karte') karte.modus('luftbild');
  if (WUNSCH.has('aendern')) (karte.passe(grenze.kasten(), { rand: RAND(), hoechstens: 20 }), zeig(2));
  else zeig(3);
} else if (AENDERE) gibtEsNicht();
else zeig(grenze.stand().P.length || (anfang.zoom >= NAH && hash) ? 2 : 1);
if (!AENDERE && !('ontouchstart' in window)) feld.focus();
// what was typed on the first page (gaerten.js): looked for at once; the address forgets it, so that loading the page anew does not search again
function vonVorn() {
  const m = location.hash.match(/^#suche=(.+)$/);
  if (!m) return;
  history.replaceState(history.state, '', location.pathname + location.search);
  try {
    feld.value = decodeURIComponent(m[1]).slice(0, 200);
  } catch (e) {
    return;
  }
  suche();
}
vonVorn();
// (what was not finished on the first page: what the garden has to be drawn with)
PROGRAMMEVOR.bald();
// for tests and for looking into it
window.PLANER = {
  S,
  karte,
  namen,
  grenze,
  sammler,
  zeig,
  get teil() {
    return teil;
  },
  LUFTBILD,
  FLUR,
  SUCHE,
  LAND,
  GRUNDGEO,
  ABLAGE,
  VORHOLEN,
};
