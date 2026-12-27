// ===================== natur-fertigung 10: „Fertigung“ – end-grain boards as automatically as it goes (GGFERTIGUNG) =====================
// Falko, 23.12.2026, 5:44: „… wie können Stirnholzbretter möglichst automatisiert hergestellt werden … Das natürlich trennen von der Gartenpflege, sondern eher
// auf die Werkstatt beziehen.“ One tool in the row, one sheet: how many minutes of work a board costs, where it jams, four ready stages, the router at work.
//   GGFERTIGUNG.zeige(bool)   .fraese(o)  shows the router at work where it was put (none yet: says so)      .stelle(o)  puts it up beside the workshop first
//   .block(o)  „Vom Block zum Brett“ at the band mill      .zustand()  (tests)
import { $, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { toast } from '../audio/audio.js';
import { P } from '../game/walkable.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBAU } from '../gbau/gb_modus.js';
import { WPREIN } from '../werk/platz_rein.js';
import { WPLATZ } from '../werk/platz.js';
import { FABLAUF } from '../fert/fert_ablauf.js';
import { FMESSEN } from '../fert/fert_messen.js';
import { FBLENDE, GGFRAESE } from './gg_fertigung_fraese.js';
import { GGFKETTE } from './gg_fertigung_kette.js';
import { GGFPLATZ } from './gg_fertigung_platz.js';
import { GGFBRETT } from './gg_fertigung_brett.js';
import { GGFWEG } from './gg_fertigung_weg.js';
import { GGFBLOCK } from './gg_fertigung_block.js';
import { GGFLAUF } from './gg_fertigung_lauf.js';
import { GGFVOR } from './gg_fertigung_vorschlag.js';
import { GGORD } from './gg_ordnung.js';
export const GGFERTIGUNG = (() => {
  const K = GGFKETTE,
    U = { an: false, el: null };
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  const meine = typ => (GBAU.state.items || []).find(q => q.typ === typ) || null;
  // from the plan one goes into the picture first: its lines and names would lie over everything
  function imBild(it, los) {
    const R = rahmen();
    if (P.mode !== 'top' || !R) return los();
    R.ansicht('vogel', { x: it.x, y: it.y, r: 12 });
    setTimeout(los, 1100);
    return true;
  }
  // The router stands where it was put, and works there; nobody sets it up unasked (Falko, 24.12.2026: „… die dann auch im Spiel dort stehen soll, wo sie hingestellt
  // wurde, außer sie steht noch nicht … Dann soll da die Info kommen, dass die Fräse noch aufgebaut werden soll.“)
  function fraese(o = {}) {
    const it = meine('fert-fraese');
    if (!it) {
      toast('Die Fräse steht noch nicht im Garten. Mit „Fräse aufstellen“ kommt sie an die Werkstatt.', 4600);
      return false;
    }
    if (U.an) zeige(false);
    const R = rahmen();
    if (R && R.waehle) R.waehle(null);
    const los = () => GGFRAESE.zeig(it.id, Object.assign({ B: K.Z.B, mass: K.Z.messen }, o));
    // (V52: seen from above the picture stays the same one)
    if (o.oben) return los();
    return imBild(it, () => FBLENDE(los));
  }
  function stelle(o = {}) {
    const id = GGFPLATZ.fraese(),
      R = rahmen();
    if (id) {
      toast('Die Fräse steht jetzt bei der Werkstatt. Verschieben kannst du sie jederzeit.', 4200);
      return fraese(o);
    }
    // (no room for it with a roof: one puts it down oneself)
    if (U.an) zeige(false);
    if (R && R.arm) R.arm('bau', 'fert-fraese');
    toast('Neben der Werkstatt ist kein Platz frei. Klick im Garten dahin, wo die Fräse stehen soll.', 5600);
    return false;
  }
  // V28: the whole story, from the glued panels to the smoked board; the router is one of its chapters
  function block(o = {}) {
    const ort = GGFBLOCK.ort();
    if (!ort) {
      toast('Die Blockbandsäge steht nicht in der Werkstatt. Stell sie dort auf, dann geht es los.', 4600);
      return false;
    }
    if (U.an) zeige(false);
    const R = rahmen();
    if (R && R.waehle) R.waehle(null);
    const los = () => {
      // (should it fail one reads why, instead of a click that does nothing)
      try {
        FBLENDE(() =>
          GGFBLOCK.zeig(
            Object.assign(
              {
                B: K.Z.B,
                wege: K.wege(),
                plan: K.Z.plan || 1,
                laden: K.Z.laden,
                zahlen: K.Z.zahlen,
                tempo: K.Z.tempo,
                gut: K.Z.gut || 1,
                neben: !K.E().zusehen, // (V52: at the router one works on meanwhile, unless one wants to watch)
                fraese,
                stelle,
                steht: () => !!meine('fert-fraese'),
              },
              o
            )
          )
        );
        if (GGFBLOCK.S.an) return;
      } catch (e) {
        console.warn('gg_fertigung block', e);
      }
      toast(
        '„Vom Block zum Brett“ ließ sich hier nicht öffnen. Lade die Seite einmal neu und versuch es noch einmal.',
        5200
      );
    };
    if (P.mode === 'top' && R) {
      R.ansicht('vogel', { x: ort.x, y: ort.y, r: 14 });
      setTimeout(los, 1100);
    } else los();
    return true;
  }
  // „Einrichten“, or away with it; o.dach: which roof (gg/gg_fertigung_vorschlag.js)
  function einrichten(o = {}) {
    const R = rahmen(),
      r = GGFPLATZ.richte(K.Z.stufe, o);
    if (R && R.waehle) R.waehle(null);
    if (!r)
      toast(
        GGFBLOCK.ort()
          ? 'Für diese Stufe ist kein Platz frei. Räum etwas weg oder nimm eine kleinere.'
          : 'Die Blockbandsäge steht nicht in der Werkstatt. An ihr wird alles andere ausgerichtet: Stell sie zuerst auf.',
        4600
      );
    neu();
    return r;
  }
  // through the hall, from machine to machine; it comes back to this sheet
  function folgen() {
    zeige(false);
    const R = rahmen();
    if (R && R.waehle) R.waehle(null);
    const s = GGFPLATZ.steht(),
      it = s && GBAU.state.items.find(q => 'g:' + q.id === s.keys[0]);
    if (!it) return void zeige(true);
    imBild(it, () => FBLENDE(() => GGFWEG.zeig(0)) || zeige(true));
  }
  function mache() {
    if (U.el) return U.el;
    const e = (U.el = document.createElement('section')),
      R = rahmen(),
      bib = R && R.el && R.el.bib;
    e.id = 'ggfertigung';
    e.className = 'gg-fenster';
    e.dataset.platz = 'links';
    e.hidden = true;
    e.setAttribute('aria-label', 'Werkstatt: alle Zahlen');
    ((bib && bib.parentNode) || ($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(e);
    e.addEventListener('click', ev => {
      const b = ev.target.closest('[data-akt]'),
        akt = b && b.dataset.akt;
      if (akt === 'zu') return zeige(false);
      if (akt === 'fraese') return void fraese();
      if (akt === 'stelle') return void stelle();
      if (akt === 'block') return void block();
      if (akt === 'seh') return void block(K.seh(b.dataset.seh)); // (a step of the staircase, right where one sees it: gg/gg_fertigung_treppe.js)
      if (akt === 'messblatt') return void GGFBRETT.seite(FMESSEN.blatt(K.E()));
      if (akt === 'werkstatt') return void ((her = ''), zeige(false), window.GGWB.oeffne('einrichten'));
      if (akt === 'einrichten') return void einrichten();
      if (akt === 'vorschlaege') return void GGFVOR.zeige(true);
      if (akt === 'folgen') return void folgen();
      if (akt === 'weg') return void (GGFPLATZ.weg(), neu());
      if (GGFLAUF.klick(ev, neu) || GGFBRETT.klick(ev) || K.klick(ev)) neu();
      // a fold that was opened stands at the top, with all it has to say
      const f = ev.target.closest('[data-falt]');
      if (f) {
        const q = e.querySelector(`.ff-falt.auf [data-falt="${f.dataset.falt}"]`),
          i = e.querySelector('.gg-inhalt');
        if (q) i.scrollTop += q.getBoundingClientRect().top - i.getBoundingClientRect().top - 2;
      }
    });
    for (const k of ['input', 'change'])
      e.addEventListener(k, ev => {
        const r = GGFLAUF.eingabe(ev) ? 'neu' : GGFBRETT.eingabe(ev, e);
        if (r === 'neu' || (!r && K.eingabe(ev))) neu();
      });
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      e.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    return e;
  }
  function steht() {
    const s = GGFPLATZ.steht();
    if (!s) return '';
    const name = (FABLAUF.stufeVon(s.stufe) || { name: 'Eure Mischung' }).name;
    return `<p class="ff-steht"><b>${name}</b> steht im Garten: ${s.n} Geräte, so wie im Film${s.dach ? ', das Nötige unter Dach' : ', noch ohne Dach'}. Die Pfeile zeigen den Weg des Holzes. Verschiebst du etwas, ändern sich Weg und Film mit. <button type="button" class="ff-link" data-akt="weg">Wieder wegräumen</button></p>`;
  }
  // drawn anew where it stands: the scroll and the focus stay
  function neu() {
    const e = mache(),
      alt = e.querySelector('.gg-inhalt'),
      y = alt ? alt.scrollTop : 0,
      f = document.activeElement && e.contains(document.activeElement) ? document.activeElement : null,
      wer =
        f &&
        Object.entries(f.dataset || {}).find(([k]) =>
          /^(stufe|gr|schritt|falt|akt|regler|zahl|weg|br|bs|bedarf|kosten|mess|menge|gut|platz|tipp\w*|lauf\w*)$/.test(
            k
          )
        );
    e.innerHTML = `${GGORD.kopf('fertigung', 'data-akt="zu"', '', 'Alle Zahlen')}
<div class="gg-inhalt ff">${K.html({ steht: steht(), da: (GGFPLATZ.steht() || {}).stufe, brett: GGFBRETT.html, wahl: GGFBRETT.wahl(), block: true, fraese: !!meine('fert-fraese'), lauf: GGFLAUF.falte })}</div>`;
    // (V42 had a second choice of workshops here, V25 an „Einrichten“ of its own: since V52 both are at one place only, gg/gg_werkbereich.js)
    e.querySelector('.gg-inhalt').scrollTop = y;
    GGFBRETT.an(U.an && !!e.querySelector('.ffb'));
    if (wer) {
      const q = e.querySelector(
        `[data-${wer[0].replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${wer[1]}"]${f.type === 'radio' ? '[value="' + f.value + '"]' : ''}`
      );
      if (q) q.focus({ preventScroll: true });
    }
  }
  // What a stage needs is built in the pauses while one reads, a machine at a time: the first „Einrichten“ and the first look at the router then come at once.
  const DA = new Set(),
    VOR = { id: '', L: [] };
  let wartet = 0;
  function vorbau() {
    clearTimeout(wartet);
    const id = K.Z.stufe + (K.Z.stufe === 'eigen' ? JSON.stringify(K.wege()) : '');
    if (U.an && VOR.id !== id) Object.assign(VOR, { id, L: [['fert-fraese', {}], ...GGFPLATZ.braucht(K.Z.stufe)] });
    const q = U.an && VOR.L.find(e => /^fert-/.test(e[0]) && !DA.has(e[0] + JSON.stringify(e[1])));
    if (!q) return;
    const tu = () => {
      if (!U.an) return;
      DA.add(q[0] + JSON.stringify(q[1]));
      if (GBKAT.typ(q[0])) GBBAU.build(q[0], GBKAT.opts(q[0], q[1]));
      wartet = setTimeout(vorbau, 350);
    };
    wartet = setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(tu, { timeout: 4000 }) : tu()), 500);
  }
  // (from the area „Werkstatt“ one gets here, and back there: the way back stands at the top)
  let her = '';
  function zeige(v = !U.an, von = '') {
    const zurueck = !v && U.an && her;
    her = v ? von : '';
    U.an = !!v;
    neu();
    U.el.hidden = !U.an;
    if (U.an) document.body.dataset.ggfertigung = '1';
    else delete document.body.dataset.ggfertigung;
    GGFPLATZ.linie(U.an && !!GGFPLATZ.steht());
    GGFPLATZ.dach(U.an);
    if (!U.an) {
      GGFBRETT.an(false);
      GGFLAUF.zeige(false);
    }
    vorbau();
    const R = rahmen();
    if (R && R.neu) R.neu();
    if (zurueck && window.GGWB && !window.GGWB.an) window.GGWB.oeffne(zurueck);
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.werkzeug)
      GG.werkzeug({ id: 'fertigung', name: 'Werkstatt', order: 40, an: () => window.GGWB.an, schalte: v => (v ? window.GGWB.oeffne() : window.GGWB.zu()) }); // prettier-ignore
    if (GG.taste) {
      GG.taste('escape', () => (GGFRAESE.zu(), true), { wenn: () => GGFRAESE.S.an, fenster: 'ggfraese' });
      GG.taste('escape', () => (GGFWEG.zu(), true), { wenn: () => GGFWEG.S.an, fenster: 'ggfweg' });
      GG.taste('escape', () => (GGFBLOCK.zu(), true), { wenn: () => GGFBLOCK.S.an, fenster: 'ggfblock' });
    }
    // the frame's rule for windows (natur-menue): Esc, one window at one place, stepping back while something is dragged
    if (GG.melde) {
      GG.melde({
        id: 'ggfertigung',
        name: 'Alle Zahlen',
        platz: 'links',
        el: () => U.el,
        offen: () => U.an,
        zu: () => zeige(false),
      });
      GG.melde({
        id: 'ggfraese',
        name: 'Die Fräse bei der Arbeit',
        platz: 'ganz',
        el: () => document.getElementById('ggfraese'),
        offen: () => GGFRAESE.S.an,
        zu: () => GGFRAESE.zu(),
      });
      GG.melde({
        id: 'ggfweg',
        name: 'Dem Holz folgen',
        platz: 'ganz',
        el: () => document.getElementById('ggfweg'),
        offen: () => GGFWEG.S.an,
        zu: () => GGFWEG.zu(),
      });
      GG.melde({
        id: 'ggfblock',
        name: 'Vom Block zum Brett',
        platz: 'ganz',
        el: () => document.getElementById('ggfblock'),
        offen: () => GGFBLOCK.S.an,
        zu: () => GGFBLOCK.zu(),
      });
    } else if (GG.taste) GG.taste('escape', () => (zeige(false), true), { wenn: () => U.an });
  });
  // ---- on foot: before the router one can start it, before the workshop the sheet opens ----
  const vor = () => {
    if (!rahmen() || P.mode !== 'walk' || GGFRAESE.S.an || GGFWEG.S.an || GGFBLOCK.S.an || U.an) return null;
    let best = null;
    for (const it of GBAU.state.items || [])
      if (it.typ === 'fert-fraese') {
        const d = Math.hypot(it.x - P.x, it.y - P.y);
        if (d < 2.4 && (!best || d < best.d)) best = { d, x: it.x, y: it.y, id: it.id };
      }
    if (best) return best;
    const G = WPLATZ.gebaeude();
    if (!G) return null;
    // … in front of its open side, a step away from the roof's edge
    const q = WPREIN.lokal(G, P.x, P.y),
      dx = Math.max(0, Math.abs(q[0]) - G.l / 2),
      dy = Math.abs(q[1]) - G.d / 2;
    if (dx > 0.5 || dy < 0 || dy > 2.4) return null;
    const p = WPREIN.welt(G, Math.max(-G.l / 2, Math.min(G.l / 2, q[0])), (Math.sign(q[1]) * G.d) / 2);
    return { d: dy, x: p[0], y: p[1], id: 0 };
  };
  KERN.act({
    id: 'fertigung',
    r: 2.6,
    prio: -0.4,
    label: () => (v => (v ? (v.id ? 'Der Fräse zusehen' : 'Werkstatt einrichten und zusehen') : null))(vor()),
    pos: () => (v => (v ? [v.x, v.y, P.feet + 1.1] : [0, 0, -99]))(vor()),
    run: () => {
      const v = vor();
      if (v && v.id) fraese();
      else window.GGWB.oeffne();
    },
  });
  KERN.on('gbau:modus', () => {
    if (GGFRAESE.S.an) GGFRAESE.zu();
    if (GGFBLOCK.S.an) GGFBLOCK.zu();
    if (U.an) zeige(false);
  });
  return {
    U,
    zeige,
    fraese,
    stelle,
    block,
    einrichten,
    folgen,
    meine,
    zustand: () => ({ an: U.an, fraese: GGFRAESE.S.an, B: K.Z.B, stufe: K.Z.stufe }),
  };
})();
window.GGFERTIGUNG = GGFERTIGUNG;
