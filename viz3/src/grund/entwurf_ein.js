// ===================== whole gardens for this plot, on the shelf „Gärten“ and in a window of their own (ENTEIN) =====================
// Made for the general planner; since V56 (28.12.2026) in Falko's own garden as well: GGIDEEN.ort() is the plot as the engine reads it, GGIDEEN.heim() brings a garden of it home.
// Falko, 28.12.2026, 15:52: „Ich hätte gerne eine Vorlagenbibliothek … und es sollten keine doppelt erstellt werden.“ These cards are that library, the same on both pages: every
// theme once (entwurf/entwurf_vorlagen.js), drawn for this very plot by the design engine (viz3/src/entwurf/), beside the page, in a worker (gbau/gb_entwurf.js; without one: here,
// in pieces). In Falko's garden a card has two photos, by day and in the evening, and its price is known before (GGORT.ETWA): nothing is drawn there before somebody clicks or
// makes a wish. On any other plot the plan is the picture. A click lays the garden into a draft as any other card does. The window „Vorschläge für dein Grundstück“ asks what the
// garden is to be, takes signs on the plan, says why everything lies where it lies; what was said there lies with the garden and goes into the cards.
//   ENTEIN.oeffne(zeig)     the window over the 3D garden; zeig: with this garden open (the id of its idea, or its design) → { zu(), S }
//   ENTEIN.karten() .kopf() .klick(target)      the shelf (gg/gg_ideen.js)       ENTEIN.vor()  true: all cards are drawn; else that begins (vor(true): for the shelf, if it is open)
//   ENTEIN.zeige(id)        its garden is laid, as a click on the card does (one that is not drawn yet: as soon as it is) → promise
//   ENTEIN.karte(id)        what is known of it (tests)      ENTEIN.worte(titel)   { name, satz, warum: [{ was, m2, satz }] } of the garden that lies in this draft, null for one's own
//   ENTEIN.stand            { plaetze: the ids of all places, karten: … of those that are drawn, preise: € or 0, fertig, laeuft, wird, gezeigt, ms, fehler } (tests)
// Every garden has its place on the shelf from the first moment, in the order of what suits the plot: nothing moves under the hand that points at one.
import { ENTFENSTER } from '../entwurf/entwurf_fenster.js';
import { ENTGUETE } from '../entwurf/entwurf_guete.js';
import { ENTVORLAGEN } from '../entwurf/entwurf_vorlagen.js';
import { ENTWORTE } from '../entwurf/entwurf_worte.js';
import { GERAET } from '../boot/geraet.js';
import { BASE } from '../core/head.js';
import { LADETAKT } from '../boot/laden_takt.js';
import { LADEVORRAT } from '../boot/laden_vorrat.js'; // natur-start
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { FORTSCHRITT, HAEPPCHEN } from '../core/haeppchen.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBENTWURF } from '../gbau/gb_entwurf.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBIDEEN } from '../gbau/gb_ideen.js';
import { GGIDEEN } from '../gg/gg_ideen.js';
import { GGORT } from '../gg/gg_ort.js';
import { GPLAN } from '../gplan/gplan.js';
import { ENTWMOTOR } from './entwuerfe/entw_motor.js';
import { STANDORT } from './klima/standort.js';
import { TEMPO } from './tempo/an.js';
export const ENTEIN = (() => {
  // (V56: Falko's own garden has the engine on its shelf, too; it comes without a packet and says where it lies)
  if (!window.GRUNDSTUECK) STANDORT.hier({ ort: { ...GGORT.RATSCHER, bundesland: GGORT.RATSCHER.land } });
  // what was answered and shown on the plan: lies with the garden (grund/ablage/raum.js)
  const WUNSCH = SAVE.key('pav-entwurf-wunsch-v1', {
      owner: 'planer',
      kind: 'json',
      def: null,
      check: w => !!w && w.v === 1 && !!w.antworten && !!w.info,
    }),
    // the words of the garden that was laid, by its draft: the garden on paper says them, also tomorrow (gg/gg_papier.js)
    WORTE = SAVE.key('pav-entwurf-idee-v1', {
      owner: 'planer',
      kind: 'json',
      def: {},
      check: w => !!w && typeof w === 'object',
    }),
    // what the engine can ask and this page cannot do yet: today's ways stay in the picture, so nobody is asked whether they may go
    OHNE = ['bestand'],
    esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    // (what a garden would cost, to the hundred; of the one that lies in the draft the number of the bar at the top, to the ten: gg/gg_rahmen.js)
    eur = (v, id) => (r => (Math.round(v / r) * r).toLocaleString('de-DE') + '\u00a0€')(id === S.gezeigt ? 10 : 100),
    neu = () => window.GG && GG.neu && GG.neu();
  const S = {
    site: null, // the plot the cards are drawn for …
    key: '', // … with these wishes, this climate and this soil
    karten: new Map(), // id → card (grund/entwuerfe/entw_motor.js), with url: its plan as a picture
    vorab: null, // { site, key, ideen: [{ id, name }] the places on the shelf, url: the plot of today, the picture until the plan is there }
    reihe: null, // the ids of those that stay (the others have no room here, or are weak beside them); null: not all drawn yet
    soll: null, // a click on one that is not drawn yet …
    weg: null, // … and how far it is (GGIDEEN.unterwegs)
    halt: () => 0, // … and the watch of „Rückgängig“ over it is over
    laeuft: false,
    offen: 0, // so many are still to be drawn for the first time …
    F: null, // … how far that is …
    rest: '', // … and how long it takes, in words
    nr: 0,
    ms: 0,
    wird: null, // the one that is being laid
    gezeigt: null, // the one that lies in the draft …
    D: null, // … and its design, when it comes out of the window (with a corner more, say: the card's is another one)
    war: new Map(), // by their names, those that were laid here: { k, D } („Rückgängig“ brings one back)
    std: new Map(), // V65: id → the hours of care the window has reckoned for it on this ground: its card on the shelf says the same from then on (only without a wish, like GGORT.ETWA)
    einzeln: '', // the one that is drawn alone just now
    ueber: '', // the card the pointer is on
    gleich: 0,
    fehler: '',
  };
  const wunsch = () => {
    const w = SAVE.get(WUNSCH);
    if (!w) return { antworten: {}, info: {} };
    const antworten = { ...w.antworten };
    for (const id of OHNE) delete antworten[id];
    return { antworten, info: w.info };
  };
  const gesagt = w => [...Object.values(w.antworten), ...Object.values(w.info)].some(v => (Array.isArray(v) ? v.length : v)); // prettier-ignore
  // Falko's own garden without a wish: what the cards say is known (null: it is drawn first)
  // (V65: with „Bestand darf sich ändern“ they are drawn, too: the plot is another one then)
  const etwa = () => (window.GRUNDSTUECK || gesagt(wunsch()) || GGIDEEN.umzug ? null : GGORT.ETWA),
    // The photo of a template: in his garden it shows that garden (taken by test/natur_vorlagen.py), on any other plot an invented one (tools/planer/bilder.py; naht_bilder.py says where they
    // are). plan: what is drawn for this very plot and these wishes (an address, or the drawing itself) – it lies small in the corner of the photo, and over all of it while the pointer
    // rests on the card. fremd: a card the generator of the old collections draws (gg/gg_ideen.js)
    foto = (id, plan, fremd) => {
      // (V65: the general planner has a photo of each template, also of those that never come up in Falko's garden: the rain garden, the small court, the garden rooms)
      if (!(GGORT.ETWA[id] || window.GRUNDSTUECK) || !GGORT.FOTOS) return '';
      const b = (z, k) => `<img class="gg-fertig-${k}" src="${BASE}gaerten/v-${id}-${z}.jpg" alt="" loading="lazy" decoding="async">`, // prettier-ignore
        abend = window.GGFERTIG && window.GGFERTIG.stand.abend;
      return `<span class="gg-fertig-bild${abend ? ' abend' : ''}"${fremd ? '' : ` data-vorlage="${id}"`}>${b('tag', 't')}${b('abend', 'a')}${!plan ? '' : plan[0] === '<' ? `<span class="entein-plan">${plan}</span>` : `<img class="entein-plan" data-entein-b src="${plan}" alt="" decoding="async">`}</span>`; // prettier-ignore
    };

  // (the houses of today in the colour of the garden: gg/gg_ideen.js)
  const dazu = id => (GGIDEEN.dazu ? GGIDEEN.dazu(id) : 0);

  // ---------------- the cards ----------------
  // (as a picture, not as a drawing in the page: a plan has some thousand leaves)
  function nimm(k) {
    const alt = S.karten.get(k.id),
      q = { ...k, nr: S.nr, url: GERAET.finger ? (alt ? alt.url : '') : adresse(k.bild) };
    S.karten.set(k.id, q);
    if (GERAET.finger) stempel(k.id, q);
    else if (alt) URL.revokeObjectURL(alt.url);
  }
  const adresse = svg => URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  // V69b: on a phone the plan is a stamp in the corner of the photo, and Safari draws all of its leaves again whenever the shelf is drawn: with sixteen of them the process that draws was busy for
  // half a minute and more, the garden stood still behind, and once Safari gave it up (Apple's simulator, 1.1.2027). There every plan becomes a small photo, once, one after the other; until
  // it is there the card shows the one before, or none
  const STEMPEL = { b: 480, h: 360, uhr: 0 };
  let druck = Promise.resolve();
  function stempel(id, q) {
    druck = druck.then(async () => {
      if (S.karten.get(id) !== q) return;
      const svg = adresse(q.bild);
      let neue = '';
      try {
        const I = new Image(),
          C = Object.assign(document.createElement('canvas'), { width: STEMPEL.b, height: STEMPEL.h }),
          x = C.getContext('2d', { alpha: false, willReadFrequently: true });
        // (neither decode() nor toBlob(): both wait for a moment in which the page has nothing to do, and while sixteen gardens are being drawn there is none)
        await new Promise((ok, aus) => Object.assign(I, { onload: ok, onerror: aus, src: svg }));
        x.fillStyle = '#eeefe7';
        x.fillRect(0, 0, C.width, C.height);
        x.drawImage(I, 0, 0, C.width, C.height);
        const t = C.toDataURL('image/jpeg', 0.86),
          B = Uint8Array.from(atob(t.slice(t.indexOf(',') + 1)), z => z.charCodeAt(0));
        C.width = C.height = 1; // (gives its memory back)
        if (B.length > 999) neue = URL.createObjectURL(new Blob([B], { type: 'image/jpeg' }));
      } catch (e) {
        console.warn('ENTEIN stempel', e);
      }
      if (neue) URL.revokeObjectURL(svg);
      else neue = svg;
      if (S.karten.get(id) !== q) return URL.revokeObjectURL(neue);
      // (a card that is being written just now may still ask for the one before)
      if (q.url) setTimeout(URL.revokeObjectURL.bind(URL), 9000, q.url);
      q.url = neue;
      // (the card that is there gets it at once, the shelf is written anew when no other follows)
      clearTimeout(STEMPEL.uhr);
      STEMPEL.uhr = setTimeout(neu, 400);
      for (const k of document.querySelectorAll(`#ggbib [data-vorlage="${id}"]`)) {
        let b = k.tagName === 'IMG' ? k : k.querySelector('.entein-plan');
        if (!b) {
          b = Object.assign(new Image(), { className: 'entein-plan', alt: '', decoding: 'async' });
          b.dataset.enteinB = '';
          k.append(b);
        }
        b.src = neue;
      }
    });
  }
  function plaetze() {
    const site = GGIDEEN.ort(),
      w = wunsch(),
      key = JSON.stringify(w);
    if (S.vorab && S.vorab.site === site && S.vorab.key === key) return S.vorab;
    if (S.vorab) URL.revokeObjectURL(S.vorab.url);
    // (natur-start: for the garden as it was at the last visit they lie ready, boot/laden_vorrat.js)
    const { ideen, bild, wo } = LADEVORRAT.hole(
      'vorlagen ' + document.documentElement.lang + JSON.stringify([w, site]),
      () => ENTWMOTOR.vorab(site, w)
    );
    return (S.vorab = { site, key, ideen, wo, url: adresse(bild) });
  }
  // those that do not stay leave the shelf when nobody points at it
  function raeume(nr) {
    if (nr !== S.nr || !S.reihe) return;
    if (document.querySelector('#ggbib .gg-liste:hover')) return void setTimeout(raeume, 500, nr);
    const bleibt = [...S.reihe, S.gezeigt, S.wird];
    leere(bleibt);
    S.vorab.ideen = S.vorab.ideen.filter(q => bleibt.includes(q.id));
    neu();
  }
  function leere(bleibt = []) {
    for (const [id, k] of [...S.karten])
      if (!bleibt.includes(id)) {
        URL.revokeObjectURL(k.url);
        S.karten.delete(id);
      }
  }
  const schluessel = w => JSON.stringify([w, { klima: STANDORT.klima(), boden: STANDORT.boden() }]);
  // where loading counts nobody lists or draws gardens for a shelf that is folded, as it is on a phone until somebody opens it (a megabyte and a half, and twenty seconds of its processor)
  const zu = () => TEMPO.an && !!window.GG && GG.bibliothek.offen === false;
  // are they drawn for the plot and the wishes of now? if not it begins (regal: only the shelf asks)
  function vor(regal) {
    if (regal && zu()) return false;
    // (V65: whatever phase is shown – the plot is always the one of today, gg/gg_ideen.js site0; with the pavilion standing there a click on a card failed)
    if (!GPLAN.ready) return false;
    const site = GGIDEEN.ort(),
      w = wunsch(),
      ort = { klima: STANDORT.klima(), boden: STANDORT.boden() },
      key = schluessel(w);
    if (S.site === site && S.key === key) return !S.laeuft;
    if (S.site !== site) {
      leere();
      S.std.clear();
    }
    S.frage = { ...w, ...ort };
    if (etwa()) {
      Object.assign(S, { site, key, reihe: null, laeuft: false, fehler: '' }).nr++;
      return true;
    }
    if (S.F) S.F.ende(false);
    const n = plaetze().ideen.length;
    Object.assign(S, { site, key, reihe: null, laeuft: true, fehler: '', offen: n });
    // (measured: a third of a second for each on a common plot, twice that on a slope, a good second on 7,000 m²; several workers share them)
    const je = (site.boden ? 0.5 : 0.2) + GBFORM.inhalt(site.boundary) / 8000;
    S.F = FORTSCHRITT.neu('entwuerfe', { zeichnen: (n * je) / GBENTWURF.faeden }, z => {
      S.rest = z.satz; // (the first word comes while S.F is only being made)
      const w = S.laeuft && sagt(),
        p = w && document.querySelector('#ggbib .gg-wort .ee-zwei');
      if (p && p.textContent !== w) p.textContent = w;
    });
    HAEPPCHEN.arbeit(zeichne(site, S.frage, ++S.nr));
    return false;
  }
  // every template once, one after the other; then the weaker ones again, and their cards change once more
  function stand() {
    const von = plaetze().ideen.length;
    return S.offen
      ? `Wird für dein Grundstück gezeichnet: ${von - S.offen} von ${von}${S.rest && ', ' + S.rest}.`
      : 'Die Vorlagen sind da. Die schwächeren werden noch verbessert.';
  }
  async function zeichne(site, q, nr) {
    const t = performance.now(),
      fertig = () => {
        Object.assign(S, { laeuft: false, ms: S.ms || Math.round(performance.now() - t) });
        S.F.ende(false);
      },
      da = z => {
        if (nr !== S.nr) return;
        (z.karten || []).forEach(nimm);
        if (z.karten) {
          S.offen = z.rest;
          S.F.ist('zeichnen', 1 - z.rest / plaetze().ideen.length);
          if (!z.rest) S.F.ende(!z.vorrat); // (how long it takes is learned only where something was drawn)
        }
        // (one that came out of the window in the meantime is another garden: it has its price from the draft)
        for (const [id, eur] of Object.entries(z.preise || {}))
          if (S.karten.has(id) && !S.karten.get(id).preis) S.karten.get(id).preis = eur + dazu(id);
        if (z.reihe) {
          S.reihe = z.reihe;
          fertig();
          raeume(nr);
        }
        neu();
      };
    S.ms = 0;
    try {
      let r = await GBENTWURF.vorschlaege(site, q, da);
      if (r === null && nr === S.nr)
        r = await ENTWMOTOR.lauf(site, { ...q, db: GPLAN.data.db }, da, async () => {
          await new Promise(f => setTimeout(f, 0));
          return nr === S.nr;
        });
    } catch (e) {
      console.warn('ENTEIN', e);
      S.fehler = String((e && e.message) || e);
    }
    if (nr !== S.nr) return;
    fertig();
    neu();
  }
  // how far the clicked one is: whoever lays it, or gives it up, takes it
  const weg = () => {
    const w = S.weg;
    S.weg = null;
    return w || { ende() {} };
  };
  // (v61: „Rückgängig“ between the click and the garden stops it already while it is only being drawn – it took back what was done before, and the garden came all the same;
  // once it is laid gg/gg_ideen.js watches over it the same way)
  const kommt = id => {
    const V = window.GG && window.GG.verlauf,
      T = ENTVORLAGEN.finde(id);
    if (!V || !V.rechnet) return () => 0;
    return V.rechnet((T && T.name) || 'Garten', () => {
      if (S.soll !== id) return;
      S.soll = null;
      weg().ende(false);
      neu();
    });
  };
  // (a template alone: three steps for its first drawing, eight more for the better ones, rarely more: entwurf/entwurf.js schritte)
  const SCHRITTE = 11;
  // one that is clicked before it is drawn goes before all the others: laid as soon as it is there (without a click it is only drawn: the pointer rests on its card)
  async function einzeln(id) {
    if (S.einzeln === S.nr + id) return;
    S.einzeln = S.nr + id;
    const nr = S.nr,
      q = { ...S.frage, nur: id },
      weiter = n => S.soll === id && S.weg.ist('zeichnen', Math.min(0.97, n / SCHRITTE)),
      da = z => {
        if (nr !== S.nr) return;
        if (z.schritt) return weiter(z.schritt);
        (z.karten || []).forEach(nimm);
        for (const [i, eur] of Object.entries(z.preise || {}))
          if (S.karten.has(i) && !S.karten.get(i).preis) S.karten.get(i).preis = eur + dazu(i);
        if (z.reihe && S.einzeln === nr + id) S.einzeln = '';
        // (its best drawing, not the first one)
        if (z.reihe && S.soll === id) {
          S.soll = null;
          const k = S.karten.get(id);
          if (k) lege(k);
          else (weg().ende(false), S.halt(), (S.fehler = 'Für diesen Garten ist hier kein Platz.'));
        }
        neu();
      };
    try {
      let n = 0;
      if ((await GBENTWURF.vorschlaege(S.site, q, da)) === null && nr === S.nr)
        await ENTWMOTOR.lauf(S.site, { ...q, db: GPLAN.data.db }, da, async () => {
          weiter(++n);
          await new Promise(f => setTimeout(f, 0));
          return nr === S.nr;
        });
    } catch (e) {
      console.warn('ENTEIN', e);
      S.fehler = 'Der Garten ist nicht gelungen – bitte noch einmal antippen.';
    }
    if (S.einzeln === nr + id) S.einzeln = '';
    if (nr === S.nr && S.soll === id) (weg().ende(false), S.halt(), (S.soll = null));
    neu();
  }
  if (typeof document !== 'undefined')
    document.addEventListener(
      'pointerover',
      e => {
        const k = e.target && e.target.closest && e.target.closest('.gg-card'),
          b = k && k.querySelector('[data-vorlage]'),
          id = b ? b.dataset.vorlage : '';
        if (id === S.ueber) return;
        S.ueber = id;
        clearTimeout(S.gleich);
        if (id) S.gleich = setTimeout(() => !S.soll && !S.wird && !S.einzeln && vor() && !S.reihe && !gilt(S.karten.get(id)) && einzeln(id), 160); // prettier-ignore
      },
      { passive: true }
    );
  // The shelf is open from the start: the garden first, and as soon as it stands its plans. The plants they need are fetched for them; up to 1 January 2027 the shelf looked a second and a
  // half later whether they were there, and if not, again when something else had brought them. (Falko's own garden without a wish draws nothing: there it stays as it was)
  let begonnen = false;
  async function beginne() {
    if (begonnen) return;
    begonnen = true;
    do await LADETAKT.warte(etwa() ? 1500 : 60);
    while (!window.PAV_LOADED);
    if (!GPLAN.ready && !etwa()) {
      if (!zu()) GBENTWURF.ruf(); // (on a slow machine it took six seconds to start, once the plants were there)
      await Promise.resolve(GPLAN.loadData()).catch(() => 0);
    }
    begonnen = vor(true) || S.laeuft;
  }
  // (what a garden costs and what it asks for: one line, with its room from the start, or the cards below would move once the price is there. Without a photo the plan is all there is to
  // see, so it is larger than a picture)
  function stil() {
    if (document.getElementById('entein-stil')) return;
    const s = document.createElement('style');
    s.id = 'entein-stil';
    s.textContent =
      '.gg-card .gg-bild:has(>img.gg-ideen-skizze[data-entein-b]){aspect-ratio:4/3;max-height:none}' +
      '.gg-card .gg-bild:has(>.gg-ideen-skizze,>.gg-fertig-bild)~small{min-height:calc(1lh + 8px)}' +
      '.gg-card .gg-fertig-bild .entein-plan{position:absolute;inset:auto 4px 4px auto;overflow:hidden;width:35%;height:auto;aspect-ratio:4/3;object-fit:cover;border:1.5px solid #fff;border-radius:5px;box-shadow:0 1px 4px #0006;background:#eeefe7;transition:width .25s,right .25s,bottom .25s,border-width .25s,border-radius .25s}' +
      '.gg-card:hover .entein-plan,.gg-card:focus-visible .entein-plan{width:100%!important;right:0!important;bottom:0!important;border-width:0!important;border-radius:0!important}' +
      '.gg-wort .ee-zwei{display:block;min-height:2lh}' +
      '.entein-plan>svg{display:block;width:100%;height:100%}' +
      '@media (prefers-reduced-motion:reduce){.gg-card .entein-plan{transition:none!important}}';
    document.head.append(s);
  }
  // (drawn for the wishes of now)
  const gilt = k => !!k && k.nr === S.nr;
  // what a card says before its garden is drawn: measured once for all templates – the hours as the window has reckoned them since, if somebody has looked
  const vorher = id => {
    const E = etwa();
    return E && E[id] ? { preis: E[id][0], stunden: S.std.get(id) ?? E[id][1] } : null;
  };
  function karten(regal) {
    stil();
    if (regal && zu()) return [];
    beginne();
    const V = plaetze(),
      E = etwa();
    return V.ideen.map(({ id, name }) => {
      const k = S.karten.get(id),
        T = ENTVORLAGEN.finde(id) || {},
        q = gilt(k) ? k : vorher(id),
        wird = S.wird === id || S.soll === id;
      return {
        id: 'vorlage-' + id,
        name: k ? k.name : name,
        bild:
          foto(id, E || !k ? '' : k.url) ||
          `<img class="gg-ideen-skizze" data-entein-b data-vorlage="${id}" src="${(k && k.url) || V.url}" alt="" decoding="async">`,
        wird: wird ? GGIDEEN.weg.anteil : undefined,
        zeile: wird
          ? GGIDEEN.weg.satz
          : !q
            ? S.reihe
              ? 'kein Platz dafür'
              : 'wird gezeichnet …'
            : `${q.preis ? eur(q.preis, id) + ' · ' : ''}${ENTGUETE.pflege(q.stunden).replace(' ', '\u00a0')}`,
        text: [T.idee && ENTWORTE.T(T.idee), k && k.wunsch, k && k.warum, q && ENTGUETE.pflege(q.stunden, 'satz')].filter(Boolean).join(' '), // prettier-ignore
        gruppe: 'Vorlagen',
        such: `garten vorlage entwurf vorschlag ganz fertig idee plan ${T.kurz || ''} ${T.such || ''}`,
        an: () => !!k && liegt() === k,
        klick: () => zeige(id),
      };
    });
  }
  // laid into a draft behind the picture of the garden there is, which dissolves when all of it stands (as gg/gg_fertig.js does)
  async function lege(k, D = null) {
    const F = S.weg && weg();
    if (S.wird) return (F && F.ende(false), { ok: false });
    S.wird = k.id;
    S.fehler = '';
    const frei = () => S.wird === k.id && ((S.wird = null), neu()); // (also when „Rückgängig“ stops it)
    neu();
    try {
      // (v61: as soon as it is in the draft the shelf's head speaks of it – the head had fallen apart and come together again while the garden rose, and the cards jumped)
      const da = i => {
        const r = GGIDEEN.zeigeKarte(i);
        if (r && r.ok) {
          Object.assign(S, { gezeigt: k.id, D });
          S.war.set(k.name, { k, D });
          if (window.GGFERTIG && window.GGFERTIG.gast) gastgeber(k);
        }
        return r;
      };
      const r = await GGIDEEN.zeigeLangsam(GGIDEEN.heim(k.idee, k.id), da, {
        ms: 1400,
        min: 0.7,
        max: 2.6,
        fertig: () => window.GGHINEIN && window.GGHINEIN.senken(),
        halt: frei,
        weg: F,
      });
      if (r && r.ok) {
        SAVE.set(WORTE, { ...SAVE.get(WORTE), [GBAU.state.entw.cur]: { name: k.name, satz: k.satz, warum: (k.gruende || []).slice(0, 24) } }); // prettier-ignore
        // (walking in, lying down in the hammock, one colour for the houses: gg/gg_fertig.js; once more, now its fire is there to be lit)
        if (window.GGFERTIG && window.GGFERTIG.gast) gastgeber(k);
        // (it is built now: what the draft says at the top, the card says too)
        const q = S.karten.get(k.id);
        if (q) q.preis = window.GG ? window.GG.summe().alles : 0;
      }
      return r || { ok: false };
    } catch (e) {
      console.error('ENTEIN', e);
      S.fehler = 'Der Garten ist nicht gelungen – bitte noch einmal antippen.';
      return { ok: false };
    } finally {
      frei();
    }
  }
  // the template's own piece first, then the terrace: where one stands to look at the garden; its paint from the old collection
  function gastgeber(k) {
    const T = ENTVORLAGEN.finde(k.id) || {},
      I = GGIDEEN.heim(k.idee, k.id),
      alt = T.alt && GBIDEEN.D.gestalt(T.alt.fertig || T.alt.stil),
      zeig = ENTVORLAGEN.blicke(k.id, I.items, !!window.GRUNDSTUECK);
    // (mehr, V65: on any plot but Falko's own nobody has looked where the first piece stands: gg/gg_fertig.js blicke)
    window.GGFERTIG.gast({ id: 'v:' + k.id, name: k.name, idee: k.satz, hier: '', haus: alt && alt.haus, zeig: [zeig[0], zeig[1] || zeig[0]], mehr: window.GRUNDSTUECK ? zeig.slice(2) : null, sicht: T.sicht }, I); // prettier-ignore
  }
  // v61: „Rückgängig“ brought the garden before back, „Wiederholen“ this one, or another draft was chosen (gg/gg_ideen.js)
  KERN.on('ggideen:hier', ({ name }) => {
    if (S.wird) return;
    const w = S.war.get(name);
    Object.assign(S, { gezeigt: w ? w.k.id : null, D: w ? w.D : null });
    if (w && window.GGFERTIG && window.GGFERTIG.gast) gastgeber(w.k);
    neu();
  });
  async function zeige(id) {
    // (V65: clicked while the plants are still on their way: it waits for them)
    if (!GPLAN.ready) await Promise.resolve(GPLAN.loadData()).catch(() => 0);
    if (S.wird) return { ok: false };
    vor();
    const k = S.karten.get(id);
    if (gilt(k)) return ((S.soll = null), lege(k));
    if (S.reihe || S.soll === id) return { ok: false };
    weg().ende(false);
    S.weg = GGIDEEN.unterwegs(1);
    S.soll = id;
    S.fehler = '';
    S.halt = kommt(id);
    neu();
    HAEPPCHEN.arbeit(einzeln(id));
    return { ok: false, spaeter: true };
  }

  // ---------------- the head of the shelf ----------------
  const liegt = () => {
    const k = S.gezeigt && S.karten.get(S.gezeigt);
    return k && GGIDEEN.regal.gezeigt === k.name ? k : null;
  };
  // what there is to say about the cards: the shelf's line right above them. It counts while they are being drawn, so it has its room from the start, as the price has
  const sagt = () =>
    S.fehler || liegt() ? '' : S.laeuft ? stand() : etwa() || !GGORT.FOTOS ? '' : 'Die Fotos sind Beispiele, die Zeichnung zeigt dein Grundstück.', // prettier-ignore
    wort = () => (sagt() ? `<span class="ee-zwei">${sagt()}</span>` : '');
  const knopf = (was, haupt) => `<button type="button" class="gg-btn${haupt ? ' pri' : ''} sm" data-entein="${was}"${was === 'alle' ? ' title="Was der Garten können soll, was auf dem Grundstück zu beachten ist: Dann passen die Vorlagen noch besser"' : ''}>${was === 'eins' ? 'Warum so?' : gesagt(wunsch()) ? 'Wünsche ändern' : 'Wünsche angeben'}</button>`; // prettier-ignore
  // V65: only the garden is to be new, what lies before the house stays as it is (the first question of the window, entwurf/entwurf_fragen.js). Here it is one click, whenever one likes: a
  // garden that lies there is drawn again for it, „Rückgängig“ brings back the one before
  const nurGarten = () => wunsch().antworten.wo === 'garten';
  function teil() {
    // (there from the first moment the cards are: it had come with the plants, and all gardens moved down a row under one's hand, 30.12.2026, 23:25)
    if (zu() || !plaetze().wo) return '';
    const an = nurGarten();
    return `<button type="button" class="gg-chip sm${an ? ' on' : ''}" data-entein="teil" aria-pressed="${an}" title="${an ? 'Noch einmal klicken: Dann wird das ganze Grundstück neu.' : 'Angeklickt bleibt vor dem Haus alles, wie es heute ist. Neu wird nur der Garten.'}">Nur der Garten</button>`; // prettier-ignore
  }
  function teileUm() {
    const w = wunsch(),
      antworten = { ...w.antworten },
      k = liegt();
    if (nurGarten()) delete antworten.wo;
    else antworten.wo = 'garten';
    SAVE.set(WUNSCH, { v: 1, antworten, info: w.info });
    neu();
    if (k) zeige(k.id);
  }
  // (nur, v61: its name and its sentence without the buttons – the shelf puts those where they belong: gg/gg_ideen.js kopf)
  function kopf(nur) {
    const k = liegt(),
      [satz, knoepfe] = S.fehler
        ? [esc(S.fehler), knopf('alle')]
        : k
          ? [`<b>${esc(k.name)}</b> ${esc(k.satz)}`, nur ? '' : knopf('eins', true) + knopf('alle')]
          : ['', knopf('alle', true)];
    return `<div class="gg-fertig gg-entein">${satz ? `<p class="gg-fertig-hier" role="status">${satz}</p>` : ''}${knoepfe ? `<div class="gg-row">${knoepfe}</div>` : ''}</div>`;
  }
  function klick(t) {
    const b = t.closest('[data-entein]');
    if (!b) return false;
    if (b.dataset.entein === 'teil') teileUm();
    else oeffne(b.dataset.entein === 'eins' ? S.D || S.gezeigt : undefined);
    return true;
  }

  // ---------------- the window ----------------
  function oeffne(zeig) {
    const site = GGIDEEN.ort(),
      bild = document.getElementById('p-3d'),
      F = ENTFENSTER.oeffne({
        site,
        zeig,
        ...wunsch(),
        ...ENTWMOTOR.haken(site, GPLAN.data && GPLAN.data.db),
        ohne: OHNE,
        merke: w => SAVE.set(WUNSCH, { v: 1, ...w }),
        // what the shelf knows of a garden's price, for the wishes it was drawn for; and what the window reckons goes back to the shelf
        preis(id) {
          const k = S.karten.get(id),
            q = S.key === schluessel(wunsch()) && gilt(k) && k.preis ? k : vorher(id);
          return q && q.preis ? eur(q.preis, id) : '';
        },
        gezeichnet: L => etwa() && L.forEach(D => S.std.set(D.K.id, D.guete.zahlen.stundenWoche)),
        // (the window covers everything: the 3D picture rests behind it, the gardens are there five to ten times sooner)
        offen: an => bild && (bild.hidden = an),
        zu: neu,
        legen(D) {
          const k = ENTWMOTOR.karte(D, site);
          F.zu();
          nimm(k);
          if (S.reihe && !S.reihe.includes(k.id)) S.reihe.push(k.id);
          if (!plaetze().ideen.some(q => q.id === k.id)) S.vorab.ideen.push({ id: k.id, name: k.name });
          lege(k, D);
        },
      });
    return F;
  }
  // the words of the garden in this draft, as long as it still has its name (for the garden on paper: gg/gg_papier.js)
  function worte(titel) {
    const w = (SAVE.get(WORTE) || {})[GBAU.state.entw.cur];
    return w && w.name === titel ? w : null;
  }
  return {
    oeffne,
    worte,
    karten,
    kopf,
    knopf,
    teil,
    // a template lies in the draft that is shown, and nothing went wrong
    get da() {
      return !S.fehler && !!liegt();
    },
    get wird() {
      return !!S.wird;
    },
    wort,
    klick,
    vor,
    zeige,
    foto,
    karte: id => S.karten.get(id) || null, // (tests)
    get stand() {
      const { nr, laeuft, wird, gezeigt, ms, fehler } = S,
        plaetze = S.vorab ? S.vorab.ideen.map(q => q.id) : [],
        karten = plaetze.filter(id => S.karten.has(id));
      return {
        plaetze,
        karten,
        preise: karten.map(id => S.karten.get(id).preis || 0),
        nr, // how often they were drawn: for another plot, or other wishes
        fertig: !!S.reihe || !!etwa(),
        laeuft,
        wird,
        gezeigt,
        ms,
        fehler,
      };
    },
  };
})();
window.ENTEIN = ENTEIN;
