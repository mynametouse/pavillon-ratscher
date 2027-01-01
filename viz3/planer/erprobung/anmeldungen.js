// Who wants to test (docs/planer/landingpage.md), in the administration (verwaltung.js): the list behind the landing page. He invites from his own mail program, the text and the link stand in
// it already, and the day is remembered with the same click.
import { FRAGEN } from './startseite/fragen.js';
import MARKE from './startseite/marke.json' with { type: 'json' };
const AUF_EINMAL = 10; // (a longer mail link is cut off by some programs)
const TEXT = link => `Hallo,

du möchtest ${MARKE.name} testen, danke dafür. Hier ist dein Link:
${link}

Es dauert rund 30 Minuten und geht am besten am Laptop. Sieben kleine Aufgaben führen dich durch, und an jeder Stelle kannst du sagen, was hakt und was dir fehlt.

Wenn etwas nicht klappt, antworte einfach auf diese E-Mail.

Viel Freude in deinem Garten!
`;
export const einladung = (an, von, hier) => {
  const L = [].concat(an),
    text = TEXT(new URL('./?von=' + (von || 'landung'), hier).href);
  // (several at once: each of them sees only himself)
  return `mailto:${L.length === 1 ? L[0] : ''}?${L.length > 1 ? 'bcc=' + L.join(',') + '&' : ''}subject=${encodeURIComponent(MARKE.name + ': dein Link zum Testen')}&body=${encodeURIComponent(text)}`;
};
export function anmeldungen({ E, v, tu, zweimal, tag, viele }) {
  const L = v.liste || [],
    warten = L.filter(l => !l.geladen),
    dran = warten.slice(0, AUF_EINMAL),
    heisst = (k, id) => (FRAGEN[k].find(q => q[0] === id) || [])[1],
    zu = { nein: 'Die öffentliche Seite ist zu, darum kann sich gerade niemand eintragen. ', ja: 'Der Planer ist für alle offen, darum trägt sich niemand mehr ein. ' }[v.einstellung.offen];
  return [
    E('h2', {}, 'Anmeldungen'),
    E('p', {}, L.length ? `${viele(L.length, 'Mensch möchte', 'Leute möchten')} testen, ${L.length - warten.length ? `davon ${L.length - warten.length} schon eingeladen` : 'eingeladen ist noch niemand'}.` : 'Noch hat sich niemand eingetragen.'),
    zu && E('p', { class: 'leise' }, zu, E('a', { href: '#funktionen' }, 'Umstellen')),
    dran.length > 1 && [
      E('div', { class: 'leiste' }, E('a', { class: 'taste', href: einladung(dran.map(l => l.mail), '', location.href), onclick: () => tu({ tu: 'liste', id: dran.map(l => l.id), was: 'geladen' }) }, `${dran.length === warten.length ? 'Alle' : 'Die nächsten'} ${dran.length} einladen`)),
      E('p', { class: 'leise' }, 'Dein Mailprogramm geht auf, Text und Link stehen schon darin. Die Adressen stehen in der Blindkopie, niemand sieht die anderen.'),
    ],
    E('div', { class: 'zettel themen' }, [...warten, ...L.filter(l => l.geladen)].map(l => E('article', {},
      E('header', {}, E('span', { class: 'chip ' + (l.geladen ? 'fertig' : 'probe') }, l.geladen ? 'Eingeladen am ' + tag(l.geladen) : 'Wartet'), E('span', {}, 'seit ' + tag(l.seit)), l.von && E('span', {}, 'über ' + l.von), ...['garten', 'geraet'].map(k => l[k] && E('span', {}, heisst(k, l[k])))),
      E('h3', {}, l.mail), l.vor && E('p', {}, '„' + l.vor + '“'),
      E('div', { class: 'tu' }, E('a', { class: 'taste leicht', href: einladung(l.mail, l.von, location.href), onclick: () => l.geladen || tu({ tu: 'liste', id: l.id, was: 'geladen' }) }, l.geladen ? 'Noch einmal schreiben' : 'Einladen'),
        !!l.geladen && E('button', { onclick: () => tu({ tu: 'liste', id: l.id, was: 'nicht' }) }, 'Doch nicht eingeladen'),
        zweimal('Löschen', 'Wirklich von der Liste nehmen?', () => tu({ tu: 'liste', id: l.id, was: 'weg' })))))),
  ]; // prettier-ignore
}
