// ===================== planer: the second language on the screen (SPRACHE) =====================
// The program stays German: it thinks, compares and stores in German. In English a watcher over the page (MutationObserver) turns every text into English before the browser
// paints it, by the table of sentences (en/*.json, uebersetzer.js). The German of every place is kept, so the switch works both ways without loading the page anew.
//   SPRACHE.start(['sprache/en-klein-….json'])   which language (?sprache=en, then what was chosen last, else German), the tables, the switch in the head of the page
//   SPRACHE.schalte('en' | 'de')   .an   .u(text)   .offen: texts of the screen nobody has translated yet (for the tests)        window event „sprache“ after every change
// Not translated: scripts, what somebody writes (textarea, contenteditable, the content of fields) and everything below translate="no".
import { UEBERSETZER } from './uebersetzer.js';
import { MASSE } from './masse.js';
import { FINGERWORT } from './finger.js';

export const SPRACHE = (() => {
  // marks that belong to a sentence (the same list: viz3/extra/planer-englisch/saetze.mjs)
  const INNEN = new Set('B I EM STRONG KBD A U Q SUP SUB ABBR CODE MARK'.split(' ')),
    SPERRE =
      'script,style,textarea,noscript,template,[translate="no"],[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"]',
    ATTR = ['title', 'placeholder', 'aria-label', 'alt', 'aria-description', 'aria-valuetext', 'label', 'data-zieh'],
    NAME = 'gp-sprache',
    offen = new Set();
  let u = UEBERSETZER.baue({}),
    an = false,
    tafeln = [],
    eigene = null, // (the promise of the table: fetched once, when English is wanted)
    umgebaut = false;
  const TEXT = new WeakMap(), // text → { de, en }: what the program wrote and what stands there for it
    SATZ = new WeakMap(), // element → its sentences with marks: [{ el, de: [nodes in German order], jetzt: [as they stand now], neu: [added], daten: [[text, de, en]] }]
    WERT = new WeakMap(), // element → { attribute: { de, en } }
    HER = new Map(), // English → the German it was made of (a program that reads a text from the page and writes it back)
    SEHER = new Map(); // document → its watcher

  // measures and money of the country the plot lies in (masse.js; the packet of the plot comes after the first texts)
  let land,
    um = null;
  const dort = s => {
    const l = window.GRUNDSTUECK?.ort?.land;
    if (l !== land) um = MASSE.baue((land = l));
    return um ? um(s) : s;
  };

  const gesperrt = el => !!(el && el.closest && el.closest(SPERRE));
  // (<span> is one when text stands right beside it, and as the cap of a key)
  const daneben = n => [n.previousSibling, n.nextSibling].some(k => k && k.nodeType === 3 && /\S/.test(k.data));
  const marke = n =>
    n.nodeType === 1 &&
    (INNEN.has(n.nodeName.toUpperCase()) ||
      (n.nodeName.toUpperCase() === 'SPAN' && (n.classList.contains('gg-key') || daneben(n))));
  // a mark with nothing but text and marks in it
  const innen = n =>
    marke(n) &&
    /\S/.test(n.textContent) &&
    !n.matches(SPERRE) &&
    [...n.childNodes].every(k => k.nodeType === 3 || k.nodeType === 8 || innen(k));

  // ---------------- one text ----------------
  function text(t) {
    const q = TEXT.get(t),
      roh = t.data;
    if ((q && q.en === roh) || !/[\p{L}\d]/u.test(roh)) return;
    const en = u(roh);
    if (en !== roh) {
      TEXT.set(t, { de: roh, en });
      merke(roh, en);
      t.data = en;
    } else if (HER.has(roh)) TEXT.set(t, { de: HER.get(roh), en });
    else if (q) TEXT.delete(t);
  }
  function merke(de, en) {
    if (HER.size > 20000) HER.clear();
    HER.set(en, de);
  }

  // ---------------- a sentence with marks in it: the marks go where the English sentence wants them, the elements stay the same ones ----------------
  const zeile = L =>
    L.map(k => {
      if (k.nodeType === 3) return k.data;
      if (k.nodeType !== 1) return '';
      const n = k.nodeName.toLowerCase();
      return `<${n}>${zeile([...k.childNodes])}</${n}>`;
    }).join('');
  // 'To the <i>house</i>.' → ['To the ', { m: 'i', k: ['house'] }, '.'] or null
  function baum(s) {
    const oben = { k: [] },
      P = [oben];
    for (const t of s.split(/(<\/?\w+>)/)) {
      const m = t.match(/^<(\/?)(\w+)>$/),
        jetzt = P[P.length - 1];
      if (!m) t && jetzt.k.push(t);
      else if (!m[1]) {
        const q = { m: m[2], k: [] };
        jetzt.k.push(q);
        P.push(q);
      } else if (jetzt.m !== m[2]) return null;
      else P.pop();
    }
    return P.length === 1 ? oben.k : null;
  }
  const flach = L => L.flatMap(k => (k.nodeType === 1 ? [k, ...flach([...k.childNodes])] : []));
  function setze(el, lauf, en) {
    const B = baum(en),
      M = flach(lauf),
      T = [];
    if (!B) return false;
    const zaehl = L => L.forEach(q => typeof q !== 'string' && (T.push(q.m), zaehl(q.k)));
    zaehl(B);
    if (M.map(k => k.nodeName.toLowerCase()).sort().join() !== T.sort().join()) return false; // prettier-ignore
    const akten = [],
      nimm = m =>
        M.splice(
          M.findIndex(k => k.nodeName.toLowerCase() === m),
          1
        )[0];
    // (first who goes where, then the moving: a mark may leave the mark it stood in)
    const plan = L => L.map(q => (typeof q === 'string' ? q : { el: nimm(q.m), k: plan(q.k) }));
    const ordne = (ort, da, P) => {
      const akte = { el: ort, de: da, jetzt: [], neu: [], daten: [] },
        frei = da.filter(k => k.nodeType === 3),
        nach = da.length ? da[da.length - 1].nextSibling : null,
        halt = ort.insertBefore(ort.ownerDocument.createTextNode(''), nach);
      for (const q of P) {
        if (typeof q === 'string') {
          let t = frei.shift();
          if (!t) akte.neu.push((t = ort.ownerDocument.createTextNode('')));
          akte.daten.push([t, akte.neu.includes(t) ? '' : t.data, q]);
          t.data = q;
          ort.insertBefore(t, halt);
          akte.jetzt.push(t);
        } else {
          ort.insertBefore(q.el, halt);
          akte.jetzt.push(q.el);
          ordne(q.el, [...q.el.childNodes], q.k);
        }
      }
      for (const t of frei) {
        akte.daten.push([t, t.data, '']);
        t.data = '';
        ort.insertBefore(t, halt);
        akte.jetzt.push(t);
      }
      halt.remove();
      akten.push(akte);
    };
    ordne(el, lauf, plan(B));
    SATZ.set(el, [...(SATZ.get(el) || []), ...akten]);
    return true;
  }
  // the German order again – what the program has changed in the meantime stays as the program wants it
  function zurueck(el) {
    const L = SATZ.get(el);
    if (!L) return;
    SATZ.delete(el);
    for (const a of L) {
      for (const [t, de, en] of a.daten) if (t.data === en) t.data = de;
      const da = a.jetzt.filter(k => k.parentNode === a.el);
      if (da.length) {
        const halt = a.el.insertBefore(a.el.ownerDocument.createTextNode(''), da[0]);
        for (const k of a.de) if (k.parentNode === a.el || da.length === a.jetzt.length) a.el.insertBefore(k, halt);
        halt.remove();
      }
      for (const t of a.neu) t.remove();
    }
  }

  // ---------------- an element: its titles, its sentences, what is in it ----------------
  function werte(el) {
    let W = WERT.get(el);
    const eins = a => {
      const roh = el.getAttribute(a);
      if (!roh || (W && W[a] && W[a].en === roh)) return;
      const en = u(roh),
        de = en === roh ? HER.get(roh) : roh;
      if (!de) return;
      if (!W) WERT.set(el, (W = {}));
      W[a] = { de, en };
      if (en === roh) return;
      merke(roh, en);
      el.setAttribute(a, en);
    };
    for (const a of ATTR) if (el.hasAttribute(a)) eins(a);
    if (el.nodeName === 'INPUT' && /^(?:button|submit|reset)$/.test(el.type)) eins('value');
  }
  function lauf(el, L) {
    const M = L.filter(k => k.nodeType === 1);
    if (!M.length && L.length === 1) return void text(L[0]);
    const T = L.filter(k => k.nodeType === 3 && /\S/.test(k.data));
    if (!M.length && T.length < 2) return void T.forEach(text);
    if (M.length === 1 && !T.length) return void element(M[0], true);
    for (const k of flach(L)) werte(k);
    const de = zeile(L);
    if (u.rest(de) < 1) {
      const en = u(de);
      if (en === de || setze(el, L, en)) return;
    }
    // no English for the whole of it: piece by piece
    for (const k of L) if (k.nodeType === 3) text(k); else if (k.nodeType === 1) element(k, true); // prettier-ignore
  }
  function element(el, tief) {
    if (el.nodeName === 'OPTION' && !el.hasAttribute('value')) el.setAttribute('value', el.textContent.trim()); // (the program goes on reading the German)
    werte(el);
    zurueck(el);
    let L = [];
    for (const k of [...el.childNodes]) {
      if (k.nodeType === 3 || innen(k)) L.push(k);
      else if (k.nodeType === 1) {
        if (L.length) lauf(el, L);
        L = [];
        if (tief && !k.matches(SPERRE)) element(k, true);
      }
    }
    if (L.length) lauf(el, L);
  }

  // ---------------- back to German ----------------
  function deutsch(el) {
    if (el.nodeType === 3) {
      const q = TEXT.get(el);
      if (q && q.en === el.data) el.data = q.de;
      if (q) TEXT.delete(el);
      return;
    }
    if (el.nodeType !== 1) return;
    const W = WERT.get(el);
    if (W) for (const a in W) if (el.getAttribute(a) === W[a].en) el.setAttribute(a, W[a].de);
    WERT.delete(el);
    zurueck(el);
    for (const k of [...el.childNodes]) deutsch(k);
  }

  // ---------------- the watcher ----------------
  function sieh(L) {
    const GANZ = new Set(),
      ORT = new Set(),
      TITEL = new Set();
    for (const m of L) {
      if (m.type === 'attributes') TITEL.add(m.target);
      else {
        if (m.type === 'childList') for (const k of m.addedNodes) if (k.nodeType === 1 || !an) GANZ.add(k);
        ORT.add(m.type === 'childList' ? m.target : m.target.parentNode);
      }
    }
    if (!an) return void GANZ.forEach(deutsch); // (something that was put aside in English)
    for (const el of TITEL) if (el.isConnected && !gesperrt(el)) werte(el);
    const fertig = new Set();
    for (let el of ORT) {
      if (!el || !el.isConnected || el.nodeType !== 1 || gesperrt(el)) continue;
      while (el.parentNode && el.parentNode.nodeType === 1 && marke(el) && (innen(el) || SATZ.has(el.parentNode)))
        el = el.parentNode;
      if (!fertig.has(el)) element(el, false);
      fertig.add(el);
    }
    for (const el of GANZ) if (el.isConnected && !marke(el) && !gesperrt(el)) element(el, true);
      else if (el.isConnected && marke(el) && !innen(el) && !gesperrt(el)) element(el, true); // prettier-ignore
  }
  function beobachte(doc) {
    if (SEHER.has(doc)) return;
    const w = (doc.defaultView || window).MutationObserver || MutationObserver,
      s = new w(L => {
        try {
          sieh(L);
        } finally {
          s.takeRecords(); // (what it has just done itself)
        }
      });
    s.observe(doc, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATTR, 'value'],
    });
    SEHER.set(doc, s);
  }

  // ---------------- what does not go through the page: writing in pictures, questions, windows to print, files, the clipboard ----------------
  const zeilen = s => String(s).split('\n').map(z => u(z)).join('\n'); // prettier-ignore
  function seite(html) {
    const d = new DOMParser().parseFromString(html, 'text/html');
    d.documentElement.lang = 'en';
    element(d.documentElement, true);
    return '<!doctype html>' + d.documentElement.outerHTML;
  }
  function fenster(w) {
    let d;
    try {
      d = w.document;
    } catch {
      return; // (another address)
    }
    const schreib = d.write;
    d.write = (...h) => {
      schreib.apply(d, h);
      if (!an || !d.documentElement) return;
      element(d.documentElement, true);
      d.documentElement.lang = 'en';
      beobachte(d);
    };
  }
  // (what the map writes with a dark edge around it is the name of a street: karte/namen.js)
  let name = null;
  const aufKarte = c => !!(c && c.parentNode && c.parentNode.classList && c.parentNode.classList.contains('gk'));
  function umbau() {
    if (umgebaut) return;
    umgebaut = true;
    for (const K of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
      if (!K) continue;
      for (const n of ['fillText', 'strokeText', 'measureText']) {
        const alt = K.prototype[n];
        if (!alt) continue;
        K.prototype[n] = function (t, ...r) {
          if (n === 'strokeText' && aufKarte(this.canvas)) name = t;
          return alt.call(this, an && t !== name ? (n === 'measureText' ? u.leise(t) : u(t)) : t, ...r);
        };
      }
    }
    for (const n of ['alert', 'confirm', 'prompt']) {
      const alt = window[n];
      window[n] = (t, ...r) => alt.call(window, an && t ? zeilen(t) : t, ...r);
    }
    const oeffne = window.open;
    window.open = function (...a) {
      const w = oeffne.apply(window, a);
      if (w && !a[0]) fenster(w);
      return w;
    };
    const B = window.Blob;
    window.Blob = class Blob extends B {
      constructor(teile = [], o = {}) {
        const art = String((o && o.type) || ''),
          q = s => typeof s !== 'string' ? s : /^text\/html/.test(art) ? seite(s) : /^text\/plain/.test(art) || (!art && s[0] === '\ufeff') ? zeilen(s) : s; // prettier-ignore
        super(an ? [...teile].map(q) : teile, o);
      }
    };
    const C = navigator.clipboard;
    if (C && C.writeText) {
      const alt = C.writeText.bind(C);
      C.writeText = t => alt(an && !/^\s*(?:https?:|[[{])/.test(t) ? zeilen(t) : t);
    }
  }

  // ---------------- to and fro ----------------
  function zeige(l) {
    if ((l === 'en') === an) return;
    an = l === 'en';
    if (an) FINGERWORT.aus(); // (the table knows the sentences as they are written)
    document.documentElement.lang = an ? 'en' : 'de';
    if (an) umbau();
    for (const d of SEHER.size ? SEHER.keys() : [document]) {
      if (!d.documentElement) continue;
      if (an) element(d.documentElement, true);
      else deutsch(d.documentElement);
      const s = SEHER.get(d);
      if (s) s.takeRecords();
      else beobachte(d);
    }
    if (!an) FINGERWORT.an();
    beschrifte();
    window.dispatchEvent(new Event('sprache'));
  }
  // the tables: the first one is enough to begin with, the rest comes behind it
  function tafel(T) {
    offen.clear();
    const q = UEBERSETZER.baue(T, { offen }),
      f = FINGERWORT.nur() ? s => FINGERWORT.en(dort(s)) : dort;
    u = Object.assign(s => f(q(s)), q, { leise: s => f(q.leise(s)) });
    // (what the smaller table has left half German begins anew)
    if (an)
      for (const [d, s] of SEHER) {
        if (!d.documentElement) continue;
        deutsch(d.documentElement);
        element(d.documentElement, true);
        s.takeRecords();
      }
  }
  function hole() {
    if (!eigene) {
      const alle = {},
        lies = async a => {
          const r = await fetch(a);
          if (!r.ok) throw Error(a + ': ' + r.status);
          Object.assign(alle, await r.json());
          tafel(alle);
        };
      eigene = tafeln.length ? lies(tafeln[0]).then(() => ((eigene.rest = tafeln.slice(1).reduce((p, a) => p.then(() => lies(a)), Promise.resolve())), true)) : Promise.resolve(true); // prettier-ignore
      eigene.catch(() => (eigene = null)); // (no net: the switch may be tried again)
    }
    return eigene;
  }
  async function schalte(l) {
    try {
      localStorage.setItem(NAME, l);
    } catch {
      // (a window without a store: for this page only)
    }
    if (l === 'en') await hole();
    zeige(l);
  }

  // ---------------- the switch: it names the other language ----------------
  const knoepfe = new Set();
  function knopf() {
    const k = document.createElement('button');
    k.type = 'button';
    k.className = 'gp-sprache';
    k.setAttribute('translate', 'no');
    k.onclick = () => {
      k.disabled = true;
      schalte(an ? 'de' : 'en')
        .catch(() => {})
        .then(() => (k.disabled = false));
    };
    knoepfe.add(k);
    beschrifte();
    return k;
  }
  function beschrifte() {
    for (const k of knoepfe) {
      k.textContent = an ? 'Deutsch' : 'English';
      k.lang = an ? 'de' : 'en';
      k.title = an ? 'Auf Deutsch umschalten' : 'Switch to English';
    }
  }
  const PLATZ = '[data-sprache],.kopf,.gp-kopf', // (a place somebody has made for it: the switch comes instead, with the class named there; the head of neu.html, of „Meine Gärten“)
    STIL =
      '.gp-sprache:not(.mresume){flex:none;margin-left:auto;height:34px;padding:0 13px;border:1px solid;border-color:color-mix(in srgb,currentColor 26%,transparent);border-radius:9px;background:none;color:inherit;font:500 14px/1 "IBM Plex Sans",system-ui,"Segoe UI",sans-serif;cursor:pointer;white-space:nowrap}.gp-sprache:not(.mresume):hover{border-color:currentColor}.gp-sprache:disabled{opacity:.5;cursor:progress}#menu .gp-sprache.mresume{margin-top:8px;background:none;color:inherit;border:1px solid currentColor}';
  function stelle() {
    for (const p of document.querySelectorAll(PLATZ)) {
      if (!p.matches('[data-sprache]')) p.querySelector('.gp-sprache') || p.append(knopf());
      else {
        const k = knopf();
        if (p.dataset.sprache) k.className += ' ' + p.dataset.sprache;
        p.replaceWith(k);
      }
    }
  }

  function wunsch() {
    try {
      const l = new URLSearchParams(location.search).get('sprache');
      if (l === 'en' || l === 'de') localStorage.setItem(NAME, l);
      return l || localStorage.getItem(NAME);
    } catch {
      return null;
    }
  }
  function start(T) {
    tafeln = T;
    const stil = document.createElement('style');
    stil.textContent = STIL;
    document.head.append(stil);
    // the head of a page is built by its program: wait for it
    const da = new MutationObserver(stelle);
    da.observe(document, { subtree: true, childList: true });
    stelle();
    if (wunsch() !== 'en') return FINGERWORT.an();
    // English from the start: nothing is shown until the first table is there (at most three seconds)
    const h = document.documentElement,
      auf = () => (h.style.visibility = '');
    h.style.visibility = 'hidden';
    setTimeout(auf, 3000);
    hole().then(() => zeige('en')).catch(() => FINGERWORT.an()).then(auf); // prettier-ignore
  }

  return {
    start,
    schalte,
    zeige,
    tafel,
    knopf,
    offen,
    get an() {
      return an;
    },
    u: s => (an ? u(s) : s),
    leise: s => (an ? u.leise(s) : s), // (the same, without noting what has no English: the search)
    rest: s => u.rest(s),
  };
})();
