// The administration (docs/planer/konten.md), beside the answers of the test in the same page (auswertung.js): which function is for whom, whether the public site is open, and the accounts.
// What a click does is said on the page itself. The rules behind it: src/grund/funktionen.js; who may do what: konto/dienst/konten.js.
//   const V = VERWALTUNG({ E, frage, zweimal, neu, probe })       zweimal(text, sure?, do): a button that asks twice          neu() draws the page again
//                                                                 probe(id): how the test of a function goes (rechnen.js)      dazu(id): more about it (auswertung.js)
//   await V.hole()          V.anmeldungen(), V.funktionen(), V.konten() → elements
import { anmeldungen } from './anmeldungen.js';
export function VERWALTUNG({ E, frage, zweimal, neu, probe = () => null, dazu = () => null }) {
  let v = null;
  const tag = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : '2-digit' }),
    wann = t => new Date(t).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }),
    viele = (n, eins, mehr) => `${n} ${n === 1 ? eins : mehr}`;
  const tu = async d => {
    const r = await frage('verwaltung', { method: 'POST', body: JSON.stringify(d) });
    v = await frage('verwaltung');
    neu();
    return r;
  };
  // a few choices in a row; what stands is dark
  const reihe = (name, L, jetzt, fn) =>
    E('div', { class: 'schalter' }, E('span', {}, name), E('div', { class: 'filter', role: 'group', 'aria-label': name }, L.map(([k, t]) => E('button', { 'aria-pressed': String(k === jetzt), onclick: async e => {
      if (k === jetzt) return;
      const b = e.currentTarget;
      b.disabled = true;
      try { await fn(k); } catch (f) { b.textContent = f.message; }
    } }, t))));
  const beweis = p => p && [E('p', { class: 'leise' }, p.satz), p.texte.length > 0 && E('details', {}, E('summary', {}, viele(p.texte.length, 'Satz dazu', 'Sätze dazu')), p.texte.map(t => E('p', {}, '„' + t.text + '“')))];
  const CHIP = { test: ['probe', 'Im Test'], frei: ['fertig', 'Für alle'], zusatz: ['laeuft', 'Zusatz'], aus: ['aus', 'Aus'] };

  function funktionen() {
    const e = v.einstellung, offen = e.offen !== 'nein', ziel = (v.adresse || 'https://mein-gartenplaner.pages.dev') + '/';
    return [
      E('h2', {}, 'Öffentliche Seite'),
      !v.fassung.offen && !offen ? E('p', {}, 'Sie ist noch nicht online.')
        : E('p', {}, e.offen === 'ja' ? 'Sie ist offen für alle. ' : offen ? 'Nur die Landingpage ist offen, dort trägt man sich zum Testen ein. Der Planer dahinter ist zu. ' : 'Sie ist fertig, aber noch geschlossen. Wer sie öffnet, liest: „Hier geht es bald los.“ ', E('a', { href: ziel + (offen ? '' : '?ansehen'), target: '_blank', rel: 'noopener' }, 'Ansehen')),
      E('p', { class: 'leise' }, `Fassung dort: ${v.fassung.offen || 'noch keine'} · auf der Testseite: ${v.fassung.test || 'unbekannt'}. Jede neue Fassung läuft erst auf der Testseite.`),
      (v.fassung.offen || offen) && E('div', { class: 'leiste' }, [['liste', 'Nur die Landingpage öffnen', 'Wirklich? Dann kann sich jeder eintragen'], ['ja', 'Für alle öffnen', 'Wirklich für alle öffnen?'], ['nein', 'Schließen', 'Wirklich schließen?']].filter(([k]) => k !== e.offen).map(([k, t, sicher]) => zweimal(t, sicher, () => tu({ tu: 'einstellung', offen: k })))),
      E('h2', {}, 'Funktionen'),
      E('p', { class: 'leise' }, 'Neues steht zuerst nur auf der Testseite. Hier entscheidest du, wer es bekommt. Das gilt sofort, sobald jemand die Seite neu öffnet.'),
      E('div', { class: 'zettel themen' }, v.funktionen.map(f => E('article', {},
        E('header', {}, E('span', { class: 'chip ' + CHIP[f.stand][0] }, CHIP[f.stand][1]), E('span', {}, 'seit ' + tag(f.seit)), f.haben > 0 && E('span', {}, viele(f.haben, 'Konto hat sie eigens', 'Konten haben sie eigens')), f.stand !== 'aus' && E('span', { class: 'aus' }, zweimal('Überall ausschalten', 'Wirklich überall aus?', () => tu({ tu: 'funktion', id: f.id, stand: 'aus' })))),
        E('h3', {}, f.name), E('p', {}, f.was), beweis(probe(f.id)), dazu(f.id),
        reihe('Öffentliche Seite', [['test', 'Noch nicht'], ['frei', 'Für alle'], ['zusatz', 'Nur bestimmte Konten']], f.stand, stand => tu({ tu: 'funktion', id: f.id, stand })),
        reihe('Testseite', [['alle', 'Für alle'], ['einige', 'Nur bestimmte Konten']], f.stand === 'aus' ? '' : f.probe, probe => tu({ tu: 'funktion', id: f.id, probe, ...(f.stand === 'aus' ? { stand: 'test' } : {}) }))))),
      E('h2', {}, 'Wer gibt frei?'),
      E('p', { class: 'leise' }, 'Claude schlägt vor, was reif ist. Erlaubst du es, gibt Claude selbst frei: frühestens nach drei Tagen im Test, und nie eine Zusatzfunktion.'),
      E('div', { class: 'filter', role: 'group', 'aria-label': 'Wer gibt frei?' }, [['falko', 'Nur ich'], ['claude', 'Auch Claude']].map(([k, t]) => E('button', { 'aria-pressed': String(k === e.freigabe), onclick: () => tu({ tu: 'einstellung', freigabe: k }) }, t))),
      v.buch.length > 0 && [E('h2', {}, 'Zuletzt umgestellt'), E('div', { class: 'tafel' }, E('table', {}, v.buch.slice(0, 12).map(b => E('tr', {}, E('td', {}, wann(b.t)), E('td', {}, b.was), E('td', {}, b.wer === 'falko' ? 'du' : 'Claude')))))],
    ];
  }

  // a link that works once: copied, or straight into a mail
  function gib(code, mail, wo) {
    const link = new URL('planer/#neues-passwort=' + code, location.href).href,
      text = `Hallo,\n\nmit diesem Link gibst du dir ein neues Passwort für den Gartenplaner:\n${link}\n\nEr gilt sieben Tage und nur einmal. Deine Gärten sind alle noch da.\n`,
      feld = E('input', { type: 'text', readonly: true, value: link, 'aria-label': 'Link für ein neues Passwort' });
    wo.replaceChildren(E('p', {}, 'Dieser Link gilt sieben Tage und nur einmal. Schick ihn nur an die Adresse des Kontos.'), feld,
      E('div', { class: 'tu' }, E('button', { class: 'taste', onclick: async e => { try { await navigator.clipboard.writeText(link); e.target.textContent = 'Kopiert'; } catch (f) { feld.select(); } } }, 'Kopieren'), E('a', { class: 'taste leicht', href: `mailto:${mail}?subject=${encodeURIComponent('Dein neues Passwort für den Gartenplaner')}&body=${encodeURIComponent(text)}` }, 'Mail schreiben')));
  }
  let suche = '';
  function konten() {
    // (what everybody has anyway is nothing to give)
    const K = v.konten, G = v.funktionen.filter(f => ['test', 'zusatz'].includes(f.stand) || f.probe === 'einige'), namen = Object.fromEntries(v.funktionen.map(f => [f.id, f.name])), wahl = o => E('select', o, G.map(f => E('option', { value: f.id }, f.name))),
      alle = wahl({ 'aria-label': 'Funktion für alle Tester' }), sagt = E('p', { role: 'status', class: 'leise' }),
      L = K.filter(k => k.mail.includes(suche)), tester = v.zahlen.tester;
    const karte = k => {
      const mehr = E('div', {}), f = wahl({ 'aria-label': 'Funktion für ' + k.mail });
      return E('article', {},
        E('header', {}, k.test && E('span', { class: 'chip' }, 'Tester'), E('span', {}, 'seit ' + tag(k.seit)), E('span', {}, 'zuletzt ' + tag(k.zuletzt)), E('span', {}, viele(k.gaerten, 'Garten', 'Gärten'))),
        E('h3', {}, k.mail),
        k.rechte.length > 0 && E('div', { class: 'filter' }, k.rechte.map(r => E('button', { title: 'Wieder nehmen', onclick: () => tu({ tu: 'recht', konto: k.id, funktion: r.funktion, an: false }) }, `${namen[r.funktion] || r.funktion}${r.bis ? ' bis ' + tag(r.bis) : ''} ×`))),
        E('div', { class: 'tu' }, G.length > 0 && [f, E('button', { class: 'taste leicht', onclick: () => tu({ tu: 'recht', konto: k.id, funktion: f.value, an: true }) }, 'Geben')],
          E('button', { onclick: async e => { e.target.disabled = true; try { gib((await frage('verwaltung', { method: 'POST', body: JSON.stringify({ tu: 'konto', id: k.id, was: 'passwort' }) })).code, k.mail, mehr); } catch (x) { mehr.textContent = x.message; } e.target.disabled = false; } }, 'Passwort vergessen'),
          zweimal('Löschen', 'Wirklich, mit allen Gärten?', () => tu({ tu: 'konto', id: k.id, was: 'weg' }))),
        mehr);
    };
    return [
      E('h2', {}, 'Konten'),
      E('p', {}, K.length ? `${viele(K.length, 'Konto', 'Konten')}, davon ${tester} aus dem Test, mit ${viele(v.zahlen.gaerten, 'Garten', 'Gärten')}.` : 'Noch hat niemand ein Konto. Tester werden am Ende gefragt, ob sie ihren Garten behalten möchten.'),
      E('p', { class: 'leise' }, 'Was jemand geplant hat, siehst du hier nicht. Die Antworten aus dem Test sind mit den Konten nicht verknüpft.'),
      tester > 0 && G.length > 0 && [E('h3', {}, 'Allen Testern etwas schenken'), E('div', { class: 'leiste' }, alle, E('button', { class: 'taste', onclick: async () => { const { n } = await tu({ tu: 'recht', konto: 'tester', funktion: alle.value, an: true }); sagt.textContent = `${viele(n, 'Konto hat', 'Konten haben')} die Funktion bekommen.`; } }, 'Geben'), E('button', { class: 'taste leicht', onclick: () => tu({ tu: 'recht', konto: 'tester', funktion: alle.value, an: false }) }, 'Wieder nehmen')), sagt],
      K.length > 8 && E('div', { class: 'leiste' }, E('input', { type: 'search', placeholder: 'E-Mail suchen', 'aria-label': 'E-Mail suchen', value: suche, onchange: e => ((suche = e.target.value.trim().toLowerCase()), neu()) })),
      E('div', { class: 'zettel themen' }, L.slice(0, 60).map(karte)),
    ];
  }
  return { hole: async () => (v = await frage('verwaltung')), anmeldungen: () => anmeldungen({ E, v, tu, zweimal, tag, viele, reihe }), funktionen, konten, get da() { return !!v; } };
}
