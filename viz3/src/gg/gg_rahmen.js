// ===================== Garten gestalten – the workplace of the garden mode (GG) =====================
// Falko, 3.12.2026: „die Bedienung muss einfacher werden … enorm nützlich … und praktisch“ (docs/plans/plan_garten_gestalten.md).
// One workplace instead of five tools: a slim bar on top (drafts, one undo and redo for everything, the cost and the hints of the whole
// plan, lists), the library on the left (gg/gg_bibliothek.js: one catalogue for buildings, equipment, areas, hedges and plants), the
// properties on the right (gg/gg_eigenschaften.js: only when something is chosen), the lever of the views at the bottom: Plan ·
// Vogelblick · Zu Fuß. It sits on the controllers that exist – GBAU (gbau/gb_modus.js: things, drafts, adviser, lists) and GPLAN
// (gplan/gplan.js: plants) – and replaces their bar and windows while the mode is on; `?gartenalt=1` keeps the old ones, and so do
// narrow screens (the phone's layout comes later) and tests (webdriver without `?gg`).
// Other modules never import this one: they register through `window.GGQ` (docs/plans/auftraege/garten-gemeinsam.md, the contract).
import { $, QS, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { markDirty, whenLoaded } from '../core/assets.js';
import { rectCorners } from '../core/geo.js';
import { MOTION } from '../render/render.js';
import { P } from '../game/walkable.js';
import { HUD } from '../game/hud.js';
import { toast } from '../audio/audio.js';
import { SITEPLAN } from '../world/siteplan.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBHINWEIS } from '../gbau/gb_hinweis_rein.js'; // V48
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBEINKAUF } from '../gbau/gb_einkauf.js'; // planer-pruefer
import { GBBLATT } from '../gbau/gb_blatt.js'; // planer-pruefer
import { GBPROJ } from '../gbau/gb_projekte.js'; // planer-pruefer
import { GBUMBAU } from '../gbau/gb_umbau.js';
import { GBUMBAUREIN } from '../gbau/gb_umbau_rein.js';
import { GGORD } from './gg_ordnung.js';
import { GGDATEN } from './gg_dinge_daten.js';
import { GGTEILE } from './gg_teile.js';
import { GGFREIN } from './gg_fenster_rein.js';
import { GGFINGER } from './gg_finger.js';
import { GGDAUMEN } from './gg_daumen.js';
import { FUNKTIONEN } from '../grund/funktionen.js';

export const GG = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const eur = v => (Math.round(v / 10) * 10).toLocaleString('de-DE') + ' €';
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  const IC = {
    menu: '<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/>',
    undo: '<path d="M5 6h5a3.5 3.5 0 0 1 0 7H6"/><path d="M7.5 3.5 5 6l2.5 2.5"/>',
    redo: '<path d="M11 6H6a3.5 3.5 0 0 0 0 7h4"/><path d="M8.5 3.5 11 6 8.5 8.5"/>',
    plan: '<rect x="2" y="2" width="12" height="12" rx="1.5"/><path d="M2 7h12M7 2v12"/>',
    vogel: '<path d="M8 2l6 3v6l-6 3-6-3V5z"/><path d="M2 5l6 3 6-3M8 8v6"/>',
    fuss: '<circle cx="8" cy="3" r="1.6"/><path d="M8 5v5M8 6.5 5 8.5M8 6.5l3 1.5M8 10l-2.5 4M8 10l2.5 4"/>',
    warn: '<path d="M8 2l6.5 11.5h-13z"/><path d="M8 6.5V10M8 11.8v.2"/>',
    handy: '<rect x="4.4" y="1.6" width="7.2" height="12.8" rx="1.6"/><path d="M7.200 12.200h1.600"/>', // V60
    check: '<path d="M3 8.5 6.5 12 13 4.5"/>',
    werk: '<rect x="2.2" y="2.2" width="4.8" height="4.8" rx="1.2"/><rect x="9" y="2.2" width="4.8" height="4.8" rx="1.2"/><rect x="2.2" y="9" width="4.8" height="4.8" rx="1.2"/><path d="M11.4 9v4.8M9 11.4h4.8"/>',
    list: '<path d="M5.5 4h8M5.5 8h8M5.5 12h8"/><circle cx="2.8" cy="4" r=".6"/><circle cx="2.8" cy="8" r=".6"/><circle cx="2.8" cy="12" r=".6"/>',
    clock: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>',
    plus: '<path d="M8 3v10M3 8h10"/>',
    minus: '<path d="M3 8h10"/>',
    x: '<path d="M4 4l8 8M12 4l-8 8"/>',
    search: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14"/>',
    trash: '<path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/>',
    copy: '<rect x="5" y="5" width="8" height="8" rx="1.2"/><path d="M3 10.5V3.8a.8.8 0 0 1 .8-.8h6.7"/>',
    rotl: '<path d="M3 8a5 5 0 1 0 1.6-3.7"/><path d="M3 2.5v3h3"/>',
    rotr: '<path d="M13 8a5 5 0 1 1-1.6-3.7"/><path d="M13 2.5v3h-3"/>',
    door: '<path d="M4 14V2.5h7V14M3 14h10"/><circle cx="9.2" cy="8.5" r=".6"/>',
    eye: '<path d="M1.5 8s2.5-4.5 6.5-4.5S14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>',
    zoom: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14M7 5v4M5 7h4"/>',
    left: '<path d="M10 3 5 8l5 5"/>',
    right: '<path d="M6 3l5 5-5 5"/>',
    haus: '<path d="M2.5 8 8 3l5.5 5M4 7v6h8V7"/><path d="M7 13v-3h2v3"/>',
    baum: '<circle cx="8" cy="6" r="4.2"/><path d="M8 10.2V14.5M6 14.5h4"/>',
    blatt:
      '<path d="M2.8 13.2C2.300 6.200 6.400 2.800 13.300 2.700c.3 6.900-3.300 10.900-9 10.300"/><path d="M2.800 13.200 8.800 7.200"/>', // natur-geniessen
    // garten-bestand (V20t): the small things of today
    stuhl: '<path d="M5 2.5V14M5 9h6v5"/>',
    flaeche: '<rect x="2.5" y="4" width="11" height="8" rx="1"/><path d="M6.2 4v8M9.8 4v8M2.5 8h11"/>',
    holz: '<circle cx="5" cy="11" r="2.2"/><circle cx="11" cy="11" r="2.2"/><circle cx="8" cy="6.6" r="2.2"/>',
    zaun: '<path d="M3.5 14V5l1.2-2L6 5v9M10 14V5l1.2-2 1.3 2v9M2 7.5h12M2 11h12"/>',
    weg: '<ellipse cx="4.5" cy="12" rx="2" ry="1.3"/><ellipse cx="8" cy="8" rx="2" ry="1.3"/><ellipse cx="11.5" cy="4" rx="2" ry="1.3"/>',
    idee: '<path d="M5.6 11.200a4.600 4.600 0 1 1 4.800 0v1.200H5.600z"/><path d="M6.400 14.300h3.200"/>', // v43-vor
    stil: '<circle cx="8" cy="8" r="6"/><circle cx="5.5" cy="6.5" r=".8"/><circle cx="8.5" cy="5" r=".8"/><circle cx="11" cy="7.5" r=".8"/>',
  };
  const ic = (n, s = 15) =>
    `<svg class="gg-ic" width="${s}" height="${s}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;
  const VIEW = { plan: 'plan', '3d': 'vogel', walk: 'fuss' },
    VBACK = { plan: 'plan', vogel: '3d', fuss: 'walk' },
    VNAME = { plan: 'Plan', vogel: 'Vogelblick', fuss: 'Zu Fuß' };
  const G = {
    on: false,
    sel: null,
    armiert: null,
    regale: [],
    teile: [],
    knoepfe: [],
    werkzeuge: [],
    tasten: [],
    melden: [], // natur-menue: the windows of the modules (GG.melde)
    hist: [],
    redo: [],
    busy: false,
    pop: null,
    el: {},
    html: {},
    hin: null,
    neuT: 0,
    plan: null, // the plan's last centre and zoom
    fuss: null, // where the walker stood last
    last: { bau: 0, pfl: -1 },
  };
  // (the planner for any garden is a page like others: there the Tab key goes from button to button, for whoever uses no mouse; in this garden it changes the view)
  const JEDER = !!window.GRUNDSTUECK;
  // The new workplace is on for people at a desk and where it speaks to fingers (the planner); other phones keep the old windows, and so do the tests of those.
  // v25-menue (lead, 23.12.2026: a laptop's window pulled narrow showed the old windows): with a mouse or a trackpad from 640 × 460 on – the library waits
  // folded there (gg/gg_bibliothek.js), the bar and the lever show signs instead of words
  const maus = () => !!(window.matchMedia && window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches);
  const enabled = () =>
    !QS.has('gartenalt') &&
    (!navigator.webdriver || QS.has('gg')) &&
    (QS.has('gg') || GGFREIN.passt(window.innerWidth, window.innerHeight, maus(), GGFINGER.an()));
  const byOrder = (a, b) => (a.order || 50) - (b.order || 50);
  const put = (L, o) => {
    if (!o || !o.id) return o;
    const i = L.findIndex(e => e.id === o.id);
    if (i >= 0) L[i] = o;
    else L.push(o);
    L.sort(byOrder);
    neu();
    return o;
  };
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.error('GG', e);
      return d;
    }
  };
  // ---------------- garten-klar: what is folded away stays so (fold-outs of the properties, groups of the library) ----------------
  // One small record for the whole workplace, kept between visits: { v: 1, f: { '<id>': open? } } – a fold-out not in it has the
  // default its owner gives. (The lead enters the key in core/save.js; until then it is registered here, with the same check.)
  const KLAR_KEY = 'pav-gg-klar-v1';
  const klarOk = v =>
    v === null ||
    (!!v && v.v === 1 && !!v.f && typeof v.f === 'object' && !Array.isArray(v.f) && Object.keys(v.f).length <= 200);
  if (!SAVE.keys().some(k => k.key === KLAR_KEY))
    SAVE.key(KLAR_KEY, { owner: 'Garten gestalten: was aufgeklappt ist', kind: 'json', def: null, check: klarOk });
  let FALT = null;
  function faltAlle() {
    if (FALT) return FALT;
    FALT = {};
    const v = safe(() => SAVE.get(KLAR_KEY), null);
    if (v && klarOk(v))
      for (const [k, o] of Object.entries(v.f)) if (typeof o === 'boolean' && k.length <= 80) FALT[k] = o;
    return FALT;
  }
  const falt = {
    offen(id, def) {
      const F = faltAlle();
      return id in F ? F[id] : !!def;
    },
    setze(id, v) {
      const F = faltAlle();
      if (!id || F[id] === !!v) return;
      F[id] = !!v;
      const ks = Object.keys(F);
      if (ks.length > 160) delete F[ks[0]];
      safe(() => SAVE.set(KLAR_KEY, { v: 1, f: F }));
    },
  };
  // ---------------- garten-klar: the small „?“ – the handful of gestures and keys of the view shown, on demand ----------------
  // (since 1.1.2027 the second page of „So geht's“, grund/zeigen/zeigen.js: clips come first)
  // A line: { id, order, ansicht: ['plan' | 'vogel' | 'fuss'] (none: every view), was: a word or two, wie: one short line (HTML of the
  // module itself – keys as <span class="gg-key">) }. A module that owns a gesture gives its own line with the same id (GG.hilfe.zeile).
  const HILFE = [],
    zeigt = () => !!(window.GGZEIG && window.GGZEIG.offen);
  const T = t => `<span class="gg-key">${t}</span>`;
  function hilfeZeile(o) {
    if (!o || !o.id || !o.was) return;
    const i = HILFE.findIndex(q => q.id === o.id);
    if (i >= 0) HILFE[i] = o;
    else HILFE.push(o);
    HILFE.sort(byOrder);
  }
  // (natur-ordnung: at most twelve lines, so that nothing scrolls – what is a tool has its sentence in the window „Werkzeuge“ and gives way first)
  const hilfeZeilen = v => {
    // (natur-menue: what the hands do first, the lines of the tools after it, whatever order they gave themselves)
    const wz = z => (GGORD.WERKZEUG[z.id] || GGORD.REITER[z.id] ? 1 : 0),
      da = HILFE.filter(z => !z.ansicht || z.ansicht.includes(v)).sort((a, b) => wz(a) - wz(b)),
      L = GGFINGER.an() ? GGFINGER.zeilen(da) : da;
    for (let i = L.length - 1; i >= 0 && L.length > 12; i--) if (wz(L[i])) L.splice(i, 1);
    return L;
  };
  for (const z of [
    {
      id: 'setzen',
      order: 10,
      ansicht: ['plan'],
      was: 'Setzen',
      wie: 'Karte links anklicken, dann in den Plan klicken. „6 Arten“ zeigt andere Ausführungen.', // v26-menue
      finger: 'Karte antippen, dann in den Plan tippen. „6 Arten“ zeigt andere Ausführungen.',
    },
    {
      id: 'setzen-vogel',
      order: 10,
      ansicht: ['vogel'],
      was: 'Setzen',
      wie: `Karte links anklicken, dann in den Garten. ${T('R')} dreht vorher. „6 Arten“: andere Ausführungen.`, // v26-menue: one line
      finger: 'Karte antippen, dann in den Garten tippen. „Drehen“ unten dreht vorher.',
    },
    {
      id: 'setzen-fuss',
      order: 10,
      ansicht: ['fuss'],
      was: 'Setzen',
      wie: `Eine Karte links wählen: Das Ding folgt dem Zeiger. Klick setzt es, ${T('R')} dreht, ${T('Q')} legt weg.`,
      finger: 'In der Bibliothek etwas wählen: Es steht, wohin du schaust. Tippen setzt es.',
    },
    {
      id: 'abstecken',
      order: 15,
      ansicht: ['vogel', 'fuss'],
      was: 'Abstecken',
      wie: 'Flächen, Hecken, Zäune und Wege: ein Klick für den Anfang, einer für das Ende.',
      finger: 'Flächen, Hecken, Zäune und Wege: Punkt für Punkt tippen, dann „Fertig“ unten.',
    },
    {
      id: 'verschieben',
      order: 20,
      ansicht: ['plan', 'vogel'],
      was: 'Verschieben',
      wie: `Erst anklicken, dann ziehen, Großes am Kreuz. Pfeiltasten: 10 cm, mit ${T('Umschalt')} 1 m.`,
      finger: 'Erst antippen, dann ziehen, Großes am Kreuz.',
    },
    {
      id: 'verschieben-fuss',
      order: 20,
      ansicht: ['fuss'],
      was: 'Umstellen',
      wie: 'Erst anklicken, dann ziehen.', // (gg/gg_zufuss.js says it in full)
      finger: 'Antippen, dann „Umstellen“.',
    },
    {
      id: 'drehen',
      order: 30,
      ansicht: ['plan', 'vogel'],
      was: 'Drehen',
      wie: `${T('R')} dreht das Gewählte um 15°, ${T('Umschalt')} + ${T('R')} zurück.`,
      finger: 'Das Gewählte am Ring drehen.',
    },
    {
      id: 'kopie',
      order: 40,
      ansicht: ['plan', 'vogel'],
      was: 'Kopie, Löschen',
      wie: `${T('Strg')} + ${T('D')} · ${T('Entf')}`,
      finger: '',
    },
    {
      id: 'zurueck',
      order: 50,
      was: 'Rückgängig',
      wie: `${T('Strg')} + ${T('Z')}, wiederholen ${T('Strg')} + ${T('Y')} – oder die Pfeile oben.`,
      finger: 'Der Pfeil oben nimmt den letzten Schritt zurück.',
    },
    {
      id: 'ausschnitt',
      order: 60,
      ansicht: ['plan'],
      was: 'Ausschnitt',
      wie: 'Auf freier Fläche ziehen verschiebt den Plan, das Mausrad zoomt.',
      finger: 'Auf freier Fläche ziehen verschiebt den Plan, zwei Finger zoomen.',
    },
    {
      id: 'blick',
      order: 60,
      ansicht: ['vogel'],
      was: 'Blick',
      wie: 'Ziehen dreht den Blick. Zwei Finger am Trackpad drehen und zoomen, das Mausrad zoomt.',
      finger: 'Ein Finger dreht den Blick, zwei Finger schieben ihn und zoomen.',
    },
    {
      id: 'gehen',
      order: 60,
      ansicht: ['fuss'],
      was: 'Gehen',
      wie: `Pfeiltasten oder ${T('W')} ${T('A')} ${T('S')} ${T('D')}, Doppelklick auf den Boden bringt dich hin. Umsehen: ziehen oder zwei Finger am Trackpad.`,
      finger: 'Der Kreis unten links geht, Wischen schaut sich um.',
    },
    {
      id: 'augen',
      order: 61,
      ansicht: ['fuss'],
      was: 'Eigene Augen',
      wie: `${T('V')} wechselt zwischen eigenen Augen und Figur. ${T('H')} vergleicht mit heute.`,
      finger: '',
    },
    {
      id: 'ansicht',
      order: 70,
      was: 'Ansicht',
      wie: `${T('Tab')} ${JEDER ? 'geht von Knopf zu Knopf, Enter drückt ihn' : 'wechselt Plan · Vogelblick · Zu Fuß'}. ${T('G')} zeigt nur den Garten, noch einmal ${T('G')} die Menüs.`,
      finger: 'Unten: Plan, Vogelblick, zu Fuß. Das Auge zeigt nur den Garten.',
    },
    // (the search has its key on it in the library: no line of its own here, the window stays short – V23a)
    {
      id: 'werkzeuge',
      order: 88,
      was: 'Werkzeuge',
      wie: 'Oben: messen, Sonne, Projekte, Gäste … – oder den Namen links in die Suche tippen.',
      finger: 'Oben: messen, Sonne, Projekte, Gäste … – oder den Namen in die Suche tippen.',
    },
    {
      id: 'kosten',
      order: 90,
      was: 'Kosten, Listen',
      wie: 'Oben rechts: die Summe des Plans, was der Berater sagt, „Plan & Listen“.',
    },
    {
      id: 'sichern',
      order: 95,
      was: 'Speichern',
      wie: 'Alles bleibt von selbst erhalten. Als Datei: oben das Plus neben den Entwürfen.',
      finger: 'Alles bleibt von selbst erhalten. Als Datei: oben der runde Knopf mit dem Buchstaben.',
    },
  ])
    hilfeZeile(z);
  // ---------------- selection and what is armed ----------------
  function setSel(s) {
    if (s && GBAU.geprobt) return; // v43-vor: a proposal is looked at, not worked on – it is kept first (gg/gg_vor.js)
    const same = (G.sel && s && G.sel.art === s.art && G.sel.id === s.id) || (!G.sel && !s);
    G.sel = s;
    if (!same) KERN.emit('gg:auswahl', s ? { art: s.art, id: s.id } : { art: null, id: null });
    neu();
  }
  // the two planners each keep their own selection; the workplace has one: whichever changed last wins, the other lets go
  function syncSel() {
    if (!G.on) return;
    const b = GBAU.ui.sel || 0,
      p = GPLAN.ui ? GPLAN.ui.sel : -1,
      nb = b !== G.last.bau,
      np = p !== G.last.pfl;
    G.last.bau = b;
    G.last.pfl = p;
    if (nb && b) {
      if (p >= 0) {
        G.last.pfl = -1;
        GPLAN.select(-1);
      }
      return setSel({ art: 'bau', id: b });
    }
    if (np && p >= 0) {
      if (b) {
        G.last.bau = 0;
        GBAU.select(0);
      }
      return setSel({ art: 'pflanze', id: p });
    }
    if (G.sel && G.sel.art === 'bau' && !b) return setSel(p >= 0 ? { art: 'pflanze', id: p } : null);
    if (G.sel && G.sel.art === 'pflanze' && p < 0) return setSel(b ? { art: 'bau', id: b } : null);
    neu();
  }
  function waehle(art, id) {
    if (art === 'bau') return void GBAU.select(id);
    if (art === 'pflanze') return void GPLAN.select(id);
    if (GBAU.ui.sel) GBAU.select(0);
    if (GPLAN.ui && GPLAN.ui.sel >= 0) GPLAN.select(-1);
    setSel(art ? { art, id } : null);
  }
  function setArm(a) {
    const same = (G.armiert && a && G.armiert.art === a.art && G.armiert.id === a.id) || (!G.armiert && !a);
    G.armiert = a;
    if (!same) KERN.emit('gg:arm', a ? { art: a.art, id: a.id } : { art: null, id: null });
    neu();
  }
  function arm(art, id) {
    if (!art) {
      if (GBAU.ui.arm) GBAU.arm(null);
      if (GPLAN.ui && GPLAN.ui.arm) GPLAN.arm(null);
      return setArm(null);
    }
    if (art === 'bau') {
      if (GPLAN.ui && GPLAN.ui.arm) GPLAN.arm(null);
      GBAU.arm(id);
    } else if (art === 'pflanze' || art === 'gilde') {
      if (GBAU.ui.arm) GBAU.arm(null);
      GPLAN.arm(art === 'gilde' ? { guild: id } : { id });
    } else {
      if (GBAU.ui.arm) GBAU.arm(null);
      if (GPLAN.ui && GPLAN.ui.arm) GPLAN.arm(null);
      setArm({ art, id });
    }
  }
  // what is armed, in words
  function armName() {
    const a = G.armiert;
    if (!a) return '';
    return safe(() => {
      if (a.art === 'bau') {
        const T = GBKAT.typ(a.id) || GBKAT.vorlage(String(a.id).replace(/^v:/, ''));
        return T ? T.name : '';
      }
      const db = GPLAN.data && GPLAN.data.db;
      if (a.art === 'pflanze') {
        const p = db && db.byId.get(a.id);
        return p ? GPLAN.M.fullName(p) : '';
      }
      if (a.art === 'gilde') {
        const g = db && (db.guilds || []).find(q => q.id === a.id);
        return g ? g.name : '';
      }
      return '';
    }, '');
  }
  // ---------------- views ----------------
  const ansichtNow = () => VIEW[GBAU.ui.view] || 'plan';
  // the whole garden in the free part of the plan (between library and properties, under the bar, over the lever)
  function planRahmen() {
    if (P.mode !== 'top') return;
    const W = stage.clientWidth,
      H = Math.max(1, stage.clientHeight),
      // v25-menue: beside the library, the properties and the windows at both sides
      [L, R] = safe(() => window.GGFENSTER.neben(), [0, 0]),
      top = 72 + ((window.GGLUFT && window.GGLUFT.hoehe) || 0), // (luftbild: its bar lies under the frame's)
      bot = 78,
      bx = [-14, 18],
      by = [-46, 40],
      vw = Math.max(160, W - L - R),
      vh = Math.max(160, H - top - bot);
    P.th = Math.min(Math.max(((by[1] - by[0]) * H) / vh, ((bx[1] - bx[0]) * H) / vw) * 1.04, 168);
    const mpp = P.th / H,
      // lage: the garden's middle where it lies, the free part of the picture right and up on the screen
      m = LAGE.nach((bx[0] + bx[1]) / 2, (by[0] + by[1]) / 2),
      s = SITEPLAN.topWelt(-((L - R) / 2) * mpp, ((top - bot) / 2) * mpp);
    P.tx = m[0] + s[0];
    P.ty = m[1] + s[1];
    planRahmen.zuletzt = { th: P.th, tx: P.tx, ty: P.ty }; // (gg/gg_luftbild.js: is it still so?)
    markDirty(true);
    if (SITEPLAN.S.on) SITEPLAN.drawOverlay();
  }
  // the Vogelblick looks at a place
  function schau(x, y, z, r, el, az) {
    if (P.mode !== 'orbit') return;
    P.tgt = [x, y, z == null ? 1 : z];
    if (r) P.r = r;
    if (el != null) P.el = el;
    if (az != null) P.az = az;
    markDirty(true);
  }
  // the whole garden from above: x, y, z of the middle, distance, elevation, direction
  const GANZ = [...LAGE.nach(2, -4), 1, 68, 38, LAGE.az(250)];
  const mitte = pts => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
  // a building of today: { key, name, h, c: its middle }
  function bestand(key) {
    const S = safe(() => (GPLAN.site ? GPLAN.site() : null), null),
      L = S ? S.buildings.filter(b => b.key === key) : [];
    if (L.length) return { key, name: L[0].name, h: L[0].h, c: mitte(L.flatMap(b => b.foot)) };
    // garten-bestand: taken away in the draft (gbau/gb_bestand.js) – still chosen, to be built again
    const R = window.GBBEST && GBBEST.weg(key) && window.BUILD && BUILD[key] ? GBBEST.rechtecke(key) : [];
    return R.length ? { key, name: GBBEST.name(key), h: 0, c: mitte(R.flatMap(r => rectCorners(r))), weg: true } : null;
  }
  function ansicht(v, opt) {
    if (!VBACK[v]) return;
    const o = opt || {},
      was = ansichtNow();
    if (was === 'fuss' && P.mode === 'walk') G.fuss = { x: P.x, y: P.y, feet: P.feet, yaw: P.yaw, pitch: P.pitch };
    if (was === 'plan' && P.mode === 'top') G.plan = { th: P.th, tx: P.tx, ty: P.ty };
    if (window.GGANSICHT && window.GGANSICHT.geh) return void window.GGANSICHT.geh(v, o);
    GBAU.view(VBACK[v]);
    const xy = Number.isFinite(o.x) && Number.isFinite(o.y),
      s = G.sel,
      pf = s && s.art === 'pflanze' ? GPLAN.state.items[s.id] : null;
    if (v === 'plan') {
      // the plan as it was left; the whole garden the first time and when „Plan“ is pressed in the plan
      const keep = was !== 'plan' && !o.ganz ? G.plan : null;
      requestAnimationFrame(() => {
        if (P.mode !== 'top') return;
        if (xy) {
          P.th = Math.min(P.th, 44);
          P.tx = o.x;
          P.ty = o.y;
        } else if (keep) {
          P.th = keep.th;
          P.tx = keep.tx;
          P.ty = keep.ty;
        } else return planRahmen();
        markDirty(true);
        if (SITEPLAN.S.on) SITEPLAN.drawOverlay();
      });
    } else if (v === 'vogel') {
      const b =
        s && s.art === 'bestand'
          ? bestand(s.id)
          : s && s.art === 'heute' && window.GBBEST && window.GBBEST.dinge
            ? (d => (d ? { c: d.r.c } : null))(window.GBBEST.ding('h:' + s.id)) // (v25-werkstatt: a machine too)
            : // garten-richtig (V20v): a tree of today, where the draft has it
              s && s.art === 'baum' && window.GBBEST && window.GBBEST.baum
              ? (t => (t ? { c: [t.x, t.y], z: t.z } : null))(window.GBBEST.baum(s.id)) // (v27-ferne: z – one on the slope)
              : null;
      if (o.ganz) schau(...GANZ);
      else if (xy) schau(o.x, o.y, 1, o.r || 22, 26);
      else if (pf) schau(pf.x, pf.y, 1, 16, 24);
      else if (b) schau(b.c[0], b.c[1], 1.4 + (b.z || 0), 26, 22);
      else if (s && s.art === 'pavillon') schau(...LAGE.nach(3.4, 2.4), 3.2, 24, 14, LAGE.az(225));
    } else {
      const stell = (x, y, yaw) => {
        P.x = x;
        P.y = y;
        P.feet = KERN.ground ? KERN.ground(x, y) : P.feet;
        P.yaw = yaw;
        P.body = yaw;
        P.pitch = -2;
      };
      if (xy) stell(o.x, o.y, Number.isFinite(o.yaw) ? o.yaw : P.yaw);
      else if (pf) stell(pf.x, pf.y - 4.5, 0);
      else if (!GBAU.ui.sel && !GBAU.ui.focus && G.fuss && was !== 'fuss') {
        // back where the walk was left
        P.x = G.fuss.x;
        P.y = G.fuss.y;
        P.feet = G.fuss.feet;
        P.yaw = G.fuss.yaw;
        P.body = G.fuss.yaw;
        P.pitch = G.fuss.pitch;
      }
      markDirty(true);
    }
  }
  // ---------------- one undo and redo for everything ----------------
  const un = s => (s === 'gbau' ? GBAU.undo() : s === 'gplan' ? GPLAN.undo() : s.zurueck()),
    re = s => (s === 'gbau' ? GBAU.redo() : s === 'gplan' ? GPLAN.redo() : s.vor());
  // v26-haerte: something still being worked out (the good arrangement of the workshop, a ready garden) has not happened yet: „Rückgängig“ stops it and leaves
  // alone what was done before. It took that away, and a moment later the arrangement came after all.
  let unterwegs = null, // { name, halt, nr }
    nr = 0; // steps made so far
  // name: what one reads when it is stopped · halt(): stops it → to be called when it is there (or has come to nothing)
  function rechnet(name, halt) {
    const U = (unterwegs = { name, halt, nr });
    neu();
    return () => {
      if (unterwegs !== U) return;
      unterwegs = null;
      neu();
    };
  }
  function schritt(s) {
    if (G.busy || !s) return;
    nr++;
    G.hist.push(s);
    if (G.hist.length > 80) G.hist.shift();
    G.redo.length = 0;
    neu();
  }
  // v61: the step made last does more than it knew: zurueck(tu), vor(tu) are called in its place, tu() is what it did before
  function dazu(f) {
    const s = G.hist[G.hist.length - 1];
    if (!s || typeof s === 'string') return false;
    const { zurueck: a, vor: b } = s;
    s.zurueck = () => f.zurueck(a);
    s.vor = () => f.vor(b);
    return true;
  }
  // V65: the step just made belongs to the one before it (a thing put down and turned a moment later): „Rückgängig“ takes both back at once
  function verbinde() {
    if (G.hist.length < 2) return false;
    const b = G.hist.pop(),
      a = G.hist.pop();
    G.hist.push({
      name: a.name || 'Umstellen',
      zurueck: () => (un(b), un(a)),
      vor: () => (re(a), re(b)),
    });
    neu();
    return true;
  }
  // v25-haerte: a step a planner no longer has (GBAU, GPLAN: false) is passed over – it was a click without effect, and it mixed up the order of what
  // „Wiederholen“ brought back
  function geh(von, nach, tu) {
    let s;
    G.busy = true;
    while ((s = von.pop())) if (safe(() => tu(s), null) !== false || typeof s !== 'string') break;
    G.busy = false;
    if (s) nach.push(s);
    syncSel();
    return !!s;
  }
  function zurueck() {
    const U = unterwegs;
    if (U) {
      unterwegs = null;
      safe(U.halt);
      toast(`${U.name}: angehalten.`, 2200);
      // (nothing else done since the click: that was all)
      if (U.nr === nr) return neu();
    }
    if (!geh(G.hist, G.redo, un)) toast('Nichts zum Zurücknehmen.', 1600);
  }
  function vor() {
    geh(G.redo, G.hist, re);
  }
  // several changes as one step (fn changes through GBAU and GPLAN; undone in reverse order)
  function gruppe(name, fn) {
    const main = G.hist,
      got = [];
    G.hist = got;
    // (v25-haerte: each planner keeps one state for the whole of it – taking twenty things back is one rebuilding, not twenty)
    safe(() => GBAU.alsEins(() => GPLAN.alsEins(fn)));
    G.hist = main;
    if (!got.length) return false;
    schritt({ name, zurueck: () => got.slice().reverse().forEach(un), vor: () => got.forEach(re) });
    return true;
  }
  // ---------------- drafts ----------------
  function entwurf(k, quiet) {
    G.busy = true;
    const ok = safe(() => GBAU.draft(k), false);
    G.busy = false;
    if (ok && !quiet) {
      G.hist.length = 0;
      G.redo.length = 0;
    }
    syncSel();
    return ok;
  }
  function entwurfNeu(name, d) {
    const prev = GBAU.state.entw.cur;
    G.busy = true;
    const k = safe(() => GBAU.draftNew(name, d || {}), null);
    G.busy = false;
    if (!k) {
      toast('Alle acht Entwürfe sind belegt – erst einen leeren.', 3600);
      return null;
    }
    G.hist.length = 0;
    G.redo.length = 0;
    schritt({ name: 'Entwurf ' + k, zurueck: () => entwurf(prev, true), vor: () => entwurf(k, true) });
    syncSel();
    return k;
  }
  // ---------------- sums of the whole plan ----------------
  function summe() {
    const R = { alles: 0, eigen: 0, m3: 0, n: 0, je: new Map() }; // (je: thing → what it costs, for imPlan)
    for (const it of GBAU.state.items)
      safe(() => {
        const S = GBLISTE.summe(GBAU.built(it));
        R.alles += S.alles;
        R.eigen += S.eigen;
        R.m3 += S.m3;
        R.n++;
        R.je.set(it.id, S.alles);
      });
    // garten-umbau (V20z): buildings of today with a new coat of paint or roof covering in this draft – material bought
    safe(() => {
      const U = (GBAU.state.best || {}).umbau || {};
      for (const k of Object.keys(U)) {
        const K = GBUMBAUREIN.kosten(GBUMBAU.fakten(k), U[k]);
        if (!K.summe) continue;
        R.alles += K.summe;
        R.eigen += K.summe;
        R.umbau = (R.umbau || 0) + K.summe;
        R.n++;
      }
    });
    // echt-bauen umbau: openings in the walls of buildings of today
    safe(() => {
      const eur = window.GBHUELLE ? window.GBHUELLE.kosten((GBAU.state.best || {}).oeff) : 0;
      if (!eur) return;
      R.alles += eur;
      R.eigen += eur;
      R.umbau = (R.umbau || 0) + eur;
      R.n++;
    });
    // V64: … and its trees and shrubs (what grows already costs nothing any more)
    safe(() => {
      const q = GBPROJ.pflanzSumme(
        GPLAN.ready && GPLAN.plannedGet ? GPLAN.plannedGet() : [],
        GPLAN.data && GPLAN.data.db
      );
      R.pflanzN = q.n;
      R.pflanzEur = q.eur;
      R.alles += q.eur;
      R.eigen += q.eur;
    });
    return R;
  }
  // planer-pruefer: what is in the plan, alike things in one row and the dearest first with its price – sixty rows in two columns that said
  // only their sizes ran out of the window. S: summe()
  function imPlan(S) {
    const L = [];
    for (const it of GBAU.state.items)
      safe(() => {
        const B = GBAU.built(it),
          stand = GBPROJ.standOf(it);
        L.push({ art: 'bau', name: B.facts.name, jahr: 0, stand, id: it.id, mass: `${de(B.o.w)} × ${de(B.o.d)} m`, eur: S.je.get(it.id) || 0 }); // prettier-ignore
      });
    const nach = (a, b) => b.eur - a.eur || a.name.localeCompare(b.name, 'de');
    return GBPROJ.gleiche(L)
      .sort(nach)
      .map(r => {
        const mehr = r.mehr.length > 1,
          an = G.sel && G.sel.art === 'bau' && r.mehr.some(q => q.id === G.sel.id),
          wort = [mehr ? '' : r.mass, r.stand === 'gebaut' ? 'steht schon' : r.stand === 'idee' ? 'Idee' : '']
            .filter(Boolean)
            .join(' · ');
        return `<li><button type="button" data-zeig="bau:${r.mehr.map(q => q.id).join(',')}"${an ? ' class="on"' : ''} title="${mehr ? 'Eins nach dem anderen zeigen' : 'Zeigen'}"><b>${esc(GBPROJ.malName(r))}</b>${wort ? `<small>${wort}</small>` : ''}<span>${GBPROJ.eur(r.eur)}</span></button></li>`;
      })
      .join('');
  }
  function hinweise() {
    const L = [];
    for (const w of GBAU.warnings || [])
      if (w.lvl === 'warn' || w.lvl === 'hint')
        L.push({
          lv: w.lvl,
          k: w.k,
          s: w.s,
          text: w.text,
          grund: w.grund || '',
          link: w.link,
          art: 'bau',
          id: w.id || 0,
        });
    for (const w of GPLAN.warnings || [])
      if (w.level === 'warn' || w.level === 'hint')
        L.push({
          lv: w.level,
          k: w.key,
          text: w.text,
          grund: w.why || w.grund || '', // (V48: the plants' adviser calls it „why“: „Warum?“ never stood there)
          art: 'pflanze',
          id: (w.items || [-1])[0],
        });
    return L.sort((a, b) => GBHINWEIS.rang(a) - GBHINWEIS.rang(b)); // (V65: what is only good to know comes last)
  }
  // V48: … one matter once (gbau/gb_hinweis_rein.js): the bar counts these, the window lists them
  const hinweisGruppen = () => GBHINWEIS.gruppen(hinweise());
  // ---------------- the page's parts ----------------
  const host = () => ($('npcpanel') && $('npcpanel').parentNode) || stage;
  // a part gets new HTML only when it changed (a click keeps its focus, a list its scroll position)
  // (tausche(el, h): another way to put it in than all at once – the library: gg/gg_bibliothek.js)
  function fill(el, k, h, tausche) {
    if (G.html[k] === h) return false;
    G.html[k] = h;
    if (tausche) tausche(el, h);
    else {
      const w = schreibt(el);
      el.innerHTML = h;
      if (w) schreibWeiter(el, w);
    }
    return true;
  }
  // a window drawn anew while one writes in it (a price has come, a minute has passed): the field keeps its words, its mark and the keys. Without that the rest of „Am Hang“ were
  // shortcuts – H compares with today, G puts all menus away (31.12.2026, a slow machine)
  let gesagt = null; // the last field that told of its change, and what stood in it
  function schreibt(el) {
    const a = document.activeElement;
    if (!a || !el.contains(a) || !/^(INPUT|TEXTAREA)$/.test(a.tagName)) return null;
    if (/^(checkbox|radio|range|color|button|submit|file)$/.test(a.type)) return null;
    // (what was typed has been taken: the keys belong to the garden again, as ever)
    if (gesagt && gesagt.t === a && gesagt.w === a.value) return null;
    const w = { tag: a.tagName, marken: [...a.attributes].filter(q => /^(data-|name$|id$)/.test(q.name)), wert: a.value, neu: a.value !== a.defaultValue, von: null, bis: null }; // prettier-ignore
    try {
      [w.von, w.bis] = [a.selectionStart, a.selectionEnd];
    } catch (e) {}
    return w.marken.length ? w : null;
  }
  function schreibWeiter(el, w) {
    const f = el.querySelector(w.tag + w.marken.map(q => `[${q.name}="${CSS.escape(q.value)}"]`).join(''));
    if (!f) return;
    if (w.neu) f.value = w.wert;
    f.focus({ preventScroll: true });
    try {
      if (w.von !== null) f.setSelectionRange(w.von, w.bis);
    } catch (e) {}
    if (!w.neu) return;
    // (the browser tells of a change only when the hand made it in this very field)
    f.addEventListener(
      'blur',
      () => {
        if ((gesagt && gesagt.t === f && gesagt.w === f.value) || !f.isConnected || f.value === f.defaultValue) return;
        f.dispatchEvent(new Event('change', { bubbles: true }));
      },
      { once: true }
    );
  }
  function make() {
    if (G.el.top) return;
    const mk = (tag, id, label) => {
      const e = document.createElement(tag);
      e.id = id;
      e.hidden = true;
      if (label) e.setAttribute('aria-label', label);
      host().appendChild(e);
      return e;
    };
    G.el.top = mk('nav', 'ggtop', 'Garten planen');
    G.el.bib = mk('aside', 'ggbib', 'Bibliothek');
    G.el.eig = mk('aside', 'ggeig', 'Eigenschaften');
    G.el.werk = mk('div', 'ggwerk', 'Werkzeuge');
    G.el.hin = mk('div', 'gghin');
    G.el.hebel = mk('nav', 'gghebel', 'Ansicht');
    G.el.pop = mk('div', 'ggpop');
    G.el.top.addEventListener('click', onTop);
    G.el.hebel.addEventListener('click', e => {
      if (aufDaumen(e)) return;
      if (e.target.closest('[data-hilfe]')) return pop('hilfe');
      if (e.target.closest('[data-nur]')) return void (window.GGNUR && window.GGNUR.setze(true)); // natur-menue
      const b = e.target.closest('[data-v]');
      if (b) ansicht(b.dataset.v, { ganz: b.dataset.v === ansichtNow() });
    });
    G.el.werk.addEventListener('click', e => {
      const b = e.target.closest('[data-w], [data-knopf]');
      if (b) tue(b.dataset.w || b.dataset.knopf, b.dataset.w ? 'w' : 'knopf');
    });
    G.el.hin.addEventListener('click', e => {
      if (e.target.closest('[data-hier]')) hierSetzen();
      else if (e.target.closest('[data-armx]')) arm(null);
      else if (e.target.closest('[data-taste]')) GGFINGER.druecke(e.target.closest('[data-taste]').dataset.taste);
    });
    for (const e of [G.el.eig, G.el.pop, G.el.bib])
      e.addEventListener('change', ev => (gesagt = { t: ev.target, w: ev.target.value }), true);
    G.el.pop.addEventListener('click', onPop);
    G.el.pop.addEventListener('change', e => {
      if (e.target && e.target.dataset && 'entwname' in e.target.dataset) {
        GBAU.draftName(GBAU.state.entw.cur, e.target.value);
        neu();
      }
    });
    // what happens in the panels stays there (the picture behind neither turns nor zooms nor takes the mouse)
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      for (const e of Object.values(G.el)) e.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    // a button clicked with the mouse does not keep the keys (Space jumps, Enter acts – they must not press it again)
    for (const e of Object.values(G.el))
      e.addEventListener('click', ev => {
        // (garten-klar: the line of a fold-out likewise)
        const b = ev.detail > 0 && ev.target.closest ? ev.target.closest('button, summary') : null;
        if (b && document.activeElement === b) b.blur();
      });
    // v25-haerte: a number that was not taken as it was typed (an empty field, beyond the limits): what holds stands there again. The panels are
    // written anew only when something changed – 99 m typed for a hut that had its largest size of 6 m already left the 99 standing.
    for (const e of [G.el.eig, G.el.pop])
      e.addEventListener('change', ev => {
        const t = ev.target;
        if (!t || t.type !== 'number') return;
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (t.isConnected && t.value !== t.defaultValue) t.value = t.defaultValue;
          })
        );
      });
    GGDAUMEN.hoer(neu); // (its button says whether the garden has the whole screen)
    if (api.bibliothek.bind) api.bibliothek.bind(G.el.bib);
    if (api.eigenschaften.bind) api.eigenschaften.bind(G.el.eig);
  }
  // v44-werk (Falko, 25.12.2026, 14:34: „… mit wunderbaren Erlebnissen und stimmiger Steuerung und klaren Funktionen die gemeinsam gut integriert sind“): what one does stands at the
  // top, always in the same place – the garden, the workshop, enjoying it; how one looks at it stands below, what one chooses at the left, what is chosen at the right
  function bereiche() {
    const w = window.GGWB,
      // (the sheet „Fertigung“ belongs to the workshop as well)
      an = (w && w.an) || (window.GGFERTIGUNG && window.GGFERTIGUNG.U.an) ? 'werkstatt' : 'garten';
    // (a narrow window shows their signs instead of the words)
    return `<span class="gg-bereiche" role="group" aria-label="Bereich">${[
      ['garten', 'Garten', 'Bäume, Beete, Wege, Bauten und Möbel planen', true, 'baum'],
      ['werkstatt', 'Werkstatt', 'Eure Werkstatt auswählen, einrichten, aufbauen und darin arbeiten', !!w, 'holz'],
      ['geniessen', 'Genießen', 'Hindurchgehen und alles benutzen, ohne Menüs (L)', !!window.GGGENUSS, 'blatt'],
    ]
      .filter(q => q[3])
      .map(
        ([k, n, t, , b]) =>
          `<button type="button" class="gg-ber${k === an ? ' on' : ''}" data-bereich="${k}"${k === 'geniessen' ? ' data-genuss' : ''} aria-pressed="${k === an}" aria-label="${n}" title="${n}: ${t}">${ic(b, 15)}<span>${n}</span></button>`
      ) // prettier-ignore
      .join('')}</span>`;
  }
  // what a phone's bars say (gg/gg_daumen.js)
  const handy = (S, H, nr) => ({
    ic,
    esc,
    k: GBAU.state.entw.cur,
    name: GBAU.draftName(GBAU.state.entw.cur),
    n: S.n,
    summe: eur(S.alles),
    zurueck: !!(G.hist.length || unterwegs),
    vor: !!G.redo.length,
    werkstatt: !!(window.GGWB && window.GGWB.an) || !!(window.GGFERTIGUNG && window.GGFERTIGUNG.U.an),
    warnt: !!H.length,
    rat: H.length
      ? H.length === 1
        ? '1 Hinweis'
        : `${H.length} Hinweise`
      : nr
        ? nr === 1
          ? '1 Tipp'
          : `${nr} Tipps`
        : 'keine Hinweise',
  });
  function renderTop() {
    const e = GBAU.state.entw,
      S = summe(),
      eig = GBLISTE.eigenes(S), // (planer: no second price where nobody has timber of their own)
      R = hinweisGruppen(),
      H = R.filter(h => !h.rat), // (V65: what is only good to know is no remark: the garden is all right, and there are some tips)
      nr = R.length - H.length,
      nw = H.filter(h => h.lv === 'warn').length,
      // natur-ordnung: only the drafts that hold something, and the one shown
      used = GBAU.ALLE.filter(k => GBAU.draftUsed(k) || k === e.cur);
    if (GGDAUMEN.an()) return fill(G.el.top, 'top', GGDAUMEN.oben(handy(S, H, nr)));
    let h = `<button type="button" class="gg-sq" data-gg="menu" title="Menü: Modus wechseln, Einstellungen, Hilfe (Esc)" aria-label="Menü">${ic('menu')}</button>${bereiche()}<span class="gg-sep"></span><span class="gg-mono gg-nh">Entwurf</span><span class="gg-entw" role="group" aria-label="Entwurf">`;
    for (const k of used) {
      const nm = GBAU.draftName(k),
        cur = k === e.cur;
      h += `<button type="button" class="gg-chip sm${cur ? ' on' : ''}" data-entw="${k}" aria-pressed="${cur}" title="${esc(cur ? 'Entwurf ' + k + (nm ? ': ' + nm : '') + ' – benennen, kopieren, leeren' : 'Entwurf ' + k + (nm ? ': ' + nm : '') + ' zeigen')}">${k}${cur && nm ? '<span class="gg-en"> · ' + esc(nm) + '</span>' : ''}</button>`;
    }
    h += `<button type="button" class="gg-chip sm" data-gg="entwplus" title="Entwurf: neu, kopieren, benennen, leeren" aria-label="Entwürfe verwalten">${ic('plus', 12)}</button></span>`;
    // v43-vor: Claude's proposals, each to be seen in the garden with one click (gg/gg_vor.js)
    if (window.GGVOR && !(window.GGWB && window.GGWB.an))
      h += `<button type="button" class="gg-chip gg-vorknopf${window.GGVOR.an ? ' on' : ''}" data-gg="vorschlaege" aria-pressed="${window.GGVOR.an}" aria-label="Vorschläge" title="Ideen für euren Garten: anklicken und sofort ansehen">${ic('idee')}<span>Vorschläge</span></button>`;
    h += `<span class="gg-sp"></span><button type="button" class="gg-sq" data-gg="undo" title="Rückgängig (Strg+Z)" aria-label="Rückgängig"${G.hist.length || unterwegs ? '' : ' disabled'}>${ic('undo')}</button><button type="button" class="gg-sq" data-gg="redo" title="Wiederholen (Strg+Y)" aria-label="Wiederholen"${G.redo.length ? '' : ' disabled'}>${ic('redo')}</button><span class="gg-sep"></span>`;
    // natur-ordnung: in the bar itself only the season with the clock (one place for time and light); every other button of a module stands in the window
    // „Werkzeuge“, with a sign and a sentence
    const cb = $('clockbtn'),
      ct = cb && cb.querySelector('.hbt') ? cb.querySelector('.hbt').textContent.trim() : '';
    for (const k of G.knoepfe) {
      const inner = GGORD.LEISTE.has(k.id) ? safe(() => k.html(), '') : '';
      if (inner)
        h += `<button type="button" class="gg-chip${safe(() => k.an && k.an(), false) ? ' on' : ''}" data-knopf="${esc(k.id)}" title="Jahreszeit, Tageszeit, Uhr und Lichter im Garten">${inner}${ct ? `<span class="gg-zeit">${esc(ct)}</span>` : ''}</button>`;
    }
    h += `<button type="button" class="gg-chip${G.pop === 'werkzeuge' ? ' on' : ''}" data-gg="werkzeuge" aria-pressed="${G.pop === 'werkzeuge'}" title="Vergleichen, Messen, Gartenjahr, Bauen, Genießen …">${ic('werk')}<span>Werkzeuge</span></button><span class="gg-sep"></span>`;
    h += `<button type="button" class="gg-chip" data-gg="kosten" title="${S.n ? (eig ? `Kosten aller geplanten Dinge, grob: ${eur(S.alles)} gekauft · ${eur(S.eigen)} mit eigenem Holz` : 'Kosten aller geplanten Dinge, grob') : 'Noch nichts geplant – hier steht, was der ganze Plan grob kostet'}">${S.n ? `<b>${eur(S.alles)}</b>${eig ? `<span class="gg-leise gg-nh2">· ${eur(S.eigen)} mit eigenem Holz</span>` : ''}` : '<span class="gg-leise">0 €</span>'}</button>`;
    h += H.length
      ? `<button type="button" class="gg-chip ${nw ? 'bad' : 'warn'}" data-gg="hinweise" title="Was der Berater zum ganzen Plan sagt">${ic('warn', 13)}${H.length}<span class="gg-nh3"> ${H.length === 1 ? 'Hinweis' : 'Hinweise'}</span></button>`
      : nr
        ? `<button type="button" class="gg-chip ok" data-gg="hinweise" title="Der Berater hat nichts einzuwenden. Dazu Tipps zum Bauen und Pflanzen" aria-label="${nr === 1 ? '1 Tipp' : `${nr} Tipps`}">${ic('check', 13)}<span class="gg-nh3">${nr === 1 ? '1 Tipp' : `${nr} Tipps`}</span></button>`
        : `<button type="button" class="gg-chip ok gg-nur" data-gg="hinweise" title="keine Hinweise – der Berater hat nichts einzuwenden" aria-label="keine Hinweise">${ic('check', 13)}</button>`;
    h += `<button type="button" class="gg-btn pri" data-gg="listen" title="Plan zum Drucken, Material, Kosten, Kalender" aria-label="Plan &amp; Listen">${ic('list')}<span class="gg-nh4">Plan &amp; Listen</span></button><button type="button" class="gg-btn" data-gg="ende" title="Planung beenden – das Geplante bleibt im Garten stehen">Beenden</button>`;
    fill(G.el.top, 'top', h);
    engen();
  }
  // garten-klar: the bar never cuts off its right end („Beenden“ was out of sight at 1280 px). When it does not fit, the least needed
  // goes first: the second cost, the title, the word „Entwurf“, the word „Werkzeuge“, the clock (their signs stay). Measured only when the
  // bar's content or width changed.
  // (e6 … e10 – v25-menue, a narrow window: the words of „Plan & Listen“ and of the adviser, the gaps, the draft's name, the lines between and „Wiederholen“)
  // (e11 … e14 – a phone held upright: what the menu and „Plan & Listen“ say as well, then the gaps, then the other drafts – the window of the draft has
  // them: wechsel() –, shell/css/ruhig.css). A phone has bars of its own (gg/gg_daumen.js)
  const ENG = ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'e9', 'e10', 'e11', 'e12', 'e13', 'e14'];
  let engH = null,
    engW = -1;
  // the drafts, where the bar has no room for them (e14)
  function wechsel(cur) {
    const L = GBAU.ALLE.filter(k => k === cur || GBAU.draftUsed(k));
    if (L.length < 2 || !G.el.top.classList.contains('e14')) return '';
    const n = k => k + (GBAU.draftName(k) ? ' · ' + esc(GBAU.draftName(k)) : '');
    return `<div class="gg-akt" role="group" aria-label="Entwurf wechseln">${L.map(k => `<button type="button" class="gg-chip${k === cur ? ' on' : ''}" data-entw="${k}" aria-pressed="${k === cur}">${n(k)}</button>`).join('')}</div>`;
  }
  function engen() {
    const el = G.el.top;
    if (!el || el.hidden) return;
    const w = el.clientWidth;
    if (engH === G.html.top && engW === w) return;
    engH = G.html.top;
    engW = w;
    el.classList.remove(...ENG);
    for (const c of ENG) {
      if (el.scrollWidth <= el.clientWidth + 1) break;
      el.classList.add(c);
    }
  }
  function renderHebel() {
    const v = ansichtNow();
    if (GGDAUMEN.an())
      return fill(
        G.el.hebel,
        'hebel',
        GGDAUMEN.unten({ ic, ansicht: v, ansichten: VNAME, bibliothek: !!api.bibliothek.offen, mehr: G.pop === 'mehr' })
      );
    fill(
      G.el.hebel,
      'hebel',
      ['plan', 'vogel', 'fuss']
        .map(
          k =>
            `<button type="button" class="gg-seg${k === v ? ' on' : ''}" data-v="${k}" aria-pressed="${k === v}" title="${VNAME[k]}${JEDER ? '' : ' (Tab wechselt die Ansicht)'}">${ic(k)}${VNAME[k]}</button>`
        )
        .join('') +
        // garten-klar: gestures and keys of this view on demand (they stood as permanent text before)
        // natur-menue: everything but the garden away, with one click or the key G
        `<button type="button" class="gg-sq sm gg-nurknopf" data-nur title="Nur der Garten: alle Menüs ausblenden (G)" aria-label="Nur der Garten: alle Menüs ausblenden">${ic('eye', 16)}</button>` +
        `<button type="button" class="gg-sq sm gg-frage${zeigt() ? ' on' : ''}" data-hilfe aria-pressed="${zeigt()}" title="So geht es: kurze Clips, Tasten und Gesten (?)" aria-label="So geht es">?</button>`
    );
  }
  // ---------------- natur-ordnung: the tools and windows of the modules, in one place ----------------
  // every tool (GG.werkzeug) and every button of a module (GG.leiste.knopf) as it stands in the window „Werkzeuge“ and in the search; a button whose
  // module gives no text just now is not there
  function werkzeuge() {
    const L = [];
    for (const k of G.knoepfe) {
      const inner = GGORD.LEISTE.has(k.id) ? '' : safe(() => k.html(), '');
      if (inner)
        L.push(
          Object.assign(
            GGORD.werkzeug(
              k.id,
              inner
                .replace(/<[^>]*>/g, ' ')
                .replace(/\s+/g, ' ')
                .trim()
            ),
            {
              art: 'knopf',
              an: safe(() => !!(k.an && k.an()), false),
            }
          )
        );
    }
    for (const w of G.werkzeuge)
      L.push(
        Object.assign(GGORD.werkzeug(w.id, w.name), { art: 'w', an: safe(() => !!w.an(), false), wo: w.ansichten })
      );
    return L.sort((a, b) => a.r - b.r);
  }
  // v26-praxis: … and as the ten entries of the window: a tool of one thing, or one with its parts
  function gruppen() {
    const W = werkzeuge(),
      E = Object.entries(GGORD.WERKZEUG).map(([id, w]) => {
        if (w.still) return null; // (V52: it has its place at the top)
        const T = (w.teile || [id]).map(k => W.find(q => q.id === k)).filter(Boolean);
        return T.length ? Object.assign({ id }, w, { T: w.teile ? T : null, q: T[0], an: T.some(q => q.an) }) : null;
      });
    // (a button nobody has given a place stands at the end, under its own name)
    for (const w of W)
      if (!GGORD.WERKZEUG[w.id] && !GGORD.REITER[w.id]) E.push(Object.assign({}, w, { T: null, q: w }));
    return E.filter(Boolean).sort((a, b) => a.r - b.r);
  }
  const zeichen = (w, s = 18) =>
    `<svg class="gg-ic" width="${s}" height="${s}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${w.bild || IC.werk}</svg>`;
  // a tool on or off, a window open or closed; one that needs another view goes there first
  function tue(id, art) {
    const w = art !== 'knopf' && G.werkzeuge.find(q => q.id === id),
      k = art !== 'w' && G.knoepfe.find(q => q.id === id);
    if (G.pop === 'werkzeuge' || G.pop === 'mehr') G.pop = null;
    // v26-praxis: the name of a tool with parts opens the part shown last; of its parts one is open at a time
    if (window.GGREITER && window.GGREITER.tue(id)) return neu();
    if (w) {
      const an = safe(() => !!w.an(), false);
      if (!an && w.ansichten && !w.ansichten.includes(ansichtNow())) {
        const v = w.ansichten[0];
        let n = 0;
        ansicht(v);
        const t = setInterval(() => {
          if (!G.on || ++n > 60) return clearInterval(t);
          if (ansichtNow() !== v || document.body.dataset.ggFlug) return;
          clearInterval(t);
          safe(() => w.schalte(true));
          neu();
        }, 80);
      } else safe(() => w.schalte(!an));
    } else if (k) safe(() => k.klick());
    // (v26-praxis: the windows of the bar the same way – „Was ist neu?“ leads to „Werkzeuge“)
    else if (['werkzeuge', 'listen', 'hinweise', 'entwplus', 'hilfe'].includes(id)) return api.zeigeFenster(id);
    neu();
  }
  // what the search finds besides the cards
  function funktionen() {
    const fest = [
      [
        'listen',
        'Plan & Listen',
        'Kosten, Holzliste, Einkauf, Drucken',
        'summe preis geld material pdf drucken ausdrucken einkaufsliste kalender',
        'list',
      ],
      ['hinweise', 'Hinweise', 'Was der Berater zum Plan sagt', 'warnung fehler regel grenze bauamt', 'warn'],
      [
        'entwplus',
        'Entwürfe',
        'Neu, kopieren, benennen, als Datei sichern',
        'speichern laden datei leeren alles loeschen',
        'copy',
      ],
      ['hilfe', 'So geht es', 'Kurze Clips zu allem, was man tun kann, und die Tasten', 'hilfe steuerung taste anleitung video clip film erklaerung tutorial zeigen trackpad', 'eye'], // prettier-ignore
    ].map(([k, name, satz, such, i]) => ({ id: k, name, satz, such, bild: ic(i, 18), tu: () => api.zeigeFenster(k) }));
    // V60
    if (window.GGHANDYLINK)
      fest.push({
        id: 'handylink',
        name: 'Auf dem Handy',
        satz: 'Die Adresse als Code für die Kamera, und wie er wie eine App startet',
        such: 'iphone android smartphone telefon mobil qr code app home bildschirm tablet ipad unterwegs',
        bild: ic('handy', 18),
        tu: () => window.GGHANDYLINK.zeige(),
      });
    // natur-geniessen
    if (window.GGGENUSS)
      fest.push({
        id: 'geniessen',
        name: 'Garten genießen',
        satz: 'Hindurchgehen und alles benutzen, ohne Menüs',
        such: 'spazieren begehen ausprobieren erproben erleben benutzen probewohnen',
        bild: ic('blatt', 18),
        tu: () => window.GGGENUSS.start(),
      });
    // v44-werk
    if (window.GGWB)
      fest.push({
        id: 'werkstatt',
        name: 'Werkstatt',
        satz: 'Von oben einrichten, zusehen, einkaufen und bauen',
        // (V52: the tool of the same name is still, its words belong to this one)
        such: 'schuppen scheune maschinen garage umsetzen bretter klingenholz ' + (GGORD.WERKZEUG.fertigung || {}).such,
        bild: ic('holz', 18),
        tu: () => window.GGWB.oeffne(),
      });
    const zeit = G.knoepfe.find(k => k.id === 'jahreszeit');
    if (zeit)
      fest.push({
        id: 'jahreszeit',
        name: 'Jahreszeit und Uhr',
        satz: 'Sommer oder Winter, Mittag oder Abend',
        such: 'tag nacht abend fruehling herbst schnee licht wetter uhrzeit',
        bild: ic('clock', 18),
        tu: () => safe(() => zeit.klick()),
      });
    // natur-einfuehrung
    if (window.GGEIN)
      fest.push({
        id: 'einf',
        name: 'Einführung',
        satz: 'Film, selbst probieren, sich zeigen lassen',
        such: 'tutorial tour demo intro film hilfe anfang lernen onboarding erklaerung anleitung vorfuehrung',
        bild: ic('eye', 18),
        tu: () => window.GGEIN.oeffne(),
      });
    if (window.GGNEU)
      fest.push({
        id: 'neu',
        name: 'Was ist neu?',
        satz: 'Die letzten Neuerungen mit Bild',
        such: 'version neuerung update',
        bild: ic('check', 18),
        tu: () => window.GGNEU.zeige(),
      });
    return [
      ...werkzeuge()
        .filter(w => !GGORD.still(w.id))
        .map(w => ({
          id: w.id,
          name: w.voll || w.name,
          satz: w.satz,
          text: w.satz,
          such: w.such,
          bild: zeichen(w),
          tu: () => tue(w.id),
        })),
      ...fest.map(f => Object.assign({ text: f.satz }, f)),
    ];
  }
  // under the picture stands only what is on – to switch it off again
  function renderWerk() {
    const W = werkzeuge(),
      an = id => W.some(w => w.id === id && w.an),
      // (v26-praxis: what has a window of its own says there that it is on, and has its × there)
      L = W.filter(
        w => w.an && w.zeig && !(w.durch && an(w.durch)) && !(window.GGREITER && window.GGREITER.zeigt(w.id))
      );
    G.el.werk.hidden = !G.on || !L.length;
    fill(
      G.el.werk,
      'werk',
      L.map(
        w =>
          `<button type="button" class="gg-chip sm on" data-${w.art}="${esc(w.id)}" aria-pressed="true" title="${esc(w.wort || w.name)} ausschalten">${esc(w.wort || w.name)}${ic('x', 11)}</button>`
      ).join('')
    );
  }
  function renderHin() {
    let h = '';
    const a = G.armiert,
      v = ansichtNow();
    if (G.hin && GGFINGER.an()) {
      const F = GGFINGER.lies(G.hin);
      if (F.text) h = `<span class="gg-hin-t">${esc(F.text)}</span>`;
      for (const [n, k] of F.knoepfe)
        h +=
          k === 'Escape'
            ? `<button type="button" class="gg-sq sm" data-taste="${k}" aria-label="${esc(n)}">${ic('x', 13)}</button>`
            : `<button type="button" class="gg-btn sm" data-taste="${k}">${esc(n)}</button>`;
    } else if (G.hin) h = `<span class="gg-hin-t" title="${esc(G.hin)}">${esc(G.hin)}</span>`;
    else if (a && (a.art === 'bau' || a.art === 'pflanze' || a.art === 'gilde')) {
      h =
        `<b>${esc(armName())}</b>` +
        (v === 'plan'
          ? `<span>${GGFINGER.an() ? 'in den Plan tippen setzt es' : 'in den Plan klicken setzt es'}</span>`
          : v === 'fuss'
            ? `<button type="button" class="gg-btn acc" data-hier>Hier setzen</button>${GGFINGER.an() ? '' : '<span><span class="gg-key">E</span> oder Klick ins Bild – ein paar Schritte vor dir</span>'}`
            : '<span>zum Setzen in den Plan oder zu Fuß <span class="gg-key">Tab</span></span>') +
        `<button type="button" class="gg-sq sm" data-armx title="Abbrechen (Esc)" aria-label="Abbrechen">${ic('x', 13)}</button>`;
    }
    G.el.hin.hidden = !G.on || !h;
    fill(G.el.hin, 'hin', h);
  }
  // on foot: what is armed a few steps ahead
  const voraus = d => {
    const r = (P.yaw * Math.PI) / 180;
    return [P.x + Math.sin(r) * d, P.y + Math.cos(r) * d];
  };
  function hierSetzen() {
    if (window.GGGRIFF && window.GGGRIFF.an && P.mode === 'walk') return !!window.GGGRIFF.setze(); // garten-griff: where the preview stands
    const a = G.armiert;
    if (!a || P.mode !== 'walk') return false;
    if (a.art === 'bau') return !!GBAU.placeHere();
    if (a.art === 'pflanze') {
      const [x, y] = voraus(2.4);
      return GPLAN.add(a.id, x, y) >= 0;
    }
    if (a.art === 'gilde') {
      const [x, y] = voraus(6),
        n = GPLAN.placeGuild(a.id, x, y);
      arm(null);
      return n > 0;
    }
    return false;
  }
  // (the game's action button and a click into the picture do the same while something is armed)
  KERN.act({
    id: 'gg:hier',
    r: 4,
    prio: 6,
    label: () => {
      const a = G.on && P.mode === 'walk' ? G.armiert : null,
        n = a && (a.art === 'bau' || a.art === 'pflanze' || a.art === 'gilde') ? armName() : '';
      return n ? n + ' hier setzen' : null;
    },
    pos: () => {
      const [x, y] = voraus(2.4);
      return [x, y, P.feet + 0.4];
    },
    run: () => hierSetzen(),
  });
  function render() {
    if (!G.on || !G.el.top) return;
    if (window.GGGENUSS && window.GGGENUSS.an) return; // natur-geniessen: nothing of it is to be seen; it is drawn when one comes back
    document.body.dataset.ggv = ansichtNow();
    document.body.dataset.ggsel = G.sel ? G.sel.art : '';
    document.body.dataset.ggarm = G.armiert ? '1' : '';
    renderTop();
    renderHebel();
    renderWerk();
    renderHin();
    safe(() => api.bibliothek.render && api.bibliothek.render(G.el.bib, fill));
    safe(() => api.eigenschaften.render && api.eigenschaften.render(G.el.eig, fill));
    if (G.pop) renderPop();
    else G.el.pop.hidden = true;
    if (window.GGFENSTER) safe(() => window.GGFENSTER.ordne()); // natur-menue: room for the garden
  }
  // re-render soon (many changes in one frame make one rendering)
  function neu() {
    if (!G.on || G.neuT) return;
    G.neuT = requestAnimationFrame(() => {
      G.neuT = 0;
      render();
    });
  }
  // ---------------- the small window under the bar: hints, plan and lists, the drafts ----------------
  function pop(k) {
    // („?“: a window with clips; the lines of the keys and gestures, HILFE above, are its second page – grund/zeigen/zeigen.js)
    if (k === 'hilfe') return ((G.pop = null), safe(() => window.GGZEIG.schalte()), render());
    if (k === 'werkzeuge' && GGDAUMEN.an()) k = 'mehr'; // (a phone has them there)
    if (G.pop !== k && window.GGNUR && window.GGNUR.an) window.GGNUR.setze(false); // natur-menue: asked for a window – the menus are back
    G.pop = G.pop === k ? null : k;
    render();
    // (whatever is opened begins at its top)
    if (G.pop && G.el.pop) G.el.pop.scrollTop = 0;
  }
  // (planer) what is in the plan, under what it is, equal things in one row: a click shows the first, the next click the next (gg/gg_teile.js)
  function teileListe(its, S) {
    const L = [];
    for (const it of its) {
      const B = safe(() => GBAU.built(it), null),
        ding = it.typ === 'ding' ? safe(() => GGDATEN.byId.get(it.o.moebel[0].d), null) : null;
      if (B)
        L.push({ art: 'bau', id: it.id, typ: it.typ, ding, gruppe: (GBKAT.typ(it.typ) || {}).gruppe, name: B.facts.name, mass: de(B.o.w) + ' × ' + de(B.o.d) + ' m', gross: B.o.w * B.o.d, eur: S.je.get(it.id) || 0 }); // prettier-ignore
    }
    ((GPLAN.state && GPLAN.state.items) || []).forEach((it, i) => {
      const p = safe(() => GPLAN.data.db.byId.get(it.id), null);
      if (p) L.push({ art: 'pflanze', id: i, typ: it.id, name: GPLAN.M.fullName(p), mass: `wird ${de(GPLAN.M.finalSize(p).h)} m hoch`, eur: it.st === 'gepflanzt' || it.sch ? 0 : GBPROJ.pflanzEur(p) }); // prettier-ignore
    });
    const h = GGTEILE.gruppen(L)
      .map(
        g =>
          `<h5>${esc(g.titel)}${g.eur ? `<span>${eur(g.eur)}</span>` : ''}</h5><ul class="gg-imp">${g.zeilen
            .map(z => {
              const n = z.ids.length,
                i = G.sel && G.sel.art === z.art ? z.ids.indexOf(G.sel.id) : -1,
                wie = [n > 1 ? (i < 0 ? n + ' ×' : i + 1 + ' von ' + n) : z.mass, z.eur ? eur(z.eur) : ''].filter(Boolean).join(' · '); // prettier-ignore
              return `<li><button type="button" data-zeig="${z.art}:${z.ids.join(',')}" title="${n > 1 ? 'Zeigen, eins nach dem anderen' : 'Zeigen'}"${i < 0 ? '' : ' class="on"'}><b>${esc(z.name)}</b><span>${wie}</span></button></li>`;
            })
            .join('')}</ul>`
      )
      .join('');
    return `<div class="gg-teile">${h}</div>`;
  }
  function renderPop() {
    const el = G.el.pop;
    el.hidden = !G.pop || !G.on;
    if (el.hidden) return;
    let h = '';
    if (G.pop === 'hinweise') {
      const R = hinweisGruppen(),
        H = R.filter(g => !g.rat),
        T = R.filter(g => g.rat),
        NICHTS =
          'Nichts einzuwenden: Grenzabstand, Bach, Nachbarbauten, Dach, Sonne, Feuerstätte und Pflanzabstände passen.';
      const reihe = L =>
        '<ul class="gg-hl">' +
        // (V48: one matter, one line – Falko's draft had 49 of them, a third said the same of another hedge; natur-menue: not „hint“ as a class – that is the
        // game's own line of hints, which the workplace hides: the window stood empty beside „2 Hinweise“)
        L.map(g => {
          // (what is only good to know needs no word before it: its heading says so)
          const wort = g.rat ? '' : g.lv === 'warn' ? '<b>Warnung</b> ' : '<b>Hinweis</b> ',
            kopf =
              g.L.length > 1
                ? `${wort}${esc(g.kopf)}<span class="gg-hc">${g.L.map(q => `<button type="button" data-zeig="${q.w.art}:${q.w.id}" title="${esc(q.w.text)}">${esc(q.kurz)}</button>`).join('')}</span>`
                : `<button type="button" data-zeig="${g.L[0].w.art}:${g.L[0].w.id}" title="Zeigen">${wort}${esc(g.kopf)}</button>`;
          return `<li class="${g.rat ? 'rat' : g.lv === 'warn' ? 'warn' : 'tipp'}">${kopf}${GBREGELN.mehr(g)}${g.grund ? `<details><summary>Warum?</summary><small>${esc(g.grund)}</small></details>` : ''}</li>`;
        }).join('') +
        '</ul>';
      h = '<h4>Was der Berater zum Plan sagt</h4>' + (H.length ? reihe(H) : `<p class="gg-leise">${NICHTS}</p>`);
      if (T.length) h += `<h4>Gut zu wissen</h4>${reihe(T)}`;
      h += `<p class="gg-fein">Mit Quelle geprüft, aber unverbindlich und keine Rechtsberatung – verbindlich antwortet ${GBBLATT.amt()}.</p>`;
    } else if (G.pop === 'listen') {
      const S = summe(),
        its = GBAU.state.items,
        np = GPLAN.state && GPLAN.state.items ? GPLAN.state.items.length : 0;
      h = `<h4>Plan &amp; Listen</h4><p class="gg-leise">${S.n ? S.n + (S.n === 1 ? ' geplantes Teil' : ' geplante Teile') + ' · ' + (GBLISTE.eigenes(S) ? eur(S.alles) + ' gekauft, ' + eur(S.eigen) + ' mit eigenem Holz · ' + de(S.m3) + ' m³ Schnittholz' : eur(S.alles) + (S.m3 >= 0.05 ? ' · ' + de(S.m3) + ' m³ Schnittholz' : '')) : 'Noch keine Bauten geplant'}${np ? ' · ' + np + (np === 1 ? ' Pflanze' : ' Pflanzen') : ''}</p>`;
      // garten-listen: the whole garden plan to print (gg/gg_gartenplan.js) first; the new one (gg/gg_papier.js) has something for an empty garden, too: a sheet to draw into
      h += `<div class="gg-akt">${window.GGGARTENPLAN ? `<button type="button" class="gg-btn pri" data-akt="gartenplan"${S.n || np || window.GGPAPIER ? '' : ' disabled'} title="Plan, Bilder, Listen, Kosten und Hinweise – zum Drucken oder als PDF">Gartenplan drucken</button>` : ''}${window.GGPAPIER && FUNKTIONEN.hat('abstecken') && (S.n || np) ? `<button type="button" class="gg-btn" data-akt="abstecken" title="Wo jedes Beet, jeder Weg und jeder Baum hinkommt: zu jedem Pflock zwei Längen von zwei Hausecken, zum Abhaken am Handy">Im Garten abstecken</button>` : ''}<button type="button" class="gg-btn" data-akt="massplan" title="Der Plan mit Maßen, Abständen zur Grenze und einer Tabelle – zum Drucken oder als PDF">Maßplan</button><button type="button" class="gg-btn" data-akt="holz"${S.n ? '' : ' disabled'}>Holz- und Materialliste</button><button type="button" class="gg-btn" data-akt="pflanz"${np ? '' : ' disabled'}>Pflanzliste</button><button type="button" class="gg-btn" data-akt="kauf"${np || stauden() ? '' : ' disabled'}>Einkaufsliste Baumschule</button><button type="button" class="gg-btn" data-akt="gartenjahr" title="Was blüht, was zu tun ist und was reif wird, Monat für Monat">Gartenjahr</button>${window.GGJAHRE ? `<button type="button" class="gg-btn" data-akt="jahre"${S.n || np ? '' : ' disabled'} title="Wie viel Pflege der Entwurf macht und was er gibt, Jahr für Jahr">Pflege und Ernte in zehn Jahren</button>` : ''}<button type="button" class="gg-btn" data-akt="anfangen"${S.n ? '' : ' disabled'} title="Das nächste Wochenende, Stunde für Stunde: was zuerst dran ist und was ins Auto muss">Womit anfangen?</button></div>`; // (natur-jahre, v26-praxis; „Womit anfangen?“ is „Bauen: Wochenende“, 31.12.2026: a finished garden asks for it and nobody looked for it among the tools)
      if (window.GGBUDGET) h += safe(() => window.GGBUDGET.gartenHtml(), ''); // natur-budget: how far the money goes
      if (its.length) {
        h += '<h4>Im Plan</h4>';
        // (the calm look lists by groups, gg/gg_teile.js; the other one alike things in one row, the dearest first)
        if (document.documentElement.dataset.look === 'ruhig') h += teileListe(its, S);
        else h += `<ul class="gg-imp">${imPlan(S)}</ul>`;
      }
      const used = GBAU.ALLE.filter(k => GBAU.draftUsed(k));
      if (used.length > 1) {
        const D = used.map(k => safe(() => GBAU.draftSum(k), null)).filter(Boolean),
          cur = GBAU.state.entw.cur;
        h +=
          '<h4>Entwürfe im Vergleich</h4><table class="gg-vgl"><tr><th></th>' +
          D.map(
            d =>
              `<th${d.k === cur ? ' class="cur"' : ''}>${d.k}${GBAU.draftName(d.k) ? '<small>' + esc(GBAU.draftName(d.k)) + '</small>' : ''}</th>`
          ).join('') +
          '</tr>';
        for (const [n, f] of [
          ['Teile', d => d.n],
          ['Gebäude', d => (d.bauten ? d.bauten + ' · ' + de(d.geb) + ' m²' : '–')],
          ['gekauft', d => eur(d.alles)],
          ...(D.some(GBLISTE.eigenes) ? [['eigenes Holz', d => eur(d.eigen)]] : []),
          ['Warnungen', d => (d.warn ? `<b class="bad">${d.warn}</b>` : '0')],
          ['Hinweise', d => d.hint],
        ])
          h += `<tr><th>${n}</th>${D.map(d => `<td${d.k === cur ? ' class="cur"' : ''}>${f(d)}</td>`).join('')}</tr>`;
        h += '</table>';
      }
    } else if (G.pop === 'mehr') {
      const S = summe(),
        R = hinweisGruppen(),
        H = R.filter(g => !g.rat),
        uhr = $('clockbtn') && $('clockbtn').querySelector('.hbt');
      h = GGDAUMEN.mehr({
        ...handy(S, H, R.length - H.length),
        jeder: JEDER,
        zeit: G.knoepfe.some(k => k.id === 'jahreszeit') ? `${uhr && uhr.textContent.trim() ? uhr.textContent.trim() + ' Uhr' : 'Tag und Abend'}` : '', // prettier-ignore
        teilen: !!(JEDER && window.GGTEILEN),
        geniessen: !!window.GGGENUSS,
        werk: !!window.GGWB,
        vorschlaege: !!window.GGVOR,
        werkzeuge: gruppen().map(w => ({
          name: w.name,
          satz: w.satz,
          an: w.an,
          bild: zeichen(w, 22),
          wie: w.T ? `data-gruppe="${w.id}"` : `data-${w.q.art}="${esc(w.id)}"`,
          teile: w.T && w.T.map(t => ({ name: t.name, an: t.an, wie: `data-${t.art}="${esc(t.id)}"` })),
        })),
        fuss: [
          ['data-gg="ende"', JEDER ? 'Meine Gärten' : 'Planung beenden'],
          ...(window.GGEIN ? [['data-akt="einf"', 'Einführung']] : []),
          ...(window.GGNEU ? [['data-akt="neu"', 'Was ist neu?']] : []),
        ],
      });
    } else if (G.pop === 'jahre' && window.GGJAHRE) {
      h = safe(() => window.GGJAHRE.seite(), ''); // natur-jahre
    } else if (G.pop === 'werkzeuge') {
      const W = gruppen(),
        v = ansichtNow(),
        // (a part that is a look at the plan says so where it is pointed at)
        im = w => (w.wo && !w.wo.includes(v) ? ` – im ${VNAME[w.wo[0]]}` : ''),
        teil = w =>
          `<button type="button" class="gg-chip sm${w.an ? ' on' : ''}" data-${w.art}="${esc(w.id)}" aria-pressed="${w.an}" title="${esc(w.satz + im(w))}">${esc(w.name)}</button>`;
      h =
        '<div class="gg-wz">' +
        GGORD.SPALTEN.map(([k, name]) => {
          const L = W.filter(w => w.s === k);
          return L.length
            ? `<div role="group" aria-label="${name}"><h5 class="gg-mono">${name}</h5>${L.map(w =>
                w.T
                  ? `<div class="gg-wzg"><button type="button" class="gg-fk" data-gruppe="${w.id}" title="${esc(w.satz)}">${zeichen(w)}<span><b>${esc(w.name)}</b></span></button><span class="gg-wzt" role="group" aria-label="${esc(w.name)}">${w.T.map(teil).join('')}</span></div>`
                  : `<button type="button" class="gg-fk${w.an ? ' on' : ''}" data-${w.q.art}="${esc(w.id)}" aria-pressed="${w.an}">${zeichen(w)}<span><b>${esc(w.name)}</b><small>${esc(w.satz + im(w.q))}</small></span></button>`
              ).join('')}</div>`
            : '';
        }).join('') +
        `</div><p class="gg-wz-fuss">${window.GGEIN ? '<button type="button" class="gg-btn sm" data-akt="einf">Einführung</button>' : ''}${window.GGNEU ? '<button type="button" class="gg-btn sm" data-akt="neu">Was ist neu?</button>' : ''}<button type="button" class="gg-btn sm" data-akt="hilfe">So geht es</button><span class="gg-leise">Alles hier findet auch die Suche.</span></p>`;
    } else if (G.pop === 'entwplus') {
      const cur = GBAU.state.entw.cur,
        voll = !GBAU.ALLE.some(k => !GBAU.draftUsed(k)),
        // garten-richtig (V20v): what the draft changes of the garden of today counts too
        leer =
          !GBAU.state.items.length &&
          !(GPLAN.plannedGet ? GPLAN.plannedGet().length : 0) &&
          !Object.keys(GBAU.state.best || {}).length;
      h =
        `<h4>Entwurf ${cur}</h4>${wechsel(cur)}<label class="gg-name">Name<input type="text" maxlength="40" data-entwname value="${esc(GBAU.draftName(cur))}" placeholder="z. B. Laube am Teich"></label>` +
        `<div class="gg-akt"><button type="button" class="gg-btn" data-akt="entwkopie"${voll || leer ? ' disabled' : ''} title="Dieselben Dinge noch einmal, zum Verändern">Als neuen Entwurf kopieren</button><button type="button" class="gg-btn" data-akt="entwleer"${voll ? ' disabled' : ''}>Neuer leerer Entwurf</button><button type="button" class="gg-btn" data-akt="entwweg"${leer ? ' disabled' : ''} title="Alles Geplante dieses Entwurfs entfernen (Rückgängig holt es zurück)">Diesen Entwurf leeren</button></div>` +
        '<p class="gg-fein">Bis zu acht Entwürfe (A–H), jeder mit seinen Bauten und geplanten Pflanzen. Was schon in der Erde steht, bleibt in jedem Entwurf.</p>' +
        // v25-haerte: earlier states – near the top, one line while folded: who needs them has just lost something
        (window.GGSTAENDE ? safe(() => window.GGSTAENDE.html(), '') : '') +
        (window.GGTEILEN ? safe(() => window.GGTEILEN.html(leer), '') : '') + // v25-praxis: the draft as a link
        // garten-richtig (V20v): drafts as files (gg/gg_datei.js)
        (window.GGDATEI
          ? `<h4>Als Datei</h4><div class="gg-akt"><button type="button" class="gg-btn" data-akt="dateieiner"${leer ? ' disabled' : ''} title="Diesen Entwurf als Datei herunterladen">Diesen Entwurf sichern</button><button type="button" class="gg-btn" data-akt="dateialle" title="Alle belegten Entwürfe in einer Datei herunterladen">Alle sichern</button><button type="button" class="gg-btn" data-akt="dateiladen"${voll ? ' disabled' : ''} title="Eine gesicherte Datei in einen freien Entwurf laden">Aus Datei laden …</button></div><p class="gg-fein">${safe(() => window.GGDATEI.gesichert(), '')} Die Datei enthält Bauten, geplante Pflanzen und was der Entwurf am Bestand ändert – zum Aufheben oder für ein anderes Gerät. Geladen wird in einen freien Entwurf, nichts wird ersetzt.</p>`
          : '');
    }
    el.dataset.k = G.pop;
    fill(
      el,
      'pop',
      `<button type="button" class="gg-sq sm gg-popx" data-akt="zu" aria-label="Schließen">${ic('x', 13)}</button>` + h
    );
    // the tools' window hangs under its button, clear of the properties
    let x = '';
    if (G.pop === 'werkzeuge') {
      const b = G.el.top.querySelector('[data-gg="werkzeuge"]').getBoundingClientRect(),
        q = el.parentNode.getBoundingClientRect(),
        w = el.offsetWidth;
      x =
        Math.round(Math.max(12, Math.min(q.width - w - (G.sel ? 336 : 12), b.left - q.left + b.width / 2 - w / 2))) +
        'px';
    }
    if (el.style.left !== x) el.style.left = x;
  }
  function fenster(html) {
    const w = window.open('', '_blank');
    if (!w) return void toast('Das Fenster wurde vom Browser blockiert.', 2600);
    w.document.write(html);
    w.document.close();
  }
  // (planer-pruefer: a sheet to print as the garden plan is one – gbau/gb_blatt.js)
  const textFenster = (titel, text) =>
    fenster(GBBLATT.text(titel, text, `${GBBLATT.garten()} · Entwurf ${GBAU.state.entw.cur}`));
  // what the nursery has beside trees and shrubs: the perennials of the beds by kind, hedges, seed
  const stauden = () =>
    safe(
      () =>
        GBEINKAUF.pflanzen(GBAU.state.items.filter(it => GBPROJ.standOf(it) !== 'gebaut').map(it => GBAU.built(it))),
      ''
    );
  // choose a thing of the plan and bring it into view
  function zeig(art, id) {
    waehle(art, id);
    const v = ansichtNow();
    if (art === 'bau') {
      const it = GBAU.state.items.find(q => q.id === id);
      if (it && v === 'plan') GBAU.zoomTo(it);
      else if (it && v === 'vogel') ansicht('vogel');
    } else if (art === 'pflanze') {
      const it = GPLAN.state.items[id];
      if (it && v === 'plan') {
        P.tx = it.x;
        P.ty = it.y;
        markDirty(true);
        if (SITEPLAN.S.on) SITEPLAN.drawOverlay();
      } else if (it && v === 'vogel') schau(it.x, it.y, 1, 16, 24);
    }
  }
  function onPop(e) {
    // qwen/gartenkalender: pick the month of the garden calendar
    // (a phone: what the bar has on a laptop stands under „Mehr“)
    if (G.pop === 'mehr') {
      // (button: the page itself carries data-gg as well)
      if (e.target.closest('button:is([data-knopf="jahreszeit"],[data-bereich],[data-gg])')) {
        if (!/^(listen|hinweise|entwplus)$/.test((e.target.closest('button[data-gg]') || { dataset: {} }).dataset.gg || '')) pop('mehr'); // prettier-ignore
        return onTop(e);
      }
      if (e.target.closest('[data-hilfe]')) return pop('hilfe');
      if (e.target.closest('[data-nur]')) return (pop('mehr'), void (window.GGNUR && window.GGNUR.setze(true)));
    }
    const wz = /^(werkzeuge|mehr)$/.test(G.pop) && e.target.closest('[data-w], [data-knopf], [data-gruppe]');
    if (wz) return tue(wz.dataset.gruppe || wz.dataset.w || wz.dataset.knopf, wz.dataset.w ? 'w' : wz.dataset.knopf ? 'knopf' : ''); // prettier-ignore
    if (e.target.closest('[data-entw]')) return onTop(e); // (wechsel)
    const z = e.target.closest('[data-zeig]');
    if (z) {
      const [art, ids] = z.dataset.zeig.split(':'),
        L = ids.split(','),
        id = +L[(G.sel && G.sel.art === art ? L.indexOf(String(G.sel.id)) + 1 : 0) % L.length]; // several alike in one row (imPlan): the next with every click
      if (Number.isFinite(id) && id >= 0 && (art !== 'bau' || id > 0)) zeig(art, id);
      return;
    }
    const b = e.target.closest('[data-akt]');
    if (!b) return;
    const a = b.dataset.akt;
    if (a === 'zu') pop(G.pop);
    else if (a === 'jahre' || a === 'listen')
      pop(a); // natur-jahre
    else if (a === 'hilfe') pop(a);
    else if (a === 'gartenjahr' || a === 'anfangen')
      tue(a === 'anfangen' ? 'wochenende' : a); // v26-praxis
    else if (a === 'einf') {
      pop(G.pop); // natur-einfuehrung
      safe(() => window.GGEIN.oeffne());
    } else if (a === 'neu') {
      pop(G.pop);
      window.GGNEU.zeige();
    } else if (b.dataset.akt.startsWith('jahre:')) safe(() => window.GGJAHRE.klick(b.dataset.akt.slice(6)));
    else if (b.dataset.akt.startsWith('stand:'))
      safe(() => window.GGSTAENDE.hole(+b.dataset.akt.slice(6))); // v25-haerte
    else if (a === 'massplan') fenster(GBAU.massplan());
    else if (a === 'gartenplan')
      window.GGGARTENPLAN && window.GGGARTENPLAN.drucke(); // garten-listen
    else if (a === 'abstecken') window.GGPAPIER.abstecken();
    else if (a === 'holz')
      fenster(GBAU.listSeite()); // planer-pruefer
    else if (a === 'pflanz') textFenster('Pflanzliste', GPLAN.listText('plan'));
    else if (a === 'kauf')
      textFenster('Einkaufsliste', [GPLAN.state.items.length ? GPLAN.listText('shop') : '', stauden()].filter(Boolean).join('\n\n')); // prettier-ignore
    else if (a === 'entwleer') {
      if (entwurfNeu('', {})) toast('Entwurf ' + GBAU.state.entw.cur + ' – noch leer.', 2200);
    } else if (a === 'entwkopie') {
      const von = GBAU.state.entw.cur,
        k = entwurfNeu(GBAU.draftName(von), {
          // (v25-haerte: id – a cable or a pipe names the things at its two ends; without it the copy lost all of them)
          items: GBAU.state.items.map(it => ({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, o: it.o })),
          pflanzen: GPLAN.plannedGet ? GPLAN.plannedGet() : [],
          // garten-richtig (V20v): with what the draft changes of the garden of today (a copy had left it out)
          best: JSON.parse(JSON.stringify(GBAU.state.best || {})),
          fremd: GBAU.state.fremd, // v25-haerte: what waits for a newer version too
        });
      if (k) toast(`Entwurf ${k} ist eine Kopie von ${von} – hier weiter verändern.`, 3200);
    } else if (a === 'entwweg') {
      safe(() => window.GGSTAENDE && window.GGSTAENDE.merke()); // v25-haerte
      if (
        gruppe('Entwurf leeren', () => {
          GBAU.clear();
          if (GPLAN.plannedClear) GPLAN.plannedClear();
        })
      )
        toast('Entwurf geleert. „Rückgängig“ holt alles zurück.', 3200);
      syncSel();
    } else if (a === 'teilen')
      safe(() => window.GGTEILEN.klick(b)); // v25-praxis
    else if (a === 'dateieiner' || a === 'dateialle') safe(() => window.GGDATEI.sichere(a === 'dateialle'));
    else if (a === 'dateiladen')
      safe(() =>
        window.GGDATEI.waehleDatei().then(r => {
          if (r && r.ok) syncSel();
          neu();
        })
      );
  }
  // a phone's own buttons (gg/gg_daumen.js)
  const aufDaumen = e =>
    GGDAUMEN.klick(e, {
      pop,
      bibliothek: () => {
        if (G.pop) pop(G.pop);
        api.bibliothek.schalte();
      },
    });
  function onTop(e) {
    if (aufDaumen(e)) return;
    const en = e.target.closest('[data-entw]');
    if (en) {
      const k = en.dataset.entw;
      if (k === GBAU.state.entw.cur) return pop('entwplus');
      if (entwurf(k)) {
        const n = GBAU.state.items.length,
          nm = GBAU.draftName(k);
        toast(
          `Entwurf ${k}${nm ? ' „' + nm + '“' : ''}: ${n ? n + (n === 1 ? ' Teil' : ' Teile') : 'noch leer'}.`,
          2200
        );
      }
      return;
    }
    const kn = e.target.closest('[data-knopf]');
    if (kn) {
      const k = G.knoepfe.find(q => q.id === kn.dataset.knopf);
      if (k) safe(() => k.klick());
      return neu();
    }
    // v44-werk: the three areas
    const ber = e.target.closest('[data-bereich]');
    if (ber) {
      const k = ber.dataset.bereich;
      if (k !== 'geniessen' && window.GGFERTIGUNG && window.GGFERTIGUNG.U.an) window.GGFERTIGUNG.zeige(false);
      if (k === 'geniessen') window.GGGENUSS.start();
      else if (k === 'werkstatt') window.GGWB.an || window.GGWB.oeffne();
      else {
        if (window.GGWB && window.GGWB.an) window.GGWB.zu();
        if (window.GGVOR && window.GGVOR.an) window.GGVOR.zu();
      }
      return neu();
    }
    const b = e.target.closest('[data-gg]');
    if (!b) return;
    const a = b.dataset.gg;
    if (a === 'menu') HUD.setMenu(true);
    else if (a === 'undo') zurueck();
    else if (a === 'redo') vor();
    else if (a === 'hinweise' || a === 'listen' || a === 'entwplus' || a === 'werkzeuge') pop(a);
    else if (a === 'vorschlaege')
      window.GGVOR.an ? window.GGVOR.zu() : window.GGVOR.oeffne(); // v43-vor
    else if (a === 'kosten') pop('listen');
    else if (a === 'ende') GBAU.exit();
  }
  // ---------------- the plan view: what stands today can be chosen, but stays where it is ----------------
  const HOOK = {
    down: () => (G.on ? 'keep' : false),
    tap(e, gp) {
      if (!G.on) return false;
      const S = safe(() => (GPLAN.site ? GPLAN.site() : null), null),
        // v25-werkstatt: a machine of the workshop (gg/gg_bestand.js)
        w = window.GGBEST && window.GGBEST.werkBei ? window.GGBEST.werkBei(gp[0], gp[1]) : null,
        b = w == null && S && S.buildings.find(q => GPLAN.RULES.inPoly(gp[0], gp[1], q.foot)),
        // garten-bestand (V20t): a small thing of today (gg/gg_bestand.js)
        d = w ?? (!b && window.GGBEST && window.GGBEST.dingBei ? window.GGBEST.dingBei(gp[0], gp[1]) : null),
        // garten-bestand: a tree of today – its trunk within reach (gg/gg_bestand.js)
        t = !b && d == null && window.GGBEST ? window.GGBEST.baumBei(gp[0], gp[1]) : null;
      if (b) waehle(b.key === 'pavillon' ? 'pavillon' : 'bestand', b.key);
      else if (d != null) waehle('heute', d);
      else if (t != null) waehle('baum', t);
      else if (
        G.sel &&
        (G.sel.art === 'bestand' || G.sel.art === 'pavillon' || G.sel.art === 'baum' || G.sel.art === 'heute')
      )
        waehle(null);
      return true;
    },
  };
  // ---------------- garten-tempo (V20u): quick frames while something is dragged, the arrows' way ----------------
  // A thing dragged with the camera standing still was drawn like a standing picture: in full quality, and only every 2.5 frame times
  // (game/game.js) – a drag stuttered. A pointer that moves with its button down (a thing, a handle, a line being staked out) or with
  // something armed (the preview follows it) now counts as movement, like walking: quick frames with every step, the sharp one 160 ms
  // after the last.
  // (The loop asks whether the last move was less than 160 ms ago; on a slow graphics card a frame takes longer than that, so the
  // moment is kept fresh by a tick for 400 ms after each step of the pointer – the tick runs just before the loop decides.)
  let ziehT = -1e9;
  window.addEventListener(
    'pointermove',
    e => {
      if (G.on && (e.buttons & 1 || G.armiert || e.pointerType === 'touch')) ziehT = performance.now();
    },
    { capture: true, passive: true }
  );
  for (const ev of ['pointerup', 'pointercancel'])
    window.addEventListener(ev, () => (ziehT = -1e9), { capture: true, passive: true });
  KERN.tick(() => {
    if (G.on && performance.now() - ziehT < 400) MOTION.lastMove = performance.now();
  });
  // an arrow key as a way on the ground: the plan has east to the right and north up; the Vogelblick the site's axis nearest to the look
  // (lage: the garden's own axes, as the plan shows them)
  let pfeilLetzter = { wer: '', t: 0 };
  function pfeilWeg(k, m) {
    let ux = 0,
      uy = 1;
    if (P.mode === 'orbit') {
      const a = ((P.az - GBLAGE.achse) * Math.PI) / 180,
        fx = -Math.sin(a),
        fy = -Math.cos(a);
      if (Math.abs(fx) > Math.abs(fy)) {
        ux = Math.sign(fx);
        uy = 0;
      } else {
        ux = 0;
        uy = Math.sign(fy);
      }
    }
    const rx = uy,
      ry = -ux,
      w = k === 'arrowleft' ? [-rx, -ry] : k === 'arrowright' ? [rx, ry] : k === 'arrowup' ? [ux, uy] : [-ux, -uy];
    return GBLAGE.vek(w[0] * m, w[1] * m);
  }
  // ---------------- keys: the mode's own first, only walking and acting reach the game ----------------
  const GAME_KEYS = new Set([
    'w',
    'a',
    's',
    'd',
    'arrowup',
    'arrowdown',
    'arrowleft',
    'arrowright',
    'shift',
    ' ',
    'c',
    'x',
    'z',
    'e',
    'q',
    'v',
    'f',
    'm',
    'enter',
    'capslock',
    'control',
    'alt',
    'meta',
  ]);
  // v26: a click into the garden takes the writing mark out of a field. The browser would do that by itself, but the tools that draw and grab keep it from it
  // (preventDefault) – after looking for a card in the search, Strg+Z, Entf and Esc went to the search and not to the garden
  window.addEventListener(
    'pointerdown',
    e => {
      const a = document.activeElement,
        t = e.target;
      if (!G.on || !a || !['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName) || !t || !t.closest) return;
      if (t.tagName === 'CANVAS' || (t.closest('svg') && !t.closest('button, label, a, [role=button]'))) a.blur();
    },
    true
  );
  window.addEventListener(
    'keydown',
    e => {
      if (!G.on || HUD.open || HUD.invOpen) return;
      if (document.body.dataset.ggtb || document.body.dataset.ggfilm) return; // natur-tagebuch, natur-einfuehrung: the open diary, the film have the keys (gg/gg_tagebuch.js, gg_einf_film.js)
      const k = String(e.key || '').toLowerCase(),
        v = ansichtNow(),
        stop = () => {
          e.preventDefault();
          e.stopImmediatePropagation();
        };
      // (V52: a check mark one has just set is no field one writes in: Strg+Z takes it back; the space bar and the arrows are its own)
      const feld = document.activeElement,
        haken = !!feld && feld.tagName === 'INPUT' && /^(checkbox|radio)$/.test(feld.type);
      if (haken && /^( |enter|arrow\w+)$/.test(k)) return;
      if (!haken && ['INPUT', 'TEXTAREA', 'SELECT'].includes(feld && feld.tagName)) {
        // typing in the search or a number: Esc leaves the field (and does not open the game's menu)
        if (k === 'escape') {
          document.activeElement.blur();
          stop();
        }
        // (a letter is no part of a number: R turns what is chosen, also while the mark stands in a field of its size)
        if (feld.type !== 'number' || !/^[a-df-z]$/.test(k) || e.ctrlKey || e.metaKey || e.altKey) return;
        feld.blur();
      }
      const mod = e.ctrlKey || e.metaKey;
      // natur-menue: „Nur der Garten“ – what is chosen lets go, then the menus come back (not a window one does not see)
      if (k === 'escape' && window.GGNUR && window.GGNUR.an && safe(() => window.GGNUR.esc(), false)) return stop();
      for (const t of G.tasten) {
        if (t.key !== k || (t.o.ansicht && t.o.ansicht !== v) || !!t.o.strg !== mod) continue;
        if (k === 'escape' && t.o.fenster) continue; // natur-menue: the windows after what is in the hand, the one opened last first
        if (safe(() => (!t.o.wenn || t.o.wenn()) && t.fn(e) === true, false)) return stop();
      }
      if (k === 'tab') {
        if (JEDER) return;
        if (!e.repeat) {
          const L = ['plan', 'vogel', 'fuss'];
          ansicht(L[(L.indexOf(v) + (e.shiftKey ? 2 : 1)) % 3]);
        }
        return stop();
      }
      if (mod && k === 'z') {
        if (e.shiftKey) vor();
        else zurueck();
        return stop();
      }
      if (mod && k === 'y') {
        vor();
        return stop();
      }
      if (mod && k === 'd') {
        if (G.sel && G.sel.art === 'bau' && !e.repeat) GBAU.duplicate(G.sel.id);
        return stop();
      }
      if (mod) return; // the browser's own
      if (k === 'escape') {
        if (HUD.panelOpen && HUD.panelOpen()) return; // a window of the game (clock, façade …) closes first
        if (window.GGFENSTER && safe(() => window.GGFENSTER.esc(e), false)) return stop(); // natur-menue
        if (G.pop) {
          pop(G.pop);
          return stop();
        }
        if (G.armiert) {
          arm(null);
          return stop();
        }
        if (G.sel && v !== 'fuss') {
          waehle(null);
          return stop();
        }
        return; // the game's menu
      }
      if ((k === 'delete' || k === 'backspace') && G.sel && v !== 'fuss') {
        if (G.sel.art === 'bau') GBAU.remove(G.sel.id);
        else if (G.sel.art === 'pflanze') GPLAN.remove(G.sel.id);
        // garten-bestand (V20t): what stands today – taken away, removed or felled in the draft (gg/gg_bestand.js)
        else if (window.GGBEST && window.GGBEST.entferne) window.GGBEST.entferne(G.sel.art, G.sel.id);
        return stop();
      }
      if (k === 'r' && G.sel && G.sel.art === 'bau' && v !== 'fuss') {
        const it = GBAU.state.items.find(q => q.id === G.sel.id);
        if (it && !e.repeat) GBAU.setOpt(it.id, 'az', it.az + (e.shiftKey ? -15 : 15));
        return stop();
      }
      // garten-tempo (V20u): the arrows push what is chosen by 10 cm (Shift: 1 m) – right, left, up and down as the picture shows it.
      // A key held down is one step of „Rückgängig“, however far it went.
      if (/^arrow/.test(k) && G.sel && v !== 'fuss') {
        const d = pfeilWeg(k, e.shiftKey ? 1 : 0.1),
          u0 = GBAU.ui.undo.length,
          h0 = G.hist.length,
          wer = G.sel.art + ':' + G.sel.id,
          now = performance.now();
        let ok = false;
        if (G.sel.art === 'bau') {
          const it = GBAU.state.items.find(q => q.id === G.sel.id);
          if (it)
            ok = GBAU.setze(
              it.id,
              (([x, y]) => ({ x, y }))(GBLAGE.rund(it.x + d[0], it.y + d[1], v => Math.round(v * 100) / 100))
            );
        } else if (window.GGBEST && window.GGBEST.schiebe) ok = safe(() => window.GGBEST.schiebe(G.sel, d), false);
        if (ok) {
          // the push before this one (the same thing, a moment ago) and this one are one step
          if (
            pfeilLetzter.wer === wer &&
            now - pfeilLetzter.t < 1500 &&
            GBAU.ui.undo.length === u0 + 1 &&
            G.hist.length === h0 + 1
          ) {
            GBAU.ui.undo.pop();
            G.hist.pop();
          }
          pfeilLetzter = { wer, t: now };
          MOTION.lastMove = now;
          return stop();
        }
        if (G.sel.art === 'bau' || G.sel.art === 'bestand' || G.sel.art === 'heute' || G.sel.art === 'baum')
          return stop();
      }
      if (k === '?' || k === 'f1') {
        if (!e.repeat) {
          if (HUD.unlock) HUD.unlock();
          pop('hilfe');
        }
        return stop();
      }
      if (k === 'b') {
        if (HUD.unlock) HUD.unlock();
        if (api.bibliothek.suche) api.bibliothek.suche();
        return stop();
      }
      // everything else belongs to the game outside the mode (journal, inventory, discoverer's book, strategy view, dog …)
      if (!GAME_KEYS.has(k) && !/^f\d+$/.test(k)) e.stopImmediatePropagation();
    },
    true
  );
  // on foot Esc lets go of the mouse – for the library and the properties; the menu comes with the next Esc (game/hud.js opens it at
  // once when the mouse is let go, as in games: here that would stand in the way every time)
  document.addEventListener('pointerlockchange', () => {
    if (G.on && !document.pointerLockElement && P.mode === 'walk' && HUD.open) HUD.setMenu(false);
  });
  // ---------------- on and off with the mode ----------------
  function start() {
    if (G.on || !enabled()) return;
    make();
    G.on = true;
    document.body.dataset.gg = '1';
    for (const k of ['top', 'bib', 'eig', 'hebel']) G.el[k].hidden = false;
    G.hist.length = 0;
    G.redo.length = 0;
    G.pop = null;
    G.html = {};
    G.plan = null;
    // our hook of the plan view comes last (what nobody else took)
    const hi = SITEPLAN.hooks.indexOf(HOOK);
    if (hi >= 0) SITEPLAN.hooks.splice(hi, 1);
    SITEPLAN.hooks.push(HOOK);
    // one catalogue, no tabs: the plants' planner works along without its window, and what is planned stands in the garden in every view
    safe(() => {
      if (GBAU.ui.kat !== 'bauten') GBAU.setKat('bauten');
      GPLAN.open({ still: true });
      if (!GPLAN.state.show) GPLAN.setShow(true);
      if (window.GBBILD && window.GBBILD.lade) window.GBBILD.lade();
    });
    G.last = { bau: GBAU.ui.sel || 0, pfl: GPLAN.ui ? GPLAN.ui.sel : -1 };
    G.sel = G.last.bau ? { art: 'bau', id: G.last.bau } : null;
    G.armiert = null;
    KERN.emit('gg:modus', { on: true });
    render();
    // the whole garden from above at first – v25-erleben: chosen on the start page, one comes in by the gate and rises over it (gg/gg_hinein.js)
    if (P.mode !== 'walk') safe(() => ansicht('vogel', { ganz: true }));
    safe(() => window.GGHINEIN && window.GGHINEIN.ankommen());
    markDirty(true);
  }
  function stop() {
    if (!G.on) return;
    G.on = false;
    document.body.dataset.gg = '';
    document.body.dataset.ggv = '';
    document.body.dataset.ggsel = '';
    document.body.dataset.ggarm = '';
    for (const k of Object.keys(G.el)) G.el[k].hidden = true;
    G.sel = null;
    G.armiert = null;
    G.pop = null;
    G.hin = null;
    const hi = SITEPLAN.hooks.indexOf(HOOK);
    if (hi >= 0) SITEPLAN.hooks.splice(hi, 1);
    KERN.emit('gg:modus', { on: false });
    markDirty(true);
  }
  KERN.on('gbau:modus', d => (d && d.on ? start() : stop()));
  // garten-klar: the bar is fitted again when the window changes
  // (v25-menue: and a window pulled wide enough while the old windows are open changes to the workplace)
  window.addEventListener('resize', () => (G.on ? neu() : GBAU.on && enabled() && start()), { passive: true });
  for (const k of ['gbau:auswahl', 'gplan:auswahl', 'gbau:geaendert', 'gplan:geaendert', 'gbau:entwurf'])
    KERN.on(k, syncSel);
  KERN.on('gplan:daten', () => G.on && neu());
  KERN.on('gbau:arm', d => {
    if (!G.on) return;
    if (d && d.typ) setArm({ art: 'bau', id: d.typ });
    else if (G.armiert && G.armiert.art === 'bau') setArm(null);
  });
  KERN.on('gplan:arm', d => {
    if (!G.on) return;
    if (d && d.id) setArm({ art: 'pflanze', id: d.id });
    else if (d && d.gilde) setArm({ art: 'gilde', id: d.gilde });
    else if (G.armiert && (G.armiert.art === 'pflanze' || G.armiert.art === 'gilde')) setArm(null);
  });
  KERN.on('gbau:ansicht', d => {
    if (!G.on) return;
    KERN.emit('gg:ansicht', { v: VIEW[d && d.v] || 'plan' });
    neu();
  });
  KERN.on('gbau:schritt', () => G.on && schritt('gbau'));
  KERN.on('gplan:schritt', () => G.on && schritt('gplan'));
  // v25-haerte: the plan read again after another window of the page changed it: the steps of this one lead nowhere any more
  KERN.on('gbau:gelesen', () => {
    G.hist.length = G.redo.length = 0;
    if (G.on) waehle(null);
    neu();
  });
  // the adviser answers a moment after a change; the clock in the bar follows the game's; the pavilion's phase may change elsewhere
  let lastW = '',
    lastA = null;
  KERN.tick(() => {
    if (!G.on) return;
    const cb = $('clockbtn'),
      ct = cb && cb.querySelector('.hbt') ? cb.querySelector('.hbt').textContent : '',
      w = [
        (GBAU.warnings || []).length,
        (GPLAN.warnings || []).length,
        ct,
        GBAU.ui.view,
        window.PHASE,
        document.body.dataset.variant || '',
      ].join('|');
    // (v26-menue: a new answer counts, not only another number of hints – after „Ausführung“ the same two were about the bench that is gone)
    if (w !== lastW || lastA !== GBAU.warnings) {
      lastW = w;
      lastA = GBAU.warnings;
      neu();
    }
  }, 'gg/gg_rahmen');
  const api = {
    kommt: () => G.on || enabled(), // the mode opens (or is open) under this frame: modus/modus.js (v25-menue) and gbau/gb_modus.js (v25-fluss) ask
    get on() {
      return G.on;
    },
    get sel() {
      return G.sel;
    },
    get armiert() {
      return G.armiert;
    },
    get regale() {
      return G.regale;
    },
    get teile() {
      return G.teile;
    },
    get el() {
      return G.el;
    },
    waehle,
    arm,
    armName,
    ansicht,
    ansichtNow,
    planRahmen,
    schau,
    bestand,
    zeig,
    hierSetzen,
    neu,
    ic,
    esc,
    eur,
    de,
    summe,
    hinweise,
    hinweisGruppen,
    hinweis(t) {
      G.hin = t || null;
      neu();
    },
    // garten-klar: fold-outs that remember (GG.falt.offen(id, default) / .setze(id, open)), the lines of the „?“, the small window
    falt,
    hilfe: { zeile: hilfeZeile, zeilen: hilfeZeilen },
    get fenster() {
      return G.pop;
    },
    zeigeFenster: k => (G.pop === k ? undefined : pop(k)),
    zuFenster: k => !!G.pop && (!k || G.pop === k) && (pop(G.pop), true), // natur-menue
    bibliothek: { regal: o => put(G.regale, o) },
    eigenschaften: { teil: o => put(G.teile, o) },
    leiste: { knopf: o => put(G.knoepfe, o) },
    werkzeug: o => put(G.werkzeuge, o),
    // natur-ordnung: a tool or window by its id, as a click in „Werkzeuge“ does it; all of them for the search
    tue,
    werkzeugAn: id => werkzeuge().some(w => (w.id === id || w.g === id) && w.an),
    funktionen,
    taste(key, fn, o) {
      G.tasten.push({ key: String(key).toLowerCase(), fn, o: o || {} });
    },
    // natur-menue: a window of a module – { id, name, platz: 'links' | 'rechts' | 'unten' | 'oben' | 'ganz', el: () => element, offen: () => is it open,
    // zu: () => close it }. The frame then does the rest (gg/gg_fenster.js): Esc, one window at one place, room for the garden, „Nur der Garten“
    melde: o => put(G.melden, o),
    get gemeldet() {
      return G.melden;
    },
    // … and what a module's own Esc does (GG.taste('escape', fn, { wenn, fenster: id })): true when one of them did something
    escVon: (id, e) =>
      G.tasten.some(
        t =>
          t.key === 'escape' && t.o.fenster === id && safe(() => (!t.o.wenn || t.o.wenn()) && t.fn(e) === true, false)
      ),
    // garten-tempo (V20u): milliseconds since the pointer last dragged or led a preview (tests; quick frames while it is below 400)
    get ziehtSeit() {
      return performance.now() - ziehT;
    },
    // … and since the render loop last counted a movement (render/render.js MOTION.lastMove)
    get bewegtSeit() {
      return performance.now() - MOTION.lastMove;
    },
    // (oben: is this step the one „Rückgängig“ takes back next – v25-haerte)
    // (rechnet: something is still being worked out, „Rückgängig“ stops it – v26-haerte)
    verlauf: { schritt, zurueck, vor, gruppe, rechnet, dazu, verbinde, oben: s => G.hist[G.hist.length - 1] === s },
    entwurf: { neu: entwurfNeu, zeige: entwurf },
    start,
    stop,
  };
  // the queue of the other modules (they never import the workplace): drained now and whenever something is pushed later
  whenLoaded(() => {
    const q = Array.isArray(window.GGQ) ? window.GGQ : [];
    const run = f => safe(() => f(api));
    window.GGQ = { push: run };
    q.forEach(run);
    if (GBAU.on) start();
  });
  return api;
})();
window.GG = GG;
