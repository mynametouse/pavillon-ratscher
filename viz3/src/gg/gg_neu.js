// ===================== natur-ordnung: „Was ist neu?“ (GGNEU) =====================
// Six pictures at the first start of the garden after a new version: what it is, one sentence, and a click leads there. Closed with a click, „Los geht’s“ or
// Esc it does not come again for this version; it stays at hand in „Werkzeuge“ and in the search. Who has never planned anything here sees instead, as a
// welcome, six things the garden can do; both lists lead to each other. For the next version: new cards in the second list and its name – nothing else.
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
  const KANN = [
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
      name: 'Strom, Wasser, Wärme',
      satz: 'Was reicht, was fehlt und was es kostet, Monat für Monat',
      bild: () => karte('bau', 'vs-modul'),
      hin: GG => GG.tue('versorgung'),
    },
    {
      name: 'Werkstatt und Fräse',
      satz: 'Jede Maschine verschieben und einem Brett beim Entstehen zusehen',
      bild: () => karte('bau', 'fert-fraese'),
      hin: GG => GG.tue('fertigung'),
    },
  ];
  // V27a (Falko, 23.12.2026: „bestehende Bäume, wenn ich sie sehe, umsetzen … auch die Gebäude auf den Nachbargrundstücken … Bäume aller Couleur möchte ich
  // setzen können, um erstmal den heutigen Stand hinzubekommen“)
  const V27 = [
    // v27-zusammen (Falko, 23.12.2026, 19:35: „Wie kann ich denn die Grenzen verschieben? Das habe ich noch nicht rausgefunden“): the answer first. The photo with
    // the trees to pull is one click further, the first card of the shelf „Heute“
    {
      name: 'Grenze verschieben',
      satz: 'Jede Ecke auf dem Luftbild ziehen, Länge und Fläche stehen dabei',
      // (drawn on the photo as the plan has it now, no picture of its own)
      bild: () => (window.GGLUFT && window.GGLUFT.linienBild('grenze')) || BASE + 'luftbild/garten.jpg',
      hin: () => window.GGLUFT.oeffne('grenze'),
    },
    {
      name: 'Bäume, die schon dastehen',
      satz: 'Art wählen und hinklicken, jede Krone lässt sich ziehen',
      bild: () => BASE + 'natur/neu_baeume.jpg',
      hin: GG => GG.bibliothek.zeige('bestand', 'Bäume von heute', 'bestandsbaum'),
    },
    {
      name: 'Auch bei den Nachbarn',
      satz: 'Werkstatt, Schuppen, Haus: anklicken und zurechtrücken',
      bild: () => BASE + 'natur/neu_nachbarn.jpg',
      hin: regal('bestand', 'Nachbarn'),
    },
    // v27-fenster, V27b (Falko, 23.12.2026: „aus Waldgartenperspektive … wie die Pflanzen untereinander interagieren … Also ich möchte mich auch von dem
    // Garten ernähren können“)
    {
      name: 'Waldgarten: wer wem hilft',
      satz: 'Linien im Bild von Pflanze zu Pflanze, und was noch fehlt',
      bild: () => karte('gilde', 'apfel-gilde'),
      hin: GG => GG.tue('miteinander'),
    },
    {
      name: 'Vom Garten essen',
      satz: 'Zwölf Teller zeigen, was in welchem Monat darauf liegt',
      bild: () => karte('pflanze', 'apfel-topaz'),
      hin: GG => GG.tue('essen'),
    },
    {
      name: 'Pflanzinseln',
      satz: 'Obstbaum, Beeren und Kräuter, die zusammengehören, mit einem Klick',
      bild: () => GGSZBILD.url('insel-apfel', 'tag') || karte('gilde', 'zwetschen-gilde'),
      hin: regal('ecken', 'Pflanzinseln'),
    },
  ];
  // two lists since V26 (before, six cards for every version piled up): what the garden can do, for who opens it for the first time, and what the
  // newest version brought, for who has planned here before – from there one gets to the other. The next version replaces V27 and its name.
  const LISTEN = [
      { v: 'V27b', L: KANN },
      { v: 'V27b', L: V27 },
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
    // someone has planned here before
    kennt = () => !!(lies('pav-gbau-v1') || lies('pav-gplan-v1') || gesehen()),
    dran = () => (kennt() ? NEUESTE : 0);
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
        if (b && b.dataset.neu === 'w') return male(NEUESTE - nr);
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
    const neu = nr === NEUESTE,
      da = kennt(),
      NEU = LISTEN[nr].L;
    el.innerHTML =
      `<div class="gg-neu-k"><header><h3 id="ggneu-t">${neu ? 'Was ist neu?' : da ? 'Was der Garten kann' : 'Willkommen im Garten'}</h3><span class="gg-leise">${neu || da ? 'Ein Klick führt hin.' : 'So kannst du anfangen – ein Klick führt hin.'}</span></header><div class="gg-neu-g">` +
      NEU.map((n, i) => {
        let u = '';
        try {
          u = n.bild() || '';
        } catch (e) {}
        return `<button type="button" class="gg-neu-e" data-neu="${i}">${!u ? '' : u.startsWith('<svg') ? u : `<img src="${esc(u)}" alt="">`}<b>${esc(n.name)}</b><small>${esc(n.satz)}</small></button>`;
      }).join('') +
      `</div><footer><span class="gg-leise">Später unter „Werkzeuge“. Taste G zeigt nur den Garten.</span>${da ? `<button type="button" class="gg-btn" data-neu="w">${neu ? 'Was der Garten noch kann' : 'Was ist neu?'}</button>` : ''}<button type="button" class="gg-btn pri" data-neu="x">Los geht’s</button></footer></div>`;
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
