// ===================== natur-einfuehrung 4: the introduction into the garden planner (GGEIN) =====================
// Falko, 25.12.2026, 21:47: „eine richtig schöne Intro und Einführung in … den ganzen Planer, weil es hat im Moment so viele Funktionen“; clicked: a film, trying it
// oneself, a guided tour, hints by the way – for themselves, family and friends. One thing out of four:
//   the window   GGEIN.oeffne()   the film with its picture, and for every area of the bar „Mitmachen“ and „Zeig mir“. It is there at the first visit, afterwards
//                behind „?“, in „Werkzeuge“ and in the search
//   the films    GGEIN.film()     gg/gg_einf_film.js – film('garten') one of the longer ones, one for every area
//   a lesson     GGEIN.lerne('garten' | 'werkstatt' | 'geniessen', zeig?)   the steps of gg/gg_einf_lektion.js: a card beside what it speaks of, a ring round that.
//                „Mitmachen“ goes on by itself when it is done, „Mach du“ lets the planner do one step; „Zeig mir“ does them all with a pointer of its own.
//                What is tried in the garden lies in a draft „Übung“ and goes away again if one likes; light and view are as before
//   the hints    one sentence for a window opened for the first time, never two within half a minute, each once, to be switched off
// Esc ends a lesson only when nothing else is open that Esc closes. The rules are pure: gg/gg_einf_rein.js. Nothing runs before it is asked for but one look a
// second for the hints. Not in tests (webdriver) unless the address says ?einf.
import * as THREE from 'three';
import { $, BASE, cam, QS, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { markDirty } from '../core/assets.js';
import { LAGE } from '../core/gartenrahmen.js';
import { cv } from '../game/input.js';
import { HUD } from '../game/hud.js';
import { P } from '../game/walkable.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGEINREIN as RN } from './gg_einf_rein.js';
import { GGEINFILM } from './gg_einf_film.js';
import { GGEINLEKTION } from './gg_einf_lektion.js';
export const GGEIN = (() => {
  const KEY = 'pav-gg-einf-v1',
    UEB = 'Übung';
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, { owner: 'Einführung in den Gartenplaner: was gemacht ist', kind: 'json', def: null, check: RN.ok });
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      return d;
    }
  };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let M = RN.stand(safe(() => SAVE.get(KEY), null));
  const merke = () => safe(() => SAVE.set(KEY, M));
  const G = () => (window.GG && window.GG.on ? window.GG : null);
  const S = {
    an: false,
    k: '', // the lesson
    L: [],
    i: -1,
    c: {},
    zeig: false, // the planner shows it
    tut: false, // … is at it now
    lauf: 0, // which step of which lesson the hands work for: another one, and they let go
    ok: 0, // s until the next step comes, after this one is done
    uhr: 0,
    pruef: 0,
    vor: null, // what there was before
    maus: null, // the planner's own pointer: { x, y, ab: [x, y], zu: [x, y], t, T, fertig }
    warten: [], // [{ s, f }] promises that wait for the page's own time
    html: '',
    tippT: -1e9,
    tippAn: '',
    hub: false,
  };
  const el = {};
  const feld = () => $('p-3d') || document.body;
  // ---------------------------------------------------------------- the elements ----------------------------------------------------------------
  function bauen() {
    if (el.wand) return;
    const mk = (id, h = '') => {
      const e = document.createElement('div');
      e.id = id;
      e.hidden = true;
      e.innerHTML = h;
      feld().appendChild(e);
      return e;
    };
    el.wand = mk(
      'ggein',
      '<i class="ge-ring" hidden></i><i class="ge-maus" hidden aria-hidden="true"><svg viewBox="0 0 24 28" width="26" height="30"><path d="M4 2.500v20l5.200-4.800 3.500 8 3.900-1.700-3.500-7.800h7.400z" fill="#fff" stroke="#1d1a14" stroke-width="1.700" stroke-linejoin="round"/></svg></i>' +
        '<aside class="ge-karte" role="dialog" aria-labelledby="ge-t" aria-describedby="ge-s"></aside>'
    );
    el.wand.className = 'vw-bleibt'; // (stays where resting and enjoying put everything else away)
    el.ring = el.wand.querySelector('.ge-ring');
    el.maus = el.wand.querySelector('.ge-maus');
    el.karte = el.wand.querySelector('.ge-karte');
    el.hub = mk('ggeinhub');
    el.hub.setAttribute('role', 'dialog');
    el.hub.setAttribute('aria-modal', 'true');
    el.hub.setAttribute('aria-labelledby', 'geh-t');
    el.tipp = mk('ggtipp');
    el.tipp.setAttribute('role', 'status');
    el.karte.addEventListener('click', e => {
      const b = e.target.closest('[data-ge]');
      if (b) knopf(b.dataset.ge);
    });
    el.hub.addEventListener('click', e => {
      if (e.target === el.hub) return zuHub();
      const b = e.target.closest('[data-geh]');
      if (!b) return;
      const [k, w] = b.dataset.geh.split(':');
      if (k === 'zu') zuHub();
      else if (k === 'film') film(w);
      else if (k === 'mach' || k === 'zeig') lerne(w, k === 'zeig');
      else if (k === 'neu') (zuHub(), window.GGNEU && window.GGNEU.zeige());
    });
    el.hub.addEventListener('change', e => {
      if (e.target.name !== 'tipps') return;
      M.aus = !e.target.checked;
      if (!M.aus) M.tipps = {};
      merke();
    });
    el.tipp.addEventListener('click', e => {
      const b = e.target.closest('[data-get]');
      if (!b) return;
      if (b.dataset.get === 'aus') {
        M.aus = true;
        merke();
      }
      tippWeg();
      if (b.dataset.get === 'heim') window.GGHANDYLINK.zeige();
    });
    // what happens in them stays there
    for (const w of [el.karte, el.hub, el.tipp])
      for (const k of ['pointerdown', 'pointerup', 'mousedown', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
        w.addEventListener(k, e => e.stopPropagation(), { passive: true });
  }
  // ---------------------------------------------------------------- where things are in the picture ----------------------------------------------------------------
  const _v = new THREE.Vector3();
  // a place in the garden → where it is in the window, or null when it lies behind one
  function schirm(w) {
    const r = stage.getBoundingClientRect();
    _v.set(w[0], w[2], -w[1]).project(cam);
    return _v.z > 1 || _v.z < -1 ? null : [r.left + ((_v.x + 1) / 2) * r.width, r.top + ((1 - _v.y) / 2) * r.height];
  }
  // the nearest part of the page an element is scrolled in
  function rollt(z) {
    for (let e = z.parentElement; e && e !== document.body; e = e.parentElement)
      if (e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e;
    return null;
  }
  // an element, { w: place, r: how large }, { p: [x, y] } a point of the window → { l, t, r, b, rund } in the window, or null
  function kasten(z) {
    if (!z) return null;
    if (z.nodeType) {
      if (z.hidden || !z.isConnected) return null;
      const q = z.getBoundingClientRect(),
        k = { l: q.left, t: q.top, r: q.right, b: q.bottom };
      // (of a list only the part that shows)
      const f = rollt(z);
      if (f) {
        const w = f.getBoundingClientRect();
        k.t = Math.max(k.t, w.top);
        k.b = Math.min(k.b, w.bottom);
      }
      return k.r > k.l && k.b > k.t + 6 ? k : null;
    }
    const p = z.p || schirm(z.w);
    if (!p) return null;
    const r = z.r || 18;
    return { l: p[0] - r, t: p[1] - r, r: p[0] + r, b: p[1] + r, rund: true };
  }
  // how far library, properties, bar and lever reach into the picture
  // ein: the thing the card speaks of – the card stands beside the window that thing is in
  function rahmen(F, ein) {
    const o = { l: 0, r: 0, oben: 0, unten: 0, frei: [] },
      q = id => {
        const e = $(id);
        return e && !e.hidden && e.getClientRects().length && getComputedStyle(e).opacity !== '0'
          ? e.getBoundingClientRect()
          : null;
      };
    for (const id of ['ggbib', 'ggwb', 'ggvor']) {
      const r = q(id);
      if (r && r.height > 200) o.l = Math.max(o.l, r.right - F.left);
    }
    const e = q('ggeig'),
      t = q('ggtop'),
      h = q('gghebel');
    if (e && e.left - F.left > F.width / 2) o.r = F.right - e.left;
    if (t) o.oben = t.bottom - F.top;
    if (h) o.unten = F.bottom - h.top;
    for (const id of ['ggbib', 'ggeig', 'ggtop', 'gghebel', 'ggzeit', 'ggpop', 'ggwb', 'ggschau']) {
      const r = q(id);
      if (r) o.frei.push({ l: r.left - F.left, t: r.top - F.top, r: r.right - F.left, b: r.bottom - F.top });
      if (r && ein && ein.nodeType && id !== 'ggtop' && id !== 'gghebel' && $(id).contains(ein))
        o.ein = o.frei[o.frei.length - 1];
    }
    return o;
  }
  function stell(e, x, y, extra) {
    const t = `translate(${Math.round(x)}px,${Math.round(y)}px)${extra || ''}`;
    if (e.style.transform !== t) e.style.transform = t;
  }
  // ---------------------------------------------------------------- the card ----------------------------------------------------------------
  const schritt = () => S.L[S.i] || null;
  function male() {
    const s = schritt();
    if (!s) return;
    const mach = !S.zeig,
      n = S.L.length,
      satz = safe(() => s.satz(S.c, mach, H), ''),
      K = s.knoepfe ? s.knoepfe(H) : null,
      wt = s.weiter && !K ? s.weiter(S.c) : '',
      gut = S.ok > 0,
      // (with the mouse caught, on foot, nothing can be clicked: the return key does it)
      fest = !!document.pointerLockElement;
    let k = '';
    if (K)
      k = K.map(
        ([id, w], i) =>
          `<button type="button" class="gg-btn${i === K.length - 1 ? ' pri' : ''}" data-ge="${id}">${esc(w)}</button>`
      ).join('');
    else if (S.zeig) k = `<button type="button" class="gg-btn pri" data-ge="weiter">Weiter</button>`;
    else if (gut)
      k =
        '<span class="ge-gut"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3 8.500 6.500 12 13 4.500" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/></svg>Geschafft</span>';
    else
      k =
        `<button type="button" class="ge-leise" data-ge="${S.tut ? 'halt' : 'du'}" title="Der Planer macht diesen Schritt vor">${S.tut ? 'Ich mache es selbst' : 'Mach du'}${fest ? ' <kbd>Enter</kbd>' : ''}</button>` +
        (wt ? `<button type="button" class="gg-btn pri" data-ge="weiter">${esc(wt)}</button>` : '');
    // (the head with its button to leave stays as it is: written anew between press and release, it would lose the click)
    if (!el.karte.firstChild)
      el.karte.innerHTML =
        '<header><span class="ge-n"></span><button type="button" class="gg-sq sm" data-ge="zu" title="Einführung beenden" aria-label="Einführung beenden"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"/></svg></button></header><div class="ge-r"></div>';
    const kopf = `${RN.LEKTION[S.k].name} · ${S.i + 1} von ${n}`,
      nr = el.karte.querySelector('.ge-n');
    if (nr.textContent !== kopf) nr.textContent = kopf;
    const h = `<h3 id="ge-t">${esc(s.titel)}</h3><p id="ge-s" aria-live="polite">${satz}</p><footer>${K && K.length > 1 ? '' : `<span class="ge-punkte" aria-hidden="true">${S.L.map((_, i) => `<i class="${i < S.i ? 'war' : i === S.i ? 'ist' : ''}"></i>`).join('')}</span>`}${k}</footer>`;
    if (h === S.html) return;
    S.html = el.karte.querySelector('.ge-r').innerHTML = h;
  }
  function lege() {
    const s = schritt(),
      F = feld().getBoundingClientRect(),
      m = S.maus;
    el.maus.hidden = !m;
    if (m) stell(el.maus, m.x - F.left - 4, m.y - F.top - 2, m.druck ? ' scale(.86)' : '');
    if (!s) return;
    const // (while the planner points, the ring goes with the pointer's goal)
      z = S.ok > 0 ? null : kasten(safe(() => s.ziel(S.c), null)),
      k = z && { l: z.l - F.left, t: z.t - F.top, r: z.r - F.left, b: z.b - F.top },
      im = k && k.r > 4 && k.l < F.width - 4 && k.b > 4 && k.t < F.height - 4;
    el.ring.hidden = !im;
    if (im) {
      const q = z.rund ? 0 : 5;
      el.ring.classList.toggle('rund', !!z.rund);
      stell(el.ring, k.l - q, k.t - q);
      const w = Math.round(k.r - k.l + 2 * q) + 'px',
        h = Math.round(k.b - k.t + 2 * q) + 'px';
      if (el.ring.style.width !== w) el.ring.style.width = w;
      if (el.ring.style.height !== h) el.ring.style.height = h;
    }
    // (on foot the card stays under the bar: the garden is where one looks)
    const o = RN.karte(
      { w: F.width, h: F.height },
      im && !(z.rund && P.mode === 'walk') ? k : null,
      { w: el.karte.offsetWidth, h: el.karte.offsetHeight },
      rahmen(F, im ? s.ziel(S.c) : null)
    );
    stell(el.karte, o.x, o.y);
    if (el.karte.dataset.seite !== o.seite) el.karte.dataset.seite = o.seite;
    el.karte.style.setProperty('--pfeil', o.pfeil + 'px');
  }
  // ---------------------------------------------------------------- the planner's hands ----------------------------------------------------------------
  // Everything here waits for the page's own time (KERN.tick), so that a film or a test can step it. Another step, and it is over: the promise never comes back
  const nie = () => new Promise(() => 0);
  function warte(s) {
    const l = S.lauf;
    return new Promise(f => S.warten.push({ s, l, f }));
  }
  async function bis(f, s = 20) {
    const t = S.uhr;
    while (!safe(f, false) && S.uhr - t < s) await warte(0.1);
    return !!safe(f, false);
  }
  const mitte = z => {
    if (z && z.nodeType && z.scrollIntoView) safe(() => z.scrollIntoView({ block: 'nearest' }));
    const k = kasten(z);
    return k && [(k.l + k.r) / 2, (k.t + k.b) / 2];
  };
  async function zu(z) {
    const p = mitte(z);
    if (!p) return null;
    if (!S.maus) {
      const F = feld().getBoundingClientRect();
      S.maus = { x: F.left + F.width * 0.55, y: F.top + F.height * 0.58 };
    }
    const m = S.maus,
      a = [m.x, m.y],
      T = RN.dauer(a, p),
      l = S.lauf;
    await new Promise(f => Object.assign(m, { ab: a, zu: p, t: 0, T, l, f }));
    return p;
  }
  const maus = (art, x, y, d = 1) =>
    cv.dispatchEvent(
      new PointerEvent(art, {
        bubbles: true,
        cancelable: true,
        composed: true,
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: true,
        clientX: x,
        clientY: y,
        button: art === 'pointermove' ? -1 : 0,
        buttons: d,
      })
    );
  async function druecke(an) {
    if (S.maus) S.maus.druck = an;
    await warte(0.09);
  }
  // z: an element, a place – or a function that finds it: bar and library are drawn anew now and then, and a button from before hears nothing any more
  async function klick(z) {
    const hol = () => (typeof z === 'function' ? z() : z);
    let p = await zu(hol());
    if (!p) return false;
    const q = mitte(hol());
    if (q && Math.hypot(q[0] - p[0], q[1] - p[1]) > 12) p = await zu(hol());
    await druecke(true);
    const e = hol();
    if (e && e.nodeType) e.click();
    else {
      maus('pointermove', p[0], p[1], 0);
      await warte(0.12);
      // (down and up at once: a machine that draws slowly would make a long press of it)
      maus('pointerdown', p[0], p[1]);
      maus('pointerup', p[0], p[1], 0);
    }
    await druecke(false);
    return true;
  }
  // along places with the button held (T seconds)
  async function zieh(L, T = 1.5) {
    if (!(await zu(L[0]))) return false;
    const Q = L.map(mitte).filter(Boolean),
      m = S.maus,
      l = S.lauf;
    maus('pointermove', Q[0][0], Q[0][1], 0);
    await druecke(true);
    maus('pointerdown', Q[0][0], Q[0][1]);
    for (let t = 0; t < T;) {
      const t0 = S.uhr;
      await warte(0.001);
      if (S.lauf !== l) return nie();
      t += Math.max(0.008, S.uhr - t0);
      const p = RN.strecke(Q, RN.sanft(t / T));
      [m.x, m.y] = p;
      maus('pointermove', p[0], p[1]);
    }
    await warte(0.12);
    maus('pointerup', m.x, m.y, 0);
    await druecke(false);
    return true;
  }
  async function rad(z, n) {
    const p = await zu(z);
    if (!p) return;
    for (let i = 0; i < Math.abs(n) * 3; i++) {
      cv.dispatchEvent(
        new WheelEvent('wheel', {
          bubbles: true,
          cancelable: true,
          clientX: p[0],
          clientY: p[1],
          deltaY: Math.sign(n) * 34,
        })
      );
      await warte(0.05);
    }
  }
  const TASTEN = { w: 'KeyW', r: 'KeyR', t: 'KeyT', e: 'KeyE' };
  const taste1 = (art, k) =>
    window.dispatchEvent(new KeyboardEvent(art, { key: k, code: TASTEN[k] || '', bubbles: true, cancelable: true }));
  const taste = k => {
    taste1('keydown', k);
    taste1('keyup', k);
  };
  async function halte(k, s) {
    taste1('keydown', k);
    S.haelt = k;
    await warte(s);
    loslassen();
  }
  function loslassen() {
    if (S.haelt) taste1('keyup', S.haelt);
    S.haelt = '';
  }
  const H = {
    klick,
    zieh,
    rad,
    zu,
    warte,
    bis,
    taste,
    halte,
    // a point of the picture, as shares of what is free beside the library
    punkt: (x, y) => {
      const F = feld().getBoundingClientRect(),
        o = rahmen(F);
      return { p: [F.left + o.l + (F.width - o.l - o.r) * x, F.top + F.height * y] };
    },
    leise: b => b && b.click(),
    uebt: () => !!S.vor && !!S.vor.uebung,
    // the view over a place of the garden drawing, the library beside it
    blick(x, y, r, hoch) {
      const g = G(),
        q = LAGE.nach(x, y);
      if (!g || P.mode !== 'orbit') return;
      S.flug = {
        a: { tgt: P.tgt.slice(), r: P.r, el: P.el, az: P.az },
        b: { tgt: [q[0], q[1], 0.6], r, el: hoch, az: P.az },
        t: 0,
        T: 1.1,
      };
    },
    setzen: () => window.GGVERWEILEN && window.GGVERWEILEN.hin(),
  };
  // the planner does the step that is on
  async function vormachen() {
    const s = schritt();
    if (!s || S.tut) return;
    S.tut = true;
    const l = S.lauf;
    male();
    // (once more when it did not come to it: something was just being drawn anew)
    for (let k = 0; k < 2 && S.lauf === l; k++) {
      try {
        await s.tu(H, S.c);
      } catch (e) {
        console.warn('GGEIN', s.id, e);
      }
      // (asked in any case: a step may note there that its film runs)
      if (S.lauf !== l || safe(() => s.fertig(S.c), false) || s.weiter || s.knoepfe) break;
      if (await bis(() => s.fertig(S.c), 1)) break;
    }
    if (S.lauf !== l) return;
    S.tut = false;
    S.maus = null;
    // (what the planner did counts as done; where there is something to watch, one goes on oneself)
    if (!S.zeig && S.ok <= 0 && !(s.weiter && s.weiter(S.c))) S.ok = 0.9;
    male();
  }
  function loslass() {
    S.lauf++;
    // (what still waits belongs to the step before)
    S.warten = [];
    S.tut = false;
    S.maus = null;
    loslassen();
  }
  // while the planner's pointer is at work the real one does not reach the garden (it would drag the bench along)
  for (const k of ['pointermove', 'pointerdown', 'pointerup', 'wheel'])
    window.addEventListener(
      k,
      e => {
        if (!S.an || !S.tut || !e.isTrusted || (e.target && e.target.closest && e.target.closest('#ggein .ge-karte')))
          return;
        e.stopImmediatePropagation();
        if (k !== 'wheel' && e.cancelable) e.preventDefault();
      },
      { capture: true, passive: false }
    );
  // ---------------------------------------------------------------- a lesson ----------------------------------------------------------------
  // a draft of its own to try things in; the one of an earlier lesson that was broken off is used again
  function uebungAn() {
    const g = G(),
      V = S.vor,
      alt = GBAU.ALLE.find(k => GBAU.draftName(k) === UEB && k !== GBAU.state.entw.cur);
    V.k = GBAU.state.entw.cur;
    if (GBAU.draftName(V.k) === UEB) V.k = GBAU.ALLE.find(k => k !== GBAU.state.entw.cur && GBAU.draftUsed(k)) || 'A';
    else {
      if (alt) safe(() => GBAU.draftClear(alt));
      if (!g.entwurf.neu(UEB, {})) return false;
    }
    V.uebung = GBAU.state.entw.cur;
    return true;
  }
  function lerne(k, zeig = false) {
    const g = G();
    if (!RN.LEKTION[k] || !g) return false;
    // (enjoying shows itself best as a walk: gg/gg_rundgang.js)
    if (k === 'geniessen' && zeig && window.GGRUNDGANG) {
      zuHub();
      if (S.an) schluss();
      return window.GGRUNDGANG.start();
    }
    bauen();
    zuHub();
    tippWeg();
    if (S.an) schluss(true);
    if (window.GGNUR && window.GGNUR.an) window.GGNUR.setze(false);
    if (window.GGNEU) window.GGNEU.zu();
    // what is open closes, the garden is seen from above
    safe(() => g.zuFenster());
    if (k !== 'werkstatt' && window.GGWB && window.GGWB.S.an) window.GGWB.zu();
    if (window.GGVOR && window.GGVOR.an) window.GGVOR.zu();
    safe(() => g.arm(null));
    safe(() => g.waehle(null));
    S.vor = { t: CLOCK.t, e0: DN.e0, wahl: wahl(), sicht: g.ansichtNow(), k: '', uebung: '' };
    S.an = true;
    S.k = k;
    S.zeig = !!zeig;
    S.L = GGEINLEKTION[k];
    // (all eight drafts taken: tried in the one that is on, and taken out again at the end)
    if (k === 'garten' && !uebungAn()) S.vor.hier = GBAU.state.nid;
    if (k !== 'geniessen' && P.mode !== 'orbit') g.ansicht('vogel', { ganz: true });
    document.body.dataset.ggein = k;
    el.wand.hidden = false;
    S.i = -1;
    geh(RN.weiter(S.L, -1, kann));
    KERN.emit('ggein', { an: true, k });
    return true;
  }
  const kann = s => !s.geht || !!safe(s.geht, true);
  function geh(i) {
    const alt = schritt();
    loslass();
    if (alt && alt.raus) safe(() => alt.raus(S.c, H));
    if (i < 0) return fertig();
    S.i = i;
    S.c = {};
    S.ok = 0;
    S.flug = null;
    const s = schritt();
    if (s.beginn) safe(() => s.beginn(S.c, H));
    // (two buttons to choose from: the mouse is needed again)
    if (s.knoepfe && document.pointerLockElement) safe(() => (HUD.unlock ? HUD.unlock() : document.exitPointerLock()));
    S.html = '';
    male();
    lege();
    // (one reads first, then it is shown)
    if (S.zeig && !s.knoepfe) {
      const l = S.lauf;
      warte(1.2).then(() => S.lauf === l && vormachen());
    }
  }
  const weiter = () => geh(RN.weiter(S.L, S.i, kann));
  function fertig() {
    M.fertig[S.k] = 1;
    merke();
    schluss();
    oeffne();
  }
  // the hands alone, without a card (the film's picture of the planner: viz3/test/film_intro.py)
  function nur(an) {
    bauen();
    loslass();
    Object.assign(S, { an: !!an, L: [], i: -1, ok: 0, zeig: true });
    el.wand.hidden = !an;
    el.karte.hidden = !!an;
    el.ring.hidden = true;
  }
  // over, or broken off: the light and one's own draft are back. behalten: the draft „Übung“ stays, under a name of its own
  function schluss(still, behalten) {
    if (!S.an) return false;
    const alt = schritt(),
      V = S.vor,
      g = G();
    loslass();
    if (alt && alt.raus && S.i >= 0) safe(() => alt.raus(S.c, H));
    S.an = false;
    S.i = -1;
    S.flug = null;
    document.body.dataset.ggein = '';
    el.wand.hidden = true;
    lichtZurueck(V);
    if (V.hier && g) {
      safe(() => g.arm(null));
      for (const it of GBAU.state.items.filter(q => q.id >= V.hier)) safe(() => GBAU.remove(it.id));
      g.neu();
    }
    if (V.uebung && g) {
      safe(() => g.arm(null));
      if (behalten) safe(() => GBAU.draftName(V.uebung, 'Mein erster Garten'));
      else if (GBAU.state.entw.cur === V.uebung) {
        g.entwurf.zeige(V.k);
        safe(() => GBAU.draftClear(V.uebung));
        g.neu();
      }
    }
    if (g && S.k !== 'geniessen' && V.sicht && g.ansichtNow() !== V.sicht)
      safe(() => g.ansicht(V.sicht, { ganz: true }));
    S.vor = null;
    if (!still) KERN.emit('ggein', { an: false, k: S.k });
    markDirty(true);
    return true;
  }
  // the light there was: what was chosen in „Jahreszeit und Licht“ (hour, season, weather) is that window's to give back
  const wahl = () =>
    safe(() => {
      const z = window.GGSONNE.zeit();
      return { stim: window.GGSTIMMUNG.cur, zeit: z.zeit, stunde: z.stunde };
    }, null);
  function lichtZurueck(V) {
    const j = wahl(),
      a = V.wahl;
    if (a && JSON.stringify(a) !== JSON.stringify(j)) {
      safe(() => window.GGSONNE.heute());
      if (a.stim) safe(() => window.GGSTIMMUNG.waehle(a.stim));
      else {
        if (a.zeit) safe(() => window.GGSONNE.jahreszeit(a.zeit));
        if (a.stunde) safe(() => window.GGSONNE.tageszeit(a.stunde));
      }
    }
    if (Math.abs(CLOCK.t - V.t) < 1 && DN.e0 === V.e0) return;
    DN.e0 = V.e0;
    CLOCK.t = V.t;
    safe(() => CLOCK.ui());
    safe(() => DN.update(true));
  }
  function knopf(k) {
    if (k === 'zu') return void (schluss() && oeffne(true));
    if (k === 'du') return void vormachen();
    if (k === 'halt') {
      loslass();
      return male();
    }
    if (k === 'weiter') return weiter();
    M.fertig[S.k] = 1;
    merke();
    if (k === 'behalten') schluss(false, true);
    else {
      if (k === 'werkzu' && window.GGWB) window.GGWB.zu();
      schluss();
    }
    if (k !== 'ende' || S.k !== 'werkstatt') oeffne();
  }
  // ---------------------------------------------------------------- the window ----------------------------------------------------------------
  const ZEICHEN = {
    garten: '<circle cx="8" cy="6" r="4.200"/><path d="M8 10.200V14.500M6 14.500h4"/>',
    werkstatt:
      '<circle cx="5" cy="11" r="2.200"/><circle cx="11" cy="11" r="2.200"/><circle cx="8" cy="6.600" r="2.200"/>',
    geniessen:
      '<path d="M2.800 13.200C2.300 6.200 6.400 2.800 13.300 2.700c.3 6.900-3.300 10.900-9 10.300"/><path d="M2.800 13.200 8.800 7.200"/>',
  };
  function oeffne(nurWennNeu) {
    const g = G();
    if (!g || S.an || (nurWennNeu && Object.keys(M.fertig).length)) return false;
    bauen();
    tippWeg();
    safe(() => g.zuFenster());
    if (HUD.unlock) safe(() => HUD.unlock());
    const n = RN.naechste(M);
    el.hub.innerHTML =
      `<div class="geh-k"><header><h3 id="geh-t">${M.film || Object.keys(M.fertig).length ? 'Einführung' : 'Willkommen im Garten'}</h3><button type="button" class="gg-sq sm" data-geh="zu" aria-label="Schließen" title="Schließen (Esc)"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"/></svg></button></header>` +
      `<div class="geh-g"><button type="button" class="geh-film" data-geh="film"><img src="${BASE}film/garten.jpg" alt=""><i aria-hidden="true"><svg viewBox="0 0 16 16" width="22" height="22"><path d="M5 3.200v9.600L13 8z" fill="currentColor"/></svg></i><span><b>Der Film</b><small>Was hier alles geht, in 80 Sekunden</small></span></button><div class="geh-l">` +
      Object.entries(RN.LEKTION)
        .map(
          ([k, L]) =>
            `<section class="${k === n ? 'dran' : ''}"><svg class="gg-ic" viewBox="0 0 16 16" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ZEICHEN[k]}</svg><div><h4>${esc(L.name)}${M.fertig[k] ? '<em>gemacht</em>' : `<em>${L.min} ${L.min === 1 ? 'Minute' : 'Minuten'}</em>`}</h4><p>${esc(L.satz)}</p><span><button type="button" class="gg-btn${k === n ? ' pri' : ''}" data-geh="mach:${k}">Selbst probieren</button><button type="button" class="gg-btn" data-geh="zeig:${k}">${k === 'geniessen' ? 'Rundgang' : 'Zeig mir'}</button><button type="button" class="gg-btn geh-lang" data-geh="film:${k}" title="${esc(RN.FILME[k].satz)}"><svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M5 3.200v9.600L13 8z" fill="currentColor"/></svg>Film, ${RN.minuten(RN.FILME[k].sek)}</button></span></div></section>`
        )
        .join('') +
      `</div></div><footer><label><input type="checkbox" name="tipps"${M.aus ? '' : ' checked'}> Kurze Tipps, wenn ich etwas zum ersten Mal öffne</label><span class="gg-sp"></span>${window.GGNEU ? '<button type="button" class="gg-btn" data-geh="neu">Was ist neu?</button>' : ''}<button type="button" class="gg-btn" data-geh="zu">Gleich loslegen</button></footer></div>`;
    el.hub.hidden = false;
    S.hub = true;
    const b = el.hub.querySelector('.gg-btn.pri') || el.hub.querySelector('.geh-film');
    if (b) b.focus({ preventScroll: true });
    return true;
  }
  function zuHub() {
    if (!S.hub) return false;
    S.hub = false;
    el.hub.hidden = true;
    return true;
  }
  function film(welcher) {
    zuHub();
    if (RN.FILME[welcher]) return langfilm(welcher);
    return GGEINFILM.spiele({
      wege: Object.entries(RN.LEKTION).map(([k, L]) => [
        k,
        k === 'garten' ? 'Garten planen' : k === 'werkstatt' ? 'Werkstatt planen' : L.name,
        k === 'geniessen' ? 'Hineingehen und hinsetzen' : 'Schritt für Schritt probieren',
      ]),
      wahl: k => {
        gesehen();
        lerne(k);
      },
      aus: g => {
        if (g) gesehen();
        oeffne();
      },
    });
  }
  // one of the longer films; when it is over one tries it, or sees the next one
  function langfilm(id) {
    return GGEINFILM.spiele({
      film: id,
      frage: 'Und jetzt ihr.',
      wege: [
        ['mach', 'Selbst probieren', RN.LEKTION[id].satz],
        ...Object.entries(RN.FILME)
          .filter(([k]) => k !== id)
          .map(([k, F]) => ['film:' + k, 'Film: ' + F.kurz, F.satz]),
      ],
      wahl: k => {
        gesehen();
        if (k === 'mach') lerne(id);
        else film(k.slice(5));
      },
      aus: g => {
        if (g) gesehen();
        oeffne();
      },
    });
  }
  function gesehen() {
    M.film = 1;
    merke();
  }
  // ---------------------------------------------------------------- the hints ----------------------------------------------------------------
  function tippWeg() {
    if (!S.tippAn) return;
    S.tippAn = '';
    el.tipp.hidden = true;
  }
  const frei = () =>
    !!G() &&
    !S.an &&
    !S.hub &&
    !GGEINFILM.an &&
    !(window.GGNEU && window.GGNEU.offen) &&
    !(window.GGNUR && window.GGNUR.besetzt) &&
    document.body.dataset.modwahl !== '1' &&
    !document.body.dataset.ggFlug &&
    // (v60: on foot the circle and the buttons of a game are where a card would lie on a phone)
    !(GGFINGER.an() && G().ansichtNow() === 'fuss');
  function schau() {
    const g = G();
    if (S.tippAn) {
      S.tippS -= 0.5;
      const w = S.tippAn,
        da =
          w === 'heim'
            ? heim() && !voll()
            : w === 'wahl'
              ? !!g.sel
              : w.startsWith('ansicht:')
                ? g.ansichtNow() === w.slice(8) && !voll()
                : offen().includes(w);
      if (!da || S.tippS <= 0 || !frei()) {
        // (a window came over it, it was hardly seen: it comes again. One that went with its own window does not)
        if (S.tippS > TIPPS - 4 && (w === 'heim' || w.startsWith('ansicht:')) && voll()) {
          delete M.tipps[w];
          merke();
        }
        tippWeg();
      } else tippLage();
      return;
    }
    if (M.aus || !frei() || (navigator.webdriver && !QS.has('einf'))) return;
    const L = [
        ...(voll() ? [] : [...(heim() ? ['heim'] : []), 'ansicht:' + g.ansichtNow()]),
        ...(g.sel && g.sel.art === 'bau' ? ['wahl'] : []),
        ...offen(),
      ].filter(w => !RN.TIPP[w] || RN.tippText(w, GGFINGER.an())),
      id = RN.tipp(L, M, { jetzt: S.uhr, zuletzt: S.tippT });
    if (!id) return;
    // (a window comes in first, then the hint)
    if (S.tippW !== id) return void (S.tippW = id);
    S.tippW = '';
    bauen();
    M.tipps[id] = 1;
    merke();
    S.tippT = S.uhr;
    S.tippAn = id;
    S.tippS = TIPPS;
    el.tipp.innerHTML = `<svg class="gg-ic" viewBox="0 0 16 16" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.600 11.200a4.600 4.600 0 1 1 4.800 0v1.200H5.600z"/><path d="M6.400 14.300h3.200"/></svg><p>${esc(RN.tippText(id, !!(window.GGFINGER && window.GGFINGER.an())))} ${id === 'heim' ? '<button type="button" class="ge-leise" data-get="heim">So geht es</button> ' : ''}<button type="button" class="ge-leise" data-get="aus">Keine Tipps mehr</button></p><button type="button" class="gg-sq sm" data-get="zu" aria-label="Verstanden" title="Verstanden"><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"/></svg></button>`;
    el.tipp.hidden = false;
    tippLage();
  }
  const TIPPS = 14; // s a hint stays
  const offen = () => safe(() => window.GGFENSTER.offen().map(w => w.id), []);
  // on a phone a window fills the picture: a hint that does not speak of it waits until it is closed (31.12.2026: „Home-Bildschirm“ lay across the properties of the bench just put there)
  const voll = () =>
    GGFINGER.an() &&
    feld().clientWidth < 620 &&
    (!!G().sel || offen().length > 0 || (e => !!e && !e.classList.contains('zu') && kasten(e) !== null)($('ggbib')));
  // (v60) in the browser of a phone, as soon as something stands in the garden: the browser may forget a draft, a page on the home screen does not (gg/gg_handylink.js)
  const heim = () =>
    GGFINGER.an() &&
    !!window.GGHANDYLINK &&
    !window.GGHANDYLINK.app() &&
    safe(() => window.GBAU.state.items.length + window.GPLAN.state.items.length > 0, false);
  function tippLage() {
    const w = S.tippAn,
      F = feld().getBoundingClientRect(),
      e =
        w === 'wahl'
          ? $('ggeig')
          : w.startsWith('ggpop:')
            ? $('ggpop')
            : w === 'heim' || w.startsWith('ansicht:')
              ? $('gghebel')
              : safe(() => window.GG.gemeldet.find(m => m.id === w).el(), null) || $(w),
      z = kasten(e),
      k = z && { l: z.l - F.left, t: z.t - F.top, r: z.r - F.left, b: Math.min(z.b, z.t + 150) - F.top },
      o = RN.karte(
        { w: F.width, h: F.height },
        (w === 'heim' || w.startsWith('ansicht:')) && z
          ? { l: z.l - F.left, t: z.t - F.top, r: z.r - F.left, b: z.b - F.top }
          : k,
        { w: el.tipp.offsetWidth, h: el.tipp.offsetHeight },
        rahmen(F)
      );
    stell(el.tipp, o.x, o.y);
  }
  // ---------------------------------------------------------------- every frame ----------------------------------------------------------------
  let blickT = 0;
  function takt(dt) {
    S.uhr += dt;
    if (!S.an) {
      if ((blickT += dt) < 0.5) return;
      blickT = 0;
      if (G()) schau();
      return;
    }
    if (!G()) return void schluss(true);
    // the promises that wait
    if (S.warten.length) {
      const L = S.warten;
      S.warten = [];
      for (const w of L) {
        if (w.l !== S.lauf) continue;
        if ((w.s -= dt) <= 1e-6) w.f();
        else S.warten.push(w);
      }
    }
    // the pointer on its way
    const m = S.maus;
    if (m && m.f) {
      m.t += dt;
      [m.x, m.y] = RN.gleit(m.ab, m.zu, m.t / m.T);
      if (m.t >= m.T) {
        const f = m.l === S.lauf ? m.f : null;
        m.f = null;
        if (f) f();
      }
    }
    // the view on its way (a hand on it, and it is the hand's)
    const f = S.flug;
    if (f) {
      if (P.mode !== 'orbit' || (f.war && (Math.abs(P.az - f.war[0]) > 0.01 || Math.abs(P.r - f.war[1]) > 0.01)))
        S.flug = null;
      else {
        f.t += dt;
        const k = RN.sanft(f.t / f.T),
          q = (a, b) => a + (b - a) * k;
        P.tgt = f.a.tgt.map((v, i) => q(v, f.b.tgt[i]));
        P.r = q(f.a.r, f.b.r);
        P.el = q(f.a.el, f.b.el);
        f.war = [P.az, P.r];
        markDirty();
        if (f.t >= f.T) S.flug = null;
      }
    }
    if (S.ok > 0) {
      S.ok -= dt;
      if (S.ok <= 0) return weiter();
    } else if (!S.zeig && (S.pruef += dt) > 0.12 && !S.flug) {
      S.pruef = 0;
      const s = schritt();
      if (s && !s.knoepfe && !S.tut && safe(() => s.fertig(S.c), false)) {
        S.ok = 0.9;
        S.maus = null;
      }
    }
    male();
    lege();
  }
  KERN.tick(takt, 'gg/gg_einf');
  KERN.on('gg:modus', d => d && !d.on && (schluss(true), zuHub(), tippWeg()));
  // ---------------------------------------------------------------- where one finds it ----------------------------------------------------------------
  // the first visit: this window instead of the news (gg/gg_neu.js asks)
  const neuHier = () => !Object.keys(M.fertig).length && !M.film;
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.melde)
      GG.melde({
        id: 'ggeinhub',
        name: 'Einführung',
        platz: 'ganz',
        el: () => el.hub || null,
        offen: () => S.hub,
        zu: zuHub,
      });
    if (GG.taste) {
      GG.taste('escape', () => zuHub(), { wenn: () => S.hub, fenster: 'ggeinhub' });
      // (with the mouse caught, on foot, a card cannot be clicked: the return key goes on)
      GG.taste(
        'enter',
        () => (S.zeig || (schritt() && schritt().weiter && schritt().weiter(S.c)) ? weiter() : vormachen(), true),
        {
          wenn: () => S.an && !!document.pointerLockElement,
        }
      );
    }
  });
  return {
    S,
    H,
    oeffne,
    zu: () => zuHub() || schluss(),
    film,
    lerne,
    weiter,
    vormachen,
    knopf,
    schluss,
    nur,
    schau,
    get an() {
      return S.an;
    },
    get offen() {
      return S.hub;
    },
    get neuHier() {
      return neuHier();
    },
    get stand() {
      return JSON.parse(JSON.stringify(M));
    },
    // tests: as if nobody had been here
    vergiss() {
      M = RN.stand(null);
      merke();
    },
    stelle: v => ((M = RN.stand(v)), merke()),
  };
})();
window.GGEIN = GGEIN;
