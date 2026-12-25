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
      satz: 'Eine Halle auswählen und einem Brett darin beim Entstehen zusehen',
      bild: () => karte('bau', 'fert-fraese'),
      hin: GG => (window.GGWB ? window.GGWB.oeffne() : GG.tue('fertigung')),
    },
  ];
  // V45 (Falko, 25.12.2026, 13:06: „Und natürlich wollen wir auch hier wieder zuschauen können, wie das Ganze aufgebaut wird … Und nichts soll einfach erscheinen oder plötzlich spawnen“):
  // the pictures are those of the area (viz3/extra/natur-werk/dist/werk/) and of the window „Vorschläge“ (viz3/extra/natur-vor/dist/vor/)
  const vor = id => () => BASE + 'vor/' + id + '.jpg',
    werk = id => () => BASE + 'werk/' + id + '.jpg',
    halle = (id, schritt) => () => window.GGWB.zeige(id, 'heute').then(() => schritt && window.GGWB.schritt(schritt)),
    film = (id, etappe) => () => halle(id, 'bauen')().then(() => window.GGWB.bauFilm(etappe));
  const V45 = [
    {
      name: 'Die Werkstatt',
      satz: 'Ein eigener Bereich, oben in der Leiste: auswählen, einrichten, aufbauen, arbeiten',
      bild: werk('lang'),
      hin: () => window.GGWB.oeffne(),
    },
    {
      name: 'Beim Aufbau zusehen',
      satz: 'Vier Leute bauen die Halle, vom ersten Pflock bis zum letzten Regal',
      bild: werk('scheune'),
      hin: film('scheune', 0),
    },
    {
      name: 'Die Garage zieht um',
      satz: 'Leer räumen, Blech für Blech abbauen, nach hinten tragen, wieder aufstellen',
      bild: werk('umzug'),
      hin: film('umzug', 3),
    },
    {
      name: 'Der Hallenplan',
      satz: 'Wo was steht, wie das Holz läuft, was an den Wänden hängt',
      bild: werk('giebel'),
      hin: halle('lang', 'plan'),
    },
    {
      name: 'Vom Block zum Brett',
      satz: 'Der Film spielt in eurer Halle, an den Maschinen, die dort stehen',
      bild: werk('ell'),
      hin: halle('lang', 'arbeiten'),
    },
    {
      name: 'Vorschläge im Garten sehen',
      satz: 'Anklicken, und er steht da. Behalten nur, was euch gefällt',
      bild: vor('alles'),
      hin: () => window.GGVOR.oeffne(),
    },
  ];
  // two lists since V26 (before, six cards for every version piled up): what the garden can do, for who opens it for the first time, and what the
  // newest version brought, for who has planned here before – from there one gets to the other. The next version replaces V45 and its name.
  const LISTEN = [
      { v: 'V45', L: KANN },
      { v: 'V45', L: V45 },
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
