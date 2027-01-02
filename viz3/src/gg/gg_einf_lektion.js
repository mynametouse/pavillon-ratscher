// ===================== natur-einfuehrung 3: the lessons, step by step (GGEINLEKTION) =====================
// One lesson for every area of the bar. The same steps serve both ways one can go through them (gg/gg_einf.js): „Mitmachen“ – one does it oneself, the card
// notices when it is done –, and „Zeig mir“ – the planner does it with a pointer of its own, one reads and clicks on.
//   { id, titel,
//     satz(c, mach)   what the card says now: it may change while one is at it
//     ziel(c)         what it speaks of: an element, a place in the garden { w: [x, y, z] }, or null
//     beginn(c, H)    when the step comes · fertig(c) is it done? · tu(H, c) the planner does it (async) · raus(c, H) when it is left
//     geht()          is there anything to do here? · weiter: the word on the button, for a step without a task of its own · knoepfe: [[id, word]] }
// c: the step's own memory, H: the hands (gg/gg_einf.js: klick, zieh, taste, halte, warte, zu, uebung …). Nothing here keeps anything: what is tried in the garden
// lies in a draft of its own („Übung“), a workshop is only lent, enjoying changes nothing.
import { LAGE } from '../core/gartenrahmen.js';
import { KERN } from '../core/kern.js';
import { P } from '../game/walkable.js';
import { PLAY } from '../game/play.js';
import { CLOCK } from '../time/clock.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGDAUMEN } from './gg_daumen.js';
import { GGEINREIN as RN } from './gg_einf_rein.js';
export const GGEINLEKTION = (() => {
  const q = s => document.querySelector(s),
    da = e => !!e && !e.hidden && e.getClientRects().length > 0,
    T = t => `<kbd>${t}</kbd>`,
    // (v60) with fingers there is neither a key nor the wheel of a mouse: the same step in other words
    F = () => !!(window.GGFINGER && window.GGFINGER.an()),
    // (a phone has a bar of its own, gg/gg_daumen.js: what stands at the top on a laptop lies under „Mehr“ – the pointer shows that first, then the tile)
    H_ = () => GGDAUMEN.an(),
    offen = () => !!q('#ggpop:not([hidden])[data-k="mehr"]'),
    knopf = was => GGDAUMEN.knopf(was),
    hin = async (H, was) => {
      if (H_() && !offen()) {
        await H.klick(() => knopf(was));
        await H.warte(0.7);
      }
      await H.klick(() => knopf(was));
    },
    safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        return d;
      }
    };
  // a place of the garden drawing (x to the right, y up) in the world, h above the ground
  const ort = (x, y, h = 0) => {
    const [X, Y] = LAGE.nach(x, y);
    return [X, Y, (safe(() => KERN.ground(X, Y), 0) || 0) + h];
  };
  // (the open lawn beyond the young trees: nothing of today stands there, so the adviser has nothing to say against it)
  const BANK = [-4.6, -11.2],
    BANK2 = [-6.8, -8.8],
    WEG = [
      [-1.4, -2.9],
      [-3.1, -4.5],
      [-4.5, -6.8],
      [-4.7, -9.4],
      [-3.9, -11.9],
      [-1.9, -13.4],
    ];
  const items = () => GBAU.state.items,
    ding = id => items().find(i => i.id === id),
    bankDa = () => items().find(i => i.typ !== 'weg-frei') || null,
    // what is chosen in „Jahreszeit und Licht“ (gg/gg_sonne.js, gg/gg_stimmung.js)
    licht = () =>
      safe(() => {
        const z = window.GGSONNE.zeit();
        return [z.zeit, z.stunde, window.GGSTIMMUNG.cur].join('|');
      }, '');
  // ---------------------------------------------------------------- the library: where one is on the way to a card ----------------------------------------------------------------
  // fach: the shelf, gruppe: its group, fam: the kind. → { ziel, satz } of what comes next, or null when the card has been taken
  function regal(fach, gruppe, fam, name) {
    const GG = window.GG;
    if (GG.armiert) return null;
    const unten = H_() && !!q('#ggbib.zu') && q('#gghebel [data-gd="bibliothek"]');
    if (da(unten)) return { ziel: unten, satz: 'Alles, was in den Garten kann, steht in der <b>Bibliothek</b>. Tippe unten darauf.' }; // prettier-ignore
    const zu = q('#ggbib.zu [data-bib="auf"]');
    if (da(zu))
      return {
        ziel: zu,
        satz: F()
          ? 'Hier geht es zur <b>Bibliothek</b>. Tippe darauf.'
          : 'Links ist die <b>Bibliothek</b>. Klick sie auf.',
      };
    const f = q(`#ggbib .gg-regale [data-fach="${fach}"]`);
    if (f && f.getAttribute('aria-selected') !== 'true')
      return { ziel: f, satz: F() ? `Hier steht alles, was in den Garten kann. Tippe auf <b>${f.textContent.trim()}</b>.` : `Links steht alles, was in den Garten kann. Klick auf <b>${f.textContent.trim()}</b>.` }; // prettier-ignore
    const g = q(`#ggbib h5[data-gruppe="${gruppe}"]`),
      k = q(`#ggbib .gg-card[data-fam="${fam}"]`);
    if (da(k)) return { ziel: k, satz: F() ? `Tippe auf <b>${name}</b>.` : `Klick auf <b>${name}</b>.` };
    if (g) return { ziel: g, satz: F() ? `Tippe auf <b>${gruppe}</b>.` : `Klick auf <b>${gruppe}</b>.` };
    return { ziel: q('#ggbib'), satz: F() ? `Such dir <b>${name}</b> aus.` : `Such dir links <b>${name}</b> aus.` };
  }
  async function nimm(H, fach, gruppe, fam, name) {
    for (let i = 0; i < 6; i++) {
      const r = regal(fach, gruppe, fam, name);
      if (!r) return true;
      await H.klick(() => (regal(fach, gruppe, fam, name) || r).ziel);
      await H.warte(0.35);
    }
    return !!window.GG.armiert;
  }
  const neuSeit = c => items().filter(i => i.id >= c.nid);
  // (v60) on a phone the library and the properties cover the garden: away with both where the step is about the garden itself
  const freieSicht = H => {
    if (!(window.GERAET && window.GERAET.handy)) return;
    safe(() => window.GG.waehle(null));
    const zu = () => {
      const b = q('#ggbib:not(.zu) [data-bib="zu"]');
      if (da(b)) H.leise(b);
    };
    zu();
    // (with the properties gone the library comes back into their place)
    setTimeout(zu, 350);
  };
  // ---------------------------------------------------------------- the garden ----------------------------------------------------------------
  const garten = [
    {
      id: 'umsehen',
      titel: 'Umsehen',
      beginn: c => Object.assign(c, { az: P.az, el: P.el, r: P.r, r0: P.r, d: 0, z: 0 }),
      satz: (c, mach) =>
        !mach
          ? F()
            ? 'Ein Finger dreht den Blick, zwei Finger holen den Garten näher heran.'
            : 'Ziehen dreht den Blick, das Mausrad holt den Garten näher heran.'
          : c.d < 22
            ? F()
              ? 'Zieh mit einem Finger über den Rasen. So drehst du den Blick.'
              : 'Halt die Maustaste gedrückt und zieh über den Rasen. So drehst du den Blick.'
            : F()
              ? 'Gut. Und jetzt <b>zwei Finger</b>: Auseinander holen sie den Garten näher.'
              : 'Gut. Und jetzt das <b>Mausrad</b>: Es holt den Garten näher.',
      ziel: () => null,
      fertig(c) {
        c.d += Math.abs(P.az - c.az) + Math.abs(P.el - c.el);
        c.z = Math.max(c.z, Math.abs(Math.log(P.r / c.r0)));
        c.az = P.az;
        c.el = P.el;
        return c.d >= 22 && c.z > 0.08;
      },
      async tu(H) {
        await H.zieh([H.punkt(0.62, 0.62), H.punkt(0.5, 0.6)], 1.5);
        await H.warte(0.25);
        await H.rad(H.punkt(0.55, 0.55), -5);
      },
    },
    {
      id: 'bank',
      titel: 'Etwas hineinstellen',
      beginn: (c, H) => {
        c.nid = GBAU.state.nid;
        H.blick(BANK[0] + 1.6, BANK[1] + 2.6, 30, 46);
      },
      satz: (c, mach) => {
        const r = regal('dinge', 'Sitzen und Tische', 'bank', 'Bank');
        return mach
          ? r
            ? r.satz
            : F()
              ? 'Jetzt in den Garten tippen, dorthin, wo sie stehen soll.'
              : 'Jetzt in den Garten klicken, dorthin, wo sie stehen soll.'
          : F()
            ? 'Aussuchen, in den Garten tippen. Schon steht die Bank da.'
            : 'Links aussuchen, in den Garten klicken. Schon steht die Bank da.';
      },
      ziel: () => {
        const r = regal('dinge', 'Sitzen und Tische', 'bank', 'Bank');
        return r ? r.ziel : { w: ort(...BANK), r: 34 };
      },
      fertig: c => neuSeit(c).length > 0 && !safe(() => window.GG.ziehtSeit < 150, false),
      async tu(H) {
        if (await nimm(H, 'dinge', 'Sitzen und Tische', 'bank', 'Bank')) await H.klick({ w: ort(...BANK), r: 34 });
      },
      raus: () => safe(() => window.GG.arm(null)),
    },
    {
      id: 'schieben',
      titel: 'Verschieben und drehen',
      geht: () => items().length > 0,
      beginn: c => {
        const it = items()[items().length - 1];
        Object.assign(c, { id: it.id, x: it.x, y: it.y, az: it.az });
        safe(() => window.GG.waehle('bau', it.id));
      },
      satz: (c, mach) => {
        const it = ding(c.id),
          weit = it && Math.hypot(it.x - c.x, it.y - c.y) > 0.25;
        return !mach
          ? F()
            ? 'Ziehen verschiebt, der weiße Punkt im Ring dreht. Unten stehen Größe, Ausführung und Preis.'
            : `Ziehen verschiebt, ${T('R')} dreht. Rechts stehen Größe, Ausführung und Preis.`
          : weit
            ? F()
              ? 'Gut. Und jetzt zieh am <b>weißen Punkt</b> im Ring, das dreht sie.'
              : `Gut. Und jetzt ${T('R')}, das dreht sie ein Stück.`
            : 'Zieh die Bank an einen anderen Platz.';
      },
      ziel: c => {
        const it = ding(c.id);
        return it ? { w: [it.x, it.y, (KERN.ground(it.x, it.y) || 0) + 0.4], r: 46 } : null;
      },
      fertig: c => {
        const it = ding(c.id);
        return (
          !it ||
          (Math.hypot(it.x - c.x, it.y - c.y) > 0.25 &&
            RN.winkel(it.az, c.az) > 4 &&
            !safe(() => window.GG.ziehtSeit < 300, false))
        );
      },
      async tu(H, c) {
        const it = ding(c.id),
          z = 0.35;
        if (Math.hypot(it.x - c.x, it.y - c.y) <= 0.25)
          await H.zieh([{ w: [it.x, it.y, (KERN.ground(it.x, it.y) || 0) + z] }, { w: ort(...BANK2, z) }], 1.3);
        await H.warte(0.4);
        for (let i = 0; i < 3; i++) {
          H.taste('r');
          await H.warte(0.28);
        }
      },
    },
    {
      id: 'weg',
      titel: 'Einen Weg ziehen',
      beginn: c => {
        c.nid = GBAU.state.nid;
        safe(() => window.GG.waehle(null));
      },
      satz: (c, mach) => {
        const r = regal('wege', 'Wege und Plätze', 'weg', 'Weg');
        return mach
          ? r
            ? r.satz
            : F()
              ? 'Zieh mit dem Finger durchs Gras. Rund wird er von selbst.'
              : 'Maustaste gedrückt halten und durchs Gras ziehen. Rund wird er von selbst.'
          : F()
            ? 'Wege und Beete zeichnest du mit dem Finger. Rund werden sie von selbst.'
            : 'Wege und Beete zeichnest du mit gedrückter Maustaste. Rund werden sie von selbst.';
      },
      ziel: () => {
        const r = regal('wege', 'Wege und Plätze', 'weg', 'Weg');
        return r ? r.ziel : { w: ort(...WEG[0]), r: 26 };
      },
      fertig: c => neuSeit(c).length > 0,
      async tu(H) {
        if (await nimm(H, 'wege', 'Wege und Plätze', 'weg', 'Weg'))
          await H.zieh(
            WEG.map(p => ({ w: ort(...p) })),
            2.4
          );
      },
      raus: () => safe(() => window.GG.arm(null)),
    },
    {
      id: 'zurueck',
      titel: 'Nichts geht kaputt',
      beginn: (c, H) => {
        c.n = items().length;
        c.weg = false;
        freieSicht(H);
      },
      satz: (c, mach) =>
        !mach
          ? F()
            ? 'Der Pfeil oben nimmt den letzten Schritt zurück, der daneben holt ihn wieder.'
            : `Der Pfeil oben nimmt den letzten Schritt zurück, der daneben holt ihn wieder. Tasten: ${T('Strg')} ${T('Z')} und ${T('Strg')} ${T('Y')}.`
          : !c.weg
            ? F()
              ? 'Der Pfeil oben nimmt den letzten Schritt zurück. Probier es.'
              : `Der Pfeil oben nimmt den letzten Schritt zurück, ${T('Strg')} ${T('Z')} auch. Probier es.`
            : F()
              ? 'Und wieder her damit: der Pfeil daneben.'
              : `Und wieder her damit: der Pfeil daneben, oder ${T('Strg')} ${T('Y')}.`,
      ziel: c => q(`#ggtop [data-gg="${c.weg ? 'redo' : 'undo'}"]`),
      fertig: c => {
        const n = items().length;
        if (n < c.n) c.weg = true;
        return c.weg && n >= c.n;
      },
      async tu(H, c) {
        if (!c.weg) {
          await H.klick(() => q('#ggtop [data-gg="undo"]'));
          await H.warte(0.9);
          c.weg = true;
        }
        await H.klick(() => q('#ggtop [data-gg="redo"]'));
      },
    },
    {
      id: 'licht',
      titel: 'Ein anderes Licht',
      beginn: (c, H) => {
        c.war = licht();
        freieSicht(H);
      },
      satz: (c, mach) =>
        !mach
          ? `${H_() ? 'Unter „Mehr“' : 'Oben'} stehen Jahreszeit und Licht: Morgennebel, Abendlicht, Herbst oder Schnee.`
          : da(q('#ggzeit'))
            ? F()
              ? 'Tippe auf <b>Abendlicht</b>. Oder nimm Herbst oder Schnee.'
              : 'Klick auf <b>Abendlicht</b>. Oder nimm Herbst oder Schnee.'
            : H_()
              ? offen()
                ? 'Tippe auf <b>Jahreszeit und Licht</b>.'
                : 'Jahreszeit und Licht stehen unter <b>Mehr</b>. Tippe unten darauf.'
              : F()
                ? 'Oben stellst du Jahreszeit und Licht ein. Tippe auf das Zeichen.'
                : 'Oben stellst du Jahreszeit und Licht ein. Klick auf das Zeichen.',
      ziel: () => (da(q('#ggzeit')) ? q('#ggzeit [data-stim="abend"]') : knopf('[data-knopf="jahreszeit"]')),
      fertig: c => licht() !== c.war,
      async tu(H) {
        if (!da(q('#ggzeit'))) await hin(H, '[data-knopf="jahreszeit"]');
        await H.warte(0.6);
        await H.klick(() => q('#ggzeit [data-stim="abend"]'));
        await H.warte(1.4);
      },
      raus: (c, H) => H.leise(q('#ggzeit [data-zu]')),
    },
    {
      id: 'hinein',
      titel: 'Hineingehen',
      beginn: (c, H) => {
        Object.assign(c, { x: NaN, y: NaN, w: 0 });
        freieSicht(H);
      },
      satz: (c, mach) =>
        P.mode !== 'walk'
          ? mach
            ? F()
              ? 'Unten wechselst du die Ansicht. Tippe auf <b>Zu Fuß</b>.'
              : 'Unten wechselst du die Ansicht. Klick auf <b>Zu Fuß</b>.'
            : 'Unten wechselst du die Ansicht: Plan, Vogelblick oder mitten hinein.'
          : F()
            ? 'Geh zu deiner Bank: Der Kreis unten links geht, Wischen schaut sich um.'
            : 'Geh mit den Pfeiltasten zu deiner Bank. Umsehen: ziehen, oder am Trackpad mit zwei Fingern.',
      ziel: () => {
        if (P.mode !== 'walk') return q('#gghebel [data-v="fuss"]');
        const it = bankDa();
        return it ? { w: [it.x, it.y, (KERN.ground(it.x, it.y) || 0) + 0.7], r: 40 } : null;
      },
      fertig(c) {
        if (P.mode !== 'walk' || document.body.dataset.ggFlug) return false;
        if (!Number.isFinite(c.x)) Object.assign(c, { x: P.x, y: P.y });
        c.w = Math.max(c.w, Math.hypot(P.x - c.x, P.y - c.y));
        return c.w > 2.5;
      },
      async tu(H) {
        if (P.mode !== 'walk') {
          await H.klick(() => q('#gghebel [data-v="fuss"]'));
          await H.bis(() => P.mode === 'walk' && !document.body.dataset.ggFlug, 6);
          await H.warte(0.6);
        }
        await H.halte('w', 2.4);
      },
    },
    {
      // V65: … and standing before it one moves it (gg/gg_zufuss.js)
      id: 'umstellen',
      titel: 'Umstellen',
      geht: () => !!window.GGZUFUSS && P.mode === 'walk' && !!bankDa(),
      beginn: c => (c.n = window.GGZUFUSS.S.n.hin),
      satz: () =>
        window.GGZUFUSS.traegt
          ? F()
            ? 'Zieh irgendwo auf dem Bild, die Bank wandert mit. Dann <b>Hinstellen</b>.'
            : 'Sie kommt mit, wohin du schaust. Das Mausrad dreht sie, noch ein <b>Klick</b> stellt sie hin.'
          : F()
            ? 'Steht die Bank gut? Tippe auf sie, dann auf <b>Umstellen</b>.'
            : document.pointerLockElement
              ? 'Steht die Bank gut? Geh nah heran, schau sie an, dann ein <b>Klick</b>.'
              : 'Steht die Bank gut? Klick sie an, dann zieh sie, wohin du willst.',
      ziel: () => {
        const it = bankDa();
        return it && !window.GGZUFUSS.traegt ? { w: [it.x, it.y, (KERN.ground(it.x, it.y) || 0) + 0.45], r: 40 } : null;
      },
      fertig: c => window.GGZUFUSS.S.n.hin > c.n,
      async tu(H) {
        const it = bankDa(),
          Z = window.GGZUFUSS;
        if (!it) return;
        P.yaw = P.body = (Math.atan2(it.x - P.x, it.y - P.y) * 180) / Math.PI;
        await H.warte(0.7);
        Z.nimm({ art: 'bau', id: it.id });
        for (let i = 0; i < 24 && Z.traegt; i++) {
          P.yaw += 0.9;
          await H.warte(0.04);
        }
        await H.warte(0.5);
        Z.hin();
        if (Z.traegt) Z.doch();
      },
    },
    {
      id: 'ende',
      titel: 'Das war’s schon',
      satz: (c, mach, H) =>
        `So entsteht hier ein ganzer Garten. ${H.uebt() ? `Was du probiert hast, liegt in <b>Entwurf ${GBAU.state.entw.cur}</b>, dein eigener ist unberührt.` : ''} Kosten, Listen und der Plan zum Drucken stehen ${H_() ? 'unter <b>Mehr</b>' : 'oben rechts'}.`,
      ziel: () => null,
      fertig: () => false,
      async tu() {},
      knoepfe: H =>
        H.uebt()
          ? [
              ['wegraeumen', 'Wegräumen'],
              ['behalten', 'Behalten'],
            ]
          : [['ende', 'Fertig']],
    },
  ];
  // ---------------------------------------------------------------- the workshop ----------------------------------------------------------------
  const WB = () => window.GGWB;
  const werkstatt = [
    {
      id: 'bereich',
      titel: 'Der Bereich Werkstatt',
      geht: () => !WB().S.an,
      satz: () => (H_() ? (offen() ? 'Tippe auf die <b>Werkstatt</b>.' : 'Die Werkstatt steht unter <b>Mehr</b>. Tippe unten darauf.') : F() ? 'Oben links wechselst du zwischen Garten, Werkstatt und Genießen. Tippe auf die <b>Werkstatt</b>.' : 'Oben links wechselst du zwischen Garten, Werkstatt und Genießen. Klick auf <b>Werkstatt</b>.'), // prettier-ignore
      ziel: () => knopf('[data-bereich="werkstatt"]'),
      fertig: () => WB().S.an,
      tu: H => hin(H, '[data-bereich="werkstatt"]'),
    },
    {
      id: 'wahl',
      titel: 'Auswählen',
      satz: (c, mach) =>
        `Fünf fertige Werkstätten, alle hinten am Südrand, die Garage gehört immer dazu.${F() ? ' Einmal tippen, und sie steht im Garten.' : mach ? ' Klick eine an, und sie steht im Garten.' : ' Ein Klick, und sie steht im Garten.'}`,
      ziel: () => {
        const k = !WB().S.id && q('#ggwb [data-wb="giebel"]');
        return k ? k.parentElement : null;
      },
      fertig: () => !!WB().S.E && !WB().S.baut,
      async tu(H) {
        await H.klick(() => q('#ggwb [data-wb="giebel"]'));
        await H.bis(() => !!WB().S.E && !WB().S.baut, 30);
        await H.warte(1.2);
      },
    },
    // V52 (Falko, 27.12.2026: „… einen schönen Einrichtungsmodus haben und eben auch sehr leicht aktivieren und deaktivieren können“): from above, a tick, a machine moved, a board made there
    {
      id: 'einrichten',
      titel: 'Von oben hinein',
      satz: (c, mach) =>
        `Unter <b>Einrichten</b> schaust du von oben in die echte Halle, das Dach ist weg.${mach ? (F() ? ' Tippe darauf.' : ' Klick darauf.') : ''}`,
      ziel: () => q('#ggwb [data-wbk="einrichten"]'),
      fertig: () => WB().S.schritt === 'einrichten',
      async tu(H) {
        await H.klick(() => q('#ggwb [data-wbk="einrichten"]'));
        await H.warte(1);
      },
    },
    {
      id: 'haken',
      titel: 'Was ihr nutzt',
      beginn: c => (c.an = WB().S.E ? WB().S.E.an.join() : ''),
      satz: (c, mach) =>
        `Ein Haken holt eine Maschine oder einen Kniff dazu. Daneben steht, was er spart und kostet, unten sofort die neue Summe.${mach ? ' Setz einen.' : ''}`,
      ziel: () => (e => e && e.closest('li'))(q('#ggwb [data-wean="walze"]')),
      fertig: c => !!WB().S.E && !WB().S.baut && WB().S.E.an.join() !== c.an,
      async tu(H) {
        await H.klick(() => q('#ggwb [data-wean="walze"]'));
        await H.bis(() => !!WB().S.E && !WB().S.baut, 30);
        await H.warte(1.4);
      },
    },
    {
      id: 'umstellen',
      titel: 'Umstellen',
      beginn: c => (c.n = WB().S.vor.length),
      satz: (c, mach) =>
        F()
          ? `${mach ? 'Zieh eine Maschine an ihren neuen Platz' : 'Maschinen lassen sich ziehen'}: Grün passt, rot nicht, der Knopf „Drehen“ dreht sie. Wird es zu eng, sagt es der Plan und bietet ein Dach im Hof an.`
          : `${mach ? 'Zieh eine Maschine an ihren neuen Platz' : 'Maschinen lassen sich ziehen'}: Grün passt, rot nicht, R dreht sie. Wird es zu eng, sagt es der Plan und bietet ein Dach im Hof an.`,
      ziel: () => q('#ggwbn [data-wn="kreis"]') || q('#ggwbn button'),
      weiter: () => 'Weiter',
      fertig: c => WB().S.vor.length > c.n && !WB().S.baut,
      async tu(H) {
        // (one that has room to go: a good step, else a small one)
        const O = window.GGWOBEN,
          L = [0.7, 0.3].flatMap(von => ['kreis', 'bank', 'ende', 'trommel', 'platten', 'trocken', 'oel', 'gravur', 'schrank'].map(k => [k, von])), // prettier-ignore
          [id, von] = L.find(q => O.daneben(...q)) || [],
          d = id && O.daneben(id, von);
        if (!d) return;
        await H.zieh([{ p: O.punkt(id) }, { p: O.punkt(id, d) }], 1.6);
        await H.bis(() => !WB().S.baut, 30);
        await H.warte(1);
      },
    },
    {
      id: 'zusehen',
      titel: 'Zusehen',
      geht: () => WB().S.an && !!WB().S.E,
      satz: (c, mach) =>
        WB().S.schritt === 'zusehen'
          ? '<b>Von oben zusehen</b> zeigt, wie ein Brett durch genau diese Halle läuft, <b>Aus der Nähe</b> jeden Handgriff. Darunter steht, wohin die Minuten gehen.'
          : `Unter <b>Zusehen</b> entsteht darin ein Brett.${mach ? (F() ? ' Tippe darauf.' : ' Klick darauf.') : ''}`,
      ziel: () => (WB().S.schritt === 'zusehen' ? q('#ggwb [data-wba="oben"]') : q('#ggwb [data-wbk="zusehen"]')),
      weiter: () => (WB().S.schritt === 'zusehen' ? 'Weiter' : ''),
      fertig: () => false,
      async tu(H) {
        if (WB().S.schritt !== 'zusehen') await H.klick(() => q('#ggwb [data-wbk="zusehen"]'));
      },
    },
    {
      id: 'ende',
      titel: 'So geht Werkstatt',
      satz: () =>
        'Unter <b>Kaufen, bauen</b> steht, was noch fehlt und wie ihr sie aufbaut. Bis hierhin war alles nur geliehen: Erst <b>Das ist unsere Werkstatt</b> stellt sie in euren Garten.',
      ziel: () => q('#ggwb [data-wba="nimm"]'),
      fertig: () => false,
      async tu() {},
      knoepfe: () => [
        ['werkzu', 'Fenster schließen'],
        ['ende', 'Hier weitermachen'],
      ],
    },
  ];
  // ---------------------------------------------------------------- enjoying it ----------------------------------------------------------------
  const GN = () => window.GGGENUSS;
  const geniessen = [
    {
      id: 'rein',
      titel: 'Einfach hineingehen',
      geht: () => !GN().an,
      satz: () => (H_() ? (offen() ? 'Tippe auf <b>Genießen</b>. Alle Menüs verschwinden, und du stehst im Garten.' : 'Tippe unten auf <b>Mehr</b>, dort steht <b>Genießen</b>.') : F() ? 'Tippe oben auf das Blatt, <b>Genießen</b>. Alle Menüs verschwinden, und du stehst im Garten.' : 'Klick oben auf <b>Genießen</b>. Alle Menüs verschwinden, und du stehst im Garten.'), // prettier-ignore
      ziel: () => knopf('[data-bereich="geniessen"]'),
      fertig: () => GN().an,
      tu: H => hin(H, '[data-bereich="geniessen"]'),
    },
    {
      id: 'gehen',
      titel: 'Ein paar Schritte',
      beginn: c => Object.assign(c, { x: NaN, w: 0 }),
      satz: () => (F() ? 'Der Kreis unten links geht, Wischen schaut sich um.' : 'Mit den Pfeiltasten gehst du. Umsehen: ziehen, oder am Trackpad mit zwei Fingern.'), // prettier-ignore
      ziel: () => null,
      fertig(c) {
        if (document.body.dataset.ggFlug || P.mode !== 'walk') return false;
        if (!Number.isFinite(c.x)) Object.assign(c, { x: P.x, y: P.y });
        c.w = Math.max(c.w, Math.hypot(P.x - c.x, P.y - c.y));
        return c.w > 3.5;
      },
      tu: H => H.halte('w', 3),
    },
    {
      id: 'nutzen',
      titel: 'Alles lässt sich benutzen',
      beginn: c => (c.n = GN().S.n.tun),
      satz: () =>
        F()
          ? 'Stell dich vor einen Stuhl, eine Tür oder den Grill. Ein kleines Zeichen sagt, was geht, Tippen tut es.'
          : `Stell dich vor einen Stuhl, eine Tür oder den Grill. Ein kleines Zeichen sagt, was geht, ${T('E')} oder ein Klick tut es.`,
      ziel: () => null,
      fertig: c => GN().S.n.tun > c.n || !!PLAY.seat,
      async tu(H) {
        safe(() => window.GGVERWEILEN.hin && H.setzen());
        await H.warte(2);
      },
    },
    {
      id: 'abend',
      titel: 'Abend und Nacht',
      beginn: c => Object.assign(c, { n: GN().S.n.zeit, t: CLOCK.t }),
      // (sitting, the same key lets the day run on: gg/gg_verweilen.js)
      satz: () =>
        F()
          ? PLAY.seat
            ? '<b>Anderes Licht</b> lässt den Tag schneller laufen, bis in den Abend. Die Laternen gehen von selbst an.'
            : '<b>Anderes Licht</b> macht Abend, noch einmal die Nacht. Die Laternen gehen von selbst an.'
          : PLAY.seat
            ? `${T('T')} lässt den Tag schneller laufen, bis in den Abend. Die Laternen gehen von selbst an.`
            : `${T('T')} macht Abend, noch einmal ${T('T')} die Nacht. Die Laternen gehen von selbst an.`,
      ziel: () => null,
      fertig: c => GN().S.n.zeit > c.n || Math.abs(CLOCK.t - c.t) > 45,
      async tu(H) {
        H.taste('t');
        await H.warte(3);
      },
    },
    {
      id: 'heim',
      titel: 'Und wieder zurück',
      satz: () => (F() ? '<b>Zurück zum Planen</b> bringt dich dorthin, wo du vorher warst. Am Entwurf hat sich nichts geändert.' : `${T('Esc')} bringt dich dorthin zurück, wo du vorher warst. Am Entwurf hat sich nichts geändert.`), // prettier-ignore
      ziel: () => null,
      fertig: () => !GN().an,
      tu: () => GN().ende(),
    },
  ];
  return { garten, werkstatt, geniessen, regal, ort, BANK, BANK2, WEG };
})();
window.GGEINLEKTION = GGEINLEKTION; // (the film and the tests)
