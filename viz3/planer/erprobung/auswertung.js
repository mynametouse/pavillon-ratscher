// The evaluation of the product test (seiten/auswertung.html), for Falko's phone and laptop: how far people come, what is hard, what they write, on which devices it fails.
// The sums are in rechnen.js. Every word that comes from a tester goes in as text, never as HTML.
import { werte, csv, mittel, probe } from './rechnen.js';
import { EINLADUNGEN, MELDUNG, GAERTEN, AUFGABEN, SCHLUSS } from './aufgaben.js';
import { VERWALTUNG } from './verwaltung.js';
import { BIBLIOTHEK } from './bibliothek.js';
const $ = id => document.getElementById(id);
const E = (was, o = {}, ...K) => {
  const e = document.createElement(was);
  for (const [k, v] of Object.entries(o)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  e.append(...K.flat(4).filter(k => k != null && k !== false));
  return e;
};
const fuell = (e, ...K) => e.replaceChildren(...K.flat(4).filter(k => k != null && k !== false));
const lager = art => {
  try {
    return window[art];
  } catch (e) {
    return null;
  }
};
let wort = '', roh = null, wahl = 'alle', art = 'alle', viele = false; // (viele: all messages, not only the latest)
const zahl = (z, n = 1) => (z == null ? '–' : z.toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n }));
const dauer = ms => (ms == null ? '–' : ms < 90e3 ? Math.round(ms / 1000) + ' s' : Math.round(ms / 60e3) + ' min');
const wann = t => new Date(t).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
async function frage(weg, o = {}) {
  const r = await fetch('api/' + weg, { ...o, headers: { ...(o.body ? { 'content-type': 'application/json' } : {}), ...(wort ? { authorization: 'Bearer ' + wort } : {}) } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.grund || 'Der Dienst antwortet nicht (' + r.status + ').'), { status: r.status });
  return d;
}
async function hole() {
  const alles = { leute: [], post: [], themen: [], zu: [], einstellung: {} };
  for (let ab = 0; ; ) {
    const r = await frage('auswertung?ab=' + ab);
    if (r.leute) Object.assign(alles, { leute: r.leute, themen: r.themen, zu: r.zu, einstellung: r.einstellung, nachbau: r.nachbau });
    alles.post.push(...r.post);
    if (!r.weiter) break;
    ab = r.weiter;
  }
  roh = alles;
}
const V = VERWALTUNG({ E, frage, probe: id => probe(werte(roh), id), neu: () => zeige(), zweimal: (text, sicher, tu) => zweimal(text, sicher, tu, true), dazu: id => id === 'claude' && nachbau() });
const B = BIBLIOTHEK({ E, frage, neu: () => zeige(), zweimal: (text, sicher, tu) => zweimal(text, sicher, tu, true) });
// five things in one page: the answers, who wants to test, the functions, the accounts, the library of rebuilt things (#anmeldungen, #funktionen, #konten, #bibliothek); the last four only where there is a database for them
const REITER = [['', 'Rückmeldungen'], ['anmeldungen', 'Anmeldungen'], ['funktionen', 'Funktionen'], ['konten', 'Konten'], ['bibliothek', 'Bibliothek']];
const reiter = () => (V.da && REITER.some(([k]) => k === location.hash.slice(1)) ? location.hash.slice(1) : '');
addEventListener('hashchange', () => {
  if (!roh) return;
  zeige();
  if (reiter() === 'bibliothek') B.hole().then(zeige, () => {}); // (somebody may have built something meanwhile)
});
async function oeffne() {
  try {
    await Promise.all([hole(), V.hole().catch(e => { if (e.status === 401) throw e; }), B.hole()]);
  } catch (e) {
    if (e.status === 401) vergiss();
    else $('fehler').textContent = e.message;
    $('tuer').hidden = false;
    $('seite').hidden = true;
    return;
  }
  $('tuer').hidden = true;
  $('seite').hidden = false;
  if (HER) return hinein();
  zeige();
}
// ---------------- come over from a garden where „Genau nachbauen“ is not open yet (src/grund/ideen/id_direkt.js FREI): nothing but that, and back again ----------------
const HER = location.hash === '#nachbau';
// (a light page on GitHub keeps the number in this browser; the garden in the other window hears of it at once)
const HIN = id => `https://mynametouse.github.io/pavillon-ratscher/planer/frei.html#nachbau=${id}`;
async function hinein() {
  const sagt = E('p', { role: 'alert', class: 'schwach' });
  let id = '';
  try { ({ id } = await sag('tuer', { neu: false })); } catch (e) { sagt.textContent = e.message; }
  fuell($('seite'), E('section', { class: 'ein' }, E('h2', {}, '„Genau nachbauen“ in diesem Browser'), E('p', {}, 'Danach baut Claude hier die Dinge aus deinen Bildern nach, in deinem Garten und im Gartenplaner. Das ist einmal je Browser nötig.'),
    E('div', { class: 'leiste' }, id && E('a', { class: 'taste', id: 'hinein', href: HIN(id) }, 'Hier freischalten'), E('a', { class: 'taste leicht', href: '#', onclick: () => setTimeout(() => location.reload()) }, 'Zur Auswertung')), sagt));
  $('hinein')?.focus();
}
// the password is sent once; what stays in the browser is a mark that runs out by itself
let erst = false; // (nobody has set one yet: whoever opens this page first does)
const vergiss = () => {
  wort = '';
  for (const l of ['localStorage', 'sessionStorage']) lager(l)?.removeItem('auswertung-marke');
};
$('tuer').onsubmit = async e => {
  e.preventDefault();
  $('fehler').textContent = '';
  vergiss();
  const lang = $('merken').checked, w = $('wort').value.trim();
  try {
    wort = (await frage(erst ? 'passwort' : 'anmelden', { method: 'POST', body: JSON.stringify(erst ? { neu: w, lang } : { wort: w, lang }) })).marke;
  } catch (f) {
    $('fehler').textContent = f.message;
    return;
  }
  $('wort').value = '';
  lager(lang ? 'localStorage' : 'sessionStorage')?.setItem('auswertung-marke', wort);
  oeffne();
};

const balken = (L, von) => E('div', { class: 'balken' }, L.map(([t, n, dazu]) => [E('span', {}, t), E('u', {}, E('i', { style: `width:${von ? Math.max(0.5, (n / von) * 100) : 0}%` })), E('b', {}, String(n), dazu && E('small', {}, ' ' + dazu))]));
function lade(name, text, typ) {
  const a = E('a', { href: URL.createObjectURL(new Blob([text], { type: typ })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const gartenwort = k => (GAERTEN.find(g => g[0] === k) || [0, k || ''])[1];
function tabellen(w) {
  lade('Test Personen.csv', csv([
    ['Kennung', 'Einladung', 'Beginn', 'Zuletzt', 'Aktiv (min)', 'Garten', 'Gerät', 'Browser', 'Bildschirm', 'Grafikkarte', 'Bilder je Sekunde', 'Ladezeit (s)', ...AUFGABEN.flatMap(a => [a.kurz, a.kurz + ': Note', a.kurz + ': Text']), ...SCHLUSS.map(f => f.frage), 'Fehler'],
    ...w.leute.map(l => [l.id, EINLADUNGEN[l.von] || l.von, wann(l.seit), wann(l.zuletzt), l.aktiv / 60e3, gartenwort(l.garten), l.system, l.browser, l.schirm, l.karte, l.bilder, l.lade && l.lade / 1000,
      ...AUFGABEN.flatMap(a => { const q = l.A[a.id]; return [q ? (q.wie === 'aus' ? 'nicht geschafft' : q.wie === 'ohne' ? 'mochte nicht' : 'geschafft') : l.schritte.has(a.id) ? 'geschafft, ohne Antwort' : '', q && q.note, q && q.text]; }),
      ...SCHLUSS.map(f => l.schluss && l.schluss[f.id]), l.fehler.length]),
  ]), 'text/csv;charset=utf-8');
  setTimeout(() => lade('Test Rueckmeldungen.csv', csv([['Zeit', 'Art', 'Text', 'Einladung', 'Gerät', 'Browser', 'Seite', 'Kennung'], ...w.meldungen.map(m => [wann(m.t), (MELDUNG.find(q => q[0] === m.art) || [0, m.art])[1], m.text, EINLADUNGEN[m.von] || m.von, m.system, m.browser, m.seite, m.id])]), 'text/csv;charset=utf-8'), 600);
}
function zeige() {
  const gefiltert = wahl === 'alle' ? roh : { leute: roh.leute.filter(l => l.von === wahl), post: roh.post.filter(q => roh.leute.some(l => l.id === q.id && l.von === wahl)) },
    w = werte(gefiltert), n = w.leute.length, neu = roh.leute.length ? Math.max(...roh.leute.map(l => l.zuletzt)) : 0;
  $('stand').textContent = neu ? 'Zuletzt etwas gekommen: ' + wann(neu) : '';
  const wo = reiter(),
    oben = V.da && E('nav', { class: 'reiter' }, REITER.map(([k, t]) => E('a', { href: '#' + k, 'aria-current': k === wo ? 'page' : null }, t)));
  if (wo) {
    fuell($('seite'), oben, wo === 'bibliothek' ? B.seite() : V[wo]());
    oben.scrollLeft = oben.querySelector('[aria-current]').offsetLeft - oben.offsetLeft - 60; // (five of them are broader than a phone)
    return;
  }
  const fertig = w.weg[w.weg.length - 1][1],
    knapp = n < 5 ? 'Bei so wenigen Leuten sagen Mittelwerte noch wenig.' : '';
  const kasten = (gross, was, klein) => E('div', {}, E('b', {}, gross), E('span', {}, was), klein && E('small', {}, klein));
  fuell($('seite'), oben,
    E('div', { class: 'leiste' },
      E('select', { 'aria-label': 'Einladung', onchange: e => ((wahl = e.target.value), zeige()) }, [['alle', 'Alle Einladungen'], ...[...new Set(roh.leute.map(l => l.von))].map(v => [v, EINLADUNGEN[v] || v])].map(([k, t]) => E('option', { value: k, selected: k === wahl }, t))),
      E('span'), E('button', { class: 'taste leicht', onclick: e => ((e.target.disabled = true), oeffne()) }, 'Neu laden'), E('button', { class: 'taste leicht', onclick: () => tabellen(w) }, 'Tabellen für Excel')),
    einrichten(),
    !n && E('div', { class: 'leer' }, E('h2', {}, 'Noch niemand da'), E('p', {}, 'Sobald jemand mitmacht, steht hier, wie weit er gekommen ist.')),
    n > 0 && E('div', { class: 'zahlen' },
      kasten(String(n), n === 1 ? 'Person hat begonnen' : 'Leute haben begonnen', `${w.aufgaben[0].geschafft} haben einen Garten geöffnet`),
      kasten(String(fertig), fertig === 1 ? 'ist ganz fertig' : 'sind ganz fertig', n ? Math.round((fertig / n) * 100) + ' % von allen' : ''),
      kasten(zahl(w.note, 0), 'von 100 Punkten für die Bedienung', w.notenspanne ? `± ${zahl(w.notenspanne, 0)} bei ${w.umux.length} Antworten; üblich sind rund 68` : `${w.umux.length} Antworten; üblich sind rund 68`),
      kasten(String(w.fehler.reduce((a, f) => a + f.wer, 0) ? w.fehler.length : 0), w.fehler.length === 1 ? 'Fehler der Seite' : 'verschiedene Fehler der Seite', w.fehler.length ? `der häufigste bei ${w.fehler[0].wer} ${w.fehler[0].wer === 1 ? 'Person' : 'Leuten'}` : 'keiner gemeldet')),
    n > 0 && knapp && E('p', { class: 'leise' }, knapp),
    n > 0 && themen(w),
    n > 0 && [
      E('h2', {}, 'Wie weit kommen die Leute?'), balken(w.weg.map(([t, z]) => [t, z, n ? Math.round((z / n) * 100) + ' %' : '']), n),
      E('h2', {}, 'Was ist leicht, was schwer?'), E('p', { class: 'leise' }, 'Noten von 1 (sehr schwer) bis 7 (sehr leicht). Üblich sind 5,3 bis 5,5; darunter lohnt sich das Nachsehen. Bei „Stimmt er?“ heißt 7: sofort wiedererkannt.'),
      E('div', { class: 'tafel' }, E('table', { class: 'noten' }, E('tr', {}, ['Aufgabe', 'Note', '1 bis 7', 'Antworten', 'Nicht geschafft', 'Dauer'].map(t => E('th', {}, t))), w.aufgaben.map(a => {
        const Z = [1, 2, 3, 4, 5, 6, 7].map(i => a.noten.filter(z => z === i).length), m = Math.max(1, ...Z);
        return E('tr', {}, E('td', {}, a.kurz), E('td', { class: a.noten.length >= 5 && a.note + a.spanne < 5.5 ? 'schwach' : '' }, zahl(a.note), a.spanne ? E('small', { class: 'leise' }, ' ± ' + zahl(a.spanne)) : ''), E('td', {}, E('span', { class: 'stufen', role: 'img', 'aria-label': Z.join(', ') }, Z.map(z => E('i', { style: `height:${(z / m) * 100}%` })))), E('td', {}, String(a.noten.length)), E('td', {}, String(a.aus), a.ohne > 0 && E('small', { class: 'leise' }, ` · ${a.ohne} mochten nicht`)), E('td', {}, dauer(a.dauer)));
      }))),
      E('h2', {}, 'Was sie schreiben'), zettel(w),
      E('h2', {}, 'Schlussfragen'), E('p', { class: 'leise' }, `${w.umux.length} von ${n} haben sie beantwortet.`),
      E('div', { class: 'paar' }, w.schluss.filter(f => f.zahl).map(f => E('div', {}, E('h3', {}, f.frage), balken(f.zahl, Math.max(1, ...f.zahl.map(z => z[1])))))),
      w.schluss.filter(f => f.texte && f.texte.length).map(f => [E('h3', {}, f.frage), E('div', { class: 'zettel' }, f.texte.map(t => E('article', {}, E('p', {}, t.text), E('header', {}, [EINLADUNGEN[t.von] || t.von, t.system].join(' · ')))))]),
      E('h2', {}, 'Geräte und Fehler'),
      E('p', { class: 'leise' }, `Bis der Garten steht, dauert es beim ersten Mal in der Mitte ${dauer(w.lade)}. ${w.gemessen ? `Bei ${w.ruckelt} von ${w.gemessen} Leuten ruckelt es (unter 20 Bilder in der Sekunde).` : ''}`),
      E('div', { class: 'paar' }, E('div', {}, E('h3', {}, 'Gerät'), balken(w.systeme, n)), E('div', {}, E('h3', {}, 'Browser'), balken(w.browser, n))),
      w.fehler.length > 0 && [E('h3', {}, 'Fehler der Seite'), E('div', { class: 'zettel' }, w.fehler.slice(0, 25).map(f => E('article', {}, E('p', {}, f.text), E('header', {}, `${f.wer} ${f.wer === 1 ? 'Person' : 'Leute'} · ${f.wo.slice(0, 5).join(' · ')}`))))],
      E('h2', {}, 'Alle, die mitmachen'),
      E('div', { class: 'tafel' }, E('table', { class: 'leute' }, E('tr', {}, ['Beginn', 'Einladung', 'Garten', 'Gerät', 'Aufgaben', 'Aktiv', 'Schluss', ''].map(t => E('th', {}, t))), [...w.leute].reverse().map(l => E('tr', {}, E('td', {}, wann(l.seit)), E('td', {}, EINLADUNGEN[l.von] || l.von), E('td', {}, gartenwort(l.garten)), E('td', {}, l.system + ', ' + l.browser), E('td', {}, `${Object.keys(l.A).length} von ${AUFGABEN.length}`), E('td', {}, dauer(l.aktiv)), E('td', {}, l.schluss ? 'ja' : ''), E('td', {}, loesche(l)))))),
      w.mails.length > 0 && [E('h3', {}, 'Hier darfst du nachfragen'), E('p', {}, w.mails.join(', '))],
      E('h2', {}, 'Nach dem Test'), E('p', {}, 'Lade zuerst die Tabellen herunter. Danach lässt sich hier alles auf einmal löschen.'), allesWeg(),
    ]
  );
}
// ---------------- before it begins: imprint and switch; afterwards a line that opens again ----------------
let richteEin = false;
function einrichten() {
  const e = roh.einstellung || {}, frei = e.frei || 'nein', offen = richteEin || frei !== 'ja',
    WORT = { ja: 'Der Test ist offen.', nein: 'Der Test ist geschlossen. Neue Leute können nicht anfangen, wer schon dabei ist, kann weitermachen.', aus: 'Der Test ist beendet. Wer den Link öffnet, liest, dass er vorbei ist.' };
  if (!offen) return E('div', { class: 'filter' }, E('span', { class: 'chip fertig' }, 'Offen'), E('button', { onclick: () => ((richteEin = true), zeige()) }, 'Impressum, Links, Schließen'));
  const feld = E('textarea', { rows: 5, maxlength: 800, 'aria-label': 'Impressum', placeholder: 'Vorname Name\nStraße 1\n12345 Ort\nname@beispiel.de' }), sagt = E('p', { role: 'alert', class: 'schwach' });
  feld.value = e.impressum || '';
  const tu = (d, b) => async () => {
      b.disabled = true;
      try { await sag('einstellung', d()); richteEin = false; await oeffne(); } catch (f) { sagt.textContent = f.message; b.disabled = false; }
    },
    knopf = (t, d, pri) => { const b = E('button', { class: 'taste' + (pri ? '' : ' leicht') }, t); b.onclick = tu(d, b); return b; };
  return E('section', { class: 'ein' }, E('h2', {}, frei === 'ja' ? 'Einstellungen' : 'Einrichten'), E('p', {}, WORT[frei]),
    E('h3', {}, 'Impressum'), E('p', { class: 'leise' }, 'Name, Straße, Ort und E-Mail, jede Angabe in eine Zeile. Das steht öffentlich auf der Testseite und ist Pflicht, bevor jemand mitmacht.'), feld, sagt,
    E('div', { class: 'leiste' }, knopf('Sichern', () => ({ impressum: feld.value })), frei !== 'ja' && knopf(frei === 'aus' ? 'Wieder öffnen' : 'Sichern und Test öffnen', () => ({ impressum: feld.value, frei: 'ja' }), true), frei !== 'nein' && knopf(frei === 'ja' ? 'Vorerst schließen' : 'Nur geschlossen halten', () => ({ frei: 'nein' })), frei === 'ja' && zweimal('Test beenden', 'Wirklich beenden?', () => sag('einstellung', { frei: 'aus' }))),
    E('h3', {}, 'Links zum Verschicken'), E('div', { class: 'tafel' }, E('table', {}, Object.entries(EINLADUNGEN).map(([k, t]) => E('tr', {}, E('td', {}, t), E('td', {}, new URL(k, location.href).href.replace(/^https?:\/\//, '')))))));
}
// ---------------- „Genau nachbauen“, below its switch: how often, whether it goes on, and the link with which Falko's own garden may ask too (dienst/nachbau.js) ----------------
function nachbau() {
  const N = roh.nachbau;
  if (!N) return null;
  const an = (roh.einstellung || {}).nachbau !== 'aus', wo = E('div', {}), sagt = E('p', { role: 'alert', class: 'schwach' });
  const tu = fn => async e => {
    const b = e.currentTarget;
    b.disabled = true;
    sagt.textContent = '';
    try { await fn(); } catch (f) { sagt.textContent = f.message; }
    b.disabled = false;
  };
  const gib = neu => async () => {
    const { id } = await sag('tuer', { neu }), link = HIN(id);
    fuell(wo, E('p', {}, 'Öffne diesen Link einmal auf jedem Gerät, auf dem du planst. Danach geht es dort in deinem Garten und im Gartenplaner auf GitHub. Gib ihn nicht weiter: Wer ihn hat, baut auf deine Kosten.'),
      E('div', { class: 'tu' }, E('a', { class: 'taste', href: link, target: '_blank', rel: 'noopener noreferrer' }, 'Hier freischalten'), E('button', { class: 'taste leicht', onclick: async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(link); b.textContent = 'Kopiert'; } catch (f) { b.textContent = link; } } }, 'Link kopieren'), zweimal('Neuer Link', 'Der alte gilt dann nicht mehr', gib(true), true)));
  };
  return [E('p', { class: 'leise' }, !N.da ? 'Der Schlüssel von Anthropic liegt noch nicht auf der Testseite. Bis dahin ist es zu.' : `${an ? '' : 'Angehalten. '}Heute ${N.heute} Nachbauten von höchstens ${N.alleJeTag}, diesen Monat ${N.monat} von ${N.alleJeMonat}, geschätzt ${zahl(N.monat / 10, 2)} US-Dollar.`),
    N.da && E('div', { class: 'leiste' }, E('button', { class: 'taste leicht', onclick: tu(async () => { await sag('einstellung', { nachbau: an ? 'aus' : 'an' }); await oeffne(); }) }, an ? 'Für alle anhalten' : 'Wieder für alle erlauben'), E('button', { class: 'taste leicht', onclick: tu(gib(false)) }, 'Für meinen eigenen Garten freischalten')), sagt, wo];
}
// ---------------- what becomes of it: the subjects Claude has put together, and Falko's click ----------------
const STAND = { frage: 'Deine Entscheidung', neu: 'Neu', verbessern: 'Kommt dran', laeuft: 'Wird gebaut', fertig: 'Umgesetzt', nein: 'Nicht' },
  SCHWERE = ['', 'klein', 'stört', 'hält auf'];
const AUTO = [['aus', 'Nur, was ich anklicke'], ['fehler', 'Fehler auch ohne Klick'], ['klein', 'Fehler und Kleines ohne Klick']];
let zeigeFertige = false;
const sag = (weg, d) => frage(weg, { method: 'POST', body: JSON.stringify(d) });
// „Verbessern“: a click is enough, a sentence of one's own may come along
function verbessern(thema, titel, dazu) {
  const kasten = E('div', { class: 'tu' }),
    los = async () => {
      const eigen = feld.value.trim();
      schick.disabled = true;
      try {
        await sag('thema', thema ? { id: thema.id, stand: 'verbessern', ...(eigen ? { was: (thema.was ? thema.was + '\n' : '') + 'Falko: ' + eigen } : {}) } : { titel, stand: 'verbessern', art: 'bedienung', was: eigen ? 'Falko: ' + eigen : '', dazu });
        await oeffne();
      } catch (e) {
        schick.disabled = false;
        schick.textContent = e.message;
      }
    },
    feld = E('textarea', { rows: 2, maxlength: 600, placeholder: 'Was genau soll anders werden? (muss nicht sein)', 'aria-label': 'Dein Wunsch dazu' }),
    schick = E('button', { class: 'taste', onclick: los }, 'An Claude geben'),
    // (beside a subject a button of weight, below a single message a quiet line)
    knopf = E('button', { class: thema ? 'taste' : '', onclick: () => (fuell(kasten, feld, schick, E('button', { onclick: () => fuell(kasten, knopf, neben) }, 'Doch nicht')), feld.focus()) }, 'Verbessern'),
    neben = thema && thema.stand !== 'nein' && nicht(thema);
  fuell(kasten, knopf, neben);
  return kasten;
}
const nicht = t => zweimal('Nicht umsetzen', 'Wirklich nicht?', () => sag('thema', { id: t.id, stand: 'nein' }));
function themen(w) {
  const T = roh.themen || [], je = new Map();
  for (const z of roh.zu || []) je.set(z.thema, [...(je.get(z.thema) || []), z]);
  const sort = { frage: 0, neu: 1, verbessern: 2, laeuft: 2, fertig: 3, nein: 4 },
    L = T.map(t => ({ ...t, leute: new Set((je.get(t.id) || []).map(z => z.id)).size })).sort((a, b) => sort[a.stand] - sort[b.stand] || b.schwere - a.schwere || b.leute - a.leute),
    offen = L.filter(t => !['fertig', 'nein'].includes(t.stand)), zu = L.filter(t => ['fertig', 'nein'].includes(t.stand)),
    auto = (roh.einstellung || {}).auto || 'aus';
  const zeile = t => E('article', {},
    E('header', {}, E('span', { class: 'chip ' + t.stand }, STAND[t.stand]), E('span', {}, [t.leute ? `${t.leute} ${t.leute === 1 ? 'Person' : 'Leute'}` : '', t.art === 'fehler' ? 'Fehler' : t.art === 'wunsch' ? 'Wunsch' : 'Bedienung', SCHWERE[t.schwere]].filter(Boolean).join(' · '))),
    E('h3', {}, t.titel), t.was && E('p', {}, t.was), t.notiz && E('p', {}, E('b', {}, 'Umgesetzt: '), t.notiz),
    ['frage', 'neu', 'nein'].includes(t.stand) && verbessern(t), t.stand === 'verbessern' && E('div', { class: 'tu' }, nicht(t)));
  return [E('h2', {}, 'Was daraus wird'),
    E('p', { class: 'leise' }, 'Claude liest die Rückmeldungen, fasst sie zu Themen zusammen und setzt um, was du freigibst. Neues kommt geprüft auf die Testseite.'),
    E('div', { class: 'filter', role: 'group', 'aria-label': 'Was Claude ohne Rückfrage verbessert' }, AUTO.map(([k, t]) => E('button', { 'aria-pressed': String(k === auto), onclick: async e => { e.target.disabled = true; try { await sag('einstellung', { auto: k }); await oeffne(); } catch (f) { e.target.textContent = f.message; } } }, t))),
    offen.length ? E('div', { class: 'zettel themen' }, offen.map(zeile)) : E('p', {}, T.length ? 'Gerade ist nichts offen.' : 'Noch keine Themen. Du kannst unten bei jeder Rückmeldung auch selbst „Verbessern“ anklicken.'),
    zu.length > 0 && E('div', { class: 'filter' }, E('button', { 'aria-pressed': String(zeigeFertige), onclick: () => ((zeigeFertige = !zeigeFertige), zeige()) }, `Erledigt ${zu.length}`)),
    zu.length > 0 && zeigeFertige && E('div', { class: 'zettel themen' }, zu.map(zeile))];
}
function zettel(w) {
  const L = [...w.meldungen.map(m => ({ ...m, was: (MELDUNG.find(q => q[0] === m.art) || [0, 'Rückmeldung'])[1] })), ...w.aufgaben.flatMap(a => a.texte.map(t => ({ ...t, art: t.wie === 'aus' ? 'klemmt' : 'aufgabe', was: a.kurz + (t.wie === 'aus' ? ', nicht geschafft' : `, Note ${t.note}`) })))].sort((a, b) => b.t - a.t),
    F = [['alle', 'Alles'], ...MELDUNG, ['aufgabe', 'Zu den Aufgaben']];
  const G = art === 'alle' ? L : L.filter(m => m.art === art);
  return [E('div', { class: 'filter' }, F.map(([k, t]) => E('button', { 'aria-pressed': String(k === art), onclick: () => ((art = k), (viele = false), zeige()) }, `${t} ${k === 'alle' ? L.length : L.filter(m => m.art === k).length}`))),
    G.length ? E('div', { class: 'zettel' }, G.slice(0, viele ? 500 : 12).map(m => E('article', {}, E('header', {}, E('b', {}, m.was), E('span', {}, wann(m.t)), E('span', {}, [EINLADUNGEN[m.von] || m.von, m.system, m.browser].filter(Boolean).join(' · '))), m.text && E('p', {}, m.text),
      m.bericht && E('details', {}, E('summary', {}, 'Fehlerbericht'), E('pre', {}, m.bericht)),
      m.bild && E('button', { onclick: async e => { const b = e.target; b.disabled = true; try { const r = await frage(`bild?id=${m.id}&nr=${m.nr}`); if (/^data:image\/(jpeg|webp);base64,/.test(r.daten)) b.replaceWith(E('img', { src: r.daten, alt: 'Bild zur Rückmeldung' })); } catch (f) { b.textContent = f.message; } } }, 'Bild zeigen'),
      m.nr && m.text && !(roh.zu || []).some(z => z.id === m.id && z.nr === m.nr) && verbessern(null, m.text.replace(/\s+/g, ' ').slice(0, 88), [[m.id, m.nr]]),
      typeof m.garten === 'string' && m.garten.startsWith(location.origin + '/planer/') && E('a', { href: m.garten, target: '_blank', rel: 'noopener' }, 'Garten öffnen'))))
      : E('p', { class: 'leise' }, 'Noch nichts.'),
    G.length > 12 && !viele && E('div', { class: 'filter' }, E('button', { onclick: () => ((viele = true), zeige()) }, `Alle ${G.length} zeigen`))];
}
// deleting asks twice, in the button itself
function zweimal(text, sicher, tu, selbst) {
  const b = E('button', { class: 'taste leicht', onclick: async () => {
    if (!b.dataset.s) { b.dataset.s = 1; b.textContent = sicher; setTimeout(() => { delete b.dataset.s; b.textContent = text; }, 6000); return; }
    b.disabled = true;
    try { await tu(); if (!selbst) await oeffne(); } catch (e) { b.textContent = e.message; b.disabled = false; }
  } }, text);
  return b;
}
const loesche = l => { const b = zweimal('Löschen', 'Wirklich?', () => frage('weg', { method: 'POST', body: JSON.stringify({ id: l.id }) })); b.style.cssText = 'min-height:34px;padding:0 12px;font-size:14px;font-weight:400'; return b; };
const allesWeg = () => zweimal('Alles löschen', 'Wirklich alles löschen? Das geht nicht zurück', () => frage('weg', { method: 'POST', body: JSON.stringify({ alles: true }) }));

if (HER) {
  $('tuer').querySelector('h1').textContent = '„Genau nachbauen“ freischalten';
  $('satz').textContent = 'Melde dich mit dem Passwort der Auswertung an. Wer beim Test mitmacht, braucht das nicht: Auf der Testseite ist es schon frei.';
}
wort = lager('localStorage')?.getItem('auswertung-marke') || lager('sessionStorage')?.getItem('auswertung-marke') || '';
if (wort) { $('tuer').hidden = true; oeffne(); }
fetch('api/stand').then(r => r.json()).then(({ eingerichtet }) => {
  if (eingerichtet !== false) return;
  erst = true;
  $('satz').textContent = 'Leg jetzt ein Passwort fest, mindestens 10 Zeichen. Damit kommst du künftig hier herein.';
  $('wort').autocomplete = 'new-password';
  $('wort').minLength = 10;
  $('tuer').querySelector('button').textContent = 'Festlegen und öffnen';
}).catch(() => {});
window.AUSWERTUNG = { get roh() { return roh; }, mittel }; // (tests)
