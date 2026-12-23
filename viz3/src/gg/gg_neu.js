// ===================== natur-ordnung: „Was ist neu?“ (GGNEU) =====================
// Six pictures at the first start of the garden after a new version: what it is, one sentence, and a click leads there. Closed with a click, „Los geht’s“ or
// Esc it does not come again for this version; it stays at hand in „Werkzeuge“ and in the search. Who has never planned anything here sees the same six things
// as a welcome. For the next version: one more entry in LISTEN below – nothing else. Who has missed a version sees its six first and gets on to the newer
// ones with „Noch mehr Neues“ (or at the next start).
//   GGNEU.zeige()   open it      GGNEU.zu()   close it
// Not in tests (webdriver) unless the address says ?neu. Nothing runs, no picture is loaded before it opens.
import { $, BASE, QS, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { GGSZBILD } from './gg_szenen_bild.js';
export const GGNEU = (() => {
  const karte = (art, id) => (window.GBBILD && window.GBBILD.url && window.GBBILD.url(art, id)) || '',
    regal = (id, gruppe) => GG => GG.bibliothek.zeige(id, gruppe);
  // name, one sentence, a picture that is there anyway (of a card or a corner), where a click leads
  const V23B = [
    {
      name: 'Fertige Gärten',
      satz: 'Ein ganzer Garten mit einem Klick, bei Tag und am Abend',
      bild: () => {
        const g = window.GGFERTIG && window.GGFERTIG.liste.find(q => q.bild);
        return g ? `${BASE}gaerten/${g.id}-abend.jpg` : GGSZBILD.url('abendbank', 'abend');
      },
      hin: regal('gaerten'),
    },
    {
      name: 'Fertige Ecken',
      satz: 'Feuerplatz, Leseecke, Laternenweg: wählen und hinsetzen',
      bild: () => GGSZBILD.url('feuerplatz', 'abend'),
      hin: regal('ecken'),
    },
    {
      name: 'Wege und Beete zeichnen',
      satz: 'Mit gedrückter Maus ziehen, die Bögen kommen von selbst',
      bild: () => GGSZBILD.url('laternenweg', 'tag'),
      hin: regal('wege'), // (all its groups: ways, beds, lawns, water, fences – the shelf and its first group have the same name)
    },
    {
      name: 'Licht am Abend',
      satz: 'Lichterketten, Laternen, Fackeln und Feuer',
      bild: () => GGSZBILD.url('kerzentisch', 'abend'),
      hin: regal('dinge', 'Licht'),
    },
    {
      name: 'Die Seele baumeln lassen',
      satz: 'In die Hängematte legen, im Buch blättern, Musik hören',
      bild: () => GGSZBILD.url('haengematte', 'tag'),
      hin: GG => GG.tue('verweilen'),
    },
    {
      name: 'Bauen mit Budget und Helfern',
      satz: 'Wie viel es kosten darf, und wie viele mitbauen',
      bild: () => BASE + 'gbau/neu/budget.jpg', // (the arbour in its four levels, viz3/extra/natur-ordnung)
      hin: regal('bauten', 'Häuser'),
    },
  ];
  const V23C = [
    {
      name: 'Häuser mit Charakter',
      satz: 'Jurte, Baumhaus, Teehaus, Rundhaus, Schäferwagen, Fass-Sauna',
      bild: () => karte('bau', 'jurte'),
      hin: regal('bauten', 'Häuser'),
    },
    {
      name: 'Am Bach',
      satz: 'Stufenufer, Trittsteine, Bank und Lichter am Wasser',
      bild: () => karte('vorlage', 'bach-abend'),
      hin: regal('ecken', 'Am Bach'),
    },
    {
      name: 'Vom Beet auf den Teller',
      satz: 'Küchengarten anlegen, ernten, am Feuer kochen',
      bild: () => karte('bau', 'beet-frei-gemuese'),
      hin: GG => GG.tue('ernte'),
    },
    {
      name: 'Spiel und Spaß',
      satz: 'Seilbahn, Riesenschaukel, Murmelbahn, Kino im Freien',
      bild: () => karte('bau', 'riesenschaukel'),
      hin: regal('dinge', 'Spiel und Spaß'),
    },
    {
      name: 'Schnee und Sturm',
      satz: 'Bau setzen und anklicken: Der Härtetest zeigt, was hält',
      bild: () => karte('bau', 'blockhaus'),
      hin: regal('bauten', 'Häuser'),
    },
    {
      name: 'Bautagebuch',
      satz: 'Echte Fotos neben den Entwurf legen, Stunden notieren',
      bild: () => karte('bestand', 'holzhaus'),
      hin: GG => GG.tue('tagebuch'),
    },
  ];
  const V24 = [
    {
      name: 'Versorgung',
      satz: 'Strom, Wasser, Wärme: was reicht und was fehlt, Monat für Monat',
      bild: () => karte('bau', 'vs-zentrale'),
      hin: GG => GG.tue('versorgung'),
    },
    {
      name: 'Strom aus der Sonne',
      satz: 'Solarmodule, Powerstation, Steckdosen und Licht im Garten',
      bild: () => karte('bau', 'vs-modul'),
      hin: regal('technik', 'Strom'),
    },
    {
      name: 'Wasser aus dem Brunnen',
      satz: 'Pumpe, Filter, Dusche, Regentank und Tropfschlauch',
      bild: () => karte('bau', 'vs-brunnen'),
      hin: regal('technik', 'Wasser'),
    },
    {
      name: 'Ofen und Brennholz',
      satz: 'Welcher Ofen passt und wie warm es im Januar wird',
      bild: () => karte('bau', 'vs-ofen'),
      hin: regal('technik', 'Wärme'),
    },
    {
      name: 'Ein dunkler Januartag',
      satz: 'Stunde für Stunde zusehen, ob der Strom bis abends reicht',
      bild: () => karte('bau', 'vs-station'),
      hin: () => window.GGVS.auf('tag'),
    },
    {
      name: 'Mähroboter',
      satz: 'In den Rasen klicken, dann zu Fuß zusehen, wie er mäht',
      bild: () => karte('bau', 'vs-maeher'),
      hin: GG => GG.arm('bau', 'vs-maeher'),
    },
  ];
  const V25 = [
    {
      name: 'Der Garten pflegt sich selbst',
      satz: 'Wie viel Arbeit er macht, was sie kleiner macht und was im Urlaub läuft',
      bild: () => karte('bau', 'pf-beetroboter') || karte('bau', 'vs-maeher'),
      hin: GG => GG.tue('pflege'),
    },
    {
      name: 'Werkstatt einrichten',
      satz: 'Jede Maschine schieben und drehen, die Säge kürzen, neu bauen',
      bild: () => karte('bestand', 'werkstatt'),
      hin: GG => GG.waehle('bestand', 'werkstatt'),
    },
    {
      name: 'Ein Brett aus der Fräse',
      satz: 'Rohling einlegen und zusehen: Fläche, Saftrille, Schweizer Kante',
      bild: () => karte('bau', 'fert-fraese'),
      hin: GG => GG.tue('fertigung'),
    },
    {
      name: 'Zwanzig Holzmaschinen',
      satz: 'Mit dem Platz zum Arbeiten, mit Strom und Absaugung',
      bild: () => karte('bau', 'ws-bandsaege'),
      hin: regal('technik', 'Werkstatt'),
    },
    {
      name: 'Dieses Wochenende',
      satz: 'Wetter, Helfer, Einkauf: was ihr in zwei Tagen schafft',
      bild: () => karte('bau', 'hochbeet'),
      hin: GG => GG.tue('wochenende'),
    },
    {
      name: 'Rundgang',
      satz: 'Ein ganzer Tag im eigenen Garten, in einer Minute',
      bild: () => GGSZBILD.url('feuerplatz', 'abend'),
      hin: GG => GG.tue('rundgang'),
    },
  ];
  const V25B = [
    {
      name: 'Gewächshaus von selbst',
      satz: 'Hinstellen und „Von selbst“ wählen: Dachfenster, Schattentuch, Tropfrohr',
      bild: () => karte('bau', 'gewaechshaus'),
      hin: GG => GG.arm('bau', 'gewaechshaus'),
    },
    {
      name: 'Hühner im Garten',
      satz: 'Körner streuen, Eier holen; abends geht die Klappe von selbst zu',
      bild: () => karte('bau', 'pf-huehner'),
      hin: GG => GG.arm('bau', 'pf-huehner'),
    },
    {
      name: 'Dem Holz folgen',
      satz: 'Auf Augenhöhe durch die eingerichtete Halle, vom Stamm zum Brett',
      bild: () => karte('bau', 'ws-blockbandsaege'),
      hin: GG => GG.tue('fertigung'),
    },
    {
      name: 'Maschinen einschalten',
      satz: 'Zu Fuß davorstellen und E drücken: Das Blatt läuft an',
      bild: () => karte('bau', 'ws-tischkreissaege'),
      hin: regal('technik', 'Werkstatt'),
    },
    {
      name: 'Entwurf verschicken',
      satz: 'Ein Link genügt, und andere gehen in eurem Garten herum',
      bild: () => GGSZBILD.url('kerzentisch', 'tag'),
      hin: GG => GG.zeigeFenster('entwplus'),
    },
    {
      name: 'Gäste mit Gesichtern',
      satz: 'Sie lachen, singen und dösen, und das Gruppenfoto wartet auf alle',
      bild: () => GGSZBILD.url('feuerplatz', 'abend'),
      hin: GG => GG.tue('gaeste'),
    },
  ];
  const LISTEN = [
      { v: 'V23b', L: V23B },
      { v: 'V23c', L: V23C },
      { v: 'V24', L: V24 },
      { v: 'V25', L: V25 },
      { v: 'V25b', L: V25B },
    ],
    NEUESTE = LISTEN.length - 1;
  let nr = NEUESTE; // the list shown
  const KEY = 'pav-gg-neu-v1',
    ok = v => v === null || (!!v && v.v === 1 && typeof v.n === 'string' && v.n.length <= 12);
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, { owner: 'Garten gestalten: „Was ist neu?“ gesehen', kind: 'json', def: null, check: ok });
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const lies = k => {
    try {
      return SAVE.get(k);
    } catch (e) {
      return null;
    }
  };
  const gesehen = () => (lies(KEY) || {}).n || '',
    // the first list this browser has not shown yet, else the newest
    dran = () => Math.min(NEUESTE, LISTEN.findIndex(l => l.v === gesehen()) + 1);
  let el = null,
    offen = false;
  function zu() {
    if (!offen) return false;
    offen = false;
    el.hidden = true;
    el.innerHTML = '';
    return true;
  }
  function zeige() {
    if (!el) {
      el = document.createElement('div');
      el.id = 'ggneu';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-labelledby', 'ggneu-t');
      (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
      // what happens here stays here
      for (const k of ['pointerdown', 'pointerup', 'mousedown', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
        el.addEventListener(k, e => e.stopPropagation(), { passive: true });
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-neu]');
        if (!b && e.target !== el) return;
        if (b && b.dataset.neu === 'w') return male(nr + 1);
        zu();
        const n = b && LISTEN[nr].L[+b.dataset.neu],
          GG = window.GG;
        if (!n || !GG || !GG.on) return;
        try {
          n.hin(GG);
        } catch (er) {
          console.error('GGNEU', er);
        }
      });
    }
    return male(dran());
  }
  function male(k) {
    nr = k;
    const da = !!(lies('pav-gbau-v1') || lies('pav-gplan-v1')),
      NEU = LISTEN[nr].L;
    el.innerHTML =
      `<div class="gg-neu-k"><header><h3 id="ggneu-t">${da ? 'Was ist neu?' : 'Willkommen im Garten'}</h3><span class="gg-leise">${da ? 'Ein Klick führt hin.' : 'So kannst du anfangen – ein Klick führt hin.'}</span></header><div class="gg-neu-g">` +
      NEU.map((n, i) => {
        let u = '';
        try {
          u = n.bild() || '';
        } catch (e) {}
        return `<button type="button" class="gg-neu-e" data-neu="${i}">${u ? `<img src="${esc(u)}" alt="">` : ''}<b>${esc(n.name)}</b><small>${esc(n.satz)}</small></button>`;
      }).join('') +
      `</div><footer><span class="gg-leise">Später unter „Werkzeuge“. Taste G zeigt nur den Garten.</span>${nr < NEUESTE ? '<button type="button" class="gg-btn" data-neu="w">Noch mehr Neues</button>' : ''}<button type="button" class="gg-btn pri" data-neu="x">Los geht’s</button></footer></div>`;
    el.hidden = false;
    offen = true;
    try {
      SAVE.set(KEY, { v: 1, n: LISTEN[nr].v });
    } catch (e) {}
    const b = el.querySelector('[data-neu="x"]');
    if (b) b.focus({ preventScroll: true });
    return true;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.taste('escape', () => zu(), { wenn: () => offen, fenster: 'ggneu' });
    const alles = () => gesehen() === LISTEN[NEUESTE].v;
    const los = () => {
      if (alles() || (navigator.webdriver && !QS.has('neu'))) return;
      if (window.GGTEILEN && window.GGTEILEN.gast) return; // v25-praxis: who follows a link sees the garden he was sent, not a window before it
      // when the opening flight is over and the pictures of the library are known
      let n = 0;
      const t = setInterval(() => {
        if (!GG.on || ++n > 60) return clearInterval(t);
        // (v25-menue: nor while one comes in by the gate – it would open unseen, and the key that ends the walk would close it for good)
        const D = document.body.dataset;
        if (D.ggFlug || D.ankommen || !(window.GBBILD && window.GBBILD.url('bau', 'laube'))) return;
        clearInterval(t);
        if (!alles()) zeige();
      }, 400);
    };
    KERN.on('gg:modus', d => (d && d.on ? los() : zu()));
    if (GG.on) los();
  });
  return {
    zeige,
    zu,
    // … of the list shown last
    get VERSION() {
      return LISTEN[nr].v;
    },
    get NEU() {
      return LISTEN[nr].L;
    },
    get offen() {
      return offen;
    },
  };
})();
window.GGNEU = GGNEU;
