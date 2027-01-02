// The product test on the planner's own pages (docs/planer/erprobung.md): a button that says which task it is, a small card with the task and one question after it, a window for
// messages at any time, the questions at the end. Bundled by itself (erprobung/bauen.py) and named in the pages of the test's website only: the planner knows nothing of it.
//   mitmachen.js?seite=start | neu | garten | alles
// Nothing happens for somebody who has not agreed on the first page (seiten/index.html). Whatever comes up by itself lies on no button (rule 12, docs/features/auf-dem-handy.md): the
// button looks for a free corner, the card opens by itself only where there is room, and never while somebody drags, places something, types or has a window open.
import { POST, saeubere } from './post.js';
import { AUFGABEN as ALLE, naechste, LEICHT, SCHLUSS, MELDUNG } from './aufgaben.js';
import { STIL } from './stil.js';

// (nobody is asked for a function he does not have: as soon as the service has said which those are. In the preview there are no accounts)
let AUFGABEN = ALLE;
const SEITE = new URL(import.meta.url).searchParams.get('seite') || 'start',
  P = POST.mach({ lager: localStorage, holen: (...a) => fetch(...a) }),
  W = window,
  HANDY = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 560;

function E(was, o = {}, ...kinder) {
  const e = document.createElement(was);
  for (const [k, v] of Object.entries(o))
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  e.append(...kinder.flat().filter(k => k != null && k !== false));
  return e;
}
const fuell = (e, ...K) => e.replaceChildren(...K.flat().filter(k => k != null && k !== false));
const zeichen = (pfad, g = 18) => {
  const h = document.createElement('span');
  h.innerHTML = `<svg width="${g}" height="${g}" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pfad}</svg>`;
  return h.firstChild;
};
const Z = {
  liste: '<path d="M3 4.6l1.3 1.3L6.8 3.4M3 10l1.3 1.3L6.8 8.8M9.4 4.8H15M9.4 10.2H15M3.4 15.2h11.6"/>',
  sprech: '<path d="M3 4.2h12v8.2H8.4L5 15.2v-2.8H3z"/>',
  zu: '<path d="M4.6 4.6l8.8 8.8m0-8.8l-8.8 8.8"/>',
  herz: '<path d="M9 14.6S3.2 11.3 3.2 7.4A2.9 2.9 0 0 1 9 6.3a2.9 2.9 0 0 1 5.8 1.1C14.8 11.3 9 14.6 9 14.6z"/>',
};
const taste = (text, o = {}) => E('button', { type: 'button', class: 'mm-taste' + (o.pri ? ' pri' : '') + (o.weit ? ' weit' : ''), 'data-mm': o.tu, disabled: o.aus, onclick: o.fn }, text);
const link = (text, fn, tu) => E('button', { type: 'button', class: 'mm-link', 'data-mm': tu, onclick: fn }, text);

function los() {
  document.head.append(E('style', { id: 'mitmachen-stil' }, STIL));
  const wurzel = E('div', { id: 'mitmachen', 'data-sprache-frei': '' }),
    knopf = E('button', { type: 'button', class: 'mm-knopf', 'data-mm': 'knopf', 'aria-expanded': 'false', onclick: () => (karte.hidden ? auf() : zu()) }),
    // (what he does in it may make it larger: only what comes after that lies under it)
    karte = E('section', { class: 'mm-karte', role: 'region', 'aria-label': 'Test', hidden: true, onclick: () => setTimeout(() => (lagFrei = !karte.hidden && liegtFrei()), 80) });
  wurzel.append(knopf, karte);
  // (on „Meine Gärten“ the task is a strip at the very top of the page: there is no picture to float on, and it is the first thing somebody has to know)
  const BAND = SEITE === 'start';
  if (BAND) {
    karte.classList.add('mm-band');
    knopf.hidden = true;
  }
  // (the page below does not walk about or shoot its shortcuts while one types and clicks up here)
  for (const n of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'wheel', 'touchstart', 'touchmove', 'touchend', 'dblclick', 'contextmenu'])
    wurzel.addEventListener(n, e => e.stopPropagation(), { passive: true });
  const da = () => {
    const wo = document.fullscreenElement || document.body;
    if (wurzel.parentNode !== wo) BAND ? wo.prepend(wurzel) : wo.append(wurzel);
  };
  da();
  document.addEventListener('fullscreenchange', da);

  // ---------------- where one is ----------------
  const S = () => P.da() || { A: {}, S: {} },
    A = () => S().A || {},
    erledigt = id => !!A()[id],
    // (whoever has answered the last questions is through; only something new is offered to him)
    jetzt = () => naechste(AUFGABEN, S()),
    wieviel = n => (S().ende ? 'Neu zum Ausprobieren' : `Aufgabe ${n + 1} von ${AUFGABEN.length}`);
  let frage = null, // the task that is being asked about
    klickte = 0;
  addEventListener('pointerdown', () => (klickte = performance.now()), true);
  addEventListener('pointerup', () => (klickte = performance.now()), true);

  // a step somebody has taken, noticed by itself: once each
  function schritt(id, d = {}) {
    const s = S().S || {};
    if (s[id]) return;
    P.merk({ S: { ...s, [id]: Date.now() } });
    P.sag('schritt', { id, ...d });
    if (AUFGABEN.some(a => a.id === id) && !erledigt(id)) frage = frage || id;
    zeichne();
  }
  function fertig(id, d) {
    const seit = (S().los || {})[id];
    P.sag('aufgabe', { id, ...d, dauer: seit ? Math.max(0, ((S().S || {})[id] || Date.now()) - seit) : undefined });
    P.merk({ A: { ...A(), [id]: d.wie } });
    frage = null;
    zeichne();
  }

  // ---------------- the button: in a corner where nothing lies that can be clicked ----------------
  const beruehrt = 'button,a,input,select,textarea,label,summary,[role=button],[role=dialog],[role=menu],[tabindex],dialog,.gg-pan';
  // (the whole ground of the page is not in the way, a bar or a panel is)
  function frei(x, y, w, h) {
    if (x < 4 || y < 4 || x + w > innerWidth - 4 || y + h > innerHeight - 4) return false;
    // (looked at every 70 px: the button in nine places, the card in as many as it takes)
    const nx = Math.max(2, Math.ceil(w / 70)), ny = Math.max(2, Math.ceil(h / 70)), O = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) O.push([i / nx, j / ny]);
    for (const [i, j] of O)
      for (const e of document.elementsFromPoint(x + i * w, y + j * h)) {
        if (wurzel.contains(e)) continue;
        const b = e.getBoundingClientRect(), klein = b.width * b.height < innerWidth * innerHeight * 0.6;
        // (a small canvas is a picture inside of something, a thing to be turned in a window, say: what lies under it counts)
        if (/^(HTML|BODY|MAIN)$/.test(e.tagName) || (e.tagName === 'CANVAS' && !klein)) break;
        if (e.tagName === 'CANVAS') continue;
        const c = getComputedStyle(e);
        if (c.pointerEvents === 'none' || c.visibility === 'hidden') continue;
        if (e.matches(beruehrt) || e.closest(beruehrt)) return false;
        // something with a ground of its own that does not fill the page: a bar, a card – and a list that fills a phone over the garden (2.1.2027: the button lay on the prices)
        const fenster = HANDY && SEITE === 'garten' && !e.contains(document.querySelector('#stage canvas'));
        if (SEITE !== 'start' && SEITE !== 'alles' && (c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.backdropFilter !== 'none') && (klein || fenster)) return false;
      }
    return true;
  }
  let platz = null,
    daheim = 0,
    vonSelbst = false, // (the card came by itself: it goes by itself as soon as it lies on something)
    lagFrei = false; // (somebody opened it where nothing was: what opens under it afterwards is what he wants to see now. 2.1.2027: it lay on „Genau nachbauen“ in the window „Ideen“)
  const liegtFrei = () => (k => frei(k.left, k.top, k.width, k.height))(karte.getBoundingClientRect());
  function setze() {
    if (document.hidden || knopf.hidden || BAND) return;
    if ((vonSelbst || (lagFrei && !HANDY && !karte.matches(':hover'))) && !karte.hidden && !karte.contains(document.activeElement)) {
      if (!liegtFrei()) {
        // (a hint of the garden's that goes by itself, as a rule: a question somebody has already seen comes back once it has gone, but not again and again)
        if (performance.now() - aufSeit > 900 && ++gewichen <= 3) gefragt = '';
        return zu(true);
      }
    }
    const b = knopf.getBoundingClientRect(),
      w = b.width || 150, h = b.height || 44, r = innerWidth - w - 12, u = innerHeight - h - 12, m = Math.round((innerHeight - h) / 2),
      O = SEITE === 'neu' && !HANDY ? [[r, u - 26], [r, m], [r, 190]] : [[r, u], [r, u - 64], [12, u], [r, m], [12, m], [r, 72], [Math.round((innerWidth - w) / 2), u], [r, u - 130]];
    // (it stays where it is as long as it can, and goes home to its first corner once that has been free for a while: whoever opens the card there covers nothing with it)
    const fort = platz && karte.hidden && (platz[0] !== O[0][0] || platz[1] !== O[0][1]);
    daheim = fort && !knopf.matches(':hover') && frei(O[0][0], O[0][1], w, h) ? daheim + 1 : 0;
    if (daheim > 2) platz = O[0];
    if (platz && frei(platz[0], platz[1], w, h)) return (knopf.style.visibility = ''), stelle(platz);
    platz = O.find(([x, y]) => frei(x, y, w, h)) || null;
    // (no corner is free – a window fills the phone, say: the button waits until there is one)
    knopf.style.visibility = platz || !karte.hidden ? '' : 'hidden';
    if (platz) stelle(platz);
  }
  function stelle([x, y]) {
    if (BAND) return;
    knopf.style.left = x + 'px';
    knopf.style.top = y + 'px';
    if (karte.hidden || karte.classList.contains('mm-unten')) return;
    const k = karte.getBoundingClientRect(), b = knopf.getBoundingClientRect();
    karte.style.left = Math.max(12, Math.min(innerWidth - k.width - 12, x + b.width - k.width)) + 'px';
    karte.style.top = Math.max(12, y > innerHeight / 2 ? y - k.height - 10 : y + b.height + 10) + 'px';
  }
  setInterval(setze, 1200);
  addEventListener('resize', () => ((platz = null), setze()));

  // ---------------- the card ----------------
  function zeichne() {
    const a = jetzt(), n = AUFGABEN.filter(q => erledigt(q.id)).length, ende = !a && S().ende;
    knopf.classList.toggle('mm-klein', HANDY);
    knopf.classList.toggle('mm-neu', !!frage && karte.hidden);
    knopf.setAttribute('aria-label', frage ? 'Geschafft? Eine Frage dazu' : a ? wieviel(n) : ende ? 'Rückmeldung geben' : 'Zum Schluss: ein paar Fragen');
    fuell(knopf, zeichen(ende ? Z.sprech : Z.liste),
      HANDY ? E('b', {}, ende ? '' : frage ? '?' : a ? (S().ende ? 'Neu' : `${n + 1}/${AUFGABEN.length}`) : 'Ende')
        : E('span', {}, frage ? 'Geschafft? Eine Frage' : a ? (S().ende ? wieviel(n) : E('span', {}, 'Aufgabe ', E('b', {}, String(n + 1)), ` von ${AUFGABEN.length}`)) : ende ? 'Rückmeldung' : `Zum Schluss: ${SCHLUSS.length} Fragen`));
    if (!karte.hidden) fuelle();
    setze();
  }
  const kopf = text => E('div', { class: 'mm-zeile' }, E('span', {}, text), !BAND && E('button', { type: 'button', class: 'mm-zu', 'aria-label': 'Zuklappen', 'data-mm': 'zu', onclick: zu }, zeichen(Z.zu, 16)));
  const fuss = () => E('div', { class: 'mm-fuss' }, link('Rückmeldung geben', () => melde(), 'melden'), link('Hilfe', () => open('../hilfe', '_blank', 'noopener')), link('Meine Angaben', angaben, 'angaben'));
  function skala(name, [von, bis], merk) {
    const g = E('div', { class: 'mm-skala', role: 'radiogroup' });
    for (let i = 1; i <= 7; i++)
      g.append(E('label', {}, E('input', { type: 'radio', name, value: i, 'aria-label': i === 1 ? `1, ${von}` : i === 7 ? `7, ${bis}` : i, onchange: () => merk(i) }), E('span', {}, String(i))));
    return [g, E('div', { class: 'mm-enden' }, E('span', {}, von), E('span', {}, bis))];
  }
  function fuelle() {
    const a = frage ? AUFGABEN.find(q => q.id === frage) : jetzt(), n = AUFGABEN.filter(q => erledigt(q.id)).length;
    // (what somebody is just writing stays)
    if (karte.contains(document.activeElement) && /^(TEXTAREA|INPUT)$/.test(document.activeElement.tagName) && karte.dataset.id === (a && a.id) + '|' + frage) return;
    karte.dataset.id = (a && a.id) + '|' + frage;
    if (!a) {
      const ende = S().ende;
      fuell(karte, kopf(ende ? 'Alle Aufgaben geschafft' : 'Geschafft'),
        E('h3', {}, ende ? 'Danke fürs Mitmachen!' : `Zum Schluss: ${SCHLUSS.length} kurze Fragen`),
        E('p', {}, ende ? 'Plan ruhig weiter. Fällt dir noch etwas auf, schreib es mir.' : 'Zwei Minuten, dann ist der Test fertig.'),
        E('div', { class: 'mm-tasten' }, ende ? taste('Rückmeldung geben', { pri: true, weit: true, tu: 'melden', fn: () => melde() }) : taste('Fragen beantworten', { pri: true, weit: true, tu: 'schluss', fn: schluss })), fuss());
      return stelle(platz || [12, 12]);
    }
    // since when this task has been the one to do: that is how long it took
    if (!(S().los || {})[a.id]) P.merk({ los: { ...(S().los || {}), [a.id]: Date.now() } });
    if (frage || (a.frage && !BAND)) {
      let note = 0;
      const F = a.frage ? a : LEICHT,
        text = E('textarea', { rows: 2, maxlength: 1500, 'aria-label': F.freitext, placeholder: F.freitext }),
        weiter = taste('Weiter', { pri: true, weit: true, aus: true, tu: 'weiter', fn: () => fertig(a.id, { note, text: text.value.trim() || undefined, wie: (S().S || {})[a.id] ? 'erkannt' : 'selbst' }) });
      fuell(karte, kopf(frage && !a.frage ? 'Geschafft: ' + a.kurz : wieviel(n)), E('h3', {}, a.frage && !frage ? a.titel : F.frage),
        a.frage && !frage && E('p', {}, a.text),
        E('div', { class: 'mm-frage' }, a.frage && !frage && E('span', { class: 'mm-satz' }, F.frage), skala('mm-note', F.skala, i => ((note = i), (weiter.disabled = false)))),
        E('div', { class: 'mm-frage' }, text), E('div', { class: 'mm-tasten' }, weiter, a.frage && !frage && taste('Klappt nicht', { tu: 'klemmt', fn: () => klemmt(a) })), fuss());
    } else if (a.taste)
      fuell(karte, kopf(wieviel(n)), E('h3', {}, a.titel), E('p', {}, a.text),
        E('div', { class: 'mm-tasten' }, taste(a.taste, { pri: true, weit: true, tu: 'konto', fn: () => W.PLANER_KONTO && W.PLANER_KONTO.oeffne('neu') }), taste(a.lieber, { tu: 'lieber', fn: () => fertig(a.id, { wie: 'ohne' }) })),
        E('div', { class: 'mm-punkte', 'aria-hidden': 'true' }, AUFGABEN.map(q => E('i', { class: erledigt(q.id) ? 'da' : q === a ? 'jetzt' : '' }))), fuss());
    else
      fuell(karte, kopf(wieviel(n)), E('h3', {}, a.titel), E('p', {}, BAND && a.id !== 'garten' ? 'Öffne dazu deinen Garten, dort steht, was zu tun ist.' : (a.je && a.je[S().garten]) || a.text), !BAND &&
        E('div', { class: 'mm-tasten' }, taste('Geschafft', { pri: true, weit: true, tu: 'geschafft', fn: () => ((frage = a.id), zeichne()) }), taste('Klappt nicht', { tu: 'klemmt', fn: () => klemmt(a) })),
        E('div', { class: 'mm-punkte', 'aria-hidden': 'true' }, AUFGABEN.map(q => E('i', { class: erledigt(q.id) ? 'da' : q === a ? 'jetzt' : '' }))), fuss());
    stelle(platz || [12, 12]);
  }
  function auf(selbst) {
    if (BAND) return (karte.hidden = false), fuelle();
    // (on a phone the card takes the lower half of the screen: there only the button calls)
    if (selbst === true && HANDY) return zeichne();
    vonSelbst = selbst === true;
    aufSeit = performance.now();
    karte.classList.toggle('mm-unten', HANDY);
    karte.hidden = false;
    knopf.hidden = HANDY;
    knopf.setAttribute('aria-expanded', 'true');
    fuelle();
    zeichne();
    // opened by itself: only where it covers nothing, otherwise the button alone says so
    lagFrei = liegtFrei();
    if (vonSelbst && !lagFrei) return zu(true);
    if (!vonSelbst) P.merk({ klappt: true });
  }
  function zu(selbst) {
    if (BAND) return;
    vonSelbst = false;
    karte.hidden = true;
    knopf.hidden = false;
    knopf.setAttribute('aria-expanded', 'false');
    if (selbst !== true) P.merk({ klappt: false });
    zeichne();
  }
  function klemmt(a) {
    const text = E('textarea', { rows: 3, maxlength: 1500, 'aria-label': 'Was ist passiert?' });
    karte.dataset.id = 'klemmt';
    fuell(karte, kopf(a.kurz), E('h3', {}, 'Was ist passiert?'), E('p', {}, 'Ein Satz genügt. Danach geht es mit der nächsten Aufgabe weiter.'), E('div', { class: 'mm-frage' }, text),
      E('div', { class: 'mm-tasten' }, taste('Schicken und weiter', { pri: true, weit: true, tu: 'aufgeben', fn: () => fertig(a.id, { note: 1, wie: 'aus', text: text.value.trim() || undefined }) }), taste('Doch noch versuchen', { fn: () => ((karte.dataset.id = ''), fuelle()) })));
    stelle(platz || [12, 12]);
    text.focus();
  }

  // ---------------- windows ----------------
  function fenster(titel, ...inhalt) {
    da();
    const d = E('dialog', { 'aria-label': titel }, E('h3', {}, titel), E('button', { type: 'button', class: 'mm-zu', 'aria-label': 'Schließen', onclick: () => d.close() }, zeichen(Z.zu, 16)), ...inhalt);
    d.addEventListener('close', () => d.remove());
    wurzel.append(d);
    if (document.pointerLockElement) document.exitPointerLock();
    d.showModal();
    return d;
  }
  const dank = (d, satz) => {
    fuell(d, E('div', { class: 'mm-dank' }, zeichen(Z.herz, 40), E('h3', {}, 'Danke!'), E('p', {}, satz)));
    setTimeout(() => d.open && d.close(), 2600);
  };
  // a picture of what one sees, small (the garden draws itself once more for it: core/bild_lesen.js)
  async function bild() {
    try {
      const c = document.querySelector('#stage canvas');
      if (!c || !W.PAV_LOADED || !W.GAME || !W.GAME.shot) return '';
      W.GAME.shot();
      const k = document.createElement('canvas'), f = Math.min(1, 960 / c.width);
      k.width = Math.round(c.width * f);
      k.height = Math.round(c.height * f);
      k.getContext('2d').drawImage(c, 0, 0, k.width, k.height);
      const u = k.toDataURL('image/jpeg', 0.62);
      return u.length > 2000 && u.length < 330e3 ? u : '';
    } catch (e) {
      return '';
    }
  }
  function garten() {
    try {
      const l = W.PLANER_GARTENLINK && W.PLANER_GARTENLINK();
      return l && l.length < 11e3 ? l : '';
    } catch (e) {
      return '';
    }
  }
  async function melde(vorab) {
    const foto = SEITE === 'garten' ? await bild() : '',
      hatGarten = SEITE === 'garten' && !!W.PLANER_GARTENLINK;
    let art = vorab === 'klemmt' ? 'klemmt' : '';
    const text = E('textarea', { rows: 4, maxlength: 4000, 'aria-label': 'Deine Rückmeldung', placeholder: 'Was ist dir aufgefallen?', oninput: () => pruef() }),
      mitBild = E('input', { type: 'checkbox' }),
      mitGarten = E('input', { type: 'checkbox' }),
      schick = taste('Schicken', { pri: true, aus: true, tu: 'schicken', fn: () => {
        P.sag('meldung', { art, text: text.value.trim(), seite: SEITE, ...lage(), bericht: art === 'klemmt' ? bericht() : undefined, bild: foto && mitBild.checked ? foto : undefined, garten: hatGarten && mitGarten.checked ? garten() || undefined : undefined });
        dank(d, navigator.onLine === false ? 'Sie geht raus, sobald du wieder Netz hast.' : 'Ist unterwegs.');
      } }),
      pruef = () => (schick.disabled = !art || (!text.value.trim() && art !== 'lob'));
    const d = fenster('Rückmeldung',
      E('fieldset', { class: 'mm-frage' }, E('div', { class: 'mm-wahl', role: 'radiogroup', 'aria-label': 'Worum geht es?' }, MELDUNG.map(([k, t]) => E('label', {}, E('input', { type: 'radio', name: 'mm-art', value: k, checked: k === art, onchange: () => ((art = k), pruef()) }), E('span', {}, t))))),
      E('div', { class: 'mm-frage' }, text),
      foto && E('label', { class: 'mm-haken' }, mitBild, E('span', {}, 'Dieses Bild mitschicken', E('img', { src: foto, alt: '' }))),
      hatGarten && E('label', { class: 'mm-haken' }, mitGarten, E('span', {}, 'Meinen Garten mitschicken', E('small', {}, 'Dann lässt sich alles genau nachstellen. Darin steckt auch, wo dein Garten liegt.'))),
      E('div', { class: 'mm-tasten' }, schick));
    text.focus();
  }
  // what the garden itself knows about its state (boot/report.js: device, graphics, load log, errors; no names, no place): goes along when something is stuck
  const bericht = () => {
    try {
      return SEITE === 'garten' && W.REPORT ? saeubere(W.REPORT.text(), 6000) : undefined;
    } catch (e) {
      return undefined;
    }
  };
  // (where in the garden: which view, which draft; never where on earth)
  const lage = () => {
    try {
      return SEITE === 'garten' && W.GG ? { ansicht: W.GG.ansichtNow ? W.GG.ansichtNow() : undefined, dinge: W.GBAU ? W.GBAU.state.items.length : undefined } : {};
    } catch (e) {
      return {};
    }
  };
  function schluss() {
    const R = {},
      F = SCHLUSS.map(f => {
        const id = 'mm-' + f.id;
        if (f.art === 'skala') return E('fieldset', { class: 'mm-frage' }, E('legend', {}, f.frage), skala(id, f.skala, i => ((R[f.id] = i), pruef())));
        if (f.art === 'wahl') return E('fieldset', { class: 'mm-frage' }, E('legend', {}, f.frage), E('div', { class: 'mm-wahl' }, f.wahl.map(([k, t]) => E('label', {}, E('input', { type: 'radio', name: id, value: k, onchange: () => ((R[f.id] = k), pruef()) }), E('span', {}, t)))));
        const feld = E(f.art === 'mail' ? 'input' : 'textarea', { id, maxlength: f.art === 'mail' ? 120 : 1500, type: f.art === 'mail' ? 'email' : undefined, autocomplete: f.art === 'mail' ? 'email' : undefined, rows: 2, oninput: () => (R[f.id] = feld.value.trim() || undefined) });
        return E('div', { class: 'mm-frage' }, E('label', { for: id }, f.frage), feld, f.dazu && E('p', { class: 'mm-leise' }, f.dazu));
      }),
      schick = taste('Abschicken', { pri: true, weit: true, aus: true, tu: 'abschicken', fn: () => {
        P.sag('schluss', R);
        P.merk({ ende: Date.now() });
        dank(d, 'Das hilft sehr. Du kannst weiterplanen, so lange du magst.');
        zeichne();
      } }),
      noch = E('p', { class: 'mm-leise' }, 'Die beiden ersten Fragen brauche ich, der Rest ist frei.'),
      pruef = () => ((schick.disabled = !(R.kann && R.leicht)), (noch.hidden = !schick.disabled));
    const d = fenster('Zum Schluss', F, E('div', { class: 'mm-tasten' }, schick), noch);
  }
  function angaben() {
    const s = S(),
      weg = taste('Alles löschen und aufhören', { tu: 'loeschen', fn: async () => {
        weg.disabled = true;
        if (await P.weg()) {
          dank(d, 'Deine Angaben sind gelöscht. Deine Gärten bleiben, und dein Konto auch, wenn du eins hast.');
          knopf.hidden = karte.hidden = true;
          wurzel.dataset.aus = '1';
          karte.classList.remove('mm-band');
        } else {
          weg.disabled = false;
          hin.textContent = 'Das hat gerade nicht geklappt. Prüf bitte die Verbindung und versuch es noch einmal.';
        }
      } }),
      hin = E('p', { class: 'mm-leise' }, 'Deine Gärten bleiben dabei, und dein Konto auch, wenn du eins hast.'),
      d = fenster('Meine Angaben',
        E('p', {}, 'Gespeichert sind deine Antworten, deine Rückmeldungen, welche Schritte du gemacht hast, Fehler der Seite und dein Gerät. Kein Name, keine IP-Adresse, kein Ort, außer du hast ihn selbst mitgeschickt.'),
        E('p', { class: 'mm-leise' }, 'Deine Kennung: ' + s.id + (P.offen() ? ` · ${P.offen()} Angaben warten auf Netz` : '')),
        E('div', { class: 'mm-tasten' }, weg), hin, E('div', { class: 'mm-fuss' }, E('a', { href: '../datenschutz', target: '_blank', rel: 'noopener' }, 'Datenschutz'), E('a', { href: '../impressum', target: '_blank', rel: 'noopener' }, 'Impressum')));
  }

  // ---------------- what the pages tell by themselves ----------------
  // (nor over the window with a picture: whoever sits before it wants to take something out of it, 1.1.2027)
  const ruhig = () => performance.now() - klickte > 1800 && !document.hidden && !sichtbar('#gpideen') && !document.pointerLockElement && !document.querySelector('dialog[open]') && !document.body.dataset.ggarm && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '');
  const sichtbar = s => (e => !!e && e.getClientRects().length > 0)(document.querySelector(s));
  // (the garden greets with a window of its own, some seconds after it stands, on a slow machine many: nothing of ours comes before that is closed)
  let gruss = false;
  const begruesst = () => SEITE !== 'garten' || (geladen > 0 && performance.now() - geladen > (gruss ? 0 : 20000) && document.body.dataset.gg === '1' && !sichtbar('#ggneu') && !sichtbar('#ggeinhub'));
  let geladen = 0, eigene = 0, zahl = -1, gelaufen = 0, gefragt = '', mal = 0, gewichen = 0, aufSeit = 0;
  // the question comes by itself; where it would lie on something (a hint that is just standing there) it tries again for a minute, after that the button alone calls
  function ruf(was) {
    if (karte.hidden) auf(true);
    if (karte.hidden && !HANDY && ++mal < 40) return;
    if (!karte.hidden) fuelle();
    gefragt = was;
    mal = 0;
  }
  function schau() {
    if (wurzel.dataset.aus) return;
    if (SEITE === 'neu') {
      const p = W.PLANER;
      if (p && p.S && p.S.schritt >= 3 && S().eigen !== p.S.id) P.merk({ eigen: p.S.id }), P.sag('schritt', { id: 'grenze', land: p.S.bundesland || undefined, ms: Math.round(performance.now()) });
    }
    if (SEITE === 'garten') {
      gruss = gruss || sichtbar('#ggneu') || sichtbar('#ggeinhub');
      if (W.PAV_LOADED && !geladen) {
        geladen = performance.now();
        P.sag('seite', { seite: 'garten', ms: Math.round(W.PLANER_LADEZEIT || geladen), stufe: sicher(() => W.RENDER.tier), karte: sicher(() => W.GLINFO.renderer) });
        schritt('garten', { art: W.PLANER_EIGEN ? 'eigen' : 'beispiel' });
        horche();
        setTimeout(tempo, 25000);
        setTimeout(tempo, 240000);
      }
      if (geladen) {
        const st = W.ENTEIN && W.ENTEIN.stand, bau = W.GBAU && W.GBAU.state && W.GBAU.state.items.length, baut = (W.GGIDEEN && W.GGIDEEN.laeuft) || (st && (st.wird || st.laeuft));
        if (st && st.gezeigt && !st.wird && !(W.GGIDEEN && W.GGIDEEN.laeuft)) schritt('vorlage', { welche: String(st.gezeigt) });
        // something added or thrown out by hand (not while a whole garden is being laid)
        if (bau >= 0) {
          if (!baut && zahl >= 0 && Math.abs(bau - zahl) >= 1 && Math.abs(bau - zahl) <= 4) eigene++;
          zahl = baut ? -1 : bau;
        }
        if (eigene >= 2) schritt('aendern', { mal: eigene });
        if (sicher(() => W.GG.ansichtNow()) === 'fuss') gelaufen += 1.5;
        else if (gelaufen >= 12) schritt('gehen', { s: Math.round(gelaufen) });
        // task 2 is a question in itself: when one has looked round for a while
        const a = jetzt();
        if (!frage && a && a.id === 'stimmt' && begruesst() && !(S().los || {}).stimmt) P.merk({ los: { ...(S().los || {}), stimmt: Date.now() } });
        if (!frage && a && a.id === 'stimmt' && (S().los || {}).stimmt && Date.now() - S().los.stimmt > 30000 && gefragt !== 'stimmt' && ruhig() && karte.hidden) ruf('stimmt');
      }
    }
    if (sichtbar('dialog[open] [data-tu=link]')) schritt('mitnehmen', { wie: 'link' });
    // (that there is an account, nothing about whose)
    if (W.PLANER_KONTO && W.PLANER_KONTO.mail) schritt('konto');
    if (frage && gefragt !== frage && ruhig() && begruesst()) ruf(frage);
  }
  const sicher = f => {
    try {
      return f();
    } catch (e) {
      return undefined;
    }
  };
  function horche() {
    const K = W.KERN;
    if (K && K.on) K.on('gbau:zieht', d => d && d.ende && eigene++);
    // printing opens a window of its own
    if (W.GGPAPIER && W.GGPAPIER.drucke) {
      const alt = W.GGPAPIER.drucke;
      W.GGPAPIER.drucke = (...a) => (schritt('mitnehmen', { wie: 'druck' }), alt(...a));
    }
    // „Fehlerbericht“ in the menu: comes to us instead of asking for a copy
    const r = document.getElementById('reportbtn');
    if (r) r.addEventListener('click', e => (e.stopImmediatePropagation(), melde('klemmt')), true);
    const c = document.querySelector('#stage canvas');
    if (c) c.addEventListener('webglcontextlost', () => fehler('Die Grafik ist abgestürzt (webglcontextlost)'));
  }
  // does it run smoothly on this device? five seconds are counted
  function tempo() {
    if (document.hidden || document.querySelector('dialog[open]')) return;
    let n = 0, lang = 0, t0 = 0, t1 = 0;
    const bild = t => {
      if (!t0) t0 = t;
      else {
        n++;
        if (t - t1 > 120) lang++;
      }
      t1 = t;
      if (t - t0 < 5000 && !document.hidden) return requestAnimationFrame(bild);
      if (t - t0 > 3000) P.sag('tempo', { fps: Math.round((n / (t - t0)) * 1000), stocker: lang, stufe: sicher(() => W.RENDER.tier), karte: sicher(() => W.GLINFO.renderer), ansicht: lage().ansicht, bild: sicher(() => W.BILDSTAND.zeilen().join(' · ')) });
    };
    requestAnimationFrame(bild);
  }
  const Fehler = new Map();
  function fehler(text, wo) {
    const s = saeubere(text, 300);
    if (!s || /ResizeObserver|^Script error/i.test(s)) return;
    const k = s.replace(/\d+/g, '#');
    Fehler.set(k, (Fehler.get(k) || 0) + 1);
    if (Fehler.get(k) > 1 || Fehler.size > 15) return;
    P.sag('fehler', { text: s, wo: saeubere(wo, 160) || undefined, seite: SEITE });
  }
  // (what a page was still fetching when somebody went on is no error; Safari tells of every such picture, 1.1.2027. So a missing file counts if the page is still there a moment later)
  const fehlt = new Set();
  addEventListener('pagehide', () => (fehlt.forEach(clearTimeout), fehlt.clear()));
  addEventListener('error', e => {
    if (e.message) return void fehler(e.message, (e.filename || '') + ':' + (e.lineno || ''));
    if (e.target && e.target !== W) fehlt.add(setTimeout(was => fehler('Fehlt: ' + was), 1500, (e.target.src || e.target.href || e.target.tagName)));
  }, true);
  addEventListener('unhandledrejection', e => fehler('Nicht aufgefangen: ' + ((e.reason && (e.reason.message || e.reason)) || '?')));
  if (SEITE !== 'garten') P.sag('seite', { seite: SEITE, ms: Math.round(performance.now()) });
  const seit = Date.now();
  addEventListener('pagehide', () => (P.sag('weg', { seite: SEITE, s: Math.round((Date.now() - seit) / 1000), geladen: SEITE === 'garten' ? !!geladen : undefined }), P.schick()));
  addEventListener('online', () => P.schick());

  if (!(S().los || {}).garten) P.merk({ los: { garten: Date.now() } });
  zeichne();
  Promise.resolve(W.SEITE_ICH).then(i => {
    // (the map's page does not ask which functions are on; what the page before was told is kept, or one counts seven tasks here and six there)
    let an = i && i.an;
    try { an = an || JSON.parse(localStorage.getItem('gp-ich')); } catch (e) {}
    AUFGABEN = ALLE.filter(a => !a.funktion || (an || []).includes(a.funktion));
    if (AUFGABEN.length < ALLE.length) zeichne();
  });
  // the card stands open at first and wherever somebody left it open
  if (BAND) {
    auf();
    // what became of one's own messages, once each
    fetch('/api/neues?id=' + S().id)
      .then(r => (r.ok ? r.json() : { L: [] }))
      .then(({ L }) => {
        const neu = L.filter(n => !(S().gelesen || []).includes(n.nr));
        if (!neu.length) return;
        const z = E('section', { class: 'mm-karte mm-band mm-neues', 'aria-label': 'Aus deiner Rückmeldung' }, E('div', { class: 'mm-zeile' }, E('span', {}, 'Deine Rückmeldung hat etwas bewirkt'), E('button', { type: 'button', class: 'mm-zu', 'aria-label': 'Schließen', onclick: () => (P.merk({ gelesen: [...(S().gelesen || []), ...neu.map(n => n.nr)] }), z.remove()) }, zeichen(Z.zu, 16))), neu.map(n => E('p', {}, n.notiz)));
        wurzel.prepend(z);
      })
      .catch(() => {});
  }
  else if (S().klappt !== false && !HANDY && SEITE !== 'garten') setTimeout(() => ruhig() && auf(true), 900);
  setInterval(schau, 1500);
  P.schick();
  // (things out of pictures, built after Claude's plan: the door of this website, open to whoever takes part – dienst/nachbau.js, src/grund/ideen/id_direkt.js)
  W.PLANER_NACHBAU = () => (P.da() && !P.da().aus ? '/api/nachbau?id=' + P.da().id : '');
  W.MITMACHEN = { P, schritt, auf, zu, frei, schau, melde, schluss, get frage() { return frage; }, dazu: a => ((AUFGABEN = [...AUFGABEN, a]), zeichne()) }; // (tests)
}
if (P.da() && !P.da().aus) los();
