// ===================== planer: „Das habe ich gefunden“ – the page's third step (FUNDE) =====================
// Everything found on the property lies on the aerial photo; the person says what is right, puts right what is not and sets what is missing (docs/planer/baeume.md).
//   FUNDE.baue(el, karte, paket, { fertig(paket), bild?, foto?, monat?, finde?, titel?, weiter?, fuss?, hausfrage?, namen? }) → { paket(), suche(), dazu(packet), notiz(sentence, busy), neu(), weg() }
//     el      the place of the panel (some 320 px wide, as high as the window); everything else is drawn on the map
//     karte   grund/karte (or musterkarte.js): .schicht, .aufBild, .vomBild, .zeige, .bild, .el
//     paket   grund_schema.js: ort, grenze, what the services found in bestand and umgebung
//     bild    the photo as pixels, when it is there already; else karte.bild is asked for the border and 15 m around it (foto: FUNDE.foto(karte, paket), asked for earlier)
//     finde   what looks at the photo instead of BAEUME.finde (same call; karte/hochfund.js: with the heights measured from the air). It is also asked when there is no photo (null) and may
//             throw then; its list can carry .quelle (for paket.quellen), .satz (a line of the panel) and .krone(x, y, typ, crown of the photo) → the crown under a click
//     weiter  what the main button says; it works at any time, also before the photo has been looked at      fuss: more elements below it      titel: the heading
//     namen   what is new gets none of these names (FUNDEREIN.neu)
//     hausfrage  () → false: a plot without a house is none that lacks one (an allotment); neu: the panel once more, when that has changed
//     dazu    what a slow service brings later (FUNDEREIN.dazu)      notiz: a sentence of the page's own in the panel, with a busy sign or without
// What the list does: funde_rein.js (pure). The doors of the house: karte/tueren.js, which gets the mouse and the keys from here. What stands along the border, which roof the house has where no
// office says so, and which one the shed: nachfrage.js. No more than three questions are asked in all, the most important first (dreiFragen).
// How it is worked: a click chooses; the chosen thing has ✓ and ✕ beside it, its rim or its corners are pulled, its middle moves it; a click on a tree nobody has marked sets it there
// (tippen.js), and what the photo has wrongly suggested has a ✕ on its rim as soon as the mouse is over it: one click each;
// a tool stays in the hand until Esc. Enter: right, on to the next uncertain one; Entf: away, on to the next; Strg+Z, Strg+Y; arrows push by 10 cm (Umschalt: 1 m).
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { GBFORM } from '../../gbau/gb_form.js';
import { FUNDEREIN as F } from './funde_rein.js';
import { FUNDESTIL } from './funde_stil.js';
import { BAEUME } from './baeume_finde.js';
import { TUEREN } from '../karte/tueren.js';
import { VORAB } from '../daten/frisch_vorab.js';
import { KLEINDACH } from '../daten/kleindach.js';
import { NACHFRAGE } from './nachfrage.js';
import { TIPPEN } from './tippen.js';
export const FUNDE = (() => {
  const UM = 15, // m around the border that are looked at, too
    WARTE = 25, // s: a photo that is not there by then does not come any more (the infrared one, which is only a help: ROT)
    ROT = 6,
    HALO = 'rgba(16,18,12,.6)',
    GELB = '#ffd24a',
    FARBE = { haus: '#ffffff', baum: '#d3f5a4', strauch: '#eaf7b0', hecke: '#9be886', zaun: '#ffdca6', mauer: '#dedbd0', weg: '#f3deb0', wasser: '#86d6ff', flaeche: '#efe6c8' }, // prettier-ignore
    REIHE = ['flaeche', 'weg', 'wasser', 'mauer', 'zaun', 'hecke', 'haus', 'strauch', 'baum'],
    NAME = { haus: 'Haus', baum: 'Baum', strauch: 'Strauch', hecke: 'Hecke', zaun: 'Zaun', mauer: 'Mauer', weg: 'Weg', wasser: 'Gewässer', flaeche: 'Fläche' }, // prettier-ignore
    ZAHL = {
      haus: ['1 Haus', '{n} Häuser'],
      klein: ['1 kleines Gebäude', '{n} kleine Gebäude'],
      baum: ['1 Baum', '{n} Bäume'],
      strauch: ['1 Strauch', '{n} Sträucher'],
      hecke: ['1 Hecke', '{n} Hecken'],
      zaun: ['1 Zaun', '{n} Zäune'],
      mauer: ['1 Mauer', '{n} Mauern'],
      weg: ['1 Weg', '{n} Wege'],
      wasser: ['1 Gewässer', '{n} Gewässer'],
      flaeche: ['1 Fläche', '{n} Flächen'],
    },
    HER = {
      luftbild: 'Im Luftbild gefunden.',
      hoehen: 'In den amtlichen Höhendaten gefunden.',
      lod2: 'Aus den amtlichen Gebäudedaten. Im Luftbild wirkt ein Dach oft etwas verschoben.',
      osm: 'Aus OpenStreetMap.',
      basemap: 'Aus der amtlichen Karte (basemap.de).',
      hand: 'Von dir gesetzt.',
    },
    gemessen = g =>
      g === 'bild'
        ? T('Höhe aus amtlichen Luftbildern berechnet.')
        : g === true
          ? T('Höhe vom Flugzeug aus gemessen.')
          : T('Höhe {jahr} vom Flugzeug aus gemessen.', { jahr: String(g) }),
    WERKZEUG = [
      ['baum', 'Baum', '<path d="M12 21v-7M12 16l3-2.5"/><circle cx="12" cy="8.5" r="6.5"/>', 'Klick in die Krone: Die Größe lese ich aus dem Bild. Oder zieh sie selbst auf. Esc: fertig.'], // prettier-ignore
      ['strauch', 'Strauch', '<path d="M3 19h18M5 19c-3-3-1-7 2-7 0-4 4-6 6-3 3-2 6 0 5 3 4 0 4 5 2 7"/>', 'Klick auf den Strauch, oder zieh ihn in seiner Größe auf. Esc: fertig.'], // prettier-ignore
      ['hecke', 'Hecke', '<path d="M2 19h20M3 19V9c0-1.500.8-2 2-2h14c1.200 0 2 .5 2 2v10M8 11v1M12 14v1M16 11v1M7 15.500v.5M17 15v1"/>', 'Klick für Klick, Doppelklick beendet. Doppelklick auf eine Seite der Grenze: die ganze Seite.'], // prettier-ignore
      ['zaun', 'Zaun', '<path d="M4 20V8l2-2.500L8 8v12M16 20V8l2-2.500L20 8v12M10 20V8l2-2.500L14 8v12M2 11h20M2 16h20"/>', 'Klick für Klick, Doppelklick beendet. Doppelklick auf eine Seite der Grenze: die ganze Seite.'], // prettier-ignore
      ['weg', 'Weg', '<path d="M7 21c0-6 8-6 7-11-.5-3-3-3-3-7M14 21c0-4 7-7 6-12-.5-3-3-3-3-6"/>', 'Klick für Klick den Weg entlang, Doppelklick beendet. Esc: fertig.'], // prettier-ignore
      ['haus', 'Haus', '<path d="M2.5 11.5L12 4l9.5 7.5M5 9.500V20h14V9.500M10 20v-6h4v6M17 7.500V4"/>', 'Neubau oder nicht auf der Karte? Zieh es in seiner Größe auf, ein Klick setzt 11 × 9 m. Esc: fertig.'], // prettier-ignore
      ['schuppen', 'Schuppen', '<path d="M4 20V9.500L20 5v15zM9 20v-7h6v7"/>', 'Ein Klick setzt 3 × 2,5 m. Oder zieh die Größe selbst auf. Esc: fertig.'], // prettier-ignore
    ];
  const linig = w => w === 'hecke' || w === 'zaun' || w === 'weg';

  // ---------------- small helpers of the page ----------------
  function h(tag, a, ...kinder) {
    const e = document.createElement(tag);
    for (const k in a || {}) {
      if (k.startsWith('on')) e.addEventListener(k.slice(2), a[k]);
      else if (k === 'class') e.className = a[k];
      else if (a[k] === true) e.setAttribute(k, '');
      else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k]);
    }
    e.append(...kinder.flat().filter(k => k != null && k !== false)); // (texts as texts: what a packet says is never read as HTML)
    return e;
  }
  const taste = (...t) => h('kbd', { 'aria-hidden': 'true' }, ...t);
  function stil() {
    if (document.getElementById('gp-fu-stil')) return;
    document.head.append(h('style', { id: 'gp-fu-stil' }, FUNDESTIL));
  }

  // the photo of a property and what lies around it, true colour and infrared, both on their way at once: { bild, rot } promises (null: there is none)
  function fotografiere(karte, paket) {
    const K = GBFORM.kasten(paket.grenze),
      frage = {
        ort: paket.ort,
        kasten: [K[0] - UM, K[2] - UM, K[1] + UM, K[3] + UM],
        // 20 cm is what the states photograph; a very large property is looked at more coarsely
        mProPx: Math.max(0.2, Math.max(K[1] - K[0], K[3] - K[2]) / 1500),
      },
      hole = async f => {
        try {
          return await karte.bild(f);
        } catch (e) {
          console.info('planer: no photo:', String((e && e.message) || e));
          return null;
        }
      };
    return { bild: hole(frage), rot: hole({ ...frage, infrarot: true }) };
  }

  function baue(el, karte, paket, o = {}) {
    stil();
    const ort = paket.ort,
      G = paket.grenze,
      Z = F.neu(paket, o.namen);
    let wahl = null, // id of the thing chosen
      werkzeug = null, // the tool in the hand
      strich = null, // a line being drawn: its points so far
      zieh = null, // what the pressed pointer does
      druck = null, // a press that nobody took: a click if it does not become a drag of the map
      zeiger = null, // where the pointer is, in metres
      ueber = null, // the thing under it
      geist = null, // what a click of the tool would set
      bild = o.bild || null,
      quelle = null,
      messung = null, // the finder's list, where there are measured heights: its .quelle, .satz and .krone
      sucht = true,
      erste = true, // no search has begun yet
      ausfall = '',
      kahl = false, // the finder saw trees without leaves on the photo
      durch = false, // the uncertain ones were gone through
      dran = 0, // which of the open questions stands in the panel
      jetzt = '', // … its name
      keins = false, // no house stands here, somebody has said so
      kommt = false, // more things are on their way (the notice at the foot says so)
      knoepfe = [], // the round buttons, as drawn: { was, x, y, r }, with an id the ✕ of the thing under the mouse
      kamher = [0, 0], // … and where that sits on what is no crown: beside the place where the mouse came over it
      spaeter = null, // the second look at the photo is still going on: its promise
      aus = false;

    // ---------------- metres ↔ pixels of the page ----------------
    // (over a property the map is as good as flat: three places say how the metres lie on the page)
    function lage() {
      const an = (x, y) => karte.aufBild(GRUNDGEO.grad(ort, x, y)),
        n = an(0, 0),
        a = an(100, 0),
        b = an(0, 100),
        ux = (a[0] - n[0]) / 100,
        uy = (a[1] - n[1]) / 100,
        vx = (b[0] - n[0]) / 100,
        vy = (b[1] - n[1]) / 100,
        det = ux * vy - uy * vx || 1e-9;
      return {
        mass: Math.hypot(ux, uy), // pixels in a metre
        auf: (x, y) => [n[0] + ux * x + vx * y, n[1] + uy * x + vy * y],
        vom(p) {
          const dx = p[0] - n[0],
            dy = p[1] - n[1];
          return [(dx * vy - dy * vx) / det, (dy * ux - dx * uy) / det];
        },
      };
    }
    const breit = () => karte.el.clientWidth,
      hoch = () => karte.el.clientHeight;
    function zeige(x, y, mass) {
      const [lon, lat] = GRUNDGEO.grad(ort, x, y);
      // zoom as the web's maps count it: 256 pixels round the world at 0
      karte.zeige(lon, lat, Math.log2((mass * 2 * Math.PI * 6378137 * Math.cos((lat * Math.PI) / 180)) / 256));
    }
    function alles() {
      const K = GBFORM.kasten(G);
      zeige((K[0] + K[1]) / 2, (K[2] + K[3]) / 2, Math.min((breit() - 70) / (K[1] - K[0] + 2), (hoch() - 70) / (K[3] - K[2] + 2))); // prettier-ignore
    }
    // the thing chosen by going through them has to be seen well; the map moves as little as that takes, and goes back when all are done
    let blick = null;
    function hinsehen(id, px = 13) {
      const d = Z.ding(id);
      if (!d) return;
      const L = lage(),
        K = F.kasten(d),
        a = L.auf(K[0], K[3]),
        b = L.auf(K[1], K[2]),
        gross = Math.max(b[0] - a[0], b[1] - a[1]);
      if (gross >= px && a[0] > 12 && a[1] > 44 && b[0] < breit() - 12 && b[1] < hoch() - 12) return;
      blick = blick || [...L.vom([breit() / 2, hoch() / 2]), L.mass];
      const m = F.mitte(d);
      zeige(m[0], m[1], gross < px ? L.mass * Math.min(3, (2 * px) / Math.max(4, gross)) : L.mass);
    }
    function zurueckblicken() {
      if (blick) zeige(...blick);
      blick = null;
    }

    // ---------------- drawing on the photo ----------------
    const umrisse = new WeakMap(); // the outline of a band (a thing never changes in place)
    function band(d) {
      let P = umrisse.get(d);
      if (!P) umrisse.set(d, (P = F.streifen(d.linie, Math.max(0.15, d.breite || 0.15))));
      return P;
    }
    const pfad = (g, L, P, zu = true) => {
      g.beginPath();
      P.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...L.auf(q[0], q[1])));
      if (zu) g.closePath();
    };
    // light lines need a dark seam to stand out from a bright roof or a pale meadow
    function linie(g, farbe, breite, strichel) {
      g.lineJoin = g.lineCap = 'round';
      g.setLineDash(strichel || []);
      g.strokeStyle = HALO;
      g.lineWidth = breite + 2.2;
      g.stroke();
      g.strokeStyle = farbe;
      g.lineWidth = breite;
      g.stroke();
      g.setLineDash([]);
    }
    function form(g, L, d) {
      if (d.x !== undefined) {
        const p = L.auf(d.x, d.y);
        g.beginPath();
        g.arc(p[0], p[1], Math.max(3, (d.krone / 2) * L.mass), 0, 7);
      } else if (d.typ === 'zaun') pfad(g, L, d.linie, false);
      else pfad(g, L, d.linie ? band(d) : d.grundriss || d.umriss);
    }
    function male1(g, L, d, art) {
      const farbe = FARBE[d.typ],
        offen = F.unsicher(d),
        gewaehlt = art === 'wahl';
      form(g, L, d);
      if (d.typ !== 'zaun') {
        g.fillStyle = gewaehlt ? GELB : farbe;
        g.globalAlpha = (art === 'aussen' ? 0.5 : 1) * (gewaehlt ? 0.09 : art === 'ueber' ? 0.24 : offen || (d.typ === 'flaeche' && !F.belegt(d)) ? 0.05 : d.typ === 'haus' ? 0.1 : 0.14); // prettier-ignore
        g.fill();
      }
      g.globalAlpha = art === 'aussen' ? 0.5 : 1;
      linie(g, gewaehlt ? '#fff' : farbe, art === 'aussen' ? 1.1 : gewaehlt ? 2.8 : art === 'ueber' ? 2.4 : d.typ === 'zaun' ? 2.2 : d.typ === 'flaeche' ? (F.belegt(d) ? 1.3 : 0.9) : 1.7, offen ? [6, 5] : null); // prettier-ignore
      if (d.typ === 'zaun') pfosten(g, L, d, gewaehlt ? '#fff' : farbe);
      if (d.typ === 'haus') dach(g, L, d);
      if (d.typ === 'baum' && !offen && art !== 'aussen' && (d.krone / 2) * L.mass > 9) {
        const p = L.auf(d.x, d.y);
        g.beginPath();
        g.arc(p[0], p[1], 2.2, 0, 7);
        g.fillStyle = '#fff';
        g.strokeStyle = HALO;
        g.lineWidth = 1.6;
        g.stroke();
        g.fill();
      }
      g.globalAlpha = 1;
    }
    function pfosten(g, L, d, farbe) {
      const weit = Math.max(2.2, 14 / L.mass);
      g.fillStyle = farbe;
      for (let i = 0; i < d.linie.length - 1; i++) {
        const a = d.linie[i],
          b = d.linie[i + 1],
          n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / weit));
        for (let j = i ? 1 : 0; j <= n; j++) {
          const p = L.auf(a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n);
          g.fillRect(p[0] - 2.2, p[1] - 2.2, 4.4, 4.4);
        }
      }
    }
    // the edges of the roof: measured ones, or the ridge as its kind has it
    function dach(g, L, d) {
      g.strokeStyle = 'rgba(255,255,255,.62)';
      g.lineWidth = 1;
      if (d.flaechen) for (const f of d.flaechen) (pfad(g, L, f), g.stroke());
      else if (d.dach === 'pult' && zahl(d.az)) gefaelle(g, L, d);
      else if (/sattel|walm|mansard/.test(d.dach || '') && zahl(d.az) && d.first > d.traufe) {
        const m = F.mitte(d),
          a = (d.az * Math.PI) / 180,
          u = [Math.sin(a), Math.cos(a)],
          laengs = d.grundriss.map(q => (q[0] - m[0]) * u[0] + (q[1] - m[1]) * u[1]),
          kurz = /^walm/.test(d.dach) ? 0.62 : 1,
          v = Math.min(...laengs) * kurz,
          w = Math.max(...laengs) * kurz;
        pfad(g, L, [[m[0] + u[0] * v, m[1] + u[1] * v], [m[0] + u[0] * w, m[1] + u[1] * w]], false); // prettier-ignore
        g.stroke();
      }
    }
    const zahl = Number.isFinite;
    // a pent roof: an arrow to its low side, where there is room for one
    function gefaelle(g, L, d) {
      const w = (KLEINDACH.weg(d) * Math.PI) / 180,
        u = [Math.sin(w), Math.cos(w)],
        m = F.mitte(d),
        weit = d.grundriss.map(q => (q[0] - m[0]) * u[0] + (q[1] - m[1]) * u[1]),
        l = 0.3 * (Math.max(...weit) - Math.min(...weit)),
        [a, b] = [-l, l].map(t => L.auf(m[0] + u[0] * t, m[1] + u[1] * t)),
        px = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (px < 9) return;
      const [x, y] = [(b[0] - a[0]) / px, (b[1] - a[1]) / px],
        k = Math.min(8, 0.4 * px);
      g.beginPath();
      (g.moveTo(...a), g.lineTo(...b));
      for (const s of [1, -1]) (g.moveTo(...b), g.lineTo(b[0] - k * (x + s * 0.8 * y), b[1] - k * (y - s * 0.8 * x)));
      linie(g, '#fff', 1.8);
    }
    function schild(g, x, y, text, dunkel) {
      g.font = '600 12px "IBM Plex Sans", system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const w = g.measureText(text).width + 14;
      x = Math.max(w / 2 + 4, Math.min(breit() - w / 2 - 4, x));
      y = Math.max(14, Math.min(hoch() - 14, y));
      g.beginPath();
      g.roundRect(x - w / 2, y - 10.5, w, 21, 10.5);
      g.fillStyle = dunkel ? 'rgba(24,26,20,.86)' : 'rgba(255,255,255,.94)';
      g.fill();
      g.fillStyle = dunkel ? '#fff' : '#23241f';
      g.fillText(text, x, y + 0.5);
    }
    function griffe(g, L, d) {
      const punkt = (p, r = 6, voll = '#fff') => {
        g.beginPath();
        g.arc(p[0], p[1], r, 0, 7);
        g.fillStyle = voll;
        g.fill();
        g.lineWidth = 1.8;
        g.strokeStyle = '#1d1d1b';
        g.stroke();
      };
      if (d.x !== undefined) {
        const p = L.auf(d.x, d.y);
        punkt([p[0] + (d.krone / 2) * L.mass, p[1]]);
      } else if (d.linie) {
        for (let i = 0; i < d.linie.length - 1; i++) {
          const a = L.auf(...d.linie[i]),
            b = L.auf(...d.linie[i + 1]);
          if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 46) punkt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 3.6, 'rgba(255,255,255,.75)'); // prettier-ignore
        }
        for (const q of d.linie) punkt(L.auf(...q));
      } else if (F.formbar(d)) {
        punkt(L.auf(...F.drehGriff(d, drehAb(d, L))), 6, GELB);
        for (const q of d.grundriss) punkt(L.auf(...q));
      }
    }
    // the handle that turns a shed keeps clear of the sign of its door, and its stalk runs behind it
    const drehAb = (d, L) => (F.formbar(d) && TUER.bei(L.auf(...F.drehGriff(d, 24 / L.mass)), 6) ? 56 : 24) / L.mass;
    function stiel(g, L, d) {
      if (!F.formbar(d)) return;
      const [, , a, b] = d.grundriss;
      g.beginPath();
      g.moveTo(...L.auf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2));
      g.lineTo(...L.auf(...F.drehGriff(d, drehAb(d, L))));
      linie(g, '#fff', 1.4);
    }
    // ✓ and ✕ beside the chosen thing: above it if there is room, those of a line beside its middle
    // (none with a tool in the hand: the next thing may have to go right there)
    function rundknoepfe(g, L, d) {
      knoepfe = [];
      if (werkzeug || (zieh && zieh.bewegt) || TUER.offen) return;
      const K = F.kasten(d),
        a = L.auf(K[0], K[3]),
        b = L.auf(K[1], K[2]),
        W = d.sicher === 1 ? ['weg'] : ['ja', 'weg'];
      let m = (a[0] + b[0]) / 2,
        y;
      if (d.linie) {
        const q = F.mitte(d),
          n = F.quer(d),
          p = L.auf(...q),
          t = L.auf(q[0] + n[0], q[1] + n[1]),
          u = [(t[0] - p[0]) / L.mass, (t[1] - p[1]) / L.mass],
          weit = ((d.breite || 0) / 2) * L.mass + 10 + Math.abs(u[0]) * (W.length > 1 ? 34 : 15) + Math.abs(u[1]) * 15;
        m = p[0] + u[0] * weit;
        y = p[1] + u[1] * weit;
      } else {
        const dreh = F.formbar(d) ? L.auf(...F.drehGriff(d, drehAb(d, L)))[1] : 1e9,
          oben = Math.min(a[1], b[1]);
        y = dreh < oben ? dreh - 34 : oben - 27;
        if (TUER.bei([m, y], 16)) y -= 36;
        if (y < 20) y = Math.max(a[1], b[1]) + 27;
      }
      m = Math.max(38, Math.min(breit() - 38, m));
      y = Math.max(20, Math.min(hoch() - 20, y));
      W.forEach((was, i) => rund(g, { was, x: m + (i - (W.length - 1) / 2) * 38, y, r: 15 }));
    }
    function rund(g, k) {
      const { was, x, y, r } = k,
        a = r / 3;
      knoepfe.push(k);
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fillStyle = was === 'ja' ? '#3f7a37' : '#fff';
      g.shadowColor = 'rgba(0,0,0,.45)';
      g.shadowBlur = 6;
      g.shadowOffsetY = 1;
      g.fill();
      g.shadowColor = 'transparent';
      g.shadowBlur = g.shadowOffsetY = 0;
      g.beginPath();
      if (was === 'ja') (g.moveTo(x - 6, y + 0.5), g.lineTo(x - 1.8, y + 5), g.lineTo(x + 6.5, y - 5));
      else (g.moveTo(x - a, y - a), g.lineTo(x + a, y + a), g.moveTo(x + a, y - a), g.lineTo(x - a, y + a));
      g.strokeStyle = was === 'ja' ? '#fff' : '#9c3a2a';
      g.lineWidth = 2.4;
      g.lineCap = g.lineJoin = 'round';
      g.stroke();
    }
    // What the photo or the heights have suggested and nobody has said yes to: with the mouse over it a ✕ sits on its rim, where the „?“ was, and that of a hedge, a way or a shed beside the
    // place where the pointer came over it. One click, and it is gone (a finger has no such thing: it chooses, and has the ✕ then)
    const wegbar = d => d && d.sicher !== 1 && /^(luftbild|hoehen)$/.test(d.quelle);
    function wegknopf(g, L, d) {
      if (!wegbar(d) || TUER.offen || TIPP.ort) return;
      const r = d.krone ? amRand(L, d) : 0,
        [x, y] = r ? L.auf(d.x, d.y).map((v, i) => v + (i ? -r : r)) : kamher;
      rund(g, { was: 'weg', id: d.id, x: Math.max(14, Math.min(breit() - 14, x)), y: Math.max(14, Math.min(hoch() - 14, y)), r: 11 }); // prettier-ignore
    }
    const amRand = (L, d) => Math.max(5, (d.krone / 2) * L.mass) * 0.74 + 3;
    function frage(g, L, d) {
      const m = F.mitte(d),
        p = L.auf(m[0], m[1]);
      if (d.krone) {
        // on the rim, so that one sees what it is about
        const r = amRand(L, d);
        p[0] += r;
        p[1] -= r;
      }
      g.beginPath();
      g.arc(p[0], p[1], 8, 0, 7);
      g.fillStyle = 'rgba(255,255,255,.93)';
      g.fill();
      g.font = '700 12px "IBM Plex Sans", system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#23241f';
      g.fillText('?', p[0], p[1] + 0.8);
    }
    // a side of the border that is ticked already in the question about it (nachfrage.js)
    function haken(g, x, y) {
      g.beginPath();
      g.arc(x, y, 9, 0, 7);
      g.fillStyle = '#3f7a37';
      g.fill();
      linie(g, '#fff', 1.6);
      g.beginPath();
      (g.moveTo(x - 4, y + 0.3), g.lineTo(x - 1.2, y + 3.2), g.lineTo(x + 4.2, y - 3.2));
      linie(g, '#fff', 2);
    }
    function male(g) {
      if (aus) return;
      const L = lage();
      // the neighbours step back
      g.beginPath();
      g.rect(-10, -10, breit() + 20, hoch() + 20);
      G.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...L.auf(q[0], q[1])));
      g.closePath();
      g.fillStyle = 'rgba(24,26,20,.38)';
      g.fill('evenodd');
      for (const d of Z.aussen) male1(g, L, d, 'aussen');
      pfad(g, L, G);
      linie(g, GELB, 2.2);
      if ((!sucht || FRAGEN.gewaehlt) && !wahl && !werkzeug && jetzt !== 'klein')
        FRAGEN.male((P, breite) => (pfad(g, L, P, false), linie(g, GELB, breite)));
      const D = Z.dinge
        .filter(d => d.id !== wahl)
        .sort((a, b) => REIHE.indexOf(a.typ) - REIHE.indexOf(b.typ) || (b.krone || 0) - (a.krone || 0));
      for (const d of D) male1(g, L, d, d.id === ueber && !werkzeug ? 'ueber' : '');
      for (const d of D) if (F.unsicher(d) && !(d.id === ueber && !werkzeug && wegbar(d))) frage(g, L, d);
      if (!sucht && !wahl && !werkzeug) for (const q of FRAGEN.angekreuzt().haken) haken(g, ...L.auf(...q));
      const gemeint = jetzt === 'klein' && !wahl && !werkzeug && FRAGEN.gemeint;
      if (gemeint) {
        pfad(g, L, gemeint.grundriss);
        g.fillStyle = 'rgba(255,210,74,.2)';
        g.fill();
        linie(g, GELB, 3.6);
        if (gemeint.dach === 'pult' && zahl(gemeint.az)) gefaelle(g, L, gemeint);
      }
      const d = wahl && Z.ding(wahl);
      // (the doors lie on the chosen house, too, but beneath its handles)
      if (d) (male1(g, L, d, 'wahl'), stiel(g, L, d));
      TUER.male(g, L);
      if (strich) maleStrich(g, L);
      else if (geist && werkzeug) maleGeist(g, L);
      else if (TIPP.unter && !werkzeug && !zieh) maleUnter(g, L, TIPP.unter);
      if (TIPP.ort) (ring(g, L.auf(...TIPP.ort), 6, true), TIPP.male(L));
      const u = ueber && ueber !== wahl && !werkzeug && !zieh && Z.ding(ueber);
      if (d) {
        griffe(g, L, d);
        if (zieh && zieh.bewegt) massSchild(g, L, d);
        rundknoepfe(g, L, d);
      } else {
        knoepfe = [];
        if (u) schild(g, ...ueberDing(L, u, 15), beschreibe(u), true);
      }
      if (u) wegknopf(g, L, u);
    }
    // a crown the photo shows and nobody has marked, under the mouse: what a click would set there
    function maleUnter(g, L, d) {
      const [x, y] = L.auf(d.x, d.y);
      form(g, L, d);
      g.fillStyle = 'rgba(255,210,74,.14)';
      g.fill();
      linie(g, GELB, 2, [6, 4]);
      g.beginPath();
      (g.moveTo(x - 5, y), g.lineTo(x + 5, y), g.moveTo(x, y - 5), g.lineTo(x, y + 5));
      linie(g, '#fff', 2);
      schild(g, ...ueberDing(L, d, 15), T(d.typ === 'baum' ? 'Baum dazusetzen' : 'Strauch dazusetzen'), true);
    }
    function maleStrich(g, L) {
      const P = strich.slice(),
        e = zeiger && fangen(zeiger, L);
      if (e) P.push(e.p);
      if (P.length > 1) {
        pfad(g, L, P, false);
        linie(g, GELB, 2.6, [7, 5]);
        const l = GBFORM.laenge(P);
        const q = L.auf(...P[P.length - 1]);
        if (l > 0.2) schild(g, q[0], q[1] - 22, T('{n} m', { n: Math.round(l * 10) / 10 }), true);
      }
      for (const q of strich) ring(g, L.auf(...q), 5, true);
      if (e && e.art) ring(g, L.auf(...e.p), 9);
    }
    const ring = (g, p, r, voll) => {
      g.beginPath();
      g.arc(p[0], p[1], r, 0, 7);
      if (voll) ((g.fillStyle = GELB), g.fill());
      linie(g, voll ? '#fff' : GELB, voll ? 1.4 : 2);
    };
    function maleGeist(g, L) {
      if (linig(werkzeug)) return void (geist.art && ring(g, L.auf(...geist.p), 9));
      form(g, L, geist.d);
      g.fillStyle = 'rgba(255,210,74,.2)';
      g.fill();
      linie(g, GELB, 2, zieh ? null : [6, 4]);
      if (zieh && zieh.bewegt) massSchild(g, L, geist.d);
    }
    // where the words about a thing stand: above it, those about a line above the pointer
    function ueberDing(L, d, hoeher) {
      const K = F.kasten(d),
        a = d.linie && zeiger ? L.auf(...zeiger) : L.auf((K[0] + K[1]) / 2, K[3]);
      return [a[0], a[1] - hoeher - (d.linie ? 8 : 0)];
    }
    function massSchild(g, L, d) {
      let t = '';
      if (d.krone) t = T('Krone {n} m', { n: d.krone });
      else if (d.linie) t = T('{n} m', { n: Math.round(GBFORM.laenge(d.linie) * 10) / 10 });
      else {
        const P = d.grundriss,
          s = i => Math.round(Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) * 10) / 10;
        t = T('{a} × {b} m', { a: s(0), b: s(1) });
        if (d.typ === 'haus') t += ', ' + zurGrenze(d);
      }
      schild(g, ...ueberDing(L, d, 18), t, true);
    }

    // ---------------- words ----------------
    const artName = d => {
      for (const g of F.ARTEN[d.typ] || []) {
        if (Array.isArray(g)) {
          if (g[0] === d.art) return T(g[1]);
        } else for (const a of g.arten) if (a[0] === d.art) return T(a[1]);
      }
      return '';
    };
    const FLAECHE = { terrasse: 'Terrasse', beet: 'Beet', rasen: 'Rasen', wiese: 'Wiese', acker: 'Acker', wald: 'Wald', hof: 'Hof', parkplatz: 'Parkplatz', sand: 'Sand' }; // prettier-ignore
    function titel(d) {
      if (d.typ === 'haus') {
        const f = String(d.funktion || 'Gebäude'),
          [, name] = F.ARTEN.funktion.find(([id]) => id === f) || [];
        return T(name || f[0].toUpperCase() + f.slice(1));
      }
      if (d.typ === 'flaeche') return T(FLAECHE[d.art] || 'Fläche');
      if (d.typ === 'baum' || d.typ === 'strauch') return artName(d) || T(NAME[d.typ]);
      return T(NAME[d.typ]);
    }
    const beschreibe = d => {
      const w = F.unsicher(d) ? T('{was}?', { was: titel(d) }) : titel(d);
      return d.krone ? T('{was}, Krone {n} m', { was: w, n: d.krone }) : w;
    };
    function zaehlsatz(n) {
      const W = Object.keys(ZAHL).filter(k => n[k]);
      // (number and word stay on one line)
      return W.length ? W.map(k => T(ZAHL[k][n[k] === 1 ? 0 : 1], { n: n[k] }).replace(/ /g, '\u00a0')).join(', ') : T('Noch nichts.'); // prettier-ignore
    }

    // ---------------- the panel ----------------
    const zahlEl = h('p', { class: 'gp-fu-zahl', 'aria-live': 'polite' }),
      bodenEl = h('p', { class: 'gp-fu-boden', hidden: true }),
      kopf = h('header', {}, h('h2', {}, o.titel || T('Das habe ich gefunden')), zahlEl, bodenEl),
      karteEl = h('section', { class: 'gp-fu-karte' }),
      tipp = h('p', { class: 'gp-fu-tipp' }),
      wz = h('div', { class: 'gp-fu-wz', role: 'group', 'aria-label': T('Dazusetzen') },
        WERKZEUG.map(([id, name, bildchen]) => {
          const b = h('button', { type: 'button', 'data-wz': id, 'aria-pressed': 'false', onclick: () => nimm(werkzeug === id ? null : id) }); // prettier-ignore
          b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${bildchen}</svg>`;
          b.append(T(name));
          return b;
        })
      ), // prettier-ignore
      dazu = h('section', { class: 'gp-fu-dazu' }, tipp, wz),
      fragEl = h('div', { class: 'gp-fu-fragen', hidden: true }),
      bZur = h('button', { type: 'button', class: 'gp-fu-k gp-fu-rund', 'data-tu': 'zurueck', 'aria-label': T('Rückgängig'), title: T('Rückgängig (Strg+Z)'), onclick: () => schritt(-1) }), // prettier-ignore
      bVor = h('button', { type: 'button', class: 'gp-fu-k gp-fu-rund', 'data-tu': 'vor', 'aria-label': T('Wiederholen'), title: T('Wiederholen (Strg+Y)'), onclick: () => schritt(1) }), // prettier-ignore
      bWeiter = h('button', { type: 'button', class: 'gp-fu-k voll gp-fu-weiter', 'data-tu': 'weiter', onclick: weiter }, o.weiter || T('Weiter')), // prettier-ignore
      bleibt = h('p', {}),
      notizEl = h('p', { class: 'gp-fu-notiz', role: 'status', hidden: true }),
      unten = h(
        'footer',
        { class: 'gp-fu-unten' },
        notizEl,
        h('div', { class: 'gp-fu-schritt' }, bZur, bVor, bWeiter),
        bleibt,
        ...(o.fuss || [])
      ),
      leiste = h('div', { class: 'gp-fu' }, kopf, karteEl, fragEl, dazu, unten);
    bZur.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-4"/></svg>';
    bVor.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5l4 4-4 4M20 9H10a5.500 5.500 0 0 0 0 11h4"/></svg>';
    el.replaceChildren(leiste);
    // (a click leaves no focus behind: Enter and Entf mean the thing on the photo again)
    leiste.addEventListener('click', e => {
      if (e.detail && e.target.closest('button')) document.activeElement?.blur?.();
    });

    const knopf = (tu, text, klasse, fn, t) =>
      h('button', { type: 'button', class: `gp-fu-k ${klasse}`, 'data-tu': tu, onclick: fn }, text, t && taste(t));
    // (dazu: a button beside it)
    function auswahl(k, name, liste, leer, dazu) {
      const d = Z.ding(wahl),
        jetzt = d[k] ?? '',
        opt = ([id, n]) => h('option', { value: id, selected: id === jetzt }, T(n)),
        L = liste.map(g => (Array.isArray(g) ? opt(g) : h('optgroup', { label: T(g.name) }, g.arten.map(opt)))),
        kennt = liste.some(g => (Array.isArray(g) ? g[0] === jetzt : g.arten.some(a => a[0] === jetzt)));
      if (leer) L.unshift(h('option', { value: '', selected: !jetzt }, T(leer)));
      if (jetzt && !kennt) L.unshift(h('option', { value: jetzt, selected: true }, String(jetzt)));
      // a tree that is a shrub, and the other way round
      if (d.krone) L.push(h('option', { value: '#' }, d.typ === 'baum' ? T('Kein Baum, ein Strauch') : T('Kein Strauch, ein Baum'))); // prettier-ignore
      const s = h('select', { 'data-feld': k, onchange: () => waehleArt(s, k) }, L);
      return dazu
        ? h('div', { class: 'gp-fu-zeile gp-fu-samt' }, h('label', {}, h('span', {}, T(name)), s), dazu)
        : h('label', { class: 'gp-fu-zeile' }, h('span', {}, T(name)), s);
    }
    // the roof of what is small or was drawn by hand: which way it falls, which way its ridge runs, a click turns it on
    const drehbar = d => KLEINDACH.weg(d) !== null && !d.flaechen && (KLEINDACH.klein(d) || F.formbar(d));
    function drehe() {
      const d = Z.ding(wahl),
        L = KLEINDACH.wege(d, d.dach),
        w = KLEINDACH.weg(d),
        i = L.reduce((p, v, k) => (fern(v, w) < fern(L[p], w) ? k : p), 0);
      Z.aendere(wahl, KLEINDACH.mit(d, d.dach, L[(i + 1) % L.length]));
      neu();
    }
    const fern = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
    function dreher() {
      const b = h('button', { type: 'button', class: 'gp-fu-k gp-fu-dreher', 'data-tu': 'drehen', 'aria-label': T('Dach drehen'), title: T('Dach drehen'), onclick: drehe }); // prettier-ignore
      b.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.200-5.100M19 3v5h-5"/></svg>';
      return b;
    }
    const artDerLinie = d =>
      h('label', { class: 'gp-fu-zeile' }, h('span', {}, T('Was')),
        h('select', { 'data-feld': 'typ', onchange: e => (Z.wird(wahl, e.target.value), e.target.blur(), neu()) }, ['hecke', 'zaun', 'mauer'].map(t => h('option', { value: t, selected: t === d.typ }, T(NAME[t]))))); // prettier-ignore
    function waehleArt(s, k) {
      if (s.value === '#') Z.andersrum(wahl);
      else if (k === 'dach' && /^(flach|pult|sattel)$/.test(s.value) && KLEINDACH.klein(Z.ding(wahl)))
        Z.aendere(wahl, KLEINDACH.mit(Z.ding(wahl), s.value, KLEINDACH.ueblich(Z.ding(wahl), s.value, Z.haeuser()))); // prettier-ignore
      else Z.aendere(wahl, { [k]: s.value });
      s.blur(); // (Enter means the thing again)
      neu();
    }
    function regler(k, name) {
      const d = Z.ding(wahl),
        [von, bis, st] = F.REGLER[d.typ][k],
        wert = h('span', {}, ''),
        sag = v => (wert.textContent = T('{n} m', { n: v }));
      const e = h('input', {
        type: 'range',
        min: von,
        max: Math.max(bis, d[k] || 0),
        step: st,
        'data-feld': k,
        'aria-label': T(name),
        oninput() {
          if (!schiebt) Z.fasse();
          schiebt = true;
          Z.aendere(wahl, { [k]: +e.value });
          sag(Z.ding(wahl)[k]);
          mitziehen(k);
          ebene.neu();
        },
        onchange() {
          schiebt = false;
          Z.lasse();
          neu();
        },
      });
      e.value = d[k] ?? von;
      if (d[k] === undefined) wert.textContent = '–';
      else sag(d[k]);
      return h('label', { class: 'gp-fu-zeile' }, h('span', {}, T(name)), e, wert);
    }
    // a building drawn by hand: what it is, its two sides to the decimetre, how many floors, how far from the border. A new house is in no official map, its plan is at hand
    const ETAGEN = [
      [2.8, '1'],
      [4.2, '1½'],
      [5.8, '2'],
      [8.6, '3'],
    ]; // eaves of so many floors (½: rooms under the roof)
    function zurGrenze(d) {
      const n = Math.round(Z.rand(d) * 10) / 10;
      return n < 0 ? T('{n} m über der Grenze', { n: -n }) : T('{n} m zur Grenze', { n });
    }
    function gebaut(d) {
      const M = F.masse(d),
        feld = (i, name) =>
          h('input', {
            type: 'number',
            min: 0.8,
            max: 60,
            step: 0.1,
            value: M[i],
            'data-feld': 'mass' + i,
            'aria-label': T(name),
            onchange(e) {
              const v = Math.min(60, +e.target.value);
              if (v >= 0.8) Z.ersetze(d.id, F.mitMassen(Z.ding(d.id), i ? M[0] : v, i ? v : M[1]));
              neu();
            },
          }),
        hoch = d.first - d.traufe,
        jetzt = ETAGEN.reduce((a, b) => (Math.abs(b[0] - d.traufe) < Math.abs(a[0] - d.traufe) ? b : a));
      const [was, wahlfeld] = auswahl('funktion', 'Was', F.ARTEN.funktion, '').children;
      wahlfeld.setAttribute('aria-label', T('Was'));
      return [
        h('div', { class: 'gp-fu-zeile' + (d.funktion === 'wohnhaus' ? ' gp-fu-zwei' : '') }, was, wahlfeld,
          d.funktion === 'wohnhaus' &&
            h('select', { 'data-feld': 'etagen', 'aria-label': T('Etagen'), onchange: e => (Z.aendere(d.id, { traufe: +e.target.value, first: +e.target.value + hoch }), neu()) },
              ETAGEN.map(([v, n]) => h('option', { value: v, selected: v === jetzt[0] }, n === '1' ? T('1 Etage') : T('{n} Etagen', { n }))))), // prettier-ignore
        h('div', { class: 'gp-fu-zeile gp-fu-masse' }, h('span', {}, T('Größe')), h('span', {}, feld(0, 'Länge in Metern'), '×', feld(1, 'Tiefe in Metern'), 'm')), // prettier-ignore
      ];
    }
    let schiebt = false;
    // a measure that follows another one (the estimated height the crown)
    function mitziehen(auser) {
      const d = Z.ding(wahl);
      for (const e of karteEl.querySelectorAll('input[data-feld]')) {
        const k = e.dataset.feld;
        if (k === auser || d[k] === undefined || +e.value === d[k]) continue;
        e.value = d[k];
        e.nextElementSibling.textContent = T('{n} m', { n: d[k] });
      }
    }
    function eigenschaften(d) {
      const Z1 = [],
        offen = Z.offen().length;
      if (/^(hecke|zaun|mauer)$/.test(d.typ)) Z1.push(artDerLinie(d));
      if (d.typ === 'baum' || d.typ === 'strauch' || d.typ === 'hecke') Z1.push(auswahl('art', 'Art', F.ARTEN[d.typ], 'weiß ich nicht')); // prettier-ignore
      else if (d.typ === 'zaun') Z1.push(auswahl('art', 'Art', F.ARTEN.zaun, 'weiß ich nicht'));
      else if (d.typ === 'weg') Z1.push(auswahl('belag', 'Belag', F.ARTEN.weg, 'weiß ich nicht'));
      else if (F.belegt(d)) Z1.push(auswahl('art', 'Was', F.ARTEN.belegt, ''), auswahl('belag', 'Belag', F.ARTEN.weg, '')); // prettier-ignore
      else if (d.typ === 'haus') Z1.push(...(F.formbar(d) ? gebaut(d) : []), auswahl('dach', 'Dach', F.ARTEN.dach, d.dach && d.dach !== 'unbekannt' ? '' : 'weiß ich nicht', drehbar(d) && dreher())); // prettier-ignore
      const M = { krone: d.typ === 'baum' ? 'Krone' : 'Breite', hoehe: 'Höhe', breite: 'Breite', traufe: 'Wand', first: 'First' }; // prettier-ignore
      for (const k in F.REGLER[d.typ]) if (k !== 'breite' || d.linie) Z1.push(regler(k, M[k])); // (a yard-like way is an outline: it has no one width)
      const unsicher = F.unsicher(d);
      return [
        h('div', { class: 'gp-fu-titel' }, h('b', {}, unsicher ? T('{was}?', { was: titel(d) }) : titel(d)),
          h('small', {}, unsicher ? T('nicht sicher') + (offen > 1 ? ' · ' + T('{n} offen', { n: offen }) : '') : d.sicher === 1 && d.quelle !== 'hand' ? '✓ ' + T('bestätigt') : '')), // prettier-ignore
        h('p', { class: 'gp-fu-herkunft' }, T(HER[d.quelle] || 'Aus den Karten.'), F.formbar(d) && ' ' + T('{n} m²', { n: Math.round(F.masse(d)[0] * F.masse(d)[1]) }) + ', ' + zurGrenze(d) + '.', d.geschaetzt && ' ' + T('Höhe geschätzt.'), d.gemessen && ' ' + gemessen(d.gemessen), d.quelle === 'hoehen' && d.typ === 'baum' && d.hoehe > 8 && ' ' + T('Im Luftbild steht eine hohe Krone oft etwas daneben.'), d.typ === 'haus' && d.quelle === 'basemap' && !d.geaendert && ' ' + T('Das echte Dach kommt beim Öffnen in 3D dazu.')), // prettier-ignore
        ...Z1,
        ...(!werkzeug && TUER.hat(d.id) ? [h('p', { class: 'gp-fu-herkunft' }, T('Türen ziehst du im Bild an ihre Stelle.'), fragbar(d) && h('span', { class: 'gp-fu-mehr' }, ' ' + T('Ein Klick auf eine Wand setzt eine dazu.')))] : []), // prettier-ignore
        h('div', { class: 'gp-fu-r' },
          d.sicher !== 1 && knopf('ja', T('Stimmt'), 'ja', () => entscheide('ja'), '⏎'),
          d.sicher === 1 && offen > 0 && knopf('weiter1', T('Nächstes'), '', () => weiterZu()),
          knopf('nein', T('Entfernen'), 'nein', () => entscheide('weg'), T('Entf'))), // prettier-ignore
      ];
    }
    function mitteKarte(n, naechste) {
      const d = wahl && Z.ding(wahl);
      if (d) return eigenschaften(d);
      if (sucht) return [h('div', { class: 'gp-fu-such', role: 'status' }, h('i'), h('span', {}, T('Ich suche Bäume und Hecken …')))]; // prettier-ignore
      // how to draw it is all that counts now (a measure stays on one line)
      if (werkzeug) return [h('p', {}, T(WERKZEUG.find(q => q[0] === werkzeug)[3]).replace(/([\d×]) (?=[\d×m])/g, '$1\u00a0'))]; // prettier-ignore
      if (ausfall) return [h('p', {}, ausfall), knopf('nochmal', T('Noch einmal versuchen'), '', suche)].filter(Boolean); // prettier-ignore
      if (n.offen)
        return [
          h('div', { class: 'gp-fu-frage' }, h('i', { 'aria-hidden': 'true' }, '?'),
            h('b', {}, n.offen === 1 ? T('Bei einem bin ich nicht sicher.') : T('Bei {n} bin ich nicht sicher.', { n: n.offen }))), // prettier-ignore
          knopf('reihe', T('Der Reihe nach ansehen'), 'voll', () => weiterZu(true)),
          h('div', { class: 'gp-fu-r', style: 'justify-content:space-around' },
            h('button', { type: 'button', class: 'gp-fu-link', 'data-tu': 'alleja', onclick: () => (Z.alle('ja'), neu()) }, T('Alle behalten')),
            h('button', { type: 'button', class: 'gp-fu-link', 'data-tu': 'alleweg', onclick: () => (Z.alle('weg'), neu()) }, T('Alle weg')), naechste), // prettier-ignore
          stand(),
        ].filter(Boolean);
      return [
        h('p', {}, durch ? T('Alles angesehen. Stimmt etwas nicht, klick es im Bild an.') : T('Stimmt etwas nicht? Klick es im Bild an: verschieben, ändern oder weg damit.')), // prettier-ignore
        stand(),
      ].filter(Boolean);
    }
    // a plot without a house: a new one is in no map for a year or two, and gardens are designed from the house. So this is asked first (not in an allotment: o.hausfrage)
    const keinHaus = n =>
      !n.haus &&
      !keins &&
      !(o.hausfrage && !o.hausfrage()) &&
      h('section', { class: 'gp-fr', 'data-frage': 'haus', 'aria-label': T('Steht hier ein Haus?') },
        h('b', {}, T('Steht hier ein Haus?')),
        h('p', {}, T('Keine Karte kennt eins. Neubauten fehlen dort oft noch.')),
        h('div', { class: 'gp-fu-r' },
          knopf('haus', T('Haus einzeichnen'), 'voll', () => nimm('haus')),
          knopf('keins', T('Hier steht keins'), '', () => ((keins = true), neu())))); // prettier-ignore
    // when the photo was taken: what came later is not on it, and before May a broadleaved tree has no leaves to be seen by
    const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']; // prettier-ignore
    function stand() {
      const [, jahr, mon] = /^(\d{4})(?:-(\d\d))?/.exec(String((bild && bild.stand) || '')) || [],
        wann = mon && `${T(MONATE[mon - 1])}\u00a0${jahr}`;
      const auch = messung && messung.satz ? ' ' + messung.satz : '';
      if (!jahr && !kahl) return auch ? h('p', { class: 'gp-fu-herkunft' }, auch.trim()) : null;
      const satz = !jahr
        ? T('Auf dem Luftbild sind die Laubbäume kahl. Fehlt einer, klick ihn an.')
        : mon
          ? kahl
            ? T('Luftbild vom {wann}: Laubbäume sind da kahl. Fehlt einer, klick ihn an.', { wann })
            : T('Luftbild vom {wann}. Was danach kam, fehlt darauf.', { wann })
          : kahl
            ? T('Luftbild von {jahr}: Laubbäume sind da kahl. Fehlt einer, klick ihn an.', { jahr })
            : T('Luftbild von {jahr}. Was danach kam, fehlt darauf.', { jahr });
      return h('p', { class: 'gp-fu-herkunft' }, satz + auch);
    }
    // the yards, ways and sheds of the second look are taken as they are: nobody has to go through a list, and one click leaves them out
    function zeigeBoden() {
      const B = sucht ? [] : Z.vomBoden(),
        n = {};
      for (const d of B) (k => (n[k] = (n[k] || 0) + 1))(d.typ === 'haus' ? 'klein' : d.typ);
      bodenEl.hidden = !B.length;
      bodenEl.replaceChildren(
        h('span', {}, h('i', { 'aria-hidden': 'true' }, '✓'), T('{was} aus dem Luftbild übernommen', { was: zaehlsatz(n) })), // prettier-ignore
        h('button', { type: 'button', class: 'gp-fu-link', 'data-tu': 'ohneboden', onclick: () => (Z.ohneBoden(), waehle(null)) }, T('Weglassen')) // prettier-ignore
      );
    }
    // what is still uncertain comes along; how much that is, is known when everything has come
    // (where nobody asks about it in the panel, here is the way to go through it)
    let ungefragt = false;
    function mitkommt(n) {
      bleibt.replaceChildren(n.offen === 1 ? T('Das eine Unsichere kommt mit.') : T('Die {n} Unsicheren kommen mit.', { n: n.offen }), ...(ungefragt ? [' ', h('button', { type: 'button', class: 'gp-fu-link', 'data-tu': 'ansehen', onclick: () => weiterZu(true) }, T('Ansehen'))] : [])); // prettier-ignore
      bleibt.hidden = sucht || kommt || !n.offen;
    }
    function neu() {
      if (aus) return;
      if (wahl && !Z.ding(wahl)) wahl = null;
      TUER.plane();
      const n = Z.zaehle(),
        w = WERKZEUG.find(q => q[0] === werkzeug);
      zahlEl.textContent = !sucht ? zaehlsatz(n) : wahl ? T('Ich suche Bäume und Hecken …') : '';
      zeigeBoden();
      // one question at a time, while nothing else is chosen: whether there is a house where no map knows one, what stands along the border (nachfrage.js), which roof the house has, and the shed,
      // what the photo leaves uncertain (the card above, mitteKarte), where one goes into the garden (karte/tueren.js). All at once they were taller than a laptop's window
      // (while the photo is looked at, everything that does not hang on it can be done already: doors, roofs, a side of the border, a thing by hand)
      const frei = !wahl && !werkzeug,
        eine = FRAGEN.gewaehlt, // (a side of the border was clicked: that one alone)
        { ring, dach, klein } = frei ? FRAGEN.tafeln() : {},
        zweifel = frei && !sucht && !ausfall && !eine && n.offen > 0 && karteEl,
        Q = !frei ? [] : eine ? [['ringsum', ring]] : dreiFragen({ haus: !sucht && keinHaus(n), ringsum: !sucht && ring, dach, klein, zweifel, tuer: TUER.tafel() }), // prettier-ignore
        mitten = FRAGEN.mitten ? Q.findIndex(([name]) => name === 'klein') : -1;
      dran = !Q.length || eine ? 0 : mitten >= 0 ? mitten : dran % Q.length;
      jetzt = Q.length ? Q[dran][0] : '';
      ungefragt = !!zweifel && !Q.some(([name]) => name === 'zweifel');
      const q = Q.length ? Q[dran][1] : undefined,
        naechste = () => h('button', { type: 'button', class: 'gp-fu-link', 'data-tu': 'frage', onclick: () => (FRAGEN.mitten ? FRAGEN.zu(true) : dran++, neu()) }, T('Nächste Frage')); // prettier-ignore
      if (!schiebt) {
        const a = document.activeElement,
          feld = a && karteEl.contains(a) && a.dataset.feld;
        karteEl.replaceChildren(...mitteKarte(n, Q.length > 1 && q === karteEl && naechste()));
        if (feld) karteEl.querySelector(`[data-feld=${feld}]`)?.focus();
      }
      karteEl.hidden = !!q && q !== karteEl && !ausfall && !sucht;
      const N = [
        frei && FRAGEN.wort(),
        ...(q && q !== karteEl
          ? [
              q,
              Q.length > 1 && h('div', { class: 'gp-fr-n' }, T('Frage {n} von {alle}', { n: dran + 1, alle: Q.length }), naechste()), // prettier-ignore
              // (of when the photo is, and how high things were found to be: it stands in the card that is hidden now, and may be the only one there)
              !(zweifel && !ungefragt) && !ausfall && !sucht && stand(),
            ]
          : []),
      ].filter(Boolean);
      fragEl.replaceChildren(...N);
      fragEl.hidden = !N.length;
      for (const b of wz.children) b.setAttribute('aria-pressed', String(b.dataset.wz === werkzeug));
      // (how the chosen tool is used stands in the card above, unless that shows a thing or the search)
      const leise = !!w && (sucht || !!wahl);
      tipp.textContent = leise ? T(w[3]) : T('Fehlt etwas? Klick im Bild darauf.');
      tipp.classList.toggle('leise', leise);
      leiste.classList.toggle('gewaehlt', !!wahl);
      bZur.disabled = !Z.kann.zurueck;
      bVor.disabled = !Z.kann.vor;
      mitkommt(n);
      ebene.neu();
    }
    // No more than three questions in all, those that were answered counted, the most important first. What falls away is no loss: every door has its sign on the photo, and what is uncertain its „?“
    const DREI = 3,
      RANG = ['haus', 'ringsum', 'dach', 'klein', 'zweifel', 'tuer'],
      gestellt = new Set();
    function dreiFragen(offen) {
      const fertig = [...gestellt].filter(name => !offen[name]).length,
        L = RANG.filter(name => offen[name]).slice(0, Math.max(0, DREI - fertig));
      for (const name of L) gestellt.add(name);
      return L.map(name => [name, offen[name]]);
    }

    // ---------------- what one does ----------------
    const waehle = id => {
      wahl = id;
      ueber = null;
      TIPP.zu();
      TUER.zu();
      FRAGEN.zu();
      neu();
    };
    function weiterZu(anfang) {
      const d = wahl && Z.ding(wahl),
        L = lage(),
        p = d ? F.mitte(d) : L.vom([0, 0]);
      let id = Z.naechstes(p);
      // (the one that is chosen and still uncertain is not its own successor)
      if (!anfang && d && id === wahl) {
        const andere = Z.offen().filter(q => q.id !== wahl);
        id = andere.length ? andere.reduce((a, b) => (naeher(a, b, p) ? a : b)).id : null;
      }
      weiterBei(id);
    }
    function weiterBei(id) {
      if (id) hinsehen(id);
      else ((durch = true), zurueckblicken());
      waehle(id);
    }
    const naeher = (a, b, p) => Math.hypot(F.mitte(a)[0] - p[0], F.mitte(a)[1] - p[1]) <= Math.hypot(F.mitte(b)[0] - p[0], F.mitte(b)[1] - p[1]); // prettier-ignore
    function entscheide(was) {
      const d = wahl && Z.ding(wahl);
      if (!d) return;
      const m = F.mitte(d);
      if (was === 'ja') Z.ja(d.id);
      else Z.weg(d.id);
      if (werkzeug) return waehle(null);
      weiterBei(Z.naechstes(m));
    }
    function schritt(r) {
      if (strich) return void (strich.pop(), strich.length || (strich = null), neu());
      if (r < 0) Z.zurueck();
      else Z.vor();
      neu();
    }
    function nimm(w) {
      werkzeug = w;
      strich = geist = null;
      if (w) wahl = null;
      TIPP.zu();
      TIPP.schwebe(null);
      TUER.zu();
      FRAGEN.zu();
      zeigerForm();
      neu();
    }
    // the packet, with the photo and the heights among its sources
    function alsPaket() {
      const P = Z.paket();
      for (const n of [quelle, messung && messung.quelle])
        if (n && !(P.quellen || []).some(q => q.was === n.was && q.von === n.von))
          P.quellen = [...(P.quellen || []), n];
      return P;
    }
    function weiter() {
      if (strich) beende();
      const P = alsPaket();
      if (o.fertig) o.fertig(P);
      return P;
    }

    // ---------------- the tools ----------------
    // the crown that lies under a place of the photo; without a photo, or where nothing green is, one of the usual size
    function kroneBei(p, typ) {
      let k = null;
      try {
        k = bild && BAEUME.krone ? BAEUME.krone(bild, p[0], p[1], { typ }) : null;
        if (messung && messung.krone) k = messung.krone(p[0], p[1], typ, k);
      } catch {
        k = null;
      }
      const usual = F.groesse(typ).k;
      if (!k || !(k.krone > 0)) return { typ, x: p[0], y: p[1], krone: usual };
      if (typ === 'strauch' && k.krone > 4) return { typ, x: p[0], y: p[1], krone: usual };
      return { typ, x: k.x, y: k.y, krone: k.krone, ...(k.hoehe ? { hoehe: k.hoehe } : {}), ...(k.gemessen ? { gemessen: k.gemessen } : {}) }; // prettier-ignore
    }
    // the crown one sees at a place where nothing is marked | null. gesehen: as the search has come across it (under the moving mouse), and not one that was taken away here
    const PFLANZE = /^(baum|strauch)$/;
    function kroneDa(p, gesehen) {
      if (!bild || sucht || !BAEUME.krone) return null;
      let k = null;
      try {
        k = BAEUME.krone(bild, p[0], p[1], { gesehen });
        if (k && messung && messung.krone) k = { ...k, ...messung.krone(p[0], p[1], k.typ, k) };
      } catch {
        k = null;
      }
      if (!k || !(k.krone > 0)) return null;
      const d = {
        typ: k.typ,
        x: k.x,
        y: k.y,
        krone: k.krone,
        ...(k.gemessen && { hoehe: k.hoehe, gemessen: k.gemessen }),
      };
      if (gesehen && (Z.hier(d) || Z.entfernt.some(q => PFLANZE.test(q.typ) && Math.hypot(q.x - d.x, q.y - d.y) < 0.4 * d.krone + 0.5))) return null; // prettier-ignore
      return d;
    }
    const TIPP = TIPPEN.baue(karte, {
      krone: kroneDa,
      darf: p => GBFORM.abstand(G, p[0], p[1]) > -1.5,
      arten: WERKZEUG.filter(([id]) => /^(baum|strauch|hecke|schuppen)$/.test(id)),
      setze: d => ((wahl = Z.hier(d) || Z.setze(d)), TUER.zu(), FRAGEN.zu(), neu()),
      waehle(was, p) {
        // (a hedge is a line: its first point is there)
        if (was === 'hecke') (nimm(was), (strich = [fangen(p, lage()).p]));
        else wahl = Z.setze(was === 'schuppen' ? F.gebaeude(was, p[0], p[1], undefined, undefined, Z.winkel(p[0], p[1], false)) : kroneBei(p, was)); // prettier-ignore
        neu();
      },
      zurueck: () => ((wahl = null), Z.zurueck()),
      neu: () => neu(),
    });
    const fangen = (p, L) => Z.fang(p, 10 / L.mass) || { p, art: '' };
    const BAUT = { haus: 'wohnhaus', schuppen: 'schuppen' }; // tool → kind of building
    const neuerBau = (p, q) => {
      const was = BAUT[werkzeug],
        w = Z.winkel(p[0], p[1], was === 'wohnhaus');
      if (!q) return F.gebaeude(was, p[0], p[1], undefined, undefined, w);
      const a = (w * Math.PI) / 180,
        dx = q[0] - p[0],
        dy = q[1] - p[1],
        l = Math.max(0.8, Math.abs(dx * Math.cos(a) + dy * Math.sin(a))),
        t = Math.max(0.8, Math.abs(dy * Math.cos(a) - dx * Math.sin(a)));
      return F.gebaeude(was, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, l, t, w);
    };
    function beende() {
      const L = strich;
      strich = null;
      if (L && L.length > 1) wahl = Z.setze({ typ: werkzeug, linie: L });
      neu();
    }
    function geistBei(p, L) {
      if (linig(werkzeug)) return fangen(p, L);
      if (BAUT[werkzeug]) return { d: neuerBau(p) };
      return { d: kroneBei(p, werkzeug) };
    }

    // ---------------- the doors (karte/tueren.js) ----------------
    // those of the houses are always to be seen, that of a shed when it is chosen
    const fragbar = d => d.typ === 'haus' && !F.klein(d),
      TUER = TUEREN.baue(karte, {
        paket: () => Z.paket(),
        haeuser() {
          const H = Z.dinge.filter(fragbar).sort((a, b) => GBFORM.inhalt(b.grundriss) - GBFORM.inhalt(a.grundriss)),
            d = wahl && Z.ding(wahl);
          return [...H.slice(0, 5), ...(d && d.typ === 'haus' && !fragbar(d) ? [d] : [])];
        },
        fragbar,
        setze: (id, L) => (Z.tueren(id, L), neu()),
        neu,
        schild,
      });
    // the two questions of nachfrage.js: the roof only for a house nobody has true data of (those with „offen“ get theirs in the garden, daten/frisch.js)
    // … or whose official roof the photo and the houses beside it speak against (daten/dachprobe.js)
    const kennt = dach => !!dach && dach !== 'unbekannt',
      ohneDach = d => d && !kennt(d.dach) && !d.flaechen && !d.geaendert && !VORAB.offen(d),
      zweifel = d => d && d.quelle === 'lod2' && d.dachGeschaetzt && !d.geaendert,
      FRAGEN = NACHFRAGE.baue({
        Z,
        G,
        linien: (paket.umgebung && paket.umgebung.linien) || [],
        haus() {
          const [d] = Z.dinge.filter(fragbar).sort((a, b) => GBFORM.inhalt(b.grundriss) - GBFORM.inhalt(a.grundriss));
          return ohneDach(d) || zweifel(d) ? d : null;
        },
        // the largest small building on the map or the photo whose roof nobody has told; a garage or a carport, which is flat more often than not, after a shed half its size
        klein() {
          const L = Z.dinge.filter(d => KLEINDACH.klein(d) && !F.unsicher(d) && !d.geaendert && !d.dachGefragt && /^(basemap|osm|luftbild|hoehen)$/.test(d.quelle) && (d.dachGeschaetzt || !kennt(d.dach)) && !/wohn|ferien|buero|kirche/.test(d.funktion || '')), // prettier-ignore
            wert = d => GBFORM.inhalt(d.grundriss) * (/garage|carport|ueberdachung/.test(d.funktion || '') ? 0.5 : 1);
          return L.length ? L.reduce((a, b) => (wert(b) > wert(a) ? b : a)) : null;
        },
        hin: id => (id ? hinsehen(id, 44) : zurueckblicken()),
        neu,
      });
    // a side of the border under a place, where nothing else is meant (a meadow that ends there is not, and a hedge that is ticked in the question about the border means its side)
    const seiteBei = (p, L, id) => {
      const d = id && Z.ding(id),
        an = d && FRAGEN.angekreuzt().dinge.includes(d);
      return !werkzeug && !strich && (!d || an || d.typ === 'flaeche') ? 8 / L.mass + (an ? 2 : 0) : 0;
    };
    // the sign under the pointer (a finger needs more room), or a place on a wall: a plant or a fence in front of it is meant first
    const tuerBei = ev => (werkzeug || strich ? null : TUER.bei(ev.px, ev.e && ev.e.pointerType === 'touch' ? 9 : 3));
    function wandBei(p, L) {
      if (werkzeug || strich) return null;
      const d = Z.ding(Z.treffer(p[0], p[1], 6 / L.mass)[0]);
      return d && /baum|strauch|hecke|zaun|mauer/.test(d.typ) ? null : TUER.wand(p, 8 / L.mass);
    }
    // (a chosen house drawn by hand is moved by all of it: pulled it moves, a mere click on its wall is one for a door)
    const amHaus = g => g.teil === 'mitte' && Z.ding(wahl).typ === 'haus';

    // ---------------- the pointer ----------------
    const zeigerForm = f => (karte.el.style.cursor = f || (werkzeug ? 'crosshair' : ''));
    const FORM = { krone: 'ew-resize', mitte: 'move', punkt: 'grab', neu: 'copy', ecke: 'nwse-resize', dreh: 'grab' };
    const knopfBei = px => knoepfe.find(k => Math.hypot(px[0] - k.x, px[1] - k.y) <= k.r + 2);
    // the handle of the chosen thing under the pointer; with a tool in the hand its middle is free for the next one
    function griffBei(p, L) {
      const d = wahl && Z.ding(wahl);
      if (!d) return null;
      const g = F.griff(d, p[0], p[1], 9 / L.mass, drehAb(d, L));
      if (!g || (g.teil === 'mitte' && (werkzeug || (d.typ === 'haus' && !F.formbar(d))))) return null;
      return g;
    }
    function runter(ev, p, L) {
      if (ev.e && ev.e.button) return false;
      const k = knopfBei(ev.px);
      if (k) return ((zieh = { teil: 'knopf', was: k.was, id: k.id, px: ev.px }), true);
      const t = tuerBei(ev);
      if (t) {
        zieh = { teil: 'tuer', t, war: TUER.offen, px: ev.px };
        TUER.fasse(t);
        ebene.neu();
        return true;
      }
      const g = !strich && griffBei(p, L);
      if (g) {
        zieh = { ...g, d: Z.ding(wahl), p, px: ev.px };
        Z.fasse();
        return true;
      }
      if (werkzeug) {
        zieh = { teil: linig(werkzeug) ? 'strich' : 'setzen', p, px: ev.px };
        if (!linig(werkzeug)) geist = geistBei(p, L);
        ebene.neu();
        return true;
      }
      druck = { px: ev.px };
      return false;
    }
    function ziehe(ev, p, L) {
      const z = zieh,
        d = z.d;
      if (!z.bewegt && Math.hypot(ev.px[0] - z.px[0], ev.px[1] - z.px[1]) < 4) return;
      z.bewegt = true;
      if (z.teil === 'tuer') return (TUER.zieh(p), ebene.neu());
      const dx = p[0] - z.p[0],
        dy = p[1] - z.p[1];
      if (z.teil === 'krone') {
        const r0 = Math.hypot(z.p[0] - d.x, z.p[1] - d.y),
          r = Math.hypot(p[0] - d.x, p[1] - d.y);
        Z.ersetze(d.id, F.mitKrone(d, 2 * (d.krone / 2 + r - r0)));
      } else if (z.teil === 'mitte') Z.ersetze(d.id, F.verschoben(d, dx, dy));
      else if (z.teil === 'punkt') Z.ersetze(d.id, F.mitPunkt(d, z.i, fangen(p, L).p));
      else if (z.teil === 'neu') Z.ersetze(d.id, F.punktDazu(d, z.i, fangen(p, L).p));
      else if (z.teil === 'ecke') Z.ersetze(d.id, F.mitEcke(d, z.i, p));
      else if (z.teil === 'dreh') {
        const m = F.mitte(d),
          w = q => Math.atan2(q[1] - m[1], q[0] - m[0]);
        Z.ersetze(d.id, F.gedreht(d, ((w(p) - w(z.p)) * 180) / Math.PI));
      } else if (z.teil === 'setzen') {
        geist = BAUT[werkzeug] ? { d: neuerBau(z.p, p) } : { d: { typ: werkzeug, x: z.p[0], y: z.p[1], krone: Math.max(0.5, Math.round(20 * Math.hypot(dx, dy)) / 10) } }; // prettier-ignore
      } else if (z.teil === 'strich' && !strich) {
        const a = fangen(z.p, L);
        strich = [a.p];
        z.gerade = true;
        waehle(null);
      }
      if (d) mitziehen();
      if (d && d.typ === 'haus') TUER.plane();
      ebene.neu();
    }
    function hochUnd(ev, p, L) {
      let z = zieh;
      zieh = null;
      if (z.d && werkzeug && !z.bewegt && z.d.typ !== 'haus') {
        // a click on a handle of what was set just now is one for the next thing
        Z.lasse(true);
        z = { teil: linig(werkzeug) ? 'strich' : 'setzen' };
        if (z.teil === 'setzen') geist = geistBei(p, L);
      }
      if (z.teil === 'tuer') {
        TUER.los();
        if (z.bewegt) return neu();
        if (wahl && wahl !== z.t.id) waehle(null);
        return z.war ? neu() : TUER.frage(z.t); // (a second click on it closes the choice)
      }
      if (z.teil === 'knopf') {
        const k = knopfBei(ev.px);
        if (!k || k.was !== z.was || k.id !== z.id) return;
        if (!k.id) return entscheide(z.was);
        Z.weg(k.id);
        ueber = null;
        return neu();
      }
      if (z.teil === 'setzen') {
        const d = geist && geist.d,
          da = d && !z.bewegt && d.krone && Z.hier(d);
        geist = null;
        if (da) {
          // a click on what is there already says yes to it, and what it is
          if (F.unsicher(Z.ding(da)) && Z.ding(da).typ !== d.typ) Z.andersrum(da);
          else Z.ja(da);
          wahl = da;
        } else if (d) wahl = Z.setze(d);
        if (werkzeug === 'haus') werkzeug = null; // (one builds one, and then moves it into place)
        return neu();
      }
      if (z.teil === 'strich') {
        const q = fangen(p, L).p;
        if (z.gerade) {
          strich.push(q);
          return beende();
        }
        const l = strich && strich[strich.length - 1];
        if (l && Math.hypot(l[0] - q[0], l[1] - q[1]) * L.mass < 9) return strich.length > 1 ? beende() : undefined;
        if (!strich) ((strich = []), (wahl = null));
        strich.push(q);
        return neu();
      }
      Z.lasse();
      if (!z.bewegt && z.teil === 'mitte') {
        const w = amHaus(z) && wandBei(p, L);
        if (w) return (waehle(null), TUER.frage(w));
        // a click on what is chosen already: what else lies there?
        const T1 = Z.treffer(p[0], p[1], 6 / L.mass),
          i = T1.indexOf(wahl);
        if (T1.length > 1) return waehle(T1[(i + 1) % T1.length]);
      }
      neu();
    }
    let warteGeist = 0,
      pause = 0;
    function schwebe(ev, p, L) {
      if (werkzeug) {
        const g = knopfBei(ev.px) ? null : !strich && griffBei(p, L);
        zeigerForm(g ? FORM[g.teil] : '');
        if (linig(werkzeug)) geist = fangen(p, L);
        else if (g) warteGeist = geist = void clearTimeout(warteGeist);
        else {
          // reading a crown out of the photo takes a moment: for the place where the pointer is then, and never more than a quarter of the time
          if (!warteGeist)
            warteGeist = setTimeout(() => {
              warteGeist = 0;
              if (aus || !werkzeug || linig(werkzeug) || zieh || !zeiger) return;
              const t = performance.now();
              geist = geistBei(zeiger, lage());
              pause = Math.min(400, 3 * (performance.now() - t));
              ebene.neu();
            }, pause);
          return;
        }
        ebene.neu();
        return;
      }
      const k = knopfBei(ev.px),
        t = !k && tuerBei(ev),
        g = !t && griffBei(p, L),
        w = !k && !t && (!g || amHaus(g)) && !TUER.offen && wandBei(p, L),
        da = (!t && !w && Z.treffer(p[0], p[1], 6 / L.mass)[0]) || null,
        // (on the way to its ✕ the thing stays meant)
        weg = knoepfe.find(q => q.id && Math.hypot(ev.px[0] - q.x, ev.px[1] - q.y) < 26),
        id = k && k.id ? k.id : da || (weg && !g && !t ? weg.id : null);
      const s = !k && !t && !g && !w && seiteBei(p, L, id),
        rand = FRAGEN.schwebe(s ? p : null, s),
        frei = !k && !t && !g && !w && !id && !FRAGEN.ueber && !TUER.offen && (!ev.e || ev.e.pointerType !== 'touch');
      const anders = [TUER.schwebe(t || w || null), rand, TIPP.schwebe(frei ? p : null)].some(Boolean);
      zeigerForm(
        k ? 'pointer' : t ? 'grab' : g && !w ? FORM[g.teil] : w || id || FRAGEN.ueber || TIPP.unter ? 'pointer' : ''
      );
      if (id !== ueber || anders) {
        if (id !== ueber) kamher = [ev.px[0] + 15, ev.px[1] - 15];
        ueber = id;
        ebene.neu();
      }
    }
    function maus(ev) {
      if (aus) return false;
      if (!ev || !ev.px) return false;
      const L = lage(),
        p = L.vom(ev.px);
      if (ev.typ !== 'wheel') zeiger = p;
      if (ev.typ === 'pointerdown') return runter(ev, p, L);
      if (ev.typ === 'pointermove') {
        if (zieh) return (ziehe(ev, p, L), true);
        if (ev.e && ev.e.buttons) return false; // (the map is being dragged)
        schwebe(ev, p, L);
        return !!werkzeug;
      }
      if (ev.typ === 'pointerup') {
        if (zieh) return (hochUnd(ev, p, L), true);
        const d = druck;
        druck = null;
        if (d && Math.hypot(ev.px[0] - d.px[0], ev.px[1] - d.px[1]) < 5) {
          const w = !TUER.offen && wandBei(p, L),
            id = Z.treffer(p[0], p[1], 6 / L.mass)[0] || null,
            s = !w && seiteBei(p, L, id);
          if (s && FRAGEN.klick(p, ev.e && ev.e.pointerType === 'touch' ? 1.6 * s : s))
            ((wahl = ueber = null), TIPP.zu(), TUER.zu(), neu());
          // (a choice that stands open is closed by a click beside it, and nothing else)
          else if (w || id || sucht || TUER.offen || FRAGEN.gewaehlt || !TIPP.klick(p, !!wahl)) {
            waehle(w ? null : id);
            if (w) TUER.frage(w);
          }
        }
        return false;
      }
      if (ev.typ === 'dblclick') {
        if (TIPP.doppelt()) return false; // (it meant the map)
        if (tuerBei(ev) || TUER.offen) return true;
        if (werkzeug && linig(werkzeug) && strich && strich.length === 1 && werkzeug !== 'weg') {
          const s = Z.seite(p, 14 / L.mass);
          if (s) ((strich = s), beende());
        }
        // … on a point of the chosen line: the point goes
        const d = !werkzeug && wahl && Z.ding(wahl),
          g = d && d.linie && griffBei(p, L);
        if (g && g.teil === 'punkt') (Z.ersetze(wahl, F.punktWeg(d, g.i)), neu());
        return !!werkzeug || !!wahl;
      }
      return false;
    }

    // ---------------- keys ----------------
    function tasten(e) {
      if (aus || !leiste.isConnected || !leiste.getClientRects().length) return;
      const t = e.target;
      if (t && t.closest && t.closest('textarea, select, [contenteditable], input:not([type=range])')) return;
      const strg = e.ctrlKey || e.metaKey,
        fertig = () => e.preventDefault();
      if (zieh && e.key !== 'Escape') return; // (one thing at a time)
      if (strg && e.key.toLowerCase() === 'z') return (fertig(), schritt(e.shiftKey ? 1 : -1));
      if (strg && e.key.toLowerCase() === 'y') return (fertig(), schritt(1));
      if (strg || e.altKey) return;
      if (TIPP.taste(e)) return fertig();
      if (!(t && t.closest && t.closest('button, a')) && TUER.taste(e)) return fertig();
      if (e.key === 'Enter') {
        // (a button reached with the keyboard does its own work)
        if (t && t.closest && t.closest('button, a')) return;
        if (strich) (fertig(), beende());
        else if (wahl) (fertig(), entscheide('ja'));
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (strich) (fertig(), schritt(-1));
        else if (wahl) (fertig(), entscheide('weg'));
      } else if (e.key === 'Escape') {
        if (zieh) {
          // … in the middle of a drag: as it was before it
          if (zieh.d) Z.lasse(true);
          if (zieh.teil === 'tuer') TUER.los(true);
          zieh = strich = geist = null;
          neu();
        } else if (strich) ((strich = null), neu());
        else if (werkzeug) nimm(null);
        else if (wahl) waehle(null);
        else if (FRAGEN.zu(true)) neu();
        else return;
        fertig();
      } else if (wahl && /^Arrow/.test(e.key) && !(t && t.type === 'range')) {
        const d = Z.ding(wahl),
          m = e.shiftKey ? 1 : 0.1;
        if (d.typ === 'haus' && !F.formbar(d)) return;
        fertig();
        Z.ersetze(wahl, F.verschoben(d, { ArrowLeft: -m, ArrowRight: m }[e.key] || 0, { ArrowDown: -m, ArrowUp: m }[e.key] || 0)); // prettier-ignore
        neu();
      }
    }
    document.addEventListener('keydown', tasten);

    // ---------------- looking at the photo ----------------
    const atem = () => new Promise(r => setTimeout(r, 40)), // (the page shows what it is doing before it is busy)
      monat = s => +(/^\d{4}-(\d\d)/.exec(String(s || '')) || [])[1] || undefined;
    const hoechstens = (p, s) => Promise.race([p, new Promise(r => setTimeout(r, s * 1000, null))]);
    async function suche() {
      if (sucht && !erste) return;
      const foto = erste && o.foto; // (asked for already, while the services were)
      erste = false;
      sucht = true;
      spaeter = null;
      ausfall = '';
      neu();
      const F0 = o.bild ? { bild: o.bild } : foto || fotografiere(karte, paket);
      try {
        bild = await hoechstens(Promise.resolve(F0.bild), WARTE);
        if (!bild && !o.finde) throw new Error('no picture');
        const cir = !bild ? null : bild.infrarot || (F0.rot && ((await hoechstens(F0.rot, ROT)) || {}).data);
        await atem();
        if (aus) return;
        const haeuser = [...Z.haeuser(), ...((paket.umgebung && paket.umgebung.haeuser) || []).filter(d => d.grundriss)],
          D = await (o.finde || BAEUME.finde)(bild, { infrarot: cir, monat: o.monat || monat(bild && bild.stand), grenze: G, haeuser }); // prettier-ignore
        if (aus) return;
        Z.finde(D);
        nochmal(D && D.spaeter);
        kahl = !!(D && D.kahl);
        messung = D && D.quelle ? D : null;
        const q = bild && bild.quelle;
        if (q)
          quelle = typeof q === 'object' ? { ...q, was: q.was || 'Luftbild' } : { was: 'Luftbild', von: String(q) };
      } catch (e) {
        if (aus) return;
        ausfall = T('Das Luftbild ließ sich nicht lesen. Setz Bäume, Hecken und Wege einfach selbst.');
        console.info('planer: no photo to look at:', String((e && e.message) || e));
      }
      sucht = false;
      neu();
    }

    // yards, ways and sheds take a moment longer than trees and hedges: they come to what is there already (o.finde gives its list a promise along, .spaeter)
    function nochmal(p) {
      spaeter = p || null;
      if (p)
        p.then(L => {
          if (aus || p !== spaeter) return;
          spaeter = null;
          Z.boden(L);
          neu();
        });
    }

    const ebene = karte.schicht({ male, maus });
    alles();
    const gesucht = suche();
    return {
      paket: alsPaket,
      gemerkt: TUER.gemerkt,
      gesucht,
      suche,
      dazu(spaeter) {
        if (aus) return;
        Z.dazu(spaeter);
        neu();
      },
      notiz(satz, laeuft) {
        kommt = !!satz && !!laeuft;
        notizEl.hidden = !satz;
        notizEl.classList.toggle('laeuft', kommt);
        notizEl.textContent = satz || '';
        mitkommt(Z.zaehle());
      },
      neu,
      waehle, // (for tests, and for whoever wants to point at something)
      zustand: () => ({ wahl, werkzeug, sucht, spaeter: !!spaeter, ausfall, strich: strich && strich.slice(), dinge: Z.dinge, aussen: Z.aussen, knoepfe: knoepfe.slice(), tueren: TUER.zustand(), fragen: FRAGEN.zustand(), auf: lage().auf, mass: lage().mass }), // prettier-ignore
      weg() {
        aus = true;
        clearTimeout(warteGeist);
        document.removeEventListener('keydown', tasten);
        TIPP.zu();
        TUER.weg();
        ebene.weg();
        karte.el.style.cursor = '';
        el.replaceChildren();
      },
    };
  }
  return { baue, foto: fotografiere, stil };
})();
