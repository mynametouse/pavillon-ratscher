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
import { GGFINGER } from './gg_finger.js';
export const GGNEU = (() => {
  const karte = (art, id) => (window.GBBILD && window.GBBILD.url && window.GBBILD.url(art, id)) || '',
    regal = (id, gruppe) => GG => GG.bibliothek.zeige(id, gruppe);
  // name, one sentence, a picture that is there anyway (of a card or a corner), where a click leads
  const KANN = [
    {
      name: 'Vorlagen',
      satz: 'Ein ganzer Garten auf einmal, bei Tag und am Abend',
      bild: () => BASE + 'gaerten/v-abendgarten-abend.jpg',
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
      satz: 'Einfach ziehen, die Bögen kommen von selbst',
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
  // V47 (Falko, 26.12.2026, 0:30: „Denk einmal mit mir tiefer darüber nach wie wir noch effizienter Bretter produzieren können“; 3:39: „Ein ausführlicher Intro Film je Bereich gerne auch mit
  // diversen Details wäre super“): the pictures of the cards lie in viz3/extra/natur-einf/dist/film/, the films themselves beside the program on the site
  const idee = id => () => BASE + 'film/idee_' + id + '.jpg';
  // V50 (Falko, 26.12.2026, 20:55: „Anstatt jetzt für über 7.000 € diese Fräse zu kaufen … gibt es doch auch solche … manuellen Fräsvorrichtungen“; 21:03: „… achte genaustens auf Details“):
  // the table on which one leads the routers by hand has its own page in the area „Werkstatt“ since V52
  // V54 (Falko, 28.12.2026, 9:13: „… dass ich den allgemeinen Gartenplaner auch vom Privatgartenplaner starten möchte“; 9:18: „wenn die Bibliothek erweitert wird zum Beispiel, soll die
  // allen zur Verfügung stehen“)
  // V55 (Falko, 28.12.2026, 9:18: „… neue Baumsorten … vielleicht höherwertige Grafiken … Die sollen auch im Privatgartenprojekt zur Verfügung stehen“)
  // V56 (Falko, 28.12.2026, 0:51: „… individuelle Vorschläge fürs gesamte Grundstück …“; 9:45: „der Privatgarten … ist sozusagen einer von vielen allgemeinen Gärten“)
  // V57 (Falko, 28.12.2026, 15:52: „Ich hätte gerne eine Vorlagenbibliothek“): four more themes in it, for this garden the one with the gravel
  // V59 (Falko, 29.12.2026, 23:34: „Werde besser! Baue alles besser“): what the general planner had learnt meanwhile, and the garden on paper with its timetable
  // V60 (Falko, 30.12.2026, 0:54: „… einer vollständigen Version die fürs Handy geeignet ist z.b. für iPhone 12mini“)
  // V61 (Falko, 29.12.2026, 23:34: „Werde besser! Baue alles besser“): from one garden of the shelf to the next, and back
  // V62 (the same message): in the garden the network is thin
  // V63 (Falko, 30.12.2026, 10:30: „Läuft es am Handy gut? … Ggf. eigene Handy Version bauen soweit wie nötig“): the same garden in much less memory
  // V64 (Falko, 30.12.2026, 12:41: „Arbeite weiter zur allgemeinen Verbesserung des Tools“): what grows is there as a plant on every device, and one walks in as on the card's picture
  // V66 (Falko, 30.12.2026, 21:53: „Manchmal geht es auch wirklich nur um den Garten auf einem Grundstück“)
  // V65 (Falko, 30.12.2026, 18:27: „Ich finde dieses Anfassen auf dem First-Person-View etwas schwierig zu steuern … Also umstellen und alles Mögliche“; 20:10: „Anfassen praktisch machen“)
  // V78 (Falko, 1.1.2027, 19:20: „am Laptop hat man ja meistens keine Maus, sondern man benutzt … einfach nur das Trackpad“)
  // V80 (Falko, 1.1.2027, 20:56: „… aus bildern erstellte objekte interaktionsfähig … beim aufbau zuzuschauen … um zu sehen wie es stück um stück sinnvoll entsteht und warum“; his own test at
  // 18:17: at the beginning explanations with a picture or a film were missing)
  const zeig = id => () => window.GGZEIG && window.GGZEIG.auf(id);
  const NEUES = [
    {
      name: 'So geht’s, in kurzen Clips',
      satz: 'Jede Funktion in ein paar Sekunden, dann gleich selbst ausprobieren. Später immer unter „?“',
      bild: idee('zeigen'),
      hin: zeig('umsehen'),
    },
    {
      name: 'Aus einem Bild in deinen Garten',
      satz: 'Bild suchen oder einfügen, das Ding antippen, genau nachbauen lassen',
      bild: idee('bild'),
      hin: () => window.IDEEN && window.IDEEN.zeige(true),
    },
    {
      name: 'Beim Aufbau zusehen',
      satz: 'Auch ein Ding aus einem Bild entsteht Stück für Stück, und jeder Schritt sagt, warum er jetzt kommt',
      bild: idee('aufbau'),
      hin: zeig('bauen'),
    },
    {
      name: 'Tür auf und hinein',
      satz: GGFINGER.an()
        ? 'Nachgebaute Häuser kann man betreten, auf Bänken kann man sitzen: davor stehen und tippen'
        : 'Nachgebaute Häuser kann man betreten, auf Bänken kann man sitzen: davor stehen, Taste E',
      bild: idee('hinein'),
      hin: zeig('gehen'),
    },
    {
      name: GGFINGER.an() ? 'Ziehen dreht, Tippen wählt' : 'Ziehen dreht, ein Klick wählt',
      satz: GGFINGER.an()
        ? 'Verschoben wird nur, was vorher angetippt ist'
        : 'Verschoben wird nur, was vorher angeklickt ist. Der Mauspfeil bleibt frei, auch zu Fuß',
      bild: idee('steuern'),
      hin: zeig('umstellen'),
    },
    {
      name: 'Anderen Garten planen',
      satz: 'Jedes Grundstück in Deutschland, auch ein einzelner Schrebergarten. Die Grenze lässt sich später ändern',
      bild: () => BASE + 'modus/planer.jpg',
      hin: () => location.assign(window.MODUS.PLANER.href),
    },
  ];
  // two lists since V26 (before, six cards for every version piled up): what the garden can do, for who opens it for the first time, and what the
  // newest version brought, for who has planned here before – from there one gets to the other. The next version replaces its cards and VERSION, the lines below stay
  // as they are: the general planner (viz3/planer/naht.py) finds its place by them.
  const VERSION = 'V80',
    LISTEN = [
      { v: VERSION, L: KANN },
      { v: VERSION, L: NEUES },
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
      `<div class="gg-neu-k"><header><h3 id="ggneu-t">${neu ? 'Was ist neu?' : da ? 'Was der Garten kann' : 'Willkommen im Garten'}</h3><span class="gg-leise">${neu || da ? 'Jedes Bild führt hin.' : 'So kannst du anfangen, jedes Bild führt hin.'}</span></header><div class="gg-neu-g">` +
      NEU.map((n, i) => {
        let u = '';
        try {
          u = n.bild() || '';
        } catch (e) {}
        return `<button type="button" class="gg-neu-e" data-neu="${i}">${!u ? '' : u.startsWith('<svg') ? u : `<img src="${esc(u)}" alt="">`}<b>${esc(n.name)}</b><small>${esc(n.satz)}</small></button>`;
      }).join('') +
      `</div><footer><span class="gg-leise">${GGFINGER.an() ? 'Später unter „Werkzeuge“. Das Auge unten zeigt nur den Garten.' : 'Später unter „Werkzeuge“. Taste G zeigt nur den Garten.'}</span>${da ? `<button type="button" class="gg-btn" data-neu="w">${neu ? 'Was der Garten noch kann' : 'Was ist neu?'}</button>` : ''}<button type="button" class="gg-btn pri" data-neu="x">Los geht’s</button></footer></div>`;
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
      if (QS.has('bretter')) return; // (V59: whoever follows the link to the film sees the film)
      if (window.GGTEILEN && window.GGTEILEN.gast) return; // v25-praxis: who follows a link sees the garden he was sent, not a window before it
      // when the opening flight is over and the pictures of the library are known
      let n = 0;
      const t = setInterval(() => {
        if (!GG.on || ++n > 60) return clearInterval(t);
        // (v25-menue: nor while one comes in by the gate – it would open unseen, and the key that ends the walk would close it for good)
        const D = document.body.dataset;
        if (D.ggFlug || D.ankommen || !(window.GBBILD && window.GBBILD.url('bau', 'laube'))) return;
        clearInterval(t);
        // (natur-einfuehrung: who is here for the first time gets the introduction, its window leads to these cards)
        if (!kennt() && window.GGEIN && window.GGEIN.neuHier) {
          window.GGEIN.oeffne();
          try {
            SAVE.set(KEY, { v: 1, n: LISTEN[NEUESTE].v });
          } catch (e) {}
          return;
        }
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
