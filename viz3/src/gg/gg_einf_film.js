// ===================== natur-einfuehrung 2: the film (GGEINFILM) =====================
// Falko, 25.12.2026: „eine richtig schöne Intro“, for themselves, family and friends, „kurze Sätze und leise Musik“ and his narrator. Eighty seconds, drawn picture by
// picture in the planner itself (viz3/test/film_intro.py, tools/film/schnitt.py): it runs smoothly on every machine, also while the model is still loading, and can
// be handed on as a file. It plays over whatever is there; nothing of it is fetched before it is asked for.
//   GGEINFILM.spiele({ wege: [[id, name, sentence] …], wahl: id => …, aus: () => … })     wege: what one is asked when it is over
//   GGEINFILM.zu()   .an   .el
// Esc or „Überspringen“ ends it, the space bar holds it, M turns the sound off and on (remembered). Where a browser lets nothing sound before the first click it
// starts silently and offers the sound. The sentences stand in the picture; for a screen reader they are said as well (GGEINREIN.FILM).
import { BASE } from '../core/head.js';
import { SAVE } from '../core/save.js';
import { GGEINREIN as RN } from './gg_einf_rein.js';
export const GGEINFILM = (() => {
  const KEY = 'pav-gg-film-v1';
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, {
      owner: 'Einführung: Ton des Films',
      kind: 'json',
      def: null,
      check: v => v === null || (!!v && v.v === 1),
    });
  const S = { an: false, o: {}, wach: 0, ende: false };
  let el = null,
    v = null;
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      return d;
    }
  };
  const ZEICHEN = {
    spiel: '<path d="M5 3.2v9.6L13 8z" fill="currentColor" stroke="none"/>',
    halt: '<path d="M5.2 3.4v9.2M10.800 3.4v9.200" stroke-width="2.4"/>',
    ton: '<path d="M2.6 6.2h2.200L8 3.500v9L4.800 9.800H2.600z" fill="currentColor"/><path d="M10.200 6a3 3 0 0 1 0 4M12 4.200a5.600 5.600 0 0 1 0 7.600"/>',
    stumm:
      '<path d="M2.600 6.200h2.200L8 3.500v9L4.800 9.800H2.600z" fill="currentColor"/><path d="m10.600 6.400 3.200 3.200M13.800 6.400l-3.200 3.200"/>',
    neu: '<path d="M3.200 8a4.800 4.800 0 1 0 1.500-3.500"/><path d="M3 2.600v2.700h2.700"/>',
  };
  const ic = k =>
    `<svg viewBox="0 0 16 16" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ZEICHEN[k]}</svg>`;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function bauen() {
    if (el) return;
    el = document.createElement('div');
    el.id = 'ggfilm';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Film: Der Garten bei Ratscher');
    el.innerHTML =
      '<video playsinline preload="none" tabindex="-1"></video><p class="gf-satz" aria-live="polite"></p>' +
      `<button type="button" class="gf-weg" data-gf="zu">Überspringen</button><button type="button" class="gf-laut" data-gf="ton" hidden>${ic('ton')}<span>Ton an</span></button>` +
      `<div class="gf-leiste"><button type="button" data-gf="halt" aria-label="Anhalten" title="Anhalten (Leertaste)">${ic('halt')}</button><input type="range" min="0" max="1000" value="0" aria-label="Stelle im Film"><button type="button" data-gf="ton" aria-label="Ton" title="Ton (M)">${ic('ton')}</button></div>` +
      '<div class="gf-ende" hidden><h2></h2><div></div></div><p class="gf-dank">Musik: „Windswept“ von Kevin MacLeod (incompetech.com), <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener">CC BY 4.0</a> · Stimme: „Hans“ von ElevenLabs</p><p class="gf-fehler" hidden>Der Film lässt sich gerade nicht laden. <button type="button" data-gf="zu">Weiter ohne Film</button></p>';
    document.body.appendChild(el);
    v = el.querySelector('video');
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-gf], [data-wahl]');
      if (b && b.dataset.wahl) return waehle(b.dataset.wahl);
      if (!b) return e.target === v && !S.ende ? halt() : undefined;
      const k = b.dataset.gf;
      if (k === 'zu') zu();
      else if (k === 'halt') halt();
      else if (k === 'ton') ton(v.muted);
      else if (k === 'neu') neu();
    });
    el.querySelector('input').addEventListener('input', e => {
      if (v.duration) v.currentTime = (v.duration * e.target.value) / 1000;
      if (S.ende) zeigEnde(false);
    });
    v.addEventListener('timeupdate', male);
    for (const k of ['play', 'pause', 'volumechange']) v.addEventListener(k, male);
    v.addEventListener('ended', () => zeigEnde(true));
    v.addEventListener('error', () => S.an && (el.querySelector('.gf-fehler').hidden = false));
    for (const k of ['pointermove', 'pointerdown']) el.addEventListener(k, wach);
    // what happens here stays here (neither the garden behind it nor the start page takes it)
    for (const k of ['pointerdown', 'pointerup', 'mousedown', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
  }
  // the bar shows itself while the pointer moves
  function wach() {
    el.classList.add('wach');
    clearTimeout(S.wach);
    S.wach = setTimeout(() => el && !v.paused && el.classList.remove('wach'), 2200);
  }
  function male() {
    if (!S.an) return;
    const r = el.querySelector('input'),
      [h, , t] = el.querySelectorAll('.gf-leiste > *'),
      z = v.paused ? 'spiel' : 'halt';
    if (v.duration && document.activeElement !== r) r.value = Math.round((1000 * v.currentTime) / v.duration);
    r.style.setProperty('--an', (v.duration ? (100 * v.currentTime) / v.duration : 0).toFixed(2) + '%');
    if (h.dataset.z !== z) {
      h.dataset.z = z;
      h.innerHTML = ic(z);
      h.setAttribute('aria-label', v.paused ? 'Weiter' : 'Anhalten');
    }
    const s = v.muted ? 'stumm' : 'ton';
    if (t.dataset.z !== s) {
      t.dataset.z = s;
      t.innerHTML = ic(s);
      t.setAttribute('aria-label', v.muted ? 'Ton an' : 'Ton aus');
    }
    const p = el.querySelector('.gf-satz'),
      w = RN.satz(v.currentTime);
    if (p.textContent !== w) p.textContent = w;
    if (v.paused) el.classList.add('wach');
  }
  function halt() {
    if (v.paused) safe(() => v.play().catch(() => 0));
    else v.pause();
    wach();
  }
  function ton(an) {
    v.muted = !an;
    el.querySelector('.gf-laut').hidden = true;
    safe(() => SAVE.set(KEY, { v: 1, stumm: !an }));
    male();
  }
  function neu() {
    zeigEnde(false);
    v.currentTime = 0;
    safe(() => v.play().catch(() => 0));
  }
  // over: the last picture stands, one is asked what comes next
  function zeigEnde(an) {
    const e = el.querySelector('.gf-ende'),
      W = S.o.wege || [];
    S.ende = an && !!W.length;
    if (an && !W.length) return zu();
    el.classList.toggle('ende', an);
    e.hidden = !an;
    if (!an) return;
    e.querySelector('h2').textContent = S.o.frage || 'Womit fangt ihr an?';
    e.querySelector('div').innerHTML =
      W.map(
        ([id, n, s], i) =>
          `<button type="button" class="gf-w${i ? '' : ' haupt'}" data-wahl="${esc(id)}"><b>${esc(n)}</b>${s ? `<small>${esc(s)}</small>` : ''}</button>`
      ).join('') + `<button type="button" class="gf-noch" data-gf="neu">${ic('neu')}<span>Noch einmal</span></button>`;
    el.querySelector('.gf-weg').textContent = 'Schließen';
    const b = e.querySelector('.gf-w');
    if (b) b.focus({ preventScroll: true });
  }
  function waehle(id) {
    const f = S.o.wahl;
    zu(true);
    if (f) safe(() => f(id));
  }
  function spiele(o = {}) {
    bauen();
    if (S.an) return true;
    Object.assign(S, { an: true, o, ende: false });
    el.hidden = false;
    el.classList.remove('ende');
    el.querySelector('.gf-ende').hidden = el.querySelector('.gf-fehler').hidden = true;
    el.querySelector('.gf-weg').textContent = 'Überspringen';
    document.body.dataset.ggfilm = '1';
    if (!v.src) {
      v.poster = BASE + 'film/garten.jpg';
      v.src = BASE + 'film/garten.mp4';
    }
    v.currentTime = 0;
    v.muted = !!(safe(() => SAVE.get(KEY), null) || {}).stumm;
    const p = safe(() => v.play(), null);
    if (p && p.catch)
      p.catch(() => {
        // (no sound before the first click: it starts silently, the sound is one click away)
        if (!S.an || v.muted) return;
        v.muted = true;
        el.querySelector('.gf-laut').hidden = false;
        safe(() => v.play().catch(() => male()));
      });
    wach();
    male();
    if (document.pointerLockElement) safe(() => document.exitPointerLock());
    return true;
  }
  function zu(still) {
    if (!S.an) return false;
    const gesehen = S.ende || (v.duration && v.currentTime > v.duration * 0.6);
    S.an = false;
    v.pause();
    el.hidden = true;
    document.body.dataset.ggfilm = '';
    clearTimeout(S.wach);
    if (!still && S.o.aus) safe(() => S.o.aus(!!gesehen));
    return true;
  }
  function taste(e) {
    if (!S.an) return;
    const k = e.key;
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(k)) return;
    e.stopImmediatePropagation();
    if (k === 'Tab' || (S.ende && (k === 'Enter' || k === ' '))) return;
    if (e.target && e.target.type === 'range' && /^Arrow/.test(k)) return;
    e.preventDefault();
    if (k === 'Escape') zu();
    else if (k === ' ') halt();
    else if (k === 'm' || k === 'M') ton(v.muted);
    else if (k === 'ArrowRight' && v.duration) v.currentTime = Math.min(v.duration - 0.1, v.currentTime + 5);
    else if (k === 'ArrowLeft') v.currentTime = Math.max(0, v.currentTime - 5);
  }
  // (from the beginning, so that it hears a key before the start page does, which lets none through: modus/modus.js)
  window.addEventListener('keydown', taste, true);
  return {
    S,
    spiele,
    zu,
    ende: () => zeigEnde(true), // (tests: as if it were over)
    get an() {
      return S.an;
    },
    get el() {
      return el;
    },
  };
})();
window.GGEINFILM = GGEINFILM;
