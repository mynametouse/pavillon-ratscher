// ===================== the start screen: choose a mode (MODUS) – Falko, 2.12.2026 19:25 =====================
// „Grundsätzlich braucht es beim Start der App ein Menü, bei dem man auswählt, in welchen Modus man wechseln möchte, anstatt sich wild durchs
// Menü rechts zu klicken … GTA Ratscher oder Open World oder Gartenplaner, wo auch dazu gehört, dass dieser Turm in der Mitte entsteht.“
// Clicked (2.12.): every start, „Weiter“ at the top; each mode its own lean menu; the garden mode all in one with tabs; all four more modes.
//
// What it does:
//  - At every start a screen of tiles (already while the model loads – a choice made early starts once it stands): three large ones (Offene
//    Welt, Grenzland, Garten planen) and four more (Zombie-Nacht, Ratscher von oben, Zukünfte erproben, Werkstatt Klingenholz);
//    „Weiter“ at the top starts the mode used last. Saved: pav-modus-v1 { last, n }.
//  - v25-menue: whoever has begun a garden finds it at the top with its own picture („Weitermachen“, modus/modus_garten.js); „Garten planen“ is the first tile.
//  - The modes are the features' own start situations (KERN.scenario) – nothing of them is rebuilt here. Changing the mode ends the one
//    that runs (its own stop/exit) and starts the new one; a mode a feature resumes after a reload (Grenzland, Zombie-Nacht) counts as the
//    one running. A mode left by its own button falls back to the open world.
//  - The menu (game/hud.js) shows on top „Modus: … · wechseln“ and only what belongs to the mode (table SHOW); the modes are no longer
//    among the scenes.
//  - Skipped: under test automation (navigator.webdriver) unless ?modus=wahl; with a start of its own in the address (?szenario=,
//    ?workshop=, ?dorf=, ?amt=); ?modus=<id> starts that mode without the screen.
import { $, QS } from '../core/head.js';
import { SAVE } from '../core/save.js';
import { KERN } from '../core/kern.js';
import { LOAD, markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { go } from '../game/player.js';
import { HUD } from '../game/hud.js';
import { toast } from '../audio/audio.js';
import { MODGARTEN } from './modus_garten.js';
import { MODGREIN } from './modus_garten_rein.js';
import { GGEINFILM } from '../gg/gg_einf_film.js'; // natur-einfuehrung

export const MODUS = (() => {
  const KS = SAVE.key('pav-modus-v1', {
    owner: 'modus',
    def: { last: null, n: 0 },
    check: s => !!s && typeof s === 'object',
  });
  const st = Object.assign({ last: null, n: 0 }, SAVE.get(KS));
  const keep = () => SAVE.set(KS, st);
  const W = window;
  // ---------------- the modes: what they are, how they start, whether they run, how they end ----------------
  const MODES = [
    // (v25-menue: the garden planner stands first – it is what Falko works in, 23.12.2026)
    {
      id: 'garten',
      // (Falko, 23.12.2026: der große Pavillon „existiert noch nicht und soll in der Standardvariante auch nicht angezeigt werden, sondern nur optional
      // hinzugefügt werden können … grundsätzlich wollen wir vom jetzigen Heute-Stand ausgehen, wo die Garage noch da steht“)
      name: 'Garten planen',
      text: 'Den Garten von heute umgestalten: runde Wege, Beete, Wiesen, Lauben, Sauna, Teich und Bäume – mit Berater, Plan und Kosten.',
      big: true,
      run: () => {
        // it begins with today's garden, the old garage on its slab, as the open world does (Falko, 22.12.2026: the pavilion „ist nur eine
        // Zukunftsvision und soll in der Standardvariante bei Start nicht stehen, sondern die Garage“); the pavilion grows in the library
        // under „Ideen“ – v25-menue: its tab in the old windows never opens by itself either
        W.GBAU.enter(W.GG && W.GG.kommt && W.GG.kommt() ? '3d' : 'plan');
        // the draft the start page offered, if it is not the one shown last
        const k = U.entwurf;
        U.entwurf = '';
        if (k && k !== W.GBAU.state.entw.cur) W.GBAU.draft(k);
      },
      // natur-geniessen: straight into it on foot, everything in use, no menus (gg/gg_geniessen.js)
      alt: ['geniessen', 'Garten genießen, ohne Planung'],
      on: () => !!(W.GBAU && W.GBAU.on),
      stop: () => {
        if (W.GBAU && W.GBAU.on) W.GBAU.exit();
        if (W.GPLAN && W.GPLAN.ui && W.GPLAN.ui.open) W.GPLAN.close();
      },
    },
    {
      id: 'welt',
      name: 'Offene Welt',
      text: 'Garten, Dorf und Umgebung frei erkunden: Leute treffen, Auto und Traktor fahren, Bäume fällen, Aufgaben erledigen.',
      big: true,
      run: () => {
        if (P.mode !== 'walk') go('garten');
      },
    },
    {
      id: 'grenzland',
      name: 'Grenzland',
      sub: 'GTA Ratscher',
      text: 'Missionen zwischen Ratscher und Schleusingen, Fahndung, Radio und Handy – eine eigene Geschichte mit eigenem Spielstand.',
      note: 'für Erwachsene',
      big: true,
      scen: 'grenzland',
      on: () => !!(W.GLSTATE && W.GLSTATE.on),
      stop: () => W.GRENZLAND && W.GRENZLAND.stop && W.GRENZLAND.stop(true),
    },
    {
      id: 'zombie',
      name: 'Zombie-Nacht',
      text: 'Am 31. Oktober heult die Sirene: überleben bis zum Bus um 4 Uhr der dritten Nacht.',
      note: 'für Erwachsene',
      scen: 'zombie',
      on: () => !!(W.ZSTATE && W.ZSTATE.on),
      stop: () => W.ZOMBIE && W.ZOMBIE.stop && W.ZOMBIE.stop(true),
    },
    {
      id: 'strategie',
      name: 'Ratscher von oben',
      text: 'Von oben planen und lenken: Garten, Wald und Dorf entwickeln, Bauprojekte führen.',
      scen: 'strategie',
      on: () => !!(W.STRAT && W.STRAT.on),
      stop: () => W.STRAT && W.STRAT.stop && W.STRAT.stop(),
    },
    {
      id: 'zukunft',
      name: 'Zukünfte erproben',
      text: 'Zeitreise bis 2060: zwei Zukünfte des Dorfs nebeneinander – Wald, Wasser, Energie.',
      scen: 'zukunft',
      alt: ['workshop', 'als Workshop für den Beamer'],
      on: () => !!((W.ZUKUNFT && W.ZUKUNFT.S && W.ZUKUNFT.S.on) || (W.WORKSHOP && W.WORKSHOP.S && W.WORKSHOP.S.on)),
      stop: () => {
        if (W.WORKSHOP && W.WORKSHOP.S && W.WORKSHOP.S.on && W.WORKSHOP.leave) W.WORKSHOP.leave();
        if (W.ZUKUNFT && W.ZUKUNFT.S && W.ZUKUNFT.S.on && W.ZUKUNFT.exit) W.ZUKUNFT.exit();
      },
    },
    {
      id: 'werkstatt',
      name: 'Werkstatt Klingenholz',
      text: 'Ein Stirnholz-Schneidebrett bauen: sägen, leimen, hobeln, schleifen, ölen – Schritt für Schritt wie in echt.',
      run: () => {
        go('werkstatt');
        setTimeout(
          () =>
            toast('Werkstatt Klingenholz: am Regal liegt die Leimholzplatte – dort beginnt das Schneidebrett.', 6000),
          900
        );
      },
    },
  ];
  const BY = Object.fromEntries(MODES.map(m => [m.id, m]));
  // V54 (Falko, 28.12.2026, 9:13: „… dass ich den allgemeinen Gartenplaner auch vom Privatgartenplaner starten möchte, also vom Hauptmenü starten können möchte“): a page of its own
  // beside this one, so a link and no mode. The general planner is built from this program too (it sets PAV_RAUM): there is no link to itself in it.
  const PLANER = W.PAV_RAUM
    ? null
    : {
        id: 'planer',
        name: 'Anderen Garten planen',
        text: 'Für jedes Grundstück in Deutschland: Ort suchen, Grenze setzen, Vorschläge für den ganzen Garten ansehen und hindurchgehen.',
        note: 'eigene Seite',
        big: true,
        href: MODGREIN.planer(location),
      };
  // the modes are chosen here, no longer among the scenes of „Erleben“
  const SCEN_OUT = [
    'grenzland',
    'grenzland2',
    'zombie',
    'strategie',
    'zukunft',
    'workshop',
    'gartenbau',
    'gartenplaner',
  ];
  function hideScenes() {
    for (const n of SCEN_OUT) if (KERN.scenario(n)) KERN.scenario(n, { menu: false });
  }
  const U = {
    cur: null,
    open: false,
    early: !LOAD.ready,
    queued: null,
    el: null,
    ingame: false,
    busy: false,
    entwurf: '',
  };
  // the mode running now: a feature's own flag first, else the open world (or the workshop, which is the open world started there)
  function running() {
    for (const m of MODES) if (m.on && m.on()) return m.id;
    return U.cur === 'werkstatt' ? 'werkstatt' : 'welt';
  }
  // ---------------- start a mode ----------------
  function leaveOthers(keep) {
    for (const m of MODES)
      if (m.id !== keep && m.stop && m.on && m.on())
        try {
          m.stop();
        } catch (e) {
          console.warn('modus: stop', m.id, e);
        }
  }
  function start(id, how) {
    const m = BY[id] || BY.welt;
    if (U.open && U.ingame && m.id === U.cur && !how) return close(); // the one running: back to it
    if (!LOAD.ready) {
      // chosen while loading: it starts as soon as the model stands
      U.queued = { id: m.id, how };
      renderPicker();
      return;
    }
    close();
    U.busy = true;
    try {
      leaveOthers(m.id);
      // (natur-geniessen: the garden one plans is entered on foot also while the planner is open)
      if (!(m.on && m.on()) || (how === 'alt' && m.id === 'garten')) {
        const scen = how === 'alt' && m.alt ? m.alt[0] : m.scen;
        if (scen) {
          const s = KERN.scenario(scen);
          if (s) {
            s.run();
            KERN.emit('scenario', { name: scen, modus: true });
          }
        } else if (m.run) m.run();
      }
    } catch (e) {
      console.warn('modus: start', m.id, e);
      toast('Dieser Modus ließ sich nicht starten.', 4000);
    }
    U.busy = false;
    set(m.id);
    st.n++;
    keep();
    markDirty(true);
  }
  function set(id) {
    if (U.cur === id) return;
    U.cur = id;
    document.body.dataset.modus = id;
    if (st.last !== id) {
      st.last = id;
      keep();
    }
    applyMenu();
    KERN.emit('modus', { id });
  }
  // a mode left or started its own way (its own exit button, a scene, a reload that resumes it)
  KERN.tick(() => {
    if (U.busy || U.open || !LOAD.ready || U.passive) return;
    const r = running();
    if (U.cur && r !== U.cur && !(U.cur === 'werkstatt' && r === 'welt')) set(r);
  }, 'modus/modus');

  // ---------------- the menu of a mode: only what belongs to it (selector → modes; everything not listed stays in every mode) ----------------
  const SHOW = [
    ['[data-go="orte"]', ['welt', 'werkstatt', 'garten']],
    ['[data-page="orte"] .msec[aria-label="Nachbarn"]', ['welt', 'werkstatt']],
    ['[data-page="orte"] .msec[aria-label="Weiter weg"]', ['welt', 'werkstatt']],
    ['[data-page="orte"] .msec[aria-label="Fahrzeuge"]', ['welt', 'werkstatt']],
    ['[data-go="erleben"]', ['welt', 'werkstatt', 'garten']],
    ['[data-page="erleben"] .msec[aria-label="Szenen"]', ['welt', 'werkstatt']],
    ['#workshopbtn', []],
    ['[data-go="gestalten"]', ['garten']],
    ['#gbaubtn', []],
    ['#gplanbtn', []],
    ['#questbtn', ['welt', 'werkstatt', 'grenzland', 'zombie']],
    ['#invbtn', ['welt', 'werkstatt', 'grenzland', 'zombie']],
    ['#tutbtn', ['welt', 'werkstatt']],
    // the card „Nach Suhl“ (welt/suhl.js, once the introduction is done): „Weiter weg“ is out in the garden mode, and its page with all five
    // areas would no longer fit a screen with it
    ['#suhlbtn', ['welt', 'werkstatt', 'grenzland', 'zombie', 'strategie', 'zukunft']],
  ];
  function applyMenu() {
    const menu = $('menu');
    if (!menu || U.passive) return;
    const id = U.cur || 'welt';
    for (const [q, modes] of SHOW)
      for (const el of menu.querySelectorAll(q)) el.classList.toggle('mod-aus', !modes.includes(id));
    // „Zusammen spielen“ stands on top of Erleben (netz/netz_ui.js). The two modes without that page that look at the same world – from above,
    // in another year – have it on their start page, which has room; Grenzland and the Zombie-Nacht take no room (netz/netz.js open())
    const nb = $('netzbtn'),
      own = id === 'strategie' || id === 'zukunft',
      np = nb && menu.querySelector(`.mpage[data-page="${own ? 'start' : 'erleben'}"]`);
    if (np && nb.parentNode !== np) {
      if (own) np.querySelector('.mnav').before(nb);
      else np.prepend(nb);
    }
    // on top of the start page: the mode now and the way to change it
    let bar = $('mmodus');
    if (!bar) {
      const pg = menu.querySelector('.mpage[data-page="start"]');
      if (!pg) return;
      bar = document.createElement('div');
      bar.id = 'mmodus';
      bar.className = 'mmodus';
      bar.innerHTML =
        '<span class="mm-l">Modus</span><b></b>' +
        (PLANER
          ? `<a class="mm-b" href="${esc(PLANER.href)}" title="${esc(PLANER.text)} Euer Garten hier bleibt gespeichert.">${esc(PLANER.name)}</a>`
          : '') +
        '<button type="button" class="mm-b" title="Zur Auswahl der Modi – der jetzige wird beendet, sobald du einen anderen wählst">Modus wechseln</button>';
      pg.insertBefore(bar, pg.firstChild);
      bar.querySelector('button').addEventListener('click', () => {
        HUD.setMenu(false);
        openPicker(true);
      });
    }
    bar.querySelector('b').textContent = (BY[id] || BY.welt).name;
  }
  KERN.on('menu:page', () => {
    if (U.passive) return;
    hideScenes();
    applyMenu();
  });

  // ---------------- the screen of tiles ----------------
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function tile(m) {
    const q = U.queued && U.queued.id === m.id,
      now = U.ingame && U.cur === m.id;
    return (
      `<div class="md-tile${m.big ? ' big' : ''}${q ? ' wait' : ''}" data-m="${m.id}">` +
      (m.href
        ? `<a class="md-go" href="${esc(m.href)}" aria-describedby="md-t-${m.id}">`
        : `<button type="button" class="md-go" data-go="${m.id}" aria-describedby="md-t-${m.id}">`) +
      `<span class="md-pic" style="--pic:url('modus/${m.id}.jpg')"></span>` +
      `<span class="md-txt"><b>${esc(m.name)}</b>${m.sub ? `<i>${esc(m.sub)}</i>` : ''}<small id="md-t-${m.id}">${esc(m.text)}</small>` +
      `${m.note ? `<em>${esc(m.note)}</em>` : ''}${q ? '<em class="md-q">startet, sobald geladen</em>' : now ? '<em class="md-q">läuft gerade</em>' : ''}</span></${m.href ? 'a' : 'button'}>` +
      (m.alt ? `<button type="button" class="md-alt" data-go="${m.id}" data-how="alt">${esc(m.alt[1])}</button>` : '') +
      '</div>'
    );
  }
  function renderPicker() {
    if (!U.el) return;
    const last = BY[st.last],
      cont = U.ingame ? (U.cur && BY[U.cur]) || null : st.n > 0 && last ? last : null;
    let h = '<div class="md-in" role="dialog" aria-modal="true" aria-labelledby="md-h">';
    h += `<header class="md-head"><div><h1 id="md-h">Pavillon Ratscher</h1><p>${U.ingame ? 'Wähle einen anderen Modus – der jetzige wird dabei beendet, Spielstände bleiben erhalten.' : 'Garten, Dorf und Umgebung bei Ratscher im Thüringer Wald. Was möchtest du tun?'}</p></div>${U.ingame ? '<button type="button" class="md-x" data-x aria-label="Schließen">×</button>' : ''}</header>`;
    // v25-menue (lead, 23.12.2026: „wer schon einen Entwurf hat, soll mit einem Klick darin weitermachen können“): one's own garden first, then the mode used
    // last, if that was another one
    const g = U.ingame ? null : MODGARTEN.karte(),
      warte = g && U.queued && U.queued.id === 'garten' && U.entwurf === g.k,
      W1 = g
        ? `<button type="button" class="md-garten" data-go="garten" data-entw="${esc(g.k)}"><span class="md-pic" style="--pic:url('${g.bild || 'modus/garten.jpg'}')"></span><span><small>Weitermachen</small><b>${esc(g.name || 'Dein Garten')}</b><em>${esc(warte ? 'startet, sobald geladen' : g.satz)}</em></span><i aria-hidden="true">→</i></button>`
        : '',
      W2 =
        cont && !(g && cont.id === 'garten')
          ? `<button type="button" class="md-cont" data-go="${cont.id}" data-cont="1"><span class="md-pic" style="--pic:url('modus/${cont.id}.jpg')"></span><span><small>${U.ingame ? 'Zurück zu' : 'Weiter'}</small><b>${esc(cont.name)}</b></span><i aria-hidden="true">→</i></button>`
          : '';
    if (W1 || W2) h += W1 && W2 ? `<div class="md-weiter">${W1}${W2}</div>` : W1 + W2;
    // natur-einfuehrung: the film is there at once, the model may load meanwhile
    const kino = U.ingame
      ? ''
      : '<button type="button" class="md-film" data-film><i aria-hidden="true"><svg viewBox="0 0 16 16" width="13" height="13"><path d="M5 3.2v9.6L13 8z" fill="currentColor"/></svg></i><b>Film ansehen</b><small>80 Sekunden</small></button>';
    if (!(W1 || W2) && !U.ingame)
      h += `<div class="md-neuzeile">${kino}<p class="md-new">Neu hier? Sieh dir erst den Film an, dann <b>Garten planen</b>: Der Garten von heute steht schon da, du stellst dazu, was dir gefällt. Nur umsehen: <b>Offene Welt</b>.</p></div>`;
    else h += kino;
    h +=
      `<div class="md-grid${PLANER ? ' vier' : ''}">` +
      MODES.filter(m => m.big)
        .flatMap(m => (m.id === 'garten' && PLANER ? [m, PLANER] : [m]))
        .map(tile)
        .join('') +
      '</div>';
    h +=
      '<h2 class="md-more">Weitere Modi</h2><div class="md-grid sm">' +
      MODES.filter(m => !m.big)
        .map(tile)
        .join('') +
      '</div>';
    h += `<footer class="md-foot"><div class="md-load"${LOAD.ready ? ' hidden' : ''}><i></i><span></span></div><small>Wechseln geht jederzeit: Menü (☰ oder Esc) → „Modus wechseln“.</small></footer>`;
    h += '</div>';
    U.el.innerHTML = h;
    loadState();
  }
  // the loading's progress under the tiles
  function loadState() {
    const box = U.el && U.el.querySelector('.md-load');
    if (!box) return;
    if (LOAD.ready) {
      box.hidden = true;
      return;
    }
    const ld = $('loading'),
      f = LOAD.total ? Math.min(1, LOAD.done / LOAD.total) : 0;
    box.querySelector('i').style.setProperty('--f', String(Math.max(0.04, f)));
    const was = ld && ld.textContent ? ld.textContent.split('\n')[0].slice(0, 90) : 'Das Modell wird geladen …';
    // (the loader's own line may say how far it is)
    box.querySelector('span').textContent = was + (f && !was.includes('%') ? ` (${Math.round(f * 100)} %)` : '');
  }
  // natur-einfuehrung: the film over the start page (gg/gg_einf_film.js); afterwards into the garden, or back to the choice
  function kinoAn(film) {
    GGEINFILM.spiele({
      film, // (?film=garten, werkstatt, geniessen: one of the longer ones)
      wege: [
        ['garten', 'Garten planen', 'Der Garten von heute steht schon da'],
        ['wahl', 'Zur Auswahl', 'Alle Modi auf einen Blick'],
      ],
      wahl: k => {
        if (k === 'garten') start('garten');
      },
    });
  }
  function makePicker() {
    if (U.el) return U.el;
    const el = document.createElement('div');
    el.id = 'modus';
    el.hidden = true;
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-x')) return close();
      if (b.hasAttribute('data-film')) return kinoAn();
      if (b.dataset.go) {
        if (U.ingame && b.dataset.cont) return close();
        U.entwurf = b.dataset.entw || '';
        start(b.dataset.go, b.dataset.how);
      }
    });
    U.el = el;
    return el;
  }
  function openPicker(ingame) {
    makePicker();
    U.ingame = !!ingame;
    U.open = true;
    document.body.dataset.modwahl = '1';
    renderPicker();
    U.el.hidden = false;
    try {
      if (HUD.unlock) HUD.unlock();
    } catch (e) {}
    setTimeout(() => {
      const f = U.el.querySelector('.md-garten, .md-cont') || U.el.querySelector('.md-go');
      if (f)
        try {
          f.focus({ preventScroll: true });
        } catch (e) {}
    }, 60);
  }
  function close() {
    if (!U.open) return;
    U.open = false;
    if (U.el) U.el.hidden = true;
    document.body.dataset.modwahl = '';
    markDirty(true);
  }
  // keys while the screen is open: nothing reaches the game; Esc closes it in the game
  window.addEventListener(
    'keydown',
    e => {
      if (!U.open) return;
      if (e.key === 'Escape' && U.ingame) {
        e.preventDefault();
        close();
      }
      e.stopImmediatePropagation();
    },
    true
  );

  // ---------------- at the start ----------------
  const OWN_START = ['szenario', 'workshop', 'dorf', 'amt'],
    want = QS.get('modus'),
    forced = want === 'wahl',
    // (?bretter: the film of the boards, gg/gg_fertigung_link.js)
    direct = want && BY[want] ? want : !want && QS.has('bretter') ? 'garten' : null,
    skip = !forced && (direct || OWN_START.some(k => QS.has(k)) || navigator.webdriver);
  // under test automation without ?modus the page stays as it was (menu, scenes) – the older tests click their way as before
  U.passive = !!navigator.webdriver && !want && !direct;
  if (!skip) openPicker(false);
  // natur-einfuehrung: a link that begins with the film (?film), for whoever sees the garden for the first time
  if (!skip && QS.has('film')) kinoAn(QS.get('film'));
  // ---------------- natur-start: the planner opens with the page, not after it ----------------
  // It used to open half a second after the garden had come in sight: the light of its own hour, its view and its shelves were worked out then, one picture dissolved into another. Is
  // „Garten planen“ chosen while the page still loads – by the address or on the start page –, its light and its view are there before the graphics are prepared (vorher, boot/boot.js), so
  // what is prepared is what one sees, and it is open when the loading picture goes (los)
  const V = { an: !QS.has('spaeterplaner'), P0: null },
    BLICK = ['r', 'az', 'el'];
  const kommt = () =>
    V.an &&
    !U.passive &&
    (U.queued ? U.queued.id === 'garten' && U.queued.how !== 'alt' : direct === 'garten') &&
    !!(W.GBAU && W.GG && W.GG.kommt && W.GG.kommt());
  function vorher() {
    if (LOAD.ready || V.P0 || !kommt() || !W.GGTAGLICHT || !W.GGANSICHT) return;
    V.P0 = { tgt: P.tgt.slice() };
    for (const k of BLICK) V.P0[k] = P[k];
    try {
      W.GGTAGLICHT.frueh(true);
      if (P.mode === 'orbit') W.GGANSICHT.geh('vogel', { ganz: true, sofort: true });
    } catch (e) {
      console.warn('modus: vorher', e);
    }
  }
  // the view the game had: the planner keeps it for the way back
  function zurueck() {
    if (!V.P0) return;
    P.tgt = V.P0.tgt;
    for (const k of BLICK) P[k] = V.P0[k];
  }
  let begonnen = false;
  function los() {
    if (begonnen || !LOAD.ready) return;
    begonnen = true;
    clearInterval(iv);
    U.early = false;
    if (U.passive) return;
    hideScenes();
    const beginne = () => {
      if (U.queued) {
        const q = U.queued;
        U.queued = null;
        start(q.id, q.how);
      } else if (direct) start(direct);
      else {
        set(running());
        if (U.open) renderPicker();
      }
    };
    zurueck();
    if (!kommt()) {
      if (V.P0) W.GGTAGLICHT.frueh(false);
      return void setTimeout(beginne, 450);
    }
    // (no flight there, the picture is the one that was prepared)
    try {
      if (V.P0) W.GGANSICHT.S.gleich = true;
      beginne();
    } finally {
      W.GGANSICHT.S.gleich = false;
    }
  }
  const iv = setInterval(() => {
    if (U.open && !U.ingame) loadState();
    los();
  }, 250);

  return {
    MODES,
    PLANER,
    start,
    vorher,
    los,
    open: () => openPicker(true),
    close,
    running,
    get cur() {
      return U.cur;
    },
    get choosing() {
      return U.open || !!U.queued;
    },
    get state() {
      return Object.assign({}, st);
    },
  };
})();
window.MODUS = MODUS;
