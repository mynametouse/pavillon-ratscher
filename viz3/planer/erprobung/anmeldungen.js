// Who wants to test (docs/planer/landingpage.md), in the administration (verwaltung.js): the list behind the landing page. With the key of Brevo there (konto/dienst/briefe.js) one click sends
// somebody his link, or it goes out by itself, up to as many as he has set. Without it he invites from his own mail program: the words and the link stand in it already. Either way the day is
// remembered with the same click.
import { brief } from '../konto/briefe_text.js';
import { FRAGEN } from './startseite/fragen.js';
const AUF_EINMAL = 10, // (a longer mail link is cut off by some programs)
  BRIEFE_JE_MAL = 20, // (konto/dienst/briefe.js)
  UHR = { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' };
export const einladung = (an, von, hier) => {
  const L = [].concat(an),
    B = brief('link', { link: new URL('./?von=' + (von || 'landung'), hier).href });
  // (several at once: each of them sees only himself)
  return `mailto:${L.length === 1 ? L[0] : ''}?${L.length > 1 ? 'bcc=' + L.join(',') + '&' : ''}subject=${encodeURIComponent(B.betreff)}&body=${encodeURIComponent(B.persoenlich)}`;
};
// the mails that go out by themselves
function post({ E, v, tu, zweimal, reihe }) {
  const B = v.briefe,
    wann = t => new Date(t).toLocaleString('de-DE', UHR) + ' Uhr',
    setz = n => tu({ tu: 'briefe', bis: B.bis, ab: B.ab, ...n }),
    AB = [[Date.UTC(2027, 0, 4, 7), 'Ab Montag, 4. Januar, 8 Uhr'], [Date.UTC(2027, 0, 11, 7), 'Ab Montag, 11. Januar, 8 Uhr']].filter(([t]) => t > Date.now()), // prettier-ignore
    jetzt = B.ab <= Date.now() ? 'sofort' : B.ab,
    an = E('input', { type: 'email', value: B.antwort, autocomplete: 'email', 'aria-label': 'Adresse für die Probe' });
  return [
    E('h2', {}, 'E-Mails'),
    B.grund && E('p', { class: 'warnung', role: 'alert' }, `Am ${wann(B.grund.t)} ging eine E-Mail nicht hinaus. ${B.grund.was}`),
    E('p', {}, `Wer sich einträgt, bekommt sofort eine Bestätigung. Alles geht von ${B.absender} hinaus, Antworten kommen bei ${B.antwort || 'niemandem an, im Impressum fehlt eine E-Mail-Adresse'}. Heute waren es ${B.heute}, 280 am Tag kosten nichts.`),
    reihe('Von selbst einladen', [[0, 'Nein, nur auf Klick'], ...[5, 15, 50].map(n => [n, `Bis ${n} Leute`])], B.bis, bis => setz({ bis })),
    B.bis > 0 && reihe('Wann', [...AB, ['sofort', 'Sofort']], jetzt, ab => setz({ ab: ab === 'sofort' ? Date.now() : ab })),
    B.bis > 0 && E('p', { class: 'leise' }, `Wer zuerst da war, kommt zuerst dran, auch wer jetzt schon wartet. ${jetzt === 'sofort' ? 'Neue bekommen ihren Link gleich' : `Ab ${wann(B.ab)} bekommt jeder seinen Link`}, bis ${B.bis} eingeladen sind.`),
    E('div', { class: 'leiste' }, an, zweimal('Beide E-Mails zur Probe hierher', 'Jetzt verschicken?', async () => { const wohin = an.value; await tu({ tu: 'briefe', probe: 'eintrag', an: wohin }); await tu({ tu: 'briefe', probe: 'link', an: wohin }); })), // prettier-ignore
  ];
}
export function anmeldungen({ E, v, tu, zweimal, tag, viele, reihe }) {
  const L = v.liste || [],
    warten = L.filter(l => !l.geladen),
    brevo = !!(v.briefe && v.briefe.da),
    dran = warten.slice(0, brevo ? BRIEFE_JE_MAL : AUF_EINMAL),
    schick = id => tu({ tu: 'liste', id, was: 'schick' }),
    heisst = (k, id) => (FRAGEN[k].find(q => q[0] === id) || [])[1],
    zu = { nein: 'Die öffentliche Seite ist zu, darum kann sich gerade niemand eintragen. ', ja: 'Der Planer ist für alle offen, darum trägt sich niemand mehr ein. ' }[v.einstellung.offen];
  return [
    E('h2', {}, 'Anmeldungen'),
    E('p', {}, L.length ? `${viele(L.length, 'Mensch möchte', 'Leute möchten')} testen, ${L.length - warten.length ? `davon ${L.length - warten.length} schon eingeladen` : 'eingeladen ist noch niemand'}.` : 'Noch hat sich niemand eingetragen.'),
    zu && E('p', { class: 'leise' }, zu, E('a', { href: '#funktionen' }, 'Umstellen')),
    brevo && post({ E, v, tu, zweimal, reihe }),
    brevo && L.length > 0 && E('h2', {}, 'Wer dabei ist'),
    dran.length > 1 && (brevo
      ? E('div', { class: 'leiste' }, zweimal(`${dran.length === warten.length ? 'Alle' : 'Die nächsten'} ${dran.length} einladen`, `Jetzt ${dran.length} E-Mails verschicken?`, () => schick(dran.map(l => l.id))))
      : [
        E('div', { class: 'leiste' }, E('a', { class: 'taste', href: einladung(dran.map(l => l.mail), '', location.href), onclick: () => tu({ tu: 'liste', id: dran.map(l => l.id), was: 'geladen' }) }, `${dran.length === warten.length ? 'Alle' : 'Die nächsten'} ${dran.length} einladen`)),
        E('p', { class: 'leise' }, 'Dein Mailprogramm geht auf, Text und Link stehen schon darin. Die Adressen stehen in der Blindkopie, niemand sieht die anderen.'),
      ]),
    E('div', { class: 'zettel themen' }, [...warten, ...L.filter(l => l.geladen)].map(l => E('article', {},
      E('header', {}, E('span', { class: 'chip ' + (l.geladen ? 'fertig' : 'probe') }, l.geladen ? 'Eingeladen am ' + tag(l.geladen) : 'Wartet'), E('span', {}, 'seit ' + tag(l.seit)), l.von && E('span', {}, 'über ' + l.von), ...['garten', 'geraet'].map(k => l[k] && E('span', {}, heisst(k, l[k])))),
      E('h3', {}, l.mail), l.vor && E('p', {}, '„' + l.vor + '“'),
      E('div', { class: 'tu' }, brevo ? zweimal(l.geladen ? 'Link noch einmal schicken' : 'Einladen', 'Jetzt verschicken?', () => schick(l.id)) : E('a', { class: 'taste leicht', href: einladung(l.mail, l.von, location.href), onclick: () => l.geladen || tu({ tu: 'liste', id: l.id, was: 'geladen' }) }, l.geladen ? 'Noch einmal schreiben' : 'Einladen'),
        !!l.geladen && E('button', { onclick: () => tu({ tu: 'liste', id: l.id, was: 'nicht' }) }, 'Doch nicht eingeladen'),
        zweimal('Löschen', 'Wirklich von der Liste nehmen?', () => tu({ tu: 'liste', id: l.id, was: 'weg' })))))),
  ]; // prettier-ignore
}
