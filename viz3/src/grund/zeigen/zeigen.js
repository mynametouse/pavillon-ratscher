// ===================== planer: „So geht's“ – a window with a short clip for everything one may want to do (GGZEIG) =====================
// Behind „?“, „Werkzeuge“ and the search, in both gardens. On the left what there is, on the right the clip that goes round and round, what it is good for, how it is done, and a key that leads to
// the place itself, where a ring goes round what is meant and a line says what to do. The keys and gestures of the view stand under the second heading, as they always have (gg/gg_rahmen.js).
// The cards: zeigen_rein.js. The clips are fetched one by one, when they are looked at, never before; whoever saves data or wants no moving pictures sees the pictures and starts them himself.
// The card of the pegs has a film with a voice (pflock_film.js): it waits for a click, and as long as there is none the picture stands alone.
//   GGZEIG.auf(id?)      opens it, at a card          GGZEIG.zu()  → was it open          GGZEIG.schalte()          GGZEIG.offen
//   GGZEIG.probiere(id)  closes it and leads to the place
//   GGZEIG.pfad(name)    where a file of …/planer/ lies, seen from this page
//   GGZEIG.S             { id, seite: 'zeigen' | 'tasten', hin } (tests)
import { $, stage } from '../../core/head.js';
import { KERN } from '../../core/kern.js';
import { P } from '../../game/walkable.js';
import { GBAU } from '../../gbau/gb_modus.js';
import { GGFINGER } from '../../gg/gg_finger.js';
import { FILMSPIEL } from '../ablage/film_spiel.js';
import { stil } from '../karte/stil.js';
import { T } from '../grund_text.js';
import { PFLOCKFILM } from './pflock_film.js';
import { ZEIGREIN as RN } from './zeigen_rein.js';
export const GGZEIG = (() => {
  const MERK = 'gp-zeig-v1', // the cards somebody has seen
    S = { id: '', seite: 'zeigen', hin: '', offen: false },
    safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        return d;
      }
    },
    GG = () => (window.GG && window.GG.on ? window.GG : null),
    finger = () => GGFINGER.an(),
    PLANER = /\/planer(\/|$)/.test(location.pathname), // the planner for everybody, else Falko's own garden
    pfad = name => (PLANER ? '' : 'planer/') + name,
    FILME = { pfloecke: PFLOCKFILM }; // the cards with a film in place of a clip
  const lies = () => safe(() => JSON.parse(localStorage.getItem(MERK) || '[]').filter(id => RN.von(id)), []),
    merke = id => safe(() => localStorage.setItem(MERK, JSON.stringify([...new Set([...lies(), id])])));
  // whoever pays for his data, or wants nothing that moves, starts a clip himself
  const ruhig = () => safe(() => matchMedia('(prefers-reduced-motion: reduce)').matches, false) || safe(() => navigator.connection.saveData, false); // prettier-ignore

  // ---------------- small drawings of what the hands do ----------------
  // a trackpad (on a phone its screen) and the fingers on it: a dot, a ring round it while it is pressed
  const PAD = '<rect x="1" y="1" width="62" height="42" rx="7" class="g"/>',
    TEL = '<rect x="17" y="1" width="30" height="42" rx="6" class="g"/>',
    P1 = (x, y, c, r = 4.6) => `<circle cx="${x}" cy="${y}" r="${r}" class="p ${c}"/>`,
    TASTE = (x, y, c = '') => `<rect x="${x}" y="${y}" width="17" height="17" rx="4" class="g ${c}"/>`,
    ZEICHEN = {
      ziehen: PAD + `<g class="quer"><circle cx="20" cy="22" r="9" class="d"/>${P1(20, 22, '')}</g>`,
      quer: PAD + `<g class="quer">${P1(18, 18, '')}${P1(18, 29, '')}</g>`,
      hoch: PAD + `<g class="auf">${P1(26, 30, '')}${P1(38, 30, '')}</g>`,
      klick: PAD + `<circle cx="32" cy="22" r="9" class="d puls"/>${P1(32, 22, '')}`,
      tasten:
        TASTE(23.5, 3, 'an') +
        TASTE(4, 23) +
        TASTE(23.5, 23) +
        TASTE(43, 23) +
        '<path class="k" d="M32 15v-7m-3 3 3-3 3 3M17 31.500h-8m3-3-3 3 3 3M32 28v7m-3-3 3 3 3-3M47.500 31.500h8m-3-3 3 3-3 3"/>',
      knopf: '<circle cx="32" cy="22" r="17" class="r"/><g class="rund"><circle cx="49" cy="22" r="7" class="w"/></g>',
      kreuz: '<path class="r" d="M8 14 50 6l8 22-36 11z"/><circle cx="32" cy="21" r="10" class="w"/><path class="k" d="M26 21h12M32 15v12m-4-9 4-3.500 4 3.500m0 6-4 3.500-4-3.500m-2-6-3 3 3 3m12-6 3 3-3 3"/>', // prettier-ignore
      f0: TEL + `<circle cx="32" cy="22" r="8" class="d puls"/>${P1(32, 22, '')}`,
      f1: TEL + `<g class="kurz">${P1(26, 22, '')}</g>`,
      f2: TEL + `<g class="eins">${P1(32, 22, '')}</g><g class="zwei">${P1(32, 22, '')}</g>`,
      kreis: '<circle cx="32" cy="22" r="18" class="g"/><g class="kreis"><circle cx="32" cy="22" r="8" class="w"/></g>',
    },
    hand = L =>
      `<ul class="gz-hand">${L.map(([z, w]) => `<li><svg viewBox="0 0 64 44" aria-hidden="true" class="gz-${z}">${ZEICHEN[z]}</svg><span>${esc(w)}</span></li>`).join('')}</ul>`; // prettier-ignore
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ---------------- the window ----------------
  let el = null,
    hole = null, // what is being fetched
    clip = '', // the address of the clip that is on
    stopp = null; // ends the film
  function baue() {
    if (el) return el;
    stil('zeigen', CSS);
    el = document.createElement('div');
    el.id = 'gpzeig';
    el.hidden = true;
    (($('npcpanel') && $('npcpanel').parentNode) || stage).append(el);
    for (const k of ['pointerdown', 'pointerup', 'mousedown', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    el.addEventListener('click', e => {
      if (e.target === el) return void zu();
      const b = e.target.closest('[data-zeig]');
      if (!b) return;
      const [was, w] = b.dataset.zeig.split(':');
      if (was === 'zu') zu();
      else if (was === 'seite') ((S.seite = w), el.classList.remove('frisch'), male());
      else if (was === 'karte') waehle(w, true);
      else if (was === 'los') probiere(S.id);
      else if (was === 'weiter') waehle(RN.nach(S.id), true);
      else if (was === 'spiel') spiele(S.id, true);
      else if (was === 'einf') (zu(), safe(() => window.GGEIN.oeffne()));
    });
    // (a picture that does not come leaves its plain place, no torn one)
    el.addEventListener('error', e => e.target.tagName === 'IMG' && (e.target.style.visibility = 'hidden'), true);
    el.addEventListener('keydown', e => {
      // (it covers everything: Tab goes round in it)
      if (e.key === 'Tab') {
        const L = [...el.querySelectorAll('button,a[href],video[controls]')].filter(sichtbar),
          i = L.indexOf(document.activeElement);
        if (e.shiftKey ? i <= 0 : i === L.length - 1) (e.preventDefault(), L[e.shiftKey ? L.length - 1 : 0].focus());
        return;
      }
      const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!d || S.seite !== 'zeigen' || !e.target.closest('.gz-liste')) return;
      e.preventDefault();
      const n = RN.IDS.length;
      waehle(RN.IDS[(RN.IDS.indexOf(S.id) + d + n) % n], true);
      const b = el.querySelector('.gz-liste [aria-current="true"]');
      if (b) b.focus();
    });
    return el;
  }
  const bild = (id, gross) => `<img src="${pfad(`zeigen/${id}.webp`)}" alt="" ${gross ? 'decoding="sync"' : 'loading="lazy" decoding="async"'}>`, // prettier-ignore
    dauer = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  function male() {
    const G = GG(),
      da = lies(),
      tasten = S.seite === 'tasten',
      v = G ? G.ansichtNow() : 'vogel',
      reiter = (k, n) => `<button type="button" role="tab" aria-selected="${S.seite === k}" data-zeig="seite:${k}">${n}</button>`; // prettier-ignore
    el.innerHTML =
      `<section role="dialog" aria-modal="true" aria-labelledby="gz-t" class="gz-k${tasten ? ' tasten' : ''}"><header><h3 id="gz-t">${T('So geht’s')}</h3>` +
      `<div role="tablist" class="gz-reiter">${reiter('zeigen', T('Kurze Clips'))}${reiter('tasten', finger() ? T('Gesten') : T('Tasten und Gesten'))}</div>` +
      (window.GGEIN
        ? `<button type="button" class="gg-btn sm" data-zeig="einf">${T('Film und Übungen')}</button>`
        : '') +
      `<button type="button" class="gg-sq gz-zu" data-zeig="zu" aria-label="${T('Schließen')}">×</button></header>` +
      (tasten
        ? `<div class="gz-tasten"><h4>${esc({ plan: T('Plan'), vogel: T('Vogelblick'), fuss: T('Zu Fuß') }[v] || '')}</h4><dl class="gg-hilfe">${(G
            ? G.hilfe.zeilen(v)
            : []
          )
            .map(
              z =>
                `<dt>${esc(z.was)}</dt><dd>${safe(() => (typeof z.wie === 'function' ? z.wie() : z.wie), '') || ''}</dd>`
            ) // prettier-ignore
            .join('')}</dl></div>`
        : `<div class="gz-innen"><nav class="gz-liste" aria-label="${T('Was möchtest du tun?')}">${RN.KARTEN.map(
            k => `<button type="button" data-zeig="karte:${k.id}"${da.includes(k.id) ? ' class="da"' : ''}>${bild(k.id)}<span>${esc(k.name)}</span></button>` // prettier-ignore
          ).join(
            ''
          )}${PLANER ? `<a href="alles.html" target="_blank" title="${T('Alles zeigen, was hier geht')}">${T('Was alles geht')}</a>` : ''}</nav><div class="gz-karte"></div></div>`) +
      '</section>';
    if (!tasten) waehle(S.id);
  }
  function waehle(id, hand1) {
    const k = RN.von(id);
    if (!k || !el) return;
    S.id = id;
    const f = finger(),
      F = FILME[id],
      H = f ? k.handFinger || (k.hand && []) : k.hand,
      wie = f ? k.finger || k.wie : k.wie;
    halt();
    el.querySelector('.gz-karte').innerHTML =
      `<div class="gz-bild">${bild(id, true)}<video ${F ? 'hidden' : 'muted loop aria-hidden="true" tabindex="-1"'} playsinline preload="none"></video><button type="button" class="gz-spiel" data-zeig="spiel" hidden>${F ? `${T('Film ansehen')} (${dauer(F.dauer)})` : T('Abspielen')}</button></div>` +
      `<div class="gz-text"><h4>${esc(k.wozu)}</h4><p>${esc(wie)}</p></div>${H && H.length ? hand(H) : ''}` +
      `<footer><button type="button" class="gg-btn pri" data-zeig="los">${T('Ausprobieren')}</button><button type="button" class="gg-btn" data-zeig="weiter">${T('Nächster Clip')}</button></footer>`;
    el.querySelectorAll('.gz-liste button').forEach((b, i) => {
      const an = RN.IDS[i] === id;
      b.setAttribute('aria-current', String(an));
      // (on a phone the list lies below and goes sideways)
      if (an && (hand1 || b.offsetParent)) safe(() => b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: hand1 && !ruhig() ? 'smooth' : 'auto' })); // prettier-ignore
    });
    if (hand1) el.querySelector('.gz-k').scrollTop = 0;
    merke(id);
    if (F) filmDa(id, F);
    else if (k.still) return;
    else if (ruhig()) el.querySelector('.gz-spiel').hidden = false;
    else spiele(id);
  }
  function halt() {
    if (hole) hole.abort();
    hole = null;
    if (clip) URL.revokeObjectURL(clip);
    clip = '';
    if (stopp) stopp();
    stopp = null;
  }
  // is there a film? Then its own picture, and a key to start it
  async function filmDa(id, F) {
    const A = (hole = new AbortController()),
      b = el.querySelector('.gz-bild');
    try {
      const r = await fetch(pfad(F.datei), { method: 'HEAD', signal: A.signal });
      if (!r.ok || hole !== A || S.id !== id) return;
      b.querySelector('img').src = pfad(F.poster);
      b.querySelector('.gz-spiel').hidden = false;
    } catch (e) {
      /* (no net: the picture stays) */
    }
  }
  // with sound, because somebody asked for it; who reads the garden in another language finds his subtitles switched on, the voice speaks German
  function filmAn(F) {
    const b = el.querySelector('.gz-bild'),
      v = b.querySelector('video'),
      k = b.querySelector('.gz-spiel'),
      sprache = document.documentElement.lang || 'de';
    halt();
    v.controls = true;
    v.hidden = false;
    v.setAttribute('aria-label', T('Mit Pflöcken auf den Rasen'));
    v.innerHTML = F.untertitel.map(([s, name, vtt]) => `<track kind="subtitles" srclang="${s}" label="${name}" src="${pfad(vtt)}"${s === sprache && s !== 'de' ? ' default' : ''}>`).join(''); // prettier-ignore
    v.addEventListener('playing', () => ((k.hidden = true), v.classList.add('an')), { once: true });
    v.focus({ preventScroll: true });
    stopp = FILMSPIEL.spiele(v, pfad(FILMSPIEL.welche(F)), (was, p) => {
      k.textContent = was === 'holt' ? T('Der Film wird geholt: {p} %', { p }) : was ? T('Der Film lässt sich in diesem Browser nicht abspielen.') : T('Film ansehen'); // prettier-ignore
      if (was === 'nicht') ((k.hidden = false), (v.hidden = true));
    });
  }
  // the clip as a whole: they are small, and not every server hands out files in parts, without which Safari plays nothing (docs/planer/produktfilm.md)
  async function spiele(id, gewollt) {
    if (FILME[id]) return filmAn(FILME[id]);
    halt();
    const v = el.querySelector('.gz-bild video'),
      k = el.querySelector('.gz-spiel'),
      A = (hole = new AbortController());
    if (gewollt) k.hidden = true;
    try {
      const r = await fetch(pfad(`zeigen/${id}.mp4`), { signal: A.signal }),
        b = r.ok && (await r.blob());
      if (!b || hole !== A || S.id !== id || !v.isConnected) return;
      clip = URL.createObjectURL(new Blob([b], { type: 'video/mp4' }));
      v.addEventListener('playing', () => v.classList.add('an'), { once: true });
      v.src = clip;
      v.muted = true;
      await v.play();
    } catch (e) {
      // (a browser that wants a hand first: a key to start it; no net, or a browser that plays no such film: the picture stays)
      if (hole === A && k.isConnected && e.name === 'NotAllowedError') k.hidden = false;
    }
  }
  function auf(id) {
    const G = GG();
    weg();
    baue();
    S.seite = 'zeigen';
    S.id = RN.von(id) ? id : RN.erste({ ansicht: G ? G.ansichtNow() : 'vogel', sel: !!(G && G.sel), gesehen: lies() }); // prettier-ignore
    S.offen = true;
    el.hidden = false;
    el.classList.add('frisch'); // (it comes up once, not with every page; and never out of nothing: on a slow computer one would look at a dark garden for a second)
    male();
    const b = el.querySelector('.gz-liste [aria-current="true"]') || el.querySelector('.gz-zu');
    if (b) b.focus({ preventScroll: true });
    if (G) G.neu();
    return true;
  }
  function zu() {
    if (!S.offen) return false;
    halt();
    S.offen = false;
    el.hidden = true;
    el.innerHTML = '';
    if (GG()) GG().neu();
    return true;
  }

  // ---------------- there, at the place itself ----------------
  const sichtbar = e => !!e && e.getClientRects().length > 0,
    q = s => [...document.querySelectorAll(s)].find(sichtbar) || null;
  // what a card opens, and what the ring goes round (feld: somebody writes there; oben: his thumb is needed below); leer: where nothing is planned yet, and the card needs something (its words then: leer in zeigen_rein.js)
  const etwas = () => safe(() => GBAU.state.items.length > 0, true),
    // (a shelf of cards: the first of them, not the heading above it; a shelf of groups: the first group)
    karte1 = () => q('#ggbib .gg-liste .gg-card') || q('#ggbib .gg-liste .gg-gr'),
    fach = id => ({ tu: G => G.bibliothek.zeige(id), ring: karte1 });
  const HIN = {
    umsehen: { tu: G => G.ansicht('vogel') },
    gehen: { tu: G => G.ansicht('fuss'), ring: () => (finger() ? q('#joy') : null), oben: true },
    heute: fach('heute'),
    gaerten: fach('gaerten'),
    umstellen: { tu: G => G.ansicht('vogel'), leer: fach('dinge') },
    setzen: { tu: G => G.bibliothek.suche(), ring: () => q('#ggbib input'), feld: true },
    zeichnen: fach('wege'),
    bild: { tu: () => window.IDEEN && window.IDEEN.zeige(true), ring: () => null },
    licht: {
      tu: G => q('#ggzeit') || G.tue('jahreszeit'),
      ring: () => q('#ggzeit'),
    },
    ernte: { tu: G => G.tue('gartenjahr'), ring: () => null },
    bauen: { tu: G => G.ansicht('vogel'), leer: fach('bauten') },
    plan: { tu: G => G.zeigeFenster('listen'), ring: () => q('#ggpop [data-akt="gartenplan"]') },
    pfloecke: { tu: G => G.zeigeFenster('listen'), ring: () => q('#ggpop [data-akt="abstecken"]') },
    behalten: { tu: G => G.zeigeFenster('entwplus'), ring: () => q('#ggpop [data-akt="teilen"]') },
  };
  let zettel = null;
  function probiere(id) {
    const G = GG(),
      k = RN.von(id),
      leer = !!(HIN[id] && HIN[id].leer && !etwas()),
      h = leer ? HIN[id].leer : HIN[id];
    zu();
    if (!G || !k || !h) return false;
    // (what else lies open would be in the way of what is meant: it goes as with Esc)
    const F = window.GGFENSTER;
    for (let i = 0; i < 6 && F && F.offen().length; i++) if (!safe(() => F.esc(), false)) break;
    S.hin = id;
    safe(() => h.tu(G));
    zeige(k, h, (leer && k.leer) || (finger() && k.jetztFinger) || k.jetzt);
    return true;
  }
  // where the line lies: above the bar with the views, which makes room itself for what opens below it. On a phone below the bar at the top as long as only the garden is there (the thumb
  // steers below), and where somebody writes below the field, the lower half belongs to the keys then
  function ort(w, h, z) {
    const klein = innerWidth < 760,
      bar = q('#gghebel'),
      v = bar && bar.getBoundingClientRect();
    if (klein && h.feld) return z ? `top:${Math.round(z.getBoundingClientRect().bottom - w.top + 16)}px` : null;
    // (a phone's window is a sheet from below: the line stands above it, or, where the sheet has the whole height, at the end of it that is not spoken of)
    const blatt = window.GGDAUMEN && window.GGDAUMEN.an() && z && z.closest('#ggpop,#ggzeit,#ggbib,#ggeig');
    if (blatt) {
      const hoch = zettel.e.offsetHeight + 84;
      if (blatt.getBoundingClientRect().top - w.top >= hoch || z.getBoundingClientRect().bottom > w.bottom - hoch)
        return '';
      return 'top:auto;bottom:calc(max(12px,env(safe-area-inset-bottom,0px)))';
    }
    if (!v || (klein && !h.ring) || (klein && h.oben)) return '';
    // (the quiet line of walking or of the hand may stand there already: gg/gg_zufuss.js, gg/gg_griff.js)
    const still = klein ? null : q('.gg-zf-zeile,.gg-griff-hin'),
      kante = (still ? Math.min(v.top, still.getBoundingClientRect().top) : v.top) - 12,
      unten = `top:auto;bottom:${Math.round(w.bottom - kante)}px;left:`;
    if (klein) return `${unten}${Math.round(w.width / 2)}px`;
    // (what is open beside it keeps its words and its buttons: the line stays in the free part between)
    let l = 12,
      r = w.width - 12;
    for (const e of ['#ggbib:not(.zu)', '#ggpop', '#gpideen', '#ggeig'].map(q).filter(Boolean)) {
      const f = e.getBoundingClientRect();
      if (f.bottom <= kante - zettel.e.offsetHeight || f.top >= kante) continue;
      if (f.left + f.right < w.left + w.right) l = Math.max(l, f.right - w.left + 12);
      else r = Math.min(r, f.left - w.left - 12);
    }
    if (r - l < 280) ((l = 12), (r = w.width - 12));
    const b = Math.min(zettel.e.offsetWidth, r - l) / 2,
      mitte = Math.max(l + b, Math.min(r - b, v.left - w.left + v.width / 2));
    return `${unten}${Math.round(mitte)}px;max-width:${Math.round(Math.min(760, r - l))}px`;
  }
  function zeige(k, h, wort) {
    weg(true);
    const e = document.createElement('div');
    e.className = 'gz-zettel';
    e.setAttribute('role', 'status');
    e.innerHTML = `<p>${esc(wort)}</p><button type="button" data-z="weiter">${T('Was kann ich noch?')}</button><button type="button" data-z="zu" aria-label="${T('Schließen')}">×</button>`; // prettier-ignore
    const r = document.createElement('i');
    r.className = 'gz-ring';
    r.hidden = true;
    (($('npcpanel') && $('npcpanel').parentNode) || stage).append(r, e);
    for (const t of ['pointerdown', 'pointerup', 'wheel', 'dblclick'])
      e.addEventListener(t, ev => ev.stopPropagation(), { passive: true });
    e.addEventListener('click', ev => {
      const b = ev.target.closest('[data-z]');
      if (!b) return;
      weg();
      if (b.dataset.z === 'weiter') auf(RN.nach(k.id));
    });
    // the ring: round what is meant as soon as it is there, until somebody takes it; the line stays a while longer
    const t0 = performance.now();
    let getan = 0;
    const Z = (zettel = { e, r, k: k.id, uhr: 0, ab: null });
    Z.ab = ev => {
      if (!e.contains(ev.target) && !getan && performance.now() - t0 > 700) getan = performance.now();
    };
    addEventListener('pointerdown', Z.ab, true);
    addEventListener('keydown', Z.ab, true);
    const male1 = () => {
      const jetzt = performance.now(),
        z = !getan && h.ring ? safe(h.ring, null) : null,
        w = e.parentNode.getBoundingClientRect();
      if (z) {
        const b = z.getBoundingClientRect();
        r.style.cssText = `left:${Math.round(b.left - w.left - 7)}px;top:${Math.round(b.top - w.top - 7)}px;width:${Math.round(b.width + 14)}px;height:${Math.round(b.height + 14)}px`; // prettier-ignore
      }
      r.hidden = !z;
      const wo = ort(w, h, z);
      if (wo !== null && wo !== Z.wo) e.style.cssText = Z.wo = wo;
      if ((getan && jetzt - getan > 9000) || jetzt - t0 > 30000) weg();
    };
    Z.uhr = setInterval(male1, 120);
    male1();
  }
  function weg(neu) {
    const Z = zettel;
    zettel = null;
    if (!neu) S.hin = '';
    if (!Z) return;
    clearInterval(Z.uhr);
    removeEventListener('pointerdown', Z.ab, true);
    removeEventListener('keydown', Z.ab, true);
    Z.e.remove();
    Z.r.remove();
  }

  const CSS = `
#gpzeig{position:absolute;inset:0;z-index:32;display:flex;align-items:center;justify-content:center;padding:10px;background:rgba(20,22,16,.44);font:400 15px/1.45 var(--f-body);color:var(--ink)}
#gpzeig[hidden]{display:none}
#gpzeig .gz-k{box-sizing:border-box;display:flex;flex-direction:column;width:min(1120px,100%,max(700px,calc((100vh - 244px) * 1.7778 + 294px)));max-height:100%;border-radius:18px;background:var(--paper);box-shadow:0 24px 70px rgba(0,0,0,.45);overflow:hidden}
#gpzeig .gz-k.tasten{width:min(720px,100%)}
#gpzeig header{display:flex;flex:none;align-items:center;gap:14px;padding:12px 14px 12px 20px;border-bottom:1px solid var(--line)}
#gpzeig h3{margin:0;font:700 21px/1.15 var(--f-display)}
#gpzeig .gz-reiter{display:flex;flex:1;gap:2px}
#gpzeig .gz-reiter button{min-height:34px;padding:0 13px;border:0;border-radius:9px;background:none;color:var(--muted);font:600 14px/1 var(--f-body);cursor:pointer}
#gpzeig .gz-reiter button[aria-selected=true]{background:var(--gg-feld,rgb(127 127 110/.14));color:var(--ink)}
#gpzeig .gz-zu{width:36px;height:36px;font-size:20px;line-height:1}
#gpzeig .gz-innen{display:grid;grid-template-columns:258px minmax(0,1fr);min-height:0}
#gpzeig .gz-liste{display:flex;flex-direction:column;gap:2px;padding:10px 8px 12px 10px;overflow-y:auto;border-right:1px solid var(--line)}
#gpzeig .gz-liste button{display:flex;flex:none;align-items:center;gap:10px;width:100%;padding:4px 8px 4px 4px;border:0;border-radius:10px;background:none;color:inherit;font:500 14px/1.25 var(--f-body);text-align:left;cursor:pointer}
#gpzeig .gz-liste button:hover{background:rgb(127 127 110/.1)}
#gpzeig .gz-liste button[aria-current=true]{background:rgb(127 127 110/.2);font-weight:600}
#gpzeig .gz-liste img{display:block;flex:none;width:60px;height:34px;border-radius:7px;object-fit:cover;background:var(--plate)}
#gpzeig .gz-liste a{flex:none;padding:10px 8px 4px 10px;color:var(--muted);font-size:14px;text-underline-offset:3px}
#gpzeig .gz-karte{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 22px;align-content:start;min-width:0;padding:12px 18px;overflow-y:auto}
#gpzeig :is(.gz-bild,.gz-hand){grid-column:1/-1}
#gpzeig .gz-bild{position:relative;width:100%;aspect-ratio:16/9;max-height:calc(100vh - 240px);border-radius:12px;overflow:hidden;background:#2b2d26}
#gpzeig .gz-bild :is(img,video){position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover}
#gpzeig .gz-bild video{opacity:0;transition:opacity .25s}
#gpzeig .gz-bild video.an{opacity:1}
#gpzeig .gz-spiel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);min-height:46px;padding:0 20px;border:0;border-radius:999px;background:rgb(24 24 22/.82);color:#fffaf0;font:600 15px/1 var(--f-body);cursor:pointer}
#gpzeig .gz-spiel[hidden]{display:none}
#gpzeig .gz-karte h4{margin:10px 0 3px;font:700 19px/1.25 var(--f-display);text-wrap:balance}
#gpzeig .gz-karte p{margin:0;max-width:66ch;color:var(--muted);text-wrap:pretty}
#gpzeig .gz-hand{display:flex;gap:8px 20px;order:3;margin:11px 0 0;padding:0;list-style:none}
#gpzeig .gz-hand li{display:flex;align-items:center;gap:8px;max-width:210px;font-size:14px;line-height:1.25}
#gpzeig .gz-hand svg{flex:none;width:54px;height:37px;overflow:visible}
#gpzeig .gz-hand :is(.g,.r){fill:none;stroke:currentColor;stroke-width:1.7;opacity:.62}
#gpzeig .gz-hand .r{stroke:var(--larch);opacity:1;stroke-width:2}
#gpzeig .gz-hand .g.an{fill:var(--larch);stroke:var(--larch);opacity:.9}
#gpzeig .gz-hand .p{fill:var(--larch)}
#gpzeig .gz-hand .d{fill:none;stroke:var(--larch);stroke-width:1.8}
#gpzeig .gz-hand .w{fill:var(--paper);stroke:var(--larch);stroke-width:2.4}
#gpzeig .gz-hand .k{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#gpzeig footer{display:flex;flex-direction:column;gap:6px;margin-top:12px}
#gpzeig footer .gg-btn{justify-content:center;min-height:36px;padding:0 20px;font-size:15px}
#gpzeig .gz-tasten{padding:14px 20px 18px;overflow-y:auto}
#gpzeig .gz-tasten h4{margin:0 0 8px;font:600 15px/1.3 var(--f-body);color:var(--muted)}
#gpzeig .gg-hilfe{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:7px 20px;margin:0;font-size:14.5px;line-height:1.5}
#gpzeig .gg-hilfe dt{font-weight:600}
#gpzeig .gg-hilfe dd{margin:0;color:var(--muted)}
#gpzeig .gg-hilfe .gg-key{min-width:18px;height:20px;padding:0 5px;color:var(--ink);vertical-align:1px}
#gpzeig :focus-visible,.gz-zettel :focus-visible{outline:2px solid var(--larch);outline-offset:2px}
.gz-zettel{position:absolute;z-index:33;left:50%;bottom:calc(max(14px,env(safe-area-inset-bottom,0px)) + 66px);transform:translateX(-50%);box-sizing:border-box;display:flex;align-items:center;gap:10px;width:max-content;max-width:min(760px,calc(100% - 24px));padding:9px 10px 9px 18px;border-radius:16px;background:rgba(24,24,22,.9);color:#fffaf0;font:500 15.5px/1.35 var(--f-body);box-shadow:0 8px 28px rgba(0,0,0,.34)}
.gz-zettel p{flex:1 1 auto;min-width:0;margin:0;text-wrap:balance}
.gz-zettel button{flex:none;min-height:36px;padding:0 13px;border:1px solid rgb(255 250 240/.42);border-radius:999px;background:none;color:inherit;font:600 13.5px/1 var(--f-body);white-space:nowrap;cursor:pointer}
.gz-zettel button[data-z=zu]{width:36px;padding:0;border:0;font-size:20px}
.gz-ring{position:absolute;z-index:31;box-sizing:border-box;border:3px solid var(--larch);border-radius:14px;box-shadow:0 0 0 5px rgb(255 255 255/.55);pointer-events:none}
.gz-ring[hidden]{display:none}
@media (prefers-reduced-motion:no-preference){
#gpzeig.frisch .gz-k{animation:gz-da .18s ease-out}
.gz-ring{animation:gz-puls 1.5s ease-in-out infinite}
.gz-hand .quer{animation:gz-quer 2.4s ease-in-out infinite alternate}
.gz-hand .kurz{animation:gz-kurz 2.2s ease-in-out infinite alternate}
.gz-hand .auf{animation:gz-auf 2.2s ease-in-out infinite alternate}
.gz-hand .eins{animation:gz-eins 2.2s ease-in-out infinite alternate}
.gz-hand .zwei{animation:gz-zwei 2.2s ease-in-out infinite alternate}
.gz-hand .puls{transform-origin:32px 22px;animation:gz-klick 1.8s ease-out infinite}
.gz-hand .rund{transform-origin:32px 22px;animation:gz-rund 2.6s ease-in-out infinite alternate}
.gz-hand .kreis{animation:gz-kreis 2.4s ease-in-out infinite alternate}
.gz-hand .an{animation:gz-taste 1.6s ease-in-out infinite}
}
@keyframes gz-da{from{transform:translateY(8px)}}
@keyframes gz-puls{50%{box-shadow:0 0 0 11px rgb(255 255 255/.22)}}
@keyframes gz-quer{12%{transform:none}88%,to{transform:translateX(26px)}}
@keyframes gz-kurz{12%{transform:none}88%,to{transform:translateX(12px)}}
@keyframes gz-auf{12%{transform:none}88%,to{transform:translateY(-16px)}}
@keyframes gz-eins{12%{transform:translate(-2px,3px)}88%,to{transform:translate(-8px,11px)}}
@keyframes gz-zwei{12%{transform:translate(2px,-3px)}88%,to{transform:translate(8px,-11px)}}
@keyframes gz-klick{0%,35%{transform:scale(.55);opacity:0}50%{opacity:1}100%{transform:scale(1.25);opacity:0}}
@keyframes gz-rund{12%{transform:none}88%,to{transform:rotate(-100deg)}}
@keyframes gz-kreis{12%{transform:none}88%,to{transform:translateY(-9px)}}
@keyframes gz-taste{50%{opacity:.35}}
@media (max-width:759px){
#gpzeig{align-items:stretch;padding:0;background:var(--paper)}
#gpzeig .gz-k,#gpzeig .gz-k.tasten{width:100%;max-height:none;border-radius:0;box-shadow:none;overflow-y:auto}
#gpzeig header{flex-wrap:wrap;gap:8px 10px;padding:calc(10px + env(safe-area-inset-top,0px)) 10px 8px 16px}
#gpzeig h3{flex:1;font-size:20px}
#gpzeig .gz-reiter{order:3;flex-basis:100%}
#gpzeig .gz-reiter button{min-height:44px;flex:1}
#gpzeig .gz-zu{width:44px;height:44px}
#gpzeig .gz-innen{display:flex;flex-direction:column-reverse;justify-content:flex-end}
#gpzeig .gz-karte{display:block;padding:12px 16px 8px;overflow:visible}
#gpzeig .gz-hand{flex-wrap:wrap}
#gpzeig .gz-bild{max-height:none}
#gpzeig footer{flex-direction:row;gap:10px;margin-top:14px}
#gpzeig footer .gg-btn{min-height:48px;flex:1}
#gpzeig .gg-hilfe{grid-template-columns:1fr;gap:1px}
#gpzeig .gg-hilfe dd{margin:0 0 9px}
#gpzeig .gz-liste{border-right:0;border-top:1px solid var(--line);overflow:visible;padding:10px 10px calc(18px + env(safe-area-inset-bottom,0px))}
#gpzeig .gz-liste button{min-height:52px;font-size:15.5px}
#gpzeig .gz-liste img{width:72px;height:41px}
.gz-zettel{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;bottom:auto;top:calc(max(8px,env(safe-area-inset-top,0px)) + 62px);width:calc(100% - 20px);max-width:none;padding:9px 6px 7px 16px;font-size:15px}
.gz-zettel p{text-wrap:pretty}
.gz-zettel button{min-height:40px}
.gz-zettel button[data-z=zu]{grid-area:1/2;align-self:start;width:40px;margin-top:-4px}
.gz-zettel button[data-z=weiter]{justify-self:start;padding:0;border:0;text-decoration:underline;text-decoration-color:rgb(255 250 240/.5);text-underline-offset:4px}
}`;
  // (a card that is open when the view changes keeps its clip; whoever goes on foot, into the plan or away from the garden is not followed by a line about somewhere else)
  KERN.on('gbau:modus', d => d && d.on === false && (zu(), weg()));
  (window.GGQ = window.GGQ || []).push(G => {
    G.melde({ id: 'gpzeig', name: 'So geht es', platz: 'ganz', el: () => el, offen: () => S.offen, zu: () => zu() });
    G.taste('escape', () => zu(), { wenn: () => S.offen, fenster: 'gpzeig' });
  });
  const api = {
    S,
    auf,
    zu,
    schalte: () => (S.offen ? zu() : auf()),
    probiere,
    pfad,
    get offen() {
      return S.offen;
    },
    // (tests)
    get zettel() {
      return zettel ? { k: zettel.k, text: zettel.e.innerText, ring: !zettel.r.hidden } : null;
    },
    zettelWeg: () => weg(),
    get el() {
      return el;
    },
    zuFuss: () => P.mode === 'walk',
  };
  window.GGZEIG = api;
  return api;
})();
