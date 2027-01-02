// ===================== Garten gestalten – the library (GG.bibliothek) =====================
// One catalogue for everything that can be set into the garden: ready-made corners (the templates), buildings, equipment, areas and
// paths, hedges and fences, plants and guilds – and what stands there today (the pavilion, the buildings) to choose it. A search over
// all of it; a card is a picture (gbau/gb_bilder.js when it is there, else the drawing of the old catalogue), a name and one line
// (size · rough price). A click on a card arms it: the next click in the plan – or „Hier setzen“ on foot – sets it. Other modules add
// shelves through GG.bibliothek.regal (the ideas, the furniture).
// natur-ordnung (23.12.2026; Falko: „super einfach … übersichtlich … ohne überladen zu wirken“): one sees seven shelves in one row, each with a sign and one
// word. The shelves handed in feed them (gg/gg_ordnung.js says which card stands where, and in which group). A long shelf shows its groups as small
// pictures first – all of them at once, nothing to scroll at 1280 × 631 –; a click opens one, its heading leads back. The search understands everyday words
// and finds the tools and windows too.
// v26-menue (23.12.2026; „glätten, zusammenführen, Ordnung“): one card per kind of thing. A bench, a fence, a string of lights is one card with „8 Arten“ on it;
// a click takes the kind used last, resting on „8 Arten“ (or a click on it) opens the variants right under the card – small pictures, arrow keys, Esc. Which
// cards belong together: gg/gg_familie.js. The search finds every variant by its name and shows the card with exactly that one.
//   GG.bibliothek.zeige(id)   a shelf by its own name or by the one handed in („hecken“ opens „Wege“ at „Zaun, Hecke, Mauer“)
//   GG.bibliothek.suche(q)    the search, with a word in it if one is given
import { BASE } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { GG } from './gg_rahmen.js';
import { GGORD } from './gg_ordnung.js';
import { GGFAM } from './gg_familie.js';
import { GGFREIN } from './gg_fenster_rein.js';
import { GGDATEN } from './gg_dinge_daten.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPGIFT } from '../gplan/gp_gift.js'; // planer-pruefer
import { GBAU } from '../gbau/gb_modus.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBESTREIN } from '../gbau/gb_bestand_rein.js'; // v27-menue
import { GBBAU } from '../gbau/gb_bau.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBBUDGET } from '../gbau/gb_budget.js'; // natur-budget
import { GBENTWURF } from '../gbau/gb_entwurf.js'; // v26-zusammen
import { GGFINGER } from './gg_finger.js';
import { GGDAUMEN } from './gg_daumen.js';

(() => {
  const { esc, eur, de, ic } = GG;
  // fach: the shelf shown; auf: which group is open on a long shelf { fach: name }; ort: things for outside or for inside; wach: the library was touched
  // (until then nothing is drawn that costs time: the style gardens of the shelf „Gärten“)
  // gast: the shelf whose group was opened by the programme (a link, „Was ist neu?“) and not by a click on its tile – left once, it shows all its groups again
  const B = {
    fach: '',
    q: '',
    ort: 'draussen',
    auf: {},
    gast: '',
    wach: false,
    // natur-menue: folded or not, planning and walking each for itself (on foot the garden is what one came for: the library waits behind its button and the
    // key B, eight things lie ready in the quick bar); eng: folded for now because windows need the room, trotz: opened by hand all the same
    zuIn: { planen: false, fuss: true },
    eng: false,
    trotz: false,
    shown: [],
    tun: [],
    el: null,
    arten: '', // the family whose variants are open under its card
    fokus: '', // the variant that gets the keys back after the list was drawn anew
    teil: '', // v27-menue: the part of a long strip that is shown (broadleaf, conifer …)
  };
  // garten-klar: a shelf with more cards than this is a long one
  const LANG = 24,
    RICHTIG = 40; // v27-menue: so many corrections of today are shown as cards, the last ones
  // the variant of every kind taken last { family: key }, kept for the next visit
  const ARTEN_KEY = 'pav-gg-arten-v1',
    artenOk = v =>
      v === null ||
      (!!v && v.v === 1 && !!v.w && typeof v.w === 'object' && Object.values(v.w).every(k => typeof k === 'string'));
  if (!SAVE.keys().some(k => k.key === ARTEN_KEY))
    SAVE.key(ARTEN_KEY, {
      owner: 'Garten gestalten: zuletzt gewählte Art je Karte',
      kind: 'json',
      def: null,
      check: artenOk,
    });
  let WAHL = null;
  function wahlen() {
    if (!WAHL) {
      let v = null;
      try {
        v = SAVE.get(ARTEN_KEY);
      } catch (e) {}
      WAHL = v && artenOk(v) ? Object.assign({}, v.w) : {};
    }
    return WAHL;
  }
  // which variant the card of a family shows: the one in the hand, else the one taken last
  const wahl = f => {
    const a = GG.armiert ? GGFAM.key(GG.armiert) : '';
    return f.karten.includes(a) || (f.alle && GG.armiert && GG.armiert.art === f.alle) ? a : wahlen()[f.id] || '';
  };
  function merkeArt(e) {
    const f = GGFAM.von(e),
      k = f && GGFAM.key(e);
    if (!f || wahlen()[f.id] === k) return;
    wahlen()[f.id] = k;
    try {
      SAVE.set(ARTEN_KEY, { v: 1, w: wahlen() });
    } catch (e2) {}
  }
  // the shelf and the place looked at last, kept for the next visit
  const REGAL_KEY = 'pav-gg-regal-v1';
  const regalOk = v =>
    v === null || (!!v && v.v === 1 && !!GGORD.fach(v.f) && (v.o === 'draussen' || v.o === 'drinnen'));
  if (!SAVE.keys().some(k => k.key === REGAL_KEY))
    SAVE.key(REGAL_KEY, {
      owner: 'Garten gestalten: zuletzt gezeigtes Regal',
      kind: 'json',
      def: null,
      check: regalOk,
    });
  function fach() {
    if (!B.fach) {
      let v = null;
      try {
        v = SAVE.get(REGAL_KEY);
      } catch (e) {}
      B.fach = v && regalOk(v) ? v.f : 'gaerten';
      B.ort = v && regalOk(v) ? v.o : 'draussen';
    }
    return GGORD.fach(B.fach) || GGORD.FACH[0];
  }
  const welt = () => GGFREIN.welt(GG.ansichtNow());
  const istZu = () => B.zuIn[welt()] || (B.eng && !B.trotz);
  const auf = () => {
    B.zuIn[welt()] = false;
    B.trotz = true;
  };
  // v25-menue: in a narrow window it is folded in the plan and the Vogelblick as well, and folds again once something is in the hand
  const schmal = () => window.innerWidth < 900;
  let warSchmal = false;
  function breite() {
    const s = schmal();
    if (s === warSchmal) return;
    warSchmal = s;
    B.zuIn.planen = s;
    if (GG.on) GG.neu();
  }
  breite();
  window.addEventListener('resize', breite, { passive: true });
  const merke = () => {
    try {
      SAVE.set(REGAL_KEY, { v: 1, f: B.fach, o: B.ort });
    } catch (e) {}
  };
  const bild = (art, id) => {
    try {
      return (window.GBBILD && window.GBBILD.url && window.GBBILD.url(art, id)) || '';
    } catch (e) {
      return '';
    }
  };
  // the rough price of a catalogue type as it comes (built once)
  const PREIS = new Map(),
    wort = (typ, o) => typ + (o && Object.keys(o).length ? JSON.stringify(o) : '');
  function preis(typ, o) {
    const k = wort(typ, o);
    if (!PREIS.has(k)) {
      let v = 0;
      try {
        v = GBLISTE.summe(GBBAU.build(typ, GBBUDGET.solide(typ, o))).alles; // natur-budget: as it will stand
      } catch (e) {}
      PREIS.set(k, v);
    }
    return PREIS.get(k);
  }
  // v26-zusammen: a card says what its thing costs, and for that the thing is built – all of a long shelf at its first opening, a second on a slow machine. The
  // worker that draws the gardens works it out ahead, one after the other, once the start is through (not on a phone: it has no memory to spare). What it has not
  // said yet when a shelf is opened is worked out there, as before.   GG.bibliothek.vorab: who has prices → [{ typ, o, solide, nimm(answer) }]
  GG.bibliothek.vorab = [
    () =>
      GBKAT.TYPEN.filter(T => !T.ohneKarte)
        .map(T => [T.id])
        .concat(GBKAT.VORLAGEN.flatMap(V => V.items.map(([typ, , , , o]) => [typ, o])))
        .map(([typ, o]) => ({
          typ,
          o,
          solide: true,
          nimm: r => PREIS.has(wort(typ, o)) || PREIS.set(wort(typ, o), r[0]),
        })),
  ];
  let gefragt = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  function vorab() {
    if (gefragt) return;
    gefragt = true;
    let n = 0;
    const t = setInterval(() => {
      const D = document.body.dataset,
        P = window.PROGRAMME && window.PROGRAMME.S,
        bib = document.getElementById('ggbib');
      // (folded – on foot, a guest who follows a link: nobody asks for a price yet)
      if (!bib || bib.classList.contains('zu')) return;
      // (half a minute at the most: where the processor makes the pictures the start has no end)
      if (++n < 60 && (D.ggFlug || D.ankommen || (P && (P.rest > 0 || P.offen > 0)))) return;
      clearInterval(t);
      const L = GG.bibliothek.vorab.flatMap(f => f());
      GBENTWURF.preise(
        L.map(({ typ, o, solide }) => ({ typ, o, solide })),
        (i, r) => L[i].nimm(r)
      );
    }, 500);
  }
  KERN.on('gg:modus', d => d && d.on && vorab());
  if (GG.on) vorab();
  const bauE = (T, gruppe) => ({
    id: T.id,
    art: 'bau',
    name: T.name,
    gruppe,
    bild: bild('bau', T.id) || GBAU.pic(T),
    zeile: `${de(T.def.w)} × ${de(T.def.d)} m · ${eur(preis(T.id))}`,
    text: T.text,
    such: T.such, // v25-maschinen: other words for it
  });
  const typen = (gruppen, mitKopf) => {
    const out = [];
    for (const g of gruppen)
      for (const T of GBKAT.TYPEN) if (T.gruppe === g && !T.ohneKarte) out.push(bauE(T, mitKopf ? g : '')); // v25-maschinen: ohneKarte
    return out;
  };
  // ---------------- plants: a silhouette per layer until real pictures are there ----------------
  const SIL = {
    baum: c =>
      `<rect x="30.4" y="26" width="3.2" height="13" rx="1" fill="#7a5a3c"/><circle cx="32" cy="16" r="12.5" fill="${c}"/><circle cx="24" cy="20" r="7" fill="${c}"/><circle cx="40" cy="20" r="7" fill="${c}"/>`,
    kleinbaum: c =>
      `<rect x="30.8" y="27" width="2.4" height="12" rx="1" fill="#7a5a3c"/><circle cx="32" cy="19" r="9.5" fill="${c}"/><circle cx="26" cy="23" r="5" fill="${c}"/><circle cx="38" cy="23" r="5" fill="${c}"/>`,
    strauch: c =>
      `<circle cx="24" cy="30" r="8" fill="${c}"/><circle cx="40" cy="30" r="8" fill="${c}"/><circle cx="32" cy="25" r="10" fill="${c}"/>`,
    kraut: c =>
      `<path d="M32 39V24M26 39l-3-11M38 39l3-11" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="27.5" cy="31" rx="4" ry="2" fill="${c}" transform="rotate(-30 27.5 31)"/><ellipse cx="36.5" cy="31" rx="4" ry="2" fill="${c}" transform="rotate(30 36.5 31)"/>`,
    boden: c =>
      `<ellipse cx="32" cy="36" rx="22" ry="4.5" fill="${c}"/><circle cx="20" cy="34" r="4" fill="${c}"/><circle cx="30" cy="32.5" r="4.5" fill="${c}"/><circle cx="41" cy="33.5" r="4.2" fill="${c}"/>`,
    wurzel: c =>
      `<path d="M32 39V27M27 39l-2-9M37 39l2-9" stroke="#6f9a45" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="32" cy="41" rx="6" ry="3" fill="${c}" opacity=".9"/>`,
    kletter: c =>
      `<path d="M24 39V8M40 39V8M24 14h16M24 24h16" stroke="#9b6a3a" stroke-width="1.6" fill="none"/><path d="M26 39c-3-8 14-9 8-17s8-8 4-14" stroke="${c}" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="34" cy="22" r="3" fill="${c}"/><circle cx="29" cy="31" r="3" fill="${c}"/><circle cx="38" cy="12" r="3" fill="${c}"/>`,
  };
  function sil(p) {
    const col = (GPLAN.LCOL && GPLAN.LCOL[p.schicht]) || '#5f9a45',
      bl = p.bluete && /^#[0-9a-f]{6}$/i.test(p.bluete.farbe || '') ? p.bluete.farbe : '',
      dots = bl
        ? (
            {
              baum: [
                [25, 13],
                [36, 10],
                [40, 19],
                [29, 21],
              ],
              kleinbaum: [
                [27, 17],
                [36, 15],
                [33, 23],
              ],
              strauch: [
                [26, 27],
                [37, 26],
                [32, 21],
              ],
            }[p.schicht] || []
          )
            .map(
              ([x, y]) =>
                `<circle cx="${x}" cy="${y}" r="1.7" fill="${bl}" stroke="rgba(0,0,0,.18)" stroke-width=".4"/>`
            )
            .join('')
        : '',
      top =
        bl && (p.schicht === 'kraut' || p.schicht === 'wurzel')
          ? `<circle cx="32" cy="23" r="3" fill="${bl}" stroke="rgba(0,0,0,.2)" stroke-width=".4"/><circle cx="23" cy="27" r="2.4" fill="${bl}" stroke="rgba(0,0,0,.2)" stroke-width=".4"/><circle cx="41" cy="27" r="2.4" fill="${bl}" stroke="rgba(0,0,0,.2)" stroke-width=".4"/>`
          : '';
    return `<svg viewBox="0 0 64 44" aria-hidden="true">${(SIL[p.schicht] || SIL.strauch)(col)}${dots}${top}<line x1="2" y1="39.6" x2="62" y2="39.6" stroke="#6f8f55" stroke-width="1.2"/></svg>`;
  }
  const LICHT = { sonne: 'Sonne', halbschatten: 'Halbschatten', schatten: 'Schatten' };
  // (planer: <html data-look="ruhig"> – what it is and where it grows, a line each: on one card in five the end was cut off)
  const RUHIG = document.documentElement.dataset.look === 'ruhig',
    platz = p => {
      const L = p.licht || [];
      return RUHIG && L.length > 2 ? 'Sonne bis Schatten' : L.map(l => LICHT[l] || l).join('/');
    };
  function pflanzen() {
    const db = GPLAN.data && GPLAN.data.db;
    if (!GPLAN.ready || !db) return [];
    const M = GPLAN.M,
      out = [];
    for (const layer of M.LAYERS)
      for (const p of db.list) {
        if (p.schicht !== layer) continue;
        const F = M.finalSize(p),
          ex = [];
        if ((p.funktionen || []).includes('ertrag')) ex.push('essbar');
        if ((p.funktionen || []).includes('stickstoff')) ex.push('Stickstoff');
        if (GPGIFT.wort(p)) ex.push(GPGIFT.wort(p)); // planer-pruefer
        out.push({
          id: p.id,
          art: 'pflanze',
          pflanze: p, // natur-ordnung: grouped by what they are for (gg/gg_ordnung.js), not by how high they grow
          name: M.fullName(p),
          gruppe: M.LAYER[layer],
          bild: bild('pflanze', p.id) || sil(p),
          zeile: RUHIG
            ? [`${de(F.h)} m`, ...ex].join(' · ') + '\n' + platz(p)
            : `${de(F.h)} m · ${platz(p)}${ex.length ? ' · ' + ex.join(' · ') : ''}`,
          text: [p.art, p.text].filter(Boolean).join(' – '),
          such: [p.art, p.sorte, p.such, (p.funktionen || []).join(' '), M.LAYER[layer], GPGIFT.such(p)].join(' '),
        });
      }
    // (v27-insel: the plant islands among the corners are what the guilds were, with beds, a way and a seat – one card per kind of thing)
    const inseln = window.GBSZENEN && window.GBSZENEN.LISTE.some(z => z.gruppe === 'insel');
    for (const g of inseln ? [] : db.guilds || []) {
      let n = 0;
      try {
        n = M.guildPlace(g, db, 0, 0).length;
      } catch (e) {}
      out.push({
        id: g.id,
        art: 'gilde',
        name: g.name,
        gruppe: 'Gilden – Pflanzgemeinschaften, fertig zusammengestellt',
        bild:
          bild('gilde', g.id) ||
          `<svg viewBox="0 0 64 44" aria-hidden="true"><circle cx="32" cy="22" r="17" fill="none" stroke="#c9c42b" stroke-width="1.2" stroke-dasharray="2 3"/><circle cx="32" cy="22" r="9" fill="#3f8f2f"/><circle cx="17" cy="24" r="4" fill="#c9c42b"/><circle cx="47" cy="20" r="4" fill="#c9c42b"/><circle cx="26" cy="36" r="2.6" fill="#f0a830"/><circle cx="40" cy="35" r="2.6" fill="#f0a830"/><circle cx="30" cy="7" r="2.6" fill="#ef7b45"/></svg>`,
        zeile: n ? n + ' Pflanzen' : 'Gilde',
        text: g.text || '',
      });
    }
    return out;
  }
  // ---------------- the shelves that come with the workplace ----------------
  GG.bibliothek.regal({
    id: 'ecken',
    name: 'Fertige Ecken',
    kurz: 'Ecken',
    order: 10,
    art: 'bau',
    // natur-szenen: the ready-made corners come first, with their panel (gg/gg_szenen.js)
    kopf: () => (window.GGSZENEN ? window.GGSZENEN.kopf() : ''),
    klick: t => window.GGSZENEN && window.GGSZENEN.klick(t),
    eintraege: () => [
      ...(window.GGSZENEN ? window.GGSZENEN.karten() : []),
      ...GBKAT.VORLAGEN.map(V => ({
        id: 'v:' + V.id,
        art: 'bau',
        gruppe: window.GGSZENEN ? 'Größere Anlagen mit Bauten' : '', // natur-szenen
        name: V.name,
        bild: bild('vorlage', V.id) || GBAU.picVor(V),
        zeile: `${V.items.length} Teile · ${eur(V.items.reduce((s, [typ, , , , o]) => s + preis(typ, o), 0))}`,
        text: V.text,
        such: V.such,
      })),
    ],
  });
  GG.bibliothek.regal({
    id: 'bauten',
    name: 'Bauten',
    order: 20,
    art: 'bau',
    // garten-anbau (V20x): lean-tos against a wall, right after the houses
    eintraege: () => typen(['Häuser', 'Anbauten', 'Sauna', 'Glashäuser', 'Offene Bauten'], true),
  });
  GG.bibliothek.regal({
    id: 'ausstattung',
    name: 'Ausstattung',
    order: 30,
    art: 'bau',
    eintraege: () => typen(['Garten und Ausstattung']),
  });
  // echt-bauen gelaende: walls, terraces, steps, mounds – the ground itself
  GG.bibliothek.regal({
    id: 'gelaende',
    name: 'Gelände',
    order: 35,
    art: 'bau',
    eintraege: () => typen(['Gelände']),
  });
  GG.bibliothek.regal({
    id: 'flaechen',
    name: 'Flächen & Wege',
    kurz: 'Flächen',
    order: 40,
    art: 'bau',
    eintraege: () => typen(['Flächen und Beete']),
  });
  GG.bibliothek.regal({
    id: 'hecken',
    name: 'Hecken & Zäune',
    kurz: 'Zäune',
    order: 50,
    art: 'bau',
    eintraege: () => typen(['Hecken und Zäune']),
  });
  // natur-versorgung: devices for power, water and heat
  GG.bibliothek.regal({
    id: 'versorgung',
    name: 'Versorgung',
    kurz: 'Technik',
    order: 55,
    art: 'bau',
    eintraege: () => typen(['Strom', 'Wasser', 'Wärme', 'Pflege', 'Werkstatt'], true), // v25: Pflege, Werkstatt
  });
  GG.bibliothek.regal({
    id: 'pflanzen',
    name: 'Pflanzen',
    order: 60,
    art: 'pflanze',
    kopf: () => (GPLAN.ready ? '' : '<p class="gg-leise">Die Pflanzen werden geladen …</p>'),
    eintraege: pflanzen,
  });
  GG.bibliothek.regal({
    id: 'bestand',
    name: 'Bestand',
    order: 90,
    // garten-klar: two lines instead of six (what each thing can do stands in its properties). v27-menue (Falko, 23.12.2026: „um erstmal den heutigen Stand
    // hinzubekommen“): above all groups the way to the photo, where one sees what does not stand right; what is on it already has no need of the way.
    // SITE.aendern: the address where the border, the house and the ways of this garden can be put right (the general planner's map)
    kopf: () => {
      const g = GG.bibliothek.gruppe,
        an = !!(window.GGLUFT && window.GGLUFT.an);
      if (g) return '';
      return (
        (an || !window.GGLUFT
          ? ''
          : `<button type="button" class="gg-heute-luft" data-heute="luft"><img src="${esc(BASE)}luftbild/garten.jpg" alt="" loading="lazy" decoding="async"><span><b>Stimmt hier alles?</b><small>Luftbild auflegen, Bäume und Häuser an ihren Platz ziehen</small></span></button>`) +
        '<p class="gg-leise">Ziehen gilt bei Bäumen und Nachbarn überall, bei allem anderen nur im Entwurf.</p>' +
        (window.SITE.aendern
          ? `<p class="gg-leise"><a href="${esc(window.SITE.aendern)}">Grenze, Haus oder Wege auf der Karte ändern</a></p>`
          : '')
      );
    },
    klick: t => {
      if (t.closest('[data-heute="luft"]') && window.GGLUFT) window.GGLUFT.oeffne('baum');
    },
    eintraege: () => {
      const S = GPLAN.site ? GPLAN.site() : null,
        seen = new Set(),
        out = [];
      for (const b of S ? S.buildings : []) {
        if (seen.has(b.key)) continue;
        seen.add(b.key);
        // (the pavilion is an idea of the shelf „Ideen“ and shows here only while a draft tries it out – Falko, 23.12.2026)
        const pav = b.key === 'pavillon';
        out.push({
          id: b.key,
          sel: [pav ? 'pavillon' : 'bestand', b.key],
          name: pav ? 'Haus mit Dachterrasse' : b.name,
          bild:
            bild('bestand', b.key) ||
            `<svg viewBox="0 0 64 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".7">${pav ? '<path d="M22 39V13h20v26M19 13h26M25 13V7h14v6M27 39V28h10v11M26 19h4M34 19h4"/>' : '<path d="M14 23 32 9l18 14M18 21v18h28V21M28 39V28h8v11"/>'}<line x1="6" y1="39.6" x2="58" y2="39.6" stroke-width="1.2"/></svg>`,
          zeile: pav
            ? 'Zukunftsidee, zum Ausprobieren'
            : window.GBBEST && GBBEST.aend(b.key)
              ? 'im Entwurf verändert'
              : 'steht heute im Garten',
          text: pav
            ? 'Das Aussichtshaus auf der alten Garagenplatte – nur eine Idee.'
            : b.name + ' – im Entwurf verschieben, drehen, abreißen oder ersetzen.',
          klick: () => {
            GG.waehle(pav ? 'pavillon' : 'bestand', b.key);
            if (GG.ansichtNow() !== 'fuss') GG.ansicht('vogel');
          },
        });
      }
      // garten-bestand: what the draft took away stays on the shelf – chosen, it can be built again
      for (const k of window.GBBEST ? GBBEST.KEYS : [])
        if (GBBEST.weg(k) && !seen.has(k))
          out.push({
            id: k,
            sel: ['bestand', k],
            name: GBBEST.name(k),
            bild: bild('bestand', k),
            zeile: 'im Entwurf abgerissen',
            text: GBBEST.name(k) + ' – in diesem Entwurf abgerissen; gewählt lässt es sich wieder aufbauen.',
            klick: () => GG.waehle('bestand', k),
          });
      // garten-bestand (V20t): the small things of today – chosen, they can be moved, turned or taken away in the draft
      const HEUTE_SVG = {
        moebel: '<path d="M14 24h36M18 24v14M46 24v14M14 24v-9M22 18h20M32 18v20"/>',
        platz: '<path d="M8 32 20 18h36L44 32z"/><path d="M14 25h36M26 18l-6 14M38 18l-6 14"/>',
        holz: '<circle cx="22" cy="32" r="6"/><circle cx="38" cy="32" r="6"/><circle cx="30" cy="21" r="6"/><circle cx="46" cy="21" r="6"/>',
        zaun: '<path d="M10 38V16l3-4 3 4v22M28 38V16l3-4 3 4v22M46 38V16l3-4 3 4v22M6 22h52M6 32h52"/>',
        jung: '<circle cx="32" cy="15" r="8"/><path d="M32 23v15M24 38h16"/><ellipse cx="32" cy="38.5" rx="12" ry="2"/>',
        weg: '<ellipse cx="16" cy="36" rx="6" ry="2.6"/><ellipse cx="30" cy="28" rx="6" ry="2.6"/><ellipse cx="44" cy="20" rx="6" ry="2.6"/>',
        ding: '<path d="M22 38V18h20v20M26 18v-4h12v4"/>',
        haus: '<path d="M10 22 32 8l22 14M15 20v18h34V20M28 38V27h8v11"/>',
      };
      // v27-menue: a building of the neighbours is put right, never a change of the draft – they are no things of the garden, dinge({ nachbar: true }) gives them
      const nebenan = d => !!d.nachbar || /^h:nb-/.test(d.key),
        D = window.GBBEST && window.GBBEST.dinge ? window.GBBEST.dinge.bind(window.GBBEST) : () => [];
      // (the ones next to the garden first)
      const g = window.GBLAGE && window.GBLAGE.garten,
        weit = d => (g && GPLAN.RULES ? GPLAN.RULES.edgeDist(d.r.c[0], d.r.c[1], g) : 0),
        NB = D({ nachbar: true })
          .filter(nebenan)
          .sort((a, b) => weit(a) - weit(b));
      for (const d of [...D().filter(d => !nebenan(d)), ...NB]) {
        const id = d.key.slice(2),
          nb = nebenan(d);
        out.push({
          id: d.key,
          sel: ['heute', id],
          name: d.name,
          ...(nb && { nb, such: 'nebenan bestand haus gebaeude grundstueck', frage: ['nachbar', 'nebenan'] }),
          bild:
            ((nb || d.art === 'haus') && window.GGLUFT && window.GGLUFT.ausschnitt(d.r, id)) ||
            bild('heute', id) ||
            `<svg viewBox="0 0 64 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".7"${d.weg ? ' stroke-dasharray="3 3"' : ''}>${(nb && HEUTE_SVG.haus) || HEUTE_SVG[d.art] || HEUTE_SVG.ding}<line x1="6" y1="39.6" x2="58" y2="39.6" stroke-width="1.2"/></svg>`,
          zeile: nb
            ? 'steht nebenan'
            : d.weg
              ? 'im Entwurf entfernt'
              : GBBEST.aend(d.key)
                ? 'im Entwurf verändert'
                : 'steht heute im Garten',
          text: nb
            ? d.name + ' – hinfliegen und an den echten Platz ziehen. Das gilt überall, nicht nur im Entwurf.'
            : d.name +
              (d.fest
                ? ' von heute – im Entwurf entfernen.'
                : ' von heute – im Entwurf verschieben, drehen oder entfernen.'),
          gruppe: nb ? 'Nachbarn' : 'Kleines von heute',
          klick: () => {
            GG.waehle('heute', id);
            // (v27-menue: with the photo on it is put right there)
            if (nb && window.GGLUFT && window.GGLUFT.richtig) GG.ansicht('plan', { x: d.r.c[0], y: d.r.c[1], r: 18 });
            else if (GG.ansichtNow() !== 'fuss') GG.ansicht('vogel');
          },
        });
      }
      // garten-bestand: the trees of today in the garden – chosen, one can be felled in the draft (v27-menue: every tree one sees can be taken hold of where it
      // stands; nineteen cards „Laubbaum“ do not say which is which – only what this draft has felled stays here, to stand again)
      for (const b of window.GGBEST ? GGBEST.baeume().filter(q => q.weg) : [])
        out.push({
          id: 'baum' + b.idx,
          sel: ['baum', b.idx],
          name: b.name,
          bild: `<svg viewBox="0 0 64 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".7"><circle cx="32" cy="17" r="12"${b.weg ? ' stroke-dasharray="3 3"' : ''}/><path d="M32 29v12M26 41h12"/></svg>`,
          zeile: b.weg ? 'im Entwurf gefällt' : 'etwa ' + Math.round(b.h) + ' m hoch',
          text: b.name + ' von heute – im Entwurf fällen.',
          gruppe: 'Bäume von heute',
          klick: () => GG.waehle('baum', b.idx),
        });
      // garten-bestand2: „Hier steht ein Baum“ (the kinds of a tree the model lacks, to set) and what was put right (gg/gg_bestand.js)
      if (window.GGBEST && GGBEST.regal) {
        const L = GGBEST.regal(),
          stehen = GGBEST.baeume().filter(b => !b.weg && !b.fehlt).length,
          richtig = L.filter(e => e.art === 'richtig');
        // v27-menue: the kinds of a tree that stands already are one card with parts; of a long list of corrections the last ones, and how many more there are
        for (const e of L)
          if (e.art === 'heutebaum') {
            const A = GBBESTREIN.ARTEN[e.id] || {},
              pf = A.pflanze && GPLAN.data && GPLAN.data.db && GPLAN.data.db.byId.get(A.pflanze); // („Hasel“ is „Haselnuss“ among the plants)
            out.push(
              Object.assign({}, e, {
                teil: GGFAM.TEILE[A.gruppe] ? A.gruppe : 'laub',
                kurz: A.kurz || '',
                zaehlt: stehen,
                auch: (pf && pf.name) || '',
                such: [e.such, A.such, pf && pf.name, 'steht schon da vorhanden heute'].filter(Boolean).join(' '),
                // (asked for as a whole: the card, not one kind of it)
                ...(e === L[0] && {
                  frage: ['baum setz', 'baume setz', 'baum fehlt', 'baum erganz', 'baum hinzu', 'bestand', 'bestehend'],
                }),
              })
            );
          } else if (e.art !== 'richtig') out.push(e);
        const zeig = richtig.slice(-RICHTIG);
        if (richtig.length > zeig.length)
          zeig[zeig.length - 1] = Object.assign({}, zeig[zeig.length - 1], { rest: richtig.length - zeig.length });
        out.push(...zeig);
      }
      if (window.GGLUFT)
        out.push({
          id: 'baum-luft',
          art: 'weg',
          name: 'Bäume umsetzen',
          bild: BASE + 'luftbild/garten.jpg',
          zeile: 'auf dem Luftbild',
          text: 'Das Luftbild unter den Plan legen: Jede Krone lässt sich an ihren echten Platz ziehen, auch bei den Nachbarn.',
          such: 'versetzen richtigstellen bestand bestehend luftbild krone nachbar',
          frage: [
            'bestand',
            'baum umsetz',
            'baume umsetz',
            'baum verschieb',
            'baume verschieb',
            'baum versetz',
            'baume versetz',
          ],
          gruppe: 'Bäume von heute',
          an: () => !!window.GGLUFT.nurBaeume,
          klick: () => window.GGLUFT.oeffne('baum'),
        });
      // v27b (Falko, 23.12.2026: „Wie kann ich denn die Grenzen verschieben? Das habe ich noch nicht rausgefunden“): the ways to the border and the fences
      const linie = (was, name, zeile, text, such, frage) =>
        out.push({
          id: was + '-luft',
          art: 'weg',
          name,
          bild: window.GGLUFT.linienBild(was) || BASE + 'luftbild/garten.jpg',
          zeile,
          text,
          such: such + ' grundstueck richtigstellen luftbild versetzen verschieben',
          frage,
          gruppe: 'Grenze und Zäune',
          an: () => !!window.GGLUFT.richtig && window.GGLUFT.was() === was,
          klick: () => window.GGLUFT.oeffne(was),
        });
      if (window.GGLUFT) {
        linie(
          'grenze',
          'Grenze verschieben',
          'Ecke für Ecke',
          'Das Luftbild unter den Plan legen: Jede Ecke der Grundstücksgrenze lässt sich ziehen, an einer Linie entsteht eine neue. Länge und Fläche stehen dabei.',
          'grundstuecksgrenze ecke linie flaeche vermessen',
          ['grenz', 'grundstuck']
        );
        linie(
          'zaun',
          'Zäune versetzen',
          'Pfosten, Tür, neuer Zaun',
          'Das Luftbild unter den Plan legen: Die Zäune von heute lassen sich an ihren echten Platz ziehen, mit Tür an jeder Stelle.',
          'zaun maschendraht tor tuer',
          [
            'zaun versetz',
            'zaune versetz',
            'zaun verschieb',
            'zaune verschieb',
            'zaun umsetz',
            'zaune umsetz',
            'zaun von heute',
          ]
        );
      }
      return out;
    },
  });
  // ---------------- rendering ----------------
  const an = e =>
    e.an
      ? !!e.an()
      : e.sel
        ? !!(GG.sel && GG.sel.art === e.sel[0] && GG.sel.id === e.sel[1])
        : !!(GG.armiert && GG.armiert.art === e.art && GG.armiert.id === e.id);
  const bildchen = b =>
    // (without a connection the card stays plain instead of showing the browser's torn picture)
    b.charAt(0) === '<' ? b : b ? `<img src="${esc(b)}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">` : ''; // prettier-ignore
  // what makes a variant different from the others, in a word or two
  const kurz = a => GGFAM.kurz(GGFAM.key(a), a.name, a.kurz || (a.pflanze && a.pflanze.sorte));
  // a card; the one of a family has its name, the variant it holds under it, and how many there are (a click on that opens them)
  function karte(e) {
    const i = B.shown.push(e) - 1,
      on = an(e),
      f = e.fam,
      auf = f && B.arten === f.id,
      // (found by the name of one variant: that is what it says)
      name = f && e.gesucht ? e.eigen : e.name,
      // which one it holds now, then size and price as on every card
      unten = (f && !e.gesucht && e.eigen !== e.name ? `<i>${esc(kurz(e.gewaehlt))}</i>` : '') + esc(e.zeile || '');
    return (
      `<button type="button" class="gg-card${on ? ' on' : ''}${auf ? ' auf' : ''}${breit(e) ? ' breit' : ''}${e.nb ? ' nb' : ''}${e.wird >= 0 ? ' wird' : ''}"${e.wird >= 0 ? ` style="--fort:${e.wird}"` : ''} data-e="${i}"${f ? ` data-fam="${f.id}"` : ''} aria-pressed="${on}" title="${esc(f && !e.gesucht ? f.satz + ' – ' + e.eigen : e.text || e.name)}">` +
      `<span class="gg-bild">${bildchen(e.bild || '')}${e.steht ? '<i class="gg-da">steht schon da</i>' : e.zeichen || ''}</span>` +
      `<b>${esc(name)}</b><small>${breit(e) ? esc(f.satz) : unten}</small>` +
      (f
        ? `<span class="gg-arten-n${auf ? ' on' : ''}" data-arten="${f.id}" role="button" tabindex="0" aria-expanded="${!!auf}" title="${auf ? 'Zuklappen' : 'Alle Arten zeigen'}">${GGFAM.arten(e.arten.length, f)}</span>`
        : '') +
      '</button>'
    );
  }
  // v27-menue: a card over the whole width (its family says so) – not in the search, where it is one kind among others
  const breit = e => !!(e.fam && e.fam.breit && !e.gesucht);
  // the variants of a family, right under its card; a long one has its parts on top, one of them is shown
  function streifen(e) {
    const jetzt = GGFAM.key(e.gewaehlt),
      teile = Object.keys(GGFAM.TEILE).filter(t => e.arten.some(a => a.teil === t)),
      teil = teile.length < 2 ? '' : teile.includes(B.teil) ? B.teil : e.gewaehlt.teil || teile[0];
    return (
      `<div class="gg-arten" lang="de" role="listbox" aria-label="${esc(e.name)}: Arten" data-fam="${e.fam.id}">` +
      (teil
        ? `<span class="gg-arten-t" role="tablist" aria-label="Was für ein Baum">${teile.map(t => `<button type="button" role="tab" data-teil="${t}" aria-selected="${t === teil}">${GGFAM.TEILE[t]}</button>`).join('')}</span>`
        : '') +
      e.arten
        .filter(a => !teil || a.teil === teil)
        .map(a => {
          const k = GGFAM.key(a),
            da = k === jetzt;
          return `<button type="button" class="gg-art${da ? ' on' : ''}" role="option" aria-selected="${da}" data-e="${B.shown.push(a) - 1}" data-key="${esc(k)}" aria-label="${esc(a.name)}" title="${esc([a.name, a.zeile, a.text].filter(Boolean).join(' – '))}"><span class="gg-bild">${bildchen(a.bild || '')}</span><b>${esc(kurz(a))}</b></button>`;
        })
        .join('') +
      '</div>'
    );
  }
  // the cards of a group; an open strip follows the row its card stands in
  function gitter(K) {
    const H = K.map(karte),
      j = B.arten ? K.findIndex(e => e.fam && e.fam.id === B.arten) : -1;
    if (j >= 0) {
      // (two beside each other; a wide one has its row for itself)
      let i = j;
      if (!breit(K[j])) {
        let v = 0;
        for (let k = j - 1; k >= 0 && !breit(K[k]); k--) v++;
        if (v % 2 === 0 && K[j + 1] && !breit(K[j + 1])) i = j + 1;
      }
      H.splice(i + 1, 0, streifen(K[j]));
    }
    // (of a long list only the last ones are drawn)
    const r = K.reduce((s, e) => s + (e.rest || 0), 0);
    return H.join('') + (r ? `<p class="gg-leise gg-rest">Dazu ${r} weitere. Im Luftbild siehst du alle.</p>` : '');
  }
  // ---- the cards of the shelves handed in, each with its place
  let ORT = '',
    STILL = false;
  const typVon = e => (e.art === 'bau' && !/^v:/.test(e.id) ? GBKAT.typ(String(e.id).split(':')[0]) : null);
  const dingVon = e =>
    e.art === 'moebel' ? GGDATEN.byId.get(e.id) || (window.GBINNEN && window.GBINNEN.ding(e.id)) || null : null;
  function entries(R, ort, still) {
    ORT = ort || '';
    STILL = !!still;
    try {
      return (R.eintraege() || []).map(q => {
        const e = Object.assign({ art: R.art }, q, { regal: R });
        e.typ = typVon(e);
        e.ding = dingVon(e);
        e.platz = GGORD.platz(Object.assign({}, e, { regal: R.id, regalName: R.name }));
        return e;
      });
    } catch (er) {
      console.error('GG.bibliothek', R.id, er);
      return [];
    } finally {
      ORT = '';
      STILL = false;
    }
  }
  const drinnen = e => !!e.ding && e.ding.passt.some(p => p !== 'draussen');
  // which shelves handed in can have a card on this one (the others need not be asked)
  const speist = (R, f) => (GGORD.SPEIST[R.id] || ['dinge']).includes(f);
  function gruppen(F) {
    const dinge = F.id === 'dinge',
      L = [];
    for (const R of GG.regale)
      if (speist(R, F.id))
        for (const e of entries(R, dinge ? B.ort : '', !B.wach)) {
          if (e.platz.fach !== F.id) continue;
          // inside: what fits into a building, and the stoves, tanks and sockets of „Versorgung“; outside: everything else
          if (dinge && B.ort === 'drinnen' && !(drinnen(e) || R.id === 'versorgung')) continue;
          L.push(e);
        }
    return GGORD.ordne(L, dinge ? B.ort : '', { wahl });
  }
  const kopfVon = R => {
    if (!R || !R.kopf) return '';
    let k = '';
    try {
      k = R.kopf() || '';
    } catch (er) {}
    return k ? `<div class="gg-kopf" data-regal="${esc(R.id)}">${k}</div>` : '';
  };
  const regal = id => GG.regale.find(r => r.id === id) || null;
  const ortWahl = () =>
    `<div class="gg-ort" role="group" aria-label="Wofür">${[
      ['draussen', 'Draußen'],
      ['drinnen', 'Drinnen'],
    ]
      .map(
        ([k, n]) =>
          `<button type="button" class="${B.ort === k ? 'on' : ''}" data-ort="${k}" aria-pressed="${B.ort === k}">${n}</button>`
      )
      .join('')}</div>`;
  // how many there are in a group: its cards, and those of a long list that are not drawn; a family that is a group of its own counts by its kinds
  // (v27-menue: „Bäume von heute“ counts the trees that stand there, not its cards)
  const zahl = g => {
    const z = g.karten.find(e => Number.isFinite(e.zaehlt));
    return z ? z.zaehlt : g.karten.reduce((s, e) => s + 1 + (e.rest || 0), 0);
  };
  // the heading of a group; with a picture it is a tile of the table of contents
  const ueber = (g, auf, kachel, zurueck) => {
    const t = GGORD.TITEL[g.name],
      fremd = kachel && t && t.includes('/') && window.GBBILD ? window.GBBILD.url(...t.split('/')) : '',
      e = fremd
        ? { bild: fremd }
        : kachel
          ? (t && g.karten.flatMap(k => k.arten || [k]).find(k => k.id === t && k.bild)) || g.karten.find(k => k.bild)
          : null;
    return (
      `<h5 class="gg-mono gg-gr${auf ? '' : ' zu'}" data-gruppe="${esc(g.name)}" data-n="${zahl(g)}" role="button" tabindex="0" aria-expanded="${auf}" title="${auf ? (zurueck ? 'Zurück zu allen Gruppen' : 'Einklappen') : 'Aufklappen'}">` +
      (kachel ? `<span class="gg-gb">${bildchen((e && e.bild) || '')}</span>` : '') +
      // (a long word may break where it is put together)
      `<b>${esc(g.name).replace('Kletterpfl', 'Kletter&shy;pfl')}</b></h5>`
    );
  };
  const leer = () => !GBAU.state.items.length && !(GPLAN.state.items || []).length && !GG.armiert;
  const start = t => `<p class="gg-note gg-start"><span>${t}</span></p>`;
  // V56: a shelf that has something to say about its cards (wort) says it right above them, in one quiet line without a box: its pictures begin high up
  const leise = w => (w.length ? `<p class="gg-leise gg-wort" role="status">${w.map(t => `<span>${t}</span>`).join(' ')}</p>` : ''); // prettier-ignore
  // → { html, art: 'kacheln' (all groups as tiles) | 'eine' (one group open) | '' (one under the other), n: groups }
  function body(F) {
    const G = gruppen(F),
      n = G.reduce((s, g) => s + g.karten.length, 0),
      lang = n > LANG,
      kachel = !F.offen && lang && G.length > 2,
      eine = kachel ? G.find(g => g.name === B.auf[F.id]) || null : null;
    let h = F.id === 'dinge' ? ortWahl() : '';
    // the head of the shelf itself; one of another shelf handed in only over its own cards
    if (F.id !== 'dinge' || B.ort === 'drinnen') h += kopfVon(regal(F.regal));
    // (v26-menue: most of them – among the benches the two of one's own trunk do not bring its question along)
    if (eine)
      for (const id of new Set(eine.karten.map(e => e.regal.id)))
        if (id !== F.regal && eine.karten.filter(e => e.regal.id === id).length * 2 > eine.karten.length)
          h += kopfVon(regal(id));
    // (the corners say so themselves: gg/gg_szenen.js kopf)
    const Rg = regal(F.regal);
    if (Rg && Rg.wort)
      h += leise([leer() ? (GGFINGER.an() ? 'Karte antippen – schon steht der Garten.' : 'Karte anklicken – schon steht der Garten.') : '', Rg.wort()].filter(Boolean)); // prettier-ignore
    else if (leer() && F.id !== 'heute' && F.id !== 'ecken' && (!kachel || eine))
      h += start(
        GGFINGER.an() ? 'Karte antippen, dann in den Garten tippen.' : 'Karte anklicken, dann in den Garten setzen.'
      );
    if (!G.length && !h) h += '<p class="gg-leise">Hier ist noch nichts.</p>';
    let nr = 0;
    for (const g of G) {
      const auf = kachel
        ? g === eine
        : !g.name ||
          G.length < 2 ||
          // (natur-ideen: a shelf may keep more than its first group open – offen; „Ideen“: the gardens to feel at home in and the eight styles)
          GG.falt.offen('bib:' + F.regal + ':' + g.name, !lang || nr < ((regal(F.regal) || {}).offen || 1));
      if (g.name && (G.length > 1 || kachel)) h += ueber(g, auf, kachel, kachel);
      // (cards of a folded group stay in the page)
      h += `<div class="gg-grid"${auf ? '' : ' hidden'}>${gitter(g.karten)}</div>`;
      nr++;
    }
    return { html: h, art: eine ? 'eine' : kachel ? 'kacheln' : '', n: G.length };
  }
  // ---- the search: cards under the name of their shelf, before them the tools and windows (every variant for itself, found by its own name too)
  const vorrat = () => {
    const L = [];
    for (const F of GGORD.FACH) {
      const M = [];
      for (const R of GG.regale)
        if (speist(R, F.id)) for (const e of entries(R, 'alle', true)) if (e.platz.fach === F.id) M.push(e);
      for (const g of GGORD.ordne(M, 'draussen', { einzeln: true })) L.push(...g.karten);
    }
    for (const e of L) {
      const f = GGFAM.von(e);
      if (f) e.such = [e.such, f.name].filter(Boolean).join(' ');
    }
    return L;
  };
  // what was found, one card per kind: with the variant that was meant, or – asked for by the kind's name („Bank“) – with the one taken last
  function zusammen(q, L, treffer) {
    const w = GGORD.norm(q.trim()),
      da = new Set(),
      out = [];
    for (const i of treffer) {
      const e = L[i],
        f = GGFAM.von(e);
      if (!f) {
        out.push(e);
        continue;
      }
      if (da.has(f)) continue;
      da.add(f);
      const A = L.filter(k => GGFAM.von(k) === f),
        // (v27-menue: a tree that stands already is meant as a kind only when a kind was named – „Birke“, „Haselnuss“, not „Baum setzen“, „Bestand“)
        allgemein = GGORD.norm(f.name),
        genannt =
          !f.alle ||
          w
            .split(/[^a-z0-9]+/)
            .some(x => x.length > 2 && !allgemein.includes(x) && GGORD.norm([e.name, e.auch].join(' ')).includes(x)),
        art = GGORD.norm(f.name).startsWith(w) || !genannt,
        k = GGFAM.karte(f, A, art ? wahl(f) : GGFAM.key(e));
      if (k.fam) k.gesucht = !art;
      if (f.alle && !art) k.steht = true;
      out.push(k);
    }
    return out;
  }
  function gefunden(q) {
    const T = (GG.funktionen ? GG.funktionen() : []).filter(f => f.name),
      tt = GGORD.finde(q, T, { werk: true }),
      L = vorrat(),
      r = GGORD.finde(q, L),
      // a tool only when it is really meant: one found by a slip of the finger gives way to cards
      tun = (tt.statt && r.treffer.length && !r.statt) || r.genau ? [] : tt.treffer.slice(0, 4).map(i => T[i]);
    // (what is made of one's own trunk stands with its kind; asked for as a whole it comes with its question „Was wird aus diesem Stamm?“)
    let h = q === GGORD.ZIEL.stamm.suche ? kopfVon(regal('stamm')) : '';
    if (r.statt || (!r.treffer.length && tt.statt))
      h += `<p class="gg-leise">Gemeint ist wohl „${esc(r.statt || tt.statt)}“:</p>`;
    let w = '';
    if (tun.length) {
      w += '<h5 class="gg-mono">Werkzeuge</h5><div class="gg-fund">';
      for (const t of tun)
        w += `<button type="button" class="gg-fk" data-fund="${B.tun.push(t) - 1}">${t.bild || ''}<span><b>${esc(t.name)}</b><small>${esc(t.satz || '')}</small></span></button>`;
      w += '</div>';
    }
    // (v27-menue: a tool that only knows the word stands below the cards that have it in their name – „Eiche“ is a tree first, then a wood of the workshop)
    const hinten = !!w && r.guete < 3 && tt.guete >= 3;
    if (!hinten) h += w;
    const M = new Map();
    for (const e of zusammen(q, L, r.treffer)) {
      const f = e.platz.fach;
      if (!M.has(f)) M.set(f, []);
      M.get(f).push(e);
    }
    // v27-menue: „Birke“ – first the one to plant, right beside it the one that stands already
    const P = M.get('pflanzen'),
      H = M.get('heute'),
      s = P && H ? H.findIndex(e => e.steht) : -1;
    if (s >= 0) {
      const b = H[s].gewaehlt || H[s],
        A = GBBESTREIN.ARTEN[b.id] || {},
        n = GGORD.norm(b.name),
        i = P.findIndex(e => (e.arten || [e]).some(a => String(a.id) === A.pflanze || n.includes(GGORD.norm(a.name))));
      if (i >= 0) {
        P.splice(i + 1, 0, H.splice(s, 1)[0]);
        if (!H.length) M.delete('heute');
      }
    }
    for (const [f, K] of M)
      h += `<h5 class="gg-mono">${esc(GGORD.fach(f).titel)}</h5><div class="gg-grid">${gitter(K)}</div>`;
    if (hinten) h += w;
    if (!h)
      h = `<p class="gg-leise">Nichts gefunden für „${esc(q)}“.</p><p class="gg-leise">Ein kürzeres Wort hilft oft: „Zaun“, „Bank“, „Licht“.</p>`;
    return { html: h, art: '', n: 0 };
  }
  // The list is said anew with every change, but its cards are only exchanged where they are others: the one somebody points at or is pressing stays the one it is while its
  // neighbours get a picture or a price (before, a press that fell into such a moment was lost). Compared is what a card was made of, not what has become of it since.
  const AUS = new WeakMap(); // element → the text it was made of
  function merkAus(n) {
    AUS.set(n, n.outerHTML);
    if (n.matches('.gg-grid')) [...n.children].forEach(merkAus);
  }
  function tausche(el, html) {
    const t = document.createElement('template');
    t.innerHTML = html;
    lege(el, t.content);
  }
  function lege(alt, neu) {
    const A = [...alt.children],
      N = [...neu.children];
    N.forEach((n, i) => {
      const a = A[i];
      if (a && AUS.get(a) === n.outerHTML) return;
      if (a && a.matches('.gg-grid') && n.matches('.gg-grid') && AUS.has(a)) {
        a.hidden = n.hidden;
        AUS.set(a, n.outerHTML);
        return lege(a, n);
      }
      merkAus(n);
      if (a) a.replaceWith(n);
      else alt.append(n);
    });
    for (const a of A.slice(N.length)) a.remove();
  }
  let druck = 0;
  function render(el, fill) {
    if (!B.el) return;
    // (a card is not taken away while it is being pressed – a press takes a tenth of a second)
    const jetzt = performance.now();
    if (el.querySelector('.gg-liste .gg-card:active') && jetzt - (druck = druck || jetzt) < 600)
      return void setTimeout(GG.neu, 120);
    druck = 0;
    el.classList.toggle('zu', istZu());
    // V65: on a phone the library folds as soon as a garden has been laid. Which one it is and the way into it stand beside its button then – somebody saw his new garden from above and nothing
    // that led in
    const dort = el.querySelector('.gg-dort'),
      n = istZu() && schmal() && GGFINGER.an() && welt() !== 'fuss' && window.GGFERTIG ? window.GGFERTIG.da : '';
    dort.hidden = !n;
    if (n && dort.dataset.n !== n) dort.firstChild.textContent = dort.dataset.n = n;
    const F = fach(),
      q = B.q.trim();
    el.dataset.fach = q ? '' : F.id;
    fill(
      el.querySelector('.gg-regale'),
      'bib-r',
      GGORD.FACH.map(
        f =>
          `<button type="button" class="gg-chip gg-fach${!q && f === F ? ' on' : ''}" role="tab" data-regal="${f.regal}" data-fach="${f.id}" aria-selected="${!q && f === F}" title="${esc(f.titel)}"><svg class="gg-ic" width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GGORD.ZEICHEN[f.id]}</svg><span>${esc(f.name)}</span></button>`
      ).join('')
    );
    B.shown = [];
    B.tun = [];
    const K = q ? gefunden(q) : body(F),
      l = el.querySelector('.gg-liste');
    l.classList.toggle('kacheln', K.art === 'kacheln');
    l.classList.toggle('eine', K.art === 'eine');
    // the tiles fill the shelf without scrolling: two beside each other as long as they stay large enough, else three
    const sp = K.n > 8 ? 3 : 2;
    l.style.setProperty('--sp', sp);
    fill(l, 'bib-l', K.html, tausche);
    // (the rows above the tiles as high as they are, the tiles share what is left: none has to be scrolled to)
    const oben = K.art === 'kacheln' ? [...l.children].filter(c => c.tagName !== 'H5' && !c.hidden).length : 0;
    l.style.gridTemplateRows =
      K.art === 'kacheln'
        ? (oben ? `repeat(${oben},auto) ` : '') + `repeat(${Math.ceil(K.n / sp)},minmax(54px,116px))`
        : '';
    // (the keys stay in the open strip although the list was drawn anew)
    if (B.fokus) {
      const a = l.querySelector(`.gg-art[data-key="${CSS.escape(B.fokus)}"]`);
      B.fokus = '';
      if (a) a.focus({ preventScroll: true });
    }
  }
  // ---- the strip of variants: open, close, the keys in it
  const imStreifen = () => {
    const a = document.activeElement;
    return a && a.closest && B.el && B.el.contains(a) ? a.closest('.gg-art') : null;
  };
  function streifenAuf(id, tasten) {
    B.arten = id;
    if (id && tasten) {
      const f = GGFAM.familie(id);
      B.fokus = (f && (wahl(f) || f.haupt)) || '';
    }
    GG.neu();
    // (all of it in sight: the lowest card of a group has its strip below the edge)
    if (id)
      requestAnimationFrame(() => {
        const e = B.el && B.el.querySelector('.gg-arten');
        if (e) e.scrollIntoView({ block: 'nearest' });
        if (tasten && e && !imStreifen()) (e.querySelector('.gg-art.on') || e.querySelector('.gg-art')).focus();
      });
  }
  function zuOberst() {
    const l = B.el && B.el.querySelector('.gg-liste');
    if (l) l.scrollTop = 0;
  }
  function bind(el) {
    B.el = el;
    el.addEventListener('keydown', e => {
      const gr =
        (e.key === 'Enter' || e.key === ' ') && e.target.closest
          ? e.target.closest('h5[data-gruppe], .gg-arten-n')
          : null;
      if (!gr) return;
      e.preventDefault();
      e.stopPropagation();
      if (gr.dataset.arten) return streifenAuf(B.arten === gr.dataset.arten ? '' : gr.dataset.arten, true);
      gr.click();
    });
    // the pointer rests on „8 Arten“: they open
    let rast = 0,
      wo = '';
    const merk = e => (wo = e.clientX + ',' + e.clientY);
    for (const k of ['pointermove', 'pointerdown', 'pointerup']) window.addEventListener(k, merk, { capture: true, passive: true }); // prettier-ignore
    el.addEventListener('pointerover', e => {
      const n = e.pointerType === 'mouse' && e.target.closest ? e.target.closest('.gg-arten-n') : null,
        // (it came to the pointer, not the pointer to it: a tile was clicked and this card is drawn where the tile was)
        ruht = wo === e.clientX + ',' + e.clientY;
      clearTimeout(rast);
      if (n && !ruht && B.arten !== n.dataset.arten)
        rast = setTimeout(() => n.isConnected && n.matches(':hover') && streifenAuf(n.dataset.arten), 320);
    });
    // touched: now the style gardens may be drawn
    const wach = () => {
      if (B.wach) return;
      B.wach = true;
      if (fach().id === 'gaerten') GG.neu();
    };
    for (const k of ['pointerdown', 'wheel', 'keydown']) el.addEventListener(k, wach, { capture: true, passive: true });
    el.innerHTML =
      `<header class="gg-bh"><label class="gg-such">${ic('search')}<input type="search" placeholder="Suchen: Laube, Apfel, Messen …" aria-label="Bibliothek durchsuchen" autocomplete="off" spellcheck="false"><span class="gg-key" title="B springt in die Suche">B</span></label>` +
      `<button type="button" class="gg-sq sm" data-bib="zu" title="Bibliothek einklappen" aria-label="Bibliothek einklappen">${ic(GGDAUMEN.an() ? 'x' : 'left', 13)}</button></header>` +
      '<div class="gg-regale" role="tablist" aria-label="Regale"></div><div class="gg-liste"></div>' +
      `<button type="button" class="gg-auf" data-bib="auf" title="Bibliothek zeigen (B)" aria-label="Bibliothek zeigen">${ic('right', 13)}<span>Bibliothek</span></button>` +
      '<div class="gg-dort" hidden><b></b><button type="button" class="gg-btn pri sm" data-bib="hinein">Hineingehen</button></div>';
    const inp = el.querySelector('input');
    inp.addEventListener('input', () => {
      B.q = inp.value;
      B.arten = '';
      zuOberst();
      GG.neu();
    });
    inp.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      const t = B.tun[0],
        w = GGORD.norm(B.q.trim());
      // a tool typed by its name comes before a card
      if (t && (!B.shown.length || GGORD.norm(t.name).startsWith(w))) {
        leere();
        t.tu();
        inp.blur();
      } else if (B.shown.length) {
        pick(B.shown[0]);
        inp.blur();
      }
    });
    el.addEventListener('click', e => {
      const t = e.target;
      const bb = t.closest('[data-bib]');
      if (bb) {
        if (bb.dataset.bib === 'hinein') return void (window.GGFERTIG && window.GGFERTIG.hin(0)); // V65
        if (bb.dataset.bib === 'zu') B.zuIn[welt()] = true;
        else auf();
        GG.neu();
        // the plan uses the room that became free, or gives it back (v25-menue: only the plan that shows the whole garden – gg/gg_rueck.js)
        KERN.emit('gg:seiten', { seiten: 'bibliothek' });
        return;
      }
      const rb = t.closest('.gg-regale [data-fach]');
      if (rb) {
        // (the shelf that is shown already: back to all its groups)
        if (rb.dataset.fach === B.fach && !B.q) B.auf[B.fach] = '';
        if (B.gast) B.auf[B.gast] = '';
        B.gast = '';
        B.fach = rb.dataset.fach;
        leere();
        merke();
        return GG.neu();
      }
      const tl = t.closest('.gg-arten-t [data-teil]');
      if (tl) {
        B.teil = tl.dataset.teil;
        return GG.neu();
      }
      const ar = t.closest('[data-arten]');
      if (ar) {
        clearTimeout(rast);
        return streifenAuf(B.arten === ar.dataset.arten ? '' : ar.dataset.arten);
      }
      const c = t.closest('[data-e]');
      if (c) return pick(B.shown[+c.dataset.e]);
      const fu = t.closest('[data-fund]');
      if (fu) {
        const f = B.tun[+fu.dataset.fund];
        leere();
        if (f) f.tu();
        return GG.neu();
      }
      // (inside its own row: the page's body carries a data-ort of its own while the map says where one is – karte/karte.js)
      const o = t.closest('.gg-ort [data-ort]');
      if (o) {
        B.ort = o.dataset.ort;
        B.auf.dinge = '';
        B.arten = '';
        zuOberst();
        merke();
        return GG.neu();
      }
      // garten-klar: a group's heading folds and unfolds it; on a long shelf one group is open at a time
      const gr = t.closest('h5[data-gruppe]');
      if (gr) {
        const auf = gr.classList.contains('zu'),
          l = el.querySelector('.gg-liste');
        B.arten = auf ? offenMit(gr.dataset.gruppe) : '';
        if (l.classList.contains('kacheln') || l.classList.contains('eine')) {
          B.auf[B.fach] = auf ? gr.dataset.gruppe : '';
          B.gast = '';
          zuOberst();
        } else GG.falt.setze('bib:' + fach().regal + ':' + gr.dataset.gruppe, auf);
        return GG.neu();
      }
      const k = t.closest('.gg-kopf');
      if (k) {
        const R = regal(k.dataset.regal);
        if (R && R.klick) {
          try {
            R.klick(t);
          } catch (er) {
            console.error('GG.bibliothek', R.id, er);
          }
          GG.neu();
        }
      }
    });
  }
  // v27-menue: a group that is there for one family opens with its kinds in sight
  const offenMit = g =>
    (GGFAM.FAMILIEN.find(f => f.breit && GGORD.GRUPPE.heute[f.platz.split('/')[1]] === g) || {}).id || '';
  function pick(e) {
    if (!e) return;
    if (imStreifen()) B.fokus = GGFAM.key(e);
    e = e.gewaehlt || e; // (v26-menue: the card of a family stands for the variant it shows)
    merkeArt(e);
    try {
      if (e.klick) e.klick(e);
      else if (an(e)) GG.arm(null);
      else {
        GG.arm(e.art, e.id);
        // on foot (and in a narrow window) the library has done its part: the thing is in the hand, the garden is to be seen
        if (welt() === 'fuss' || schmal()) B.zuIn[welt()] = true;
        // from the Vogelblick straight to the plan, where a click sets it (until things can be set in every view: gg/gg_griff.js)
        if (GG.ansichtNow() === 'vogel' && !window.GGGRIFF && ['bau', 'pflanze', 'gilde'].includes(e.art))
          GG.ansicht('plan');
      }
    } catch (er) {
      console.error('GG.bibliothek', er);
    }
    GG.neu();
    if (RUHIG && fach().id === 'ecken') requestAnimationFrame(() => requestAnimationFrame(inSicht));
  }
  // (planer: „Fertige Ecken“ tell above their cards what one has chosen, and pushed the chosen card out of the picture: it stays in sight below)
  function inSicht() {
    const l = B.el && B.el.querySelector('.gg-liste'),
      k = l && l.querySelector('.gg-card.on');
    if (!k) return;
    const [a, q] = [l, k].map(e => e.getBoundingClientRect()),
      kopf = l.querySelector('.gg-kopf'),
      oben = Math.max(a.top, kopf ? kopf.getBoundingClientRect().bottom : 0) + 8;
    if (q.bottom > a.bottom - 8) l.scrollTop += Math.min(q.bottom - a.bottom + 8, q.top - oben);
    else if (q.top < oben) l.scrollTop -= oben - q.top;
  }
  // the search emptied, the list at its top
  function leere() {
    B.q = '';
    B.arten = '';
    if (B.el) B.el.querySelector('input').value = '';
    zuOberst();
  }
  Object.assign(GG.bibliothek, {
    render,
    bind,
    // B: the search (the library opens if it was folded away)
    suche(q) {
      if (!B.el) return;
      if (window.GGNUR && window.GGNUR.an) window.GGNUR.setze(false); // (B while the menus are away)
      auf();
      B.el.classList.remove('zu');
      const i = B.el.querySelector('input');
      if (i) {
        if (typeof q === 'string') B.q = i.value = q;
        i.focus();
        i.select();
      }
      GG.neu();
    },
    // open or folded (the button of a phone's bar, gg/gg_daumen.js)
    schalte() {
      if (istZu()) auf();
      else B.zuIn[welt()] = true;
      GG.neu();
      KERN.emit('gg:seiten', { seiten: 'bibliothek' });
    },
    // a shelf: by its own id, or by the id of a shelf handed in – then the group its things stand in is open; gruppe: a group by its name; art: a family whose
    // kinds lie open (v27-menue)
    zeige(id, gruppe, art) {
      const f = GGORD.fach(id) || (GG.regale.some(r => r.id === id) ? GGORD.fach(GGORD.fachVon(id)) : null);
      const Z = GGORD.ZIEL[id];
      if (Z && Z.suche && !gruppe) return GG.bibliothek.suche(Z.suche); // v26-menue
      if (f) {
        B.fach = f.id;
        B.auf[f.id] =
          GGORD.gruppe(f.id, gruppe) ||
          (Z && Z.gruppe) ||
          (GGORD.REGAL[id] || GGORD.fach(id) ? '' : (regal(id) || {}).name) ||
          '';
        B.gast = B.auf[f.id] ? f.id : '';
        if (Z && Z.ort) B.ort = Z.ort;
        B.wach = true;
        if (B.zuIn[welt()]) auf();
      }
      leere();
      if (art || B.auf[B.fach]) B.arten = art || (B.fach === 'heute' ? offenMit(B.auf[B.fach]) : '');
      const g = f && gruppe && B.auf[f.id];
      if (g) GG.falt.setze('bib:' + f.regal + ':' + g, true);
      GG.neu();
      // (a short shelf has its groups one under the other: the one asked for comes to the top)
      if (g)
        requestAnimationFrame(() => {
          const l = B.el && B.el.querySelector('.gg-liste'),
            h = l && [...l.querySelectorAll('h5[data-gruppe]')].find(q => q.dataset.gruppe === g);
          if (h) l.scrollTop += h.getBoundingClientRect().top - l.getBoundingClientRect().top;
        });
    },
    // natur-menue (gg/gg_fenster.js): there is no room beside the windows that are open – fold until there is
    eng(v) {
      if (B.eng === v) return;
      B.eng = v;
      B.trotz = false;
      GG.neu();
    },
  });
  // on a phone the library covers the garden: a whole one has been laid, so it makes room for the look at it
  KERN.on('ggideen:gezeigt', () => {
    if (!GGFINGER.an() || !schmal() || istZu()) return;
    B.zuIn[welt()] = true;
    B.trotz = false;
    GG.neu();
  });
  // v26-menue: the keys in an open strip of variants – before what the arrow keys do to a chosen thing
  for (const [k, d] of [
    ['arrowleft', () => -1],
    ['arrowright', () => 1],
    ['arrowup', n => -n],
    ['arrowdown', n => n],
  ])
    GG.taste(
      k,
      () => {
        const a = imStreifen(),
          s = a || B.el.querySelector('.gg-arten .gg-art.on') || B.el.querySelector('.gg-arten .gg-art');
        // (opened with the mouse: the first arrow goes to the one that is taken)
        if (!a) return (s && s.focus(), true);
        const L = [...a.parentNode.querySelectorAll('.gg-art')],
          n = Math.max(1, L.filter(e => e.offsetTop === L[0].offsetTop).length),
          z = L[L.indexOf(a) + d(n)];
        if (z) z.focus();
        return true;
      },
      { wenn: () => !!imStreifen() || (!!B.arten && !istZu() && !GG.sel && !GG.armiert) }
    );
  GG.taste(
    'escape',
    () => {
      const f = B.arten,
        war = !!imStreifen();
      streifenAuf('');
      if (war)
        requestAnimationFrame(() => {
          const n = B.el.querySelector(`.gg-arten-n[data-arten="${f}"]`);
          if (n) n.focus();
        });
      return true;
    },
    { wenn: () => !!B.arten && !istZu() && (!!imStreifen() || (!GG.armiert && !GG.sel)) }
  );
  for (const [k, get] of Object.entries({
    // the shelf shown now, by the name it was handed in with – getters on the object itself (Object.assign above would read a getter once and keep that
    // value; found by feat/garten-innen, 9.12.)
    regalId: () => fach().regal,
    fachId: () => fach().id,
    gruppe: () => B.auf[fach().id] || '',
    offen: () => !istZu(),
    // while a shelf is asked for its cards: things for 'draussen', 'drinnen' or 'alle' ('' when nobody asked), and whether it should not start to work now
    ort: () => ORT,
    still: () => STILL,
    arten: () => B.arten,
  }))
    Object.defineProperty(GG.bibliothek, k, { get, configurable: true, enumerable: true });
})();
