// The invented people of the preview (viz3/planer/erprobung/vorschau.js), sent through the very service that takes the real ones:   node tools/erprobung/beispiel.mjs
import { writeFileSync } from 'node:fs';
import { d1 } from './d1.mjs';
import { dienst } from '../../viz3/planer/erprobung/dienst/dienst.js';
const env = { DB: d1() },
  W = 'https://x.example',
  TAG = 864e5,
  jetzt = Date.UTC(2027, 0, 15, 18, 0);
let s = 7;
const z = () => (s = (s * 16807) % 2147483647) / 2147483647,
  w = L => L[Math.floor(z() * L.length)],
  frage = (art, was, d, kopf = {}, um = jetzt) => dienst(new Request(`${W}/api/${was}`, { method: art, headers: kopf, ...(d ? { body: JSON.stringify(d) } : {}) }), env, Math.round(um)).then(r => r.json());
const UA = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36 Edg/143.0',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) Version/18.5 Mobile Safari/604.1',
  'Mozilla/5.0 (Linux; Android 15; Pixel 8) Chrome/143.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; rv:146.0) Gecko/20100101 Firefox/146.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.5 Safari/605.1.15',
];
// what somebody might write, each at the step it belongs to
const ZU = {
  garten: ['Adresse eingetippt, war sofort da.', 'Hat bei mir eine Minute geladen.'],
  stimmt: ['Der Schuppen steht zu weit links.', 'Mein Haus hat ein falsches Dach.', 'Die große Birke fehlt.'],
  vorlage: ['Die Vorschläge habe ich erst spät gefunden.', 'Schöne Auswahl!'],
  aendern: ['Verschieben ist fummelig, der Griff ist zu klein.', 'Rückgängig musste ich suchen.', 'Am Handy sehr klein.'],
  gehen: ['Abends hindurchgehen ist toll.', 'Erst nicht verstanden, dass man die Pfeiltasten nimmt.'],
  mitnehmen: ['Link kam bei meiner Frau an.'],
};
const FREI = [
  ['klemmt', 'Der Zaun verschwindet beim Drehen.'],
  ['klemmt', 'Zaun ist weg, sobald ich näher herangehe.'],
  ['klemmt', 'Griff zum Verschieben am Handy kaum zu treffen.'],
  ['idee', 'Kann man auch Hühner halten?'],
  ['idee', 'Eine Einkaufsliste nach Baumarkt sortiert wäre gut.'],
  ['lob', 'Mein Mann will jetzt sofort anfangen zu bauen.'],
];
const GUT = ['Dass es wirklich mein Garten ist', 'Der Abend im Garten', 'Die fertigen Gärten', 'Dass man alles verschieben kann'],
  FEHLT = ['Hühnerstall', 'Preise vom Baumarkt', 'Mehr Hochbeete', 'Mit meiner Frau gleichzeitig planen'];
for (let p = 0; p < 23; p++) {
  const id = [...Array(24)].map(() => w([...'0123456789abcdef'])).join(''),
    L = [],
    weit = p < 11 ? 6 : Math.floor(z() * 7);
  let nr = 0,
    t = jetzt - 3e5 - z() * 5 * TAG;
  const sag = (art, d, m = 1) => L.push({ nr: ++nr, art, t: Math.round((t += m * 6e4 * z() * 4)), d });
  sag('start', { garten: w(['haus', 'haus', 'schreber', 'hof', 'keiner']), ua: w(UA), schirm: '1280×631 @1' });
  sag('seite', { seite: 'garten', ms: 9000 + z() * 30000 });
  Object.keys(ZU).slice(0, weit).forEach((k, i) => {
    if (i !== 1) sag('schritt', { id: k });
    const aus = z() < 0.08;
    sag('aufgabe', { id: k, note: aus ? 1 : Math.max(1, Math.min(7, Math.round((k === 'aendern' ? 4 : 5.6) + z() * 2.4 - 1.2))), wie: aus ? 'aus' : 'erkannt', dauer: z() * 4e5, text: z() < 0.35 ? w(ZU[k]) : undefined }, 2);
  });
  sag('tempo', { fps: Math.round(8 + z() * 52), karte: w(['Intel UHD 620', 'Apple GPU', 'NVIDIA RTX 3060', 'Mali-G715']) });
  if (p < FREI.length) sag('meldung', { art: FREI[p][0], text: FREI[p][1], seite: 'garten' });
  if (z() < 0.15) sag('fehler', { text: 'Failed to fetch dynamically imported module', mal: 1 });
  if (weit >= 6) sag('schluss', { kann: 4 + Math.floor(z() * 4), leicht: 3 + Math.floor(z() * 5), wirklich: w(['ja', 'eher', 'eher', 'kaum']), wert: w(['0', '10', '30', '30', '60', 'weiss']), bauen: w(['ich', 'ich', 'betrieb', 'beides', 'beides', 'weiss']), gut: w(GUT), fehlt: w(FEHLT), mail: z() < 0.3 ? 'erika@example.org' : undefined });
  const von = w(['probelauf', 'freunde', 'freunde', 'verein', 'offen']);
  await frage('POST', 'post', { id, von, L: L.slice(0, 1) }, {}, L[0].t);
  await frage('POST', 'post', { id, von, L: L.slice(1) }, {}, t);
}
const auf = { authorization: 'Bearer ' + (await frage('POST', 'passwort', { neu: 'nur zum Anschauen' })).marke },
  wo = wort => env.DB.roh.prepare('SELECT id, nr FROM post WHERE daten LIKE ?').all(`%${wort}%`).map(q => [q.id, q.nr]),
  thema = d => frage('POST', 'thema', d, auf);
await thema({ titel: 'Zaun verschwindet beim Drehen', was: 'Beim Drehen der Ansicht fehlt der Zaun für einen Moment. Vermutlich wird er zu früh ausgeblendet.', art: 'fehler', schwere: 3, dazu: wo('Zaun') });
await thema({ titel: 'Der Griff zum Verschieben ist zu klein', was: 'Vor allem am Handy. Größerer Griff und mehr Abstand zum Drehgriff.', art: 'bedienung', schwere: 2, dazu: wo('Griff') });
await thema({ titel: 'Hühner im Garten', was: 'Stall und Auslauf gibt es noch nicht. Soll das in den Planer?', art: 'wunsch', schwere: 1, stand: 'frage', dazu: wo('Hühner') });
await thema({ titel: 'Vorschläge früher zeigen', art: 'bedienung', schwere: 2, stand: 'fertig', notiz: 'Die Vorschläge öffnen sich jetzt von selbst.', dazu: wo('spät gefunden') });
await frage('POST', 'einstellung', { impressum: 'Erika Muster\nMusterweg 1\n12345 Musterstadt\nerika@example.org', frei: 'ja', auto: 'fehler' }, auf);
const r = await frage('GET', 'auswertung?ab=0', null, auf);
if (r.weiter || r.leute.length !== 23 || r.themen.length !== 4) throw new Error('unexpected: ' + JSON.stringify([r.weiter, r.leute.length, r.themen]));
writeFileSync(new URL('../../viz3/planer/erprobung/beispiel.json', import.meta.url), JSON.stringify({ jetzt, ...r }) + '\n');
console.log(r.leute.length, 'people,', r.post.length, 'entries,', r.themen.length, 'subjects');
