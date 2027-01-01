// The account on the planner's pages (docs/planer/konten.md): log in, keep the gardens of this browser in the account, take them along to another device. Bundled by itself and named only in
// the pages of the two websites that have a service (erprobung/bauen.py); the planner itself knows of it no more than window.PLANER_KONTO:
//   { mail: '' | address, stand(): a sentence about the last time, oeffne(what?): its window }          event „gp-konto“ on the window when something about it has changed
//   konto.js?seite=start | neu | garten | alles
// Nobody needs an account: without one, and without a net, everything goes on as before.
import qrcode from 'qrcode-generator';
import { T } from '../../src/grund/grund_text.js';
import { GPFENSTER } from '../../src/grund/ablage/gaerten_fenster.js';
import { ABLAGE as EIGENE } from '../../src/grund/ablage/ablage.js';
import { RAUM } from '../../src/grund/ablage/raum.js';
import { FUNKTIONEN } from '../../src/grund/funktionen.js';
import { ABGLEICH, WEGE } from './abgleich.js';
import { adresse, schluessel, zuEinfach } from './schluessel.js';
import { STIL } from './stil.js';

const SEITE = new URL(import.meta.url).searchParams.get('seite') || 'start',
  W = window,
  { E, knopf } = GPFENSTER,
  // (the page's own shelf, so that it draws anew what comes from the account; its garden is opened with ?g=<id>)
  regal = () => W.PLANER_ABLAGE || EIGENE,
  offen = () => (SEITE === 'garten' && (begonnen || W.PAV_LOADED) && new URLSearchParams(location.search).get('g')) || '',
  MERK = 'gp-konto-stand';
let begonnen = false, // is the garden of this page open (before that its newest version is asked for: vorher)
  ich = null, // what the service says about this visitor
  F = null; // the windows of this page
const fenster = () => F || (F = GPFENSTER.auf());

async function frage(art, weg, d, mehr) {
  const r = await fetch('/api/' + weg, { method: art, credentials: 'same-origin', ...(d ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) } : {}), ...mehr });
  let j = {};
  try {
    j = await r.json();
  } catch (e) {
    // (no answer of ours: a page that says the service is away)
    if (r.ok) throw new Error('unlesbar');
  }
  return { s: r.status, j };
}
// for the windows: the answer, or the sentence that says why not
async function sag(weg, d) {
  let r;
  try {
    r = await frage('POST', weg, d);
  } catch (e) {
    throw new Error(T('Keine Verbindung. Versuch es gleich noch einmal.'));
  }
  if (r.s >= 200 && r.s < 300) return r.j;
  throw Object.assign(new Error(r.j.grund ? T(r.j.grund) : T('Der Dienst antwortet gerade nicht. Versuch es gleich noch einmal.')), { status: r.s });
}

// ---------------- the gardens: this browser and the account ----------------
// what both had in common last, for the account that is logged in (another one starts from nothing)
const merk = {
  roh() {
    try {
      return JSON.parse(localStorage.getItem(MERK)) || {};
    } catch (e) {
      return {};
    }
  },
  lies: () => (merk.roh().wer === ich.konto.seit ? merk.roh().M || {} : {}),
  schreib(M) {
    try {
      localStorage.setItem(MERK, JSON.stringify({ wer: ich.konto.seit, M }));
    } catch (e) {
      // (no room: compared from the start next time, nothing is lost)
    }
  },
};
const Z = { zuletzt: 0, laeuft: 0, fehler: '', neuer: false, uhr: 0, wann: 0, naechste: 0, fragen: false };
let A = null;
function abgleich() {
  if (A) return A;
  // (written while the page is being left: the browser finishes small ones, a large one is sent next time)
  const weg = WEGE((art, w, d) => frage(art, w, d, document.hidden && d && JSON.stringify(d).length < 6e4 ? { keepalive: true } : undefined));
  return (A = ABGLEICH.mach({ ablage: regal(), dienst: weg, merk, offen, melde: neuerStand }));
}
// the garden he is planning in was changed on another device. A window, so that nobody misses it; asked once: who goes on here has the later state from his next change on
let gefragt = false;
const genannt = new Set();
function neuerStand(was, id) {
  if (gefragt) return;
  gefragt = true;
  if (document.pointerLockElement) document.exitPointerLock();
  const laden = knopf(T('Neuen Stand laden'), { pri: true, tu: 'neuerstand', onclick: async () => {
      laden.disabled = true;
      laden.textContent = T('Einen Moment …');
      // (from here on this page writes nothing any more: laden.js)
      W.PLANER_WECHSEL = true;
      if (await abgleich().nimm(id).catch(() => null)) return (RAUM.gilt(id), location.reload());
      W.PLANER_WECHSEL = false;
      d.close();
      fenster().melde(T('Keine Verbindung. Versuch es gleich noch einmal.'));
      gefragt = false;
    } }),
    d = fenster().fenster(
      T('Auf einem anderen Gerät ging es weiter'),
      E('p', {}, T('Dieser Garten wurde dort geändert. Planst du lieber hier weiter, gilt ab der nächsten Änderung dein Stand von hier, und der andere liegt unter „Frühere Stände“.')),
      E('div', { class: 'gp-tasten' }, knopf(T('Hier weiterplanen'), { tu: 'bleib', onclick: () => d.close() }), laden)
    );
  laden.focus();
}
async function gleiche(nur) {
  if (!ich || !ich.konto) return null;
  Z.laeuft++;
  try {
    // (what was planned last and has not reached the shelf yet: raum.js)
    if (!offen()) await RAUM.heim().catch(() => 0);
    // (two windows of the same browser: one after the other)
    const tu = () => abgleich().gleiche(nur),
      r = navigator.locks ? await navigator.locks.request('gp-konto', tu) : await tu();
    Object.assign(Z, { zuletzt: Date.now(), fehler: '', neuer: r.neuer });
    // (two people planning in the same garden at the same time: said once)
    const name = r.streit.find(n => !genannt.has(n));
    if (name) {
      genannt.add(name);
      fenster().melde(T('„{name}“ wurde auf zwei Geräten geändert. Es gilt der spätere Stand, der andere liegt unter „Frühere Stände“.', { name }));
    }
    return r;
  } catch (e) {
    Z.fehler = e.status === 507 || e.status === 413 ? T(e.message) : e.status === 401 ? 'ab' : 'netz';
    // (logged out somewhere else, or the time is over)
    if (e.status === 401) ((ich.konto = null), sage());
    return null;
  } finally {
    Z.laeuft--;
    if (!Z.fehler) Z.naechste = Date.now() + 25000;
    sage();
  }
}
// is there anything on this shelf the account has not got? (the program writes more than what makes the garden: which window is open, which hint was read)
async function neues() {
  const M = merk.lies(),
    L = await regal().liste();
  return L.some(k => !M[k.id] || M[k.id].weg || M[k.id].g !== k.geaendert) || Object.keys(M).some(id => !M[id].weg && !L.some(k => k.id === id));
}
// after a change: a few seconds later, and not more often than twice a minute while somebody is planning. fragen: even when nothing is new here, another device may have been at work
function bald(ms = 5000, fragen) {
  if (!ich || !ich.konto) return;
  Z.fragen = Z.fragen || !!fragen;
  const wann = Math.max(Date.now() + ms, Z.naechste);
  // (on its way already: who changes something every few seconds does not put it off again and again)
  if (Z.uhr && Z.wann <= wann) return;
  clearTimeout(Z.uhr);
  Z.wann = wann;
  Z.uhr = setTimeout(async () => {
    Z.uhr = 0;
    // (a slow device is still at it: they do not queue up)
    if (Z.laeuft) return bald();
    if (!Z.fragen && !(await neues())) return;
    Z.fragen = false;
    gleiche();
  }, wann - Date.now());
}
const uhrzeit = t => new Date(t).toLocaleTimeString(T.sprache === 'en' ? 'en-GB' : 'de-DE', { hour: '2-digit', minute: '2-digit' });
function stand() {
  if (!ich || !ich.konto) return '';
  if (Z.fehler === 'netz') return T('Gerade ohne Verbindung. Gesichert wird, sobald sie wieder da ist.');
  if (Z.fehler) return Z.fehler;
  if (Z.neuer) return T('Auf einem anderen Gerät gibt es einen neueren Stand. Er kommt, wenn du den Garten neu öffnest.');
  return Z.zuletzt ? T('In deinem Konto gesichert, zuletzt um {uhr} Uhr.', { uhr: uhrzeit(Z.zuletzt) }) : T('Wird mit deinem Konto abgeglichen …');
}
const sage = () => {
  const L = document.querySelector('[data-gp-konto]');
  if (L && ich && ich.an.includes('konto')) {
    L.hidden = false;
    L.textContent = ich.konto ? T('Mein Konto') : T('Im Konto sichern …');
  }
  W.dispatchEvent(new Event('gp-konto'));
};

// ---------------- windows ----------------
const feldMail = (o = {}) => E('input', { type: 'email', name: 'username', autocomplete: 'username', inputmode: 'email', spellcheck: 'false', autocapitalize: 'off', required: true, maxlength: 120, ...o });
function feldWort(neu, o = {}) {
  const f = E('input', { type: 'password', name: neu ? 'new-password' : 'password', autocomplete: neu ? 'new-password' : 'current-password', required: true, maxlength: 200, ...o }),
    zeig = E('button', { type: 'button', 'aria-pressed': 'false', onclick: () => {
      const an = f.type === 'password';
      f.type = an ? 'text' : 'password';
      zeig.textContent = an ? T('Verbergen') : T('Zeigen');
      zeig.setAttribute('aria-pressed', String(an));
      f.focus();
    } }, T('Zeigen'));
  return [E('span', { class: 'ko-wort' }, f, zeig), f];
}
const feld = (name, inhalt, dazu) => E('label', { class: 'ko-feld' }, name, inhalt, dazu && E('span', { class: 'ko-leise' }, dazu));
// a form with one thing to do: tu() may throw a sentence
function form(taste, teile, tu) {
  const fehler = E('p', { class: 'ko-fehler', role: 'alert' }),
    los = E('button', { type: 'submit', class: 'gp-knopf pri ko-gross' }, taste),
    f = E('form', { class: 'ko-form', novalidate: true, onsubmit: async e => {
      e.preventDefault();
      fehler.textContent = '';
      los.disabled = true;
      los.textContent = T('Einen Moment …');
      try {
        await tu();
      } catch (x) {
        fehler.textContent = x.message;
      }
      los.disabled = false;
      los.textContent = taste;
    } }, ...teile.filter(Boolean), fehler, los);
  return f;
}
const link = (text, fn, tu) => E('button', { type: 'button', class: 'gp-text', 'data-tu': tu, onclick: fn }, text);
const ruf = (d, was) => (d.close(), oeffne(was));
// one is in: who one is, what is here goes along, what is in the account comes
async function drin(d) {
  const vorher = (await regal().liste()).length;
  ich = (await frage('GET', 'ich')).j;
  W.SEITE_FUNKTIONEN = ich.an;
  tore();
  if (d) d.close();
  sage();
  if (!ich.konto) return fenster().melde(T('Der Browser behält die Anmeldung nicht. Vielleicht sind Cookies ausgeschaltet.'));
  const r = await gleiche(),
    n = vorher === 1 ? T('Dein Garten ist jetzt in deinem Konto.') : vorher ? T('Deine {n} Gärten sind jetzt in deinem Konto.', { n: vorher }) : '';
  fenster().melde([T('Angemeldet.'), r ? n : stand(), r && r.runter > 0 && (r.runter === 1 ? T('Ein Garten kam dazu.') : T('{n} Gärten kamen dazu.', { n: r.runter }))].filter(Boolean).join(' '));
}
const mailVon = f => {
  const m = adresse(f.value);
  if (m) return m;
  f.focus();
  throw new Error(T('Diese E-Mail-Adresse stimmt nicht ganz.'));
};
const wortVon = (f, mail) => {
  const s = zuEinfach(f.value, mail);
  if (!s) return f.value;
  f.focus();
  throw new Error(T(s));
};
function anmelden(neu, vorab = '') {
  const mail = feldMail(),
    [wortFeld, wort] = feldWort(neu),
    bleib = E('input', { type: 'checkbox', checked: true });
  mail.value = vorab;
  const d = fenster().fenster(
    neu ? T('Behalte deine Gärten') : T('Anmelden'),
    E('p', {}, neu ? T('Mit einem Konto liegen sie sicher. Du öffnest sie auf jedem Gerät und planst weiter, wann du willst.') + (ich.seite === 'test' ? ' ' + T('Es bleibt dir auch nach dem Test.') : '') : T('Dann kommen deine Gärten aus dem Konto auf dieses Gerät.')),
    form(neu ? T('Konto anlegen') : T('Anmelden'), [
      feld(T('E-Mail'), mail),
      feld(T('Passwort'), wortFeld, neu && T('Mindestens 8 Zeichen, am besten drei Wörter hintereinander.')),
      E('label', { class: 'ko-haken' }, bleib, E('span', {}, T('Auf diesem Gerät angemeldet bleiben'))),
    ], async () => {
      const m = mailVon(mail),
        w = neu ? wortVon(wort, m) : wort.value;
      if (!w) throw (wort.focus(), new Error(T('Das Passwort fehlt noch.')));
      try {
        await sag('konto/' + (neu ? 'neu' : 'an'), { mail: m, schluessel: await schluessel(m, w), lang: bleib.checked });
      } catch (e) {
        // (there is an account already: the same words may open it)
        if (e.status === 409 && neu) return void (d.close(), anmelden(false, m), fenster().melde(e.message));
        throw e;
      }
      await drin(d);
    }),
    E('div', { class: 'ko-links' }, neu ? link(T('Ich habe schon ein Konto'), () => ruf(d, 'an'), 'an') : link(T('Neues Konto anlegen'), () => ruf(d, 'neu'), 'neu'), !neu && link(T('Passwort vergessen?'), () => ruf(d, 'vergessen'), 'vergessen'), !neu && link(T('Mit einem Code anmelden'), () => ruf(d, 'code'), 'code')),
    neu && E('p', { class: 'gp-klein', style: 'margin-top:14px' }, T('Deine Adresse ist nur dein Anmeldename, du bekommst keine Werbung.'), ' ', E('a', { href: '../datenschutz#konto', target: '_blank', rel: 'noopener', style: 'color:inherit' }, T('Was gespeichert wird')))
  );
  (vorab ? wort : mail).focus();
}
function vergessen() {
  fenster().fenster(
    T('Passwort vergessen'),
    E('p', {}, T('Bist du noch auf einem anderen Gerät angemeldet? Dann hol dir dort unter „Mein Konto“ einen Code und melde dich damit hier an.')),
    E('p', { style: 'margin-top:10px' }, T('Sonst schreib mir von der Adresse, mit der du dich angemeldet hast. Du bekommst einen Link für ein neues Passwort.'), ' ', E('a', { href: '../impressum', target: '_blank', rel: 'noopener', style: 'color:inherit' }, T('Zur Adresse'))),
    E('p', { class: 'gp-klein', style: 'margin-top:14px' }, T('Deine Gärten in diesem Browser bleiben, auch ohne Anmeldung.'))
  );
}
// a code of the other device: typed in here, or out of a link (#anmelden=…)
function code(vorab = '') {
  const c = E('input', { type: 'text', autocomplete: 'one-time-code', autocapitalize: 'characters', spellcheck: 'false', maxlength: 14, placeholder: 'ABCDE-FGHJK' });
  c.value = vorab;
  const d = fenster().fenster(
    T('Mit einem Code anmelden'),
    E('p', {}, T('Den Code zeigt dir ein Gerät, auf dem du schon angemeldet bist: „Mein Konto“, dann „Code zeigen“.')),
    form(T('Anmelden'), [feld(T('Code'), c)], async () => (await sag('konto/einmal', { code: c.value }), drin(d)))
  );
  c.focus();
}
async function mitLink(c) {
  let r;
  try {
    r = await sag('konto/einmal', { code: c, schau: true });
  } catch (e) {
    return fenster().melde(e.message);
  }
  if (r.art === 'geraet') {
    const d = fenster().fenster(
      T('Hier anmelden?'),
      E('p', {}, T('Als {mail}. Deine Gärten kommen dann auch auf dieses Gerät.', { mail: r.mail })),
      form(T('Anmelden'), [], async () => (await sag('konto/einmal', { code: c }), drin(d)))
    );
    return;
  }
  const [wortFeld, wort] = feldWort(true),
    d = fenster().fenster(
      T('Neues Passwort'),
      E('p', {}, T('Für dein Konto {mail}.', { mail: r.mail })),
      form(T('Speichern und anmelden'), [E('input', { type: 'email', name: 'username', autocomplete: 'username', hidden: true, value: r.mail }), feld(T('Neues Passwort'), wortFeld, T('Mindestens 8 Zeichen, am besten drei Wörter hintereinander.'))], async () => {
        await sag('konto/einmal', { code: c, neu: await schluessel(r.mail, wortVon(wort, r.mail)) });
        await drin(d);
      })
    );
  wort.focus();
}
async function zeigCode() {
  let r;
  try {
    r = await sag('konto/geraet', {});
  } catch (e) {
    return fenster().melde(e.message);
  }
  const ziel = new URL('./#anmelden=' + r.code, location.href).href,
    q = qrcode(0, 'M');
  q.addData(ziel);
  q.make();
  // (drawn as one path: sharp at any size)
  const n = q.getModuleCount();
  let p = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x} ${y}h1v1h-1z`;
  const bild = E('span', {});
  bild.innerHTML = `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img"><path fill="#23241f" d="${p}"/></svg>`;
  bild.firstChild.setAttribute('aria-label', T('Code für die Kamera'));
  bild.firstChild.dataset.ziel = ziel;
  fenster().fenster(
    T('Auf einem anderen Gerät öffnen'),
    E('div', { class: 'ko-code' }, bild.firstChild, E('div', {}, E('p', {}, T('Halt die Kamera deines Handys auf das Muster und tipp auf den Link.')), E('p', { style: 'margin-top:10px' }, T('Oder geh dort auf „Anmelden“ und „Mit einem Code anmelden“:')), E('strong', { translate: 'no' }, r.code.slice(0, 5) + '-' + r.code.slice(5)))),
    E('p', { class: 'gp-klein' }, T('Der Code gilt zehn Minuten und nur einmal. Gib ihn niemandem, er öffnet dein Konto.'))
  );
}
function aendern() {
  const mail = feldMail({ autocomplete: 'email' }),
    [altFeld, alt] = feldWort(false),
    [neuFeld, neu] = feldWort(true, { required: false });
  mail.value = ich.konto.mail;
  const d = fenster().fenster(
    T('E-Mail oder Passwort ändern'),
    form(T('Speichern'), [feld(T('E-Mail'), mail), feld(T('Jetziges Passwort'), altFeld), feld(T('Neues Passwort'), neuFeld, T('Leer lassen, wenn es bleiben soll.'))], async () => {
      const m = mailVon(mail);
      if (!alt.value) throw (alt.focus(), new Error(T('Das jetzige Passwort fehlt noch.')));
      const w = neu.value ? wortVon(neu, m) : alt.value;
      await sag('konto/aendere', { schluessel: await schluessel(ich.konto.mail, alt.value), mail: m, neu: await schluessel(m, w) });
      ich.konto.mail = m;
      d.close();
      sage();
      fenster().melde(T('Gespeichert. Auf deinen anderen Geräten meldest du dich neu an.'));
    })
  );
  alt.focus();
}
function abmelden() {
  const weg = E('input', { type: 'checkbox' });
  const d = fenster().fenster(
    T('Abmelden'),
    E('p', {}, T('Deine Gärten bleiben im Konto.')),
    form(T('Abmelden'), [E('label', { class: 'ko-haken' }, weg, E('span', {}, T('Auch von diesem Gerät nehmen, zum Beispiel an einem fremden Rechner')))], async () => {
      if (weg.checked) {
        // only what is safe in the account, just as it lies here
        if (!(await gleiche())) throw new Error(T('Gerade ohne Verbindung. Erst wenn alles gesichert ist, nehme ich deine Gärten von diesem Gerät.'));
        const M = merk.lies(),
          ids = [...(await regal().liste()), ...(await regal().geloescht())].filter(k => M[k.id]).map(k => k.id);
        await sag('konto/ab', {});
        localStorage.removeItem(MERK);
        await regal().vergiss(ids);
        RAUM.vergiss(ids);
      } else await sag('konto/ab', {});
      ich = (await frage('GET', 'ich')).j;
      W.SEITE_FUNKTIONEN = ich.an;
      tore();
      A = null;
      d.close();
      if (weg.checked && SEITE === 'garten') return location.assign('./');
      sage();
      fenster().melde(T('Du bist abgemeldet.'));
    })
  );
}
function loeschen() {
  const [wortFeld, wort] = feldWort(false);
  const d = fenster().fenster(
    T('Konto löschen'),
    E('p', {}, T('Alle Gärten in deinem Konto werden sofort gelöscht, auch für deine anderen Geräte. Was in diesem Browser liegt, bleibt hier.')),
    form(T('Endgültig löschen'), [feld(T('Passwort'), wortFeld)], async () => {
      await sag('konto/weg', { schluessel: await schluessel(ich.konto.mail, wort.value) });
      localStorage.removeItem(MERK);
      ich = (await frage('GET', 'ich')).j;
      A = null;
      d.close();
      sage();
      fenster().melde(T('Dein Konto ist gelöscht.'));
    })
  );
  wort.focus();
}
async function mein() {
  const n = Object.values(merk.lies()).filter(m => !m.weg).length,
    zusatz = ich.konto.zusatz.map(id => FUNKTIONEN.da(id)).filter(Boolean);
  const zeile = (titel, text, taste, tu, was) => E('div', { class: 'gp-weg' }, E('b', {}, titel), E('p', {}, text), knopf(taste, { tu, onclick: () => ruf(d, was) }));
  const d = fenster().fenster(
    T('Mein Konto'),
    E('div', { class: 'ko-wer' }, E('b', { translate: 'no' }, ich.konto.mail), E('span', { class: 'ko-leise' }, n === 1 ? T('Ein Garten') : T('{n} Gärten', { n }))),
    E('p', { style: 'margin-bottom:14px' }, stand()),
    zusatz.length > 0 && E('p', { style: 'margin-bottom:14px' }, T('Für dich freigeschaltet: {was}', { was: zusatz.map(f => f.name).join(', ') })),
    zeile(T('Auf einem anderen Gerät'), T('Öffne den Planer am Handy oder Laptop, ohne das Passwort zu tippen.'), T('Code zeigen'), 'geraet', 'geraet'),
    zeile(T('E-Mail oder Passwort'), T('Danach meldest du dich auf deinen anderen Geräten neu an.'), T('Ändern'), 'aendern', 'aendern'),
    zeile(T('Abmelden'), T('Deine Gärten bleiben im Konto.'), T('Abmelden'), 'ab', 'ab'),
    E('div', { class: 'ko-links' }, link(T('Konto löschen'), () => ruf(d, 'loeschen'), 'loeschen'), E('a', { class: 'gp-text', href: '../datenschutz#konto', target: '_blank', rel: 'noopener' }, T('Datenschutz')))
  );
}
function oeffne(was) {
  // (in the garden the mouse may be caught: walking)
  if (document.pointerLockElement) document.exitPointerLock();
  const hier = ich.konto ? { geraet: zeigCode, aendern, ab: abmelden, loeschen } : { an: () => anmelden(false), neu: () => anmelden(true), vergessen, code };
  return (hier[was] || (ich.konto ? mein : () => anmelden(was !== 'an')))();
}

// ---------------- what this visitor does not have ----------------
// what leads to it is not shown; whoever gets there by another way (the search, a key) reads why it does not open (src/grund/funktionen.js: weg, tor)
function tore() {
  const L = FUNKTIONEN.LISTE.filter(f => f.weg || f.tor);
  let st = document.getElementById('funktionen-stil');
  if (!st) document.head.append((st = E('style', { id: 'funktionen-stil' })));
  st.textContent = L.filter(f => f.weg && !FUNKTIONEN.hat(f.id)).map(f => f.weg.join(',') + '{display:none!important}').join('\n');
  for (const f of L)
    for (const t of f.tor || []) {
      const [wo, was] = t.split('.'),
        alt = W[wo] && W[wo][was];
      if (!alt || alt.tor) continue;
      W[wo][was] = Object.assign((...a) => (FUNKTIONEN.hat(f.id) ? alt(...a) : void fenster().melde(T('„{name}“ ist eine Zusatzfunktion. Für dich ist sie noch nicht freigeschaltet.', { name: f.name }))), { tor: true });
    }
}

// ---------------- when the page begins ----------------
// before a garden is opened (laden.js): its newest version is fetched, should another device have made one. Not longer than one likes to wait
export async function vorher(id) {
  try {
    await bereit;
    if (ich && ich.konto) await Promise.race([gleiche(id), new Promise(ok => setTimeout(ok, 6000))]);
  } finally {
    begonnen = true;
  }
}
const bereit = (async () => {
  ich = await W.SEITE_ICH;
  tore();
  // (the big program brings its parts when it is there)
  const uhr = SEITE === 'garten' && setInterval(() => W.PAV_LOADED && (tore(), clearInterval(uhr)), 700);
  if (!ich || !ich.an || !ich.an.includes('konto')) return void (ich = null);
  document.head.append(E('style', { id: 'konto-stil' }, STIL));
  W.PLANER_KONTO = {
    get mail() {
      return ich.konto ? ich.konto.mail : '';
    },
    stand,
    oeffne,
    gleiche,
  };
})();
bereit.then(() => {
  if (!ich) return;
  sage();
  const L = document.querySelector('[data-gp-konto]');
  if (L) L.addEventListener('click', e => (e.preventDefault(), oeffne()));
  // a link that logs in, or that gives a new password; the address forgets it at once
  const nimm = () => {
    const m = /^#(?:anmelden|neues-passwort)=([A-Za-z0-9-]{8,40})$/.exec(location.hash);
    if (!m) return;
    history.replaceState(history.state, '', location.pathname + location.search);
    if (ich.konto && /anmelden/.test(m[0])) return fenster().melde(T('Du bist hier schon angemeldet.'));
    mitLink(m[1]);
  };
  nimm();
  W.addEventListener('hashchange', nimm);
  regal().hoer(() => bald());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      // (the shelf writes a blink after that moment, laden.js: a little later still. Who leaves the page does not come here any more)
      if (ich.konto) setTimeout(() => gleiche(), 600);
    } else if (Date.now() - Z.zuletzt > 15000) bald(300, true);
  });
  W.addEventListener('online', () => bald(500, true));
  // (in the garden its own newest version comes first, vorher; the others a little later)
  if (ich.konto) SEITE === 'garten' ? bald(8000, true) : gleiche();
  // (another device may be planning at the same time)
  setInterval(() => !document.hidden && Date.now() - Z.zuletzt > 90000 && bald(0, true), 30000);
});
